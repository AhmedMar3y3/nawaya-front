import React from 'react';
import { formatArabicDate, formatArabicTime } from '../utils';

interface LiveJoinPromptProps {
    isOpen: boolean;
    title: string;
    startDate?: string;
    startTime?: string;
    link?: string;
    onJoin: () => void;
    onClose: () => void;
}

const LiveJoinPrompt: React.FC<LiveJoinPromptProps> = ({ isOpen, title, startDate, startTime, link, onJoin, onClose }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} dir="rtl">
            <div
                role="dialog"
                aria-modal="true"
                className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-fuchsia-500/50 bg-theme-gradient px-8 py-12 text-center text-slate-200 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    onClick={onClose}
                    aria-label="إغلاق"
                    className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/70 transition hover:bg-white/20 hover:text-white"
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>

                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border-2 border-slate-600 bg-slate-800/50">
                    <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#f0abfc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2" /><path d="M16 10l5-3v10l-5-3" /></svg>
                </div>

                <h2 className="mb-3 text-2xl font-bold text-fuchsia-300">البث المباشر</h2>
                <p className="mb-3 text-xl font-semibold text-fuchsia-200">{title}</p>
                {startDate && (
                    <p className="mb-8 text-base text-fuchsia-100/80">
                        {formatArabicDate(startDate)}{startTime ? ` · ${formatArabicTime(startTime)} بتوقيت الإمارات` : ''}
                    </p>
                )}

                <div>
                    {link ? (
                        <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={onClose}
                            className="block w-full rounded-xl bg-theme-gradient-btn py-4 text-lg font-bold text-white shadow-lg transition hover:opacity-95"
                        >
                            ادخلي البث
                        </a>
                    ) : (
                        <button onClick={onJoin} className="w-full rounded-xl bg-theme-gradient-btn py-4 text-lg font-bold text-white shadow-lg transition hover:opacity-95">
                            ادخلي البث
                        </button>
                    )}
                </div>

                <div aria-hidden="true" className="mt-3 flex justify-center text-fuchsia-300 animate-bounce motion-reduce:animate-none">
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8 13v-8.5a1.5 1.5 0 0 1 3 0v7.5" /><path d="M11 11.5v-2a1.5 1.5 0 1 1 3 0v2.5" /><path d="M14 10.5a1.5 1.5 0 0 1 3 0v1.5" /><path d="M17 11.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7l-.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47" /></svg>
                </div>
            </div>
        </div>
    );
};

export default LiveJoinPrompt;
