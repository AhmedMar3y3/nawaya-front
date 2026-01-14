import React, { useState, useEffect } from 'react';
import { CloseIcon, DownloadIcon } from './icons';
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
  // We will treat everything else as potentially viewable via Google Docs Viewer or Iframe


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

  // If it's a PDF and user wants no display, we can just trigger download and close
  // PDF auto-download removed to allow preview


  return (
    <div className="fixed inset-0 bg-black/90 z-[100] flex flex-col items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative max-w-5xl w-full max-h-[90vh] flex flex-col animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative flex justify-between items-center p-4 bg-slate-900/80 rounded-t-2xl border-b border-white/10 backdrop-blur-md">
          {/* Right: Title */}
          <div className="flex flex-col z-10 max-w-[30%]">
            <h3 className="text-white font-bold text-lg truncate" title={fileName}>
              {fileName}
            </h3>
          </div>

          {/* Center: Download Button */}
          <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDownload();
              }}
              className="flex items-center gap-2 bg-theme-gradient-btn text-white px-8 py-2.5 rounded-xl hover:scale-105 transition-transform shadow-lg shadow-fuchsia-500/20 border border-white/20 group"
              title="تحميل الملف"
            >
              <DownloadIcon className="w-5 h-5 group-hover:animate-bounce" />
              <span className="font-bold text-base">تحميل</span>
            </button>
          </div>

          {/* Left: Close Button */}
          <div className="flex items-center gap-2 z-10">
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 text-white/70 hover:text-white transition-colors"
            >
              <CloseIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content Viewer */}
        <div className="flex-grow bg-slate-800/50 rounded-b-2xl overflow-hidden flex items-center justify-center min-h-[300px] relative">
          {isImage ? (
            <img
              src={displayUrl}
              alt={fileName}
              className="max-w-full max-h-[70vh] object-contain shadow-2xl"
              onContextMenu={(e) => e.preventDefault()}
            />
          ) : (
            /* Try to render everything else in an iframe. 
               Using Google Docs Viewer is a robust way to handle PDF/Doc/Docx without CORS issues in many cases. 
               If displayUrl is a direct local PDF, Google Viewer might fail if not public, 
               so we can try a direct iframe first if it ends in .pdf, otherwise Google.
               However, for simplicity and "forcing" a view, let's try direct iframe first if it looks like a PDF,
               and if not, maybe just show it.
               
               Actually, let's just use a direct iframe for now as requested for "PDF inside modal".
            */
            <iframe
              src={displayUrl} /* Try direct URL first. browsers handle PDFs natively */
              className="w-full h-full min-h-[60vh] bg-white/5"
              title={fileName}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default AttachmentViewerModal;
