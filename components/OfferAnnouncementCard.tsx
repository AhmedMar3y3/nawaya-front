import React, { useEffect, useState } from 'react';
import './offer-announcement.css';
import { useUser } from '../context/UserContext';
import { useAdvertisements } from '../hooks/useAdvertisements';
import { advertisementDestination } from '../utils/advertisements';
import { OCCASION_SYMBOLS, previewOccasionAd } from './occasionSymbols';
import { SparklesIcon, ArrowLeftIcon, BellIcon, StarIcon, GiftIcon, LightBulbIcon, CalendarIcon, ClockIcon, HeartIcon, AcademicCapIcon, TagIcon, PlayCircleIcon, UsersIcon, CheckCircleIcon } from './icons';

interface Props { onRoute: (path: string) => void; onOpenWorkshop: (id: number) => void; revisit: string }

type Badge =
  | { kind: 'percent'; value: string }
  | { kind: 'date'; day: string; month: string }
  | { kind: 'icon'; Icon: React.ComponentType<{ className?: string }> };

interface Slide {
  key: string;
  tag: string;
  title: string;
  line: React.ReactNode;
  badge: Badge;
  button: string;
  destination: string | number | null;
  greeting?: boolean;
  symbol?: string;
}

// Expiry uses Cairo calendar days, matching the advertisements endpoint.
function daysLeftText(endDate: string, today: string) {
  const days = Math.round((Date.parse(endDate) - Date.parse(today)) / 86400000);
  if (!Number.isFinite(days)) return '';
  if (days <= 0) return 'ينتهي اليوم';
  if (days === 1) return 'يتبقى يوم واحد';
  if (days === 2) return 'يتبقى يومان';
  if (days <= 10) return `يتبقى ${days} أيام`;
  return `يتبقى ${days} يومًا`;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  bullhorn: BellIcon, star: StarIcon, gift: GiftIcon, bolt: LightBulbIcon,
  calendar: CalendarIcon, clock: ClockIcon, heart: HeartIcon, 'graduation-cap': AcademicCapIcon,
  tag: TagIcon, 'play-circle': PlayCircleIcon, users: UsersIcon, 'check-circle': CheckCircleIcon,
};
const labels: Record<string, string> = { greeting: 'تهنئة', discount: 'عرض لفترة محدودة', live: 'بث مباشر', upcoming_workshop: 'ورشة قادمة', public: 'إعلان عام' };
const dateFormat = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', timeZone: 'UTC' });

