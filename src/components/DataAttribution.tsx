/** Credit required by the DB-IP Lite license (CC BY 4.0) wherever its data is shown or exported. */
export const ATTRIBUTION =
  'IP Geolocation by DB-IP (https://db-ip.com). Time zones based on GeoNames (https://www.geonames.org).';

export default function DataAttribution({ className = '' }: { className?: string }) {
  return (
    <p className={`text-xs text-muted-foreground ${className}`}>
      <a
        href="https://db-ip.com"
        target="_blank"
        rel="noopener"
        className="underline underline-offset-4 hover:text-foreground transition-colors"
      >
        IP Geolocation by DB-IP
      </a>
    </p>
  );
}
