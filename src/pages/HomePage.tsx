import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Gift, ShieldCheck, Snowflake, Sparkles } from 'lucide-react';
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
      const link = await giftDataService.createQuickDemoLink('Holiday Guest');
      navigate(`/gift/${link.demoToken}`);
    } catch {
      navigate('/gift/VS-DEMO-UNCLAIMED');
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#071426] text-[#F8FCFF] flex flex-col justify-between">
      {/* Layered Midnight Christmas Village & Aurora Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {/* Deep Midnight Navy & Royal Blue Sky */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_25%,#143861_0%,#0B1F3B_48%,#071426_100%)]" />

        {/* Northern Aurora Borealis Ribbons */}
        <div
          className="animate-aurora absolute -top-24 left-[18%] h-[420px] w-[78vw] rounded-full blur-3xl"
          style={{
            background:
              'linear-gradient(120deg, rgba(22,101,52,0.28) 0%, rgba(168,221,245,0.22) 48%, rgba(233,210,154,0.18) 100%)',
          }}
        />

        {/* Subtle Warm Crimson & Pine Rim Glow */}
        <div
          className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full blur-3xl opacity-35"
          style={{
            background: 'radial-gradient(circle, rgba(153,27,27,0.45) 0%, transparent 70%)',
          }}
        />

        {/* Left Snow-Dusted Christmas Tree & Victorian Streetlamp */}
        <div className="hidden lg:block absolute left-0 bottom-0 h-[85vh] w-[22vw] opacity-75">
          <ReferenceArtworkSlice
            region="hero_village_tree"
            alt=""
            className="h-full w-full object-cover object-left-bottom"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#071426]/50 to-[#071426]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-transparent to-[#071426]/65" />
        </div>

        {/* Right Cozy Snowy Village Cottages */}
        <div className="hidden md:block absolute right-0 top-0 h-[70vh] w-[36vw] opacity-75">
          <ReferenceArtworkSlice
            region="hero_right_village"
            alt=""
            className="h-full w-full object-cover object-right-top"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-transparent via-[#071426]/45 to-[#071426]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-transparent to-[#071426]/40" />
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
            <div className="absolute inset-0 bg-gradient-to-r from-[#071426] via-[#071426]/20 to-[#071426]/80" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-transparent to-[#071426]/55" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_55%_55%,transparent_38%,#071426_92%)]" />
          </div>
        </div>

        {/* Mobile/Tablet readability scrim on left & bottom */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#071426]/92 via-[#071426]/55 to-transparent lg:w-[58%]" />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#071426] via-[#071426]/75 to-transparent" />
      </div>

      {/* Live Falling Snow & Golden Sparkles */}
      <SnowfallCanvas density={95} withGoldSparkles className="fixed z-10" />

      {/* Festive Pine Garland & Warm Fairy Lights Trim */}
      <FestiveGarland className="relative z-30 shrink-0" />

      {/* Top Navigation Bar (Strict 3-zone single-row contract) */}
      <header className="relative z-30 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8 sm:py-4">
        <Link
          to="/"
          className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A] rounded-lg"
        >
          <VictoriaCrownLogo />
        </Link>

        <nav className="hidden sm:flex items-center gap-7 text-sm font-medium text-[#C9D8E8]">
          <Link
            to="/"
            className="hover:text-[#E9D29A] transition-colors whitespace-nowrap shrink-0"
          >
            Wonderland
          </Link>
          <Link
            to="/gift/VS-DEMO-UNCLAIMED"
            className="hover:text-[#E9D29A] transition-colors whitespace-nowrap shrink-0"
          >
            Demo Claim
          </Link>
          <Link
            to="/admin"
            className="hover:text-[#E9D29A] transition-colors whitespace-nowrap shrink-0"
          >
            Admin Portal
          </Link>
        </nav>

        <div className="shrink-0">
          <MusicControl isPlaying={musicOn} onToggle={setMusicOn} />
        </div>
      </header>

      {/* Main Cinematic Hero */}
      <main className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 py-8 sm:px-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 sm:gap-12 lg:gap-14">
          {/* Left Column: Victoria Smith Headline & Primary CTA */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col items-start text-left min-w-0"
          >
            {/* Crimson & Gold Ribbon Crest + Christmas Tree Motif */}
            <div className="mb-5 flex items-center gap-3">
              <div className="inline-flex items-center gap-2.5 rounded-md border border-[#E9D29A]/55 bg-gradient-to-r from-[#7F1D1D]/95 via-[#991B1B]/95 to-[#7F1D1D]/95 px-4 py-1.5 shadow-[0_6px_24px_rgba(127,29,29,0.5)]">
                <span className="font-display text-xs sm:text-sm font-semibold tracking-[0.18em] text-[#FBF0D0] whitespace-nowrap">
                  VICTORIA SMITH
                </span>
              </div>
              <ChristmasTreeMotif className="h-9 w-7 shrink-0 drop-shadow-[0_2px_10px_rgba(233,210,154,0.35)]" />
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-bold leading-[1.08] tracking-tight text-balance">
              <span className="block text-[#F8FCFF] drop-shadow-[0_4px_24px_rgba(168,221,245,0.45)]">
                Santa&apos;s
              </span>
              <span className="block mt-1.5 bg-gradient-to-b from-[#FFF3D1] via-[#E9D29A] to-[#C8A152] bg-clip-text text-transparent drop-shadow-[0_4px_18px_rgba(233,210,154,0.28)]">
                Mystery Gift Box
              </span>
            </h1>

            <p className="mt-5 max-w-md text-base sm:text-lg leading-relaxed text-[#C9D8E8]">
              Santa has brought something magical just for you.
            </p>

            {/* Primary Champagne Gold CTA with Crimson & Evergreen Rim Highlight */}
            <div className="mt-8 sm:mt-9 flex flex-col items-start gap-3.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleOpenSurprise}
                disabled={launching}
                className="group relative inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full border-2 border-[#FFF5D6]/80 bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-5 py-3.5 sm:px-7 sm:py-4 text-xs sm:text-base font-bold tracking-wide text-[#071426] shadow-[0_10px_35px_rgba(233,210,154,0.4),0_0_24px_rgba(185,28,28,0.28)] transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_14px_45px_rgba(233,210,154,0.58)] active:scale-[0.99] disabled:opacity-70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8FCFF]"
              >
                <Gift className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#7F1D1D] transition-transform duration-200 group-hover:rotate-[-8deg]" aria-hidden="true" />
                <span className="truncate">
                  {launching ? 'PREPARING YOUR GIFT...' : 'OPEN YOUR CHRISTMAS SURPRISE'}
                </span>
              </button>

              <p className="text-xs sm:text-sm text-[#C9D8E8]/90 pl-1">
                Tap the magical gift box to discover your surprise.
              </p>
            </div>
          </motion.div>

          {/* Center-Right Interactive Hotspot over Santa's Glowing Box + Trust Badges */}
          <div className="lg:col-span-6 flex flex-col items-center lg:items-end justify-between gap-8 sm:gap-10 min-h-[240px] sm:min-h-[340px] lg:min-h-[460px] lg:pl-6 pt-2 sm:pt-0">
            {/* Large touch-friendly interactive trigger positioned right over Santa's mystery gift box */}
            <div className="relative flex flex-1 w-full items-center justify-center lg:justify-start lg:pl-8">
              <button
                type="button"
                onClick={handleOpenSurprise}
                aria-label="Tap the magical gift box to discover your surprise"
                className="group relative flex h-48 w-48 sm:h-60 sm:w-60 items-center justify-center rounded-full bg-transparent transition-transform duration-300 hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
              >
                <span className="pointer-events-none absolute inset-4 rounded-full border border-[#E9D29A]/25 bg-[#E9D29A]/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <span className="pointer-events-none absolute bottom-3 inline-flex items-center gap-1.5 rounded-full border border-[#E9D29A]/50 bg-gradient-to-r from-[#7F1D1D]/85 via-[#071426]/85 to-[#14532D]/85 px-3.5 py-1.5 text-xs font-medium text-[#FBF0D0] backdrop-blur-md opacity-95 shadow-lg transition-transform duration-200 group-hover:-translate-y-0.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#E9D29A]" aria-hidden="true" />
                  Tap Gift Box
                </span>
              </button>
            </div>

            {/* Glassmorphism Trust Badges Card (Evergreen & Gold Holiday Trim) */}
            <motion.aside
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Gift experience highlights"
              className="relative mt-2 sm:mt-0 w-full max-w-sm lg:max-w-xs rounded-2xl border border-[#E9D29A]/30 bg-gradient-to-b from-[#102B4C]/80 via-[#0C213B]/85 to-[#09182D]/90 p-5 backdrop-blur-xl shadow-[0_18px_45px_rgba(7,20,38,0.68)]"
            >
              <ChristmasTreeMotif className="pointer-events-none absolute -top-4 right-4 h-8 w-7 opacity-90 drop-shadow-md" />
              <ul className="divide-y divide-[#E9D29A]/15">
                <li className="flex items-center gap-3.5 pb-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E9D29A]/45 bg-[#14532D]/55 text-[#E9D29A]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="text-sm font-medium text-[#F8FCFF] leading-snug">
                    One-Time Unique Gift Link
                  </span>
                </li>
                <li className="flex items-center gap-3.5 py-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E9D29A]/45 bg-[#7F1D1D]/60 text-[#FBF0D0]">
                    <Gift className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="text-sm font-medium text-[#F8FCFF] leading-snug">
                    Exclusive Christmas Rewards
                  </span>
                </li>
                <li className="flex items-center gap-3.5 pt-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E9D29A]/45 bg-[#071426]/75 text-[#A8DDF5]">
                    <Snowflake className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="text-sm font-medium text-[#F8FCFF] leading-snug">
                    Magical Christmas Experience
                  </span>
                </li>
              </ul>
            </motion.aside>
          </div>
        </div>
      </main>

      {/* Quiet Footer with Quick Demo & Admin Links */}
      <footer className="relative z-20 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-[#E9D29A]/15 px-5 py-4 text-xs text-[#C9D8E8]/80 sm:px-8">
        <span>Victoria Smith Holiday Edition · Christmas Wonderland</span>
        <div className="flex flex-wrap items-center gap-5">
          <Link to="/gift/VS-DEMO-UNCLAIMED" className="hover:text-[#E9D29A] transition-colors">
            Preview Claim Flow
          </Link>
          <Link to="/gift/VS-DEMO-EXPIRED" className="hover:text-[#E9D29A] transition-colors">
            Preview Expired Link
          </Link>
          <Link to="/gift/INVALID-TOKEN" className="hover:text-[#E9D29A] transition-colors">
            Preview Invalid Link
          </Link>
          <Link to="/admin" className="font-medium text-[#E9D29A] hover:underline">
            Admin Dashboard
          </Link>
        </div>
      </footer>
    </div>
  );
};
