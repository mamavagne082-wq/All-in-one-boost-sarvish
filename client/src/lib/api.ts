export type UserRole = 'user' | 'reseller' | 'admin';

export type Platform =
  | 'Facebook Boost'
  | 'YouTube Boost'
  | 'TikTok Boost'
  | 'FB Followers'
  | 'Group Promotion'
  | 'Animation Video'
  | 'Combo Packages';

export type CampaignObjective =
  | 'Messages (Inbox/WhatsApp)'
  | 'Post Engagement'
  | 'Reach/Impressions'
  | 'Video Views'
  | 'Lead/Job Offer Promotion'
  | 'Follower & Engagement Growth'
  | 'Animation Video Production';

export type EngagementType = 'Followers' | 'Likes/Reactions' | 'Video Views';

export interface AnimationSpec {
  videoStyle: string;
  videoCategory: string;
  durationMinutes: number;
  scriptNotes: string;
  deliverableUrl: string;
  deliveredAt?: string;
}

export type PaymentMethod = 'bKash' | 'Nagad' | 'Rocket' | 'Binance Pay' | 'Wallet';

export type OrderStatus =
  | 'Pending Verification'
  | 'Pending Approval'
  | 'Access Approved'
  | 'Active/Running'
  | 'In progress'
  | 'Partial'
  | 'Completed'
  | 'Canceled'
  | 'Rejected'
  | 'Flagged for Review';

export type TargetGender = 'All' | 'Men' | 'Women';
export type ScheduleStatus = 'Active' | 'Paused' | 'Completed';

export interface PerformancePoint {
  date: string;
  reach: number;
  impressions: number;
  ctr: number;
  cpc: number;
  conversions: number;
}

export interface LoginHistoryEntry {
  loggedInAt: string;
  ip: string;
  userAgent: string;
  method: string;
}

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  isReseller?: boolean;
  resellerDiscountPercent?: number;
  isBanned?: boolean;
  walletBalanceBDT?: number;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
  tokenVersion?: number;
  hasTransactionPin?: boolean;
  dailySpendingLimitBDT?: number;
  loginHistory?: LoginHistoryEntry[];
  createdAt?: string;
}

export interface ComboPackage {
  id: string;
  name: string;
  description: string;
  baseUSD: number;
  durationDays: number;
  active: boolean;
}

export type CatalogServiceCategory =
  | 'Facebook Boost'
  | 'YouTube Boost'
  | 'TikTok Boost'
  | 'FB Followers'
  | 'Group Promotion'
  | 'Animation Video';

export type CatalogPricingUnit = 'per_1k' | 'per_post' | 'per_min' | 'fixed_bdt' | 'per_usd';

export interface ServiceCatalogItem {
  id: string;
  platform: CatalogServiceCategory;
  title: string;
  badge: string;
  description: string;
  priceBDT: number;
  unit: CatalogPricingUnit;
  engagementType?: EngagementType;
  provider?: 'manual' | 'safollow';
  providerServiceId?: string;
  providerRateUSD?: number;
  minQty?: number;
  maxQty?: number;
  active: boolean;
}

export interface BoostDetails {
  postUrl: string;
  goal: string;
  ctaButton: string;
  websiteUrl?: string;
  phoneNumber?: string;
  specialCategory: string;
  offerText?: string;
  locations: string[];
  ageMin: number;
  ageMax: number;
  gender: string;
  interests: string;
  placements: string[];
  dailyBudget: number;
  durationDays: number;
  totalBudget: number;
}

export interface AgencySettings {
  brandName: string;
  usdRate: number;
  agencyFeeType: 'percent' | 'flat';
  commissionFee: number;
  flatCommissionBDT: number;
  vatPercent: number;
  resellerDefaultDiscountPercent: number;
  serviceBaseUSD: {
    fbBoostMinUSD: number;
    ytBoostPer1kUSD: number;
    tiktokBoostPer1kUSD: number;
    fbFollowersPer1kUSD: number;
    groupPromoPerPostUSD: number;
  };
  packageRatesBDT?: {
    fbFollowersPer1kBDT: number;
    fbLikesPer1kBDT: number;
    fbVideoViewsPer1kBDT: number;
    groupPromoPerPostBDT: number;
    animationBaseBDT: number;
    animationPerMinBDT: number;
  };
  comboPackages: ComboPackage[];
  serviceCatalog?: ServiceCatalogItem[];
  agencyFbLink: string;
  paymentAccounts: {
    bkash: string;
    nagad: string;
    rocket: string;
    binance: string;
  };
  activePaymentMethods: {
    bkash: boolean;
    nagad: boolean;
    rocket: boolean;
    binance: boolean;
  };
  invoiceSettings: {
    showFeeBreakdown: boolean;
    whiteLabelMode: boolean;
    footerNotes: string;
  };
  blacklist: {
    keywords: string[];
    urls: string[];
    actionMode: 'reject' | 'flag';
  };
  contactLinks: {
    fb: string;
    telegram: string;
    whatsapp: string;
  };
  guideVideos?: {
    facebookBoost: string;
    youtubeBoost: string;
    tiktokBoost: string;
    fbFollowers: string;
    groupPromo: string;
    animationVideo: string;
  };
  disclaimerNotice?: string;
  audienceConfig?: {
    countries: string[];
    niches: string[];
  };
  requireUserLoginOtp?: boolean;
  maintenanceMode?: {
    enabled: boolean;
    messageEn: string;
    messageBn: string;
    estimatedReturn: string;
  };
}

