import React, { useState, useEffect, useRef } from 'react';
import { User, Subscription, Workshop } from '../types';
import { CloseIcon, PrintIcon } from './icons';
import { API_BASE_URL, API_ENDPOINTS } from '../constants';
import { saveFileWithPicker, isFileSystemAccessSupported } from '../utils/downloadUtils';

interface InvoiceModalProps {
    isOpen: boolean;
    onClose: () => void;
    user: User;
    subscription: Subscription;
    workshop?: Workshop;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ isOpen, onClose, user, subscription, workshop }) => {
    const [status, setStatus] = useState<'loading' | 'ready' | 'success' | 'error'>('loading');
    const [error, setError] = useState<string>('');
    const [blob, setBlob] = useState<Blob | null>(null);
    const hasFetched = useRef(false);

    useEffect(() => {
        if (isOpen && !hasFetched.current) {
            handleAutoDownload();
        }
        if (!isOpen) {
            hasFetched.current = false;
            setStatus('loading');
            setBlob(null);
        }
    }, [isOpen, subscription.id]);

    const handleAutoDownload = async () => {
        hasFetched.current = true;
        setStatus('loading');
        setError('');

        try {
            const token = localStorage.getItem('auth_token');
            if (!token) {
                setError('يرجى تسجيل الدخول أولاً');
                setStatus('error');
                return;
            }

            const rawId = String(subscription.id);
            const subscriptionId = rawId.startsWith('sub-') ? rawId.replace('sub-', '') : rawId;

            const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.PROFILE.INVOICE(subscriptionId)}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/pdf, application/json'
                }
            });

            const contentType = response.headers.get('content-type');

            if (response.ok) {
                if (contentType?.includes('application/json')) {
                    const data = await response.json();
                    if (data.key === 'failure') {
                        setError(data.msg || 'الفاتورة غير متاحة حالياً.');
                        setStatus('error');
                    } else {
                        setError('تنسيق الفاتورة غير صحيح.');
                        setStatus('error');
                    }
                } else {
                    const fetchedBlob = await response.blob();
                    setBlob(fetchedBlob);
                    setStatus('ready');

                }
            } else {
                if (contentType?.includes('application/json')) {
                    const data = await response.json();
                    setError(data.msg || 'الفاتورة غير متاحة حالياً.');
                } else {
                    setError('الفاتورة غير متاحة حالياً.');
                }
                setStatus('error');
            }
        } catch (err) {
            setError('الفاتورة غير متاحة حالياً.');
            setStatus('error');
        }
    };

    const handleManualDownload = async () => {
        if (!blob) {
            handleAutoDownload();
            return;
        }
        const rawId = String(subscription.id);
        const subscriptionId = rawId.startsWith('sub-') ? rawId.replace('sub-', '') : rawId;
        const success = await saveFileWithPicker(blob, `invoice-${subscriptionId}.pdf`);
        if (success) {
            setStatus('success');
            setTimeout(onClose, 1500);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="nawaya-modal-backdrop fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-[130] p-4 cursor-pointer" onClick={onClose}>

            <div role="dialog" aria-modal="true" aria-label="الفاتورة" className="nawaya-modal-panel bg-slate-900 text-black rounded-lg shadow-2xl w-full max-w-md border border-fuchsia-500/50 flex flex-col cursor-default pb-[env(safe-area-inset-bottom)]" onClick={(e) => e.stopPropagation()}>
                <header className="p-3 bg-slate-800 flex justify-between items-center flex-shrink-0 rounded-t-lg">
                    <h2 className="text-lg font-bold text-white">تحميل الفاتورة</h2>
                    <button onClick={onClose} className="p-2 rounded-full text-white hover:bg-white/10">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </header>

                <div className="bg-slate-100 relative min-h-[320px] rounded-b-lg overflow-hidden flex flex-col items-center justify-center p-6 text-center">
                    {status === 'loading' && (
                        <div>
                            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-fuchsia-500"></div>
                            <p className="mt-4 text-slate-700 font-bold">جاري تحميل الفاتورة...</p>
                        </div>
                    )}

                    {status === 'success' && (
                        <div>
                            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <p className="text-lg font-bold text-slate-800">تم حفظ الفاتورة بنجاح</p>
                        </div>
                    )}

                    {(status === 'ready' || status === 'error') && (
                        <div className="w-full">
                            <div className={`w-24 h-24 ${status === 'error' ? 'bg-red-100' : 'bg-fuchsia-100'} rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner`}>
                                <svg className={`w-12 h-12 ${status === 'error' ? 'text-red-600' : 'text-fuchsia-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold text-slate-800 mb-2">الفاتورة الضريبية</h3>
                            {error ? (
                                <p className="text-red-500 text-sm mb-6 font-medium">{error}</p>
                            ) : (
                                <div className="mb-8">
                                    <p className="text-slate-500 text-sm mb-2">تم تجهيز الفاتورة للتحميل. انقر أدناه للبدء.</p>
                                    {!isFileSystemAccessSupported() && (
                                        <p className="text-[10px] text-slate-400 italic font-medium px-4">
                                            ملاحظة: في متصفح سفاري أو الجوال، قد يتم حفظ الملف مباشرة في مجلد التنزيلات.
                                        </p>
                                    )}
                                </div>
                            )}
                            
                            <button 
                                onClick={handleManualDownload}
                                className="w-full bg-theme-gradient-btn text-white font-bold py-4 px-6 rounded-xl shadow-lg transform active:scale-95 transition-all flex items-center justify-center gap-3"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                                {status === 'error' ? 'إعادة المحاولة' : 'تحميل الفاتورة الآن'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
