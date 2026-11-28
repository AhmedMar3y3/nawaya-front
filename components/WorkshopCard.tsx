import React, { useState } from 'react';
import { useUser } from '../context/UserContext';
import { activeDiscounts } from '../publicNavigation';
import { PublicVideo } from './PublicMedia';
import { Workshop, User, SubscriptionStatus } from '../types';
import { formatArabicDate, formatWorkshopAddress, formatWorkshopTimeDisplay, formatWorkshopTimezone } from '../utils';
import { CalendarIcon, ArrowLeftIcon, GiftBoxIcon, AcademicCapIcon, CheckCircleIcon, VideoIcon, CloseIcon } from './icons';

interface WorkshopCardProps {
  workshop: Workshop;
  user: User | null;
  onOpenDetails: (workshopId: number) => void;
}

const WorkshopCard: React.FC<WorkshopCardProps> = ({ workshop, user, onOpenDetails }) => {

  const { publicSettings, cairoDate } = useUser();
  const offer = activeDiscounts(publicSettings, cairoDate)
    .find(discount => discount.allowed_workshops.some(item => Number(item.id) === Number(workshop.id)));
  const daysRemaining = offer ? (Date.parse(offer.end_date) - Date.parse(cairoDate)) / 86_400_000 : 0;
  const expiryLabel = daysRemaining === 0 ? 'اليوم'
    : daysRemaining === 1 ? 'غدًا'
    : `${daysRemaining} ${daysRemaining <= 10 ? 'أيام' : 'يومًا'}`;
  const gift = workshop.has_gift_workshop ? workshop.gift_workshop : undefined;

  const [demoOpen, setDemoOpen] = useState(false);
  const demoUrl = workshop.demo_video_url?.trim();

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

  const hasDemo = Boolean(demoUrl?.startsWith('https://'));
  const format = workshop.location || (workshop.isRecorded ? 'مسجلة' : 'ورشة مباشرة');
  const schedule = workshop.isRecorded ? 'متاحة فور الاشتراك' : workshop.date_range || dateDisplay || format;
  const instructor = workshop.teacher || workshop.instructor;
  const CoverIcon = workshop.isRecorded ? VideoIcon : CalendarIcon;
  const cover = <>
    {workshop.image && <img src={workshop.image} alt="" loading="lazy" decoding="async" />}
    <span className="nawaya-card-cover-format">{format}</span>
    <span className="nawaya-card-cover-content">
      <span className="nawaya-card-cover-symbol" aria-hidden="true">
        {hasDemo ? <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M8 4v16l12-8z" /></svg>
          : <CoverIcon className="h-7 w-7" />}
      </span>
      <span>{hasDemo ? 'الفيديو التعريفي' : schedule}</span>
    </span>
  </>;

  return <article className="nawaya-catalogue-card">
    <div className="nawaya-card-media">
      {hasDemo && demoOpen && demoUrl
        ? <div className="nawaya-card-playing">
            <PublicVideo src={demoUrl} title={`الفيديو التعريفي: ${workshop.title}`} poster={workshop.image || undefined} autoPlay />
            <button type="button" className="nawaya-card-close-video" aria-label="إغلاق الفيديو التعريفي" title="إغلاق الفيديو التعريفي"
              onClick={() => setDemoOpen(false)}><CloseIcon className="h-5 w-5" /></button>
          </div>
        : hasDemo
          ? <button type="button" className="nawaya-card-cover" data-preview="true" data-artwork={Boolean(workshop.image)}
              aria-label={`مشاهدة الفيديو التعريفي: ${workshop.title}`} onClick={() => setDemoOpen(true)}>{cover}</button>
          : <div className="nawaya-card-cover" data-artwork={Boolean(workshop.image)}>{cover}</div>}
    </div>

    <div className="nawaya-card-summary">
      <h3 title={workshop.title}>{workshop.title}</h3>
      {instructor
        ? <p title={instructor}><AcademicCapIcon className="h-4 w-4 shrink-0" /><span>{instructor}</span></p>
        : <p><CoverIcon className="h-4 w-4 shrink-0" /><span>{format}</span></p>}
    </div>

    <div className="nawaya-card-strip" data-split={Boolean(offer && gift?.title)}>
      {offer && <div className="nawaya-card-discount" title={offer.title || undefined}>
        <div className="nawaya-card-campaign">
          <span>{offer.title || 'عرض الورش'}</span>
          <strong>خصم <bdi>{offer.percentage}٪</bdi></strong>
        </div>
        <time dateTime={offer.end_date}>
          <span>{daysRemaining > 1 ? 'ينتهي خلال' : 'ينتهي'}</span>
          <b>{expiryLabel}</b>
        </time>
      </div>}
      {gift?.title && <div className="nawaya-card-gift" title={gift.title}>
        <span className="nawaya-strip-icon" aria-hidden="true"><GiftBoxIcon className="h-5 w-5" /></span>
        <div><span>ورشة هدية</span><strong>{gift.title}</strong></div>
      </div>}
      {!offer && !gift?.title && <div className="nawaya-card-format">
        <span className="nawaya-strip-icon" aria-hidden="true"><CoverIcon className="h-5 w-5" /></span>
        <div>
          <strong>{workshop.isRecorded ? 'تسجيل الورشة' : schedule}</strong>
          <span title={workshop.isRecorded ? undefined : [timeDisplay, timezoneDisplay, formattedAddress].filter(Boolean).join(' · ')}>
            {workshop.isRecorded ? (isSubscribed ? 'متاحة ضمن اشتراكك' : 'متاحة فور الاشتراك')
              : [timeDisplay, formattedAddress].filter(Boolean).join(' · ') || format}
          </span>
        </div>
      </div>}
    </div>

    <div className="nawaya-card-footer">
      {isSubscribed && <span className="nawaya-card-enrolled"><CheckCircleIcon className="h-4 w-4 shrink-0" /> أنت مشترك</span>}
      <button type="button" onClick={handleOpenDetails} className="bg-theme-gradient-btn" aria-label={`${expiredSub ? 'تجديد الاشتراك' : 'عرض التفاصيل'}: ${workshop.title}`}>
        {expiredSub ? 'تجديد الاشتراك' : 'التفاصيل'} <ArrowLeftIcon className="h-4 w-4 shrink-0" />
      </button>
    </div>
  </article>;
};

export default WorkshopCard;
