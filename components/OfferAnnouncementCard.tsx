import React, { useEffect, useState } from 'react';
import { useUser } from '../context/UserContext';
import { activeDiscounts } from '../publicNavigation';
import { SparklesIcon, ArrowLeftIcon } from './icons';

interface Props { onOpenOffers: () => void }

type Badge =
  | { kind: 'percent'; value: string }
  | { kind: 'date'; day: string; month: string }
  | { kind: 'sparkles' };

interface Slide {
  key: string;
  tag: string;
  title: string;
  line: React.ReactNode;
  badge: Badge;
  button: string;
  demo?: boolean;
}

// Shows what is currently announced: the dashboard offer(s) (title, percentage, end date).
// It disappears by itself when the offer's end date has passed (same rule used by the old top strip).
function daysLeftText(endDate: string, today: string) {
  const days = Math.round((Date.parse(endDate) - Date.parse(today)) / 86400000);
  if (!Number.isFinite(days)) return '';
  if (days <= 0) return 'ينتهي اليوم';
  if (days === 1) return 'يتبقى يوم واحد';
  if (days === 2) return 'يتبقى يومان';
  if (days <= 10) return `يتبقى ${days} أيام`;
  return `يتبقى ${days} يومًا`;
}

const OfferAnnouncementCard: React.FC<Props> = ({ onOpenOffers }) => {
  const { publicSettings, cairoDate } = useUser();
  const offers = activeDiscounts(publicSettings, cairoDate);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const slides: Slide[] = [];
  offers.forEach(offer => {
    const title = offer.title || 'خصم على الورش';
    const titleHasPercentage = /[0-9٠-٩۰-۹]\s*[%٪]|[%٪]\s*[0-9٠-٩۰-۹]/.test(title);
    const left = daysLeftText(offer.end_date, cairoDate);
    slides.push({
      key: `offer-${offer.id}`,
      tag: 'عرض لفترة محدودة',
      title,
      line: <>ينتهي العرض في <bdi className="text-white">{offer.end_date}</bdi>{left && <span className="text-fuchsia-300"> · {left}</span>}</>,
      badge: titleHasPercentage ? { kind: 'sparkles' } : { kind: 'percent', value: `${offer.percentage}٪` },
      button: 'اكتشفي الورش المشمولة',
    });
  });
  // Design sample only: appears with `npm run dev`, never in the production build.
  if ((import.meta as any).env?.DEV) {
    slides.push({
      key: 'demo-meeting',
      tag: 'لقاء مباشر · نموذج تجريبي',
      title: 'لقاء دكتور هوب عبر زوم',
      line: <>الخميس ٥ ديسمبر · ٨:٠٠ مساءً بتوقيت الإمارات <span className="text-fuchsia-300">· يبدأ بعد ٣ أيام</span></>,
      badge: { kind: 'date', day: '٥', month: 'ديسمبر' },
      button: 'احجزي مقعدك',
      demo: true,
    });
  }

  const count = slides.length;
  useEffect(() => {
    if (count < 2 || paused) return;
    const t = window.setInterval(() => setIndex(i => (i + 1) % count), 6000);
    return () => window.clearInterval(t);
  }, [count, paused]);

  if (count === 0) return null;
  const active = index % count;

  return (
    <section
      aria-label="إعلانات"
      className="my-3 sm:my-5 bg-theme-header-gradient rounded-3xl border border-fuchsia-500/50 shadow-xl shadow-fuchsia-900/30 relative overflow-hidden"
      dir="rtl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="absolute -top-12 -left-12 w-40 h-40 rounded-full bg-fuchsia-500/20 blur-3xl pointer-events-none"></div>

      <div className="relative z-10 grid">
        {slides.map((slide, i) => (
          <div
            key={slide.key}
            aria-hidden={i !== active}
            className={`col-start-1 row-start-1 flex flex-wrap md:flex-nowrap items-center gap-3 md:gap-5 p-3 sm:p-4 ${count > 1 ? 'pb-8 sm:pb-8' : ''} transition-opacity duration-700 ${i === active ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          >
            {/* Badge circle (right in RTL) */}
            <div className="flex-shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-white shadow-lg shadow-fuchsia-900/40 flex flex-col items-center justify-center text-center rotate-3">
              {slide.badge.kind === 'percent' && (
                <>
                  <span className="text-2xl md:text-3xl font-black text-fuchsia-600 leading-none"><bdi>{slide.badge.value}</bdi></span>
                  <span className="text-sm font-black text-slate-700 mt-0.5">خصم</span>
                </>
              )}
              {slide.badge.kind === 'date' && (
                <>
                  <span className="text-3xl md:text-4xl font-black text-fuchsia-600 leading-none">{slide.badge.day}</span>
                  <span className="text-sm font-black text-slate-700 mt-0.5">{slide.badge.month}</span>
                </>
              )}
              {slide.badge.kind === 'sparkles' && <SparklesIcon className="w-9 h-9 md:w-10 md:h-10 text-fuchsia-500" />}
            </div>

            {/* Text */}
            <div className="flex-1 min-w-0 text-right space-y-1">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/10 border border-fuchsia-400/40 text-fuchsia-200 font-bold text-sm">
                <SparklesIcon className="w-4 h-4" />
                {slide.tag}
              </span>
              <h2 className="text-lg md:text-2xl font-black text-white leading-tight">{slide.title}</h2>
              <p className="text-sm md:text-base font-bold text-slate-200">{slide.line}</p>
            </div>

            {/* Button (left in RTL) */}
            <button
              type="button"
              tabIndex={i === active ? 0 : -1}
              onClick={onOpenOffers}
              className="flex-shrink-0 w-full md:w-auto group/btn flex items-center justify-center gap-2 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-black py-2.5 px-6 rounded-full shadow-lg shadow-fuchsia-900/40 transition-all duration-300 hover:scale-105 active:scale-95 text-sm md:text-base"
            >
              <ArrowLeftIcon className="w-5 h-5 transform group-hover/btn:-translate-x-1 transition-transform" />
              <span>{slide.button}</span>
            </button>
          </div>
        ))}
      </div>

      {/* Dots */}
      {count > 1 && (
        <div className="absolute bottom-2.5 inset-x-0 z-20 flex items-center justify-center gap-2.5">
          {slides.map((slide, i) => (
            <button
              key={slide.key}
              type="button"
              aria-label={`الإعلان ${i + 1} من ${count}`}
              aria-current={i === active}
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all duration-300 ${i === active ? 'w-6 bg-fuchsia-400' : 'w-2 bg-white/40 hover:bg-white/70'}`}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default OfferAnnouncementCard;
