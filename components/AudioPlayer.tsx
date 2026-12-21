
import React, { useState, useRef, useEffect } from 'react';

const PlayIcon = ({ className }: { className?: string }) => (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
        <path d="M8 5v14l11-7z" />
    </svg>
);

const PauseIcon = ({ className }: { className?: string }) => (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
        <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
    </svg>
);

const MuteIcon = ({ className }: { className?: string }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
    </svg>
);

const VolumeIcon = ({ className }: { className?: string }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
    </svg>
);


const BAR_COUNT = 72;
const WAVE_H = 64; // ارتفاع منطقة الموجة بالبكسل
// منحنى جرسي: الأعمدة كبيرة في المنتصف وتصغر نحو الأطراف حتى تصير نقاطًا (على نمط موجة الريل)
const ENV: number[] = Array.from({ length: BAR_COUNT }, (_, i) => {
    const x = ((i + 0.5) / BAR_COUNT) * 2 - 1;
    return Math.exp(-Math.pow(x / 0.55, 2));
});
// موجة تقريبية ثابتة تظهر قبل اكتمال حساب الموجة الحقيقية أو إن تعذّر حسابها
const placeholderPeaks = (): number[] =>
    Array.from({ length: BAR_COUNT }, (_, i) => 0.22 + 0.5 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21 + 1.3)));

