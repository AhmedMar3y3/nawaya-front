import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { CloseIcon, DownloadIcon, EyeIcon, ExternalLinkIcon } from './icons';
import { NoteResource } from '../types';
import { API_BASE_URL, API_ENDPOINTS } from '../constants';

import axios from 'axios';

interface AttachmentViewerModalProps {
  note: NoteResource;
  onClose: () => void;
  onDownloadError?: (message: string) => void;
}

const AttachmentViewerModal: React.FC<AttachmentViewerModalProps> = ({ note, onClose, onDownloadError }) => {
  const [displayName, setDisplayName] = useState(note.name || 'ملف');
  const fileName = displayName;

  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName) || (note.value || '').startsWith('data:image');
  const isPdfFile = /\.pdf$/i.test(fileName);
  const isViewable = isImage || isPdfFile;

  // Track if we are currently in a viewing state (default true for images/PDFs)
  const [showPreview, setShowPreview] = useState(isViewable);
  const [loading, setLoading] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isExplicitPdf, setIsExplicitPdf] = useState(false);

  // Cache the blob to avoid redundant downloads
  const fetchedBlobRef = useRef<Blob | null>(null);
  const lastFetchedUrlRef = useRef<string | null>(null);

  // Construct the download URL - prioritize the proxy API if we have IDs
  let displayUrl = note.value;
  if (note.id && note.subId) {
    const rawSubId = String(note.subId).replace('sub-', '');
    displayUrl = `${API_BASE_URL}${API_ENDPOINTS.PROFILE.DOWNLOAD_FILE(rawSubId, note.id)}`;
  }

  const isPdf = isPdfFile || isExplicitPdf;
  const isPreviewing = showPreview;

  const [isDownloading, setIsDownloading] = useState(false);

  // Reusable download function that can use cached blob
  const triggerDownload = (blob: Blob, name: string) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.style.display = 'none';
    link.href = url;
    link.setAttribute('download', name);
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      if (document.body.contains(link)) document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }, 3000);
  };

  const handleDownload = useCallback(async () => {
    if (!displayUrl || isDownloading) return;

    // Use cached blob if available to avoid redundant network request
    if (fetchedBlobRef.current) {
      triggerDownload(fetchedBlobRef.current, fileName);
      return;
    }

    setIsDownloading(true);

    const token = localStorage.getItem('auth_token');
    const isApiUrl = displayUrl.toLowerCase().includes('/api/') || displayUrl.toLowerCase().includes('api.');

    try {
      const response = await axios.get(displayUrl, {
        responseType: 'blob',
        headers: {
          ...(token && isApiUrl ? { 'Authorization': `Bearer ${token}` } : {}),
          'Pragma': 'no-cache',
          'Cache-Control': 'no-cache',
          'Expires': '0'
        }
      });

      // Try to extract filename from content-disposition
      let downloadFileName = fileName;
      const contentDisposition = response.headers['content-disposition'];
      if (contentDisposition) {
        const fileNameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
        if (fileNameMatch && fileNameMatch[1]) {
          downloadFileName = fileNameMatch[1];
          setDisplayName(downloadFileName);
        }
      }

      const contentType = response.data.type || response.headers['content-type'];
      const isActuallyPdf = contentType === 'application/pdf' || downloadFileName.toLowerCase().endsWith('.pdf');

      if (isActuallyPdf && !downloadFileName.toLowerCase().endsWith('.pdf')) {
        downloadFileName += '.pdf';
      }

      const downloadBlob = new Blob([response.data], { type: contentType || 'application/octet-stream' });

      // Store in ref for future use (like if user toggles preview then clicks download)
      fetchedBlobRef.current = downloadBlob;

      triggerDownload(downloadBlob, downloadFileName);
    } catch (error) {
      if (onDownloadError) onDownloadError('تعذر التحميل المباشر. جاري المحاولة بطريقة بديلة...');

      // Fallback
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';

      let finalFallbackUrl = displayUrl;
      try {
        const urlObj = new URL(displayUrl.startsWith('http') ? displayUrl : `${window.location.origin}${displayUrl}`);
        if (token && displayUrl.includes('api')) urlObj.searchParams.set('token', token);
        urlObj.searchParams.set('download', '1');
        finalFallbackUrl = urlObj.toString();
      } catch (e) { }

      iframe.src = finalFallbackUrl;
      document.body.appendChild(iframe);
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 8000);
    } finally {
      setIsDownloading(false);
    }
  }, [displayUrl, isDownloading, fileName, onDownloadError]);

  // When forced preview or viewable state changes, fetch the blob if needed
  useEffect(() => {
    // Already fetched or not in preview
    if (!isPreviewing || !displayUrl || !displayUrl.startsWith('http')) return;
    if (lastFetchedUrlRef.current === displayUrl && fetchedBlobRef.current) return;

    const fetchBlob = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('auth_token');
        const isApiUrl = displayUrl.toLowerCase().includes('/api/') || displayUrl.toLowerCase().includes('api.');

        const response = await axios.get(displayUrl, {
          responseType: 'blob',
          headers: {
            ...(token && isApiUrl ? { 'Authorization': `Bearer ${token}` } : {}),
            'Pragma': 'no-cache',
            'Cache-Control': 'no-cache',
            'Expires': '0'
          }
        });

        // Store the blob for both preview and future download
        const blobData = response.data;
        fetchedBlobRef.current = blobData;
        lastFetchedUrlRef.current = displayUrl;

        const isPdfBlob = blobData.type === 'application/pdf';
        if (isPdfBlob) {
          setIsExplicitPdf(true);
        }

        const contentDisposition = response.headers['content-disposition'];
        let finalName = displayName;
        if (contentDisposition) {
          const fileNameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
          if (fileNameMatch && fileNameMatch[1]) {
            finalName = fileNameMatch[1];
          }
        }

        if ((isPdfBlob || finalName.toLowerCase().endsWith('.pdf')) && !finalName.toLowerCase().endsWith('.pdf')) {
          finalName += '.pdf';
        }
        setDisplayName(finalName);

        const url = window.URL.createObjectURL(blobData);
        setBlobUrl(url);
      } catch (error) {
        if (onDownloadError) onDownloadError('تعذر تحميل الملف بكامل صلاحيات الدخول.');
      } finally {
        setLoading(false);
      }
    };

    fetchBlob();

    return () => {
      // We don't revoke local blobUrl here if we want to keep it while the modal is open
    };
  }, [displayUrl, isPreviewing, displayName, onDownloadError]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (blobUrl) {
        window.URL.revokeObjectURL(blobUrl);
      }
    };
  }, [blobUrl]);

  const finalDisplayUrl = blobUrl || displayUrl;

  return (
    <div className="fixed inset-0 bg-black/95 z-[100] flex flex-col items-center justify-center p-2 sm:p-4 md:p-10 backdrop-blur-md cursor-pointer" onClick={onClose}>
      <div
        className={`relative ${(isViewable || isPreviewing) ? 'max-w-6xl' : 'max-w-3xl'} w-full bg-theme-gradient text-slate-200 rounded-3xl shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col animate-scale-up card-animated-border border border-violet-500/50 transition-all duration-300 cursor-default max-h-[95dvh] sm:max-h-[90dvh]`}
        style={{ '--glow-color': 'var(--color-text-accent)' } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-5 py-3 bg-black/20 border-b border-violet-500/30">
          {/* Left: Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-800/70 hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-all border border-slate-600 hover:border-red-400 shadow-lg"
              title="إغلاق"
            >
              <CloseIcon className="w-6 h-6" />
            </button>
            {isPreviewing && blobUrl && (
              <button
                onClick={() => window.open(blobUrl, '_blank')}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white transition-all transform hover:scale-105 shadow-lg border border-fuchsia-400/50"
                title="فتح في نافذة جديدة للمعاينة الكاملة"
              >
                <ExternalLinkIcon className="w-5 h-5" />
              </button>
            )}
            {isPreviewing && (
              <button
                onClick={() => {
                  setShowPreview(false);
                  setIsExplicitPdf(false);
                }}
                className="px-4 py-2 flex items-center gap-2 rounded-xl bg-slate-800/70 hover:bg-slate-700 text-slate-300 text-sm transition-all border border-slate-600 shadow-md"
              >
                <span dir="rtl">الرجوع للتحميل</span>
              </button>
            )}
          </div>

          {/* Right: Title */}
          <div className="flex items-center gap-3 overflow-hidden">
            <h3 className="text-white font-bold text-lg truncate text-right" dir="rtl">
              {isPreviewing ? `معاينة ${fileName}` : `تحميل ${fileName}`}
            </h3>
          </div>
        </div>

        {/* Content Section */}
        <div className="flex-grow min-h-[400px] flex flex-col items-center justify-center relative overflow-auto custom-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center gap-4 animate-pulse">
              <div className="w-12 h-12 border-4 border-fuchsia-500/30 border-t-fuchsia-500 rounded-full animate-spin"></div>
              <p className="text-slate-400 font-bold">جاري تجهيز المعاينة بأمان...</p>
            </div>
          ) : isPreviewing ? (
            <div className="w-full flex-grow flex flex-col items-center justify-center overflow-hidden">
              {isImage ? (
                <img
                  src={finalDisplayUrl}
                  alt={fileName}
                  className="max-w-full max-h-[75dvh] sm:max-h-[80dvh] object-contain rounded-lg shadow-2xl"
                  onContextMenu={(e) => e.preventDefault()}
                />
              ) : (
                <div className="w-full flex-grow flex flex-col items-center justify-center bg-white/5 rounded-lg overflow-hidden border border-white/10">
                  {/* Simplifed Iframe Viewer for better cross-browser (especially Safari) blob support */}
                  {(blobUrl || !displayUrl.toLowerCase().includes('api')) ? (
                    <iframe
                      src={finalDisplayUrl}
                      className="w-full flex-grow border-none pdf-viewer-container"
                      style={{ minHeight: '60dvh' }}
                      title={fileName}
                    />
                  ) : (
                    <div className="flex-grow flex flex-col items-center justify-center p-12 text-slate-400 bg-slate-900/50">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-fuchsia-500 mb-4"></div>
                      <p className="font-bold">جاري تجهيز استعراض الملف...</p>
                    </div>
                  )}
                  {!isPdf && !isImage && (
                    <p className="mt-2 text-[10px] text-yellow-400/70 p-2" dir="rtl">
                      * ملاحظة: إذا لم يظهر الملف، قد يكون نوعه غير مدعوم للمعاينة المباشرة. يمكنك استخدام زر "الفتح في نافذة جديدة" بالأعلى.
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Non-viewable / Dedicated Download View (Matching Screenshot) */
            <div className="flex flex-col items-center text-center space-y-4 md:space-y-8 animate-fade-in p-6 md:p-10">
              <div className="w-16 h-16 md:w-24 md:h-24 rounded-full bg-black/20 flex items-center justify-center shadow-inner border border-violet-500/20 relative group">
                <div className="absolute inset-0 bg-fuchsia-500/10 rounded-full blur-2xl group-hover:bg-fuchsia-500/30 transition-all"></div>
                <DownloadIcon className="w-8 h-8 md:w-12 md:h-12 text-slate-400 group-hover:text-white transition-colors relative z-10" />
              </div>

              <div className="space-y-2 md:space-y-4">
                <p className="text-white font-bold text-xl md:text-3xl">جاهز للمعاينة والتحميل</p>
                <p className="text-slate-400 text-xs md:text-lg">يمكنك معاينة محتوى الملف الآن أو تحميله مباشرة على جهازك</p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch justify-center gap-3 md:gap-5 animate-fade-in w-full max-w-2xl px-2 md:px-4">
                <button
                  onClick={() => setShowPreview(true)}
                  className="flex-1 flex items-center justify-center gap-2 md:gap-4 px-4 md:px-8 h-14 md:h-20 bg-fuchsia-900/30 hover:bg-fuchsia-500/30 border border-fuchsia-500/50 text-fuchsia-300 font-bold text-base md:text-xl rounded-xl md:rounded-[24px] transition-all hover:scale-[1.02] active:scale-95 shadow-lg group"
                >
                  <span className="whitespace-nowrap">معاينة الملف</span>
                  <EyeIcon className="w-5 h-5 md:w-7 md:h-7 text-fuchsia-400 group-hover:scale-110 transition-transform" />
                </button>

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
              </div>
            </div>
          )}
        </div>

        {/* Footer info (Optional hack to match design balance) */}
        <div className="p-3 bg-black/30 text-center border-t border-white/5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Nawaya Secure File Viewer</p>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #475569; }
        
        /* Force multi-page PDF scrolling specifically for mobile browsers */
        .pdf-viewer-container {
            -webkit-overflow-scrolling: touch;
            overflow-y: scroll;
        }

        @keyframes scale-up {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .animate-scale-up { animation: scale-up 0.3s ease-out forwards; }
        .animate-fade-in { animation: fade-in 0.5s ease-out forwards; }

        /* Local Animated Border Fix */
        .card-animated-border {
          position: relative;
          overflow: hidden;
        }

        .card-animated-border::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px; /* Thin border as requested */
          background: conic-gradient(from var(--border-angle, 0deg), #d946ef, #a855f7, #d946ef);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          animation: rotate-border 4s linear infinite;
          pointer-events: none;
        }

        @keyframes rotate-border {
          to { --border-angle: 360deg; }
        }
      `}</style>
    </div>
  );
};

export default React.memo(AttachmentViewerModal);
