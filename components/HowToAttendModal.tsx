
import React from 'react';
import { CloseIcon, UserIcon, CreditCardIcon, VideoIcon } from './icons';

interface HowToAttendModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const HowToAttendModal: React.FC<HowToAttendModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const steps = [
    {
      icon: UserIcon,
      title: '1. تسجيل الدخول',
      desc: 'يجب أن يكون لديك حساب في المنصة. قم بتسجيل الدخول أو إنشاء حساب جديد بسهولة برقم هاتفك.',
      color: 'text-sky-400',
      bg: 'bg-sky-500/20'
    },
    {
      icon: CreditCardIcon,
      title: '2. الاشتراك في الورشة',
      desc: 'اختر الورشة التي تود حضورها وقم بإتمام عملية الدفع لتفعيل اشتراكك وحجز مقعدك.',
      color: 'text-yellow-400',
      bg: 'bg-yellow-500/20'
    },
    {
      icon: VideoIcon,
      title: '3. الدخول للبث',
      desc: 'قبل موعد الورشة، سيظهر زر "دخول البث" (Live) باللون الأحمر في الصفحة الرئيسية وفي ملفك الشخصي. اضغط عليه للانتقال إلى قاعة Zoom مباشرة.',
      color: 'text-fuchsia-400',
      bg: 'bg-fuchsia-500/20'
    }
  ];

  return (
    <div className="nawaya-modal-backdrop fixed inset-0 bg-black/80 flex justify-center items-start z-[100] p-3 sm:p-4 backdrop-blur-sm overflow-y-auto" onClick={onClose}>
      <div
        role="dialog" aria-modal="true" aria-label="كيفية الحضور" className="nawaya-modal-panel bg-theme-gradient text-slate-200 rounded-2xl shadow-2xl w-full max-w-lg mt-44 sm:mt-32 mb-10 flex flex-col relative animate-fade-in-up card-animated-border"
        style={{ '--glow-color': 'var(--color-text-accent)' } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="p-4 border-b border-violet-500/20 flex justify-between items-center flex-shrink-0">
          <h2 className="text-lg sm:text-xl font-bold text-white pr-2">كيف أحضر البث المباشر؟</h2>
          <button onClick={onClose} className="p-2 rounded-full bg-slate-800/50 hover:bg-fuchsia-500 text-slate-400 hover:text-white transition-all transform hover:scale-110 shadow-lg border border-slate-700">
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>

        <div className="flex-grow overflow-y-auto p-5 sm:p-8 custom-scrollbar">
          <p className="text-slate-400 text-xs sm:text-sm mb-6 text-center">3 خطوات بسيطة تفصلك عن رحلة التعلم والإلهام</p>

          <div className="space-y-6 relative">
            {/* Connecting Line (Only for larger mobile and up) */}
            <div className="absolute top-4 bottom-4 right-6 w-0.5 bg-violet-500/20 -z-10 hidden sm:block"></div>

            {steps.map((step, idx) => (
              <div key={idx} className="flex items-start gap-3 sm:gap-4 text-right relative bg-black/20 p-4 rounded-xl border border-white/5 sm:bg-transparent sm:border-none sm:p-0 group">
                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center flex-shrink-0 ${step.bg} border border-white/5 z-10 transition-transform group-hover:scale-110`}>
                  <step.icon className={`w-5 h-5 sm:w-6 sm:h-6 ${step.color}`} />
                </div>
                <div className="flex-1">
                  <h3 className={`font-bold text-base sm:text-lg ${step.color}`}>{step.title}</h3>
                  <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mt-1">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={onClose}
            className="mt-8 w-full py-3 sm:py-4 rounded-xl bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold text-base sm:text-lg transition-all shadow-lg shadow-purple-900/30 border border-white/10 active:scale-95 transform"
          >
             لنبدأ!
          </button>
        </div>

        <footer className="p-3 bg-black/20 border-t border-white/5 text-center flex-shrink-0">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Nawaya Live Attendance Guide</p>
        </footer>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #475569; }

        /* Local Animated Border - Extremely Thin for Premium Look */
        .card-animated-border {
          position: relative;
          overflow: hidden;
        }

        .card-animated-border::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 0.5px; 
          background: conic-gradient(from var(--border-angle, 0deg), #d946ef, #a855f7, #d946ef);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          animation: rotate-border 4s linear infinite;
          pointer-events: none;
        }

        @keyframes rotate-border {
          to { --border-angle: 360deg; }
        }
      `}</style>
    </div>
  );
};

export default HowToAttendModal;
