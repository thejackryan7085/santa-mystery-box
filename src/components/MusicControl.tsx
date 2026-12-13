import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Snowflake } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

interface MusicControlProps {
  isPlaying: boolean;
  onToggle: (playing: boolean) => void;
}

export const MusicControl: React.FC<MusicControlProps> = ({ isPlaying, onToggle }) => {
  const [volume, setVolume] = useState<number>(() => audioEngine.getVolume());
  const [showVolume, setShowVolume] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showVolume) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowVolume(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowVolume(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [showVolume]);

  const handleToggle = () => {
    const next = audioEngine.toggleMusic();
    onToggle(next);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVol = parseFloat(e.target.value);
    setVolume(nextVol);
    audioEngine.setVolume(nextVol);
  };

  return (
    <div ref={containerRef} className="relative flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={isPlaying}
        className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 sm:gap-2 rounded-full border px-3.5 sm:px-4 text-xs sm:text-sm font-medium backdrop-blur-md transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A] ${
          isPlaying
            ? 'border-[#E9D29A]/65 bg-[#102B4C]/75 text-[#F8FCFF] shadow-[inset_0_1px_0_rgba(233,210,154,0.28),0_6px_22px_rgba(233,210,154,0.18)]'
            : 'border-[#E9D29A]/25 bg-[#071426]/68 text-[#C9D8E8] shadow-[inset_0_1px_0_rgba(248,252,255,0.08),0_4px_16px_rgba(4,10,20,0.45)] hover:border-[#E9D29A]/50 hover:text-[#F8FCFF]'
        }`}
      >
        {isPlaying ? (
          <Volume2 className="h-4 w-4 shrink-0 text-[#E9D29A]" aria-hidden="true" />
        ) : (
          <VolumeX className="h-4 w-4 shrink-0 text-[#A8DDF5]" aria-hidden="true" />
        )}
        <span>Music:</span>
        <span className={isPlaying ? 'text-[#E9D29A] font-semibold' : 'text-[#A8DDF5] font-semibold'}>
          {isPlaying ? 'ON' : 'OFF'}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setShowVolume((prev) => !prev)}
        aria-expanded={showVolume}
        aria-pressed={showVolume}
        aria-label="Adjust music volume"
        title="Volume controls"
        className={`inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.94] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A] ${
          showVolume
            ? 'border-[#E9D29A]/70 bg-[#102B4C]/80 text-[#E9D29A] shadow-[inset_0_1px_0_rgba(233,210,154,0.28),0_6px_22px_rgba(233,210,154,0.2)]'
            : 'border-[#E9D29A]/25 bg-[#071426]/68 text-[#A8DDF5] shadow-[inset_0_1px_0_rgba(248,252,255,0.08),0_4px_16px_rgba(4,10,20,0.45)] hover:border-[#E9D29A]/50 hover:text-[#E9D29A]'
        }`}
      >
        <Snowflake className="h-4 w-4" aria-hidden="true" />
      </button>

      {showVolume && (
        <div className="absolute right-0 top-[52px] z-40 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-[#E9D29A]/30 bg-[#071426]/92 px-4 py-3 shadow-[inset_0_1px_0_rgba(233,210,154,0.2),0_20px_50px_rgba(3,9,20,0.78)] backdrop-blur-xl">
          <span className="text-xs font-medium text-[#C9D8E8] whitespace-nowrap">Volume</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={handleVolumeChange}
            aria-label="Music volume slider"
            className="h-2 w-24 sm:w-28 accent-[#E9D29A] cursor-pointer"
          />
          <span className="w-9 text-right text-xs font-mono-tabular text-[#E9D29A]">
            {Math.round(volume * 100)}%
          </span>
        </div>
      )}
    </div>
  );
};
