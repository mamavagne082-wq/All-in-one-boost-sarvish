'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ClipboardList,
  Clock,
  DollarSign,
  ExternalLink,
  Loader2,
  Lock,
  Megaphone,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings as SettingsIcon,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
  Wallet,
  XCircle,
  Zap,
} from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { InvoiceGenerator } from '@/components/InvoiceGenerator';
import {
  AdminUserRow,
  AgencySettings,
  AuthUser,
  BoostOrder,
  ChatMessage,
  ChatThread,
  ComboPackage,
  DEFAULT_SETTINGS,
  OrderStatus,
  Platform,
  PromoCodeItem,
  WalletTransactionItem,
  adminSyncOrderMeta,
  broadcastPromoAlert,
  createAdminPromo,
  deleteAdminPromo,
  fetchAdminDeposits,
  fetchAdminPromos,
  fetchAdminThreads,
  fetchAdminUsers,
  fetchAllOrders,
  fetchCurrentUser,
  fetchSettings,
  fetchUserMessages,
  getStoredToken,
  loginUser,
  reviewWalletDeposit,
  sendSupportMessage,
  setStoredSession,
  toggleBanUser,
  toggleResellerRole,
  updateAdminOrder,
  updateAdminPromo,
  updateAdminSettings,
} from '@/lib/api';

type AdminTab =
  | 'orders'
  | 'wallet'
  | 'promos'
  | 'settings'
  | 'blacklist'
  | 'users'
  | 'inbox';

const PLATFORMS: ('All' | Platform)[] = [
  'All',
  'Facebook Boost',
  'YouTube Boost',
  'TikTok Boost',
  'FB Followers',
  'Group Promotion',
  'Combo Packages',
];

const STATUSES: OrderStatus[] = [
  'Pending Verification',
  'Access Approved',
  'Active/Running',
  'Completed',
  'Rejected',
  'Flagged for Review',
];

const STATUS_BADGE: Record<OrderStatus, string> = {
  'Pending Verification': 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  'Access Approved': 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
  'Active/Running': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  Completed: 'border-blue-500/40 bg-blue-500/10 text-blue-300',
  Rejected: 'border-red-500/40 bg-red-500/10 text-red-300',
  'Flagged for Review': 'border-orange-500/40 bg-orange-500/10 text-orange-300',
};

