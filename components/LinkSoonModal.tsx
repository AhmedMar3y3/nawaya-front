import React from 'react';
import { CloseIcon } from './icons';
import { formatArabicDate, formatArabicTime } from '../utils';

interface LinkSoonModalProps {
    startDate: string;
    startTime: string;
    onClose: () => void;
}

/** نافذة «رابط البث غير متوفر»: تظهر قبل نشر رابط البث، وتُستخدم في الرئيسية والملف الشخصي. */
const LinkSoonModal: React.FC<LinkSoonModalProps> = ({ startDate, startTime, onClose }) => (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6 pointer-events-none">
            <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm pointer-events-auto transition-opacity duration-500 animate-fadeIn" onClick={() => onClose}></div>

            <div className="relative w-full max-w-lg bg-theme-gradient rounded-[2rem] shadow-[0_0_50px_rgba(192,38,211,0.3)] border border-fuchsia-500/50 overflow-hidden transform animate-zoomIn pointer-events-auto">
                <div className="absolute top-0 right-0 w-64 h-64 bg-fuchsia-600/10 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/10 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2"></div>

                <div className="relative z-10 p-8 sm:p-10 flex flex-col items-center text-center">
                    <button
                        onClick={() => onClose}
                        className="absolute top-6 right-6 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all transform hover:rotate-90"
                    >
                        <CloseIcon className="w-5 h-5" />
                    </button>

                    <div className="mb-6 relative">
                        <div className="w-20 h-20 bg-gradient-to-tr from-fuchsia-500 to-purple-600 rounded-2xl rotate-12 flex items-center justify-center shadow-2xl shadow-fuchsia-500/20">
                            <span className="text-4xl text-white font-bold">?</span>
                        </div>
                    </div>

                    <h3 className="text-white text-2xl sm:text-3xl font-black mb-3 tracking-tight leading-tight">
                        رابط البث غير متوفر
                    </h3>
                    <p className="text-slate-300 text-base sm:text-lg mb-6 leading-relaxed font-medium px-4">
                        سيظهر رابط البث المباشر هنا قبل موعد الورشة بوقت قصير.
                    </p>

                    <div className="bg-white/5 rounded-2xl p-4 w-full border border-white/10 mb-8 backdrop-blur-md">
                        <p className="text-white text-lg font-bold mb-1" dir="rtl">
                            {formatArabicDate(startDate)} · {formatArabicTime(startTime)}
                        </p>
                        <p className="text-pink-200 text-sm font-bold">
                            بتوقيت دولة الإمارات العربية المتحدة
                        </p>
                    </div>

                    <button
                        onClick={() => onClose}
                        className="group relative w-full sm:w-auto px-10 py-4 bg-white text-purple-900 font-extrabold text-lg rounded-2xl hover:bg-pink-100 transition-all duration-300 transform hover:scale-105 shadow-xl active:scale-95 flex items-center justify-center gap-3 overflow-hidden"
                    >
                        <span className="relative z-10">حسناً</span>
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                    </button>
                </div>
            </div>
        </div>
);

export default LinkSoonModal;
