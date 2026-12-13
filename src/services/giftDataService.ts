import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
} from 'firebase/firestore';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import type {
  AdminSettings,
  Campaign,
  CampaignStatus,
  ClaimRecord,
  ClaimResult,
  DashboardKPIs,
  GiftLink,
  GiftValidationState,
  Reward,
} from '../types/christmas';

/** Toggle between live Firebase Firestore/Auth backend and local demo store */
export const USE_FIREBASE = true;

const STORAGE_KEY = 'victoria_smith_demo_store_v2';
const ADMIN_SESSION_KEY = 'victoria_smith_admin_session_v1';

const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  brandName: 'VICTORIA SMITH',
  campaignHeadline: "Santa's Mystery Gift Box",
  defaultExpiryDays: 0,
};

// Ephemeral in-memory map of raw tokens generated during the current admin browser session
// (supplements persisted giftLinkSecrets/{tokenHash} docs).
const sessionRawTokenMap = new Map<string, string>();

export class AdminAuthorizationError extends Error {
  constructor(message = 'You are not an authorized admin') {
    super(message);
    this.name = 'AdminAuthorizationError';
  }
}

export function isPermissionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code;
  const msg = (err as { message?: string }).message || '';
  return (
    code === 'permission-denied' ||
    code === 'PERMISSION_DENIED' ||
    msg.toLowerCase().includes('missing or insufficient permissions') ||
    err instanceof AdminAuthorizationError
  );
}

function handleFirestoreError(err: unknown): never {
  if (isPermissionError(err)) {
    throw new AdminAuthorizationError('You are not an authorized admin');
  }
  throw err;
}

// Cryptographically secure URL-safe token generator
export function generateSecureToken(length = 16): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let token = '';
  for (let i = 0; i < length; i++) {
    token += alphabet[bytes[i] % alphabet.length];
  }
  return token;
}

// SHA-256 hex digest of token
export async function hashTokenSha256(token: string): Promise<string> {
  const normalized = token.trim();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(normalized);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return `fallback_${(hash >>> 0).toString(16)}`;
}

function inferImageKey(title: string): Reward['imageKey'] {
  const lower = title.toLowerCase();
  if (lower.includes('winter')) return 'winter-wonderland';
  if (lower.includes('cozy')) return 'cozy-set';
  if (lower.includes('snowflake')) return 'snowflake';
  if (lower.includes('aurora')) return 'aurora';
  if (lower.includes('bell') || lower.includes('gold')) return 'golden-bell';
  return 'custom';
}

function toIsoOrNull(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'string') return val;
  return null;
}

