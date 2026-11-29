import EmptyState from './EmptyState';

import React from 'react';
import { CloseIcon, InstagramIcon } from './icons';
import { useUser } from '../context/UserContext';

interface InstagramModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const InstagramModal: React.FC<InstagramModalProps> = ({ isOpen, onClose }) => {
  const { drhopeData } = useUser();
  if (!isOpen) return null;

  return (
    <div 
      className="nawaya-modal-backdrop fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4 transition-opacity"
      onClick={onClose}
    >
      <div 
        role="dialog" aria-modal="true" aria-label="بثوث إنستجرام" className="nawaya-modal-panel bg-theme-gradient backdrop-blur-2xl rounded-2xl shadow-2xl w-full max-w-lg border border-violet-500/50 relative flex flex-col text-center max-h-[85vh] sm:max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}
      >
        <header className="p-4 flex justify-between items-center border-b border-violet-500/30 flex-shrink-0">
          <h2 className="text-lg font-bold text-white">بثوث انستجرام</h2>
          <button 
            onClick={onClose} 
            aria-label="إغلاق النافذة"
            className="text-slate-300 bg-slate-800/70 hover:bg-fuchsia-500/80 hover:text-white rounded-full p-2 transition-all duration-300 transform hover:scale-110 shadow-lg border border-slate-600 hover:border-fuchsia-400"
          >
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>
        <div className="p-5 sm:p-7 overflow-y-auto custom-scrollbar flex-grow">
            <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 p-[2px] shadow-lg shadow-pink-500/20 flex items-center justify-center flex-shrink-0">
                <div className="w-full h-full bg-[#1e0b2b] rounded-[14px] flex items-center justify-center">
                    <InstagramIcon className="w-9 h-9 text-pink-400" />
                </div>
            </div>
            <h3 className="text-xl font-bold text-slate-100 mb-1.5">
                اختر البث لمشاهدته
            </h3>
            <p className="text-slate-300 mb-5 text-sm">
                سيتم فتح الرابط في نافذة جديدة لمشاهدة البث المباشر والمسجل.
            </p>
            <div className="space-y-2.5" dir="rtl">
              {drhopeData.instagramLinks.length > 0 ? (
                drhopeData.instagramLinks.map(link => (
                  <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group w-full flex items-center justify-between gap-x-3 bg-gradient-to-r from-purple-900/80 via-pink-900/60 to-purple-950/90 hover:from-purple-800 hover:via-pink-800/80 hover:to-purple-900 text-white py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-[1.01] shadow-md shadow-purple-950/50 border border-fuchsia-500/25 hover:border-fuchsia-400/60"
                  >
                      {/* Icon on the right + spacing + title text */}
                      <div className="flex items-center gap-x-3 min-w-0 flex-grow text-right">
                          <div className="w-8 h-8 rounded-lg bg-pink-500/15 border border-pink-400/30 flex items-center justify-center flex-shrink-0 group-hover:bg-pink-500/30 group-hover:border-pink-300 transition-all duration-200">
                              <InstagramIcon className="w-4.5 h-4.5 text-pink-300 group-hover:text-pink-100 transition-colors" />
                          </div>
                          <span className="font-medium text-white/95 group-hover:text-white text-sm sm:text-base leading-snug break-words">
                              {link.title}
                          </span>
                      </div>

                      {/* Small arrow indicator on the left */}
                      <div className="flex-shrink-0 opacity-40 group-hover:opacity-100 group-hover:-translate-x-1 transition-all duration-200">
                          <svg className="w-4 h-4 text-pink-300 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                      </div>
                  </a>
                ))
              ) : (
                 <EmptyState kind="video" title="لا توجد بثوث منشورة حاليًا" />
              )}
            </div>
        </div>
      </div>
       <style>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(217, 70, 239, 0.4);
          border-radius: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(217, 70, 239, 0.7);
        }
      `}</style>
    </div>
  );
};

export default InstagramModal;
