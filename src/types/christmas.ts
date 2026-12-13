export type CampaignStatus = 'active' | 'paused' | 'ended';
export type GiftLinkStatus = 'unclaimed' | 'claimed' | 'expired';

export interface Reward {
  id: string;
  title: string;
  description: string;
  imageKey: 'winter-wonderland' | 'cozy-set' | 'snowflake' | 'aurora' | 'golden-bell' | 'custom';
  /** 0 means unlimited inventory */
  maxQuantity: number;
  claimedCount: number;
  remainingQuantity: number;
  enabled: boolean;
  createdAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  status: CampaignStatus;
  expiresAt: string | null; // ISO string or null
  activeRewardIds: string[];
  createdAt: string;
}

export interface GiftLink {
  id: string;
  tokenHash: string;
  /** Present in memory only right after generation or in Demo Mode; never stored in Firestore */
  demoToken: string;
  customerName: string;
  campaignId: string | null;
  campaignName: string;
  status: GiftLinkStatus;
  rewardId: string | null;
  rewardTitle: string | null;
  rewardDescription: string | null;
  rewardImageKey: Reward['imageKey'] | null;
  expiresAt: string | null;
  createdAt: string;
  claimedAt: string | null;
}

export interface ClaimRecord {
  id: string;
  linkId: string;
  giftLinkId: string;
  claimCode?: string;
  rewardId: string;
  rewardTitle: string;
  rewardDescription: string;
  customerName: string;
  campaignId: string;
  campaignName: string;
  claimedAt: string;
  fulfilled?: boolean;
}

export interface AdminSettings {
  brandName: string;
  campaignHeadline: string;
  defaultExpiryDays: number;
}

export interface DashboardKPIs {
  totalGiftLinks: number;
  claimedGifts: number;
  unclaimedGifts: number;
  activeRewards: number;
  expiredLinks: number;
  totalCampaigns: number;
}

export type GiftValidationState =
  | {
      status: 'valid_unclaimed';
      link: GiftLink;
      campaign: Campaign | null;
    }
  | {
      status: 'already_claimed';
      link: GiftLink;
      rewardTitle: string;
      rewardDescription: string;
      rewardImageKey: Reward['imageKey'];
      claimedAt: string;
    }
  | {
      status: 'expired';
      reason: 'link_expired' | 'campaign_expired';
      expiresAt?: string;
    }
  | {
      status: 'campaign_blocked';
      campaignStatus: CampaignStatus;
      campaignName: string;
    }
  | {
      status: 'invalid';
    };

export type ClaimResult =
  | {
      ok: true;
      reward: Reward;
      link: GiftLink;
      claim: ClaimRecord;
    }
  | {
      ok: false;
      errorState: 'already_claimed' | 'expired' | 'campaign_blocked' | 'invalid' | 'no_inventory';
      existingReward?: {
        title: string;
        description: string;
        imageKey: Reward['imageKey'];
        claimedAt: string;
        customerName?: string;
      };
      message: string;
    };
