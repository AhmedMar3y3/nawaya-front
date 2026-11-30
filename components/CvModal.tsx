import React from 'react';
import { CloseIcon } from './icons';
import { useUser } from '../context/UserContext';

interface CvModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CvModal: React.FC<CvModalProps> = ({ isOpen, onClose }) => {
  const { drhopeData } = useUser();
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4 transition-opacity"
      onClick={onClose}
    >
      <div
        className="bg-gradient-to-br from-[#2e0235] via-[#3b0764] to-[#4c1d95] text-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl border border-fuchsia-500/30 relative max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
        style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}
      >
        <header className="p-5 flex justify-between items-center border-b border-white/10 bg-black/20 flex-shrink-0">
          <h2 className="text-lg font-bold text-white">من هي د. هوب</h2>
          <button
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="text-white p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>
        <div className="flex-grow overflow-y-auto">
          {drhopeData.bioHtml ? (
            <div className="p-5 sm:p-6 text-slate-100 text-base leading-loose [&_p]:mb-4 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:font-bold [&_a]:underline [&_ul]:list-disc [&_ul]:pr-5" dir="rtl" dangerouslySetInnerHTML={{ __html: drhopeData.bioHtml }} />
          ) : drhopeData.bio ? (
            <div className="p-5 sm:p-6 text-slate-100 text-base leading-loose whitespace-pre-line" dir="rtl">{drhopeData.bio}</div>
          ) : drhopeData.cvUrl ? (
            <iframe
              src={drhopeData.cvUrl}
              title="CV DRHOPE"
              allow="fullscreen"
              allowFullScreen
              sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-presentation"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">
              <p>لم يتم إضافة السيرة الذاتية بعد.</p>
            </div>
          )}
        </div>
      </div>
      <style>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
};

export default CvModal;
