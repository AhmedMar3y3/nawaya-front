import React, { useState } from 'react';
import { CloseIcon, StarIcon, GiftIcon, SparklesIcon } from './icons';
import { useUser } from '../context/UserContext';

interface AnnualPackageSelectionProps {
    onClose: () => void;
    onRequestLogin: (selectedIds: number[]) => void;
    onOpenPayment: (url?: string) => void;
    onShowToast?: (message: string, type: 'success' | 'warning' | 'error') => void;
    initialSelectedIds?: number[];
}

const AnnualPackageSelection: React.FC<AnnualPackageSelectionProps> = ({ onClose, onRequestLogin, onOpenPayment, onShowToast, initialSelectedIds = [] }) => {
    const { drhopeData, currentUser } = useUser();
    const settings = drhopeData.annualPackageSettings;
    const { createYearlySubscription } = useUser();
    const [selectedWorkshopIds, setSelectedWorkshopIds] = useState<number[]>(initialSelectedIds);
    const [isProcessing, setIsProcessing] = useState(false);
    const [hasAutoCheckedOut, setHasAutoCheckedOut] = useState(false);

    const toggleWorkshop = (id: number) => {
        const isSubscribed = currentUser?.subscriptions.some(sub => sub.workshopId === id && !sub.isExpired);
        if (isSubscribed) return;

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
            }
        } catch (error) {
            onOpenPayment('CLOSE');
            console.error('Checkout error:', error);
            if (onShowToast) onShowToast('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.', 'error');
            else alert('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
        } finally {
            setIsProcessing(false);
        }
    }, [canProceed, isProcessing, currentUser, onRequestLogin, selectedWorkshopIds, onOpenPayment, createYearlySubscription, onShowToast]);

    // Auto-checkout if we have initial selected IDs and user is logged in
    React.useEffect(() => {
        if (initialSelectedIds.length >= minRequired && currentUser && !hasAutoCheckedOut) {
            setHasAutoCheckedOut(true);
            handleCheckout();
        }
    }, [initialSelectedIds, currentUser, minRequired, hasAutoCheckedOut, handleCheckout]);

    return (
        <div className="flex flex-col p-2 md:p-4 pt-2 md:pt-0 animate-fadeIn" dir="rtl">
            {/* Main Selection Container */}
            <div className="max-w-6xl mx-auto w-full bg-white rounded-[2.5rem] shadow-xl overflow-hidden flex flex-col border-2 border-fuchsia-100/80 relative">

                {/* Header */}
                <div className="p-2.5 md:py-3.5 md:px-10 flex items-center justify-between border-b border-slate-50 bg-white/80 backdrop-blur-sm sticky top-0 z-20">
                    {/* Title and Gift Icon Group (Right in RTL) */}
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shadow-md transform rotate-6 bg-[var(--color-text-accent)]">
                            <GiftIcon className="w-5 h-5 text-white" />
                        </div>
                        <div className="text-right px-3">
                            <h2 className="text-lg md:text-xl font-black text-slate-900 leading-tight">
                                صممي باقة DR HOPE السنوية
                            </h2>
                            <p className="font-bold text-[10px] md:text-xs text-[var(--color-text-accent)]">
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
                            <span className="text-slate-400 font-bold text-xs md:text-sm mb-1">الورش المختارة</span>
                            <span className="text-5xl font-black mb-1 leading-none text-[var(--color-text-accent)]">{selectedWorkshopIds.length}</span>
                            <span className="text-slate-400 font-bold text-[11px] md:text-xs">من أصل {minRequired} كحد أدنى</span>
                        </div>

                        {/* Membership Perks Section */}
                        <div className="space-y-4">
                            <div className="flex items-center gap-2">
                                <div className="w-0.5 h-4 rounded-full bg-[var(--color-text-accent)]"></div>
                                <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">مميزات العضوية</h3>
                            </div>

                            {settings?.description && (
                                <div
                                    className="text-right text-black font-bold text-xs md:text-sm leading-relaxed custom-html-content"
                                    dangerouslySetInnerHTML={{ __html: settings.description }}
                                />
                            )}
                        </div>

                        {/* Price Info */}
                        <div className="mt-auto pt-4 text-center border-t border-slate-100 flex flex-col gap-2">
                            {/* <div>
                                <span className="block text-slate-500 font-black text-xs md:text-sm mb-1 leading-none">سعر الورشة الواحدة</span>
                                <div className="flex items-baseline justify-center gap-1">
                                    <span className="text-xl font-black text-slate-900 leading-none">{(settings?.pricePerWorkshop || 1100).toLocaleString()}</span>
                                    <span className="text-xs md:text-sm font-black uppercase text-[var(--color-text-accent)]">درهم</span>
                                </div>
                            </div> */}
                            <div>
                                <span className="block text-slate-500 font-black text-xs mb-1.5 leading-none">اجمالى استثمار الباقة السنوية المخصصة
                                </span>
                                <div className="flex items-baseline justify-center gap-1.5 flex-wrap">
                                    <span className="text-4xl font-black text-slate-900 leading-none">{totalPrice.toLocaleString()}</span>
                                    <span className="text-sm font-black leading-none uppercase text-[var(--color-text-accent)]">درهم إماراتي</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Workshops Selection Area (Left/Middle in RTL) */}
                    <div className="flex-grow p-4 md:p-8 overflow-y-auto bg-slate-50/30">
                        {settings?.allowedWorkshops && settings.allowedWorkshops.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {settings.allowedWorkshops.map((workshop) => {
                                    const isSubscribed = currentUser?.subscriptions.some(sub => sub.workshopId === workshop.id && !sub.isExpired);
                                    const isSelected = selectedWorkshopIds.includes(workshop.id);

                                    return (
                                        <div
                                            key={workshop.id}
                                            onClick={() => !isSubscribed && toggleWorkshop(workshop.id)}
                                            className={`group py-2 px-4 rounded-[1.5rem] border-2 cursor-pointer flex flex-col gap-1.5 relative transition-all duration-500 transform ${isSubscribed
                                                ? 'bg-slate-50 border-emerald-100 opacity-80'
                                                : isSelected
                                                    ? 'bg-white border-[var(--color-text-accent)] shadow-[0_0_30px_rgba(219,39,119,0.5)] -translate-y-2 scale-[1.01]'
                                                    : 'bg-white border-slate-100 hover:border-fuchsia-400 hover:shadow-xl hover:-translate-y-1 hover:scale-[1.005]'
                                                } ${isSubscribed ? 'cursor-not-allowed' : 'cursor-pointer'} active:scale-[0.99] active:shadow-inner overflow-hidden`}
                                        >
                                            <style>{`
                                                @keyframes shine {
                                                    0% { left: -100%; }
                                                    100% { left: 200%; }
                                                }
                                                .shine-effect {
                                                    display: none;
                                                }
                                                .group:hover .shine-effect {
                                                    display: block;
                                                    animation: shine 2s infinite linear;
                                                }
                                            `}</style>

                                            {/* Shine Animation */}
                                            <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
                                                <div className="absolute top-0 w-32 h-full bg-gradient-to-r from-transparent via-fuchsia-100/30 to-transparent skew-x-[-30deg] shine-effect blur-md"></div>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <div className="flex gap-1.5">
                                                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${workshop.type === 'recorded' ? 'bg-fuchsia-50 text-fuchsia-600' : 'bg-blue-50 text-blue-600'}`}>
                                                        {workshop.type === 'recorded' ? 'مسجلة' : 'مباشرة'}
                                                    </span>
                                                    {isSubscribed && (
                                                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                                                            أنت مشترك
                                                        </span>
                                                    )}
                                                </div>

                                                <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${isSubscribed
                                                    ? 'bg-emerald-500 shadow-sm'
                                                    : isSelected
                                                        ? 'bg-[var(--color-text-accent)] shadow-sm'
                                                        : 'bg-slate-50 border border-slate-200 text-slate-400 group-hover:border-[var(--color-text-accent)] group-hover:text-[var(--color-text-accent)]'
                                                    }`}>
                                                    {isSubscribed ? (
                                                        <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                        </svg>
                                                    ) : isSelected ? (
                                                        <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                        </svg>
                                                    ) : (
                                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                                                        </svg>
                                                    )}
                                                </div>
                                            </div>

                                            <h4 className="text-sm md:text-base font-bold text-slate-800 leading-tight min-h-[28px] text-center w-full">
                                                {workshop.title}
                                            </h4>

                                            <div className={`mt-1 py-1 px-3 rounded-lg text-center text-[10px] font-black transition-all duration-300 ${isSelected
                                                ? 'bg-fuchsia-50 text-[var(--color-text-accent)]'
                                                : isSubscribed
                                                    ? 'bg-emerald-50 text-emerald-600'
                                                    : 'bg-slate-50 text-slate-400 group-hover:bg-fuchsia-50/50 group-hover:text-[var(--color-text-accent)]'
                                                }`}>
                                                {isSubscribed ? 'تم الاشتراك بنجاح' : isSelected ? 'تمت الإضافة للباقة' : 'أضيفي للحقيبة'}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="flex items-center justify-center min-h-[400px]">
                                <div className="max-w-md w-full text-center space-y-6 animate-pulse-slow">
                                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-fuchsia-50 mb-4 text-[var(--color-text-accent)]">
                                        <SparklesIcon className="w-10 h-10 animate-pulse" />
                                    </div>
                                    <p className="text-slate-500 font-bold text-sm md:text-base leading-relaxed">
                                        قريبا تفعيل الباقة السنوية … خلك قريب..
                                    </p>
                                    <p className="text-slate-500 font-bold text-sm md:text-base leading-relaxed">
                                        كوني مستعدة لاختيار رحلتك نحو النسخة الأجمل منك.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer / Action */}
                <div className="py-2.5 px-5 md:py-3.5 md:px-10 bg-slate-50/50 border-t border-slate-50 flex justify-end">
                    <button
                        onClick={handleCheckout}
                        disabled={!canProceed || isProcessing}
                        className={`bg-gradient-to-r from-[var(--color-btn-from)] to-[var(--color-btn-to)] text-white font-black py-2.5 px-8 md:py-3 md:px-10 rounded-xl text-sm md:text-base transition-all duration-300 transform shadow-lg shadow-purple-900/20 ${canProceed && !isProcessing
                            ? 'hover:opacity-90 hover:scale-105 active:scale-95 cursor-pointer'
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
                        animation: fadeIn 1s;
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
                        align-items: center;
                        justify-content: flex-start;
                        gap: 0.5rem;
                        color: black !important;
                        text-align: right;
                    }
                    .custom-html-content * {
                        color: black !important;
                    }
                    .custom-html-content li::before {
                        content: "★";
                        color: var(--color-text-accent) !important;
                        font-size: 0.875rem;
                        flex-shrink: 0;
                    }
                    .custom-html-content strong {
                        color: var(--color-text-accent);
                    }
                `}</style>
            </div>
        </div>
    );
};

export default AnnualPackageSelection;
