import mongoose, { Document, Schema } from 'mongoose';

export interface IComboPackage {
  id: string;
  name: string;
  description: string;
  baseUSD: number;
  durationDays: number;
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
  comboPackages: IComboPackage[];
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
    comboPackages: {
      type: [ComboPackageSchema],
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
};
