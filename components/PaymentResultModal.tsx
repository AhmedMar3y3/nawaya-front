import './PaymentResultModal.css';
import { markJustPaid } from '../utils/newContent';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { API_BASE_URL } from '../constants';

type ResultState = 'loading' | 'success' | 'failed' | 'pending' | 'signin' | 'unavailable' | 'error';
export function readPaymentRedirect() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('subscription_id') || '';
    const status = params.get('status');
    if (!/^[0-9]+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0 || !['success', 'failed', 'pending'].includes(status || '')) return null;
    const debt = params.get('debt_payment_id') || '';
    return { id, debt: /^[0-9]+$/.test(debt) && Number.isSafeInteger(Number(debt)) && Number(debt) > 0 ? debt : null };
}

export function clearPaymentRedirect() {
    const url = new URL(window.location.href);
    ['status', 'subscription_id', 'debt_payment_id', 'message'].forEach(key => url.searchParams.delete(key));
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

const PaymentResultModal: React.FC<{ redirect: { id: string; debt: string | null }; authLoading: boolean; user: unknown; onClose: () => void; onLogin: () => void; onProfile: () => void }> = ({ redirect, authLoading, user, onClose, onLogin, onProfile }) => {
    const [state, setState] = useState<ResultState>('loading');
    const [message, setMessage] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [timedOut, setTimedOut] = useState(false);
    const [retryAt, setRetryAt] = useState(0);
    const [now, setNow] = useState(Date.now());
    const dialog = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.current?.focus();
        const keydown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') { event.preventDefault(); onClose(); }
            if (event.key !== 'Tab' || !dialog.current) return;
            const elements = Array.from(dialog.current.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')) as HTMLElement[];
            if (!elements.length) { event.preventDefault(); return; }
            const first = elements[0], last = elements[elements.length - 1];
            if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        };
        document.addEventListener('keydown', keydown);
        return () => { document.removeEventListener('keydown', keydown); document.body.style.overflow = overflow; previous?.focus(); };
    }, [onClose]);

    useEffect(() => {
        if (authLoading) { setState('loading'); return; }
        const token = localStorage.getItem('auth_token');
        if (!token) { setState('signin'); return; }
        const controller = new AbortController();
        let timer: number | undefined;
        const started = Date.now();
        setState('loading'); setTimedOut(false); setRetryAt(0);
        const lookup = async () => {
            try {
                const query = redirect.debt ? `?debt_payment_id=${encodeURIComponent(redirect.debt)}` : '';
                const response = await fetch(`${API_BASE_URL}/api/subscriptions/${redirect.id}/payment-result${query}`, { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` }, signal: controller.signal });
                if (response.status === 401) { setState('signin'); return; }
                if (response.status === 404 || response.status === 400 || response.status === 422 || response.status === 403) { setState('unavailable'); return; }
                if (!response.ok) {
                    const header = response.headers.get('Retry-After');
                    if (header) { const seconds = Number(header); const date = Number.isFinite(seconds) ? Date.now() + seconds * 1000 : Date.parse(header); if (Number.isFinite(date)) { setRetryAt(date); setNow(Date.now()); } }
                    setState('error'); return;
                }
                const body = await response.json();
                if (body.key !== 'success' || !['success', 'failed', 'pending'].includes(body.data?.status) || typeof body.data?.message !== 'string') { setState('unavailable'); return; }
                setMessage(body.data.message); setState(body.data.status);
                if (body.data.status === 'success') markJustPaid(); // محتوى اشتراكها الجديد يُعدّ «جديدًا» حتى لو كان أول اشتراك
                if (body.data.status === 'pending') {
                    const remaining = 30000 - (Date.now() - started);
                    if (remaining > 0) timer = window.setTimeout(lookup, Math.min(3000, remaining));
                    else setTimedOut(true);
                }
            } catch (error) { if (!controller.signal.aborted) setState('error'); }
        };
        lookup();
        return () => { controller.abort(); window.clearTimeout(timer); };
    }, [redirect.id, redirect.debt, authLoading, user, attempt]);

    useEffect(() => {
        if (retryAt <= now) return;
        const timer = window.setTimeout(() => setNow(Date.now()), Math.min(1000, retryAt - now));
        return () => window.clearTimeout(timer);
    }, [retryAt, now]);

    const title = { loading: 'جارٍ التحقق من حالة الدفع', success: 'تم الدفع بنجاح', failed: 'لم يتم الدفع', pending: 'الدفع قيد المعالجة', signin: 'سجّل الدخول لعرض نتيجة الدفع', unavailable: 'لم نتمكن من العثور على نتيجة الدفع', error: 'تعذّر التحقق من حالة الدفع الآن' }[state];
    return createPortal(<div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] p-3 sm:p-4" onClick={onClose}>
        <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="payment-result-title" dir="rtl" onClick={event => event.stopPropagation()} className="payment-result-dialog">
            <header className="payment-result-header"><h2 id="payment-result-title" className="payment-result-heading">نتيجة الدفع</h2><button onClick={onClose} aria-label="إغلاق النافذة" className="text-white p-2 rounded-full hover:bg-white/10 text-2xl">×</button></header>
            <div className="payment-result-body" aria-live="polite">
                <div aria-hidden="true" className={`payment-result-icon payment-result-icon--${state}`}>
                    {state === 'loading' ? <span className="h-8 w-8 rounded-full border-4 border-white/30 border-t-white motion-safe:animate-spin" /> :
                        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                            {state === 'success' ? <path d="m10 25 9 9 19-20" /> :
                                state === 'failed' ? <path d="m14 14 20 20m0-20L14 34" /> :
                                state === 'pending' ? <path d="M24 12v13l10 7" /> : <path d="M24 12v15m0 8h.01" />}
                        </svg>}
                </div>
                <h3 className="payment-result-title">{title}</h3>
                {['success', 'failed', 'pending'].includes(state) && message && <p className="payment-result-message">{message}</p>}
                {state === 'signin' && <button onClick={onLogin} className="payment-result-action">تسجيل الدخول</button>}
                {(state === 'success' || state === 'failed' || state === 'unavailable') && <button onClick={onProfile} className="payment-result-action">عرض اشتراكي</button>}
                {(state === 'error' || state === 'pending') && <button disabled={retryAt > now || (state === 'pending' && !timedOut)} onClick={() => setAttempt(value => value + 1)} className="payment-result-action disabled:opacity-50">تحقّق مرة أخرى{retryAt > now ? ` (${Math.ceil((retryAt - now) / 1000)})` : ''}</button>}
            </div>
        </div>
    </div>, document.body);
};
export default PaymentResultModal;
