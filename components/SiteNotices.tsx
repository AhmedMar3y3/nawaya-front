import React, { useEffect, useRef, useState } from 'react';
import { useUser } from '../context/UserContext';
import { activeDiscounts } from '../publicNavigation';
import { SparklesIcon } from './icons';
import { followRoute } from './Header';
import './public-shell.css';
import './public-redesign.css';

interface Props { onRoute: (path: string) => void }

export default function SiteNotices({ onRoute }: Props) {
  const { publicSettings, cairoDate } = useUser();
  const [paused, setPaused] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Phones: the notices sit at the very top of the page, above the header, and scroll away with the page.
  // Desktop: they stay below the header (normal flow).
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const root = document.documentElement;
    const mq = window.matchMedia('(max-width: 767px)');
    const apply = () => {
      if (!mq.matches) {
        el.style.cssText = '';
        root.style.setProperty('--nawaya-ticker-h', '0px');
        root.style.setProperty('--nawaya-ticker-pad', '0px');
        return;
      }
      const h = el.offsetHeight;
      const y = Math.min(Math.max(window.scrollY, 0), h);
      el.style.position = 'fixed';
      el.style.top = '0';
      el.style.left = '0';
      el.style.right = '0';
      el.style.zIndex = '40';
      el.style.transform = `translateY(${-y}px)`;
      root.style.setProperty('--nawaya-ticker-h', `${h - y}px`);
      root.style.setProperty('--nawaya-ticker-pad', `${h}px`);
    };
    apply();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(apply) : null;
    ro?.observe(el);
    window.addEventListener('scroll', apply, { passive: true });
    window.addEventListener('resize', apply);
    mq.addEventListener?.('change', apply);
    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', apply);
      window.removeEventListener('resize', apply);
      mq.removeEventListener?.('change', apply);
      el.style.cssText = '';
      root.style.setProperty('--nawaya-ticker-h', '0px');
      root.style.setProperty('--nawaya-ticker-pad', '0px');
    };
  }, []);
  const announcements = publicSettings.announcements.filter(item => item.is_enabled && item.text?.trim());
  const offers = activeDiscounts(publicSettings, cairoDate);
  const featuredOffer = offers[0];
  const offerTitle = featuredOffer?.title || 'خصم على الورش';
  const titleHasPercentage = /[0-9٠-٩۰-۹]\s*[%٪]|[%٪]\s*[0-9٠-٩۰-۹]/.test(offerTitle);
  const group = (duplicate = false) => (
    <ul className={duplicate ? 'nawaya-ticker-copy' : undefined} aria-hidden={duplicate || undefined}>
      {announcements.map(item => <li key={item.id}><span dir="auto">{item.text}</span></li>)}
    </ul>
  );

  return <div ref={wrapRef}>
    {offers.length > 0 && <div className="nawaya-offer-strip">
      <div className="nawaya-offer-inner">
        <span className="nawaya-offer-copy"><SparklesIcon className="h-5 w-5 shrink-0" /> <span>{offerTitle}{!titleHasPercentage && <> · <bdi>{featuredOffer.percentage}٪</bdi></>} · حتى <bdi>{featuredOffer.end_date}</bdi></span></span>
        <a href="/offers" className="nawaya-offer-action" onClick={event => followRoute(event, onRoute)}>
          {offers.length > 1 ? `عرض جميع العروض (${offers.length})` : 'عرض الورش المشمولة'}
        </a>
      </div>
    </div>}
    {announcements.length > 0 && <div className="nawaya-ticker nawaya-announcement-strip" data-paused={paused}>
      <div className="nawaya-ticker-viewport">
        <div className="nawaya-ticker-track">{group()}{group(true)}</div>
      </div>
      <button type="button" className="nawaya-ticker-toggle" aria-label={paused ? 'استئناف الإعلانات' : 'إيقاف الإعلانات'}
        title={paused ? 'استئناف الإعلانات' : 'إيقاف الإعلانات'} onClick={() => setPaused(value => !value)}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d={paused ? 'm9 5 11 7-11 7z' : 'M9 5v14M15 5v14'} />
        </svg>
      </button>
    </div>}
  </div>;
}

