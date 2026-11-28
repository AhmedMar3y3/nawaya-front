import React, { useEffect, useRef, useState } from 'react';
import { Page } from '../types';
import { useUser } from '../context/UserContext';
import { activeDiscounts, publicNavigation } from '../publicNavigation';
import { BellIcon, MenuIcon, ChevronDownIcon, UserIcon, LogoutIcon, UserCircleIcon, VideoIcon, GlobeAltIcon, ChatBubbleIcon, CalendarIcon, InstagramIcon, ShoppingCartIcon, UsersIcon, StarIcon, LinkIcon, SparklesIcon, PlayCircleIcon } from './icons';
import NotificationsPanel from './NotificationsPanel';
import './public-shell.css';
import './public-redesign.css';

const navigationIcons = [
  [UserCircleIcon, VideoIcon, GlobeAltIcon, ChatBubbleIcon, CalendarIcon, LinkIcon],
  [CalendarIcon, PlayCircleIcon, ShoppingCartIcon, UsersIcon, InstagramIcon, StarIcon],
];

interface HeaderProps {
  path: string;
  onRoute: (path: string) => void;
  onNavigate: (target: Page | string) => void;
  onQuickMenu: () => void;
}

function SiteNotices({ onRoute }: Pick<HeaderProps, 'onRoute'>) {
  const { publicSettings, cairoDate } = useUser();
  const [paused, setPaused] = useState(false);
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

  return <>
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
  </>;
}

export function followRoute(event: React.MouseEvent<HTMLAnchorElement>, onRoute: HeaderProps['onRoute']) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  onRoute(new URL(event.currentTarget.href).pathname);
}

