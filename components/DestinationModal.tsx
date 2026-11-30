import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from './icons';

interface Props { title: string; onClose: () => void; children: React.ReactNode; Icon?: React.ComponentType<{ className?: string }>; bare?: boolean }

const DestinationModal: React.FC<Props> = ({ title, onClose, children, Icon, bare = false }) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = previous; };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-[100] p-3 sm:p-4" onClick={onClose}>
      <div
        role="dialog" aria-modal="true" aria-label={title} dir="rtl"
        className="bg-theme-gradient text-slate-200 rounded-2xl shadow-2xl w-full max-w-lg border border-fuchsia-500/50 relative flex flex-col max-h-[calc(100dvh-1.5rem)] overflow-hidden"
        style={bare ? { maxWidth: '64rem' } : undefined}
        onClick={e => e.stopPropagation()}
      >
        {!bare && <header className="p-5 flex justify-between items-center border-b border-white/10 bg-black/20 flex-shrink-0">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">{Icon && <Icon className="w-6 h-6 text-fuchsia-400" />}{title}</h2>
          <button
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="text-white p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>}
        {bare
          ? <div className="flex flex-col flex-1 min-h-0">{children}</div>
          : <div className="overflow-y-auto custom-scrollbar flex-grow text-slate-200 p-5 sm:p-6">{children}</div>}
      </div>
    </div>,
    document.body
  );
};

export default DestinationModal;
