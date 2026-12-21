import crypto from 'node:crypto';
import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';

dns.setDefaultResultOrder('ipv4first');
import bcrypt from 'bcryptjs';
import bodyParser from 'body-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import express, { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import { connectDB } from './src/config/db';
import {
  AuthenticatedRequest,
  requireAdmin,
  requireAuth,
  signAuthToken,
} from './src/middleware/auth';
import { Message } from './src/models/Message';
import { Notification } from './src/models/Notification';
import { IOtpCode, OtpCode, OtpPurpose } from './src/models/OtpCode';
import {
  CampaignObjective,
  EngagementType,
  IMetrics,
  IPerformancePoint,
  Order,
  OrderStatus,
  PaymentMethod,
  Platform,
  ScheduleStatus,
  TargetGender,
} from './src/models/Order';
import { PromoCode } from './src/models/PromoCode';
import { DEFAULT_SETTINGS_DATA, ISettings, Settings } from './src/models/Settings';
import { User } from './src/models/User';
import { WalletTransaction } from './src/models/WalletTransaction';
import { generateAiAdCopy } from './src/services/adCopyGenerator';
import {
  computeDerivedMetrics,
  fetchMetaCampaignInsights,
} from './src/services/metaMarketingApi';
import {
  generateNumericOtp,
  getOtpExpiryMinutes,
  hashOtpCode,
  isGmailConfigured,
  maskEmailAddress,
  sendBalanceAddedEmail,
  sendOrderCompletedEmail,
  sendOtpViaGmail,
} from './src/services/gmailOtpMailer';
import safollowRoutes, { mapSafollowRemoteStatus } from './src/routes/safollow';
import { safollowApi } from './src/services/safollow';
import { sendTelegramAdminAlert } from './src/services/telegramBot';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const ALLOWED_PLATFORMS: readonly Platform[] = [
  'Facebook Boost',
  'YouTube Boost',
  'TikTok Boost',
  'FB Followers',
  'Group Promotion',
  'Animation Video',
  'Combo Packages',
];

const ALLOWED_OBJECTIVES: readonly CampaignObjective[] = [
  'Messages (Inbox/WhatsApp)',
  'Post Engagement',
  'Reach/Impressions',
  'Video Views',
  'Lead/Job Offer Promotion',
  'Follower & Engagement Growth',
  'Animation Video Production',
];

const ALLOWED_ENGAGEMENT_TYPES: readonly EngagementType[] = [
  'Followers',
  'Likes/Reactions',
  'Video Views',
];

const ALLOWED_PAYMENTS: readonly PaymentMethod[] = [
  'bKash',
  'Nagad',
  'Rocket',
  'Binance Pay',
  'Wallet',
];

const ALLOWED_STATUSES: readonly OrderStatus[] = [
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
];

const ALLOWED_GENDERS: readonly TargetGender[] = ['All', 'Men', 'Women'];

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

