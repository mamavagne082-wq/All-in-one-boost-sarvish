'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  ClipboardList,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Globe,
  Hash,
  Layers,
  Link2,
  Loader2,
  LogIn,
  MessageSquare,
  Pause,
  Phone,
  Play,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Tag,
  Target,
  UserPlus,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { AiAdCopyGenerator } from '@/components/AiAdCopyGenerator';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { DisclaimerBanner } from '@/components/LegalDisclaimer';
import { InvoiceGenerator } from '@/components/InvoiceGenerator';
import { LiveReachCalculator } from '@/components/LiveReachCalculator';
import { PlatformIcon } from '@/components/PlatformIcon';
import {
  META_TARGETING_CATEGORIES,
  META_TARGETING_KEYWORDS,
  TargetingCategoryId,
} from '@/data/metaTargetingKeywords';
import {
  AgencySettings,
  AuthUser,
  BoostOrder,
  CampaignObjective,
  ChatMessage,
  DEFAULT_SETTINGS,
  EngagementType,
  OrderStatus,
  PaymentMethod,
  Platform,
  ScheduleStatus,
  ServiceCatalogItem,
  TargetGender,
  WalletTransactionItem,
  calculateDynamicBDT,
  calculateFixedPackageBDT,
  createOrder,
  fetchCurrentUser,
  fetchLatestUserOrder,
  fetchSettings,
  fetchUserMessages,
  fetchUserOrders,
  fetchWalletTransactions,
  getAnimationDownloadUrl,
  getStoredToken,
  sendSupportMessage,
  submitWalletDeposit,
  syncMyMetaInsights,
  syncSafollowOrderStatus,
  updateOrderSchedule,
  updateTwoFactorPreference,
  validatePromoCode,
  verifyOrderPayment,
} from '@/lib/api';

const PLATFORMS: { id: Platform; slug: string; label: string; labelBn: string; sub: string }[] = [
  { id: 'Facebook Boost', slug: 'facebook-boost', label: 'Facebook Ads Campaign & Boost', labelBn: 'ফেসবুক অ্যাডস ও বুস্ট', sub: 'Primary Ads & Posts' },
  { id: 'YouTube Boost', slug: 'youtube-boost', label: 'YouTube Boost', labelBn: 'ইউটিউব বুস্ট', sub: 'Videos & Shorts' },
  { id: 'TikTok Boost', slug: 'tiktok-boost', label: 'TikTok Boost', labelBn: 'টিকটক বুস্ট', sub: 'Spark & Viral Ads' },
  { id: 'FB Followers', slug: 'fb-followers', label: 'Followers / Likes / Views', labelBn: 'ফলোয়ার / লাইক / ভিউজ', sub: '1K – 20K+ Packages' },
  { id: 'Group Promotion', slug: 'group-promo', label: 'Group Promotion', labelBn: 'গ্রুপ প্রমোশন', sub: 'Paid Group Reach' },
  { id: 'Animation Video', slug: 'animation-video', label: 'Animation & Reels Video', labelBn: 'অ্যানিমেশন ও রিলস ভিডিও', sub: 'Custom Video Making' },
  { id: 'Combo Packages', slug: 'combo', label: 'Combo Packages', labelBn: 'কম্বো প্যাকেজ', sub: 'Multi-Service Bundles' },
];

const SLUG_TO_PLATFORM: Record<string, Platform> = {
  'facebook-boost': 'Facebook Boost',
  'youtube-boost': 'YouTube Boost',
  'tiktok-boost': 'TikTok Boost',
  'fb-followers': 'FB Followers',
  'facebook-followers': 'FB Followers',
  'group-promo': 'Group Promotion',
  'animation-video': 'Animation Video',
  combo: 'Combo Packages',
};

const FOLLOWER_PRESETS = [
  { label: '1K', value: 1000 },
  { label: '2K', value: 2000 },
  { label: '3K', value: 3000 },
  { label: '4K', value: 4000 },
  { label: '5K', value: 5000 },
  { label: '10K', value: 10000 },
  { label: '20K', value: 20000 },
];

const VIDEO_STYLES = [
  '2D Cartoon Animation',
  'Motion Graphics Reel',
  'Product Commercial Animation',
  'Whiteboard Explainer',
  'Job / Agency Promo Video',
];

const VIDEO_CATEGORIES = [
  'Facebook Reels',
  'E-Commerce Product Ad',
  'Job Offer / Recruitment Ad',
  'YouTube Shorts / Intro',
  'TikTok Viral Video',
];

const OBJECTIVES: CampaignObjective[] = [
  'Messages (Inbox/WhatsApp)',
  'Post Engagement',
  'Reach/Impressions',
  'Video Views',
  'Lead/Job Offer Promotion',
];

const PLATFORM_OBJECTIVE_OPTIONS: Record<
  'Facebook Boost' | 'YouTube Boost' | 'TikTok Boost' | 'Combo Packages',
  { value: CampaignObjective; en: string; bn: string }[]
> = {
  'Facebook Boost': [
    { value: 'Messages (Inbox/WhatsApp)', en: 'Messages (Inbox / WhatsApp)', bn: 'মেসেজ (ইনবক্স / হোয়াটসঅ্যাপ)' },
    { value: 'Post Engagement', en: 'Post Engagement (Likes, Comments, Shares)', bn: 'পোস্ট এনগেজমেন্ট (লাইক/কমেন্ট/শেয়ার)' },
    { value: 'Reach/Impressions', en: 'Reach / Brand Impressions', bn: 'রিচ / ইম্প্রেশন' },
    { value: 'Video Views', en: 'Video / Reels Views', bn: 'ভিডিও / রিলস ভিউজ' },
    { value: 'Lead/Job Offer Promotion', en: 'Leads / Job Offer Promotion', bn: 'লিড / জব অফার প্রমোশন' },
  ],
  'YouTube Boost': [
    { value: 'Video Views', en: 'YouTube Video Views & Watch Time', bn: 'ইউটিউব ভিডিও ভিউজ ও ওয়াচ-টাইম' },
    { value: 'Reach/Impressions', en: 'YouTube Discovery & Impressions', bn: 'ইউটিউব ডিসকভারি ও ইম্প্রেশন' },
    { value: 'Post Engagement', en: 'Likes, Comments & Subscribers Growth', bn: 'লাইক, কমেন্ট ও সাবস্ক্রাইবার বৃদ্ধি' },
  ],
  'TikTok Boost': [
    { value: 'Video Views', en: 'TikTok Viral Video Views (For You)', bn: 'টিকটক ভাইরাল ভিডিও ভিউজ (For You)' },
    { value: 'Post Engagement', en: 'Spark Ad Likes, Comments & Followers', bn: 'স্পার্ক অ্যাড লাইক, কমেন্ট ও ফলোয়ার' },
    { value: 'Reach/Impressions', en: 'Broad Profile & Reach Awareness', bn: 'প্রোফাইল ভিজিট ও রিচ বৃদ্ধি' },
    { value: 'Messages (Inbox/WhatsApp)', en: 'TikTok Shop / Inbox Inquiries', bn: 'টিকটক শপ / ইনবক্স অর্ডার' },
  ],
  'Combo Packages': OBJECTIVES.map((o) => ({ value: o, en: o, bn: o })),
};

const PLATFORM_FORMAT_PRESETS: Record<
  'Facebook Boost' | 'YouTube Boost' | 'TikTok Boost',
  string[]
> = {
  'Facebook Boost': [
    'Facebook Post Boost',
    'Facebook Video / Reels Ad',
    'Messenger Inbox Ad',
    'Job Offer / Lead Campaign',
  ],
  'YouTube Boost': [
    'YouTube Video Boost',
    'YouTube Shorts Boost',
    'YouTube Channel & Subscriber Promotion',
  ],
  'TikTok Boost': [
    'TikTok Spark Ad Boost',
    'TikTok Viral Video Promotion',
    'TikTok Profile & Shop Boost',
  ],
};

const COUNTRY_PRESETS = [
  'Bangladesh',
  'United Arab Emirates',
  'Saudi Arabia',
  'Malaysia',
  'United Kingdom',
  'United States',
  'India',
];

const FB_GOAL_OPTIONS: Array<{
  id: string;
  labelEn: string;
  labelBn: string;
  descEn: string;
  descBn: string;
  objective: CampaignObjective;
  defaultCta: string;
}> = [
  {
    id: 'Automatic (Let Facebook select)',
    labelEn: 'Automatic (Let Facebook select)',
    labelBn: 'অটোমেটিক (ফেসবুক নিজেই সেরা লক্ষ্য ঠিক করবে)',
    descEn: 'Meta picks the highest-performing result for your post.',
    descBn: 'ফেসবুক আপনার পোস্ট অনুযায়ী সবচেয়ে ভালো রেজাল্ট বেছে নেবে।',
    objective: 'Post Engagement',
    defaultCta: 'No button',
  },
  {
    id: 'Get more messages (Messenger / WhatsApp)',
    labelEn: 'Get more messages (Messenger / WhatsApp)',
    labelBn: 'বেশি মেসেজ (Messenger / WhatsApp ইনবক্স)',
    descEn: 'Show ads to people likely to start a chat with your page.',
    descBn: 'যারা ইনবক্স বা হোয়াটসঅ্যাপে মেসেজ দিতে আগ্রহী তাদের কাছে বিজ্ঞাপন দেখাবে।',
    objective: 'Messages (Inbox/WhatsApp)',
    defaultCta: 'Send message',
  },
  {
    id: 'Get more engagement (Likes, comments, shares)',
    labelEn: 'Get more engagement (Likes, comments, shares)',
    labelBn: 'বেশি এনগেজমেন্ট (লাইক, কমেন্ট ও শেয়ার)',
    descEn: 'Drive reactions, comments, and shares on your boosted post.',
    descBn: 'আপনার পোস্টে দ্রুত রিয়েকশন, কমেন্ট ও শেয়ার বাড়াতে সাহায্য করে।',
    objective: 'Post Engagement',
    defaultCta: 'No button',
  },
  {
    id: 'Get more website visitors',
    labelEn: 'Get more website visitors',
    labelBn: 'ওয়েবসাইট ভিজিটর বাড়ান',
    descEn: 'Send targeted traffic directly to your landing page or shop URL.',
    descBn: 'গ্রাহকদের সরাসরি আপনার ওয়েবসাইট বা ই-কমার্স লিংকে নিয়ে যাবে।',
    objective: 'Lead/Job Offer Promotion',
    defaultCta: 'Learn more',
  },
  {
    id: 'Get more page likes / followers',
    labelEn: 'Get more page likes / followers',
    labelBn: 'পেজ লাইক ও ফলোয়ার বাড়ান',
    descEn: 'Grow a loyal audience of followers for your Facebook Page.',
    descBn: 'আপনার ফেসবুক পেজের আসল ফলোয়ার ও লাইক বাড়ানোর ক্যাম্পেইন।',
    objective: 'Follower & Engagement Growth',
    defaultCta: 'No button',
  },
  {
    id: 'Get more video views',
    labelEn: 'Get more video views',
    labelBn: 'ভিডিও / রিলস ভিউ বাড়ান',
    descEn: 'Optimize delivery for ThruPlay and long-watch video viewers.',
    descBn: 'ভিডিও বা রিলস সম্পূর্ণ দেখা দর্শকদের কাছে বেশি প্রচার করবে।',
    objective: 'Video Views',
    defaultCta: 'No button',
  },
  {
    id: 'Get more calls',
    labelEn: 'Get more calls',
    labelBn: 'সরাসরি ফোন কল বাড়ান',
    descEn: 'Encourage customers to tap Call Now and phone your business.',
    descBn: 'গ্রাহকদের সরাসরি কল করতে উৎসাহিত করবে (Call Now বাটনসহ)।',
    objective: 'Lead/Job Offer Promotion',
    defaultCta: 'Call now',
  },
];

const FB_CTA_OPTIONS = [
  'No button',
  'Send message',
  'Send WhatsApp message',
  'Learn more',
  'Shop now',
  'Sign up',
  'Call now',
  'Book now',
];

const FB_SPECIAL_CATEGORIES = [
  'None',
  'Credit',
  'Employment',
  'Housing',
  'Social issues/elections/politics',
];

const FB_DURATION_PRESETS = [3, 5, 7, 14, 30];
const FB_PLACEMENTS = ['Facebook', 'Instagram', 'Messenger'];

const STATUS_STYLE: Record<OrderStatus, string> = {
  'Pending Verification': 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  'Pending Approval': 'border-yellow-500/40 bg-yellow-500/10 text-yellow-300',
  'Access Approved': 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
  'Active/Running': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  'In progress': 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  Partial: 'border-purple-500/40 bg-purple-500/10 text-purple-300',
  Completed: 'border-blue-500/40 bg-blue-500/10 text-blue-300',
  Canceled: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  Rejected: 'border-red-500/40 bg-red-500/10 text-red-300',
  'Flagged for Review': 'border-orange-500/40 bg-orange-500/10 text-orange-300',
};

