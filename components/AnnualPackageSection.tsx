
import React from 'react';
import { ArrowLeftIcon, StarIcon, GiftIcon, CheckIcon } from './icons';

interface AnnualPackageSectionProps {
    onBuildPackage: () => void;
}


const AnnualPackageSection: React.FC<AnnualPackageSectionProps> = ({ onBuildPackage }) => {
    return (
        <section className="w-full py-16 px-4 animate-fadeIn">
            <div className="max-w-6xl mx-auto">
                {/* Main Card Wrapper */}
                <div
                    className="relative overflow-hidden rounded-[2rem] md:rounded-[3.5rem] bg-[#fffaff] p-6 md:p-16 shadow-[0_15px_40px_rgba(219,39,119,0.08)] md:shadow-[0_30px_70px_rgba(219,39,119,0.08)] border-2 border-[#e879f9]/30 transition-all duration-500 transform hover:-translate-y-2 lg:hover:scale-[1.01] hover:shadow-[0_0_30px_rgba(219,39,119,0.5)] hover:border-pink-500 active:scale-[0.99] group"
                >
                    {/* Moving Shine Strip Animation */}
                    <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
                        <div className="absolute top-0 w-40 h-full bg-gradient-to-r from-transparent via-gray-200/30 to-transparent skew-x-[-40deg] shine-effect blur-sm"></div>
                    </div>

                    <div className="relative flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-4 w-full">

                        {/* RIGHT SIDE (First in RTL): The Icon Illustration */}
                        <div className="order-1 lg:order-1 flex-shrink-0 flex justify-center">
                            <div className="relative">
                                {/* The Main White Square Card */}
                                <div className="w-32 h-32 md:w-48 md:h-48 bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(219,39,119,0.12)] border border-[#fdf2f8] flex items-center justify-center transform transition-all duration-500 group-hover:rotate-6 group-hover:scale-105">
                                    <StarIcon className="w-16 h-16 md:w-20 md:h-20 text-fuchsia-500 fill-current" />
                                </div>

                                {/* The Floating Gift Circle Overlap */}
                                <div className="absolute -bottom-1 -right-1 w-11 h-11 bg-fuchsia-500 rounded-xl flex items-center justify-center shadow-xl border-2 border-white">
                                    <GiftIcon className="w-5 h-5 text-white" />
                                </div>
                            </div>
                        </div>

                        {/* MIDDLE: Content Area */}
                        <div className="order-2 lg:order-2 flex-grow text-center lg:text-right space-y-4 max-w-2xl px-4" dir="rtl">

                            {/* Membership Badge */}
                            <div className="flex justify-center lg:justify-start">
                                <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#fdf2f8] border border-[#fce7f3] text-[#be185d] font-bold text-xs uppercase tracking-tight">
                                    <CheckIcon className="w-3.5 h-3.5" />
                                    <span>إمتيازات العضوية الملكية</span>
                                </div>
                            </div>

                            {/* Main Title */}
                            <h2 className="text-2xl md:text-4xl font-black leading-tight text-slate-900">
                                باقة دكتور هوب <span className="text-fuchsia-600">السنوية</span>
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
                            <div className="flex flex-col items-center lg:items-start gap-3 pt-4">
                                <div className="flex flex-wrap justify-center lg:justify-start gap-3">
                                    <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#fdf2f8] border border-[#fce7f3] text-[#be185d] font-black text-xs md:text-sm shadow-sm">
                                        <span>مشاهدة غير محدودة</span>
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#be185d]"></div>
                                    </div>
                                    <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#fdf2f8] border border-[#fce7f3] text-[#be185d] font-black text-xs md:text-sm shadow-sm">
                                        <span>مذكرات حصرية</span>
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#be185d]"></div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#fdf2f8] border border-[#fce7f3] text-[#be185d] font-black text-xs md:text-sm shadow-sm">
                                    <span>تحديثات دورية</span>
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#be185d]"></div>
                                </div>
                            </div>
                        </div>

                        {/* LEFT SIDE (Last in RTL): The Call to Action Button */}
                        <div className="order-3 lg:order-3 flex-shrink-0 flex justify-center w-full lg:w-auto">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onBuildPackage();
                                }}
                                className="group/btn relative flex items-center gap-2 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-black py-2.5 px-6 md:py-4 md:px-10 rounded-full shadow-[0_15px_30px_rgba(217,52,139,0.3)] transition-all duration-500 hover:scale-105 active:scale-95 text-xs md:text-lg w-fit lg:w-auto justify-center tracking-tight mx-auto lg:mx-0"
                            >
                                <ArrowLeftIcon className="w-5 h-5 transform group-hover/btn:-translate-x-1 transition-transform" />
                                <span>صممي باقتك بنفسك</span>
                            </button>
                        </div>

                    </div>
                </div>
            </div>

            <style jsx>{`
                section {
                    font-family: 'Inter', 'Cairo', sans-serif;
                }
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fadeIn {
                    animation: fadeIn 0.4s ease-out forwards;
                }
                @keyframes shine {
                  0% { left: -50%; }
                  100% { left: 150%; }
                }
                .shine-effect {
                  position: absolute;
                  display: none;
                }
                .group:hover .shine-effect, .group:active .shine-effect {
                  display: block;
                  animation: shine 1.5s infinite linear;
                }
            `}</style>
        </section>
    );
};

export default AnnualPackageSection;
