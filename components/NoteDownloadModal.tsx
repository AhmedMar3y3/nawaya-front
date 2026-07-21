import React, { useState, useEffect, useRef } from 'react';
import { NoteResource } from '../types';
import { CloseIcon } from './icons';
import { API_BASE_URL, API_ENDPOINTS } from '../constants';
import { isFileSystemAccessSupported } from '../utils/downloadUtils';

interface NoteDownloadModalProps {
    isOpen: boolean;
    onClose: () => void;
    note: NoteResource;
}

/** Helper to derive a clean ASCII extension and complete filename for showSaveFilePicker */
const getCleanFileNameAndExt = (rawName: string, url: string, blobType?: string) => {
    let base = rawName || 'document';
    let ext = '';

    // 1. Check if rawName already has a valid ASCII extension
    if (base.includes('.')) {
        const parts = base.split('.');
        const lastPart = parts.pop()?.toLowerCase() || '';
        if (/^[a-z0-9]{2,6}$/.test(lastPart)) {
            ext = lastPart;
            base = parts.join('.');
        }
    }

    // 2. Derive extension from URL if missing
    if (!ext && url) {
        const cleanUrl = url.split('?')[0];
        const match = cleanUrl.match(/\.([a-z0-9]{2,6})$/i);
        if (match) {
            ext = match[1].toLowerCase();
        }
    }

    // 3. Derive extension from blobType if missing
    if (!ext && blobType) {
        const mimeSub = blobType.split(';')[0].split('/')[1];
        if (mimeSub && mimeSub !== 'octet-stream' && /^[a-z0-9]{2,6}$/.test(mimeSub)) {
            ext = mimeSub === 'jpeg' ? 'jpg' : mimeSub;
        }
    }

    // Default extension fallback
    if (!ext) ext = 'pdf';

    const fullName = `${base}.${ext}`;
    return { fullName, ext };
};

export const NoteDownloadModal: React.FC<NoteDownloadModalProps> = ({ isOpen, onClose, note }) => {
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

                let downloadUrl = note.value;
                const rawId = String(note.subId || '');
                const subId = rawId.startsWith('sub-') ? rawId.replace('sub-', '') : rawId;

                if (note.id && subId) {
                    downloadUrl = `${API_BASE_URL}${API_ENDPOINTS.PROFILE.DOWNLOAD_FILE(subId, note.id)}`;
                } else if (downloadUrl && !downloadUrl.startsWith('http') && !downloadUrl.startsWith('data:')) {
                    const leadSlash = downloadUrl.startsWith('/') ? '' : '/';
                    downloadUrl = `${API_BASE_URL}${leadSlash}${downloadUrl}`;
                }

                const isApiUrl = downloadUrl.toLowerCase().includes('/api/') || downloadUrl.toLowerCase().includes('api.');

                // Only send Authorization header to API URLs to avoid CORS preflight failures on static storage URLs
                const headers: Record<string, string> = {};
                if (token && isApiUrl) {
                    headers['Authorization'] = `Bearer ${token}`;
                    headers['Accept'] = 'application/pdf, application/octet-stream, */*';
                }

                try {
                    const response = await fetch(downloadUrl, headers['Authorization'] ? { headers } : undefined);

                    if (response.ok) {
                        const rawBlob = await response.blob();
                        // Force binary octet-stream MIME type to prevent browser from auto-opening the file
                        const fetchedBlob = new Blob([rawBlob], { type: 'application/octet-stream' });

                        const contentDisposition = response.headers.get('content-disposition');
                        let name = note.name || 'document';
                        if (contentDisposition) {
                            const match = contentDisposition.match(/filename="?([^";\r\n]+)"?/i);
                            if (match && match[1]) name = match[1];
                        }

                        const { fullName } = getCleanFileNameAndExt(name, note.value, rawBlob.type);
                        setBlob(fetchedBlob);
                        setFileName(fullName);
                        setStatus('ready');
                    } else {
                        throw new Error('Response not OK');
                    }
                } catch (fetchErr) {
                    console.warn('Fetch failed (CORS or network issue). Showing ready with fallback:', fetchErr);
                    const { fullName } = getCleanFileNameAndExt(note.name, note.value);
                    setFileName(fullName);
                    setBlob(null);
                    setStatus('ready');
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
            setFileName('');
            setError('');
        }
    }, [isOpen, note]);

    /**
     * Triggered when the user clicks "تحديد مكان الحفظ وتحميل"
     */
    const handleManualDownload = async () => {
        const { fullName, ext } = getCleanFileNameAndExt(fileName || note.name, note.value, blob?.type);

        // Path 1: Desktop Chrome/Edge native "Save As" picker
        if (isFileSystemAccessSupported()) {
            let saveHandle: any = null;
            try {
                // @ts-ignore
                saveHandle = await window.showSaveFilePicker({
                    suggestedName: fullName,
                    types: [
                        {
                            description: `${ext.toUpperCase()} File`,
                            accept: { 'application/octet-stream': ['.' + ext] }
                        }
                    ]
                });
            } catch (err: any) {
                if (err.name === 'AbortError') return; // User cancelled OS Save As dialog -> stay on Ready screen
                console.warn('showSaveFilePicker failed:', err);
                saveHandle = null;
            }

            if (saveHandle) {
                let fileBlob = blob;
                if (!fileBlob && note.value) {
                    try {
                        const response = await fetch(note.value);
                        if (response.ok) {
                            const raw = await response.blob();
                            fileBlob = new Blob([raw], { type: 'application/octet-stream' });
                        }
                    } catch (fetchErr) {
                        console.error('Fetch blob for handle failed:', fetchErr);
                    }
                }

                if (fileBlob) {
                    try {
                        const binaryBlob = new Blob([fileBlob], { type: 'application/octet-stream' });
                        const writable = await saveHandle.createWritable();
                        await writable.write(binaryBlob);
                        await writable.close();

                        setStatus('success');
                        setTimeout(onClose, 500);
                        return;
                    } catch (writeErr) {
                        console.error('Write to file handle failed:', writeErr);
                    }
                }
            }
        }

        // Path 2: Mobile / Safari / Legacy Fallback
        let fileBlob = blob;
        if (!fileBlob && note.value) {
            try {
                const response = await fetch(note.value);
                if (response.ok) {
                    const raw = await response.blob();
                    fileBlob = new Blob([raw], { type: 'application/octet-stream' });
                }
            } catch {}
        }

        if (fileBlob) {
            const binaryBlob = new Blob([fileBlob], { type: 'application/octet-stream' });
            const url = URL.createObjectURL(binaryBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fullName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 500);
        } else {
            const link = document.createElement('a');
            link.href = note.value;
            link.download = fullName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }

        setStatus('success');
        setTimeout(onClose, 500);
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
