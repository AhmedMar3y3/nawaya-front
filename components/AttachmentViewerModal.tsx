import React, { useState, useEffect } from 'react';
import { CloseIcon, DownloadIcon, PrintIcon } from './icons';
import { NoteResource } from '../types';

import axios from 'axios';

interface AttachmentViewerModalProps {
  note: NoteResource;
  onClose: () => void;
  onDownloadError?: (message: string) => void;
}

const AttachmentViewerModal: React.FC<AttachmentViewerModalProps> = ({ note, onClose, onDownloadError }) => {
  const fileName = note.name || 'ملف';
  const displayUrl = note.value;
  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName) || displayUrl.startsWith('data:image');
  const isPdf = /\.pdf$/i.test(fileName);
  const isViewable = isImage || isPdf;

  const handleDownload = async () => {
    if (!displayUrl) return;

    const token = localStorage.getItem('auth_token');

    try {
      const response = await axios.get(displayUrl, {
        responseType: 'blob',
        headers: token && displayUrl.includes('api') ? { 'Authorization': `Bearer ${token}` } : {}
      });
      // Force download by setting octet-stream
      const downloadBlob = new Blob([response.data], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(downloadBlob);
      const link = document.createElement('a');
      link.style.display = 'none';
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();

      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 3000);
    } catch (error) {
      console.error('Download failed:', error);
      if (onDownloadError) onDownloadError('تعذر التحميل المباشر. جاري المحاولة بطريقة بديلة...');

      // Fallback: Try to use a hidden iframe to force download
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
    }
  };

  const handlePrint = () => {
    if (isImage || isPdf) {
      const printWindow = window.open(displayUrl, '_blank');
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
        };
      }
    } else {
      handleDownload();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/95 z-[100] flex flex-col items-center justify-center p-4 md:p-10 backdrop-blur-md" onClick={onClose}>
      <div
        className="relative max-w-4xl w-full bg-slate-900 border border-white/10 rounded-3xl shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-5 bg-slate-800/50 border-b border-white/5">
          {/* Left: Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-700/50 hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-all border border-white/5"
              title="إغلاق"
            >
              <CloseIcon className="w-6 h-6" />
            </button>
            <button
              onClick={handleDownload}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white transition-all shadow-lg shadow-fuchsia-500/20 border border-white/10"
              title="تحميل"
            >
              <DownloadIcon className="w-5 h-5 focus:animate-bounce" />
            </button>
            <button
              onClick={handlePrint}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-700/50 hover:bg-slate-600 text-slate-400 hover:text-white transition-all border border-white/5"
              title="طباعة"
            >
              <PrintIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Right: Title */}
          <div className="flex items-center gap-3 overflow-hidden">
            <h3 className="text-white font-bold text-lg truncate text-right" dir="rtl">
              تحميل {fileName}
            </h3>
          </div>
        </div>

        {/* Content Section */}
        <div className="flex-grow min-h-[400px] flex flex-col items-center justify-center p-10 relative overflow-auto custom-scrollbar">
          {isViewable ? (
            <div className="w-full h-full flex items-center justify-center">
              {isImage ? (
                <img
                  src={displayUrl}
                  alt={fileName}
                  className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-2xl"
                  onContextMenu={(e) => e.preventDefault()}
                />
              ) : (
                <iframe
                  src={displayUrl}
                  className="w-full h-[60vh] bg-white/5 rounded-lg border border-white/10"
                  title={fileName}
                />
              )}
            </div>
          ) : (
            /* Non-viewable / Dedicated Download View (Matching Screenshot) */
            <div className="flex flex-col items-center text-center space-y-8 animate-fade-in">
              <div className="w-24 h-24 rounded-full bg-slate-800 flex items-center justify-center shadow-inner border border-white/5 relative group">
                <div className="absolute inset-0 bg-fuchsia-500/20 rounded-full blur-2xl group-hover:bg-fuchsia-500/40 transition-all"></div>
                <DownloadIcon className="w-12 h-12 text-slate-400 group-hover:text-white transition-colors relative z-10" />
              </div>

              <div className="space-y-2">
                <p className="text-white font-bold text-xl md:text-2xl">هذا النوع من الملفات غير متاح للمعاينة المباشرة</p>
                <p className="text-slate-400 text-sm md:text-base">يمكنك تحميل الملف لمشاهدته على جهازك</p>
              </div>

              <button
                onClick={handleDownload}
                className="px-10 py-4 bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white font-black text-xl rounded-2xl shadow-xl shadow-fuchsia-600/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
              >
                <span>تحميل الملف الآن</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer info (Optional hack to match design balance) */}
        <div className="p-3 bg-black/20 text-center">
          <p className="text-[10px] text-slate-600 uppercase tracking-widest font-black">Nawaya Secure File Viewer</p>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #475569; }
        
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
      `}</style>
    </div>
  );
};

export default AttachmentViewerModal;
