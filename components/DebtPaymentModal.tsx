import { markPaymentRedirect } from '../utils';
import React, { useState, useEffect } from 'react';
import { CloseIcon, CreditCardIcon, LockClosedIcon, BanknotesIcon, VisaIcon, MastercardIcon, ArrowRightIcon } from './icons';
import { API_BASE_URL } from '../constants';
import { Workshop, Subscription } from '../types';

interface DebtPaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    subscription: Subscription;
    workshop: Workshop;
    showToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
    onPaymentSuccess: () => void;
}

type PaymentMethod = 'CARD' | 'BANK_TRANSFER';

const DebtPaymentModal: React.FC<DebtPaymentModalProps> = ({
    isOpen, onClose, subscription, workshop, showToast, onPaymentSuccess
}) => {
    const [settings, setSettings] = useState<any>(null);
    const [isLoadingSettings, setIsLoadingSettings] = useState(false);
    const [isPaying, setIsPaying] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);

    const amount = Number(subscription.debt) || 0;

    useEffect(() => {
        if (!isOpen) {
            setIsSuccess(false);
            setIsPaying(false);
            return;
        }
        let isMounted = true;
        const fetchSettings = async () => {
            setIsLoadingSettings(true);
            try {
                const response = await fetch(`${API_BASE_URL}/api/home/settings`);
                const json = await response.json();
                const data = json.data || json;
                if (isMounted && data) {
                    setSettings(data);
                    if (data.is_online_payment_enabled) setSelectedMethod('CARD');
                    else if (data.is_bank_transfer_enabled) setSelectedMethod('BANK_TRANSFER');
                }
            } catch {
                if (isMounted) showToast('حدث خطأ في جلب إعدادات الدفع', 'error');
            } finally {
                if (isMounted) setIsLoadingSettings(false);
            }
        };
        fetchSettings();
        return () => { isMounted = false; };
    }, [isOpen]);

    const handlePaymentClick = async (forceMethod?: PaymentMethod) => {
        const method = forceMethod ?? selectedMethod;
        if (!method) { showToast('الرجاء اختيار طريقة الدفع', 'warning'); return; }
        const token = localStorage.getItem('auth_token');
        if (!token) { showToast('يجب تسجيل الدخول أولاً', 'error'); return; }

        // Open loading tab IMMEDIATELY on user click (before async) — same pattern as workshop payments
        let paymentWindow: Window | null = null;
        if (method === 'CARD') {
            showToast('جاري تجهيز بوابة الدفع...', 'success');
            paymentWindow = window.open('', '_blank');
            if (paymentWindow) {
                paymentWindow.document.write(`
                    <html>
                        <head>
                            <title>جاري التحويل...</title>
                            <meta charset="UTF-8">
                            <meta name="viewport" content="width=device-width, initial-scale=1.0">
                            <style>
                                body { font-family: sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f8fafc; color: #334155; text-align: center; padding: 20px; }
                                .loader { width: 48px; height: 48px; border: 5px solid #e2e8f0; border-bottom-color: #d946ef; border-radius: 50%; display: inline-block; box-sizing: border-box; animation: rotation 1s linear infinite; margin-bottom: 20px; }
                                @keyframes rotation { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                                h2 { margin: 0 0 10px; color: #4a1d64; font-size: 20px; }
                                p { font-size: 14px; margin: 0; opacity: 0.8; line-height: 1.5; }
                            </style>
                        </head>
                        <body>
                            <span class="loader"></span>
                            <h2>جاري تحويلك لبوابة الدفع الإلكتروني</h2>
                            <p>يرجى الانتظار ولا تغلق هذه الصفحة، سيتم توجيهك الآن لإتمام العملية بأمان...</p>
                        </body>
                    </html>
                `);
            }
        }

        setIsPaying(true);
        try {
            const rawSubId = String(subscription.id).replace('sub-', '');
            const paymentType = method === 'CARD' ? 'online' : 'bank_transfer';

            const response = await fetch(`${API_BASE_URL}/api/profile/subscription/pay-debt`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ subscription_id: rawSubId, payment_type: paymentType })
            });
            const data = await response.json();

            if (response.ok && data.key === 'success') {
                if (method === 'CARD' && data.data?.invoice_url) {
                    // Redirect the loading tab to the real invoice URL
                    if (paymentWindow && !paymentWindow.closed) {
                        try {
                            paymentWindow.location.href = data.data.invoice_url;
                        } catch {
                            markPaymentRedirect();
                            window.location.href = data.data.invoice_url;
                        }
                    } else {
                        markPaymentRedirect();
                        window.location.href = data.data.invoice_url;
                    }
                    return;
                } else {
                    // Bank transfer success
                    setIsSuccess(true);
                    onPaymentSuccess();
                }
            } else {
                // Close the loading tab on error
                if (paymentWindow && !paymentWindow.closed) paymentWindow.close();
                showToast(data.msg || 'حدث خطأ في معالجة الدفع', 'error');
            }
        } catch {
            if (paymentWindow && !paymentWindow.closed) paymentWindow.close();
            showToast('حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى', 'error');
        } finally {
            setIsPaying(false);
        }
    };

    const methodButtonClass = (method: PaymentMethod) =>
        `flex-1 py-4 px-2 text-sm font-bold rounded-xl transition-all border flex items-center justify-center gap-x-2 relative overflow-hidden group ${selectedMethod === method
            ? 'bg-gradient-to-r from-purple-800 to-pink-600 border-pink-400 text-white shadow-lg shadow-purple-500/20'
            : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:border-white/20'
        }`;

    const bankAccount = settings?.bank_account_details;
    const cardEnabled = settings?.is_online_payment_enabled;
    const bankEnabled = settings?.is_bank_transfer_enabled;

    const SuccessView = () => (
        <div className="p-8 text-center space-y-6 animate-fade-in">
            <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-emerald-500/50">
                <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-emerald-500/40">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" />
                    </svg>
                </div>
            </div>
            <div className="space-y-2">
                <h3 className="text-2xl font-black text-white">تم استلام طلبك!</h3>
                <p className="text-slate-300">
                    {selectedMethod === 'BANK_TRANSFER'
                        ? 'يرجى إكمال عملية التحويل البنكي وإرسال الإيصال عبر الواتساب.'
                        : 'تمت عملية الدفع بنجاح.'}
                </p>
            </div>
            {selectedMethod === 'BANK_TRANSFER' && bankAccount && (
                <div className="bg-white/5 p-5 rounded-2xl border border-emerald-500/30 space-y-3 text-right text-sm">
                    <p className="text-emerald-400 font-bold text-center mb-2">بيانات التحويل البنكي</p>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">اسم البنك</span>
                        <span className="font-bold text-white">{bankAccount.bank_name}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                        <span className="text-slate-400">رقم IBAN</span>
                        <span dir="ltr" className="font-mono text-emerald-300 select-all">{bankAccount.IBAN_number}</span>
                    </div>
                </div>
            )}
            <button onClick={onClose} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-emerald-900/40">
                إغلاق
            </button>
        </div>
    );

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center z-[70] p-4 cursor-pointer" onClick={onClose} dir="rtl">
            <div
                className="bg-gradient-to-br from-[#2e0235] via-[#3b0764] to-[#4c1d95] text-slate-200 rounded-2xl shadow-2xl w-full max-w-lg border border-fuchsia-500/30 flex flex-col max-h-[85dvh] sm:max-h-[90vh] animate-fade-in-up cursor-default pb-[env(safe-area-inset-bottom)]"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header — identical to PaymentModal */}
                <header className="p-5 flex justify-between items-center border-b border-fuchsia-500/20 flex-shrink-0 bg-black/20">
                    <h2 className="text-xl font-bold flex items-center gap-x-2 text-white">
                        <span>إتمام عملية الدفع</span>
                    </h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 transition-colors">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </header>

                {/* Scrollable body */}
                <div className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar">
                    {isSuccess ? <SuccessView /> : (
                        <>
                            {/* Order summary — same card as PaymentModal */}
                            <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                                <h3 className="text-xs font-bold text-pink-300 uppercase tracking-wider mb-2">ملخص الطلب</h3>
                                <p className="font-bold text-lg text-white">{workshop.title}</p>
                                {workshop.location && (
                                    <p className="text-sm text-slate-300 mt-1">الباقة: <span className="text-white">{workshop.location}</span></p>
                                )}
                                <div className="text-center mt-6 pt-4 border-t border-white/10">
                                    <p className="text-xs text-slate-400 font-medium">المبلغ الإجمالي للدفع</p>
                                    <div className="flex items-center justify-center gap-2 mt-1">
                                        <span className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-yellow-400">
                                            {amount.toFixed(2)}
                                        </span>
                                        <span className="text-sm font-bold text-yellow-500 mt-2">{workshop?.currency || 'درهم'}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Payment method selector */}
                            {isLoadingSettings ? (
                                <div className="flex justify-center py-4">
                                    <div className="w-7 h-7 border-2 border-fuchsia-500/30 border-t-fuchsia-400 rounded-full animate-spin" />
                                </div>
                            ) : settings ? (
                                <>
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-300 mb-3 px-1">اختر طريقة الدفع</h3>
                                        <div className="flex gap-4">
                                            {cardEnabled && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedMethod('CARD');
                                                        // Trigger payment immediately on card button click
                                                        setTimeout(() => handlePaymentClick('CARD'), 0);
                                                    }}
                                                    className={methodButtonClass('CARD')}
                                                    disabled={isPaying}
                                                >
                                                    <CreditCardIcon className="w-6 h-6" />
                                                    <span>بطاقة بنكية</span>
                                                </button>
                                            )}
                                            {bankEnabled && (
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedMethod('BANK_TRANSFER')}
                                                    className={methodButtonClass('BANK_TRANSFER')}
                                                    disabled={isPaying}
                                                >
                                                    <BanknotesIcon className="w-6 h-6" />
                                                    <span>تحويل بنكي</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Card payment info */}
                                    {selectedMethod === 'CARD' && (
                                        <div className="bg-black/20 p-8 rounded-2xl border border-fuchsia-500/20 text-center space-y-4">
                                            <div className="w-16 h-16 bg-fuchsia-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                                                <LockClosedIcon className="w-8 h-8 text-fuchsia-400" />
                                            </div>
                                            <h3 className="font-bold text-white text-lg">بوابة دفع آمنة</h3>
                                            <p className="text-slate-300 text-sm leading-relaxed">
                                                سيتم تحويلك الآن إلى بوابة الدفع الخارجية لإتمام العملية بأمان.
                                            </p>
                                            <div className="flex items-center justify-center gap-4 pt-2 opacity-70">
                                                <VisaIcon className="w-10" />
                                                <MastercardIcon className="w-10" />
                                            </div>
                                        </div>
                                    )}

                                    {/* Bank transfer details */}
                                    {selectedMethod === 'BANK_TRANSFER' && bankAccount && (
                                        <div className="space-y-4 text-center">
                                            <h3 className="font-bold text-pink-300 text-sm">تفاصيل الحساب البنكي للتحويل</h3>
                                            <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-3 text-right text-sm">
                                                {[
                                                    { label: 'اسم صاحب الحساب', value: bankAccount.account_name },
                                                    { label: 'اسم البنك', value: bankAccount.bank_name },
                                                    { label: 'رقم IBAN', value: bankAccount.IBAN_number, mono: true, color: 'text-pink-300' },
                                                    { label: 'رقم الحساب', value: bankAccount.account_number, mono: true },
                                                    { label: 'سويفت', value: bankAccount.swift, mono: true },
                                                ].map(({ label, value, mono, color }) => (
                                                    <div key={label} className="flex justify-between border-b border-white/5 pb-2 last:border-0 last:pb-0">
                                                        <span className="text-slate-400">{label}</span>
                                                        <span dir="ltr" className={`font-bold select-all ${mono ? 'font-mono' : ''} ${color || 'text-white'}`}>{value}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="bg-amber-500/10 p-3 rounded-lg border border-amber-500/30 flex items-start gap-2 text-right">
                                                <span className="text-amber-400 text-lg">⚠️</span>
                                                <p className="text-xs font-bold text-amber-200/80 leading-relaxed">
                                                    ملاحظة هامة: بعد التحويل، يرجى إرسال صورة من إثبات التحويل إلى رقم الواتساب لإتمام العملية.
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="bg-red-500/10 p-4 rounded-lg border border-red-500/30 text-center">
                                    <p className="font-bold text-red-300">طرق الدفع غير متاحة مؤقتاً.</p>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer — identical button to PaymentModal */}
                {!isSuccess && (
                    <footer className="p-6 pt-2 flex-shrink-0 bg-black/20">
                        <button
                            type="button"
                            onClick={() => handlePaymentClick()}
                            disabled={isPaying || !selectedMethod || isLoadingSettings}
                            className="w-full flex items-center justify-center gap-x-3 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold py-4 px-8 rounded-xl transition-all duration-300 transform hover:scale-[1.02] shadow-lg shadow-purple-900/40 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none border border-white/10"
                        >
                            {isPaying ? (
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white" />
                            ) : selectedMethod === 'CARD' ? (
                                <>
                                    <LockClosedIcon className="w-5 h-5" />
                                    <span>دفع آمن {amount.toFixed(2)} {workshop?.currency || 'درهم'}</span>
                                </>
                            ) : selectedMethod === 'BANK_TRANSFER' ? (
                                <span>لقد قمت بالتحويل، إرسال الإيصال</span>
                            ) : (
                                <span>تأكيد الدفع</span>
                            )}
                        </button>
                        {selectedMethod === 'CARD' && (
                            <div className="flex justify-center items-center gap-2 mt-3 opacity-60">
                                <LockClosedIcon className="w-3 h-3 text-slate-400" />
                                <p className="text-[10px] text-slate-400">جميع المعاملات مشفرة ومحمية بتقنية SSL</p>
                            </div>
                        )}
                    </footer>
                )}
            </div>
        </div>
    );
};

export default DebtPaymentModal;
