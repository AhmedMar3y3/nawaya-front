
import React from 'react';
import { ArrowLeftIcon, StarIcon, GiftIcon, CheckIcon } from './icons';

interface AnnualPackageSectionProps {
    onBuildPackage: () => void;
}

const AnnualPackageSection: React.FC<AnnualPackageSectionProps> = ({ onBuildPackage }) => {
    return (
        <section className="w-full py-16 px-4">
            <div className="max-w-6xl mx-auto">
                {/* Main Card Wrapper */}
                <div className="relative overflow-hidden rounded-[3.5rem] bg-[#fffaff] p-10 md:p-16 shadow-[0_30px_70px_rgba(219,39,119,0.08)] border-2 border-[#e879f9]/30 group">

                    <div className="relative flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-4 w-full">

                        {/* RIGHT SIDE (First in RTL): The Icon Illustration */}
                        <div className="order-1 lg:order-1 flex-shrink-0">
                            <div className="relative">
                                {/* The Main White Square Card */}
                                <div className="w-40 h-40 md:w-48 md:h-48 bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(219,39,119,0.12)] border border-[#fdf2f8] flex items-center justify-center transform transition-all duration-500 hover:rotate-12 hover:scale-105">
                                    <StarIcon className="w-20 h-20 text-[#a855f7] fill-current" />
                                </div>

                                {/* The Floating Gift Circle Overlap */}
                                <div className="absolute -bottom-1 -right-1 w-11 h-11 bg-[#1a0b2e] rounded-xl flex items-center justify-center shadow-xl transform hover:scale-110 transition-transform cursor-pointer border-2 border-white">
                                    <GiftIcon className="w-5 h-5 text-[#bd3392]" />
                                </div>
                            </div>
                        </div>

                        {/* MIDDLE: Content Area */}
                        <div className="order-2 lg:order-2 flex-grow text-right space-y-5 max-w-2xl px-4" dir="rtl">

                            {/* Membership Badge */}
                            <div className="flex justify-start">
                                <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#fdf2f8] border border-[#fce7f3] text-[#be185d] font-bold text-xs uppercase tracking-tight">
                                    <CheckIcon className="w-3.5 h-3.5" />
                                    <span>إمتيازات العضوية الملكية</span>
                                </div>
                            </div>

                            {/* Main Title */}
                            <h2 className="text-2xl md:text-4xl font-black leading-tight text-slate-900">
                                باقة DR HOPE <span className="text-[#a855f7]">السنوية</span>
                            </h2>

                            {/* Description */}
                            <div className="space-y-1">
                                <p className="text-slate-700 font-bold text-base md:text-lg leading-relaxed">
                                    استمتعي بالوصول الشامل لكافة البرامج
                                </p>
                                <p className="text-slate-700 font-bold text-base md:text-lg leading-relaxed">
                                    المسجلة بأسلوب مخصص تماماً لكِ.
                                </p>
                                <p className="text-[#d8348b] font-black text-base md:text-lg leading-relaxed mt-1">
                                    صممي رحلة وعيك واختاري ما يناسب روحك لعام كامل.
                                </p>
                            </div>

                            {/* Features Tags - Positioned as in image */}
                            <div className="flex flex-col items-start gap-3 pt-4">
                                <div className="flex flex-wrap justify-start gap-3">
                                    <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#fdf2f8] border border-[#fce7f3] text-[#be185d] font-black text-xs md:text-sm shadow-sm transition-all hover:bg-white hover:scale-105 cursor-default">
                                        <span>مشاهدة غير محدودة</span>
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#be185d]"></div>
                                    </div>
                                    <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#fdf2f8] border border-[#fce7f3] text-[#be185d] font-black text-xs md:text-sm shadow-sm transition-all hover:bg-white hover:scale-105 cursor-default">
                                        <span>مذكرات حصرية</span>
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#be185d]"></div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#fdf2f8] border border-[#fce7f3] text-[#be185d] font-black text-xs md:text-sm shadow-sm transition-all hover:bg-white hover:scale-105 cursor-default">
                                    <span>تحديثات دورية</span>
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#be185d]"></div>
                                </div>
                            </div>
                        </div>

                        {/* LEFT SIDE (Last in RTL): The Call to Action Button */}
                        <div className="order-3 lg:order-3 flex-shrink-0">
                            <button
                                onClick={onBuildPackage}
                                className="group relative flex items-center gap-3 bg-gradient-to-r from-[#8143f3] to-[#d9348b] text-white font-black py-3.5 px-8 rounded-full shadow-[0_20px_40px_rgba(217,52,139,0.35)] transition-all duration-500 hover:scale-105 active:scale-95 text-lg"
                            >
                                <ArrowLeftIcon className="w-5 h-5 transform group-hover:-translate-x-1 transition-transform" />
                                <span>صممي باقتك بنفسك</span>

                                {/* Shine Animation */}
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                            </button>
                        </div>

                    </div>
                </div>
            </div>

            <style jsx>{`
                section {
                    font-family: 'Inter', 'Cairo', sans-serif;
                }
            `}</style>
        </section>
    );
};

export default AnnualPackageSection;