function isLocalDevOrigin(origin: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

function isCloudflareWorkerOrigin(origin: string): boolean {
  return /^https:\/\/([a-z0-9-]+\.)?all-in-one-boost-sarvish\.[a-z0-9-]+\.workers\.dev$/i.test(
    origin
  );
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(origin) ||
        isLocalDevOrigin(origin) ||
        isCloudflareWorkerOrigin(origin)
      ) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(bodyParser.json({ limit: '35mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '35mb' }));

const UPLOADS_VIDEO_DIR = path.resolve(process.cwd(), 'uploads', 'videos');
fs.mkdirSync(UPLOADS_VIDEO_DIR, { recursive: true });
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));
app.use('/api/safollow', safollowRoutes);

function generateOrderId(): string {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AM-${token}`;
}

function generateWalletTxId(): string {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `WLT-${token}`;
}

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Formula: Total BDT = ((Base USD * USD Rate) + Agency Fee) * (1 + VAT%) - Promo Discount
function computeOrderPricing(
  budgetUSD: number,
  settings: Pick<
    ISettings,
    'usdRate' | 'agencyFeeType' | 'commissionFee' | 'flatCommissionBDT' | 'vatPercent'
  >,
  promoDiscountPercent = 0,
  resellerDiscountPercent = 0
) {
  const baseBDT = Math.round(budgetUSD * settings.usdRate);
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
  const afterReseller = Math.max(1, subtotalWithVat - resellerDiscountBDT);
  const discountBDT =
    promoDiscountPercent > 0
      ? Math.round(afterReseller * (promoDiscountPercent / 100))
      : 0;
  const totalBDT = Math.max(1, afterReseller - discountBDT);

  return { baseBDT, feeBDT, vatBDT, resellerDiscountBDT, discountBDT, totalBDT };
}

function computeFixedPackagePricing(
  fixedBaseBDT: number,
  promoDiscountPercent = 0,
  resellerDiscountPercent = 0
) {
  const baseBDT = Math.max(1, Math.round(fixedBaseBDT));
  const resellerDiscountBDT =
    resellerDiscountPercent > 0
      ? Math.round(baseBDT * (resellerDiscountPercent / 100))
      : 0;
  const afterReseller = Math.max(1, baseBDT - resellerDiscountBDT);
  const discountBDT =
    promoDiscountPercent > 0
      ? Math.round(afterReseller * (promoDiscountPercent / 100))
      : 0;
  const totalBDT = Math.max(1, afterReseller - discountBDT);
  return { baseBDT, feeBDT: 0, vatBDT: 0, resellerDiscountBDT, discountBDT, totalBDT };
}

function appendPerformancePoint(
  series: IPerformancePoint[] | undefined,
  metrics: IMetrics
): IPerformancePoint[] {
  const today = new Date().toISOString().slice(0, 10);
  const ctr =
    metrics.impressions > 0
      ? roundTwo((metrics.clicks / metrics.impressions) * 100)
      : 0;
  const point: IPerformancePoint = {
    date: today,
    reach: metrics.reach,
    impressions: metrics.impressions,
    ctr,
    cpc: metrics.cpcBDT,
    conversions: metrics.clicks,
  };
  const next = [...(series || [])];
  const existingIdx = next.findIndex((p) => p.date === today);
  if (existingIdx >= 0) {
    next[existingIdx] = point;
  } else {
    next.push(point);
  }
  return next.slice(-30);
}

function findBlacklistMatches(
  inputs: string[],
  blacklist: ISettings['blacklist'] | undefined
): string[] {
  if (!blacklist) return [];
  const combined = inputs.join(' ').toLowerCase();
  const terms = [...(blacklist.keywords || []), ...(blacklist.urls || [])]
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const matched = new Set<string>();
  for (const term of terms) {
    if (combined.includes(term)) {
      matched.add(term);
    }
  }
  return Array.from(matched);
}

function isDatabaseReady(): boolean {
  return mongoose.connection.readyState === 1;
}

function requireDatabase(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!isDatabaseReady()) {
    res.status(503).json({
      success: false,
      message:
        'Database connection is not ready. Configure MONGODB_URI and ensure MongoDB is running.',
    });
    return;
  }
  next();
}

async function getOrSeedSettings() {
  let settings = await Settings.findOne({ key: 'global' }).lean();
  if (!settings) {
    const created = await Settings.create(DEFAULT_SETTINGS_DATA);
    settings = created.toObject();
  }
  return {
    ...DEFAULT_SETTINGS_DATA,
    ...settings,
    packageRatesBDT: {
      ...DEFAULT_SETTINGS_DATA.packageRatesBDT,
      ...(settings.packageRatesBDT || {}),
    },
    guideVideos: {
      ...DEFAULT_SETTINGS_DATA.guideVideos,
      ...(settings.guideVideos || {}),
    },
    disclaimerNotice:
      settings.disclaimerNotice?.trim() || DEFAULT_SETTINGS_DATA.disclaimerNotice,
    serviceCatalog:
      Array.isArray(settings.serviceCatalog) && settings.serviceCatalog.length > 0
        ? settings.serviceCatalog
        : DEFAULT_SETTINGS_DATA.serviceCatalog,
    audienceConfig: {
      countries:
        Array.isArray(settings.audienceConfig?.countries) &&
        settings.audienceConfig.countries.length > 0
          ? settings.audienceConfig.countries
          : DEFAULT_SETTINGS_DATA.audienceConfig.countries,
      niches:
        Array.isArray(settings.audienceConfig?.niches) &&
        settings.audienceConfig.niches.length > 0
          ? settings.audienceConfig.niches
          : DEFAULT_SETTINGS_DATA.audienceConfig.niches,
    },
  };
}

async function seedDefaultAdminIfMissing(): Promise<void> {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_PASSWORD;
  const configuredPhone = (process.env.ADMIN_PHONE || '+8801700000000').trim();

  if (configuredEmail && configuredPassword) {
    const existingConfigured = await User.findOne({ email: configuredEmail });
    if (!existingConfigured) {
      const hashedPassword = await bcrypt.hash(configuredPassword, 10);
      const phoneOwner = await User.findOne({ phone: configuredPhone });
      if (phoneOwner && phoneOwner.email === 'admin@amboost.com') {
        phoneOwner.email = configuredEmail;
        phoneOwner.password = hashedPassword;
        phoneOwner.role = 'admin';
        phoneOwner.emailVerified = true;
        phoneOwner.twoFactorEnabled = true;
        await phoneOwner.save();
        console.log(`Updated fallback admin account to (${configuredEmail})`);
        return;
      }

      const uniquePhone = phoneOwner ? `${configuredPhone}-admin-${Date.now()}` : configuredPhone;
      await User.create({
        name: 'AM Boost Admin',
        email: configuredEmail,
        phone: uniquePhone,
        password: hashedPassword,
        role: 'admin',
        walletBalanceBDT: 0,
        emailVerified: true,
        twoFactorEnabled: true,
      });
      console.log(`Seeded configured admin account (${configuredEmail})`);
      return;
    }

    let changed = false;
    if (existingConfigured.role !== 'admin') {
      existingConfigured.role = 'admin';
      changed = true;
    }
    const passwordMatches = await bcrypt.compare(configuredPassword, existingConfigured.password);
    if (!passwordMatches) {
      existingConfigured.password = await bcrypt.hash(configuredPassword, 10);
      changed = true;
    }
    if (changed) {
      await existingConfigured.save();
      console.log(`Synced configured admin credentials (${configuredEmail})`);
    }
    return;
  }

  const existingAdmin = await User.findOne({ role: 'admin' }).lean();
  if (existingAdmin) return;

  const email = configuredEmail || 'admin@amboost.com';
  const rawPassword = configuredPassword || 'Admin@1234';
  const hashedPassword = await bcrypt.hash(rawPassword, 10);

  await User.create({
    name: 'AM Boost Admin',
    email,
    phone: configuredPhone,
    password: hashedPassword,
    role: 'admin',
    walletBalanceBDT: 0,
  });
  console.log(`Seeded default admin account (${email})`);
}

// Health check
app.get('/api/health', (_req, res: Response) => {
  res.json({
    success: true,
    brand: 'AM Boost Service',
    database: isDatabaseReady() ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// ========================
// AUTHENTICATION ENDPOINTS (WITH GMAIL 2-STEP OTP)
// ========================
function formatAuthUser(user: {
  _id: unknown;
  name: string;
  email: string;
  phone: string;
  role: string;
  isReseller?: boolean;
  resellerDiscountPercent?: number;
  walletBalanceBDT?: number;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
  tokenVersion?: number;
  transactionPinHash?: string;
  dailySpendingLimitBDT?: number;
  loginHistory?: Array<{
    loggedInAt: Date;
    ip: string;
    userAgent: string;
    method: string;
  }>;
  createdAt?: Date;
}) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isReseller: user.isReseller ?? false,
    resellerDiscountPercent: user.resellerDiscountPercent ?? 0,
    walletBalanceBDT: user.walletBalanceBDT ?? 0,
    emailVerified: user.emailVerified ?? true,
    twoFactorEnabled: user.twoFactorEnabled ?? true,
    tokenVersion: user.tokenVersion ?? 0,
    hasTransactionPin: Boolean(user.transactionPinHash),
    dailySpendingLimitBDT: user.dailySpendingLimitBDT ?? 0,
    loginHistory: Array.isArray(user.loginHistory) ? user.loginHistory.slice(0, 10) : [],
    createdAt: user.createdAt,
  };
}

async function recordUserLogin(
  userId: unknown,
  req: AuthenticatedRequest,
  method: string
): Promise<Array<{ loggedInAt: Date; ip: string; userAgent: string; method: string }>> {
  const fwd = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(fwd)
    ? fwd[0]
    : typeof fwd === 'string'
      ? fwd.split(',')[0]
      : req.ip || '';
  const ip = String(rawIp || 'Unknown').trim().slice(0, 64);
  const ua = String(req.headers['user-agent'] || 'Web Browser').trim().slice(0, 180);

  const entry = {
    loggedInAt: new Date(),
    ip,
    userAgent: ua,
    method,
  };

  const updated = await User.findByIdAndUpdate(
    userId,
    {
      $push: {
        loginHistory: {
          $each: [entry],
          $position: 0,
          $slice: 10,
        },
      },
    },
    { new: true }
  )
    .select('loginHistory')
    .lean();

  return updated?.loginHistory ?? [entry];
}

async function issueAndDeliverOtp(params: {
  email: string;
  purpose: OtpPurpose;
  recipientName?: string;
  userId?: string;
  pendingUser?: {
    name: string;
    email: string;
    phone: string;
    passwordHash: string;
  };
}) {
  const cleanEmail = params.email.trim().toLowerCase();
  const otp = generateNumericOtp();
  const expiryMinutes = getOtpExpiryMinutes();
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);
  const codeHash = hashOtpCode(cleanEmail, params.purpose, otp);

  await OtpCode.deleteMany({ email: cleanEmail, purpose: params.purpose });
  const record = await OtpCode.create({
    email: cleanEmail,
    purpose: params.purpose,
    codeHash,
    userId: params.userId,
    pendingUser: params.pendingUser,
    attempts: 0,
    lastSentAt: new Date(),
    expiresAt,
  });

  let delivery;
  try {
    delivery = await sendOtpViaGmail({
      toEmail: cleanEmail,
      otp,
      purpose: params.purpose,
      recipientName: params.recipientName,
    });
  } catch (err) {
    await record.deleteOne().catch(() => {});
    throw err;
  }

  return {
    otpSessionId: String(record._id),
    maskedEmail: maskEmailAddress(cleanEmail),
    expiresInSeconds: expiryMinutes * 60,
    deliveryMode: delivery.deliveryMode,
  };
}

async function verifyOtpSessionRecord(
  otpSessionId: string,
  otpInput: string,
  expectedPurpose: OtpPurpose
): Promise<{ ok: true; record: IOtpCode } | { ok: false; status: number; message: string }> {
  if (!mongoose.Types.ObjectId.isValid(otpSessionId)) {
    return { ok: false, status: 400, message: 'Invalid OTP session ID.' };
  }

  const record = await OtpCode.findById(otpSessionId);
  if (!record || record.purpose !== expectedPurpose) {
    return {
      ok: false,
      status: 404,
      message: 'OTP session expired or not found. Please request a new code.',
    };
  }

  if (record.expiresAt.getTime() < Date.now()) {
    await record.deleteOne();
    return { ok: false, status: 410, message: 'OTP code has expired. Please request a new one.' };
  }

  if (record.attempts >= 5) {
    await record.deleteOne();
    return {
      ok: false,
      status: 429,
      message: 'Too many invalid OTP attempts. Please request a new verification code.',
    };
  }

  const cleanOtp = otpInput.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanOtp)) {
    return { ok: false, status: 400, message: 'Please enter the 6-digit numeric OTP code.' };
  }

  const expectedHash = hashOtpCode(record.email, expectedPurpose, cleanOtp);
  const actualBuf = Buffer.from(record.codeHash, 'hex');
  const candidateBuf = Buffer.from(expectedHash, 'hex');
  const matches =
    actualBuf.length === candidateBuf.length && crypto.timingSafeEqual(actualBuf, candidateBuf);

  if (!matches) {
    record.attempts += 1;
    await record.save();
    return {
      ok: false,
      status: 401,
      message: `Invalid OTP code (${Math.max(0, 5 - record.attempts)} attempts left).`,
    };
  }

  return { ok: true, record };
}

app.get('/api/auth/otp-status', (_req, res: Response) => {
  res.json({
    success: true,
    gmailConfigured: isGmailConfigured(),
    expiryMinutes: getOtpExpiryMinutes(),
  });
});

app.post(
  '/api/auth/signup/request-otp',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { name, email, phone, password } = req.body ?? {};

      if (!name || typeof name !== 'string' || name.trim().length < 2) {
        res.status(400).json({ success: false, message: 'Full name (min 2 chars) is required.' });
        return;
      }
      if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ success: false, message: 'Valid Gmail / email address is required.' });
        return;
      }
      if (!phone || typeof phone !== 'string' || phone.trim().length < 6) {
        res.status(400).json({ success: false, message: 'Valid phone number is required.' });
        return;
      }
      if (!password || typeof password !== 'string' || password.length < 6) {
        res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters long.',
        });
        return;
      }

      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = phone.trim();

      const existingEmail = await User.findOne({ email: cleanEmail }).lean();
      if (existingEmail) {
        res.status(409).json({
          success: false,
          message:
            'This email is already registered. Please log in instead or enter a different Gmail address.',
        });
        return;
      }

      const existingPhone = await User.findOne({ phone: cleanPhone }).lean();
      if (existingPhone) {
        res.status(409).json({
          success: false,
          message:
            'This phone number is already registered with another account. Please use a new phone number or log in.',
        });
        return;
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const otpResult = await issueAndDeliverOtp({
        email: cleanEmail,
        purpose: 'signup',
        recipientName: name.trim(),
        pendingUser: {
          name: name.trim(),
          email: cleanEmail,
          phone: cleanPhone,
          passwordHash,
        },
      });

      res.json({
        success: true,
        ...otpResult,
      });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/auth/signup/resend-otp',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { otpSessionId } = req.body ?? {};
      if (!otpSessionId || !mongoose.Types.ObjectId.isValid(String(otpSessionId))) {
        res.status(400).json({ success: false, message: 'Invalid OTP session ID.' });
        return;
      }

      const existing = await OtpCode.findById(otpSessionId);
      if (!existing || existing.purpose !== 'signup' || !existing.pendingUser) {
        res.status(404).json({
          success: false,
          message: 'Sign up session expired. Please submit your details again.',
        });
        return;
      }

      const elapsedMs = Date.now() - existing.lastSentAt.getTime();
      if (elapsedMs < 25000) {
        const waitSec = Math.ceil((25000 - elapsedMs) / 1000);
        res.status(429).json({
          success: false,
          message: `Please wait ${waitSec}s before requesting another OTP.`,
        });
        return;
      }

      const otpResult = await issueAndDeliverOtp({
        email: existing.pendingUser.email,
        purpose: 'signup',
        recipientName: existing.pendingUser.name,
        pendingUser: existing.pendingUser,
      });

      res.json({ success: true, ...otpResult });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/auth/signup/verify-otp',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { otpSessionId, otp } = req.body ?? {};
      const check = await verifyOtpSessionRecord(
        String(otpSessionId || ''),
        String(otp || ''),
        'signup'
      );

      if (!check.ok) {
        res.status(check.status).json({ success: false, message: check.message });
        return;
      }

      const pending = check.record.pendingUser;
      if (!pending) {
        res.status(400).json({ success: false, message: 'Invalid sign up OTP session.' });
        return;
      }

      const duplicate = await User.findOne({
        $or: [{ email: pending.email }, { phone: pending.phone }],
      }).lean();

      if (duplicate) {
        await check.record.deleteOne();
        res.status(409).json({
          success: false,
          message: 'An account with this email or phone number already exists.',
        });
        return;
      }

      const user = await User.create({
        name: pending.name,
        email: pending.email,
        phone: pending.phone,
        password: pending.passwordHash,
        role: 'user',
        walletBalanceBDT: 0,
        emailVerified: true,
        twoFactorEnabled: true,
      });

      await check.record.deleteOne();
      const loginHistory = await recordUserLogin(user._id, req, 'Sign Up OTP');

      const token = signAuthToken({
        userId: String(user._id),
        role: user.role,
        name: user.name,
        tokenVersion: user.tokenVersion ?? 0,
      });

      res.status(201).json({
        success: true,
        token,
        user: formatAuthUser({ ...user.toObject(), loginHistory }),
      });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/auth/signup',
  requireDatabase,
  async (_req: AuthenticatedRequest, res: Response) => {
    res.status(400).json({
      success: false,
      message: 'Gmail OTP verification is required before completing sign up.',
    });
  }
);

app.post(
  '/api/auth/login',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { identifier, email, phone, password } = req.body ?? {};
      const loginKey = String(identifier ?? email ?? phone ?? '').trim();

      if (!loginKey || !password || typeof password !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Email or phone number and password are required.',
        });
        return;
      }

      const user = await User.findOne({
        $or: [{ email: loginKey.toLowerCase() }, { phone: loginKey }],
      });

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'Invalid credentials. Please sign up first if you are a new client.',
        });
        return;
      }

      if (user.isBanned) {
        res.status(403).json({
          success: false,
          message: 'Your account has been suspended by AM Boost Service Admin.',
        });
        return;
      }

      const matches = await bcrypt.compare(password, user.password);
      if (!matches) {
        res.status(401).json({ success: false, message: 'Invalid password.' });
        return;
      }

      // 2-Step Verification: Admin always requires Gmail OTP; client login respects global & per-user 2FA setting
      const globalSettings = await getOrSeedSettings();
      const shouldRequireOtp =
        user.role === 'admin' ||
        (globalSettings.requireUserLoginOtp !== false && user.twoFactorEnabled !== false);

      if (shouldRequireOtp) {
        const otpResult = await issueAndDeliverOtp({
          email: user.email,
          purpose: 'login',
          recipientName: user.name,
          userId: String(user._id),
        });

        res.json({
          success: true,
          requiresOtp: true,
          ...otpResult,
        });
        return;
      }

      const loginHistory = await recordUserLogin(user._id, req, 'Password');
      const token = signAuthToken({
        userId: String(user._id),
        role: user.role,
        name: user.name,
        tokenVersion: user.tokenVersion ?? 0,
      });

      res.json({
        success: true,
        requiresOtp: false,
        token,
        user: formatAuthUser({ ...user.toObject(), loginHistory }),
      });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/auth/login/resend-otp',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { otpSessionId } = req.body ?? {};
      if (!otpSessionId || !mongoose.Types.ObjectId.isValid(String(otpSessionId))) {
        res.status(400).json({ success: false, message: 'Invalid OTP session ID.' });
        return;
      }

      const existing = await OtpCode.findById(otpSessionId);
      if (!existing || existing.purpose !== 'login' || !existing.userId) {
        res.status(404).json({
          success: false,
          message: 'Login verification session expired. Please enter your password again.',
        });
        return;
      }

      const elapsedMs = Date.now() - existing.lastSentAt.getTime();
      if (elapsedMs < 25000) {
        const waitSec = Math.ceil((25000 - elapsedMs) / 1000);
        res.status(429).json({
          success: false,
          message: `Please wait ${waitSec}s before requesting another OTP.`,
        });
        return;
      }

      const user = await User.findById(existing.userId);
      if (!user || user.isBanned) {
        res.status(403).json({ success: false, message: 'Account unavailable.' });
        return;
      }

      const otpResult = await issueAndDeliverOtp({
        email: user.email,
        purpose: 'login',
        recipientName: user.name,
        userId: String(user._id),
      });

      res.json({ success: true, ...otpResult });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/auth/login/verify-otp',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { otpSessionId, otp } = req.body ?? {};
      const check = await verifyOtpSessionRecord(
        String(otpSessionId || ''),
        String(otp || ''),
        'login'
      );

      if (!check.ok) {
        res.status(check.status).json({ success: false, message: check.message });
        return;
      }

      const user = await User.findById(check.record.userId);
      if (!user) {
        res.status(404).json({ success: false, message: 'User account no longer exists.' });
        return;
      }
      if (user.isBanned) {
        res.status(403).json({
          success: false,
          message: 'Your account has been suspended by AM Boost Service Admin.',
        });
        return;
      }

      await check.record.deleteOne();
      const loginHistory = await recordUserLogin(user._id, req, '2-Step Gmail OTP');

      const token = signAuthToken({
        userId: String(user._id),
        role: user.role,
        name: user.name,
        tokenVersion: user.tokenVersion ?? 0,
      });

      res.json({
        success: true,
        token,
        user: formatAuthUser({ ...user.toObject(), loginHistory }),
      });
    } catch (err) {
      next(err);
    }
  }
);

app.patch(
  '/api/auth/two-factor',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { enabled } = req.body ?? {};
      if (typeof enabled !== 'boolean') {
        res.status(400).json({ success: false, message: 'enabled (boolean) is required.' });
        return;
      }

      const user = await User.findByIdAndUpdate(
        req.user!.userId,
        { twoFactorEnabled: enabled },
        { new: true }
      ).select('-password');

      if (!user) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      res.json({ success: true, user });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/auth/change-password',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { currentPassword, newPassword } = req.body ?? {};
      if (
        !currentPassword ||
        typeof currentPassword !== 'string' ||
        !newPassword ||
        typeof newPassword !== 'string'
      ) {
        res.status(400).json({
          success: false,
          message: 'Current password and new password are required.',
        });
        return;
      }

      if (newPassword.length < 6) {
        res.status(400).json({
          success: false,
          message: 'New password must be at least 6 characters long.',
        });
        return;
      }

      const user = await User.findById(req.user!.userId);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      const matches = await bcrypt.compare(currentPassword, user.password);
      if (!matches) {
        res.status(401).json({ success: false, message: 'Current password is incorrect.' });
        return;
      }

      user.password = await bcrypt.hash(newPassword, 10);
      await user.save();

      res.json({
        success: true,
        message: 'Password updated successfully.',
      });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/auth/forgot-password/request-otp',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { identifier, email } = req.body ?? {};
      const key = String(identifier ?? email ?? '').trim();
      if (!key) {
        res.status(400).json({
          success: false,
          message: 'Registered Gmail address or phone number is required.',
        });
        return;
      }

      const user = await User.findOne({
        $or: [{ email: key.toLowerCase() }, { phone: key }],
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'No account found with this email or phone number.',
        });
        return;
      }

      if (user.isBanned) {
        res.status(403).json({
          success: false,
          message: 'This account has been suspended by AM Boost Service Admin.',
        });
        return;
      }

      const otpResult = await issueAndDeliverOtp({
        email: user.email,
        purpose: 'password-reset',
        recipientName: user.name,
        userId: String(user._id),
      });

      res.json({ success: true, ...otpResult });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/auth/forgot-password/resend-otp',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { otpSessionId } = req.body ?? {};
      if (!otpSessionId || !mongoose.Types.ObjectId.isValid(String(otpSessionId))) {
        res.status(400).json({ success: false, message: 'Invalid OTP session ID.' });
        return;
      }

      const existing = await OtpCode.findById(otpSessionId);
      if (!existing || existing.purpose !== 'password-reset' || !existing.userId) {
        res.status(404).json({
          success: false,
          message: 'Password reset session expired. Please request a new OTP.',
        });
        return;
      }

      const elapsedMs = Date.now() - existing.lastSentAt.getTime();
      if (elapsedMs < 25000) {
        const waitSec = Math.ceil((25000 - elapsedMs) / 1000);
        res.status(429).json({
          success: false,
          message: `Please wait ${waitSec}s before requesting another OTP.`,
        });
        return;
      }

      const user = await User.findById(existing.userId);
      if (!user || user.isBanned) {
        res.status(403).json({ success: false, message: 'Account unavailable.' });
        return;
      }

      const otpResult = await issueAndDeliverOtp({
        email: user.email,
        purpose: 'password-reset',
        recipientName: user.name,
        userId: String(user._id),
      });

      res.json({ success: true, ...otpResult });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/auth/forgot-password/verify-reset',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { otpSessionId, otp, newPassword } = req.body ?? {};
      if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
        res.status(400).json({
          success: false,
          message: 'New password must be at least 6 characters long.',
        });
        return;
      }

      const check = await verifyOtpSessionRecord(
        String(otpSessionId || ''),
        String(otp || ''),
        'password-reset'
      );

      if (!check.ok) {
        res.status(check.status).json({ success: false, message: check.message });
        return;
      }

      const user = await User.findById(check.record.userId);
      if (!user || user.isBanned) {
        await check.record.deleteOne();
        res.status(403).json({ success: false, message: 'Account unavailable.' });
        return;
      }

      user.password = await bcrypt.hash(newPassword, 10);
      await user.save();
      await check.record.deleteOne();

      res.json({
        success: true,
        message: 'Password reset successful! You can now log in with your new password.',
      });
    } catch (err) {
      next(err);
    }
  }
);

app.get(
  '/api/auth/me',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.user?.userId)
        .select('-password')
        .lean();
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }
      res.json({ success: true, user: formatAuthUser(user) });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/auth/logout-all',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await User.findByIdAndUpdate(req.user!.userId, {
        $inc: { tokenVersion: 1 },
      });
      res.json({
        success: true,
        message: 'All active sessions have been logged out across all devices.',
      });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/auth/wallet-security',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { currentPassword, transactionPin, removePin, dailySpendingLimitBDT } =
        req.body ?? {};

      const user = await User.findById(req.user!.userId);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      if (!currentPassword || typeof currentPassword !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Your account password is required to update Wallet security.',
        });
        return;
      }

      const validPass = await bcrypt.compare(currentPassword, user.password);
      if (!validPass) {
        res.status(401).json({ success: false, message: 'Account password is incorrect.' });
        return;
      }

      if (removePin === true) {
        user.transactionPinHash = '';
      } else if (transactionPin !== undefined && String(transactionPin).trim() !== '') {
        const cleanPin = String(transactionPin).trim();
        if (!/^\d{4}$/.test(cleanPin)) {
          res.status(400).json({
            success: false,
            message: 'Transaction PIN must be exactly 4 digits (0-9).',
          });
          return;
        }
        user.transactionPinHash = await bcrypt.hash(cleanPin, 10);
      }

      if (dailySpendingLimitBDT !== undefined) {
        const limitNum = Number(dailySpendingLimitBDT);
        if (!Number.isFinite(limitNum) || limitNum < 0) {
          res.status(400).json({
            success: false,
            message: 'Daily spending limit must be 0 (Unlimited) or a positive BDT amount.',
          });
          return;
        }
        user.dailySpendingLimitBDT = Math.round(limitNum);
      }

      await user.save();
      res.json({
        success: true,
        message: 'Wallet PIN & daily spending limit updated successfully.',
        user: formatAuthUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

function sanitizePublicSettings<T extends { telegramConfig?: unknown }>(raw: T) {
  if (!raw || typeof raw !== 'object') return raw;
  const rest = { ...raw };
  delete rest.telegramConfig;
  return rest;
}

// ========================
// PUBLIC & ADMIN SETTINGS
// ========================
app.get(
  '/api/settings',
  requireDatabase,
  async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const settings = await getOrSeedSettings();
      res.json({ success: true, settings: sanitizePublicSettings(settings) });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/admin/settings',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const prev = await getOrSeedSettings();
      const {
        usdRate,
        agencyFeeType,
        commissionFee,
        flatCommissionBDT,
        vatPercent,
        resellerDefaultDiscountPercent,
        serviceBaseUSD,
        packageRatesBDT,
        comboPackages,
        serviceCatalog,
        agencyFbLink,
        paymentAccounts,
        activePaymentMethods,
        invoiceSettings,
        blacklist,
        contactLinks,
        guideVideos,
        disclaimerNotice,
        audienceConfig,
        requireUserLoginOtp,
        maintenanceMode,
      } = req.body ?? {};

      const update: Record<string, unknown> = { updatedAt: new Date() };
      let pricingChanged = false;

      if (usdRate !== undefined) {
        const val = Number(usdRate);
        if (!Number.isFinite(val) || val < 1) {
          res.status(400).json({ success: false, message: 'Invalid USD rate.' });
          return;
        }
        const rounded = roundTwo(val);
        if (rounded !== prev.usdRate) pricingChanged = true;
        update.usdRate = rounded;
      }

      if (agencyFeeType === 'percent' || agencyFeeType === 'flat') {
        if (agencyFeeType !== prev.agencyFeeType) pricingChanged = true;
        update.agencyFeeType = agencyFeeType;
      }

      if (commissionFee !== undefined) {
        const val = Number(commissionFee);
        if (!Number.isFinite(val) || val < 0 || val > 100) {
          res.status(400).json({ success: false, message: 'Commission fee must be 0-100%.' });
          return;
        }
        const rounded = roundTwo(val);
        if (rounded !== prev.commissionFee) pricingChanged = true;
        update.commissionFee = rounded;
      }

      if (flatCommissionBDT !== undefined) {
        const val = Number(flatCommissionBDT);
        if (!Number.isFinite(val) || val < 0) {
          res.status(400).json({ success: false, message: 'Flat fee must be >= 0 BDT.' });
          return;
        }
        const rounded = Math.round(val);
        if (rounded !== prev.flatCommissionBDT) pricingChanged = true;
        update.flatCommissionBDT = rounded;
      }

      if (vatPercent !== undefined) {
        const val = Number(vatPercent);
        if (!Number.isFinite(val) || val < 0 || val > 100) {
          res.status(400).json({ success: false, message: 'VAT percent must be 0-100%.' });
          return;
        }
        const rounded = roundTwo(val);
        if (rounded !== prev.vatPercent) pricingChanged = true;
        update.vatPercent = rounded;
      }

      if (resellerDefaultDiscountPercent !== undefined) {
        const val = Number(resellerDefaultDiscountPercent);
        if (Number.isFinite(val) && val >= 0 && val <= 80) {
          update.resellerDefaultDiscountPercent = roundTwo(val);
        }
      }
      if (serviceBaseUSD && typeof serviceBaseUSD === 'object') {
        update.serviceBaseUSD = serviceBaseUSD;
      }
      if (packageRatesBDT && typeof packageRatesBDT === 'object') {
        update.packageRatesBDT = {
          fbFollowersPer1kBDT: Math.max(
            1,
            Math.round(Number(packageRatesBDT.fbFollowersPer1kBDT) || 150)
          ),
          fbLikesPer1kBDT: Math.max(
            1,
            Math.round(Number(packageRatesBDT.fbLikesPer1kBDT) || 90)
          ),
          fbVideoViewsPer1kBDT: Math.max(
            1,
            Math.round(Number(packageRatesBDT.fbVideoViewsPer1kBDT) || 70)
          ),
          groupPromoPerPostBDT: Math.max(
            1,
            Math.round(Number(packageRatesBDT.groupPromoPerPostBDT) || 120)
          ),
          animationBaseBDT: Math.max(
            0,
            Math.round(Number(packageRatesBDT.animationBaseBDT) ?? 300)
          ),
          animationPerMinBDT: Math.max(
            1,
            Math.round(Number(packageRatesBDT.animationPerMinBDT) || 250)
          ),
        };
        pricingChanged = true;
      }
      if (Array.isArray(comboPackages)) {
        update.comboPackages = comboPackages;
      }
      if (Array.isArray(serviceCatalog)) {
        const validUnits = new Set(['per_1k', 'per_post', 'per_min', 'fixed_bdt', 'per_usd']);
        const validEng = new Set(['Followers', 'Likes/Reactions', 'Video Views']);
        update.serviceCatalog = serviceCatalog
          .filter(
            (item: unknown): item is Record<string, unknown> =>
              Boolean(item && typeof item === 'object')
          )
          .map((item, idx) => ({
            id: String(item.id || `svc-${Date.now()}-${idx}`).trim(),
            platform: String(item.platform || 'FB Followers').trim(),
            title: String(item.title || 'Untitled Service').trim(),
            badge: String(item.badge || '').trim(),
            description: String(item.description || '').trim(),
            priceBDT: Math.max(0, Math.round(Number(item.priceBDT) || 0)),
            unit: validUnits.has(String(item.unit)) ? String(item.unit) : 'per_1k',
            ...(validEng.has(String(item.engagementType))
              ? { engagementType: String(item.engagementType) }
              : {}),
            provider: item.provider === 'safollow' ? 'safollow' : 'manual',
            providerServiceId: String(item.providerServiceId || '').trim(),
            providerRateUSD: Math.max(0, Number(item.providerRateUSD) || 0),
            minQty: Math.max(1, Math.round(Number(item.minQty) || 100)),
            maxQty: Math.max(1, Math.round(Number(item.maxQty) || 1000000)),
            active: item.active !== false,
          }));
        pricingChanged = true;
      }
      if (typeof agencyFbLink === 'string' && agencyFbLink.trim()) {
        update.agencyFbLink = agencyFbLink.trim();
      }
      if (paymentAccounts && typeof paymentAccounts === 'object') {
        update.paymentAccounts = paymentAccounts;
      }
      if (activePaymentMethods && typeof activePaymentMethods === 'object') {
        update.activePaymentMethods = activePaymentMethods;
      }
      if (invoiceSettings && typeof invoiceSettings === 'object') {
        update.invoiceSettings = invoiceSettings;
      }
      if (blacklist && typeof blacklist === 'object') {
        update.blacklist = {
          keywords: Array.isArray(blacklist.keywords)
            ? blacklist.keywords.map((k: unknown) => String(k).trim()).filter(Boolean)
            : prev.blacklist?.keywords || [],
          urls: Array.isArray(blacklist.urls)
            ? blacklist.urls.map((u: unknown) => String(u).trim()).filter(Boolean)
            : prev.blacklist?.urls || [],
          actionMode: blacklist.actionMode === 'reject' ? 'reject' : 'flag',
        };
      }
      if (contactLinks && typeof contactLinks === 'object') {
        update.contactLinks = contactLinks;
      }
      if (guideVideos && typeof guideVideos === 'object') {
        update.guideVideos = {
          facebookBoost: String(guideVideos.facebookBoost || '').trim(),
          youtubeBoost: String(guideVideos.youtubeBoost || '').trim(),
          tiktokBoost: String(guideVideos.tiktokBoost || '').trim(),
          fbFollowers: String(guideVideos.fbFollowers || '').trim(),
          groupPromo: String(guideVideos.groupPromo || '').trim(),
          animationVideo: String(guideVideos.animationVideo || '').trim(),
        };
      }
      if (typeof disclaimerNotice === 'string' && disclaimerNotice.trim()) {
        update.disclaimerNotice = disclaimerNotice.trim();
      }
      if (audienceConfig && typeof audienceConfig === 'object') {
        const countries = Array.isArray(audienceConfig.countries)
          ? audienceConfig.countries.map((c: unknown) => String(c).trim()).filter(Boolean)
          : prev.audienceConfig?.countries || DEFAULT_SETTINGS_DATA.audienceConfig.countries;
        const niches = Array.isArray(audienceConfig.niches)
          ? audienceConfig.niches.map((n: unknown) => String(n).trim()).filter(Boolean)
          : prev.audienceConfig?.niches || DEFAULT_SETTINGS_DATA.audienceConfig.niches;
        update.audienceConfig = {
          countries: countries.length > 0 ? countries : DEFAULT_SETTINGS_DATA.audienceConfig.countries,
          niches: niches.length > 0 ? niches : DEFAULT_SETTINGS_DATA.audienceConfig.niches,
        };
      }
      if (typeof requireUserLoginOtp === 'boolean') {
        update.requireUserLoginOtp = requireUserLoginOtp;
      }
      if (maintenanceMode && typeof maintenanceMode === 'object') {
        update.maintenanceMode = {
          enabled: Boolean(maintenanceMode.enabled),
          messageEn:
            typeof maintenanceMode.messageEn === 'string' && maintenanceMode.messageEn.trim()
              ? maintenanceMode.messageEn.trim()
              : prev.maintenanceMode?.messageEn ||
                DEFAULT_SETTINGS_DATA.maintenanceMode.messageEn,
          messageBn:
            typeof maintenanceMode.messageBn === 'string' && maintenanceMode.messageBn.trim()
              ? maintenanceMode.messageBn.trim()
              : prev.maintenanceMode?.messageBn ||
                DEFAULT_SETTINGS_DATA.maintenanceMode.messageBn,
          estimatedReturn:
            typeof maintenanceMode.estimatedReturn === 'string'
              ? maintenanceMode.estimatedReturn.trim()
              : prev.maintenanceMode?.estimatedReturn || '15-30 minutes',
        };
      }

      const updated = await Settings.findOneAndUpdate(
        { key: 'global' },
        { $set: update },
        { new: true, runValidators: true }
      ).lean();

      if (pricingChanged && updated) {
        await Notification.create({
          targetRole: 'user',
          title: 'Exchange Rate & Pricing Updated',
          message: `AM Boost Service updated rates: ৳${updated.usdRate}/USD, ${
            updated.agencyFeeType === 'flat'
              ? `৳${updated.flatCommissionBDT} flat fee`
              : `${updated.commissionFee}% fee`
          }, ${updated.vatPercent}% VAT.`,
          type: 'rate',
        });
      }

      res.json({ success: true, settings: updated ? sanitizePublicSettings(updated) : updated });
    } catch (err) {
      next(err);
    }
  }
);

app.get(
  '/api/admin/alerts-config',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const doc = await getOrSeedSettings();
      const cfg = doc.telegramConfig || DEFAULT_SETTINGS_DATA.telegramConfig;
      const effectiveToken = cfg.botToken?.trim() || process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
      const effectiveChatId =
        cfg.adminChatId?.trim() || process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() || '';
      const effectiveWaPhone =
        cfg.whatsappAlertPhone?.trim() || process.env.WHATSAPP_ALERT_PHONE?.trim() || '';
      const effectiveWaKey =
        cfg.whatsappApiKey?.trim() || process.env.WHATSAPP_CALLMEBOT_API_KEY?.trim() || '';

      res.json({
        success: true,
        config: {
          enabled: cfg.enabled !== false,
          adminChatId: effectiveChatId,
          hasBotToken: Boolean(effectiveToken),
          botTokenPreview: effectiveToken
            ? `${effectiveToken.slice(0, 8)}...${effectiveToken.slice(-4)}`
            : '',
          whatsappAlertPhone: effectiveWaPhone,
          hasWhatsappApiKey: Boolean(effectiveWaKey),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/admin/alerts-config',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const prevDoc = await getOrSeedSettings();
      const prev = prevDoc.telegramConfig || DEFAULT_SETTINGS_DATA.telegramConfig;
      const {
        enabled,
        botToken,
        adminChatId,
        whatsappAlertPhone,
        whatsappApiKey,
      } = req.body ?? {};

      const nextCfg = {
        enabled: typeof enabled === 'boolean' ? enabled : prev.enabled !== false,
        botToken:
          typeof botToken === 'string' && botToken.trim() ? botToken.trim() : prev.botToken || '',
        adminChatId:
          typeof adminChatId === 'string' ? adminChatId.trim() : prev.adminChatId || '',
        whatsappAlertPhone:
          typeof whatsappAlertPhone === 'string'
            ? whatsappAlertPhone.trim()
            : prev.whatsappAlertPhone || '',
        whatsappApiKey:
          typeof whatsappApiKey === 'string' && whatsappApiKey.trim()
            ? whatsappApiKey.trim()
            : prev.whatsappApiKey || '',
      };

      await Settings.findOneAndUpdate(
        { key: 'global' },
        { $set: { telegramConfig: nextCfg, updatedAt: new Date() } },
        { new: true }
      );

      res.json({
        success: true,
        config: {
          enabled: nextCfg.enabled,
          adminChatId: nextCfg.adminChatId || process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() || '',
          hasBotToken: Boolean(nextCfg.botToken || process.env.TELEGRAM_BOT_TOKEN?.trim()),
          botTokenPreview: nextCfg.botToken
            ? `${nextCfg.botToken.slice(0, 8)}...${nextCfg.botToken.slice(-4)}`
            : '',
          whatsappAlertPhone: nextCfg.whatsappAlertPhone,
          hasWhatsappApiKey: Boolean(
            nextCfg.whatsappApiKey || process.env.WHATSAPP_CALLMEBOT_API_KEY?.trim()
          ),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/admin/alerts-config/test',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const result = await sendTelegramAdminAlert({
        event: 'TEST_ALERT',
        orderId: 'TEST-ALERT-01',
        clientName: req.user?.name || 'Admin',
        phone: process.env.ADMIN_PHONE || '+8801700000000',
        amountBDT: 500,
        amountUSD: 4,
        paymentMethod: 'bKash',
        trxId: 'TESTTRX123',
        platform: 'Facebook Boost',
        serviceType: 'Test Notification',
        status: 'Test OK',
      });

      if (!result.telegramSent && !result.whatsappSent) {
        res.status(400).json({
          success: false,
          message:
            result.error ||
            'Alert was not delivered. Save your Telegram Bot Token + Admin Chat ID (and send /start to your bot) first.',
        });
        return;
      }

      res.json({
        success: true,
        result,
        message: `Test alert sent (Telegram: ${result.telegramSent ? 'OK' : 'Skipped'}, WhatsApp: ${result.whatsappSent ? 'OK' : 'Skipped'}).`,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ========================
// NOTIFICATIONS (IN-APP BELL)
// ========================
app.get(
  '/api/notifications',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const uid = new mongoose.Types.ObjectId(req.user!.userId);
      const role: 'user' | 'admin' = req.user!.role === 'admin' ? 'admin' : 'user';

      const list = await Notification.find({
        $or: [
          { targetUserId: uid },
          { targetUserId: null, targetRole: { $in: ['all', role] } },
        ],
      })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean();

      const notifications = list.map((item) => ({
        ...item,
        isRead: (item.readBy || []).some((id) => String(id) === req.user!.userId),
      }));

      res.json({
        success: true,
        unreadCount: notifications.filter((n) => !n.isRead).length,
        notifications,
      });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/notifications/read-all',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const uid = new mongoose.Types.ObjectId(req.user!.userId);
      const role: 'user' | 'admin' = req.user!.role === 'admin' ? 'admin' : 'user';

      await Notification.updateMany(
        {
          $or: [
            { targetUserId: uid },
            { targetUserId: null, targetRole: { $in: ['all', role] } },
          ],
          readBy: { $ne: uid },
        },
        { $addToSet: { readBy: uid } }
      );

      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

// ========================
// USER WALLET ENDPOINTS
// ========================
app.get(
  '/api/wallet/transactions',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const [user, transactions] = await Promise.all([
        User.findById(req.user!.userId).select('walletBalanceBDT').lean(),
        WalletTransaction.find({ userId: req.user!.userId })
          .sort({ createdAt: -1 })
          .lean(),
      ]);

      res.json({
        success: true,
        walletBalanceBDT: user?.walletBalanceBDT ?? 0,
        transactions,
      });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/wallet/deposit',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { amountBDT, paymentMethod, senderNumber, trxId } = req.body ?? {};
      const amount = Math.round(Number(amountBDT));
      if (!Number.isFinite(amount) || amount < 50 || amount > 5000000) {
        res.status(400).json({
          success: false,
          message: 'Deposit amount must be between ৳50 and ৳5,000,000.',
        });
        return;
      }
      if (!['bKash', 'Nagad', 'Rocket', 'Binance Pay'].includes(paymentMethod)) {
        res.status(400).json({ success: false, message: 'Invalid payment method.' });
        return;
      }
      if (!senderNumber || String(senderNumber).trim().length < 4) {
        res.status(400).json({ success: false, message: 'Sender number is required.' });
        return;
      }
      if (!trxId || String(trxId).trim().length < 4) {
        res.status(400).json({ success: false, message: 'Transaction ID (TrxID) is required.' });
        return;
      }

      const normalizedTrxId = String(trxId).trim().toUpperCase();
      const [dupTx, dupOrder] = await Promise.all([
        WalletTransaction.exists({ trxId: normalizedTrxId, status: { $ne: 'Rejected' } }),
        Order.exists({ trxId: normalizedTrxId, status: { $ne: 'Rejected' } }),
      ]);
      if (dupTx || dupOrder) {
        res.status(409).json({
          success: false,
          message: `Duplicate TrxID (${normalizedTrxId}): This Transaction ID has already been submitted. Please check your TrxID.`,
        });
        return;
      }

      const tx = await WalletTransaction.create({
        txId: generateWalletTxId(),
        userId: req.user!.userId,
        type: 'deposit',
        amountBDT: amount,
        paymentMethod,
        senderNumber: String(senderNumber).trim(),
        trxId: normalizedTrxId,
        status: 'Pending',
        note: `Offline wallet deposit via ${paymentMethod}`,
      });

      await Notification.create({
        targetRole: 'admin',
        relatedUserId: req.user!.userId,
        title: 'New Wallet Deposit Request',
        message: `${req.user!.name} submitted ৳${amount.toLocaleString()} via ${paymentMethod} (${tx.trxId}).`,
        type: 'wallet',
      });

      void sendTelegramAdminAlert({
        event: 'WALLET_TOPUP',
        orderId: tx.txId,
        clientName: req.user!.name,
        phone: tx.senderNumber,
        amountBDT: tx.amountBDT,
        amountUSD: 0,
        paymentMethod: `Wallet Deposit (${paymentMethod})`,
        trxId: tx.trxId,
        platform: 'Wallet Top-up',
        serviceType: 'Offline Balance Request',
        status: 'Pending',
      });

      res.status(201).json({ success: true, transaction: tx });
    } catch (err) {
      next(err);
    }
  }
);

app.get(
  '/api/admin/wallet/deposits',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const deposits = await WalletTransaction.find({ type: 'deposit' })
        .populate('userId', 'name email phone walletBalanceBDT')
        .sort({ createdAt: -1 })
        .lean();
      res.json({ success: true, deposits });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/admin/wallet/deposits/:id',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id ?? '').trim();
      const { status } = req.body ?? {};
      if (status !== 'Approved' && status !== 'Rejected') {
        res.status(400).json({ success: false, message: 'Status must be Approved or Rejected.' });
        return;
      }

      const tx = await WalletTransaction.findById(id);
      if (!tx) {
        res.status(404).json({ success: false, message: 'Deposit transaction not found.' });
        return;
      }

      if (tx.status !== 'Pending') {
        res.status(400).json({
          success: false,
          message: `Deposit is already ${tx.status}.`,
        });
        return;
      }

      tx.status = status;
      await tx.save();

      if (status === 'Approved') {
        const creditedUser = await User.findByIdAndUpdate(
          tx.userId,
          { $inc: { walletBalanceBDT: tx.amountBDT } },
          { new: true }
        )
          .select('name email walletBalanceBDT')
          .lean();

        if (creditedUser?.email) {
          void sendBalanceAddedEmail({
            toEmail: creditedUser.email,
            recipientName: creditedUser.name,
            amountBDT: tx.amountBDT,
            newBalanceBDT: creditedUser.walletBalanceBDT ?? tx.amountBDT,
            txId: tx.txId,
            paymentMethod: tx.paymentMethod,
          });
        }
      }

      await Notification.create({
        targetUserId: tx.userId,
        targetRole: 'user',
        title: `Wallet Deposit ${status}`,
        message:
          status === 'Approved'
            ? `Your ৳${tx.amountBDT.toLocaleString()} deposit (${tx.txId}) has been credited to your AM Boost Wallet.`
            : `Your ৳${tx.amountBDT.toLocaleString()} deposit (${tx.txId}) was rejected. Contact support.`,
        type: 'wallet',
      });

      const populated = await WalletTransaction.findById(tx._id)
        .populate('userId', 'name email phone walletBalanceBDT')
        .lean();

      res.json({ success: true, transaction: populated });
    } catch (err) {
      next(err);
    }
  }
);

// ========================
// ORDER ENDPOINTS
// ========================
app.post(
  '/api/orders',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const {
        platform,
        serviceType,
        comboPackageId,
        catalogItemId,
        objective,
        postUrl,
        quantity,
        engagementType,
        animationSpec,
        boostDetails,
        targeting,
        budgetUSD,
        durationDays,
        startAt,
        dailyBudgetUSD,
        scheduleStatus,
        clientTag,
        adCopy,
        paymentMethod,
        senderNumber,
        trxId,
        transactionPin,
        promoCode,
        pageAccessGranted,
        disclaimerAccepted,
      } = req.body ?? {};

      if (!ALLOWED_PLATFORMS.includes(platform)) {
        res.status(400).json({
          success: false,
          message: `Platform must be one of: ${ALLOWED_PLATFORMS.join(', ')}`,
        });
        return;
      }

      if (!ALLOWED_OBJECTIVES.includes(objective)) {
        res.status(400).json({
          success: false,
          message: `Objective must be one of: ${ALLOWED_OBJECTIVES.join(', ')}`,
        });
        return;
      }

      const resolvedPostUrl =
        typeof postUrl === 'string' && postUrl.trim()
          ? postUrl.trim()
          : platform === 'Animation Video'
            ? 'https://am-boost-service.local/animation-order'
            : '';

      if (!resolvedPostUrl) {
        res.status(400).json({ success: false, message: 'Target post/video/profile URL is required.' });
        return;
      }

      try {
        const parsed = new URL(resolvedPostUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch {
        res.status(400).json({ success: false, message: 'Please provide a valid http/https URL.' });
        return;
      }

      if (!ALLOWED_PAYMENTS.includes(paymentMethod)) {
        res.status(400).json({
          success: false,
          message: `Payment method must be one of: ${ALLOWED_PAYMENTS.join(', ')}`,
        });
        return;
      }

      const isWalletPay = paymentMethod === 'Wallet';

      if (!isWalletPay) {
        if (!senderNumber || typeof senderNumber !== 'string' || senderNumber.trim().length < 4) {
          res.status(400).json({
            success: false,
            message: 'Sender phone number (or last 4 digits) is required.',
          });
          return;
        }
        if (!trxId || typeof trxId !== 'string' || trxId.trim().length < 4) {
          res.status(400).json({
            success: false,
            message: 'Valid Transaction ID (TrxID) is required.',
          });
          return;
        }
        const cleanOrderTrxId = trxId.trim().toUpperCase();
        const [dupOrder, dupDeposit] = await Promise.all([
          Order.exists({ trxId: cleanOrderTrxId, status: { $ne: 'Rejected' } }),
          WalletTransaction.exists({ trxId: cleanOrderTrxId, status: { $ne: 'Rejected' } }),
        ]);
        if (dupOrder || dupDeposit) {
          res.status(409).json({
            success: false,
            message: `Duplicate TrxID (${cleanOrderTrxId}): This Transaction ID has already been used for an order or wallet top-up.`,
          });
          return;
        }
      }

      if (disclaimerAccepted !== true) {
        res.status(400).json({
          success: false,
          message: 'You must agree to the AM Boost Service Terms & Disclaimer.',
        });
        return;
      }

      const settings = await getOrSeedSettings();

      // Check active payment methods (for non-wallet methods)
      if (!isWalletPay && settings.activePaymentMethods) {
        const enabledMap: Record<string, boolean> = {
          bKash: settings.activePaymentMethods.bkash,
          Nagad: settings.activePaymentMethods.nagad,
          Rocket: settings.activePaymentMethods.rocket,
          'Binance Pay': settings.activePaymentMethods.binance,
        };
        if (enabledMap[paymentMethod] === false) {
          res.status(400).json({
            success: false,
            message: `${paymentMethod} is currently disabled by Admin.`,
          });
          return;
        }
      }

      // Check Content Blacklist
      const matchedTerms = findBlacklistMatches(
        [
          resolvedPostUrl,
          String(serviceType || ''),
          String(animationSpec?.scriptNotes || ''),
          String(boostDetails?.offerText || ''),
          String(boostDetails?.interests || ''),
          String(boostDetails?.websiteUrl || ''),
          String(targeting?.audienceKeywords || ''),
          String(targeting?.area || ''),
        ],
        settings.blacklist
      );

      if (matchedTerms.length > 0 && settings.blacklist?.actionMode === 'reject') {
        res.status(400).json({
          success: false,
          message: `Order rejected by safety compliance filter (matched blocked term: ${matchedTerms.join(', ')}).`,
        });
        return;
      }

      // Resolve budget & duration (supports Combo Packages, Follower/View Packs & Animation Video)
      let resolvedBudgetUSD = Number(budgetUSD);
      let resolvedDays = Math.max(1, Math.min(365, Math.floor(Number(durationDays) || 1)));
      let resolvedServiceType =
        typeof serviceType === 'string' && serviceType.trim() ? serviceType.trim() : platform;

      const rates = settings.packageRatesBDT ?? {
        fbFollowersPer1kBDT: 150,
        fbLikesPer1kBDT: 90,
        fbVideoViewsPer1kBDT: 70,
        groupPromoPerPostBDT: 120,
        animationBaseBDT: 300,
        animationPerMinBDT: 250,
      };

      let fixedPackageBaseBDT: number | null = null;
      let resolvedQuantity: number | undefined;
      let resolvedEngagementType: EngagementType | undefined;
      let resolvedAnimationSpec:
        | {
            videoStyle: string;
            videoCategory: string;
            durationMinutes: number;
            scriptNotes: string;
            deliverableUrl: string;
          }
        | undefined;

      const matchedCatalogItem =
        typeof catalogItemId === 'string' && catalogItemId.trim()
          ? (settings.serviceCatalog || []).find(
              (c) => c.id === catalogItemId.trim() && c.active !== false
            )
          : undefined;

      if (platform === 'FB Followers') {
        const minAllowed = Math.max(10, Number(matchedCatalogItem?.minQty) || 100);
        const maxAllowed = Math.max(minAllowed, Number(matchedCatalogItem?.maxQty) || 10000000);
        const rawQty = Math.floor(Number(quantity) || 0);
        if (rawQty < minAllowed || rawQty > maxAllowed) {
          res.status(400).json({
            success: false,
            message: `Quantity must be between ${minAllowed.toLocaleString()} and ${maxAllowed.toLocaleString()} for this service.`,
          });
          return;
        }
        const qty = rawQty;
        const engType: EngagementType =
          matchedCatalogItem?.engagementType &&
          ALLOWED_ENGAGEMENT_TYPES.includes(matchedCatalogItem.engagementType)
            ? matchedCatalogItem.engagementType
            : ALLOWED_ENGAGEMENT_TYPES.includes(engagementType)
              ? engagementType
              : 'Followers';
        const fallbackPer1k =
          engType === 'Likes/Reactions'
            ? rates.fbLikesPer1kBDT
            : engType === 'Video Views'
              ? rates.fbVideoViewsPer1kBDT
              : rates.fbFollowersPer1kBDT;
        if (matchedCatalogItem && matchedCatalogItem.unit === 'fixed_bdt') {
          fixedPackageBaseBDT = Math.max(10, Math.round(matchedCatalogItem.priceBDT));
        } else {
          const per1k = matchedCatalogItem ? Math.max(1, matchedCatalogItem.priceBDT) : fallbackPer1k;
          fixedPackageBaseBDT = Math.max(10, Math.round((qty / 1000) * per1k));
        }
        resolvedBudgetUSD = Math.max(1, roundTwo(fixedPackageBaseBDT / (settings.usdRate || 130)));
        resolvedQuantity = qty;
        resolvedEngagementType = engType;
        resolvedServiceType = matchedCatalogItem
          ? `${matchedCatalogItem.title} (${qty.toLocaleString()})`
          : `${qty.toLocaleString()} ${engType}`;
      } else if (platform === 'Group Promotion' && Number(quantity) > 0) {
        const postCount = Math.max(1, Math.min(500, Math.floor(Number(quantity))));
        if (matchedCatalogItem && matchedCatalogItem.unit === 'fixed_bdt') {
          fixedPackageBaseBDT = Math.max(10, Math.round(matchedCatalogItem.priceBDT));
        } else {
          const perPost = matchedCatalogItem
            ? Math.max(1, matchedCatalogItem.priceBDT)
            : rates.groupPromoPerPostBDT;
          fixedPackageBaseBDT = Math.max(10, Math.round(postCount * perPost));
        }
        resolvedBudgetUSD = Math.max(1, roundTwo(fixedPackageBaseBDT / (settings.usdRate || 130)));
        resolvedQuantity = postCount;
        resolvedServiceType = matchedCatalogItem
          ? `${matchedCatalogItem.title} (${postCount} Post)`
          : `${postCount} Paid Group Post(s)`;
      } else if (platform === 'Animation Video') {
        const durMin = Math.max(0.5, Math.min(30, Number(animationSpec?.durationMinutes) || 1));
        const style = String(animationSpec?.videoStyle || '2D Cartoon Animation').trim();
        const category = String(animationSpec?.videoCategory || 'Facebook Reels').trim();
        const script = String(animationSpec?.scriptNotes || '').trim();
        if (matchedCatalogItem && matchedCatalogItem.unit === 'fixed_bdt') {
          fixedPackageBaseBDT = Math.max(50, Math.round(matchedCatalogItem.priceBDT));
        } else {
          const perMin = matchedCatalogItem
            ? Math.max(1, matchedCatalogItem.priceBDT)
            : rates.animationPerMinBDT;
          fixedPackageBaseBDT = Math.max(50, Math.round(rates.animationBaseBDT + durMin * perMin));
        }
        resolvedBudgetUSD = Math.max(1, roundTwo(fixedPackageBaseBDT / (settings.usdRate || 130)));
        resolvedDays = Math.max(1, Math.ceil(durMin));
        resolvedServiceType = matchedCatalogItem
          ? `${matchedCatalogItem.title} (${category} · ${durMin}m)`
          : `${style} (${category} · ${durMin}m)`;
        resolvedAnimationSpec = {
          videoStyle: style,
          videoCategory: category,
          durationMinutes: durMin,
          scriptNotes: script,
          deliverableUrl: '',
        };
      } else if (platform === 'Combo Packages' && comboPackageId) {
        const combo = (settings.comboPackages || []).find(
          (c) => c.id === comboPackageId && c.active !== false
        );
        if (!combo) {
          res.status(400).json({
            success: false,
            message: 'Selected Combo Package is unavailable.',
          });
          return;
        }
        resolvedBudgetUSD = combo.baseUSD;
        resolvedDays = combo.durationDays;
        resolvedServiceType = combo.name;
      } else if (matchedCatalogItem) {
        resolvedServiceType = matchedCatalogItem.title;
        if (matchedCatalogItem.unit === 'fixed_bdt' && matchedCatalogItem.priceBDT > 0) {
          fixedPackageBaseBDT = Math.round(matchedCatalogItem.priceBDT);
          resolvedBudgetUSD = Math.max(1, roundTwo(fixedPackageBaseBDT / (settings.usdRate || 130)));
        }
      }

      if (!Number.isFinite(resolvedBudgetUSD) || resolvedBudgetUSD < 1 || resolvedBudgetUSD > 100000) {
        res.status(400).json({
          success: false,
          message: 'Budget (USD) must be between $1 and $100,000.',
        });
        return;
      }

      let appliedPromoCode: string | undefined;
      let discountPercent = 0;

      if (typeof promoCode === 'string' && promoCode.trim()) {
        const promo = await PromoCode.findOne({
          code: promoCode.trim().toUpperCase(),
        }).lean();

        if (!promo || !promo.isActive || new Date(promo.validUntil) < new Date()) {
          res.status(400).json({
            success: false,
            message: 'Promo code is invalid, inactive, or expired.',
          });
          return;
        }
        appliedPromoCode = promo.code;
        discountPercent = promo.discountPercent;
      }

      const currentUser = await User.findById(req.user!.userId)
        .select('isReseller role resellerDiscountPercent')
        .lean();
      const resellerPct =
        currentUser && (currentUser.isReseller || currentUser.role === 'reseller')
          ? currentUser.resellerDiscountPercent > 0
            ? currentUser.resellerDiscountPercent
            : settings.resellerDefaultDiscountPercent || 15
          : 0;

      const pricing =
        fixedPackageBaseBDT !== null
          ? computeFixedPackagePricing(fixedPackageBaseBDT, discountPercent, resellerPct)
          : computeOrderPricing(resolvedBudgetUSD, settings, discountPercent, resellerPct);

      const parsedStart = startAt ? new Date(startAt) : new Date();
      const validStart = Number.isNaN(parsedStart.getTime()) ? new Date() : parsedStart;
      const resolvedDailyUSD =
        Number(dailyBudgetUSD) > 0
          ? roundTwo(Number(dailyBudgetUSD))
          : roundTwo(resolvedBudgetUSD / resolvedDays);
      const resolvedDailyBDT = Math.max(1, Math.round(resolvedDailyUSD * settings.usdRate));
      const resolvedSchedStatus: ScheduleStatus =
        scheduleStatus === 'Paused' ? 'Paused' : 'Active';

      // Atomic wallet debit (enforcing Transaction PIN & Daily Spending Limit) if paying via Wallet
      let walletDebitTxId = '';
      if (isWalletPay) {
        const ownerSecurity = await User.findById(req.user!.userId)
          .select('transactionPinHash dailySpendingLimitBDT')
          .lean();

        if (ownerSecurity?.transactionPinHash) {
          const cleanPin = String(transactionPin || '').trim();
          if (!/^\d{4}$/.test(cleanPin)) {
            res.status(400).json({
              success: false,
              message: 'Please enter your 4-digit Wallet Transaction PIN to confirm this order.',
            });
            return;
          }
          const pinOk = await bcrypt.compare(cleanPin, ownerSecurity.transactionPinHash);
          if (!pinOk) {
            res.status(403).json({
              success: false,
              message: 'Incorrect 4-digit Wallet Transaction PIN.',
            });
            return;
          }
        }

        const dailyLimit = ownerSecurity?.dailySpendingLimitBDT ?? 0;
        if (dailyLimit > 0) {
          const dayStart = new Date();
          dayStart.setHours(0, 0, 0, 0);
          const todayWalletOrders = await Order.find({
            userId: req.user!.userId,
            paymentMethod: 'Wallet',
            status: { $ne: 'Rejected' },
            createdAt: { $gte: dayStart },
          })
            .select('totalBDT')
            .lean();
          const spentToday = todayWalletOrders.reduce(
            (sum, item) => sum + (item.totalBDT || 0),
            0
          );
          if (spentToday + pricing.totalBDT > dailyLimit) {
            res.status(400).json({
              success: false,
              message: `Daily wallet spending limit exceeded (Limit: ৳${dailyLimit.toLocaleString()}, Used today: ৳${spentToday.toLocaleString()}). Increase your limit in Profile Settings if needed.`,
            });
            return;
          }
        }

        const debitedUser = await User.findOneAndUpdate(
          {
            _id: req.user!.userId,
            walletBalanceBDT: { $gte: pricing.totalBDT },
          },
          { $inc: { walletBalanceBDT: -pricing.totalBDT } },
          { new: true }
        );

        if (!debitedUser) {
          res.status(400).json({
            success: false,
            message: `Insufficient Wallet balance. Required: ৳${pricing.totalBDT.toLocaleString()}. Top up your wallet first.`,
          });
          return;
        }

        walletDebitTxId = generateWalletTxId();
        await WalletTransaction.create({
          txId: walletDebitTxId,
          userId: req.user!.userId,
          type: 'debit',
          amountBDT: pricing.totalBDT,
          paymentMethod: 'Wallet',
          senderNumber: 'WALLET',
          trxId: walletDebitTxId,
          status: 'Approved',
          note: `1-Click boost payment for ${platform} (${resolvedServiceType})`,
        });
      }

      const rawCountry = targeting?.country;
      const countries = Array.isArray(rawCountry)
        ? rawCountry.map((c: unknown) => String(c).trim()).filter(Boolean)
        : typeof rawCountry === 'string' && rawCountry.trim()
          ? rawCountry.split(',').map((c) => c.trim()).filter(Boolean)
          : ['Bangladesh'];

      const ageMin = Math.max(13, Math.min(65, Math.floor(Number(targeting?.ageMin) || 18)));
      const ageMax = Math.max(ageMin, Math.min(100, Math.floor(Number(targeting?.ageMax) || 65)));
      const gender: TargetGender = ALLOWED_GENDERS.includes(targeting?.gender)
        ? targeting.gender
        : 'All';

      const resolvedProvider =
        matchedCatalogItem?.provider === 'safollow' ? 'safollow' : 'manual';
      const resolvedProviderServiceId = String(
        matchedCatalogItem?.providerServiceId || ''
      ).trim();
      const estQtyForCost = resolvedQuantity || 1000;
      const catalogRateUSD = Number(matchedCatalogItem?.providerRateUSD) || 0;
      const estProviderCostUSD =
        resolvedProvider === 'safollow' && catalogRateUSD > 0
          ? roundTwo((estQtyForCost / 1000) * catalogRateUSD)
          : 0;
      const estProviderCostBDT =
        estProviderCostUSD > 0 ? Math.round(estProviderCostUSD * settings.usdRate) : 0;

      const complianceFlagged = matchedTerms.length > 0;
      // SAFollow orders NEVER auto-send on checkout; hold for Admin review ("Pending Approval")
      const initialStatus: OrderStatus = complianceFlagged
        ? 'Flagged for Review'
        : resolvedProvider === 'safollow' || platform === 'FB Followers'
          ? 'Pending Approval'
          : isWalletPay && pageAccessGranted
            ? 'Access Approved'
            : 'Pending Verification';

      const sanitizedBoostDetails =
        boostDetails && typeof boostDetails === 'object'
          ? {
              postUrl: String(boostDetails.postUrl || resolvedPostUrl).trim(),
              goal: String(boostDetails.goal || objective).trim(),
              ctaButton: String(boostDetails.ctaButton || 'No button').trim(),
              websiteUrl: String(boostDetails.websiteUrl || '').trim(),
              phoneNumber: String(boostDetails.phoneNumber || '').trim(),
              specialCategory: String(boostDetails.specialCategory || 'None').trim(),
              offerText: String(boostDetails.offerText || '').trim().slice(0, 2500),
              locations: Array.isArray(boostDetails.locations)
                ? boostDetails.locations.map((l: unknown) => String(l).trim()).filter(Boolean)
                : countries,
              ageMin: Math.max(13, Math.min(65, Math.floor(Number(boostDetails.ageMin) || ageMin))),
              ageMax: Math.max(13, Math.min(100, Math.floor(Number(boostDetails.ageMax) || ageMax))),
              gender: String(boostDetails.gender || gender).trim(),
              interests: String(
                boostDetails.interests || targeting?.audienceKeywords || ''
              ).trim(),
              placements: Array.isArray(boostDetails.placements) && boostDetails.placements.length > 0
                ? boostDetails.placements.map((p: unknown) => String(p).trim()).filter(Boolean)
                : ['Facebook', 'Instagram', 'Messenger'],
              dailyBudget: Math.max(0.5, roundTwo(Number(boostDetails.dailyBudget) || resolvedDailyUSD)),
              durationDays: resolvedDays,
              totalBudget: Math.max(1, roundTwo(Number(boostDetails.totalBudget) || resolvedBudgetUSD)),
            }
          : undefined;

      let createdOrder = null;
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidateId = generateOrderId();
        try {
          createdOrder = await Order.create({
            orderId: candidateId,
            userId: req.user!.userId,
            provider: resolvedProvider,
            providerServiceId: resolvedProviderServiceId,
            providerCostUSD: estProviderCostUSD,
            providerCostBDT: estProviderCostBDT,
            platform,
            serviceType: resolvedServiceType,
            ...(comboPackageId ? { comboPackageId } : {}),
            ...(resolvedQuantity ? { quantity: resolvedQuantity } : {}),
            ...(resolvedEngagementType ? { engagementType: resolvedEngagementType } : {}),
            ...(resolvedAnimationSpec ? { animationSpec: resolvedAnimationSpec } : {}),
            ...(sanitizedBoostDetails ? { boostDetails: sanitizedBoostDetails } : {}),
            objective,
            postUrl: resolvedPostUrl,
            targeting: {
              country: countries.length > 0 ? countries : ['Bangladesh'],
              area:
                typeof targeting?.area === 'string' && targeting.area.trim()
                  ? targeting.area.trim()
                  : 'All Cities / Nationwide',
              ageMin,
              ageMax,
              gender,
              audienceKeywords:
                typeof targeting?.audienceKeywords === 'string' &&
                targeting.audienceKeywords.trim()
                  ? targeting.audienceKeywords.trim()
                  : 'General Audience',
            },
            budgetUSD: roundTwo(resolvedBudgetUSD),
            baseBDT: pricing.baseBDT,
            feeBDT: pricing.feeBDT,
            vatBDT: pricing.vatBDT,
            ...(appliedPromoCode ? { promoCode: appliedPromoCode } : {}),
            discountPercent,
            discountBDT: pricing.discountBDT,
            resellerDiscountPercent: resellerPct,
            resellerDiscountBDT: pricing.resellerDiscountBDT,
            ...(typeof clientTag === 'string' && clientTag.trim()
              ? { clientTag: clientTag.trim() }
              : {}),
            ...(typeof adCopy === 'string' && adCopy.trim()
              ? { adCopy: adCopy.trim() }
              : {}),
            totalBDT: pricing.totalBDT,
            durationDays: resolvedDays,
            schedule: {
              startAt: validStart,
              dailyBudgetUSD: resolvedDailyUSD,
              dailyBudgetBDT: resolvedDailyBDT,
              scheduleStatus: resolvedSchedStatus,
            },
            paymentMethod,
            senderNumber: isWalletPay ? 'WALLET' : senderNumber.trim(),
            trxId: isWalletPay ? walletDebitTxId : trxId.trim().toUpperCase(),
            paymentVerified: isWalletPay,
            pageAccessGranted: Boolean(pageAccessGranted),
            disclaimerAccepted: true,
            complianceFlagged,
            complianceMatchedTerms: matchedTerms,
            status: initialStatus,
            metrics: computeDerivedMetrics(
              { reach: 0, impressions: 0, clicks: 0, spendUSD: 0 },
              settings.usdRate,
              'manual'
            ),
          });
          break;
        } catch (err: unknown) {
          const mongoErr = err as { code?: number };
          if (mongoErr?.code === 11000 && attempt < 4) {
            continue;
          }
          throw err;
        }
      }

      if (!createdOrder) {
        res.status(500).json({ success: false, message: 'Failed to generate Order ID.' });
        return;
      }

      await Notification.create({
        targetRole: 'admin',
        relatedUserId: req.user!.userId,
        title: complianceFlagged ? 'Flagged Boost Order Alert' : 'New Boost Order Submitted',
        message: `${createdOrder.orderId} (${createdOrder.platform}) · ৳${createdOrder.totalBDT.toLocaleString()} via ${createdOrder.paymentMethod}${
          complianceFlagged ? ` [Flagged: ${matchedTerms.join(', ')}]` : ''
        }`,
        type: 'order',
      });

      void sendTelegramAdminAlert({
        event: isWalletPay ? 'PAYMENT_VERIFIED' : 'NEW_ORDER',
        orderId: createdOrder.orderId,
        clientName: req.user!.name,
        phone: createdOrder.senderNumber,
        amountBDT: createdOrder.totalBDT,
        amountUSD: createdOrder.budgetUSD,
        paymentMethod: createdOrder.paymentMethod,
        trxId: createdOrder.trxId,
        platform: createdOrder.platform,
        serviceType: createdOrder.serviceType,
        postUrl: createdOrder.postUrl,
        status: createdOrder.status,
      });

      res.status(201).json({
        success: true,
        orderId: createdOrder.orderId,
        order: createdOrder,
      });
    } catch (err) {
      next(err);
    }
  }
);

app.get(
  '/api/orders/user',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const filter: Record<string, unknown> = { userId: req.user!.userId };
      if (
        typeof req.query.platform === 'string' &&
        ALLOWED_PLATFORMS.includes(req.query.platform as Platform)
      ) {
        filter.platform = req.query.platform;
      }

      const rawLimit = Number(req.query.limit);
      let query = Order.find(filter).sort({ createdAt: -1 });
      if (Number.isFinite(rawLimit) && rawLimit > 0) {
        query = query.limit(Math.min(100, Math.floor(rawLimit)));
      }
      const orders = await query.lean();
      res.json({ success: true, orders });
    } catch (err) {
      next(err);
    }
  }
);

// Admin: Approve & Send pending order to SAFollow API (returns providerOrderId & sets status -> "In progress")
app.post(
  '/api/admin/orders/:id/send-safollow',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawId = String(req.params.id ?? '').trim();
      const query = mongoose.isValidObjectId(rawId)
        ? { _id: rawId }
        : { orderId: rawId.toUpperCase() };

      const existing = await Order.findOne(query);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      if (existing.providerOrderId) {
        res.status(400).json({
          success: false,
          message: `Order already sent to SAFollow (#${existing.providerOrderId}).`,
        });
        return;
      }

      const settings = await getOrSeedSettings();
      const overrideServiceId = String(req.body?.serviceId ?? '').trim();
      const overrideQty = Number(req.body?.quantity);
      const serviceId = overrideServiceId || existing.providerServiceId || '';
      const qty =
        Number.isFinite(overrideQty) && overrideQty >= 1
          ? Math.floor(overrideQty)
          : Math.max(10, Number(existing.quantity) || 1000);

      if (!serviceId) {
        res.status(400).json({
          success: false,
          message: 'SAFollow Service ID is required before sending this order.',
        });
        return;
      }

      const remote = await safollowApi.addOrder(serviceId, existing.postUrl, qty);
      if (!remote?.order) {
        res.status(502).json({
          success: false,
          message: 'SAFollow did not return a valid order ID. Check SAFollow balance and link.',
        });
        return;
      }

      existing.provider = 'safollow';
      existing.providerServiceId = serviceId;
      existing.providerOrderId = String(remote.order);
      existing.paymentVerified = true;
      existing.status = 'In progress';
      if (!existing.quantity) existing.quantity = qty;

      // Immediately pull initial charge/start_count if available
      try {
        const statusRes = await safollowApi.getOrderStatus(existing.providerOrderId);
        if (statusRes.start_count !== undefined) existing.startCount = String(statusRes.start_count);
        if (statusRes.remains !== undefined) existing.remains = String(statusRes.remains);
        if (statusRes.charge !== undefined && Number(statusRes.charge) > 0) {
          existing.providerCostUSD = Number(statusRes.charge);
          existing.providerCostBDT = Math.round(Number(statusRes.charge) * settings.usdRate);
        }
      } catch {
        // Non-fatal if status API takes a moment to index the new order
      }

      await existing.save();

      await Notification.create({
        targetUserId: existing.userId,
        targetRole: 'user',
        title: `Order Approved & Running (${existing.orderId})`,
        message: `Your order #${existing.orderId} (${existing.serviceType}) has been approved by Admin and is now In progress.`,
        type: 'order',
      });

      const populated = await Order.findById(existing._id)
        .populate('userId', 'name email phone')
        .lean();

      res.json({
        success: true,
        providerOrderId: existing.providerOrderId,
        order: populated,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Admin: Bulk Sync all active SAFollow orders (batches of up to 100 IDs via action="status")
app.post(
  '/api/orders/sync-safollow',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const settings = await getOrSeedSettings();
      const activeOrders = await Order.find({
        providerOrderId: { $exists: true, $ne: '' },
        status: { $nin: ['Completed', 'Rejected', 'Canceled'] },
      }).sort({ createdAt: -1 });

      if (activeOrders.length === 0) {
        res.json({ success: true, syncedCount: 0, message: 'No active SAFollow orders to sync.' });
        return;
      }

      let syncedCount = 0;
      for (let i = 0; i < activeOrders.length; i += 100) {
        const batch = activeOrders.slice(i, i + 100);
        const ids = batch.map((o) => String(o.providerOrderId));
        const bulkRes = (await safollowApi.getMultipleStatuses(ids)) as Record<
          string,
          {
            charge?: string;
            start_count?: string;
            status?: string;
            remains?: string;
            error?: string;
          }
        >;

        for (const ord of batch) {
          const remote =
            bulkRes[String(ord.providerOrderId)] ||
            (batch.length === 1 && ('status' in bulkRes || 'remains' in bulkRes)
              ? (bulkRes as unknown as {
                  charge?: string;
                  start_count?: string;
                  status?: string;
                  remains?: string;
                })
              : null);
          if (!remote || remote.error) continue;

          if (remote.start_count !== undefined) ord.startCount = String(remote.start_count);
          if (remote.remains !== undefined) ord.remains = String(remote.remains);
          if (remote.charge !== undefined && Number(remote.charge) > 0) {
            ord.providerCostUSD = Number(remote.charge);
            ord.providerCostBDT = Math.round(Number(remote.charge) * settings.usdRate);
          }

          const mapped = mapSafollowRemoteStatus(String(remote.status || ''));
          const prevStatus = ord.status;
          if (mapped) {
            ord.status = mapped;
          }

          // Auto-refund user wallet if remote provider canceled/refunded a paid order
          if (
            ord.status === 'Canceled' &&
            !ord.refundedToWallet &&
            (ord.paymentMethod === 'Wallet' || ord.paymentVerified)
          ) {
            await User.findByIdAndUpdate(ord.userId, {
              $inc: { walletBalanceBDT: ord.totalBDT },
            });
            await WalletTransaction.create({
              txId: generateWalletTxId(),
              userId: ord.userId,
              type: 'refund',
              amountBDT: ord.totalBDT,
              paymentMethod: ord.paymentMethod,
              senderNumber: 'SYSTEM_REFUND',
              trxId: `RFD-${ord.orderId}`,
              status: 'Approved',
              note: `Refunded for Canceled Order #${ord.orderId}`,
            });
            ord.refundedToWallet = true;
          }

          await ord.save();
          syncedCount += 1;

          if (prevStatus !== 'Completed' && ord.status === 'Completed') {
            const owner = await User.findById(ord.userId).select('name email').lean();
            if (owner?.email) {
              void sendOrderCompletedEmail({
                toEmail: owner.email,
                recipientName: owner.name,
                orderId: ord.orderId,
                platform: ord.platform,
                serviceType: ord.serviceType,
                totalBDT: ord.totalBDT,
                postUrl: ord.postUrl,
              });
            }
          }
        }
      }

      const refreshedOrders = await Order.find()
        .populate('userId', 'name email phone')
        .sort({ createdAt: -1 })
        .lean();

      res.json({
        success: true,
        syncedCount,
        orders: refreshedOrders,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Strict User-Isolated Meta Marketing API Sync (queries ONLY Campaign IDs owned by req.user.userId)
app.post(
  '/api/orders/sync-meta',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { orderId } = req.body ?? {};
      const settings = await getOrSeedSettings();

      const filter: Record<string, unknown> = {
        userId: req.user!.userId,
      };
      if (typeof orderId === 'string' && orderId.trim()) {
        filter.orderId = orderId.trim().toUpperCase();
      }

      const userOrders = await Order.find(filter).sort({ createdAt: -1 });
      if (typeof orderId === 'string' && orderId.trim() && userOrders.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Order not found for your account.',
        });
        return;
      }

      let syncedCount = 0;
      let skippedCount = 0;
      const syncErrors: { orderId: string; reason: string }[] = [];

      for (const order of userOrders) {
        const metaObjectId = (order.metaCampaignId || order.metaAdSetId || '').trim();
        if (!metaObjectId) {
          skippedCount += 1;
          continue;
        }

        const result = await fetchMetaCampaignInsights(metaObjectId, settings.usdRate);
        if (result.ok) {
          order.metrics = result.metrics;
          order.performanceSeries = appendPerformancePoint(
            order.performanceSeries,
            result.metrics
          );
          await order.save();
          syncedCount += 1;
        } else {
          syncErrors.push({ orderId: order.orderId, reason: result.reason });
        }
      }

      const refreshedOrders = await Order.find({ userId: req.user!.userId })
        .sort({ createdAt: -1 })
        .lean();

      res.json({
        success: true,
        syncedCount,
        skippedCount,
        errors: syncErrors,
        orders: refreshedOrders,
      });
    } catch (err) {
      next(err);
    }
  }
);

app.get(
  '/api/orders',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const filter: Record<string, unknown> = {};
      if (
        typeof req.query.platform === 'string' &&
        ALLOWED_PLATFORMS.includes(req.query.platform as Platform)
      ) {
        filter.platform = req.query.platform;
      }
      if (
        typeof req.query.status === 'string' &&
        ALLOWED_STATUSES.includes(req.query.status as OrderStatus)
      ) {
        filter.status = req.query.status;
      }

      const orders = await Order.find(filter)
        .populate('userId', 'name email phone')
        .sort({ createdAt: -1 })
        .lean();

      res.json({ success: true, count: orders.length, orders });
    } catch (err) {
      next(err);
    }
  }
);

