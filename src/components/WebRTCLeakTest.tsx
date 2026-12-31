import { useEffect, useRef, useState } from 'react';
import { CircleHelp, Info, Loader2, TriangleAlert } from 'lucide-react';
import { API_CONFIG, apiFetch } from '@/config/api';
import type { IPResponse } from '@/types/api';
import { gatherCandidates, getVerdict, isSharedIP, normalizeIP, type Gathering, type Verdict } from '@/utils/webrtc';

interface TestResult {
  gathering: Gathering;
  httpIPs: string[];
  verdict: Verdict;
}

const VERDICTS: Record<Verdict, { tone: 'info' | 'warning' | 'unknown'; title: string; text: string }> = {
  same: {
    tone: 'info',
    title: 'WebRTC shows the same address or network as this page',
    text: 'Without a VPN, this is normal and not a leak. With your VPN on, check that this address belongs to the VPN and not to your internet provider.',
  },
  different: {
    tone: 'warning',
    title: 'WebRTC shows a different public address',
    text: 'With your VPN on, look up who owns each address. If a WebRTC address belongs to your internet provider, WebRTC is leaking it.',
  },
  'partial-match': {
    tone: 'unknown',
    title: 'One WebRTC address matches this page, another cannot be compared',
    text: 'WebRTC found the address or network this page sees, plus an address of the other IP version. Many connections and VPNs use both IPv4 and IPv6, so this is often normal. With your VPN on, look up the other address: it should belong to your VPN and not to your internet provider.',
  },
  'other-family': {
    tone: 'unknown',
    title: 'WebRTC shows an address we cannot compare',
    text: 'This page saw only one IP version, and WebRTC also found the other. IPv4 and IPv6 always look different, so this alone does not prove a leak. With your VPN on, look the address up: if it belongs to your internet provider, it is leaking.',
  },
  'no-comparison': {
    tone: 'unknown',
    title: 'WebRTC shows a public address, but we could not compare it',
    text: 'Our API did not return the address your browser uses for web pages. Run the test again, or look the WebRTC address up. With your VPN on, it should not belong to your internet provider.',
  },
  'no-public-address': {
    tone: 'unknown',
    title: 'WebRTC did not show a public address',
    text: 'Your browser answered with local network details only. A VPN, a browser setting or a firewall that blocks the STUN server can all cause this. It does not guarantee that every site gets the same result.',
  },
  'no-candidates': {
    tone: 'unknown',
    title: 'WebRTC returned no address at all',
    text: 'No address leaked in this run, but that is not proof of protection. A browser setting may be hiding addresses, or your network may have blocked the test.',
  },
  unsupported: {
    tone: 'info',
    title: 'WebRTC is not available in this browser',
    text: 'It is disabled or not supported, so pages cannot use it to read your address here. Your other browsers and apps are not covered by this result.',
  },
  blocked: {
    tone: 'unknown',
    title: 'The WebRTC test could not start',
    text: 'Your browser, an extension or a policy refused the connection. This page got no address, but we cannot tell whether other sites would be refused too.',
  },
};

const TONES = {
  info: { icon: Info, className: 'bg-secondary text-foreground' },
  warning: { icon: TriangleAlert, className: 'bg-destructive/10 text-destructive' },
  unknown: { icon: CircleHelp, className: 'bg-secondary text-foreground' },
};

async function fetchHttpIPs(): Promise<string[]> {
  try {
    const { ipv4, ipv6 } = await apiFetch<IPResponse>(API_CONFIG.endpoints.ip);
    // Despite its name, the ipv4 field holds an IPv6 address for visitors who connect over IPv6
    return [ipv4, ipv6].map((ip) => normalizeIP(ip ?? '')).filter((ip): ip is string => ip !== null);
  } catch {
    return [];
  }
}

const AddressList = ({ ips, empty, lookup = false }: { ips: string[]; empty: string; lookup?: boolean }) =>
  ips.length === 0 ? (
    <span className="text-muted-foreground">{empty}</span>
  ) : (
    <ul className="space-y-1.5">
      {ips.map((ip) => (
        <li key={ip} className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-mono text-[13px] break-all">{ip}</span>
          {lookup && (
            <a
              href={`/ip-lookup?ip=${encodeURIComponent(ip)}`}
              target="_blank"
              rel="noopener"
              aria-label={`Who owns it? Look up ${ip} (opens in a new tab)`}
              className="text-xs font-medium text-primary hover:underline underline-offset-4"
            >
              Who owns it?
            </a>
          )}
        </li>
      ))}
    </ul>
  );

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid gap-1 border-b border-border py-3 last:border-b-0 sm:grid-cols-[13rem_1fr] sm:gap-4">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="min-w-0 text-sm text-foreground">{children}</dd>
  </div>
);

