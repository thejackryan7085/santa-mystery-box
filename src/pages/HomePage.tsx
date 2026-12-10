import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Gift, Sparkles } from 'lucide-react';
import { VictoriaCrownLogo } from '../components/VictoriaCrownLogo';
import { MusicControl } from '../components/MusicControl';
import { SnowfallCanvas } from '../components/SnowfallCanvas';
import { ReferenceArtworkSlice } from '../components/ReferenceArtworkSlice';
import { ChristmasTreeMotif, FestiveGarland } from '../components/FestiveGarland';
import { giftDataService } from '../services/giftDataService';
import { audioEngine } from '../utils/audioEngine';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [musicOn, setMusicOn] = useState<boolean>(() => audioEngine.getIsPlaying());
  const [launching, setLaunching] = useState(false);

  const handleOpenSurprise = async () => {
    if (launching) return;
    setLaunching(true);
    audioEngine.playBoxTap();
    try {
      const link = await giftDataService.createQuickDemoLink('');
      navigate(`/gift/${link.demoToken}`);
    } catch {
      navigate('/gift/VS-DEMO-UNCLAIMED');
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#040B16] text-[#F8FCFF] flex flex-col justify-between">
      {/* Layered Obsidian-Midnight Christmas Village & Aurora Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {/* Deep Obsidian-Midnight & Royal Blue Zenith Sky */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_24%,#11325A_0%,#081931_46%,#040B16_100%)]" />

        {/* Northern Aurora Borealis Ribbons */}
        <div
          className="animate-aurora absolute -top-24 left-[18%] h-[420px] w-[78vw] rounded-full blur-3xl"
          style={{
            background:
              'linear-gradient(120deg, rgba(20,83,45,0.26) 0%, rgba(168,221,245,0.18) 48%, rgba(233,210,154,0.16) 100%)',
          }}
        />

        {/* Subtle Warm Crimson & Pine Rim Glow */}
        <div
          className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full blur-3xl opacity-30"
          style={{
            background: 'radial-gradient(circle, rgba(136,19,27,0.5) 0%, transparent 72%)',
          }}
        />

        {/* Left Snow-Dusted Christmas Tree & Victorian Streetlamp */}
        <div className="hidden lg:block absolute left-0 bottom-0 h-[85vh] w-[22vw] opacity-75">
          <ReferenceArtworkSlice
            region="hero_village_tree"
            alt=""
            className="h-full w-full object-cover object-left-bottom"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#040B16]/55 to-[#040B16]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040B16] via-transparent to-[#040B16]/70" />
        </div>

        {/* Right Cozy Snowy Village Cottages */}
        <div className="hidden md:block absolute right-0 top-0 h-[70vh] w-[36vw] opacity-75">
          <ReferenceArtworkSlice
            region="hero_right_village"
            alt=""
            className="h-full w-full object-cover object-right-top"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-transparent via-[#040B16]/50 to-[#040B16]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040B16] via-transparent to-[#040B16]/45" />
        </div>

        {/* Center-Right Photorealistic Santa Holding Glowing Crimson Mystery Gift Box */}
        <div className="absolute inset-y-0 right-0 lg:right-[8%] w-full lg:w-[60vw] flex items-center justify-center opacity-95">
          <div className="relative h-full w-full max-w-[920px]">
            <ReferenceArtworkSlice
              region="hero_santa_box"
              alt="Joyful Santa holding a glowing red Christmas mystery gift box with silver ribbon and golden question mark tag"
              className="h-full w-full object-cover object-center"
            />
            {/* Seamless radial & directional blending scrims so Santa melts into midnight sky */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#040B16] via-[#040B16]/20 to-[#040B16]/85" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#040B16] via-transparent to-[#040B16]/60" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_55%_55%,transparent_38%,#040B16_92%)]" />
          </div>
        </div>

        {/* Mobile/Tablet readability scrim on left & bottom */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#040B16]/94 via-[#040B16]/58 to-transparent lg:w-[58%]" />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#040B16] via-[#040B16]/78 to-transparent" />
      </div>

      {/* Live Falling Snow & Golden Sparkles */}
      <SnowfallCanvas density={95} withGoldSparkles className="fixed z-10" />

      {/* Festive Pine Garland & Warm Fairy Lights Trim */}
      <FestiveGarland className="relative z-30 shrink-0" />

      {/* Top Navigation Bar (Strict 3-zone single-row contract) */}
      <header className="relative z-30 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-5">
        <Link
          to="/"
          className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A] rounded-lg"
        >
          <VictoriaCrownLogo />
        </Link>

        <nav className="hidden sm:flex items-center gap-8 text-sm font-medium tracking-wide text-[#C9D8E8]/90">
          <Link
            to="/"
            className="hover:text-[#F6E6BE] transition-colors duration-300 whitespace-nowrap shrink-0"
          >
            Wonderland
          </Link>
          <Link
            to="/admin"
            className="hover:text-[#F6E6BE] transition-colors duration-300 whitespace-nowrap shrink-0"
          >
            Admin Portal
          </Link>
        </nav>

        <div className="shrink-0">
          <MusicControl isPlaying={musicOn} onToggle={setMusicOn} />
        </div>
      </header>

      {/* Main Cinematic Hero */}
      <main className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 py-9 sm:px-8 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 sm:gap-12 lg:gap-14">
          {/* Left Column: Victoria Smith Headline & Primary CTA */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 flex flex-col items-start text-left min-w-0"
          >
            {/* Crimson & Gold Ribbon Crest + Christmas Tree Motif */}
            <div className="mb-6 flex items-center gap-3.5">
              <div className="inline-flex items-center gap-2.5 rounded-md border border-[#E9D29A]/50 bg-gradient-to-r from-[#6D1318]/95 via-[#8E1B20]/95 to-[#6D1318]/95 px-4 py-1.5 shadow-[inset_0_1px_0_rgba(255,245,214,0.22),0_10px_28px_rgba(100,15,20,0.45)]">
                <span className="font-display text-xs sm:text-sm font-semibold tracking-[0.22em] text-[#FFF4D6] whitespace-nowrap">
                  VICTORIA SMITH
                </span>
              </div>
              <ChristmasTreeMotif className="h-9 w-7 shrink-0 drop-shadow-[0_2px_12px_rgba(233,210,154,0.4)]" />
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.85rem] font-bold leading-[1.06] tracking-[0.015em] text-balance">
              <span className="block text-[#F8FCFF] drop-shadow-[0_6px_28px_rgba(168,221,245,0.38)]">
                Santa&apos;s
              </span>
              <span className="block mt-2 bg-gradient-to-b from-[#FFF9E6] via-[#ECD396] to-[#B88B3A] bg-clip-text text-transparent drop-shadow-[0_6px_22px_rgba(233,210,154,0.25)]">
                Mystery Gift Box
              </span>
            </h1>

            <p className="mt-5 max-w-md text-base sm:text-lg leading-relaxed tracking-[0.01em] text-[#D7E3F0]/95">
              An enchanted Christmas surprise has been prepared especially for you.
            </p>

            {/* Primary Champagne Gold CTA with Specular Bevel Highlight */}
            <div className="mt-8 sm:mt-10 flex flex-col items-start gap-3.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleOpenSurprise}
                disabled={launching}
                className="group relative inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full border border-[#FFF8E4]/75 bg-gradient-to-b from-[#FFF5D8] via-[#E9CF92] to-[#BA8F3E] px-6 py-3.5 sm:px-8 sm:py-4 text-xs sm:text-sm font-bold tracking-[0.1em] text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_14px_38px_rgba(233,210,154,0.34),0_4px_14px_rgba(127,29,29,0.22)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.018] hover:brightness-105 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_18px_46px_rgba(233,210,154,0.48)] active:scale-[0.985] disabled:opacity-70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E3]"
              >
                <Gift className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#6F1418] transition-transform duration-300 group-hover:rotate-[-8deg]" aria-hidden="true" />
                <span className="truncate">
                  {launching ? 'PREPARING YOUR GIFT...' : 'UNVEIL YOUR CHRISTMAS SURPRISE'}
                </span>
              </button>

              <p className="text-xs sm:text-sm tracking-[0.01em] text-[#C9D8E8]/85 pl-1">
                Tap the enchanted gift box to reveal your holiday treasure.
              </p>
            </div>
          </motion.div>

          {/* Center-Right Interactive Hotspot over Santa's Glowing Box */}
          <div className="lg:col-span-6 flex flex-col items-center lg:items-end justify-center min-h-[240px] sm:min-h-[340px] lg:min-h-[460px] lg:pl-6 pt-2 sm:pt-0">
            {/* Large touch-friendly interactive trigger positioned right over Santa's mystery gift box */}
            <div className="relative flex flex-1 w-full items-center justify-center lg:justify-start lg:pl-8">
              <button
                type="button"
                onClick={handleOpenSurprise}
                aria-label="Tap the enchanted gift box to reveal your holiday treasure"
                className="group relative flex h-48 w-48 sm:h-60 sm:w-60 items-center justify-center rounded-full bg-transparent transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
              >
                <span className="pointer-events-none absolute inset-4 rounded-full border border-[#E9D29A]/25 bg-[#E9D29A]/5 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                <span className="pointer-events-none absolute bottom-3 inline-flex items-center gap-1.5 rounded-full border border-[#E9D29A]/50 bg-gradient-to-r from-[#6D1318]/90 via-[#040B16]/90 to-[#0E3F24]/90 px-4 py-1.5 text-xs font-medium tracking-wide text-[#FFF4D6] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,246,214,0.2),0_10px_26px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:-translate-y-0.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#E9D29A]" aria-hidden="true" />
                  Tap Gift Box
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Minimal Footer with Admin Portal Link */}
      <footer className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-end border-t border-[#E9D29A]/12 px-5 py-4 text-xs sm:px-8">
        <Link to="/admin" className="font-medium tracking-wide text-[#E9D29A]/90 hover:text-[#FFF4D6] hover:underline transition-colors">
          Admin Portal
        </Link>
      </footer>
    </div>
  );
};