app.get(
  '/api/orders/:id',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawId = String(req.params.id ?? '').trim();
      const query = mongoose.isValidObjectId(rawId)
        ? { _id: rawId }
        : { orderId: rawId.toUpperCase() };

      const order = await Order.findOne(query).lean();
      if (!order) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      if (
        req.user!.role !== 'admin' &&
        String(order.userId) !== req.user!.userId
      ) {
        res.status(403).json({ success: false, message: 'Access denied.' });
        return;
      }

      res.json({ success: true, order });
    } catch (err) {
      next(err);
    }
  }
);

async function handleAdminOrderUpdate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const rawId = String(req.params.id ?? '').trim();
    const query = mongoose.isValidObjectId(rawId)
      ? { _id: rawId }
      : { orderId: rawId.toUpperCase() };

    const existing = await Order.findOne(query);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Order not found.' });
      return;
    }

    const wasVerified = existing.paymentVerified;
    const prevStatus = existing.status;
    const settings = await getOrSeedSettings();
    const {
      status,
      paymentVerified,
      pageAccessGranted,
      metaCampaignId,
      metaAdSetId,
      animationDeliverableUrl,
      metrics,
    } = req.body ?? {};

    if (typeof metaCampaignId === 'string') {
      existing.metaCampaignId = metaCampaignId.trim();
    }
    if (typeof metaAdSetId === 'string') {
      existing.metaAdSetId = metaAdSetId.trim();
    }
    let videoDeliveredJustNow = false;
    if (typeof animationDeliverableUrl === 'string' && animationDeliverableUrl.trim()) {
      existing.animationSpec = {
        videoStyle: existing.animationSpec?.videoStyle || 'Animation Video',
        videoCategory: existing.animationSpec?.videoCategory || 'Facebook Reels',
        durationMinutes: existing.animationSpec?.durationMinutes || 1,
        scriptNotes: existing.animationSpec?.scriptNotes || '',
        deliverableUrl: animationDeliverableUrl.trim(),
        deliveredAt: new Date(),
      };
      if (existing.status === 'Pending Verification' || existing.status === 'Access Approved') {
        existing.status = 'Completed';
        existing.paymentVerified = true;
      }
      videoDeliveredJustNow = true;
    }

    if (status !== undefined) {
      if (!ALLOWED_STATUSES.includes(status)) {
        res.status(400).json({
          success: false,
          message: `Status must be one of: ${ALLOWED_STATUSES.join(', ')}`,
        });
        return;
      }
      existing.status = status;
    }

    if (typeof paymentVerified === 'boolean') {
      existing.paymentVerified = paymentVerified;
    } else if (
      existing.status === 'Access Approved' ||
      existing.status === 'Active/Running' ||
      existing.status === 'Completed'
    ) {
      existing.paymentVerified = true;
    }

    if (typeof pageAccessGranted === 'boolean') {
      existing.pageAccessGranted = pageAccessGranted;
    } else if (existing.status === 'Access Approved' || existing.status === 'Active/Running') {
      existing.pageAccessGranted = true;
    }

    if (metrics && typeof metrics === 'object') {
      const spendUSD =
        metrics.spendUSD !== undefined
          ? Number(metrics.spendUSD) || 0
          : existing.metrics?.spendUSD || 0;
      existing.metrics = computeDerivedMetrics(
        {
          reach: Number(metrics.reach) || 0,
          impressions: Number(metrics.impressions) || 0,
          clicks: Number(metrics.clicks) || 0,
          spendUSD,
        },
        settings.usdRate,
        'manual'
      );
    } else if (existing.status === 'Active/Running' && existing.metrics.reach === 0) {
      const estReach = Math.round(existing.budgetUSD * 650);
      existing.metrics = computeDerivedMetrics(
        {
          reach: estReach,
          impressions: Math.round(estReach * 1.45),
          clicks: Math.round(estReach * 0.032),
          spendUSD: roundTwo(existing.budgetUSD * 0.45),
        },
        settings.usdRate,
        'manual'
      );
    } else if (existing.status === 'Completed' && existing.metrics.reach === 0) {
      const estReach = Math.round(existing.budgetUSD * 1400);
      existing.metrics = computeDerivedMetrics(
        {
          reach: estReach,
          impressions: Math.round(estReach * 1.55),
          clicks: Math.round(estReach * 0.055),
          spendUSD: existing.budgetUSD,
        },
        settings.usdRate,
        'manual'
      );
    }

    await existing.save();

    // Auto-refund to client wallet when Admin rejects or cancels a paid or wallet-funded order
    let autoRefundedJustNow = false;
    if (
      (existing.status === 'Rejected' || existing.status === 'Canceled') &&
      !existing.refundedToWallet &&
      (existing.paymentMethod === 'Wallet' || existing.paymentVerified)
    ) {
      await User.findByIdAndUpdate(existing.userId, {
        $inc: { walletBalanceBDT: existing.totalBDT },
      });
      await WalletTransaction.create({
        txId: generateWalletTxId(),
        userId: existing.userId,
        type: 'refund',
        amountBDT: existing.totalBDT,
        paymentMethod: existing.paymentMethod,
        senderNumber: 'SYSTEM_REFUND',
        trxId: `RFD-${existing.orderId}`,
        status: 'Approved',
        note: `Refunded for Order #${existing.orderId}`,
      });
      existing.refundedToWallet = true;
      await existing.save();
      autoRefundedJustNow = true;
    }

    if (metrics || existing.metrics.reach > 0) {
      existing.performanceSeries = appendPerformancePoint(
        existing.performanceSeries,
        existing.metrics
      );
      await existing.save();
    }

    if (!wasVerified && existing.paymentVerified) {
      void sendTelegramAdminAlert({
        event: 'PAYMENT_VERIFIED',
        orderId: existing.orderId,
        phone: existing.senderNumber,
        amountBDT: existing.totalBDT,
        amountUSD: existing.budgetUSD,
        paymentMethod: existing.paymentMethod,
        trxId: existing.trxId,
        platform: existing.platform,
        status: existing.status,
      });
    }

    if (autoRefundedJustNow) {
      await Notification.create({
        targetUserId: existing.userId,
        targetRole: 'user',
        title: `Order Refunded (${existing.orderId})`,
        message: `Order #${existing.orderId} was rejected/cancelled and ৳${existing.totalBDT.toLocaleString()} has been automatically refunded to your AM Boost Wallet.`,
        type: 'wallet',
      });
    } else if (videoDeliveredJustNow) {
      await Notification.create({
        targetUserId: existing.userId,
        targetRole: 'user',
        title: `Animation Video Ready (${existing.orderId})`,
        message: 'Your requested Reels / Animation video is ready to download inside Ads Manager.',
        type: 'order',
      });
    } else if (prevStatus !== existing.status || (!wasVerified && existing.paymentVerified)) {
      await Notification.create({
        targetUserId: existing.userId,
        targetRole: 'user',
        title: `Order ${existing.orderId} Updated`,
        message: `Status: ${existing.status}${
          existing.paymentVerified ? ' · Payment Verified (Invoice ready)' : ''
        }`,
        type: 'order',
      });
    }

    const populated = await Order.findById(existing._id)
      .populate('userId', 'name email phone')
      .lean();

    if (prevStatus !== 'Completed' && existing.status === 'Completed' && populated) {
      const ownerObj =
        typeof populated.userId === 'object' && populated.userId
          ? (populated.userId as { name?: string; email?: string })
          : null;
      if (ownerObj?.email) {
        void sendOrderCompletedEmail({
          toEmail: ownerObj.email,
          recipientName: ownerObj.name,
          orderId: existing.orderId,
          platform: existing.platform,
          serviceType: existing.serviceType,
          totalBDT: existing.totalBDT,
          postUrl: existing.postUrl,
        });
      }
    }

    res.json({ success: true, order: populated });
  } catch (err) {
    next(err);
  }
}

