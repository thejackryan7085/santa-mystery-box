import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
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
import { ChristmasTreeMotif, FestiveGarland } from '../components/FestiveGarland';
import { giftDataService } from '../services/giftDataService';
import type { ClaimResult, GiftValidationState, Reward } from '../types/christmas';
import { audioEngine } from '../utils/audioEngine';
import { formatCustomerLocalDateTime } from '../utils/dateTime';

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
  } | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [customerNameInput, setCustomerNameInput] = useState('');

  // Synchronous guards prevent duplicate taps within a single click/open sequence
  const claimLockRef = useRef(false);
  const claimSucceededRef = useRef(false);
  const activeTokenRef = useRef(normalizedToken);
  activeTokenRef.current = normalizedToken;

  useEffect(() => {
    let cancelled = false;

    claimLockRef.current = false;
    claimSucceededRef.current = false;
    setLoading(true);
    setPhase('idle');
    setIsOpening(false);
    setErrorMessage(null);
    setClaimedReward(null);
    setAcknowledged(false);
    setCustomerNameInput('');

    const runInitialValidation = async () => {
      try {
        const result = await giftDataService.validateGiftLink(normalizedToken);
        if (cancelled || claimSucceededRef.current || claimLockRef.current) return;
        setValidation(result);
      } catch {
        if (cancelled || claimSucceededRef.current || claimLockRef.current) return;
        setValidation({ status: 'invalid' });
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void runInitialValidation();

    return () => {
      cancelled = true;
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
        particleCount: 135,
        spread: 95,
        startVelocity: 48,
        origin: { y: 0.56 },
        colors: ['#FFF5D6', '#E9D29A', '#A8DDF5', '#F8FCFF', '#B91C1C'],
      });
      window.setTimeout(() => {
        confetti({
          particleCount: 85,
          angle: 60,
          spread: 72,
          startVelocity: 44,
          origin: { x: 0.12, y: 0.62 },
          colors: ['#FFF5D6', '#E9D29A', '#A8DDF5', '#F8FCFF'],
        });
        confetti({
          particleCount: 85,
          angle: 120,
          spread: 72,
          startVelocity: 44,
          origin: { x: 0.88, y: 0.62 },
          colors: ['#FFF5D6', '#E9D29A', '#A8DDF5', '#F8FCFF'],
        });
      }, 180);
      window.setTimeout(() => {
        confetti({
          particleCount: 70,
          spread: 110,
          startVelocity: 36,
          origin: { y: 0.45 },
          colors: ['#E9D29A', '#FFD166', '#FFFFFF', '#A8DDF5'],
        });
      }, 420);
    } catch {
      // Safe no-op if canvas confetti cannot run
    }
  };

  const handleBoxTap = async () => {
    const trimmedCustomerName = customerNameInput.trim();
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
    setIsOpening(true);
    setErrorMessage(null);

    // Step 1: Tap & Shake
    setPhase('tap');
    audioEngine.playBoxTap();

    await new Promise((r) => window.setTimeout(r, 650));
    if (activeTokenRef.current !== normalizedToken) return;

    // Step 2: Anticipation (light glows, lid loosens) + atomic claim transaction
    setPhase('anticipation');
    audioEngine.playAnticipation();

    let claimResult: ClaimResult;
    try {
      const claimPromise = giftDataService.claimGiftLink(normalizedToken, trimmedCustomerName);
      const minAnticipationDelay = new Promise((r) => window.setTimeout(r, 950));
      const [result]: [ClaimResult, unknown] = await Promise.all([
        claimPromise,
        minAnticipationDelay,
      ]);
      claimResult = result;
    } catch {
      if (activeTokenRef.current !== normalizedToken || claimSucceededRef.current) return;
      claimLockRef.current = false;
      setPhase('idle');
      setIsOpening(false);
      setErrorMessage('Could not unseal your gift right now. Please tap the gift box again.');
      return;
    }

    if (activeTokenRef.current !== normalizedToken || claimSucceededRef.current) return;

    if (!claimResult.ok) {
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
    };

    // Step 3: Burst (lid flies open, golden & icy particles burst + confetti explosion)
    setPhase('burst');
    audioEngine.playBurst();
    fireChristmasConfetti();

    await new Promise((r) => window.setTimeout(r, 950));
    if (activeTokenRef.current !== normalizedToken) return;

    // Step 4: Reveal Congratulations Card with the reward returned by this claim
    setClaimedReward(revealedReward);
    setPhase('reveal');
    audioEngine.playReveal();
    setIsOpening(false);
  };

  const showOpeningSanta = phase === 'burst' || phase === 'reveal' || Boolean(claimedReward);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#040B16] text-[#F8FCFF] flex flex-col">
      {/* Obsidian-Midnight & Aurora Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,#11325A_0%,#081931_50%,#040B16_100%)]" />
        <div
          className="animate-aurora absolute -top-24 left-[10%] h-[380px] w-[80vw] rounded-full blur-3xl"
          style={{
            background:
              'linear-gradient(120deg, rgba(168,221,245,0.2) 0%, rgba(20,83,45,0.18) 48%, rgba(233,210,154,0.16) 100%)',
          }}
        />

        {/* Bright, Warm, Clearly Visible Santa with Soft Golden Rim Glow */}
        <div className="absolute inset-y-0 left-0 w-full lg:w-[56vw] flex items-end justify-center lg:justify-start pointer-events-none">
          {/* Warm Golden Rim Halo Behind Santa */}
          <div
            className="absolute left-[6%] bottom-[8%] h-[62vh] w-[78%] max-w-[540px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(233,210,154,0.3) 0%, rgba(255,224,148,0.14) 45%, transparent 72%)',
            }}
          />

          {/* Bright Santa Portrait Framed Beside/Behind the Gift Box */}
          <div className="relative h-[68vh] sm:h-[78vh] lg:h-[88vh] w-full max-w-[660px] opacity-95">
            <ReferenceArtworkSlice
              region={showOpeningSanta ? 'santa_opening_box' : 'hero_santa_box'}
              alt="Joyful Santa Claus smiling warmly in the snowy Christmas village"
              className="h-full w-full object-cover object-top brightness-110 contrast-105 drop-shadow-[0_0_32px_rgba(233,210,154,0.32)]"
            />
            {/* Gentle edge-only feathering into obsidian-midnight sky */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#040B16]/45 via-transparent to-[#040B16]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#040B16] via-transparent to-[#040B16]/50" />
            <div className="lg:hidden absolute inset-0 bg-[#040B16]/48" />
          </div>
        </div>
      </div>

      <SnowfallCanvas density={85} withGoldSparkles className="fixed z-10" />

      {/* Festive Evergreen Garland & Fairy Lights */}
      <FestiveGarland className="relative z-30 shrink-0" />

      {/* Top Navigation */}
      <header className="relative z-30 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-5">
        <Link
          to="/"
          className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A] rounded-lg"
        >
          <VictoriaCrownLogo />
        </Link>

        <div className="flex items-center gap-3 shrink-0">
          <MusicControl isPlaying={musicOn} onToggle={setMusicOn} />
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center lg:items-end px-5 py-7 sm:px-8">
        {loading && (
          <div className="flex w-full flex-col items-center justify-center gap-4 py-16 text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-2 border-[#E9D29A]/20 border-t-[#E9D29A]" />
            <p className="text-sm tracking-wide text-[#D7E3F0]">
              Unsealing your private holiday invitation...
            </p>
          </div>
        )}

        {/* STATE: REWARD REVEAL (Just Claimed!) */}
        {!loading && claimedReward && phase === 'reveal' && (
          <motion.section
            initial={{ opacity: 0, y: 24, scale: 0.965 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            aria-live="polite"
            className="relative w-full max-w-lg rounded-3xl border border-[#E9D29A]/50 bg-gradient-to-b from-[#0E2442]/96 via-[#08162B]/98 to-[#040B16]/99 p-6 sm:p-9 text-center shadow-[inset_0_1px_0_rgba(255,248,225,0.16),0_28px_85px_rgba(2,6,14,0.8),0_0_55px_rgba(233,210,154,0.16)] backdrop-blur-xl"
          >
            <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#E9D29A]/18" aria-hidden="true" />

            <div className="relative z-10 flex flex-col items-center">
              <div className="mb-4 flex items-center gap-3">
                <ChristmasTreeMotif className="h-8 w-6 opacity-90" />
                <VictoriaCrownLogo centered compact />
                <ChristmasTreeMotif className="h-8 w-6 opacity-90" />
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.12em] bg-gradient-to-b from-[#FFF9E6] via-[#ECD396] to-[#C29644] bg-clip-text text-transparent drop-shadow-[0_4px_16px_rgba(233,210,154,0.28)]">
                CONGRATULATIONS!
              </h1>

              <h2 className="mt-2 font-display text-xs sm:text-sm font-bold tracking-[0.2em] text-[#BEE6FA] text-balance">
                YOUR CHRISTMAS SURPRISE HAS ARRIVED!
              </h2>

              <p className="mt-2.5 text-sm sm:text-base text-[#F8FCFF]/95">
                Santa has thoughtfully prepared a bespoke holiday reward especially for you.
              </p>

              <div className="my-6 flex items-center justify-center">
                <RewardArtBadge imageKey={claimedReward.reward.imageKey} size="lg" />
              </div>

              <div className="w-full rounded-2xl border border-[#E9D29A]/45 bg-gradient-to-b from-[#0B1D36]/95 to-[#040B16]/98 px-5 py-5 shadow-[inset_0_1px_0_rgba(255,246,214,0.08)]">
                <h3 className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#F6E6BE] text-balance">
                  {claimedReward.reward.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#D7E3F0]/90">
                  {claimedReward.reward.description}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-[#BEE6FA]">
                <CheckCircle2 className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
                <span>Claim Confirmed</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {formatCustomerLocalDateTime(claimedReward.claimedAt)}
                </span>
              </div>

              <div className="mt-5 w-full rounded-2xl border border-[#E9D29A]/35 bg-gradient-to-b from-[#0A1B33]/92 to-[#040B16]/96 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,246,214,0.1)]">
                <h4 className="font-display text-xs sm:text-sm font-bold tracking-[0.08em] text-[#F6E6BE]">
                  Claim your reward on our official page
                </h4>
                <div className="mt-3 flex flex-col gap-2.5">
                  <a
                    href="https://www.facebook.com/Victoriasmithofficial07"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex w-full items-center justify-between gap-3 rounded-xl border border-[#E9D29A]/45 bg-gradient-to-r from-[#0F2A54]/95 via-[#184486]/90 to-[#0D2345]/95 px-4 py-3 text-left text-xs sm:text-sm font-semibold text-[#FFF8E4] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_6px_18px_rgba(4,11,22,0.45)] transition-all duration-300 hover:border-[#E9D29A]/85 hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E9D29A]/45 bg-[#1877F2] text-white shadow-sm"
                        aria-hidden="true"
                      >
                        <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.5-1.5h1.7V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2V11H7.5v3h2.6v8h3.4z" />
                        </svg>
                      </span>
                      <span className="truncate tracking-wide">Victoriasmithofficial07</span>
                    </span>
                    <ExternalLink
                      className="h-4 w-4 shrink-0 text-[#E9D29A] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </a>

                  <a
                    href="https://www.facebook.com/Victoriasmithofficial77"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex w-full items-center justify-between gap-3 rounded-xl border border-[#E9D29A]/45 bg-gradient-to-r from-[#0F2A54]/95 via-[#184486]/90 to-[#0D2345]/95 px-4 py-3 text-left text-xs sm:text-sm font-semibold text-[#FFF8E4] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_6px_18px_rgba(4,11,22,0.45)] transition-all duration-300 hover:border-[#E9D29A]/85 hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9D29A]"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E9D29A]/45 bg-[#1877F2] text-white shadow-sm"
                        aria-hidden="true"
                      >
                        <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.5-1.5h1.7V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2V11H7.5v3h2.6v8h3.4z" />
                        </svg>
                      </span>
                      <span className="truncate tracking-wide">Victoriasmithofficial77</span>
                    </span>
                    <ExternalLink
                      className="h-4 w-4 shrink-0 text-[#E9D29A] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>

              <p className="mt-4 text-sm text-[#C9D8E8]/90">
                Wishing you a luminous, joyful, and unforgettable Christmas.
              </p>

              {acknowledged ? (
                <div className="mt-6 flex flex-col items-center gap-3 w-full">
                  <p className="text-xs leading-relaxed text-[#E9D29A]/95">
                    Your holiday keepsake is securely recorded. You may revisit this private invitation anytime to admire your reward.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E9D29A]/35 bg-[#0C203C] px-6 py-3 text-sm font-semibold text-[#F8FCFF] hover:border-[#E9D29A]/65 transition-all duration-300 cursor-pointer"
                  >
                    <Home className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
                    Return to Wonderland
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAcknowledged(true)}
                  className="mt-6 inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#FFF8E4]/75 bg-gradient-to-b from-[#FFF5D8] via-[#E9CF92] to-[#BA8F3E] px-8 py-3.5 text-sm font-bold tracking-[0.12em] text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_12px_34px_rgba(233,210,154,0.34)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02] hover:brightness-105 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E3]"
                >
                  WONDERFUL, THANK YOU
                </button>
              )}
            </div>
          </motion.section>
        )}

        {/* STATE: VALID UNCLAIMED (Interactive 4-Step Layered Box Opening) */}
        {!loading && validation?.status === 'valid_unclaimed' && !claimedReward && (
          <div className="flex w-full lg:w-[58%] flex-col items-center text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#E9D29A]/45 bg-gradient-to-r from-[#6D1318]/80 via-[#040B16]/85 to-[#0E3F24]/80 px-4 py-1 text-xs font-medium tracking-[0.08em] text-[#FFF4D6] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,246,214,0.18)]">
              <Sparkles className="h-3.5 w-3.5 text-[#E9D29A]" aria-hidden="true" />
              <span>{validation.campaign?.name || 'Victoria Smith Holiday Gift'}</span>
              {validation.link.customerName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#E9D29A]">For {validation.link.customerName}</span>
                </>
              )}
            </div>

            <div className="flex items-center justify-center gap-3">
              <ChristmasTreeMotif className="hidden sm:block h-8 w-6 opacity-90" />
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[0.03em] bg-gradient-to-b from-[#FFFFFF] via-[#FFF4D6] to-[#DFBC71] bg-clip-text text-transparent drop-shadow-[0_6px_24px_rgba(4,11,22,0.9)] text-balance">
                Santa&apos;s Mystery Gift Box
              </h1>
              <ChristmasTreeMotif className="hidden sm:block h-8 w-6 opacity-90" />
            </div>
            <p className="mt-2.5 max-w-md text-sm sm:text-base leading-relaxed text-[#E3EDF7]/90 drop-shadow-[0_2px_12px_rgba(4,11,22,0.95)]">
              A bespoke Christmas surprise awaits inside, curated with warmest wishes.
            </p>

            {/* Rich Layered Glowing Crimson & Silver Gift Box */}
            <div className="relative my-3 h-[310px] w-full max-w-[390px] sm:h-[360px]">
              <MysteryGiftBox3D
                phase={phase}
                onTap={handleBoxTap}
                interactive={!isOpening && Boolean(customerNameInput.trim())}
                className="h-full w-full"
              />
            </div>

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
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="flex w-full max-w-sm flex-col items-center gap-3"
                >
                  {errorMessage && (
                    <p
                      role="alert"
                      className="w-full rounded-xl border border-rose-400/40 bg-[#450A0A]/85 px-4 py-2 text-xs text-rose-100"
                    >
                      {errorMessage}
                    </p>
                  )}

                  <div className="w-full text-left">
                    <label
                      htmlFor="gift-customer-name"
                      className="block font-display text-xs font-bold tracking-[0.12em] text-[#F6E6BE] mb-1.5"
                    >
                      Enter your name
                    </label>
                    <input
                      id="gift-customer-name"
                      type="text"
                      required
                      value={customerNameInput}
                      onChange={(e) => setCustomerNameInput(e.target.value)}
                      placeholder="Your name"
                      autoComplete="name"
                      className="w-full rounded-xl border border-[#E9D29A]/40 bg-[#040B16]/90 px-4 py-3 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/45 shadow-[inset_0_1px_0_rgba(255,248,225,0.08)] focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/40 focus:outline-none transition-all duration-200"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isOpening || !customerNameInput.trim()}
                    className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-[#FFF8E4]/75 bg-gradient-to-b from-[#FFF5D8] via-[#E9CF92] to-[#BA8F3E] px-8 py-4 text-sm sm:text-base font-bold tracking-[0.08em] text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_14px_38px_rgba(233,210,154,0.42),0_4px_16px_rgba(127,29,29,0.24)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.025] hover:brightness-105 active:scale-[0.985] cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E3]"
                  >
                    <Gift className="h-5 w-5 text-[#6F1418]" aria-hidden="true" />
                    TAP TO OPEN YOUR GIFT
                  </button>
                  <p className="text-xs sm:text-sm tracking-[0.01em] text-[#F8FCFF]/85 drop-shadow">
                    Tap the enchanted gift box to discover your festive treasure.
                  </p>
                  {(validation.campaign?.expiresAt || validation.link.expiresAt) && (
                    <p className="text-[11px] font-mono-tabular text-[#A8DDF5]/80 drop-shadow">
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
                  className="font-display text-sm sm:text-base tracking-[0.18em] text-[#F6E6BE] drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]"
                >
                  {phase === 'tap' && 'AWAKENING THE HOLIDAY MAGIC...'}
                  {phase === 'anticipation' && 'UNFASTENING THE SILVER RIBBON...'}
                  {phase === 'burst' && 'YOUR CHRISTMAS TREASURE IS EMERGING!'}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* STATE: ALREADY CLAIMED */}
        {!loading && !claimedReward && validation?.status === 'already_claimed' && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-lg rounded-3xl border border-[#E9D29A]/45 bg-gradient-to-b from-[#0E2442]/95 via-[#08162B]/98 to-[#040B16]/99 p-6 sm:p-9 text-center backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_26px_80px_rgba(2,6,14,0.78)]"
          >
            <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#E9D29A]/15" aria-hidden="true" />
            <div className="relative z-10">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E9D29A]/40 bg-[#050E1C] text-[#E9D29A] shadow-[inset_0_1px_0_rgba(255,246,214,0.12)]">
                <Gift className="h-7 w-7" aria-hidden="true" />
              </div>

              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[0.06em] bg-gradient-to-b from-[#FFF9E6] via-[#ECD396] to-[#C29644] bg-clip-text text-transparent text-balance">
                OH NO! SANTA HAS ALREADY DELIVERED YOUR GIFT!
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-[#D7E3F0]">
                This private Christmas invitation has already been unsealed and delivered. Merry Christmas!
              </p>

              <div className="mt-6 rounded-2xl border border-[#E9D29A]/30 bg-gradient-to-b from-[#0B1D36]/90 to-[#040B16]/95 p-5 text-center shadow-[inset_0_1px_0_rgba(255,246,214,0.06)]">
                <p className="font-display text-xs tracking-[0.18em] text-[#BEE6FA]">
                  YOUR CHRISTMAS SURPRISE HAS ARRIVED!
                </p>

                <div className="my-4 flex justify-center">
                  <RewardArtBadge imageKey={validation.rewardImageKey} size="lg" />
                </div>

                <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#F6E6BE]">
                  {validation.rewardTitle}
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-[#C9D8E8] leading-relaxed">
                  {validation.rewardDescription}
                </p>
                {validation.link.customerName && (
                  <p className="mt-3 text-xs sm:text-sm font-medium text-[#F6E6BE]">
                    Claimed by {validation.link.customerName}
                  </p>
                )}
                <p className="mt-2 text-xs font-mono-tabular text-[#A8DDF5]/90">
                  Claimed on {formatCustomerLocalDateTime(validation.claimedAt)}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#FFF8E4]/75 bg-gradient-to-b from-[#FFF5D8] via-[#E9CF92] to-[#BA8F3E] px-7 py-3 text-sm font-bold tracking-[0.06em] text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_10px_28px_rgba(233,210,154,0.3)] transition-all duration-300 hover:scale-[1.02] hover:brightness-105"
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
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rounded-3xl border border-[#A8DDF5]/30 bg-gradient-to-b from-[#0E2442]/95 to-[#040B16]/98 p-7 sm:p-9 text-center backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_24px_75px_rgba(2,6,14,0.75)]"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#A8DDF5]/35 bg-[#050E1C] text-[#A8DDF5]">
              <Clock className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[0.04em] text-[#F8FCFF] text-balance">
              THIS CHRISTMAS GIFT LINK HAS EXPIRED.
            </h1>
            <p className="mt-3 text-sm text-[#C9D8E8] leading-relaxed">
              The magical window for this private holiday invitation has closed. Please reach out to Victoria Smith for a new seasonal invitation.
            </p>
            {validation.expiresAt && (
              <p className="mt-2.5 text-xs font-mono-tabular text-[#A8DDF5]/90">
                Expired on {formatCustomerLocalDateTime(validation.expiresAt)}
              </p>
            )}
            <Link
              to="/"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full border border-[#FFF8E4]/75 bg-gradient-to-b from-[#FFF5D8] via-[#E9CF92] to-[#BA8F3E] px-7 py-3 text-sm font-bold tracking-[0.06em] text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_10px_28px_rgba(233,210,154,0.3)] transition-all duration-300 hover:scale-[1.02]"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Back to Homepage
            </Link>
          </motion.section>
        )}

        {/* STATE: CAMPAIGN PAUSED OR ENDED */}
        {!loading && !claimedReward && validation?.status === 'campaign_blocked' && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rounded-3xl border border-[#E9D29A]/40 bg-gradient-to-b from-[#0E2442]/95 to-[#040B16]/98 p-7 sm:p-9 text-center backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_24px_75px_rgba(2,6,14,0.75)]"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E9D29A]/40 bg-[#050E1C] text-[#E9D29A]">
              <Lock className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[0.04em] text-[#F6E6BE] text-balance">
              {validation.campaignStatus === 'paused'
                ? 'THIS HOLIDAY CAMPAIGN IS PAUSED.'
                : 'THIS HOLIDAY CAMPAIGN HAS ENDED.'}
            </h1>
            <p className="mt-3 text-sm text-[#C9D8E8] leading-relaxed">
              &ldquo;{validation.campaignName}&rdquo; is currently {validation.campaignStatus}. Gift unsealing is temporarily unavailable.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full border border-[#E9D29A]/40 bg-[#071426] px-7 py-3 text-sm font-semibold text-[#F8FCFF] hover:border-[#E9D29A]/70 transition-colors"
            >
              <Home className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
              Back to Homepage
            </Link>
          </motion.section>
        )}

        {/* STATE: INVALID */}
        {!loading && !claimedReward && (!validation || validation.status === 'invalid') && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rounded-3xl border border-rose-400/35 bg-gradient-to-b from-[#0E2442]/95 to-[#040B16]/98 p-7 sm:p-9 text-center backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_75px_rgba(2,6,14,0.75)]"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/35 bg-[#050E1C] text-rose-300">
              <AlertCircle className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[0.04em] text-[#F8FCFF] text-balance">
              THIS GIFT LINK IS NOT VALID.
            </h1>
            <p className="mt-3 text-sm text-[#C9D8E8] leading-relaxed">
              We could not verify this private holiday invitation. Please double-check your link or return to Victoria Smith&apos;s Christmas Wonderland.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full border border-[#FFF8E4]/75 bg-gradient-to-b from-[#FFF5D8] via-[#E9CF92] to-[#BA8F3E] px-7 py-3 text-sm font-bold tracking-[0.06em] text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_10px_28px_rgba(233,210,154,0.3)] transition-all duration-300 hover:scale-[1.02]"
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
