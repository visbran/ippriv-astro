import { useState, useEffect, useCallback } from 'react';
import { Search, Loader2, Copy, Check, RotateCw } from 'lucide-react';
import DataAttribution from './DataAttribution';
import ExportActions, { HOSTING_UNKNOWN } from './ExportActions';
import LocationMap from './LocationMap';
import SecurityVerdict from './SecurityVerdict';
import { API_CONFIG, apiFetch, tryFetch, type Outcome } from '@/config/api';
import type { IPResponse, GeoResponse, DNSResponse, SecurityResponse, SecuritySignal } from '@/types/api';

interface LookupResult {
  ip: string;
  isOwnIP: boolean;
  geo: Outcome<GeoResponse>;
  dns: DNSResponse | null;
  security: Outcome<SecurityResponse>;
}

function isValidIP(value: string): boolean {
  const ip = value.trim();
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
    return ip.split('.').every((part) => Number(part) <= 255 && String(Number(part)) === part);
  }
  if (!ip.includes(':')) return false;
  // Let the URL parser validate IPv6 syntax (handles :: compression and embedded IPv4)
  try {
    new URL(`http://[${ip}]/`);
    return true;
  } catch {
    return false;
  }
}

function setIpParam(ip: string | null) {
  const url = new URL(window.location.href);
  url.searchParams.delete('share');
  if (ip) url.searchParams.set('ip', ip);
  else url.searchParams.delete('ip');
  window.history.replaceState(window.history.state, '', url);
}

const Row = ({ label, children, mono = false }: { label: string; children: React.ReactNode; mono?: boolean }) => (
  <div className="grid grid-cols-[7.5rem_1fr] gap-4 py-2.5 border-b border-border last:border-b-0">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className={`text-sm text-foreground break-words ${mono ? 'font-mono text-[13px]' : ''}`}>{children}</dd>
  </div>
);

const Signal = ({ label, value, unknown = 'Not checked' }: { label: string; value?: SecuritySignal; unknown?: string }) => (
  <li className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2.5">
    <span className="text-sm text-foreground">{label}</span>
    <span className={`text-xs font-medium ${value ? 'text-foreground' : 'text-muted-foreground'}`}>
      {value == null ? unknown : value ? 'Detected' : 'Not detected'}
    </span>
  </li>
);

const ResultSkeleton = () => (
  <div className="rounded-lg border border-border bg-card p-6 sm:p-8 animate-pulse" aria-hidden="true">
    <div className="h-3 w-24 rounded bg-muted" />
    <div className="mt-3 h-9 w-56 rounded-md bg-muted" />
    <div className="mt-6 h-11 rounded-md bg-muted" />
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-4 rounded bg-muted" />
        ))}
      </div>
      <div className="h-64 rounded-md bg-muted" />
    </div>
  </div>
);

