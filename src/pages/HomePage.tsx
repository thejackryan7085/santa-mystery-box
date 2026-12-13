import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Gift, Sparkles } from 'lucide-react';
import { VictoriaCrownLogo } from '../components/VictoriaCrownLogo';
import { MusicControl } from '../components/MusicControl';
import { SnowfallCanvas } from '../components/SnowfallCanvas';
import { ReferenceArtworkSlice } from '../components/ReferenceArtworkSlice';
import { ChristmasTreeMotif, FestiveGarland } from '../components/FestiveGarland';
import { giftDataService } from '../services/giftDataService';
import type { AdminSettings } from '../types/christmas';
import { audioEngine } from '../utils/audioEngine';

const DEFAULT_SETTINGS: AdminSettings = {
  brandName: 'VICTORIA SMITH',
  campaignHeadline: "Santa's Mystery Gift Box",
  defaultExpiryDays: 0,
};

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [musicOn, setMusicOn] = useState<boolean>(() => audioEngine.getIsPlaying());
  const [launching, setLaunching] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(() =>
    giftDataService.isAdminAuthenticated()
  );
  const [publicNotice, setPublicNotice] = useState<string | null>(null);
  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const unsubscribe = giftDataService.onAuthChange((user) => {
      setIsAdmin(Boolean(user));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    void giftDataService
      .getSettings()
      .then((loaded) => {
        if (active) setSettings(loaded);
      })
      .catch(() => {
        // Keep defaults
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenSurprise = async () => {
    if (launching) return;
    audioEngine.playBoxTap();

    if (!isAdmin && !giftDataService.isAdminAuthenticated()) {
      setPublicNotice('Please open the personal gift link Santa sent you.');
      return;
    }

    setPublicNotice(null);
    setLaunching(true);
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
    <div className="relative min-h-screen w-full max-w-full overflow-x-hidden bg-[#030812] text-[#F8FCFF] flex flex-col justify-between">
      {/* Deep Obsidian Midnight Navy & Royal Sapphire Christmas Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {/* Near-Black Midnight Navy Atmospheric Gradient */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_18%,#0E2544_0%,#050E1E_52%,#02060F_100%)]" />

        {/* Subtle GPU-Composited Northern Aurora Glow */}
        <div
          className="animate-aurora absolute -top-24 left-[12%] h-[380px] w-[78vw] rounded-full blur-3xl"
          style={{
            background:
              'linear-gradient(120deg, rgba(168,221,245,0.11) 0%, rgba(12,33,61,0.28) 45%, rgba(233,210,154,0.14) 100%)',
          }}
        />

        {/* Warm Champagne-Gold Night Bokeh Behind Main Content */}
        <div
          className="absolute left-1/2 top-[44%] h-[420px] w-[420px] sm:h-[560px] sm:w-[560px] -translate-x-1/2 -translate-y-1/2 lg:left-[30%] rounded-full blur-3xl opacity-85"
          style={{
            background:
              'radial-gradient(circle, rgba(233,210,154,0.18) 0%, rgba(196,154,69,0.06) 44%, transparent 72%)',
          }}
        />
        <div
          className="hidden sm:block absolute right-[18%] top-[24%] h-48 w-48 rounded-full blur-2xl opacity-50"
          style={{
            background:
              'radial-gradient(circle, rgba(233,210,154,0.16) 0%, transparent 70%)',
          }}
        />

        {/* Left Snow-Dusted Christmas Tree & Victorian Streetlamp */}
        <div className="hidden lg:block absolute left-0 bottom-0 h-[85vh] w-[22vw] max-w-[360px] opacity-65 overflow-hidden">
          <ReferenceArtworkSlice
            region="hero_village_tree"
            alt=""
            className="h-full w-full object-cover object-left-bottom brightness-[0.86] contrast-[1.08]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#030812]/65 to-[#030812]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#030812] via-transparent to-[#030812]/78" />
        </div>

        {/* Center-Right Photorealistic Santa Holding Glowing Crimson Mystery Gift Box */}
        <div className="absolute inset-y-0 right-0 w-full lg:w-[64vw] flex items-center justify-end opacity-92 overflow-hidden">
          <div className="relative h-full w-full">
            <ReferenceArtworkSlice
              region="hero_santa_box"
              alt="Joyful Santa holding a glowing red Christmas mystery gift box with silver ribbon and golden question mark tag"
              className="h-full w-full object-cover object-[52%_22%] brightness-[0.88] contrast-[1.08] saturate-[1.04]"
            />
            {/* Seamless radial & directional blending scrims into near-black midnight navy */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#030812] via-transparent to-[#030812]/94" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#030812] via-transparent to-[#030812]/74" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_56%_48%,transparent_30%,#030812_88%)]" />
          </div>
        </div>

        {/* Mobile/Tablet readability scrim & Rich Cinematic Perimeter Vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#030812]/80 via-[#030812]/54 to-[#030812]/94 lg:bg-gradient-to-r lg:from-[#030812]/95 lg:via-[#030812]/62 lg:to-transparent lg:w-[62%]" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 52% 48%, transparent 32%, rgba(2, 5, 12, 0.86) 100%)',
          }}
        />
      </div>

      {/* Smooth GPU-Friendly Falling Snow & Subtle Gold Bokeh */}
      <SnowfallCanvas density={68} withGoldSparkles className="z-10" />

      {/* Festive Pine Garland & Warm Fairy Lights Trim */}
      <FestiveGarland className="relative z-30 shrink-0" />

      {/* Single Clean Header (Brand shown ONCE here only) */}
      <header className="relative z-30 mx-auto flex w-full max-w-7xl items-center justify-between gap-2 sm:gap-6 px-4 py-3 sm:px-8 sm:py-5">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center whitespace-nowrap shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
        >
          <VictoriaCrownLogo brandName={settings.brandName} />
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium tracking-wide text-[#C9D8E8]/85">
          <Link
            to="/"
            className="hover:text-[#E9D29A] transition-colors duration-200 whitespace-nowrap shrink-0"
          >
            Wonderland
          </Link>
          <Link
            to="/admin"
            className="hover:text-[#E9D29A] transition-colors duration-200 whitespace-nowrap shrink-0"
          >
            Admin Portal
          </Link>
        </nav>

        <div className="shrink-0">
          <MusicControl isPlaying={musicOn} onToggle={setMusicOn} />
        </div>
      </header>

      {/* Main Cinematic Hero */}
      <main className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-5 sm:px-8 sm:py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 sm:gap-10 lg:gap-14">
          {/* Left/Center Column: Luxury Editorial Serif Headline & Primary CTA */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 flex flex-col items-center text-center lg:items-start lg:text-left min-w-0"
          >
            <div className="mb-3 sm:mb-4 flex items-center gap-2.5">
              <ChristmasTreeMotif className="h-6 w-5 shrink-0 opacity-90 drop-shadow-[0_2px_10px_rgba(233,210,154,0.38)]" />
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.24em] text-[#E9D29A]/92">
                Holiday Edition
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[4.15rem] font-bold leading-[1.06] tracking-[0.015em] text-balance">
              {settings.campaignHeadline === "Santa's Mystery Gift Box" ? (
                <>
                  <span className="block text-[#F8FCFF] drop-shadow-[0_6px_28px_rgba(168,221,245,0.22)]">
                    Santa&apos;s
                  </span>
                  <span className="block mt-1.5 sm:mt-2 bg-gradient-to-b from-[#FFF9E6] via-[#E9D29A] to-[#B98B35] bg-clip-text text-transparent drop-shadow-[0_8px_26px_rgba(233,210,154,0.28)]">
                    Mystery Gift Box
                  </span>
                </>
              ) : (
                <span className="block bg-gradient-to-b from-[#FFF9E6] via-[#E9D29A] to-[#B98B35] bg-clip-text text-transparent drop-shadow-[0_8px_26px_rgba(233,210,154,0.28)]">
                  {settings.campaignHeadline}
                </span>
              )}
            </h1>

            <p className="mt-4 sm:mt-5 max-w-md text-[15px] sm:text-base lg:text-lg leading-[1.65] tracking-[0.01em] text-[#D2DFEE]">
              An enchanted Christmas surprise has been prepared especially for you.
            </p>

            {/* Primary Champagne Gold CTA with Comfortable Mobile Tap Target */}
            <div className="mt-6 sm:mt-9 flex flex-col items-center lg:items-start gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleOpenSurprise}
                disabled={launching}
                className="group relative inline-flex min-h-[54px] w-full max-w-sm sm:w-auto sm:max-w-none items-center justify-center gap-2.5 rounded-full border border-[#FFF7DF]/70 bg-gradient-to-b from-[#FFF3CF] via-[#E9D29A] to-[#B88933] px-7 py-3.5 sm:px-9 sm:py-4 text-xs sm:text-sm font-bold tracking-[0.11em] text-[#040B18] shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_14px_40px_rgba(233,210,154,0.34),0_8px_22px_rgba(2,5,12,0.65)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02] hover:brightness-105 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_46px_rgba(233,210,154,0.44)] active:scale-[0.97] disabled:opacity-70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
              >
                <Gift className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#040B18] transition-transform duration-200 group-hover:rotate-[-8deg]" aria-hidden="true" />
                <span className="truncate">
                  {launching ? 'PREPARING YOUR GIFT...' : 'UNVEIL YOUR CHRISTMAS SURPRISE'}
                </span>
              </button>

              {publicNotice ? (
                <p
                  role="status"
                  className="text-xs sm:text-sm font-medium tracking-[0.01em] text-[#E9D29A]"
                >
                  {publicNotice}
                </p>
              ) : (
                <p className="text-xs sm:text-sm tracking-[0.01em] text-[#C9D8E8]/80">
                  Tap the enchanted gift box to reveal your holiday treasure.
                </p>
              )}
            </div>
          </motion.div>

          {/* Center-Right Interactive Hotspot over Santa's Glowing Box */}
          <div className="lg:col-span-6 flex flex-col items-center lg:items-end justify-center min-h-[210px] sm:min-h-[300px] lg:min-h-[440px] lg:pl-6">
            <div className="relative flex flex-1 w-full items-center justify-center lg:justify-start lg:pl-8">
              <button
                type="button"
                onClick={handleOpenSurprise}
                aria-label="Tap the enchanted gift box to reveal your holiday treasure"
                className="group relative flex h-44 w-44 sm:h-56 sm:w-56 items-center justify-center rounded-full bg-transparent transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
              >
                <span className="pointer-events-none absolute inset-4 rounded-full border border-[#E9D29A]/30 bg-[#E9D29A]/6 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <span className="pointer-events-none absolute bottom-2 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#E9D29A]/45 bg-[#030812]/85 px-4.5 py-2 text-xs font-medium tracking-wide text-[#F8FCFF] backdrop-blur-lg shadow-[inset_0_1px_0_rgba(255,245,214,0.2),0_12px_32px_rgba(2,5,12,0.8)] transition-transform duration-200 group-hover:-translate-y-0.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#E9D29A]" aria-hidden="true" />
                  Tap Gift Box
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Minimal Quiet Footer with Comfortable Tap Target */}
      <footer className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-center sm:justify-end border-t border-[#E9D29A]/14 px-4 py-2.5 text-xs sm:px-8">
        <Link
          to="/admin"
          className="inline-flex min-h-[44px] items-center px-3 font-medium tracking-wide text-[#E9D29A]/90 hover:text-[#F8FCFF] hover:underline transition-colors"
        >
          Admin Portal
        </Link>
      </footer>
    </div>
  );
};
