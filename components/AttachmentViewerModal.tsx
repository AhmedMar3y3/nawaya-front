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
  const [showInlinePreview, setShowInlinePreview] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isFetchingBlob, setIsFetchingBlob] = useState(true);
  const [savedHint, setSavedHint] = useState<string | null>(null);

  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName) || (note.value || '').startsWith('data:image');
  const isPdf = /\.pdf$/i.test(fileName) || note.value?.toLowerCase().includes('.pdf');

  // Construct source URL - prioritize proxy API if we have IDs
  let displayUrl = note.value;
  if (note.id && note.subId) {
    const rawSubId = String(note.subId).replace('sub-', '');
    displayUrl = `${API_BASE_URL}${API_ENDPOINTS.PROFILE.DOWNLOAD_FILE(rawSubId, note.id)}`;
  }

  // Fetch blob immediately when modal opens (with auth)
  useEffect(() => {
    let isMounted = true;
    const fetchBlob = async () => {
      setIsFetchingBlob(true);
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

          // Catch auth errors from server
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

          // If we got a JSON blob, treat as error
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
      } finally {
        if (isMounted) setIsFetchingBlob(false);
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
        const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
        if (/iPhone|iPad|iPod/i.test(ua)) {
          setSavedHint('تم حفظ الملف. تجدينه في تطبيق «الملفات» ← «التنزيلات» (Downloads)، أو في المكان الذي اخترتِه من قائمة المشاركة.');
          setTimeout(onClose, 9000);
        } else if (/Android/i.test(ua)) {
          setSavedHint('تم تنزيل الملف. تجدينه في تطبيق «الملفات» ← «التنزيلات» (Downloads)، أو من إشعار التنزيل أعلى الشاشة.');
          setTimeout(onClose, 9000);
        } else {
          setTimeout(onClose, 800);
        }
      }
    } catch (error) {
      if (onDownloadError) onDownloadError('حدث خطأ أثناء التحميل.');
    } finally {
      setIsDownloading(false);
    }
  }, [blob, displayUrl, isDownloading, fileName, onClose, onDownloadError]);

  // Show inline preview inside modal (works on iOS/Android/all devices)
  const handlePreview = useCallback(() => {
    if (isImage) {
      // Images always inline
      setShowInlinePreview(true);
      return;
    }

    // iOS Safari allows window.open() when called SYNCHRONOUSLY from a click handler.
    // Since blobUrl is already fetched (with auth) in the background when modal opened,
    // we can open it directly here without any async/await - iOS will allow this!
    if (blobUrl) {
      window.open(blobUrl, '_blank');
      return;
    }

    // Fallback: show inline iframe if blobUrl not ready yet
    setShowInlinePreview(true);
  }, [isImage, blobUrl]);


  const handleClosePreview = useCallback(() => {
    setShowInlinePreview(false);
  }, []);

  const previewSource = blobUrl;

  return (
    <div className="fixed inset-0 bg-black/95 z-[100] flex flex-col items-center justify-center p-2 sm:p-4 md:p-10 backdrop-blur-md cursor-pointer" onClick={onClose}>
      <div
        className="relative max-w-5xl w-full bg-theme-gradient text-slate-200 rounded-3xl shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col animate-scale-up card-animated-border border border-fuchsia-500/50 transition-all duration-300 cursor-default max-h-[95dvh] sm:max-h-[90dvh]"
        style={{ '--glow-color': 'var(--color-text-accent)' } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-5 py-3 bg-black/20 border-b border-fuchsia-500/30 flex-shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={showInlinePreview ? handleClosePreview : onClose}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-800/70 hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-all border border-slate-600 hover:border-red-400 shadow-lg"
              title={showInlinePreview ? 'رجوع' : 'إغلاق'}
            >
              {showInlinePreview ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                </svg>
              ) : (
                <CloseIcon className="w-6 h-6" />
              )}
            </button>
            {showInlinePreview && (
              <span className="text-slate-300 text-sm font-bold" dir="rtl">معاينة الملف</span>
            )}
          </div>

          <div className="flex items-center gap-3 overflow-hidden">
            <h3 className="text-white font-bold text-lg truncate text-right" dir="rtl">
              {showInlinePreview ? fileName : `تحميل ${fileName}`}
            </h3>
          </div>
        </div>

        {savedHint && (
          <div className="flex-shrink-0 px-4 py-3 bg-emerald-500/15 border-b border-emerald-400/30 flex items-center justify-between gap-3" dir="rtl">
            <p className="text-emerald-200 text-xs sm:text-sm font-bold leading-relaxed">{savedHint}</p>
            <button onClick={onClose} className="flex-shrink-0 px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/10">حسنًا</button>
          </div>
        )}

        {/* Content */}
        {showInlinePreview ? (
          /* ─── Inline Preview Panel ─── */
          <div className="flex-grow flex flex-col overflow-hidden">
            {!previewSource ? (
              <div className="flex-grow flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-4 border-fuchsia-500/20 border-t-fuchsia-500 rounded-full animate-spin"></div>
                  <p className="text-slate-300 text-sm">جاري تحضير المعاينة...</p>
                </div>
              </div>
            ) : isImage ? (
              <div className="flex-grow flex items-center justify-center overflow-auto p-4">
                <img
                  src={previewSource}
                  alt={fileName}
                  className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
                />
              </div>
            ) : (
              /* PDF or other - use iframe inline, works on iOS Safari */
              <iframe
                src={previewSource}
                className="flex-grow w-full border-none bg-white"
                title={fileName}
                style={{ minHeight: '60vh' }}
              />
            )}

            {/* Bottom bar with download button */}
            <div className="flex-shrink-0 px-4 py-3 bg-black/30 border-t border-white/10 flex items-center justify-end gap-3">
              <button
                onClick={handleDownload}
                disabled={isDownloading}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold text-sm rounded-xl shadow-lg transition-all active:scale-95 disabled:opacity-60"
              >
                <span>{isDownloading ? 'جاري التحميل...' : 'تحميل الملف'}</span>
                {isDownloading
                  ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  : <DownloadIcon className="w-4 h-4" />
                }
              </button>
            </div>
          </div>
        ) : (
          /* ─── Main Card Panel ─── */
          <div className="flex-grow min-h-[350px] flex flex-col items-center justify-center relative overflow-auto custom-scrollbar p-6 md:p-10">
            <div className="flex flex-col items-center text-center space-y-4 md:space-y-8 animate-fade-in w-full">
              <div className="w-16 h-16 md:w-24 md:h-24 rounded-full bg-black/20 flex items-center justify-center shadow-inner border border-fuchsia-500/20 relative group">
                <div className="absolute inset-0 bg-fuchsia-500/10 rounded-full blur-2xl group-hover:bg-fuchsia-500/30 transition-all"></div>
                {isFetchingBlob ? (
                  <div className="w-8 h-8 border-4 border-fuchsia-500/20 border-t-fuchsia-400 rounded-full animate-spin relative z-10"></div>
                ) : (
                  <DownloadIcon className="w-8 h-8 md:w-12 md:h-12 text-slate-400 group-hover:text-white transition-colors relative z-10" />
                )}
              </div>

              <div className="space-y-2 md:space-y-4">
                <p className="text-white font-bold text-xl md:text-3xl">
                  {isFetchingBlob ? 'جاري تجهيز الملف...' : 'جاهز للمعاينة والتحميل'}
                </p>
                {fetchError ? (
                  <p className="text-red-400 text-sm font-bold bg-red-900/20 border border-red-500/30 rounded-xl px-4 py-2">⚠️ {fetchError}</p>
                ) : (
                  <p className="text-slate-400 text-xs md:text-lg">يمكنك معاينة محتوى الملف الآن أو تحميله مباشرة على جهازك</p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch justify-center gap-3 md:gap-5 animate-fade-in w-full max-w-2xl px-2 md:px-4">
                <button
                  onClick={handleDownload}
                  disabled={isDownloading || isFetchingBlob || !!fetchError}
                  className="flex-1 flex items-center justify-center gap-2 md:gap-4 px-4 md:px-8 h-14 md:h-20 bg-gradient-to-r from-purple-800 to-pink-600 hover:from-purple-700 hover:to-pink-500 text-white font-bold text-base md:text-xl rounded-xl md:rounded-[24px] shadow-xl shadow-purple-900/40 transition-all hover:scale-[1.02] active:scale-95 group border border-fuchsia-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="leading-tight">{isDownloading ? 'جاري التحميل...' : 'تحميل الملف الآن'}</span>
                  {isDownloading
                    ? <div className="w-5 h-5 md:w-6 md:h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    : <DownloadIcon className="w-5 h-5 md:w-7 md:h-7 group-hover:scale-110 transition-transform" />
                  }
                </button>

                <button
                  onClick={handlePreview}
                  disabled={isFetchingBlob || !blobUrl || !!fetchError}
                  className="flex-1 flex items-center justify-center gap-2 md:gap-4 px-4 md:px-8 h-14 md:h-20 bg-fuchsia-900/30 hover:bg-fuchsia-500/30 border border-fuchsia-500/50 text-fuchsia-300 font-bold text-base md:text-xl rounded-xl md:rounded-[24px] transition-all hover:scale-[1.02] active:scale-95 shadow-lg group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isFetchingBlob ? (
                    <>
                      <span className="whitespace-nowrap">جاري التجهيز...</span>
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
          </div>
        )}

        {/* Footer */}
        {!showInlinePreview && (
          <div className="flex-shrink-0 p-3 bg-black/30 text-center border-t border-white/5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Nawaya Secure File Viewer</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default React.memo(AttachmentViewerModal);
