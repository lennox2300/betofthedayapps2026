import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize2, Shield } from 'lucide-react';

interface CustomAudioPlayerProps {
  src: string | undefined;
}

export const CustomAudioPlayer: React.FC<CustomAudioPlayerProps> = ({ src }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    // Reset state on src change
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [src]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(err => console.log('Playback error:', err));
      setIsPlaying(true);
    }
  };

  const onTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const onLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (!src) return null;

  return (
    <div className="rounded-xl border border-[#0d6b41]/35 bg-[#061e14]/90 p-3.5 backdrop-blur-sm shadow-lg overflow-hidden relative">
      <audio
        ref={audioRef}
        src={src}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={onLoadedMetadata}
        onEnded={() => setIsPlaying(false)}
        preload="metadata"
      />
      
      {/* Top Banner with Bet of the day logo / text */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#0d6b41]/20">
        <div className="flex items-center gap-1.5 select-none">
          <span className="w-1.5 h-1.5 bg-[#ffdf00] rounded-full animate-pulse"></span>
          <span className="text-[8px] font-mono font-black uppercase text-[#ffdf00] tracking-widest flex items-center gap-1">
            🟢 BET OF THE DAY <span className="text-[7.5px] font-light text-gray-400">AUDIO-EXPERT</span>
          </span>
        </div>
        <span className="text-[7.5px] font-mono text-gray-500 uppercase tracking-wider">Note de l'Analyste</span>
      </div>

      <div className="flex items-center gap-3">
        {/* Play / Pause button */}
        <button
          type="button"
          onClick={togglePlay}
          className="w-8 h-8 rounded-full bg-[#ffdf00] hover:bg-[#ffe74c] text-black flex items-center justify-center transition shadow-md cursor-pointer shrink-0"
        >
          {isPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="ml-0.5" />}
        </button>

        {/* Timelines and tracking */}
        <div className="flex-grow space-y-1">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1 bg-[#103023] rounded-lg appearance-none cursor-pointer accent-[#ffdf00] focus:ring-0 focus:outline-none"
            style={{
              background: `linear-gradient(to right, #ffdf00 0%, #ffdf00 ${
                duration ? (currentTime / duration) * 100 : 0
              }%, #103023 ${duration ? (currentTime / duration) * 100 : 0}%, #103023 100%)`,
            }}
          />
          <div className="flex justify-between text-[8.5px] text-gray-400 font-mono select-none">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Volume controls */}
        <button
          type="button"
          onClick={toggleMute}
          className="text-gray-400 hover:text-white transition p-1.5 focus:outline-none shrink-0"
        >
          {isMuted ? <VolumeX size={14} className="text-red-400" /> : <Volume2 size={14} className="text-[#ffdf00]/80" />}
        </button>
      </div>
    </div>
  );
};

interface CustomVideoPlayerProps {
  src: string | undefined;
}

export const CustomVideoPlayer: React.FC<CustomVideoPlayerProps> = ({ src }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [src]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().catch(err => console.log('Video playback error:', err));
      setIsPlaying(true);
    }
  };

  const onTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const onLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleFullscreen = () => {
    if (videoRef.current) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      } else if ((videoRef.current as any).webkitRequestFullscreen) {
        (videoRef.current as any).webkitRequestFullscreen();
      } else if ((videoRef.current as any).msRequestFullscreen) {
        (videoRef.current as any).msRequestFullscreen();
      }
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (!src) return null;

  return (
    <div className="rounded-xl border border-[#0d6b41]/40 bg-black/95 relative shadow-xl overflow-hidden group">
      
      {/* Premium overlay branding */}
      <div className="absolute top-0 inset-x-0 bg-gradient-to-b from-black/80 to-transparent p-3 flex items-center justify-between z-10 transition-opacity duration-300 group-hover:opacity-100 opacity-90 select-none">
        <div className="flex items-center gap-1.5">
          <Shield size={10} className="text-[#ffdf00] shrink-0" />
          <span className="text-[8px] font-mono font-black text-white uppercase tracking-widest flex items-center gap-1">
            🟢 BET OF THE DAY <span className="text-[#ffdf00]">ANALYSE VIDÉO</span>
          </span>
        </div>
        <span className="text-[7.5px] font-mono text-gray-400 bg-black/50 px-2 py-0.5 rounded border border-white/5 uppercase">
          Flux Sécurisé
        </span>
      </div>

      {/* Actual Video Tag */}
      <video
        ref={videoRef}
        src={src}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={onLoadedMetadata}
        onEnded={() => setIsPlaying(false)}
        onClick={togglePlay}
        playsInline
        className="w-full h-auto max-h-[380px] object-contain cursor-pointer block"
        preload="metadata"
      />

      {/* Custom Bottom controls banner */}
      <div className="bg-[#031d12]/95 border-t border-[#0d6b41]/30 p-2.5 flex items-center gap-3 select-none">
        
        {/* Miniature Play/Pause */}
        <button
          type="button"
          onClick={togglePlay}
          className="text-white hover:text-[#ffdf00] transition focus:outline-none shrink-0 cursor-pointer"
        >
          {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
        </button>

        {/* Current / duration micro indicators */}
        <span className="text-[8.5px] text-gray-400 font-mono shrink-0 select-none">
          {formatTime(currentTime)}
        </span>

        {/* Flat style timeline slider */}
        <div className="flex-grow">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1 bg-[#103023] rounded-lg appearance-none cursor-pointer accent-[#ffdf00] focus:ring-0 focus:outline-none"
            style={{
              background: `linear-gradient(to right, #ffdf00 0%, #ffdf00 ${
                duration ? (currentTime / duration) * 100 : 0
              }%, #103023 ${duration ? (currentTime / duration) * 100 : 0}%, #103023 100%)`,
            }}
          />
        </div>

        {/* Duration */}
        <span className="text-[8.5px] text-gray-400 font-mono shrink-0 select-none">
          {formatTime(duration)}
        </span>

        {/* Quiet audio mute */}
        <button
          type="button"
          onClick={toggleMute}
          className="text-gray-400 hover:text-white transition focus:outline-none shrink-0"
        >
          {isMuted ? <VolumeX size={13} className="text-red-400" /> : <Volume2 size={13} />}
        </button>

        {/* Fullscreen Button */}
        <button
          type="button"
          onClick={handleFullscreen}
          className="text-gray-400 hover:text-[#ffdf00] transition focus:outline-none shrink-0 cursor-pointer"
          title="Plein Écran"
        >
          <Maximize2 size={13} />
        </button>
      </div>

    </div>
  );
};