export interface BoostOrder {
  _id: string;
  orderId: string;
  userId: string | { _id: string; name: string; email: string; phone: string };
  metaCampaignId?: string;
  metaAdSetId?: string;
  provider?: 'manual' | 'safollow';
  providerServiceId?: string;
  providerOrderId?: string;
  providerCostUSD?: number;
  providerCostBDT?: number;
  startCount?: string;
  remains?: string;
  platform: Platform;
  serviceType: string;
  comboPackageId?: string;
  catalogItemId?: string;
  objective: CampaignObjective;
  postUrl: string;
  quantity?: number;
  engagementType?: EngagementType;
  animationSpec?: AnimationSpec;
  boostDetails?: BoostDetails;
  targeting: {
    country: string[];
    area: string;
    ageMin: number;
    ageMax: number;
    gender: TargetGender;
    audienceKeywords: string;
  };
  budgetUSD: number;
  baseBDT?: number;
  feeBDT?: number;
  vatBDT?: number;
  promoCode?: string;
  discountPercent?: number;
  discountBDT?: number;
  resellerDiscountPercent?: number;
  resellerDiscountBDT?: number;
  clientTag?: string;
  adCopy?: string;
  totalBDT: number;
  durationDays: number;
  schedule?: {
    startAt: string;
    dailyBudgetUSD: number;
    dailyBudgetBDT: number;
    scheduleStatus: ScheduleStatus;
  };
  performanceSeries?: PerformancePoint[];
  paymentMethod: PaymentMethod;
  senderNumber: string;
  trxId: string;
  paymentVerified: boolean;
  pageAccessGranted: boolean;
  disclaimerAccepted: boolean;
  complianceFlagged?: boolean;
  complianceMatchedTerms?: string[];
  status: OrderStatus;
  metrics: {
    reach: number;
    impressions: number;
    clicks: number;
    spendUSD?: number;
    spendBDT?: number;
    cpcBDT?: number;
    cpmBDT?: number;
    cplBDT?: number;
    lastSyncedAt?: string;
    syncSource?: 'meta-api' | 'manual';
  };
  createdAt: string;
}

export interface AdminUserRow extends AuthUser {
  orderCount: number;
  totalSpentBDT: number;
}

