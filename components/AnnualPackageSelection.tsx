import React from 'react';
import { CloseIcon, StarIcon, GiftIcon, SparklesIcon } from './icons';

interface AnnualPackageSelectionProps {
    onClose: () => void;
}

const AnnualPackageSelection: React.FC<AnnualPackageSelectionProps> = ({ onClose }) => {
    return (
        <div className="min-h-[calc(100vh-80px)] lg:min-h-[600px] bg-slate-50 flex flex-col p-2 md:p-4 pt-2 md:pt-0 mt-32 md:mt-4 animate-fadeIn" dir="rtl">
            {/* Main Selection Container */}
            <div className="max-w-6xl mx-auto w-full bg-white rounded-[2.5rem] shadow-xl overflow-hidden flex flex-col flex-grow border-2 border-fuchsia-100/80 relative">

                {/* Header */}
                <div className="p-2.5 md:py-3.5 md:px-10 flex items-center justify-between border-b border-slate-50 bg-white/80 backdrop-blur-sm sticky top-0 z-20">
                    {/* Title and Gift Icon Group (Right in RTL) */}
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-[#e879f9] rounded-lg flex items-center justify-center shadow-md transform rotate-6">
                            <GiftIcon className="w-5 h-5 text-white" />
                        </div>
                        <div className="text-right px-3">
                            <h2 className="text-lg md:text-xl font-black text-slate-900 leading-tight">
                                صممي باقة DR HOPE السنوية
                            </h2>
                            <p className="text-[#a855f7] font-bold text-[10px] md:text-xs">
                                اختاري ورشك المفضلة لعام كامل من الوعي
                            </p>
                        </div>
                    </div>

                    {/* Close Button (Left in RTL) */}
                    <button
                        onClick={onClose}
                        className="w-9 h-9 rounded-full border border-slate-300 flex items-center justify-center bg-slate-100/50 hover:bg-slate-200 transition-all shadow-sm active:scale-95 group/close"
                    >
                        <CloseIcon className="w-5 h-5 text-slate-600 group-hover/close:text-slate-900 transition-colors" />
                    </button>
                </div>

                {/* Main Content Area */}
                <div className="flex flex-col lg:flex-row flex-grow overflow-hidden bg-white">

                    {/* Sidebar (Right in RTL) */}
                    <div className="w-full lg:w-[300px] border-l border-slate-50 bg-[#fafafa]/80 p-4 md:p-5 flex flex-col gap-4 overflow-y-auto sticky top-[70px] lg:top-0 z-10">

                        {/* Selected Workshops Count Card */}
                        <div className="bg-white rounded-[1.5rem] p-5 shadow-sm border-2 border-fuchsia-100 flex flex-col items-center justify-center text-center">
                            <span className="text-slate-400 font-bold text-[10px] mb-1">الورش المختارة</span>
                            <span className="text-5xl font-black text-[#a855f7] mb-1 leading-none">0</span>
                            <span className="text-slate-400 font-bold text-[9px]">من أصل 3 كحد أدنى</span>
                        </div>

                        {/* Membership Perks Section */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-2">
                                <div className="w-0.5 h-4 bg-[#d946ef] rounded-full"></div>
                                <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">مميزات العضوية</h3>
                            </div>

                            <ul className="space-y-2.5">
                                {[
                                    'مشاهدة غير محدودة للورش المختارة',
                                    'إتاحة فورية للمرفقات والمذكرات',
                                ].map((perk, idx) => (
                                    <li key={idx} className="flex items-center justify-end gap-2 text-right">
                                        <StarIcon className="w-3 h-3 text-[#d946ef] flex-shrink-0" />
                                        <span className="text-slate-500 font-bold text-[10px] leading-tight flex-grow">{perk}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Price Info */}
                        <div className="mt-auto pt-4 text-right border-t border-slate-100">
                            <span className="block text-slate-500 font-black text-xs mb-1.5 leading-none">استثمار الباقة السنوية المخصصة</span>
                            <div className="flex items-baseline justify-end gap-1.5 flex-wrap">
                                <span className="text-4xl font-black text-slate-900 leading-none">0</span>
                                <span className="text-sm font-black text-[#d946ef] leading-none uppercase">درهم إماراتي</span>
                            </div>
                        </div>
                    </div>

                    {/* Workshops Selection Area (Left/Middle in RTL) */}
                    <div className="flex-grow p-4 md:p-12 overflow-y-auto min-h-[400px] bg-white flex items-center justify-center">
                        <div className="max-w-md w-full text-center space-y-6 animate-pulse-slow">
                            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-fuchsia-50 text-[#d946ef] mb-4">
                                <SparklesIcon className="w-10 h-10 animate-pulse" />
                            </div>
                            <p className="text-slate-500 font-bold text-sm md:text-base leading-relaxed">
                                قريبا تفعيل الباقة السنوية … خلك قريب..
                            </p>
                            <p className="text-slate-500 font-bold text-sm md:text-base leading-relaxed">
                                كوني مستعدة لاختيار رحلتك نحو النسخة الأجمل منك.
                            </p>
                            <div className="flex items-center justify-center gap-2 py-4">
                                <div className="w-1.5 h-1.5 rounded-full bg-fuchsia-300"></div>
                                <div className="w-8 h-1.5 rounded-full bg-gradient-to-r from-fuchsia-400 to-pink-500"></div>
                                <div className="w-1.5 h-1.5 rounded-full bg-pink-300"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="py-2.5 px-5 md:py-3.5 md:px-10 bg-slate-50/50 border-t border-slate-50 flex justify-end">
                    <button className="bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-black py-2.5 px-8 md:py-3 md:px-10 rounded-xl text-sm md:text-base transition-all duration-300 transform hover:scale-105 shadow-lg shadow-purple-900/20 hover:shadow-pink-500/30 active:scale-95">
                        إهداء الباقة لنفسي
                    </button>
                </div>
            </div>

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fadeIn {
                    animation: fadeIn 0.5s ease-out forwards;
                }
            `}</style>
        </div>
    );
};

export default AnnualPackageSelection;
