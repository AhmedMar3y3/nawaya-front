export const publicNavigation = [
  { label: 'دكتور هوب', links: [
    { path: '/drhope/about', label: 'من هي دكتورة أمل العتيبي' },
    { path: '/drhope/media', label: 'دكتور هوب في الميديا' },
    { path: '/drhope/contact', label: 'أين تجد دكتور هوب' },
    { path: '/drhope/consultation', label: 'طلب استشارة' },
    { path: '/drhope/private-workshop', label: 'طلب ورشة خاصة' },
    { path: '/drhope/press', label: 'دكتور هوب في الصحافة والإعلام' },
  ] },
  { label: 'عالمنا', links: [
    { path: '/workshops/live', label: 'الورش المباشرة (أونلاين - حضورية)' },
    { path: '/workshops/recorded', label: 'الورش المسجلة' },
    { path: '/boutique', label: 'البوتيك' },
    { path: '/partners', label: 'شركاء النجاح' },
    { path: '/instagram-lives', label: 'بثوث إنستجرام' },
    { path: '/reviews', label: 'آراء المشتركات' },
  ] },
];

export const publicLinks = publicNavigation.flatMap(group => group.links);

export interface WorkshopDiscount {
  id: number;
  title: string | null;
  percentage: number;
  end_date: string;
  allowed_workshops: { id: number; title: string; type: string }[];
}

export interface PublicSettings {
  announcements: { id: number; text: string; is_enabled: boolean }[];
  workshop_discounts: WorkshopDiscount[];
  social: Record<string, string | undefined>;
}

export function cairoToday() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts();
  const field = (type: string) => parts.find(part => part.type === type)?.value;
  return [field('year'), field('month'), field('day')].join('-');
}

export function activeDiscounts(settings: PublicSettings, date: string) {
  return settings.workshop_discounts.filter(offer => offer.end_date >= date && offer.allowed_workshops?.length > 0);
}