export default function AdminPage() {
  const { bi } = usePreferences();
  const [authChecking, setAuthChecking] = useState(true);
  const [adminUser, setAdminUser] = useState<AuthUser | null>(null);

  // Admin inline login
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<BoostOrder[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [settings, setSettings] = useState<AgencySettings>(DEFAULT_SETTINGS);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [promos, setPromos] = useState<PromoCodeItem[]>([]);
  const [deposits, setDeposits] = useState<WalletTransactionItem[]>([]);

  // Order filters & metric drafts
  const [filterPlatform, setFilterPlatform] = useState<'All' | Platform>('All');
  const [filterStatus, setFilterStatus] = useState<'All' | OrderStatus>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [metricDrafts, setMetricDrafts] = useState<
    Record<
      string,
      {
        metaCampaignId: string;
        metaAdSetId: string;
        spendUSD: string;
        reach: string;
        impressions: string;
        clicks: string;
      }
    >
  >({});

  // Wallet review
  const [reviewingTxId, setReviewingTxId] = useState<string | null>(null);

  // Promo CRUD & broadcast
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDiscount, setNewPromoDiscount] = useState('10');
  const [newPromoExpiry, setNewPromoExpiry] = useState('2027-12-31');
  const [savingPromo, setSavingPromo] = useState(false);
  const [broadcastingId, setBroadcastingId] = useState<string | null>(null);

  // Blacklist drafts
  const [blacklistKeywordsInput, setBlacklistKeywordsInput] = useState('');
  const [blacklistUrlsInput, setBlacklistUrlsInput] = useState('');

  // Combo draft
  const [newComboName, setNewComboName] = useState('');
  const [newComboDesc, setNewComboDesc] = useState('');
  const [newComboUSD, setNewComboUSD] = useState('15');
  const [newComboDays, setNewComboDays] = useState('7');

  // Inbox state
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [threadMessages, setThreadMessages] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const syncSettingsToForm = useCallback((loaded: AgencySettings) => {
    setSettings(loaded);
    setBlacklistKeywordsInput((loaded.blacklist?.keywords || []).join(', '));
    setBlacklistUrlsInput((loaded.blacklist?.urls || []).join(', '));
  }, []);

  const loadAllAdminData = useCallback(async () => {
    setError(null);
    try {
      const [ordersRes, usersRes, settingsRes, threadsRes, promosRes, depositsRes] =
        await Promise.all([
          fetchAllOrders(),
          fetchAdminUsers(),
          fetchSettings(),
          fetchAdminThreads(),
          fetchAdminPromos(),
          fetchAdminDeposits(),
        ]);
      setOrders(ordersRes.orders);
      setUsers(usersRes.users);
      syncSettingsToForm(settingsRes.settings);
      setThreads(threadsRes.threads);
      setPromos(promosRes.promos);
      setDeposits(depositsRes.deposits);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin console data.');
    }
  }, [syncSettingsToForm]);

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
        if (res.user.role === 'admin') {
          setAdminUser(res.user);
          await loadAllAdminData();
        } else {
          setAdminUser(null);
        }
      })
      .catch(() => {
        if (!cancelled) setAdminUser(null);
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loadAllAdminData]);

  async function handleAdminLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoginLoading(true);
    try {
      const res = await loginUser({ identifier: loginId.trim(), password: loginPassword });
      if (res.user.role !== 'admin') {
        setError('This account does not have Admin privileges.');
        setLoginLoading(false);
        return;
      }
      setStoredSession(res.token, res.user);
      setAdminUser(res.user);
      await loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin login failed.');
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleOrderAction(
    order: BoostOrder,
    updates: {
      status?: OrderStatus;
      paymentVerified?: boolean;
      pageAccessGranted?: boolean;
      includeMetrics?: boolean;
    }
  ) {
    setUpdatingOrderId(order.orderId);
    setError(null);
    setNotice(null);

    const draft = metricDrafts[order.orderId];
    const metrics =
      updates.includeMetrics && draft
        ? {
            reach: Number(draft.reach) || 0,
            impressions: Number(draft.impressions) || 0,
            clicks: Number(draft.clicks) || 0,
            spendUSD: Number(draft.spendUSD) || 0,
          }
        : undefined;

    try {
      const res = await updateAdminOrder(order.orderId, {
        status: updates.status,
        paymentVerified: updates.paymentVerified,
        pageAccessGranted: updates.pageAccessGranted,
        ...(updates.includeMetrics && draft
          ? {
              metaCampaignId: draft.metaCampaignId.trim(),
              metaAdSetId: draft.metaAdSetId.trim(),
            }
          : {}),
        metrics,
      });
      setOrders((prev) =>
        prev.map((item) => (item.orderId === order.orderId ? res.order : item))
      );
      setNotice(`Updated campaign ${order.orderId}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order update failed.');
    } finally {
      setUpdatingOrderId(null);
    }
  }

  async function handleAdminSyncMeta(order: BoostOrder) {
    setUpdatingOrderId(order.orderId);
    setError(null);
    setNotice(null);
    try {
      const res = await adminSyncOrderMeta(order.orderId);
      setOrders((prev) =>
        prev.map((item) => (item.orderId === order.orderId ? res.order : item))
      );
      setNotice(`Synced Meta Insights for ${order.orderId}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Meta sync failed.');
    } finally {
      setUpdatingOrderId(null);
    }
  }

  async function handleReviewDeposit(tx: WalletTransactionItem, status: 'Approved' | 'Rejected') {
    setReviewingTxId(tx._id);
    setError(null);
    setNotice(null);
    try {
      const res = await reviewWalletDeposit(tx._id, status);
      setDeposits((prev) => prev.map((d) => (d._id === tx._id ? res.transaction : d)));
      setNotice(`Deposit ${tx.txId} marked ${status}.`);
      const usersRes = await fetchAdminUsers();
      setUsers(usersRes.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to review deposit.');
    } finally {
      setReviewingTxId(null);
    }
  }

  async function handleCreatePromo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSavingPromo(true);
    try {
      const res = await createAdminPromo({
        code: newPromoCode.trim(),
        discountPercent: Number(newPromoDiscount) || 10,
        validUntil: newPromoExpiry,
        isActive: true,
      });
      setPromos((prev) => [res.promo, ...prev.filter((p) => p._id !== res.promo._id)]);
      setNewPromoCode('');
      setNotice(`Promo code ${res.promo.code} (${res.promo.discountPercent}% OFF) saved.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create promo code.');
    } finally {
      setSavingPromo(false);
    }
  }

  async function handleTogglePromo(promo: PromoCodeItem) {
    setError(null);
    try {
      const res = await updateAdminPromo(promo._id, { isActive: !promo.isActive });
      setPromos((prev) => prev.map((p) => (p._id === promo._id ? res.promo : p)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle promo code.');
    }
  }

  async function handleBroadcastPromo(promo: PromoCodeItem) {
    setBroadcastingId(promo._id);
    setError(null);
    setNotice(null);
    try {
      const res = await broadcastPromoAlert(promo._id);
      setNotice(
        `Promo Alert for "${promo.code}" broadcasted to ${res.recipientCount} registered users!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Broadcast failed.');
    } finally {
      setBroadcastingId(null);
    }
  }

  async function handleDeletePromo(id: string) {
    setError(null);
    try {
      await deleteAdminPromo(id);
      setPromos((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete promo code.');
    }
  }

  async function handleToggleReseller(targetUser: AdminUserRow) {
    setError(null);
    setNotice(null);
    const nextReseller = !(targetUser.isReseller || targetUser.role === 'reseller');
    try {
      const res = await toggleResellerRole(targetUser._id, {
        isReseller: nextReseller,
        resellerDiscountPercent:
          targetUser.resellerDiscountPercent || settings.resellerDefaultDiscountPercent || 15,
      });
      setUsers((prev) =>
        prev.map((u) =>
          u._id === targetUser._id
            ? {
                ...u,
                role: res.user.role,
                isReseller: res.user.isReseller,
                resellerDiscountPercent: res.user.resellerDiscountPercent,
              }
            : u
        )
      );
      setNotice(
        `${targetUser.name} ${nextReseller ? 'promoted to Reseller' : 'reverted to standard User'}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update reseller role.');
    }
  }

  async function handleToggleBan(targetUser: AdminUserRow) {
    setError(null);
    setNotice(null);
    try {
      const res = await toggleBanUser(targetUser._id, !targetUser.isBanned);
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? { ...u, isBanned: res.user.isBanned } : u))
      );
      setNotice(`${targetUser.name} is now ${res.user.isBanned ? 'Banned' : 'Active'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user status.');
    }
  }

  function handleAddComboPackage() {
    if (!newComboName.trim()) return;
    const item: ComboPackage = {
      id: `combo-${Date.now()}`,
      name: newComboName.trim(),
      description: newComboDesc.trim() || 'Multi-service agency bundle',
      baseUSD: Math.max(1, Number(newComboUSD) || 15),
      durationDays: Math.max(1, Number(newComboDays) || 7),
      active: true,
    };
    setSettings((prev) => ({
      ...prev,
      comboPackages: [...(prev.comboPackages || []), item],
    }));
    setNewComboName('');
    setNewComboDesc('');
  }

  async function persistGlobalSettings(nextSettings: AgencySettings, successMessage: string) {
    setSavingSettings(true);
    setError(null);
    setNotice(null);
    try {
      const res = await updateAdminSettings(nextSettings);
      syncSettingsToForm(res.settings);
      setNotice(successMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await persistGlobalSettings(
      settings,
      'Global Config, Dynamic Rates, Payment Channels & Invoice Settings saved!'
    );
  }

  async function handleSaveBlacklist(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const keywords = blacklistKeywordsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const urls = blacklistUrlsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const updated: AgencySettings = {
      ...settings,
      blacklist: {
        keywords,
        urls,
        actionMode: settings.blacklist?.actionMode || 'flag',
      },
    };
    await persistGlobalSettings(updated, 'Content Blacklist & Safety Compliance Filter saved!');
  }

  async function handleOpenThread(userId: string) {
    setSelectedUserId(userId);
    setError(null);
    try {
      const res = await fetchUserMessages(userId);
      setThreadMessages(res.messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load messages.');
    }
  }

  async function handleSendReply(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedUserId || !replyText.trim()) return;
    setSendingReply(true);
    setError(null);
    try {
      const res = await sendSupportMessage({
        userId: selectedUserId,
        text: replyText.trim(),
      });
      setThreadMessages((prev) => [...prev, res.message]);
      setReplyText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reply.');
    } finally {
      setSendingReply(false);
    }
  }

  const analytics = useMemo(() => {
    const totalRevenueBDT = orders
      .filter((o) => o.status !== 'Rejected')
      .reduce((sum, o) => sum + (o.totalBDT || 0), 0);
    const activeCount = orders.filter((o) => o.status === 'Active/Running').length;
    const pendingCount = orders.filter(
      (o) => o.status === 'Pending Verification' || o.status === 'Flagged for Review'
    ).length;
    const pendingDeposits = deposits.filter((d) => d.status === 'Pending').length;
    return {
      totalUsers: users.length,
      totalRevenueBDT,
      activeCount,
      pendingCount,
      pendingDeposits,
    };
  }, [orders, users, deposits]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      const matchPlat = filterPlatform === 'All' || o.platform === filterPlatform;
      const matchStat = filterStatus === 'All' || o.status === filterStatus;
      const ownerName =
        typeof o.userId === 'object' && o.userId ? o.userId.name.toLowerCase() : '';
      const matchQuery =
        !q ||
        o.orderId.toLowerCase().includes(q) ||
        o.trxId.toLowerCase().includes(q) ||
        o.senderNumber.toLowerCase().includes(q) ||
        ownerName.includes(q);
      return matchPlat && matchStat && matchQuery;
    });
  }, [orders, filterPlatform, filterStatus, searchTerm]);

  if (authChecking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
        <span>
          {bi(
            'Verifying AM Boost Service Admin session...',
            'AM Boost Service অ্যাডমিন সেশন যাচাই করা হচ্ছে...'
          )}
        </span>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-6 shadow-2xl sm:p-8">
          <div className="text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-blue-400" />
            <h1 className="mt-3 text-2xl font-bold text-white">
              {bi(
                'AM Boost Service — Admin Control Center',
                'AM Boost Service — অ্যাডমিন কন্ট্রোল সেন্টার'
              )}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {bi(
                'Sign in with an Admin account to manage orders, wallet deposits, dynamic rates, promos, and safety filters.',
                'অর্ডার, ওয়ালেট ডিপোজিট, ডলার রেট, প্রোমো কোড এবং সেফটি ফিল্টার নিয়ন্ত্রণ করতে অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।'
              )}
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Admin Email or Phone', 'অ্যাডমিন ইমেইল বা ফোন')}
              </label>
              <input
                type="text"
                required
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="admin@amboost.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Password', 'পাসওয়ার্ড')}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
            >
              {loginLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{bi('Sign In to Admin Panel', 'অ্যাডমিন প্যানেলে লগইন করুন')}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            AM Boost Service (এএম বুস্ট সার্ভিস) · Dynamic Control
          </span>
          <h1 className="mt-2 text-3xl font-bold text-white">
            {bi('AM Boost Service — Admin Control Center', 'AM Boost Service — অ্যাডমিন কন্ট্রোল সেন্টার')}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void loadAllAdminData()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:border-blue-500"
        >
          <RefreshCw className="h-4 w-4" />
          <span>{bi('Refresh All', 'সব রিফ্রেশ করুন')}</span>
        </button>
      </div>

      {/* Overview Analytics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <span className="flex items-center gap-1.5 text-xs text-slate-400">
            <Users className="h-3.5 w-3.5 text-blue-400" /> {bi('Total Users', 'মোট ইউজার')}
          </span>
          <p className="mt-1 text-2xl font-bold text-white">{analytics.totalUsers}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <span className="flex items-center gap-1.5 text-xs text-slate-400">
            <DollarSign className="h-3.5 w-3.5 text-emerald-400" />{' '}
            {bi('Total Revenue (BDT)', 'মোট আয় (টাকা)')}
          </span>
          <p className="mt-1 text-2xl font-bold text-emerald-400">
            ৳{analytics.totalRevenueBDT.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <span className="flex items-center gap-1.5 text-xs text-slate-400">
            <Zap className="h-3.5 w-3.5 text-cyan-400" />{' '}
            {bi('Active Campaigns', 'চলমান ক্যাম্পেইন')}
          </span>
          <p className="mt-1 text-2xl font-bold text-white">{analytics.activeCount}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <span className="flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="h-3.5 w-3.5 text-amber-400" />{' '}
            {bi('Pending / Flagged', 'পেন্ডিং / ফ্ল্যাগড')}
          </span>
          <p className="mt-1 text-2xl font-bold text-amber-300">{analytics.pendingCount}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
        {[
          {
            id: 'orders' as const,
            label: bi(`Orders (${orders.length})`, `অর্ডারসমূহ (${orders.length})`),
            icon: ClipboardList,
          },
          {
            id: 'wallet' as const,
            label: bi(
              `Wallet Deposits (${analytics.pendingDeposits})`,
              `ওয়ালেট ডিপোজিট (${analytics.pendingDeposits})`
            ),
            icon: Wallet,
          },
          {
            id: 'promos' as const,
            label: bi(`Promo Codes (${promos.length})`, `প্রোমো কোড (${promos.length})`),
            icon: Tag,
          },
          {
            id: 'settings' as const,
            label: bi('Global Config & Pricing', 'প্রাইসিং ও গ্লোবাল কনফিগ'),
            icon: SettingsIcon,
          },
          {
            id: 'blacklist' as const,
            label: bi('Keywords & URLs Filter', 'কিওয়ার্ড ও লিংক ফিল্টার'),
            icon: ShieldAlert,
          },
          {
            id: 'users' as const,
            label: bi(`Users (${users.length})`, `ইউজার (${users.length})`),
            icon: Users,
          },
          {
            id: 'inbox' as const,
            label: bi(`Inbox (${threads.length})`, `ইনবক্স (${threads.length})`),
            icon: MessageSquare,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      {/* TAB 1: ORDERS & PAYMENT MANAGEMENT */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFilterPlatform(p)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    filterPlatform === p
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['All', ...STATUSES] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilterStatus(s)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    filterStatus === s
                      ? 'border-blue-500 bg-blue-600 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={bi(
                'Search Order ID, TrxID, phone, or client name...',
                'অর্ডার আইডি, TrxID, ফোন বা ক্লায়েন্টের নাম দিয়ে খুঁজুন...'
              )}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>

          <div className="divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900/75">
            {filteredOrders.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">No orders found.</div>
            ) : (
              filteredOrders.map((order) => {
                const owner =
                  typeof order.userId === 'object' && order.userId ? order.userId : null;
                const draft = metricDrafts[order.orderId] ?? {
                  metaCampaignId: order.metaCampaignId || '',
                  metaAdSetId: order.metaAdSetId || '',
                  spendUSD: String(order.metrics.spendUSD ?? 0),
                  reach: String(order.metrics.reach),
                  impressions: String(order.metrics.impressions),
                  clicks: String(order.metrics.clicks),
                };

                return (
                  <div key={order._id} className="space-y-3 p-5">
                    {order.complianceFlagged && (
                      <div className="flex items-center gap-2 rounded-lg border border-orange-500/40 bg-orange-500/10 px-3 py-2 text-xs text-orange-200">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-orange-400" />
                        <span>
                          <strong>Safety Filter Alert:</strong> Matched blacklisted term(s):{' '}
                          <code className="font-mono">
                            {(order.complianceMatchedTerms || []).join(', ')}
                          </code>
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="rounded bg-slate-950 px-2.5 py-0.5 font-mono text-sm font-bold text-white">
                            {order.orderId}
                          </code>
                          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-blue-300">
                            {order.platform} · {order.serviceType}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[order.status]}`}
                          >
                            {order.status}
                          </span>
                          {order.clientTag && (
                            <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-200">
                              {order.clientTag}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-300">
                          Client: <strong>{owner?.name || 'User'}</strong> ({owner?.phone || '—'}){' '}
                          · Budget: <strong>${order.budgetUSD}</strong> (
                          <strong className="text-emerald-400">
                            ৳{order.totalBDT.toLocaleString()}
                          </strong>
                          ) · {order.durationDays} days
                        </p>
                        <p className="text-xs text-slate-400">
                          Payment: <strong>{order.paymentMethod}</strong> · Sender:{' '}
                          <span className="font-mono text-white">{order.senderNumber}</span> ·
                          TrxID: <span className="font-mono text-amber-300">{order.trxId}</span> (
                          {order.paymentVerified ? 'Paid / Verified' : 'Unverified'})
                        </p>
                        <p className="text-xs text-slate-400">
                          Targeting: {order.targeting.country.join(', ')} ({order.targeting.area}) ·
                          Age {order.targeting.ageMin}-{order.targeting.ageMax} ·{' '}
                          {order.targeting.gender} · Niche: {order.targeting.audienceKeywords}
                        </p>
                        <a
                          href={order.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-blue-400 hover:underline"
                        >
                          <span>{order.postUrl}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <InvoiceGenerator
                          order={order}
                          client={{
                            name: owner?.name || 'Client',
                            email: owner?.email || '',
                            phone: owner?.phone || '',
                          }}
                          invoiceSettings={settings.invoiceSettings}
                        />

                        <select
                          aria-label={`Status for ${order.orderId}`}
                          value={order.status}
                          disabled={updatingOrderId === order.orderId}
                          onChange={(e) =>
                            void handleOrderAction(order, {
                              status: e.target.value as OrderStatus,
                            })
                          }
                          className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-white"
                        >
                          {STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>

                        {!order.paymentVerified && (
                          <button
                            type="button"
                            disabled={updatingOrderId === order.orderId}
                            onClick={() =>
                              void handleOrderAction(order, {
                                status: 'Access Approved',
                                paymentVerified: true,
                                pageAccessGranted: true,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Verify &amp; Approve</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                      <div>
                        <label className="block text-[11px] text-slate-400">
                          Meta Campaign ID
                        </label>
                        <input
                          type="text"
                          value={draft.metaCampaignId}
                          onChange={(e) =>
                            setMetricDrafts((prev) => ({
                              ...prev,
                              [order.orderId]: { ...draft, metaCampaignId: e.target.value },
                            }))
                          }
                          placeholder="e.g. 120210..."
                          className="mt-1 w-36 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400">
                          Meta Ad Set ID
                        </label>
                        <input
                          type="text"
                          value={draft.metaAdSetId}
                          onChange={(e) =>
                            setMetricDrafts((prev) => ({
                              ...prev,
                              [order.orderId]: { ...draft, metaAdSetId: e.target.value },
                            }))
                          }
                          placeholder="Optional"
                          className="mt-1 w-32 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400">Spend (USD)</label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={draft.spendUSD}
                          onChange={(e) =>
                            setMetricDrafts((prev) => ({
                              ...prev,
                              [order.orderId]: { ...draft, spendUSD: e.target.value },
                            }))
                          }
                          className="mt-1 w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400">Reach</label>
                        <input
                          type="number"
                          min={0}
                          value={draft.reach}
                          onChange={(e) =>
                            setMetricDrafts((prev) => ({
                              ...prev,
                              [order.orderId]: { ...draft, reach: e.target.value },
                            }))
                          }
                          className="mt-1 w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400">Impressions</label>
                        <input
                          type="number"
                          min={0}
                          value={draft.impressions}
                          onChange={(e) =>
                            setMetricDrafts((prev) => ({
                              ...prev,
                              [order.orderId]: { ...draft, impressions: e.target.value },
                            }))
                          }
                          className="mt-1 w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400">Results</label>
                        <input
                          type="number"
                          min={0}
                          value={draft.clicks}
                          onChange={(e) =>
                            setMetricDrafts((prev) => ({
                              ...prev,
                              [order.orderId]: { ...draft, clicks: e.target.value },
                            }))
                          }
                          className="mt-1 w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={updatingOrderId === order.orderId}
                        onClick={() => void handleOrderAction(order, { includeMetrics: true })}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:border-blue-500"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>Save Mapping &amp; Metrics</span>
                      </button>
                      {(order.metaCampaignId || order.metaAdSetId) && (
                        <button
                          type="button"
                          disabled={updatingOrderId === order.orderId}
                          onClick={() => void handleAdminSyncMeta(order)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Sync Meta API</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: WALLET DEPOSITS APPROVAL */}
      {activeTab === 'wallet' && (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75">
          {deposits.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No wallet deposit requests yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-950/75 uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">TxID</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Amount (BDT)</th>
                    <th className="px-4 py-3">Method &amp; TrxID</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {deposits.map((tx) => {
                    const client =
                      typeof tx.userId === 'object' && tx.userId ? tx.userId : null;
                    return (
                      <tr key={tx._id} className="hover:bg-slate-800/30">
                        <td className="px-4 py-3 font-mono font-bold text-white">{tx.txId}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-white">
                            {client?.name || 'User'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {client?.phone || '—'} · Wallet: ৳
                            {(client?.walletBalanceBDT ?? 0).toLocaleString()}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-bold text-emerald-400">
                          ৳{tx.amountBDT.toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-slate-200">{tx.paymentMethod}</div>
                          <div className="font-mono text-[11px] text-amber-300">
                            {tx.trxId} ({tx.senderNumber})
                          </div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-200">{tx.status}</td>
                        <td className="px-4 py-3">
                          {tx.status === 'Pending' ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={reviewingTxId === tx._id}
                                onClick={() => void handleReviewDeposit(tx, 'Approved')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-500"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                disabled={reviewingTxId === tx._id}
                                onClick={() => void handleReviewDeposit(tx, 'Rejected')}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 font-semibold text-red-300"
                              >
                                <XCircle className="h-3 w-3" />
                                <span>Reject</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-500">Processed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PROMO CODES & BROADCAST ENGINE */}
      {activeTab === 'promos' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreatePromo}
            className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:grid-cols-4 sm:items-end"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Promo Code</label>
              <input
                type="text"
                required
                value={newPromoCode}
                onChange={(e) => setNewPromoCode(e.target.value)}
                placeholder="e.g. AMBOOST20"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm uppercase text-white outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Discount (%)</label>
              <input
                type="number"
                min={1}
                max={90}
                required
                value={newPromoDiscount}
                onChange={(e) => setNewPromoDiscount(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Valid Until</label>
              <input
                type="date"
                required
                value={newPromoExpiry}
                onChange={(e) => setNewPromoExpiry(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={savingPromo}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
            >
              {savingPromo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>Create Promo</span>
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75">
            {promos.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                No promo codes configured yet.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-950/75 uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Discount</th>
                    <th className="px-4 py-3">Valid Until</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions &amp; Broadcast</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {promos.map((promo) => (
                    <tr key={promo._id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono font-bold text-white">{promo.code}</td>
                      <td className="px-4 py-3 font-semibold text-emerald-400">
                        {promo.discountPercent}% OFF
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {new Date(promo.validUntil).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void handleTogglePromo(promo)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            promo.isActive
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {promo.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={broadcastingId === promo._id}
                            onClick={() => void handleBroadcastPromo(promo)}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                          >
                            <Megaphone className="h-3 w-3" />
                            <span>
                              {broadcastingId === promo._id
                                ? 'Sending...'
                                : 'Send Promo Alert'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeletePromo(promo._id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-red-300 hover:bg-red-500/20"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: GLOBAL CONFIG & DYNAMIC PRICING */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/75 p-6"
        >
          <div>
            <h2 className="text-lg font-bold text-white">
              {bi('Dynamic Exchange Rate & Pricing Engine', 'ডায়নামিক ডলার রেট ও প্রাইসিং ইঞ্জিন')}
            </h2>
            <p className="text-xs text-slate-400">
              Formula: Total BDT = ((Base USD × USD Rate) + Agency Fee) × (1 + VAT%). Saving
              notifies all registered users.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                USD → BDT Rate (৳)
              </label>
              <input
                type="number"
                min={1}
                value={settings.usdRate}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, usdRate: Number(e.target.value) || 130 }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Agency Fee Mode
              </label>
              <select
                value={settings.agencyFeeType}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    agencyFeeType: e.target.value as 'percent' | 'flat',
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="percent">Percentage (%)</option>
                <option value="flat">Flat Amount (BDT)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Commission (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={settings.commissionFee}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    commissionFee: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Flat Agency Fee (৳)
              </label>
              <input
                type="number"
                min={0}
                value={settings.flatCommissionBDT}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    flatCommissionBDT: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                System VAT (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={settings.vatPercent}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    vatPercent: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Default Reseller Discount (%)
              </label>
              <input
                type="number"
                min={0}
                max={80}
                value={settings.resellerDefaultDiscountPercent ?? 15}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    resellerDefaultDiscountPercent: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          {/* Active Payment Channels & Numbers */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <h3 className="text-sm font-bold text-white">
              Active Payment Methods &amp; Account Numbers
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  { key: 'bkash', label: 'bKash' },
                  { key: 'nagad', label: 'Nagad' },
                  { key: 'rocket', label: 'Rocket' },
                  { key: 'binance', label: 'Binance Pay' },
                ] as const
              ).map((ch) => (
                <div key={ch.key} className="space-y-2">
                  <label className="flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>{ch.label}</span>
                    <input
                      type="checkbox"
                      checked={settings.activePaymentMethods[ch.key]}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          activePaymentMethods: {
                            ...prev.activePaymentMethods,
                            [ch.key]: e.target.checked,
                          },
                        }))
                      }
                      className="h-4 w-4 accent-blue-600"
                    />
                  </label>
                  <input
                    type="text"
                    value={settings.paymentAccounts[ch.key]}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        paymentAccounts: {
                          ...prev.paymentAccounts,
                          [ch.key]: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* PDF Invoice Generator Settings */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <h3 className="text-sm font-bold text-white">PDF Invoice Generator Settings</h3>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-200">
              <input
                type="checkbox"
                checked={settings.invoiceSettings.showFeeBreakdown}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    invoiceSettings: {
                      ...prev.invoiceSettings,
                      showFeeBreakdown: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-blue-600"
              />
              <span>
                Show itemized Base + Agency Fee + VAT breakdown (uncheck for Flat Total invoice)
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-indigo-200">
              <input
                type="checkbox"
                checked={Boolean(settings.invoiceSettings.whiteLabelMode)}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    invoiceSettings: {
                      ...prev.invoiceSettings,
                      whiteLabelMode: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-indigo-600"
              />
              <span>
                White-Label PDF Invoices (remove AM Boost Service branding for Resellers / Sub-Agencies)
              </span>
            </label>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                PDF Invoice Footer Notes (Terms &amp; Policy)
              </label>
              <textarea
                rows={2}
                value={settings.invoiceSettings.footerNotes}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    invoiceSettings: {
                      ...prev.invoiceSettings,
                      footerNotes: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {/* Combo Packages Manager */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <h3 className="text-sm font-bold text-white">
              Combo Packages (Dynamic USD Base → Auto BDT)
            </h3>
            <div className="space-y-2">
              {(settings.comboPackages || []).map((combo, idx) => (
                <div
                  key={combo.id}
                  className="grid gap-2 rounded-xl border border-slate-800 bg-slate-900 p-3 sm:grid-cols-6 sm:items-center"
                >
                  <input
                    type="text"
                    value={combo.name}
                    onChange={(e) => {
                      const next = [...settings.comboPackages];
                      next[idx] = { ...combo, name: e.target.value };
                      setSettings((prev) => ({ ...prev, comboPackages: next }));
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={combo.description}
                    onChange={(e) => {
                      const next = [...settings.comboPackages];
                      next[idx] = { ...combo, description: e.target.value };
                      setSettings((prev) => ({ ...prev, comboPackages: next }));
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={1}
                    value={combo.baseUSD}
                    onChange={(e) => {
                      const next = [...settings.comboPackages];
                      next[idx] = { ...combo, baseUSD: Number(e.target.value) || 1 };
                      setSettings((prev) => ({ ...prev, comboPackages: next }));
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={combo.active}
                        onChange={(e) => {
                          const next = [...settings.comboPackages];
                          next[idx] = { ...combo, active: e.target.checked };
                          setSettings((prev) => ({ ...prev, comboPackages: next }));
                        }}
                      />
                      Active
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          comboPackages: prev.comboPackages.filter((c) => c.id !== combo.id),
                        }))
                      }
                      className="text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-2 pt-2 sm:grid-cols-6">
              <input
                type="text"
                value={newComboName}
                onChange={(e) => setNewComboName(e.target.value)}
                placeholder="New Combo Title"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white sm:col-span-2"
              />
              <input
                type="text"
                value={newComboDesc}
                onChange={(e) => setNewComboDesc(e.target.value)}
                placeholder="Description"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
              />
              <input
                type="number"
                min={1}
                value={newComboUSD}
                onChange={(e) => setNewComboUSD(e.target.value)}
                placeholder="USD"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
              />
              <input
                type="number"
                min={1}
                value={newComboDays}
                onChange={(e) => setNewComboDays(e.target.value)}
                placeholder="Days"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddComboPackage}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-blue-500/50 bg-blue-600/20 px-3 py-1.5 text-xs font-semibold text-blue-300"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Combo</span>
              </button>
            </div>
          </div>

          {/* Agency Access & Social Contact Links */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Agency FB Page Access Link
              </label>
              <input
                type="url"
                value={settings.agencyFbLink}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, agencyFbLink: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Admin Facebook URL
              </label>
              <input
                type="url"
                value={settings.contactLinks.fb}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    contactLinks: { ...prev.contactLinks, fb: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Admin Telegram URL
              </label>
              <input
                type="url"
                value={settings.contactLinks.telegram}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    contactLinks: { ...prev.contactLinks, telegram: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Admin WhatsApp URL
              </label>
              <input
                type="url"
                value={settings.contactLinks.whatsapp}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    contactLinks: { ...prev.contactLinks, whatsapp: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Save Global Config &amp; Pricing</span>
          </button>
        </form>
      )}

      {/* TAB 5: CONTENT BLACKLIST & SAFETY COMPLIANCE */}
      {activeTab === 'blacklist' && (
        <form
          onSubmit={handleSaveBlacklist}
          className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/75 p-6"
        >
          <div>
            <h2 className="text-lg font-bold text-white">
              Keywords &amp; URLs Safety Compliance Filter
            </h2>
            <p className="text-xs text-slate-400">
              Any boost submission containing these keywords or domains in the URL, package note,
              or targeting keywords is automatically handled by the rule below.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Blacklisted Keywords (comma-separated)
            </label>
            <textarea
              rows={3}
              value={blacklistKeywordsInput}
              onChange={(e) => setBlacklistKeywordsInput(e.target.value)}
              placeholder="casino, gambling, betting, scam, porn"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Blacklisted URLs / Domains (comma-separated)
            </label>
            <textarea
              rows={2}
              value={blacklistUrlsInput}
              onChange={(e) => setBlacklistUrlsInput(e.target.value)}
              placeholder="spam-link.xyz, blocked-domain.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Enforcement Action Mode
            </label>
            <select
              value={settings.blacklist?.actionMode || 'flag'}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  blacklist: {
                    ...prev.blacklist,
                    actionMode: e.target.value as 'reject' | 'flag',
                  },
                }))
              }
              className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
            >
              <option value="flag">Flag for Admin Review (status: Flagged for Review)</option>
              <option value="reject">Auto-Reject Submission (block order creation)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Save Compliance Filter</span>
          </button>
        </form>
      )}

      {/* TAB 6: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-950/75 uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Wallet</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Total Spend</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3 font-semibold text-white">{u.name}</td>
                    <td className="px-4 py-3 text-slate-300">{u.email}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{u.phone}</td>
                    <td className="px-4 py-3">
                      <span className="uppercase text-blue-300">{u.role}</span>
                      {(u.isReseller || u.role === 'reseller') && (
                        <span className="ml-1.5 rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200">
                          {u.resellerDiscountPercent || settings.resellerDefaultDiscountPercent || 15}%
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-cyan-300">
                      ৳{(u.walletBalanceBDT ?? 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-white">{u.orderCount}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-400">
                      ৳{u.totalSpentBDT.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      {u.role !== 'admin' && (
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleToggleReseller(u)}
                            className={`rounded-lg px-2.5 py-1 font-semibold ${
                              u.isReseller || u.role === 'reseller'
                                ? 'border border-indigo-400/50 bg-indigo-600/25 text-indigo-200'
                                : 'border border-slate-700 bg-slate-800 text-slate-300'
                            }`}
                          >
                            {u.isReseller || u.role === 'reseller'
                              ? 'Revoke Reseller'
                              : 'Make Reseller'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleBan(u)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                              u.isBanned
                                ? 'bg-emerald-600 text-white'
                                : 'border border-red-500/40 bg-red-500/10 text-red-300'
                            }`}
                          >
                            <Ban className="h-3 w-3" />
                            <span>{u.isBanned ? 'Unban' : 'Ban User'}</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: ADMIN INBOX */}
      {activeTab === 'inbox' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            <h2 className="mb-3 text-sm font-bold text-white">
              {bi('Client Conversations', 'ক্লায়েন্ট মেসেজ তালিকা')}
            </h2>
            {threads.length === 0 ? (
              <p className="text-xs text-slate-500">No client messages yet.</p>
            ) : (
              <div className="space-y-2">
                {threads.map((t) => (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => void handleOpenThread(t._id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      selectedUserId === t._id
                        ? 'border-blue-500 bg-blue-500/15'
                        : 'border-slate-800 bg-slate-950/75'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">
                        {t.userName || 'Client'} ({t.userPhone || '—'})
                      </span>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                        {t.count}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-400">{t.lastMessage}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/75 p-4 lg:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-sm font-bold text-white">
                {selectedUserId ? `Chat Thread` : 'Select a client conversation'}
              </span>
              {selectedUserId && (
                <button
                  type="button"
                  onClick={() => void handleOpenThread(selectedUserId)}
                  className="text-xs text-blue-400 hover:underline"
                >
                  Refresh
                </button>
              )}
            </div>

            <div className="my-3 h-72 space-y-2.5 overflow-y-auto pr-1">
              {threadMessages.map((m) => (
                <div
                  key={m._id}
                  className={`flex flex-col ${
                    m.senderRole === 'admin' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-3.5 py-2 text-xs ${
                      m.senderRole === 'admin'
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-700 bg-slate-950 text-slate-200'
                    }`}
                  >
                    <div className="mb-0.5 text-[10px] opacity-75">
                      {m.senderName} · {new Date(m.timestamp).toLocaleTimeString()}
                    </div>
                    <p>{m.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendReply} className="flex gap-2 border-t border-slate-800 pt-3">
              <input
                type="text"
                disabled={!selectedUserId}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={selectedUserId ? 'Reply as AM Boost Admin...' : 'Select a thread first'}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-blue-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!selectedUserId || sendingReply}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>Reply</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
