import React, { useEffect, useRef, useState } from 'react';
import { ClockIcon, CloseIcon, SpeakerWaveIcon, SpeakerXMarkIcon } from './icons';
import './public-media.css';

const controlPaths = {
  play: 'M8 5.5v13L19 12 8 5.5Z',
  pause: 'M9 5v14M15 5v14',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  collapse: 'M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5',
  zoom: 'M10 7v6m-3-3h6m2 5 5 5m-4-10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',
};

function ControlIcon({ name }: { name: keyof typeof controlPaths }) {
  return <svg viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={controlPaths[name]} /></svg>;
}

function timestamp(seconds: number) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  return `${minutes}:${String(total % 60).padStart(2, '0')}`;
}

export function PublicVideo({ src, title, poster, autoPlay = false }: { src: string; title: string; poster?: string; autoPlay?: boolean }) {
  const player = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [error, setError] = useState('');
  const [speed, setSpeed] = useState(1);
  const [speedOpen, setSpeedOpen] = useState(false);
  const speedControl = useRef<HTMLDivElement>(null);
  const speedTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!speedOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!speedControl.current?.contains(event.target as Node)) setSpeedOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [speedOpen]);

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(document.fullscreenElement === player.current);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const prior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onEscape);
    return () => {
      window.removeEventListener('keydown', onEscape);
      document.body.style.overflow = prior;
    };
  }, [expanded]);

  function togglePlayback() {
    const element = video.current;
    if (!element) return;
    if (element.paused) {
      setError('');
      void element.play().catch(() => setError('تعذّر تشغيل الفيديو. حاولي مرة أخرى.'));
    } else {
      element.pause();
    }
  }

  async function toggleFullscreen() {
    if (expanded) {
      setExpanded(false);
      return;
    }
    if (document.fullscreenElement === player.current) {
      await document.exitFullscreen();
      return;
    }
    try {
      if (!player.current?.requestFullscreen) throw new Error();
      await player.current.requestFullscreen();
    } catch {
      setExpanded(true);
    }
  }

  return <div ref={player} className={`nawaya-player ${expanded ? 'nawaya-player-expanded' : ''}`} dir="rtl">
    <div className="nawaya-player-stage">
      <video src={src} poster={poster} ref={video} playsInline preload="metadata" autoPlay={autoPlay} aria-label={title}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
        onDurationChange={event => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onError={() => setError('تعذّر تحميل الفيديو.')} />
      {!playing && !error && <button type="button" className="nawaya-player-start" onClick={togglePlayback} aria-label="تشغيل الفيديو" title="تشغيل الفيديو">
        <ControlIcon name="play" />
      </button>}
      {error && <p role="status" className="nawaya-player-error">{error}</p>}
    </div>
    <div className="nawaya-player-controls">
      <input className="nawaya-player-progress" type="range" min="0" max={duration || 1} step="0.1" value={Math.min(time, duration)}
        disabled={!duration} aria-label="موضع التشغيل" dir="ltr" onChange={event => {
          if (!video.current) return;
          video.current.currentTime = Number(event.target.value);
          setTime(video.current.currentTime);
        }} />
      <div className="nawaya-player-actions">
        <button type="button" onClick={togglePlayback} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'} title={playing ? 'إيقاف مؤقت' : 'تشغيل'}>
          <ControlIcon name={playing ? 'pause' : 'play'} />
        </button>
        <button type="button" aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'} title={muted ? 'تشغيل الصوت' : 'كتم الصوت'} onClick={() => {
          if (!video.current) return;
          video.current.muted = !video.current.muted;
          setMuted(video.current.muted);
        }}>{muted ? <SpeakerXMarkIcon /> : <SpeakerWaveIcon />}</button>
        <div ref={speedControl} className="nawaya-player-speed" onKeyDown={event => {
          if (event.key !== 'Escape' || !speedOpen) return;
          event.preventDefault();
          event.stopPropagation();
          setSpeedOpen(false);
          speedTrigger.current?.focus();
        }}>
          <button ref={speedTrigger} type="button" aria-label="سرعة التشغيل" title="سرعة التشغيل"
            aria-expanded={speedOpen} onClick={() => setSpeedOpen(value => !value)}>
            <ClockIcon />
          </button>
          {speedOpen && <div className="nawaya-speed-options" role="group" aria-label="سرعة التشغيل">
            {[0.75, 1, 1.25, 1.5, 2].map(rate => <button key={rate} type="button" aria-pressed={speed === rate}
              onClick={() => {
                if (!video.current) return;
                video.current.playbackRate = rate;
                setSpeed(rate);
                setSpeedOpen(false);
                speedTrigger.current?.focus();
              }}><bdi>{rate}×</bdi>{speed === rate && <span aria-hidden="true">✓</span>}</button>)}
          </div>}
        </div>
        <bdi className="nawaya-player-time">{timestamp(time)} / {timestamp(duration)}</bdi>
        <button type="button" className="nawaya-player-fullscreen" onClick={() => void toggleFullscreen()}
          aria-label={expanded || fullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'} title={expanded || fullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}>
          <ControlIcon name={expanded || fullscreen ? 'collapse' : 'expand'} />
        </button>
      </div>
    </div>
  </div>;
}

export function PublicImagePreview({ src, title, square = false }: { src: string; title: string; square?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  function close() {
    setExpanded(false);
    trigger.current?.focus();
  }

  return <>
    {failed ? <p role="status" className="nawaya-image-unavailable">تعذّر تحميل الصورة.</p> :
      <button type="button" ref={trigger} className="nawaya-image-trigger" data-square={square} aria-label={`تكبير الصورة، ${title}`}
        title="تكبير الصورة" onClick={() => dialog.current?.showModal()}>
        <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
        <span aria-hidden="true"><ControlIcon name="zoom" /></span>
      </button>}
    <dialog ref={dialog} dir="rtl" aria-label={title} className="nawaya-image-dialog" data-expanded={expanded}
      onClose={close} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="nawaya-image-panel">
        <header>
          <h2 dir="auto">{title}</h2>
          <button type="button" onClick={() => setExpanded(value => !value)} aria-pressed={expanded}
            aria-label={expanded ? 'تصغير العرض' : 'ملء الشاشة'} title={expanded ? 'تصغير العرض' : 'ملء الشاشة'}>
            <ControlIcon name={expanded ? 'collapse' : 'expand'} />
          </button>
          <button type="button" aria-label="إغلاق" title="إغلاق" onClick={() => dialog.current?.close()}><CloseIcon /></button>
        </header>
        <img src={src} alt={title} loading="lazy" />
      </div>
    </dialog>
  </>;
}
