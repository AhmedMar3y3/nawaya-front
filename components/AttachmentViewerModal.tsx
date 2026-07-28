import React, { useState, useEffect, useCallback } from 'react';
import { CloseIcon, DownloadIcon, ExternalLinkIcon } from './icons';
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
  const [loading, setLoading] = useState(true);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);

  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName) || (note.value || '').startsWith('data:image');
  const isPdf = /\.pdf$/i.test(fileName) || note.value?.toLowerCase().includes('.pdf');

  // Construct source URL - prioritize proxy API if we have IDs
  let displayUrl = note.value;
  if (note.id && note.subId) {
    const rawSubId = String(note.subId).replace('sub-', '');
    displayUrl = `${API_BASE_URL}${API_ENDPOINTS.PROFILE.DOWNLOAD_FILE(rawSubId, note.id)}`;
  }

  // Auto-fetch file for high-quality authenticated preview
  useEffect(() => {
    let isMounted = true;
    const fetchBlob = async () => {
      setLoading(true);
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

          if (!response.ok) throw new Error('Fetch failed');
          fetchedBlob = await response.blob();
        }

        if (isMounted) {
          setBlob(fetchedBlob);
          const url = URL.createObjectURL(fetchedBlob);
          setBlobUrl(url);
        }
      } catch (err) {
        console.warn('Preview fetch fallback to direct URL:', err);
      } finally {
        if (isMounted) setLoading(false);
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

  const previewSource = blobUrl || displayUrl;

  return (
    <div className="fixed inset-0 bg-black/85 z-[100] flex flex-col items-center justify-center p-2 sm:p-4 md:p-6 backdrop-blur-xl cursor-pointer animate-fade-in" onClick={onClose}>
      <div
        className="relative max-w-5xl w-full h-[90dvh] bg-slate-950/90 text-slate-100 rounded-3xl shadow-[0_30px_90px_rgba(217,70,239,0.3)] border border-fuchsia-500/40 overflow-hidden flex flex-col cursor-default animate-scale-up backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-4 sm:px-6 py-3.5 bg-slate-900/80 border-b border-fuchsia-500/20 flex-shrink-0">
          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-800/80 hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-all border border-slate-700 hover:border-red-400/50 shadow-md"
              title="إغلاق"
            >
              <CloseIcon className="w-5 h-5" />
            </button>

            {previewSource && (
              <button
                onClick={() => window.open(previewSource, '_blank')}
                className="h-10 px-3 flex items-center gap-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all text-xs font-bold border border-slate-700 shadow-md"
                title="فتح في نافذة مستقلة"
              >
                <ExternalLinkIcon className="w-4 h-4 text-fuchsia-400" />
                <span className="hidden sm:inline">نافذة جديدة</span>
              </button>
            )}
          </div>

          {/* Title & Badge */}
          <div className="flex items-center gap-2.5 overflow-hidden" dir="rtl">
            <span className="px-2.5 py-1 text-[11px] font-black rounded-lg bg-fuchsia-500/20 border border-fuchsia-500/40 text-fuchsia-300 uppercase tracking-wide">
              {isPdf ? 'PDF' : isImage ? 'صورة' : 'ملف'}
            </span>
            <h3 className="text-white font-bold text-base sm:text-lg truncate max-w-[200px] sm:max-w-md">
              {fileName}
            </h3>
          </div>
        </div>

        {/* Preview Viewport Container */}
        <div className="flex-grow relative overflow-hidden bg-slate-900/50 flex flex-col items-center justify-center p-2 sm:p-4">
          {loading ? (
            <div className="flex flex-col items-center gap-4 py-12">
              <div className="relative w-14 h-14">
                <div className="absolute inset-0 rounded-full border-4 border-fuchsia-500/20 border-t-fuchsia-500 animate-spin"></div>
                <div className="absolute inset-2 rounded-full border-4 border-purple-500/20 border-b-purple-400 animate-spin" style={{ animationDirection: 'reverse' }}></div>
              </div>
              <p className="text-slate-300 text-sm font-bold animate-pulse">جاري تحضير المعاينة الشيك...</p>
            </div>
          ) : isImage ? (
            <div className="w-full h-full flex items-center justify-center overflow-auto custom-scrollbar p-2">
              <img
                src={previewSource}
                alt={fileName}
                className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl border border-white/10"
              />
            </div>
          ) : (
            <div className="w-full h-full flex flex-col rounded-2xl overflow-hidden border border-white/10 bg-slate-950/60 shadow-inner">
              <iframe
                src={previewSource}
                className="w-full h-full border-none rounded-2xl bg-white/5"
                title={fileName}
              />
            </div>
          )}
        </div>

        {/* Bottom Floating Bar with Main Action */}
        <div className="p-3 sm:p-4 bg-slate-900/90 border-t border-fuchsia-500/20 flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          <div className="text-center sm:text-right" dir="rtl">
            <p className="text-xs text-slate-300 font-bold">معاينة الملف جاهزة 👁️</p>
            <p className="text-[11px] text-slate-400">يمكنك معاينة الملف مباشرة أو حفظه على جهازك</p>
          </div>

          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white font-bold text-sm sm:text-base rounded-xl shadow-lg shadow-fuchsia-900/40 transition-all transform active:scale-95 flex items-center justify-center gap-2 border border-fuchsia-400/30"
          >
            <span>{isDownloading ? 'جاري التحميل...' : 'تحديد مكان الحفظ وتحميل الملف'}</span>
            {isDownloading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <DownloadIcon className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default React.memo(AttachmentViewerModal);