function toMillisOrNull(val: unknown): number | null {
  const iso = toIsoOrNull(val);
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

function isPastTimestamp(val: unknown): boolean {
  const ms = toMillisOrNull(val);
  return ms !== null && ms < Date.now();
}

// ============================================================================
// SERVICE INTERFACE
// ============================================================================
export interface GiftDataService {
  readonly isDemoMode: boolean;

  // Customer Gift Flow
  validateGiftLink(token: string): Promise<GiftValidationState>;
  claimGiftLink(token: string, customerName?: string): Promise<ClaimResult>;
  createQuickDemoLink(customerName?: string): Promise<GiftLink>;

  // Admin Auth
  isAdminAuthenticated(): boolean;
  onAuthChange(cb: (user: { email: string | null } | null) => void): () => void;
  loginAdmin(email: string, password: string): Promise<{ ok: boolean; error?: string; email?: string }>;
  logoutAdmin(): Promise<void>;
  getAdminEmail(): string | null;

  // Dashboard
  getDashboardKPIs(): Promise<DashboardKPIs>;

  // Rewards
  listRewards(): Promise<Reward[]>;
  saveReward(input: Omit<Reward, 'id' | 'createdAt' | 'claimedCount'> & { id?: string }): Promise<Reward>;
  toggleReward(id: string, enabled: boolean): Promise<void>;
  deleteReward(id: string): Promise<void>;

  // Gift Links
  listGiftLinks(): Promise<GiftLink[]>;
  generateGiftLinksBatch(params: {
    count: number;
    rewardId: string;
    campaignId: string;
    customCampaignName?: string;
    customerName?: string;
    expiresAt?: string | null;
  }): Promise<GiftLink[]>;
  deleteGiftLink(id: string): Promise<void>;

  // Campaigns
  listCampaigns(): Promise<Campaign[]>;
  createCampaign(params: {
    name: string;
    expiresAt: string;
    activeRewardIds: string[];
  }): Promise<Campaign>;
  updateCampaign(
    id: string,
    patch: Partial<Pick<Campaign, 'name' | 'status' | 'expiresAt' | 'activeRewardIds'>>
  ): Promise<Campaign | null>;
  setCampaignStatus(id: string, status: CampaignStatus): Promise<void>;
  deleteCampaign(id: string): Promise<void>;

  // Claims
  listClaims(): Promise<ClaimRecord[]>;
  setClaimFulfilled(id: string, fulfilled: boolean): Promise<void>;

  // Settings & Maintenance
  getSettings(): Promise<AdminSettings>;
  updateSettings(patch: Partial<AdminSettings>): Promise<AdminSettings>;
  resetDemoStore(): Promise<void>;
}

async function getDocPreferServer(
  ref: DocumentReference<DocumentData>
): Promise<DocumentSnapshot<DocumentData>> {
  try {
    return await getDocFromServer(ref);
  } catch {
    return await getDoc(ref);
  }
}

// ============================================================================
// FIREBASE FIRESTORE & AUTH IMPLEMENTATION
// ============================================================================
const firebaseDataService: GiftDataService = {
  isDemoMode: false,

  async validateGiftLink(token: string): Promise<GiftValidationState> {
    if (!token || token.trim().length < 4) {
      return { status: 'invalid' };
    }
    const tokenHash = await hashTokenSha256(token);
    const linkRef = doc(db, 'giftLinks', tokenHash);
    const linkSnap = await getDocPreferServer(linkRef);

    if (!linkSnap.exists()) {
      return { status: 'invalid' };
    }

    const data = linkSnap.data();
    const expiresAtIso = toIsoOrNull(data.expiresAt);
    const createdAtIso = toIsoOrNull(data.createdAt) || new Date().toISOString();
    const claimedAtIso = toIsoOrNull(data.claimedAt);

    const mappedLink: GiftLink = {
      id: linkSnap.id,
      tokenHash: data.tokenHash || linkSnap.id,
      demoToken: token.trim(),
      customerName: String(data.customerName || '').trim(),
      campaignId: data.campaignId ?? null,
      campaignName: '',
      status: data.status === 'claimed' ? 'claimed' : isPastTimestamp(data.expiresAt) ? 'expired' : 'unclaimed',
      rewardId: data.rewardId ?? null,
      rewardTitle: data.rewardTitle ?? null,
      rewardDescription: null,
      rewardImageKey: data.rewardTitle ? inferImageKey(data.rewardTitle) : null,
      expiresAt: expiresAtIso,
      createdAt: createdAtIso,
      claimedAt: claimedAtIso,
    };

    if (data.status === 'claimed') {
      let rewardDescription = 'Your exclusive Victoria Smith Christmas surprise.';
      if (data.rewardId) {
        try {
          const rSnap = await getDocPreferServer(doc(db, 'rewards', data.rewardId));
          if (rSnap.exists() && rSnap.data().description) {
            rewardDescription = rSnap.data().description;
          }
        } catch {
          // Ignore if rewards read is restricted on public client
        }
      }
      return {
        status: 'already_claimed',
        link: { ...mappedLink, rewardDescription },
        rewardTitle: data.rewardTitle || 'Winter Wonderland Gift Box',
        rewardDescription,
        rewardImageKey: inferImageKey(data.rewardTitle || ''),
        claimedAt: claimedAtIso || createdAtIso,
      };
    }

    if (data.status && data.status !== 'unclaimed') {
      return {
        status: data.status === 'expired' ? 'expired' : 'invalid',
        ...(data.status === 'expired' ? { reason: 'link_expired' as const, expiresAt: expiresAtIso || undefined } : {}),
      } as GiftValidationState;
    }

    if (expiresAtIso && isPastTimestamp(data.expiresAt)) {
      return {
        status: 'expired',
        reason: 'link_expired',
        expiresAt: expiresAtIso,
      };
    }

    let campaign: Campaign | null = null;
    if (data.campaignId) {
      const campSnap = await getDocPreferServer(doc(db, 'campaigns', data.campaignId));
      if (!campSnap.exists()) {
        return { status: 'invalid' };
      }
      const cData = campSnap.data();
      const campExpiresAt = toIsoOrNull(cData.expiresAt);
      if (isPastTimestamp(cData.expiresAt)) {
        return {
          status: 'expired',
          reason: 'campaign_expired',
          expiresAt: campExpiresAt || undefined,
        };
      }
      if (cData.status !== 'active') {
        return {
          status: 'campaign_blocked',
          campaignStatus: (cData.status as CampaignStatus) || 'paused',
          campaignName: cData.name || 'Holiday Campaign',
        };
      }
      campaign = {
        id: campSnap.id,
        name: cData.name || 'Victoria Smith Holiday Campaign',
        status: cData.status,
        expiresAt: campExpiresAt,
        activeRewardIds: [],
        createdAt: toIsoOrNull(cData.createdAt) || new Date().toISOString(),
      };
      mappedLink.campaignName = campaign.name;
    }

    return {
      status: 'valid_unclaimed',
      link: mappedLink,
      campaign,
    };
  },

  async claimGiftLink(token: string, customerName = ''): Promise<ClaimResult> {
    if (!token || token.trim().length < 4) {
      return {
        ok: false,
        errorState: 'invalid',
        message: 'THIS GIFT LINK IS NOT VALID.',
      };
    }

    const tokenHash = await hashTokenSha256(token);
    const linkRef = doc(db, 'giftLinks', tokenHash);

    return runTransaction(db, async (tx): Promise<ClaimResult> => {
      // ALL READS FIRST
      const linkSnap = await tx.get(linkRef);
      if (!linkSnap.exists()) {
        return {
          ok: false,
          errorState: 'invalid',
          message: 'THIS GIFT LINK IS NOT VALID.',
        };
      }

      const linkData = linkSnap.data();

      if (linkData.status === 'claimed') {
        let description = 'Your exclusive Victoria Smith Christmas surprise.';
        if (linkData.rewardId) {
          const existingRewSnap = await tx.get(doc(db, 'rewards', linkData.rewardId));
          if (existingRewSnap.exists() && existingRewSnap.data().description) {
            description = String(existingRewSnap.data().description);
          }
        }
        return {
          ok: false,
          errorState: 'already_claimed',
          existingReward: {
            title: linkData.rewardTitle || 'Winter Wonderland Gift Box',
            description,
            imageKey: inferImageKey(linkData.rewardTitle || ''),
            claimedAt: toIsoOrNull(linkData.claimedAt) || new Date().toISOString(),
            customerName: String(linkData.customerName || '').trim(),
          },
          message: 'OH NO! SANTA HAS ALREADY DELIVERED YOUR GIFT!',
        };
      }

      if (linkData.status !== 'unclaimed') {
        return {
          ok: false,
          errorState: linkData.status === 'expired' ? 'expired' : 'invalid',
          message:
            linkData.status === 'expired'
              ? 'THIS CHRISTMAS GIFT LINK HAS EXPIRED.'
              : 'THIS GIFT LINK IS NOT VALID.',
        };
      }

      if (linkData.expiresAt && isPastTimestamp(linkData.expiresAt)) {
        return {
          ok: false,
          errorState: 'expired',
          message: 'THIS CHRISTMAS GIFT LINK HAS EXPIRED.',
        };
      }

      let campaignName = '';
      if (linkData.campaignId) {
        const campSnap = await tx.get(doc(db, 'campaigns', linkData.campaignId));
        if (!campSnap.exists()) {
          return {
            ok: false,
            errorState: 'invalid',
            message: 'THIS GIFT LINK IS NOT VALID.',
          };
        }
        const campData = campSnap.data();
        if (isPastTimestamp(campData.expiresAt)) {
          return {
            ok: false,
            errorState: 'expired',
            message: 'THIS CHRISTMAS GIFT LINK HAS EXPIRED.',
          };
        }
        if (campData.status !== 'active') {
          return {
            ok: false,
            errorState: 'campaign_blocked',
            message: `This holiday campaign is currently ${campData.status}.`,
          };
        }
        campaignName = campData.name || '';
      }

      const assignedRewardId = linkData.rewardId ? String(linkData.rewardId) : '';
      if (!assignedRewardId) {
        return {
          ok: false,
          errorState: 'invalid',
          message: 'THIS GIFT LINK IS NOT VALID.',
        };
      }

      const rewardRef = doc(db, 'rewards', assignedRewardId);
      const rewardSnap = await tx.get(rewardRef);
      if (!rewardSnap.exists()) {
        return {
          ok: false,
          errorState: 'no_inventory',
          message: 'The pre-assigned reward for this gift link is no longer available.',
        };
      }

      const rData = rewardSnap.data();
      const rewardTitle = String(linkData.rewardTitle || rData.title || 'Christmas Gift');
      const rewardDescription = String(
        rData.description || 'Your exclusive Victoria Smith Christmas surprise.'
      );
      const maxQuantity = typeof rData.maxQuantity === 'number' ? rData.maxQuantity : 0;
      const claimedCount = typeof rData.claimedCount === 'number' ? rData.claimedCount : 0;

      const cleanInputName = customerName
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim()
        .slice(0, 60);
      const resolvedCustomerName = (
        cleanInputName || String(linkData.customerName || '').trim()
      ).slice(0, 60);
      const resolvedCampaignId = linkData.campaignId ? String(linkData.campaignId) : '';

      // ATOMIC WRITES
      // 1. Update link with claimed status, timestamp, and entered customerName
      tx.update(linkRef, {
        status: 'claimed',
        claimedAt: serverTimestamp(),
        customerName: resolvedCustomerName,
      });

      // 2. Create claims/{tokenHash} doc matching Firestore rules schema
      const claimRef = doc(db, 'claims', tokenHash);
      tx.set(claimRef, {
        linkId: tokenHash,
        rewardId: assignedRewardId,
        rewardTitle,
        campaignId: resolvedCampaignId,
        campaignName,
        customerName: resolvedCustomerName,
        claimedAt: serverTimestamp(),
        fulfilled: false,
      });

      // 3. Increment that reward's claimedCount by exactly 1
      tx.update(rewardRef, {
        claimedCount: increment(1),
      });

      const nowIso = new Date().toISOString();
      const remainingAfter =
        maxQuantity === 0 ? 999999 : Math.max(0, maxQuantity - (claimedCount + 1));

      const mappedReward: Reward = {
        id: assignedRewardId,
        title: rewardTitle,
        description: rewardDescription,
        imageKey: inferImageKey(rewardTitle),
        maxQuantity,
        claimedCount: claimedCount + 1,
        remainingQuantity: remainingAfter,
        enabled: Boolean(rData.enabled),
        createdAt: toIsoOrNull(rData.createdAt) || nowIso,
      };

      const updatedLink: GiftLink = {
        id: tokenHash,
        tokenHash,
        demoToken: token.trim(),
        customerName: resolvedCustomerName,
        campaignId: linkData.campaignId ?? null,
        campaignName,
        status: 'claimed',
        rewardId: assignedRewardId,
        rewardTitle,
        rewardDescription,
        rewardImageKey: inferImageKey(rewardTitle),
        expiresAt: toIsoOrNull(linkData.expiresAt),
        createdAt: toIsoOrNull(linkData.createdAt) || nowIso,
        claimedAt: nowIso,
      };

      const claimRecord: ClaimRecord = {
        id: tokenHash,
        linkId: tokenHash,
        giftLinkId: tokenHash,
        claimCode: tokenHash.slice(0, 8).toUpperCase(),
        rewardId: assignedRewardId,
        rewardTitle,
        rewardDescription,
        customerName: resolvedCustomerName,
        campaignId: resolvedCampaignId,
        campaignName: campaignName || 'Direct Gift',
        claimedAt: nowIso,
        fulfilled: false,
      };

      return {
        ok: true,
        reward: mappedReward,
        link: updatedLink,
        claim: claimRecord,
      };
    });
  },

  async createQuickDemoLink(customerName = ''): Promise<GiftLink> {
    const rawToken = generateSecureToken(16);
    const tokenHash = await hashTokenSha256(rawToken);
    if (auth.currentUser) {
      try {
        const [campsSnap, rewardsSnap] = await Promise.all([
          getDocs(query(collection(db, 'campaigns'), where('status', '==', 'active'), limit(1))),
          getDocs(query(collection(db, 'rewards'), where('enabled', '==', true), limit(1))),
        ]);
        const activeCamp = campsSnap.docs[0];
        const firstReward = rewardsSnap.docs[0];
        if (firstReward) {
          const campaignId = activeCamp ? activeCamp.id : null;
          const expiresAtTs = activeCamp?.data().expiresAt ?? null;
          const rewardTitle = String(firstReward.data().title || 'Christmas Gift');
          await runTransaction(db, async (tx) => {
            tx.set(doc(db, 'giftLinks', tokenHash), {
              tokenHash,
              status: 'unclaimed',
              customerName,
              campaignId,
              rewardId: firstReward.id,
              rewardTitle,
              createdAt: serverTimestamp(),
              expiresAt: expiresAtTs,
            });
            tx.set(doc(db, 'giftLinkSecrets', tokenHash), {
              rawToken,
              createdAt: serverTimestamp(),
            });
          });
          sessionRawTokenMap.set(tokenHash, rawToken);
          return {
            id: tokenHash,
            tokenHash,
            demoToken: rawToken,
            customerName,
            campaignId,
            campaignName: activeCamp?.data().name || '',
            status: 'unclaimed',
            rewardId: firstReward.id,
            rewardTitle,
            rewardDescription: null,
            rewardImageKey: inferImageKey(rewardTitle),
            expiresAt: toIsoOrNull(expiresAtTs),
            createdAt: new Date().toISOString(),
            claimedAt: null,
          };
        }
      } catch {
        // Fall through cleanly if non-admin user previews homepage
      }
    }

    return {
      id: tokenHash,
      tokenHash,
      demoToken: rawToken,
      customerName,
      campaignId: null,
      campaignName: '',
      status: 'unclaimed',
      rewardId: null,
      rewardTitle: null,
      rewardDescription: null,
      rewardImageKey: null,
      expiresAt: null,
      createdAt: new Date().toISOString(),
      claimedAt: null,
    };
  },

  isAdminAuthenticated(): boolean {
    return Boolean(auth.currentUser);
  },

  onAuthChange(cb: (user: { email: string | null } | null) => void): () => void {
    return onAuthStateChanged(auth, (fbUser: User | null) => {
      if (!fbUser) {
        cb(null);
      } else {
        cb({ email: fbUser.email });
      }
    });
  },

  async loginAdmin(email: string, password: string) {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      return { ok: true, email: cred.user.email || email.trim() };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        return { ok: false, error: 'Invalid admin email or password.' };
      }
      if (code === 'auth/too-many-requests') {
        return { ok: false, error: 'Too many sign-in attempts. Please wait a moment.' };
      }
      return {
        ok: false,
        error: (err as { message?: string })?.message || 'Sign-in failed.',
      };
    }
  },

  async logoutAdmin(): Promise<void> {
    sessionRawTokenMap.clear();
    await signOut(auth);
  },

  getAdminEmail(): string | null {
    return auth.currentUser?.email ?? null;
  },

  async getDashboardKPIs(): Promise<DashboardKPIs> {
    try {
      const [
        totalLinksSnap,
        claimedLinksSnap,
        unclaimedLinksSnap,
        activeRewardsSnap,
        totalCampaignsSnap,
      ] = await Promise.all([
        getCountFromServer(collection(db, 'giftLinks')),
        getCountFromServer(
          query(collection(db, 'giftLinks'), where('status', '==', 'claimed'))
        ),
        getCountFromServer(
          query(collection(db, 'giftLinks'), where('status', '==', 'unclaimed'))
        ),
        getCountFromServer(
          query(collection(db, 'rewards'), where('enabled', '==', true))
        ),
        getCountFromServer(collection(db, 'campaigns')),
      ]);

      const totalGiftLinks = totalLinksSnap.data().count;
      const claimedGifts = claimedLinksSnap.data().count;
      const unclaimedGifts = unclaimedLinksSnap.data().count;

      return {
        totalGiftLinks,
        claimedGifts,
        unclaimedGifts,
        activeRewards: activeRewardsSnap.data().count,
        expiredLinks: Math.max(0, totalGiftLinks - claimedGifts - unclaimedGifts),
        totalCampaigns: totalCampaignsSnap.data().count,
      };
    } catch (err) {
      return handleFirestoreError(err);
    }
  },

  async listRewards(): Promise<Reward[]> {
    try {
      const snap = await getDocs(
        query(collection(db, 'rewards'), orderBy('createdAt', 'desc'), limit(300))
      );
      return snap.docs.map((d) => {
        const data = d.data();
        const maxQuantity = typeof data.maxQuantity === 'number' ? data.maxQuantity : 0;
        const claimedCount = typeof data.claimedCount === 'number' ? data.claimedCount : 0;
        const remainingQuantity =
          maxQuantity === 0 ? 999999 : Math.max(0, maxQuantity - claimedCount);
        const title = String(data.title || '');
        return {
          id: d.id,
          title,
          description: String(data.description || ''),
          imageKey: inferImageKey(title),
          maxQuantity,
          claimedCount,
          remainingQuantity,
          enabled: Boolean(data.enabled),
          createdAt: toIsoOrNull(data.createdAt) || new Date().toISOString(),
        };
      });
    } catch (err) {
      return handleFirestoreError(err);
    }
  },

  async saveReward(input): Promise<Reward> {
    try {
      const maxQuantity = Math.max(0, Number(input.maxQuantity) || 0);

      if (input.id) {
        const ref = doc(db, 'rewards', input.id);
        await updateDoc(ref, {
          title: input.title,
          description: input.description,
          enabled: input.enabled,
          maxQuantity,
        });
        const snap = await getDoc(ref);
        const d = snap.data() || {};
        const claimedCount = typeof d.claimedCount === 'number' ? d.claimedCount : 0;
        return {
          id: input.id,
          title: input.title,
          description: input.description,
          imageKey: inferImageKey(input.title),
          maxQuantity,
          claimedCount,
          remainingQuantity: maxQuantity === 0 ? 999999 : Math.max(0, maxQuantity - claimedCount),
          enabled: input.enabled,
          createdAt: toIsoOrNull(d.createdAt) || new Date().toISOString(),
        };
      }

      const ref = await addDoc(collection(db, 'rewards'), {
        title: input.title,
        description: input.description,
        enabled: input.enabled,
        maxQuantity,
        claimedCount: 0,
        createdAt: serverTimestamp(),
      });

      return {
        id: ref.id,
        title: input.title,
        description: input.description,
        imageKey: inferImageKey(input.title),
        maxQuantity,
        claimedCount: 0,
        remainingQuantity: maxQuantity === 0 ? 999999 : maxQuantity,
        enabled: input.enabled,
        createdAt: new Date().toISOString(),
      };
    } catch (err) {
      return handleFirestoreError(err);
    }
  },

  async toggleReward(id: string, enabled: boolean): Promise<void> {
    try {
      await updateDoc(doc(db, 'rewards', id), { enabled });
    } catch (err) {
      handleFirestoreError(err);
    }
  },

  async deleteReward(id: string): Promise<void> {
    try {
      const linkedSnap = await getDocs(
        query(collection(db, 'giftLinks'), where('rewardId', '==', id), limit(1))
      );
      if (!linkedSnap.empty) {
        throw new Error(
          'Cannot delete this reward because one or more gift links still reference it. Deactivate it or remove its unclaimed links first.'
        );
      }
      await deleteDoc(doc(db, 'rewards', id));
    } catch (err) {
      handleFirestoreError(err);
    }
  },

  async listGiftLinks(): Promise<GiftLink[]> {
    try {
      const [linksSnap, campsSnap, secretsSnap] = await Promise.all([
        getDocs(query(collection(db, 'giftLinks'), orderBy('createdAt', 'desc'), limit(300))),
        getDocs(query(collection(db, 'campaigns'), orderBy('createdAt', 'desc'), limit(300))),
        getDocs(
          query(collection(db, 'giftLinkSecrets'), orderBy('createdAt', 'desc'), limit(300))
        ),
      ]);

      const campMap = new Map<string, string>();
      for (const c of campsSnap.docs) {
        campMap.set(c.id, String(c.data().name || ''));
      }

      const secretMap = new Map<string, string>();
      for (const s of secretsSnap.docs) {
        const raw = s.data().rawToken;
        if (typeof raw === 'string' && raw) {
          secretMap.set(s.id, raw);
        }
      }

      return linksSnap.docs.map((d) => {
        const data = d.data();
        const expiresAtIso = toIsoOrNull(data.expiresAt);
        const expired = data.status !== 'claimed' && isPastTimestamp(data.expiresAt);
        const rawToken = secretMap.get(d.id) || sessionRawTokenMap.get(d.id) || '';
        const campaignId = data.campaignId ?? null;
        return {
          id: d.id,
          tokenHash: data.tokenHash || d.id,
          demoToken: rawToken,
          customerName: String(data.customerName || '').trim(),
          campaignId,
          campaignName: campaignId ? campMap.get(campaignId) || '' : '',
          status: data.status === 'claimed' ? 'claimed' : expired ? 'expired' : 'unclaimed',
          rewardId: data.rewardId ?? null,
          rewardTitle: data.rewardTitle ?? null,
          rewardDescription: null,
          rewardImageKey: data.rewardTitle ? inferImageKey(String(data.rewardTitle)) : null,
          expiresAt: expiresAtIso,
          createdAt: toIsoOrNull(data.createdAt) || new Date().toISOString(),
          claimedAt: toIsoOrNull(data.claimedAt),
        };
      });
    } catch (err) {
      return handleFirestoreError(err);
    }
  },

  async generateGiftLinksBatch(params): Promise<GiftLink[]> {
    try {
      if (!params.rewardId) {
        throw new Error('Please select a reward before generating gift links.');
      }

      const rewardRef = doc(db, 'rewards', params.rewardId);
      const rewardSnap = await getDoc(rewardRef);
      if (!rewardSnap.exists()) {
        throw new Error('Selected reward does not exist.');
      }
      const rewardData = rewardSnap.data();
      const rewardTitle = String(rewardData.title || 'Christmas Gift');
      const maxQuantity = typeof rewardData.maxQuantity === 'number' ? rewardData.maxQuantity : 0;

      // Enforce remaining link capacity: maxQuantity minus links already created for that reward
      if (maxQuantity > 0) {
        const existingCountSnap = await getCountFromServer(
          query(collection(db, 'giftLinks'), where('rewardId', '==', params.rewardId))
        );
        const remainingLinks = Math.max(0, maxQuantity - existingCountSnap.data().count);
        if (params.count > remainingLinks) {
          throw new Error(
            `Cannot generate ${params.count} links for "${rewardTitle}". Only ${remainingLinks} remaining out of ${maxQuantity}.`
          );
        }
      }

      let campaignId: string | null = params.campaignId || null;
      let campaignName = '';
      let normalizedExpiresAt =
        params.expiresAt && params.expiresAt.trim() ? params.expiresAt.trim() : null;

      if (!normalizedExpiresAt) {
        try {
          const settingsSnap = await getDoc(doc(db, 'settings', 'global'));
          if (settingsSnap.exists()) {
            const days = settingsSnap.data().defaultExpiryDays;
            if (typeof days === 'number' && days > 0) {
              normalizedExpiresAt = new Date(
                Date.now() + days * 24 * 60 * 60 * 1000
              ).toISOString();
            }
          }
        } catch {
          // If settings doc is unreadable, default to no expiry
        }
      }

      if (params.customCampaignName && params.customCampaignName.trim()) {
        const trimmed = params.customCampaignName.trim();
        const newCampRef = await addDoc(collection(db, 'campaigns'), {
          name: trimmed,
          status: 'active',
          expiresAt: normalizedExpiresAt
            ? Timestamp.fromDate(new Date(normalizedExpiresAt))
            : null,
          createdAt: serverTimestamp(),
        });
        campaignId = newCampRef.id;
        campaignName = trimmed;
      } else if (campaignId) {
        const campSnap = await getDoc(doc(db, 'campaigns', campaignId));
        if (campSnap.exists()) {
          campaignName = String(campSnap.data().name || '');
        }
      }

      const batch = writeBatch(db);
      const createdLinks: GiftLink[] = [];
      const expiresAtTs = normalizedExpiresAt
        ? Timestamp.fromDate(new Date(normalizedExpiresAt))
        : null;
      const nowIso = new Date().toISOString();

      for (let i = 0; i < params.count; i++) {
        const rawToken = generateSecureToken(16);
        const tokenHash = await hashTokenSha256(rawToken);
        const customerLabel = params.customerName?.trim()
          ? params.count > 1
            ? `${params.customerName.trim()} #${i + 1}`
            : params.customerName.trim()
          : '';

        const docRef = doc(db, 'giftLinks', tokenHash);
        batch.set(docRef, {
          tokenHash,
          status: 'unclaimed',
          customerName: customerLabel,
          campaignId,
          rewardId: params.rewardId,
          rewardTitle,
          createdAt: serverTimestamp(),
          expiresAt: expiresAtTs,
        });

        const secretRef = doc(db, 'giftLinkSecrets', tokenHash);
        batch.set(secretRef, {
          rawToken,
          createdAt: serverTimestamp(),
        });

        sessionRawTokenMap.set(tokenHash, rawToken);

        createdLinks.push({
          id: tokenHash,
          tokenHash,
          demoToken: rawToken,
          customerName: customerLabel,
          campaignId,
          campaignName,
          status: 'unclaimed',
          rewardId: params.rewardId,
          rewardTitle,
          rewardDescription: null,
          rewardImageKey: inferImageKey(rewardTitle),
          expiresAt: normalizedExpiresAt,
          createdAt: nowIso,
          claimedAt: null,
        });
      }

      await batch.commit();
      return createdLinks;
    } catch (err) {
      return handleFirestoreError(err);
    }
  },

  async deleteGiftLink(id: string): Promise<void> {
    try {
      const linkSnap = await getDoc(doc(db, 'giftLinks', id));
      if (linkSnap.exists() && linkSnap.data().status === 'claimed') {
        throw new Error(
          'Claimed gift links cannot be deleted because their claim history must be preserved.'
        );
      }
      const batch = writeBatch(db);
      batch.delete(doc(db, 'giftLinks', id));
      batch.delete(doc(db, 'giftLinkSecrets', id));
      await batch.commit();
      sessionRawTokenMap.delete(id);
    } catch (err) {
      handleFirestoreError(err);
    }
  },

  async listCampaigns(): Promise<Campaign[]> {
    try {
      const snap = await getDocs(
        query(collection(db, 'campaigns'), orderBy('createdAt', 'desc'), limit(300))
      );
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          status: (data.status as CampaignStatus) || 'active',
          expiresAt: toIsoOrNull(data.expiresAt),
          activeRewardIds: [],
          createdAt: toIsoOrNull(data.createdAt) || new Date().toISOString(),
        };
      });
    } catch (err) {
      return handleFirestoreError(err);
    }
  },

  async createCampaign(params): Promise<Campaign> {
    try {
      const expiresAtTs = params.expiresAt
        ? Timestamp.fromDate(new Date(params.expiresAt))
        : null;
      const ref = await addDoc(collection(db, 'campaigns'), {
        name: params.name.trim(),
        status: 'active',
        expiresAt: expiresAtTs,
        createdAt: serverTimestamp(),
      });
      return {
        id: ref.id,
        name: params.name.trim(),
        status: 'active',
        expiresAt: params.expiresAt || null,
        activeRewardIds: [],
        createdAt: new Date().toISOString(),
      };
    } catch (err) {
      return handleFirestoreError(err);
    }
  },

  async updateCampaign(id, patch): Promise<Campaign | null> {
    try {
      const ref = doc(db, 'campaigns', id);
      const updatePayload: Record<string, unknown> = {};
      if (patch.name !== undefined) updatePayload.name = patch.name.trim();
      if (patch.status !== undefined) updatePayload.status = patch.status;
      if (patch.expiresAt !== undefined) {
        updatePayload.expiresAt = patch.expiresAt
          ? Timestamp.fromDate(new Date(patch.expiresAt))
          : null;
      }
      await updateDoc(ref, updatePayload);
      const snap = await getDoc(ref);
      if (!snap.exists()) return null;
      const data = snap.data();
      return {
        id: snap.id,
        name: String(data.name || ''),
        status: (data.status as CampaignStatus) || 'active',
        expiresAt: toIsoOrNull(data.expiresAt),
        activeRewardIds: [],
        createdAt: toIsoOrNull(data.createdAt) || new Date().toISOString(),
      };
    } catch (err) {
      return handleFirestoreError(err);
    }
  },

  async setCampaignStatus(id: string, status: CampaignStatus): Promise<void> {
    try {
      await updateDoc(doc(db, 'campaigns', id), { status });
    } catch (err) {
      handleFirestoreError(err);
    }
  },

  async deleteCampaign(id: string): Promise<void> {
    try {
      const linkedSnap = await getDocs(
        query(collection(db, 'giftLinks'), where('campaignId', '==', id), limit(1))
      );
      if (!linkedSnap.empty) {
        throw new Error(
          'Cannot delete this campaign because one or more gift links still reference it. End the campaign instead to preserve records.'
        );
      }
      await deleteDoc(doc(db, 'campaigns', id));
    } catch (err) {
      handleFirestoreError(err);
    }
  },

  async listClaims(): Promise<ClaimRecord[]> {
    try {
      const claimsSnap = await getDocs(
        query(collection(db, 'claims'), orderBy('claimedAt', 'desc'), limit(300))
      );

      return claimsSnap.docs.map((d) => {
        const data = d.data();
        const linkId = String(data.linkId || d.id || '');
        const resolvedName = String(data.customerName || '').trim() || 'Holiday Guest';
        const resolvedCampaignName = String(data.campaignName || '').trim() || 'Direct Gift';
        return {
          id: d.id,
          linkId,
          giftLinkId: linkId,
          claimCode: linkId.slice(0, 8).toUpperCase(),
          rewardId: String(data.rewardId || ''),
          rewardTitle: String(data.rewardTitle || ''),
          rewardDescription: '',
          customerName: resolvedName,
          campaignId: String(data.campaignId || ''),
          campaignName: resolvedCampaignName,
          claimedAt: toIsoOrNull(data.claimedAt) || new Date().toISOString(),
          fulfilled: Boolean(data.fulfilled),
        };
      });
    } catch (err) {
      return handleFirestoreError(err);
    }
  },

  async setClaimFulfilled(id: string, fulfilled: boolean): Promise<void> {
    try {
      await updateDoc(doc(db, 'claims', id), { fulfilled });
    } catch (err) {
      handleFirestoreError(err);
    }
  },

  async getSettings(): Promise<AdminSettings> {
    try {
      const snap = await getDoc(doc(db, 'settings', 'global'));
      if (snap.exists()) {
        const data = snap.data();
        return {
          brandName:
            typeof data.brandName === 'string' && data.brandName.trim()
              ? data.brandName.trim()
              : DEFAULT_ADMIN_SETTINGS.brandName,
          campaignHeadline:
            typeof data.campaignHeadline === 'string' && data.campaignHeadline.trim()
              ? data.campaignHeadline.trim()
              : DEFAULT_ADMIN_SETTINGS.campaignHeadline,
          defaultExpiryDays:
            typeof data.defaultExpiryDays === 'number' && data.defaultExpiryDays >= 0
              ? Math.floor(data.defaultExpiryDays)
              : DEFAULT_ADMIN_SETTINGS.defaultExpiryDays,
        };
      }
    } catch {
      // Fall back cleanly to defaults if missing or access denied
    }
    return { ...DEFAULT_ADMIN_SETTINGS };
  },

  async updateSettings(patch): Promise<AdminSettings> {
    try {
      const current = await this.getSettings();
      const updated: AdminSettings = {
        brandName:
          typeof patch.brandName === 'string' && patch.brandName.trim()
            ? patch.brandName.trim()
            : current.brandName,
        campaignHeadline:
          typeof patch.campaignHeadline === 'string' && patch.campaignHeadline.trim()
            ? patch.campaignHeadline.trim()
            : current.campaignHeadline,
        defaultExpiryDays:
          patch.defaultExpiryDays !== undefined
            ? Math.max(0, Math.min(365, Math.floor(Number(patch.defaultExpiryDays) || 0)))
            : current.defaultExpiryDays,
      };
      await setDoc(
        doc(db, 'settings', 'global'),
        {
          ...updated,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return updated;
    } catch (err) {
      return handleFirestoreError(err);
    }
  },

  async resetDemoStore(): Promise<void> {
    // No-op in live Firestore mode
  },
};

// ============================================================================
// LOCAL DEMO STORE IMPLEMENTATION (Kept intact, unused when USE_FIREBASE=true)
// ============================================================================
interface DemoStoreState {
  rewards: Reward[];
  campaigns: Campaign[];
  giftLinks: GiftLink[];
  claims: ClaimRecord[];
  settings: AdminSettings;
}

function futureIsoDays(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function pastIsoDays(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

async function createSeedStore(): Promise<DemoStoreState> {
  const nowIso = new Date().toISOString();

  const rewards: Reward[] = [
    {
      id: 'rew_winter_wonderland',
      title: 'Winter Wonderland Gift Box',
      description:
        'A curated keepsake trunk of artisan hot cocoa blends, hand-poured pinewood candle, and frosted glass ornament.',
      imageKey: 'winter-wonderland',
      maxQuantity: 100,
      claimedCount: 28,
      remainingQuantity: 72,
      enabled: true,
      createdAt: pastIsoDays(14),
    },
    {
      id: 'rew_cozy_christmas',
      title: 'Cozy Christmas Set',
      description:
        'Soft cashmere-knit winter scarf, spiced cinnamon tea tin, and monogrammed Victoria Smith ceramic mug.',
      imageKey: 'cozy-set',
      maxQuantity: 120,
      claimedCount: 36,
      remainingQuantity: 84,
      enabled: true,
      createdAt: pastIsoDays(14),
    },
    {
      id: 'rew_snowflake_surprise',
      title: 'Snowflake Surprise',
      description:
        'Limited-edition silver filigree snowflake pendant presented in a midnight velvet holiday box.',
      imageKey: 'snowflake',
      maxQuantity: 80,
      claimedCount: 24,
      remainingQuantity: 56,
      enabled: true,
      createdAt: pastIsoDays(12),
    },
    {
      id: 'rew_aurora_bundle',
      title: 'Aurora Bundle',
      description:
        'Northern Lights collector snow globe paired with peppermint truffle chocolates and ribboned gift card.',
      imageKey: 'aurora',
      maxQuantity: 60,
      claimedCount: 19,
      remainingQuantity: 41,
      enabled: true,
      createdAt: pastIsoDays(10),
    },
    {
      id: 'rew_golden_bell',
      title: 'Golden Bell Treat',
      description:
        'Champagne-gold sleigh bell heirloom ornament and festive shortbread biscuit selection from our holiday kitchen.',
      imageKey: 'golden-bell',
      maxQuantity: 40,
      claimedCount: 12,
      remainingQuantity: 28,
      enabled: true,
      createdAt: pastIsoDays(9),
    },
  ];

  const campaigns: Campaign[] = [
    {
      id: 'camp_holiday_2025',
      name: 'Victoria Smith Holiday Gala 2026',
      status: 'active',
      expiresAt: futureIsoDays(30),
      activeRewardIds: rewards.map((r) => r.id),
      createdAt: pastIsoDays(14),
    },
    {
      id: 'camp_vip_aurora',
      name: 'VIP Midnight Aurora Edition',
      status: 'paused',
      expiresAt: futureIsoDays(45),
      activeRewardIds: ['rew_winter_wonderland', 'rew_snowflake_surprise', 'rew_aurora_bundle'],
      createdAt: pastIsoDays(5),
    },
  ];

  const seedSpecs: Array<{
    id: string;
    token: string;
    customerName: string;
    campaignId: string;
    status: 'claimed' | 'unclaimed' | 'expired';
    rewardId: string;
    expiresAt: string;
    createdAt: string;
    claimedAt?: string;
  }> = [
    {
      id: 'link_1',
      token: '7K9mQ2X8pL',
      customerName: 'John D.',
      campaignId: 'camp_holiday_2025',
      status: 'claimed',
      rewardId: 'rew_winter_wonderland',
      expiresAt: futureIsoDays(30),
      createdAt: pastIsoDays(3),
      claimedAt: pastIsoDays(1),
    },
    {
      id: 'link_2',
      token: '4P8xL9R3wN',
      customerName: 'Emma R.',
      campaignId: 'camp_holiday_2025',
      status: 'unclaimed',
      rewardId: 'rew_cozy_christmas',
      expiresAt: futureIsoDays(30),
      createdAt: pastIsoDays(2),
    },
    {
      id: 'link_3',
      token: '2N6vK1A9zT',
      customerName: 'Michael T.',
      campaignId: 'camp_holiday_2025',
      status: 'claimed',
      rewardId: 'rew_snowflake_surprise',
      expiresAt: futureIsoDays(30),
      createdAt: pastIsoDays(4),
      claimedAt: pastIsoDays(2),
    },
    {
      id: 'link_4',
      token: '9Q3mP5D7cB',
      customerName: 'Sophia L.',
      campaignId: 'camp_holiday_2025',
      status: 'unclaimed',
      rewardId: 'rew_aurora_bundle',
      expiresAt: futureIsoDays(30),
      createdAt: pastIsoDays(1),
    },
    {
      id: 'link_5',
      token: 'VS-DEMO-UNCLAIMED',
      customerName: 'Guest Preview',
      campaignId: 'camp_holiday_2025',
      status: 'unclaimed',
      rewardId: 'rew_winter_wonderland',
      expiresAt: futureIsoDays(30),
      createdAt: nowIso,
    },
    {
      id: 'link_6',
      token: 'VS-DEMO-EXPIRED',
      customerName: 'Archive Guest',
      campaignId: 'camp_holiday_2025',
      status: 'expired',
      rewardId: 'rew_golden_bell',
      expiresAt: pastIsoDays(2),
      createdAt: pastIsoDays(10),
    },
  ];

  const giftLinks: GiftLink[] = [];
  const claims: ClaimRecord[] = [];

  for (const spec of seedSpecs) {
    const camp = campaigns.find((c) => c.id === spec.campaignId)!;
    const reward = rewards.find((r) => r.id === spec.rewardId)!;
    const tokenHash = await hashTokenSha256(spec.token);

    giftLinks.push({
      id: spec.id,
      tokenHash,
      demoToken: spec.token,
      customerName: spec.customerName,
      campaignId: camp.id,
      campaignName: camp.name,
      status: spec.status,
      rewardId: reward.id,
      rewardTitle: reward.title,
      rewardDescription: reward.description,
      rewardImageKey: reward.imageKey,
      expiresAt: spec.expiresAt,
      createdAt: spec.createdAt,
      claimedAt: spec.claimedAt ?? null,
    });

    if (spec.status === 'claimed' && spec.claimedAt) {
      claims.push({
        id: `claim_${spec.id}`,
        linkId: spec.id,
        giftLinkId: spec.id,
        rewardId: reward.id,
        rewardTitle: reward.title,
        rewardDescription: reward.description,
        customerName: spec.customerName,
        campaignId: camp.id,
        campaignName: camp.name,
        claimedAt: spec.claimedAt,
      });
    }
  }

  return {
    rewards,
    campaigns,
    giftLinks,
    claims,
    settings: {
      brandName: 'VICTORIA SMITH',
      campaignHeadline: "Santa's Mystery Gift Box",
      defaultExpiryDays: 30,
    },
  };
}

let inMemoryStore: DemoStoreState | null = null;
let storeInitPromise: Promise<DemoStoreState> | null = null;

async function getDemoStore(): Promise<DemoStoreState> {
  if (inMemoryStore) return inMemoryStore;
  if (storeInitPromise) return storeInitPromise;

  storeInitPromise = (async () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoStoreState;
        if (parsed && Array.isArray(parsed.rewards) && Array.isArray(parsed.giftLinks)) {
          inMemoryStore = parsed;
          return inMemoryStore;
        }
      }
    } catch {
      // Fallback
    }
    inMemoryStore = await createSeedStore();
    saveDemoStore(inMemoryStore);
    return inMemoryStore;
  })();

  return storeInitPromise;
}