app.put(
  '/api/orders/:id',
  requireDatabase,
  requireAuth,
  requireAdmin,
  handleAdminOrderUpdate
);

app.put(
  '/api/orders/:id/status',
  requireDatabase,
  requireAuth,
  requireAdmin,
  handleAdminOrderUpdate
);

app.post(
  '/api/admin/orders/:id/upload-video',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawId = String(req.params.id ?? '').trim();
      const query = mongoose.isValidObjectId(rawId)
        ? { _id: rawId }
        : { orderId: rawId.toUpperCase() };

      const existing = await Order.findOne(query);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      const { fileName, base64Data } = req.body ?? {};
      if (!base64Data || typeof base64Data !== 'string') {
        res.status(400).json({ success: false, message: 'Video file data is required.' });
        return;
      }

      const rawBase64 = base64Data.includes(',')
        ? base64Data.split(',')[1]
        : base64Data;
      const buffer = Buffer.from(rawBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 25 * 1024 * 1024) {
        res.status(400).json({
          success: false,
          message: 'Video file must be non-empty and under 25 MB.',
        });
        return;
      }

      const extMatch = String(fileName || 'video.mp4').match(/\.(mp4|mov|webm|mkv)$/i);
      const ext = extMatch ? extMatch[0].toLowerCase() : '.mp4';
      const safeName = `${existing.orderId}-${Date.now()}${ext}`;
      const targetPath = path.join(UPLOADS_VIDEO_DIR, safeName);
      fs.writeFileSync(targetPath, buffer);

      const publicUrl = `/uploads/videos/${safeName}`;
      existing.animationSpec = {
        videoStyle: existing.animationSpec?.videoStyle || 'Animation Video',
        videoCategory: existing.animationSpec?.videoCategory || 'Facebook Reels',
        durationMinutes: existing.animationSpec?.durationMinutes || 1,
        scriptNotes: existing.animationSpec?.scriptNotes || '',
        deliverableUrl: publicUrl,
        deliveredAt: new Date(),
      };
      const prevAnimStatus = existing.status;
      existing.paymentVerified = true;
      existing.status = 'Completed';
      await existing.save();

      await Notification.create({
        targetUserId: existing.userId,
        targetRole: 'user',
        title: `Animation Video Ready (${existing.orderId})`,
        message: 'Your finished animation video has been uploaded and is ready to download.',
        type: 'order',
      });

      const populated = await Order.findById(existing._id)
        .populate('userId', 'name email phone')
        .lean();

      if (prevAnimStatus !== 'Completed' && populated) {
        const ownerObj =
          typeof populated.userId === 'object' && populated.userId
            ? (populated.userId as { name?: string; email?: string })
            : null;
        if (ownerObj?.email) {
          void sendOrderCompletedEmail({
            toEmail: ownerObj.email,
            recipientName: ownerObj.name,
            orderId: existing.orderId,
            platform: existing.platform,
            serviceType: existing.serviceType,
            totalBDT: existing.totalBDT,
            postUrl: existing.postUrl,
          });
        }
      }

      res.json({ success: true, order: populated, deliverableUrl: publicUrl });
    } catch (err) {
      next(err);
    }
  }
);

