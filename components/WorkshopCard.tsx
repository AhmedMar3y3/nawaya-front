import React from 'react';
import { useUser } from '../context/UserContext';
import { Workshop, User, SubscriptionStatus } from '../types';
import { formatArabicDate, formatWorkshopAddress, formatWorkshopTimeDisplay, formatWorkshopTimezone, formatMultiZoneTimeLine, getWorkshopCardOffer, getTeaserEmbed } from '../utils';
import { CalendarIcon, GlobeAltIcon, TagIcon, AcademicCapIcon, CheckCircleIcon, VideoIcon, ClockIcon, GiftIcon } from './icons';

interface WorkshopCardProps {
  workshop: Workshop;
  user: User | null;
  onEnroll: (workshopId: number, selectedPackageId?: number) => void;
  onOpenDetails: (workshopId: number) => void;
}

const WorkshopCard: React.FC<WorkshopCardProps> = ({ workshop, user, onEnroll, onOpenDetails }) => {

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
  const teaser = workshop.isRecorded ? getTeaserEmbed(workshop.demo_video_url) : null;

  const isSubscribed = user?.subscriptions.some(sub =>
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
    'أونلاين': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'حضوري': 'bg-amber-50 text-amber-700 border-amber-200',
    'مسجلة': 'bg-rose-50 text-rose-700 border-rose-200',
    'أونلاين وحضوري': 'bg-purple-50 text-purple-700 border-purple-200',
  };

  const priceToDisplay = workshop.has_multiple_packages
    ? null
    : (workshop.packages?.[0]?.price ?? workshop.price);

  // Common Icon Color - Pink-600 matches the site's accent #db2777
  const iconColorClass = "text-pink-600";

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200 flex flex-col h-full transition-all duration-500 transform hover:-translate-y-2 hover:scale-[1.01] hover:shadow-[0_0_30px_rgba(219,39,119,0.5)] hover:border-pink-500 active:scale-[0.99] active:shadow-[0_0_40px_rgba(219,39,119,0.7)] group overflow-hidden shadow-[0_0_10px_rgba(0,0,0,0.05)] relative cursor-pointer"
      onClick={handleOpenDetails}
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
            animation: shine-touch 5s ease-in-out infinite;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .shine-effect { animation: none !important; display: none !important; }
        }
        .group:hover .shine-effect, .group:active .shine-effect {
          display: block;
          animation: shine 1.5s infinite linear;
        }
      `}</style>

      {/* Moving Shine Strip Animation */}
      <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
        <div className="absolute top-0 w-40 h-full 
bg-gradient-to-r from-transparent via-gray-200/30 to-transparent 
skew-x-[-40deg] shine-effect blur-sm"></div>
      </div>
      {/* Cover area for ALL recorded workshops: the teaser clip when the dashboard provides demo_video_url, otherwise a unified cover */}
      {workshop.isRecorded && (
        <div className="relative z-10 bg-black aspect-video rounded-t-2xl overflow-hidden" onClick={teaser ? (e) => e.stopPropagation() : undefined}>
          <span className="absolute top-2 right-2 z-10 px-3 py-1 text-[10px] sm:text-xs font-bold rounded-full bg-rose-600 text-white shadow">مسجلة</span>
          {teaser ? (
            <>
              {teaser.kind === 'video' ? (
                <video src={teaser.src} controls preload="metadata" playsInline className="w-full h-full object-contain bg-black" />
              ) : (
                <iframe src={teaser.src} title={workshop.title} className="w-full h-full" allow="fullscreen; picture-in-picture" loading="lazy" />
              )}
              <span className="absolute top-2 left-2 z-10 px-2 py-0.5 text-[10px] font-semibold rounded bg-black/60 text-white pointer-events-none">مقطع من الورشة</span>
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#f8f5ff] to-[#fdeaf4] flex items-center justify-center">
              <div className="w-14 h-14 rounded-full bg-white shadow-lg shadow-slate-400/30 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-7 h-7 text-[#e0508f] ml-[-2px]" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              </div>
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
        <div className="text-center min-h-[4.5rem] sm:min-h-[5.5rem] flex flex-col justify-center items-center">
          {/* Title Text: Dark Slate for readability on white */}
          <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug group-hover:text-pink-700 transition-colors">{workshop.title}</h3>
          <div className="flex items-center justify-center gap-x-2 text-slate-500 text-xs sm:text-sm mt-5 sm:mt-7 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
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
                    .nawaya-offer-shine { animation: nawaya-offer-shine 3.2s ease-in-out infinite; }
                  `}</style>
                  <span className="nawaya-offer-shine pointer-events-none absolute inset-y-0 w-1/4 bg-white/25 blur-sm"></span>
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
          {workshop.has_gift_workshop && workshop.gift_workshop?.title && (
            <div className={`mt-2 w-full rounded-xl flex items-center gap-2.5 px-3 py-2 ${cardOffer
              ? 'bg-purple-50 border border-purple-200 text-purple-900'
              : 'bg-gradient-to-r from-[#5b21b6] via-[#7e22ce] to-[#db2777] text-white shadow-lg shadow-purple-500/30 ring-1 ring-white/30'}`}>
              <GiftIcon className={`w-6 h-6 flex-shrink-0 ${cardOffer ? 'text-purple-600' : 'text-white'}`} />
              <div className="text-right leading-tight min-w-0">
                <div className={`text-[11px] sm:text-xs font-bold ${cardOffer ? 'text-purple-700' : 'text-white/90'}`}>{`هديتك ورشة إضافية${workshop.gift_workshop.type_label ? ' ' + workshop.gift_workshop.type_label : ''}`}</div>
                <div className="text-sm sm:text-base font-black">{workshop.gift_workshop.title}</div>
              </div>
            </div>
          )}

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
      <div className={`flex-grow bg-white ${workshop.isRecorded ? '' : 'p-4 sm:p-5'}`}>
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
      </div>

      {/* Card Footer - Slightly Off-White Background */}
      <div className="p-4 sm:p-5 border-t border-slate-100 mt-auto bg-slate-50">
        {isSubscribed ? (
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-x-2 text-emerald-600 font-bold text-xs sm:text-sm bg-emerald-50 px-2 sm:px-3 py-1.5 rounded-full border border-emerald-200 shadow-sm">
              <CheckCircleIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>أنت مشترك</span>
            </div>
            <button
              onClick={handleOpenDetails}
              className="bg-white border-2 border-pink-600 text-pink-600 font-bold py-1.5 px-4 sm:py-2 sm:px-5 rounded-xl transition-all duration-300 hover:bg-pink-600 hover:text-white text-xs sm:text-sm shadow-sm"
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
          <div className="flex justify-between items-center">
            {workshop.has_multiple_packages ? (
              <div className="text-xs sm:text-sm text-pink-800 font-bold bg-pink-50 px-3 py-1.5 rounded-lg border border-pink-200">باقات متعددة</div>
            ) : (workshop.isFree) ? (
              <div className="flex items-center gap-x-1">
                <TagIcon className={`w-4 h-4 sm:w-5 sm:h-5 ${iconColorClass} flex-shrink-0`} />
                <span className="text-xl sm:text-2xl font-black text-slate-800">مجاناً</span>
              </div>
            ) : workshop.isRecorded ? (
              <div className="text-xs sm:text-sm text-slate-600 font-semibold">متاحة للمشاهدة فور الاشتراك</div>
            ) : <span />}
            <button
              onClick={handleOpenDetails}
              className="bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-2 px-5 sm:py-2.5 sm:px-6 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg shadow-purple-900/20 hover:shadow-pink-500/30 text-xs sm:text-sm"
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
