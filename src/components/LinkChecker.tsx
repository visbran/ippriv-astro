import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CircleHelp, Info, Loader2, TriangleAlert } from 'lucide-react';
import {
  checkLink,
  getLinkVerdict,
  type LinkCheck,
  type LinkCheckFailure,
  type LinkSignal,
  type LinkVerdict,
} from '@/utils/linkCheck';

const VERDICTS: Record<LinkVerdict, { tone: 'info' | 'warning' | 'unknown'; title: string; text: string }> = {
  'ip-logger': {
    tone: 'warning',
    title: 'This link goes through a known IP logger',
    text: 'Whoever created it can record the IP address and browser of anyone who opens it. Do not open it, even if the final page looks normal.',
  },
  'hidden-destination': {
    tone: 'warning',
    title: 'This link hides its real destination',
    text: 'It contains an @ sign before the site name. Everything before that sign is only decoration, a common trick to imitate a trusted site. We did not visit the address after it.',
  },
  'raw-ip': {
    tone: 'warning',
    title: 'This link leads to a bare IP address',
    text: 'Public websites normally use a name. A number instead of a name is unusual in a message or an email. We did not visit it.',
  },
  internal: {
    tone: 'warning',
    title: 'This link leads to a private network address',
    text: 'It points to a device or service on a local network, not to a public website. It should not appear in a link from someone you do not know. We did not visit it.',
  },
  lookalike: {
    tone: 'warning',
    title: 'This link uses a name with special characters',
    text: 'A name that starts with "xn--" contains non-English letters. Many are legitimate, but some imitate a known brand with letters that look the same. Compare it with the address you expected.',
  },
  'other-site': {
    tone: 'info',
    title: 'This link leads to a different site',
    text: 'Check that the final site below is the one you expected. We found no warning sign in the addresses, but that does not mean that the page is safe.',
  },
  'same-site': {
    tone: 'info',
    title: 'This link stays on the site it shows',
    text: 'Check the spelling of the site name below. We found no warning sign in the address, but that does not mean that the page is safe.',
  },
  'not-forwarded': {
    tone: 'unknown',
    title: 'The short link did not reveal its destination',
    text: 'It may show a preview or a waiting page first, or forward you with JavaScript, which we do not run. We cannot tell where it leads.',
  },
  'error-page': {
    tone: 'unknown',
    title: 'The last site answered with an error',
    text: 'The page may be gone, or the site may block automated visits. You could get a different result in your browser, including another redirect.',
  },
  refused: {
    tone: 'unknown',
    title: 'We do not visit this kind of address',
    text: 'We only follow ordinary web links, on standard ports, to sites other than our own.',
  },
  'too-many-redirects': {
    tone: 'unknown',
    title: 'This link redirects too many times',
    text: 'We stopped after five redirects without reaching a final page. Ordinary links rarely need that many.',
  },
  timeout: {
    tone: 'unknown',
    title: 'The site took too long to answer',
    text: 'We stopped waiting, so we cannot tell where the link leads. Try again later.',
  },
  unreachable: {
    tone: 'unknown',
    title: 'We could not reach the site',
    text: 'The name may not exist, or the site may be down or refusing our visit. Check the spelling, then try again.',
  },
};

const TONES = {
  info: { icon: Info, className: 'bg-secondary text-foreground' },
  warning: { icon: TriangleAlert, className: 'bg-destructive/10 text-destructive' },
  unknown: { icon: CircleHelp, className: 'bg-secondary text-foreground' },
};

const SIGNALS: Record<LinkSignal, string> = {
  'ip-logger': 'Known IP logger',
  shortener: 'Link shortener',
  punycode: 'Special characters in the name',
  'ip-address': 'IP address instead of a name',
  credentials: 'Misleading text before the site name',
  'insecure-http': 'Not encrypted (http)',
};

const MAX_SHOWN = 300;

/** Shown as text on purpose: this page must not offer a click on a suspicious link. */
const Address = ({ url }: { url: string }) => (
  <span className="font-mono text-[13px] break-all">
    {url.slice(0, MAX_SHOWN)}
    {url.length > MAX_SHOWN && (
      <span className="text-muted-foreground"> ... ({url.length - MAX_SHOWN} more characters)</span>
    )}
  </span>
);

const hopStatus = (check: LinkCheck, index: number) => {
  const { status } = check.hops[index];
  if (status !== null) return index < check.hops.length - 1 ? `Redirects (${status})` : `Answered (${status})`;
  if (check.outcome === 'timeout') return 'No answer in time';
  if (check.outcome === 'unreachable') return 'Not reachable';
  return 'Not visited';
};

