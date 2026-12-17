'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  Clapperboard,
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
  Send,
  ShieldCheck,
  Tag,
  Target,
  UserPlus,
  Wallet,
  Zap,
} from 'lucide-react';
import { AdsPerformanceChart } from '@/components/AdsPerformanceChart';
import { AiAdCopyGenerator } from '@/components/AiAdCopyGenerator';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { DisclaimerBanner } from '@/components/LegalDisclaimer';
import { InvoiceGenerator } from '@/components/InvoiceGenerator';
import { LiveReachCalculator } from '@/components/LiveReachCalculator';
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
  TargetGender,
  WalletTransactionItem,
  calculateDynamicBDT,
  calculateFixedPackageBDT,
  createOrder,
  fetchCurrentUser,
  fetchSettings,
  fetchUserMessages,
  fetchUserOrders,
  fetchWalletTransactions,
  getAnimationDownloadUrl,
  getStoredToken,
  sendSupportMessage,
  submitWalletDeposit,
  syncMyMetaInsights,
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

const COUNTRY_PRESETS = [
  'Bangladesh',
  'United Arab Emirates',
  'Saudi Arabia',
  'Malaysia',
  'United Kingdom',
  'United States',
  'India',
];

const NICHE_SUGGESTIONS = [
  'Job Seekers',
  'Online Shoppers',
  'Students',
  'Business Owners',
  'Freelancers',
  'Real Estate & Property',
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  'Pending Verification': 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  'Access Approved': 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
  'Active/Running': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  Completed: 'border-blue-500/40 bg-blue-500/10 text-blue-300',
  Rejected: 'border-red-500/40 bg-red-500/10 text-red-300',
  'Flagged for Review': 'border-orange-500/40 bg-orange-500/10 text-orange-300',
};

