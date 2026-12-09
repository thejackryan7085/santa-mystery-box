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

const STORAGE_KEY = 'victoria_smith_demo_store_v1';
const ADMIN_SESSION_KEY = 'victoria_smith_admin_session_v1';

interface DemoStoreState {
  rewards: Reward[];
  campaigns: Campaign[];
  giftLinks: GiftLink[];
  claims: ClaimRecord[];
  settings: AdminSettings;
}

// Cryptographically secure URL-safe token generator
export function generateSecureToken(length = 12): string {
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

// SHA-256 token hashing matching Firebase production spec
export async function hashTokenSha256(token: string): Promise<string> {
  const normalized = token.trim();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(normalized);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Deterministic fallback for restricted non-secure contexts
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return `fallback_${(hash >>> 0).toString(16)}`;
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
      weight: 25,
      maxQuantity: 100,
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
      weight: 30,
      maxQuantity: 120,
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
      weight: 20,
      maxQuantity: 80,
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
      weight: 15,
      maxQuantity: 60,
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
      weight: 10,
      maxQuantity: 40,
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
      activeRewardIds: [
        'rew_winter_wonderland',
        'rew_snowflake_surprise',
        'rew_aurora_bundle',
      ],
      createdAt: pastIsoDays(5),
    },
  ];

  const seedSpecs: Array<{
    id: string;
    token: string;
    customerName: string;
    campaignId: string;
    status: 'claimed' | 'unclaimed' | 'expired';
    rewardId?: string;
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
      expiresAt: futureIsoDays(30),
      createdAt: pastIsoDays(1),
    },
    {
      id: 'link_5',
      token: 'VS-DEMO-UNCLAIMED',
      customerName: 'Guest Preview',
      campaignId: 'camp_holiday_2025',
      status: 'unclaimed',
      expiresAt: futureIsoDays(30),
      createdAt: nowIso,
    },
    {
      id: 'link_6',
      token: 'VS-DEMO-EXPIRED',
      customerName: 'Archive Guest',
      campaignId: 'camp_holiday_2025',
      status: 'expired',
      expiresAt: pastIsoDays(2),
      createdAt: pastIsoDays(10),
    },
  ];

  const giftLinks: GiftLink[] = [];
  const claims: ClaimRecord[] = [];

  for (const spec of seedSpecs) {
    const camp = campaigns.find((c) => c.id === spec.campaignId)!;
    const reward = spec.rewardId ? rewards.find((r) => r.id === spec.rewardId) || null : null;
    const tokenHash = await hashTokenSha256(spec.token);

    giftLinks.push({
      id: spec.id,
      tokenHash,
      demoToken: spec.token,
      customerName: spec.customerName,
      campaignId: camp.id,
      campaignName: camp.name,
      status: spec.status,
      rewardId: reward ? reward.id : null,
      rewardTitle: reward ? reward.title : null,
      rewardDescription: reward ? reward.description : null,
      rewardImageKey: reward ? reward.imageKey : null,
      expiresAt: spec.expiresAt,
      createdAt: spec.createdAt,
      claimedAt: spec.claimedAt ?? null,
    });

    if (spec.status === 'claimed' && reward && spec.claimedAt) {
      claims.push({
        id: `claim_${spec.id}`,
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
      allowPublicDemoLinkOnHome: true,
    },
  };
}

let inMemoryStore: DemoStoreState | null = null;
let storeInitPromise: Promise<DemoStoreState> | null = null;

async function getStore(): Promise<DemoStoreState> {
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
      // Fallback to fresh seed store
    }
    inMemoryStore = await createSeedStore();
    saveStore(inMemoryStore);
    return inMemoryStore;
  })();

  return storeInitPromise;
}

function saveStore(state: DemoStoreState): void {
  inMemoryStore = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted preview modes
  }
}

function isPastDate(iso: string): boolean {
  const ts = Date.parse(iso);
  return !Number.isNaN(ts) && ts < Date.now();
}

function pickWeightedReward(eligible: Reward[]): Reward | null {
  if (eligible.length === 0) return null;
  const totalWeight = eligible.reduce((sum, r) => sum + Math.max(0, r.weight), 0);
  if (totalWeight <= 0) {
    return eligible[0];
  }
  const randomBuffer = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(randomBuffer);
  } else {
    randomBuffer[0] = Math.floor(Math.random() * 0xffffffff);
  }
  const roll = (randomBuffer[0] / 0x100000000) * totalWeight;
  let cumulative = 0;
  for (const reward of eligible) {
    cumulative += Math.max(0, reward.weight);
    if (roll <= cumulative) {
      return reward;
    }
  }
  return eligible[eligible.length - 1];
}

