
import React, { useState, useEffect, useRef } from 'react';
import { Page } from '../types';
import { AcademicCapIcon, ArrowLeftOnRectangleIcon, BellIcon, ChatBubbleIcon, ChatBubbleLeftRightIcon, ChevronDownIcon, CloseIcon, CollectionIcon, DocumentTextIcon, EnvelopeIcon, GlobeAltIcon, InformationCircleIcon, InstagramIcon, LightBulbIcon, LoginIcon, PlayCircleIcon, ShoppingCartIcon, SparklesIcon, UserCircleIcon, UserIcon, UsersIcon, VideoIcon } from './icons';
import { useUser } from '../context/UserContext';
import NotificationsPanel from './NotificationsPanel';

interface HeaderProps {
  onLoginClick: (hideRegister?: boolean) => void;
  onRegisterClick: () => void; // Kept for interface compatibility
  onNavigate: (target: Page | string) => void;
  onScrollToSection: (sectionId: string) => void;
  onShowVideo: () => void;
  onShowBio?: () => void;
  onShowWorkshopMedia?: () => void;
  onShowResources?: () => void;
  onShowPhotoAlbum: () => void;
  onShowInstagram: () => void;
  onShowPress?: () => void;
  onShowLetters?: () => void;
  onShowSocial?: () => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (isOpen: boolean) => void;
  onBoutiqueClick: () => void;
  onRequestConsultationClick: () => void;
  onOpenNavigationHub: () => void;
  isHomePage?: boolean;
  isVisible?: boolean;
}

