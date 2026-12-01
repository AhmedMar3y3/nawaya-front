
import React, { useState, useEffect, useMemo } from 'react';
import { Workshop, Package, SubscriptionStatus } from '../types';
import { CloseIcon, AcademicCapIcon, GiftIcon, HeartIcon, CalendarIcon, VideoIcon, ClockIcon, GlobeAltIcon } from './icons';
import { useUser } from '../context/UserContext';
import { EXCLUSIVE_WORKSHOP_MESSAGE, formatArabicDate, formatWorkshopAddress, formatWorkshopTimeDisplay, formatWorkshopTimezone, hasActiveWorkshopSubscription, isWorkshopExpired, isPackageOfferActive, hasGroupPricing, getGroupEffectivePrice, getGroupMinSeats } from '../utils';
import { trackEvent } from '../analytics';

interface WorkshopDetailsModalProps {
    workshop: Workshop;
    onClose: () => void;
    onEnrollRequest: (workshop: Workshop, selectedPackage: Package | null) => void;
    onGiftRequest: (workshop: Workshop, selectedPackage: Package | null, mode?: 'friend' | 'fund' | 'selfAndFriends', tier?: 'individual' | 'group') => void;
    // onPayItForwardRequest removed as it's merged into onGiftRequest
    showToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
}

// Splits dashboard text into lines; a single '' marks a blank line (paragraph break).
const parseFeatureLines = (html: string): string[] => {
    const text = new DOMParser().parseFromString(html.replace(/<br\s*\/?>|<\/(p|div|li)>/gi, "\n"), "text/html").body.textContent || "";
    const out: string[] = [];
    text.split("\n").map(l => l.replace(/\u00a0/g, " ").trim()).forEach(l => {
        if (l) out.push(l);
        else if (out.length && out[out.length - 1] !== '') out.push('');
    });
    while (out.length && out[out.length - 1] === '') out.pop();
    return out;
};

