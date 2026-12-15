import mongoose, { Document, Schema } from 'mongoose';

export type Platform =
  | 'Facebook Boost'
  | 'YouTube Boost'
  | 'TikTok Boost'
  | 'FB Followers'
  | 'Group Promotion'
  | 'Combo Packages';

export type CampaignObjective =
  | 'Messages (Inbox/WhatsApp)'
  | 'Post Engagement'
  | 'Reach/Impressions'
  | 'Video Views'
  | 'Lead/Job Offer Promotion';

export type PaymentMethod = 'bKash' | 'Nagad' | 'Rocket' | 'Binance Pay' | 'Wallet';

export type OrderStatus =
  | 'Pending Verification'
  | 'Access Approved'
  | 'Active/Running'
  | 'Completed'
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

export interface IOrder extends Document {
  orderId: string;
  userId: mongoose.Types.ObjectId;
  metaCampaignId?: string;
  metaAdSetId?: string;
  platform: Platform;
  serviceType: string;
  comboPackageId?: string;
  objective: CampaignObjective;
  postUrl: string;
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
    platform: {
      type: String,
      enum: [
        'Facebook Boost',
        'YouTube Boost',
        'TikTok Boost',
        'FB Followers',
        'Group Promotion',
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
      ],
      required: true,
    },
    postUrl: {
      type: String,
      required: [true, 'Target URL is required'],
      trim: true,
      validate: {
        validator: (value: string) => {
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
        'Access Approved',
        'Active/Running',
        'Completed',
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
