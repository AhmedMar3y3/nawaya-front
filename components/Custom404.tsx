import React, { useEffect, useState } from 'react';

interface Custom404Props {
    onBackToHome: () => void;
}

const Custom404: React.FC<Custom404Props> = ({ onBackToHome }) => {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    return (
        <div className="fixed inset-0 z-[200] bg-gradient-to-br from-[#2e1065] via-[#4a044e] to-[#2e1065] flex flex-col items-center justify-center p-4 text-center overflow-hidden selection:bg-fuchsia-500/30">
            {/* Background Effects */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-fuchsia-600/10 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-600/10 blur-[120px] rounded-full translate-y-1/2 -translate-x-1/2"></div>

            {/* Decorative Elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-white/20 rounded-full animate-pulse"></div>
                <div className="absolute bottom-1/3 right-1/4 w-3 h-3 bg-fuchsia-400/20 rounded-full animate-pulse delay-700"></div>
                <div className="absolute top-1/2 right-1/3 w-1.5 h-1.5 bg-purple-400/20 rounded-full animate-pulse delay-1000"></div>
            </div>

            <div className="relative z-10 animate-fadeIn">
                <div className="relative mb-8 group">
                    <h1 className="text-[150px] sm:text-[200px] font-black leading-none bg-clip-text text-transparent bg-gradient-to-b from-white/10 to-transparent select-none blur-[2px] transform group-hover:scale-105 transition-transform duration-700">
                        404
                    </h1>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-6xl sm:text-8xl font-black text-white drop-shadow-[0_0_30px_rgba(192,38,211,0.6)]">
                            Ooops!
                        </span>
                    </div>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4" dir="rtl">
                    عذراً، هذه الصفحة غير موجودة
                </h2>

                <p className="text-slate-300 text-lg max-w-md mx-auto mb-10 leading-relaxed" dir="rtl">
                    يبدو أن الرابط الذي تحاول الوصول إليه غير صحيح أو تم حذفه.
                </p>

                <button
                    onClick={onBackToHome}
                    className="group relative px-8 py-4 bg-white/5 hover:bg-white/10 text-white font-bold rounded-2xl border border-white/10 hover:border-fuchsia-500/50 transition-all duration-300 backdrop-blur-sm overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-fuchsia-600/20 to-purple-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <span className="relative z-10 flex items-center gap-3">
                        <svg className="w-5 h-5 transform rotate-180 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                        العودة للصفحة الرئيسية
                    </span>
                </button>
            </div>

            <div className="absolute bottom-8 w-full text-center">
                <p className="text-white/20 text-sm font-light tracking-widest">NAWAYA</p>
            </div>
        </div>
    );
}

export default Custom404;