function DashboardContent() {
  const { bi } = usePreferences();
  const searchParams = useSearchParams();
  const serviceParam = searchParams.get('service');
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [settings, setSettings] = useState<AgencySettings>(DEFAULT_SETTINGS);
  const [orders, setOrders] = useState<BoostOrder[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Wallet state
  const [walletBalanceBDT, setWalletBalanceBDT] = useState(0);
  const [walletTxs, setWalletTxs] = useState<WalletTransactionItem[]>([]);
  const [showTopUp, setShowTopUp] = useState(false);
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
  const [lastSyncedServiceParam, setLastSyncedServiceParam] = useState<string | null>(null);

  if (serviceParam && SLUG_TO_PLATFORM[serviceParam] && serviceParam !== lastSyncedServiceParam) {
    setLastSyncedServiceParam(serviceParam);
    setPlatform(SLUG_TO_PLATFORM[serviceParam]);
  }

  // Targeting state
  const [selectedCountries, setSelectedCountries] = useState<string[]>(['Bangladesh']);
  const [customCountry, setCustomCountry] = useState('');
  const [area, setArea] = useState('Dhaka, Chattogram, Sylhet (All Cities)');
  const [ageMin, setAgeMin] = useState('18');
  const [ageMax, setAgeMax] = useState('45');
  const [gender, setGender] = useState<TargetGender>('All');
  const [audienceKeywords, setAudienceKeywords] = useState('Online Shoppers, Job Seekers');

  // Budget & Payment state
  const [budgetCurrency, setBudgetCurrency] = useState<'USD' | 'BDT'>('USD');
  const [budgetInput, setBudgetInput] = useState('15');
  const [durationDays, setDurationDays] = useState('5');
  const [startAt, setStartAt] = useState('');
  const [dailyBudgetInput, setDailyBudgetInput] = useState('3');
  const [scheduleStatus, setScheduleStatus] = useState<ScheduleStatus>('Active');
  const [clientTag, setClientTag] = useState('');
  const [attachedAdCopy, setAttachedAdCopy] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bKash');
  const hasPickedPaymentRef = useRef(false);
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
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
      ]);
    }, 15000);

    return () => {
      window.clearInterval(timer);
    };
  }, [user, autoSyncEnabled, orders, handleSyncMeta]);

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

    if (platform === 'FB Followers') {
      const qty = Math.max(100, Math.floor(Number(followerQuantity) || 1000));
      const per1k =
        engagementType === 'Likes/Reactions'
          ? rates.fbLikesPer1kBDT
          : engagementType === 'Video Views'
            ? rates.fbVideoViewsPer1kBDT
            : rates.fbFollowersPer1kBDT;
      const fixedBase = Math.max(10, Math.round((qty / 1000) * per1k));
      const calc = calculateFixedPackageBDT(fixedBase, promoPct, resellerPct);
      return {
        budgetUSD: Math.max(1, Math.round((fixedBase / usdRate) * 100) / 100),
        ...calc,
        usdRate,
        resellerPct,
        isFixedBDT: true,
        rateLabel: `৳${per1k}/1K ${engagementType}`,
      };
    }

    if (platform === 'Group Promotion') {
      const posts = Math.max(1, Math.floor(Number(groupPostCount) || 1));
      const fixedBase = Math.max(10, Math.round(posts * rates.groupPromoPerPostBDT));
      const calc = calculateFixedPackageBDT(fixedBase, promoPct, resellerPct);
      return {
        budgetUSD: Math.max(1, Math.round((fixedBase / usdRate) * 100) / 100),
        ...calc,
        usdRate,
        resellerPct,
        isFixedBDT: true,
        rateLabel: `৳${rates.groupPromoPerPostBDT}/Post`,
      };
    }

    if (platform === 'Animation Video') {
      const durMin = Math.max(0.5, Number(videoDurationMin) || 1);
      const fixedBase = Math.max(
        50,
        Math.round(rates.animationBaseBDT + durMin * rates.animationPerMinBDT)
      );
      const calc = calculateFixedPackageBDT(fixedBase, promoPct, resellerPct);
      return {
        budgetUSD: Math.max(1, Math.round((fixedBase / usdRate) * 100) / 100),
        ...calc,
        usdRate,
        resellerPct,
        isFixedBDT: true,
        rateLabel: `৳${rates.animationBaseBDT} + ৳${rates.animationPerMinBDT}/min`,
      };
    }

    const raw = Number(budgetInput) || 0;
    const effectiveBudgetUSD =
      platform === 'Combo Packages' && selectedCombo
        ? selectedCombo.baseUSD
        : budgetCurrency === 'USD'
          ? Math.max(0, raw)
          : Math.max(0, Math.round((raw / usdRate) * 100) / 100);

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
    settings,
    appliedPromo,
    platform,
    selectedCombo,
    resellerPct,
    followerQuantity,
    engagementType,
    groupPostCount,
    videoDurationMin,
  ]);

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
    const parts = audienceKeywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.includes(keyword)) {
      setAudienceKeywords([...parts, keyword].join(', '));
    }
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
            : platform === 'FB Followers'
              ? `${(resolvedQty || 1000).toLocaleString()} ${engagementType}`
              : platform === 'Group Promotion'
                ? `${resolvedQty || 1} Group Post(s)`
                : platform === 'Animation Video'
                  ? `${videoStyle} (${videoCategory})`
                  : serviceType,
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
        dailyBudgetUSD:
          platform === 'Combo Packages' && selectedCombo
            ? Math.round((selectedCombo.baseUSD / selectedCombo.durationDays) * 100) / 100
            : Number(dailyBudgetInput) || undefined,
        scheduleStatus,
        ...(clientTag.trim() ? { clientTag: clientTag.trim() } : {}),
        ...(attachedAdCopy.trim() ? { adCopy: attachedAdCopy.trim() } : {}),
        paymentMethod,
        ...(isWallet
          ? {}
          : { senderNumber: senderNumber.trim(), trxId: trxId.trim().toUpperCase() }),
        ...(appliedPromo ? { promoCode: appliedPromo.code } : {}),
        pageAccessGranted,
        disclaimerAccepted,
      });

      setOrders((prev) => [res.order, ...prev]);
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
      setTrxId('');
      setAppliedPromo(null);
      setPromoInput('');
      setPromoFeedback(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Order submission failed.');
    } finally {
      setSubmitting(false);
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

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Ads Manager Top Header + Wallet Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
            {bi('AM Boost Service · Meta Ads Manager Workspace', 'AM Boost Service · মেটা অ্যাডস ম্যানেজার ওয়ার্কস্পেস')}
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
              onClick={() => setShowTopUp((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>{showTopUp ? bi('Close', 'বন্ধ') : bi('Top Up', 'টাকা যোগ করুন')}</span>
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

      {/* Wallet Top-Up & History Panel */}
      {showTopUp && (
        <section className="grid gap-6 rounded-2xl border border-emerald-500/35 bg-slate-900/85 p-6 lg:grid-cols-2">
          <form onSubmit={handleWalletDeposit} className="space-y-4">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-emerald-400" />
              <h2 className="text-lg font-bold text-white">
                {bi('Deposit Funds to AM Boost Wallet (1-Click Boosts)', 'AM Boost ওয়ালেটে টাকা জমা দিন (১-ক্লিক বুস্ট)')}
              </h2>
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

            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
              Send ৳{Number(depositAmountBDT || 0).toLocaleString()} to{' '}
              <strong>
                {depositMethod === 'bKash'
                  ? settings.paymentAccounts.bkash
                  : depositMethod === 'Nagad'
                    ? settings.paymentAccounts.nagad
                    : depositMethod === 'Rocket'
                      ? settings.paymentAccounts.rocket
                      : settings.paymentAccounts.binance}
              </strong>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={depositSender}
                onChange={(e) => setDepositSender(e.target.value)}
                placeholder="Sender Phone / Wallet ID"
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

            <button
              type="submit"
              disabled={depositLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {depositLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{bi('Submit Deposit for Approval', 'অ্যাপ্রুভালের জন্য জমা দিন')}</span>
            </button>
          </form>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-white">
              {bi('Recent Wallet Transactions', 'সাম্প্রতিক ওয়ালেট লেনদেন')}
            </h3>
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {walletTxs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                  No wallet transactions yet.
                </p>
              ) : (
                walletTxs.map((tx) => (
                  <div
                    key={tx._id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-white">{tx.txId}</span>{' '}
                      <span className="text-slate-400">
                        · {tx.type.toUpperCase()} ({tx.paymentMethod})
                      </span>
                      <p className="text-[11px] text-slate-500">{tx.note}</p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-bold ${
                          tx.type === 'debit' ? 'text-amber-300' : 'text-emerald-400'
                        }`}
                      >
                        {tx.type === 'debit' ? '-' : '+'}৳{tx.amountBDT.toLocaleString()}
                      </p>
                      <span className="text-[10px] text-slate-400">{tx.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {/* Active & Processing Services Summary (Top Visibility) */}
      <section
        id="orders"
        className="scroll-mt-20 space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              {bi(
                'Your Ordered Services & Processing Status',
                'আপনার নেওয়া সার্ভিস ও প্রক্রিয়াধীন অবস্থা'
              )}
            </h2>
            <p className="text-xs text-slate-400">
              {bi(
                'Quick view of your Facebook Boosts, Followers/Likes/Views, Group Promos, and Animation Videos currently processing or active.',
                'আপনার কোন কোন বুস্ট, ফলোয়ার, লাইক/রিঅ্যাকশন, ভিউজ বা অ্যানিমেশন ভিডিও প্রক্রিয়াধীন বা চালু আছে তা এখানে দেখুন।'
              )}
            </p>
          </div>
          <a
            href="#campaigns-table"
            className="text-xs font-semibold text-blue-400 hover:underline"
          >
            {bi('Full Ads Table & Metrics ↓', 'সম্পূর্ণ টেবিল ও মেট্রিক্স ↓')}
          </a>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-4">
          {(
            [
              {
                key: 'All',
                en: 'All Orders',
                bn: 'মোট অর্ডার',
                count: orders.length,
                cls: 'border-slate-700 text-white',
              },
              {
                key: 'Processing',
                en: 'Pending / Processing',
                bn: 'প্রক্রিয়াধীন',
                count: orders.filter(
                  (o) =>
                    o.status === 'Pending Verification' ||
                    o.status === 'Access Approved' ||
                    o.status === 'Flagged for Review'
                ).length,
                cls: 'border-amber-500/40 text-amber-300',
              },
              {
                key: 'Active',
                en: 'Active / Running',
                bn: 'চলমান (Active)',
                count: orders.filter((o) => o.status === 'Active/Running').length,
                cls: 'border-emerald-500/40 text-emerald-300',
              },
              {
                key: 'Completed',
                en: 'Completed',
                bn: 'সম্পন্ন',
                count: orders.filter((o) => o.status === 'Completed').length,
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
        </div>

        {orders.length > 0 && (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {orders
              .filter((o) => {
                if (orderSummaryFilter === 'Processing') {
                  return (
                    o.status === 'Pending Verification' ||
                    o.status === 'Access Approved' ||
                    o.status === 'Flagged for Review'
                  );
                }
                if (orderSummaryFilter === 'Active') return o.status === 'Active/Running';
                if (orderSummaryFilter === 'Completed') return o.status === 'Completed';
                return true;
              })
              .slice(0, 6)
              .map((ord) => (
                <div
                  key={ord._id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-white">{ord.orderId}</span>
                      <p className="font-semibold text-blue-300">
                        {ord.platform} · {ord.serviceType}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[ord.status]}`}
                    >
                      {ord.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      ৳{ord.totalBDT.toLocaleString()} · {ord.paymentMethod}
                    </span>
                    {ord.animationSpec?.deliverableUrl ? (
                      <a
                        href={getAnimationDownloadUrl(ord.orderId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-emerald-400 hover:underline"
                      >
                        <Download className="h-3 w-3" />
                        <span>{bi('Download Video', 'ভিডিও ডাউনলোড')}</span>
                      </a>
                    ) : (
                      <a href="#campaigns-table" className="font-semibold text-blue-400 hover:underline">
                        {bi('Details →', 'বিস্তারিত →')}
                      </a>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>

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
                    : bi('Create Campaign · Ads Manager Builder', 'নতুন ক্যাম্পেইন তৈরি করুন · Ads Manager')}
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

        {/* Platform Selector */}
        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
            {bi('Platform & Service', 'প্ল্যাটফর্ম ও সার্ভিস')}
          </span>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {PLATFORMS.map((p) => {
              const active = platform === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlatform(p.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-blue-500 bg-blue-600/20 text-white'
                      : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold leading-snug">{bi(p.label, p.labelBn)}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{p.sub}</div>
                </button>
              );
            })}
          </div>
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
                  { id: 'Likes/Reactions', en: 'Post Likes / Reactions', bn: 'পোস্ট লাইক / রিঅ্যাকশন' },
                  { id: 'Video Views', en: 'Video / Reels Views', bn: 'ভিডিও / রিলস ভিউজ' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEngagementType(item.id)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                    engagementType === item.id
                      ? 'border-cyan-400 bg-cyan-600/20 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {bi(item.en, item.bn)}
                </button>
              ))}
            </div>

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
                  {bi('Exact Quantity (Custom / Unlimited) *', 'সঠিক পরিমাণ (কাস্টম / আনলিমিটেড) *')}
                </label>
                <input
                  type="number"
                  min={100}
                  step={100}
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
              <h3 className="text-sm font-bold text-white">
                {bi('Paid Facebook Group Promotion Details', 'পেইড ফেসবুক গ্রুপ প্রমোশন তথ্য')}
              </h3>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                {budgetCalc.rateLabel}
              </span>
            </div>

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
              <h3 className="text-sm font-bold text-white">
                {bi(
                  'Animation & Facebook Reels Video Production',
                  'কাস্টম অ্যানিমেশন ও ফেসবুক রিলস ভিডিও তৈরি'
                )}
              </h3>
              <span className="rounded-full bg-fuchsia-500/15 px-3 py-1 text-xs font-semibold text-fuchsia-300">
                {budgetCalc.rateLabel}
              </span>
            </div>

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

              {/* Objective, Sub-service, and URL */}
              <div className="grid gap-4 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              {bi('Campaign Objective (Facebook Style)', 'ক্যাম্পেইনের লক্ষ্য (ফেসবুক স্টাইল)')}
            </label>
            <select
              value={objective}
              onChange={(e) => setObjective(e.target.value as CampaignObjective)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
            >
              {OBJECTIVES.map((obj) => (
                <option key={obj} value={obj}>
                  {obj}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              {bi('Format / Package Note', 'ফরম্যাট / প্যাকেজ নোট')}
            </label>
            <input
              type="text"
              value={
                platform === 'Combo Packages' && selectedCombo
                  ? selectedCombo.name
                  : serviceType
              }
              disabled={platform === 'Combo Packages'}
              onChange={(e) => setServiceType(e.target.value)}
              placeholder={bi(
                'e.g. Video Boost / 5K Followers / Job Ad',
                'যেমন: ভিডিও বুস্ট / ৫হাজার ফলোয়ার / জব অ্যাড'
              )}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500 disabled:opacity-70"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              {bi('Post / Video / Page URL *', 'পোস্ট / ভিডিও / পেজ লিংক *')}
            </label>
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="url"
                required
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                placeholder={bi(
                  'Paste Facebook / TikTok / YouTube link...',
                  'ফেসবুক / টিকটক / ইউটিউব পোস্টের লিংক পেস্ট করুন...'
                )}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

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

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              {bi(
                'Target Audience / Niche Keywords (e.g. Job Applicants, Shoppers)',
                'টার্গেট অডিয়েন্স / নিশ কিওয়ার্ড (যেমন: চাকরি প্রার্থী, ক্রেতা)'
              )}
            </label>
            <input
              type="text"
              value={audienceKeywords}
              onChange={(e) => setAudienceKeywords(e.target.value)}
              placeholder="e.g. Job Seekers, Online Shoppers, University Students"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(settings.audienceConfig?.niches?.length
                ? settings.audienceConfig.niches
                : NICHE_SUGGESTIONS
              ).map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => appendKeyword(kw)}
                  className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-400 hover:border-blue-500/60 hover:text-blue-300"
                >
                  + {kw}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Budget & Duration Calculator */}
        <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 sm:grid-cols-2 sm:p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                <Calculator className="h-4 w-4 text-blue-400" />
                {bi('Dynamic Exchange Rate & Budget', 'ডায়নামিক ডলার রেট ও বাজেট')}
              </span>
              {platform !== 'Combo Packages' && (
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
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  {platform === 'Combo Packages'
                    ? 'Combo Base (USD)'
                    : `Budget (${budgetCurrency})`}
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
                  onChange={(e) => {
                    setDurationDays(e.target.value);
                    const d = Math.max(1, Number(e.target.value) || 1);
                    setDailyBudgetInput(
                      String(Math.round((budgetCalc.budgetUSD / d) * 100) / 100)
                    );
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-white outline-none focus:border-blue-500 disabled:opacity-70"
                />
              </div>
            </div>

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
                  Target Daily Budget (USD)
                </label>
                <input
                  type="number"
                  min={0.5}
                  step="0.5"
                  value={dailyBudgetInput}
                  onChange={(e) => setDailyBudgetInput(e.target.value)}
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
            <div className="flex justify-between text-slate-400">
              <span>Ad Spend (USD Equivalent)</span>
              <span className="font-semibold text-white">${budgetCalc.budgetUSD.toFixed(2)}</span>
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
            <div className="space-y-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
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
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-xs text-blue-200">
                <strong>
                  Send ৳{budgetCalc.totalBDT.toLocaleString()} to {paymentMethod}:
                </strong>{' '}
                {activePaymentAccount}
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
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300">
            {formSuccess}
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

      {/* Graphical Ads Performance Canvas */}
      <AdsPerformanceChart orders={orders} />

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

      {/* Boost Planning Tools (Shown cleanly below for Ad Boost Campaigns) */}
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
