
import React, { useState, useEffect, useMemo } from 'react';
import { useUser } from '../context/UserContext';
import { EXCLUSIVE_WORKSHOP_MESSAGE, hasActiveWorkshopSubscription, isWorkshopExpired, parseWorkshopDateTime } from '../utils';
import { Workshop } from '../types';

interface HeroProps {
    onExploreClick: () => void;
    onOpenWorkshopDetails: (workshopId: number) => void;
    onLoginRequest: () => void;
    onPlayRecording: (workshop: Workshop, recording: { name?: string, url: string }) => void;
    workshop?: any;
}

const CountdownUnit: React.FC<{ value: number; label: string }> = ({ value, label }) => (
    <div className="flex flex-col items-center transition-all hover:scale-110 group px-2">
        <span className="text-[20px] font-black bg-gradient-to-br from-slate-900 to-slate-600 bg-clip-text text-transparent leading-none tracking-tighter">
            {value.toString().padStart(2, '0')}
        </span>
        <span className="text-[10px] sm:text-[11px] text-fuchsia-600 font-extrabold mt-1 uppercase tracking-widest group-hover:text-pink-500 transition-colors">{label}</span>
    </div>
);

const Hero: React.FC<HeroProps> = ({ onExploreClick, onOpenWorkshopDetails, onLoginRequest, onPlayRecording, workshop: passedWorkshop }) => {
    const { workshops, earliestWorkshop, drhopeData, currentUser } = useUser();

    const displayWorkshop = useMemo(() => {
        // Priority 1: Passed workshop from props (WorkshopsPage logic)
        if (passedWorkshop && passedWorkshop.id) {
            return {
                ...passedWorkshop,
                isVisible: true,
            };
        }

        // Priority 2: Data from /api/home/earliest-workshop
        if (earliestWorkshop && earliestWorkshop.id) {
            const inList = workshops.find(w => Number(w.id) === Number(earliestWorkshop.id));

            return {
                ...(inList || {}),
                ...earliestWorkshop,
                id: Number(earliestWorkshop.id),
                startDate: earliestWorkshop.start_date,
                startTime: earliestWorkshop.start_time,
                zoomLink: earliestWorkshop.online_link || (inList as any)?.zoomLink,
                isVisible: true,
                isRecorded: false,
                location: (inList as any)?.location || 'أونلاين',
                country: (inList as any)?.country || '',
                city: (inList as any)?.city || '',
                package_type: earliestWorkshop.package_type,
            };
        }

        // Priority 3: Fallback to the main /api/workshops list for any upcoming live workshop
        if (workshops && workshops.length > 0) {
            const nextLive = workshops.find(w => !w.isRecorded && !isWorkshopExpired(w));
            if (nextLive) {
                return {
                    ...nextLive,
                    isVisible: true,
                };
            }
        }

        return null;
    }, [workshops, earliestWorkshop, passedWorkshop]);

    const calculateTimeLeft = () => {
        if (!displayWorkshop) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
        const datePart = displayWorkshop.startDate || (displayWorkshop as any).start_date || "";
        const timePart = displayWorkshop.startTime || (displayWorkshop as any).start_time || "";

        if (!datePart) return { days: 0, hours: 0, minutes: 0, seconds: 0 };

        try {
            const target = parseWorkshopDateTime(datePart, timePart);
            const now = new Date();
            const diffMs = target.getTime() - now.getTime();

            if (diffMs > 0) {
                return {
                    days: Math.floor(diffMs / (1000 * 60 * 60 * 24)),
                    hours: Math.floor((diffMs / (1000 * 60 * 60)) % 24),
                    minutes: Math.floor((diffMs / (1000 * 60)) % 60),
                    seconds: Math.floor((diffMs / 1000) % 60)
                };
            }
            return { days: 0, hours: 0, minutes: 0, seconds: 0 };
        } catch (e) {
            return { days: 0, hours: 0, minutes: 0, seconds: 0 };
        }
    };

    const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft(calculateTimeLeft());
        }, 1000);
        return () => clearInterval(timer);
    }, [displayWorkshop]);

    const isExclusive = displayWorkshop?.is_exclusive === true;
    const detailsRestricted = isExclusive && !hasActiveWorkshopSubscription(currentUser, displayWorkshop.id);

    const handleAction = () => {
        if (!displayWorkshop) return;
        if (displayWorkshop.is_subscribed && displayWorkshop.zoomLink) {
            onPlayRecording(displayWorkshop as any, { name: 'بث مباشر', url: displayWorkshop.zoomLink });
        } else {
            onOpenWorkshopDetails(displayWorkshop.id);
        }
    };

    const btnClasses = "group relative inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-black py-2.5 px-6 rounded-2xl transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-xl shadow-purple-900/20 text-sm border border-white/10 overflow-hidden";

    return (
        <section className="relative overflow-hidden bg-white pt-10 pb-4 sm:pt-14 sm:pb-8">
            {/* Background Decorations */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-100/50 rounded-full blur-[100px] animate-pulse"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-pink-100/50 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            <div className=" mx-auto px-4 relative">
                <div className="max-w-xl mx-auto">
                    <div className="bg-white/70 backdrop-blur-xl rounded-2xl px-6 py-8 sm:px-10 sm:py-12 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-slate-200/50 relative overflow-hidden group">
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/[0.02] to-pink-500/[0.02]"></div>

                        <div className="relative text-center">
                            {displayWorkshop && (
                                <>
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-fuchsia-50 border border-fuchsia-100 text-fuchsia-600 text-[10px] font-black mb-4 animate-bounce">
                                        <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-600 animate-pulse"></span>
                                        الورشة القادمة
                                    </div>

                                    <h1 className="text-[20px] font-black text-slate-900 mb-2 leading-tight tracking-tight">
                                        {displayWorkshop.title}
                                    </h1>
                                    {isExclusive && <span className="inline-flex mb-2 rounded-full bg-fuchsia-100 px-3 py-1 text-xs font-bold text-fuchsia-800">حصري</span>}

                                    {displayWorkshop.instructor && (
                                        <p className="text-[10px] sm:text-xs text-slate-500 mb-4 font-bold">
                                            <span className="text-fuchsia-600 ml-1">تقديم:</span>
                                            {displayWorkshop.instructor || displayWorkshop.teacher}
                                        </p>
                                    )}

                                    <div className="flex justify-center items-center gap-2 sm:gap-4 mb-4" dir="ltr">
                                        <CountdownUnit value={timeLeft.days || 0} label="أيام" />
                                        <div className="flex flex-col gap-2 mt-[-20px] opacity-20">
                                            <div className="w-1.5 h-1.5 bg-slate-900 rounded-full"></div>
                                            <div className="w-1.5 h-1.5 bg-slate-900 rounded-full"></div>
                                        </div>
                                        <CountdownUnit value={timeLeft.hours || 0} label="ساعات" />
                                        <div className="flex flex-col gap-2 mt-[-20px] opacity-20">
                                            <div className="w-1.5 h-1.5 bg-slate-900 rounded-full"></div>
                                            <div className="w-1.5 h-1.5 bg-slate-900 rounded-full"></div>
                                        </div>
                                        <CountdownUnit value={timeLeft.minutes || 0} label="دقائق" />
                                        <div className="flex flex-col gap-2 mt-[-20px] opacity-20">
                                            <div className="w-1.5 h-1.5 bg-slate-900 rounded-full"></div>
                                            <div className="w-1.5 h-1.5 bg-slate-900 rounded-full"></div>
                                        </div>
                                        <CountdownUnit value={timeLeft.seconds || 0} label="ثواني" />
                                    </div>

                                    {detailsRestricted ? (
                                        <p className="text-sm font-bold text-fuchsia-900">{EXCLUSIVE_WORKSHOP_MESSAGE}</p>
                                    ) : <button
                                        onClick={handleAction}
                                        className={btnClasses}
                                    >
                                        <span>{displayWorkshop.is_subscribed ? (['حضوري', 'أونلاين وحضوري'].includes(displayWorkshop.location) ? 'مؤكد حضورك الشخصي' : 'انضم للورشة الآن') : isExclusive ? 'عرض التفاصيل' : 'احجز مقعدك الآن'}</span>
                                        {displayWorkshop.is_subscribed ? (
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                                            </svg>
                                        ) : (
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transform transition-transform group-hover:-translate-x-1" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M7.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l2.293 2.293a1 1 0 010 1.414z" clipRule="evenodd" />
                                            </svg>
                                        )}
                                    </button>}
                                </>
                            )}
                            {!displayWorkshop && (
                                <>
                                    <h1 className="text-2xl sm:text-3xl font-black mb-6 leading-relaxed tracking-tight 
 bg-gradient-to-br from-purple-500 to-pink-500 
 bg-clip-text text-transparent">
                                        {drhopeData.introText ? (
                                            drhopeData.introText.split('-').map((part, index) => (
                                                <React.Fragment key={index}>
                                                    {part.trim()}
                                                    {index === 0 && <br />}
                                                </React.Fragment>
                                            ))
                                        ) : (
                                            <>
                                                قبسْ من نور ...
                                                <br />
                                                وكثيرٌ من حبٍ و عافية ...
                                            </>
                                        )}
                                    </h1>
                                    <p className="text-base sm:text-lg text-slate-700 mb-6 font-bold leading-relaxed">
                                        انا هنا لأذكرك بما نسيت - لأطمنك بما تعلم - وتسعى معي فنصل
                                    </p>
                                    <p className="text-sm sm:text-base text-slate-600 mb-8 max-w-lg mx-auto leading-relaxed font-amiri">
                                        "ذَٰلِكَ فَضْلُ اللَّهِ يُؤْتِيهِ مَن يَشَاءُ ۚ وَاللَّهُ ذُو الْفَضْلِ الْعَظِيمِ"
                                    </p>
                                    <button
                                        onClick={onExploreClick}
                                        className={btnClasses}
                                    >
                                        <span>تصفحي الورش</span>
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transform transition-transform group-hover:-translate-x-1" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M7.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l2.293 2.293a1 1 0 010 1.414z" clipRule="evenodd" />
                                        </svg>
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
