import React, { useState } from 'react';
import { CloseIcon, StarIcon, GiftIcon, SparklesIcon } from './icons';
import { useUser } from '../context/UserContext';
import { EXCLUSIVE_WORKSHOP_MESSAGE } from '../utils';

interface AnnualPackageSelectionProps {
    onClose: () => void;
    onRequestLogin: (selectedIds: number[]) => void;
    onOpenPayment: (url?: string) => void;
    onShowToast?: (message: string, type: 'success' | 'warning' | 'error') => void;
    initialSelectedIds?: number[];
}

const AnnualPackageSelection: React.FC<AnnualPackageSelectionProps> = ({ onClose, onRequestLogin, onOpenPayment, onShowToast, initialSelectedIds = [] }) => {
    const { drhopeData, currentUser, workshops, fetchWorkshopDetails, refreshWorkshops, createYearlySubscription } = useUser();
    const settings = drhopeData.annualPackageSettings;
    const [selection, setSelectedWorkshopIds] = useState<number[]>(initialSelectedIds);
    const [verifiedExclusiveIds, setVerifiedExclusiveIds] = useState<number[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [hasAutoCheckedOut, setHasAutoCheckedOut] = useState(false);
    const exclusiveIds = React.useMemo(() => new Set([
        ...verifiedExclusiveIds,
        ...workshops.filter(workshop => workshop.is_exclusive === true).map(workshop => Number(workshop.id)),
        ...(settings?.allowedWorkshops ?? []).filter(workshop => workshop.is_exclusive === true).map(workshop => Number(workshop.id)),
    ]), [verifiedExclusiveIds, workshops, settings?.allowedWorkshops]);
    const selectedWorkshopIds = React.useMemo(() => selection.filter(id => !exclusiveIds.has(id)), [selection, exclusiveIds]);

    const toggleWorkshop = (id: number) => {
        const isSubscribed = currentUser?.subscriptions.some(sub => sub.workshopId === id && !sub.isExpired);
        if (isSubscribed || exclusiveIds.has(id) || isProcessing) return;

        setSelectedWorkshopIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const totalPrice = selectedWorkshopIds.length * (settings?.pricePerWorkshop || 1100);
    const minRequired = settings?.minWorkshops || 3;
    const canProceed = selectedWorkshopIds.length >= minRequired;

    const handleCheckout = React.useCallback(async () => {
        if (!canProceed || isProcessing) return;

        if (!currentUser) {
            onRequestLogin(selectedWorkshopIds);
            return;
        }

        setIsProcessing(true);
        if (onShowToast) onShowToast('جاري تجهيز بوابة الدفع...', 'success');
        onOpenPayment(); // Open loading window immediately (critical for popup blockers)

        try {
            const selectedDetails = await Promise.all(selectedWorkshopIds.map(fetchWorkshopDetails));
            const exclusive = selectedDetails.flatMap((workshop, index) =>
                workshop?.is_exclusive === true ? [selectedWorkshopIds[index]] : []
            );
            if (exclusive.length > 0) {
                setVerifiedExclusiveIds(previous => [...previous, ...exclusive]);
                onOpenPayment('CLOSE');
                onShowToast?.(EXCLUSIVE_WORKSHOP_MESSAGE, 'warning');
                void refreshWorkshops();
                return;
            }
            const resultList = await createYearlySubscription(selectedWorkshopIds);

            if (resultList.key === 'success' && resultList.data && !Array.isArray(resultList.data)) {
                const invoiceUrl = resultList.data.invoice_url;
                if (invoiceUrl) {
                    onOpenPayment(invoiceUrl);
                } else {
                    onOpenPayment('CLOSE');
                    if (onShowToast) onShowToast('تم إنشاء الاشتراك بنجاح، ولكن لم يتم العثور على رابط الدفع.', 'warning');
                    else alert('تم إنشاء الاشتراك بنجاح، ولكن لم يتم العثور على رابط الدفع.');
                }
            } else {
                onOpenPayment('CLOSE');
                if (onShowToast) onShowToast(resultList.msg || 'حدث خطأ أثناء معالجة الطلب.', 'error');
                else alert(resultList.msg || 'حدث خطأ أثناء معالجة الطلب.');
                if (resultList.msg === EXCLUSIVE_WORKSHOP_MESSAGE) void refreshWorkshops();
            }
        } catch (error) {
            onOpenPayment('CLOSE');
            console.error('Checkout error:', error);
            if (onShowToast) onShowToast('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.', 'error');
            else alert('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
        } finally {
            setIsProcessing(false);
        }
    }, [canProceed, isProcessing, currentUser, onRequestLogin, selectedWorkshopIds, onOpenPayment, createYearlySubscription, onShowToast, fetchWorkshopDetails, refreshWorkshops]);

    // Auto-checkout if we have initial selected IDs and user is logged in
    React.useEffect(() => {
        if (initialSelectedIds.length >= minRequired && currentUser && !hasAutoCheckedOut) {
            setHasAutoCheckedOut(true);
            handleCheckout();
        }
    }, [initialSelectedIds, currentUser, minRequired, hasAutoCheckedOut, handleCheckout]);

    const remaining = Math.max(0, minRequired - selectedWorkshopIds.length);

    const perksBlock = (
        <div className="space-y-3">
            <div className="flex items-center gap-2">
                <div className="w-1 h-5 rounded-full bg-fuchsia-400"></div>
                <h3 className="text-base font-black text-white">مميزات العضوية</h3>
            </div>
            {settings?.description && (
                <div
                    className="text-right text-slate-100 font-bold text-sm leading-relaxed custom-html-content"
                    dangerouslySetInnerHTML={{ __html: settings.description }}
                />
            )}
        </div>
    );

    return (
        <div className="flex flex-col flex-1 min-h-0 animate-fadeIn" dir="rtl">

            {/* Header */}
            <div className="px-4 py-3 md:px-8 md:py-4 flex items-center justify-between gap-3 border-b border-white/10 bg-black/20 flex-shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl flex items-center justify-center shadow-md bg-gradient-to-br from-purple-800 to-pink-600 flex-shrink-0">
                        <GiftIcon className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-base md:text-xl font-black text-white leading-tight">
                            صممي باقة دكتور هوب السنوية
                        </h2>
                        <p className="font-bold text-sm text-fuchsia-300 leading-snug">
                            اختاري ورشك المفضلة لعام كامل من الوعي
                        </p>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    aria-label="إغلاق النافذة"
                    className="w-10 h-10 flex-shrink-0 rounded-full border border-white/20 flex items-center justify-center bg-white/5 hover:bg-white/10 hover:border-fuchsia-400/60 transition-all active:scale-95 group/close"
                >
                    <CloseIcon className="w-5 h-5 text-white transition-colors" />
                </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
                <div className="flex flex-col lg:flex-row">

                    {/* Sidebar (right on desktop, top on mobile) */}
                    <aside className="w-full lg:w-[300px] flex-shrink-0 bg-black/20 border-b lg:border-b-0 lg:border-l border-white/10 p-4 md:p-5 flex flex-col gap-5">
                        <div className="bg-white/5 rounded-2xl px-5 py-4 shadow-sm border-2 border-fuchsia-500/30 flex lg:flex-col items-center justify-between lg:justify-center gap-3 text-center">
                            <div className="text-right lg:text-center">
                                <span className="block text-slate-200 font-bold text-sm">الورش المختارة</span>
                                <span className="block text-slate-300 font-bold text-sm mt-0.5">الحد الأدنى {minRequired} ورش</span>
                            </div>
                            <span className="text-5xl font-black leading-none text-fuchsia-300">{selectedWorkshopIds.length}</span>
                        </div>
                        <div className="hidden lg:block">{perksBlock}</div>
                    </aside>

                    {/* Workshops list */}
                    <section className="flex-1 min-w-0 p-4 md:p-6">
                        {settings?.allowedWorkshops && settings.allowedWorkshops.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {settings.allowedWorkshops.map((workshop) => {
                                    if (exclusiveIds.has(Number(workshop.id))) {
                                        return (
                                            <div key={workshop.id} className="rounded-2xl border border-slate-700 bg-white/5 p-3">
                                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">حصري</span>
                                                <h4 className="mt-1 font-bold text-white">{workshop.title}</h4>
                                                <p className="mt-1 text-xs text-amber-200">{EXCLUSIVE_WORKSHOP_MESSAGE}</p>
                                            </div>
                                        );
                                    }
                                    const isSubscribed = currentUser?.subscriptions.some(sub => sub.workshopId === workshop.id && !sub.isExpired);
                                    const isSelected = selectedWorkshopIds.includes(workshop.id);

                                    return (
                                        <div
                                            key={workshop.id}
                                            onClick={() => !isSubscribed && toggleWorkshop(workshop.id)}
                                            className={`group p-3 rounded-2xl border-2 flex items-center gap-3 transition-all duration-300 ${isSubscribed
                                                ? 'bg-white/5 border-slate-800 opacity-70 cursor-not-allowed'
                                                : isSelected
                                                    ? 'border-fuchsia-400 bg-fuchsia-500/20 shadow-lg shadow-fuchsia-500/20 cursor-pointer'
                                                    : 'border-slate-700 hover:border-fuchsia-400/70 bg-white/5 hover:bg-white/10 cursor-pointer'
                                                } active:scale-[0.99]`}
                                        >
                                            <div className={`w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center transition-all duration-300 ${isSubscribed || isSelected
                                                ? 'bg-fuchsia-600 shadow-sm'
                                                : 'bg-transparent border-2 border-slate-500 text-slate-300 group-hover:border-fuchsia-400 group-hover:text-fuchsia-300'
                                                }`}>
                                                {isSubscribed || isSelected ? (
                                                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                ) : (
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                                                    </svg>
                                                )}
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${workshop.type === 'recorded' ? 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40' : 'bg-white/10 text-white border-fuchsia-400'}`}>
                                                        {workshop.type === 'recorded' ? 'مسجلة' : 'مباشرة'}
                                                    </span>
                                                    {isSubscribed && (
                                                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-fuchsia-600 text-white">
                                                            أنتِ مشتركة
                                                        </span>
                                                    )}
                                                </div>
                                                <h4 className="text-base font-bold text-white leading-snug">
                                                    {workshop.title}
                                                </h4>
                                            </div>

                                            <span className={`flex-shrink-0 text-xs font-black px-2.5 py-1.5 rounded-lg transition-colors duration-300 ${isSelected
                                                ? 'bg-fuchsia-500/30 text-fuchsia-100'
                                                : isSubscribed
                                                    ? 'bg-white/10 text-fuchsia-200'
                                                    : 'bg-white/10 text-slate-200 group-hover:bg-fuchsia-500/20 group-hover:text-fuchsia-100'
                                                }`}>
                                                {isSubscribed ? 'مشتركة' : isSelected ? 'تمت الإضافة' : 'أضيفي'}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="flex items-center justify-center min-h-[300px]">
                                <div className="max-w-md w-full text-center space-y-6 animate-pulse-slow">
                                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-fuchsia-500/20 mb-4 text-fuchsia-300">
                                        <SparklesIcon className="w-10 h-10 animate-pulse" />
                                    </div>
                                    <p className="text-slate-200 font-bold text-base leading-relaxed">
                                        قريبا تفعيل الباقة السنوية … خلك قريب..
                                    </p>
                                    <p className="text-slate-200 font-bold text-base leading-relaxed">
                                        كوني مستعدة لاختيار رحلتك نحو النسخة الأجمل منك.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Perks (mobile: after the list) */}
                        <div className="lg:hidden mt-6 pt-5 border-t border-white/10">{perksBlock}</div>
                    </section>
                </div>
            </div>

            {/* Footer: total + action */}
            <div className="flex-shrink-0 border-t border-white/10 bg-black/20 px-4 py-3 md:px-8 md:py-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <span className="block text-slate-300 font-bold text-sm leading-tight">إجمالي استثمار الباقة السنوية المخصصة</span>
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="text-2xl md:text-3xl font-black text-white leading-none">{totalPrice.toLocaleString()}</span>
                        <span className="text-sm font-black text-fuchsia-300">درهم إماراتي</span>
                    </div>
                    {!canProceed && (
                        <span className="block text-sm font-bold text-fuchsia-300 mt-1">تبقّى {remaining} للوصول إلى الحد الأدنى</span>
                    )}
                </div>
                <button
                    onClick={handleCheckout}
                    disabled={!canProceed || isProcessing}
                    className={`flex-shrink-0 bg-gradient-to-r from-purple-800 to-pink-600 text-white font-black py-3 px-5 md:px-10 rounded-xl text-sm md:text-base transition-all duration-300 transform shadow-lg shadow-purple-900/20 ${canProceed && !isProcessing
                        ? 'hover:from-purple-700 hover:to-pink-500 hover:scale-105 active:scale-95 cursor-pointer'
                        : 'opacity-50 cursor-not-allowed shadow-none'
                        }`}
                >
                    {isProcessing ? 'جاري التحميل...' : 'إهداء الباقة لنفسي'}
                </button>
            </div>

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fadeIn {
                    animation: fadeIn 0.6s;
                }
                .custom-html-content ul {
                    list-style: none;
                    padding: 0;
                    margin: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 0.625rem;
                }
                .custom-html-content li {
                    display: flex;
                    align-items: flex-start;
                    justify-content: flex-start;
                    gap: 0.5rem;
                    color: #f1f5f9 !important;
                    text-align: right;
                }
                .custom-html-content * {
                    color: #f1f5f9 !important;
                }
                .custom-html-content li::before {
                    content: "★";
                    color: #e879f9 !important;
                    font-size: 0.875rem;
                    flex-shrink: 0;
                }
                .custom-html-content strong {
                    color: #f0abfc;
                }
            `}</style>
        </div>
    );
};

export default AnnualPackageSelection;