// Clean service interface designed so Firebase Cloud Functions + Firestore can swap in seamlessly
export interface GiftDataService {
  readonly isDemoMode: boolean;

  // Customer Gift Flow
  validateGiftLink(token: string): Promise<GiftValidationState>;
  claimGiftLink(token: string): Promise<ClaimResult>;
  createQuickDemoLink(customerName?: string): Promise<GiftLink>;

  // Admin Auth (Demo session)
  isAdminAuthenticated(): boolean;
  loginAdmin(email: string, password: string): Promise<{ ok: boolean; error?: string; email?: string }>;
  logoutAdmin(): void;
  getAdminEmail(): string | null;

  // Dashboard
  getDashboardKPIs(): Promise<DashboardKPIs>;

  // Rewards
  listRewards(): Promise<Reward[]>;
  saveReward(input: Omit<Reward, 'id' | 'createdAt'> & { id?: string }): Promise<Reward>;
  toggleReward(id: string, enabled: boolean): Promise<void>;
  deleteReward(id: string): Promise<void>;

  // Gift Links
  listGiftLinks(): Promise<GiftLink[]>;
  generateGiftLinksBatch(params: {
    count: 1 | 10 | 50 | 100;
    campaignId: string;
    customCampaignName?: string;
    customerName?: string;
    expiresAt: string;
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

  // Claims
  listClaims(): Promise<ClaimRecord[]>;

  // Settings & Demo Maintenance
  getSettings(): Promise<AdminSettings>;
  updateSettings(patch: Partial<AdminSettings>): Promise<AdminSettings>;
  resetDemoStore(): Promise<void>;
}

export const giftDataService: GiftDataService = {
  isDemoMode: true,

  async validateGiftLink(token: string): Promise<GiftValidationState> {
    const store = await getStore();
    if (!token || token.trim().length < 4) {
      return { status: 'invalid' };
    }

    const tokenHash = await hashTokenSha256(token);
    const link = store.giftLinks.find(
      (item) => item.tokenHash === tokenHash || item.demoToken === token.trim()
    );

    if (!link) {
      return { status: 'invalid' };
    }

    // Always return the same previously awarded reward if already claimed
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

    if (link.status === 'expired' || isPastDate(link.expiresAt)) {
      if (link.status !== 'expired') {
        link.status = 'expired';
        saveStore(store);
      }
      return {
        status: 'expired',
        reason: 'link_expired',
        expiresAt: link.expiresAt,
      };
    }

    const campaign = store.campaigns.find((c) => c.id === link.campaignId);
    if (!campaign) {
      return { status: 'invalid' };
    }

    if (isPastDate(campaign.expiresAt)) {
      return {
        status: 'expired',
        reason: 'campaign_expired',
        expiresAt: campaign.expiresAt,
      };
    }

    if (campaign.status !== 'active') {
      return {
        status: 'campaign_blocked',
        campaignStatus: campaign.status,
        campaignName: campaign.name,
      };
    }

    return {
      status: 'valid_unclaimed',
      link,
      campaign,
    };
  },

  async claimGiftLink(token: string): Promise<ClaimResult> {
    const store = await getStore();
    const tokenHash = await hashTokenSha256(token);
    const linkIndex = store.giftLinks.findIndex(
      (item) => item.tokenHash === tokenHash || item.demoToken === token.trim()
    );

    if (linkIndex === -1) {
      return {
        ok: false,
        errorState: 'invalid',
        message: 'THIS GIFT LINK IS NOT VALID.',
      };
    }

    const link = store.giftLinks[linkIndex];

    // Strict one-time claim enforcement
    if (link.status === 'claimed') {
      return {
        ok: false,
        errorState: 'already_claimed',
        existingReward: {
          title: link.rewardTitle || 'Winter Wonderland Gift Box',
          description:
            link.rewardDescription || 'Your exclusive Victoria Smith Christmas surprise.',
          imageKey: link.rewardImageKey || 'winter-wonderland',
          claimedAt: link.claimedAt || link.createdAt,
        },
        message: 'OH NO! SANTA HAS ALREADY DELIVERED YOUR GIFT!',
      };
    }

    if (link.status === 'expired' || isPastDate(link.expiresAt)) {
      link.status = 'expired';
      saveStore(store);
      return {
        ok: false,
        errorState: 'expired',
        message: 'THIS CHRISTMAS GIFT LINK HAS EXPIRED.',
      };
    }

    const campaign = store.campaigns.find((c) => c.id === link.campaignId);
    if (!campaign || isPastDate(campaign.expiresAt)) {
      return {
        ok: false,
        errorState: 'expired',
        message: 'THIS CHRISTMAS GIFT LINK HAS EXPIRED.',
      };
    }

    if (campaign.status !== 'active') {
      return {
        ok: false,
        errorState: 'campaign_blocked',
        message: `This holiday campaign is currently ${campaign.status}.`,
      };
    }

    const eligibleRewards = store.rewards.filter(
      (r) =>
        r.enabled &&
        r.remainingQuantity > 0 &&
        (campaign.activeRewardIds.length === 0 || campaign.activeRewardIds.includes(r.id))
    );

    const selected = pickWeightedReward(eligibleRewards);
    if (!selected) {
      return {
        ok: false,
        errorState: 'no_inventory',
        message: 'All rewards for this campaign have been claimed.',
      };
    }

    const claimedAt = new Date().toISOString();
    selected.remainingQuantity = Math.max(0, selected.remainingQuantity - 1);

    const updatedLink: GiftLink = {
      ...link,
      status: 'claimed',
      rewardId: selected.id,
      rewardTitle: selected.title,
      rewardDescription: selected.description,
      rewardImageKey: selected.imageKey,
      claimedAt,
    };
    store.giftLinks[linkIndex] = updatedLink;

    const claimRecord: ClaimRecord = {
      id: `claim_${generateSecureToken(8)}`,
      giftLinkId: updatedLink.id,
      rewardId: selected.id,
      rewardTitle: selected.title,
      rewardDescription: selected.description,
      customerName: updatedLink.customerName || 'Holiday Guest',
      campaignId: campaign.id,
      campaignName: campaign.name,
      claimedAt,
    };
    store.claims.unshift(claimRecord);
    saveStore(store);

    return {
      ok: true,
      reward: selected,
      link: updatedLink,
      claim: claimRecord,
    };
  },

  async createQuickDemoLink(customerName = 'Valued Guest'): Promise<GiftLink> {
    const store = await getStore();
    const activeCamp =
      store.campaigns.find((c) => c.status === 'active') || store.campaigns[0];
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
      rewardId: null,
      rewardTitle: null,
      rewardDescription: null,
      rewardImageKey: null,
      expiresAt: activeCamp.expiresAt,
      createdAt: new Date().toISOString(),
      claimedAt: null,
    };
    store.giftLinks.unshift(newLink);
    saveStore(store);
    return newLink;
  },

  isAdminAuthenticated(): boolean {
    try {
      return Boolean(localStorage.getItem(ADMIN_SESSION_KEY));
    } catch {
      return false;
    }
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
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ email: cleanEmail, loggedInAt: new Date().toISOString() }));
    } catch {
      // Ignore storage errors
    }
    return { ok: true, email: cleanEmail };
  },

  logoutAdmin(): void {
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
    const store = await getStore();
    let claimedGifts = 0;
    let unclaimedGifts = 0;
    let expiredLinks = 0;

    for (const link of store.giftLinks) {
      if (link.status === 'claimed') {
        claimedGifts++;
      } else if (link.status === 'expired' || isPastDate(link.expiresAt)) {
        expiredLinks++;
      } else {
        unclaimedGifts++;
      }
    }

    return {
      totalGiftLinks: store.giftLinks.length,
      claimedGifts,
      unclaimedGifts,
      activeRewards: store.rewards.filter((r) => r.enabled && r.remainingQuantity > 0).length,
      expiredLinks,
      totalCampaigns: store.campaigns.length,
    };
  },

  async listRewards(): Promise<Reward[]> {
    const store = await getStore();
    return [...store.rewards];
  },

  async saveReward(input): Promise<Reward> {
    const store = await getStore();
    if (input.id) {
      const idx = store.rewards.findIndex((r) => r.id === input.id);
      if (idx !== -1) {
        const updated: Reward = {
          ...store.rewards[idx],
          ...input,
          id: input.id,
        };
        store.rewards[idx] = updated;
        saveStore(store);
        return updated;
      }
    }

    const created: Reward = {
      id: `rew_${generateSecureToken(7)}`,
      title: input.title,
      description: input.description,
      imageKey: input.imageKey,
      weight: Math.max(1, input.weight),
      maxQuantity: Math.max(1, input.maxQuantity),
      remainingQuantity: Math.min(Math.max(0, input.remainingQuantity), Math.max(1, input.maxQuantity)),
      enabled: input.enabled,
      createdAt: new Date().toISOString(),
    };
    store.rewards.unshift(created);
    // Automatically include in active campaigns so new rewards are eligible immediately
    store.campaigns = store.campaigns.map((c) =>
      c.status === 'active'
        ? { ...c, activeRewardIds: Array.from(new Set([...c.activeRewardIds, created.id])) }
        : c
    );
    saveStore(store);
    return created;
  },

  async toggleReward(id: string, enabled: boolean): Promise<void> {
    const store = await getStore();
    store.rewards = store.rewards.map((r) => (r.id === id ? { ...r, enabled } : r));
    saveStore(store);
  },

  async deleteReward(id: string): Promise<void> {
    const store = await getStore();
    store.rewards = store.rewards.filter((r) => r.id !== id);
    store.campaigns = store.campaigns.map((c) => ({
      ...c,
      activeRewardIds: c.activeRewardIds.filter((rid) => rid !== id),
    }));
    saveStore(store);
  },

  async listGiftLinks(): Promise<GiftLink[]> {
    const store = await getStore();
    return store.giftLinks.map((l) => {
      if (l.status === 'unclaimed' && isPastDate(l.expiresAt)) {
        return { ...l, status: 'expired' };
      }
      return l;
    });
  },

  async generateGiftLinksBatch(params): Promise<GiftLink[]> {
    const store = await getStore();
    let campaign = store.campaigns.find((c) => c.id === params.campaignId);

    // Allow custom campaign name creation inline if specified
    if (params.customCampaignName && params.customCampaignName.trim()) {
      const trimmed = params.customCampaignName.trim();
      const existing = store.campaigns.find(
        (c) => c.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (existing) {
        campaign = existing;
      } else {
        campaign = {
          id: `camp_${generateSecureToken(7)}`,
          name: trimmed,
          status: 'active',
          expiresAt: params.expiresAt,
          activeRewardIds: store.rewards.filter((r) => r.enabled).map((r) => r.id),
          createdAt: new Date().toISOString(),
        };
        store.campaigns.unshift(campaign);
      }
    }

    if (!campaign) {
      campaign = store.campaigns[0];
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
        : `Guest ${generateSecureToken(4).toUpperCase()}`;

      createdLinks.push({
        id: `link_${generateSecureToken(8)}`,
        tokenHash,
        demoToken: token,
        customerName: customerLabel,
        campaignId: campaign.id,
        campaignName: campaign.name,
        status: 'unclaimed',
        rewardId: null,
        rewardTitle: null,
        rewardDescription: null,
        rewardImageKey: null,
        expiresAt: params.expiresAt,
        createdAt: nowIso,
        claimedAt: null,
      });
    }

    store.giftLinks = [...createdLinks, ...store.giftLinks];
    saveStore(store);
    return createdLinks;
  },

  async deleteGiftLink(id: string): Promise<void> {
    const store = await getStore();
    store.giftLinks = store.giftLinks.filter((l) => l.id !== id);
    saveStore(store);
  },

  async listCampaigns(): Promise<Campaign[]> {
    const store = await getStore();
    return [...store.campaigns];
  },

  async createCampaign(params): Promise<Campaign> {
    const store = await getStore();
    const created: Campaign = {
      id: `camp_${generateSecureToken(7)}`,
      name: params.name.trim(),
      status: 'active',
      expiresAt: params.expiresAt,
      activeRewardIds: params.activeRewardIds,
      createdAt: new Date().toISOString(),
    };
    store.campaigns.unshift(created);
    saveStore(store);
    return created;
  },

  async updateCampaign(id, patch): Promise<Campaign | null> {
    const store = await getStore();
    const idx = store.campaigns.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const updated: Campaign = {
      ...store.campaigns[idx],
      ...patch,
    };
    store.campaigns[idx] = updated;
    if (patch.name) {
      store.giftLinks = store.giftLinks.map((l) =>
        l.campaignId === id ? { ...l, campaignName: patch.name! } : l
      );
    }
    saveStore(store);
    return updated;
  },

  async setCampaignStatus(id: string, status: CampaignStatus): Promise<void> {
    const store = await getStore();
    store.campaigns = store.campaigns.map((c) => (c.id === id ? { ...c, status } : c));
    saveStore(store);
  },

  async listClaims(): Promise<ClaimRecord[]> {
    const store = await getStore();
    return [...store.claims].sort(
      (a, b) => Date.parse(b.claimedAt) - Date.parse(a.claimedAt)
    );
  },

  async getSettings(): Promise<AdminSettings> {
    const store = await getStore();
    return { ...store.settings };
  },

  async updateSettings(patch): Promise<AdminSettings> {
    const store = await getStore();
    store.settings = {
      ...store.settings,
      ...patch,
    };
    saveStore(store);
    return { ...store.settings };
  },

  async resetDemoStore(): Promise<void> {
    inMemoryStore = await createSeedStore();
    saveStore(inMemoryStore);
  },
};
