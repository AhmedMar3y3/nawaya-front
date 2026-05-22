import React, { useState, useEffect, useRef } from 'react';
import { NoteResource } from '../types';
import { CloseIcon } from './icons';
import { API_BASE_URL, API_ENDPOINTS } from '../constants';
import { saveFileWithPicker, isFileSystemAccessSupported } from '../utils/downloadUtils';

interface NoteDownloadModalProps {
    isOpen: boolean;
    onClose: () => void;
    note: NoteResource;
    fileHandle?: any;
}

export const NoteDownloadModal: React.FC<NoteDownloadModalProps> = ({ isOpen, onClose, note, fileHandle }) => {
    const [status, setStatus] = useState<'loading' | 'ready' | 'success' | 'error'>('loading');
    const [error, setError] = useState<string>('');
    const [blob, setBlob] = useState<Blob | null>(null);
    const [fileName, setFileName] = useState<string>('');
    const hasFetched = useRef(false);

    useEffect(() => {
        const fetchNote = async () => {
            if (!isOpen || hasFetched.current) return;
            hasFetched.current = true;

            setStatus('loading');
            setError('');

            try {
                const token = localStorage.getItem('auth_token');
                
                // Construct the download URL
                let downloadUrl = note.value;
                const rawId = String(note.subId || '');
                const subId = rawId.startsWith('sub-') ? rawId.replace('sub-', '') : rawId;

                // Priority 1: Proxy download via API (Supports Token and avoids CORS issues for local files)
                if (note.id && subId) {
                    downloadUrl = `${API_BASE_URL}${API_ENDPOINTS.PROFILE.DOWNLOAD_FILE(subId, note.id)}`;
                } else if (downloadUrl && !downloadUrl.startsWith('http') && !downloadUrl.startsWith('data:')) {
                    const leadSlash = downloadUrl.startsWith('/') ? '' : '/';
                    downloadUrl = `${API_BASE_URL}${leadSlash}${downloadUrl}`;
                }

                const isApiUrl = downloadUrl.toLowerCase().includes('/api/') || downloadUrl.toLowerCase().includes('api.');
                
                // Sync headers with InvoiceModal for consistency
                const headers: Record<string, string> = {
                    'Accept': 'application/pdf, application/octet-stream, */*'
                };
                if (token && isApiUrl) {
                    headers['Authorization'] = `Bearer ${token}`;
                }

                try {
                    const response = await fetch(downloadUrl, { headers });

                    if (response.ok) {
                        const fetchedBlob = await response.blob();
                        
                        const contentDisposition = response.headers.get('content-disposition');
                        let name = note.name || 'document';
                        if (contentDisposition) {
                            const match = contentDisposition.match(/filename=\"?([^\";]+)\"?/i);
                            if (match && match[1]) name = match[1];
                        }
                        if (!name.toLowerCase().includes('.') && fetchedBlob.type) {
                            const ext = fetchedBlob.type.split(';')[0].split('/')[1];
                            if (ext && ext !== 'octet-stream') name += `.${ext}`;
                            else name += '.pdf'; // Default fallback
                        }

                        setBlob(fetchedBlob);
                        setFileName(name);
                        
                        // If we have a fileHandle, proceed to save immediately
                        if (fileHandle) {
                            setStatus('loading'); // Stay in loading
                            const success = await saveFileWithPicker(fetchedBlob, name, fileHandle);
                            if (success) {
                                setStatus('success');
                                setTimeout(onClose, 1500);
                            } else {
                                setStatus('ready');
                            }
                        } else {
                            setStatus('ready');
                        }
                    } else {
                        throw new Error('Response not OK');
                    }
                } catch (fetchErr) {
                    console.error('Fetch failed, attempting direct download fallback:', fetchErr);
                    
                    // Fallback: If fetch fails (maybe CORS on direct links), and we are on mobile/unsupported FS,
                    // just try to trigger a direct browser download.
                    if (!isFileSystemAccessSupported()) {
                        const link = document.createElement('a');
                        link.href = downloadUrl;
                        link.download = note.name || 'document';
                        link.target = '_blank';
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        
                        setStatus('success');
                        setTimeout(onClose, 1500);
                    } else {
                        setError('حدث خطأ أثناء تحميل الملف. يرجى المحاولة مرة أخرى.');
                        setStatus('error');
                    }
                }
            } catch (err) {
                setError('حدث خطأ في الاتصال. يرجى التأكد من اتصالك بالإنترنت.');
                setStatus('error');
            }
        };

        if (isOpen) {
            fetchNote();
        } else {
            hasFetched.current = false;
            setStatus('loading');
            setBlob(null);
        }
    }, [isOpen, note, onClose]);

    const handleManualDownload = async () => {
        if (!blob) {
            hasFetched.current = false;
            // Retry fetch
            if (isOpen) {
               // We need a way to restart fetch, since hasFetched is a ref we just reset it
               // and the next render cycle won't help unless we trigger a re-render.
               setStatus('loading');
            }
            return;
        }
        const success = await saveFileWithPicker(blob, fileName);
        if (success) {
            setStatus('success');
            setTimeout(onClose, 1500);
        } else {
            // User likely cancelled, but we stay in ready state
            setStatus('ready');
        }
    };

    const handleViewBlob = () => {
        if (!blob) return;
        try {
            const url = URL.createObjectURL(blob);
            const newWindow = window.open(url, '_blank');
            if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
                alert('الرجاء السماح بالنوافذ المنبثقة لعرض المذكرة.');
            }
        } catch (err) {
            console.error('Failed to open blob in new tab:', err);
        }
    };

    const getDeviceHelperText = () => {
        if (typeof window === 'undefined') return '';
        const ua = navigator.userAgent || '';
        if (/iPad|iPhone|iPod/.test(ua)) {
            return '📱 على أجهزة iPhone و iPad: يتم حفظ الملف تلقائياً في تطبيق "الملفات" (Files) داخل مجلد "التنزيلات" (Downloads). كما يمكنك الضغط على زر "عرض وقراءة المذكرة" لمشاركتها مباشرة عبر الواتساب أو حفظها.';
        }
        if (/Android/.test(ua)) {
            return '🤖 على أجهزة أندرويد: يتم حفظ الملف تلقائياً في تطبيق "ملفاتي" (My Files) أو "Files" داخل مجلد "Downloads" (التنزيلات).';
        }
        return '💻 على الكمبيوتر: يتم حفظ الملف تلقائياً في مجلد "Downloads" (التنزيلات) الخاص بنظام التشغيل لديك.';
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-[200] p-4 cursor-pointer" onClick={onClose}>
            <div className="bg-slate-900 text-black rounded-lg shadow-2xl w-full max-w-md border border-fuchsia-500/50 flex flex-col cursor-default pb-[env(safe-area-inset-bottom)]" onClick={(e) => e.stopPropagation()}>
                <header className="p-3 bg-slate-800 flex justify-between items-center flex-shrink-0 rounded-t-lg">
                    <h2 className="text-lg font-bold text-white">تحميل المذكرة</h2>
                    <button onClick={onClose} className="p-2 rounded-full text-white hover:bg-white/10">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </header>

                <div className="bg-slate-100 relative min-h-[320px] rounded-b-lg overflow-hidden flex flex-col items-center justify-center p-6 text-center">
                    {status === 'loading' && (
                        <div>
                            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-fuchsia-500"></div>
                            <p className="mt-4 text-slate-700 font-bold">جاري تحميل المذكرة...</p>
                        </div>
                    )}

                    {status === 'success' && (
                        <div>
                            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <p className="text-lg font-bold text-slate-800">تم حفظ الملف بنجاح</p>
                        </div>
                    )}

                    {(status === 'ready' || status === 'error') && (
                        <div className="w-full">
                            <div className={`w-24 h-24 ${status === 'error' ? 'bg-red-100' : 'bg-fuchsia-100'} rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner`}>
                                <svg className={`w-12 h-12 ${status === 'error' ? 'text-red-600' : 'text-fuchsia-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold text-slate-800 mb-2 truncate px-4">{note.name}</h3>
                            {error ? (
                                <p className="text-red-500 text-sm mb-6 font-medium">{error}</p>
                            ) : (
                                <div className="mb-6">
                                    <p className="text-slate-700 text-sm mb-2 font-semibold">تم تجهيز ملف "{fileName}" للتحميل.</p>
                                    {!isFileSystemAccessSupported() ? (
                                        <div className="mt-4 p-3 bg-fuchsia-50 border border-fuchsia-200/50 rounded-xl text-right">
                                            <p className="text-xs text-slate-600 leading-relaxed font-medium">
                                                {getDeviceHelperText()}
                                            </p>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500 font-medium">انقر أدناه لاختيار مكان الحفظ على جهازك.</p>
                                    )}
                                </div>
                            )}
                            
                            <div className="flex flex-col gap-3 w-full">
                                <button 
                                    onClick={handleManualDownload}
                                    className="w-full bg-theme-gradient-btn text-white font-bold py-3.5 px-6 rounded-xl shadow-lg transform active:scale-95 transition-all flex items-center justify-center gap-3"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                    {status === 'error' ? 'إعادة المحاولة' : (isFileSystemAccessSupported() ? 'تحديد مكان الحفظ وتحميل' : 'حفظ في مجلد التنزيلات')}
                                </button>

                                {blob && !error && !isFileSystemAccessSupported() && (
                                    <button 
                                        type="button"
                                        onClick={handleViewBlob}
                                        className="w-full bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold py-3.5 px-6 rounded-xl shadow-sm transform active:scale-95 transition-all flex items-center justify-center gap-3"
                                    >
                                        <svg className="w-5 h-5 text-fuchsia-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                        </svg>
                                        عرض وقراءة المذكرة
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