app.get(
  '/api/orders/:id/download-video',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawId = String(req.params.id ?? '').trim();
      const query = mongoose.isValidObjectId(rawId)
        ? { _id: rawId }
        : { orderId: rawId.toUpperCase() };

      const order = await Order.findOne(query).lean();
      const url = order?.animationSpec?.deliverableUrl;
      if (!order || !url) {
        res.status(404).json({ success: false, message: 'Video deliverable not found.' });
        return;
      }

      if (url.startsWith('/uploads/videos/')) {
        const filename = path.basename(url);
        const absPath = path.join(UPLOADS_VIDEO_DIR, filename);
        if (!fs.existsSync(absPath)) {
          res.status(404).json({ success: false, message: 'Uploaded video file missing.' });
          return;
        }
        res.download(absPath, `${order.orderId}-animation${path.extname(filename)}`);
        return;
      }

      res.redirect(url);
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/admin/orders/:id/sync-meta',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawId = String(req.params.id ?? '').trim();
      const query = mongoose.isValidObjectId(rawId)
        ? { _id: rawId }
        : { orderId: rawId.toUpperCase() };

      const order = await Order.findOne(query);
      if (!order) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      const metaObjectId = (order.metaCampaignId || order.metaAdSetId || '').trim();
      if (!metaObjectId) {
        res.status(400).json({
          success: false,
          message: 'Assign a Meta Campaign ID or Ad Set ID to this order first.',
        });
        return;
      }

      const settings = await getOrSeedSettings();
      const result = await fetchMetaCampaignInsights(metaObjectId, settings.usdRate);
      if (!result.ok) {
        res.status(502).json({ success: false, message: result.reason });
        return;
      }

      order.metrics = result.metrics;
      order.performanceSeries = appendPerformancePoint(
        order.performanceSeries,
        result.metrics
      );
      await order.save();

      const populated = await Order.findById(order._id)
        .populate('userId', 'name email phone')
        .lean();

      res.json({ success: true, order: populated });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/orders/:id/verify-payment',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawId = String(req.params.id ?? '').trim();
      const query = mongoose.isValidObjectId(rawId)
        ? { _id: rawId }
        : { orderId: rawId.toUpperCase() };

      const order = await Order.findOne(query);
      if (!order) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      if (req.user!.role !== 'admin' && String(order.userId) !== req.user!.userId) {
        res.status(403).json({ success: false, message: 'Access denied.' });
        return;
      }

      const { senderNumber, trxId } = req.body ?? {};
      if (typeof senderNumber === 'string' && senderNumber.trim().length >= 4) {
        order.senderNumber = senderNumber.trim();
      }
      if (typeof trxId === 'string' && trxId.trim().length >= 4) {
        order.trxId = trxId.trim().toUpperCase();
      }
      await order.save();

      void sendTelegramAdminAlert({
        event: 'PAYMENT_VERIFIED',
        orderId: order.orderId,
        phone: order.senderNumber,
        amountBDT: order.totalBDT,
        amountUSD: order.budgetUSD,
        paymentMethod: order.paymentMethod,
        trxId: order.trxId,
        platform: order.platform,
        status: order.status,
      });

      res.json({ success: true, order });
    } catch (err) {
      next(err);
    }
  }
);

