import React, { useState } from 'react';
import { Volume2, VolumeX, Snowflake } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

interface MusicControlProps {
  isPlaying: boolean;
  onToggle: (playing: boolean) => void;
}

export const MusicControl: React.FC<MusicControlProps> = ({ isPlaying, onToggle }) => {
  const [volume, setVolume] = useState<number>(() => audioEngine.getVolume());
  const [showVolume, setShowVolume] = useState(false);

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
    <div className="relative flex items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={isPlaying}
        className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-full border px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] backdrop-blur-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A] ${
          isPlaying
            ? 'border-[#E9D29A]/60 bg-[#0D213D]/85 text-[#F8FCFF] shadow-[inset_0_1px_0_rgba(255,246,214,0.16),0_0_22px_rgba(233,210,154,0.22)]'
            : 'border-[#E9D29A]/25 bg-[#040B16]/75 text-[#C9D8E8] hover:border-[#E9D29A]/55 hover:text-[#F8FCFF]'
        }`}
      >
        {isPlaying ? (
          <Volume2 className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
        ) : (
          <VolumeX className="h-4 w-4 text-[#A8DDF5]" aria-hidden="true" />
        )}
        <span>Music:</span>
        <span className={isPlaying ? 'text-[#F6E6BE] font-semibold' : 'text-[#A8DDF5] font-semibold'}>
          {isPlaying ? 'ON' : 'OFF'}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setShowVolume((prev) => !prev)}
        aria-label="Adjust music volume"
        title="Volume controls"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E9D29A]/25 bg-[#040B16]/75 text-[#A8DDF5] backdrop-blur-md transition-colors duration-300 hover:border-[#E9D29A]/60 hover:text-[#E9D29A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
      >
        <Snowflake className="h-4 w-4" aria-hidden="true" />
      </button>

      {showVolume && (
        <div className="absolute right-0 top-12 z-40 flex items-center gap-3 rounded-xl border border-[#E9D29A]/35 bg-[#040B16]/96 px-4 py-3 shadow-[0_18px_45px_rgba(0,0,0,0.7)] backdrop-blur-xl">
          <span className="text-xs font-medium text-[#C9D8E8] whitespace-nowrap">Volume</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={handleVolumeChange}
            aria-label="Music volume slider"
            className="h-1.5 w-28 accent-[#E9D29A] cursor-pointer"
          />
          <span className="w-8 text-right text-xs font-mono-tabular text-[#E9D29A]">
            {Math.round(volume * 100)}%
          </span>
        </div>
      )}
    </div>
  );
};
