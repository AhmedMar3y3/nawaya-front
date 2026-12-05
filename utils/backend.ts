const productionHosts = new Set(['nawayaevent.com', 'www.nawayaevent.com']);

/** Select at runtime so the same deployment artifact works on either domain. */
export function backendForHostname(hostname: string): string {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return productionHosts.has(host)
    ? 'https://dashboard.nawayaevent.com'
    : 'https://staging.nawayaevent.com';
}
