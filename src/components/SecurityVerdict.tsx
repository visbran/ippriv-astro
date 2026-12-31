import { Info, Server, ShieldAlert, ShieldCheck, ShieldQuestionMark } from 'lucide-react';
import type { Outcome } from '@/config/api';
import type { SecurityResponse } from '@/types/api';

const views = {
  alert: { Icon: ShieldAlert, box: 'bg-destructive/10 text-destructive', icon: '' },
  clear: { Icon: ShieldCheck, box: 'bg-accent text-accent-foreground', icon: '' },
  hosting: { Icon: Server, box: 'bg-secondary text-foreground', icon: 'text-muted-foreground' },
  info: { Icon: Info, box: 'bg-secondary text-foreground', icon: 'text-muted-foreground' },
  unavailable: { Icon: ShieldQuestionMark, box: 'bg-secondary text-foreground', icon: 'text-muted-foreground' },
};

function describe({ data, errorStatus }: Outcome<SecurityResponse>): { view: keyof typeof views; text: string } {
  if (!data) {
    return {
      view: 'unavailable',
      text:
        errorStatus === 404
          ? 'This address is not in our database, so its network was not checked.'
          : 'Security data unavailable. VPN, proxy, Tor and hosting were not checked.',
    };
  }

  const { isVPN, isProxy, isTor, isHosting } = data;
  const unchecked = [isVPN == null && 'VPNs', isProxy == null && 'proxies'].filter(Boolean).join(' or ');
  const notChecked = unchecked && ` We do not check for ${unchecked}.`;

  // Datacenter ranges are often also tagged as proxies (public resolvers, cloud hosts): treat
  // proxy + hosting as a hosting verdict unless VPN or Tor is also detected.
  const masked = [isVPN && 'VPN', isProxy && !isHosting && 'proxy', isTor && 'Tor exit node'].filter(Boolean);
  if (masked.length) {
    const hosting = isHosting ? ' It also belongs to a hosting or datacenter network.' : '';
    return {
      view: 'alert',
      text: `Flagged as ${masked.join(', ')}. The real user behind this IP is likely somewhere else.${hosting}`,
    };
  }
  if (isHosting) {
    const proxy = isProxy ? ' Also flagged as a proxy, which is common for datacenter addresses.' : '';
    return {
      view: 'hosting',
      text: `Hosting or datacenter network. Many VPNs use these networks, and so do servers and cloud services: this is a hint, not proof of a VPN.${proxy}`,
    };
  }
  if (isTor == null) {
    return { view: 'info', text: `Not a known hosting network. Tor was not checked for this address.${notChecked}` };
  }
  if (unchecked) return { view: 'info', text: `Not a known Tor exit node or hosting network.${notChecked}` };
  return { view: 'clear', text: 'No VPN, proxy, Tor or hosting signal detected.' };
}

export default function SecurityVerdict({ security }: { security: Outcome<SecurityResponse> }) {
  const { view, text } = describe(security);
  const { Icon, box, icon } = views[view];
  return (
    <div className={`flex items-start gap-2.5 rounded-md px-3.5 py-3 text-sm ${box}`}>
      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${icon}`} aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