// User or Admin updates Campaign Schedule (Start Date, Daily Budget, Active/Paused/Completed)
app.put(
  '/api/orders/:id/schedule',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawId = String(req.params.id ?? '').trim();
      const query = mongoose.isValidObjectId(rawId)
        ? { _id: rawId }
        : { orderId: rawId.toUpperCase() };

      const order = await Order.findOne(query);
      if (!order) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      if (req.user!.role !== 'admin' && String(order.userId) !== req.user!.userId) {
        res.status(403).json({ success: false, message: 'Access denied.' });
        return;
      }

      const settings = await getOrSeedSettings();
      const { startAt, dailyBudgetUSD, scheduleStatus, clientTag } = req.body ?? {};

      if (startAt) {
        const dt = new Date(startAt);
        if (!Number.isNaN(dt.getTime())) {
          order.schedule.startAt = dt;
        }
      }
      if (dailyBudgetUSD !== undefined) {
        const val = Number(dailyBudgetUSD);
        if (Number.isFinite(val) && val >= 0.5) {
          order.schedule.dailyBudgetUSD = roundTwo(val);
          order.schedule.dailyBudgetBDT = Math.max(1, Math.round(val * settings.usdRate));
        }
      }
      if (
        scheduleStatus === 'Active' ||
        scheduleStatus === 'Paused' ||
        scheduleStatus === 'Completed'
      ) {
        order.schedule.scheduleStatus = scheduleStatus;
      }
      if (typeof clientTag === 'string') {
        order.clientTag = clientTag.trim();
      }

      await order.save();
      res.json({ success: true, order });
    } catch (err) {
      next(err);
    }
  }
);

