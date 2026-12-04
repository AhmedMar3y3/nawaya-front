import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../constants';
import { useUser } from '../context/UserContext';
import { Advertisement, advertisementDate, parseAdvertisements } from '../utils/advertisements';

export function useAdvertisements(revisit: string) {
  const { cairoDate } = useUser();
  const [items, setItems] = useState<Advertisement[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [retryAt, setRetryAt] = useState(0);
  const blockedUntil = useRef(0);
  useEffect(() => {
    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;
    async function refresh() {
      controller?.abort();
      clearTimeout(timer);
      setItems([]);
      if (Date.now() < blockedUntil.current) {
        setRetryAt(blockedUntil.current);
        setStatus('error');
        return;
      }
      controller = new AbortController();
      const current = controller;
      setStatus('loading');
      timer = setTimeout(() => current.abort(), 15000);
      try {
        const base = API_BASE_URL.replace(/\/+$/, '');
        const response = await fetch(base + (base.endsWith('/api') ? '/advertisements' : '/api/advertisements'), {
          headers: { Accept: 'application/json' }, signal: current.signal, cache: 'no-store',
        });
        if (!response.ok) {
          const retry = response.headers.get('Retry-After');
          const delay = retry ? (/^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now()) : 30000;
          blockedUntil.current = Date.now() + (Number.isFinite(delay) ? Math.max(1000, delay) : 30000);
          throw new Error(`Advertisements HTTP ${response.status}`);
        }
        if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Advertisements returned non-JSON content');
        const data = parseAdvertisements(await response.json());
        if (!disposed && controller === current) {
          setItems(data);
          setStatus('ready');
        }
      } catch (error) {
        if (disposed || controller !== current) return;
        console.error('Could not load advertisements', error);
        blockedUntil.current = Math.max(blockedUntil.current, Date.now() + 30000);
        setRetryAt(blockedUntil.current);
        setStatus('error');
      } finally { if (controller === current) clearTimeout(timer); }
    }
    void refresh();
    const visible = () => { if (document.visibilityState === 'visible') void refresh(); };
    document.addEventListener('visibilitychange', visible);
    return () => { disposed = true; controller?.abort(); clearTimeout(timer); document.removeEventListener('visibilitychange', visible); };
  }, [cairoDate, revisit, attempt]);
  return { items: items.filter(ad => ad.is_active && (!ad.start_date || advertisementDate(ad.start_date) <= cairoDate) && (!ad.end_date || advertisementDate(ad.end_date) >= cairoDate)), status, retryAt, retry: () => setAttempt(v => v + 1) };
}