export interface ChatMessage {
  _id: string;
  userId: string;
  orderId?: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface ChatThread {
  _id: string;
  lastMessage: string;
  lastSenderRole: 'user' | 'admin';
  updatedAt: string;
  count: number;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
}

export interface PromoCodeItem {
  _id: string;
  code: string;
  discountPercent: number;
  validUntil: string;
  isActive: boolean;
  createdAt: string;
}

export interface WalletTransactionItem {
  _id: string;
  txId: string;
  userId: string | { _id: string; name: string; email: string; phone: string; walletBalanceBDT?: number };
  type: 'deposit' | 'debit' | 'refund';
  amountBDT: number;
  paymentMethod: string;
  senderNumber: string;
  trxId: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  note: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: 'promo' | 'rate' | 'order' | 'wallet' | 'system';
  relatedUserId?: string | null;
  isRead: boolean;
  createdAt: string;
}

export const DEFAULT_SETTINGS: AgencySettings = {
  brandName: 'AM Boost Service',
  usdRate: 130,
  agencyFeeType: 'percent',
  commissionFee: 10,
  flatCommissionBDT: 0,
  vatPercent: 5,
  resellerDefaultDiscountPercent: 15,
  serviceBaseUSD: {
    fbBoostMinUSD: 5,
    ytBoostPer1kUSD: 6,
    tiktokBoostPer1kUSD: 4,
    fbFollowersPer1kUSD: 7,
    groupPromoPerPostUSD: 4,
  },
  packageRatesBDT: {
    fbFollowersPer1kBDT: 150,
    fbLikesPer1kBDT: 90,
    fbVideoViewsPer1kBDT: 70,
    groupPromoPerPostBDT: 120,
    animationBaseBDT: 300,
    animationPerMinBDT: 250,
  },
  comboPackages: [
    {
      id: 'combo-fb-starter',
      name: 'Combo 1: FB Page 1K Followers + 1 Post Boost',
      description: '1,000 Facebook Page Followers combined with a $10 targeted Post Boost campaign.',
      baseUSD: 15,
      durationDays: 7,
      active: true,
    },
    {
      id: 'combo-yt-growth',
      name: 'Combo 2: YouTube 2K Views + Subscribers Boost',
      description: '2,000 real YouTube discovery views paired with channel growth promotion.',
      baseUSD: 20,
      durationDays: 7,
      active: true,
    },
    {
      id: 'combo-viral-tri',
      name: 'Combo 3: Viral Tri-Platform (FB + TikTok + IG)',
      description: 'Cross-platform campaign across Facebook, TikTok Spark Ads, and Instagram Reels.',
      baseUSD: 28,
      durationDays: 10,
      active: true,
    },
  ],
  serviceCatalog: [
    {
      id: 'fb-fol-bd-hidden',
      platform: 'FB Followers',
      title: 'BD Facebook Hidden + BD Followers',
      badge: 'BD · Hidden · Non-Drop',
      description: '100% Bangladeshi real hidden-data followers for Facebook Pages & Profiles.',
      priceBDT: 180,
      unit: 'per_1k',
      engagementType: 'Followers',
      active: true,
    },
    {
      id: 'fb-fol-bd-mixed-stable',
      platform: 'FB Followers',
      title: 'BD Facebook BD+Mixed Followers | Stable',
      badge: 'BD + Mixed · Stable',
      description: 'High-retention BD + Global mixed followers with stable delivery.',
      priceBDT: 160,
      unit: 'per_1k',
      engagementType: 'Followers',
      active: true,
    },
    {
      id: 'fb-fol-hidden-cheap',
      platform: 'FB Followers',
      title: 'Facebook Follower | 100% Hidden+Cheap (Drop)',
      badge: 'Drop · 100% Hidden · Cheap',
      description: 'Budget-friendly 100% hidden follower pack for fast numeric boost (drop possible).',
      priceBDT: 95,
      unit: 'per_1k',
      engagementType: 'Followers',
      active: true,
    },
    {
      id: 'fb-fol-bot-drop',
      platform: 'FB Followers',
      title: 'Facebook Bot / Fast Numeric Followers (Drop)',
      badge: 'Bot Follower · Drop',
      description: 'Lowest-cost bot/numeric follower pack with instant start (drop possible).',
      priceBDT: 60,
      unit: 'per_1k',
      engagementType: 'Followers',
      active: true,
    },
    {
      id: 'fb-fol-hidden-nondrop',
      platform: 'FB Followers',
      title: 'Facebook Followers | [ Hidden Data + Non Drop ]',
      badge: '100% Hidden · Non-Drop',
      description: 'Hidden-data followers with zero drop and 30-day stability.',
      priceBDT: 145,
      unit: 'per_1k',
      engagementType: 'Followers',
      active: true,
    },
    {
      id: 'fb-fol-hidden-ultrafast',
      platform: 'FB Followers',
      title: 'Facebook Followers | [ Hidden Ultra Fast 🔥 ]',
      badge: 'Ultra Fast · Non-Drop',
      description: 'Instant start ultra-fast hidden follower delivery.',
      priceBDT: 170,
      unit: 'per_1k',
      engagementType: 'Followers',
      active: true,
    },
    {
      id: 'fb-fol-vn-nondrop',
      platform: 'FB Followers',
      title: 'Facebook Followers | Vn Page Data + Non Drop',
      badge: 'Vn Data · Non-Drop',
      description: 'High-retention page/profile followers sourced from Vn Page Data.',
      priceBDT: 135,
      unit: 'per_1k',
      engagementType: 'Followers',
      active: true,
    },
    {
      id: 'fb-fol-bd-page-like',
      platform: 'FB Followers',
      title: 'BD Facebook BD+Mixed Page Like+Follow',
      badge: 'BD · Page Like + Follow',
      description: 'Simultaneous Facebook Page Likes + Followers boost.',
      priceBDT: 155,
      unit: 'per_1k',
      engagementType: 'Followers',
      active: true,
    },
    {
      id: 'fb-fol-bd-group-member',
      platform: 'FB Followers',
      title: 'BD Facebook BD+Mixed Group Member',
      badge: 'BD · Group Members',
      description: 'Grow any public or niche Facebook Group with BD+Mixed members.',
      priceBDT: 190,
      unit: 'per_1k',
      engagementType: 'Followers',
      active: true,
    },
    {
      id: 'fb-react-global-fast',
      platform: 'FB Followers',
      title: 'Facebook Post React 👍❤️😍 | Global Data & Ultra Fast 🔥',
      badge: 'Ultra Fast · Reactions',
      description: 'Instant global Like, Love & Care post reactions.',
      priceBDT: 85,
      unit: 'per_1k',
      engagementType: 'Likes/Reactions',
      active: true,
    },
    {
      id: 'fb-react-bd-100',
      platform: 'FB Followers',
      title: 'BD Facebook 100% BD React | Own Provide [Fast Speed 🔥]',
      badge: '100% BD · Non-Drop',
      description: 'Authentic 100% Bangladeshi reactions delivered at fast speed.',
      priceBDT: 120,
      unit: 'per_1k',
      engagementType: 'Likes/Reactions',
      active: true,
    },
    {
      id: 'fb-comment-bd',
      platform: 'FB Followers',
      title: 'BD Facebook Post Comment BD',
      badge: 'BD Real · Comments',
      description: 'Custom or natural Bangladeshi post comments for social proof.',
      priceBDT: 250,
      unit: 'per_1k',
      engagementType: 'Likes/Reactions',
      active: true,
    },
    {
      id: 'fb-review-bd',
      platform: 'FB Followers',
      title: 'BD Facebook Page Review BD',
      badge: 'BD Real · Page Review',
      description: 'Positive 5-star Bangladeshi recommendations/reviews for your Page.',
      priceBDT: 320,
      unit: 'per_1k',
      engagementType: 'Likes/Reactions',
      active: true,
    },
    {
      id: 'fb-views-ultrafast',
      platform: 'FB Followers',
      title: 'Facebook Video & Reels Views | Non-Drop Ultra Fast',
      badge: 'Non-Drop · Video Views',
      description: 'High-speed views for Facebook videos, Live, and Reels.',
      priceBDT: 70,
      unit: 'per_1k',
      engagementType: 'Video Views',
      active: true,
    },
    {
      id: 'grp-1m-5m-post',
      platform: 'Group Promotion',
      title: '1M–5M Member Active Facebook Group Post Promo',
      badge: '1M–5M Views · Niche',
      description: 'Share and promote your post across active 1M–5M member Bangladeshi groups.',
      priceBDT: 120,
      unit: 'per_post',
      active: true,
    },
    {
      id: 'grp-10m-mega',
      platform: 'Group Promotion',
      title: '10M+ Mega Group Network Viral Post',
      badge: '10M+ Views · Viral',
      description: 'High-visibility campaign across 10M+ combined audience groups.',
      priceBDT: 350,
      unit: 'per_post',
      active: true,
    },
    {
      id: 'grp-admin-pinned',
      platform: 'Group Promotion',
      title: 'Group Admin / Moderator Approved Pinned Post',
      badge: 'Admin Pinned · Top Reach',
      description: 'Direct Group Admin / Moderator approval with featured pinned placement.',
      priceBDT: 500,
      unit: 'per_post',
      active: true,
    },
    {
      id: 'fb-boost-post-usd',
      platform: 'Facebook Boost',
      title: 'Facebook Post & Inbox Ad Boost (Meta Ads Manager)',
      badge: 'Official Meta Ads',
      description: 'Targeted Facebook post/message campaign priced by dynamic USD rate.',
      priceBDT: 0,
      unit: 'per_usd',
      active: true,
    },
    {
      id: 'fb-boost-job-usd',
      platform: 'Facebook Boost',
      title: 'Job Offer / Lead Generation Campaign Boost',
      badge: 'Lead & Job Ads',
      description: 'Optimized for job circulars, recruitment & customer lead forms.',
      priceBDT: 0,
      unit: 'per_usd',
      active: true,
    },
    {
      id: 'yt-boost-video-usd',
      platform: 'YouTube Boost',
      title: 'YouTube Video Views & Watch-Time Boost',
      badge: 'Google Ads · Real Views',
      description: 'Promote long-form YouTube videos to targeted country & keyword viewers.',
      priceBDT: 0,
      unit: 'per_usd',
      active: true,
    },
    {
      id: 'yt-boost-shorts-usd',
      platform: 'YouTube Boost',
      title: 'YouTube Shorts Viral Reach & Subscribers',
      badge: 'Shorts Viral',
      description: 'Fast discovery boost for YouTube Shorts and subscriber growth.',
      priceBDT: 0,
      unit: 'per_usd',
      active: true,
    },
    {
      id: 'tt-boost-spark-usd',
      platform: 'TikTok Boost',
      title: 'TikTok Spark Ad & Viral Video Boost',
      badge: 'TikTok Ads · Viral',
      description: 'Boost engagement, For You reach, and profile visits on TikTok.',
      priceBDT: 0,
      unit: 'per_usd',
      active: true,
    },
    {
      id: 'tt-boost-shop-usd',
      platform: 'TikTok Boost',
      title: 'TikTok E-Commerce & Inbox Sales Campaign',
      badge: 'Shop & Conversions',
      description: 'Promote product videos to active online shoppers.',
      priceBDT: 0,
      unit: 'per_usd',
      active: true,
    },
    {
      id: 'anim-2d-cartoon',
      platform: 'Animation Video',
      title: '2D Cartoon Animation & Story Reel',
      badge: 'Custom MP4 · HD',
      description: 'Custom 2D character animation ready for Facebook Reels & Ads.',
      priceBDT: 250,
      unit: 'per_min',
      active: true,
    },
    {
      id: 'anim-motion-ad',
      platform: 'Animation Video',
      title: 'Motion Graphics Product Commercial',
      badge: 'Product Ad · Reels',
      description: 'High-converting motion graphics product promo video.',
      priceBDT: 300,
      unit: 'per_min',
      active: true,
    },
  ],
  agencyFbLink: 'https://facebook.com/am-boost-service',
  paymentAccounts: {
    bkash: '+880 1700-000001 (Personal/Merchant)',
    nagad: '+880 1800-000002 (Personal/Merchant)',
    rocket: '+880 1900-000003-8 (Agent)',
    binance: 'Pay ID: 482910384 (USDT)',
  },
  activePaymentMethods: {
    bkash: true,
    nagad: true,
    rocket: true,
    binance: true,
  },
  invoiceSettings: {
    showFeeBreakdown: true,
    whiteLabelMode: false,
    footerNotes:
      'Terms & Policy: AM Boost Service operates strictly as a paid advertising agency. Clients are 100% responsible for submitted content.',
  },
  blacklist: {
    keywords: ['casino', 'gambling', 'betting', 'scam', 'porn'],
    urls: ['spam-link.xyz'],
    actionMode: 'flag',
  },
  contactLinks: {
    fb: 'https://facebook.com/am-boost-service',
    telegram: 'https://t.me/amboostservice',
    whatsapp: 'https://wa.me/8801700000001',
  },
  guideVideos: {
    facebookBoost: '',
    youtubeBoost: '',
    tiktokBoost: '',
    fbFollowers: '',
    groupPromo: '',
    animationVideo: '',
  },
  disclaimerNotice:
    'বিজ্ঞপ্তি: AM Boost Service (এএম বুস্ট সার্ভিস) একটি পেইড প্রমোশন ও অ্যাডভার্টাইজিং এজেন্সি। আপনারা এখান থেকে যেকোনো বুস্ট বা প্রমোশন করে নিতে পারবেন, তবে আপনারা যদি কোনো ইল্লিগাল জিনিস বা পোস্ট বুস্ট করেন এবং তার কারণে যদি কোনো আইনি জটিলতা, পুলিশি কেস বা যেকোনো ধরনের সমস্যা হয়—তার জন্য AM Boost Service কর্তৃপক্ষ কোনোভাবেই দায়ী থাকবে না। বুস্ট করা কনটেন্টের সম্পূর্ণ দায়ভার ক্লায়েন্টের।',
  audienceConfig: {
    countries: [
      'Bangladesh',
      'United Arab Emirates',
      'Saudi Arabia',
      'Malaysia',
      'United Kingdom',
      'United States',
      'India',
    ],
    niches: [
      'Job Seekers',
      'Online Shoppers',
      'Students',
      'Business Owners',
      'Freelancers',
      'Real Estate & Property',
    ],
  },
  requireUserLoginOtp: true,
  maintenanceMode: {
    enabled: false,
    messageEn: 'We are currently upgrading AM Boost Service. Please check back shortly.',
    messageBn: 'আমরা ওয়েবসাইটের আপডেটের কাজ করছি, কিছুক্ষণ পর আবার আসুন।',
    estimatedReturn: '15-30 minutes',
  },
};

// Formula: Total BDT = ((Base USD * USD Rate) + Agency Fee) * (1 + VAT%) - Reseller - Promo
export function calculateDynamicBDT(
  budgetUSD: number,
  settings: AgencySettings,
  discountPercent = 0,
  resellerDiscountPercent = 0
) {
  const safeUSD = Math.max(0, Number(budgetUSD) || 0);
  const baseBDT = Math.round(safeUSD * (settings.usdRate || 130));
  const feeBDT =
    settings.agencyFeeType === 'flat'
      ? Math.round(settings.flatCommissionBDT || 0)
      : Math.round(baseBDT * ((settings.commissionFee || 0) / 100));
  const subtotalBeforeVat = baseBDT + feeBDT;
  const vatBDT = Math.round(subtotalBeforeVat * ((settings.vatPercent || 0) / 100));
  const subtotalWithVat = subtotalBeforeVat + vatBDT;
  const resellerDiscountBDT =
    resellerDiscountPercent > 0
      ? Math.round(subtotalWithVat * (resellerDiscountPercent / 100))
      : 0;
  const afterReseller = Math.max(0, subtotalWithVat - resellerDiscountBDT);
  const discountBDT =
    discountPercent > 0 ? Math.round(afterReseller * (discountPercent / 100)) : 0;
  const totalBDT = Math.max(0, afterReseller - discountBDT);

  return {
    baseBDT,
    feeBDT,
    vatBDT,
    subtotalWithVat,
    resellerDiscountBDT,
    discountBDT,
    totalBDT,
  };
}

export function calculateFixedPackageBDT(
  fixedBaseBDT: number,
  discountPercent = 0,
  resellerDiscountPercent = 0
) {
  const baseBDT = Math.max(1, Math.round(fixedBaseBDT));
  const resellerDiscountBDT =
    resellerDiscountPercent > 0
      ? Math.round(baseBDT * (resellerDiscountPercent / 100))
      : 0;
  const afterReseller = Math.max(1, baseBDT - resellerDiscountBDT);
  const discountBDT =
    discountPercent > 0 ? Math.round(afterReseller * (discountPercent / 100)) : 0;
  const totalBDT = Math.max(1, afterReseller - discountBDT);

  return {
    baseBDT,
    feeBDT: 0,
    vatBDT: 0,
    subtotalWithVat: baseBDT,
    resellerDiscountBDT,
    discountBDT,
    totalBDT,
  };
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:5000';

const TOKEN_KEY = 'am_boost_token';
const USER_KEY = 'am_boost_user';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setStoredSession(token: string, user: AuthUser): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event('am-auth-change'));
}