function DashboardContent() {
  const { bi } = usePreferences();
  const router = useRouter();
  const searchParams = useSearchParams();
  const serviceParam = searchParams.get('service');
  const viewParam = searchParams.get('view');
  const activeView: 'create' | 'orders' | 'topup' | 'chat' =
    viewParam === 'orders'
      ? 'orders'
      : viewParam === 'topup'
        ? 'topup'
        : viewParam === 'chat'
          ? 'chat'
          : 'create';
  const hasFocusedService = Boolean(serviceParam && SLUG_TO_PLATFORM[serviceParam]);

  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [settings, setSettings] = useState<AgencySettings>(DEFAULT_SETTINGS);
  const [orders, setOrders] = useState<BoostOrder[]>([]);
  const [latestServiceOrder, setLatestServiceOrder] = useState<BoostOrder | null>(null);
  const [refreshingOrderId, setRefreshingOrderId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Wallet state
  const [walletBalanceBDT, setWalletBalanceBDT] = useState(0);
  const [walletTxs, setWalletTxs] = useState<WalletTransactionItem[]>([]);
  const [walletHistoryFilter, setWalletHistoryFilter] = useState<
    'all' | 'deposit' | 'debit' | 'refund'
  >('all');
  const [depositAmountBDT, setDepositAmountBDT] = useState('1500');
  const [depositMethod, setDepositMethod] =
    useState<Exclude<PaymentMethod, 'Wallet'>>('bKash');
  const [depositSender, setDepositSender] = useState('');
  const [depositTrxId, setDepositTrxId] = useState('');
  const [depositLoading, setDepositLoading] = useState(false);
  const [depositNotice, setDepositNotice] = useState<string | null>(null);

  // Campaign form state
  const [copiedLink, setCopiedLink] = useState(false);
  const [pageAccessGranted, setPageAccessGranted] = useState(false);
  const [platform, setPlatform] = useState<Platform>('Facebook Boost');
  const [selectedComboId, setSelectedComboId] = useState<string>(
    DEFAULT_SETTINGS.comboPackages[0].id
  );
  const [serviceType, setServiceType] = useState('Post / Ad Boost');
  const [objective, setObjective] = useState<CampaignObjective>('Messages (Inbox/WhatsApp)');
  const [postUrl, setPostUrl] = useState('');

  // Focused Follower/Likes/Views & Group Promo & Animation states
  const [engagementType, setEngagementType] = useState<EngagementType>('Followers');
  const [followerQuantity, setFollowerQuantity] = useState<string>('1000');
  const [groupPostCount, setGroupPostCount] = useState<string>('5');
  const [videoStyle, setVideoStyle] = useState<string>('2D Cartoon Animation');
  const [videoCategory, setVideoCategory] = useState<string>('Facebook Reels');
  const [videoDurationMin, setVideoDurationMin] = useState<string>('1');
  const [scriptNotes, setScriptNotes] = useState<string>('');
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('');
  const [followerMenuOpen, setFollowerMenuOpen] = useState(true);
  const [followerSearchQuery, setFollowerSearchQuery] = useState('');
  const [copiedPayKey, setCopiedPayKey] = useState<string | null>(null);
  const [followerQualityFilter, setFollowerQualityFilter] = useState<
    'all' | 'bd' | 'nondrop' | 'drop' | 'bot'
  >('all');
  const [lastSyncedServiceParam, setLastSyncedServiceParam] = useState<string | null>(null);

  if (serviceParam && SLUG_TO_PLATFORM[serviceParam] && serviceParam !== lastSyncedServiceParam) {
    const nextPlatform = SLUG_TO_PLATFORM[serviceParam];
    setLastSyncedServiceParam(serviceParam);
    setPlatform(nextPlatform);
    setSelectedCatalogId('');
    if (nextPlatform === 'YouTube Boost') {
      setObjective('Video Views');
      setServiceType('YouTube Video Boost');
    } else if (nextPlatform === 'TikTok Boost') {
      setObjective('Video Views');
      setServiceType('TikTok Spark Ad Boost');
    } else if (nextPlatform === 'Facebook Boost') {
      setObjective('Messages (Inbox/WhatsApp)');
      setServiceType('Facebook Post Boost');
    }
  }

  // Targeting & Facebook Boost Replica state
  const [fbGoal, setFbGoal] = useState<string>('Get more messages (Messenger / WhatsApp)');
  const [fbCtaButton, setFbCtaButton] = useState<string>('Send message');
  const [fbWebsiteUrl, setFbWebsiteUrl] = useState<string>('');
  const [fbPhoneNumber, setFbPhoneNumber] = useState<string>('');
  const [fbSpecialCategory, setFbSpecialCategory] = useState<string>('None');
  const [fbOfferText, setFbOfferText] = useState<string>('');
  const [fbPlacements, setFbPlacements] = useState<string[]>([
    'Facebook',
    'Instagram',
    'Messenger',
  ]);
  const [fbBudgetMode, setFbBudgetMode] = useState<'total' | 'daily'>('total');

  const [selectedCountries, setSelectedCountries] = useState<string[]>(['Bangladesh']);
  const [customCountry, setCustomCountry] = useState('');
  const [area, setArea] = useState('Dhaka, Chattogram, Sylhet (All Cities)');
  const [ageMin, setAgeMin] = useState('18');
  const [ageMax, setAgeMax] = useState('45');
  const [gender, setGender] = useState<TargetGender>('All');
  const [audienceKeywords, setAudienceKeywords] = useState('Online shopping, Fashion, Gadgets');
  const [keywordSearch, setKeywordSearch] = useState('');
  const [keywordCategory, setKeywordCategory] = useState<'all' | TargetingCategoryId>('all');
  const [customInterestInput, setCustomInterestInput] = useState('');

  // Budget & Payment state
  const [budgetCurrency, setBudgetCurrency] = useState<'USD' | 'BDT'>('USD');
  const [budgetInput, setBudgetInput] = useState('15');
  const [durationDays, setDurationDays] = useState('5');
  const [startAt, setStartAt] = useState('');
  const [scheduleStatus, setScheduleStatus] = useState<ScheduleStatus>('Active');
  const [clientTag, setClientTag] = useState('');
  const [attachedAdCopy, setAttachedAdCopy] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bKash');
  const hasPickedPaymentRef = useRef(false);
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [walletPinInput, setWalletPinInput] = useState('');
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);

  // Promo code state
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountPercent: number;
  } | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);

  // Meta Insights real-time sync state
  const [syncingMeta, setSyncingMeta] = useState(false);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [metaSyncStatus, setMetaSyncStatus] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [orderSummaryFilter, setOrderSummaryFilter] = useState<
    'All' | 'Processing' | 'Active' | 'Completed'
  >('All');

  // Chat state
  const [chatText, setChatText] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  const loadUserWorkspace = useCallback(async (currentUserId: string) => {
    const [settingsRes, ordersRes, msgRes, walletRes] = await Promise.all([
      fetchSettings().catch(() => ({ success: true, settings: DEFAULT_SETTINGS })),
      fetchUserOrders().catch(() => ({ success: true, orders: [] as BoostOrder[] })),
      fetchUserMessages(currentUserId).catch(() => ({
        success: true,
        messages: [] as ChatMessage[],
      })),
      fetchWalletTransactions().catch(() => ({
        success: true,
        walletBalanceBDT: 0,
        transactions: [] as WalletTransactionItem[],
      })),
    ]);
    setSettings(settingsRes.settings);
    setOrders(ordersRes.orders);
    setMessages(msgRes.messages);
    setWalletBalanceBDT(walletRes.walletBalanceBDT);
    setWalletTxs(walletRes.transactions);
    if (!hasPickedPaymentRef.current && walletRes.walletBalanceBDT > 0) {
      setPaymentMethod('Wallet');
    }

    if (ordersRes.orders.some((o) => Boolean(o.metaCampaignId || o.metaAdSetId))) {
      syncMyMetaInsights()
        .then((syncRes) => {
          setOrders(syncRes.orders);
          if (syncRes.syncedCount > 0) {
            setMetaSyncStatus(
              `Synced ${syncRes.syncedCount} Meta campaign(s) at ${new Date().toLocaleTimeString()}`
            );
          }
        })
        .catch(() => {});
    }
  }, []);

  const handleSyncMeta = useCallback(async (orderId?: string) => {
    setSyncingMeta(true);
    try {
      const res = await syncMyMetaInsights(orderId);
      setOrders(res.orders);
      if (res.errors.length > 0) {
        setMetaSyncStatus(res.errors[0].reason);
      } else {
        setMetaSyncStatus(
          `Synced ${res.syncedCount} campaign(s) (${res.skippedCount} awaiting Meta ID) · ${new Date().toLocaleTimeString()}`
        );
      }
    } catch (err) {
      setMetaSyncStatus(err instanceof Error ? err.message : 'Meta sync failed.');
    } finally {
      setSyncingMeta(false);
    }
  }, []);

  useEffect(() => {
    if (!user || !autoSyncEnabled) return;
    const timer = window.setInterval(() => {
      void Promise.all([
        fetchSettings()
          .then((res) => setSettings(res.settings))
          .catch(() => {}),
        fetchWalletTransactions()
          .then((res) => {
            setWalletBalanceBDT(res.walletBalanceBDT);
            setWalletTxs(res.transactions);
          })
          .catch(() => {}),
        orders.some((o) => Boolean(o.metaCampaignId || o.metaAdSetId))
          ? handleSyncMeta()
          : fetchUserOrders()
              .then((res) => setOrders(res.orders))
              .catch(() => {}),
        fetchUserMessages(user._id)
          .then((res) => setMessages(res.messages))
          .catch(() => {}),
      ]);
    }, 15000);

    return () => {
      window.clearInterval(timer);
    };
  }, [user, autoSyncEnabled, orders, handleSyncMeta]);

  useEffect(() => {
    if (!user || activeView !== 'chat') return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const timer = window.setInterval(() => {
      fetchUserMessages(user._id)
        .then((res) => setMessages(res.messages))
        .catch(() => {});
    }, 5000);
    return () => {
      window.clearInterval(timer);
    };
  }, [user, activeView]);

  useEffect(() => {
    if (chatContainerRef.current && (activeView === 'chat' || activeView === 'orders')) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages.length, activeView]);

  useEffect(() => {
    if (!user || !hasFocusedService || activeView !== 'create') return;
    let cancelled = false;
    fetchLatestUserOrder(platform)
      .then((res) => {
        if (!cancelled) setLatestServiceOrder(res.order);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, hasFocusedService, activeView, platform]);

  useEffect(() => {
    let cancelled = false;
    const token = getStoredToken();
    if (!token) {
      Promise.resolve().then(() => {
        if (!cancelled) setAuthChecking(false);
      });
      return () => {
        cancelled = true;
      };
    }

    fetchCurrentUser()
      .then(async (res) => {
        if (cancelled) return;
        setUser(res.user);
        setWalletBalanceBDT(res.user.walletBalanceBDT ?? 0);
        await loadUserWorkspace(res.user._id);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loadUserWorkspace]);

  const activeCombos = useMemo(
    () => (settings.comboPackages || []).filter((c) => c.active !== false),
    [settings.comboPackages]
  );

  const selectedCombo = useMemo(
    () => activeCombos.find((c) => c.id === selectedComboId) || activeCombos[0] || null,
    [activeCombos, selectedComboId]
  );

  const activePlatformCatalog = useMemo(() => {
    const allItems =
      settings.serviceCatalog && settings.serviceCatalog.length > 0
        ? settings.serviceCatalog
        : DEFAULT_SETTINGS.serviceCatalog || [];
    return allItems.filter((item) => item.platform === platform && item.active !== false);
  }, [settings.serviceCatalog, platform]);

  const filteredFollowerCatalog = useMemo(() => {
    if (platform !== 'FB Followers') return activePlatformCatalog;
    const byType = activePlatformCatalog.filter(
      (item) => !item.engagementType || item.engagementType === engagementType
    );
    const pool = byType.length > 0 ? byType : activePlatformCatalog;
    const qualityPool =
      followerQualityFilter === 'all'
        ? pool
        : pool.filter((item) => {
            const hay = `${item.title} ${item.badge} ${item.description}`.toLowerCase();
            if (followerQualityFilter === 'bd')
              return hay.includes('bd') || hay.includes('bangladesh');
            if (followerQualityFilter === 'nondrop')
              return hay.includes('non drop') || hay.includes('non-drop') || hay.includes('stable');
            if (followerQualityFilter === 'drop')
              return (
                hay.includes('drop') && !hay.includes('non drop') && !hay.includes('non-drop')
              );
            if (followerQualityFilter === 'bot')
              return hay.includes('bot') || hay.includes('cheap');
            return true;
          });
    const baseList = qualityPool.length > 0 ? qualityPool : pool;
    const q = followerSearchQuery.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter((item) =>
      `${item.title} ${item.badge} ${item.description}`.toLowerCase().includes(q)
    );
  }, [activePlatformCatalog, engagementType, platform, followerQualityFilter, followerSearchQuery]);

  const selectedCatalogItem: ServiceCatalogItem | null = useMemo(() => {
    const pool = platform === 'FB Followers' ? filteredFollowerCatalog : activePlatformCatalog;
    return pool.find((item) => item.id === selectedCatalogId) || pool[0] || null;
  }, [platform, filteredFollowerCatalog, activePlatformCatalog, selectedCatalogId]);

  const availableChannels = useMemo(() => {
    const active = settings.activePaymentMethods || DEFAULT_SETTINGS.activePaymentMethods;
    const channels: PaymentMethod[] = [];
    if (active.bkash !== false) channels.push('bKash');
    if (active.nagad !== false) channels.push('Nagad');
    if (active.rocket !== false) channels.push('Rocket');
    if (active.binance !== false) channels.push('Binance Pay');
    channels.push('Wallet');
    return channels;
  }, [settings.activePaymentMethods]);

  const resellerPct = useMemo(() => {
    if (!user) return 0;
    if (!user.isReseller && user.role !== 'reseller') return 0;
    return user.resellerDiscountPercent && user.resellerDiscountPercent > 0
      ? user.resellerDiscountPercent
      : settings.resellerDefaultDiscountPercent || 15;
  }, [user, settings.resellerDefaultDiscountPercent]);

  const budgetCalc = useMemo(() => {
    const usdRate = settings.usdRate || 130;
    const rates = settings.packageRatesBDT || DEFAULT_SETTINGS.packageRatesBDT!;
    const promoPct = appliedPromo?.discountPercent || 0;

    if (selectedCatalogItem && selectedCatalogItem.unit === 'fixed_bdt' && selectedCatalogItem.priceBDT > 0) {
      const fixedBase = Math.max(10, Math.round(selectedCatalogItem.priceBDT));
      const calc = calculateFixedPackageBDT(fixedBase, promoPct, resellerPct);
      return {
        budgetUSD: Math.max(1, Math.round((fixedBase / usdRate) * 100) / 100),
        ...calc,
        usdRate,
        resellerPct,
        isFixedBDT: true,
        rateLabel: `৳${selectedCatalogItem.priceBDT.toLocaleString()} (${selectedCatalogItem.badge || 'Fixed'})`,
      };
    }

    if (platform === 'FB Followers') {
      const qty = Math.max(100, Math.floor(Number(followerQuantity) || 1000));
      const fallbackPer1k =
        engagementType === 'Likes/Reactions'
          ? rates.fbLikesPer1kBDT
          : engagementType === 'Video Views'
            ? rates.fbVideoViewsPer1kBDT
            : rates.fbFollowersPer1kBDT;
      const per1k =
        selectedCatalogItem && selectedCatalogItem.priceBDT > 0
          ? selectedCatalogItem.priceBDT
          : fallbackPer1k;
      const fixedBase = Math.max(10, Math.round((qty / 1000) * per1k));
      const calc = calculateFixedPackageBDT(fixedBase, promoPct, resellerPct);
      return {
        budgetUSD: Math.max(1, Math.round((fixedBase / usdRate) * 100) / 100),
        ...calc,
        usdRate,
        resellerPct,
        isFixedBDT: true,
        rateLabel: `৳${per1k}/1K · ${selectedCatalogItem?.badge || engagementType}`,
      };
    }

    if (platform === 'Group Promotion') {
      const posts = Math.max(1, Math.floor(Number(groupPostCount) || 1));
      const perPost =
        selectedCatalogItem && selectedCatalogItem.priceBDT > 0
          ? selectedCatalogItem.priceBDT
          : rates.groupPromoPerPostBDT;
      const fixedBase = Math.max(10, Math.round(posts * perPost));
      const calc = calculateFixedPackageBDT(fixedBase, promoPct, resellerPct);
      return {
        budgetUSD: Math.max(1, Math.round((fixedBase / usdRate) * 100) / 100),
        ...calc,
        usdRate,
        resellerPct,
        isFixedBDT: true,
        rateLabel: `৳${perPost}/Post`,
      };
    }

    if (platform === 'Animation Video') {
      const durMin = Math.max(0.5, Number(videoDurationMin) || 1);
      const perMin =
        selectedCatalogItem && selectedCatalogItem.priceBDT > 0
          ? selectedCatalogItem.priceBDT
          : rates.animationPerMinBDT;
      const fixedBase = Math.max(50, Math.round(rates.animationBaseBDT + durMin * perMin));
      const calc = calculateFixedPackageBDT(fixedBase, promoPct, resellerPct);
      return {
        budgetUSD: Math.max(1, Math.round((fixedBase / usdRate) * 100) / 100),
        ...calc,
        usdRate,
        resellerPct,
        isFixedBDT: true,
        rateLabel: `৳${rates.animationBaseBDT} + ৳${perMin}/min`,
      };
    }

    const raw = Number(budgetInput) || 0;
    const daysNum = Math.max(1, Number(durationDays) || 1);
    const inputAsUSD =
      budgetCurrency === 'USD'
        ? Math.max(0, raw)
        : Math.max(0, Math.round((raw / usdRate) * 100) / 100);
    const effectiveBudgetUSD =
      platform === 'Combo Packages' && selectedCombo
        ? selectedCombo.baseUSD
        : platform === 'Facebook Boost' && fbBudgetMode === 'daily'
          ? Math.round(inputAsUSD * daysNum * 100) / 100
          : inputAsUSD;

    const calc = calculateDynamicBDT(effectiveBudgetUSD, settings, promoPct, resellerPct);

    return {
      budgetUSD: effectiveBudgetUSD,
      ...calc,
      usdRate,
      resellerPct,
      isFixedBDT: false,
      rateLabel: '',
    };
  }, [
    budgetInput,
    budgetCurrency,
    durationDays,
    fbBudgetMode,
    settings,
    appliedPromo,
    platform,
    selectedCombo,
    resellerPct,
    followerQuantity,
    engagementType,
    groupPostCount,
    videoDurationMin,
    selectedCatalogItem,
  ]);

  const syncedDailyBudgetUSD = useMemo(() => {
    const days = Math.max(
      1,
      platform === 'Combo Packages' && selectedCombo
        ? selectedCombo.durationDays
        : Number(durationDays) || 1
    );
    return Math.max(0.5, Math.round((budgetCalc.budgetUSD / days) * 100) / 100);
  }, [budgetCalc.budgetUSD, durationDays, platform, selectedCombo]);

  function handleDailyBudgetDirectChange(nextDailyRaw: string) {
    const parsedDaily = Math.max(0, Number(nextDailyRaw) || 0);
    const days = Math.max(1, Number(durationDays) || 1);
    const rate = settings.usdRate || 130;
    if (platform === 'Facebook Boost' && fbBudgetMode === 'daily') {
      const converted =
        budgetCurrency === 'USD' ? parsedDaily : Math.round(parsedDaily * rate);
      setBudgetInput(String(converted));
      return;
    }
    const nextTotalUSD = Math.round(parsedDaily * days * 100) / 100;
    const convertedTotal =
      budgetCurrency === 'USD' ? nextTotalUSD : Math.round(nextTotalUSD * rate);
    setBudgetInput(String(convertedTotal));
  }

  const selectedKeywordList = useMemo(
    () =>
      audienceKeywords
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [audienceKeywords]
  );

  const filteredTargetingKeywords = useMemo(() => {
    const q = keywordSearch.trim().toLowerCase();
    return META_TARGETING_KEYWORDS.filter((item) => {
      if (keywordCategory !== 'all' && item.categoryId !== keywordCategory) {
        return false;
      }
      if (!q) return true;
      return item.tags?.includes(q) || item.keyword.toLowerCase().includes(q);
    });
  }, [keywordSearch, keywordCategory]);

  function toggleCountry(country: string) {
    setSelectedCountries((prev) =>
      prev.includes(country) ? prev.filter((c) => c !== country) : [...prev, country]
    );
  }

  function addCustomCountry() {
    const clean = customCountry.trim();
    if (!clean) return;
    if (!selectedCountries.includes(clean)) {
      setSelectedCountries((prev) => [...prev, clean]);
    }
    setCustomCountry('');
  }

  function appendKeyword(keyword: string) {
    const clean = keyword.trim();
    if (!clean) return;
    const parts = audienceKeywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      setAudienceKeywords([...parts, clean].join(', '));
    }
  }

  function removeKeyword(keyword: string) {
    const parts = audienceKeywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((p) => p.toLowerCase() !== keyword.toLowerCase());
    setAudienceKeywords(parts.join(', '));
  }

  async function handleCopyAgencyLink() {
    try {
      await navigator.clipboard.writeText(settings.agencyFbLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }

  async function handleCopyPayAccount(key: string, rawAccount: string) {
    try {
      const cleaned = rawAccount.replace(/\s*\([^)]*\)/g, '').trim() || rawAccount.trim();
      await navigator.clipboard.writeText(cleaned);
      setCopiedPayKey(key);
      setTimeout(() => {
        setCopiedPayKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      setCopiedPayKey(null);
    }
  }

  async function handleWalletDeposit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setDepositNotice(null);
    setFormError(null);
    setDepositLoading(true);
    try {
      const res = await submitWalletDeposit({
        amountBDT: Number(depositAmountBDT),
        paymentMethod: depositMethod,
        senderNumber: depositSender.trim(),
        trxId: depositTrxId.trim().toUpperCase(),
      });
      setWalletTxs((prev) => [res.transaction, ...prev]);
      setDepositNotice(
        `Deposit request ${res.transaction.txId} (৳${res.transaction.amountBDT.toLocaleString()}) submitted for Admin verification.`
      );
      setDepositSender('');
      setDepositTrxId('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Wallet deposit failed.');
    } finally {
      setDepositLoading(false);
    }
  }

  async function handleApplyPromo() {
    setPromoFeedback(null);
    if (!promoInput.trim()) {
      setAppliedPromo(null);
      return;
    }
    setPromoLoading(true);
    try {
      const res = await validatePromoCode({
        code: promoInput.trim(),
        budgetUSD: Math.max(1, budgetCalc.budgetUSD),
      });
      setAppliedPromo({
        code: res.promo.code,
        discountPercent: res.promo.discountPercent,
      });
      setPromoFeedback(
        `Promo ${res.promo.code} applied: ${res.promo.discountPercent}% OFF!`
      );
    } catch (err) {
      setAppliedPromo(null);
      setPromoFeedback(err instanceof Error ? err.message : 'Invalid promo code.');
    } finally {
      setPromoLoading(false);
    }
  }

  async function handleNotifyPaymentVerification(orderId: string) {
    setVerifyingOrderId(orderId);
    setFormError(null);
    setFormSuccess(null);
    try {
      await verifyOrderPayment(orderId);
      setFormSuccess(
        `Payment verification alert sent to Admin Telegram for Order ${orderId}.`
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to send payment verification alert.'
      );
    } finally {
      setVerifyingOrderId(null);
    }
  }

  async function handleToggleSchedule(order: BoostOrder) {
    const current = order.schedule?.scheduleStatus || 'Active';
    const nextStatus: ScheduleStatus = current === 'Active' ? 'Paused' : 'Active';
    try {
      const res = await updateOrderSchedule(order.orderId, { scheduleStatus: nextStatus });
      setOrders((prev) =>
        prev.map((o) => (o.orderId === order.orderId ? res.order : o))
      );
      setFormSuccess(`Schedule for ${order.orderId} updated to ${nextStatus}.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to update schedule.');
    }
  }

  async function handleOrderSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (platform !== 'Animation Video' && !postUrl.trim()) {
      setFormError(
        bi(
          'Paste the Facebook, YouTube, TikTok, Profile, or Page URL.',
          'ফেসবুক, ইউটিউব, টিকটক, প্রোফাইল বা পেজের লিংক পেস্ট করুন।'
        )
      );
      return;
    }
    if (platform === 'Animation Video' && !scriptNotes.trim()) {
      setFormError(
        bi(
          'Describe what animation or Reels video you want us to create.',
          'কেমন অ্যানিমেশন বা রিলস ভিডিও বানাতে চান তার সংক্ষিপ্ত বিবরণ লিখুন।'
        )
      );
      return;
    }
    if (budgetCalc.budgetUSD < 1 && !budgetCalc.isFixedBDT) {
      setFormError('Minimum campaign budget is $1 USD.');
      return;
    }

    if (platform === 'FB Followers') {
      const minQ = Math.max(10, Number(selectedCatalogItem?.minQty) || 100);
      const maxQ = Math.max(minQ, Number(selectedCatalogItem?.maxQty) || 1000000);
      const enteredQ = Math.floor(Number(followerQuantity) || 0);
      if (enteredQ < minQ || enteredQ > maxQ) {
        setFormError(
          bi(
            `Quantity must be between ${minQ.toLocaleString()} and ${maxQ.toLocaleString()}.`,
            `পরিমাণ অবশ্যই ${minQ.toLocaleString()} থেকে ${maxQ.toLocaleString()}-এর মধ্যে হতে হবে।`
          )
        );
        return;
      }
    }

    const isWallet = paymentMethod === 'Wallet';
    if (!isWallet) {
      if (senderNumber.trim().length < 4) {
        setFormError('Enter your sender phone number or last 4 digits.');
        return;
      }
      if (trxId.trim().length < 4) {
        setFormError('Enter a valid Transaction ID (TrxID).');
        return;
      }
    } else if (walletBalanceBDT < budgetCalc.totalBDT) {
      setFormError(
        `Insufficient wallet balance (৳${walletBalanceBDT.toLocaleString()}). Required: ৳${budgetCalc.totalBDT.toLocaleString()}.`
      );
      return;
    }

    if (!disclaimerAccepted) {
      setFormError('You must check "I agree to the AM Boost Service Terms & Disclaimer".');
      return;
    }

    setSubmitting(true);
    try {
      const effectiveObjective: CampaignObjective =
        platform === 'FB Followers'
          ? 'Follower & Engagement Growth'
          : platform === 'Animation Video'
            ? 'Animation Video Production'
            : objective;

      const resolvedQty =
        platform === 'FB Followers'
          ? Math.max(100, Math.floor(Number(followerQuantity) || 1000))
          : platform === 'Group Promotion'
            ? Math.max(1, Math.floor(Number(groupPostCount) || 1))
            : undefined;

      const res = await createOrder({
        platform,
        serviceType:
          platform === 'Combo Packages' && selectedCombo
            ? selectedCombo.name
            : selectedCatalogItem
              ? selectedCatalogItem.title
              : platform === 'FB Followers'
                ? `${(resolvedQty || 1000).toLocaleString()} ${engagementType}`
                : platform === 'Group Promotion'
                  ? `${resolvedQty || 1} Group Post(s)`
                  : platform === 'Animation Video'
                    ? `${videoStyle} (${videoCategory})`
                    : serviceType,
        ...(selectedCatalogItem ? { catalogItemId: selectedCatalogItem.id } : {}),
        ...(platform === 'Combo Packages' && selectedCombo
          ? { comboPackageId: selectedCombo.id }
          : {}),
        ...(resolvedQty ? { quantity: resolvedQty } : {}),
        ...(platform === 'FB Followers' ? { engagementType } : {}),
        ...(platform === 'Animation Video'
          ? {
              animationSpec: {
                videoStyle,
                videoCategory,
                durationMinutes: Number(videoDurationMin) || 1,
                scriptNotes: scriptNotes.trim(),
              },
            }
          : {}),
        ...(platform === 'Facebook Boost'
          ? {
              boostDetails: {
                postUrl: postUrl.trim(),
                goal: fbGoal,
                ctaButton: fbCtaButton,
                websiteUrl: fbWebsiteUrl.trim(),
                phoneNumber: fbPhoneNumber.trim(),
                specialCategory: fbSpecialCategory,
                offerText: (fbOfferText.trim() || attachedAdCopy.trim()).slice(0, 2500),
                locations:
                  selectedCountries.length > 0
                    ? Array.from(
                        new Set([
                          ...selectedCountries,
                          ...area
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        ])
                      )
                    : ['Bangladesh'],
                ageMin: Math.max(13, Math.min(65, Number(ageMin) || 18)),
                ageMax: Math.max(13, Math.min(65, Number(ageMax) || 45)),
                gender,
                interests: audienceKeywords.trim() || 'Online shopping',
                placements:
                  fbPlacements.length > 0
                    ? fbPlacements
                    : ['Facebook', 'Instagram', 'Messenger'],
                dailyBudget: syncedDailyBudgetUSD,
                durationDays: Math.max(1, Number(durationDays) || 1),
                totalBudget: budgetCalc.budgetUSD,
              },
            }
          : {}),
        objective: effectiveObjective,
        postUrl:
          postUrl.trim() || 'https://am-boost-service.local/animation-order',
        targeting: {
          country: selectedCountries.length > 0 ? selectedCountries : ['Bangladesh'],
          area: area.trim() || 'All Cities',
          ageMin: Number(ageMin) || 18,
          ageMax: Number(ageMax) || 65,
          gender,
          audienceKeywords: audienceKeywords.trim() || 'General Audience',
        },
        budgetUSD: budgetCalc.budgetUSD,
        durationDays:
          platform === 'Combo Packages' && selectedCombo
            ? selectedCombo.durationDays
            : Number(durationDays) || 1,
        ...(startAt ? { startAt } : {}),
        dailyBudgetUSD: syncedDailyBudgetUSD,
        scheduleStatus,
        ...(clientTag.trim() ? { clientTag: clientTag.trim() } : {}),
        ...(attachedAdCopy.trim() ? { adCopy: attachedAdCopy.trim() } : {}),
        paymentMethod,
        ...(isWallet
          ? { ...(user?.hasTransactionPin ? { transactionPin: walletPinInput.trim() } : {}) }
          : { senderNumber: senderNumber.trim(), trxId: trxId.trim().toUpperCase() }),
        ...(appliedPromo ? { promoCode: appliedPromo.code } : {}),
        pageAccessGranted,
        disclaimerAccepted,
      });

      setOrders((prev) => [res.order, ...prev]);
      setLatestServiceOrder(res.order);
      if (isWallet && user) {
        await loadUserWorkspace(user._id);
      }
      setFormSuccess(
        res.order.complianceFlagged
          ? `Order ${res.orderId} submitted and flagged for Admin safety review.`
          : `Campaign ${res.orderId} submitted! Status: ${res.order.status} (৳${res.order.totalBDT.toLocaleString()}).`
      );
      setPostUrl('');
      setScriptNotes('');
      setFbWebsiteUrl('');
      setFbPhoneNumber('');
      setFbOfferText('');
      setTrxId('');
      setWalletPinInput('');
      setAppliedPromo(null);
      setPromoInput('');
      setPromoFeedback(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Order submission failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefreshSingleOrderStatus(order: BoostOrder) {
    setRefreshingOrderId(order.orderId);
    try {
      if (order.providerOrderId) {
        const res = await syncSafollowOrderStatus(order.providerOrderId, order.orderId);
        if (res.localOrder) {
          setOrders((prev) =>
            prev.map((o) => (o.orderId === order.orderId ? res.localOrder! : o))
          );
        }
      } else {
        const res = await fetchUserOrders();
        setOrders(res.orders);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to refresh order status.');
    } finally {
      setRefreshingOrderId(null);
    }
  }

  async function handleSendChat(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!chatText.trim()) return;
    setSendingChat(true);
    try {
      const res = await sendSupportMessage({ text: chatText.trim() });
      setMessages((prev) => [...prev, res.message]);
      setChatText('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to send support message.');
    } finally {
      setSendingChat(false);
    }
  }

  if (authChecking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
        <span>
          {bi('Loading AM Boost Service Ads Manager...', 'AM Boost Service অ্যাডস ম্যানেজার লোড হচ্ছে...')}
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl">
          <BarChart3 className="mx-auto h-10 w-10 text-blue-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">
            {bi('Sign Up or Log In to Access Ads Manager', 'অ্যাডস ম্যানেজার খুলতে সাইন আপ বা লগইন করুন')}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            {bi(
              'AM Boost Service requires registration before launching boost campaigns, topping up your wallet, or viewing live ad metrics.',
              'বুস্ট ক্যাম্পেইন চালু করতে, ওয়ালেটে টাকা জমা দিতে অথবা লাইভ মেট্রিক্স দেখতে প্রথমে সাইন আপ বা লগইন করুন।'
            )}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              <UserPlus className="h-4 w-4" />
              <span>{bi('Sign Up First', 'প্রথমে সাইন আপ করুন')}</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:border-blue-500"
            >
              <LogIn className="h-4 w-4" />
              <span>{bi('Log In', 'লগইন')}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (user.role === 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-indigo-500/40 bg-slate-900/90 p-8 shadow-2xl">
          <ShieldCheck className="mx-auto h-11 w-11 text-indigo-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">
            {bi('AM Boost Admin Session Active', 'অ্যাডমিন অ্যাকাউন্ট লগইন করা আছে')}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {bi(
              'This route is the Client User Panel. Use the separated Admin Control Center to manage users, wallet approvals, exchange rates, payment numbers, and orders.',
              'এটি শুধুমাত্র ক্লায়েন্ট ইউজার প্যানেল। ইউজার, ওয়ালেট অ্যাপ্রুভাল, ডলার রেট, পেমেন্ট নম্বর ও অর্ডার নিয়ন্ত্রণ করতে অ্যাডমিন কন্ট্রোল সেন্টারে যান।'
            )}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-500"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{bi('Open Admin Control Center', 'অ্যাডমিন কন্ট্রোল সেন্টার খুলুন')}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activePaymentAccount =
    paymentMethod === 'bKash'
      ? settings.paymentAccounts.bkash
      : paymentMethod === 'Nagad'
        ? settings.paymentAccounts.nagad
        : paymentMethod === 'Rocket'
          ? settings.paymentAccounts.rocket
          : settings.paymentAccounts.binance;

  const activePlatformMeta = PLATFORMS.find((p) => p.id === platform) || PLATFORMS[0];
  const pendingOrdersCount = orders.filter(
    (o) =>
      o.status === 'Pending Verification' ||
      o.status === 'Access Approved' ||
      o.status === 'Flagged for Review'
  ).length;
  const activeOrdersCount = orders.filter((o) => o.status === 'Active/Running').length;
  const completedOrdersCount = orders.filter((o) => o.status === 'Completed').length;
  const remainingOrdersCount = orders.filter(
    (o) => o.status !== 'Completed' && o.status !== 'Rejected'
  ).length;

  const totalToppedUpBDT = walletTxs
    .filter((tx) => tx.type === 'deposit' && tx.status === 'Approved')
    .reduce((sum, tx) => sum + tx.amountBDT, 0);
  const totalWalletSpentBDT = walletTxs
    .filter((tx) => tx.type === 'debit')
    .reduce((sum, tx) => sum + tx.amountBDT, 0);
  const pendingTopUpCount = walletTxs.filter(
    (tx) => tx.type === 'deposit' && tx.status === 'Pending'
  ).length;
  const filteredWalletTxs = walletTxs.filter((tx) =>
    walletHistoryFilter === 'all' ? true : tx.type === walletHistoryFilter
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Ads Manager Top Header + Wallet Bar */}
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              {bi('AM Boost Service · Client Workspace', 'AM Boost Service · ক্লায়েন্ট ওয়ার্কস্পেস')}
            </span>
            <h1 className="mt-1 flex flex-wrap items-center gap-2 text-2xl font-bold text-white">
              <span>
                {bi('Welcome,', 'স্বাগতম,')} {user.name} ({user.phone})
              </span>
              {resellerPct > 0 && (
                <span className="rounded-full border border-indigo-400/50 bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-200">
                  {bi('Reseller Partner', 'রিসেলার পার্টনার')} · {resellerPct}% {bi('OFF', 'ছাড়')}
                </span>
              )}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2">
              <Wallet className="h-5 w-5 text-emerald-400" />
              <div>
                <span className="block text-[10px] font-semibold uppercase text-emerald-300">
                  {bi('Wallet Balance', 'ওয়ালেট ব্যালেন্স')}
                </span>
                <span className="text-base font-extrabold text-white">
                  ৳{walletBalanceBDT.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  router.push(activeView === 'topup' ? '/dashboard' : '/dashboard?view=topup')
                }
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>{bi('Top Up', 'টপআপ')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={async () => {
                const next = !(user.twoFactorEnabled !== false);
                try {
                  const res = await updateTwoFactorPreference(next);
                  setUser(res.user);
                } catch {
                  // Ignore
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                user.twoFactorEnabled !== false
                  ? 'border-blue-500/40 bg-blue-500/10 text-blue-300'
                  : 'border-slate-700 bg-slate-950 text-slate-400'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>
                {user.twoFactorEnabled !== false
                  ? bi('2-Step Gmail OTP: ON', '২-স্টেপ জিমেইল OTP: চালু')
                  : bi('2-Step Gmail OTP: OFF', '২-স্টেপ জিমেইল OTP: বন্ধ')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void loadUserWorkspace(user._id)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-blue-500"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{bi('Refresh', 'রিফ্রেশ')}</span>
            </button>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeView === 'create'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>
              {hasFocusedService
                ? bi(activePlatformMeta.label, activePlatformMeta.labelBn)
                : bi('Agency Services & Boost', 'সার্ভিস বেছে নিন')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => router.push('/dashboard?view=orders')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeView === 'orders'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>{bi(`My Orders (${orders.length})`, `আমার অর্ডার (${orders.length})`)}</span>
            {remainingOrdersCount > 0 && (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                {remainingOrdersCount} {bi('remaining', 'বাকি')}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => router.push('/dashboard?view=topup')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeView === 'topup'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>
              {bi(
                `Top Up & Wallet (৳${walletBalanceBDT.toLocaleString()})`,
                `টপআপ ও ওয়ালেট (৳${walletBalanceBDT.toLocaleString()})`
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => router.push('/dashboard?view=chat')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeView === 'chat'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{bi('Live Admin Chat', 'অ্যাডমিন লাইভ চ্যাট')}</span>
          </button>
        </div>
      </div>

      {/* DEDICATED VIEW 1: WALLET TOP UP & HISTORY */}
      {activeView === 'topup' && (
        <div className="space-y-6">
          {/* Wallet Summary Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/85 p-4">
              <span className="text-xs font-semibold text-emerald-300">
                {bi('Available Balance', 'বর্তমান ব্যালেন্স')}
              </span>
              <p className="mt-1 text-2xl font-extrabold text-white">
                ৳{walletBalanceBDT.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
              <span className="text-xs font-semibold text-slate-400">
                {bi('Total Approved Top Up', 'মোট যোগ হওয়া ব্যালেন্স')}
              </span>
              <p className="mt-1 text-2xl font-extrabold text-emerald-400">
                +৳{totalToppedUpBDT.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
              <span className="text-xs font-semibold text-slate-400">
                {bi('Total Spent on Orders', 'অর্ডারে মোট খরচ')}
              </span>
              <p className="mt-1 text-2xl font-extrabold text-amber-300">
                -৳{totalWalletSpentBDT.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
              <span className="text-xs font-semibold text-slate-400">
                {bi('Pending Top Up Requests', 'অপেক্ষমাণ টপআপ')}
              </span>
              <p className="mt-1 text-2xl font-extrabold text-blue-300">{pendingTopUpCount}</p>
            </div>
          </div>

          {/* How to Top Up Guide */}
          <section className="rounded-2xl border border-emerald-500/25 bg-slate-900/80 p-5">
            <h2 className="text-sm font-bold text-white">
              {bi('How to Top Up Your Wallet (3 Easy Steps)', 'ওয়ালেটে টপআপ করার সহজ নিয়ম (৩ ধাপ)')}
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs text-slate-300">
                <strong className="block text-emerald-300">
                  {bi('1. Choose Method & Amount', '১. মাধ্যম ও পরিমাণ বেছে নিন')}
                </strong>
                {bi(
                  'Select bKash, Nagad, Rocket, or Binance Pay below and send money to the shown agency number.',
                  'নিচে bKash, Nagad, Rocket বা Binance Pay বেছে নিয়ে দেখানো নম্বরে টাকা পাঠান।'
                )}
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs text-slate-300">
                <strong className="block text-emerald-300">
                  {bi('2. Submit Sender & TrxID', '২. প্রেরক নম্বর ও TrxID জমা দিন')}
                </strong>
                {bi(
                  'Enter your Sender Phone Number and Transaction ID (TrxID), then submit the request.',
                  'আপনার যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি এবং Transaction ID (TrxID) লিখে সাবমিট করুন।'
                )}
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs text-slate-300">
                <strong className="block text-emerald-300">
                  {bi('3. Auto Balance & Instant Boost', '৩. ব্যালেন্স যোগ ও অটো পেমেন্ট')}
                </strong>
                {bi(
                  'Once Admin approves, funds appear in your wallet and automatically deduct whenever you place 1-click orders.',
                  'অ্যাডমিন অ্যাপ্রুভ করলেই ব্যালেন্সে টাকা যোগ হবে এবং যেকোনো অর্ডারে ওয়ালেট থেকে অটোমেটিক কেটে নেওয়া যাবে।'
                )}
              </div>
            </div>
          </section>

          {/* Top Up Form + Complete Balance History */}
          <section className="grid gap-6 rounded-2xl border border-emerald-500/35 bg-slate-900/85 p-6 lg:grid-cols-12">
            <form onSubmit={handleWalletDeposit} className="space-y-4 lg:col-span-5">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-emerald-400" />
                <h2 className="text-lg font-bold text-white">
                  {bi('Request Wallet Top Up', 'ওয়ালেটে টপআপ রিকোয়েস্ট পাঠান')}
                </h2>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-400">
                  {bi('Quick Amount Presets (BDT)', 'দ্রুত পরিমাণ বেছে নিন (টাকা)')}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {['500', '1000', '2000', '5000', '10000'].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setDepositAmountBDT(amt)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                        depositAmountBDT === amt
                          ? 'border-emerald-500 bg-emerald-600 text-white'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-emerald-500/50'
                      }`}
                    >
                      ৳{Number(amt).toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    {bi('Amount (BDT ৳)', 'পরিমাণ (টাকা ৳)')}
                  </label>
                  <input
                    type="number"
                    min={50}
                    required
                    value={depositAmountBDT}
                    onChange={(e) => setDepositAmountBDT(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    {bi('Payment Method', 'পেমেন্ট মাধ্যম')}
                  </label>
                  <select
                    value={depositMethod}
                    onChange={(e) =>
                      setDepositMethod(e.target.value as Exclude<PaymentMethod, 'Wallet'>)
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  >
                    {availableChannels
                      .filter((c): c is Exclude<PaymentMethod, 'Wallet'> => c !== 'Wallet')
                      .map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {(() => {
                const topupAccount =
                  depositMethod === 'bKash'
                    ? settings.paymentAccounts.bkash
                    : depositMethod === 'Nagad'
                      ? settings.paymentAccounts.nagad
                      : depositMethod === 'Rocket'
                        ? settings.paymentAccounts.rocket
                        : settings.paymentAccounts.binance;
                const isCopied = copiedPayKey === 'topup';
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                    <div>
                      {bi('Send', 'পাঠান')} ৳{Number(depositAmountBDT || 0).toLocaleString()}{' '}
                      {bi('to', '→')} <strong>{topupAccount}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyPayAccount('topup', topupAccount)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-600/30 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-600/50"
                    >
                      {isCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      <span>{isCopied ? bi('Copied', 'কপি হয়েছে') : bi('Copy Number', 'নম্বর কপি')}</span>
                    </button>
                  </div>
                );
              })()}

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={depositSender}
                  onChange={(e) => setDepositSender(e.target.value)}
                  placeholder={bi('Sender Phone / Wallet ID', 'প্রেরকের ফোন / ওয়ালেট আইডি')}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  required
                  value={depositTrxId}
                  onChange={(e) => setDepositTrxId(e.target.value)}
                  placeholder="Transaction ID (TrxID)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs uppercase text-white outline-none focus:border-emerald-500"
                />
              </div>

              {depositNotice && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  {depositNotice}
                </div>
              )}

              {formError && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={depositLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                {depositLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{bi('Submit Top Up for Approval', 'টপআপ অ্যাপ্রুভালের জন্য জমা দিন')}</span>
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">
                  {bi('Wallet History (Deposits & Deductions)', 'টপআপ ও ব্যালেন্স কাটার সম্পূর্ণ হিস্ট্রি')}
                </h3>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {(
                    [
                      { id: 'all', en: 'All', bn: 'সব' },
                      { id: 'deposit', en: 'Top Ups (+)', bn: 'টপআপ (+)' },
                      { id: 'debit', en: 'Spent (-)', bn: 'খরচ (-)' },
                      { id: 'refund', en: 'Refunds', bn: 'রিফান্ড' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setWalletHistoryFilter(f.id)}
                      className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                        walletHistoryFilter === f.id
                          ? 'border-emerald-500 bg-emerald-600 text-white'
                          : 'border-slate-700 bg-slate-950 text-slate-300'
                      }`}
                    >
                      {bi(f.en, f.bn)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                {filteredWalletTxs.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
                    {bi('No wallet transactions in this category yet.', 'এই ক্যাটাগরিতে এখনো কোনো লেনদেন নেই।')}
                  </p>
                ) : (
                  filteredWalletTxs.map((tx) => (
                    <div
                      key={tx._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-white">{tx.txId}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              tx.type === 'debit'
                                ? 'bg-amber-500/15 text-amber-300'
                                : tx.type === 'refund'
                                  ? 'bg-cyan-500/15 text-cyan-300'
                                  : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {tx.type === 'debit'
                              ? bi('Order Deduction', 'অর্ডারে কাটা')
                              : tx.type === 'refund'
                                ? bi('Refund', 'রিফান্ড')
                                : bi('Top Up', 'টপআপ')}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {tx.paymentMethod} · Trx: {tx.trxId}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {tx.note || bi('Wallet balance transaction', 'ওয়ালেট ব্যালেন্স লেনদেন')}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          {new Date(tx.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-sm font-extrabold ${
                            tx.type === 'debit' ? 'text-amber-300' : 'text-emerald-400'
                          }`}
                        >
                          {tx.type === 'debit' ? '-' : '+'}৳{tx.amountBDT.toLocaleString()}
                        </p>
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            tx.status === 'Approved'
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : tx.status === 'Rejected'
                                ? 'border-red-500/40 bg-red-500/10 text-red-300'
                                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* DEDICATED VIEW 2: MY ORDERS & LIVE STATUS */}
      {activeView === 'orders' && (
        <section
          id="orders"
          className="scroll-mt-20 space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">
                {bi(
                  'My Orders · Pending, Active, Completed & Remaining Status',
                  'আমার অর্ডারসমূহ · পেন্ডিং, চলমান, সম্পন্ন ও বাকি অবস্থা'
                )}
              </h2>
              <p className="text-xs text-slate-400">
                {bi(
                  `You have ${orders.length} total order(s) — ${remainingOrdersCount} remaining (${pendingOrdersCount} pending/processing, ${activeOrdersCount} running) and ${completedOrdersCount} completed.`,
                  `মোট অর্ডার: ${orders.length}টি — বাকি আছে: ${remainingOrdersCount}টি (${pendingOrdersCount}টি পেন্ডিং/প্রক্রিয়াধীন, ${activeOrdersCount}টি চলমান) এবং সম্পন্ন হয়েছে: ${completedOrdersCount}টি।`
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-500"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>{bi('New Service Order', 'নতুন অর্ডার করুন')}</span>
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {(
              [
                {
                  key: 'All',
                  en: 'Total Orders',
                  bn: 'মোট অর্ডার',
                  count: orders.length,
                  cls: 'border-slate-700 text-white',
                },
                {
                  key: 'Processing',
                  en: 'Pending / Processing',
                  bn: 'পেন্ডিং / প্রক্রিয়াধীন',
                  count: pendingOrdersCount,
                  cls: 'border-amber-500/40 text-amber-300',
                },
                {
                  key: 'Active',
                  en: 'Active / Running',
                  bn: 'চলমান (Active)',
                  count: activeOrdersCount,
                  cls: 'border-emerald-500/40 text-emerald-300',
                },
                {
                  key: 'Completed',
                  en: 'Completed',
                  bn: 'সম্পন্ন (Completed)',
                  count: completedOrdersCount,
                  cls: 'border-blue-500/40 text-blue-300',
                },
              ] as const
            ).map((box) => (
              <button
                key={box.key}
                type="button"
                onClick={() => setOrderSummaryFilter(box.key)}
                className={`rounded-xl border bg-slate-950/85 p-3 text-left transition ${
                  orderSummaryFilter === box.key
                    ? 'ring-2 ring-blue-500 ' + box.cls
                    : box.cls + ' hover:border-slate-600'
                }`}
              >
                <span className="block text-[11px] text-slate-400">{bi(box.en, box.bn)}</span>
                <span className="mt-0.5 block text-xl font-extrabold">{box.count}</span>
              </button>
            ))}
            <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/30 p-3 text-left">
              <span className="block text-[11px] text-indigo-300">
                {bi('Remaining to Complete', 'সম্পন্ন হওয়া বাকি')}
              </span>
              <span className="mt-0.5 block text-xl font-extrabold text-white">
                {remainingOrdersCount}
              </span>
            </div>
          </div>

          {orders.length > 0 && (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {orders
                .filter((o) => {
                  if (orderSummaryFilter === 'Processing') {
                    return (
                      o.status === 'Pending Verification' ||
                      o.status === 'Pending Approval' ||
                      o.status === 'Access Approved' ||
                      o.status === 'In progress' ||
                      o.status === 'Partial' ||
                      o.status === 'Flagged for Review'
                    );
                  }
                  if (orderSummaryFilter === 'Active') {
                    return o.status === 'Active/Running' || o.status === 'In progress';
                  }
                  if (orderSummaryFilter === 'Completed') return o.status === 'Completed';
                  return true;
                })
                .map((ord) => {
                  const isSafollowCard =
                    ord.provider === 'safollow' ||
                    Boolean(ord.providerOrderId) ||
                    ord.platform === 'FB Followers';
                  const qtyOrdered = Number(ord.quantity) || 0;
                  const remainsNum = Number(ord.remains ?? qtyOrdered) || 0;
                  const deliveredNum = ord.providerOrderId
                    ? Math.max(0, qtyOrdered - remainsNum)
                    : 0;
                  return (
                    <div
                      key={ord._id}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-white">{ord.orderId}</span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                              {ord.platform}
                            </span>
                          </div>
                          <p className="mt-1 flex items-center gap-1.5 font-semibold text-blue-300">
                            <PlatformIcon platform={ord.platform} size={14} />
                            <span className="truncate">{ord.serviceType}</span>
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[ord.status]}`}
                        >
                          {ord.status}
                        </span>
                      </div>

                      {isSafollowCard && qtyOrdered > 0 && (
                        <div className="grid grid-cols-4 gap-1.5 rounded-lg border border-slate-800/90 bg-slate-900/75 p-2 text-center text-[10px]">
                          <div>
                            <span className="block text-slate-400">Qty</span>
                            <strong className="text-white">{qtyOrdered.toLocaleString()}</strong>
                          </div>
                          <div>
                            <span className="block text-slate-400">Start</span>
                            <strong className="text-cyan-300">{ord.startCount || '0'}</strong>
                          </div>
                          <div>
                            <span className="block text-slate-400">Delivered</span>
                            <strong className="text-emerald-400">
                              {deliveredNum.toLocaleString()}
                            </strong>
                          </div>
                          <div>
                            <span className="block text-slate-400">Remains</span>
                            <strong className="text-amber-300">
                              {remainsNum.toLocaleString()}
                            </strong>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>
                          ৳{ord.totalBDT.toLocaleString()} · {ord.paymentMethod}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={refreshingOrderId === ord.orderId}
                            onClick={() => void handleRefreshSingleOrderStatus(ord)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-semibold text-cyan-300 hover:border-cyan-500 disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`h-2.5 w-2.5 ${
                                refreshingOrderId === ord.orderId ? 'animate-spin' : ''
                              }`}
                            />
                            <span>{bi('Refresh Status', 'রিফ্রেশ')}</span>
                          </button>
                          {ord.animationSpec?.deliverableUrl ? (
                            <a
                              href={getAnimationDownloadUrl(ord.orderId)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-emerald-400 hover:underline"
                            >
                              <Download className="h-3 w-3" />
                              <span>{bi('Video', 'ভিডিও')}</span>
                            </a>
                          ) : (
                            <a
                              href="#campaigns-table"
                              className="font-semibold text-blue-400 hover:underline"
                            >
                              {bi('Table ↓', 'বিস্তারিত ↓')}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </section>
      )}

      {/* DEDICATED VIEW 3: SERVICE PICKER (WHEN NO SPECIFIC SERVICE SELECTED YET) */}
      {activeView === 'create' && !hasFocusedService && (
        <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/85 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">
                {bi('Select an Agency Service to Open', 'যেকোনো একটি সার্ভিস বেছে নিন')}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {bi(
                  'Click any service below to open only its dedicated form and options without extra clutter.',
                  'নিচের যে সার্ভিসটি নিতে চান সেটিতে ক্লিক করুন — শুধুমাত্র সেই সার্ভিসের প্রয়োজনীয় অপশনগুলোই ওপেন হবে।'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/dashboard?view=orders')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500"
            >
              <ClipboardList className="h-3.5 w-3.5 text-blue-400" />
              <span>
                {bi(`Check My Orders (${orders.length})`, `আমার অর্ডার দেখুন (${orders.length})`)}
              </span>
            </button>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => router.push(`/dashboard?service=${encodeURIComponent(p.slug)}`)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/90 p-5 text-left transition hover:-translate-y-0.5 hover:border-blue-500/70 hover:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900">
                      <PlatformIcon platform={p.id} size={24} />
                    </span>
                    <span className="inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-bold text-blue-300">
                      {p.sub}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-white group-hover:text-blue-300">
                    {bi(p.label, p.labelBn)}
                  </h3>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-400">
                  <span>{bi('Open This Service →', 'এই সার্ভিসটি খুলুন →')}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* FOCUSED SINGLE SERVICE VIEW */}
      {activeView === 'create' && hasFocusedService && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-500/35 bg-blue-950/20 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950">
                <PlatformIcon platform={activePlatformMeta.id} size={24} />
              </span>
              <div>
                <p className="text-sm font-bold text-white">
                  {bi(activePlatformMeta.label, activePlatformMeta.labelBn)}
                </p>
                <p className="text-[11px] text-slate-400">
                  {bi(
                    'Focused workspace — showing only the options needed for this service.',
                    'শুধুমাত্র এই সার্ভিসের জন্য প্রয়োজনীয় অপশনগুলো দেখানো হচ্ছে।'
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{bi('Switch Service', 'অন্য সার্ভিস দেখুন')}</span>
            </button>
          </div>

      {/* 1. Page Access & Visual Tutorial Box (Only shown for Facebook Ads Campaign & Boost) */}
      {platform === 'Facebook Boost' && (
        <section className="rounded-2xl border border-blue-500/35 bg-slate-900/80 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300">
                <BookOpen className="h-3.5 w-3.5" />
                {bi('Step 1 · Facebook Page Access & Onboarding Tutorial', 'ধাপ ১ · ফেসবুক পেজ এক্সেস ও অনবোর্ডিং টিউটোরিয়াল')}
              </span>
              <h2 className="mt-2 text-xl font-bold text-white">
                {bi(
                  'Grant Page Advertiser / Admin Access to AM Boost Service',
                  'AM Boost Service-কে পেজের Advertiser / Admin এক্সেস দিন'
                )}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {bi(
                  'Copy our Agency Profile link below and add it under your Facebook Page → Settings → Page Access before or right after payment.',
                  'নিচের এজেন্সি প্রোফাইল লিংক কপি করে পেমেন্টের আগে বা পরে আপনার ফেসবুক পেজের Settings → Page Access-এ যুক্ত করুন।'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2">
              <Globe className="h-4 w-4 text-blue-400" />
              <code className="text-xs font-semibold text-blue-200">{settings.agencyFbLink}</code>
              <button
                type="button"
                onClick={handleCopyAgencyLink}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-500"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? bi('Copied', 'কপি হয়েছে') : bi('Copy Link', 'লিংক কপি করুন')}</span>
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              bi(
                '1. Open your Facebook Page & switch to the Page profile.',
                '১. আপনার ফেসবুক পেজ খুলুন এবং পেজ প্রোফাইলে সুইচ করুন।'
              ),
              bi(
                '2. Go to Settings & Privacy → Settings → Page Setup / Page Access.',
                '২. Settings & Privacy → Settings → Page Setup / Page Access-এ যান।'
              ),
              bi(
                '3. Click "Add New" next to People with Facebook or Task Access.',
                '৩. People with Facebook বা Task Access-এর পাশে "Add New" ক্লিক করুন।'
              ),
              bi(
                '4. Paste the AM Boost Service link above & grant Advertiser / Admin access.',
                '৪. উপরের AM Boost Service লিংক পেস্ট করে Advertiser / Admin এক্সেস দিন।'
              ),
            ].map((step) => (
              <div
                key={step}
                className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 text-xs leading-relaxed text-slate-300"
              >
                {step}
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs font-semibold text-slate-200">
              <input
                type="checkbox"
                checked={pageAccessGranted}
                onChange={(e) => setPageAccessGranted(e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 accent-blue-600"
              />
              <span>
                {bi(
                  'I have granted Page Access to the AM Boost Service Profile',
                  'আমি AM Boost Service প্রোফাইলে পেজ এক্সেস দিয়েছি'
                )}
              </span>
            </label>

            <Link href="/faq" className="text-xs font-semibold text-blue-400 hover:underline">
              {bi(
                'View Step-by-Step Visual Picture Guide & FAQs →',
                'ধাপে ধাপে ছবিসহ গাইড ও প্রশ্নোত্তর দেখুন →'
              )}
            </Link>
          </div>
        </section>
      )}

      {/* 2 & 3. Campaign & Service Order Form */}
      <form
        onSubmit={handleOrderSubmit}
        className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            {platform === 'Animation Video' ? (
              <Clapperboard className="h-5 w-5 text-fuchsia-400" />
            ) : (
              <Target className="h-5 w-5 text-blue-400" />
            )}
            <h2 className="text-xl font-bold text-white">
              {platform === 'FB Followers'
                ? bi('Order Followers, Likes & Video Views', 'ফলোয়ার, লাইক ও ভিডিও ভিউজ অর্ডার করুন')
                : platform === 'Group Promotion'
                  ? bi('Order Paid Facebook Group Promotion', 'পেইড ফেসবুক গ্রুপ প্রমোশন অর্ডার')
                  : platform === 'Animation Video'
                    ? bi(
                        'Order Animation & Facebook Reels Video',
                        'অ্যানিমেশন ও ফেসবুক রিলস ভিডিও তৈরি অর্ডার'
                      )
                    : platform === 'YouTube Boost'
                      ? bi('YouTube Video & Channel Boost Builder', 'ইউটিউব ভিডিও ও চ্যানেল বুস্ট')
                      : platform === 'TikTok Boost'
                        ? bi('TikTok Spark & Viral Boost Builder', 'টিকটক স্পার্ক ও ভাইরাল বুস্ট')
                        : platform === 'Combo Packages'
                          ? bi('Combo Packages Builder', 'কম্বো প্যাকেজ অর্ডার')
                          : bi('Facebook Ads Campaign & Boost Builder', 'ফেসবুক অ্যাডস ও বুস্ট তৈরি করুন')}
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            {budgetCalc.isFixedBDT ? (
              <>
                {bi('Fixed Agency Rate:', 'নির্ধারিত রেট:')}{' '}
                <strong className="text-emerald-300">{budgetCalc.rateLabel}</strong>
              </>
            ) : (
              <>
                {bi('Rate:', 'ডলার রেট:')} ৳{budgetCalc.usdRate}/USD · {bi('Fee:', 'ফি:')}{' '}
                {settings.agencyFeeType === 'flat'
                  ? `৳${settings.flatCommissionBDT}`
                  : `${settings.commissionFee}%`}{' '}
                · {bi('VAT:', 'ভ্যাট:')} {settings.vatPercent}%
              </>
            )}
          </span>
        </div>

        {/* FOCUSED SERVICE 1: FOLLOWERS / LIKES / VIEWS */}
        {platform === 'FB Followers' && (
          <div className="space-y-4 rounded-xl border border-cyan-500/30 bg-slate-950/85 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                {bi(
                  'Choose Follower / Reaction / View Package',
                  'ফলোয়ার, লাইক/রিঅ্যাকশন বা ভিডিও ভিউজ প্যাকেজ সিলেক্ট করুন'
                )}
              </h3>
              <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300">
                {budgetCalc.rateLabel}
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              {(
                [
                  { id: 'Followers', en: 'FB Page / Profile Followers', bn: 'ফেসবুক পেজ / প্রোফাইল ফলোয়ার' },
                  { id: 'Likes/Reactions', en: 'Post Reactions / Comments / Review', bn: 'পোস্ট লাইক, কমেন্ট ও রিভিউ' },
                  { id: 'Video Views', en: 'Video / Reels Views', bn: 'ভিডিও / রিলস ভিউজ' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setEngagementType(item.id);
                    setSelectedCatalogId('');
                  }}
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                    engagementType === item.id
                      ? 'border-cyan-400 bg-cyan-600/20 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <PlatformIcon platform="Facebook Boost" size={18} />
                  <span>{bi(item.en, item.bn)}</span>
                </button>
              ))}
            </div>

            {/* SMM-Style Collapsible Category Dropdown (Arrow + BD / Bot / Drop / Non-Drop Selector) */}
            {filteredFollowerCatalog.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">
                    {bi(
                      'Category & Follower Type (BD / Bot / Drop / Non-Drop)',
                      'ক্যাটাগরি ও ধরন বেছে নিন (বাংলাদেশি / বট / ড্রপ / নন-ড্রপ)'
                    )}
                  </span>
                  {selectedCatalogItem && (
                    <span className="text-[11px] font-semibold text-emerald-300">
                      ৳{selectedCatalogItem.priceBDT.toLocaleString()} / 1K
                    </span>
                  )}
                </div>

                {/* Trigger Box with Downward Arrow */}
                <button
                  type="button"
                  onClick={() => setFollowerMenuOpen((prev) => !prev)}
                  aria-expanded={followerMenuOpen}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-blue-500/50 bg-slate-900 px-3.5 py-2.5 text-left text-xs shadow-sm transition hover:border-blue-400"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <PlatformIcon platform="Facebook Boost" size={20} />
                    {selectedCatalogItem &&
                      (selectedCatalogItem.title.toUpperCase().startsWith('BD') ||
                        selectedCatalogItem.badge.toUpperCase().includes('BD')) && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                          BD
                        </span>
                      )}
                    <span className="truncate font-bold text-white">
                      {selectedCatalogItem
                        ? selectedCatalogItem.title
                        : bi('Select Follower / Service Category...', 'ফলোয়ার / সার্ভিস ক্যাটাগরি বেছে নিন...')}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {selectedCatalogItem?.badge && (
                      <span className="hidden rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-200 sm:inline-block">
                        {selectedCatalogItem.badge}
                      </span>
                    )}
                    {selectedCatalogItem && (
                      <span className="font-mono font-bold text-emerald-300">
                        ৳{selectedCatalogItem.priceBDT}/1K
                      </span>
                    )}
                    <ChevronDown
                      className={`h-4 w-4 text-blue-400 transition-transform duration-200 ${
                        followerMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {followerMenuOpen && (
                  <div className="space-y-2 rounded-xl border border-slate-700 bg-slate-900/95 p-2.5 shadow-xl">
                    {/* Live Search Bar Inside Dropdown */}
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={followerSearchQuery}
                        onChange={(e) => setFollowerSearchQuery(e.target.value)}
                        placeholder={bi(
                          'Search category (e.g. BD, Hidden, Vn, Non-Drop, Bot, React)...',
                          'ক্যাটাগরি খুঁজুন (যেমন: BD, Hidden, Vn, Non-Drop, Bot, React)...'
                        )}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-8 text-xs text-white placeholder-slate-500 outline-none focus:border-blue-500"
                      />
                      {followerSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setFollowerSearchQuery('')}
                          aria-label="Clear search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Quick Follower Quality Filters */}
                    <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-2">
                      {(
                        [
                          { id: 'all', en: 'All', bn: 'সবগুলো' },
                          { id: 'bd', en: 'Bangladeshi (BD)', bn: 'বাংলাদেশি ফলোয়ার' },
                          { id: 'nondrop', en: 'Non-Drop', bn: 'নন-ড্রপ' },
                          { id: 'drop', en: 'Drop', bn: 'ড্রপ' },
                          { id: 'bot', en: 'Bot Follower', bn: 'বট ফলোয়ার' },
                        ] as const
                      ).map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setFollowerQualityFilter(q.id)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                            followerQualityFilter === q.id
                              ? 'border-blue-500 bg-blue-600 text-white'
                              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {bi(q.en, q.bn)}
                        </button>
                      ))}
                    </div>

                    <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                      {filteredFollowerCatalog.map((item) => {
                        const isSelected = selectedCatalogItem?.id === item.id;
                        const isBD =
                          item.title.toUpperCase().startsWith('BD') ||
                          item.badge.toUpperCase().includes('BD');
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSelectedCatalogId(item.id);
                              setFollowerMenuOpen(false);
                            }}
                            className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                              isSelected
                                ? 'border-blue-500 bg-blue-600/20 text-white'
                                : 'border-transparent bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:bg-slate-950'
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                              <PlatformIcon platform="Facebook Boost" size={18} />
                              {isBD && (
                                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                                  BD
                                </span>
                              )}
                              <span className="truncate font-semibold">{item.title}</span>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {item.badge && (
                                <span className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                                  {item.badge}
                                </span>
                              )}
                              <span className="font-mono font-bold text-emerald-300">
                                ৳{item.priceBDT}/1K
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedCatalogItem?.description && (
                  <p className="rounded-lg border border-blue-500/25 bg-blue-500/10 px-3 py-2 text-[11px] text-blue-200">
                    {selectedCatalogItem.description}
                  </p>
                )}
              </div>
            )}

            <div>
              <span className="mb-2 block text-xs font-medium text-slate-300">
                {bi('Select Quantity (1K – 20K+) or Enter Custom Amount', 'পরিমাণ সিলেক্ট করুন (১কে – ২০কে+) অথবা নিজে লিখুন')}
              </span>
              <div className="flex flex-wrap gap-2">
                {FOLLOWER_PRESETS.map((preset) => {
                  const selected = Number(followerQuantity) === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setFollowerQuantity(String(preset.value))}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                        selected
                          ? 'border-blue-500 bg-blue-600 text-white'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {preset.label} ({preset.value.toLocaleString()})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {bi(
                    `Exact Quantity (${(selectedCatalogItem?.minQty || 100).toLocaleString()} – ${(selectedCatalogItem?.maxQty || 1000000).toLocaleString()}) *`,
                    `সঠিক পরিমাণ (${(selectedCatalogItem?.minQty || 100).toLocaleString()} – ${(selectedCatalogItem?.maxQty || 1000000).toLocaleString()}) *`
                  )}
                </label>
                <input
                  type="number"
                  min={selectedCatalogItem?.minQty || 100}
                  max={selectedCatalogItem?.maxQty || 1000000}
                  step={50}
                  required
                  value={followerQuantity}
                  onChange={(e) => setFollowerQuantity(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {bi(
                    'Target Facebook Page, Profile, or Post/Video Link *',
                    'কোন আইডি / পেজ / ভিডিওতে নিবেন তার লিংক পেস্ট করুন *'
                  )}
                </label>
                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="url"
                    required
                    value={postUrl}
                    onChange={(e) => setPostUrl(e.target.value)}
                    placeholder={bi(
                      'Paste Facebook profile / page / video link...',
                      'ফেসবুক প্রোফাইল, পেজ বা ভিডিও লিংক এখানে দিন...'
                    )}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FOCUSED SERVICE 2: PAID GROUP PROMOTION */}
        {platform === 'Group Promotion' && (
          <div className="space-y-4 rounded-xl border border-emerald-500/30 bg-slate-950/85 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PlatformIcon platform="Group Promotion" size={20} />
                <h3 className="text-sm font-bold text-white">
                  {bi('Paid Facebook Group Promotion Details', 'পেইড ফেসবুক গ্রুপ প্রমোশন তথ্য')}
                </h3>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                {budgetCalc.rateLabel}
              </span>
            </div>

            {activePlatformCatalog.length > 0 && (
              <div className="grid gap-2.5 sm:grid-cols-3">
                {activePlatformCatalog.map((item) => {
                  const active = selectedCatalogItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedCatalogId(item.id)}
                      className={`flex flex-col justify-between rounded-xl border p-3 text-left text-xs transition ${
                        active
                          ? 'border-emerald-400 bg-emerald-600/20 text-white'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            {item.badge || 'Group Promo'}
                          </span>
                          <span className="font-mono font-extrabold text-emerald-300">
                            ৳{item.priceBDT.toLocaleString()}
                            {item.unit === 'per_post' ? '/Post' : ''}
                          </span>
                        </div>
                        <p className="mt-1.5 font-bold text-white">{item.title}</p>
                        {item.description && (
                          <p className="mt-1 text-[11px] text-slate-400">{item.description}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {[1, 3, 5, 10, 20].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setGroupPostCount(String(cnt))}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                    Number(groupPostCount) === cnt
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {cnt} {bi('Groups / Shares', 'টি গ্রুপ শেয়ার')}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {bi('Number of Groups *', 'কতটি গ্রুপে প্রমোট করবেন *')}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={groupPostCount}
                  onChange={(e) => setGroupPostCount(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {bi('Target Group Niche / Category', 'গ্রুপ ক্যাটাগরি / নিশ')}
                </label>
                <input
                  type="text"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  placeholder="e.g. Buy & Sell / Job Group / Foodies"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {bi('Post Link to Share *', 'শেয়ার করার পোস্টের লিংক *')}
                </label>
                <input
                  type="url"
                  required
                  value={postUrl}
                  onChange={(e) => setPostUrl(e.target.value)}
                  placeholder="https://facebook.com/..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* FOCUSED SERVICE 3: ANIMATION & FACEBOOK REELS VIDEO MAKING */}
        {platform === 'Animation Video' && (
          <div className="space-y-4 rounded-xl border border-fuchsia-500/30 bg-slate-950/85 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PlatformIcon platform="Animation Video" size={20} />
                <h3 className="text-sm font-bold text-white">
                  {bi(
                    'Animation & Facebook Reels Video Production',
                    'কাস্টম অ্যানিমেশন ও ফেসবুক রিলস ভিডিও তৈরি'
                  )}
                </h3>
              </div>
              <span className="rounded-full bg-fuchsia-500/15 px-3 py-1 text-xs font-semibold text-fuchsia-300">
                {budgetCalc.rateLabel}
              </span>
            </div>

            {activePlatformCatalog.length > 0 && (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {activePlatformCatalog.map((item) => {
                  const active = selectedCatalogItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedCatalogId(item.id);
                        setVideoStyle(item.title);
                      }}
                      className={`rounded-xl border p-3 text-left text-xs transition ${
                        active
                          ? 'border-fuchsia-400 bg-fuchsia-600/20 text-white'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-fuchsia-500/15 px-2 py-0.5 text-[10px] font-bold text-fuchsia-300">
                          {item.badge || 'Custom Video'}
                        </span>
                        <span className="font-mono font-bold text-emerald-300">
                          ৳{item.priceBDT.toLocaleString()}
                          {item.unit === 'per_min' ? '/min' : ''}
                        </span>
                      </div>
                      <p className="mt-1.5 font-bold text-white">{item.title}</p>
                      {item.description && (
                        <p className="mt-1 text-[11px] text-slate-400">{item.description}</p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {bi('Video Style (কেমন ভিডিও) *', 'কেমন ভিডিও বানিয়ে নিবেন *')}
                </label>
                <select
                  value={videoStyle}
                  onChange={(e) => setVideoStyle(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-fuchsia-500"
                >
                  {VIDEO_STYLES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {bi('Video Category (কি ধরনের) *', 'কি ধরনের ভিডিও (রিলস/অ্যাড) *')}
                </label>
                <select
                  value={videoCategory}
                  onChange={(e) => setVideoCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-fuchsia-500"
                >
                  {VIDEO_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {bi('Duration in Minutes (কত মিনিট) *', 'কত মিনিটের ভিডিও *')}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0.5}
                    max={30}
                    step={0.5}
                    required
                    value={videoDurationMin}
                    onChange={(e) => setVideoDurationMin(e.target.value)}
                    className="w-24 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm font-bold text-white outline-none focus:border-fuchsia-500"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {['0.5', '1', '2', '3', '5'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setVideoDurationMin(m)}
                        className={`rounded-lg border px-2 py-1 text-xs font-semibold ${
                          videoDurationMin === m
                            ? 'border-fuchsia-500 bg-fuchsia-600 text-white'
                            : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {bi(
                    'Video Topic / Script / Text Details *',
                    'ভিডিওর বিষয়বস্তু / স্ক্রিপ্ট / লেখা (বিস্তারিত) *'
                  )}
                </label>
                <textarea
                  rows={3}
                  required
                  value={scriptNotes}
                  onChange={(e) => setScriptNotes(e.target.value)}
                  placeholder={bi(
                    'Describe what text, voiceover, product details, or call-to-action should appear in your animation/Reel...',
                    'আপনার ভিডিও বা ফেসবুক রিলসে কী কী লেখা, ভয়েসওভার বা পণ্যের বিবরণ থাকবে তা লিখুন...'
                  )}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-fuchsia-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {bi(
                    'Reference Video / Brand Page URL (Optional)',
                    'রেফারেন্স ভিডিও বা পেজের লিংক (ঐচ্ছিক)'
                  )}
                </label>
                <input
                  type="url"
                  value={postUrl}
                  onChange={(e) => setPostUrl(e.target.value)}
                  placeholder="https://facebook.com/your-page (optional)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-fuchsia-500"
                />
                <p className="mt-2 text-[11px] text-slate-400">
                  {bi(
                    'Once completed, a Download button will appear right inside your Campaigns table so you can post it anywhere!',
                    'ভিডিও তৈরি হয়ে গেলে নিচের অর্ডার টেবিলে সরাসরি ডাউনলোড বাটন চলে আসবে — সেখান থেকে ডাউনলোড করে যেকোনো জায়গায় পোস্ট করতে পারবেন।'
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* BOOST & COMBO CAMPAIGN FIELDS (Hidden for Fixed Packages) */}
        {platform !== 'FB Followers' &&
          platform !== 'Group Promotion' &&
          platform !== 'Animation Video' && (
            <>
              {/* Dynamic Combo Packages Selector */}
              {platform === 'Combo Packages' && (
                <div className="space-y-3 rounded-xl border border-indigo-500/35 bg-indigo-950/20 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Layers className="h-4 w-4 text-indigo-400" />
                    <span>{bi('Select a Dynamic Combo Package', 'কম্বো প্যাকেজ সিলেক্ট করুন')}</span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    {activeCombos.map((combo) => {
                      const active = selectedCombo?.id === combo.id;
                      const comboPricing = calculateDynamicBDT(
                        combo.baseUSD,
                        settings,
                        appliedPromo?.discountPercent || 0
                      );
                      return (
                        <button
                          key={combo.id}
                          type="button"
                          onClick={() => setSelectedComboId(combo.id)}
                          className={`rounded-xl border p-3.5 text-left transition ${
                            active
                              ? 'border-indigo-400 bg-indigo-600/20 text-white'
                              : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-indigo-300">
                              ${combo.baseUSD} USD · {combo.durationDays}d
                            </span>
                            <span className="font-extrabold text-emerald-400">
                              ৳{comboPricing.totalBDT.toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-bold text-white">{combo.name}</p>
                          <p className="mt-1 text-[11px] text-slate-400">{combo.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Admin-Configured Service Package Selector for Boost Platforms */}
              {platform !== 'Combo Packages' && activePlatformCatalog.length > 0 && (
                <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/85 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <PlatformIcon platform={platform} size={18} />
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                        {bi(
                          `Choose ${platform} Tier / Option`,
                          `${platform}-এর ধরন / প্যাকেজ বেছে নিন`
                        )}
                      </span>
                    </div>
                    {selectedCatalogItem && (
                      <span className="text-xs font-semibold text-blue-300">
                        {selectedCatalogItem.unit === 'fixed_bdt' && selectedCatalogItem.priceBDT > 0
                          ? `৳${selectedCatalogItem.priceBDT.toLocaleString()} Fixed`
                          : bi('Dynamic USD Budget', 'ডায়নামিক USD রেট')}
                      </span>
                    )}
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {activePlatformCatalog.map((item) => {
                      const active = selectedCatalogItem?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedCatalogId(item.id);
                            setServiceType(item.title);
                          }}
                          className={`rounded-xl border p-3 text-left text-xs transition ${
                            active
                              ? 'border-blue-500 bg-blue-600/20 text-white'
                              : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-bold text-blue-300">
                              <PlatformIcon platform={platform} size={14} />
                              <span>{item.badge || platform}</span>
                            </span>
                            <span className="font-mono font-bold text-emerald-300">
                              {item.unit === 'fixed_bdt' && item.priceBDT > 0
                                ? `৳${item.priceBDT.toLocaleString()}`
                                : 'USD'}
                            </span>
                          </div>
                          <p className="mt-1.5 font-bold text-white">{item.title}</p>
                          {item.description && (
                            <p className="mt-1 text-[11px] text-slate-400">{item.description}</p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Facebook Boost Post Official Replica Form */}
              {platform === 'Facebook Boost' ? (
                <div className="space-y-5">
                  {/* 1. Post / Page Link */}
                  <div className="rounded-xl border border-blue-500/35 bg-slate-950/90 p-4 sm:p-5">
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-blue-300">
                      {bi(
                        '1. Facebook Post / Video / Page Link *',
                        '১. ফেসবুক পোস্ট / ভিডিও / পেজ লিংক *'
                      )}
                    </label>
                    <div className="relative">
                      <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-400" />
                      <input
                        type="url"
                        required
                        value={postUrl}
                        onChange={(e) => setPostUrl(e.target.value)}
                        placeholder="https://www.facebook.com/yourpage/posts/..."
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* 2. Goal / Objective (Radio Cards) */}
                  <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/85 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">
                        {bi('2. Goal / Objective (What results would you like?)', '২. বুস্টের গোল / লক্ষ্য বেছে নিন')}
                      </h3>
                      <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-blue-300">
                        {bi('Meta Ads Manager Style', 'অফিশিয়াল ফেসবুক বুস্ট অপশন')}
                      </span>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {FB_GOAL_OPTIONS.map((g) => {
                        const selected = fbGoal === g.id;
                        return (
                          <label
                            key={g.id}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                              selected
                                ? 'border-blue-500 bg-blue-600/20 text-white shadow-sm'
                                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <input
                              type="radio"
                              name="fbGoal"
                              checked={selected}
                              onChange={() => {
                                setFbGoal(g.id);
                                setObjective(g.objective);
                                setFbCtaButton(g.defaultCta);
                                setServiceType(g.id);
                              }}
                              className="mt-1 h-4 w-4 shrink-0 accent-blue-500"
                            />
                            <div className="min-w-0">
                              <span className="block text-xs font-bold leading-snug">
                                {bi(g.labelEn, g.labelBn)}
                              </span>
                              <span className="mt-0.5 block text-[11px] leading-snug text-slate-400">
                                {bi(g.descEn, g.descBn)}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {fbGoal === 'Get more website visitors' && (
                      <div className="pt-1">
                        <label className="mb-1 block text-xs font-semibold text-cyan-300">
                          {bi('Website URL (for Visit Website / Shop Now)', 'ওয়েবসাইট বা ল্যান্ডিং পেজের লিংক (ঐচ্ছিক)')}
                        </label>
                        <input
                          type="url"
                          value={fbWebsiteUrl}
                          onChange={(e) => setFbWebsiteUrl(e.target.value)}
                          placeholder="https://yourwebsite.com/offer"
                          className="w-full rounded-xl border border-cyan-500/40 bg-slate-900 px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                        />
                      </div>
                    )}

                    {fbGoal === 'Get more calls' && (
                      <div className="pt-1">
                        <label className="mb-1 block text-xs font-semibold text-emerald-300">
                          {bi('Business Phone Number (for Call Now button)', 'ব্যবসার ফোন নম্বর (Call Now বাটনের জন্য)')}
                        </label>
                        <input
                          type="tel"
                          value={fbPhoneNumber}
                          onChange={(e) => setFbPhoneNumber(e.target.value)}
                          placeholder="+8801XXXXXXXXX"
                          className="w-full rounded-xl border border-emerald-500/40 bg-slate-900 px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-400"
                        />
                      </div>
                    )}
                  </div>

                  {/* 3, 4 & 5: Action Button (CTA), Special Ad Category & Advantage+ Offer Details */}
                  <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-950/85 p-4 sm:grid-cols-2 sm:p-5">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-200">
                        {bi('3. Action Button (CTA)', '৩. অ্যাকশন বাটন (Button CTA)')}
                      </label>
                      <select
                        value={fbCtaButton}
                        onChange={(e) => setFbCtaButton(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                      >
                        {FB_CTA_OPTIONS.map((cta) => (
                          <option key={cta} value={cta}>
                            {cta}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-200">
                        {bi('4. Special Ad Category', '৪. স্পেশাল অ্যাড ক্যাটাগরি')}
                      </label>
                      <select
                        value={fbSpecialCategory}
                        onChange={(e) => setFbSpecialCategory(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                      >
                        {FB_SPECIAL_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-xs font-bold text-slate-200">
                        {bi(
                          '5. Advantage+ Creative / Offer Details & Ad Notes (Optional)',
                          '৫. অ্যাডভান্টেজ+ ক্রিয়েটিভ / অফার বিবরণ ও নির্দেশনা (ঐচ্ছিক)'
                        )}
                      </label>
                      <textarea
                        rows={2}
                        value={fbOfferText}
                        onChange={(e) => setFbOfferText(e.target.value)}
                        placeholder={bi(
                          'e.g. Discount offer highlight, welcome greeting message, or specific instructions for Admin...',
                          'যেমন: ২০% ছাড় অফার হাইলাইট করুন, বা অ্যাডমিনের জন্য বিশেষ কোনো নির্দেশনা থাকলে লিখুন...'
                        )}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                /* Objective, Sub-service, and URL for YouTube / TikTok / Combo */
                <div className="grid gap-4 lg:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      {platform === 'YouTube Boost'
                        ? bi('YouTube Campaign Goal', 'ইউটিউব ক্যাম্পেইনের লক্ষ্য')
                        : platform === 'TikTok Boost'
                          ? bi('TikTok Campaign Goal', 'টিকটক ক্যাম্পেইনের লক্ষ্য')
                          : bi('Campaign Objective', 'ক্যাম্পেইনের লক্ষ্য')}
                    </label>
                    <select
                      value={objective}
                      onChange={(e) => setObjective(e.target.value as CampaignObjective)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                    >
                      {(
                        PLATFORM_OBJECTIVE_OPTIONS[
                          (platform in PLATFORM_OBJECTIVE_OPTIONS
                            ? platform
                            : 'Facebook Boost') as keyof typeof PLATFORM_OBJECTIVE_OPTIONS
                        ] || PLATFORM_OBJECTIVE_OPTIONS['Facebook Boost']
                      ).map((obj) => (
                        <option key={obj.value} value={obj.value}>
                          {bi(obj.en, obj.bn)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      {platform === 'YouTube Boost'
                        ? bi('YouTube Boost Format', 'ইউটিউব বুস্ট ধরন')
                        : platform === 'TikTok Boost'
                          ? bi('TikTok Boost Format', 'টিকটক বুস্ট ধরন')
                          : bi('Format / Package Note', 'ফরম্যাট / প্যাকেজ নোট')}
                    </label>
                    {platform === 'YouTube Boost' || platform === 'TikTok Boost' ? (
                      <select
                        value={serviceType}
                        onChange={(e) => setServiceType(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                      >
                        {PLATFORM_FORMAT_PRESETS[platform].map((fmt) => (
                          <option key={fmt} value={fmt}>
                            {fmt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={
                          platform === 'Combo Packages' && selectedCombo
                            ? selectedCombo.name
                            : serviceType
                        }
                        disabled={platform === 'Combo Packages'}
                        onChange={(e) => setServiceType(e.target.value)}
                        placeholder={bi('Package / Format', 'প্যাকেজ / ফরম্যাট')}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500 disabled:opacity-70"
                      />
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      {platform === 'YouTube Boost'
                        ? bi('YouTube Video / Shorts / Channel URL *', 'ইউটিউব ভিডিও / শর্টস / চ্যানেল লিংক *')
                        : platform === 'TikTok Boost'
                          ? bi('TikTok Video / Profile URL *', 'টিকটক ভিডিও / প্রোফাইল লিংক *')
                          : bi('Target Post / Page URL *', 'পোস্ট / পেজ লিংক *')}
                    </label>
                    <div className="relative">
                      <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        type="url"
                        required
                        value={postUrl}
                        onChange={(e) => setPostUrl(e.target.value)}
                        placeholder={
                          platform === 'YouTube Boost'
                            ? 'https://www.youtube.com/watch?v=...'
                            : platform === 'TikTok Boost'
                              ? 'https://www.tiktok.com/@username/video/...'
                              : 'https://www.facebook.com/...'
                        }
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

        {/* Detailed Audience Targeting */}
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 sm:p-5">
          <h3 className="text-sm font-bold text-white">
            {bi('Detailed Audience Targeting', 'বিস্তারিত অডিয়েন্স টার্গেটিং')}
          </h3>

          <div>
            <span className="mb-2 block text-xs font-medium text-slate-400">
              {bi('Target Countries (Click to toggle)', 'টার্গেট দেশ (সিলেক্ট করতে ক্লিক করুন)')}
            </span>
            <div className="flex flex-wrap gap-2">
              {(settings.audienceConfig?.countries?.length
                ? settings.audienceConfig.countries
                : COUNTRY_PRESETS
              ).map((country) => {
                const selected = selectedCountries.includes(country);
                return (
                  <button
                    key={country}
                    type="button"
                    onClick={() => toggleCountry(country)}
                    className={`rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                      selected
                        ? 'border-blue-500 bg-blue-600 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {country}
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 flex max-w-sm gap-2">
              <input
                type="text"
                value={customCountry}
                onChange={(e) => setCustomCountry(e.target.value)}
                placeholder="Add another country..."
                className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={addCustomCountry}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
              >
                Add
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Specific City / Area', 'নির্দিষ্ট শহর / এলাকা')}
              </label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Dhaka, Mirpur, Sylhet"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Min Age', 'সর্বনিম্ন বয়স')}
              </label>
              <input
                type="number"
                min={13}
                max={65}
                value={ageMin}
                onChange={(e) => setAgeMin(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Max Age', 'সর্বোচ্চ বয়স')}
              </label>
              <input
                type="number"
                min={18}
                max={100}
                value={ageMax}
                onChange={(e) => setAgeMax(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Gender', 'লিঙ্গ (Gender)')}
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as TargetGender)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
              >
                <option value="All">{bi('All Genders', 'সকল (নারী-পুরুষ)')}</option>
                <option value="Men">{bi('Men', 'শুধু পুরুষ')}</option>
                <option value="Women">{bi('Women', 'শুধু নারী')}</option>
              </select>
            </div>
          </div>

          {/* Searchable Meta Ads Manager Audience Targeting Picker */}
          <div className="space-y-3 rounded-xl border border-blue-500/25 bg-slate-900/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="block text-xs font-bold text-white">
                  {bi(
                    'Detailed Targeting (Interests, Demographics & Behaviors)',
                    'বিস্তারিত অডিয়েন্স টার্গেটিং (ইন্টারেস্ট ও ক্যাটাগরি সার্চ)'
                  )}
                </span>
                <span className="text-[11px] text-slate-400">
                  {bi(
                    `${META_TARGETING_KEYWORDS.length}+ Facebook Ads keywords · Click any keyword to select or type your own and press Enter`,
                    `${META_TARGETING_KEYWORDS.length}+ ফেসবুক টার্গেটিং কিওয়ার্ড · খুঁজুন, ক্লিক করে যোগ করুন বা নিজে লিখে Enter চাপুন`
                  )}
                </span>
              </div>
              <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-bold text-blue-300">
                {selectedKeywordList.length} {bi('Selected', 'সিলেক্টেড')}
              </span>
            </div>

            {/* Selected Removable Chips Box */}
            <div className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 p-2.5">
              {selectedKeywordList.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {bi(
                    'No targeting keywords selected yet. Search below or add a custom keyword.',
                    'এখনো কোনো কিওয়ার্ড সিলেক্ট করা হয়নি। নিচ থেকে খুঁজুন অথবা কাস্টম যোগ করুন।'
                  )}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedKeywordList.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/40 bg-blue-600/20 px-2.5 py-1 text-xs font-semibold text-blue-100"
                    >
                      <span>{kw}</span>
                      <button
                        type="button"
                        onClick={() => removeKeyword(kw)}
                        aria-label={`Remove ${kw}`}
                        className="rounded-full p-0.5 text-blue-300 hover:bg-blue-500/30 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Live Search + Custom Enter Add */}
            <div className="grid gap-2.5 sm:grid-cols-[1.4fr_1fr]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={keywordSearch}
                  onChange={(e) => setKeywordSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (keywordSearch.trim() && filteredTargetingKeywords.length === 0) {
                        appendKeyword(keywordSearch);
                        setKeywordSearch('');
                      } else if (filteredTargetingKeywords.length > 0) {
                        appendKeyword(filteredTargetingKeywords[0].keyword);
                      }
                    }
                  }}
                  placeholder={bi(
                    'Search targeting keywords (e.g. job, fashion, gadget, saree)...',
                    'টার্গেটিং কিওয়ার্ড খুঁজুন (যেমন: job, fashion, gadget, saree)...'
                  )}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-8 text-xs text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />
                {keywordSearch && (
                  <button
                    type="button"
                    onClick={() => setKeywordSearch('')}
                    aria-label="Clear keyword search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInterestInput}
                  onChange={(e) => setCustomInterestInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (customInterestInput.trim()) {
                        appendKeyword(customInterestInput);
                        setCustomInterestInput('');
                      }
                    }
                  }}
                  placeholder={bi(
                    'Or type custom keyword & press Enter...',
                    'অথবা কাস্টম কিওয়ার্ড লিখে Enter চাপুন...'
                  )}
                  className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customInterestInput.trim()) {
                      appendKeyword(customInterestInput);
                      setCustomInterestInput('');
                    }
                  }}
                  className="shrink-0 rounded-xl border border-blue-500/40 bg-blue-600/20 px-3 py-2 text-xs font-bold text-blue-200 hover:bg-blue-600/35"
                >
                  + {bi('Add', 'যোগ')}
                </button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setKeywordCategory('all')}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  keywordCategory === 'all'
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                }`}
              >
                All ({META_TARGETING_KEYWORDS.length})
              </button>
              {META_TARGETING_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setKeywordCategory(cat.id)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    keywordCategory === cat.id
                      ? 'border-blue-500 bg-blue-600 text-white'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {cat.shortLabel}
                </button>
              ))}
            </div>

            {/* Scrollable Matching Keywords Dropdown / Grid */}
            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/90 p-2">
              {filteredTargetingKeywords.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-3 text-xs text-slate-400">
                  <span>
                    {bi(
                      `No preset matched "${keywordSearch}". Add it as a custom keyword:`,
                      `"${keywordSearch}" পাওয়া যায়নি। কাস্টম কিওয়ার্ড হিসেবে যোগ করুন:`
                    )}
                  </span>
                  {keywordSearch.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        appendKeyword(keywordSearch);
                        setKeywordSearch('');
                      }}
                      className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white hover:bg-blue-500"
                    >
                      + Add &quot;{keywordSearch.trim()}&quot;
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredTargetingKeywords.map((item) => {
                    const isSelected = selectedKeywordList.some(
                      (s) => s.toLowerCase() === item.keyword.toLowerCase()
                    );
                    const catMeta = META_TARGETING_CATEGORIES.find(
                      (c) => c.id === item.categoryId
                    );
                    return (
                      <button
                        key={`${item.categoryId}-${item.keyword}`}
                        type="button"
                        onClick={() =>
                          isSelected ? removeKeyword(item.keyword) : appendKeyword(item.keyword)
                        }
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                          isSelected
                            ? 'border-blue-500 bg-blue-600/20 text-white'
                            : 'border-slate-800 bg-slate-900/90 text-slate-200 hover:border-blue-500/50 hover:bg-slate-800/80'
                        }`}
                      >
                        <span className="truncate font-medium">
                          {isSelected ? '✓ ' : '+ '}
                          {item.keyword}
                        </span>
                        {catMeta && (
                          <span
                            className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${catMeta.badgeClass}`}
                          >
                            {catMeta.shortLabel}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Budget & Duration Calculator */}
        <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 sm:grid-cols-2 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                <Calculator className="h-4 w-4 text-blue-400" />
                {bi('7. Budget, Duration & Placements', '৭. বাজেট, সময়সীমা ও প্লেসমেন্ট')}
              </span>
              {platform !== 'Combo Packages' && (
                <div className="flex flex-wrap items-center gap-2">
                  {platform === 'Facebook Boost' && (
                    <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setFbBudgetMode('total')}
                        className={`rounded-md px-2 py-1 font-semibold ${
                          fbBudgetMode === 'total'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400'
                        }`}
                      >
                        {bi('Total Budget', 'মোট বাজেট')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFbBudgetMode('daily')}
                        className={`rounded-md px-2 py-1 font-semibold ${
                          fbBudgetMode === 'daily'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400'
                        }`}
                      >
                        {bi('Daily Budget', 'দৈনিক বাজেট')}
                      </button>
                    </div>
                  )}
                  <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setBudgetCurrency('USD')}
                      className={`rounded-md px-2.5 py-1 font-semibold ${
                        budgetCurrency === 'USD' ? 'bg-blue-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      USD ($)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBudgetCurrency('BDT')}
                      className={`rounded-md px-2.5 py-1 font-semibold ${
                        budgetCurrency === 'BDT' ? 'bg-blue-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      BDT (৳)
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  {platform === 'Combo Packages'
                    ? 'Combo Base (USD)'
                    : platform === 'Facebook Boost' && fbBudgetMode === 'daily'
                      ? `Daily Budget (${budgetCurrency})`
                      : `Total Budget (${budgetCurrency})`}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  disabled={platform === 'Combo Packages'}
                  value={
                    platform === 'Combo Packages' && selectedCombo
                      ? String(selectedCombo.baseUSD)
                      : budgetInput
                  }
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-white outline-none focus:border-blue-500 disabled:opacity-70"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Duration (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  required
                  disabled={platform === 'Combo Packages'}
                  value={
                    platform === 'Combo Packages' && selectedCombo
                      ? String(selectedCombo.durationDays)
                      : durationDays
                  }
                  onChange={(e) => setDurationDays(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-white outline-none focus:border-blue-500 disabled:opacity-70"
                />
              </div>
            </div>

            {platform === 'Facebook Boost' && (
              <>
                {/* Quick Duration Pills */}
                <div>
                  <span className="mb-1.5 block text-[11px] font-medium text-slate-400">
                    {bi('Quick Duration Presets', 'দ্রুত দিন সিলেক্ট করুন')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {FB_DURATION_PRESETS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDurationDays(String(d))}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          Number(durationDays) === d
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {d} {bi('days', 'দিন')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Placements Checkboxes */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                  <span className="mb-2 block text-xs font-bold text-slate-200">
                    {bi('8. Ad Placements (Where your ad will appear)', '৮. প্লেসমেন্ট (কোথায় অ্যাড দেখাবে)')}
                  </span>
                  <div className="flex flex-wrap gap-3">
                    {FB_PLACEMENTS.map((pl) => {
                      const checked = fbPlacements.includes(pl);
                      return (
                        <label
                          key={pl}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setFbPlacements((prev) => {
                                if (e.target.checked) {
                                  return Array.from(new Set([...prev, pl]));
                                }
                                const next = prev.filter((item) => item !== pl);
                                return next.length > 0 ? next : [pl];
                              });
                            }}
                            className="h-3.5 w-3.5 accent-blue-500"
                          />
                          <span>{pl}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Scheduling & Daily Budget + Reseller Client Tag */}
            <div className="grid gap-3 border-t border-slate-800 pt-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 flex items-center gap-1 text-[11px] text-slate-400">
                  <Calendar className="h-3 w-3" /> Start Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  {platform === 'Facebook Boost' && fbBudgetMode === 'total'
                    ? bi('Target Daily Budget (Auto-Synced USD)', 'দৈনিক বাজেট (অটো-সিঙ্ক USD)')
                    : bi('Target Daily Budget (USD)', 'টার্গেট দৈনিক বাজেট (USD)')}
                </label>
                <input
                  type="number"
                  min={0.5}
                  step="0.5"
                  value={syncedDailyBudgetUSD}
                  onChange={(e) => handleDailyBudgetDirectChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Initial Schedule
                </label>
                <select
                  value={scheduleStatus}
                  onChange={(e) => setScheduleStatus(e.target.value as ScheduleStatus)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-blue-500"
                >
                  <option value="Active">Active</option>
                  <option value="Paused">Paused</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Client Tag (Optional · Reseller / Sub-Agency Label)
                </label>
                <input
                  type="text"
                  value={clientTag}
                  onChange={(e) => setClientTag(e.target.value)}
                  placeholder="e.g. Client: Apex Fashion"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Attached Ad Copy (Optional)
                </label>
                <input
                  type="text"
                  value={attachedAdCopy}
                  onChange={(e) => setAttachedAdCopy(e.target.value)}
                  placeholder="Generated from AI above or custom notes..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/90 p-4 text-xs">
            <div className="mb-2 flex items-center justify-between rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2">
              <span className="font-semibold text-blue-200">
                {bi('Estimated Total Reach', 'আনুমানিক মোট রিচ')}
              </span>
              <span className="font-bold text-white">
                {Math.round(budgetCalc.budgetUSD * 1700).toLocaleString()} –{' '}
                {Math.round(budgetCalc.budgetUSD * 3800).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Ad Spend (USD Equivalent)</span>
              <span className="font-semibold text-white">
                ${budgetCalc.budgetUSD.toFixed(2)} (${syncedDailyBudgetUSD.toFixed(2)}/day)
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Base Cost (৳{budgetCalc.usdRate}/USD)</span>
              <span>৳{budgetCalc.baseBDT.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>
                Agency Fee (
                {settings.agencyFeeType === 'flat'
                  ? `Flat ৳${settings.flatCommissionBDT}`
                  : `${settings.commissionFee}%`}
                )
              </span>
              <span>৳{budgetCalc.feeBDT.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>System VAT ({settings.vatPercent}%)</span>
              <span>৳{budgetCalc.vatBDT.toLocaleString()}</span>
            </div>
            {budgetCalc.resellerDiscountBDT > 0 && (
              <div className="flex justify-between font-semibold text-indigo-300">
                <span>Reseller Discount ({budgetCalc.resellerPct}% OFF)</span>
                <span>- ৳{budgetCalc.resellerDiscountBDT.toLocaleString()}</span>
              </div>
            )}
            {budgetCalc.discountBDT > 0 && (
              <div className="flex justify-between font-semibold text-emerald-400">
                <span>
                  Promo ({appliedPromo?.code} · {appliedPromo?.discountPercent}% OFF)
                </span>
                <span>- ৳{budgetCalc.discountBDT.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-800 pt-2 text-base font-bold text-white">
              <span>{bi('Total BDT Payable', 'সর্বমোট প্রদেয় টাকা')}</span>
              <span className="text-blue-400">৳{budgetCalc.totalBDT.toLocaleString()}</span>
            </div>

            <div className="pt-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (e.g. AMBOOST20)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-2.5 font-mono text-xs uppercase text-white outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="button"
                  disabled={promoLoading}
                  onClick={() => void handleApplyPromo()}
                  className="rounded-lg border border-blue-500/50 bg-blue-600/20 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-600/30 disabled:opacity-50"
                >
                  {promoLoading ? '...' : 'Apply'}
                </button>
              </div>
              {promoFeedback && (
                <p
                  className={`mt-1 text-[11px] ${
                    appliedPromo ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {promoFeedback}
                </p>
              )}
            </div>
          </div>
        </div>
            </>
        )}

        {/* Fixed Package Summary Box (Followers / Group Promo / Animation Video) */}
        {(platform === 'FB Followers' ||
          platform === 'Group Promotion' ||
          platform === 'Animation Video') && (
          <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 sm:grid-cols-2 sm:p-5">
            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-300">
                {bi('Client / Project Label (Optional)', 'ক্লায়েন্ট / প্রজেক্ট নোট (ঐচ্ছিক)')}
              </label>
              <input
                type="text"
                value={clientTag}
                onChange={(e) => setClientTag(e.target.value)}
                placeholder="e.g. Page Growth / Reels Batch #1"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
              />
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (e.g. AMBOOST20)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 py-1.5 pl-8 pr-2.5 font-mono text-xs uppercase text-white outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="button"
                  disabled={promoLoading}
                  onClick={() => void handleApplyPromo()}
                  className="rounded-lg border border-blue-500/50 bg-blue-600/20 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-600/30 disabled:opacity-50"
                >
                  {promoLoading ? '...' : bi('Apply', 'প্রয়োগ')}
                </button>
              </div>
              {promoFeedback && (
                <p
                  className={`text-[11px] ${
                    appliedPromo ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {promoFeedback}
                </p>
              )}
            </div>

            <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/90 p-4 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>{bi('Package Rate', 'প্যাকেজ রেট')}</span>
                <span className="font-semibold text-white">{budgetCalc.rateLabel}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>{bi('Package Subtotal', 'প্যাকেজ মূল্য')}</span>
                <span>৳{budgetCalc.baseBDT.toLocaleString()}</span>
              </div>
              {budgetCalc.resellerDiscountBDT > 0 && (
                <div className="flex justify-between font-semibold text-indigo-300">
                  <span>Reseller Discount ({budgetCalc.resellerPct}% OFF)</span>
                  <span>- ৳{budgetCalc.resellerDiscountBDT.toLocaleString()}</span>
                </div>
              )}
              {budgetCalc.discountBDT > 0 && (
                <div className="flex justify-between font-semibold text-emerald-400">
                  <span>
                    Promo ({appliedPromo?.code} · {appliedPromo?.discountPercent}% OFF)
                  </span>
                  <span>- ৳{budgetCalc.discountBDT.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-800 pt-2 text-base font-bold text-white">
                <span>{bi('Total BDT Payable', 'সর্বমোট প্রদেয় টাকা')}</span>
                <span className="text-emerald-400">৳{budgetCalc.totalBDT.toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}

        {/* Payment & Verification (including 1-Click Wallet Pay) */}
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <CreditCard className="h-4 w-4 text-blue-400" />
            <span>{bi('Payment Channel & Verification', 'পেমেন্ট মাধ্যম ও ভেরিফিকেশন')}</span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {availableChannels.map((method) => {
              const active = paymentMethod === method;
              const isWallet = method === 'Wallet';
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => {
                    hasPickedPaymentRef.current = true;
                    setPaymentMethod(method);
                  }}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                    active
                      ? isWallet
                        ? 'border-emerald-500 bg-emerald-600/20 text-emerald-200'
                        : 'border-blue-500 bg-blue-600/20 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>{isWallet ? '1-Click Wallet' : method}</span>
                    {isWallet && <Zap className="h-3.5 w-3.5 text-emerald-400" />}
                  </div>
                  {isWallet && (
                    <span className="mt-0.5 block text-[10px] font-normal text-emerald-300">
                      Bal: ৳{walletBalanceBDT.toLocaleString()}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {paymentMethod === 'Wallet' ? (
            <div className="space-y-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
              <p>
                <strong>{bi('Instant Auto-Deduct Wallet Checkout:', 'অটোমেটিক ওয়ালেট ব্যালেন্স পেমেন্ট:')}</strong>{' '}
                ৳{budgetCalc.totalBDT.toLocaleString()} will be automatically deducted from your{' '}
                <strong>৳{walletBalanceBDT.toLocaleString()}</strong> balance.
              </p>
              <p className="text-[11px]">
                {walletBalanceBDT >= budgetCalc.totalBDT ? (
                  <span className="text-emerald-300">
                    {bi('Remaining Balance After Order:', 'অর্ডারের পর অবশিষ্ট ব্যালেন্স:')}{' '}
                    <strong>৳{(walletBalanceBDT - budgetCalc.totalBDT).toLocaleString()}</strong>
                  </span>
                ) : (
                  <span className="font-semibold text-amber-300">
                    {bi('Insufficient Wallet Balance — Need', 'ব্যালেন্স কম আছে — আরও প্রয়োজন')}{' '}
                    ৳{(budgetCalc.totalBDT - walletBalanceBDT).toLocaleString()} (Top up wallet or
                    choose bKash/Nagad/Rocket/Binance).
                  </span>
                )}
              </p>
              {(user.dailySpendingLimitBDT ?? 0) > 0 && (
                <p className="text-[11px] text-cyan-200">
                  {bi('Daily Wallet Limit Active:', 'দৈনিক ওয়ালেট লিমিট চালু:')}{' '}
                  <strong>৳{(user.dailySpendingLimitBDT ?? 0).toLocaleString()}</strong>
                </p>
              )}
              {user.hasTransactionPin && (
                <div className="pt-1">
                  <label
                    htmlFor="orderWalletPin"
                    className="mb-1 block text-xs font-bold text-white"
                  >
                    {bi('Enter 4-Digit Wallet Transaction PIN *', '৪ সংখ্যার ওয়ালেট ট্রানজেকশন পিন দিন *')}
                  </label>
                  <input
                    id="orderWalletPin"
                    type="password"
                    inputMode="numeric"
                    required
                    maxLength={4}
                    value={walletPinInput}
                    onChange={(e) =>
                      setWalletPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="••••"
                    className="w-40 rounded-xl border border-emerald-400/60 bg-slate-950 px-3 py-2 text-center font-mono text-sm tracking-widest text-white outline-none focus:border-emerald-400"
                  />
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-xs text-blue-200">
                <div>
                  <strong>
                    Send ৳{budgetCalc.totalBDT.toLocaleString()} to {paymentMethod}:
                  </strong>{' '}
                  {activePaymentAccount}
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyPayAccount('order-pay', activePaymentAccount)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-blue-400/40 bg-blue-600/30 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-600/50"
                >
                  {copiedPayKey === 'order-pay' ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>
                    {copiedPayKey === 'order-pay'
                      ? bi('Copied', 'কপি হয়েছে')
                      : bi('Copy Number', 'নম্বর কপি')}
                  </span>
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Sender Phone Number (or Last 4 Digits) *
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder="e.g. +8801712345678 or 5678"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Transaction ID (TrxID) *
                  </label>
                  <div className="relative">
                    <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder="e.g. AM98K21P7Q"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-9 pr-3 font-mono text-sm uppercase text-white outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Mandatory Terms & Disclaimer Checkbox */}
        <div className="space-y-3">
          <DisclaimerBanner />
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-200">
            <input
              type="checkbox"
              required
              checked={disclaimerAccepted}
              onChange={(e) => setDisclaimerAccepted(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 accent-blue-600"
            />
            <span>
              {bi(
                'I agree to the AM Boost Service Terms & Disclaimer',
                'আমি AM Boost Service-এর শর্তাবলী ও বিজ্ঞপ্তির সাথে একমত'
              )}
            </span>
          </label>
        </div>

        {formError && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            {formError}
          </div>
        )}
        {formSuccess && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300">
            <span>{formSuccess}</span>
            <button
              type="button"
              onClick={() => router.push('/dashboard?view=orders')}
              className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
            >
              {bi('View Order Status →', 'অর্ডার স্ট্যাটাস দেখুন →')}
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Submitting Campaign...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              <span>
                {paymentMethod === 'Wallet'
                  ? bi(
                      `1-Click Wallet Pay & Launch (৳${budgetCalc.totalBDT.toLocaleString()})`,
                      `১-ক্লিক ওয়ালেট পে ও লঞ্চ (৳${budgetCalc.totalBDT.toLocaleString()})`
                    )
                  : bi(
                      `Publish Campaign for Verification (৳${budgetCalc.totalBDT.toLocaleString()})`,
                      `ভেরিফিকেশনের জন্য অর্ডার সাবমিট করুন (৳${budgetCalc.totalBDT.toLocaleString()})`
                    )}
              </span>
            </>
          )}
        </button>
      </form>

          {/* Compact Single-Item "Latest Order" Preview for This Service (limit=1) */}
          {(() => {
            const recentForService =
              latestServiceOrder && latestServiceOrder.platform === platform
                ? latestServiceOrder
                : orders.find((o) => o.platform === platform) || null;
            if (!recentForService) return null;
            const qtyOrd = Number(recentForService.quantity) || 0;
            const remOrd = Number(recentForService.remains ?? qtyOrd) || 0;
            const delivOrd = recentForService.providerOrderId
              ? Math.max(0, qtyOrd - remOrd)
              : 0;
            return (
              <Link
                href="/dashboard?view=orders"
                className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 transition hover:border-blue-500/60 hover:bg-slate-900"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {bi('Latest Order', 'সর্বশেষ অর্ডার')} ({platform})
                    </span>
                    <code className="rounded bg-slate-950 px-2 py-0.5 font-mono font-bold text-white">
                      {recentForService.orderId}
                    </code>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[recentForService.status]}`}
                    >
                      {recentForService.status}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-300">
                    {recentForService.serviceType} · ৳{recentForService.totalBDT.toLocaleString()} ·{' '}
                    {new Date(recentForService.createdAt).toLocaleString()}
                  </p>
                  {qtyOrd > 0 && (
                    <p className="text-[11px] font-medium text-cyan-300">
                      {recentForService.providerOrderId
                        ? `Delivered: ${delivOrd.toLocaleString()} | Remains: ${remOrd.toLocaleString()} (Start: ${recentForService.startCount || '0'})`
                        : `Ordered: ${qtyOrd.toLocaleString()} · Awaiting Admin Approval`}
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-xs font-bold text-blue-400 group-hover:underline">
                  {bi('View All Orders →', 'সব অর্ডার দেখুন →')}
                </span>
              </Link>
            );
          })()}

          {/* Boost Planning Tools (Shown cleanly below only for Ad Boost Campaigns) */}
          {platform !== 'FB Followers' &&
            platform !== 'Group Promotion' &&
            platform !== 'Animation Video' && (
              <div className="space-y-6">
                <LiveReachCalculator usdRate={settings.usdRate} />
                <AiAdCopyGenerator
                  defaultPlatform={platform}
                  defaultObjective={objective}
                  onAttachAdCopy={(copyText) => {
                    setAttachedAdCopy(copyText);
                    setFormSuccess('AI Ad Copy attached to your Campaign Builder above!');
                  }}
                />
              </div>
            )}
        </>
      )}

      {/* DEDICATED LIVE CHAT VIEW (Opened directly from 24/7 Help Service / Sidebar / Support button) */}
      {activeView === 'chat' && (
        <section
          id="live-chat"
          className="scroll-mt-20 space-y-4 rounded-2xl border border-blue-500/35 bg-slate-900/90 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <MessageSquare className="h-5 w-5 text-blue-400" />
              <div>
                <h2 className="text-lg font-bold text-white">
                  {bi('Direct Live Chat with AM Boost Service Admin', 'অ্যাডমিনের সাথে সরাসরি লাইভ চ্যাট')}
                </h2>
                <p className="text-xs text-slate-400">
                  {bi(
                    'Send messages directly to our support & ad management team right here.',
                    'পেমেন্ট, অর্ডার বা বুস্ট সংক্রান্ত যেকোনো বিষয়ে সরাসরি অ্যাডমিনের সাথে কথা বলুন।'
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadUserWorkspace(user._id)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:border-blue-500"
              >
                {bi('Refresh Chat', 'রিফ্রেশ')}
              </button>
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{bi('Back to Ad Manager', 'অ্যাড ম্যানেজারে ফিরুন')}</span>
              </button>
            </div>
          </div>

          <div
            ref={chatContainerRef}
            className="h-80 space-y-2.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-4"
          >
            {messages.length === 0 ? (
              <p className="py-24 text-center text-xs text-slate-500">
                {bi(
                  'No messages yet. Type your message below to start chatting directly with Admin.',
                  'এখনো কোনো মেসেজ নেই। নিচে লিখে সরাসরি অ্যাডমিনের সাথে চ্যাট শুরু করুন।'
                )}
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m._id}
                  className={`flex flex-col ${
                    m.senderRole === 'admin' ? 'items-start' : 'items-end'
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-3.5 py-2 text-xs ${
                      m.senderRole === 'admin'
                        ? 'border border-blue-500/30 bg-blue-500/15 text-blue-100'
                        : 'bg-slate-800 text-white'
                    }`}
                  >
                    <div className="mb-0.5 text-[10px] opacity-75">
                      {m.senderName} · {new Date(m.timestamp).toLocaleTimeString()}
                    </div>
                    <p>{m.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {formError && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {formError}
            </div>
          )}

          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={bi('Write a message to AM Boost Admin...', 'অ্যাডমিনকে মেসেজ লিখুন...')}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={sendingChat}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
            >
              {sendingChat ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>{bi('Send', 'পাঠান')}</span>
            </button>
          </form>
        </section>
      )}

      {/* ORDERS TAB: LIVE TABLE + DIRECT CHAT */}
      {activeView === 'orders' && (
        <>
      {/* 4. Facebook Ads Manager Style Campaign Table (Strictly Isolated to Logged-in User) */}
      <section
        id="campaigns-table"
        className="scroll-mt-20 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              {bi('Live Ads Manager · Your Isolated Campaigns', 'লাইভ অ্যাডস ম্যানেজার · আপনার ক্যাম্পেইনসমূহ')}
            </h2>
            <p className="text-xs text-slate-400">
              {bi(
                'Showing campaigns strictly owned by your account with Meta Marketing API metrics (Spend, Reach, Impressions, Results, CPC/CPM/CPL).',
                'শুধুমাত্র আপনার নিজস্ব ক্যাম্পেইনগুলোর খরচ, রিচ, ইম্প্রেশন ও ফলাফল এখানে সুরক্ষিতভাবে প্রদর্শিত হচ্ছে।'
              )}
            </p>
            {metaSyncStatus && (
              <p className="mt-1 text-[11px] font-medium text-cyan-300">{metaSyncStatus}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300">
              <input
                type="checkbox"
                checked={autoSyncEnabled}
                onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                className="h-3.5 w-3.5 accent-blue-600"
              />
              <span>Auto-Sync (30s)</span>
            </label>
            <button
              type="button"
              disabled={syncingMeta}
              onClick={() => void handleSyncMeta()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingMeta ? 'animate-spin' : ''}`} />
              <span>{syncingMeta ? 'Syncing...' : 'Sync Meta Insights'}</span>
            </button>
            <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
              {orders.length} Campaigns
            </span>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No campaigns submitted yet. Launch your first boost above!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-950/70 uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">{bi('Campaign / Meta ID', 'ক্যাম্পেইন / মেটা আইডি')}</th>
                  <th className="px-4 py-3">{bi('Objective & Targeting', 'লক্ষ্য ও টার্গেটিং')}</th>
                  <th className="px-4 py-3">{bi('Target Budget & Schedule', 'বাজেট ও সময়সূচি')}</th>
                  <th className="px-4 py-3">{bi('Total Spend', 'মোট খরচ')}</th>
                  <th className="px-4 py-3">{bi('Delivery Status', 'স্ট্যাটাস')}</th>
                  <th className="px-4 py-3">{bi('Reach & Impressions', 'রিচ ও ইম্প্রেশন')}</th>
                  <th className="px-4 py-3">{bi('Results (Clicks/Leads)', 'ফলাফল (ক্লিক/লিড)')}</th>
                  <th className="px-4 py-3">{bi('Cost Per Result', 'প্রতি ফলাফল খরচ')}</th>
                  <th className="px-4 py-3">{bi('Invoice / Sync', 'ইনভয়েস / সিঙ্ক')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-800/30">
                    <td className="max-w-[200px] px-4 py-3">
                      <div className="font-mono font-bold text-white">{order.orderId}</div>
                      <div className="text-[11px] text-blue-300">{order.platform}</div>
                      {(order.metaCampaignId || order.metaAdSetId) && (
                        <div className="mt-0.5 font-mono text-[10px] text-cyan-300">
                          Meta ID: {order.metaCampaignId || order.metaAdSetId}
                        </div>
                      )}
                      <a
                        href={order.postUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-[11px] text-slate-400 hover:text-blue-400"
                      >
                        <span className="truncate">{order.postUrl}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </td>
                    <td className="max-w-[220px] px-4 py-3 text-slate-300">
                      <div className="font-semibold text-white">{order.objective}</div>
                      {order.platform === 'FB Followers' && order.quantity ? (
                        <div className="mt-1 text-[11px] font-semibold text-cyan-300">
                          {order.quantity.toLocaleString()} × {order.engagementType || 'Followers'}
                        </div>
                      ) : order.platform === 'Animation Video' && order.animationSpec ? (
                        <div className="mt-1 space-y-0.5 text-[11px] text-fuchsia-200">
                          <div>
                            {order.animationSpec.videoStyle} · {order.animationSpec.videoCategory} (
                            {order.animationSpec.durationMinutes} min)
                          </div>
                          {order.animationSpec.scriptNotes && (
                            <div className="truncate text-[10px] text-slate-400">
                              {order.animationSpec.scriptNotes}
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="mt-0.5 text-[11px]">
                            {order.targeting.country.join(', ')} · {order.targeting.area}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Age {order.targeting.ageMin}-{order.targeting.ageMax} ·{' '}
                            {order.targeting.gender} · {order.targeting.audienceKeywords}
                          </div>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-white">
                        ৳{order.totalBDT.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        ${order.budgetUSD} USD · {order.durationDays} days
                      </div>
                      {order.schedule && (
                        <div className="mt-1 space-y-0.5 text-[10px] text-slate-400">
                          <div>
                            Daily: ${order.schedule.dailyBudgetUSD}/d ·{' '}
                            <span
                              className={
                                order.schedule.scheduleStatus === 'Active'
                                  ? 'text-emerald-300'
                                  : 'text-amber-300'
                              }
                            >
                              {order.schedule.scheduleStatus}
                            </span>
                          </div>
                          <div>
                            Start: {new Date(order.schedule.startAt).toLocaleDateString()}
                          </div>
                        </div>
                      )}
                      {order.clientTag && (
                        <div className="mt-1 inline-block rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200">
                          {order.clientTag}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-emerald-400">
                        ৳{(order.metrics.spendBDT ?? 0).toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        ${(order.metrics.spendUSD ?? 0).toFixed(2)} USD
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[order.status]}`}
                      >
                        {order.status}
                      </span>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {order.paymentMethod} ·{' '}
                        <span
                          className={
                            order.paymentVerified ? 'text-emerald-300' : 'text-amber-300'
                          }
                        >
                          {order.paymentVerified ? 'Paid' : 'Pending'}
                        </span>
                      </div>
                      {order.complianceFlagged && (
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-orange-300">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          <span>Review</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-white">
                        {order.metrics.reach.toLocaleString()} Reach
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {order.metrics.impressions.toLocaleString()} Impr.
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-blue-400">
                        {order.metrics.clicks.toLocaleString()} Results
                      </div>
                      {order.metrics.lastSyncedAt && (
                        <div className="text-[10px] text-slate-500">
                          Synced {new Date(order.metrics.lastSyncedAt).toLocaleTimeString()}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-300">
                      <div>CPC: ৳{(order.metrics.cpcBDT ?? 0).toFixed(2)}</div>
                      <div>CPM: ৳{(order.metrics.cpmBDT ?? 0).toFixed(2)}</div>
                      <div>CPL: ৳{(order.metrics.cplBDT ?? 0).toFixed(2)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1.5">
                        {order.animationSpec?.deliverableUrl && (
                          <a
                            href={getAnimationDownloadUrl(order.orderId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{bi('Download Video', 'ভিডিও ডাউনলোড')}</span>
                          </a>
                        )}
                        <InvoiceGenerator
                          order={order}
                          client={user}
                          invoiceSettings={settings.invoiceSettings}
                        />
                        {order.schedule && order.schedule.scheduleStatus !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => void handleToggleSchedule(order)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                              order.schedule.scheduleStatus === 'Active'
                                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                            }`}
                          >
                            {order.schedule.scheduleStatus === 'Active' ? (
                              <>
                                <Pause className="h-3 w-3" />
                                <span>Pause Schedule</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3" />
                                <span>Resume Schedule</span>
                              </>
                            )}
                          </button>
                        )}
                        {(order.metaCampaignId || order.metaAdSetId) && (
                          <button
                            type="button"
                            disabled={syncingMeta}
                            onClick={() => void handleSyncMeta(order.orderId)}
                            className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>Sync Meta</span>
                          </button>
                        )}
                        {!order.paymentVerified && (
                          <button
                            type="button"
                            disabled={verifyingOrderId === order.orderId}
                            onClick={() => void handleNotifyPaymentVerification(order.orderId)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            <span>
                              {verifyingOrderId === order.orderId
                                ? 'Notifying...'
                                : 'Ping Verify'}
                            </span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Built-in Direct Support Chat */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-blue-400" />
            <h2 className="text-lg font-bold text-white">
              {bi('Direct Chat with AM Boost Service Admin', 'অ্যাডমিনের সাথে সরাসরি লাইভ চ্যাট')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void loadUserWorkspace(user._id)}
            className="text-xs font-semibold text-blue-400 hover:underline"
          >
            {bi('Refresh Chat', 'চ্যাট রিফ্রেশ')}
          </button>
        </div>

        <div className="my-4 h-56 space-y-2.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-4">
          {messages.length === 0 ? (
            <p className="py-16 text-center text-xs text-slate-500">
              No messages yet. Ask AM Boost Service Admin about payment approval, Page access, or
              campaign targeting.
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m._id}
                className={`flex flex-col ${
                  m.senderRole === 'admin' ? 'items-start' : 'items-end'
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-xl px-3.5 py-2 text-xs ${
                    m.senderRole === 'admin'
                      ? 'border border-blue-500/30 bg-blue-500/15 text-blue-100'
                      : 'bg-slate-800 text-white'
                  }`}
                >
                  <div className="mb-0.5 text-[10px] opacity-75">
                    {m.senderName} · {new Date(m.timestamp).toLocaleTimeString()}
                  </div>
                  <p>{m.text}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSendChat} className="flex gap-2">
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder={bi('Message AM Boost Service Admin...', 'অ্যাডমিনকে মেসেজ লিখুন...')}
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={sendingChat}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {sendingChat ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>{bi('Send', 'পাঠান')}</span>
          </button>
        </form>
      </section>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