export default function IPLookupTool() {
  const [ipInput, setIpInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [copied, setCopied] = useState(false);

  const lookup = useCallback(async (ip: string, isOwnIP = false) => {
    setIsLoading(true);
    setError(null);

    const [geo, dns, security] = await Promise.all([
      tryFetch<GeoResponse>(API_CONFIG.endpoints.geo(ip)),
      tryFetch<DNSResponse>(API_CONFIG.endpoints.dns(ip)),
      tryFetch<SecurityResponse>(API_CONFIG.endpoints.security(ip)),
    ]);
    const answeredWith = (status: number) => geo.errorStatus === status || security.errorStatus === status;

    if (answeredWith(400)) {
      setResult(null);
      setError(`${ip} is a private or reserved address, so there is nothing to look up. Enter a public IP address.`);
    } else if (!geo.data && !dns.data && !security.data && !answeredWith(404)) {
      setResult(null);
      setError(
        'The lookup failed. The API may be rate limited (100 requests per hour) or unreachable. Try again in a moment.'
      );
    } else {
      setResult({ ip, isOwnIP, geo, dns: dns.data, security });
      if (!isOwnIP) setIpParam(ip);
    }
    setIsLoading(false);
  }, []);

  const detectOwnIP = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { ipv4 } = await apiFetch<IPResponse>(API_CONFIG.endpoints.ip);
      if (!ipv4 || !isValidIP(ipv4)) throw new Error('No public IP');
      await lookup(ipv4, true);
    } catch {
      setIsLoading(false);
      setError('We could not detect your IP address. Enter any IP address above to look it up.');
    }
  }, [lookup]);

  // On load: ?ip= deep link, legacy ?share= link (re-run live, never trust the payload), or the visitor's own IP
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let target = params.get('ip');
    const share = params.get('share');
    if (!target && share) {
      try {
        target = JSON.parse(atob(share)).ip ?? null;
      } catch {
        target = null;
      }
    }

    if (target && isValidIP(target)) {
      setIpInput(target.trim());
      lookup(target.trim());
    } else {
      detectOwnIP();
    }
  }, [lookup, detectOwnIP]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ip = ipInput.trim();
    if (!ip) {
      setError('Enter an IPv4 address (like 8.8.8.8) or an IPv6 address.');
      return;
    }
    if (!isValidIP(ip)) {
      setError(`"${ip}" is not a valid IPv4 or IPv6 address.`);
      return;
    }
    lookup(ip);
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.ip);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const geo = result?.geo.data;
  const security = result?.security.data;
  const location = geo ? [geo.city, geo.region, geo.country].filter(Boolean).join(', ') : null;

  return (
    <div className="section-container">
      <header className="max-w-2xl">
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">IP Address Lookup</h1>
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
          Location, network, reverse DNS, and Tor or hosting signals for any public IPv4 or IPv6 address.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="mt-8 max-w-2xl" noValidate>
        <label htmlFor="ip-input" className="text-sm font-medium text-foreground">
          IP address
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="ip-input"
              type="text"
              inputMode="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="8.8.8.8 or 2001:4860:4860::8888"
              value={ipInput}
              onChange={(e) => setIpInput(e.target.value)}
              aria-invalid={Boolean(error && !result)}
              aria-describedby={error ? 'ip-error' : undefined}
              className="h-12 w-full rounded-md border border-input bg-card pl-10 pr-3 font-mono text-[15px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-[15px] font-medium text-primary-foreground hover:bg-primary/95 active:translate-y-px disabled:opacity-60 transition-colors"
          >
            {isLoading && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
            Look up
          </button>
        </div>
        {error && (
          <p id="ip-error" role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
      </form>

      <div className="mt-10" aria-live="polite" aria-busy={isLoading}>
        {isLoading && <ResultSkeleton />}

        {!isLoading && !result && error && (
          <button
            type="button"
            onClick={() => (ipInput.trim() && isValidIP(ipInput) ? lookup(ipInput.trim()) : detectOwnIP())}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline underline-offset-4"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            Try again
          </button>
        )}

        {!isLoading && result && (
          <section className="rounded-lg border border-border bg-card overflow-hidden" aria-label="Lookup result">
            <div className="p-6 sm:p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="text-sm text-muted-foreground">
                    {result.isOwnIP ? 'Your IP address' : 'Lookup result'}
                  </h2>
                  <p
                    className={`mt-1 font-mono font-medium tracking-tight text-foreground break-all ${
                      result.ip.includes(':') ? 'text-xl sm:text-2xl' : 'text-3xl sm:text-4xl'
                    }`}
                  >
                    {result.ip}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy IP'}
                  </button>
                  <ExportActions ip={result.ip} geo={result.geo.data} dns={result.dns} security={result.security.data} />
                </div>
              </div>

              <div className="mt-6">
                <SecurityVerdict security={result.security} />
              </div>
            </div>

            <div className="grid border-t border-border lg:grid-cols-2">
              <div className="p-6 sm:p-8 lg:border-r lg:border-border">
                <h3 className="text-sm font-medium text-foreground mb-2">Location and network</h3>
                <dl>
                  {geo ? (
                    <>
                      <Row label="Location">
                        {location || 'Unknown'}
                        {geo.countryCode && <span className="text-muted-foreground"> ({geo.countryCode})</span>}
                      </Row>
                      <Row label="Coordinates" mono>
                        {geo.lat.toFixed(4)}, {geo.lon.toFixed(4)}
                      </Row>
                      <Row label="Timezone" mono>{geo.timezone || 'Unknown'}</Row>
                      <Row label="ISP or network">{geo.isp || 'Unknown'}</Row>
                    </>
                  ) : (
                    <Row label="Location">
                      {result.geo.errorStatus === 404
                        ? 'This address is not in our location database'
                        : 'Location data is temporarily unavailable'}
                    </Row>
                  )}
                  {security?.asn && <Row label="ASN" mono>{security.asn}</Row>}
                  {security?.org && security.org !== geo?.isp && <Row label="Organization">{security.org}</Row>}
                  <Row label="Hostname" mono>{result.dns ? result.dns.hostname || 'No PTR record' : 'Unavailable'}</Row>
                  {result.dns?.ptrRecords && result.dns.ptrRecords.length > 1 && (
                    <Row label="PTR records" mono>{result.dns.ptrRecords.join(', ')}</Row>
                  )}
                </dl>

                <h3 className="mt-8 text-sm font-medium text-foreground mb-3">Privacy signals</h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  <Signal label="VPN" value={security?.isVPN} />
                  <Signal label="Proxy" value={security?.isProxy} />
                  <Signal label="Tor" value={security?.isTor} />
                  <Signal label="Hosting" value={security?.isHosting} unknown={security ? HOSTING_UNKNOWN : undefined} />
                </ul>
                <DataAttribution className="mt-6" />
              </div>

              <div className="relative min-h-[280px] border-t border-border bg-muted lg:border-t-0">
                {geo ? (
                  <div className="absolute inset-0">
                    <LocationMap key={result.ip} lat={geo.lat} lng={geo.lon} location={location || undefined} embedded />
                  </div>
                ) : (
                  <div className="flex h-full min-h-[280px] items-center justify-center text-sm text-muted-foreground">
                    No location to map
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
