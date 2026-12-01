import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { VideoIcon, LoginIcon, InformationCircleIcon, CalendarIcon } from './icons';
import { EXCLUSIVE_WORKSHOP_MESSAGE, formatArabicDate, formatArabicTime, hasActiveWorkshopSubscription } from '../utils';
import { useUser } from '../context/UserContext';

interface LiveStreamCardProps {
    workshopId: number;
    workshopTitle: string;
    zoomLink: string;
    startDate?: string;
    startTime?: string;
    user: User | null;
    onLoginRequest: () => void;
    onPlayLive: (link: string, workshopId: number) => void;
    onShowToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
    onShowHelp: () => void;
    onShowSubscriptionAlert?: () => void;
    onShowLinkSoonAlert?: () => void;
    packageType?: string;
    location?: string;
    isLoading?: boolean;
    isExclusive?: boolean;
}

const LiveStreamCard: React.FC<LiveStreamCardProps> = ({
    workshopId, workshopTitle, zoomLink, startDate, startTime,
    user, onLoginRequest, onPlayLive, onShowToast, onShowHelp,
    onShowSubscriptionAlert, onShowLinkSoonAlert, packageType: propPackageType, location, isLoading = false, isExclusive = false
}) => {
    const { earliestWorkshop } = useUser();
    const effectivePackageType = earliestWorkshop?.package_type || propPackageType;
    const effectiveOnsite = effectivePackageType === 'onsite' || location === 'حضوري' || location === 'أونلاين وحضوري';

    const isSubscribed = isExclusive ? hasActiveWorkshopSubscription(user, workshopId) : user?.subscriptions.some(
        sub => Number(sub.workshopId) === Number(workshopId) &&
            !sub.isPayItForwardDonation
    );

    const getStatusMessage = () => {
        if (isExclusive && !isSubscribed) return EXCLUSIVE_WORKSHOP_MESSAGE;
        if (isLoading) return "جاري التحقق من حالة الاشتراك...";
        if (!user) return "يجب تسجيل الدخول أولاً للتحقق من اشتراكك.";

        if (!isSubscribed) return "عفواً، أنتِ غير مشتركة في هذا البث.";

        if (effectiveOnsite) {
            return "تم التحقق، نرحب بحضورك الشخصي في موقع الورشة.";
        }

        if (!zoomLink) return "الرابط سيظهر قريباً.";
        return "تم التحقق من اشتراكك، استعدّي للانضمام!";
    };

    const noLiveLink = !effectiveOnsite && !String(zoomLink || '').trim();

    const [timeLeft, setTimeLeft] = useState<{ days: number, hours: number, mins: number, secs: number } | null>(null);

    useEffect(() => {
        if (!startDate || !startTime) return;

        const parseTime = (timeStr: string) => {
            if (!timeStr) return [0, 0];
            const cleanTime = timeStr.toLowerCase().trim();
            const isPM = cleanTime.includes('pm') || cleanTime.includes('مساءً');
            const isAM = cleanTime.includes('am') || cleanTime.includes('صباحاً');

            const match = cleanTime.match(/(\d{1,2}):(\d{2})/);
            if (!match) return [0, 0];

            let hours = parseInt(match[1]);
            const minutes = parseInt(match[2]);

            if (isPM && hours !== 12) hours += 12;
            else if (isAM && hours === 12) hours = 0;
            else if (!isPM && !isAM && hours >= 1 && hours <= 11) {
                // Heuristic: if no AM/PM, and hours 1-11, usually it's PM for events
                // But let's be safe and only convert if it matches common patterns
            }

            return [hours, minutes];
        };

        const calculate = () => {
            try {
                if (!startDate || !startTime) return;

                const dParts = startDate.split(/[-/]/).map(p => parseInt(p));
                const [hours, minutes] = parseTime(startTime);

                if (dParts.some(isNaN)) {
                    setTimeLeft(null);
                    return;
                }

                let year, month, day;
                if (dParts[0] > 1000) {
                    [year, month, day] = dParts;
                } else if (dParts[2] > 1000) {
                    [day, month, year] = dParts;
                } else {
                    setTimeLeft(null);
                    return;
                }

                const target = new Date(year, month - 1, day, hours, minutes, 0);
                const now = new Date();
                const diff = target.getTime() - now.getTime();

                if (diff > 0) {
                    setTimeLeft({
                        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
                        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
                        mins: Math.floor((diff / 1000 / 60) % 60),
                        secs: Math.floor((diff / 1000) % 60)
                    });
                } else {
                    setTimeLeft(null);
                }
            } catch (e) {

                setTimeLeft(null);
            }
        };

        calculate();
        const timer = setInterval(calculate, 1000);
        return () => clearInterval(timer);
    }, [startDate, startTime]);

    const handleLinkClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        if (!user) {
            e.preventDefault();
            onLoginRequest();
            return;
        }

        if (!isSubscribed) {
            e.preventDefault();
            if (onShowSubscriptionAlert) {
                onShowSubscriptionAlert();
            } else {
                onShowToast(`عفواً، الوصول إلى بث ورشة "${workshopTitle}" متاح فقط للمشتركات.`, 'warning');
            }
        } else {
            // Check link existence ONLY if user is logged in
            if (!zoomLink) {
                if (onShowLinkSoonAlert) {
                    onShowLinkSoonAlert();
                } else {
                    onShowToast("الرابط سيظهر قريباً", "warning");
                }
                return;
            }
            onPlayLive(zoomLink, workshopId);
        }
    };

    const handleGuestClick = () => {
        // Always prompt login for guests, regardless of link status
        onLoginRequest();
    };

    return (
        <div className="group relative max-w-lg mx-auto my-4 sm:my-6">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-700 via-fuchsia-600 to-pink-600 rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-500 animate-pulse"></div>

            <div className="relative bg-theme-header-gradient rounded-2xl shadow-2xl shadow-black/50 p-4 sm:p-5 text-center flex flex-col items-center transform group-hover:-translate-y-1 transition-transform duration-300 border border-purple-500/30">

                <button
                    onClick={onShowHelp}
                    className="absolute top-4 right-4 text-pink-300 hover:text-white transition-colors flex items-center gap-1 text-sm font-bold bg-white/5 px-2 py-1 rounded-full hover:bg-white/10"
                >
                    <InformationCircleIcon className="w-4 h-4" />
                    <span>كيف أدخل؟</span>
                </button>

                <div className="relative mb-2 mt-1">
                    <span className="absolute -inset-3 animate-ping rounded-full bg-purple-500 opacity-10"></span>
                    <div className="relative bg-white/10 p-3 rounded-full border border-purple-400/30 shadow-[0_0_15px_rgba(147,51,234,0.3)] backdrop-blur-md">
                        <VideoIcon className="w-7 h-7 sm:w-8 sm:h-8 text-pink-200 drop-shadow-md" />
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 mb-2">
                    <span className="text-sm sm:text-base font-bold text-pink-100 tracking-wide">
                        {effectiveOnsite ? 'الحضور الشخصي للورشة' : 'البث المباشر عبر زووم'}
                    </span>
                    <span className={`flex items-center gap-1.5 ${effectiveOnsite || noLiveLink ? 'bg-fuchsia-600' : 'bg-red-600 animate-pulse'} text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-lg shadow-purple-900/50 border border-purple-400/50 tracking-wider`}>
                        <span className="w-1 h-1 rounded-full bg-white"></span>
                        {effectiveOnsite ? 'إعلان' : noLiveLink ? 'قريبًا' : 'LIVE'}
                    </span>
                </div>

                <h4 className="text-[20px] font-black text-white mb-1 leading-tight drop-shadow-lg">
                    {workshopTitle}
                </h4>
                {isExclusive && <span className="mb-2 rounded-full bg-fuchsia-100 px-3 py-1 text-xs font-bold text-fuchsia-800">حصري</span>}


                <p className="text-slate-200 mb-4 w-full text-[14px] font-bold leading-relaxed">
                    {effectiveOnsite 
                        ? 'انضمّي إلينا في موقع الورشة لتجربة تفاعلية ملهمة.'
                        : noLiveLink
                            ? 'ستبدأ الورشة قريبًا، وسيظهر رابط البث هنا.'
                            : 'انضمّي الآن وتفاعلي معنا، واختاري مكانًا هادئًا لتجربة أعمق.'}
                </p>

                {/* Dynamic Action Section - Outside the bottom card */}
                <div className="mb-4 w-full flex justify-center">
                    {isExclusive && !isSubscribed ? (
                        <p className="text-center text-sm font-bold text-fuchsia-200">{EXCLUSIVE_WORKSHOP_MESSAGE}</p>
                    ) : effectiveOnsite && isSubscribed ? (
                        <div className="bg-white/5 px-6 py-3 rounded-xl border border-white/10 text-slate-400 text-sm font-bold flex items-center gap-2">
                            <CalendarIcon className="w-5 h-5 text-fuchsia-400" />
                            <span>مؤكد حضورك الشخصي</span>
                        </div>
                    ) : noLiveLink && user && isSubscribed ? (
                        <button
                            type="button"
                            disabled
                            aria-disabled="true"
                            className="inline-flex items-center justify-center gap-x-2 bg-gradient-to-r from-purple-800 to-pink-600 text-white font-bold py-2.5 px-8 rounded-xl shadow-lg shadow-purple-900/30 text-sm sm:text-base border border-white/10 opacity-60 cursor-not-allowed"
                        >
                            <CalendarIcon className="w-5 h-5" />
                            <span>الرابط سيظهر هنا قبل موعد البث</span>
                        </button>
                    ) : (
                        !user ? (
                            <button
                                onClick={handleGuestClick}
                                className="inline-flex items-center justify-center gap-x-2 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-black py-2.5 px-10 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg text-sm sm:text-base border border-white/10"
                            >
                                <LoginIcon className="w-5 h-5" />
                                <span>{effectiveOnsite ? 'التسجيل في الورشة' : 'الدخول إلى البث'}</span>
                            </button>
                        ) : (
                            <button
                                onClick={handleLinkClick}
                                className="inline-flex items-center justify-center gap-x-2 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-2.5 px-8 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg shadow-purple-900/30 hover:shadow-pink-500/30 text-sm sm:text-base border border-white/10"
                            >
                                <LoginIcon className="w-5 h-5" />
                                <span>{isSubscribed ? (effectiveOnsite ? 'مؤكد الحضور' : 'ادخلي الآن') : (effectiveOnsite ? 'احجزي مقعدكِ الآن' : 'اشتركي في الورشة')}</span>
                            </button>
                        )
                    )}
                </div>
                <div className="flex flex-row items-center bg-white/5 rounded-2xl border border-white/10 w-full overflow-hidden">
                    {/* Left Side: Time and Date - Equal Width */}
                    <div className="flex-1 flex flex-col items-center gap-2 border-l border-white/10 py-3 sm:py-4">
                        <div className="flex items-center gap-2">
                            <CalendarIcon className="w-4 h-4 text-purple-400" />
                            <span className="text-[14px] sm:text-[16px] font-black text-white tracking-tight">
                                {formatArabicDate(startDate)}
                            </span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <span className="text-[16px] sm:text-[18px] font-bold text-white">
                                {formatArabicTime(startTime)}
                            </span>
                            <span className="px-2 py-0.5 bg-pink-500/10 rounded-full border border-pink-500/20 text-xs sm:text-sm text-white font-bold leading-none">
                                بتوقيت الإمارات
                            </span>
                        </div>
                    </div>

                    {/* Right Side: Status Messages - Equal Width */}
                    <div className="flex-1 flex flex-col items-center justify-center text-center px-2 py-3 sm:py-4">
                        <p className="text-pink-200/90 text-sm sm:text-base font-black mb-1.5 drop-shadow-sm">استعدّي لرحلة ملهمة</p>
                        <p className="text-white text-xs sm:text-sm font-bold leading-snug">
                            {getStatusMessage()}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LiveStreamCard;
