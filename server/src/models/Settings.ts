import mongoose, { Document, Schema } from 'mongoose';

export interface IComboPackage {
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

export interface IServiceCatalogItem {
  id: string;
  platform: CatalogServiceCategory;
  title: string;
  badge: string;
  description: string;
  priceBDT: number;
  unit: CatalogPricingUnit;
  engagementType?: 'Followers' | 'Likes/Reactions' | 'Video Views';
  provider?: 'manual' | 'safollow';
  providerServiceId?: string;
  providerRateUSD?: number;
  minQty?: number;
  maxQty?: number;
  active: boolean;
}

export interface ISettings extends Document {
  key: string;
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
  packageRatesBDT: {
    fbFollowersPer1kBDT: number;
    fbLikesPer1kBDT: number;
    fbVideoViewsPer1kBDT: number;
    groupPromoPerPostBDT: number;
    animationBaseBDT: number;
    animationPerMinBDT: number;
  };
  comboPackages: IComboPackage[];
  serviceCatalog: IServiceCatalogItem[];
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
  guideVideos: {
    facebookBoost: string;
    youtubeBoost: string;
    tiktokBoost: string;
    fbFollowers: string;
    groupPromo: string;
    animationVideo: string;
  };
  disclaimerNotice: string;
  audienceConfig: {
    countries: string[];
    niches: string[];
  };
  requireUserLoginOtp: boolean;
  telegramConfig: {
    enabled: boolean;
    botToken: string;
    adminChatId: string;
    whatsappAlertPhone: string;
    whatsappApiKey: string;
  };
  maintenanceMode: {
    enabled: boolean;
    messageEn: string;
    messageBn: string;
    estimatedReturn: string;
  };
  updatedAt: Date;
}

const ComboPackageSchema = new Schema<IComboPackage>(
  {
    id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    baseUSD: { type: Number, required: true, min: 1 },
    durationDays: { type: Number, default: 7, min: 1 },
    active: { type: Boolean, default: true },
  },
  { _id: false }
);

const ServiceCatalogItemSchema = new Schema<IServiceCatalogItem>(
  {
    id: { type: String, required: true, trim: true },
    platform: {
      type: String,
      enum: [
        'Facebook Boost',
        'YouTube Boost',
        'TikTok Boost',
        'FB Followers',
        'Group Promotion',
        'Animation Video',
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    badge: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    priceBDT: { type: Number, required: true, min: 0 },
    unit: {
      type: String,
      enum: ['per_1k', 'per_post', 'per_min', 'fixed_bdt', 'per_usd'],
      default: 'per_1k',
    },
    engagementType: {
      type: String,
      enum: ['Followers', 'Likes/Reactions', 'Video Views'],
      required: false,
    },
    provider: {
      type: String,
      enum: ['manual', 'safollow'],
      default: 'manual',
    },
    providerServiceId: {
      type: String,
      default: '',
      trim: true,
    },
    providerRateUSD: {
      type: Number,
      default: 0,
      min: 0,
    },
    minQty: {
      type: Number,
      default: 100,
      min: 1,
    },
    maxQty: {
      type: Number,
      default: 1000000,
      min: 1,
    },
    active: { type: Boolean, default: true },
  },
  { _id: false }
);

const SettingsSchema = new Schema<ISettings>(
  {
    key: {
      type: String,
      unique: true,
      default: 'global',
    },
    brandName: {
      type: String,
      default: 'AM Boost Service',
    },
    usdRate: {
      type: Number,
      default: 130,
      min: 1,
    },
    agencyFeeType: {
      type: String,
      enum: ['percent', 'flat'],
      default: 'percent',
    },
    commissionFee: {
      type: Number,
      default: 10,
      min: 0,
      max: 100,
    },
    flatCommissionBDT: {
      type: Number,
      default: 0,
      min: 0,
    },
    vatPercent: {
      type: Number,
      default: 5,
      min: 0,
      max: 100,
    },
    resellerDefaultDiscountPercent: {
      type: Number,
      default: 15,
      min: 0,
      max: 80,
    },
    serviceBaseUSD: {
      fbBoostMinUSD: { type: Number, default: 5, min: 1 },
      ytBoostPer1kUSD: { type: Number, default: 6, min: 1 },
      tiktokBoostPer1kUSD: { type: Number, default: 4, min: 1 },
      fbFollowersPer1kUSD: { type: Number, default: 7, min: 1 },
      groupPromoPerPostUSD: { type: Number, default: 4, min: 1 },
    },
    packageRatesBDT: {
      fbFollowersPer1kBDT: { type: Number, default: 150, min: 1 },
      fbLikesPer1kBDT: { type: Number, default: 90, min: 1 },
      fbVideoViewsPer1kBDT: { type: Number, default: 70, min: 1 },
      groupPromoPerPostBDT: { type: Number, default: 120, min: 1 },
      animationBaseBDT: { type: Number, default: 300, min: 0 },
      animationPerMinBDT: { type: Number, default: 250, min: 1 },
    },
    comboPackages: {
      type: [ComboPackageSchema],
      default: [],
    },
    serviceCatalog: {
      type: [ServiceCatalogItemSchema],
      default: [],
    },
    agencyFbLink: {
      type: String,
      default: 'https://facebook.com/am-boost-service',
      trim: true,
    },
    paymentAccounts: {
      bkash: { type: String, default: '+880 1700-000001 (Personal/Merchant)' },
      nagad: { type: String, default: '+880 1800-000002 (Personal/Merchant)' },
      rocket: { type: String, default: '+880 1900-000003-8 (Agent)' },
      binance: { type: String, default: 'Pay ID: 482910384 (USDT)' },
    },
    activePaymentMethods: {
      bkash: { type: Boolean, default: true },
      nagad: { type: Boolean, default: true },
      rocket: { type: Boolean, default: true },
      binance: { type: Boolean, default: true },
    },
    invoiceSettings: {
      showFeeBreakdown: { type: Boolean, default: true },
      whiteLabelMode: { type: Boolean, default: false },
      footerNotes: {
        type: String,
        default:
          'Terms & Policy: AM Boost Service operates strictly as a paid advertising agency. Clients are 100% responsible for submitted content.',
      },
    },
    blacklist: {
      keywords: {
        type: [String],
        default: ['casino', 'gambling', 'betting', 'scam', 'porn'],
      },
      urls: {
        type: [String],
        default: ['spam-link.xyz'],
      },
      actionMode: {
        type: String,
        enum: ['reject', 'flag'],
        default: 'flag',
      },
    },
    contactLinks: {
      fb: { type: String, default: 'https://facebook.com/am-boost-service' },
      telegram: { type: String, default: 'https://t.me/amboostservice' },
      whatsapp: { type: String, default: 'https://wa.me/8801700000001' },
    },
    guideVideos: {
      facebookBoost: { type: String, default: '' },
      youtubeBoost: { type: String, default: '' },
      tiktokBoost: { type: String, default: '' },
      fbFollowers: { type: String, default: '' },
      groupPromo: { type: String, default: '' },
      animationVideo: { type: String, default: '' },
    },
    disclaimerNotice: {
      type: String,
      default:
        'বিজ্ঞপ্তি: AM Boost Service (এএম বুস্ট সার্ভিস) একটি পেইড প্রমোশন ও অ্যাডভার্টাইজিং এজেন্সি। আপনারা এখান থেকে যেকোনো বুস্ট বা প্রমোশন করে নিতে পারবেন, তবে আপনারা যদি কোনো ইল্লিগাল জিনিস বা পোস্ট বুস্ট করেন এবং তার কারণে যদি কোনো আইনি জটিলতা, পুলিশি কেস বা যেকোনো ধরনের সমস্যা হয়—তার জন্য AM Boost Service কর্তৃপক্ষ কোনোভাবেই দায়ী থাকবে না। বুস্ট করা কনটেন্টের সম্পূর্ণ দায়ভার ক্লায়েন্টের।',
    },
    audienceConfig: {
      countries: {
        type: [String],
        default: [
          'Bangladesh',
          'United Arab Emirates',
          'Saudi Arabia',
          'Malaysia',
          'United Kingdom',
          'United States',
          'India',
        ],
      },
      niches: {
        type: [String],
        default: [
          'Job Seekers',
          'Online Shoppers',
          'Students',
          'Business Owners',
          'Freelancers',
          'Real Estate & Property',
        ],
      },
    },
    requireUserLoginOtp: {
      type: Boolean,
      default: true,
    },
    telegramConfig: {
      enabled: { type: Boolean, default: true },
      botToken: { type: String, default: '', trim: true },
      adminChatId: { type: String, default: '', trim: true },
      whatsappAlertPhone: { type: String, default: '', trim: true },
      whatsappApiKey: { type: String, default: '', trim: true },
    },
    maintenanceMode: {
      enabled: { type: Boolean, default: false },
      messageEn: {
        type: String,
        default: 'We are currently upgrading AM Boost Service. Please check back shortly.',
        trim: true,
      },
      messageBn: {
        type: String,
        default: 'আমরা ওয়েবসাইটের আপডেটের কাজ করছি, কিছুক্ষণ পর আবার আসুন।',
        trim: true,
      },
      estimatedReturn: { type: String, default: '15-30 minutes', trim: true },
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

export const Settings = mongoose.model<ISettings>('Settings', SettingsSchema);

export const DEFAULT_SETTINGS_DATA = {
  key: 'global',
  brandName: 'AM Boost Service',
  usdRate: 130,
  agencyFeeType: 'percent' as const,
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
    // FB Followers, Likes/Reactions & Views (Matching SMM Panel Categories)
    {
      id: 'fb-fol-bd-hidden',
      platform: 'FB Followers' as const,
      title: 'BD Facebook Hidden + BD Followers',
      badge: 'BD · Hidden · Non-Drop',
      description: '100% Bangladeshi real hidden-data followers for Facebook Pages & Profiles.',
      priceBDT: 180,
      unit: 'per_1k' as const,
      engagementType: 'Followers' as const,
      active: true,
    },
    {
      id: 'fb-fol-bd-mixed-stable',
      platform: 'FB Followers' as const,
      title: 'BD Facebook BD+Mixed Followers | Stable',
      badge: 'BD + Mixed · Stable',
      description: 'High-retention BD + Global mixed followers with stable delivery.',
      priceBDT: 160,
      unit: 'per_1k' as const,
      engagementType: 'Followers' as const,
      active: true,
    },
    {
      id: 'fb-fol-hidden-cheap',
      platform: 'FB Followers' as const,
      title: 'Facebook Follower | 100% Hidden+Cheap (Drop)',
      badge: 'Drop · 100% Hidden · Cheap',
      description: 'Budget-friendly 100% hidden follower pack for fast numeric boost (drop possible).',
      priceBDT: 95,
      unit: 'per_1k' as const,
      engagementType: 'Followers' as const,
      active: true,
    },
    {
      id: 'fb-fol-bot-drop',
      platform: 'FB Followers' as const,
      title: 'Facebook Bot / Fast Numeric Followers (Drop)',
      badge: 'Bot Follower · Drop',
      description: 'Lowest-cost bot/numeric follower pack with instant start (drop possible).',
      priceBDT: 60,
      unit: 'per_1k' as const,
      engagementType: 'Followers' as const,
      active: true,
    },
    {
      id: 'fb-fol-hidden-nondrop',
      platform: 'FB Followers' as const,
      title: 'Facebook Followers | [ Hidden Data + Non Drop ]',
      badge: '100% Hidden · Non-Drop',
      description: 'Hidden-data followers with zero drop and 30-day stability.',
      priceBDT: 145,
      unit: 'per_1k' as const,
      engagementType: 'Followers' as const,
      active: true,
    },
    {
      id: 'fb-fol-hidden-ultrafast',
      platform: 'FB Followers' as const,
      title: 'Facebook Followers | [ Hidden Ultra Fast 🔥 ]',
      badge: 'Ultra Fast · Non-Drop',
      description: 'Instant start ultra-fast hidden follower delivery.',
      priceBDT: 170,
      unit: 'per_1k' as const,
      engagementType: 'Followers' as const,
      active: true,
    },
    {
      id: 'fb-fol-vn-nondrop',
      platform: 'FB Followers' as const,
      title: 'Facebook Followers | Vn Page Data + Non Drop',
      badge: 'Vn Data · Non-Drop',
      description: 'High-retention page/profile followers sourced from Vn Page Data.',
      priceBDT: 135,
      unit: 'per_1k' as const,
      engagementType: 'Followers' as const,
      active: true,
    },
    {
      id: 'fb-fol-bd-page-like',
      platform: 'FB Followers' as const,
      title: 'BD Facebook BD+Mixed Page Like+Follow',
      badge: 'BD · Page Like + Follow',
      description: 'Simultaneous Facebook Page Likes + Followers boost.',
      priceBDT: 155,
      unit: 'per_1k' as const,
      engagementType: 'Followers' as const,
      active: true,
    },
    {
      id: 'fb-fol-bd-group-member',
      platform: 'FB Followers' as const,
      title: 'BD Facebook BD+Mixed Group Member',
      badge: 'BD · Group Members',
      description: 'Grow any public or niche Facebook Group with BD+Mixed members.',
      priceBDT: 190,
      unit: 'per_1k' as const,
      engagementType: 'Followers' as const,
      active: true,
    },
    {
      id: 'fb-react-global-fast',
      platform: 'FB Followers' as const,
      title: 'Facebook Post React 👍❤️😍 | Global Data & Ultra Fast 🔥',
      badge: 'Ultra Fast · Reactions',
      description: 'Instant global Like, Love & Care post reactions.',
      priceBDT: 85,
      unit: 'per_1k' as const,
      engagementType: 'Likes/Reactions' as const,
      active: true,
    },
    {
      id: 'fb-react-bd-100',
      platform: 'FB Followers' as const,
      title: 'BD Facebook 100% BD React | Own Provide [Fast Speed 🔥]',
      badge: '100% BD · Non-Drop',
      description: 'Authentic 100% Bangladeshi reactions delivered at fast speed.',
      priceBDT: 120,
      unit: 'per_1k' as const,
      engagementType: 'Likes/Reactions' as const,
      active: true,
    },
    {
      id: 'fb-comment-bd',
      platform: 'FB Followers' as const,
      title: 'BD Facebook Post Comment BD',
      badge: 'BD Real · Comments',
      description: 'Custom or natural Bangladeshi post comments for social proof.',
      priceBDT: 250,
      unit: 'per_1k' as const,
      engagementType: 'Likes/Reactions' as const,
      active: true,
    },
    {
      id: 'fb-review-bd',
      platform: 'FB Followers' as const,
      title: 'BD Facebook Page Review BD',
      badge: 'BD Real · Page Review',
      description: 'Positive 5-star Bangladeshi recommendations/reviews for your Page.',
      priceBDT: 320,
      unit: 'per_1k' as const,
      engagementType: 'Likes/Reactions' as const,
      active: true,
    },
    {
      id: 'fb-views-ultrafast',
      platform: 'FB Followers' as const,
      title: 'Facebook Video & Reels Views | Non-Drop Ultra Fast',
      badge: 'Non-Drop · Video Views',
      description: 'High-speed views for Facebook videos, Live, and Reels.',
      priceBDT: 70,
      unit: 'per_1k' as const,
      engagementType: 'Video Views' as const,
      active: true,
    },
    // Group Promotion options
    {
      id: 'grp-1m-5m-post',
      platform: 'Group Promotion' as const,
      title: '1M–5M Member Active Facebook Group Post Promo',
      badge: '1M–5M Views · Niche',
      description: 'Share and promote your post across active 1M–5M member Bangladeshi groups.',
      priceBDT: 120,
      unit: 'per_post' as const,
      active: true,
    },
    {
      id: 'grp-10m-mega',
      platform: 'Group Promotion' as const,
      title: '10M+ Mega Group Network Viral Post',
      badge: '10M+ Views · Viral',
      description: 'High-visibility campaign across 10M+ combined audience groups.',
      priceBDT: 350,
      unit: 'per_post' as const,
      active: true,
    },
    {
      id: 'grp-admin-pinned',
      platform: 'Group Promotion' as const,
      title: 'Group Admin / Moderator Approved Pinned Post',
      badge: 'Admin Pinned · Top Reach',
      description: 'Direct Group Admin / Moderator approval with featured pinned placement.',
      priceBDT: 500,
      unit: 'per_post' as const,
      active: true,
    },
    // Facebook Boost options
    {
      id: 'fb-boost-post-usd',
      platform: 'Facebook Boost' as const,
      title: 'Facebook Post & Inbox Ad Boost (Meta Ads Manager)',
      badge: 'Official Meta Ads',
      description: 'Targeted Facebook post/message campaign priced by dynamic USD rate.',
      priceBDT: 0,
      unit: 'per_usd' as const,
      active: true,
    },
    {
      id: 'fb-boost-job-usd',
      platform: 'Facebook Boost' as const,
      title: 'Job Offer / Lead Generation Campaign Boost',
      badge: 'Lead & Job Ads',
      description: 'Optimized for job circulars, recruitment & customer lead forms.',
      priceBDT: 0,
      unit: 'per_usd' as const,
      active: true,
    },
    // YouTube Boost options
    {
      id: 'yt-boost-video-usd',
      platform: 'YouTube Boost' as const,
      title: 'YouTube Video Views & Watch-Time Boost',
      badge: 'Google Ads · Real Views',
      description: 'Promote long-form YouTube videos to targeted country & keyword viewers.',
      priceBDT: 0,
      unit: 'per_usd' as const,
      active: true,
    },
    {
      id: 'yt-boost-shorts-usd',
      platform: 'YouTube Boost' as const,
      title: 'YouTube Shorts Viral Reach & Subscribers',
      badge: 'Shorts Viral',
      description: 'Fast discovery boost for YouTube Shorts and subscriber growth.',
      priceBDT: 0,
      unit: 'per_usd' as const,
      active: true,
    },
    // TikTok Boost options
    {
      id: 'tt-boost-spark-usd',
      platform: 'TikTok Boost' as const,
      title: 'TikTok Spark Ad & Viral Video Boost',
      badge: 'TikTok Ads · Viral',
      description: 'Boost engagement, For You reach, and profile visits on TikTok.',
      priceBDT: 0,
      unit: 'per_usd' as const,
      active: true,
    },
    {
      id: 'tt-boost-shop-usd',
      platform: 'TikTok Boost' as const,
      title: 'TikTok E-Commerce & Inbox Sales Campaign',
      badge: 'Shop & Conversions',
      description: 'Promote product videos to active online shoppers.',
      priceBDT: 0,
      unit: 'per_usd' as const,
      active: true,
    },
    // Animation Video options
    {
      id: 'anim-2d-cartoon',
      platform: 'Animation Video' as const,
      title: '2D Cartoon Animation & Story Reel',
      badge: 'Custom MP4 · HD',
      description: 'Custom 2D character animation ready for Facebook Reels & Ads.',
      priceBDT: 250,
      unit: 'per_min' as const,
      active: true,
    },
    {
      id: 'anim-motion-ad',
      platform: 'Animation Video' as const,
      title: 'Motion Graphics Product Commercial',
      badge: 'Product Ad · Reels',
      description: 'High-converting motion graphics product promo video.',
      priceBDT: 300,
      unit: 'per_min' as const,
      active: true,
    },
  ] as IServiceCatalogItem[],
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
    actionMode: 'flag' as const,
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
  maintenanceMode: {
    enabled: false,
    messageEn: 'We are currently upgrading AM Boost Service. Please check back shortly.',
    messageBn: 'আমরা ওয়েবসাইটের আপডেটের কাজ করছি, কিছুক্ষণ পর আবার আসুন।',
    estimatedReturn: '15-30 minutes',
  },
  requireUserLoginOtp: true,
  telegramConfig: {
    enabled: true,
    botToken: '',
    adminChatId: '',
    whatsappAlertPhone: '',
    whatsappApiKey: '',
  },
};
