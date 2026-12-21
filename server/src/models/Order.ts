import mongoose, { Document, Schema } from 'mongoose';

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

export interface IAnimationSpec {
  videoStyle: string;
  videoCategory: string;
  durationMinutes: number;
  scriptNotes: string;
  deliverableUrl: string;
  deliveredAt?: Date;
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

export interface IPerformancePoint {
  date: string;
  reach: number;
  impressions: number;
  ctr: number;
  cpc: number;
  conversions: number;
}

export interface ISchedule {
  startAt: Date;
  dailyBudgetUSD: number;
  dailyBudgetBDT: number;
  scheduleStatus: ScheduleStatus;
}

export interface ITargeting {
  country: string[];
  area: string;
  ageMin: number;
  ageMax: number;
  gender: TargetGender;
  audienceKeywords: string;
}

export interface IMetrics {
  reach: number;
  impressions: number;
  clicks: number;
  spendUSD: number;
  spendBDT: number;
  cpcBDT: number;
  cpmBDT: number;
  cplBDT: number;
  lastSyncedAt?: Date;
  syncSource?: 'meta-api' | 'manual';
}

export interface IBoostDetails {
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

export interface IOrder extends Document {
  orderId: string;
  userId: mongoose.Types.ObjectId;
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
  objective: CampaignObjective;
  postUrl: string;
  quantity?: number;
  engagementType?: EngagementType;
  animationSpec?: IAnimationSpec;
  boostDetails?: IBoostDetails;
  targeting: ITargeting;
  budgetUSD: number;
  baseBDT: number;
  feeBDT: number;
  vatBDT: number;
  promoCode?: string;
  discountPercent: number;
  discountBDT: number;
  resellerDiscountPercent: number;
  resellerDiscountBDT: number;
  clientTag?: string;
  adCopy?: string;
  totalBDT: number;
  durationDays: number;
  schedule: ISchedule;
  performanceSeries: IPerformancePoint[];
  paymentMethod: PaymentMethod;
  senderNumber: string;
  trxId: string;
  paymentVerified: boolean;
  refundedToWallet: boolean;
  pageAccessGranted: boolean;
  disclaimerAccepted: boolean;
  complianceFlagged: boolean;
  complianceMatchedTerms: string[];
  status: OrderStatus;
  metrics: IMetrics;
  createdAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    metaCampaignId: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    metaAdSetId: {
      type: String,
      trim: true,
      default: '',
    },
    provider: {
      type: String,
      enum: ['manual', 'safollow'],
      default: 'manual',
    },
    providerServiceId: {
      type: String,
      trim: true,
      default: '',
    },
    providerOrderId: {
      type: String,
      trim: true,
      default: '',
    },
    providerCostUSD: {
      type: Number,
      default: 0,
      min: 0,
    },
    providerCostBDT: {
      type: Number,
      default: 0,
      min: 0,
    },
    startCount: {
      type: String,
      trim: true,
      default: '0',
    },
    remains: {
      type: String,
      trim: true,
      default: '0',
    },
    platform: {
      type: String,
      enum: [
        'Facebook Boost',
        'YouTube Boost',
        'TikTok Boost',
        'FB Followers',
        'Group Promotion',
        'Animation Video',
        'Combo Packages',
      ],
      required: true,
    },
    serviceType: {
      type: String,
      required: true,
      trim: true,
    },
    comboPackageId: {
      type: String,
      trim: true,
    },
    objective: {
      type: String,
      enum: [
        'Messages (Inbox/WhatsApp)',
        'Post Engagement',
        'Reach/Impressions',
        'Video Views',
        'Lead/Job Offer Promotion',
        'Follower & Engagement Growth',
        'Animation Video Production',
      ],
      required: true,
    },
    postUrl: {
      type: String,
      default: 'https://am-boost-service.local/animation-order',
      trim: true,
      validate: {
        validator: (value: string) => {
          if (!value) return true;
          try {
            const parsed = new URL(value);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'Please provide a valid http/https URL',
      },
    },
    quantity: {
      type: Number,
      min: 1,
    },
    engagementType: {
      type: String,
      enum: ['Followers', 'Likes/Reactions', 'Video Views'],
    },
    animationSpec: {
      type: {
        videoStyle: { type: String, default: '2D Cartoon Animation', trim: true },
        videoCategory: { type: String, default: 'Facebook Reels', trim: true },
        durationMinutes: { type: Number, default: 1, min: 0.5, max: 30 },
        scriptNotes: { type: String, default: '', trim: true, maxlength: 3000 },
        deliverableUrl: { type: String, default: '', trim: true },
        deliveredAt: { type: Date },
      },
      required: false,
    },
    boostDetails: {
      type: {
        postUrl: { type: String, default: '', trim: true },
        goal: { type: String, default: 'Automatic', trim: true },
        ctaButton: { type: String, default: 'No button', trim: true },
        websiteUrl: { type: String, default: '', trim: true },
        phoneNumber: { type: String, default: '', trim: true },
        specialCategory: { type: String, default: 'None', trim: true },
        offerText: { type: String, default: '', trim: true, maxlength: 2500 },
        locations: { type: [String], default: ['Bangladesh'] },
        ageMin: { type: Number, default: 18, min: 13, max: 65 },
        ageMax: { type: Number, default: 65, min: 13, max: 100 },
        gender: { type: String, default: 'All', trim: true },
        interests: { type: String, default: '', trim: true },
        placements: { type: [String], default: ['Facebook', 'Instagram', 'Messenger'] },
        dailyBudget: { type: Number, default: 1, min: 0 },
        durationDays: { type: Number, default: 5, min: 1 },
        totalBudget: { type: Number, default: 5, min: 0 },
      },
      required: false,
    },
    targeting: {
      country: {
        type: [String],
        default: ['Bangladesh'],
      },
      area: {
        type: String,
        default: 'All Cities / Nationwide',
        trim: true,
      },
      ageMin: {
        type: Number,
        default: 18,
        min: 13,
        max: 65,
      },
      ageMax: {
        type: Number,
        default: 65,
        min: 18,
        max: 100,
      },
      gender: {
        type: String,
        enum: ['All', 'Men', 'Women'],
        default: 'All',
      },
      audienceKeywords: {
        type: String,
        default: 'General Audience',
        trim: true,
      },
    },
    budgetUSD: {
      type: Number,
      required: true,
      min: 1,
    },
    baseBDT: {
      type: Number,
      default: 0,
      min: 0,
    },
    feeBDT: {
      type: Number,
      default: 0,
      min: 0,
    },
    vatBDT: {
      type: Number,
      default: 0,
      min: 0,
    },
    promoCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    discountPercent: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountBDT: {
      type: Number,
      default: 0,
      min: 0,
    },
    resellerDiscountPercent: {
      type: Number,
      default: 0,
      min: 0,
    },
    resellerDiscountBDT: {
      type: Number,
      default: 0,
      min: 0,
    },
    clientTag: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    adCopy: {
      type: String,
      trim: true,
      maxlength: 2500,
    },
    totalBDT: {
      type: Number,
      required: true,
      min: 1,
    },
    durationDays: {
      type: Number,
      required: true,
      min: 1,
      max: 365,
    },
    schedule: {
      startAt: { type: Date, default: Date.now },
      dailyBudgetUSD: { type: Number, default: 1, min: 0.5 },
      dailyBudgetBDT: { type: Number, default: 130, min: 1 },
      scheduleStatus: {
        type: String,
        enum: ['Active', 'Paused', 'Completed'],
        default: 'Active',
      },
    },
    performanceSeries: {
      type: [
        {
          date: { type: String, required: true },
          reach: { type: Number, default: 0 },
          impressions: { type: Number, default: 0 },
          ctr: { type: Number, default: 0 },
          cpc: { type: Number, default: 0 },
          conversions: { type: Number, default: 0 },
        },
      ],
      default: [],
    },
    paymentMethod: {
      type: String,
      enum: ['bKash', 'Nagad', 'Rocket', 'Binance Pay', 'Wallet'],
      required: true,
    },
    senderNumber: {
      type: String,
      required: [true, 'Sender phone number or last 4 digits is required'],
      trim: true,
    },
    trxId: {
      type: String,
      required: [true, 'Transaction ID (TrxID) is required'],
      trim: true,
      uppercase: true,
    },
    paymentVerified: {
      type: Boolean,
      default: false,
    },
    refundedToWallet: {
      type: Boolean,
      default: false,
    },
    pageAccessGranted: {
      type: Boolean,
      default: false,
    },
    disclaimerAccepted: {
      type: Boolean,
      required: true,
      validate: {
        validator: (v: boolean) => v === true,
        message: 'You must agree to the AM Boost Service Terms & Disclaimer.',
      },
    },
    complianceFlagged: {
      type: Boolean,
      default: false,
    },
    complianceMatchedTerms: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: [
        'Pending Verification',
        'Pending Approval',
        'Access Approved',
        'Active/Running',
        'In progress',
        'Partial',
        'Completed',
        'Canceled',
        'Rejected',
        'Flagged for Review',
      ],
      default: 'Pending Verification',
    },
    metrics: {
      reach: { type: Number, default: 0, min: 0 },
      impressions: { type: Number, default: 0, min: 0 },
      clicks: { type: Number, default: 0, min: 0 },
      spendUSD: { type: Number, default: 0, min: 0 },
      spendBDT: { type: Number, default: 0, min: 0 },
      cpcBDT: { type: Number, default: 0, min: 0 },
      cpmBDT: { type: Number, default: 0, min: 0 },
      cplBDT: { type: Number, default: 0, min: 0 },
      lastSyncedAt: { type: Date },
      syncSource: { type: String, enum: ['meta-api', 'manual'], default: 'manual' },
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

OrderSchema.index({ userId: 1, metaCampaignId: 1 });

export const Order = mongoose.model<IOrder>('Order', OrderSchema);
