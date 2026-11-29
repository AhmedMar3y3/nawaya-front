import React, { useEffect, useState } from 'react';
import { CloseIcon, CollectionIcon, PlayCircleIcon } from './icons';
import { useUser } from '../context/UserContext';
import { getEmbedUrl } from '../utils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

type Folder = NonNullable<ReturnType<typeof useUser>['drhopeData']['workshopMedia']>[number];
type Video = Folder['videos'][number];

const WorkshopMediaModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { drhopeData } = useUser();
  const folders = (drhopeData.workshopMedia || []).filter(f => (f.videos?.length || 0) + (f.photos?.length || 0) > 0);
  const [folder, setFolder] = useState<Folder | null>(null);
  const [tab, setTab] = useState<'videos' | 'photos'>('videos');
  const [video, setVideo] = useState<Video | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) { setFolder(null); setVideo(null); setPhoto(null); }
  }, [isOpen]);

  if (!isOpen) return null;

  const openFolder = (f: Folder) => {
    setFolder(f);
    const hasVideos = (f.videos?.length || 0) > 0;
    setTab(hasVideos ? 'videos' : 'photos');
    setVideo(hasVideos ? f.videos[0] : null);
  };

  const renderPlayer = () => {
    if (!video) return null;
    const lower = video.url.toLowerCase();
    const direct = video.type === 'real_video' || lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.ogg');
    return direct
      ? <video controls className="w-full h-full" src={video.url} key={video.url} />
      : <iframe className="w-full h-full" src={getEmbedUrl(video.url)} key={video.url} title={video.title} frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-theme-gradient backdrop-blur-2xl rounded-lg shadow-2xl w-full max-w-3xl border border-violet-500/50 relative max-h-[88vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
        style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}
        dir="rtl"
      >
        <header className="p-4 flex justify-between items-center border-b border-violet-500/30 flex-shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {folder && (
              <button onClick={() => { setFolder(null); setVideo(null); }} className="text-xs font-bold text-fuchsia-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-full px-3 py-1.5 flex-shrink-0">
                ← كل الورش
              </button>
            )}
            <h2 className="text-lg font-bold text-white truncate">{folder ? folder.title : 'فيديوهات وصور الورش'}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="text-slate-300 bg-slate-800/70 hover:bg-fuchsia-500/80 hover:text-white rounded-full p-2 transition-all duration-300 flex-shrink-0"
          >
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>

        <div className="p-4 sm:p-5 overflow-y-auto">
          {!folder ? (
            folders.length === 0 ? (
              <p className="text-center text-slate-400 py-8">لم يتم إضافة محتوى الورش بعد.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {folders.map(f => (
                  <button key={f.id} onClick={() => openFolder(f)} className="flex items-center gap-4 text-right bg-white/5 hover:bg-white/10 border border-violet-500/20 hover:border-fuchsia-400/40 rounded-xl p-3 transition-all group">
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-slate-800 flex items-center justify-center flex-shrink-0">
                      {(f.cover || f.photos?.[0])
                        ? <img src={f.cover || f.photos[0]} alt="" className="w-full h-full object-cover" loading="lazy" />
                        : <CollectionIcon className="w-8 h-8 text-fuchsia-400" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-white text-sm leading-snug">{f.title}</div>
                      <div className="text-xs text-slate-400 mt-1">
                        {(f.videos?.length || 0) > 0 && <span>{f.videos.length} فيديو</span>}
                        {(f.videos?.length || 0) > 0 && (f.photos?.length || 0) > 0 && <span> · </span>}
                        {(f.photos?.length || 0) > 0 && <span>{f.photos.length} صورة</span>}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )
          ) : (
            <>
              {(folder.videos?.length || 0) > 0 && (folder.photos?.length || 0) > 0 && (
                <div className="flex gap-2 mb-4">
                  {([['videos', 'الفيديوهات'], ['photos', 'الصور']] as const).map(([k, label]) => (
                    <button key={k} onClick={() => setTab(k)}
                      className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${tab === k ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white' : 'bg-slate-800/80 text-slate-300 border border-violet-500/20 hover:bg-slate-700'}`}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
              {tab === 'videos' && (folder.videos?.length || 0) > 0 && (
                <>
                  <div className="aspect-video bg-black rounded-lg overflow-hidden">{renderPlayer()}</div>
                  {folder.videos.length > 1 && (
                    <div className="mt-4 flex flex-wrap justify-center gap-3">
                      {folder.videos.map(v => (
                        <button key={v.id} onClick={() => setVideo(v)}
                          className={`flex items-center gap-x-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all ${video?.id === v.id ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white' : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-violet-500/20'}`}>
                          <PlayCircleIcon className="w-5 h-5" />
                          <span>{v.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
              {tab === 'photos' && (folder.photos?.length || 0) > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {folder.photos.map((src, i) => (
                    <button key={i} onClick={() => setPhoto(src)} className="aspect-square bg-slate-800 rounded-lg overflow-hidden hover:scale-105 transition-transform">
                      <img src={src} alt={`${folder.title} ${i + 1}`} className="w-full h-full object-cover" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {photo && (
        <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4" onClick={e => { e.stopPropagation(); setPhoto(null); }}>
          <img src={photo} alt="" className="max-w-full max-h-full rounded-lg" />
        </div>
      )}
      <style>{`@keyframes fade-in-up{from{opacity:0;transform:translateY(20px) scale(.95)}to{opacity:1;transform:translateY(0) scale(1)}}`}</style>
    </div>
  );
};

export default WorkshopMediaModal;
