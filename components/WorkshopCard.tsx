import React from 'react';
import { useUser } from '../context/UserContext';
import { Workshop, User, SubscriptionStatus } from '../types';
import { EXCLUSIVE_WORKSHOP_MESSAGE, formatArabicDate, formatWorkshopAddress, formatWorkshopTimeDisplay, formatWorkshopTimezone, formatMultiZoneTimeLine, getWorkshopCardOffer, getTeaserEmbed, hasActiveWorkshopSubscription, canWatchRecordedWorkshop } from '../utils';
import { CalendarIcon, GlobeAltIcon, TagIcon, AcademicCapIcon, CheckCircleIcon, VideoIcon, ClockIcon, GiftIcon, LockClosedIcon, SparklesIcon } from './icons';

interface WorkshopCardProps {
  workshop: Workshop;
  user: User | null;
  onEnroll: (workshopId: number, selectedPackageId?: number) => void;
  onOpenDetails: (workshopId: number) => void;
  onWatchWorkshop?: (workshopId: number) => void; // يفتح الملف الشخصي عند هذه الورشة (للورش المسجّلة فقط)
  pulseWatch?: boolean; // نبض خفيف على زر المشاهدة (لأحدث ورشة متاحة لها)
}

const WorkshopCard: React.FC<WorkshopCardProps> = ({ workshop, user, onEnroll, onOpenDetails, onWatchWorkshop, pulseWatch }) => {
  const isExclusive = workshop.is_exclusive === true;
  // منتج «تمارين وتأملات»: يُعرف من عنوانه في الداش بورد، فتتغير عبارة البطاقة وزر المشاهدة بدل كلمة «ورشة»
  const isExercises = workshop.isRecorded && /(تمارين|تأملات)/.test(workshop.title || '');
  const detailsRestricted = isExclusive && !hasActiveWorkshopSubscription(user, workshop.id);

  const handleOpenDetails = () => {
    onOpenDetails(workshop.id);
  }

  const dateDisplay = workshop.endDate
    ? `من ${formatArabicDate(workshop.startDate)} إلى ${formatArabicDate(workshop.endDate)} `
    : formatArabicDate(workshop.startDate);

  const formattedAddress = formatWorkshopAddress(workshop);
  const timeDisplay = formatWorkshopTimeDisplay(
    workshop.start_time || workshop.startTime,
    workshop.end_time || workshop.endTime
  );
  const timezoneDisplay = formatWorkshopTimezone(workshop.country);
  // Multi-country time line is only for ONLINE live workshops; in-person (hotel) workshops keep the country-based time.
  // Dynamic: use the regions/times the dashboard provides (time_zones); otherwise convert from the base time + country.
  const dashboardZones = (workshop.time_zones || []).filter(z => z && z.label && z.time);
  const multiZoneLine = workshop.location === 'أونلاين'
    ? (dashboardZones.length > 0
        ? dashboardZones.map(z => `${z.label} ${z.time}`).join(' · ')
        : formatMultiZoneTimeLine(workshop.start_time || workshop.startTime, workshop.country))
    : null;

  const cardOffer = getWorkshopCardOffer(workshop);
  // When many workshops carry an offer (more than 3), use a soft strip so the page isn't flooded with strong banners.
  const { workshops: allWorkshops } = useUser();
  const softOffer = !!cardOffer && (allWorkshops || []).filter(w => getWorkshopCardOffer(w)).length > 3;
  const teaser = workshop.isRecorded && !detailsRestricted ? getTeaserEmbed(workshop.demo_video_url) : null;
  // Third-party players (Vimeo/YouTube) load only when the visitor presses play, so the page stays light.
  const [teaserPlaying, setTeaserPlaying] = React.useState(false);

  // Gift banner: soft site-colored strip (placed under the workshop details, or in the header for recorded workshops)
  const giftBanner = (workshop.has_gift_workshop && workshop.gift_workshop?.title) ? (
    <div className="mt-3 w-full rounded-xl flex items-center gap-2.5 px-3 py-2 bg-fuchsia-50 border border-fuchsia-200 text-fuchsia-900">
      <GiftIcon className="w-6 h-6 flex-shrink-0 text-fuchsia-600" />
      <div className="text-right leading-tight min-w-0">
        <div className="text-[11px] sm:text-xs font-bold text-fuchsia-700">{`هديتك ورشة إضافية${workshop.gift_workshop.type_label ? ' ' + workshop.gift_workshop.type_label : ''}`}</div>
        <div className="text-sm sm:text-base font-black">{workshop.gift_workshop.title}</div>
      </div>
    </div>
  ) : null;

  const isSubscribed = isExclusive ? !detailsRestricted : user?.subscriptions.some(sub =>
    sub.workshopId === workshop.id &&
    sub.status !== SubscriptionStatus.REFUNDED &&
    !sub.isPayItForwardDonation &&
    !sub.isExpired
  );

  const expiredSub = user?.subscriptions.find(sub =>
    sub.workshopId === workshop.id &&
    sub.status !== SubscriptionStatus.REFUNDED &&
    !sub.isPayItForwardDonation &&
    sub.isExpired
  );

  // Theme Harmonized Colors for Badges
  // We use Indigo instead of Sky Blue to blend better with Purple
  // We use Amber (Gold) as it is the complementary luxury color to Purple
  const locationTypeClasses = {
    'أونلاين': 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
    'حضوري': 'bg-white text-fuchsia-700 border-fuchsia-400',
    'مسجلة': 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    'أونلاين وحضوري': 'bg-purple-50 text-purple-700 border-purple-200',
  };

  const priceToDisplay = workshop.has_multiple_packages
    ? null
    : (workshop.packages?.[0]?.price ?? workshop.price);

  // Common Icon Color - Pink-600 matches the site's accent #db2777
  const iconColorClass = "text-pink-600";

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200 flex flex-col h-full transition-all duration-300 group overflow-hidden shadow-[0_0_10px_rgba(0,0,0,0.05)] relative ${detailsRestricted ? '' : 'cursor-pointer transform hover:-translate-y-1 hover:shadow-[0_10px_28px_rgba(219,39,119,0.22)] hover:border-pink-400 active:scale-[0.99] active:shadow-[0_6px_18px_rgba(219,39,119,0.3)]'}`}
      onClick={detailsRestricted ? undefined : handleOpenDetails}
    >
      <style>{`
        @keyframes shine {
          0% { left: -50%; }
          100% { left: 150%; }
        }
        .shine-effect {
          display: none;
        }
        /* Phones/tablets have no mouse hover, so the shine plays by itself every few seconds there. */
        @keyframes shine-touch {
          0% { left: -50%; }
          35%, 100% { left: 150%; }
        }
        @media (hover: none) {
          .shine-effect {
            display: block;
            animation: shine-touch 9s ease-in-out infinite;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .shine-effect { animation: none !important; display: none !important; }
        }
        .group:hover .shine-effect, .group:active .shine-effect {
          display: block;
          animation: shine 3.2s infinite linear;
        }
      `}</style>

      {isExclusive && (
        <div className="pointer-events-none absolute left-9 top-9 z-30 flex h-8 w-36 -translate-x-1/2 -translate-y-1/2 -rotate-45 items-center justify-center gap-1.5 border-y-2 border-fuchsia-200 bg-gradient-to-r from-purple-800 via-fuchsia-700 to-pink-600 text-sm font-black leading-none text-white shadow-[0_4px_10px_rgba(53,19,64,0.35)]" dir="rtl">
          <SparklesIcon className="h-4 w-4 text-fuchsia-200" />
          <span>حصري</span>
        </div>
      )}

      {/* Moving Shine Strip Animation */}
      <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
        <div className="absolute top-0 w-40 h-full 
bg-gradient-to-r from-transparent via-fuchsia-300/15 to-transparent
skew-x-[-40deg] shine-effect blur-sm"></div>
      </div>
      {/* Cover area for ALL recorded workshops: the teaser clip when the dashboard provides demo_video_url, otherwise a unified cover */}
      {workshop.isRecorded && (
        <div className={`relative z-10 bg-theme-gradient ${teaser ? 'aspect-video' : 'h-28 sm:h-36'} rounded-t-2xl overflow-hidden`} onClick={teaser ? (e) => e.stopPropagation() : undefined}>
          <span className="absolute top-2 right-2 z-10 px-3 py-1 text-[10px] sm:text-xs font-bold rounded-full bg-gradient-to-r from-purple-800 to-pink-600 text-white shadow ring-1 ring-white/30">مسجلة</span>
          {teaser ? (
            <>
              {teaser.kind === 'video' ? (
                <video src={`${teaser.src}#t=0.1`} controls preload="metadata" playsInline className="w-full h-full object-contain bg-transparent" />
              ) : teaserPlaying ? (
                <iframe src={`${teaser.src}${teaser.src.includes('?') ? '&' : '?'}autoplay=1`} title={workshop.title} className="w-full h-full" allow="autoplay; fullscreen; picture-in-picture" />
              ) : (
                <button
                  type="button"
                  onClick={() => setTeaserPlaying(true)}
                  aria-label="تشغيل المقطع"
                  className="w-full h-full bg-gradient-to-br from-white to-fuchsia-50 flex flex-col items-center justify-center gap-2 text-fuchsia-800"
                >
                  <span className="w-14 h-14 rounded-full bg-gradient-to-r from-purple-800 to-pink-600 shadow-lg shadow-fuchsia-300/50 flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="w-7 h-7 text-white ml-[-2px]" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                  </span>
                  <span className="text-sm font-bold">اضغطي لمشاهدة المقطع</span>
                </button>
              )}
              <span className="absolute top-2 left-2 z-10 px-2 py-0.5 text-[10px] font-semibold rounded bg-black/60 text-white pointer-events-none">{isExercises ? 'مقطع تعريفي' : 'مقطع من الورشة'}</span>
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-white to-fuchsia-50 flex flex-col items-center justify-center gap-2">
              <VideoIcon className="w-10 h-10 text-fuchsia-500" />
              <span className="text-sm font-bold text-fuchsia-800">{isExercises ? 'تمارين وتأملات' : 'ورشة مسجلة'}</span>
            </div>
          )}
        </div>
      )}
      {/* Card Header - Light Background */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
        <div className={`flex justify-start mb-2 ${workshop.isRecorded ? 'hidden' : ''}`}>
          <span className={`px-3 py-1 text-[10px] sm:text-xs font-bold rounded-full border ${locationTypeClasses[workshop.location]} `}>
            {workshop.location}
          </span>
        </div>
        <div className={`text-center min-h-[4.5rem] sm:min-h-[5.5rem] flex flex-col justify-center items-center ${isExclusive && !workshop.isRecorded ? 'px-4 pt-5' : ''}`}>
          {/* Title Text: Dark Slate for readability on white */}
          <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug group-hover:text-pink-700 transition-colors">{workshop.title}</h3>
          <div className="flex items-center justify-center gap-x-2 text-slate-500 text-xs sm:text-sm mt-3 sm:mt-4 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
            <AcademicCapIcon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${iconColorClass} `} />
            <span className="font-semibold">{workshop.teacher || workshop.instructor}</span>
          </div>
          {cardOffer && (
            <div className={`relative overflow-hidden mt-3 w-full rounded-xl ${softOffer
              ? 'bg-fuchsia-50 border border-fuchsia-200 text-fuchsia-900'
              : 'bg-gradient-to-r from-[#5b21b6] via-[#7e22ce] to-[#db2777] text-white shadow-lg shadow-purple-500/30 ring-1 ring-white/30'}`}>
              {!softOffer && (
                <>
                  <style>{`
                    @keyframes nawaya-offer-shine { 0% { transform: translateX(-120%) skewX(-20deg); } 60%,100% { transform: translateX(320%) skewX(-20deg); } }
                    .nawaya-offer-shine { animation: nawaya-offer-shine 6s ease-in-out infinite; }
                  `}</style>
                  <span className="nawaya-offer-shine pointer-events-none absolute inset-y-0 w-1/4 bg-fuchsia-200/12 blur-sm"></span>
                </>
              )}
              <div className="relative flex items-center justify-between gap-2 px-3 py-2">
                <div className="text-right leading-tight">
                  {cardOffer.occasion && <div className={`text-[11px] sm:text-xs font-bold ${softOffer ? 'text-fuchsia-700' : 'text-white/90'}`}>{cardOffer.occasion}</div>}
                  <div className={`text-sm sm:text-base font-black ${softOffer ? 'text-pink-700' : ''}`}>{cardOffer.percent ? `خصم ${cardOffer.percent}%` : 'عرض خاص'}</div>
                </div>
                {cardOffer.daysLeft !== null && (
                  <div className={`flex-shrink-0 rounded-lg px-2 py-1 text-center leading-tight ${softOffer ? 'bg-white border border-fuchsia-200' : 'bg-white/20 border border-white/40'}`}>
                    <div className={`text-[9px] sm:text-[10px] font-semibold ${softOffer ? 'text-fuchsia-700' : 'text-white/90'}`}>ينتهي خلال</div>
                    <div className="text-xs sm:text-sm font-black">{cardOffer.daysLeft} {cardOffer.daysLeft === 1 ? 'يوم' : 'أيام'}</div>
                  </div>
                )}
              </div>
            </div>
          )}
          {workshop.isRecorded && giftBanner}

          {/* {workshop.has_gift_workshop && (
            <div className="mt-4 px-4 py-3 bg-gradient-to-r from-purple-800 to-pink-600 text-white rounded-2xl text-center shadow-inner ">
              <p className="text-xs sm:text-sm font-black leading-relaxed">
               هديتك ورشه اضافيه :
                <br />
                <span className="text-sm sm:text-base decoration-purple-400 decoration-2 underline-offset-4 font-bold">
                  {workshop.gift_workshop?.title}
                </span>
              </p>
            </div>
          )} */}
        </div>
      </div>

      {/* Card Body - White Background */}
      <div className={`flex-grow bg-white ${workshop.isRecorded ? 'hidden' : 'p-4 sm:p-5'}`}>
        <div className="space-y-3 text-xs sm:text-sm">
          {!workshop.isRecorded && (
            <div className="flex items-start gap-x-3 text-slate-600">
              <GlobeAltIcon className={`w-4 h-4 sm:w-5 sm:h-5 ${iconColorClass} flex-shrink-0 mt-0.5`} />
              <span className="font-medium leading-tight">{formattedAddress}</span>
            </div>
          )}
          {!workshop.isRecorded && (
            <>
              <div className="flex items-start gap-x-3 text-slate-600">
                <CalendarIcon className={`w-4 h-4 sm:w-5 sm:h-5 ${iconColorClass} flex-shrink-0 mt-0.5`} />
                <span className="font-medium leading-tight">{workshop.date_range || dateDisplay}</span>
              </div>
              {timeDisplay && (
                multiZoneLine ? (
                  <div className="flex items-start gap-x-3 text-slate-600">
                    <ClockIcon className={`w-4 h-4 sm:w-5 sm:h-5 ${iconColorClass} flex-shrink-0 mt-0.5`} />
                    <span className="font-semibold leading-snug text-[11px] sm:text-xs text-slate-700 min-w-0">
                      {multiZoneLine.split(' · ').map((part, i) => (
                        <React.Fragment key={i}>
                          {i > 0 && <span className="mx-1">·</span>}
                          <span className="inline-block">{part}</span>
                        </React.Fragment>
                      ))}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1 text-slate-600">
                    <div className="flex items-start gap-x-3">
                      <ClockIcon className={`w-4 h-4 sm:w-5 sm:h-5 ${iconColorClass} flex-shrink-0 mt-0.5`} />
                      <span className="font-medium leading-tight">{timeDisplay}</span>
                    </div>
                    <div className="pr-7 sm:pr-8">
                      <p className="text-[10px] sm:text-xs font-semibold text-slate-500">
                        {timezoneDisplay}
                      </p>
                    </div>
                  </div>
                )
              )}
            </>
          )}
        </div>
        {!workshop.isRecorded && giftBanner}
      </div>

      {/* Card Footer - Slightly Off-White Background */}
      <div className="p-4 sm:p-5 border-t border-slate-100 mt-auto bg-slate-50">
        {detailsRestricted ? (
          <div dir="rtl" className="flex items-center gap-3 rounded-xl border border-fuchsia-200 bg-gradient-to-l from-fuchsia-50 to-pink-50 px-3 py-3 text-right shadow-sm">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-r from-purple-800 to-pink-600 text-white shadow-sm" aria-hidden="true">
              <LockClosedIcon className="h-[18px] w-[18px]" />
            </span>
            <p className="text-sm font-bold leading-6 text-fuchsia-900">{EXCLUSIVE_WORKSHOP_MESSAGE}</p>
          </div>
        ) : isSubscribed ? (
          <div className="flex flex-col gap-3">
            <div className="self-start flex items-center gap-x-2 text-fuchsia-700 font-bold text-xs sm:text-sm bg-fuchsia-50 px-3 py-1.5 rounded-full border border-fuchsia-200 shadow-sm">
              <CheckCircleIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>أنت مشترك</span>
            </div>
            {workshop.isRecorded && onWatchWorkshop && canWatchRecordedWorkshop(user, workshop) && (
              <>
              {pulseWatch && (
                <style>{`
                  @keyframes wsw-pulse {
                    0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(217,70,239,0.45); }
                    50% { transform: scale(1.015); box-shadow: 0 0 0 7px rgba(217,70,239,0); }
                  }
                  .wsw-pulse { animation: wsw-pulse 2.4s ease-in-out infinite; }
                  @media (prefers-reduced-motion: reduce) { .wsw-pulse { animation: none; } }
                `}</style>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); onWatchWorkshop(workshop.id); }}
                className={`w-full flex items-center justify-center gap-x-2 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-2.5 px-5 rounded-xl transition-all duration-300 shadow-lg shadow-purple-900/20 hover:shadow-pink-500/30 text-sm${pulseWatch ? ' wsw-pulse' : ''}`}
              >
                <VideoIcon className="w-5 h-5" />
                {isExercises ? 'مشاهدة' : 'مشاهدة الورشة'}
              </button>
              </>
            )}
            <button
              onClick={handleOpenDetails}
              className="w-full bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-2.5 px-5 rounded-xl transition-all duration-300 shadow-lg shadow-purple-900/20 hover:shadow-pink-500/30 text-sm"
            >
              عرض التفاصيل
            </button>
          </div>
        ) : expiredSub ? (
          <div className="flex flex-col gap-y-3">
            <div className="flex items-center justify-center bg-slate-100 border border-slate-200 rounded-full px-4 py-2 w-fit mx-auto shadow-sm">
              <span className="text-slate-500 text-xs sm:text-sm font-semibold text-center leading-tight">اشتراكك بالورشة انتهى... جددي اشتراكك</span>
            </div>
            <div className="flex justify-between items-center">
              {workshop.has_multiple_packages ? (
                <div className="text-xs sm:text-sm text-pink-800 font-bold bg-pink-50 px-3 py-1.5 rounded-lg border border-pink-200">باقات متعددة</div>
              ) : workshop.isRecorded ? (
                <div className="text-xs sm:text-sm text-slate-600 font-semibold">متاحة للمشاهدة فور الاشتراك</div>
              ) : <span />}
              <button
                onClick={handleOpenDetails}
                className="bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-2 px-5 sm:py-2.5 sm:px-6 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg shadow-purple-900/20 hover:shadow-pink-500/30 text-xs sm:text-sm"
              >
                التفاصيل / تجديد
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {workshop.has_multiple_packages ? (
              <div className="self-start text-xs sm:text-sm text-pink-800 font-bold bg-pink-50 px-3 py-1.5 rounded-lg border border-pink-200">باقات متعددة</div>
            ) : (workshop.isFree) ? (
              <div className="flex items-center gap-x-1">
                <TagIcon className={`w-4 h-4 sm:w-5 sm:h-5 ${iconColorClass} flex-shrink-0`} />
                <span className="text-xl sm:text-2xl font-black text-slate-800">مجاناً</span>
              </div>
            ) : workshop.isRecorded ? (
              <div className="text-xs sm:text-sm text-slate-600 font-semibold">متاحة للمشاهدة فور الاشتراك</div>
            ) : null}
            <button
              onClick={handleOpenDetails}
              className="w-full bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-2.5 px-5 rounded-xl transition-all duration-300 shadow-lg shadow-purple-900/20 hover:shadow-pink-500/30 text-sm"
            >
              التفاصيل
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkshopCard;
