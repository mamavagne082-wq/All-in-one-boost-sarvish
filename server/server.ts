import crypto from 'node:crypto';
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
import {
  CampaignObjective,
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
  'Combo Packages',
];

const ALLOWED_OBJECTIVES: readonly CampaignObjective[] = [
  'Messages (Inbox/WhatsApp)',
  'Post Engagement',
  'Reach/Impressions',
  'Video Views',
  'Lead/Job Offer Promotion',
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
  'Access Approved',
  'Active/Running',
  'Completed',
  'Rejected',
  'Flagged for Review',
];

const ALLOWED_GENDERS: readonly TargetGender[] = ['All', 'Men', 'Women'];

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(origin)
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

app.use(bodyParser.json({ limit: '1mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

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
  return settings;
}

async function seedDefaultAdminIfMissing(): Promise<void> {
  const existingAdmin = await User.findOne({ role: 'admin' }).lean();
  if (existingAdmin) return;

  const email = (process.env.ADMIN_EMAIL || 'admin@amboost.com').trim().toLowerCase();
  const phone = (process.env.ADMIN_PHONE || '+8801700000000').trim();
  const rawPassword = process.env.ADMIN_PASSWORD || 'Admin@1234';
  const hashedPassword = await bcrypt.hash(rawPassword, 10);

  await User.create({
    name: 'AM Boost Admin',
    email,
    phone,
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
// AUTHENTICATION ENDPOINTS
// ========================
app.post(
  '/api/auth/signup',
  requireDatabase,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { name, email, phone, password } = req.body ?? {};

      if (!name || typeof name !== 'string' || name.trim().length < 2) {
        res.status(400).json({ success: false, message: 'Full name (min 2 chars) is required.' });
        return;
      }
      if (!email || typeof email !== 'string' || !email.includes('@')) {
        res.status(400).json({ success: false, message: 'Valid email address is required.' });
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

      const duplicate = await User.findOne({
        $or: [{ email: cleanEmail }, { phone: cleanPhone }],
      }).lean();

      if (duplicate) {
        res.status(409).json({
          success: false,
          message: 'An account with this email or phone number already exists.',
        });
        return;
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await User.create({
        name: name.trim(),
        email: cleanEmail,
        phone: cleanPhone,
        password: hashedPassword,
        role: 'user',
        walletBalanceBDT: 0,
      });

      const token = signAuthToken({
        userId: String(user._id),
        role: user.role,
        name: user.name,
      });

      res.status(201).json({
        success: true,
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          walletBalanceBDT: user.walletBalanceBDT,
          createdAt: user.createdAt,
        },
      });
    } catch (err) {
      next(err);
    }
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

      const token = signAuthToken({
        userId: String(user._id),
        role: user.role,
        name: user.name,
      });

      res.json({
        success: true,
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isReseller: user.isReseller ?? false,
          resellerDiscountPercent: user.resellerDiscountPercent ?? 0,
          walletBalanceBDT: user.walletBalanceBDT ?? 0,
          createdAt: user.createdAt,
        },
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
      res.json({ success: true, user });
    } catch (err) {
      next(err);
    }
  }
);

// ========================
// PUBLIC & ADMIN SETTINGS
// ========================
app.get(
  '/api/settings',
  requireDatabase,
  async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const settings = await getOrSeedSettings();
      res.json({ success: true, settings });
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
        comboPackages,
        agencyFbLink,
        paymentAccounts,
        activePaymentMethods,
        invoiceSettings,
        blacklist,
        contactLinks,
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
      if (Array.isArray(comboPackages)) {
        update.comboPackages = comboPackages;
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

      res.json({ success: true, settings: updated });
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

      const tx = await WalletTransaction.create({
        txId: generateWalletTxId(),
        userId: req.user!.userId,
        type: 'deposit',
        amountBDT: amount,
        paymentMethod,
        senderNumber: String(senderNumber).trim(),
        trxId: String(trxId).trim().toUpperCase(),
        status: 'Pending',
        note: `Offline wallet deposit via ${paymentMethod}`,
      });

      await Notification.create({
        targetRole: 'admin',
        title: 'New Wallet Deposit Request',
        message: `${req.user!.name} submitted ৳${amount.toLocaleString()} via ${paymentMethod} (${tx.trxId}).`,
        type: 'wallet',
      });

      void sendTelegramAdminAlert({
        event: 'NEW_ORDER',
        orderId: tx.txId,
        phone: tx.senderNumber,
        amountBDT: tx.amountBDT,
        amountUSD: 0,
        paymentMethod: `Wallet Deposit (${paymentMethod})`,
        trxId: tx.trxId,
        platform: 'Wallet Top-up',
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
        await User.findByIdAndUpdate(tx.userId, {
          $inc: { walletBalanceBDT: tx.amountBDT },
        });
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
        objective,
        postUrl,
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

      if (!postUrl || typeof postUrl !== 'string') {
        res.status(400).json({ success: false, message: 'Target post/video URL is required.' });
        return;
      }

      try {
        const parsed = new URL(postUrl.trim());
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
          postUrl,
          String(serviceType || ''),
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

      // Resolve budget & duration (supports Combo Packages)
      let resolvedBudgetUSD = Number(budgetUSD);
      let resolvedDays = Math.max(1, Math.min(365, Math.floor(Number(durationDays) || 1)));
      let resolvedServiceType =
        typeof serviceType === 'string' && serviceType.trim() ? serviceType.trim() : platform;

      if (platform === 'Combo Packages' && comboPackageId) {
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

      const pricing = computeOrderPricing(
        resolvedBudgetUSD,
        settings,
        discountPercent,
        resellerPct
      );

      const parsedStart = startAt ? new Date(startAt) : new Date();
      const validStart = Number.isNaN(parsedStart.getTime()) ? new Date() : parsedStart;
      const resolvedDailyUSD =
        Number(dailyBudgetUSD) > 0
          ? roundTwo(Number(dailyBudgetUSD))
          : roundTwo(resolvedBudgetUSD / resolvedDays);
      const resolvedDailyBDT = Math.max(1, Math.round(resolvedDailyUSD * settings.usdRate));
      const resolvedSchedStatus: ScheduleStatus =
        scheduleStatus === 'Paused' ? 'Paused' : 'Active';

      // Atomic wallet debit if paying via Wallet
      let walletDebitTxId = '';
      if (isWalletPay) {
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

      const complianceFlagged = matchedTerms.length > 0;
      const initialStatus: OrderStatus = complianceFlagged
        ? 'Flagged for Review'
        : isWalletPay && pageAccessGranted
          ? 'Access Approved'
          : 'Pending Verification';

      let createdOrder = null;
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidateId = generateOrderId();
        try {
          createdOrder = await Order.create({
            orderId: candidateId,
            userId: req.user!.userId,
            platform,
            serviceType: resolvedServiceType,
            ...(comboPackageId ? { comboPackageId } : {}),
            objective,
            postUrl: postUrl.trim(),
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
        title: complianceFlagged ? 'Flagged Boost Order Alert' : 'New Boost Order Submitted',
        message: `${createdOrder.orderId} (${createdOrder.platform}) · ৳${createdOrder.totalBDT.toLocaleString()} via ${createdOrder.paymentMethod}${
          complianceFlagged ? ` [Flagged: ${matchedTerms.join(', ')}]` : ''
        }`,
        type: 'order',
      });

      void sendTelegramAdminAlert({
        event: isWalletPay ? 'PAYMENT_VERIFIED' : 'NEW_ORDER',
        orderId: createdOrder.orderId,
        phone: createdOrder.senderNumber,
        amountBDT: createdOrder.totalBDT,
        amountUSD: createdOrder.budgetUSD,
        paymentMethod: createdOrder.paymentMethod,
        trxId: createdOrder.trxId,
        platform: createdOrder.platform,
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
      const orders = await Order.find({ userId: req.user!.userId })
        .sort({ createdAt: -1 })
        .lean();
      res.json({ success: true, orders });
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
      metrics,
    } = req.body ?? {};

    if (typeof metaCampaignId === 'string') {
      existing.metaCampaignId = metaCampaignId.trim();
    }
    if (typeof metaAdSetId === 'string') {
      existing.metaAdSetId = metaAdSetId.trim();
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

    if (prevStatus !== existing.status || (!wasVerified && existing.paymentVerified)) {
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
