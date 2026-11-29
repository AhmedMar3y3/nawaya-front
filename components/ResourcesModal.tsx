import React, { useEffect, useState } from 'react';
import { CloseIcon, DocumentTextIcon, PlayCircleIcon, LinkIcon } from './icons';
import { useUser } from '../context/UserContext';
import { getEmbedUrl, safeExternalUrl } from '../utils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

type Resource = NonNullable<ReturnType<typeof useUser>['drhopeData']['resources']>[number];
type Block = Resource['blocks'][number];

const TYPE_LABEL: Record<Block['type'], string> = { text: 'نص', video: 'فيديو', image: 'صور', file: 'ملف', link: 'رابط' };

const ResourcesModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { drhopeData } = useUser();
  const items = (drhopeData.resources || []).filter(r => r.title);
  const [item, setItem] = useState<Resource | null>(null);

  useEffect(() => { if (!isOpen) setItem(null); }, [isOpen]);
  if (!isOpen) return null;

  const renderBlock = (b: Block, i: number) => {
    const url = b.url || '';
    switch (b.type) {
      case 'text':
        return b.text ? <p key={i} className="text-slate-100 leading-loose whitespace-pre-line">{b.text}</p> : null;
      case 'video': {
        if (!url) return null;
        const l = url.toLowerCase();
        const direct = l.endsWith('.mp4') || l.endsWith('.webm') || l.endsWith('.ogg');
        return (
          <div key={i}>
            {b.title && <div className="text-sm font-bold text-fuchsia-300 mb-2">{b.title}</div>}
            <div className="aspect-video bg-black rounded-lg overflow-hidden">
              {direct ? <video controls className="w-full h-full" src={url} />
                : <iframe className="w-full h-full" src={getEmbedUrl(url)} title={b.title || 'فيديو'} frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />}
            </div>
          </div>
        );
      }
      case 'image':
        return url ? (
          <figure key={i}>
            <img src={url} alt={b.title || ''} className="w-full rounded-lg" loading="lazy" />
            {b.title && <figcaption className="text-xs text-slate-400 mt-1 text-center">{b.title}</figcaption>}
          </figure>
        ) : null;
      case 'file':
      case 'link': {
        const href = safeExternalUrl(url);
        if (href === '#') return null;
        const isFile = b.type === 'file';
        return (
          <a key={i} href={href} target="_blank" rel="noopener noreferrer" {...(isFile ? { download: '' } : {})}
            className="flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-violet-500/30 hover:border-fuchsia-400/50 rounded-xl p-3 transition-colors">
            {isFile ? <DocumentTextIcon className="w-6 h-6 text-pink-400 flex-shrink-0" /> : <LinkIcon className="w-6 h-6 text-pink-400 flex-shrink-0" />}
            <span className="flex-grow font-bold text-white text-sm">{b.title || (isFile ? 'تحميل الملف' : 'فتح الرابط')}</span>
            <span className="text-xs font-bold text-fuchsia-300 flex-shrink-0">{isFile ? 'تحميل' : 'فتح'}</span>
          </a>
        );
      }
      default:
        return null;
    }
  };

  const typesOf = (r: Resource) => Array.from(new Set((r.blocks || []).map(b => b.type)));

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-theme-gradient backdrop-blur-2xl rounded-lg shadow-2xl w-full max-w-2xl border border-violet-500/50 relative max-h-[88vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
        style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}
        dir="rtl"
      >
        <header className="p-4 flex justify-between items-center border-b border-violet-500/30 flex-shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {item && (
              <button onClick={() => setItem(null)} className="text-xs font-bold text-fuchsia-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-full px-3 py-1.5 flex-shrink-0">← الكل</button>
            )}
            <h2 className="text-lg font-bold text-white truncate">{item ? item.title : 'تمارين ومحتوى'}</h2>
          </div>
          <button onClick={onClose} aria-label="إغلاق النافذة" className="text-slate-300 bg-slate-800/70 hover:bg-fuchsia-500/80 hover:text-white rounded-full p-2 transition-all duration-300 flex-shrink-0">
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>

        <div className="p-4 sm:p-5 overflow-y-auto">
          {!item ? (
            items.length === 0 ? (
              <p className="text-center text-slate-400 py-8">سيتم إضافة المحتوى قريبًا.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {items.map(r => (
                  <button key={r.id} onClick={() => setItem(r)} className="flex items-center gap-4 text-right bg-white/5 hover:bg-white/10 border border-violet-500/20 hover:border-fuchsia-400/40 rounded-xl p-3 transition-all">
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-slate-800 flex items-center justify-center flex-shrink-0">
                      {r.cover ? <img src={r.cover} alt="" className="w-full h-full object-cover" loading="lazy" /> : <PlayCircleIcon className="w-8 h-8 text-fuchsia-400" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-white text-sm leading-snug">{r.title}</div>
                      {r.description && <div className="text-xs text-slate-400 mt-1 line-clamp-2">{r.description}</div>}
                      <div className="text-[11px] text-fuchsia-300 mt-1">{typesOf(r).map(t => TYPE_LABEL[t]).join(' · ')}</div>
                    </div>
                  </button>
                ))}
              </div>
            )
          ) : (
            <div className="flex flex-col gap-4">
              {item.description && <p className="text-slate-300 text-sm leading-relaxed">{item.description}</p>}
              {(item.blocks || []).map(renderBlock)}
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes fade-in-up{from{opacity:0;transform:translateY(20px) scale(.95)}to{opacity:1;transform:translateY(0) scale(1)}}`}</style>
    </div>
  );
};

export default ResourcesModal;
