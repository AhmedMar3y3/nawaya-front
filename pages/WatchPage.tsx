
import React from 'react';
import Player from '@vimeo/player';
import { Workshop, Recording, SubscriptionStatus } from '../types';
import { useUser } from '../context/UserContext';
import { ArrowLeftIcon, LockClosedIcon, VideoIcon, ExternalLinkIcon } from '../components/icons';

interface WatchPageProps {
  workshop: Workshop;
  recording: Partial<Recording> & { name?: string, url: string }; // Allow partial for live links
  onBack: () => void;
}

const WatchPage: React.FC<WatchPageProps> = ({ workshop, recording, onBack }) => {
  const { currentUser, earliestWorkshop } = useUser();

  React.useEffect(() => {
    // Lock body scroll
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      // Restore body scroll
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const isSubscribed = React.useMemo(() => {
    if ((workshop as any).is_subscribed || (workshop as any).isSubscribed) return true;

    if (earliestWorkshop && Number(earliestWorkshop.id) === Number(workshop.id) && earliestWorkshop.is_subscribed) {
      return true;
    }

    if (!currentUser) return false;

    return (currentUser.subscriptions || []).some(
      sub => Number(sub.workshopId) === Number(workshop.id) &&
        sub.status !== SubscriptionStatus.REFUNDED &&
        sub.isApproved !== false &&
        !sub.isPayItForwardDonation
    );
  }, [currentUser, earliestWorkshop, workshop]);

  const getMediaType = (url: string) => {
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
    if (url.includes('vimeo.com')) return 'vimeo';
    if (url.includes('zoom.us')) return 'zoom';
    if (url.match(/\.(mp4|webm|ogg|mov)$/i)) return 'video';
    if (url.match(/\.(mp3|wav|m4a|aac)$/i)) return 'audio';
    return 'iframe'; // Default to iframe/generic
  };

  const getEmbedUrl = (url: string, type: string) => {
    try {
      if (type === 'youtube') {
        const videoId = url.includes('v=') ? url.split('v=')[1].split('&')[0] : url.split('/').pop();
        return `https://www.youtube.com/embed/${videoId}`;
      }
      if (type === 'vimeo') {
        const videoId = url.split('/').pop();
        return `https://player.vimeo.com/video/${videoId}?title=0&byline=0&portrait=0&dnt=1`;
      }
      return url;
    } catch (e) {
      return url;
    }
  };

  const mediaType = getMediaType(recording.url);
  const baseEmbedUrl = getEmbedUrl(recording.url, mediaType);

  // ===== متابعة المشاهدة من حيث توقفت (Vimeo فقط، على نفس الجهاز) =====
  const resumeKey = `nawaya_resume_${(currentUser as any)?.id ?? 'guest'}_${recording.url}`;
  const savedSeconds = React.useMemo(() => {
    if (mediaType !== 'vimeo') return 0;
    try {
      const v = Number(localStorage.getItem(resumeKey));
      return Number.isFinite(v) && v > 10 ? Math.floor(v) : 0;
    } catch (e) {
      return 0;
    }
  }, [resumeKey, mediaType]);
  // نثبّت وقت البداية عند فتح الصفحة فقط حتى لا يُعاد تحميل الفيديو أثناء المشاهدة
  const startAt = React.useRef(savedSeconds).current;
  const embedUrl = mediaType === 'vimeo' && startAt > 0 ? `${baseEmbedUrl}#t=${startAt}s` : baseEmbedUrl;
  const vimeoFrameRef = React.useRef<HTMLIFrameElement>(null);

  const [vimeoTime, setVimeoTime] = React.useState<{ current: number; total: number } | null>(null);
  // تشغيل تلقائي: إن رفض المتصفح الصوت نبدأ بلا صوت ونعرض زر «تشغيل الصوت»
  const vimeoPlayerRef = React.useRef<Player | null>(null);
  const [needsUnmute, setNeedsUnmute] = React.useState(false);
  // ===== تنبيهات صفحة المشاهدة (بند 2) =====
  const [showResumeNote, setShowResumeNote] = React.useState(true);
  const [showRotateNote, setShowRotateNote] = React.useState(true);
  const [isPortraitPhone, setIsPortraitPhone] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px) and (orientation: portrait)');
    const update = () => setIsPortraitPhone(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  React.useEffect(() => {
    const t = window.setTimeout(() => setShowResumeNote(false), 10000);
    return () => window.clearTimeout(t);
  }, []);
  // =========================================
  const formatTime = (sec: number) => {
    const t = Math.max(0, Math.floor(sec));
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const ss = t % 60;
    const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
    return `${h > 0 ? h + ':' : ''}${mm}:${String(ss).padStart(2, '0')}`;
  };

  React.useEffect(() => {
    if (mediaType !== 'vimeo') return;
    const iframe = vimeoFrameRef.current;
    if (!iframe) return;
    const player = new Player(iframe);
    vimeoPlayerRef.current = player;
    let lastSaved = 0;
    player.on('loaded', () => {
      if (startAt > 0) player.setCurrentTime(startAt).catch(() => {});
      player.play().catch(() => {
        player.setMuted(true)
          .then(() => player.play())
          .then(() => setNeedsUnmute(true))
          .catch(() => {});
      });
      player.getDuration().then(total => setVimeoTime({ current: startAt, total })).catch(() => {});
    });
    player.on('timeupdate', (d: { seconds: number; duration: number }) => {
      setVimeoTime(prev => (prev && Math.floor(prev.current) === Math.floor(d.seconds) ? prev : { current: d.seconds, total: d.duration }));
      try {
        if (Date.now() - lastSaved < 5000) return;
        lastSaved = Date.now();
        if (d.seconds > 10 && d.seconds < d.duration - 15) {
          localStorage.setItem(resumeKey, String(Math.floor(d.seconds)));
        } else if (d.seconds >= d.duration - 15) {
          localStorage.removeItem(resumeKey);
        }
      } catch (e) { /* التخزين غير متاح: نتجاهل */ }
    });
    player.on('ended', () => {
      try { localStorage.removeItem(resumeKey); } catch (e) {}
    });
    player.on('volumechange', (d: { volume: number }) => {
      if (d && d.volume > 0) setNeedsUnmute(false);
    });
    return () => {
      // لا نستخدم destroy لأنه يحذف الإطار من الصفحة؛ نكتفي بإيقاف المراقبة
      player.off('loaded');
      player.off('timeupdate');
      player.off('ended');
      player.off('volumechange');
      vimeoPlayerRef.current = null;
    };
  }, [mediaType, resumeKey, startAt]);
  // =====================================================================

  const renderPlayer = () => {
    switch (mediaType) {
      case 'youtube':
      case 'vimeo':
        return (
          <div className="w-full h-full">
            <div className="w-full h-full bg-black shadow-2xl relative">
              <iframe
                ref={vimeoFrameRef}
                src={embedUrl}
                className="w-full h-full border-0"
                title={recording.name || workshop.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              ></iframe>
              {mediaType === 'vimeo' && needsUnmute && (
                <button
                  type="button"
                  onClick={() => {
                    const pl = vimeoPlayerRef.current;
                    if (!pl) return;
                    pl.setMuted(false).then(() => pl.setVolume(1)).catch(() => {});
                    setNeedsUnmute(false);
                  }}
                  className="absolute bottom-16 right-4 z-10 rounded-full bg-gradient-to-r from-purple-800 to-pink-600 px-5 py-2 text-sm font-bold text-white shadow-lg"
                >
                  🔊 اضغطي لتشغيل الصوت
                </button>
              )}
            </div>
          </div>
        );
      case 'video':
        return (
          <div className="w-full h-full">
            <div className="w-full h-full bg-black shadow-2xl">
              <video controls className="w-full h-full object-contain block" poster={workshop.thumbnail}>
                <source src={recording.url} />
                متصفحك لا يدعم تشغيل الفيديو.
              </video>
            </div>
          </div>
        );
      case 'audio':
        return (
          <div className="flex flex-col items-center justify-center gap-6 p-8 bg-slate-800/50 rounded-2xl border border-white/10 shadow-2xl mx-4">
            <div className="w-24 h-24 bg-purple-500/20 rounded-full flex items-center justify-center animate-pulse">
              <VideoIcon className="w-12 h-12 text-purple-400" />
            </div>
            <audio controls className="w-full max-w-md">
              <source src={recording.url} />
              متصفحك لا يدعم تشغيل الصوت.
            </audio>
            <p className="text-slate-400 text-sm">تسجيل صوتي للورشة</p>
          </div>
        );
      case 'zoom':
        const isZoomRecording = recording.url.includes('/rec/') || recording.url.includes('/play/');
        
        if (isZoomRecording) {
          return (
            <div className="w-full h-full flex flex-col items-center justify-center">
              <div className="w-full h-full bg-slate-900 overflow-hidden relative group shadow-2xl">
                <iframe
                  src={recording.url}
                  className="w-full h-full border-0"
                  title={recording.name || workshop.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-presentation"
                ></iframe>
              </div>
            </div>
          );
        }

        return (
          <div className="flex flex-col items-center justify-center gap-8 p-8 text-center max-w-md mx-auto">
            <div className="relative">
              <div className="w-24 h-24 bg-fuchsia-500/10 rounded-3xl flex items-center justify-center border border-fuchsia-500/30">
                <svg className="w-16 h-16 text-fuchsia-400" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 18.5c-3.59 0-6.5-2.91-6.5-6.5s2.91-6.5 6.5-6.5 6.5 2.91 6.5 6.5-2.91 6.5-6.5 6.5zm4.5-6.5l-6 3.5v-7l6 3.5z" />
                </svg>
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-pink-500 rounded-full border-4 border-black animate-pulse flex items-center justify-center">
                <div className="w-2 h-2 bg-white rounded-full"></div>
              </div>
            </div>
            
            <div className="space-y-3">
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {isZoomRecording ? 'تسجيل الورشة (ZOOM)' : 'البث المباشر (ZOOM)'}
              </h2>
              <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
                {isZoomRecording 
                  ? 'سيتم فتح تسجيل الورشة في المتصفح الخارجي لمشاهدة المحتوى.'
                  : 'للحصول على أفضل تجربة، سيتم فتح رابط الورشة في تطبيق Zoom أو المتصفح الخارجي.'}
              </p>
            </div>

            <div className="w-full space-y-4 pt-4">
              <a 
                href={recording.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 w-full py-4 px-8 bg-theme-gradient-btn hover:opacity-95 text-white font-bold text-lg rounded-2xl transition-all shadow-[0_0_30px_rgba(192,38,211,0.3)] active:scale-95 group"
              >
                <span>{isZoomRecording ? 'مشاهدة التسجيل الآن' : 'دخول البث المباشر الآن'}</span>
                <ExternalLinkIcon className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </a>

              <div className="pt-2">
                <p className="text-xs text-slate-500">
                  {isZoomRecording ? 'يرجى التأكد من اتصالك بالإنترنت.' : 'تأكدي من تثبيت تطبيق Zoom على جهازكِ.'}
                </p>
              </div>
            </div>
          </div>
        );
      default:
        return (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <div className="w-full h-full bg-slate-900 overflow-hidden relative group shadow-2xl">
              <iframe
                src={embedUrl}
                className="w-full h-full border-0"
                title={recording.name || workshop.title}
                allow="fullscreen"
                allowFullScreen
                sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-presentation"
              ></iframe>
            </div>
          </div>
        );
    }
  };

  // Live Zoom broadcast: a small window in the site's style (instead of a full black page)
  const isLiveZoom = mediaType === 'zoom' && !(recording.url.includes('/rec/') || recording.url.includes('/play/'));
  if (isSubscribed && isLiveZoom) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm font-arabic" dir="rtl" onClick={onBack}>
        <div
          role="dialog"
          aria-modal="true"
          className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-fuchsia-500/50 bg-theme-gradient px-8 py-12 text-center text-slate-200 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onBack}
            aria-label="إغلاق"
            className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/70 transition hover:bg-white/20 hover:text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>

          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border-2 border-slate-600 bg-slate-800/50">
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#f0abfc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2" /><path d="M16 10l5-3v10l-5-3" /></svg>
          </div>

          <h2 className="mb-3 text-2xl font-bold text-fuchsia-300">البث المباشر (Zoom)</h2>
          <p className="mb-3 text-xl font-semibold text-fuchsia-200">{workshop.title}</p>
          <p className="mb-8 text-base leading-7 text-white/80">للحصول على أفضل تجربة، سيُفتح الرابط في تطبيق Zoom أو المتصفح.</p>

          <a
            href={recording.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-theme-gradient-btn py-4 text-lg font-bold text-white shadow-lg transition hover:opacity-95"
          >
            <span>دخول البث المباشر الآن</span>
            <ExternalLinkIcon className="w-5 h-5" />
          </a>

          <div aria-hidden="true" className="mt-4 flex justify-center text-fuchsia-300 animate-bounce motion-reduce:animate-none">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8 13v-8.5a1.5 1.5 0 0 1 3 0v7.5" /><path d="M11 11.5v-2a1.5 1.5 0 1 1 3 0v2.5" /><path d="M14 10.5a1.5 1.5 0 0 1 3 0v1.5" /><path d="M17 11.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7l-.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47" /></svg>
          </div>

          <p className="mt-3 text-sm text-slate-300">تأكدي من تثبيت تطبيق Zoom على جهازكِ.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col bg-theme-gradient overflow-hidden font-arabic" dir="rtl">
      <header className="flex-shrink-0 p-4 bg-theme-gradient shadow-xl shadow-black/30 flex justify-between items-center border-b border-fuchsia-500/40 z-10">
        <div className="flex-grow min-w-0 pr-2">
          <h1 className="text-base font-bold text-white truncate">{workshop.title}</h1>
          <p className="text-sm text-slate-300 truncate">
            {recording.name || 'محتوى الورشة'}
            {mediaType === 'vimeo' && vimeoTime && vimeoTime.total > 0 && (
              <span className="mr-3 text-slate-300" dir="ltr">
                {formatTime(vimeoTime.current)} / {formatTime(vimeoTime.total)}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            className="flex items-center gap-x-2 min-h-[44px] py-2.5 px-6 rounded-full bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold text-sm transition-all duration-300 border border-white/10 shadow-lg shadow-purple-900/30 hover:scale-105 active:scale-95 flex-shrink-0"
          >
            <ArrowLeftIcon className="w-5 h-5 ml-1 rotate-180" />
            <span>العودة</span>
          </button>
        </div>
      </header>

      {isSubscribed && mediaType === 'vimeo' && showResumeNote && (
        <div className="flex-shrink-0 flex items-center justify-between gap-3 px-4 py-2 bg-fuchsia-900/40 border-b border-white/10 text-sm text-fuchsia-100">
          <span>
            {startAt > 0
              ? `توقّفتِ عند الدقيقة ${formatTime(startAt)}، وسنُكمل من هناك`
              : 'يُحفَظ موضع توقّفكِ تلقائيًا لتُكملي المشاهدة متى شئتِ'}
          </span>
          <button onClick={() => setShowResumeNote(false)} className="text-fuchsia-200 hover:text-white px-2" aria-label="إغلاق">✕</button>
        </div>
      )}
      {isSubscribed && isPortraitPhone && showRotateNote && mediaType !== 'audio' && (
        <div className="flex-shrink-0 flex items-center justify-between gap-3 px-4 py-2 bg-fuchsia-900/40 border-b border-fuchsia-500/30 text-sm text-slate-100">
          <span>📱 اجعلي الهاتف في الوضع الأفقي لمشاهدة أوضح</span>
          <button onClick={() => setShowRotateNote(false)} className="text-slate-300 hover:text-white px-2" aria-label="إغلاق">✕</button>
        </div>
      )}

      <main className="flex-grow flex items-center justify-center relative bg-theme-gradient">
        {isSubscribed ? (
          <div className={`w-full ${mediaType === 'audio' ? 'h-auto py-12' : 'h-full'} flex items-center justify-center`}>
            {renderPlayer()}
          </div>
        ) : (
          <div className="text-center p-8 animate-in fade-in zoom-in duration-300">
            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-500/20">
              <LockClosedIcon className="w-10 h-10 text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">الوصول مرفوض</h2>
            <p className="text-slate-400 max-w-sm mx-auto leading-relaxed">
              يجب أن تكون مشتركاً في هذه الورشة بجسم كامل للوصول إلى هذا المحتوى. تأكد من إتمام عملية الاشتراك.
            </p>
            <button
              onClick={onBack}
              className="mt-8 bg-white text-black font-bold py-2.5 px-8 rounded-full hover:bg-slate-200 transition-colors"
            >
              مفهوم
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default React.memo(WatchPage);