// موجة حقيقية: نفكّ ترميز الصوت بتردد منخفض (8 كيلوهرتز، قناة واحدة) فيبقى الاستهلاك قليلًا حتى للملفات الطويلة.
// نجاح الطلب هنا يعني أن الخادم يسمح بقراءة الملف (CORS)، وعندها نفعّل الموجة الحية مع الصوت.
const computePeaks = async (src: string): Promise<number[] | null> => {
    try {
        const res = await fetch(src);
        if (!res.ok) { console.warn('[AudioPlayer] waveform: HTTP', res.status); return null; }
        const buf = await res.arrayBuffer();
        const Ctx: typeof OfflineAudioContext | undefined =
            (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
        if (!Ctx) return null;
        const ctx = new Ctx(1, 8000, 8000);
        const decoded: AudioBuffer = await new Promise((resolve, reject) => {
            const p = ctx.decodeAudioData(buf, resolve, reject);
            if (p && typeof (p as Promise<AudioBuffer>).then === 'function') (p as Promise<AudioBuffer>).then(resolve, reject);
        });
        const data = decoded.getChannelData(0);
        const size = Math.max(1, Math.floor(data.length / BAR_COUNT));
        const out: number[] = [];
        for (let b = 0; b < BAR_COUNT; b++) {
            let sum = 0;
            const start = b * size;
            const end = Math.min(data.length, start + size);
            for (let i = start; i < end; i++) sum += data[i] * data[i];
            out.push(Math.sqrt(sum / Math.max(1, end - start)));
        }
        const max = Math.max(...out, 1e-6);
        return out.map(v => Math.min(1, Math.pow(v / max, 0.7)));
    } catch (err) {
        console.warn('[AudioPlayer] waveform fallback (الموجة الاحتياطية):', err);
        return null;
    }
};

interface AudioPlayerProps {
    src: string;
    className?: string;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ src, className = '' }) => {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [peaks, setPeaks] = useState<number[]>(placeholderPeaks);
    // true فقط بعد نجاح قراءة الملف (الخادم يسمح CORS): عندها تتحرك الأعمدة مع الصوت الحقيقي
    const [liveOk, setLiveOk] = useState(false);
    useEffect(() => { peaksRef.current = peaks; }, [peaks]);
    const rootRef = useRef<HTMLDivElement>(null);
    const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const sourcedElRef = useRef<HTMLAudioElement | null>(null);
    const rafRef = useRef<number>(0);
    const peaksRef = useRef<number[]>([]);

    // نحسب الموجة الحقيقية فقط حين يظهر المشغّل فعلًا على الشاشة (بطاقة الورشة المفتوحة)
    useEffect(() => {
        const el = rootRef.current;
        if (!el || !src) return;
        let cancelled = false;
        let started = false;
        const run = () => {
            if (started) return;
            started = true;
            computePeaks(src).then(p => { if (!cancelled && p) { setPeaks(p); setLiveOk(true); } });
        };
        if (typeof IntersectionObserver === 'undefined') { run(); return () => { cancelled = true; }; }
        const io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { run(); io.disconnect(); } }, { threshold: 0.1 });
        io.observe(el);
        return () => { cancelled = true; io.disconnect(); };
    }, [src]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const updateTime = () => {
            if (!isDragging) setCurrentTime(audio.currentTime);
        };
        const updateDuration = () => setDuration(audio.duration);
        const onEnded = () => setIsPlaying(false);
        // إن فشل التشغيل بعد تفعيل وضع CORS نرجع للوضع العادي بلا موجة حية فلا ينقطع الصوت
        const onError = () => { if (liveOk) setLiveOk(false); };

        audio.addEventListener('timeupdate', updateTime);
        audio.addEventListener('loadedmetadata', updateDuration);
        audio.addEventListener('ended', onEnded);
        audio.addEventListener('error', onError);

        return () => {
            audio.removeEventListener('timeupdate', updateTime);
            audio.removeEventListener('loadedmetadata', updateDuration);
            audio.removeEventListener('ended', onEnded);
            audio.removeEventListener('error', onError);
        };
    }, [isDragging, liveOk]);

    // الموجة الحية: نقرأ أطياف الصوت الفعلية أثناء التشغيل ونحرّك الأعمدة بها
    useEffect(() => {
        const audio = audioRef.current;
        if (!isPlaying || !liveOk || !audio) return;
        try {
            if (!audioCtxRef.current) {
                const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
                if (!AC) return;
                audioCtxRef.current = new AC();
            }
            const ctx = audioCtxRef.current!;
            if (ctx.state === 'suspended') void ctx.resume();
            if (sourcedElRef.current !== audio) {
                const source = ctx.createMediaElementSource(audio);
                const analyser = ctx.createAnalyser();
                analyser.fftSize = 128; // 64 نطاقًا ترددًا (نستعمل أول 56)
                analyser.smoothingTimeConstant = 0.78;
                source.connect(analyser);
                analyser.connect(ctx.destination);
                analyserRef.current = analyser;
                sourcedElRef.current = audio;
            }
        } catch (err) {
            console.warn('[AudioPlayer] live waveform unavailable:', err);
            return;
        }
        const analyser = analyserRef.current;
        if (!analyser) return;
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
            analyser.getByteFrequencyData(data);
            for (let i = 0; i < BAR_COUNT; i++) {
                const el = barRefs.current[i];
                if (!el) continue;
                // المنتصف = الترددات المنخفضة (الأقوى في الصوت البشري) والأطراف = الأعلى، فيتكوّن الشكل المتماثل طبيعيًا
                const d = Math.abs(((i + 0.5) / BAR_COUNT) * 2 - 1);
                const bin = Math.min(data.length - 1, Math.floor(d * data.length * 0.5));
                const v = Math.min(1, (data[bin] / 255) * 1.3);
                el.style.height = `${Math.max(4, ENV[i] * (0.1 + 0.9 * v) * WAVE_H).toFixed(1)}px`;
            }
            rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(rafRef.current);
            barRefs.current.forEach((el, i) => { if (el) el.style.height = `${Math.max(4, ENV[i] * (0.2 + 0.8 * peaksRef.current[i]) * WAVE_H)}px`; });
        };
    }, [isPlaying, liveOk]);

    useEffect(() => () => { try { audioCtxRef.current?.close(); } catch { /* ignore */ } }, []);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play();
        }
        setIsPlaying(!isPlaying);
    };

    const toggleMute = () => {
        if (!audioRef.current) return;
        const newMuted = !isMuted;
        setIsMuted(newMuted);
        audioRef.current.muted = newMuted;
        if (newMuted) setVolume(0);
        else setVolume(1);
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const time = Number(e.target.value);
        setCurrentTime(time);
        if (audioRef.current) {
            audioRef.current.currentTime = time;
        }
    };

    const formatTime = (time: number) => {
        if (isNaN(time)) return "00:00";
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    };

    // Calculate progress percentage for slider background
    const progressPercent = duration ? (currentTime / duration) * 100 : 0;

    return (
        <div
            ref={rootRef}
            className={`bg-slate-900/80 backdrop-blur rounded-xl p-3 border border-slate-700/50 flex flex-col gap-2 select-none ${className}`}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
        >
            {/* Hidden audio element — no native controls so URL stays invisible.
                crossOrigin يُفعَّل فقط حين يسمح الخادم بذلك، ليقرأ المتصفح الصوت ويحرّك الموجة. */}
            <audio
                key={liveOk ? 'live' : 'plain'}
                ref={audioRef}
                src={src}
                crossOrigin={liveOk ? 'anonymous' : undefined}
                preload="metadata"
                controlsList="nodownload nofullscreen noremoteplayback"
                onContextMenu={(e) => e.preventDefault()}
                draggable={false}
                style={{ display: 'none' }}
            />
            <style>{`@keyframes ap-wave { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(0.42); } }`}</style>
            <div className="flex items-center gap-3">
                <button
                    onClick={togglePlay}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-gradient-to-tr from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white shadow-lg transition-transform transform hover:scale-105 flex-shrink-0"
                >
                    {isPlaying ? <PauseIcon className="w-5 h-5" /> : <PlayIcon className="w-5 h-5 ml-0.5" />}
                </button>

                <div className="flex-grow flex flex-col justify-center gap-1">
                    <div className="flex justify-between items-center text-[10px] text-slate-400 font-medium px-0.5">
                        <span>{formatTime(currentTime)}</span>
                        <span>{formatTime(duration)}</span>
                    </div>

                    <div className="relative w-full h-16 cursor-pointer group" dir="ltr">
                        {/* شريط التمرير غير المرئي: للنقر والسحب والانتقال في الصوت */}
                        <input
                            type="range"
                            min={0}
                            max={duration || 0}
                            step="any"
                            value={currentTime}
                            onChange={handleSeek}
                            onMouseDown={() => setIsDragging(true)}
                            onMouseUp={() => setIsDragging(false)}
                            onTouchStart={() => setIsDragging(true)}
                            onTouchEnd={() => setIsDragging(false)}
                            aria-label="التقدّم في الملف الصوتي"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        {/* الموجة الصوتية: ما سُمع بلون الموقع وما بقي بلون خافت */}
                        <div className="absolute inset-0 flex items-center gap-[3px] pointer-events-none" aria-hidden="true">
                            {peaks.map((p, i) => {
                                const played = (i + 0.5) / peaks.length <= progressPercent / 100;
                                return (
                                    <span
                                        key={i}
                                        ref={el => { barRefs.current[i] = el; }}
                                        className={`flex-1 min-w-[2px] rounded-[2px] origin-center transition-colors duration-150 ${played ? 'bg-fuchsia-500' : 'bg-slate-500'}`}
                                        style={{
                                            height: `${Math.max(4, ENV[i] * (0.2 + 0.8 * p) * WAVE_H)}px`,
                                            // موجة جمالية احتياطية إن لم تتوفر قراءة الصوت الحقيقي
                                            animation: isPlaying && !liveOk ? `ap-wave ${0.55 + (i % 7) * 0.09}s ease-in-out ${(i % 11) * -0.13}s infinite` : 'none',
                                        }}
                                    />
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button onClick={toggleMute} className="text-slate-400 hover:text-white transition-colors">
                        {isMuted ? <MuteIcon className="w-5 h-5" /> : <VolumeIcon className="w-5 h-5" />}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AudioPlayer;