const Result = ({ check }: { check: LinkCheck }) => {
  const verdict = getLinkVerdict(check);
  const { tone, title, text } = VERDICTS[verdict];
  const { icon: Icon, className } = TONES[tone];
  const last = check.hops[check.hops.length - 1];

  return (
    <section
      className="rounded-lg border border-border bg-card p-6 sm:p-8"
      aria-label="Link check result"
      data-verdict={verdict}
    >
      <div className={`flex items-start gap-3 rounded-md px-4 py-3.5 ${className}`}>
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <h2 className="font-medium">{title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-foreground">{text}</p>
        </div>
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        {check.outcome === 'completed' ? 'Final site' : 'Last site in the chain'}
      </p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-foreground break-all">{last.host}</p>

      <h3 className="mt-6 text-sm font-medium text-foreground">Addresses in order</h3>
      <ol className="mt-1">
        {check.hops.map((hop, index) => (
          <li key={index} className="border-b border-border py-3 text-sm text-foreground last:border-b-0">
            <Address url={hop.url} />
            <p className="mt-1 text-muted-foreground">
              {[hopStatus(check, index), ...hop.signals.map((signal) => SIGNALS[signal] ?? signal)].join('. ')}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
};

const failureText = (failure: LinkCheckFailure) => {
  if (failure.kind === 'invalid') return 'This does not look like a web link. Paste the full address, such as https://example.com/page.';
  if (failure.kind === 'rate-limited') {
    const { minutes } = failure;
    return `You have reached the limit of 20 checks per hour. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
  }
  return 'The link checker is not available right now. The link was not checked. Try again in a few minutes.';
};

export default function LinkChecker() {
  // Until React takes over, submitting the form would put the link in the page address
  const [isReady, setIsReady] = useState(false);
  useEffect(() => setIsReady(true), []);

  const [link, setLink] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [check, setCheck] = useState<LinkCheck | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (check) resultRef.current?.scrollIntoView({ block: 'nearest' });
  }, [check]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isRunning) return;

    setCheck(null);
    if (!link.trim()) {
      setError('Paste a link first.');
      inputRef.current?.focus();
      return;
    }

    setError(null);
    setIsRunning(true);
    const answer = await checkLink(link.trim());
    if ('kind' in answer) setError(failureText(answer));
    else setCheck(answer);
    setIsRunning(false);
  };

  return (
    <div className="section-container">
      <header className="max-w-2xl">
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">Suspicious Link Checker</h1>
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
          See where a link really goes before you open it. We follow its redirects for you and point out known IP
          loggers, link shorteners and misleading addresses.
        </p>
      </header>

      <form onSubmit={handleSubmit} method="post" className="mt-8 max-w-2xl" noValidate>
        <label htmlFor="link-input" className="text-sm font-medium text-foreground">
          Link to check
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            ref={inputRef}
            id="link-input"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={2048}
            placeholder="https://bit.ly/..."
            value={link}
            onChange={(event) => setLink(event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'link-error link-notice' : 'link-notice'}
            className="h-12 w-full min-w-0 shrink-0 rounded-md sm:w-auto sm:flex-1 border border-input bg-card px-3 font-mono text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            disabled={!isReady}
            aria-disabled={isRunning}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-6 text-[15px] font-medium text-primary-foreground hover:bg-primary/95 active:translate-y-px disabled:opacity-60 aria-disabled:cursor-wait transition-colors sm:w-auto sm:min-w-36"
          >
            {isRunning && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
            {!isReady ? 'Loading...' : isRunning ? 'Checking...' : 'Check link'}
          </button>
        </div>
        {error && (
          <p id="link-error" role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <noscript>
          <p className="mt-3 text-sm text-foreground">This tool needs JavaScript.</p>
        </noscript>
        <p id="link-notice" className="mt-3 text-sm text-muted-foreground leading-relaxed">
          <strong className="font-medium text-foreground">Our server really opens the link.</strong> Do not paste a
          personal or single-use link, such as a password reset, sign-in or unsubscribe link: it could be used up or
          take effect. We do not store the links you check.{' '}
          <a href="/privacy#data-we-process" className="text-primary underline underline-offset-4">
            Privacy details
          </a>
        </p>
      </form>

      <div className={`mt-10 max-w-3xl ${isRunning || check ? 'min-h-[420px] sm:min-h-[340px]' : ''}`}>
        <p role="status" className={isRunning ? 'mb-4 text-sm text-muted-foreground' : 'sr-only'}>
          {isRunning && 'Following the link. This can take up to 15 seconds.'}
          {check && `Check finished. ${VERDICTS[getLinkVerdict(check)].title}.`}
        </p>
        {isRunning && (
          <div className="rounded-lg border border-border bg-card p-6 sm:p-8 motion-safe:animate-pulse" aria-hidden="true">
            <div className="h-32 rounded-md bg-muted sm:h-20" />
            <div className="mt-6 h-7 w-1/2 rounded bg-muted" />
            <div className="mt-8 h-10 rounded bg-muted" />
          </div>
        )}
        {check && (
          <div ref={resultRef} className="scroll-mt-24 scroll-mb-4">
            <Result check={check} />
          </div>
        )}
      </div>
    </div>
  );
}