// AI Ad Copy Generator
app.post(
  '/api/ai/ad-copy',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { topicOrUrl, platform, objective, tone, language } = req.body ?? {};
      if (!topicOrUrl || typeof topicOrUrl !== 'string' || !topicOrUrl.trim()) {
        res.status(400).json({
          success: false,
          message: 'Please enter a post topic or URL to generate ad copy.',
        });
        return;
      }

      const generated = await generateAiAdCopy({
        topicOrUrl: topicOrUrl.trim(),
        platform: String(platform || 'Facebook Boost'),
        objective: String(objective || 'Messages (Inbox/WhatsApp)'),
        tone: typeof tone === 'string' ? tone : 'Engaging',
        language: typeof language === 'string' ? language : 'English',
      });

      res.json({ success: true, adCopy: generated });
    } catch (err) {
      next(err);
    }
  }
);

// ========================
// PROMO CODES & BROADCAST
// ========================
app.post(
  '/api/promos/validate',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { code, budgetUSD } = req.body ?? {};
      if (!code || typeof code !== 'string' || !code.trim()) {
        res.status(400).json({ success: false, message: 'Enter a promo code.' });
        return;
      }

      const promo = await PromoCode.findOne({
        code: code.trim().toUpperCase(),
      }).lean();

      if (!promo) {
        res.status(404).json({ success: false, message: 'Promo code not found.' });
        return;
      }
      if (!promo.isActive) {
        res.status(400).json({ success: false, message: 'Promo code is inactive.' });
        return;
      }
      if (new Date(promo.validUntil) < new Date()) {
        res.status(400).json({ success: false, message: 'Promo code has expired.' });
        return;
      }

      const settings = await getOrSeedSettings();
      const numericBudget = Math.max(1, Number(budgetUSD) || 1);
      const pricing = computeOrderPricing(numericBudget, settings, promo.discountPercent);

      res.json({
        success: true,
        promo: {
          code: promo.code,
          discountPercent: promo.discountPercent,
          validUntil: promo.validUntil,
        },
        pricing,
      });
    } catch (err) {
      next(err);
    }
  }
);

