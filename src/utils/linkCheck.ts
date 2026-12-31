import { API_CONFIG } from '@/config/api';

export type LinkSignal = 'ip-logger' | 'shortener' | 'punycode' | 'ip-address' | 'credentials' | 'insecure-http';

export type LinkOutcome = 'completed' | 'refused' | 'too-many-redirects' | 'timeout' | 'unreachable';

export interface LinkHop {
  url: string;
  host: string;
  status: number | null;
  signals: LinkSignal[];
}

/** Response of POST /api/check-link */
export interface LinkCheck {
  outcome: LinkOutcome;
  reason: string | null;
  finalUrl: string | null;
  redirects: number;
  hops: LinkHop[];
}

export type LinkVerdict =
  | 'ip-logger'
  | 'hidden-destination'
  | 'raw-ip'
  | 'internal'
  | 'lookalike'
  | 'other-site'
  | 'same-site'
  | 'not-forwarded'
  | 'error-page'
  | 'refused'
  | 'too-many-redirects'
  | 'timeout'
  | 'unreachable';

export type LinkCheckFailure = { kind: 'invalid' | 'unavailable' } | { kind: 'rate-limited'; minutes: number };

// Above the 15 seconds the API allows itself
const TIMEOUT_MS = 20000;

const bareHost = (host: string) => host.replace(/^www\./, '');

/** The most important thing to tell the user, warnings first. */
export function getLinkVerdict({ outcome, reason, hops }: LinkCheck): LinkVerdict {
  const has = (signal: LinkSignal) => hops.some((hop) => hop.signals.includes(signal));
  const first = hops[0];
  const last = hops[hops.length - 1];

  if (has('ip-logger')) return 'ip-logger';
  if (has('credentials')) return 'hidden-destination';
  if (has('ip-address')) return 'raw-ip';
  if (reason === 'private-host') return 'internal';
  if (has('punycode')) return 'lookalike';
  if (outcome !== 'completed') return outcome;
  if ((last.status ?? 0) >= 400) return 'error-page';
  if (last.signals.includes('shortener')) return 'not-forwarded';
  return bareHost(first.host) === bareHost(last.host) ? 'same-site' : 'other-site';
}

function isLinkCheck(data: unknown): data is LinkCheck {
  const check = data as LinkCheck | null;
  return (
    typeof check?.outcome === 'string' &&
    Array.isArray(check.hops) &&
    check.hops.length > 0 &&
    check.hops.every((hop) => typeof hop?.url === 'string' && typeof hop.host === 'string' && Array.isArray(hop.signals))
  );
}

/** The link travels in the request body and is never written to the console. */
export async function checkLink(url: string): Promise<LinkCheck | LinkCheckFailure> {
  try {
    const response = await fetch(`${API_CONFIG.baseURL}${API_CONFIG.endpoints.checkLink}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data: unknown = await response.json();

    if (response.ok && isLinkCheck(data)) return data;
    if (response.status === 400 || response.status === 413) return { kind: 'invalid' };
    if (response.status === 429) {
      const seconds = (data as { error?: { retryAfter?: number } })?.error?.retryAfter ?? 3600;
      return { kind: 'rate-limited', minutes: Math.max(1, Math.ceil(seconds / 60)) };
    }
  } catch {
    // Offline, timeout or unreadable answer: same message for the user
  }
  return { kind: 'unavailable' };
}
