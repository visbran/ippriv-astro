// WebRTC leak test: ICE candidate collection and verdict.
// Kept free of React and of @/ imports so the verdict can be tested on its own.

export const STUN_URL = 'stun:stun.cloudflare.com:3478';
export const GATHERING_TIMEOUT_MS = 8000;
// Browsers can keep gathering for a long time when one network path (often IPv6) is dead.
// Once a public address is in, stop after this long without a new candidate.
export const SETTLE_MS = 2500;

export type AddressKind = 'public' | 'local' | 'mdns';

export interface Gathering {
  status: 'complete' | 'timeout' | 'unsupported' | 'blocked';
  publicIPs: string[];
  localIPs: string[];
  mdnsCount: number;
}

export type Verdict =
  | 'unsupported'
  | 'blocked'
  | 'no-candidates'
  | 'no-public-address'
  | 'no-comparison'
  | 'different'
  | 'partial-match'
  | 'other-family'
  | 'same';

const isIPv6 = (ip: string) => ip.includes(':');

/** Canonical form, so that two spellings of one IPv6 address compare equal. Null if not an IP. */
export function normalizeIP(value: string): string | null {
  const ip = value.trim().replace(/%.*$/, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {
    return ip.split('.').every((part) => Number(part) <= 255) ? ip : null;
  }
  if (!isIPv6(ip)) return null;
  try {
    const host = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
    const mapped = host.match(/^::ffff:([0-9a-f]+):([0-9a-f]+)$/);
    if (!mapped) return host;
    const [hi, lo] = [parseInt(mapped[1], 16), parseInt(mapped[2], 16)];
    return [hi >> 8, hi & 255, lo >> 8, lo & 255].join('.');
  } catch {
    return null;
  }
}

/** 100.64.0.0/10: carrier-grade NAT, also used by private VPNs such as Tailscale. */
export function isSharedIP(ip: string): boolean {
  const [a, b] = ip.split('.').map(Number);
  return a === 100 && b >= 64 && b <= 127;
}

/** Private, carrier-grade NAT, loopback, link-local or unspecified: not reachable from the internet. */
function isLocalIP(ip: string): boolean {
  if (isIPv6(ip)) return /^(::1?$|f[cd]|fe[89a-f])/.test(ip);
  const [a, b] = ip.split('.').map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    isSharedIP(ip) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

/** Reads the addresses of an ICE candidate line, including the related (raddr) one. */
export function parseCandidate(line: string): { kind: AddressKind; address: string }[] {
  const fields = line.trim().split(/\s+/);
  const raddr = fields.indexOf('raddr');
  const found: { kind: AddressKind; address: string }[] = [];

  for (const value of [fields[4], raddr > 0 ? fields[raddr + 1] : undefined]) {
    if (!value) continue;
    if (value.endsWith('.local')) {
      found.push({ kind: 'mdns', address: value });
      continue;
    }
    const ip = normalizeIP(value);
    // Browsers write 0.0.0.0 or :: as a placeholder when they hide the related address
    if (!ip || ip === '0.0.0.0' || ip === '::') continue;
    found.push({ kind: isLocalIP(ip) ? 'local' : 'public', address: ip });
  }
  return found;
}

/** First 64 bits: devices rotate the rest of their IPv6 address within the same network. */
function ipv6Network(ip: string): string {
  const [head, tail = ''] = ip.split('::');
  const start = head ? head.split(':') : [];
  const end = tail ? tail.split(':') : [];
  const gap = ip.includes('::') ? Array(8 - start.length - end.length).fill('0') : [];
  return [...start, ...gap, ...end].slice(0, 4).join(':');
}

const sameNetwork = (a: string, b: string) =>
  a === b || (isIPv6(a) && isIPv6(b) && ipv6Network(a) === ipv6Network(b));

/** httpIPs: normalized addresses our API saw, empty when the API call failed. */
export function getVerdict(gathering: Gathering, httpIPs: string[]): Verdict {
  const { status, publicIPs, localIPs, mdnsCount } = gathering;
  if (status === 'unsupported' || status === 'blocked') return status;
  if (!publicIPs.length) return localIPs.length || mdnsCount ? 'no-public-address' : 'no-candidates';
  if (!httpIPs.length) return 'no-comparison';

  const unmatched = publicIPs.filter((ip) => !httpIPs.some((http) => sameNetwork(ip, http)));
  if (!unmatched.length) return 'same';
  // An IPv4 address can only be compared with an IPv4 address, and IPv6 with IPv6
  const comparable = unmatched.some((ip) => httpIPs.some((http) => isIPv6(http) === isIPv6(ip)));
  if (comparable) return 'different';
  return unmatched.length < publicIPs.length ? 'partial-match' : 'other-family';
}

export async function gatherCandidates(timeoutMs = GATHERING_TIMEOUT_MS, settleMs = SETTLE_MS): Promise<Gathering> {
  const found = { public: new Set<string>(), local: new Set<string>(), mdns: new Set<string>() };
  const result = (status: Gathering['status']): Gathering => ({
    status,
    publicIPs: [...found.public],
    localIPs: [...found.local],
    mdnsCount: found.mdns.size,
  });

  if (typeof RTCPeerConnection === 'undefined') return result('unsupported');

  let pc: RTCPeerConnection | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;
  try {
    const connection = new RTCPeerConnection({ iceServers: [{ urls: STUN_URL }] });
    pc = connection;
    const finished = new Promise<'complete' | 'timeout'>((resolve) => {
      timer = setTimeout(() => resolve('timeout'), timeoutMs);
      connection.onicecandidate = ({ candidate }) => {
        if (!candidate) return resolve('complete');
        for (const { kind, address } of parseCandidate(candidate.candidate)) found[kind].add(address);
        if (!found.public.size) return;
        clearTimeout(settle);
        settle = setTimeout(() => resolve('complete'), settleMs);
      };
    });
    connection.createDataChannel('');
    await connection.setLocalDescription(await connection.createOffer());
    return result(await finished);
  } catch {
    return result('blocked');
  } finally {
    clearTimeout(timer);
    clearTimeout(settle);
    pc?.close();
  }
}
