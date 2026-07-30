import React, { useState, useEffect, useCallback } from 'react';
import { CloseIcon, DownloadIcon, EyeIcon } from './icons';
import { NoteResource } from '../types';
import { API_BASE_URL, API_ENDPOINTS } from '../constants';
import { downloadFile } from '../utils/downloadUtils';

interface AttachmentViewerModalProps {
  note: NoteResource;
  onClose: () => void;
  onDownloadError?: (message: string) => void;
}

const AttachmentViewerModal: React.FC<AttachmentViewerModalProps> = ({ note, onClose, onDownloadError }) => {
  const displayName = note.name || 'ملف المذكرة';
  const fileName = displayName;
  const [isDownloading, setIsDownloading] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName) || (note.value || '').startsWith('data:image');

  // Construct source URL - prioritize proxy API if we have IDs
  let displayUrl = note.value;
  if (note.id && note.subId) {
    const rawSubId = String(note.subId).replace('sub-', '');
    displayUrl = `${API_BASE_URL}${API_ENDPOINTS.PROFILE.DOWNLOAD_FILE(rawSubId, note.id)}`;
  }

  // Fetch blob for smooth download/preview
  useEffect(() => {
    let isMounted = true;
    const fetchBlob = async () => {
      try {
        if (!displayUrl) return;

        let fetchedBlob: Blob;
        if (displayUrl.startsWith('data:')) {
          const res = await fetch(displayUrl);
          fetchedBlob = await res.blob();
        } else {
          const token = localStorage.getItem('auth_token');
          const isApiUrl = displayUrl.toLowerCase().includes('/api/') || displayUrl.toLowerCase().includes('api.');
          const response = await fetch(displayUrl, {
            headers: token && isApiUrl ? { 'Authorization': `Bearer ${token}` } : undefined
          });

          const contentType = response.headers.get('content-type') || '';

          // Catch auth errors from server before saving as blob
          if (contentType.includes('application/json') || response.status === 401 || response.status === 403) {
            let errMsg = 'غير مصرح بالوصول. تأكد من تسجيل الدخول.';
            try {
              const json = await response.json();
              if (json.msg) errMsg = json.msg;
            } catch {}
            if (isMounted) setFetchError(errMsg);
            return;
          }

          if (!response.ok) throw new Error('Fetch failed');
          fetchedBlob = await response.blob();

          // Extra safety: if we got a JSON blob, treat as error
          if (fetchedBlob.type.includes('json')) {
            const text = await fetchedBlob.text();
            let errMsg = 'غير مصرح بالوصول. تأكد من تسجيل الدخول.';
            try { const json = JSON.parse(text); if (json.msg) errMsg = json.msg; } catch {}
            if (isMounted) setFetchError(errMsg);
            return;
          }
        }

        if (isMounted) {
          setBlob(fetchedBlob!);
          const url = URL.createObjectURL(fetchedBlob!);
          setBlobUrl(url);
        }
      } catch (err) {
        console.warn('Blob fetch error:', err);
      }
    };

    fetchBlob();

    return () => {
      isMounted = false;
    };
  }, [displayUrl]);

  // Clean up blob URL on unmount
  useEffect(() => {
    return () => {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [blobUrl]);

  const handleDownload = useCallback(async () => {
    if (isDownloading) return;
    setIsDownloading(true);

    try {
      const source = blob || displayUrl;
      const success = await downloadFile(source, fileName);
      if (success) {
        setTimeout(onClose, 800);
      }
    } catch (error) {
      if (onDownloadError) onDownloadError('حدث خطأ أثناء التحميل.');
    } finally {
      setIsDownloading(false);
    }
  }, [blob, displayUrl, isDownloading, fileName, onClose, onDownloadError]);

  const handlePreview = useCallback(async () => {
    if (isImage) {
      setShowImagePreview(true);
      return;
    }

    // If blobUrl already available - open synchronously (safe on iOS Safari)
    if (blobUrl) {
      window.open(blobUrl, '_blank');
      return;
    }

    if (!displayUrl) return;

    // iOS Safari BLOCKS window.open() after any async/await call.
    // Solution: open the window IMMEDIATELY (sync with user gesture), then navigate it.
    const newWin = window.open('', '_blank');
    if (newWin) {
      // Show loading page while fetching
      newWin.document.write(`
        <html><head><meta charset="utf-8"><title>جاري التحميل...</title>
        <style>body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;background:#0f0f1a;color:#c4b5fd;flex-direction:column;gap:16px;}
        .spinner{width:48px;height:48px;border:4px solid rgba(196,181,253,0.2);border-top-color:#c4b5fd;border-radius:50%;animation:spin 0.8s linear infinite;}
        @keyframes spin{to{transform:rotate(360deg);}}</style></head>
        <body><div class="spinner"></div><p>جاري تحضير المعاينة...</p></body></html>
      `);
    }

    setIsPreviewing(true);
    try {
      const token = localStorage.getItem('auth_token');
      const isApiUrl = displayUrl.toLowerCase().includes('/api/') || displayUrl.toLowerCase().includes('nawaya') || displayUrl.toLowerCase().includes('dashboard');
      const response = await fetch(displayUrl, {
        headers: token && isApiUrl ? { 'Authorization': `Bearer ${token}` } : undefined
      });

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json') || response.status === 401 || response.status === 403) {
        let errMsg = 'غير مصرح بالوصول. تأكد من تسجيل الدخول.';
        try { const j = await response.json(); if (j.msg) errMsg = j.msg; } catch {}
        if (newWin) newWin.close();
        alert(`⚠️ ${errMsg}`);
        return;
      }

      if (!response.ok) throw new Error('Fetch failed');
      const fetchedBlob = await response.blob();
      const newBlobUrl = URL.createObjectURL(fetchedBlob);
      setBlob(fetchedBlob);
      setBlobUrl(newBlobUrl);

      // Navigate the already-open window to the blob URL
      if (newWin && !newWin.closed) {
        newWin.location.href = newBlobUrl;
      } else {
        window.open(newBlobUrl, '_blank');
      }
    } catch (err) {
      console.warn('Preview fetch failed:', err);
      if (newWin && !newWin.closed) newWin.close();
      alert('⚠️ تعذر تحميل الملف للمعاينة.');
    } finally {
      setIsPreviewing(false);
    }
  }, [isImage, blobUrl, displayUrl]);


  const previewSource = blobUrl || displayUrl;

  return (
    <div className="fixed inset-0 bg-black/95 z-[100] flex flex-col items-center justify-center p-2 sm:p-4 md:p-10 backdrop-blur-md cursor-pointer" onClick={onClose}>
      <div
        className="relative max-w-5xl w-full bg-theme-gradient text-slate-200 rounded-3xl shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col animate-scale-up card-animated-border border border-violet-500/50 transition-all duration-300 cursor-default max-h-[95dvh] sm:max-h-[90dvh]"
        style={{ '--glow-color': 'var(--color-text-accent)' } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-5 py-3 bg-black/20 border-b border-violet-500/30">
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-800/70 hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-all border border-slate-600 hover:border-red-400 shadow-lg"
              title="إغلاق"
            >
              <CloseIcon className="w-6 h-6" />
            </button>
            {showImagePreview && (
              <button
                onClick={() => setShowImagePreview(false)}
                className="px-4 py-2 flex items-center gap-2 rounded-xl bg-slate-800/70 hover:bg-slate-700 text-slate-300 text-sm transition-all border border-slate-600 shadow-md"
              >
                <span dir="rtl">الرجوع للتحميل</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 overflow-hidden">
            <h3 className="text-white font-bold text-lg truncate text-right" dir="rtl">
              تحميل {fileName}
            </h3>
          </div>
        </div>

        {/* Content Section matching screenshot layout */}
        <div className="flex-grow min-h-[350px] flex flex-col items-center justify-center relative overflow-auto custom-scrollbar p-6 md:p-10">
          {showImagePreview && isImage ? (
            <div className="w-full flex-grow flex flex-col items-center justify-center overflow-hidden">
              <img
                src={previewSource}
                alt={fileName}
                className="max-w-full max-h-[70dvh] object-contain rounded-lg shadow-2xl"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center text-center space-y-4 md:space-y-8 animate-fade-in w-full">
              <div className="w-16 h-16 md:w-24 md:h-24 rounded-full bg-black/20 flex items-center justify-center shadow-inner border border-violet-500/20 relative group">
                <div className="absolute inset-0 bg-fuchsia-500/10 rounded-full blur-2xl group-hover:bg-fuchsia-500/30 transition-all"></div>
                <DownloadIcon className="w-8 h-8 md:w-12 md:h-12 text-slate-400 group-hover:text-white transition-colors relative z-10" />
              </div>

              <div className="space-y-2 md:space-y-4">
                <p className="text-white font-bold text-xl md:text-3xl">جاهز للمعاينة والتحميل</p>
                {fetchError ? (
                  <p className="text-red-400 text-sm font-bold bg-red-900/20 border border-red-500/30 rounded-xl px-4 py-2">⚠️ {fetchError}</p>
                ) : (
                  <p className="text-slate-400 text-xs md:text-lg">يمكنك معاينة محتوى الملف الآن أو تحميله مباشرة على جهازك</p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch justify-center gap-3 md:gap-5 animate-fade-in w-full max-w-2xl px-2 md:px-4">
                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className="flex-1 flex items-center justify-center gap-2 md:gap-4 px-4 md:px-8 h-14 md:h-20 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold text-base md:text-xl rounded-xl md:rounded-[24px] shadow-xl shadow-purple-900/40 transition-all hover:scale-[1.02] active:scale-95 group border border-fuchsia-500/20 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  <span className="leading-tight">{isDownloading ? 'جاري التحميل...' : 'تحميل الملف الآن'}</span>
                  {isDownloading ? (
                    <div className="w-5 h-5 md:w-6 md:h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <DownloadIcon className="w-5 h-5 md:w-7 md:h-7 group-hover:scale-110 transition-transform" />
                  )}
                </button>

                <button
                  onClick={handlePreview}
                  disabled={isPreviewing || !!fetchError}
                  className="flex-1 flex items-center justify-center gap-2 md:gap-4 px-4 md:px-8 h-14 md:h-20 bg-fuchsia-900/30 hover:bg-fuchsia-500/30 border border-fuchsia-500/50 text-fuchsia-300 font-bold text-base md:text-xl rounded-xl md:rounded-[24px] transition-all hover:scale-[1.02] active:scale-95 shadow-lg group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPreviewing ? (
                    <>
                      <span className="whitespace-nowrap">جاري التحميل...</span>
                      <div className="w-5 h-5 border-2 border-fuchsia-400/30 border-t-fuchsia-400 rounded-full animate-spin"></div>
                    </>
                  ) : (
                    <>
                      <span className="whitespace-nowrap">معاينة الملف</span>
                      <EyeIcon className="w-5 h-5 md:w-7 md:h-7 text-fuchsia-400 group-hover:scale-110 transition-transform" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-black/30 text-center border-t border-white/5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Nawaya Secure File Viewer</p>
        </div>
      </div>
    </div>
  );
};

export default React.memo(AttachmentViewerModal);
