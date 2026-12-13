import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Gift,
  Home,
  Lock,
  Sparkles,
} from 'lucide-react';
import { VictoriaCrownLogo } from '../components/VictoriaCrownLogo';
import { MusicControl } from '../components/MusicControl';
import { SnowfallCanvas } from '../components/SnowfallCanvas';
import { MysteryGiftBox3D, type BoxOpenPhase } from '../components/MysteryGiftBox3D';
import { RewardArtBadge } from '../components/RewardArtBadge';
import { ReferenceArtworkSlice } from '../components/ReferenceArtworkSlice';
import { FestiveGarland } from '../components/FestiveGarland';
import { giftDataService } from '../services/giftDataService';
import type {
  AdminSettings,
  ClaimResult,
  GiftValidationState,
  Reward,
} from '../types/christmas';
import { audioEngine } from '../utils/audioEngine';
import { formatCustomerLocalDateTime } from '../utils/dateTime';

const DEFAULT_SETTINGS: AdminSettings = {
  brandName: 'VICTORIA SMITH',
  campaignHeadline: "Santa's Mystery Gift Box",
  defaultExpiryDays: 0,
};

function sanitizeCustomerName(raw: string): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 60);
}

export const GiftClaimPage: React.FC = () => {
  const { token = '' } = useParams<{ token?: string }>();
  const normalizedToken = token.trim();
  const navigate = useNavigate();

  const [musicOn, setMusicOn] = useState<boolean>(() => audioEngine.getIsPlaying());
  const [loading, setLoading] = useState(true);
  const [validation, setValidation] = useState<GiftValidationState | null>(null);
  const [phase, setPhase] = useState<BoxOpenPhase>('idle');
  const [isOpening, setIsOpening] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [claimedReward, setClaimedReward] = useState<{
    reward: Reward;
    claimedAt: string;
    customerName: string;
    claimCode: string;
  } | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [customerNameInput, setCustomerNameInput] = useState('');
  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_SETTINGS);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Synchronous guards prevent duplicate taps within a single click/open sequence
  const claimLockRef = useRef(false);
  const claimSucceededRef = useRef(false);
  const isOpeningRef = useRef(false);
  const validationSeqRef = useRef(0);
  const inFlightValidationRef = useRef<Promise<void> | null>(null);
  const activeTokenRef = useRef(normalizedToken);
  activeTokenRef.current = normalizedToken;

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
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyClaimCode = async (code: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedCode(null);
      }, 2000);
    } catch {
      // Clipboard may be restricted in some browsers
    }
  };

  useEffect(() => {
    let cancelled = false;

    claimLockRef.current = false;
    claimSucceededRef.current = false;
    isOpeningRef.current = false;
    inFlightValidationRef.current = null;
    setLoading(true);
    setPhase('idle');
    setIsOpening(false);
    setErrorMessage(null);
    setClaimedReward(null);
    setAcknowledged(false);
    setCustomerNameInput('');

    const runServerValidation = (options?: {
      forceNew?: boolean;
      showLoader?: boolean;
    }): Promise<void> => {
      const forceNew = Boolean(options?.forceNew);
      const showLoader = Boolean(options?.showLoader);

      if (!forceNew) {
        if (claimSucceededRef.current || claimLockRef.current || isOpeningRef.current) {
          return Promise.resolve();
        }
        if (inFlightValidationRef.current) {
          return inFlightValidationRef.current;
        }
      }

      const seq = ++validationSeqRef.current;
      if (showLoader) {
        setLoading(true);
      }
      if (!claimSucceededRef.current) {
        setClaimedReward((prev) => (prev ? null : prev));
      }

      const task = (async () => {
        try {
          const result = await giftDataService.validateGiftLink(normalizedToken);
          if (
            cancelled ||
            seq !== validationSeqRef.current ||
            activeTokenRef.current !== normalizedToken ||
            claimSucceededRef.current ||
            claimLockRef.current ||
            isOpeningRef.current
          ) {
            return;
          }
          if (result.status !== 'valid_unclaimed') {
            claimLockRef.current = false;
            isOpeningRef.current = false;
            setPhase('idle');
            setIsOpening(false);
            setClaimedReward(null);
            setAcknowledged(false);
            setErrorMessage(null);
          }
          setValidation(result);
        } catch {
          if (
            cancelled ||
            seq !== validationSeqRef.current ||
            activeTokenRef.current !== normalizedToken ||
            claimSucceededRef.current ||
            claimLockRef.current ||
            isOpeningRef.current
          ) {
            return;
          }
          if (showLoader) {
            setValidation({ status: 'invalid' });
          }
        } finally {
          if (!cancelled && seq === validationSeqRef.current) {
            inFlightValidationRef.current = null;
            if (showLoader) {
              setLoading(false);
            }
          }
        }
      })();

      inFlightValidationRef.current = task;
      return task;
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      // Clear any bfcache-frozen claim state from an earlier session/mount before re-validating
      claimSucceededRef.current = false;
      claimLockRef.current = false;
      isOpeningRef.current = false;
      setIsOpening(false);
      setPhase('idle');
      setClaimedReward(null);
      setAcknowledged(false);
      setErrorMessage(null);
      void runServerValidation({ forceNew: true, showLoader: true });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void runServerValidation({ forceNew: false, showLoader: false });
      }
    };

    const handleWindowFocus = () => {
      void runServerValidation({ forceNew: false, showLoader: false });
    };

    void runServerValidation({ forceNew: true, showLoader: true });

    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      cancelled = true;
      validationSeqRef.current += 1;
      inFlightValidationRef.current = null;
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [normalizedToken]);

  const fireChristmasConfetti = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    try {
      confetti({
        particleCount: 120,
        spread: 90,
        startVelocity: 46,
        origin: { y: 0.56 },
        colors: ['#F8FCFF', '#E9D29A', '#A8DDF5', '#C9D8E8', '#B91C1C'],
      });
      window.setTimeout(() => {
        confetti({
          particleCount: 75,
          angle: 60,
          spread: 70,
          startVelocity: 42,
          origin: { x: 0.14, y: 0.62 },
          colors: ['#F8FCFF', '#E9D29A', '#A8DDF5'],
        });
        confetti({
          particleCount: 75,
          angle: 120,
          spread: 70,
          startVelocity: 42,
          origin: { x: 0.86, y: 0.62 },
          colors: ['#F8FCFF', '#E9D29A', '#A8DDF5'],
        });
      }, 180);
    } catch {
      // Safe no-op if canvas confetti cannot run
    }
  };

  const handleBoxTap = async () => {
    const trimmedCustomerName = sanitizeCustomerName(customerNameInput);
    if (
      !trimmedCustomerName ||
      claimLockRef.current ||
      claimSucceededRef.current ||
      isOpening ||
      !validation ||
      validation.status !== 'valid_unclaimed'
    ) {
      return;
    }

    claimLockRef.current = true;
    isOpeningRef.current = true;
    setIsOpening(true);
    setErrorMessage(null);

    // Step 1: Gentle Camera Zoom + Anticipation Shake
    setPhase('tap');
    audioEngine.playBoxTap();

    await new Promise((r) => window.setTimeout(r, 750));
    if (activeTokenRef.current !== normalizedToken) return;

    // Step 2: Ribbon & Bow Loosen, Hinged Lid Opens, Golden Glow Builds + Atomic Claim
    setPhase('anticipation');
    audioEngine.playAnticipation();

    let claimResult: ClaimResult;
    try {
      const claimPromise = giftDataService.claimGiftLink(normalizedToken, trimmedCustomerName);
      const minAnticipationDelay = new Promise((r) => window.setTimeout(r, 1200));
      const [result]: [ClaimResult, unknown] = await Promise.all([
        claimPromise,
        minAnticipationDelay,
      ]);
      claimResult = result;
    } catch {
      if (activeTokenRef.current !== normalizedToken || claimSucceededRef.current) return;
      claimLockRef.current = false;
      isOpeningRef.current = false;
      setPhase('idle');
      setIsOpening(false);
      try {
        const serverCheck = await giftDataService.validateGiftLink(normalizedToken);
        if (activeTokenRef.current === normalizedToken && !claimSucceededRef.current) {
          if (serverCheck.status !== 'valid_unclaimed') {
            setClaimedReward(null);
            setValidation(serverCheck);
            return;
          }
          setValidation(serverCheck);
        }
      } catch {
        // Fall through to retry message below
      }
      setErrorMessage('Could not unseal your gift right now. Please tap the gift box again.');
      return;
    }

    if (activeTokenRef.current !== normalizedToken || claimSucceededRef.current) return;

    if (!claimResult.ok) {
      isOpeningRef.current = false;
      setPhase('idle');
      setIsOpening(false);

      if (claimResult.errorState === 'already_claimed') {
        const existing = claimResult.existingReward;
        setValidation({
          status: 'already_claimed',
          link: {
            ...validation.link,
            status: 'claimed',
            customerName: existing?.customerName || validation.link.customerName,
            rewardTitle: existing?.title || validation.link.rewardTitle,
            rewardDescription: existing?.description || validation.link.rewardDescription,
            rewardImageKey: existing?.imageKey || validation.link.rewardImageKey,
            claimedAt: existing?.claimedAt || new Date().toISOString(),
          },
          rewardTitle: existing?.title || 'Winter Wonderland Gift Box',
          rewardDescription:
            existing?.description || 'Your exclusive Victoria Smith Christmas surprise.',
          rewardImageKey: existing?.imageKey || 'winter-wonderland',
          claimedAt: existing?.claimedAt || new Date().toISOString(),
        });
      } else if (claimResult.errorState === 'expired') {
        setValidation({ status: 'expired', reason: 'link_expired' });
      } else if (claimResult.errorState === 'campaign_blocked') {
        setValidation({
          status: 'campaign_blocked',
          campaignStatus: 'paused',
          campaignName: validation.campaign?.name || 'Victoria Smith Holiday Campaign',
        });
      } else if (claimResult.errorState === 'no_inventory') {
        claimLockRef.current = false;
        setErrorMessage(claimResult.message);
      } else {
        setValidation({ status: 'invalid' });
      }
      return;
    }

    // Lock in successful claim for the current open sequence
    claimSucceededRef.current = true;
    const revealedReward = {
      reward: claimResult.reward,
      claimedAt: claimResult.claim.claimedAt,
      customerName: claimResult.link.customerName,
      claimCode:
        claimResult.claim.claimCode ||
        claimResult.link.tokenHash.slice(0, 8).toUpperCase(),
    };

    // Step 3: Burst (lid lifts away, golden particles & warm light erupt + confetti)
    setPhase('burst');
    audioEngine.playBurst();
    fireChristmasConfetti();

    await new Promise((r) => window.setTimeout(r, 1050));
    if (activeTokenRef.current !== normalizedToken) return;

    // Step 4: Reveal Congratulations Card with the reward returned by this claim
    setClaimedReward(revealedReward);
    setPhase('reveal');
    audioEngine.playReveal();
    isOpeningRef.current = false;
    setIsOpening(false);
  };

  const showOpeningSanta = phase === 'burst' || phase === 'reveal' || Boolean(claimedReward);
  const isSequenceActive = phase === 'tap' || phase === 'anticipation' || phase === 'burst';

  return (
    <div className="relative min-h-screen w-full max-w-full overflow-x-hidden bg-[#030812] text-[#F8FCFF] flex flex-col">
      {/* Deep Obsidian Midnight Navy & Royal Sapphire Backdrop with Rich Golden Bloom */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,#0E2544_0%,#050E1E_54%,#02060F_100%)]" />

        {/* Subtle GPU-Composited Aurora Glow */}
        <div
          className="animate-aurora absolute -top-24 left-[10%] h-[360px] w-[80vw] rounded-full blur-3xl"
          style={{
            background:
              'linear-gradient(120deg, rgba(168,221,245,0.11) 0%, rgba(12,33,61,0.28) 48%, rgba(233,210,154,0.14) 100%)',
          }}
        />

        {/* Warm Golden Light Bloom Behind Gift Box & Reward Card */}
        <div
          className="absolute left-1/2 top-[52%] h-[440px] w-[440px] sm:h-[560px] sm:w-[560px] -translate-x-1/2 -translate-y-1/2 lg:left-[68%] rounded-full blur-3xl opacity-90"
          style={{
            background:
              'radial-gradient(circle, rgba(233,210,154,0.22) 0%, rgba(196,154,69,0.08) 44%, transparent 72%)',
          }}
        />

        {/* Existing Santa Artwork Framed Beside Main Content */}
        <div className="absolute inset-y-0 left-0 w-full lg:w-[56vw] flex items-end justify-center lg:justify-start pointer-events-none">
          <div
            className="absolute left-[6%] bottom-[8%] h-[60vh] w-[76%] max-w-[520px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(233,210,154,0.24) 0%, rgba(233,210,154,0.08) 45%, transparent 72%)',
            }}
          />

          <div className="relative h-[68vh] sm:h-[78vh] lg:h-[88vh] w-full max-w-[660px] opacity-90">
            <ReferenceArtworkSlice
              region={showOpeningSanta ? 'santa_opening_box' : 'hero_santa_box'}
              alt="Joyful Santa Claus smiling warmly in the snowy Christmas village"
              className="h-full w-full object-cover object-top brightness-[0.88] contrast-[1.08] saturate-[1.04] drop-shadow-[0_0_28px_rgba(233,210,154,0.24)]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#030812]/55 via-transparent to-[#030812]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#030812] via-transparent to-[#030812]/68" />
            <div className="lg:hidden absolute inset-0 bg-[#030812]/65" />
          </div>
        </div>

        {/* Rich Cinematic Perimeter Vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 48%, transparent 32%, rgba(2, 5, 12, 0.86) 100%)',
          }}
        />
      </div>

      {/* Smooth Lightweight Snowfall & Subtle Gold Bokeh */}
      <SnowfallCanvas density={64} withGoldSparkles className="z-10" />

      {/* GPU-Only Cinematic Dimming Scrim During Gift Opening Sequence */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: isSequenceActive ? 0.76 : 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed inset-0 z-[15] bg-[#02050C]"
      />

      {/* Festive Evergreen Garland & Fairy Lights */}
      <FestiveGarland className="relative z-30 shrink-0" />

      {/* Single Clean Header (Victoria Smith logo + name ONCE here only) */}
      <header className="relative z-30 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 sm:gap-6 px-4 py-3 sm:px-8 sm:py-5">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center whitespace-nowrap shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
        >
          <VictoriaCrownLogo brandName={settings.brandName} />
        </Link>

        <div className="flex items-center gap-2 shrink-0">
          <MusicControl isPlaying={musicOn} onToggle={setMusicOn} />
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center lg:items-end px-4 py-4 sm:px-8 sm:py-6">
        {loading && (
          <div className="flex w-full flex-col items-center justify-center gap-4 py-14 text-center">
            <div className="h-11 w-11 animate-spin rounded-full border-2 border-[#E9D29A]/25 border-t-[#E9D29A]" />
            <p className="text-sm tracking-wide text-[#D2DFEE]">
              Unsealing your private holiday invitation...
            </p>
          </div>
        )}

        {/* STATE: REWARD REVEAL (Just Claimed!) */}
        {!loading && claimedReward && phase === 'reveal' && (
          <motion.section
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            aria-live="polite"
            className="glass-navy-card relative w-full max-w-lg overflow-hidden rounded-3xl p-6 sm:p-9 text-center"
          >
            {/* One-Shot Soft Champagne-Gold Shimmer Sweep on Reveal */}
            <motion.div
              aria-hidden="true"
              initial={{ x: '-130%', opacity: 0 }}
              animate={{ x: '160%', opacity: [0, 0.56, 0] }}
              transition={{ duration: 1.25, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              style={{
                willChange: 'transform, opacity',
                background:
                  'linear-gradient(108deg, transparent 22%, rgba(233, 210, 154, 0.24) 45%, rgba(255, 250, 230, 0.38) 50%, rgba(233, 210, 154, 0.2) 55%, transparent 78%)',
              }}
              className="pointer-events-none absolute inset-y-0 -left-1/2 z-20 w-[120%] skew-x-[-16deg]"
            />

            <div className="relative z-10 flex flex-col items-center">
              <h1 className="font-display text-2xl sm:text-[2.2rem] font-bold tracking-[0.11em] bg-gradient-to-b from-[#FFFDF7] via-[#E9D29A] to-[#BC8E38] bg-clip-text text-transparent drop-shadow-[0_6px_22px_rgba(233,210,154,0.34)]">
                CONGRATULATIONS!
              </h1>

              <h2 className="mt-2 font-sans text-xs sm:text-sm font-semibold tracking-[0.22em] text-[#B9DFEE]/90 text-balance">
                YOUR CHRISTMAS SURPRISE HAS ARRIVED!
              </h2>

              {/* Reward Visual with Gentle Ambient Golden Entry Glow */}
              <div className="relative my-5 sm:my-6 flex items-center justify-center">
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0.2, scale: 0.88 }}
                  animate={{ opacity: [0.42, 0.78, 0.52], scale: [0.94, 1.08, 1] }}
                  transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    willChange: 'transform, opacity',
                    background:
                      'radial-gradient(circle, rgba(233,210,154,0.42) 0%, rgba(168,221,245,0.12) 48%, transparent 74%)',
                  }}
                  className="pointer-events-none absolute -inset-8 rounded-full"
                />
                <div className="relative z-10">
                  <RewardArtBadge
                    imageKey={claimedReward.reward.imageKey}
                    size="lg"
                  />
                </div>
              </div>

              {/* Unified Reward Typography Directly Inside Glass Card (No Nested Boxes) */}
              <h3 className="font-display text-2xl sm:text-[1.9rem] leading-snug font-bold tracking-[0.02em] bg-gradient-to-b from-[#FFF9E6] via-[#E9D29A] to-[#C89B42] bg-clip-text text-transparent text-balance">
                {claimedReward.reward.title}
              </h3>

              <p className="mt-2.5 max-w-md text-[15px] sm:text-base leading-[1.65] text-[#D2DFEE]">
                {claimedReward.reward.description}
              </p>

              {/* Elegant Gold Check Seal + Human-Friendly Local Claim Time */}
              <div className="mt-5 flex flex-col items-center gap-1.5">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold tracking-[0.08em] text-[#E9D29A]">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#FFF3CE] via-[#E9D29A] to-[#B88B36] text-[#040B18] shadow-[0_0_16px_rgba(233,210,154,0.55)]"
                    aria-hidden="true"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                  </span>
                  <span>Claim Confirmed</span>
                </div>
                <p className="text-xs sm:text-sm text-[#B9DFEE]/90">
                  {formatCustomerLocalDateTime(claimedReward.claimedAt)}
                </p>

                {claimedReward.claimCode && (
                  <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#E9D29A]/40 bg-[#02060F]/85 px-3.5 py-1.5 text-xs shadow-[inset_0_1px_0_rgba(255,245,214,0.14)]">
                    <span className="text-[#C9D8E8]/80 tracking-wide">Claim Code:</span>
                    <code className="font-mono-tabular font-bold tracking-[0.12em] text-[#FFF4D6]">
                      {claimedReward.claimCode}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyClaimCode(claimedReward.claimCode)}
                      aria-label="Copy claim code"
                      className="inline-flex items-center gap-1 rounded-full border border-[#E9D29A]/40 bg-[#0B203B]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#E9D29A] hover:border-[#E9D29A] hover:text-[#FFF8E4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
                    >
                      {copiedCode === claimedReward.claimCode ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                          <span className="text-emerald-300">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div
                className="my-5 h-px w-full bg-gradient-to-r from-transparent via-[#E9D29A]/30 to-transparent"
                aria-hidden="true"
              />

              {/* Single Official Messenger Contact CTA (Only on CONGRATULATIONS reveal) */}
              <div className="w-full">
                <p className="text-xs sm:text-sm tracking-[0.02em] text-[#D2DFEE]">
                  To receive your reward, message us:
                </p>

                <motion.a
                  href="https://m.me/Victoriasmithofficial77"
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="group mt-3 flex min-h-[54px] w-full items-center justify-between gap-3 rounded-full border border-[#FFFDF5]/75 bg-gradient-to-b from-[#FFF3CF] via-[#E9D29A] to-[#B88933] px-5 py-3 text-xs sm:text-sm font-bold tracking-[0.09em] text-[#040B18] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_14px_40px_rgba(233,210,154,0.38),0_8px_22px_rgba(2,5,12,0.65)] transition-all duration-200 hover:brightness-105 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_18px_46px_rgba(233,210,154,0.48)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#006AFF] to-[#00B2FF] text-white shadow-[0_2px_8px_rgba(0,106,255,0.4)]"
                    aria-hidden="true"
                  >
                    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.42 3.14 7.17.16.15.26.35.27.57l.05 1.78c.02.57.61.94 1.13.71l1.98-.88c.17-.08.36-.09.54-.04.92.25 1.89.39 2.89.39 5.64 0 10-4.13 10-9.7C22 6.13 17.64 2 12 2zm5.89 7.46l-2.94 4.66c-.46.73-1.45.92-2.14.4l-2.34-1.76a.6.6 0 00-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.94-4.66c.46-.73 1.45-.92 2.14-.4l2.34 1.76a.6.6 0 00.72 0l3.16-2.4c.42-.32.97.18.69.63z" />
                    </svg>
                  </span>
                  <span className="truncate">CONTACT VICTORIA SMITH</span>
                  <ExternalLink
                    className="h-4 w-4 shrink-0 text-[#040B18]/80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </motion.a>
              </div>

              {/* Premium "Wonderful, Thank You" Button with Clear Tap Feedback */}
              <div className="mt-4 w-full">
                <AnimatePresence mode="wait">
                  {acknowledged ? (
                    <motion.div
                      key="acknowledged-state"
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="flex flex-col items-center gap-3 w-full pt-1"
                    >
                      <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#E9D29A]">
                        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Thank you! Your Christmas keepsake is safely recorded.</span>
                      </div>
                      <motion.button
                        type="button"
                        onClick={() => navigate('/')}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#E9D29A]/50 bg-[#0B203B]/80 px-7 py-3 text-sm font-semibold tracking-[0.04em] text-[#F8FCFF] backdrop-blur-lg shadow-[inset_0_1px_0_rgba(255,245,214,0.18),0_10px_28px_rgba(2,5,12,0.65)] transition-all duration-200 hover:border-[#E9D29A]/85 hover:shadow-[0_0_26px_rgba(233,210,154,0.24)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
                      >
                        <Home className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
                        Return to Wonderland
                      </motion.button>
                    </motion.div>
                  ) : (
                    <motion.button
                      key="wonderful-button"
                      type="button"
                      onClick={() => setAcknowledged(true)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full border border-[#E9D29A]/55 bg-gradient-to-r from-[#E9D29A]/18 via-[#F8E7B9]/24 to-[#C8A152]/18 px-7 py-3 text-xs sm:text-sm font-semibold tracking-[0.14em] text-[#F9EDC8] backdrop-blur-lg shadow-[inset_0_1px_0_rgba(255,250,230,0.22),0_10px_28px_rgba(2,5,12,0.55)] transition-all duration-200 hover:border-[#E9D29A]/90 hover:from-[#E9D29A]/28 hover:via-[#F8E7B9]/34 hover:to-[#C8A152]/28 hover:shadow-[0_0_28px_rgba(233,210,154,0.3)] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
                    >
                      <Check className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
                      WONDERFUL, THANK YOU
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.section>
        )}

        {/* STATE: VALID UNCLAIMED (Direct Gift Box Page + Name Gate Above Button) */}
        {!loading && validation?.status === 'valid_unclaimed' && !claimedReward && (
          <div className="flex w-full lg:w-[58%] flex-col items-center text-center">
            <motion.div
              animate={{ opacity: isSequenceActive ? 0.2 : 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <p className="mb-2 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#B9DFEE]/90">
                {validation.campaign?.name || 'Holiday Gift Invitation'}
                {validation.link.customerName ? ` · For ${validation.link.customerName}` : ''}
              </p>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.1] tracking-[0.015em] bg-gradient-to-b from-[#FFF9E6] via-[#E9D29A] to-[#B98B35] bg-clip-text text-transparent drop-shadow-[0_8px_28px_rgba(2,5,12,0.95)] text-balance">
                {settings.campaignHeadline}
              </h1>

              <p className="mt-2.5 max-w-md text-[15px] sm:text-base leading-[1.6] text-[#D2DFEE] drop-shadow-[0_2px_12px_rgba(2,5,12,0.95)]">
                A bespoke Christmas surprise awaits inside, curated with warmest wishes.
              </p>
            </motion.div>

            {/* Realistic 3D Deep Red Velvet & Champagne Gold Gift Box with Gentle Camera Zoom */}
            <motion.div
              animate={{
                scale:
                  phase === 'tap'
                    ? 1.06
                    : phase === 'anticipation'
                    ? 1.11
                    : phase === 'burst'
                    ? 1.15
                    : 1,
              }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              style={{ willChange: 'transform' }}
              className="relative my-2 h-[240px] w-full max-w-[330px] sm:my-3 sm:h-[320px] sm:max-w-[380px]"
            >
              <MysteryGiftBox3D
                phase={phase}
                onTap={handleBoxTap}
                interactive={!isOpening && Boolean(sanitizeCustomerName(customerNameInput))}
                className="h-full w-full"
              />
            </motion.div>

            <AnimatePresence mode="wait">
              {phase === 'idle' ? (
                <motion.form
                  key="idle-prompt"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleBoxTap();
                  }}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="flex w-full max-w-sm flex-col items-center gap-3"
                >
                  {errorMessage && (
                    <p
                      role="alert"
                      className="w-full rounded-xl border border-rose-400/40 bg-[#450A0A]/88 px-4 py-2.5 text-xs text-rose-100 backdrop-blur-md"
                    >
                      {errorMessage}
                    </p>
                  )}

                  <div className="w-full text-left">
                    <label
                      htmlFor="gift-customer-name"
                      className="block font-display text-xs sm:text-[13px] font-semibold tracking-[0.08em] text-[#E9D29A] mb-1.5"
                    >
                      Enter your name
                    </label>
                    <input
                      id="gift-customer-name"
                      type="text"
                      required
                      maxLength={60}
                      value={customerNameInput}
                      onChange={(e) =>
                        setCustomerNameInput(
                          e.target.value.replace(/[\u0000-\u001F\u007F]/g, '').slice(0, 60)
                        )
                      }
                      placeholder="Your name"
                      autoComplete="name"
                      className="min-h-[48px] w-full rounded-xl border border-[#E9D29A]/35 bg-[#030812]/88 px-4 py-3 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/45 backdrop-blur-lg shadow-[inset_0_1px_0_rgba(255,245,214,0.14),0_10px_28px_rgba(2,5,12,0.68)] focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/45 focus:outline-none transition-all duration-200"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isOpening || !sanitizeCustomerName(customerNameInput)}
                    className="inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full border border-[#FFF7DF]/70 bg-gradient-to-b from-[#FFF3CF] via-[#E9D29A] to-[#B88933] px-7 py-3.5 text-sm sm:text-base font-bold tracking-[0.09em] text-[#040B18] shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_14px_40px_rgba(233,210,154,0.36),0_8px_22px_rgba(2,5,12,0.68)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02] hover:brightness-105 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_46px_rgba(233,210,154,0.46)] active:scale-[0.97] cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
                  >
                    <Gift className="h-5 w-5 text-[#040B18]" aria-hidden="true" />
                    TAP TO OPEN YOUR GIFT
                  </button>

                  <p className="text-xs sm:text-sm tracking-[0.01em] text-[#C9D8E8]/85">
                    Tap the enchanted gift box to discover your festive treasure.
                  </p>

                  {(validation.campaign?.expiresAt || validation.link.expiresAt) && (
                    <p className="text-xs text-[#B9DFEE]/85">
                      Valid until{' '}
                      {formatCustomerLocalDateTime(
                        validation.campaign?.expiresAt || validation.link.expiresAt
                      )}
                    </p>
                  )}
                </motion.form>
              ) : (
                <motion.p
                  key="opening-status"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="font-display text-sm sm:text-base tracking-[0.16em] text-[#E9D29A] drop-shadow-[0_2px_14px_rgba(0,0,0,0.92)]"
                >
                  {phase === 'tap' && 'AWAKENING THE HOLIDAY MAGIC...'}
                  {phase === 'anticipation' && 'UNFASTENING THE GOLDEN RIBBON...'}
                  {phase === 'burst' && 'YOUR CHRISTMAS TREASURE IS EMERGING!'}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* STATE: ALREADY CLAIMED */}
        {!loading && !claimedReward && validation?.status === 'already_claimed' && (
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="glass-navy-card relative w-full max-w-lg rounded-3xl p-6 sm:p-9 text-center"
          >
            <div className="flex flex-col items-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#0B203B]/80 text-[#E9D29A] shadow-[0_0_28px_rgba(233,210,154,0.24)]">
                <Gift className="h-6 w-6" aria-hidden="true" />
              </div>

              <h1 className="font-display text-xl sm:text-[1.65rem] leading-snug font-bold tracking-[0.05em] bg-gradient-to-b from-[#FFF9E6] via-[#E9D29A] to-[#BC8E38] bg-clip-text text-transparent text-balance">
                OH NO! SANTA HAS ALREADY DELIVERED YOUR GIFT!
              </h1>
              <p className="mt-2.5 text-[15px] sm:text-base text-[#D2DFEE] leading-[1.65]">
                This private Christmas invitation has already been unsealed and delivered. Merry Christmas!
              </p>

              <div
                className="my-5 h-px w-full bg-gradient-to-r from-transparent via-[#E9D29A]/30 to-transparent"
                aria-hidden="true"
              />

              <p className="font-sans text-xs font-semibold tracking-[0.2em] text-[#B9DFEE]/90">
                YOUR CHRISTMAS SURPRISE HAS ARRIVED!
              </p>

              <div className="my-4 flex justify-center">
                <RewardArtBadge imageKey={validation.rewardImageKey} size="lg" />
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[0.02em] bg-gradient-to-b from-[#FFF9E6] via-[#E9D29A] to-[#C89B42] bg-clip-text text-transparent text-balance">
                {validation.rewardTitle}
              </h2>
              <p className="mt-2 max-w-md text-sm sm:text-[15px] text-[#D2DFEE] leading-[1.65]">
                {validation.rewardDescription}
              </p>
              {validation.link.customerName && (
                <p className="mt-3 text-xs sm:text-sm font-medium text-[#E9D29A]">
                  Claimed by {validation.link.customerName}
                </p>
              )}
              <p className="mt-1.5 text-xs sm:text-sm text-[#B9DFEE]/90">
                Claimed on {formatCustomerLocalDateTime(validation.claimedAt)}
              </p>

              {validation.link.tokenHash && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#E9D29A]/40 bg-[#02060F]/85 px-3.5 py-1.5 text-xs shadow-[inset_0_1px_0_rgba(255,245,214,0.14)]">
                  <span className="text-[#C9D8E8]/80 tracking-wide">Claim Code:</span>
                  <code className="font-mono-tabular font-bold tracking-[0.12em] text-[#FFF4D6]">
                    {validation.link.tokenHash.slice(0, 8).toUpperCase()}
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyClaimCode(
                        validation.link.tokenHash.slice(0, 8).toUpperCase()
                      )
                    }
                    aria-label="Copy claim code"
                    className="inline-flex items-center gap-1 rounded-full border border-[#E9D29A]/40 bg-[#0B203B]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#E9D29A] hover:border-[#E9D29A] hover:text-[#FFF8E4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
                  >
                    {copiedCode === validation.link.tokenHash.slice(0, 8).toUpperCase() ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <div className="mt-6 flex w-full sm:w-auto flex-wrap items-center justify-center gap-3">
                <Link
                  to="/"
                  className="inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#FFFDF5]/70 bg-gradient-to-b from-[#FFF3CF] via-[#E9D29A] to-[#B88933] px-7 py-3 text-sm font-bold tracking-[0.06em] text-[#040B18] shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_12px_34px_rgba(233,210,154,0.32)] transition-all duration-200 hover:scale-[1.02] hover:brightness-105 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  Return to Wonderland
                </Link>
              </div>
            </div>
          </motion.section>
        )}

        {/* STATE: EXPIRED */}
        {!loading && !claimedReward && validation?.status === 'expired' && (
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="glass-navy-card w-full max-w-md rounded-3xl p-6 sm:p-9 text-center"
          >
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#0B203B]/80 text-[#A8DDF5] shadow-[0_0_26px_rgba(168,221,245,0.2)]">
              <Clock className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[0.04em] bg-gradient-to-b from-[#FFF9E6] via-[#E9D29A] to-[#BC8E38] bg-clip-text text-transparent text-balance">
              THIS CHRISTMAS GIFT LINK HAS EXPIRED.
            </h1>
            <p className="mt-3 text-[15px] text-[#D2DFEE] leading-[1.65]">
              The magical window for this private holiday invitation has closed. Please reach out to Victoria Smith for a new seasonal invitation.
            </p>
            {validation.expiresAt && (
              <p className="mt-2.5 text-xs sm:text-sm text-[#B9DFEE]/90">
                Expired on {formatCustomerLocalDateTime(validation.expiresAt)}
              </p>
            )}
            <Link
              to="/"
              className="mt-6 inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#FFFDF5]/70 bg-gradient-to-b from-[#FFF3CF] via-[#E9D29A] to-[#B88933] px-7 py-3 text-sm font-bold tracking-[0.06em] text-[#040B18] shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_12px_34px_rgba(233,210,154,0.32)] transition-all duration-200 hover:scale-[1.02] hover:brightness-105 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Back to Homepage
            </Link>
          </motion.section>
        )}

        {/* STATE: CAMPAIGN PAUSED OR ENDED */}
        {!loading && !claimedReward && validation?.status === 'campaign_blocked' && (
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="glass-navy-card w-full max-w-md rounded-3xl p-6 sm:p-9 text-center"
          >
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#0B203B]/80 text-[#E9D29A] shadow-[0_0_26px_rgba(233,210,154,0.22)]">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[0.04em] bg-gradient-to-b from-[#FFF9E6] via-[#E9D29A] to-[#BC8E38] bg-clip-text text-transparent text-balance">
              {validation.campaignStatus === 'paused'
                ? 'THIS HOLIDAY CAMPAIGN IS PAUSED.'
                : 'THIS HOLIDAY CAMPAIGN HAS ENDED.'}
            </h1>
            <p className="mt-3 text-[15px] text-[#D2DFEE] leading-[1.65]">
              &ldquo;{validation.campaignName}&rdquo; is currently {validation.campaignStatus}. Gift unsealing is temporarily unavailable.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#E9D29A]/50 bg-[#0B203B]/80 px-7 py-3 text-sm font-semibold text-[#F8FCFF] backdrop-blur-lg transition-all duration-200 hover:border-[#E9D29A]/85 hover:scale-[1.02] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
            >
              <Home className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
              Back to Homepage
            </Link>
          </motion.section>
        )}

        {/* STATE: INVALID */}
        {!loading && !claimedReward && (!validation || validation.status === 'invalid') && (
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="glass-navy-card w-full max-w-md rounded-3xl p-6 sm:p-9 text-center"
          >
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#0B203B]/80 text-rose-300 shadow-[0_0_26px_rgba(251,113,133,0.18)]">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[0.04em] bg-gradient-to-b from-[#FFF9E6] via-[#E9D29A] to-[#BC8E38] bg-clip-text text-transparent text-balance">
              THIS GIFT LINK IS NOT VALID.
            </h1>
            <p className="mt-3 text-[15px] text-[#D2DFEE] leading-[1.65]">
              We could not verify this private holiday invitation. Please double-check your link or return to Victoria Smith&apos;s Christmas Wonderland.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#FFFDF5]/70 bg-gradient-to-b from-[#FFF3CF] via-[#E9D29A] to-[#B88933] px-7 py-3 text-sm font-bold tracking-[0.06em] text-[#040B18] shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_12px_34px_rgba(233,210,154,0.32)] transition-all duration-200 hover:scale-[1.02] hover:brightness-105 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Return to Homepage
            </Link>
          </motion.section>
        )}
      </main>
    </div>
  );
};