app.get(
  '/api/admin/promos',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const promos = await PromoCode.find().sort({ createdAt: -1 }).lean();
      res.json({ success: true, promos });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/admin/promos',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { code, discountPercent, validUntil, isActive } = req.body ?? {};
      if (!code || typeof code !== 'string' || code.trim().length < 2) {
        res.status(400).json({ success: false, message: 'Promo code (min 2 chars) is required.' });
        return;
      }
      const pct = Number(discountPercent);
      if (!Number.isFinite(pct) || pct < 1 || pct > 90) {
        res.status(400).json({ success: false, message: 'Discount must be between 1% and 90%.' });
        return;
      }
      const expiry = new Date(validUntil);
      if (Number.isNaN(expiry.getTime())) {
        res.status(400).json({ success: false, message: 'Valid expiration date is required.' });
        return;
      }

      const promo = await PromoCode.findOneAndUpdate(
        { code: code.trim().toUpperCase() },
        {
          $set: {
            code: code.trim().toUpperCase(),
            discountPercent: Math.round(pct),
            validUntil: expiry,
            isActive: isActive !== false,
          },
        },
        { upsert: true, new: true, runValidators: true }
      ).lean();

      res.status(201).json({ success: true, promo });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/admin/promos/:id',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id ?? '').trim();
      const { code, isActive, discountPercent, validUntil } = req.body ?? {};
      const update: Record<string, unknown> = {};
      if (typeof code === 'string' && code.trim().length >= 2) {
        update.code = code.trim().toUpperCase();
      }
      if (typeof isActive === 'boolean') update.isActive = isActive;
      if (discountPercent !== undefined) update.discountPercent = Number(discountPercent);
      if (validUntil) update.validUntil = new Date(validUntil);

      const promo = await PromoCode.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
      if (!promo) {
        res.status(404).json({ success: false, message: 'Promo code not found.' });
        return;
      }
      res.json({ success: true, promo });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/admin/promos/:id/broadcast',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id ?? '').trim();
      const promo = await PromoCode.findById(id).lean();
      if (!promo) {
        res.status(404).json({ success: false, message: 'Promo code not found.' });
        return;
      }

      const userCount = await User.countDocuments({ role: 'user', isBanned: false });
      const expiryLabel = new Date(promo.validUntil).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });

      const notification = await Notification.create({
        targetRole: 'user',
        title: `Promo Alert: ${promo.code} (${promo.discountPercent}% OFF)`,
        message: `Use code ${promo.code} at checkout for ${promo.discountPercent}% off your next AM Boost Service campaign! Valid until ${expiryLabel}.`,
        type: 'promo',
      });

      res.json({
        success: true,
        recipientCount: userCount,
        notification,
      });
    } catch (err) {
      next(err);
    }
  }
);

app.delete(
  '/api/admin/promos/:id',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id ?? '').trim();
      const deleted = await PromoCode.findByIdAndDelete(id).lean();
      if (!deleted) {
        res.status(404).json({ success: false, message: 'Promo code not found.' });
        return;
      }
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

// ========================
// ADMIN USER MANAGEMENT
// ========================
app.get(
  '/api/admin/users',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const [users, orderStats] = await Promise.all([
        User.find().select('-password').sort({ createdAt: -1 }).lean(),
        Order.aggregate([
          {
            $group: {
              _id: '$userId',
              orderCount: { $sum: 1 },
              totalSpentBDT: { $sum: '$totalBDT' },
            },
          },
        ]),
      ]);

      const statsMap = new Map(
        orderStats.map((s) => [
          String(s._id),
          { orderCount: s.orderCount, totalSpentBDT: s.totalSpentBDT },
        ])
      );

      const enriched = users.map((u) => {
        const st = statsMap.get(String(u._id)) ?? { orderCount: 0, totalSpentBDT: 0 };
        return { ...u, ...st };
      });

      res.json({ success: true, users: enriched });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/admin/users/:id/ban',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const targetId = String(req.params.id ?? '').trim();
      if (targetId === req.user!.userId) {
        res.status(400).json({ success: false, message: 'Cannot ban your own admin account.' });
        return;
      }

      const target = await User.findById(targetId);
      if (!target) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      const nextBanned =
        typeof req.body?.isBanned === 'boolean' ? req.body.isBanned : !target.isBanned;
      target.isBanned = nextBanned;
      await target.save();

      res.json({
        success: true,
        user: {
          _id: target._id,
          name: target.name,
          email: target.email,
          phone: target.phone,
          role: target.role,
          isBanned: target.isBanned,
          walletBalanceBDT: target.walletBalanceBDT,
          createdAt: target.createdAt,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/admin/users/:id/reseller',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const targetId = String(req.params.id ?? '').trim();
      const target = await User.findById(targetId);
      if (!target) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }
      if (target.role === 'admin') {
        res.status(400).json({ success: false, message: 'Admin role cannot be changed here.' });
        return;
      }

      const nextReseller =
        typeof req.body?.isReseller === 'boolean'
          ? req.body.isReseller
          : !target.isReseller;
      target.isReseller = nextReseller;
      target.role = nextReseller ? 'reseller' : 'user';
      if (req.body?.resellerDiscountPercent !== undefined) {
        const pct = Number(req.body.resellerDiscountPercent);
        if (Number.isFinite(pct) && pct >= 0 && pct <= 80) {
          target.resellerDiscountPercent = roundTwo(pct);
        }
      }
      await target.save();

      res.json({
        success: true,
        user: {
          _id: target._id,
          name: target.name,
          email: target.email,
          phone: target.phone,
          role: target.role,
          isReseller: target.isReseller,
          resellerDiscountPercent: target.resellerDiscountPercent,
          isBanned: target.isBanned,
          twoFactorEnabled: target.twoFactorEnabled,
          emailVerified: target.emailVerified,
          walletBalanceBDT: target.walletBalanceBDT,
          createdAt: target.createdAt,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/admin/users',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { name, email, phone, password, walletBalanceBDT, twoFactorEnabled } = req.body ?? {};
      if (!name || typeof name !== 'string' || name.trim().length < 2) {
        res.status(400).json({ success: false, message: 'Full name (min 2 chars) is required.' });
        return;
      }
      if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ success: false, message: 'Valid email address is required.' });
        return;
      }
      if (!phone || typeof phone !== 'string' || phone.trim().length < 6) {
        res.status(400).json({ success: false, message: 'Valid phone number is required.' });
        return;
      }
      if (!password || typeof password !== 'string' || password.length < 6) {
        res.status(400).json({ success: false, message: 'Password (min 6 chars) is required.' });
        return;
      }

      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = phone.trim();

      if (await User.findOne({ email: cleanEmail }).lean()) {
        res.status(409).json({ success: false, message: 'This email is already registered.' });
        return;
      }
      if (await User.findOne({ phone: cleanPhone }).lean()) {
        res.status(409).json({ success: false, message: 'This phone number is already registered.' });
        return;
      }

      const initialWallet = Math.max(0, Math.round(Number(walletBalanceBDT) || 0));
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await User.create({
        name: name.trim(),
        email: cleanEmail,
        phone: cleanPhone,
        password: hashedPassword,
        role: 'user',
        walletBalanceBDT: initialWallet,
        emailVerified: true,
        twoFactorEnabled: typeof twoFactorEnabled === 'boolean' ? twoFactorEnabled : true,
      });

      if (initialWallet > 0) {
        const txId = generateWalletTxId();
        await WalletTransaction.create({
          txId,
          userId: user._id,
          type: 'deposit',
          amountBDT: initialWallet,
          paymentMethod: 'Admin Credit',
          senderNumber: 'ADMIN',
          trxId: txId,
          status: 'Approved',
          note: 'Initial balance credited by AM Boost Admin on account creation',
        });
      }

      res.status(201).json({
        success: true,
        user: {
          ...formatAuthUser(user),
          isBanned: user.isBanned,
          orderCount: 0,
          totalSpentBDT: 0,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/admin/users/:id/wallet',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const targetId = String(req.params.id ?? '').trim();
      const { action, amountBDT, note, paymentMethod } = req.body ?? {};

      const amt = Math.round(Number(amountBDT));
      if (!Number.isFinite(amt) || amt < 1) {
        res.status(400).json({ success: false, message: 'Amount must be at least ৳1.' });
        return;
      }
      if (action !== 'add' && action !== 'deduct') {
        res.status(400).json({ success: false, message: 'Action must be "add" or "deduct".' });
        return;
      }

      const target = await User.findById(targetId);
      if (!target) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      if (action === 'deduct' && (target.walletBalanceBDT || 0) < amt) {
        res.status(400).json({
          success: false,
          message: `Cannot deduct ৳${amt.toLocaleString()} — user wallet only has ৳${(target.walletBalanceBDT || 0).toLocaleString()}.`,
        });
        return;
      }

      const delta = action === 'add' ? amt : -amt;
      target.walletBalanceBDT = Math.max(0, (target.walletBalanceBDT || 0) + delta);
      await target.save();

      const txId = generateWalletTxId();
      const methodLabel =
        typeof paymentMethod === 'string' && paymentMethod.trim()
          ? paymentMethod.trim()
          : action === 'add'
            ? 'bKash / Admin Credit'
            : 'Admin Adjustment';
      const txNote =
        typeof note === 'string' && note.trim()
          ? note.trim()
          : action === 'add'
            ? `Added ৳${amt.toLocaleString()} to wallet by AM Boost Admin`
            : `Deducted ৳${amt.toLocaleString()} from wallet by AM Boost Admin`;

      const transaction = await WalletTransaction.create({
        txId,
        userId: target._id,
        type: action === 'add' ? 'deposit' : 'debit',
        amountBDT: amt,
        paymentMethod: methodLabel,
        senderNumber: 'ADMIN',
        trxId: txId,
        status: 'Approved',
        note: txNote,
      });

      await Notification.create({
        targetUserId: target._id,
        targetRole: 'user',
        title: action === 'add' ? 'Wallet Balance Added by Admin' : 'Wallet Balance Updated',
        message:
          action === 'add'
            ? `৳${amt.toLocaleString()} has been added to your wallet (${txNote}). New balance: ৳${target.walletBalanceBDT.toLocaleString()}.`
            : `৳${amt.toLocaleString()} was deducted from your wallet (${txNote}). New balance: ৳${target.walletBalanceBDT.toLocaleString()}.`,
        type: 'wallet',
      });

      res.json({
        success: true,
        user: {
          _id: target._id,
          name: target.name,
          email: target.email,
          phone: target.phone,
          role: target.role,
          isReseller: target.isReseller,
          resellerDiscountPercent: target.resellerDiscountPercent,
          isBanned: target.isBanned,
          twoFactorEnabled: target.twoFactorEnabled,
          emailVerified: target.emailVerified,
          walletBalanceBDT: target.walletBalanceBDT,
          createdAt: target.createdAt,
        },
        transaction,
      });
    } catch (err) {
      next(err);
    }
  }
);

app.put(
  '/api/admin/users/:id/manage',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const targetId = String(req.params.id ?? '').trim();
      const target = await User.findById(targetId);
      if (!target) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      const { name, phone, twoFactorEnabled, emailVerified } = req.body ?? {};

      if (typeof name === 'string' && name.trim().length >= 2) {
        target.name = name.trim();
      }
      if (typeof phone === 'string' && phone.trim().length >= 6 && phone.trim() !== target.phone) {
        const phoneTaken = await User.findOne({
          phone: phone.trim(),
          _id: { $ne: target._id },
        }).lean();
        if (phoneTaken) {
          res.status(409).json({ success: false, message: 'Phone number already in use by another user.' });
          return;
        }
        target.phone = phone.trim();
      }
      if (typeof twoFactorEnabled === 'boolean') {
        target.twoFactorEnabled = twoFactorEnabled;
      }
      if (typeof emailVerified === 'boolean') {
        target.emailVerified = emailVerified;
      }

      await target.save();

      res.json({
        success: true,
        user: {
          _id: target._id,
          name: target.name,
          email: target.email,
          phone: target.phone,
          role: target.role,
          isReseller: target.isReseller,
          resellerDiscountPercent: target.resellerDiscountPercent,
          isBanned: target.isBanned,
          twoFactorEnabled: target.twoFactorEnabled,
          emailVerified: target.emailVerified,
          walletBalanceBDT: target.walletBalanceBDT,
          createdAt: target.createdAt,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// ========================
// LIVE SUPPORT CHAT
// ========================
app.get(
  '/api/messages',
  requireDatabase,
  requireAuth,
  requireAdmin,
  async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const threads = await Message.aggregate([
        { $sort: { timestamp: -1 } },
        {
          $group: {
            _id: '$userId',
            lastMessage: { $first: '$text' },
            lastSenderRole: { $first: '$senderRole' },
            updatedAt: { $first: '$timestamp' },
            count: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user',
          },
        },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            lastMessage: 1,
            lastSenderRole: 1,
            updatedAt: 1,
            count: 1,
            userName: '$user.name',
            userEmail: '$user.email',
            userPhone: '$user.phone',
          },
        },
        { $sort: { updatedAt: -1 } },
      ]);

      res.json({ success: true, threads });
    } catch (err) {
      next(err);
    }
  }
);

app.get(
  '/api/messages/:userId',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const targetUserId = String(req.params.userId ?? '').trim();
      if (req.user!.role !== 'admin' && req.user!.userId !== targetUserId) {
        res.status(403).json({ success: false, message: 'Access denied.' });
        return;
      }

      const messages = await Message.find({ userId: targetUserId })
        .sort({ timestamp: 1 })
        .lean();

      res.json({ success: true, messages });
    } catch (err) {
      next(err);
    }
  }
);

app.post(
  '/api/messages',
  requireDatabase,
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { userId, orderId, text } = req.body ?? {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ success: false, message: 'Message text is required.' });
        return;
      }

      const isAdmin = req.user!.role === 'admin';
      const targetUserId = isAdmin && userId ? String(userId) : req.user!.userId;

      const created = await Message.create({
        userId: targetUserId,
        orderId: typeof orderId === 'string' && orderId.trim() ? orderId.trim().toUpperCase() : undefined,
        senderRole: isAdmin ? 'admin' : 'user',
        senderName: isAdmin ? 'AM Boost Admin' : req.user!.name,
        text: text.trim(),
      });

      res.status(201).json({ success: true, message: created });
    } catch (err) {
      next(err);
    }
  }
);

app.use((_req, res: Response) => {
  res.status(404).json({ success: false, message: 'Endpoint not found.' });
});

app.use((err: Error, _req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
  console.error('[server error]', err.message);
  if (err.message.startsWith('CORS policy')) {
    res.status(403).json({ success: false, message: err.message });
    return;
  }
  res.status(500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

async function startServer(): Promise<void> {
  app.listen(PORT, () => {
    console.log(`AM Boost Service API listening on http://localhost:${PORT}`);
  });

  const connected = await connectDB();
  if (connected) {
    await getOrSeedSettings();
    await seedDefaultAdminIfMissing();
  }
}

startServer();
