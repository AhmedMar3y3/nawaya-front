import React, { useState, useEffect } from 'react';
import { NoteResource } from '../types';
import { CloseIcon } from './icons';
import { API_BASE_URL, API_ENDPOINTS } from '../constants';
import { saveFileWithPicker } from '../utils/downloadUtils';

interface NoteDownloadModalProps {
    isOpen: boolean;
    onClose: () => void;
    note: NoteResource;
}

export const NoteDownloadModal: React.FC<NoteDownloadModalProps> = ({ isOpen, onClose, note }) => {
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string>('');
    const hasFetched = React.useRef(false);

    useEffect(() => {
        const fetchNote = async () => {
            if (!isOpen || hasFetched.current) return;
            hasFetched.current = true;

            setIsLoading(true);
            setError('');

            try {
                const token = localStorage.getItem('auth_token');
                
                // Construct the download URL
                let downloadUrl = note.value;
                if (note.id && note.subId) {
                    const rawSubId = String(note.subId).replace('sub-', '');
                    downloadUrl = `${API_BASE_URL}${API_ENDPOINTS.PROFILE.DOWNLOAD_FILE(rawSubId, note.id)}`;
                } else if (downloadUrl && !downloadUrl.startsWith('http') && !downloadUrl.startsWith('data:')) {
                    const leadSlash = downloadUrl.startsWith('/') ? '' : '/';
                    downloadUrl = `${API_BASE_URL}${leadSlash}${downloadUrl}`;
                }

                const isApiUrl = downloadUrl.toLowerCase().includes('/api/') || downloadUrl.toLowerCase().includes('api.');
                const headers: Record<string, string> = {
                    'Accept': '*/*'
                };
                if (token && isApiUrl) {
                    headers['Authorization'] = `Bearer ${token}`;
                }

                const response = await fetch(downloadUrl, { headers });

                if (response.ok) {
                    const blob = await response.blob();
                    
                    // Extract file name from header if possible
                    const contentDisposition = response.headers.get('content-disposition');
                    let fileName = note.name || 'document';
                    if (contentDisposition) {
                        const match = contentDisposition.match(/filename=\"?([^\";]+)\"?/i);
                        if (match && match[1]) fileName = match[1];
                    }
                    if (!fileName.toLowerCase().includes('.') && blob.type.split('/')[1]) {
                        fileName += `.${blob.type.split('/')[1]}`;
                    }

                    const success = await saveFileWithPicker(blob, fileName);
                    if (success) {
                        onClose();
                    } else {
                        // If picker cancelled, we still close or show option? 
                        // Invoice modal closes, so we match it.
                        onClose();
                    }
                } else {
                    setError('حدث خطأ أثناء تحميل الملف. يرجى المحاولة مرة أخرى.');
                }
            } catch (err) {
                setError('حدث خطأ في الاتصال. يرجى التأكد من اتصالك بالإنترنت.');
            } finally {
                setIsLoading(false);
            }
        };

        fetchNote();
    }, [isOpen, note, onClose]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-[110] p-4 cursor-pointer" onClick={onClose}>
            <div className="bg-slate-900 text-black rounded-lg shadow-2xl w-full max-w-md border border-green-500/50 flex flex-col cursor-default pb-[env(safe-area-inset-bottom)]" onClick={(e) => e.stopPropagation()}>
                <header className="p-3 bg-slate-800 flex justify-between items-center flex-shrink-0 rounded-t-lg">
                    <h2 className="text-lg font-bold text-white">تحميل المذكرة</h2>
                    <button onClick={onClose} className="p-2 rounded-full text-white hover:bg-white/10">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </header>

                <div className="bg-slate-100 relative min-h-[300px] rounded-b-lg overflow-hidden">
                    {isLoading ? (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="text-center">
                                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
                                <p className="mt-4 text-slate-700 font-bold">جاري تحميل المذكرة...</p>
                            </div>
                        </div>
                    ) : error ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-50">
                            <div className="text-center p-8">
                                <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                                    <svg className="w-12 h-12 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <h3 className="text-xl font-bold text-slate-800 mb-2">{error}</h3>
                                <button onClick={onClose} className="mt-4 px-6 py-2 bg-slate-800 text-white rounded-lg font-bold">إغلاق</button>
                            </div>
                        </div>
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-50">
                            <div className="text-center p-8">
                                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                    </svg>
                                </div>
                                <p className="text-lg font-bold text-slate-800">تم تحميل الملف بنجاح</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
