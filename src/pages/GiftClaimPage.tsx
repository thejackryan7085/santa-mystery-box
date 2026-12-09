import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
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

interface VisitClaimRecord {
  reward: Reward;
  claimedAt: string;
  customerName: string;
  acknowledged: boolean;
}

const VISIT_CLAIM_STORE_KEY = '__vsSantaVisitClaimedByToken';
const SESSION_CLAIM_PREFIX = 'vs_santa_claim_receipt:';

function getVisitClaimStore(): Map<string, VisitClaimRecord> {
  const host = globalThis as Record<string, unknown>;
  const existing = host[VISIT_CLAIM_STORE_KEY];
  if (existing instanceof Map) {
    return existing as Map<string, VisitClaimRecord>;
  }
  const created = new Map<string, VisitClaimRecord>();
  host[VISIT_CLAIM_STORE_KEY] = created;
  return created;
}

const claimedInVisitByToken = getVisitClaimStore();

function getSessionReceiptKey(token: string): string {
  return `${SESSION_CLAIM_PREFIX}${token}`;
}

function saveSessionClaimReceipt(token: string, record: VisitClaimRecord): void {
  if (!token || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(getSessionReceiptKey(token), JSON.stringify(record));
  } catch {
    // Ignore storage quota or privacy mode restrictions
  }
}

function consumeSessionClaimReceipt(token: string): VisitClaimRecord | null {
  if (!token || typeof window === 'undefined') return null;
  const key = getSessionReceiptKey(token);
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    // Consume immediately so a subsequent reload (genuinely new visit) shows already_claimed
    window.sessionStorage.removeItem(key);
    const parsed = JSON.parse(raw) as Partial<VisitClaimRecord>;
    if (!parsed || !parsed.reward || typeof parsed.claimedAt !== 'string') {
      return null;
    }
    return {
      reward: parsed.reward,
      claimedAt: parsed.claimedAt,
      customerName: parsed.customerName || 'Holiday Guest',
      acknowledged: Boolean(parsed.acknowledged),
    };
  } catch {
    return null;
  }
}

function resolveVisitClaimOnce(token: string): VisitClaimRecord | null {
  if (!token) return null;
  const inMemory = claimedInVisitByToken.get(token);
  if (inMemory) return inMemory;
  const fromSession = consumeSessionClaimReceipt(token);
  if (fromSession) {
    claimedInVisitByToken.set(token, fromSession);
    return fromSession;
  }
  return null;
}