export function clearStoredSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event('am-auth-change'));
}

function authHeaders(): HeadersInit {
  const token = getStoredToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      (data && typeof data.message === 'string' && data.message) ||
      `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

// Auth & Gmail 2-Step OTP
export interface OtpChallengeResponse {
  success: boolean;
  requiresOtp?: boolean;
  otpSessionId: string;
  maskedEmail: string;
  expiresInSeconds: number;
  deliveryMode: 'gmail';
}

export interface AuthSessionResponse {
  success: boolean;
  token: string;
  user: AuthUser;
}

export type LoginResponse =
  | ({ requiresOtp: true } & OtpChallengeResponse)
  | ({ requiresOtp?: false } & AuthSessionResponse);

export async function requestSignupOtp(payload: {
  name: string;
  phone: string;
  email: string;
  password: string;
}): Promise<OtpChallengeResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/signup/request-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function resendSignupOtp(otpSessionId: string): Promise<OtpChallengeResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/signup/resend-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ otpSessionId }),
  });
  return handleJson(res);
}

export async function verifySignupOtp(payload: {
  otpSessionId: string;
  otp: string;
}): Promise<AuthSessionResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/signup/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function loginUser(payload: {
  identifier: string;
  password: string;
}): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function resendLoginOtp(otpSessionId: string): Promise<OtpChallengeResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/login/resend-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ otpSessionId }),
  });
  return handleJson(res);
}

export async function verifyLoginOtp(payload: {
  otpSessionId: string;
  otp: string;
}): Promise<AuthSessionResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/login/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function fetchOtpStatus(): Promise<{
  success: boolean;
  gmailConfigured: boolean;
  expiryMinutes: number;
}> {
  const res = await fetch(`${API_BASE_URL}/api/auth/otp-status`, { cache: 'no-store' });
  return handleJson(res);
}

export async function updateTwoFactorPreference(
  enabled: boolean
): Promise<{ success: boolean; user: AuthUser }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/two-factor`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ enabled }),
  });
  return handleJson(res);
}

