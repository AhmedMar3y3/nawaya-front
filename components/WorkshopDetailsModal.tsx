
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Workshop, Package, SubscriptionStatus } from '../types';
import { CloseIcon, EyeIcon, AcademicCapIcon, GiftIcon, CalendarIcon, HeartIcon, VideoIcon, ClockIcon, GlobeAltIcon } from './icons';
import { useUser } from '../context/UserContext';
import { formatArabicDate, formatWorkshopAddress, formatWorkshopTimeDisplay, formatWorkshopTimezone, isWorkshopExpired, isPackageOfferActive } from '../utils';
import { trackEvent } from '../analytics';

interface WorkshopDetailsModalProps {
    workshop: Workshop;
    onClose: () => void;
    onEnrollRequest: (workshop: Workshop, selectedPackage: Package | null) => void;
    onGiftRequest: (workshop: Workshop, selectedPackage: Package | null) => void;
    // onPayItForwardRequest removed as it's merged into onGiftRequest
    showToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
}

const WorkshopDetailsModal: React.FC<WorkshopDetailsModalProps> = ({ workshop, onClose, onEnrollRequest, onGiftRequest, showToast }) => {
    const { currentUser, drhopeData, fetchWorkshopDetails } = useUser();
    const closeButton = useRef<HTMLButtonElement>(null);
    const closeAction = useRef(onClose);
    closeAction.current = onClose;
    useEffect(() => {
        const previousFocus = document.activeElement;
        closeButton.current?.focus();
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') closeAction.current();
        };
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('keydown', handleEscape);
            if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
        };
    }, []);
    const [details, setDetails] = useState<Workshop | null>(null);
    const [detailStatus, setDetailStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const [attempt, setAttempt] = useState(0);

    const activeWorkshop = details || workshop;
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

    const [selectedPackage, setSelectedPackage] = useState<Package | null>(() => {
        const initialActive = allPackages.filter(pkg => pkg.isActive !== false);
        return initialActive[0] || null;
    });

    useEffect(() => {
        trackEvent('view_workshop_details', { workshopId: workshop.id, workshopTitle: workshop.title }, currentUser || undefined);

        let active = true;
        setDetailStatus('loading');
        fetchWorkshopDetails(workshop.id).then(data => {
            if (!active) return;
            setDetails(data);
            setDetailStatus(data ? 'ready' : 'error');
        });
        return () => { active = false; };
    }, [workshop.id, attempt]);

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

    const handleGiftClick = () => {
        if (!selectedPackage || selectedPackage.isActive === false) {
            showToast('نعتذر، انتهت فترة التسجيل في هذه الباقة.', 'error');
            return;
        }
        onGiftRequest(activeWorkshop, selectedPackage);
    };

    const handlePackageSelect = (pkg: Package) => {
        if (pkg.isActive === false) {
            showToast('نعتذر، انتهت فترة التسجيل في هذه الباقة.', 'error');
            return;
        }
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
        <div className="nawaya-modal-backdrop fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 p-4 cursor-pointer" onClick={onClose}>
            <div
                role="dialog" aria-modal="true" aria-labelledby="workshop-dialog-title"
                className="nawaya-modal-panel nawaya-workshop-dialog"
                onClick={(e) => e.stopPropagation()}
            >
                <header className="nawaya-workshop-heading">
                    <div>
                        {activeWorkshop.location && <p>{activeWorkshop.location}</p>}
                        <h2 id="workshop-dialog-title">{activeWorkshop.title}</h2>
                        {activeWorkshop.instructor && <span>{activeWorkshop.instructor}</span>}
                    </div>
                    <button
                        ref={closeButton}
                        onClick={onClose}
                        aria-label="إغلاق النافذة"
                        className="text-slate-300 bg-slate-800/70 hover:bg-fuchsia-500/80 hover:text-white rounded-full p-2 transition-all duration-300 transform hover:scale-110 shadow-lg border border-slate-600 hover:border-fuchsia-400 flex-shrink-0">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </header>

                <div className="nawaya-workshop-scroll">
                    <div className="nawaya-workshop-layout">
                    <section className="nawaya-workshop-overview" aria-label="عن الورشة">
                    {activeWorkshop.image && <img className="nawaya-workshop-art" src={activeWorkshop.image} alt="" loading="lazy" />}
                    {detailStatus === 'loading' && <p role="status" className="mb-4">جارٍ تحميل تفاصيل الورشة…</p>}
                    {detailStatus === 'error' && <div role="alert" className="mb-4">
                        <p>تعذّر تحميل تفاصيل الورشة.</p>
                        <button onClick={() => setAttempt(value => value + 1)} className="mt-2 font-bold text-fuchsia-300 underline">إعادة المحاولة</button>
                    </div>}
                    <div className="nawaya-workshop-facts">
                    {dateDisplay && (
                        <div className="nawaya-workshop-fact">
                            {activeWorkshop.isRecorded ? (
                                <VideoIcon className="w-6 h-6 text-fuchsia-300 flex-shrink-0" />
                            ) : (
                                <CalendarIcon className="w-6 h-6 text-fuchsia-300 flex-shrink-0" />
                            )}
                            <div>
                                <h3 className="text-sm font-bold text-slate-400">{dateLabel}</h3>
                                <p className="text-lg font-bold text-white">{dateDisplay}</p>
                            </div>
                        </div>
                    )}

                    {!activeWorkshop.isRecorded && (activeWorkshop.start_time || activeWorkshop.startTime) && (
                        <div className="nawaya-workshop-fact">
                            <ClockIcon className="w-6 h-6 text-fuchsia-300 flex-shrink-0" />
                            <div>
                                <h3 className="text-sm font-bold text-slate-400">توقيت الورشة</h3>
                                <p className="text-lg font-bold text-white">
                                    {formatWorkshopTimeDisplay(activeWorkshop.start_time || activeWorkshop.startTime, activeWorkshop.end_time || activeWorkshop.endTime)}
                                </p>
                                <p className="text-xs text-slate-400 mt-1 font-semibold">
                                    {formatWorkshopTimezone(activeWorkshop.country)}
                                </p>
                            </div>
                        </div>
                    )}

                    {activeWorkshop.location !== 'مسجلة' && (activeWorkshop.address || activeWorkshop.hotelName || activeWorkshop.hallName) && (
                        <div className="nawaya-workshop-fact">
                            <GlobeAltIcon className="w-6 h-6 text-fuchsia-300 flex-shrink-0" />
                            <div>
                                <h3 className="text-sm font-bold text-slate-400">مكان الإنعقاد</h3>
                                <p className="text-base sm:text-lg font-bold text-white">
                                    {formatWorkshopAddress(activeWorkshop)}
                                </p>
                            </div>
                        </div>
                    )}

                    </div>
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

                    </section>
                    <section className="nawaya-workshop-packages" aria-label="الباقات والأسعار">
                    {allPackages.length === 0 ? (
                        <>
                            <div className="mt-6 text-center border-t border-white/20 pt-4">
                                <p className="text-sm text-slate-400">السعر</p>
                                {activeWorkshop.isFree ? (
                                    <span className="block text-3xl sm:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-violet-300 to-fuchsia-400 my-2">مجاناً</span>
                                ) : (
                                    <>
                                        <span className="block text-3xl sm:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-violet-300 to-fuchsia-400 my-2">{activeWorkshop.price}</span>
                                        <p className="text-xs sm:text-sm text-slate-400">{activeWorkshop.currency || 'درهم'} / وما يعادله من عملات اخري</p>
                                    </>
                                )}
                            </div>
                            {activeWorkshop.isRecorded && drhopeData.recordedWorkshopTerms && (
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
                        <div>
                            <h3 className="mb-4 text-xl font-black text-white">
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
                                            data-selected={isSelected}
                                            className={`relative rounded-lg p-4 border-2 transition-all duration-300 ${isInactive ? 'opacity-50 grayscale border-slate-800' : isSelected ? 'border-fuchsia-400 bg-fuchsia-500/20 shadow-lg shadow-fuchsia-500/20' : 'border-slate-700 hover:border-slate-500 bg-white/5'}`}
                                        >
                                            {isInactive && (
                                                <div className="absolute -top-4 left-4 bg-white text-red-600 text-sm px-4 py-1.5 rounded-full font-bold shadow-xl z-20 border-2 border-red-600 animate-pulse">
                                                    غير متاحة
                                                </div>
                                            )}
                                            {isOfferActive && !isInactive && (
                                                <div className="absolute -top-3 right-3 bg-fuchsia-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md">
                                                    عرض خاص
                                                </div>
                                            )}
                                            <label className="nawaya-package-select">
                                                <input type="radio" name="workshop-package" checked={isSelected} disabled={isInactive}
                                                    onChange={() => handlePackageSelect(pkg)} />
                                                <div className="flex-1">
                                                    <h4 className={`font-bold text-sm text-slate-100 text-center ${isInactive ? 'line-through' : ''}`}>
                                                        {pkg.name}
                                                    </h4>
                                                </div>
                                                <div className="text-left">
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
                                            </label>

                                            <div className="mt-3 ps-2">
                                                {Array.isArray(pkg.features) ? (
                                                    <ul className="space-y-1 text-slate-300 text-sm">
                                                        {pkg.features.map(f =>
                                                            <li key={f} className="flex items-center gap-x-2">
                                                                <svg className="w-4 h-4 text-green-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                                                <span>{f}</span>
                                                            </li>
                                                        )}
                                                    </ul>
                                                ) : (
                                                    <div className="text-slate-300 text-sm" dangerouslySetInnerHTML={{ __html: pkg.features }} />
                                                )}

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
                                    <div className="relative border-2 border-yellow-400 rounded-xl p-4 bg-fuchsia-900/5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-[0_0_15px_rgba(250,204,21,0.1)]">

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
                                                        <p className="text-xs sm:text-sm text-slate-300 flex items-center gap-1.5 bg-black/30 px-2.5 py-1 rounded-md border border-white/5">
                                                            <AcademicCapIcon className="w-3.5 h-3.5 text-fuchsia-400" />
                                                            {(activeWorkshop.gift_workshop as any).teacher}
                                                        </p>
                                                    )}
                                                    <p className="text-xs sm:text-sm text-slate-300 flex items-center gap-1.5 bg-black/30 px-2.5 py-1 rounded-md border border-white/5">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500"></span>
                                                        {activeWorkshop.gift_workshop.type_label}
                                                    </p>
                                                    {(activeWorkshop.gift_workshop as any).date_range && (
                                                        <p className="text-xs sm:text-sm text-slate-300 flex items-center gap-1.5 bg-black/30 px-2.5 py-1 rounded-md border border-white/5">
                                                            <CalendarIcon className="w-3.5 h-3.5 text-fuchsia-400" />
                                                            {(activeWorkshop.gift_workshop as any).date_range}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex-shrink-0 w-full sm:w-auto">
                                            <div className="bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white font-bold px-6 py-2 rounded-lg shadow-lg text-center transform rotate-0 sm:-rotate-2 hover:rotate-0 transition-transform duration-300 animate-bounce flex items-center justify-center gap-x-2">
                                                <GiftIcon className="w-5 h-5" />
                                                <span>هدية</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    </section>
                    </div>
                    {((activeWorkshop as any).workshop_policy || activeWorkshop.workshop_returning_policy) && (
                        <div className="mt-8 text-right p-4 bg-black/20 rounded-lg border border-white/10 text-xs sm:text-sm">
                            <h4 className="text-sm font-bold text-white mb-3">شروط وسياسة الورشة :</h4>
                            <div className="text-slate-300 space-y-2 workshop-policy-content" dangerouslySetInnerHTML={{ __html: ((activeWorkshop as any).workshop_policy || activeWorkshop.workshop_returning_policy) }} />
                        </div>
                    )}
                    {!(activeWorkshop as any).workshop_policy && !activeWorkshop.workshop_returning_policy && (
                        <>
                            {activeWorkshop.isRecorded ? (
                                drhopeData.recordedWorkshopTerms && (
                                    <div className="mt-8 text-right p-4 bg-black/20 rounded-lg border border-white/10 text-xs sm:text-sm">
                                        <h4 className="text-sm font-bold text-white mb-3">شروط وسياسة الورشة :</h4>
                                        <ul className="list-decimal list-inside space-y-2 text-slate-300">
                                            {drhopeData.recordedWorkshopTerms.split('\n').map((line, index) => (
                                                <li key={index}>{line}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )
                            ) : (
                                drhopeData.liveWorkshopRefundPolicy && (
                                    <div className="mt-8 text-right p-4 bg-black/20 rounded-lg border border-white/10 text-xs sm:text-sm">
                                        <h4 className="text-sm font-bold text-white mb-3">شروط وسياسة الورشة :</h4>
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

                    <footer className={`p-4 pb-6 sm:pb-4 border-t border-violet-500/30 flex-shrink-0 bg-black/10 ${activeWorkshop.isFree ? 'flex justify-center' : 'grid grid-cols-2 gap-4'}`} style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
                        {!activeWorkshop.isFree && (
                            <button
                                onClick={handleGiftClick}
                                disabled={!selectedPackage || selectedPackage.isActive === false || detailStatus === 'loading'}
                                className="flex items-center justify-center gap-x-2 bg-fuchsia-900/30 hover:bg-fuchsia-500/30 border border-fuchsia-500/50 text-fuchsia-300 font-bold py-3 rounded-xl transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <GiftIcon className="w-5 h-5" />
                                <span>إهداء مقعد</span>
                            </button>
                        )}
                        <button
                            onClick={handleEnrollClick}
                            disabled={!selectedPackage || selectedPackage.isActive === false || detailStatus === 'loading'}
                            className={`bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-3 rounded-xl transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-900/30 hover:shadow-pink-500/50 text-sm border border-fuchsia-500/20 ${activeWorkshop.isFree ? 'w-full max-w-md' : ''}`}
                        >
                            {activeWorkshop.isFree ? 'اشتراك مجاني' : expiredSub ? 'تجديد الاشتراك' : 'احجزي مقعدك'}
                        </button>
                    </footer>
                </div>
            </div>
        </div >
    );
}

export default WorkshopDetailsModal;