function saveDemoStore(state: DemoStoreState): void {
  inMemoryStore = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

const demoDataService: GiftDataService = {
  isDemoMode: true,

  async validateGiftLink(token: string): Promise<GiftValidationState> {
    const store = await getDemoStore();
    if (!token || token.trim().length < 4) {
      return { status: 'invalid' };
    }
    const tokenHash = await hashTokenSha256(token);
    const link = store.giftLinks.find(
      (item) => item.tokenHash === tokenHash || item.demoToken === token.trim()
    );
    if (!link) return { status: 'invalid' };
    if (link.status === 'claimed') {
      return {
        status: 'already_claimed',
        link,
        rewardTitle: link.rewardTitle || 'Winter Wonderland Gift Box',
        rewardDescription:
          link.rewardDescription || 'Your exclusive Victoria Smith Christmas surprise.',
        rewardImageKey: link.rewardImageKey || 'winter-wonderland',
        claimedAt: link.claimedAt || link.createdAt,
      };
    }
    if (link.status === 'expired' || isPastTimestamp(link.expiresAt)) {
      if (link.status !== 'expired') {
        link.status = 'expired';
        saveDemoStore(store);
      }
      return { status: 'expired', reason: 'link_expired', expiresAt: link.expiresAt || undefined };
    }
    const campaign = link.campaignId
      ? store.campaigns.find((c) => c.id === link.campaignId) || null
      : null;
    if (link.campaignId && !campaign) return { status: 'invalid' };
    if (campaign) {
      if (isPastTimestamp(campaign.expiresAt)) {
        return { status: 'expired', reason: 'campaign_expired', expiresAt: campaign.expiresAt || undefined };
      }
      if (campaign.status !== 'active') {
        return {
          status: 'campaign_blocked',
          campaignStatus: campaign.status,
          campaignName: campaign.name,
        };
      }
    }
    return { status: 'valid_unclaimed', link, campaign };
  },

  async claimGiftLink(token: string, customerName = ''): Promise<ClaimResult> {
    const store = await getDemoStore();
    const tokenHash = await hashTokenSha256(token);
    const linkIndex = store.giftLinks.findIndex(
      (item) => item.tokenHash === tokenHash || item.demoToken === token.trim()
    );
    if (linkIndex === -1) {
      return { ok: false, errorState: 'invalid', message: 'THIS GIFT LINK IS NOT VALID.' };
    }
    const link = store.giftLinks[linkIndex];
    if (link.status === 'claimed') {
      return {
        ok: false,
        errorState: 'already_claimed',
        existingReward: {
          title: link.rewardTitle || 'Winter Wonderland Gift Box',
          description: link.rewardDescription || 'Your exclusive Victoria Smith Christmas surprise.',
          imageKey: link.rewardImageKey || 'winter-wonderland',
          claimedAt: link.claimedAt || link.createdAt,
          customerName: String(link.customerName || '').trim(),
        },
        message: 'OH NO! SANTA HAS ALREADY DELIVERED YOUR GIFT!',
      };
    }
    if (link.status !== 'unclaimed') {
      return {
        ok: false,
        errorState: link.status === 'expired' ? 'expired' : 'invalid',
        message:
          link.status === 'expired'
            ? 'THIS CHRISTMAS GIFT LINK HAS EXPIRED.'
            : 'THIS GIFT LINK IS NOT VALID.',
      };
    }
    if (link.expiresAt && isPastTimestamp(link.expiresAt)) {
      link.status = 'expired';
      saveDemoStore(store);
      return { ok: false, errorState: 'expired', message: 'THIS CHRISTMAS GIFT LINK HAS EXPIRED.' };
    }
    const campaign = link.campaignId
      ? store.campaigns.find((c) => c.id === link.campaignId)
      : undefined;
    if (link.campaignId && !campaign) {
      return { ok: false, errorState: 'invalid', message: 'THIS GIFT LINK IS NOT VALID.' };
    }
    if (campaign) {
      if (isPastTimestamp(campaign.expiresAt)) {
        return { ok: false, errorState: 'expired', message: 'THIS CHRISTMAS GIFT LINK HAS EXPIRED.' };
      }
      if (campaign.status !== 'active') {
        return {
          ok: false,
          errorState: 'campaign_blocked',
          message: `This holiday campaign is currently ${campaign.status}.`,
        };
      }
    }
    const preAssigned = store.rewards.find((r) => r.id === link.rewardId);
    if (!preAssigned) {
      return {
        ok: false,
        errorState: 'no_inventory',
        message: 'The pre-assigned reward for this link is unavailable.',
      };
    }

    const claimedAt = new Date().toISOString();
    const resolvedCustomerName = customerName.trim() || String(link.customerName || '').trim();
    preAssigned.claimedCount += 1;
    preAssigned.remainingQuantity =
      preAssigned.maxQuantity === 0
        ? 999999
        : Math.max(0, preAssigned.maxQuantity - preAssigned.claimedCount);

    const updatedLink: GiftLink = {
      ...link,
      status: 'claimed',
      customerName: resolvedCustomerName,
      claimedAt,
    };
    store.giftLinks[linkIndex] = updatedLink;

    const claimRecord: ClaimRecord = {
      id: `claim_${generateSecureToken(8)}`,
      linkId: updatedLink.id,
      giftLinkId: updatedLink.id,
      rewardId: preAssigned.id,
      rewardTitle: preAssigned.title,
      rewardDescription: preAssigned.description,
      customerName: resolvedCustomerName || 'Holiday Guest',
      campaignId: campaign?.id || '',
      campaignName: campaign?.name || '',
      claimedAt,
    };
    store.claims.unshift(claimRecord);
    saveDemoStore(store);

    return { ok: true, reward: preAssigned, link: updatedLink, claim: claimRecord };
  },

  async createQuickDemoLink(customerName = ''): Promise<GiftLink> {
    const store = await getDemoStore();
    const activeCamp = store.campaigns.find((c) => c.status === 'active') || store.campaigns[0];
    const reward = store.rewards.find((r) => r.enabled) || store.rewards[0];
    const token = generateSecureToken(10);
    const tokenHash = await hashTokenSha256(token);
    const newLink: GiftLink = {
      id: `link_${generateSecureToken(8)}`,
      tokenHash,
      demoToken: token,
      customerName,
      campaignId: activeCamp.id,
      campaignName: activeCamp.name,
      status: 'unclaimed',
      rewardId: reward.id,
      rewardTitle: reward.title,
      rewardDescription: reward.description,
      rewardImageKey: reward.imageKey,
      expiresAt: activeCamp.expiresAt,
      createdAt: new Date().toISOString(),
      claimedAt: null,
    };
    store.giftLinks.unshift(newLink);
    saveDemoStore(store);
    return newLink;
  },

  isAdminAuthenticated(): boolean {
    try {
      return Boolean(localStorage.getItem(ADMIN_SESSION_KEY));
    } catch {
      return false;
    }
  },

  onAuthChange(cb: (user: { email: string | null } | null) => void): () => void {
    const email = this.getAdminEmail();
    cb(email ? { email } : null);
    return () => {};
  },

  async loginAdmin(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || password.trim().length < 6) {
      return {
        ok: false,
        error: 'Please enter a valid admin email and a password of at least 6 characters.',
      };
    }
    try {
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ email: cleanEmail }));
    } catch {
      // Ignore
    }
    return { ok: true, email: cleanEmail };
  },

  async logoutAdmin(): Promise<void> {
    try {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore
    }
  },

  getAdminEmail(): string | null {
    try {
      const raw = localStorage.getItem(ADMIN_SESSION_KEY);
      if (!raw) return null;
      return (JSON.parse(raw) as { email?: string }).email || null;
    } catch {
      return null;
    }
  },

  async getDashboardKPIs(): Promise<DashboardKPIs> {
    const store = await getDemoStore();
    let claimedGifts = 0;
    let unclaimedGifts = 0;
    let expiredLinks = 0;
    for (const link of store.giftLinks) {
      if (link.status === 'claimed') claimedGifts++;
      else if (link.status === 'expired' || isPastTimestamp(link.expiresAt)) expiredLinks++;
      else unclaimedGifts++;
    }
    return {
      totalGiftLinks: store.giftLinks.length,
      claimedGifts,
      unclaimedGifts,
      activeRewards: store.rewards.filter(
        (r) => r.enabled && (r.maxQuantity === 0 || r.claimedCount < r.maxQuantity)
      ).length,
      expiredLinks,
      totalCampaigns: store.campaigns.length,
    };
  },

  async listRewards(): Promise<Reward[]> {
    const store = await getDemoStore();
    return [...store.rewards];
  },

  async saveReward(input): Promise<Reward> {
    const store = await getDemoStore();
    if (input.id) {
      const idx = store.rewards.findIndex((r) => r.id === input.id);
      if (idx !== -1) {
        const existing = store.rewards[idx];
        const maxQuantity = Math.max(0, input.maxQuantity);
        const updated: Reward = {
          ...existing,
          ...input,
          id: input.id,
          maxQuantity,
          remainingQuantity:
            maxQuantity === 0 ? 999999 : Math.max(0, maxQuantity - existing.claimedCount),
        };
        store.rewards[idx] = updated;
        saveDemoStore(store);
        return updated;
      }
    }
    const maxQuantity = Math.max(0, input.maxQuantity);
    const created: Reward = {
      id: `rew_${generateSecureToken(7)}`,
      title: input.title,
      description: input.description,
      imageKey: input.imageKey,
      maxQuantity,
      claimedCount: 0,
      remainingQuantity: maxQuantity === 0 ? 999999 : maxQuantity,
      enabled: input.enabled,
      createdAt: new Date().toISOString(),
    };
    store.rewards.unshift(created);
    saveDemoStore(store);
    return created;
  },

  async toggleReward(id: string, enabled: boolean): Promise<void> {
    const store = await getDemoStore();
    store.rewards = store.rewards.map((r) => (r.id === id ? { ...r, enabled } : r));
    saveDemoStore(store);
  },

  async deleteReward(id: string): Promise<void> {
    const store = await getDemoStore();
    store.rewards = store.rewards.filter((r) => r.id !== id);
    saveDemoStore(store);
  },

  async listGiftLinks(): Promise<GiftLink[]> {
    const store = await getDemoStore();
    return store.giftLinks.map((l) => {
      if (l.status === 'unclaimed' && isPastTimestamp(l.expiresAt)) {
        return { ...l, status: 'expired' };
      }
      return l;
    });
  },

  async generateGiftLinksBatch(params): Promise<GiftLink[]> {
    const store = await getDemoStore();
    const reward = store.rewards.find((r) => r.id === params.rewardId);
    if (!reward) throw new Error('Please select a valid reward.');

    if (reward.maxQuantity > 0) {
      const createdCount = store.giftLinks.filter((l) => l.rewardId === reward.id).length;
      const remaining = Math.max(0, reward.maxQuantity - createdCount);
      if (params.count > remaining) {
        throw new Error(
          `Cannot generate ${params.count} links for "${reward.title}". Only ${remaining} remaining.`
        );
      }
    }

    let campaign = store.campaigns.find((c) => c.id === params.campaignId);
    const normalizedExpiresAt =
      params.expiresAt && params.expiresAt.trim() ? params.expiresAt.trim() : null;
    if (params.customCampaignName && params.customCampaignName.trim()) {
      const trimmed = params.customCampaignName.trim();
      campaign = {
        id: `camp_${generateSecureToken(7)}`,
        name: trimmed,
        status: 'active',
        expiresAt: normalizedExpiresAt,
        activeRewardIds: [],
        createdAt: new Date().toISOString(),
      };
      store.campaigns.unshift(campaign);
    }
    const createdLinks: GiftLink[] = [];
    const nowIso = new Date().toISOString();
    for (let i = 0; i < params.count; i++) {
      const token = generateSecureToken(10);
      const tokenHash = await hashTokenSha256(token);
      const customerLabel = params.customerName?.trim()
        ? params.count > 1
          ? `${params.customerName.trim()} #${i + 1}`
          : params.customerName.trim()
        : '';
      createdLinks.push({
        id: `link_${generateSecureToken(8)}`,
        tokenHash,
        demoToken: token,
        customerName: customerLabel,
        campaignId: campaign?.id ?? null,
        campaignName: campaign?.name || '',
        status: 'unclaimed',
        rewardId: reward.id,
        rewardTitle: reward.title,
        rewardDescription: reward.description,
        rewardImageKey: reward.imageKey,
        expiresAt: normalizedExpiresAt,
        createdAt: nowIso,
        claimedAt: null,
      });
    }
    store.giftLinks = [...createdLinks, ...store.giftLinks];
    saveDemoStore(store);
    return createdLinks;
  },

  async deleteGiftLink(id: string): Promise<void> {
    const store = await getDemoStore();
    store.giftLinks = store.giftLinks.filter((l) => l.id !== id);
    saveDemoStore(store);
  },

  async listCampaigns(): Promise<Campaign[]> {
    const store = await getDemoStore();
    return [...store.campaigns];
  },

  async createCampaign(params): Promise<Campaign> {
    const store = await getDemoStore();
    const created: Campaign = {
      id: `camp_${generateSecureToken(7)}`,
      name: params.name.trim(),
      status: 'active',
      expiresAt: params.expiresAt,
      activeRewardIds: params.activeRewardIds,
      createdAt: new Date().toISOString(),
    };
    store.campaigns.unshift(created);
    saveDemoStore(store);
    return created;
  },

  async updateCampaign(id, patch): Promise<Campaign | null> {
    const store = await getDemoStore();
    const idx = store.campaigns.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const updated = { ...store.campaigns[idx], ...patch };
    store.campaigns[idx] = updated;
    saveDemoStore(store);
    return updated;
  },

  async setCampaignStatus(id: string, status: CampaignStatus): Promise<void> {
    const store = await getDemoStore();
    store.campaigns = store.campaigns.map((c) => (c.id === id ? { ...c, status } : c));
    saveDemoStore(store);
  },

  async deleteCampaign(id: string): Promise<void> {
    const store = await getDemoStore();
    store.campaigns = store.campaigns.filter((c) => c.id !== id);
    saveDemoStore(store);
  },

  async listClaims(): Promise<ClaimRecord[]> {
    const store = await getDemoStore();
    return [...store.claims].sort(
      (a, b) => Date.parse(b.claimedAt) - Date.parse(a.claimedAt)
    );
  },

  async setClaimFulfilled(id: string, fulfilled: boolean): Promise<void> {
    const store = await getDemoStore();
    store.claims = store.claims.map((c) => (c.id === id ? { ...c, fulfilled } : c));
    saveDemoStore(store);
  },

  async getSettings(): Promise<AdminSettings> {
    const store = await getDemoStore();
    return { ...store.settings };
  },

  async updateSettings(patch): Promise<AdminSettings> {
    const store = await getDemoStore();
    store.settings = { ...store.settings, ...patch };
    saveDemoStore(store);
    return { ...store.settings };
  },

  async resetDemoStore(): Promise<void> {
    inMemoryStore = await createSeedStore();
    saveDemoStore(inMemoryStore);
  },
};

export const giftDataService: GiftDataService = USE_FIREBASE
  ? firebaseDataService
  : demoDataService;