export const GiftClaimPage: React.FC = () => {
  const { token = '' } = useParams<{ token?: string }>();
  const normalizedToken = token.trim();
  const navigate = useNavigate();

  const [initialVisitClaim] = useState<VisitClaimRecord | null>(() =>
    resolveVisitClaimOnce(normalizedToken)
  );

  const [musicOn, setMusicOn] = useState<boolean>(() => audioEngine.getIsPlaying());
  const [loading, setLoading] = useState<boolean>(() => !initialVisitClaim);
  const [validation, setValidation] = useState<GiftValidationState | null>(null);
  const [phase, setPhase] = useState<BoxOpenPhase>(() =>
    initialVisitClaim ? 'reveal' : 'idle'
  );
  const [isOpening, setIsOpening] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [claimedReward, setClaimedReward] = useState<{
    reward: Reward;
    claimedAt: string;
    customerName: string;
  } | null>(() =>
    initialVisitClaim
      ? {
          reward: initialVisitClaim.reward,
          claimedAt: initialVisitClaim.claimedAt,
          customerName: initialVisitClaim.customerName,
        }
      : null
  );
  const [acknowledged, setAcknowledged] = useState<boolean>(() =>
    Boolean(initialVisitClaim?.acknowledged)
  );

  // Synchronous guards prevent duplicate taps or late async validation reads
  // from overwriting a successful claim in the current visit.
  const claimLockRef = useRef(Boolean(initialVisitClaim));
  const claimSucceededRef = useRef(Boolean(initialVisitClaim));
  const activeTokenRef = useRef(normalizedToken);
  activeTokenRef.current = normalizedToken;

  useEffect(() => {
    let cancelled = false;

    const visitClaim = resolveVisitClaimOnce(normalizedToken);

    if (visitClaim) {
      claimLockRef.current = true;
      claimSucceededRef.current = true;
      setLoading(false);
      setPhase('reveal');
      setIsOpening(false);
      setErrorMessage(null);
      setClaimedReward({
        reward: visitClaim.reward,
        claimedAt: visitClaim.claimedAt,
        customerName: visitClaim.customerName,
      });
      setAcknowledged(visitClaim.acknowledged);
      return () => {
        cancelled = true;
      };
    }

    claimLockRef.current = false;
    claimSucceededRef.current = false;
    setLoading(true);
    setPhase('idle');
    setIsOpening(false);
    setErrorMessage(null);
    setClaimedReward(null);
    setAcknowledged(false);

    const runInitialValidation = async () => {
      try {
        const result = await giftDataService.validateGiftLink(normalizedToken);
        if (
          cancelled ||
          claimSucceededRef.current ||
          claimLockRef.current ||
          (normalizedToken && claimedInVisitByToken.has(normalizedToken))
        ) {
          return;
        }
        setValidation(result);
      } catch {
        if (
          cancelled ||
          claimSucceededRef.current ||
          claimLockRef.current ||
          (normalizedToken && claimedInVisitByToken.has(normalizedToken))
        ) {
          return;
        }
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
    if (
      claimLockRef.current ||
      claimSucceededRef.current ||
      (normalizedToken && claimedInVisitByToken.has(normalizedToken)) ||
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
      const claimPromise = giftDataService.claimGiftLink(normalizedToken);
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

    // Lock in successful claim permanently for this visit (survives remounts/re-renders
    // and a one-time preview reload via sessionStorage) and never re-read link state.
    claimSucceededRef.current = true;
    const revealedReward = {
      reward: claimResult.reward,
      claimedAt: claimResult.claim.claimedAt,
      customerName: claimResult.link.customerName,
    };
    if (normalizedToken) {
      const record: VisitClaimRecord = {
        ...revealedReward,
        acknowledged: false,
      };
      claimedInVisitByToken.set(normalizedToken, record);
      saveSessionClaimReceipt(normalizedToken, record);
    }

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
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#071426] text-[#F8FCFF] flex flex-col">
      {/* Midnight Navy & Aurora Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,#143861_0%,#0A1E38_52%,#071426_100%)]" />
        <div
          className="animate-aurora absolute -top-24 left-[10%] h-[380px] w-[80vw] rounded-full blur-3xl"
          style={{
            background:
              'linear-gradient(120deg, rgba(168,221,245,0.24) 0%, rgba(52,211,153,0.16) 48%, rgba(233,210,154,0.16) 100%)',
          }}
        />

        {/* Bright, Warm, Clearly Visible Santa with Soft Golden Rim Glow */}
        <div className="absolute inset-y-0 left-0 w-full lg:w-[56vw] flex items-end justify-center lg:justify-start pointer-events-none">
          {/* Warm Golden Rim Halo Behind Santa */}
          <div
            className="absolute left-[6%] bottom-[8%] h-[62vh] w-[78%] max-w-[540px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(233,210,154,0.34) 0%, rgba(255,222,140,0.16) 45%, transparent 72%)',
            }}
          />

          {/* Bright Santa Portrait Framed Beside/Behind the Gift Box */}
          <div className="relative h-[68vh] sm:h-[78vh] lg:h-[88vh] w-full max-w-[660px] opacity-95">
            <ReferenceArtworkSlice
              region={showOpeningSanta ? 'santa_opening_box' : 'hero_santa_box'}
              alt="Joyful Santa Claus smiling warmly in the snowy Christmas village"
              className="h-full w-full object-cover object-top brightness-110 contrast-105 drop-shadow-[0_0_32px_rgba(233,210,154,0.35)]"
            />
            {/* Gentle edge-only feathering into midnight navy sky (keeps Santa's face & red coat bright!) */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#071426]/40 via-transparent to-[#071426]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-transparent to-[#071426]/45" />
            <div className="lg:hidden absolute inset-0 bg-[#071426]/45" />
          </div>
        </div>
      </div>

      <SnowfallCanvas density={85} withGoldSparkles className="fixed z-10" />

      {/* Festive Evergreen Garland & Fairy Lights */}
      <FestiveGarland className="relative z-30 shrink-0" />

      {/* Top Navigation */}
      <header className="relative z-30 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8 sm:py-4">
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
      <main className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center lg:items-end px-5 py-6 sm:px-8">
        {loading && (
          <div className="flex w-full flex-col items-center justify-center gap-4 py-16 text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-2 border-[#A8DDF5]/25 border-t-[#E9D29A]" />
            <p className="text-sm text-[#C9D8E8]">Unsealing Santa&apos;s gift link...</p>
          </div>
        )}

        {/* STATE: REWARD REVEAL (Just Claimed!) */}
        {!loading && claimedReward && phase === 'reveal' && (
          <motion.section
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            aria-live="polite"
            className="relative w-full max-w-lg rounded-3xl border border-[#E9D29A]/50 bg-gradient-to-b from-[#102B4C]/95 via-[#0B1F3A]/95 to-[#071426]/98 p-6 sm:p-9 text-center shadow-[0_24px_80px_rgba(0,0,0,0.65),0_0_50px_rgba(233,210,154,0.18)] backdrop-blur-xl"
          >
            <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#A8DDF5]/20" aria-hidden="true" />

            <div className="relative z-10 flex flex-col items-center">
              <div className="mb-4 flex items-center gap-3">
                <ChristmasTreeMotif className="h-8 w-6 opacity-90" />
                <VictoriaCrownLogo centered compact />
                <ChristmasTreeMotif className="h-8 w-6 opacity-90" />
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-[#E9D29A] drop-shadow-[0_2px_12px_rgba(233,210,154,0.3)]">
                CONGRATULATIONS!
              </h1>

              <h2 className="mt-1.5 font-display text-xs sm:text-sm font-bold tracking-[0.18em] text-[#A8DDF5] text-balance">
                YOUR CHRISTMAS SURPRISE HAS ARRIVED!
              </h2>

              <p className="mt-2 text-sm sm:text-base text-[#F8FCFF]">
                Santa has selected a special gift for you.
              </p>

              <div className="my-6 flex items-center justify-center">
                <RewardArtBadge imageKey={claimedReward.reward.imageKey} size="lg" />
              </div>

              <div className="w-full rounded-2xl border border-[#E9D29A]/50 bg-gradient-to-b from-[#0C213D]/95 to-[#071426]/95 px-5 py-5 shadow-inner">
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#E9D29A] text-balance">
                  {claimedReward.reward.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C9D8E8]">
                  {claimedReward.reward.description}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-[#A8DDF5]">
                <CheckCircle2 className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
                <span>Claim Confirmed</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {formatCustomerLocalDateTime(claimedReward.claimedAt)}
                </span>
              </div>

              <p className="mt-4 text-sm text-[#C9D8E8]">
                Wishing you a joyful and magical Christmas!
              </p>

              {acknowledged ? (
                <div className="mt-6 flex flex-col items-center gap-3 w-full">
                  <p className="text-xs text-[#E9D29A]">
                    Your Christmas gift has been recorded. You may revisit this link anytime to view your prize.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[#A8DDF5]/35 bg-[#102B4C] px-6 py-3 text-sm font-semibold text-[#F8FCFF] hover:border-[#E9D29A]/60 transition-colors cursor-pointer"
                  >
                    <Home className="h-4 w-4" aria-hidden="true" />
                    Return to Wonderland
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAcknowledged(true);
                    if (normalizedToken) {
                      const existing = claimedInVisitByToken.get(normalizedToken);
                      if (existing) {
                        const updated: VisitClaimRecord = {
                          ...existing,
                          acknowledged: true,
                        };
                        claimedInVisitByToken.set(normalizedToken, updated);
                        try {
                          const key = getSessionReceiptKey(normalizedToken);
                          if (window.sessionStorage.getItem(key) !== null) {
                            saveSessionClaimReceipt(normalizedToken, updated);
                          }
                        } catch {
                          // Ignore storage restrictions
                        }
                      }
                    }
                  }}
                  className="mt-6 inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border-2 border-[#FFF5D6]/80 bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-8 py-3.5 text-sm font-bold tracking-wider text-[#071426] shadow-[0_10px_30px_rgba(233,210,154,0.35)] transition-transform duration-200 hover:scale-[1.02] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8FCFF]"
                >
                  AWESOME! THANK YOU
                </button>
              )}
            </div>
          </motion.section>
        )}

        {/* STATE: VALID UNCLAIMED (Interactive 4-Step Layered Box Opening) */}
        {!loading && validation?.status === 'valid_unclaimed' && !claimedReward && (
          <div className="flex w-full lg:w-[58%] flex-col items-center text-center">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#E9D29A]/45 bg-gradient-to-r from-[#7F1D1D]/70 via-[#071426]/80 to-[#14532D]/70 px-4 py-1 text-xs font-medium tracking-wider text-[#FBF0D0] backdrop-blur-md">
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
              <h1 className="font-display text-3xl sm:text-4xl font-bold bg-gradient-to-b from-[#FFFFFF] via-[#FBF0D0] to-[#E9D29A] bg-clip-text text-transparent drop-shadow-[0_4px_20px_rgba(7,20,38,0.85)] text-balance">
                Santa&apos;s Mystery Gift Box
              </h1>
              <ChristmasTreeMotif className="hidden sm:block h-8 w-6 opacity-90" />
            </div>
            <p className="mt-2 max-w-md text-sm sm:text-base text-[#F8FCFF]/90 drop-shadow-[0_2px_10px_rgba(7,20,38,0.9)]">
              Santa has brought something magical just for you.
            </p>

            {/* Rich Layered Glowing Crimson & Silver Gift Box */}
            <div className="relative my-3 h-[310px] w-full max-w-[390px] sm:h-[360px]">
              <MysteryGiftBox3D
                phase={phase}
                onTap={handleBoxTap}
                interactive={!isOpening}
                className="h-full w-full"
              />
            </div>

            <AnimatePresence mode="wait">
              {phase === 'idle' ? (
                <motion.div
                  key="idle-prompt"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-3"
                >
                  {errorMessage && (
                    <p
                      role="alert"
                      className="max-w-sm rounded-xl border border-rose-400/40 bg-[#450A0A]/80 px-4 py-2 text-xs text-rose-100"
                    >
                      {errorMessage}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={isOpening}
                    onClick={handleBoxTap}
                    className="inline-flex items-center justify-center gap-2.5 rounded-full border-2 border-[#FFF5D6]/80 bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-8 py-4 text-sm sm:text-base font-bold tracking-wide text-[#071426] shadow-[0_10px_35px_rgba(233,210,154,0.45),0_0_24px_rgba(185,28,28,0.28)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8FCFF]"
                  >
                    <Gift className="h-5 w-5 text-[#7F1D1D]" aria-hidden="true" />
                    TAP TO OPEN YOUR GIFT
                  </button>
                  <p className="text-xs sm:text-sm text-[#F8FCFF]/85 drop-shadow">
                    Tap the magical gift box to discover your surprise.
                  </p>
                  {(validation.campaign?.expiresAt || validation.link.expiresAt) && (
                    <p className="text-[11px] font-mono-tabular text-[#A8DDF5]/80 drop-shadow">
                      Valid until{' '}
                      {formatCustomerLocalDateTime(
                        validation.campaign?.expiresAt || validation.link.expiresAt
                      )}
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.p
                  key="opening-status"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="font-display text-sm sm:text-base tracking-widest text-[#E9D29A] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                >
                  {phase === 'tap' && 'WAKING THE CHRISTMAS MAGIC...'}
                  {phase === 'anticipation' && 'UNFASTENING THE SILVER RIBBON...'}
                  {phase === 'burst' && 'YOUR SURPRISE IS EMERGING!'}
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
            transition={{ duration: 0.45 }}
            className="w-full max-w-lg rounded-3xl border border-[#E9D29A]/40 bg-[#102B4C]/88 p-6 sm:p-8 text-center backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.6)]"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E9D29A]/40 bg-[#071426]/80 text-[#E9D29A]">
              <Gift className="h-7 w-7" aria-hidden="true" />
            </div>

            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#E9D29A] text-balance">
              OH NO! SANTA HAS ALREADY DELIVERED YOUR GIFT!
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[#F8FCFF]">
              Your Christmas surprise has already been claimed. Merry Christmas!
            </p>

            <div className="mt-6 rounded-2xl border border-[#A8DDF5]/25 bg-[#071426]/85 p-5 text-center">
              <p className="font-display text-xs tracking-[0.16em] text-[#A8DDF5]">
                YOUR CHRISTMAS SURPRISE HAS ARRIVED!
              </p>

              <div className="my-4 flex justify-center">
                <RewardArtBadge imageKey={validation.rewardImageKey} size="lg" />
              </div>

              <h2 className="font-display text-lg sm:text-xl font-bold text-[#E9D29A]">
                {validation.rewardTitle}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#C9D8E8] leading-relaxed">
                {validation.rewardDescription}
              </p>
              <p className="mt-3 text-xs font-mono-tabular text-[#A8DDF5]/90">
                Claimed on {formatCustomerLocalDateTime(validation.claimedAt)}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#FFF5D6]/70 bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-7 py-3 text-sm font-bold text-[#071426] shadow-lg transition-transform hover:scale-[1.02]"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                Return to Wonderland
              </Link>
            </div>
          </motion.section>
        )}

        {/* STATE: EXPIRED */}
        {!loading && !claimedReward && validation?.status === 'expired' && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md rounded-3xl border border-[#A8DDF5]/30 bg-[#102B4C]/85 p-7 sm:p-9 text-center backdrop-blur-xl shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#A8DDF5]/35 bg-[#071426]/80 text-[#A8DDF5]">
              <Clock className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F8FCFF] text-balance">
              THIS CHRISTMAS GIFT LINK HAS EXPIRED.
            </h1>
            <p className="mt-3 text-sm text-[#C9D8E8] leading-relaxed">
              The magical window for this holiday invitation has closed. Please contact Victoria Smith for a new festive link.
            </p>
            {validation.expiresAt && (
              <p className="mt-2.5 text-xs font-mono-tabular text-[#A8DDF5]/90">
                Expired on {formatCustomerLocalDateTime(validation.expiresAt)}
              </p>
            )}
            <Link
              to="/"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full border border-[#E9D29A]/60 bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-7 py-3 text-sm font-bold text-[#071426] transition-transform hover:scale-[1.02]"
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
            className="w-full max-w-md rounded-3xl border border-[#E9D29A]/35 bg-[#102B4C]/85 p-7 sm:p-9 text-center backdrop-blur-xl shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E9D29A]/40 bg-[#071426]/80 text-[#E9D29A]">
              <Lock className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#E9D29A] text-balance">
              {validation.campaignStatus === 'paused'
                ? 'THIS HOLIDAY CAMPAIGN IS PAUSED.'
                : 'THIS HOLIDAY CAMPAIGN HAS ENDED.'}
            </h1>
            <p className="mt-3 text-sm text-[#C9D8E8] leading-relaxed">
              &ldquo;{validation.campaignName}&rdquo; is currently {validation.campaignStatus}. Gift claiming is temporarily unavailable.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full border border-[#A8DDF5]/40 bg-[#071426] px-7 py-3 text-sm font-semibold text-[#F8FCFF] hover:border-[#E9D29A]/60 transition-colors"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Back to Homepage
            </Link>
          </motion.section>
        )}

        {/* STATE: INVALID */}
        {!loading && !claimedReward && (!validation || validation.status === 'invalid') && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md rounded-3xl border border-rose-400/30 bg-[#102B4C]/85 p-7 sm:p-9 text-center backdrop-blur-xl shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/35 bg-[#071426]/80 text-rose-300">
              <AlertCircle className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F8FCFF] text-balance">
              THIS GIFT LINK IS NOT VALID.
            </h1>
            <p className="mt-3 text-sm text-[#C9D8E8] leading-relaxed">
              We could not verify this gift code. Please check your invitation URL or return to the Victoria Smith Christmas homepage.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full border border-[#E9D29A]/60 bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-7 py-3 text-sm font-bold text-[#071426] transition-transform hover:scale-[1.02]"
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