const LogoButton: React.FC<{ logoUrl?: string; onClick: () => void; isMobile?: boolean }> = ({ logoUrl, onClick, isMobile }) => {
  const sizeClasses = isMobile ? 'w-16 h-16' : 'w-16 h-16 md:w-24 md:h-24';

  if (logoUrl) {
    const btnClasses = `group ${sizeClasses} flex items-center justify-center rounded-full transition-all duration-500 transform hover:scale-105 focus:outline-none shadow-[0_0_20px_rgba(236,72,153,0.3)] hover:shadow-[0_0_30px_rgba(236,72,153,0.6)] bg-white border-2 border-pink-400/30 hover:border-pink-400/50 overflow-hidden isolate`;
    return (
      <button
        onClick={onClick}
        className={btnClasses}
        aria-label="الصفحة الرئيسية"
        style={{ WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
      >
        <div className="w-full h-full flex items-center justify-center rounded-full overflow-hidden" style={{ WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}>
          <img
            src={logoUrl}
            onError={(e) => { const img = e.currentTarget; if (!img.dataset.fallback) { img.dataset.fallback = '1'; img.src = '/logo-icon.svg'; } }}
            alt="Nawaya Logo"
            className="w-full h-full object-contain transition-all duration-500 group-hover:scale-110 drop-shadow-md"
          />
        </div>
      </button>
    );
  }

  // Fallback text-only state without the white circle background
  return (
    <button
      onClick={onClick}
      className="group flex items-center justify-center transition-all duration-500 transform hover:scale-105 focus:outline-none"
      aria-label="الصفحة الرئيسية"
    >
      <div className="flex items-center justify-center font-bold font-sans" dir="ltr">
        <span className="w-8 h-8 md:w-10 md:h-10 flex items-center justify-center bg-gradient-to-br from-purple-800 to-pink-600 text-white rounded-lg shadow-lg text-xl md:text-2xl mr-1 group-hover:rotate-12 transition-transform duration-500">
          N
        </span>
        <span className="text-xl md:text-2xl bg-clip-text text-transparent bg-gradient-to-r from-purple-800 to-pink-600 tracking-wider">
          AWAYA
        </span>
      </div>
    </button>
  );
};

const Header: React.FC<HeaderProps> = ({
  onLoginClick, onRegisterClick, onNavigate, onScrollToSection, onShowVideo, onShowBio, onShowWorkshopMedia, onShowResources, onShowPhotoAlbum, onShowInstagram, onShowPress, onShowLetters, onShowSocial,
  isMobileMenuOpen, setIsMobileMenuOpen, onBoutiqueClick, onRequestConsultationClick, onOpenNavigationHub, isHomePage = false,
  isVisible = true
}) => {
  const { currentUser: user, logout: onLogout, notifications, drhopeData } = useUser();
  const [isNotificationsPanelOpen, setIsNotificationsPanelOpen] = useState(false);
  const [isMobileNotificationsOpen, setIsMobileNotificationsOpen] = useState(false);
  const [showGuestNotificationMessage, setShowGuestNotificationMessage] = useState(false);
  const desktopNotificationContainerRef = useRef<HTMLDivElement>(null);
  const mobileNotificationContainerRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const mobileMenusRef = useRef<HTMLDivElement>(null);

  const unreadCount = user ? notifications.filter(n => !n.read).length : 0;
  const hasAutoOpenedRef = useRef(false);

  // Auto-open notifications panel on load if user has any notifications
  useEffect(() => {
    if (user && notifications && notifications.length > 0 && !hasAutoOpenedRef.current) {
      hasAutoOpenedRef.current = true;
      setIsNotificationsPanelOpen(true);
    }
  }, [user, notifications]);

  // Gentle one-time hint bubble next to the bell when there are unread notifications
  const [showNotifHint, setShowNotifHint] = useState(false);
  const notifHintShownRef = useRef(false);
  useEffect(() => {
    if (!user || unreadCount === 0 || notifHintShownRef.current) return;
    notifHintShownRef.current = true;
    const showTimer = setTimeout(() => setShowNotifHint(true), 2000);
    const hideTimer = setTimeout(() => setShowNotifHint(false), 8000);
    return () => { clearTimeout(showTimer); clearTimeout(hideTimer); };
  }, [user, unreadCount]);
  const notifHintText = unreadCount === 1 ? 'لديك إشعار جديد' : `لديك ${unreadCount} إشعارات جديدة`;
  const NotifHint = ({ onOpen }: { onOpen: () => void }) => (
    <button
      type="button"
      onClick={() => { setShowNotifHint(false); onOpen(); }}
      className="absolute top-full left-0 mt-3 whitespace-nowrap bg-fuchsia-600 text-white text-xs font-bold rounded-xl px-3 py-2 shadow-xl shadow-fuchsia-900/40 z-50 animate-fade-in-up"
    >
      <span className="absolute -top-1 left-4 w-2.5 h-2.5 bg-fuchsia-600 rotate-45"></span>
      🔔 {notifHintText}
    </button>
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Close mobile guest message
      if (window.innerWidth < 768 && mobileNotificationContainerRef.current && !mobileNotificationContainerRef.current.contains(event.target as Node)) {
        setShowGuestNotificationMessage(false);
      }
      // Close mobile menu if clicked outside
      if (isMobileMenuOpen && mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node) && !(event.target as Element).closest('.mobile-menu-trigger')) {
        setIsMobileMenuOpen(false);
      }
    };

    if (showGuestNotificationMessage || isMobileMenuOpen) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [showGuestNotificationMessage, isMobileMenuOpen]);

  const handleCloseMobileMenu = () => setIsMobileMenuOpen(false);

  const handleMobileLinkClick = (action: () => void) => {
    action();
    handleCloseMobileMenu();
  }

  const handleNotificationsToggle = () => {
    if (!user) {
      setShowGuestNotificationMessage(!showGuestNotificationMessage);
      return;
    }
    handleCloseMobileMenu();
    const willOpen = !isNotificationsPanelOpen;
    if (willOpen && unreadCount > 0) {
      // Mark as read logic is now handled individually
    }
    setIsNotificationsPanelOpen(willOpen);
    setShowNotifHint(false);
    setShowGuestNotificationMessage(false);
  }

  const handleMobileNotificationsToggle = () => {
    if (!user) {
      setShowGuestNotificationMessage(!showGuestNotificationMessage);
      return;
    }
    handleCloseMobileMenu();
    const willOpen = !isMobileNotificationsOpen;
    if (willOpen && unreadCount > 0) {
      // Mark as read logic is now handled individually
    }
    setIsMobileNotificationsOpen(willOpen);
    setShowNotifHint(false);
    setShowGuestNotificationMessage(false);
  }

  const [mobileMenuKind, setMobileMenuKind] = useState<'hope' | 'nour'>('hope');

  // Publish the height of the stacked mobile menu buttons so the page content can start below the taller header.
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const el = mobileMenusRef.current;
      const h = el && el.offsetHeight > 0 ? el.offsetHeight + 12 : 0; // 12px = the gap between header rows
      root.style.setProperty('--nawaya-menus-h', `${h}px`);
    };
    update();
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('resize', update); root.style.setProperty('--nawaya-menus-h', '0px'); };
  }, []);

  // Publish the real header height (any screen size) so the page content, and the notices strip, always start below it.
  useEffect(() => {
    const root = document.documentElement;
    const el = headerRef.current;
    if (!el) return;
    const update = () => root.style.setProperty('--nawaya-header-h', `${Math.ceil(el.getBoundingClientRect().height)}px`);
    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    window.addEventListener('resize', update);
    return () => { ro?.disconnect(); window.removeEventListener('resize', update); root.style.removeProperty('--nawaya-header-h'); };
  }, []);

  const handleDrHopeMenuToggle = (kind: 'hope' | 'nour' = 'hope') => {
    const sameOpen = isMobileMenuOpen && mobileMenuKind === kind;
    setMobileMenuKind(kind);
    setIsNotificationsPanelOpen(false);
    setIsMobileNotificationsOpen(false);
    setIsMobileMenuOpen(!sameOpen);
    setShowGuestNotificationMessage(false);
  }

  const handleProfileClick = () => {
    if (user) {
      onNavigate(Page.PROFILE);
    } else {
      onLoginClick(false);
    }
  };

  const navLinkClasses = `py-2 px-4 rounded-md font-semibold transition-all duration-300 text-slate-200 hover:text-white hover:bg-white/10 text-base`;
  const iconButtonClasses = `w-10 h-10 flex items-center justify-center rounded-full transition-all duration-300 transform hover:scale-110 text-slate-200 hover:bg-white/10 hover:text-pink-400`;
  const mobileIconButtonClasses = `w-full h-12 flex items-center justify-center rounded-xl bg-white/5 border border-white/5 text-slate-200 hover:bg-white/10 active:scale-95 transition-all`;
  const primaryButtonClasses = "bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-2.5 px-6 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg shadow-purple-900/30 hover:shadow-pink-500/30 border border-white/10 text-sm whitespace-nowrap";

  const headerLinks = drhopeData.headerLinks || {
    drhope: 'دكتور هوب',
    reviews: 'آراء المشتركات',
    profile: 'ملفي الشخصي',
  };

  const headerBgClass = 'bg-theme-header-gradient shadow-xl border-b border-white/10';

  // Component for Guest Notification Message
  const GuestNotificationMessage = () => (
    <div className="absolute top-full left-0 mt-3 w-72 bg-slate-900/95 backdrop-blur-xl border border-fuchsia-500/30 rounded-xl shadow-2xl p-4 z-50 text-right animate-fade-in-up">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-fuchsia-500/20 rounded-full text-fuchsia-400 flex-shrink-0">
          <InformationCircleIcon className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-white font-bold text-sm mb-1">خاص بالمشتركين</h4>
          <p className="text-slate-300 text-xs leading-relaxed">
            هذه الميزة متاحة فقط للأعضاء المسجلين لمتابعة تحديثات الورش.
          </p>
        </div>
      </div>
      {/* Arrow */}
      <div className="absolute -top-2 left-4 w-4 h-4 bg-slate-900 border-t border-l border-fuchsia-500/30 transform rotate-45"></div>
    </div>
  );

  return (
    <>
      <style>{`
        @keyframes nawaya-bell-shake {
          0%, 14%, 100% { transform: rotate(0deg); }
          2% { transform: rotate(16deg); } 4% { transform: rotate(-14deg); } 6% { transform: rotate(12deg); }
          8% { transform: rotate(-10deg); } 10% { transform: rotate(6deg); } 12% { transform: rotate(-3deg); }
        }
        .nawaya-bell-shake { transform-origin: 50% 10%; animation: nawaya-bell-shake 8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .nawaya-bell-shake { animation: none; } }
      `}</style>
      {/* 
        HEADER STRUCTURE:
        Mobile: Vertical Flex (Row 1: Icons, Row 2: Profile)
        Desktop: Horizontal Flex
      */}
      <header ref={headerRef} style={{ top: 'var(--nawaya-ticker-h, 0px)' }} className={`fixed left-0 right-0 z-50 transition-transform duration-1000 ease-in-out ${headerBgClass} ${isVisible ? 'translate-y-0' : '-translate-y-full'}`}>

        {/* MOBILE HEADER LAYOUT (Two Rows) */}
        <div className="md:hidden flex flex-col p-3 gap-2">
          {/* Row 1: Logo & Actions */}
          <div className="relative flex items-center justify-between">

            {/* Right: Logo */}
            <div className="flex-shrink-0">
              <LogoButton logoUrl={drhopeData.logoUrl} onClick={() => onNavigate(Page.WORKSHOPS)} isMobile={true} />
            </div>

            {/* Left: Action Icons Row (fills the space between the logo and the screen edge) */}
            <div className="flex-1 grid grid-cols-3 gap-2 ms-3 cursor-pointer">

              {/* Navigation Hub */}
              <button onClick={onOpenNavigationHub} className={mobileIconButtonClasses} title="إلى أين تودّين الذهاب؟">
                <GlobeAltIcon className="w-6 h-6" />
              </button>

              {/* Notifications */}
              <div ref={mobileNotificationContainerRef}>
                <button onClick={handleMobileNotificationsToggle} className={`${mobileIconButtonClasses} relative`}>
                  <BellIcon className={`w-6 h-6 ${user && unreadCount > 0 && !isMobileNotificationsOpen ? 'nawaya-bell-shake' : ''}`} />
                  {user && unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-3.5 w-3.5 bg-fuchsia-600 rounded-full text-[9px] flex items-center justify-center text-white font-bold animate-pulse shadow-lg shadow-fuchsia-500/50">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {user && showNotifHint && !isMobileNotificationsOpen && <NotifHint onOpen={() => setIsMobileNotificationsOpen(true)} />}
                {!user && showGuestNotificationMessage && <GuestNotificationMessage />}
              </div>

              {/* Login/Logout */}
              {user ? (
                <button
                  onClick={onLogout}
                  className={`${mobileIconButtonClasses} gap-1.5 !text-red-300 hover:bg-red-500/10 hover:border-red-500/30`}
                  title="تسجيل الخروج"
                >
                  <ArrowLeftOnRectangleIcon className="w-5 h-5 shrink-0" />
                  <span className="text-xs font-bold">خروج</span>
                </button>
              ) : (
                <button
                  onClick={() => onLoginClick(false)}
                  className={`${mobileIconButtonClasses} gap-1.5`}
                  title="تسجيل الدخول"
                >
                  <LoginIcon className="w-5 h-5 shrink-0" />
                  <span className="text-xs font-bold">دخول</span>
                </button>
              )}
            </div>
          </div>

          {/* The two menus share one row; the profile button keeps its own full-width, prominent row */}
          <div ref={mobileMenusRef} className="grid grid-cols-2 gap-2">
            {([['hope', 'دكتور هوب', UserCircleIcon], ['nour', 'عالمنا', SparklesIcon]] as const).map(([kind, label, MenuIcon]) => {
              const open = isMobileMenuOpen && mobileMenuKind === kind;
              return (
                <button
                  key={kind}
                  onClick={() => handleDrHopeMenuToggle(kind)}
                  aria-expanded={open}
                  className={`mobile-menu-trigger flex items-center justify-center gap-2 border rounded-xl px-2 py-2.5 text-sm font-bold shadow-lg active:scale-[0.99] transition-all duration-300 ${open ? 'bg-fuchsia-500/20 border-fuchsia-500/50 text-white' : 'bg-white/5 border-white/10 text-slate-100 hover:bg-white/10'}`}
                >
                  <MenuIcon className="w-5 h-5 text-pink-300 shrink-0" />
                  <span>{label}</span>
                  <ChevronDownIcon className={`w-4 h-4 shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
                </button>
              );
            })}
          </div>

          {/* Large Profile Button (the heart of the site) */}
          <div className="w-full">
            <button
              onClick={handleProfileClick}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-800 to-fuchsia-700 hover:from-purple-700 hover:to-fuchsia-600 text-white font-bold py-3 rounded-xl shadow-lg border border-white/10 active:scale-[0.99] transition-all"
            >
              <UserIcon className="w-5 h-5" />
              <span>{user ? 'الملف الشخصي' : 'تسجيل الدخول للملف الشخصي'}</span>
            </button>
          </div>
        </div>


        {/* DESKTOP HEADER LAYOUT (Original) */}
        <nav className="hidden md:flex container mx-auto px-6 h-24 items-center justify-between">
          <div className="flex justify-start items-center gap-3 flex-[0.6]">
            <LogoButton logoUrl={drhopeData.logoUrl} onClick={() => onNavigate(Page.WORKSHOPS)} />
          </div>

          <div className="flex items-center justify-center gap-x-3">
            <div className="relative group">
              <button className={`${navLinkClasses} flex items-center gap-x-1.5`}>
                <UserCircleIcon className="w-5 h-5 text-pink-300" />
                <span>دكتور هوب</span>
                <ChevronDownIcon className="w-4 h-4 transition-transform group-hover:rotate-180" />
              </button>
              {/* Desktop Dropdown */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transform transition-all duration-300 ease-in-out group-hover:translate-y-2 translate-y-4 bg-theme-header-gradient backdrop-blur-2xl rounded-xl shadow-2xl mt-2 p-2 w-[300px] border border-white/10 z-10 ring-1 ring-black/20">
                <div className="grid grid-cols-1 gap-2 text-slate-200">
                  <div onClick={onShowBio || onShowVideo} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <DocumentTextIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-base">تعرّفي على د. هوب</span><span className="text-xs text-slate-400 block">قصتها ورسالتها</span></div>
                  </div>
                  <div onClick={onShowVideo} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <PlayCircleIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">مقاطع ولقاءات</span><span className="text-xs text-slate-400 block">شاهدي كلماتها وحواراتها</span></div>
                  </div>
                  <div onClick={onShowPress} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <DocumentTextIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">د. هوب في الإعلام</span><span className="text-xs text-slate-400 block">ما كُتب عنها في الصحافة</span></div>
                  </div>
                  <div onClick={onShowPhotoAlbum} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <CollectionIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">ألبوم اللحظات</span><span className="text-xs text-slate-400 block">صور من ورشنا ولقاءاتنا</span></div>
                  </div>
                  <div onClick={onShowLetters} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <EnvelopeIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">رسائل أسرار الأمل</span><span className="text-xs text-slate-400 block">كلمات من القلب إلى القلب</span></div>
                  </div>
                  <div onClick={onShowSocial} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <GlobeAltIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">تابعيها على منصاتها</span><span className="text-xs text-slate-400 block">نواياها اليومية بين يديك</span></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative group">
              <button className={`${navLinkClasses} flex items-center gap-x-1.5`}>
                <SparklesIcon className="w-5 h-5 text-pink-300" />
                <span>عالمنا</span>
                <ChevronDownIcon className="w-4 h-4 transition-transform group-hover:rotate-180" />
              </button>
              {/* Desktop Dropdown */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transform transition-all duration-300 ease-in-out group-hover:translate-y-2 translate-y-4 bg-theme-header-gradient backdrop-blur-2xl rounded-xl shadow-2xl mt-2 p-2 w-[320px] border border-white/10 z-10 ring-1 ring-black/20">
                <div className="grid grid-cols-1 gap-2 text-slate-200">
                  <div onClick={() => onScrollToSection('workshops_section')} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <AcademicCapIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">الورش</span><span className="text-xs text-slate-400 block">اختاري ورشتك وابدئي رحلتك</span></div>
                  </div>
                  <div onClick={() => onNavigate(Page.REVIEWS)} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <ChatBubbleLeftRightIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">{headerLinks.reviews}</span><span className="text-xs text-slate-400 block">تجارب حقيقية من القلب</span></div>
                  </div>
                  <div onClick={() => onNavigate(Page.PARTNERS)} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <UsersIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">شركاء النجاح</span><span className="text-xs text-slate-400 block">من يسير معنا في الرحلة</span></div>
                  </div>
                  <div onClick={onShowInstagram} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <InstagramIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">لقاءات إنستغرام المباشرة</span><span className="text-xs text-slate-400 block">لقاءات حيّة مع د. هوب</span></div>
                  </div>
                  {onShowWorkshopMedia && (
                  <div onClick={onShowWorkshopMedia} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <PlayCircleIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">فيديوهات وصور الورش</span><span className="text-xs text-slate-400 block">مجلد لكل ورشة بما فيها</span></div>
                  </div>
                  )}
                  {onShowResources && (
                  <div onClick={onShowResources} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <LightBulbIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">تمارين ومحتوى</span><span className="text-xs text-slate-400 block">تمارين وملفات وروابط للجميع</span></div>
                  </div>
                  )}
                  <div onClick={onRequestConsultationClick} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200 border-t border-white/5 mt-1">
                    <ChatBubbleIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">استشارة خاصة</span><span className="text-xs text-slate-400 block">تحدثي مباشرة مع المختصين</span></div>
                  </div>
                  <div onClick={onBoutiqueClick} className="group flex items-center gap-x-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-200">
                    <ShoppingCartIcon className="w-6 h-6 text-pink-400 flex-shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <div><span className="font-bold text-white text-sm">البوتيك</span><span className="text-xs text-slate-400 block">منتجات مختارة بعناية لك</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end items-center gap-2 lg:gap-4 flex-[1.4]">
            <div className="relative" ref={desktopNotificationContainerRef}>
              <button onClick={handleNotificationsToggle} className={`${iconButtonClasses} relative`}>
                <BellIcon className={`w-6 h-6 ${user && unreadCount > 0 && !isNotificationsPanelOpen ? 'nawaya-bell-shake' : ''}`} />
                {user && unreadCount > 0 && (
                  <span className="absolute top-0 right-0 h-4 w-4 bg-fuchsia-600 rounded-full text-[10px] flex items-center justify-center text-white font-bold animate-pulse shadow-lg shadow-fuchsia-500/50">
                    {unreadCount}
                  </span>
                )}
              </button>
              {user && isNotificationsPanelOpen && <NotificationsPanel onClose={() => setIsNotificationsPanelOpen(false)} />}
              {user && showNotifHint && !isNotificationsPanelOpen && <NotifHint onOpen={() => setIsNotificationsPanelOpen(true)} />}
              {!user && showGuestNotificationMessage && <GuestNotificationMessage />}
            </div>

            <button onClick={handleProfileClick} className={`hidden md:flex items-center gap-x-2 ${navLinkClasses} !px-2 whitespace-nowrap`}>
              <UserIcon className="w-5 h-5" />
              <span>الملف الشخصي</span>
            </button>

            <button onClick={onOpenNavigationHub} className={iconButtonClasses} title="إلى أين تودّين الذهاب؟">
              <GlobeAltIcon className="w-6 h-6" />
            </button>

            {user ? (
              <button
                onClick={onLogout}
                className={`hidden md:flex items-center gap-x-2 text-red-400 hover:text-red-300 font-bold transition-colors py-2 px-3 hover:bg-white/5 rounded-md`}
                title="تسجيل الخروج"
              >
                <ArrowLeftOnRectangleIcon className="w-5 h-5" />
                <span>خروج</span>
              </button>
            ) : (
              <div className="hidden md:flex gap-3 ms-2">
                <button onClick={() => onLoginClick(false)} className={primaryButtonClasses}>
                  تسجيل دخول / انشاء حساب
                </button>
              </div>
            )}
          </div>
        </nav>

        {/* Mobile Dropdown Menu (Replacing Sidebar) */}
        {isMobileMenuOpen && (
          <div
            ref={mobileMenuRef}
            className="absolute top-full left-0 right-0 bg-theme-header-gradient border-b border-white/10 shadow-2xl overflow-hidden md:hidden z-40 animate-slide-down"
          >
            <div className="p-4 space-y-2 max-h-[80vh] overflow-y-auto custom-scrollbar">
              {mobileMenuKind === 'hope' ? (
              <>
              <h3 className="text-xs font-bold text-fuchsia-300 uppercase tracking-widest px-2 mb-2">دكتور هوب</h3>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => handleMobileLinkClick(onShowBio || onShowVideo)} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <DocumentTextIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">تعرّفي على د. هوب</span>
                </button>
                <button onClick={() => handleMobileLinkClick(onShowVideo || (() => {}))} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <PlayCircleIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">مقاطع ولقاءات</span>
                </button>
                <button onClick={() => handleMobileLinkClick(onShowPress || (() => {}))} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <DocumentTextIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">د. هوب في الإعلام</span>
                </button>
                <button onClick={() => handleMobileLinkClick(onShowPhotoAlbum)} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <CollectionIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">ألبوم اللحظات</span>
                </button>
                <button onClick={() => handleMobileLinkClick(onShowLetters || (() => {}))} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <EnvelopeIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">رسائل أسرار الأمل</span>
                </button>
                <button onClick={() => handleMobileLinkClick(onShowSocial || (() => {}))} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <GlobeAltIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">تابعيها على منصاتها</span>
                </button>
              </div>

              </>
              ) : (
              <>
              <h3 className="text-xs font-bold text-fuchsia-300 uppercase tracking-widest px-2 mb-2">عالمنا</h3>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => handleMobileLinkClick(() => onScrollToSection('workshops_section'))} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <AcademicCapIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">الورش</span>
                </button>
                <button onClick={() => handleMobileLinkClick(() => onNavigate(Page.REVIEWS))} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <ChatBubbleLeftRightIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">آراء المشتركات</span>
                </button>
                <button onClick={() => handleMobileLinkClick(() => onNavigate(Page.PARTNERS))} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <UsersIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">شركاء النجاح</span>
                </button>
                <button onClick={() => handleMobileLinkClick(onShowInstagram)} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <InstagramIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">لقاءات إنستغرام المباشرة</span>
                </button>
                {onShowWorkshopMedia && (
                <button onClick={() => handleMobileLinkClick(onShowWorkshopMedia)} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <PlayCircleIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">فيديوهات وصور الورش</span>
                </button>
                )}
                {onShowResources && (
                <button onClick={() => handleMobileLinkClick(onShowResources)} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <LightBulbIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">تمارين ومحتوى</span>
                </button>
                )}
                <button onClick={() => handleMobileLinkClick(onRequestConsultationClick)} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <ChatBubbleIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">استشارة خاصة</span>
                </button>
                <button onClick={() => handleMobileLinkClick(onBoutiqueClick)} className="bg-white/5 hover:bg-white/10 p-3 rounded-lg text-right flex flex-col gap-2 group transition-colors">
                  <ShoppingCartIcon className="w-6 h-6 text-fuchsia-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-bold text-slate-200">البوتيك</span>
                </button>
              </div>
              </>
              )}
              <div className="h-1 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-pink-500 mt-2"></div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Notifications Overlay */}
      {isMobileNotificationsOpen && (
        <div className="md:hidden relative">
          <NotificationsPanel onClose={() => setIsMobileNotificationsOpen(false)} isMobile={true} />
        </div>
      )}

      {/* Animation Style */}
      <style>{`
        @keyframes slide-down {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-down {
            animation: slide-down 0.3s ease-out forwards;
        }
      `}</style>
    </>
  );
};

export default Header;

export function followRoute(event: React.MouseEvent<HTMLAnchorElement>, onRoute: (path: string) => void) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  onRoute(new URL(event.currentTarget.href).pathname);
}
