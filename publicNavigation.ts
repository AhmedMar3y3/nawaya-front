import {
  AcademicCapIcon, ArchiveBoxIcon, ChatBubbleIcon, DocumentTextIcon, EnvelopeIcon,
  GlobeAltIcon, HeartIcon, InstagramIcon, LightBulbIcon, PlayCircleIcon, ShoppingCartIcon, UsersIcon,
} from './components/icons';

export const publicNavigation = [
  { label: 'دكتور هوب', links: [
    { path: '/drhope/about', label: 'تعرّفي على د. هوب', description: 'قصتها ورسالتها', Icon: DocumentTextIcon },
    { path: '/drhope/media', label: 'مقاطع ولقاءات', description: 'شاهدي كلماتها وحواراتها', Icon: PlayCircleIcon },
    { path: '/drhope/press', label: 'د. هوب في الإعلام', description: 'ما كُتب عنها في الصحافة', Icon: DocumentTextIcon },
    { path: '/drhope/moments-album', label: 'ألبوم اللحظات', description: 'صور من ورشنا ولقاءاتنا', Icon: ArchiveBoxIcon },
    { path: '/drhope/hope-messages', label: 'رسائل أسرار الأمل', description: 'كلمات من القلب إلى القلب', Icon: EnvelopeIcon },
    { path: '/drhope/contact', label: 'تابعيها على منصاتها', description: 'نواياها اليومية بين يديك', Icon: GlobeAltIcon },
  ] },
  { label: 'عالمنا', links: [
    { path: '/workshops', label: 'الورش', description: 'اختاري ورشتك وابدئي رحلتك', Icon: AcademicCapIcon },
    { path: '/reviews', label: 'آراء المشتركات', description: 'تجارب حقيقية من القلب', Icon: HeartIcon },
    { path: '/partners', label: 'شركاء النجاح', description: 'من يسير معنا في الرحلة', Icon: UsersIcon },
    { path: '/instagram-lives', label: 'لقاءات إنستغرام المباشرة', description: 'لقاءات حيّة مع د. هوب', Icon: InstagramIcon },
    { path: '/drhope/workshop-media', label: 'فيديوهات وصور الورش', description: 'مجلد لكل ورشة بما فيها', Icon: PlayCircleIcon },
    { path: '/drhope/exercises-content', label: 'تمارين ومحتوى', description: 'تمارين وملفات وروابط للجميع', Icon: LightBulbIcon },
    { path: '/drhope/consultation', label: 'استشارة خاصة', description: 'تحدثي مباشرة مع المختصين', Icon: ChatBubbleIcon },
    { path: '/boutique', label: 'البوتيك', description: 'منتجات مختارة بعناية لك', Icon: ShoppingCartIcon },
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