const Result = ({ gathering, httpIPs, verdict }: TestResult) => {
  const { tone, title, text } = VERDICTS[verdict];
  const { icon: Icon, className } = TONES[tone];
  const ran = gathering.status === 'complete' || gathering.status === 'timeout';

  return (
    <section
      className="rounded-lg border border-border bg-card p-6 sm:p-8"
      aria-label="Test result"
      data-verdict={verdict}
    >
      <div className={`flex items-start gap-3 rounded-md px-4 py-3.5 ${className}`}>
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <h2 className="font-medium">{title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-foreground">
            {text}
            {verdict === 'different' && (
              <>
                {' '}
                <a href="#read-result" className="underline underline-offset-4">
                  How to read this result
                </a>
              </>
            )}
          </p>
        </div>
      </div>

      <dl className="mt-4">
        <Row label="Address seen by this site">
          <AddressList ips={httpIPs} empty="Unavailable, our API did not answer" lookup />
        </Row>
        {ran && (
          <>
            <Row label="Public address via WebRTC">
              <AddressList ips={gathering.publicIPs} empty="None found" lookup />
            </Row>
            <Row label="Local address via WebRTC">
              <AddressList
                ips={gathering.localIPs}
                empty={gathering.mdnsCount ? 'Hidden by your browser (random .local name)' : 'None found'}
              />
            </Row>
          </>
        )}
      </dl>

      {gathering.localIPs.length > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          A local address does not identify you on the internet, but sites can use it to help recognize your device.
          {gathering.localIPs.some(isSharedIP) &&
            ' An address from 100.64 to 100.127 usually comes from a mobile carrier or a private VPN such as Tailscale. It cannot be reached from the internet.'}
        </p>
      )}
      {gathering.status === 'timeout' && (
        <p className="mt-4 text-sm text-muted-foreground">
          The test ran out of time, so this result may be incomplete. Try again.
        </p>
      )}
    </section>
  );
};

const ResultSkeleton = () => (
  <div
    className="rounded-lg border border-border bg-card p-6 sm:p-8 motion-safe:animate-pulse"
    aria-hidden="true"
  >
    <div className="h-36 rounded-md bg-muted sm:h-20" />
    <div className="mt-6 space-y-6">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-10 rounded bg-muted sm:h-5" />
      ))}
    </div>
  </div>
);

export default function WebRTCLeakTest() {
  // The server-rendered button ignores clicks until React takes over
  const [isReady, setIsReady] = useState(false);
  useEffect(() => setIsReady(true), []);

  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);

  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ block: 'nearest' });
  }, [result]);

  const runTest = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setResult(null);
    const [gathering, httpIPs] = await Promise.all([gatherCandidates(), fetchHttpIPs()]);
    setResult({ gathering, httpIPs, verdict: getVerdict(gathering, httpIPs) });
    setIsRunning(false);
  };

  return (
    <div className="section-container">
      <header className="max-w-2xl">
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">WebRTC Leak Test</h1>
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
          See which IP addresses your browser reveals through WebRTC, and compare them with the address websites
          normally see. For a useful result, connect your VPN first.
        </p>
      </header>

      <div className="mt-8 max-w-2xl">
        <button
          type="button"
          onClick={runTest}
          disabled={!isReady}
          aria-disabled={isRunning}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-6 text-[15px] font-medium text-primary-foreground hover:bg-primary/95 active:translate-y-px disabled:opacity-60 aria-disabled:cursor-wait transition-colors sm:w-auto sm:min-w-44"
        >
          {isRunning && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
          {!isReady ? 'Loading...' : isRunning ? 'Testing...' : result ? 'Run the test again' : 'Run the test'}
        </button>
        <noscript>
          <p className="mt-3 text-sm text-foreground">This test needs JavaScript.</p>
        </noscript>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
          Nothing is tested until you click. The test then contacts our API and a STUN server run by Cloudflare
          (stun.cloudflare.com). Both see your IP address. The addresses found through WebRTC are not sent to us.{' '}
          <a href="/privacy#data-we-process" className="text-primary underline underline-offset-4">
            Privacy details
          </a>
        </p>
      </div>

      {/* The minimum height keeps the content below from jumping when the result replaces the skeleton */}
      <div className={`mt-10 max-w-3xl ${isRunning || result ? 'min-h-[507px] sm:min-h-[318px]' : ''}`}>
        <p role="status" className={isRunning ? 'mb-4 text-sm text-muted-foreground' : 'sr-only'}>
          {isRunning && 'Collecting addresses. This can take up to 10 seconds.'}
          {result && `Test finished. ${VERDICTS[result.verdict].title}.`}
        </p>
        {isRunning && <ResultSkeleton />}
        {result && (
          <div ref={resultRef} className="scroll-mt-24 scroll-mb-4">
            <Result {...result} />
          </div>
        )}
      </div>
    </div>
  );
}