const OfferAnnouncementCard: React.FC<Props> = ({ onRoute, onOpenWorkshop, revisit }) => {
  const { cairoDate } = useUser();
  const { items: fetchedItems, status: fetchedStatus, retryAt, retry } = useAdvertisements(revisit);
  // Dev-only preview of an occasion greeting: ?preview_occasion=qatar|ramadan
  const previewKind = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('preview_occasion') : null;
  const previewAd = previewKind ? previewOccasionAd(previewKind) : null;
  const items = previewAd ? [previewAd] : fetchedItems;
  const status = previewAd ? 'ready' : fetchedStatus;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [rotationStopped, setRotationStopped] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (status !== 'error') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [status]);
  const allSlides: Slide[] = items.map(ad => {
    let badge: Badge = { kind: 'icon', Icon: BellIcon };
    const symbol = ad.badge_type === 'icon'
      ? ad.badge_value.split(/\s+/).map(token => token.replace(/^fa-/, '')).find(token => token in OCCASION_SYMBOLS)
      : undefined;
    const greeting = ad.type === 'greeting' || symbol !== undefined;
    if (ad.badge_type === 'discount_percentage' && ad.badge_value.trim() !== '' && Number.isFinite(Number(ad.badge_value)) && Number(ad.badge_value) >= 0 && Number(ad.badge_value) <= 100) {
      badge = { kind: 'percent', value: `${Number(ad.badge_value)}٪` };
    } else if (ad.badge_type === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(ad.badge_value) && Number.isFinite(Date.parse(ad.badge_value)) && new Date(ad.badge_value).toISOString().slice(0, 10) === ad.badge_value) {
      const parts = dateFormat.formatToParts(new Date(ad.badge_value + 'T12:00:00Z'));
      badge = { kind: 'date', day: parts.find(p => p.type === 'day')?.value || '', month: parts.find(p => p.type === 'month')?.value || '' };
    } else if (ad.badge_type === 'icon') {
      const name = ad.badge_value.split(/\s+/).map(token => token.replace(/^fa-/, '')).find(token => token in iconMap);
      badge = { kind: 'icon', Icon: name ? iconMap[name] : BellIcon };
    }
    return {
      key: String(ad.id), tag: greeting ? labels.greeting : (labels[ad.type] || labels.public), title: ad.title, greeting, symbol,
      line: greeting ? <>{ad.sub_title}</> : <>{ad.sub_title}{ad.end_date && <span className="block text-fuchsia-200 text-sm">ينتهي في <bdi>{ad.end_date}</bdi> · {daysLeftText(ad.end_date, cairoDate)}</span>}</>,
      badge, button: ad.button_text, destination: advertisementDestination(ad),
    };
  });
  // While an occasion greeting is active, it is shown alone (other announcements wait until it ends).
  const slides = allSlides.some(slide => slide.greeting) ? allSlides.filter(slide => slide.greeting) : allSlides;
  const count = slides.length;
  useEffect(() => {
    if (count < 2 || paused || rotationStopped) return;
    const t = window.setInterval(() => setIndex(i => (i + 1) % count), 6000);
    return () => window.clearInterval(t);
  }, [count, paused, rotationStopped]);

  if (status === 'loading') return <div className="my-3 sm:my-5 min-h-28 rounded-3xl bg-white/5 animate-pulse" role="status" aria-label="جاري تحميل الإعلانات" />;
  if (status === 'error') return <div className="my-3 text-center text-sm text-slate-300" role="status">تعذر تحميل الإعلانات <button type="button" disabled={now < retryAt} onClick={retry} className="underline disabled:opacity-50">إعادة المحاولة{now < retryAt ? ` (${Math.ceil((retryAt - now) / 1000)})` : ''}</button></div>;
  if (count === 0) return null;
  const active = index % count;

  return (
    <section
      aria-label="إعلانات"
      className="my-3 sm:my-5 bg-theme-header-gradient rounded-3xl border border-fuchsia-500/50 shadow-xl shadow-fuchsia-900/30 relative overflow-hidden"
      dir="rtl"
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setPaused(false); }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="absolute -top-12 -left-12 w-40 h-40 rounded-full bg-fuchsia-500/20 blur-3xl pointer-events-none"></div>

      <div className="relative z-10 grid">
        {slides.map((slide, i) => slide.greeting ? (
          <div
            key={slide.key}
            aria-hidden={i !== active}
            className={`col-start-1 row-start-1 flex flex-col items-center justify-center text-center gap-2 px-4 py-5 sm:py-6 transition-opacity duration-700 ${i === active ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          >
            <div className="flex h-16 min-w-[6rem] items-center justify-center rounded-2xl bg-white px-3 shadow-lg shadow-fuchsia-900/40 md:h-20">
              {slide.symbol ? OCCASION_SYMBOLS[slide.symbol] : slide.badge.kind === 'icon' ? <slide.badge.Icon className="w-9 h-9 md:w-10 md:h-10 text-fuchsia-500" /> : null}
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white leading-tight">{slide.title}</h2>
            <p className="max-w-xl text-sm md:text-base font-bold text-slate-200">{slide.line}</p>
          </div>
        ) : (
          <div
            key={slide.key}
            aria-hidden={i !== active}
            className={`col-start-1 row-start-1 flex flex-wrap md:flex-nowrap items-center gap-3 md:gap-5 p-3 sm:p-4 transition-opacity duration-700 ${i === active ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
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
              {slide.badge.kind === 'icon' && <slide.badge.Icon className="w-9 h-9 md:w-10 md:h-10 text-fuchsia-500" />}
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
            {slide.destination !== null && <button
              type="button"
              tabIndex={i === active ? 0 : -1}
              onClick={() => { if (typeof slide.destination === 'number') onOpenWorkshop(slide.destination); else if (slide.destination) onRoute(slide.destination); }}
              className="flex-shrink-0 w-full md:w-auto group/btn flex items-center justify-center gap-2 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-black py-2.5 px-6 rounded-full shadow-lg shadow-fuchsia-900/40 transition-all duration-300 hover:scale-105 active:scale-95 text-sm md:text-base"
            >
              <ArrowLeftIcon className="w-5 h-5 transform group-hover/btn:-translate-x-1 transition-transform" />
              <span>{slide.button}</span>
            </button>}
          </div>
        ))}
      </div>

      {count > 1 && (
        <nav className="announcement-controls" aria-label="التحكم في الإعلانات">
          <div className="announcement-controls__group">
            <button type="button" className="announcement-control" aria-label="الإعلان السابق" onClick={() => setIndex((active + count - 1) % count)}>
              <ArrowLeftIcon className="w-4 h-4 rotate-180" />
            </button>
            <span className="announcement-counter" aria-live="off"><bdi>{active + 1} / {count}</bdi></span>
            <button type="button" className="announcement-control" aria-label="الإعلان التالي" onClick={() => setIndex((active + 1) % count)}>
              <ArrowLeftIcon className="w-4 h-4" />
            </button>
          </div>
          <div className="announcement-dots">
            {slides.map((slide, i) => (
              <button key={slide.key} type="button" className="announcement-dot" aria-label={`الإعلان ${i + 1}: ${slide.title}`} aria-current={i === active ? 'true' : undefined} onClick={() => setIndex(i)}>
                <span />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setRotationStopped(value => !value)} className="announcement-control announcement-toggle" aria-pressed={rotationStopped} aria-label={rotationStopped ? 'تشغيل تبديل الإعلانات' : 'إيقاف تبديل الإعلانات'}>
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="w-4 h-4">
              {rotationStopped ? <path d="M6 3.5v13l10-6.5z" /> : <path d="M5 4h3v12H5zm7 0h3v12h-3z" />}
            </svg>
            <span>{rotationStopped ? 'تشغيل تلقائي' : 'إيقاف مؤقت'}</span>
          </button>
        </nav>
      )}
    </section>
  );
};

export default OfferAnnouncementCard;