export default function Header({ path, onRoute, onNavigate, onQuickMenu }: HeaderProps) {
  const { currentUser, logout, notifications, drhopeData } = useUser();
  const [desktopGroup, setDesktopGroup] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroups, setMobileGroups] = useState<number[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const notificationTrigger = useRef<HTMLButtonElement>(null);
  const desktopTriggers = useRef<(HTMLButtonElement | null)[]>([]);
  const unread = currentUser ? notifications.filter(item => !item.read).length : 0;

  function closeNavigation() {
    setDesktopGroup(null);
    setMobileOpen(false);
    setMobileGroups([]);
  }

  useEffect(() => {
    closeNavigation();
    setNotificationsOpen(false);
  }, [path]);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (header.current?.contains(event.target as Node)) return;
      closeNavigation();
      setNotificationsOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (notificationsOpen) notificationTrigger.current?.focus();
      else if (mobileOpen) mobileTrigger.current?.focus();
      else if (desktopGroup !== null) desktopTriggers.current[desktopGroup]?.focus();
      closeNavigation();
      setNotificationsOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [desktopGroup, mobileOpen, notificationsOpen]);

  const links = (index: number) => publicNavigation[index].links.map((link, position) => {
    const Icon = navigationIcons[index][position];
    return <li key={link.path}>
      <a href={link.path} aria-current={path === link.path ? 'page' : undefined} className="nawaya-nav-link"
        onClick={event => followRoute(event, target => {
          const opener = mobileOpen ? mobileTrigger.current : desktopTriggers.current[index];
          closeNavigation();
          opener?.focus();
          onRoute(target);
        })}>
        <span className="nawaya-nav-symbol" aria-hidden="true"><Icon className="h-5 w-5" /></span>
        <span>{link.label}</span>
      </a>
    </li>;
  });
  const iconClass = 'nawaya-header-icon';

  return <header ref={header} dir="rtl" className="nawaya-header relative z-50 bg-theme-header-gradient text-slate-200">
    <SiteNotices onRoute={onRoute} />
    <div className="nawaya-header-row mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:min-h-20">
      <a href="/" aria-label="نوايا، الصفحة الرئيسية" onClick={event => followRoute(event, onRoute)} className="nawaya-header-brand">
        <img src={drhopeData.logoUrl || '/logo-icon.svg'} alt="" />
      </a>
      <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-2 lg:flex">
        {publicNavigation.map((group, index) => <div key={group.label} className="relative">
          <button ref={element => { desktopTriggers.current[index] = element; }} aria-expanded={desktopGroup === index} aria-controls={`desktop-nav-${index}`}
            onClick={() => setDesktopGroup(value => value === index ? null : index)}
            className={`nawaya-menu-trigger ${group.links.some(link => link.path === path) ? 'text-pink-300' : ''}`}>
            {index === 0 ? <UserCircleIcon className="h-5 w-5" /> : <GlobeAltIcon className="h-5 w-5" />}
            {group.label}<ChevronDownIcon className={`h-4 w-4 ${desktopGroup === index ? 'rotate-180' : ''}`} />
          </button>
          <div id={`desktop-nav-${index}`} hidden={desktopGroup !== index} className={`nawaya-mega-menu nawaya-mega-${index}`}>
            <div className="nawaya-mega-top"><span>{group.label}</span></div>
            <ul>{links(index)}</ul>
          </div>
        </div>)}
      </nav>
      <div className="nawaya-header-actions flex items-center gap-1 sm:gap-2">
        <button ref={mobileTrigger} className={`${iconClass} nawaya-mobile-trigger`} aria-label="القائمة" title="القائمة" aria-expanded={mobileOpen} aria-controls="mobile-nav"
          onClick={() => { setNotificationsOpen(false); setMobileOpen(value => !value); }}>
          <MenuIcon className="h-5 w-5" />
        </button>
        <button ref={notificationTrigger} className={`${iconClass} relative`} aria-label="الإشعارات" title="الإشعارات" aria-expanded={notificationsOpen} aria-controls={notificationsOpen ? 'nawaya-notifications' : undefined}
          onClick={() => { closeNavigation(); setNotificationsOpen(value => !value); }}>
          <BellIcon className="h-5 w-5" />
          {unread > 0 && <span className="absolute end-0 top-0 rounded-full bg-fuchsia-600 px-1 text-xs text-white">{unread}</span>}
        </button>
        <button type="button" className={iconClass} aria-label="القائمة السريعة" title="القائمة السريعة" aria-haspopup="dialog"
          onClick={() => { closeNavigation(); setNotificationsOpen(false); onQuickMenu(); }}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1.4" /><rect x="14" y="3" width="7" height="7" rx="1.4" />
            <rect x="3" y="14" width="7" height="7" rx="1.4" /><rect x="14" y="14" width="7" height="7" rx="1.4" />
          </svg>
        </button>
        <button className={iconClass} aria-label={currentUser ? 'الملف الشخصي' : 'تسجيل الدخول'} title={currentUser ? 'الملف الشخصي' : 'تسجيل الدخول'} onClick={() => onNavigate(Page.PROFILE)}><UserIcon className="h-5 w-5" /></button>
        {currentUser && <button className={`${iconClass} nawaya-logout`} aria-label="تسجيل الخروج" title="تسجيل الخروج" onClick={logout}><LogoutIcon className="h-5 w-5" /></button>}
      </div>
    </div>
    <nav id="mobile-nav" hidden={!mobileOpen} aria-label="التنقل الرئيسي" className="nawaya-mobile-nav absolute inset-x-0 top-full overflow-auto border-t border-white/10 bg-theme-header-gradient p-3 shadow-xl lg:hidden">
      {publicNavigation.map((group, index) => <div key={group.label}>
        <button className="flex w-full items-center justify-between rounded-lg px-4 py-3 text-start font-bold hover:bg-white/10" aria-expanded={mobileGroups.includes(index)}
          aria-controls={`mobile-nav-${index}`}
          onClick={() => setMobileGroups(value => value.includes(index) ? value.filter(item => item !== index) : [...value, index])}>
          <span className="flex items-center gap-2">{index === 1 && <GlobeAltIcon className="h-5 w-5 text-pink-300" />}{group.label}</span><ChevronDownIcon className={`h-4 w-4 ${mobileGroups.includes(index) ? 'rotate-180' : ''}`} />
        </button>
        <ul id={`mobile-nav-${index}`} hidden={!mobileGroups.includes(index)} className={`nawaya-mobile-links nawaya-mobile-links-${index}`}>{links(index)}</ul>
      </div>)}
    </nav>
    {notificationsOpen && <div id="nawaya-notifications" className="nawaya-notification-anchor">
      {currentUser ? <NotificationsPanel onClose={() => { setNotificationsOpen(false); notificationTrigger.current?.focus(); }} />
        : <p role="status" className="nawaya-notification-popover p-4 text-sm text-white">سجّلي الدخول لمتابعة إشعارات الورش.</p>}
    </div>}
  </header>;
}
