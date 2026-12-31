import { motion, useReducedMotion } from 'framer-motion';
import { Copy, Check, ArrowRight, RotateCw } from 'lucide-react';
import { useState } from 'react';
import DataAttribution from './DataAttribution';
import LocationMap from './LocationMap';
import SecurityVerdict from './SecurityVerdict';
import { useIPData } from '@/hooks/useIPData';

const ease = [0.16, 1, 0.3, 1] as const;

const ReadoutSkeleton = () => (
  <div className="animate-pulse" aria-hidden="true">
    <div className="h-9 w-56 rounded-md bg-muted mb-6" />
    <div className="grid grid-cols-2 gap-x-6 gap-y-5">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i}>
          <div className="h-3 w-16 rounded bg-muted mb-2" />
          <div className="h-4 w-28 rounded bg-muted" />
        </div>
      ))}
    </div>
  </div>
);

const HeroSection = () => {
  const [copied, setCopied] = useState(false);
  const { data, isLoading, error } = useIPData();
  const reduce = useReducedMotion();

  // Always animate to the visible state: SSR renders the initial style,
  // so an empty prop set under reduced motion would leave it hidden.
  const enter = (delay: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 16 },
    animate: { opacity: 1, y: 0 },
    transition: reduce ? { duration: 0 } : { duration: 0.6, delay, ease },
  });

  const handleCopy = () => {
    if (!data) return;
    navigator.clipboard.writeText(data.ip);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const geo = data?.geo.data;
  const location = geo ? [geo.city, geo.country].filter(Boolean).join(', ') : null;
  const isLongIP = data?.ip.includes(':');

  return (
    <section className="pt-28 pb-12 md:pt-36 md:pb-16">
      <div className="section-container">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16 items-center">
          {/* Message */}
          <div>
            <h1
              className="text-4xl md:text-5xl lg:text-[3.5rem] font-semibold tracking-tight leading-[1.05] text-foreground text-balance"
            >
              Free IP Lookup Tool.{' '}
              <span className="text-muted-foreground">Know Your IP Address.</span>
            </h1>

            <p
              className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-[46ch]"
            >
              Your public IP, location and network, detected the moment this page loads. No account, no ads.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row gap-3">
              <a
                href="/ip-lookup"
                className="group inline-flex items-center justify-center gap-2 px-5 py-3 text-[15px] font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/95 active:translate-y-px transition-colors"
              >
                Try IP Lookup
                <ArrowRight className="w-4 h-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
              </a>
              <a
                href="/api-docs"
                className="inline-flex items-center justify-center px-5 py-3 text-[15px] font-medium rounded-md border border-border text-foreground hover:bg-secondary active:translate-y-px transition-colors"
              >
                View API Docs
              </a>
            </div>
          </div>

          {/* Live readout */}
          <motion.div
            {...enter(0.1)}
            className="rounded-lg border border-border bg-card overflow-hidden shadow-[0_24px_48px_-24px_hsl(var(--foreground)/0.18)]"
          >
            <div className="p-6 sm:p-7">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm text-muted-foreground">Your IP address</h2>
                <button
                  onClick={handleCopy}
                  disabled={!data}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-40 disabled:pointer-events-none transition-colors"
                  aria-label="Copy IP address"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div aria-live="polite" aria-busy={isLoading}>
                {isLoading && <ReadoutSkeleton />}

                {error && !isLoading && (
                  <div className="py-2">
                    <p className="text-sm text-destructive">
                      We could not detect your IP address. Your network or an extension may be blocking the request.
                    </p>
                    <button
                      onClick={() => window.location.reload()}
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      Try again
                    </button>
                  </div>
                )}

                {data && !isLoading && !error && (
                  <>
                    <p
                      className={`font-mono font-medium tracking-tight text-foreground break-all ${
                        isLongIP ? 'text-lg sm:text-xl' : 'text-3xl sm:text-4xl'
                      }`}
                    >
                      {data.ip}
                    </p>

                    {geo ? (
                      <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                        <div>
                          <dt className="text-muted-foreground">Location</dt>
                          <dd className="mt-0.5 text-foreground">{location || 'Unknown'}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">ISP or network</dt>
                          <dd className="mt-0.5 text-foreground truncate" title={geo.isp ?? undefined}>{geo.isp || 'Unknown'}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Timezone</dt>
                          <dd className="mt-0.5 font-mono text-[13px] text-foreground">{geo.timezone || 'Unknown'}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Coordinates</dt>
                          <dd className="mt-0.5 font-mono text-[13px] text-foreground">
                            {geo.lat.toFixed(2)}, {geo.lon.toFixed(2)}
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <p className="mt-6 text-sm text-muted-foreground">
                        {data.geo.errorStatus === 404
                          ? 'This address is not in our location database.'
                          : 'Location data is temporarily unavailable. Try again later.'}
                      </p>
                    )}


                    <div className="mt-6">
                      <SecurityVerdict security={data.security} />
                    </div>
                    <DataAttribution className="mt-4" />
                  </>
                )}
              </div>
            </div>

            <div className="h-40 sm:h-44 border-t border-border bg-muted">
              {geo && !isLoading && <LocationMap lat={geo.lat} lng={geo.lon} location={location || undefined} embedded />}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
