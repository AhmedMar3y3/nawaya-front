import EmptyState from './EmptyState';
import { PublicVideo } from './PublicMedia';

import React, { useState, useEffect } from 'react';
import { DrhopeData } from '../types';
import { CloseIcon, PlayCircleIcon, LinkIcon } from './icons';
import { useUser } from '../context/UserContext';
import { getEmbedUrl } from '../utils';

interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const VideoModal: React.FC<VideoModalProps> = ({ isOpen, onClose }) => {
  const { drhopeData } = useUser();
  const [selectedVideo, setSelectedVideo] = useState<DrhopeData['videos'][0] | null>(null);

  useEffect(() => {
    if (isOpen && drhopeData.videos && drhopeData.videos.length > 0) {
      if (!selectedVideo) {
        setSelectedVideo(drhopeData.videos[0]);
      }
    } else if (!isOpen) {
      setSelectedVideo(null);
    }
  }, [isOpen, drhopeData.videos, selectedVideo]);

  if (!isOpen) return null;

  const renderContent = () => {
    if (!selectedVideo) {
      return (
        <EmptyState kind="video" title="لا توجد فيديوهات منشورة حاليًا" />
      );
    }

    const { url, type } = selectedVideo;
    const lowerUrl = url.toLowerCase();

    // Explicit server video type or direct video file extension
    const isDirectVideo = type === 'real_video' ||
      lowerUrl.endsWith('.mp4') ||
      lowerUrl.endsWith('.webm') ||
      lowerUrl.endsWith('.ogg');

    if (isDirectVideo) {
      return (
        <PublicVideo key={url} src={url} title={selectedVideo.title || 'فيديو'} autoPlay />
      );
    }

    // Embed content (YouTube, Drive, etc.)
    const embedUrl = getEmbedUrl(url);
    return (
      <iframe
        className="aspect-video w-full rounded-lg"
        src={embedUrl}
        title="Video player"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        key={embedUrl}
      ></iframe>
    );
  };

  return (
    <div
      className="nawaya-modal-backdrop fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4 transition-opacity"
      onClick={onClose}
    >
      <div
        role="dialog" aria-modal="true" aria-label="عرض الفيديو" className="nawaya-modal-panel bg-theme-gradient backdrop-blur-2xl rounded-lg shadow-2xl w-full max-w-3xl border border-violet-500/50 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'fade-in-up 0.3s ease-out forwards' }}
      >
        <header className="p-4 flex justify-between items-center border-b border-violet-500/30">
          <h2 className="text-lg font-bold text-white">عرض الفيديو</h2>
          <button
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="text-slate-300 bg-slate-800/70 hover:bg-fuchsia-500/80 hover:text-white rounded-full p-2 transition-all duration-300 transform hover:scale-110 shadow-lg border border-slate-600 hover:border-fuchsia-400"
          >
            <CloseIcon className="w-6 h-6" />
          </button>
        </header>
        <div className="p-4">
          <div className="bg-black rounded-lg flex items-center justify-center">
            {renderContent()}
          </div>
          {drhopeData.videos && drhopeData.videos.length > 1 && (
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {drhopeData.videos.map(video => (
                <button
                  key={video.id}
                  onClick={() => setSelectedVideo(video)}
                  className={`flex items-center gap-x-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all duration-300 transform hover:scale-105 shadow-md ${selectedVideo?.id === video.id
                    ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white border-none'
                    : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-violet-500/20'
                    }`}
                >
                  {video.type === 'real_video' ? (
                    <>
                      <PlayCircleIcon className="w-5 h-5 text-fuchsia-400" />
                      <span>{video.title}</span>
                      <span className="text-[10px] bg-teal-500/20 text-teal-400 px-1.5 py-0.5 rounded border border-teal-500/30 ml-1">HD</span>
                    </>
                  ) : (
                    <>
                      <LinkIcon className="w-4 h-4 text-violet-400" />
                      <span>{video.title}</span>
                    </>
                  )}
                </button>
              ))}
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

export default VideoModal;
