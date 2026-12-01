import React, { useEffect, useState } from 'react';

type PaymentState = 'success' | 'failed' | 'unknown';

const SUCCESS_VALUES = ['success', 'successful', 'paid', 'captured', 'approved', 'authorized', 'true', '1'];
const FAILED_VALUES = ['failed', 'failure', 'declined', 'cancelled', 'canceled', 'abandoned', 'void', 'voided', 'restricted', 'timedout', 'timeout', 'error', 'false', '0'];

const REASON_MESSAGES: Record<string, string> = {
    insufficient_funds: 'الرصيد غير كافٍ في البطاقة.',
    card_expired: 'البطاقة منتهية الصلاحية.',
    invalid_card: 'بيانات البطاقة غير صحيحة.',
    authentication_failed: 'لم ينجح التحقق من البطاقة (رمز التحقق).',
    not_permitted: 'البنك لا يسمح بهذه العملية على هذه البطاقة.',
};

const readState = (params: URLSearchParams): PaymentState => {
    const raw = (params.get('status') || params.get('payment_status') || params.get('result') || '').trim().toLowerCase();
    if (SUCCESS_VALUES.includes(raw)) return 'success';
    if (FAILED_VALUES.includes(raw)) return 'failed';
    return 'unknown';
};

const PaymentResultPage: React.FC = () => {
    const params = new URLSearchParams(window.location.search);
    const state = readState(params);
    const reasonKey = (params.get('reason') || '').trim().toLowerCase();
    const reasonText = REASON_MESSAGES[reasonKey] || '';
    const [seconds, setSeconds] = useState(4);

    useEffect(() => {
        if (state !== 'success') return;
        const timer = setInterval(() => setSeconds(s => s - 1), 1000);
        return () => clearInterval(timer);
    }, [state]);

    useEffect(() => {
        if (state === 'success' && seconds <= 0) window.location.replace('/?open=profile');
    }, [state, seconds]);

    const goHome = () => window.location.replace('/');

    const isSuccess = state === 'success';
    const isFailed = state === 'failed';

    const title = isSuccess ? 'تمت العملية، وتم تفعيل اشتراككِ'
        : isFailed ? 'لم تتم عملية الدفع'
        : 'لم نتمكن من تأكيد حالة الدفع';

    return (
        <div dir="rtl" className="min-h-screen flex items-center justify-center px-4 py-10 bg-gradient-to-b from-fuchsia-50 to-white" style={{ fontFamily: "'Cairo', sans-serif" }}>
            <div className="w-full max-w-md rounded-2xl border border-fuchsia-200 bg-white px-6 py-9 text-center shadow-sm">
                <div className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${isFailed ? 'bg-pink-100' : 'bg-fuchsia-100'}`}>
                    {isSuccess ? (
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#86198f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    ) : (
                        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={isFailed ? '#9d174d' : '#86198f'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /><path d="M4 4l16 16" /></svg>
                    )}
                </div>

                <h1 className="mb-2 text-xl font-bold text-purple-950">{title}</h1>

                {isSuccess && (
                    <p className="text-sm text-fuchsia-700">جارٍ تحويلكِ إلى ورشاتي…</p>
                )}

                {isFailed && (
                    <>
                        <p className="mb-3 text-sm leading-7 text-purple-900">لم يُخصم أي مبلغ من حسابكِ.</p>
                        {reasonText && <p className="mb-3 text-sm font-semibold text-pink-700">{reasonText}</p>}
                        <div className="mb-6 rounded-lg bg-fuchsia-50 px-4 py-3 text-right text-[13px] leading-7 text-fuchsia-800">
                            جرّبي بطاقة أخرى، أو تأكدي من تفعيل الدفع عبر الإنترنت لدى بنككِ، أو أعيدي المحاولة من متصفح Safari أو Chrome.
                        </div>
                        <button onClick={goHome} className="w-full rounded-lg bg-gradient-to-r from-purple-800 to-pink-600 py-3 text-sm font-bold text-white">إعادة المحاولة</button>
                    </>
                )}

                {state === 'unknown' && (
                    <>
                        <p className="mb-6 text-sm leading-7 text-purple-900">إن كان قد وصلكِ إيميل تأكيد وفاتورة من Tap فاشتراككِ مفعّل. وإن لم يصلكِ، تواصلي معنا وسنراجع العملية.</p>
                        <button onClick={goHome} className="w-full rounded-lg bg-gradient-to-r from-purple-800 to-pink-600 py-3 text-sm font-bold text-white">العودة إلى الموقع</button>
                    </>
                )}
            </div>
        </div>
    );
};

export default PaymentResultPage;