const WorkshopDetailsModal: React.FC<WorkshopDetailsModalProps> = ({ workshop, onClose, onEnrollRequest, onGiftRequest, showToast }) => {
    const { currentUser, drhopeData, fetchWorkshopDetails } = useUser();
    const [details, setDetails] = useState<Workshop | null>(null);
    const [detailsLoaded, setDetailsLoaded] = useState(false);

    const activeWorkshop = details || workshop;
    const isExclusive = activeWorkshop.is_exclusive === true || workshop.is_exclusive === true;
    const detailsRestricted = isExclusive && !hasActiveWorkshopSubscription(currentUser, workshop.id);
    const allPackages = activeWorkshop.packages || [];
    const activePackages = useMemo(() => {
        return allPackages.filter(pkg => pkg.isActive !== false);
    }, [allPackages]);

    // Update selected package when activePackages change
    useEffect(() => {
        if (activePackages.length > 0) {
            // Find currently selected package in new packages list to preserve selection if possible
            const currentId = selectedPackage?.id;
            const isCurrentActive = activePackages.some(p => p.id === currentId);

            if (!isCurrentActive) {
                setSelectedPackage(activePackages[0]);
            }
        } else if (allPackages.length > 0) {
            // If none are active, maybe select the first one but it will be disabled
            setSelectedPackage(null);
        }
    }, [activePackages, allPackages]);

    const [purchaseMode, setPurchaseMode] = useState<'individual' | 'group'>('individual');
    const [selectedPackage, setSelectedPackage] = useState<Package | null>(() => {
        const initialActive = allPackages.filter(pkg => pkg.isActive !== false);
        return initialActive[0] || null;
    });

    useEffect(() => {
        if (detailsRestricted) return;
        let cancelled = false;
        fetchWorkshopDetails(workshop.id).then(data => {
            if (cancelled) return;
            setDetails(data);
            setDetailsLoaded(true);
        });
        return () => { cancelled = true; };
    }, [detailsRestricted, fetchWorkshopDetails, workshop.id]);

    useEffect(() => {
        if (details && !detailsRestricted) {
            trackEvent('view_workshop_details', { workshopId: details.id, workshopTitle: details.title }, currentUser || undefined);
        }
    }, [details, detailsRestricted, currentUser]);

    const handleEnrollClick = () => {
        if (!selectedPackage || selectedPackage.isActive === false) {
            showToast('نعتذر، انتهت فترة التسجيل في هذه الباقة.', 'error');
            return;
        }

        const isSubscribed = currentUser?.subscriptions.some(
            sub => sub.workshopId === workshop.id &&
                sub.status !== SubscriptionStatus.REFUNDED &&
                !sub.isPayItForwardDonation &&
                !sub.isExpired
        );

        if (isSubscribed) {
            showToast('أنت مشترك بالفعل في هذه الورشة.', 'warning');
            return;
        }

        onEnrollRequest(activeWorkshop, selectedPackage);
    };

    const handleGiftClick = (mode?: 'friend' | 'fund' | 'selfAndFriends') => {
        if (!selectedPackage || selectedPackage.isActive === false) {
            showToast('نعتذر، انتهت فترة التسجيل في هذه الباقة.', 'error');
            return;
        }
        onGiftRequest(activeWorkshop, selectedPackage, mode, hasGroupPricing(selectedPackage) ? modeFor(selectedPackage) : 'individual');
    };

    const modeFor = (pkg?: Package | null): 'individual' | 'group' => (hasGroupPricing(pkg) && !(Number(pkg?.price) > 0)) ? 'group' : purchaseMode;
    const isGroupPackage = !activeWorkshop.isFree && modeFor(selectedPackage) === 'group' && hasGroupPricing(selectedPackage);
    const alreadySubscribed = !!currentUser?.subscriptions.some(
        sub => sub.workshopId === workshop.id &&
            sub.status !== SubscriptionStatus.REFUNDED &&
            !sub.isPayItForwardDonation &&
            !sub.isExpired
    );

    const handlePackageSelect = (pkg: Package) => {
        if (pkg.isActive === false) {
            showToast('نعتذر، انتهت فترة التسجيل في هذه الباقة.', 'error');
            return;
        }
        if (pkg.id !== selectedPackage?.id) setPurchaseMode('individual');
        setSelectedPackage(pkg);
    }

    const expiredSub = currentUser?.subscriptions.find(
        sub => sub.workshopId === workshop.id &&
            sub.status !== SubscriptionStatus.REFUNDED &&
            !sub.isPayItForwardDonation &&
            sub.isExpired
    );

    const dateDisplay = activeWorkshop.isRecorded
        ? 'مسجلة'
        : (activeWorkshop.date_range || (activeWorkshop.endDate
            ? `من ${formatArabicDate(activeWorkshop.startDate)} إلى ${formatArabicDate(activeWorkshop.endDate)}`
            : activeWorkshop.startDate ? formatArabicDate(activeWorkshop.startDate) : null));

    const dateLabel = activeWorkshop.isRecorded ? 'طريقة الحضور' : 'تاريخ الورشة';

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 p-4 cursor-pointer" onClick={onClose}>
            <div
                className="bg-theme-gradient text-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl border border-fuchsia-500/50 max-h-[85dvh] sm:max-h-[90vh] flex flex-col relative card-animated-border cursor-default"
                onClick={(e) => e.stopPropagation()}
                style={{ '--glow-color': 'var(--color-text-accent)' } as React.CSSProperties}
            >
                <header className="p-4 flex justify-between items-center border-b border-fuchsia-500/30 flex-shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                        <h2 className="text-lg font-bold text-white truncate">{activeWorkshop.title}</h2>
                        {isExclusive && <span className="rounded-full bg-fuchsia-100 px-3 py-1 text-xs font-bold text-fuchsia-800">حصري</span>}
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="إغلاق النافذة"
                        className="text-slate-300 bg-slate-800/70 hover:bg-fuchsia-500/80 hover:text-white rounded-full p-2 transition-all duration-300 transform hover:scale-110 shadow-lg border border-slate-600 hover:border-fuchsia-400 flex-shrink-0">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </header>
                {detailsRestricted || !details ? (
                    <p role="status" className="p-5 text-sm font-semibold text-slate-100">
                        {detailsRestricted ? EXCLUSIVE_WORKSHOP_MESSAGE : detailsLoaded ? 'تعذر تحميل تفاصيل الورشة. يرجى المحاولة مرة أخرى.' : 'جاري تحميل تفاصيل الورشة...'}
                    </p>
                ) : (
                <>

                <div className="flex-grow overflow-y-auto p-3 sm:p-6">
                    {dateDisplay && (
                        <div className="mb-2.5 p-3 sm:p-4 bg-black/20 rounded-xl flex items-center gap-x-4 sm:gap-x-6 border border-slate-700">
                            {activeWorkshop.isRecorded ? (
                                <VideoIcon className="w-8 h-8 sm:w-12 sm:h-12 text-fuchsia-400 flex-shrink-0" />
                            ) : (
                                <CalendarIcon className="w-8 h-8 sm:w-12 sm:h-12 text-fuchsia-400 flex-shrink-0" />
                            )}
                            <div>
                                <h3 className="text-sm font-bold text-slate-400">{dateLabel}</h3>
                                <p className="text-base sm:text-lg font-bold text-white">{dateDisplay}</p>
                            </div>
                        </div>
                    )}

                    {!activeWorkshop.isRecorded && (activeWorkshop.start_time || activeWorkshop.startTime) && (
                        <div className="mb-2.5 p-3 sm:p-4 bg-black/20 rounded-xl flex items-center gap-x-4 sm:gap-x-6 border border-slate-700">
                            <ClockIcon className="w-8 h-8 sm:w-12 sm:h-12 text-fuchsia-400 flex-shrink-0" />
                            <div>
                                <h3 className="text-sm font-bold text-slate-400">توقيت الورشة</h3>
                                <p className="text-base sm:text-lg font-bold text-white">
                                    {formatWorkshopTimeDisplay(activeWorkshop.start_time || activeWorkshop.startTime, activeWorkshop.end_time || activeWorkshop.endTime)}
                                </p>
                                <p className="text-sm text-slate-400 mt-0.5 font-semibold">
                                    {formatWorkshopTimezone(activeWorkshop.country)}
                                </p>
                            </div>
                        </div>
                    )}

                    {activeWorkshop.location !== 'مسجلة' && (activeWorkshop.address || activeWorkshop.hotelName || activeWorkshop.hallName) && (
                        <div className="mb-2.5 p-3 sm:p-4 bg-black/20 rounded-xl flex items-center gap-x-4 sm:gap-x-6 border border-slate-700">
                            <GlobeAltIcon className="w-8 h-8 sm:w-12 sm:h-12 text-fuchsia-400 flex-shrink-0" />
                            <div>
                                <h3 className="text-sm font-bold text-slate-400">مكان الإنعقاد</h3>
                                <p className="text-base sm:text-lg font-bold text-white">
                                    {formatWorkshopAddress(activeWorkshop)}
                                </p>
                            </div>
                        </div>
                    )}

                    {activeWorkshop.subject_of_discussion && (
                        <div className="my-6 p-4 bg-black/20 rounded-lg prose prose-invert max-w-none">
                            <h3 className="text-sm font-bold mb-3 text-fuchsia-400 flex items-center gap-x-2"><AcademicCapIcon className="w-5 h-5" /> موضوع النقاش</h3>
                            <div className="text-slate-200 text-sm sm:text-base" dangerouslySetInnerHTML={{ __html: activeWorkshop.subject_of_discussion }} />
                        </div>
                    )}

                    {activeWorkshop.description && (
                        <div className="my-6 p-4 bg-black/20 rounded-lg">
                            <h3 className="text-sm font-bold mb-3 text-fuchsia-400 flex items-center gap-x-2"><AcademicCapIcon className="w-5 h-5" /> عن الورشة</h3>
                            <p className="text-slate-200 whitespace-pre-wrap text-sm sm:text-base">{activeWorkshop.description}</p>
                        </div>
                    )}

                    {activeWorkshop.topics && activeWorkshop.topics.length > 0 && (
                        <div className="my-6">
                            <h3 className="text-sm font-bold mb-6 text-center text-white">محاور الورشة</h3>
                            <ul className="list-disc list-inside space-y-2 text-slate-200 px-4 text-sm sm:text-base">
                                {activeWorkshop.topics.map((topic, index) => (
                                    <li key={index}>{topic}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {activeWorkshop.isRecorded && allPackages.length === 0 ? (
                        <>
                            <div className="mt-6 text-center border-t border-white/20 pt-4">
                                <p className="text-sm text-slate-400">السعر</p>
                                {activeWorkshop.isFree ? (
                                    <span className="block text-3xl sm:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-fuchsia-300 to-fuchsia-400 my-2">مجاناً</span>
                                ) : (
                                    <>
                                        <span className="block text-3xl sm:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-fuchsia-300 to-fuchsia-400 my-2">{activeWorkshop.price}</span>
                                        <p className="text-xs sm:text-sm text-slate-400">{activeWorkshop.currency || 'درهم'} / وما يعادله من عملات اخري</p>
                                    </>
                                )}
                            </div>
                            {drhopeData.recordedWorkshopTerms && (
                                <div className="mt-8 text-right p-4 bg-black/20 rounded-lg border border-white/10 text-xs sm:text-sm">
                                    <h4 className="font-bold text-fuchsia-400 mb-3">شروط عامة :</h4>
                                    <ul className="list-decimal list-inside space-y-2 text-slate-300">
                                        {drhopeData.recordedWorkshopTerms.split('\n').map((line, index) => (
                                            <li key={index}>{line}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="mt-6 border-t border-white/20 pt-6 sm:pt-10">
                            {/* Gift Workshop Display */}
                            {/* Gift Workshop Display - Simple Bordered Design */}
                            <h3 className="text-sm font-bold mb-6 sm:mb-10 text-center text-white">
                                {activeWorkshop.isRecorded ? 'اختر الباقة المناسبة للورشة المسجلة' : 'اختر الباقة المناسبة'}
                            </h3>
                            <div className="space-y-4">
                                {allPackages.map(pkg => {
                                    const isSelected = selectedPackage?.id === pkg.id;
                                    const isInactive = pkg.isActive === false;
                                    const isOfferActive = isPackageOfferActive(pkg);

                                    return (
                                        <div
                                            key={pkg.id}
                                            onClick={() => handlePackageSelect(pkg)}
                                            className={`relative rounded-lg p-4 border-2 transition-all duration-300 cursor-pointer ${isInactive ? 'opacity-50 grayscale border-slate-800' : isSelected ? 'border-fuchsia-400 bg-fuchsia-500/20 shadow-lg shadow-fuchsia-500/20' : 'border-slate-700 hover:border-slate-500 bg-white/5'}`}
                                        >
                                            {isInactive && (
                                                <div className="absolute -top-4 left-4 bg-white text-red-600 text-sm px-4 py-1.5 rounded-full font-bold shadow-xl z-20 border-2 border-red-600 animate-pulse">
                                                    SOLD OUT
                                                </div>
                                            )}
                                            {isOfferActive && !isInactive && (
                                                <div className="absolute -top-3 right-3 bg-fuchsia-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md">
                                                    عرض خاص
                                                </div>
                                            )}
                                            <div className="flex items-center justify-between gap-x-4">
                                                {!(hasGroupPricing(pkg) && !isInactive) && (
                                                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${isSelected ? 'border-fuchsia-400' : 'border-slate-500'}`}>
                                                    {isSelected && <div className="w-2.5 h-2.5 bg-fuchsia-400 rounded-full"></div>}
                                                </div>
                                                )}
                                                <div className="flex-1">
                                                    <h4 className={`font-bold text-base text-slate-100 ${hasGroupPricing(pkg) && !isInactive ? 'text-center text-lg' : 'text-right'} ${isInactive ? 'line-through' : ''}`}>
                                                        {pkg.name}
                                                    </h4>
                                                    {(() => {
                                                        if (isInactive) return null;
                                                        const isGroupCard = hasGroupPricing(pkg);
                                                        const groupNowP = getGroupEffectivePrice(pkg);
                                                        const indEnd = isOfferActive && pkg.availability?.endDate ? String(pkg.availability.endDate) : null;
                                                        const grpEnd = isGroupCard && groupNowP !== null && groupNowP < (pkg.groupPrice || 0) && pkg.groupOfferEndDate ? String(pkg.groupOfferEndDate) : null;
                                                        if (!indEnd && !grpEnd) return null;
                                                        const lines: string[] = [];
                                                        if (indEnd && grpEnd && indEnd === grpEnd) lines.push(`التسجيل المبكر صالح إلى ${formatArabicDate(indEnd)}`);
                                                        else {
                                                            if (indEnd) lines.push(`التسجيل المبكر${isGroupCard ? ' (أفراد)' : ''} صالح إلى ${formatArabicDate(indEnd)}`);
                                                            if (grpEnd) lines.push(`التسجيل المبكر (مجموعات) صالح إلى ${formatArabicDate(grpEnd)}`);
                                                        }
                                                        return (
                                                            <div className={`mt-1 space-y-0.5 text-xs font-bold text-fuchsia-300 ${isGroupCard ? 'text-center' : 'text-right'}`}>
                                                                {lines.map(l => <p key={l}>{l}</p>)}
                                                            </div>
                                                        );
                                                    })()}
                                                </div>
                                                {!(hasGroupPricing(pkg) && !isInactive) && (
                                                <div className="text-left whitespace-nowrap">
                                                    <div className={isInactive ? 'line-through opacity-60' : ''}>
                                                        {isOfferActive ? (
                                                            <div className="flex items-center gap-x-2">
                                                                <span className="font-bold text-xl sm:text-2xl text-fuchsia-300">{pkg.discountPrice}</span>
                                                                <span className="text-sm text-slate-400 line-through">{pkg.price}</span>
                                                            </div>
                                                        ) : (
                                                            <span className="font-bold text-xl sm:text-2xl text-fuchsia-300">{pkg.price}</span>
                                                        )}
                                                        <span className="text-sm text-slate-400"> {pkg.currency || activeWorkshop.currency || 'درهم'}</span>
                                                    </div>
                                                </div>
                                                )}
                                            </div>

                                            {hasGroupPricing(pkg) && !isInactive && (() => {
                                                const groupNow = getGroupEffectivePrice(pkg);
                                                const groupHasOffer = groupNow !== null && groupNow < (pkg.groupPrice || 0);
                                                const individualNow = isOfferActive ? pkg.discountPrice : pkg.price;
                                                const currencyLabel = pkg.currency || activeWorkshop.currency || 'درهم';
                                                const individualAvailable = Number(pkg.price) > 0;
                                                const cardMode = modeFor(pkg);
                                                const groupSelected = isSelected && cardMode === 'group';
                                                const individualSelected = isSelected && cardMode === 'individual';
                                                const pick = (mode: 'individual' | 'group') => (e: React.MouseEvent) => {
                                                    e.stopPropagation();
                                                    handlePackageSelect(pkg);
                                                    setPurchaseMode(mode);
                                                };
                                                const Radio = ({ on }: { on: boolean }) => (
                                                    <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${on ? 'border-fuchsia-400' : 'border-slate-500'}`}>
                                                        {on && <span className="w-2.5 h-2.5 bg-fuchsia-400 rounded-full"></span>}
                                                    </span>
                                                );
                                                const rowClass = (on: boolean) => `w-full flex items-center gap-3 rounded-xl border px-3 py-2 text-right transition-all ${on ? 'bg-fuchsia-500/25 border-fuchsia-400 text-white' : 'bg-transparent border-slate-600 text-slate-300 hover:border-fuchsia-500/60'}`;
                                                return (
                                                    <div className="mt-3 flex flex-col gap-2">
                                                        {individualAvailable && (
                                                        <button type="button" onClick={pick('individual')} className={rowClass(individualSelected)}>
                                                            <Radio on={individualSelected} />
                                                            <span className="flex-1 text-sm font-bold">أفراد</span>
                                                            <span className="flex items-baseline gap-x-2 whitespace-nowrap">
                                                                <span className="text-xl font-bold text-fuchsia-300">{individualNow}</span>
                                                                {isOfferActive && <span className="text-sm text-slate-400 line-through">{pkg.price}</span>}
                                                                <span className="text-xs text-slate-400">{currencyLabel}</span>
                                                            </span>
                                                        </button>
                                                        )}
                                                        <button type="button" onClick={pick('group')} className={rowClass(groupSelected)}>
                                                            <Radio on={groupSelected} />
                                                            <span className="flex-1 text-sm font-bold">مجموعات <span className="text-xs font-normal text-slate-400">({getGroupMinSeats(pkg)}+)</span></span>
                                                            <span className="flex items-baseline gap-x-2 whitespace-nowrap">
                                                                <span className="text-xl font-bold text-fuchsia-300">{groupNow}</span>
                                                                {groupHasOffer && <span className="text-sm text-slate-400 line-through">{pkg.groupPrice}</span>}
                                                                <span className="text-xs text-slate-400">{currencyLabel}</span>
                                                            </span>
                                                        </button>
                                                    </div>
                                                );
                                            })()}

                                            <div className="mt-3 pr-8">
                                                {(() => {
                                                    const lines: string[] = Array.isArray(pkg.features)
                                                        ? (pkg.features as string[])
                                                        : parseFeatureLines(String(pkg.features || ''));
                                                    const blank = lines.indexOf('');
                                                    // Text before the first blank line = an intro note (whatever it says); the rest = checklist items.
                                                    const early = !Array.isArray(pkg.features) && blank > 0 ? lines.slice(0, blank) : [];
                                                    const rest = (blank > 0 && early.length ? lines.slice(blank + 1) : lines).filter(l => l !== '');
                                                    return (
                                                        <>
                                                            {early.length > 0 && (
                                                                <div className="mb-3 text-sm font-bold text-fuchsia-100 bg-fuchsia-500/15 border border-fuchsia-400/40 px-3 py-2 rounded-xl space-y-0.5">
                                                                    {early.map(l => <p key={l}>{l}</p>)}
                                                                </div>
                                                            )}
                                                            {rest.length > 0 && <p className="mb-2 text-sm font-bold text-fuchsia-300">مميزات الباقة</p>}
                                                            <ul className="space-y-1.5 text-slate-200 text-sm">
                                                                {rest.map(f => (
                                                                    <li key={f} className="flex items-start gap-x-2">
                                                                        <svg className="w-4 h-4 mt-0.5 text-fuchsia-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                                                        <span>{f}</span>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </>
                                                    );
                                                })()}

                                                {isOfferActive && pkg.availability && pkg.availability.endDate && (
                                                    <p className="text-xs text-fuchsia-300 mt-2 text-center">
                                                        متاح حتى: {formatArabicDate(pkg.availability.endDate)}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>

                            {/* Gift Workshop Display - Moved Below Packages */}
                            {(activeWorkshop.has_gift_workshop && activeWorkshop.gift_workshop) && (
                                <div className="mt-8">
                                    <div className="relative border-2 border-fuchsia-400 rounded-xl p-4 bg-fuchsia-900/5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-[0_0_15px_rgba(217,70,239,0.15)]">

                                        <div className="flex items-start gap-4 w-full sm:w-auto">
                                            <div className="w-12 h-12 rounded-lg bg-fuchsia-500/10 border border-fuchsia-500/20 flex items-center justify-center flex-shrink-0">
                                                <GiftIcon className="w-6 h-6 text-fuchsia-400" />
                                            </div>

                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-xs font-bold text-fuchsia-300 bg-fuchsia-500/10 px-2 py-0.5 rounded">هدية مجانية</span>
                                                </div>
                                                <h3 className="font-bold text-white text-lg leading-tight">{activeWorkshop.gift_workshop.title}</h3>
                                                <div className="flex flex-wrap gap-x-4 gap-y-2 mt-2">
                                                    {(activeWorkshop.gift_workshop as any).teacher && (
                                                        <p className="text-xs sm:text-sm text-fuchsia-100 flex items-center gap-1.5 bg-fuchsia-500/15 px-2.5 py-1 rounded-md border border-fuchsia-400/40">
                                                            <AcademicCapIcon className="w-3.5 h-3.5 text-fuchsia-400" />
                                                            {(activeWorkshop.gift_workshop as any).teacher}
                                                        </p>
                                                    )}
                                                    <p className="text-xs sm:text-sm text-fuchsia-100 flex items-center gap-1.5 bg-fuchsia-500/15 px-2.5 py-1 rounded-md border border-fuchsia-400/40">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500"></span>
                                                        {activeWorkshop.gift_workshop.type_label}
                                                    </p>
                                                    {(activeWorkshop.gift_workshop as any).date_range && (
                                                        <p className="text-xs sm:text-sm text-fuchsia-100 flex items-center gap-1.5 bg-fuchsia-500/15 px-2.5 py-1 rounded-md border border-fuchsia-400/40">
                                                            <CalendarIcon className="w-3.5 h-3.5 text-fuchsia-400" />
                                                            {(activeWorkshop.gift_workshop as any).date_range}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                                                            </div>
                                </div>
                            )}
                        </div>
                    )}

                    {((activeWorkshop as any).workshop_policy || activeWorkshop.workshop_returning_policy) && (
                        <div className="mt-8 text-right p-4 bg-black/20 rounded-lg border border-white/10 text-sm">
                            <h4 className="text-base font-bold text-white mb-3">شروط وسياسة الورشة :</h4>
                            <div className="text-slate-300 leading-8 workshop-policy-content [&_b]:block [&_strong]:block [&_b]:mt-5 [&_strong]:mt-5 [&_b]:mb-1 [&_strong]:mb-1 [&_b]:text-white [&_strong]:text-white [&_b:first-child]:mt-0 [&_strong:first-child]:mt-0" dangerouslySetInnerHTML={{ __html: String((activeWorkshop as any).workshop_policy || activeWorkshop.workshop_returning_policy).replace(/(<\/(?:b|strong)>)\s*(?:&nbsp;)?\s*:\s*/gi, '$1') }} />
                        </div>
                    )}
                    {!(activeWorkshop as any).workshop_policy && !activeWorkshop.workshop_returning_policy && (
                        <>
                            {activeWorkshop.isRecorded ? (
                                drhopeData.recordedWorkshopTerms && (
                                    <div className="mt-8 text-right p-4 bg-black/20 rounded-lg border border-white/10 text-sm">
                                        <h4 className="text-base font-bold text-white mb-3">شروط وسياسة الورشة :</h4>
                                        <ul className="list-decimal list-inside space-y-2 text-slate-300">
                                            {drhopeData.recordedWorkshopTerms.split('\n').map((line, index) => (
                                                <li key={index}>{line}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )
                            ) : (
                                drhopeData.liveWorkshopRefundPolicy && (
                                    <div className="mt-8 text-right p-4 bg-black/20 rounded-lg border border-white/10 text-sm">
                                        <h4 className="text-base font-bold text-white mb-3">شروط وسياسة الورشة :</h4>
                                        <ul className="list-decimal list-inside space-y-2 text-slate-300">
                                            {drhopeData.liveWorkshopRefundPolicy.split('\n').map((line, index) => (
                                                <li key={index}>{line}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )
                            )}
                        </>
                    )}

                </div>
                <div className="flex-shrink-0 flex flex-col gap-4">

                    {isExclusive ? (
                        <p className="border-t border-fuchsia-500/30 p-4 text-sm font-semibold text-fuchsia-200">{EXCLUSIVE_WORKSHOP_MESSAGE}</p>
                    ) : <footer className={`p-4 pb-6 sm:pb-4 border-t border-fuchsia-500/30 flex-shrink-0 bg-black/10 ${activeWorkshop.isFree ? 'flex justify-center' : 'grid grid-cols-2 gap-4'}`} style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
                        {isGroupPackage ? (
                            <>
                                <button
                                    onClick={() => handleGiftClick('fund')}
                                    className="flex items-center justify-center gap-x-2 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-3 rounded-xl transition-all duration-300 transform hover:scale-[1.02] shadow-lg shadow-purple-900/30 hover:shadow-pink-500/50 text-sm border border-fuchsia-500/20"
                                >
                                    <HeartIcon className="w-5 h-5" />
                                    <span>إحسان</span>
                                </button>
                                <button
                                    onClick={() => handleGiftClick(alreadySubscribed ? 'friend' : 'selfAndFriends')}
                                    className="bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-3 rounded-xl transition-all duration-300 transform hover:scale-[1.02] shadow-lg shadow-purple-900/30 hover:shadow-pink-500/50 text-sm border border-fuchsia-500/20"
                                >
                                    {alreadySubscribed ? 'إهداء لصديقاتي' : 'إهداء لنفسي وصديقاتي'}
                                </button>
                            </>
                        ) : (
                            <>
                                {!activeWorkshop.isFree && (
                                    <button
                                        onClick={() => handleGiftClick()}
                                        className="flex items-center justify-center gap-x-2 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-3 rounded-xl transition-all duration-300 transform hover:scale-[1.02] shadow-lg shadow-purple-900/30 hover:shadow-pink-500/50 text-sm border border-fuchsia-500/20"
                                    >
                                        <GiftIcon className="w-5 h-5" />
                                        <span>إهداء مقعد</span>
                                    </button>
                                )}
                                <button
                                    onClick={handleEnrollClick}
                                    className={`bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-3 rounded-xl transition-all duration-300 transform hover:scale-[1.02] shadow-lg shadow-purple-900/30 hover:shadow-pink-500/50 text-sm border border-fuchsia-500/20 ${activeWorkshop.isFree ? 'w-full max-w-md' : ''}`}
                                >
                                    {activeWorkshop.isFree ? 'اشتراك مجاني' : expiredSub ? 'تجديد الاشتراك لنفسي' : 'إهداء الورشة لنفسي'}
                                </button>
                            </>
                        )}
                    </footer>}
                </div>
                </>
                )}
            </div>
        </div >
    );
}

export default WorkshopDetailsModal;
