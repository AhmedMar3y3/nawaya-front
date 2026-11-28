import React, { useState, useLayoutEffect, useRef } from 'react';
import { useUser } from '../context/UserContext';

/**
 * Thin scrolling notification bar fixed at the very top of the page, above the header.
 * Messages come from the dashboard (settings.ticker_messages). When there are none, nothing is rendered.
 */
const NotificationTicker: React.FC = () => {
  const { drhopeData } = useUser();
  const [paused, setPaused] = useState(false);
  // The ticker is fixed above the header. It publishes its height so the header can sit right below it
  // (--nawaya-ticker-h) and the page content can start below both (--nawaya-ticker-pad).
  const barRef = useRef<HTMLDivElement>(null);
  const hasMessages = (drhopeData.tickerMessages || []).some(m => m && m.trim());
  useLayoutEffect(() => {
    const root = document.documentElement;
    const reset = () => { root.style.setProperty('--nawaya-ticker-h', '0px'); root.style.setProperty('--nawaya-ticker-pad', '0px'); };
    if (!hasMessages) { reset(); return; }
    const update = () => {
      const bar = barRef.current;
      if (!bar) return;
      const t = bar.offsetHeight;
      const h = document.querySelector('header') as HTMLElement | null;
      // The fixed header is taller on phones; the page already reserves 96px for it.
      const menus = parseFloat(getComputedStyle(root).getPropertyValue('--nawaya-menus-h')) || 0; // already added to the page padding
      const extra = h ? Math.max(0, h.offsetHeight - menus - 96) : 0;
      root.style.setProperty('--nawaya-ticker-h', `${t}px`);
      root.style.setProperty('--nawaya-ticker-pad', `${t + extra}px`);
    };
    update();
    window.addEventListener('resize', update);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    if (ro) { if (barRef.current) ro.observe(barRef.current); const header = document.querySelector('header'); if (header) ro.observe(header); }
    return () => { window.removeEventListener('resize', update); ro?.disconnect(); reset(); };
  }, [hasMessages]);
  const messages = (drhopeData.tickerMessages || []).filter(m => m && m.trim());
  if (messages.length === 0) return null;

  const items = [...messages, ...messages];

  return (
    <div ref={barRef} className="fixed top-0 left-0 right-0 z-50 overflow-hidden bg-[#2e1065] text-white border-b border-white/10" role="region" aria-label="شريط الإشعارات">
      <style>{`
        @keyframes nawaya-ticker { from { transform: translateX(0); } to { transform: translateX(50%); } }
        .nawaya-ticker-track { display: inline-flex; white-space: nowrap; animation: nawaya-ticker 40s linear infinite; }
        .nawaya-ticker-wrap:hover .nawaya-ticker-track { animation-play-state: paused; }
      `}</style>
      <div className="nawaya-ticker-wrap flex items-center">
        <div className="flex-1 overflow-hidden py-3 sm:py-2">
          <div className="nawaya-ticker-track" style={{ animationPlayState: paused ? 'paused' : undefined }}>
            {items.map((m, i) => (
              <span key={i} className="inline-flex items-center gap-2 px-8 text-[15px] sm:text-sm font-bold sm:font-semibold text-white">
                <span className="w-2 h-2 sm:w-1.5 sm:h-1.5 rounded-full bg-pink-300 inline-block"></span>
                {m}
              </span>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPaused(p => !p)}
          aria-pressed={paused}
          className="flex-shrink-0 mx-3 text-xs sm:text-[11px] font-bold text-white border border-white/20 rounded-lg px-4 py-1.5 sm:px-3 sm:py-0.5 bg-[#2e1065] hover:bg-[#581c87] transition-colors"
        >
          {paused ? 'تشغيل' : 'إيقاف'}
        </button>
      </div>
    </div>
  );
};

export default NotificationTicker;