export async function fetchCurrentUser(): Promise<{ success: boolean; user: AuthUser }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function logoutAllDevices(): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/logout-all`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return handleJson(res);
}

export async function updateWalletSecurity(payload: {
  currentPassword: string;
  transactionPin?: string;
  removePin?: boolean;
  dailySpendingLimitBDT?: number;
}): Promise<{ success: boolean; message: string; user: AuthUser }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/wallet-security`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function requestForgotPasswordOtp(payload: {
  identifier: string;
}): Promise<OtpChallengeResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password/request-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function resendForgotPasswordOtp(
  otpSessionId: string
): Promise<OtpChallengeResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password/resend-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ otpSessionId }),
  });
  return handleJson(res);
}

export async function verifyForgotPasswordReset(payload: {
  otpSessionId: string;
  otp: string;
  newPassword: string;
}): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password/verify-reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

// Settings
export async function fetchSettings(): Promise<{ success: boolean; settings: AgencySettings }> {
  const res = await fetch(`${API_BASE_URL}/api/settings`, { cache: 'no-store' });
  return handleJson(res);
}

export async function updateAdminSettings(
  payload: Partial<AgencySettings>
): Promise<{ success: boolean; settings: AgencySettings }> {
  const res = await fetch(`${API_BASE_URL}/api/admin/settings`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export interface AdminAlertsConfig {
  enabled: boolean;
  adminChatId: string;
  hasBotToken: boolean;
  botTokenPreview: string;
  whatsappAlertPhone: string;
  hasWhatsappApiKey: boolean;
}

export async function fetchAdminAlertsConfig(): Promise<{
  success: boolean;
  config: AdminAlertsConfig;
}> {
  const res = await fetch(`${API_BASE_URL}/api/admin/alerts-config`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function updateAdminAlertsConfig(payload: {
  enabled?: boolean;
  botToken?: string;
  adminChatId?: string;
  whatsappAlertPhone?: string;
  whatsappApiKey?: string;
}): Promise<{ success: boolean; config: AdminAlertsConfig }> {
  const res = await fetch(`${API_BASE_URL}/api/admin/alerts-config`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function testAdminAlerts(): Promise<{
  success: boolean;
  message: string;
}> {
  const res = await fetch(`${API_BASE_URL}/api/admin/alerts-config/test`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return handleJson(res);
}

// Notifications
export async function fetchNotifications(): Promise<{
  success: boolean;
  unreadCount: number;
  notifications: NotificationItem[];
}> {
  const res = await fetch(`${API_BASE_URL}/api/notifications`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function markAllNotificationsRead(): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE_URL}/api/notifications/read-all`, {
    method: 'PUT',
    headers: authHeaders(),
  });
  return handleJson(res);
}

// Wallet
export async function fetchWalletTransactions(): Promise<{
  success: boolean;
  walletBalanceBDT: number;
  transactions: WalletTransactionItem[];
}> {
  const res = await fetch(`${API_BASE_URL}/api/wallet/transactions`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function submitWalletDeposit(payload: {
  amountBDT: number;
  paymentMethod: Exclude<PaymentMethod, 'Wallet'>;
  senderNumber: string;
  trxId: string;
}): Promise<{ success: boolean; transaction: WalletTransactionItem }> {
  const res = await fetch(`${API_BASE_URL}/api/wallet/deposit`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function fetchAdminDeposits(): Promise<{
  success: boolean;
  deposits: WalletTransactionItem[];
}> {
  const res = await fetch(`${API_BASE_URL}/api/admin/wallet/deposits`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function reviewWalletDeposit(
  id: string,
  status: 'Approved' | 'Rejected'
): Promise<{ success: boolean; transaction: WalletTransactionItem }> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/wallet/deposits/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    }
  );
  return handleJson(res);
}

// Orders
export async function createOrder(payload: {
  platform: Platform;
  serviceType: string;
  comboPackageId?: string;
  catalogItemId?: string;
  objective: CampaignObjective;
  postUrl: string;
  quantity?: number;
  engagementType?: EngagementType;
  animationSpec?: {
    videoStyle: string;
    videoCategory: string;
    durationMinutes: number;
    scriptNotes: string;
  };
  boostDetails?: BoostDetails;
  targeting: {
    country: string[];
    area: string;
    ageMin: number;
    ageMax: number;
    gender: TargetGender;
    audienceKeywords: string;
  };
  budgetUSD: number;
  durationDays: number;
  startAt?: string;
  dailyBudgetUSD?: number;
  scheduleStatus?: ScheduleStatus;
  clientTag?: string;
  adCopy?: string;
  paymentMethod: PaymentMethod;
  senderNumber?: string;
  trxId?: string;
  transactionPin?: string;
  promoCode?: string;
  pageAccessGranted: boolean;
  disclaimerAccepted: boolean;
}): Promise<{ success: boolean; orderId: string; order: BoostOrder }> {
  const res = await fetch(`${API_BASE_URL}/api/orders`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function fetchUserOrders(): Promise<{ success: boolean; orders: BoostOrder[] }> {
  const res = await fetch(`${API_BASE_URL}/api/orders/user`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function fetchLatestUserOrder(
  platform: Platform
): Promise<{ success: boolean; order: BoostOrder | null }> {
  const params = new URLSearchParams({ platform, limit: '1' });
  const res = await fetch(`${API_BASE_URL}/api/orders/user?${params.toString()}`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  const data = await handleJson<{ success: boolean; orders: BoostOrder[] }>(res);
  return { success: true, order: data.orders?.[0] ?? null };
}

export async function fetchAllOrders(filters?: {
  platform?: Platform | 'All';
  status?: OrderStatus | 'All';
}): Promise<{ success: boolean; count: number; orders: BoostOrder[] }> {
  const params = new URLSearchParams();
  if (filters?.platform && filters.platform !== 'All') {
    params.set('platform', filters.platform);
  }
  if (filters?.status && filters.status !== 'All') {
    params.set('status', filters.status);
  }
  const qs = params.toString();
  const res = await fetch(`${API_BASE_URL}/api/orders${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function updateAdminOrder(
  idOrOrderId: string,
  payload: {
    status?: OrderStatus;
    paymentVerified?: boolean;
    pageAccessGranted?: boolean;
    metaCampaignId?: string;
    metaAdSetId?: string;
    animationDeliverableUrl?: string;
    metrics?: { reach: number; impressions: number; clicks: number; spendUSD?: number };
  }
): Promise<{ success: boolean; order: BoostOrder }> {
  const res = await fetch(
    `${API_BASE_URL}/api/orders/${encodeURIComponent(idOrOrderId)}/status`,
    {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return handleJson(res);
}

export async function uploadAnimationVideo(
  idOrOrderId: string,
  fileName: string,
  base64Data: string
): Promise<{ success: boolean; order: BoostOrder; deliverableUrl: string }> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/orders/${encodeURIComponent(idOrOrderId)}/upload-video`,
    {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ fileName, base64Data }),
    }
  );
  return handleJson(res);
}

export function getAnimationDownloadUrl(orderId: string): string {
  return `${API_BASE_URL}/api/orders/${encodeURIComponent(orderId)}/download-video`;
}

export async function syncMyMetaInsights(orderId?: string): Promise<{
  success: boolean;
  syncedCount: number;
  skippedCount: number;
  errors: { orderId: string; reason: string }[];
  orders: BoostOrder[];
}> {
  const res = await fetch(`${API_BASE_URL}/api/orders/sync-meta`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(orderId ? { orderId } : {}),
  });
  return handleJson(res);
}

export async function adminSyncOrderMeta(
  idOrOrderId: string
): Promise<{ success: boolean; order: BoostOrder }> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/orders/${encodeURIComponent(idOrOrderId)}/sync-meta`,
    {
      method: 'POST',
      headers: authHeaders(),
    }
  );
  return handleJson(res);
}

// Admin Users
export async function fetchAdminUsers(): Promise<{
  success: boolean;
  users: AdminUserRow[];
}> {
  const res = await fetch(`${API_BASE_URL}/api/admin/users`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function toggleBanUser(
  userId: string,
  isBanned: boolean
): Promise<{ success: boolean; user: AuthUser }> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/users/${encodeURIComponent(userId)}/ban`,
    {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ isBanned }),
    }
  );
  return handleJson(res);
}

export async function createAdminUser(payload: {
  name: string;
  email: string;
  phone: string;
  password: string;
  walletBalanceBDT?: number;
  twoFactorEnabled?: boolean;
}): Promise<{ success: boolean; user: AdminUserRow }> {
  const res = await fetch(`${API_BASE_URL}/api/admin/users`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function adjustAdminUserWallet(
  userId: string,
  payload: {
    action: 'add' | 'deduct';
    amountBDT: number;
    note?: string;
    paymentMethod?: string;
  }
): Promise<{ success: boolean; user: AuthUser; transaction: WalletTransactionItem }> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/users/${encodeURIComponent(userId)}/wallet`,
    {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return handleJson(res);
}

export async function manageAdminUser(
  userId: string,
  payload: {
    name?: string;
    phone?: string;
    twoFactorEnabled?: boolean;
    emailVerified?: boolean;
  }
): Promise<{ success: boolean; user: AuthUser }> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/users/${encodeURIComponent(userId)}/manage`,
    {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return handleJson(res);
}

// Messaging
export async function fetchAdminThreads(): Promise<{
  success: boolean;
  threads: ChatThread[];
}> {
  const res = await fetch(`${API_BASE_URL}/api/messages`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function fetchUserMessages(userId: string): Promise<{
  success: boolean;
  messages: ChatMessage[];
}> {
  const res = await fetch(
    `${API_BASE_URL}/api/messages/${encodeURIComponent(userId)}`,
    {
      headers: authHeaders(),
      cache: 'no-store',
    }
  );
  return handleJson(res);
}

export async function sendSupportMessage(payload: {
  userId?: string;
  orderId?: string;
  text: string;
}): Promise<{ success: boolean; message: ChatMessage }> {
  const res = await fetch(`${API_BASE_URL}/api/messages`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function verifyOrderPayment(
  orderId: string,
  payload?: { senderNumber?: string; trxId?: string }
): Promise<{ success: boolean; order: BoostOrder }> {
  const res = await fetch(
    `${API_BASE_URL}/api/orders/${encodeURIComponent(orderId)}/verify-payment`,
    {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload ?? {}),
    }
  );
  return handleJson(res);
}

// Promo Codes
export async function validatePromoCode(payload: {
  code: string;
  budgetUSD: number;
}): Promise<{
  success: boolean;
  promo: { code: string; discountPercent: number; validUntil: string };
  pricing: {
    baseBDT: number;
    feeBDT: number;
    vatBDT: number;
    discountBDT: number;
    totalBDT: number;
  };
}> {
  const res = await fetch(`${API_BASE_URL}/api/promos/validate`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function fetchAdminPromos(): Promise<{
  success: boolean;
  promos: PromoCodeItem[];
}> {
  const res = await fetch(`${API_BASE_URL}/api/admin/promos`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function createAdminPromo(payload: {
  code: string;
  discountPercent: number;
  validUntil: string;
  isActive?: boolean;
}): Promise<{ success: boolean; promo: PromoCodeItem }> {
  const res = await fetch(`${API_BASE_URL}/api/admin/promos`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function updateAdminPromo(
  id: string,
  payload: { code?: string; isActive?: boolean; discountPercent?: number; validUntil?: string }
): Promise<{ success: boolean; promo: PromoCodeItem }> {
  const res = await fetch(`${API_BASE_URL}/api/admin/promos/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function broadcastPromoAlert(id: string): Promise<{
  success: boolean;
  recipientCount: number;
  notification: NotificationItem;
}> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/promos/${encodeURIComponent(id)}/broadcast`,
    {
      method: 'POST',
      headers: authHeaders(),
    }
  );
  return handleJson(res);
}

export async function deleteAdminPromo(id: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE_URL}/api/admin/promos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return handleJson(res);
}

export async function generateAdCopy(payload: {
  topicOrUrl: string;
  platform: string;
  objective: string;
  tone?: string;
  language?: string;
}): Promise<{
  success: boolean;
  adCopy: {
    headline: string;
    primaryText: string;
    callToAction: string;
    hashtags: string[];
    source: string;
  };
}> {
  const res = await fetch(`${API_BASE_URL}/api/ai/ad-copy`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function updateOrderSchedule(
  idOrOrderId: string,
  payload: {
    startAt?: string;
    dailyBudgetUSD?: number;
    scheduleStatus?: ScheduleStatus;
    clientTag?: string;
  }
): Promise<{ success: boolean; order: BoostOrder }> {
  const res = await fetch(
    `${API_BASE_URL}/api/orders/${encodeURIComponent(idOrOrderId)}/schedule`,
    {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return handleJson(res);
}

export async function toggleResellerRole(
  userId: string,
  payload: { isReseller: boolean; resellerDiscountPercent?: number }
): Promise<{ success: boolean; user: AuthUser }> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/users/${encodeURIComponent(userId)}/reseller`,
    {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return handleJson(res);
}

// ========================
// SAFOLLOW SMM PROVIDER API
// ========================
export interface SafollowServiceRow {
  service: number | string;
  name: string;
  type?: string;
  category?: string;
  rate?: string;
  min?: string;
  max?: string;
  refill?: boolean;
  cancel?: boolean;
}

export async function fetchSafollowBalance(): Promise<{
  success: boolean;
  balance?: string;
  currency?: string;
}> {
  const res = await fetch(`${API_BASE_URL}/api/safollow/balance`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function fetchSafollowServices(): Promise<{
  success: boolean;
  services: SafollowServiceRow[];
}> {
  const res = await fetch(`${API_BASE_URL}/api/safollow/services`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  return handleJson(res);
}

export async function dispatchSafollowOrder(payload: {
  service: string | number;
  url: string;
  quantity: number;
  comments?: string;
  localOrderId?: string;
}): Promise<{
  success: boolean;
  order?: number | string;
  localOrder?: BoostOrder | null;
}> {
  const res = await fetch(`${API_BASE_URL}/api/safollow/order`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function syncSafollowOrderStatus(
  providerOrderId: string,
  localOrderId?: string
): Promise<{
  success: boolean;
  charge?: string;
  start_count?: string;
  status?: string;
  remains?: string;
  currency?: string;
  localOrder?: BoostOrder | null;
}> {
  const qs = localOrderId ? `?localOrderId=${encodeURIComponent(localOrderId)}` : '';
  const res = await fetch(
    `${API_BASE_URL}/api/safollow/status/${encodeURIComponent(providerOrderId)}${qs}`,
    {
      headers: authHeaders(),
      cache: 'no-store',
    }
  );
  return handleJson(res);
}

export async function sendAdminOrderToSafollow(
  idOrOrderId: string,
  payload?: { serviceId?: string; quantity?: number }
): Promise<{
  success: boolean;
  providerOrderId: string;
  order: BoostOrder | null;
}> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/orders/${encodeURIComponent(idOrOrderId)}/send-safollow`,
    {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload ?? {}),
    }
  );
  return handleJson(res);
}

export async function syncAllSafollowOrders(): Promise<{
  success: boolean;
  syncedCount: number;
  orders?: BoostOrder[];
  message?: string;
}> {
  const res = await fetch(`${API_BASE_URL}/api/orders/sync-safollow`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return handleJson(res);
}

export async function requestSafollowRefill(payload: {
  orderId: string;
  localOrderId?: string;
}): Promise<{ success: boolean; refill?: number | string }> {
  const res = await fetch(`${API_BASE_URL}/api/safollow/refill`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}
