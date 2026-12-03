import React, { useEffect, useState } from 'react';
import { CloseIcon } from './icons';

const DISMISS_KEY = 'drhope_install_dismissed';
const DISMISS_DAYS = 14;
const SHOW_DELAY_MS = 6000;

type Mode = 'android-prompt' | 'android-manual' | 'ios' | 'inapp-android' | 'inapp-ios';

const safeGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;

const detectPlatform = () => {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|Snapchat|TikTok|musical_ly|Line\/|WhatsApp|; wv\)/i.test(ua);
  return { isIOS, isAndroid, inApp };
};

/** بانر «أضيفي Dr. Hope لشاشتك»: يظهر على الجوال فقط، ولا يظهر إن كان الموقع مفتوحًا كتطبيق أو أُغلق مؤخرًا. */
const InstallAppBanner: React.FC = () => {
  const [mode, setMode] = useState<Mode | null>(null);
  const [visible, setVisible] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [deferred, setDeferred] = useState<any>(null);

  useEffect(() => {
    // معاينة للتطوير فقط (npm run dev): ?install_preview=ios | android | android-prompt | inapp-ios | inapp-android
    if (import.meta.env.DEV) {
      const preview = new URLSearchParams(window.location.search).get('install_preview');
      const map: Record<string, Mode> = {
        ios: 'ios', android: 'android-manual', 'android-prompt': 'android-prompt',
        'inapp-ios': 'inapp-ios', 'inapp-android': 'inapp-android',
      };
      if (preview && map[preview]) { setMode(map[preview]); setVisible(true); return; }
    }
    if (isStandalone()) return;
    const { isIOS, isAndroid, inApp } = detectPlatform();
    if (!isIOS && !isAndroid) return; // الجوال فقط
    const last = Number(safeGet(DISMISS_KEY) || 0);
    if (last && Date.now() - last < DISMISS_DAYS * 86400000) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e);
      setMode('android-prompt');
    };
    const onInstalled = () => { setVisible(false); safeSet(DISMISS_KEY, String(Date.now() + 365 * 86400000)); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    if (inApp) setMode(isIOS ? 'inapp-ios' : 'inapp-android');
    else if (isIOS) setMode('ios');
    else setMode('android-manual'); // يتحول إلى android-prompt إن أطلق المتصفح الحدث

    const t = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (!visible || !mode) return null;

  const dismiss = () => { safeSet(DISMISS_KEY, String(Date.now())); setVisible(false); };

  const install = async () => {
    if (!deferred) { setShowSteps(true); return; }
    try {
      deferred.prompt();
      await deferred.userChoice;
    } catch { /* ignore */ }
    setDeferred(null);
    setVisible(false);
  };

  const openInChrome = () => {
    const { host, pathname, search } = window.location;
    window.location.href = `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;end`;
  };

  const inApp = mode === 'inapp-android' || mode === 'inapp-ios';
  const title = inApp ? 'افتحي Dr. Hope في المتصفح' : 'أضيفي Dr. Hope لشاشتك';
  const sub = inApp
    ? 'لتثبيته كتطبيق، لا بد من فتح الموقع في المتصفح وليس من داخل هذا التطبيق.'
    : 'يفتح بضغطة واحدة مثل أي تطبيق، بدون تحميل من المتجر.';

  let steps = '';
  if (mode === 'ios') steps = 'اضغطي زر المشاركة (المربع والسهم للأعلى) في أسفل المتصفح، ثم اختاري «إضافة إلى الشاشة الرئيسية».';
  else if (mode === 'inapp-ios') steps = 'اضغطي ⋯ أو أيقونة المتصفح في الزاوية، ثم «فتح في Safari»، وبعدها أضيفيه من زر المشاركة.';
  else if (mode === 'android-manual' || mode === 'android-prompt') steps = 'من قائمة المتصفح (⋮) اختاري «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».';

  const buttonLabel =
    mode === 'android-prompt' ? 'تثبيت' : mode === 'inapp-android' ? 'فتح في المتصفح' : 'كيف؟';
  const onButton =
    mode === 'android-prompt' ? install : mode === 'inapp-android' ? openInChrome : () => setShowSteps((v) => !v);

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-label="تثبيت التطبيق"
      className="fixed left-3 right-3 z-[60] mx-auto max-w-md rounded-2xl bg-white shadow-2xl border border-purple-100 p-3"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 88px)' }}
    >
      <div className="flex items-center gap-3">
        <img src="/icons/icon-192.png" alt="" className="w-12 h-12 rounded-xl flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-900 text-sm leading-tight">{title}</p>
          <p className="text-gray-500 text-xs mt-0.5 leading-snug">{sub}</p>
        </div>
        <button
          type="button"
          onClick={onButton}
          className="flex-shrink-0 rounded-full bg-gradient-to-l from-pink-600 to-purple-700 text-white text-xs font-bold px-4 py-2"
        >
          {buttonLabel}
        </button>
        <button type="button" onClick={dismiss} aria-label="إغلاق" className="flex-shrink-0 text-gray-400 p-1">
          <CloseIcon className="w-4 h-4" />
        </button>
      </div>
      {showSteps && steps && (
        <p className="mt-2 text-xs text-gray-700 bg-purple-50 rounded-lg p-2 leading-relaxed">{steps}</p>
      )}
    </div>
  );
};

export default InstallAppBanner;
