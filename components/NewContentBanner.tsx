import React from 'react';
import { NewContentGroup } from '../utils/newContent';

interface NewContentBannerProps {
    groups: NewContentGroup[];
    onView: (group: NewContentGroup) => void;
    onClose: () => void;
}

const MAX_ITEMS = 3;

// نافذة في وسط الشاشة بعد الدخول، والموقع خلفها معتم لتنتبه المشتركة أن عليها إجراءً هنا.
// «عرض المحتوى» هو الإجراء الطبيعي، وعلامة × (أو النقر خارج النافذة) تُنهيها.
const NewContentBanner: React.FC<NewContentBannerProps> = ({ groups, onView, onClose }) => {
    if (groups.length === 0) return null;
    const shown = groups.slice(0, 2); // لا نزدحم: ورشتان كحدّ أقصى في النافذة الواحدة
    const hidden = groups.length - shown.length;

    return (
        <>
        <style>{`
            @keyframes ncb-pulse {
                0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(217,70,239,0.45); filter: brightness(1); }
                50% { transform: scale(1.015); box-shadow: 0 0 0 7px rgba(217,70,239,0); filter: brightness(1.1); }
            }
            @keyframes ncb-tap {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-6px); }
            }
            .ncb-pulse { animation: ncb-pulse 2.4s ease-in-out infinite; }
            .ncb-finger { animation: ncb-tap 2.4s ease-in-out infinite; }
            @media (prefers-reduced-motion: reduce) { .ncb-pulse, .ncb-finger { animation: none; } }
        `}</style>
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm" onClick={onClose} dir="rtl">
            <div
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
                className="relative max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border border-fuchsia-500/50 bg-theme-gradient p-5 text-slate-200 shadow-2xl animate-zoomIn"
            >
                        <button
                            onClick={onClose}
                            aria-label="إغلاق"
                            className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70 transition hover:bg-white/20 hover:text-white"
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                        </button>

                        <div className="mb-3 flex items-center gap-2 pl-10">
                            <span className="inline-flex h-7 items-center rounded-full bg-fuchsia-500 px-3 text-xs font-bold text-white">جديد</span>
                            <p className="text-base font-bold text-fuchsia-200">لديك جديد في ملفك الشخصي</p>
                        </div>

                        <div className="space-y-3">
                            {shown.map(group => {
                                const names = group.items.slice(0, MAX_ITEMS);
                                const more = group.items.length - names.length;
                                return (
                                    <div key={group.workshopId} className="rounded-xl bg-white/5 p-3">
                                        <p className="mb-2 text-center text-base font-bold text-white">{group.title}</p>
                                        <ul className="mb-3 space-y-0.5 text-sm text-slate-300">
                                            {names.map(item => <li key={item.key} className="flex gap-2"><span className="text-fuchsia-300">•</span><span className="min-w-0 break-words">{item.name}</span></li>)}
                                            {more > 0 && <li className="text-slate-400">و{more} أخرى</li>}
                                        </ul>
                                        <div className="relative mb-7">
                                            <button
                                                onClick={() => onView(group)}
                                                className="ncb-pulse w-full rounded-lg bg-theme-gradient-btn py-2.5 text-sm font-bold text-white shadow hover:opacity-95"
                                            >
                                                عرض المحتوى
                                            </button>
                                            <img src="/tap-hand.png" alt="" aria-hidden="true" width="36" height="44" className="ncb-finger pointer-events-none absolute left-[24%] top-[62%] h-11 w-9 drop-shadow-lg" />
                                        </div>
                                    </div>
                                );
                            })}
                            {hidden > 0 && <p className="text-center text-xs text-slate-400">وفي {hidden} ورشة أخرى محتوى جديد، تجدينه في الملف الشخصي.</p>}
                        </div>
            </div>
        </div>
        </>
    );
};

export default NewContentBanner;
