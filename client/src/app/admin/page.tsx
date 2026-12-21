'use client';

import { useSearchParams } from 'next/navigation';
import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Bell,
  Check,
  CheckCircle2,
  Clapperboard,
  ClipboardList,
  Clock,
  Copy,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  KeyRound,
  Layers,
  Loader2,
  Megaphone,
  MessageSquare,
  Minus,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings as SettingsIcon,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { InvoiceGenerator } from '@/components/InvoiceGenerator';
import { OtpChallengeBox } from '@/components/OtpChallengeBox';
import { PasswordInput } from '@/components/PasswordInput';
import { PlatformIcon } from '@/components/PlatformIcon';
import {
  AdminAlertsConfig,
  AdminUserRow,
  AgencySettings,
  AuthUser,
  BoostOrder,
  CatalogPricingUnit,
  CatalogServiceCategory,
  ChatMessage,
  ChatThread,
  ComboPackage,
  DEFAULT_SETTINGS,
  EngagementType,
  OrderStatus,
  OtpChallengeResponse,
  Platform,
  PromoCodeItem,
  SafollowServiceRow,
  ServiceCatalogItem,
  WalletTransactionItem,
  adminSyncOrderMeta,
  adjustAdminUserWallet,
  broadcastPromoAlert,
  createAdminPromo,
  createAdminUser,
  deleteAdminPromo,
  fetchAdminAlertsConfig,
  fetchAdminDeposits,
  fetchAdminPromos,
  fetchAdminThreads,
  fetchAdminUsers,
  fetchAllOrders,
  fetchCurrentUser,
  fetchSafollowBalance,
  fetchSafollowServices,
  fetchSettings,
  fetchUserMessages,
  getAnimationDownloadUrl,
  getStoredToken,
  loginUser,
  manageAdminUser,
  requestSafollowRefill,
  resendLoginOtp,
  reviewWalletDeposit,
  sendAdminOrderToSafollow,
  sendSupportMessage,
  setStoredSession,
  syncAllSafollowOrders,
  syncSafollowOrderStatus,
  testAdminAlerts,
  toggleBanUser,
  toggleResellerRole,
  updateAdminAlertsConfig,
  updateAdminOrder,
  updateAdminPromo,
  updateAdminSettings,
  uploadAnimationVideo,
  verifyLoginOtp,
} from '@/lib/api';

type AdminTab =
  | 'orders'
  | 'services'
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
  'Animation Video',
  'Combo Packages',
];

const STATUSES: OrderStatus[] = [
  'Pending Approval',
  'Pending Verification',
  'Access Approved',
  'In progress',
  'Active/Running',
  'Partial',
  'Completed',
  'Canceled',
  'Rejected',
  'Flagged for Review',
];

const STATUS_BADGE: Record<OrderStatus, string> = {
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

const VALID_ADMIN_TABS: AdminTab[] = [
  'orders',
  'services',
  'wallet',
  'promos',
  'settings',
  'blacklist',
  'users',
  'inbox',
];

const CATALOG_CATEGORIES: CatalogServiceCategory[] = [
  'Facebook Boost',
  'YouTube Boost',
  'TikTok Boost',
  'FB Followers',
  'Group Promotion',
  'Animation Video',
];

function AdminControlContent() {
  const { bi } = usePreferences();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const inspectUserParam = searchParams.get('inspectUser');

  const [authChecking, setAuthChecking] = useState(true);
  const [adminUser, setAdminUser] = useState<AuthUser | null>(null);

  // Admin inline login
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [adminChallenge, setAdminChallenge] = useState<OtpChallengeResponse | null>(null);
  const [adminOtp, setAdminOtp] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [lastSyncedTab, setLastSyncedTab] = useState<string | null>(null);
  const [lastInspectedUserParam, setLastInspectedUserParam] = useState<string | null>(null);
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

  // Blacklist & Audience drafts
  const [blacklistKeywordsInput, setBlacklistKeywordsInput] = useState('');
  const [blacklistUrlsInput, setBlacklistUrlsInput] = useState('');
  const [audienceCountriesInput, setAudienceCountriesInput] = useState('');
  const [audienceNichesInput, setAudienceNichesInput] = useState('');

  // Combo draft
  const [newComboName, setNewComboName] = useState('');
  const [newComboDesc, setNewComboDesc] = useState('');
  const [newComboUSD, setNewComboUSD] = useState('15');
  const [newComboDays, setNewComboDays] = useState('7');

  // Instant Telegram / WhatsApp alert settings
  const [alertsConfig, setAlertsConfig] = useState<AdminAlertsConfig>({
    enabled: true,
    adminChatId: '',
    hasBotToken: false,
    botTokenPreview: '',
    whatsappAlertPhone: '',
    hasWhatsappApiKey: false,
  });
  const [alertBotTokenInput, setAlertBotTokenInput] = useState('');
  const [alertWhatsappApiKeyInput, setAlertWhatsappApiKeyInput] = useState('');
  const [savingAlerts, setSavingAlerts] = useState(false);
  const [testingAlerts, setTestingAlerts] = useState(false);

  // Services Catalog editor states
  const [catalogPlatformTab, setCatalogPlatformTab] =
    useState<CatalogServiceCategory>('FB Followers');
  const [newSvcTitle, setNewSvcTitle] = useState('');
  const [newSvcBadge, setNewSvcBadge] = useState('Non-Drop');
  const [newSvcDesc, setNewSvcDesc] = useState('');
  const [newSvcPrice, setNewSvcPrice] = useState('150');
  const [newSvcUnit, setNewSvcUnit] = useState<CatalogPricingUnit>('per_1k');
  const [newSvcEngType, setNewSvcEngType] = useState<EngagementType>('Followers');
  const [newSvcProvider, setNewSvcProvider] = useState<'manual' | 'safollow'>('manual');
  const [newSvcProviderId, setNewSvcProviderId] = useState('');
  const [newSvcProviderRateUSD, setNewSvcProviderRateUSD] = useState('0');
  const [newSvcMinQty, setNewSvcMinQty] = useState('100');
  const [newSvcMaxQty, setNewSvcMaxQty] = useState('1000000');

  // SAFollow API Integration states
  const [safollowBalance, setSafollowBalance] = useState<{
    balance?: string;
    currency?: string;
  } | null>(null);
  const [safollowBalanceLoading, setSafollowBalanceLoading] = useState(false);
  const [safollowServices, setSafollowServices] = useState<SafollowServiceRow[]>([]);
  const [safollowServicesLoading, setSafollowServicesLoading] = useState(false);
  const [safollowModalOpen, setSafollowModalOpen] = useState(false);
  const [safollowSearch, setSafollowSearch] = useState('');
  const [safollowDrafts, setSafollowDrafts] = useState<
    Record<string, { serviceId: string; quantity: string }>
  >({});
  const [safollowActionOrderId, setSafollowActionOrderId] = useState<string | null>(null);
  const [syncingAllSafollow, setSyncingAllSafollow] = useState(false);

  // Inbox state
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [threadMessages, setThreadMessages] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [savingSettings, setSavingSettings] = useState(false);
  const [selectedOrderForCopy, setSelectedOrderForCopy] = useState<BoostOrder | null>(null);
  const [copiedOrderDetails, setCopiedOrderDetails] = useState(false);
  const [copiedFieldKey, setCopiedFieldKey] = useState<string | null>(null);
  const [viewingUserOrders, setViewingUserOrders] = useState<AdminUserRow | null>(null);
  const [videoUrlDrafts, setVideoUrlDrafts] = useState<Record<string, string>>({});
  const [uploadingOrderId, setUploadingOrderId] = useState<string | null>(null);

  // User Full Control & Create Client states
  const [managingUser, setManagingUser] = useState<AdminUserRow | null>(null);
  const [walletAdjustAmount, setWalletAdjustAmount] = useState('500');
  const [walletAdjustMethod, setWalletAdjustMethod] = useState('bKash / Admin Credit');
  const [walletAdjustNote, setWalletAdjustNote] = useState('');
  const [walletAdjustLoading, setWalletAdjustLoading] = useState(false);
  const [editUserName, setEditUserName] = useState('');
  const [editUserPhone, setEditUserPhone] = useState('');
  const [editUserTwoFactor, setEditUserTwoFactor] = useState(true);
  const [editUserEmailVerified, setEditUserEmailVerified] = useState(true);
  const [savingManagedUser, setSavingManagedUser] = useState(false);

  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserWallet, setNewUserWallet] = useState('0');
  const [newUserTwoFactor, setNewUserTwoFactor] = useState(true);
  const [creatingUser, setCreatingUser] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function openManageUserModal(u: AdminUserRow) {
    setManagingUser(u);
    setEditUserName(u.name);
    setEditUserPhone(u.phone);
    setEditUserTwoFactor(u.twoFactorEnabled !== false);
    setEditUserEmailVerified(u.emailVerified !== false);
    setWalletAdjustAmount('500');
    setWalletAdjustMethod('bKash / Admin Credit');
    setWalletAdjustNote('');
  }

  async function handleWalletAdjust(action: 'add' | 'deduct') {
    if (!managingUser) return;
    const amt = Math.round(Number(walletAdjustAmount) || 0);
    if (amt < 1) {
      setError('Enter a valid BDT amount (>= 1).');
      return;
    }
    setWalletAdjustLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adjustAdminUserWallet(managingUser._id, {
        action,
        amountBDT: amt,
        paymentMethod: walletAdjustMethod,
        note: walletAdjustNote.trim() || undefined,
      });
      setUsers((prev) =>
        prev.map((row) =>
          row._id === managingUser._id
            ? { ...row, walletBalanceBDT: res.user.walletBalanceBDT }
            : row
        )
      );
      setManagingUser((prev) =>
        prev ? { ...prev, walletBalanceBDT: res.user.walletBalanceBDT } : prev
      );
      setWalletAdjustNote('');
      setNotice(
        `${action === 'add' ? 'Added' : 'Deducted'} ৳${amt.toLocaleString()} ${
          action === 'add' ? 'to' : 'from'
        } ${managingUser.name}'s wallet! New balance: ৳${(res.user.walletBalanceBDT ?? 0).toLocaleString()}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update wallet balance.');
    } finally {
      setWalletAdjustLoading(false);
    }
  }

  async function handleSaveManagedUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!managingUser) return;
    setSavingManagedUser(true);
    setError(null);
    setNotice(null);
    try {
      const res = await manageAdminUser(managingUser._id, {
        name: editUserName.trim(),
        phone: editUserPhone.trim(),
        twoFactorEnabled: editUserTwoFactor,
        emailVerified: editUserEmailVerified,
      });
      setUsers((prev) =>
        prev.map((row) =>
          row._id === managingUser._id
            ? {
                ...row,
                name: res.user.name,
                phone: res.user.phone,
                twoFactorEnabled: res.user.twoFactorEnabled,
                emailVerified: res.user.emailVerified,
              }
            : row
        )
      );
      setManagingUser((prev) => (prev ? { ...prev, ...res.user } : prev));
      setNotice(`Updated user profile & OTP settings for ${res.user.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user settings.');
    } finally {
      setSavingManagedUser(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreatingUser(true);
    setError(null);
    setNotice(null);
    try {
      const res = await createAdminUser({
        name: newUserName.trim(),
        email: newUserEmail.trim(),
        phone: newUserPhone.trim(),
        password: newUserPassword,
        walletBalanceBDT: Number(newUserWallet) || 0,
        twoFactorEnabled: newUserTwoFactor,
      });
      setUsers((prev) => [res.user, ...prev]);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPhone('');
      setNewUserPassword('');
      setNewUserWallet('0');
      setShowCreateUser(false);
      setNotice(
        `Client account created for ${res.user.name} (${res.user.email}) with ৳${(res.user.walletBalanceBDT ?? 0).toLocaleString()} wallet balance.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create client user.');
    } finally {
      setCreatingUser(false);
    }
  }

  function formatFullOrderCopyText(order: BoostOrder): string {
    const owner = typeof order.userId === 'object' && order.userId ? order.userId : null;
    const bd = order.boostDetails;
    if (bd) {
      const fbLines = [
        `=== AM Boost Service — Facebook Boost Setup (${order.orderId}) ===`,
        `Order ID: ${order.orderId}`,
        `Status: ${order.status}`,
        `Client: ${owner?.name || 'User'} (${owner?.phone || 'N/A'})`,
        `Post / Page Link: ${bd.postUrl || order.postUrl}`,
        `Goal / Objective: ${bd.goal || order.objective}`,
        `Action Button (CTA): ${bd.ctaButton || 'No button'}`,
      ];
      if (bd.websiteUrl) fbLines.push(`Website URL: ${bd.websiteUrl}`);
      if (bd.phoneNumber) fbLines.push(`Call Phone Number: ${bd.phoneNumber}`);
      fbLines.push(
        `Special Ad Category: ${bd.specialCategory || 'None'}`,
        `Offer / Advantage+ Notes: ${bd.offerText || 'None'}`,
        `Target Locations: ${(bd.locations?.length ? bd.locations : order.targeting.country).join(', ')}`,
        `Age Range: ${bd.ageMin ?? order.targeting.ageMin} - ${bd.ageMax ?? order.targeting.ageMax}`,
        `Gender: ${bd.gender || order.targeting.gender}`,
        `Detailed Interests: ${bd.interests || order.targeting.audienceKeywords}`,
        `Placements: ${(bd.placements?.length ? bd.placements : ['Facebook', 'Instagram', 'Messenger']).join(', ')}`,
        `Daily Budget: $${bd.dailyBudget} USD | Duration: ${bd.durationDays} day(s) | Total Budget: $${bd.totalBudget} USD (৳${order.totalBDT.toLocaleString()})`,
        `Payment: ${order.paymentMethod} · ${order.senderNumber} · TrxID: ${order.trxId} (${order.paymentVerified ? 'Verified' : 'Pending'})`,
        `Page Access Granted: ${order.pageAccessGranted ? 'Yes' : 'No'}`
      );
      if (order.adCopy) fbLines.push(`Ad Copy: ${order.adCopy}`);
      return fbLines.join('\n');
    }

    const lines = [
      `=== AM Boost Service — Order Details ===`,
      `Order ID: ${order.orderId}`,
      `Status: ${order.status}`,
      `Created: ${new Date(order.createdAt).toLocaleString()}`,
      `Client Name: ${owner?.name || 'User'}`,
      `Client Phone: ${owner?.phone || 'N/A'}`,
      `Client Email: ${owner?.email || 'N/A'}`,
      `Platform / Service: ${order.platform} — ${order.serviceType}`,
      `Objective: ${order.objective}`,
      `Target / Post URL: ${order.postUrl}`,
    ];
    if (order.quantity) {
      lines.push(`Quantity: ${order.quantity.toLocaleString()} (${order.engagementType || order.serviceType})`);
    }
    if (order.animationSpec) {
      lines.push(
        `Animation Video Style: ${order.animationSpec.videoStyle}`,
        `Video Category: ${order.animationSpec.videoCategory}`,
        `Duration: ${order.animationSpec.durationMinutes} min`,
        `Script / Topic Notes: ${order.animationSpec.scriptNotes || 'N/A'}`
      );
      if (order.animationSpec.deliverableUrl) {
        lines.push(`Deliverable Video URL: ${getAnimationDownloadUrl(order.orderId)}`);
      }
    } else if (!order.quantity) {
      lines.push(
        `Target Countries: ${order.targeting.country.join(', ')}`,
        `City / Area: ${order.targeting.area}`,
        `Age Range: ${order.targeting.ageMin} - ${order.targeting.ageMax}`,
        `Gender: ${order.targeting.gender}`,
        `Audience Keywords: ${order.targeting.audienceKeywords}`
      );
    }
    lines.push(
      `Budget: $${order.budgetUSD} USD | Total BDT: ৳${order.totalBDT.toLocaleString()} | Duration: ${order.durationDays} day(s)`,
      `Payment Method: ${order.paymentMethod}`,
      `Sender Number: ${order.senderNumber}`,
      `TrxID: ${order.trxId}`,
      `Payment Verified: ${order.paymentVerified ? 'Yes' : 'No'}`,
      `Page Access Granted: ${order.pageAccessGranted ? 'Yes' : 'No'}`
    );
    if (order.clientTag) lines.push(`Client Tag: ${order.clientTag}`);
    return lines.join('\n');
  }

  async function handleCopyFullOrder(order: BoostOrder) {
    try {
      await navigator.clipboard.writeText(formatFullOrderCopyText(order));
      setCopiedOrderDetails(true);
      setTimeout(() => setCopiedOrderDetails(false), 2000);
    } catch {
      setError('Clipboard copy permission blocked by browser.');
    }
  }

  async function handleCopyField(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedFieldKey(key);
      setTimeout(() => {
        setCopiedFieldKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      setError('Clipboard copy permission blocked by browser.');
    }
  }

  function renderCopyFieldRow(opts: {
    fieldKey: string;
    label: string;
    value: string;
    href?: string;
    chips?: string[];
  }) {
    const isCopied = copiedFieldKey === opts.fieldKey;
    return (
      <div
        key={opts.fieldKey}
        className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-950/90 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {opts.label}
          </span>
          {opts.href ? (
            <a
              href={opts.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 inline-flex max-w-full items-center gap-1 break-all text-xs font-semibold text-blue-400 hover:underline"
            >
              <span>{opts.value}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          ) : (
            <p className="mt-0.5 break-words text-xs font-semibold text-white">{opts.value}</p>
          )}
          {opts.chips && opts.chips.length > 1 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {opts.chips.map((chip, idx) => {
                const chipKey = `${opts.fieldKey}-chip-${idx}`;
                const chipCopied = copiedFieldKey === chipKey;
                return (
                  <button
                    key={chipKey}
                    type="button"
                    onClick={() => void handleCopyField(chipKey, chip)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-medium transition ${
                      chipCopied
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-blue-500 hover:text-white'
                    }`}
                  >
                    <span>{chip}</span>
                    {chipCopied ? (
                      <Check className="h-2.5 w-2.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-2.5 w-2.5 text-slate-400" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => void handleCopyField(opts.fieldKey, opts.value)}
          className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition sm:self-center ${
            isCopied
              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
              : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-blue-500 hover:text-white'
          }`}
        >
          {isCopied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          <span>{isCopied ? bi('Copied', 'কপি হয়েছে') : bi('Copy', 'কপি')}</span>
        </button>
      </div>
    );
  }

  async function handleVideoFileUpload(order: BoostOrder, file: File) {
    if (file.size > 24 * 1024 * 1024) {
      setError('Video file exceeds 24MB limit. Please compress or paste a cloud download URL instead.');
      return;
    }
    setUploadingOrderId(order.orderId);
    setError(null);
    setNotice(null);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const comma = result.indexOf(',');
          resolve(comma >= 0 ? result.slice(comma + 1) : result);
        };
        reader.onerror = () => reject(new Error('Failed to read selected video file.'));
        reader.readAsDataURL(file);
      });

      const res = await uploadAnimationVideo(order.orderId, file.name, base64Data);
      setOrders((prev) => prev.map((o) => (o.orderId === order.orderId ? res.order : o)));
      setNotice(`Animation video uploaded for ${order.orderId} and marked Completed!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setUploadingOrderId(null);
    }
  }

  async function handleSaveVideoUrl(order: BoostOrder) {
    const url = (videoUrlDrafts[order.orderId] ?? order.animationSpec?.deliverableUrl ?? '').trim();
    if (!url) {
      setError('Enter a video download URL or upload a file from your computer.');
      return;
    }
    setUpdatingOrderId(order.orderId);
    setError(null);
    setNotice(null);
    try {
      const res = await updateAdminOrder(order.orderId, {
        animationDeliverableUrl: url,
        status: 'Completed',
      });
      setOrders((prev) => prev.map((o) => (o.orderId === order.orderId ? res.order : o)));
      setNotice(`Deliverable URL saved for ${order.orderId} and marked Completed!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save video deliverable URL.');
    } finally {
      setUpdatingOrderId(null);
    }
  }

  const syncSettingsToForm = useCallback((loaded: AgencySettings) => {
    setSettings(loaded);
    setBlacklistKeywordsInput((loaded.blacklist?.keywords || []).join(', '));
    setBlacklistUrlsInput((loaded.blacklist?.urls || []).join(', '));
    setAudienceCountriesInput(
      (loaded.audienceConfig?.countries || DEFAULT_SETTINGS.audienceConfig!.countries).join(', ')
    );
    setAudienceNichesInput(
      (loaded.audienceConfig?.niches || DEFAULT_SETTINGS.audienceConfig!.niches).join(', ')
    );
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (tabParam && VALID_ADMIN_TABS.includes(tabParam as AdminTab) && tabParam !== lastSyncedTab) {
        setLastSyncedTab(tabParam);
        setActiveTab(tabParam as AdminTab);
      }
      if (inspectUserParam && inspectUserParam !== lastInspectedUserParam && users.length > 0) {
        const matched = users.find((u) => u._id === inspectUserParam);
        setLastInspectedUserParam(inspectUserParam);
        if (matched) {
          setActiveTab('users');
          setManagingUser(matched);
          setEditUserName(matched.name);
          setEditUserPhone(matched.phone);
          setEditUserTwoFactor(matched.twoFactorEnabled !== false);
          setEditUserEmailVerified(matched.emailVerified !== false);
          setWalletAdjustAmount('500');
          setWalletAdjustMethod('bKash / Admin Credit');
          setWalletAdjustNote('');
        }
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [tabParam, inspectUserParam, lastSyncedTab, lastInspectedUserParam, users]);

  const loadAllAdminData = useCallback(async () => {
    setError(null);
    try {
      const [ordersRes, usersRes, settingsRes, threadsRes, promosRes, depositsRes, alertsRes] =
        await Promise.all([
          fetchAllOrders(),
          fetchAdminUsers(),
          fetchSettings(),
          fetchAdminThreads(),
          fetchAdminPromos(),
          fetchAdminDeposits(),
          fetchAdminAlertsConfig().catch(() => null),
        ]);
      setOrders(ordersRes.orders);
      setUsers(usersRes.users);
      syncSettingsToForm(settingsRes.settings);
      setThreads(threadsRes.threads);
      setPromos(promosRes.promos);
      setDeposits(depositsRes.deposits);
      if (alertsRes?.config) {
        setAlertsConfig(alertsRes.config);
      }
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
      if (res.requiresOtp) {
        setAdminChallenge(res);
        setAdminOtp('');
        return;
      }
      if (!res.user || !res.token) {
        setError(bi('Admin login failed.', 'অ্যাডমিন লগইন ব্যর্থ হয়েছে।'));
        return;
      }
      if (res.user.role !== 'admin') {
        setError(bi('This account does not have Admin privileges.', 'এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই।'));
        return;
      }
      setStoredSession(res.token, res.user);
      setAdminUser(res.user);
      await loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : bi('Admin login failed.', 'অ্যাডমিন লগইন ব্যর্থ হয়েছে।'));
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleAdminOtpVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!adminChallenge) return;
    setError(null);
    setLoginLoading(true);
    try {
      const res = await verifyLoginOtp({
        otpSessionId: adminChallenge.otpSessionId,
        otp: adminOtp.trim(),
      });
      if (res.user.role !== 'admin') {
        setError(bi('This account does not have Admin privileges.', 'এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই।'));
        return;
      }
      setStoredSession(res.token, res.user);
      setAdminUser(res.user);
      setAdminChallenge(null);
      setAdminOtp('');
      await loadAllAdminData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : bi('OTP verification failed.', 'OTP ভেরিফিকেশন ব্যর্থ হয়েছে।')
      );
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleAdminOtpResend() {
    if (!adminChallenge) return;
    setError(null);
    try {
      const res = await resendLoginOtp(adminChallenge.otpSessionId);
      setAdminChallenge(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : bi('Could not resend OTP.', 'আবার OTP পাঠানো যায়নি।')
      );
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
      if (managingUser) {
        const refreshed = usersRes.users.find((u) => u._id === managingUser._id);
        if (refreshed) setManagingUser(refreshed);
      }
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
      window.dispatchEvent(new Event('am-settings-updated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const countries = audienceCountriesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const niches = audienceNichesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const updated: AgencySettings = {
      ...settings,
      audienceConfig: {
        countries:
          countries.length > 0 ? countries : DEFAULT_SETTINGS.audienceConfig!.countries,
        niches: niches.length > 0 ? niches : DEFAULT_SETTINGS.audienceConfig!.niches,
      },
    };
    await persistGlobalSettings(
      updated,
      'Global Config, Dynamic Rates, Notice, Numbers & Audience Presets saved!'
    );
  }

  async function handleSaveAlertsConfig(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingAlerts(true);
    setError(null);
    setNotice(null);
    try {
      const payload: Parameters<typeof updateAdminAlertsConfig>[0] = {
        enabled: alertsConfig.enabled,
        adminChatId: alertsConfig.adminChatId.trim(),
        whatsappAlertPhone: alertsConfig.whatsappAlertPhone.trim(),
      };
      if (alertBotTokenInput.trim()) {
        payload.botToken = alertBotTokenInput.trim();
      }
      if (alertWhatsappApiKeyInput.trim()) {
        payload.whatsappApiKey = alertWhatsappApiKeyInput.trim();
      }
      const res = await updateAdminAlertsConfig(payload);
      setAlertsConfig(res.config);
      setAlertBotTokenInput('');
      setAlertWhatsappApiKeyInput('');
      setNotice('Telegram / WhatsApp instant alert configuration saved!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save alert configuration.');
    } finally {
      setSavingAlerts(false);
    }
  }

  async function handleTestAlerts() {
    setTestingAlerts(true);
    setError(null);
    setNotice(null);
    try {
      const res = await testAdminAlerts();
      setNotice(res.message || 'Test alert sent!');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Test alert failed. Verify Bot Token, Chat ID, and press /start on the bot.'
      );
    } finally {
      setTestingAlerts(false);
    }
  }

  function handleExportOrdersCsv(list: BoostOrder[]) {
    const csvCell = (val: unknown) => {
      const s = String(val ?? '').replace(/\r?\n/g, ' ');
      return `"${s.replace(/"/g, '""')}"`;
    };
    const headers = [
      'Order ID',
      'Date',
      'Client Name',
      'Client Phone',
      'Client Email',
      'Platform',
      'Service / Package',
      'Post / Page URL',
      'Quantity',
      'Budget USD',
      'Total BDT',
      'Duration Days',
      'Payment Method',
      'Sender Number',
      'TrxID',
      'Payment Verified',
      'Status',
    ];
    const rows = list.map((o) => {
      const owner = typeof o.userId === 'object' && o.userId ? o.userId : null;
      return [
        o.orderId,
        new Date(o.createdAt).toLocaleString(),
        owner?.name || '',
        owner?.phone || '',
        owner?.email || '',
        o.platform,
        o.serviceType,
        o.postUrl,
        o.quantity ?? '',
        o.budgetUSD,
        o.totalBDT,
        o.durationDays,
        o.paymentMethod,
        o.senderNumber,
        o.trxId,
        o.paymentVerified ? 'Yes' : 'No',
        o.status,
      ]
        .map(csvCell)
        .join(',');
    });
    const csvContent = `\uFEFF${[headers.map(csvCell).join(','), ...rows].join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `am-boost-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleCheckSafollowBalance() {
    setSafollowBalanceLoading(true);
    setError(null);
    try {
      const res = await fetchSafollowBalance();
      setSafollowBalance({ balance: res.balance, currency: res.currency || 'USD' });
      setNotice(`SAFollow Balance: ${res.balance ?? '0'} ${res.currency || 'USD'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check SAFollow balance.');
    } finally {
      setSafollowBalanceLoading(false);
    }
  }

  async function handleLoadSafollowServices() {
    setSafollowServicesLoading(true);
    setError(null);
    try {
      const res = await fetchSafollowServices();
      setSafollowServices(res.services || []);
      setSafollowModalOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch SAFollow service list.');
    } finally {
      setSafollowServicesLoading(false);
    }
  }

  async function handleDispatchSafollow(order: BoostOrder, serviceId: string, qty: number) {
    if (!serviceId.trim()) {
      setError('Enter the SAFollow Service ID before sending to SAFollow.');
      return;
    }
    setSafollowActionOrderId(order.orderId);
    setError(null);
    setNotice(null);
    try {
      const res = await sendAdminOrderToSafollow(order.orderId, {
        serviceId: serviceId.trim(),
        quantity: Math.max(10, qty || order.quantity || 1000),
      });
      if (res.order) {
        setOrders((prev) => prev.map((o) => (o.orderId === order.orderId ? res.order! : o)));
      }
      setNotice(
        `Sent ✓ Order ${order.orderId} dispatched to SAFollow (ID: #${res.providerOrderId})`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to send to SAFollow. Order remains Pending Approval.'
      );
    } finally {
      setSafollowActionOrderId(null);
    }
  }

  async function handleBulkSyncSafollow() {
    setSyncingAllSafollow(true);
    setError(null);
    setNotice(null);
    try {
      const res = await syncAllSafollowOrders();
      if (res.orders) {
        setOrders(res.orders);
      }
      setNotice(
        res.message || `Synced ${res.syncedCount} active SAFollow order(s) live!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk SAFollow status sync failed.');
    } finally {
      setSyncingAllSafollow(false);
    }
  }

  async function handleSyncSafollow(order: BoostOrder) {
    if (!order.providerOrderId) return;
    setSafollowActionOrderId(order.orderId);
    setError(null);
    setNotice(null);
    try {
      const res = await syncSafollowOrderStatus(order.providerOrderId, order.orderId);
      if (res.localOrder) {
        setOrders((prev) => prev.map((o) => (o.orderId === order.orderId ? res.localOrder! : o)));
      }
      setNotice(
        `SAFollow #${order.providerOrderId} synced: ${res.status || 'Updated'} (Start: ${res.start_count ?? '0'}, Remains: ${res.remains ?? '0'})`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync SAFollow order.');
    } finally {
      setSafollowActionOrderId(null);
    }
  }

  async function handleRefillSafollow(order: BoostOrder) {
    if (!order.providerOrderId) return;
    setSafollowActionOrderId(order.orderId);
    setError(null);
    setNotice(null);
    try {
      const res = await requestSafollowRefill({
        orderId: order.providerOrderId,
        localOrderId: order.orderId,
      });
      setNotice(`SAFollow refill requested (#${res.refill || order.providerOrderId}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Refill request failed.');
    } finally {
      setSafollowActionOrderId(null);
    }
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
    const now = new Date();
    const todayYear = now.getFullYear();
    const todayMonth = now.getMonth();
    const todayDate = now.getDate();

    const isSameLocalDay = (iso: string) => {
      const d = new Date(iso);
      return (
        !Number.isNaN(d.getTime()) &&
        d.getFullYear() === todayYear &&
        d.getMonth() === todayMonth &&
        d.getDate() === todayDate
      );
    };
    const isSameLocalMonth = (iso: string) => {
      const d = new Date(iso);
      return (
        !Number.isNaN(d.getTime()) &&
        d.getFullYear() === todayYear &&
        d.getMonth() === todayMonth
      );
    };

    const nonRejected = orders.filter((o) => o.status !== 'Rejected');
    const totalRevenueBDT = nonRejected.reduce((sum, o) => sum + (o.totalBDT || 0), 0);
    const monthlyRevenueBDT = nonRejected
      .filter((o) => isSameLocalMonth(o.createdAt))
      .reduce((sum, o) => sum + (o.totalBDT || 0), 0);
    const todayOrdersCount = orders.filter((o) => isSameLocalDay(o.createdAt)).length;
    const todayTopupBDT = deposits
      .filter(
        (d) => d.type === 'deposit' && d.status === 'Approved' && isSameLocalDay(d.createdAt)
      )
      .reduce((sum, d) => sum + (d.amountBDT || 0), 0);

    const activeCount = orders.filter((o) => o.status === 'Active/Running').length;
    const pendingCount = orders.filter(
      (o) => o.status === 'Pending Verification' || o.status === 'Flagged for Review'
    ).length;
    const pendingDeposits = deposits.filter((d) => d.status === 'Pending').length;
    return {
      totalUsers: users.length,
      totalRevenueBDT,
      monthlyRevenueBDT,
      todayOrdersCount,
      todayTopupBDT,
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

          {adminChallenge ? (
            <div className="mt-6">
              <OtpChallengeBox
                challenge={adminChallenge}
                otp={adminOtp}
                onOtpChange={setAdminOtp}
                onVerify={handleAdminOtpVerify}
                onResend={handleAdminOtpResend}
                onBack={() => {
                  setAdminChallenge(null);
                  setAdminOtp('');
                  setError(null);
                }}
                verifying={loginLoading}
                error={error}
                submitLabel={bi('Verify OTP & Open Admin Panel', 'OTP যাচাই করে অ্যাডমিন প্যানেল খুলুন')}
                backLabel={bi('Back to Admin Login', 'পিছনে যান')}
              />
            </div>
          ) : (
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
                <PasswordInput
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={setLoginPassword}
                />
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
                <span>{bi('Sign In & Send OTP', 'লগইন করুন (OTP পাঠান)')}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            AM Boost Service (এএম বুস্ট সার্ভিস) · Admin Portal
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {bi('Admin Control Center', 'অ্যাডমিন কন্ট্রোল সেন্টার')}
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

      {/* Daily & Monthly Sales Pulse */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-blue-500/25 bg-blue-950/20 px-4 py-3">
          <span className="text-[11px] font-medium text-blue-300">
            {bi("Today's Orders", 'আজকের মোট অর্ডার')}
          </span>
          <p className="mt-0.5 text-lg font-bold text-white">{analytics.todayOrdersCount}</p>
        </div>
        <div className="rounded-xl border border-cyan-500/25 bg-cyan-950/20 px-4 py-3">
          <span className="text-[11px] font-medium text-cyan-300">
            {bi("Today's Approved Top-Ups", 'আজকের অ্যাপ্রুভড টপ-আপ')}
          </span>
          <p className="mt-0.5 text-lg font-bold text-cyan-300">
            ৳{analytics.todayTopupBDT.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 px-4 py-3">
          <span className="text-[11px] font-medium text-emerald-300">
            {bi("This Month's Sales", 'এই মাসের মোট বিক্রি')}
          </span>
          <p className="mt-0.5 text-lg font-bold text-emerald-300">
            ৳{analytics.monthlyRevenueBDT.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 px-4 py-3">
          <span className="text-[11px] font-medium text-amber-300">
            {bi('Pending Top-Up Requests', 'পেন্ডিং টপ-আপ রিকোয়েস্ট')}
          </span>
          <p className="mt-0.5 text-lg font-bold text-amber-300">{analytics.pendingDeposits}</p>
        </div>
      </div>

      {/* Live Pending Wallet Top-Up Notification Strip (Click -> Opens User Profile) */}
      {analytics.pendingDeposits > 0 && (
        <div className="space-y-2.5 rounded-2xl border border-cyan-500/40 bg-cyan-950/25 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
              <Wallet className="h-4 w-4 text-cyan-400" />
              {bi(
                `Pending Wallet Money Requests (${analytics.pendingDeposits}) — Click to Open User Profile & Approve`,
                `ওয়ালেটে টাকা যোগ করার নতুন রিকোয়েস্ট (${analytics.pendingDeposits}) — প্রোফাইল খুলে অ্যাপ্রুভ করুন`
              )}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('wallet')}
              className="text-xs font-semibold text-cyan-300 hover:underline"
            >
              {bi('Open Deposits Tab →', 'সব ডিপোজিট দেখুন →')}
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {deposits
              .filter((d) => d.status === 'Pending')
              .slice(0, 6)
              .map((tx) => {
                const clientObj =
                  typeof tx.userId === 'object' && tx.userId ? tx.userId : null;
                const uid = clientObj?._id || String(tx.userId);
                return (
                  <div
                    key={tx._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-cyan-500/30 bg-slate-950/90 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-white">
                        {clientObj?.name || 'User'} · ৳{tx.amountBDT.toLocaleString()}
                      </p>
                      <p className="truncate font-mono text-[11px] text-amber-300">
                        {tx.paymentMethod} · {tx.trxId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const target = users.find((u) => u._id === uid);
                        if (target) {
                          openManageUserModal(target);
                        } else {
                          setActiveTab('wallet');
                        }
                      }}
                      className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                    >
                      {bi('Open Profile & Approve', 'প্রোফাইল খুলুন')}
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
        {[
          {
            id: 'orders' as const,
            label: bi(`Orders (${orders.length})`, `অর্ডারসমূহ (${orders.length})`),
            icon: ClipboardList,
          },
          {
            id: 'services' as const,
            label: bi('Services & Catalog', 'সার্ভিস ও দাম কন্ট্রোল'),
            icon: Layers,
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-500/35 bg-indigo-950/20 px-4 py-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-bold uppercase tracking-wider text-indigo-300">
                SAFollow Panel (Admin Only)
              </span>
              <span className="rounded-lg border border-indigo-500/30 bg-slate-950 px-2.5 py-1 font-mono font-bold text-white">
                {safollowBalance
                  ? `Balance: ${safollowBalance.balance} ${safollowBalance.currency || 'USD'}`
                  : 'Balance: Click Check'}
              </span>
              <button
                type="button"
                disabled={safollowBalanceLoading}
                onClick={() => void handleCheckSafollowBalance()}
                className="rounded-lg border border-indigo-500/40 bg-indigo-600/20 px-3 py-1 font-semibold text-indigo-200 hover:bg-indigo-600/35 disabled:opacity-60"
              >
                {safollowBalanceLoading ? 'Checking...' : 'Check Balance'}
              </button>
              <button
                type="button"
                disabled={safollowServicesLoading}
                onClick={() => void handleLoadSafollowServices()}
                className="rounded-lg border border-cyan-500/40 bg-cyan-600/20 px-3 py-1 font-semibold text-cyan-200 hover:bg-cyan-600/35 disabled:opacity-60"
              >
                {safollowServicesLoading ? 'Loading...' : 'Browse SAFollow Services'}
              </button>
            </div>
            <button
              type="button"
              disabled={syncingAllSafollow}
              onClick={() => void handleBulkSyncSafollow()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingAllSafollow ? 'animate-spin' : ''}`} />
              <span>
                {syncingAllSafollow ? 'Syncing All...' : 'Sync All Order Statuses'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFilterPlatform(p)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    filterPlatform === p
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300'
                  }`}
                >
                  {p !== 'All' && <PlatformIcon platform={p} size={14} />}
                  <span>{p}</span>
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

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-500/35 bg-indigo-950/20 px-4 py-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-bold uppercase tracking-wider text-indigo-300">
                SAFollow Panel (Admin Only)
              </span>
              <span className="rounded-lg border border-indigo-500/30 bg-slate-950 px-2.5 py-1 font-mono font-bold text-white">
                {safollowBalance
                  ? `Balance: ${safollowBalance.balance} ${safollowBalance.currency || 'USD'}`
                  : 'Balance: Click Check'}
              </span>
              <button
                type="button"
                disabled={safollowBalanceLoading}
                onClick={() => void handleCheckSafollowBalance()}
                className="rounded-lg border border-indigo-500/40 bg-indigo-600/20 px-3 py-1 font-semibold text-indigo-200 hover:bg-indigo-600/35 disabled:opacity-60"
              >
                {safollowBalanceLoading ? 'Checking...' : 'Check Balance'}
              </button>
              <button
                type="button"
                disabled={safollowServicesLoading}
                onClick={() => void handleLoadSafollowServices()}
                className="rounded-lg border border-cyan-500/40 bg-cyan-600/20 px-3 py-1 font-semibold text-cyan-200 hover:bg-cyan-600/35 disabled:opacity-60"
              >
                {safollowServicesLoading ? 'Loading...' : 'Browse SAFollow Services'}
              </button>
            </div>
            <button
              type="button"
              disabled={syncingAllSafollow}
              onClick={() => void handleBulkSyncSafollow()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingAllSafollow ? 'animate-spin' : ''}`} />
              <span>
                {syncingAllSafollow ? 'Syncing All...' : 'Sync All Order Statuses'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-md flex-1">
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
            <button
              type="button"
              onClick={() => handleExportOrdersCsv(filteredOrders)}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-600/15 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-600/25"
            >
              <Download className="h-4 w-4" />
              <span>
                {bi(
                  `Export Orders CSV (${filteredOrders.length})`,
                  `CSV এক্সপোর্ট (${filteredOrders.length}টি)`
                )}
              </span>
            </button>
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
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-blue-300">
                            <PlatformIcon platform={order.platform} size={14} />
                            <span>
                              {order.platform} · {order.serviceType}
                            </span>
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
                          {order.boostDetails ? (
                            <span className="text-blue-200">
                              Goal: <strong>{order.boostDetails.goal}</strong> · CTA:{' '}
                              <strong>{order.boostDetails.ctaButton}</strong> · Category:{' '}
                              {order.boostDetails.specialCategory} · Placements:{' '}
                              {order.boostDetails.placements.join(', ')} · Audience:{' '}
                              {order.boostDetails.locations.join(', ')} ({order.boostDetails.ageMin}-
                              {order.boostDetails.ageMax}, {order.boostDetails.gender})
                            </span>
                          ) : order.platform === 'FB Followers' && order.quantity ? (
                            <>
                              Package Qty:{' '}
                              <strong className="text-cyan-300">
                                {order.quantity.toLocaleString()} ×{' '}
                                {order.engagementType || order.serviceType}
                              </strong>
                            </>
                          ) : order.platform === 'Animation Video' && order.animationSpec ? (
                            <>
                              Animation:{' '}
                              <strong className="text-fuchsia-300">
                                {order.animationSpec.videoStyle} · {order.animationSpec.videoCategory}{' '}
                                ({order.animationSpec.durationMinutes} min)
                              </strong>{' '}
                              {order.animationSpec.scriptNotes
                                ? `— ${order.animationSpec.scriptNotes}`
                                : ''}
                            </>
                          ) : (
                            <>
                              Targeting: {order.targeting.country.join(', ')} ({order.targeting.area})
                              · Age {order.targeting.ageMin}-{order.targeting.ageMax} ·{' '}
                              {order.targeting.gender} · Niche: {order.targeting.audienceKeywords}
                            </>
                          )}
                        </p>
                        {order.providerOrderId && (
                          <p className="font-mono text-[11px] text-cyan-300">
                            SAFollow ID: #{order.providerOrderId} · Start: {order.startCount || '0'}{' '}
                            · Remains: {order.remains || '0'}
                          </p>
                        )}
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
                        <button
                          type="button"
                          onClick={() => setSelectedOrderForCopy(order)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 bg-blue-500/10 px-2.5 py-1.5 text-xs font-semibold text-blue-200 hover:bg-blue-500/20"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Details &amp; Copy</span>
                        </button>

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
                      {order.platform === 'Animation Video' && (
                        <div className="mb-1 flex w-full flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
                          <Clapperboard className="h-4 w-4 text-fuchsia-400" />
                          <span className="text-xs font-bold text-fuchsia-200">
                            Deliver Animation / Reels Video:
                          </span>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-fuchsia-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-fuchsia-500">
                            {uploadingOrderId === order.orderId ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {uploadingOrderId === order.orderId
                                ? 'Uploading...'
                                : 'Upload Video (max 24MB)'}
                            </span>
                            <input
                              type="file"
                              accept="video/*"
                              className="hidden"
                              disabled={uploadingOrderId === order.orderId}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void handleVideoFileUpload(order, f);
                              }}
                            />
                          </label>
                          <input
                            type="url"
                            value={
                              videoUrlDrafts[order.orderId] ??
                              order.animationSpec?.deliverableUrl ??
                              ''
                            }
                            onChange={(e) =>
                              setVideoUrlDrafts((prev) => ({
                                ...prev,
                                [order.orderId]: e.target.value,
                              }))
                            }
                            placeholder="Or paste external download URL..."
                            className="min-w-[220px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
                          />
                          <button
                            type="button"
                            disabled={updatingOrderId === order.orderId}
                            onClick={() => void handleSaveVideoUrl(order)}
                            className="inline-flex items-center gap-1 rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/15 px-3 py-1.5 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-500/25"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>Save URL &amp; Complete</span>
                          </button>
                          {order.animationSpec?.deliverableUrl && (
                            <a
                              href={getAnimationDownloadUrl(order.orderId)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-emerald-400 hover:underline"
                            >
                              Uploaded Ready
                            </a>
                          )}
                        </div>
                      )}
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

                    {/* SAFollow Approved Fulfillment + Profit Margin Card */}
                    {(order.quantity ||
                      order.provider === 'safollow' ||
                      order.providerOrderId ||
                      order.platform === 'FB Followers' ||
                      order.platform === 'YouTube Boost' ||
                      order.platform === 'TikTok Boost') && (() => {
                      const catalogMatch = (settings.serviceCatalog || []).find(
                        (s) => s.id === order.catalogItemId
                      );
                      const sfDraft = safollowDrafts[order.orderId] ?? {
                        serviceId:
                          order.providerServiceId || catalogMatch?.providerServiceId || '',
                        quantity: String(order.quantity || 1000),
                      };
                      const busy = safollowActionOrderId === order.orderId;
                      const estQty = Math.max(10, Number(sfDraft.quantity) || order.quantity || 1000);
                      const catalogRateUSD = Number(catalogMatch?.providerRateUSD) || 0;
                      const estCostUSD =
                        order.providerCostUSD && order.providerCostUSD > 0
                          ? order.providerCostUSD
                          : catalogRateUSD > 0
                            ? Math.round((estQty / 1000) * catalogRateUSD * 100) / 100
                            : 0;
                      const estCostBDT =
                        order.providerCostBDT && order.providerCostBDT > 0
                          ? order.providerCostBDT
                          : estCostUSD > 0
                            ? Math.round(estCostUSD * settings.usdRate)
                            : 0;
                      const netProfitBDT = order.totalBDT - estCostBDT;

                      return (
                        <div className="space-y-2.5 rounded-xl border border-indigo-500/35 bg-indigo-950/20 p-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-500/20 pb-2">
                            <div className="flex flex-wrap items-center gap-3">
                              <span>
                                User Paid:{' '}
                                <strong className="text-white">
                                  ৳{order.totalBDT.toLocaleString()}
                                </strong>
                              </span>
                              <span>
                                Est. SAFollow Cost:{' '}
                                <strong className="text-amber-300">
                                  {estCostUSD > 0
                                    ? `$${estCostUSD.toFixed(3)} (৳${estCostBDT.toLocaleString()})`
                                    : 'Set Rate USD in Catalog'}
                                </strong>
                              </span>
                              <span>
                                Net Profit:{' '}
                                <strong
                                  className={
                                    netProfitBDT >= 0 ? 'text-emerald-400' : 'text-red-400'
                                  }
                                >
                                  ৳{netProfitBDT.toLocaleString()}
                                </strong>
                              </span>
                            </div>
                            <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-indigo-200">
                              Provider Order ID:{' '}
                              {order.providerOrderId ? `#${order.providerOrderId}` : 'Not Sent'} ·
                              Start: {order.startCount || '0'} · Remains: {order.remains || '0'} ·
                              Status: {order.status}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-indigo-300">SAFollow Fulfillment:</span>
                            {order.providerOrderId ? (
                              <>
                                <button
                                  type="button"
                                  disabled
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-3 py-1 text-[11px] font-bold text-emerald-300 opacity-90"
                                >
                                  <Check className="h-3 w-3" />
                                  <span>Sent ✓ (ID: {order.providerOrderId})</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleSyncSafollow(order)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
                                >
                                  <RefreshCw className={`h-3 w-3 ${busy ? 'animate-spin' : ''}`} />
                                  <span>Sync Status</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleRefillSafollow(order)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
                                >
                                  <span>Refill</span>
                                </button>
                              </>
                            ) : (
                              <>
                                <input
                                  type="text"
                                  value={sfDraft.serviceId}
                                  onChange={(e) =>
                                    setSafollowDrafts((prev) => ({
                                      ...prev,
                                      [order.orderId]: { ...sfDraft, serviceId: e.target.value },
                                    }))
                                  }
                                  placeholder="SAFollow Service ID"
                                  className="w-36 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-white"
                                />
                                <input
                                  type="number"
                                  min={10}
                                  value={sfDraft.quantity}
                                  onChange={(e) =>
                                    setSafollowDrafts((prev) => ({
                                      ...prev,
                                      [order.orderId]: { ...sfDraft, quantity: e.target.value },
                                    }))
                                  }
                                  placeholder="Qty"
                                  className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-white"
                                />
                                <button
                                  type="button"
                                  disabled={busy || order.status === 'Rejected' || order.status === 'Canceled'}
                                  onClick={() =>
                                    void handleDispatchSafollow(
                                      order,
                                      sfDraft.serviceId,
                                      Number(sfDraft.quantity) || 1000
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                                >
                                  <Send className="h-3 w-3" />
                                  <span>
                                    {busy ? 'Sending...' : 'Approve & Send to SAFollow'}
                                  </span>
                                </button>
                                {order.status !== 'Rejected' && order.status !== 'Canceled' && (
                                  <button
                                    type="button"
                                    disabled={updatingOrderId === order.orderId}
                                    onClick={() =>
                                      void handleOrderAction(order, { status: 'Rejected' })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1 text-[11px] font-bold text-red-300 hover:bg-red-500/25 disabled:opacity-50"
                                  >
                                    <XCircle className="h-3 w-3" />
                                    <span>Reject &amp; Refund</span>
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 1B: SERVICES, CATEGORIES, DROP/NON-DROP & PRICING CATALOG */}
      {activeTab === 'services' && (() => {
        const currentCatalog: ServiceCatalogItem[] =
          settings.serviceCatalog && settings.serviceCatalog.length > 0
            ? settings.serviceCatalog
            : DEFAULT_SETTINGS.serviceCatalog || [];
        const categoryItems = currentCatalog.filter(
          (item) => item.platform === catalogPlatformTab
        );

        const updateCatalogList = (nextCatalog: ServiceCatalogItem[]) => {
          setSettings((prev) => ({ ...prev, serviceCatalog: nextCatalog }));
        };

        return (
          <div className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {bi(
                    'Services, Drop / Non-Drop Categories & Dynamic Price Control',
                    'প্রতিটি সার্ভিসের অপশন, ড্রপ/নন-ড্রপ এবং দাম নির্ধারণ'
                  )}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {bi(
                    'Edit existing options, set Drop / Non-Drop / 100% Hidden / BD / Million Group tags, adjust prices (৳), or add brand-new service rows for any platform.',
                    'যেকোনো সার্ভিসের নাম, ড্রপ/নন-ড্রপ/১০০% হিডেন/BD ফলোয়ার/গ্রুপ রিচ ট্যাগ, বিবরণ ও দাম এডিট করুন অথবা নতুন অপশন যোগ করে Save করুন।'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={safollowBalanceLoading}
                  onClick={() => void handleCheckSafollowBalance()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-bold text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-60"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span>
                    {safollowBalance
                      ? `SAFollow: ${safollowBalance.balance} ${safollowBalance.currency || 'USD'}`
                      : safollowBalanceLoading
                        ? 'Checking...'
                        : 'SAFollow Balance'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={safollowServicesLoading}
                  onClick={() => void handleLoadSafollowServices()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-60"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>
                    {safollowServicesLoading ? 'Loading...' : 'Browse SAFollow Services'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() =>
                    void persistGlobalSettings(
                      { ...settings, serviceCatalog: currentCatalog },
                      bi(
                        'All Services & Pricing Catalog saved live to user dashboard!',
                        'সকল সার্ভিস ও নতুন দাম সফলভাবে সেভ হয়েছে!'
                      )
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  {savingSettings ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{bi('Save All Services & Prices', 'সব সার্ভিস ও দাম সেভ করুন')}</span>
                </button>
              </div>
            </div>

            {/* Platform Category Tabs */}
            <div className="flex flex-wrap gap-2">
              {CATALOG_CATEGORIES.map((cat) => {
                const count = currentCatalog.filter((c) => c.platform === cat).length;
                const active = catalogPlatformTab === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCatalogPlatformTab(cat);
                      setNewSvcUnit(
                        cat === 'FB Followers'
                          ? 'per_1k'
                          : cat === 'Group Promotion'
                            ? 'per_post'
                            : cat === 'Animation Video'
                              ? 'per_min'
                              : 'per_usd'
                      );
                    }}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                      active
                        ? 'border-blue-500 bg-blue-600 text-white shadow-md shadow-blue-600/20'
                        : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <PlatformIcon platform={cat} size={16} />
                    <span>{cat}</span>
                    <span className="rounded-full bg-slate-900/70 px-1.5 py-0.5 text-[10px]">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Existing Items in Selected Service Category */}
            <div className="space-y-3">
              {categoryItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
                  No options under {catalogPlatformTab} yet. Add one below!
                </div>
              ) : (
                categoryItems.map((item) => (
                  <div
                    key={item.id}
                    className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/90 p-4 lg:grid-cols-12 lg:items-center"
                  >
                    <div className="flex items-center gap-2 lg:col-span-4">
                      <PlatformIcon platform={item.platform} size={20} />
                      <div className="w-full space-y-1">
                        <label className="block text-[10px] font-semibold uppercase text-slate-500">
                          Service Option Title
                        </label>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) =>
                            updateCatalogList(
                              currentCatalog.map((c) =>
                                c.id === item.id ? { ...c, title: e.target.value } : c
                              )
                            )
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1 lg:col-span-2">
                      <label className="block text-[10px] font-semibold uppercase text-slate-500">
                        Tag (Drop / Non-Drop / BD / Reach)
                      </label>
                      <input
                        type="text"
                        value={item.badge}
                        onChange={(e) =>
                          updateCatalogList(
                            currentCatalog.map((c) =>
                              c.id === item.id ? { ...c, badge: e.target.value } : c
                            )
                          )
                        }
                        placeholder="Non-Drop / Drop / 5M Reach"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-cyan-200"
                      />
                    </div>

                    <div className="space-y-1 lg:col-span-2">
                      <label className="block text-[10px] font-semibold uppercase text-slate-500">
                        Description / Notes
                      </label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          updateCatalogList(
                            currentCatalog.map((c) =>
                              c.id === item.id ? { ...c, description: e.target.value } : c
                            )
                          )
                        }
                        placeholder="Details / Guarantee / Group Views..."
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 lg:col-span-2">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-slate-500">
                          Price (৳)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.priceBDT}
                          onChange={(e) =>
                            updateCatalogList(
                              currentCatalog.map((c) =>
                                c.id === item.id
                                  ? { ...c, priceBDT: Math.max(0, Number(e.target.value) || 0) }
                                  : c
                              )
                            )
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-emerald-300"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-slate-500">
                          Unit
                        </label>
                        <select
                          value={item.unit}
                          onChange={(e) =>
                            updateCatalogList(
                              currentCatalog.map((c) =>
                                c.id === item.id
                                  ? { ...c, unit: e.target.value as CatalogPricingUnit }
                                  : c
                              )
                            )
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] text-white"
                        >
                          <option value="per_1k">Per 1K</option>
                          <option value="per_post">Per Post</option>
                          <option value="per_min">Per Min</option>
                          <option value="fixed_bdt">Fixed ৳</option>
                          <option value="per_usd">USD Rate</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 lg:col-span-2">
                      {catalogPlatformTab === 'FB Followers' && (
                        <select
                          value={item.engagementType || 'Followers'}
                          onChange={(e) =>
                            updateCatalogList(
                              currentCatalog.map((c) =>
                                c.id === item.id
                                  ? { ...c, engagementType: e.target.value as EngagementType }
                                  : c
                              )
                            )
                          }
                          className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-white"
                        >
                          <option value="Followers">Followers</option>
                          <option value="Likes/Reactions">Reactions</option>
                          <option value="Video Views">Views</option>
                        </select>
                      )}
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                        <input
                          type="checkbox"
                          checked={item.active !== false}
                          onChange={(e) =>
                            updateCatalogList(
                              currentCatalog.map((c) =>
                                c.id === item.id ? { ...c, active: e.target.checked } : c
                              )
                            )
                          }
                        />
                        <span>Active</span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateCatalogList(currentCatalog.filter((c) => c.id !== item.id))
                        }
                        className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20"
                        title="Delete option"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <div className="flex w-full flex-wrap gap-1.5 pt-1">
                        <select
                          aria-label={`Provider for ${item.title}`}
                          value={item.provider || 'manual'}
                          onChange={(e) =>
                            updateCatalogList(
                              currentCatalog.map((c) =>
                                c.id === item.id
                                  ? {
                                      ...c,
                                      provider: e.target.value as 'manual' | 'safollow',
                                    }
                                  : c
                              )
                            )
                          }
                          className="rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-1 text-[10px] font-semibold text-indigo-200"
                        >
                          <option value="manual">Manual</option>
                          <option value="safollow">SAFollow</option>
                        </select>
                        {item.provider === 'safollow' && (
                          <>
                            <input
                              type="text"
                              value={item.providerServiceId || ''}
                              onChange={(e) =>
                                updateCatalogList(
                                  currentCatalog.map((c) =>
                                    c.id === item.id
                                      ? { ...c, providerServiceId: e.target.value }
                                      : c
                                  )
                                )
                              }
                              placeholder="SF ID"
                              title="SAFollow Service ID"
                              className="w-16 rounded-lg border border-indigo-500/40 bg-slate-900 px-2 py-1 font-mono text-[10px] text-white"
                            />
                            <input
                              type="number"
                              step="0.001"
                              min={0}
                              value={item.providerRateUSD ?? 0}
                              onChange={(e) =>
                                updateCatalogList(
                                  currentCatalog.map((c) =>
                                    c.id === item.id
                                      ? { ...c, providerRateUSD: Number(e.target.value) || 0 }
                                      : c
                                  )
                                )
                              }
                              placeholder="$/1K"
                              title="SAFollow Cost Rate (USD / 1K)"
                              className="w-16 rounded-lg border border-amber-500/40 bg-slate-900 px-2 py-1 font-mono text-[10px] text-amber-200"
                            />
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Add New Option to Selected Category */}
            <div className="space-y-3 rounded-xl border border-blue-500/30 bg-blue-950/15 p-4">
              <div className="flex items-center gap-2">
                <PlatformIcon platform={catalogPlatformTab} size={18} />
                <h3 className="text-sm font-bold text-white">
                  {bi(
                    `Add New Option Under "${catalogPlatformTab}"`,
                    `"${catalogPlatformTab}"-এ নতুন অপশন যোগ করুন`
                  )}
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <input
                  type="text"
                  value={newSvcTitle}
                  onChange={(e) => setNewSvcTitle(e.target.value)}
                  placeholder={
                    catalogPlatformTab === 'FB Followers'
                      ? 'e.g. BD Facebook Non-Drop Real Followers'
                      : catalogPlatformTab === 'Group Promotion'
                        ? 'e.g. 5M+ Member Group Admin Pinned Post'
                        : `New ${catalogPlatformTab} Option Title...`
                  }
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white lg:col-span-2"
                />
                <input
                  type="text"
                  value={newSvcBadge}
                  onChange={(e) => setNewSvcBadge(e.target.value)}
                  placeholder="Bangladeshi / Bot / Drop / Non-Drop"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={newSvcDesc}
                  onChange={(e) => setNewSvcDesc(e.target.value)}
                  placeholder="Short description / note..."
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min={0}
                    value={newSvcPrice}
                    onChange={(e) => setNewSvcPrice(e.target.value)}
                    placeholder="৳ Price"
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs font-bold text-white"
                  />
                  <select
                    value={newSvcUnit}
                    onChange={(e) => setNewSvcUnit(e.target.value as CatalogPricingUnit)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-[11px] text-white"
                  >
                    <option value="per_1k">/ 1K</option>
                    <option value="per_post">/ Post</option>
                    <option value="per_min">/ Min</option>
                    <option value="fixed_bdt">Fixed ৳</option>
                    <option value="per_usd">USD Rate</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  {catalogPlatformTab === 'FB Followers' && (
                    <select
                      value={newSvcEngType}
                      onChange={(e) => setNewSvcEngType(e.target.value as EngagementType)}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-[11px] text-white"
                    >
                      <option value="Followers">Followers</option>
                      <option value="Likes/Reactions">Reactions</option>
                      <option value="Video Views">Views</option>
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!newSvcTitle.trim()) return;
                      const newItem: ServiceCatalogItem = {
                        id: `${catalogPlatformTab.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
                        platform: catalogPlatformTab,
                        title: newSvcTitle.trim(),
                        badge: newSvcBadge.trim() || 'Standard',
                        description: newSvcDesc.trim(),
                        priceBDT: Math.max(0, Math.round(Number(newSvcPrice) || 0)),
                        unit: newSvcUnit,
                        ...(catalogPlatformTab === 'FB Followers'
                          ? { engagementType: newSvcEngType }
                          : {}),
                        provider: newSvcProvider,
                        providerServiceId: newSvcProviderId.trim(),
                        providerRateUSD: Number(newSvcProviderRateUSD) || 0,
                        minQty: Math.max(1, Number(newSvcMinQty) || 100),
                        maxQty: Math.max(1, Number(newSvcMaxQty) || 1000000),
                        active: true,
                      };
                      const nextList = [...currentCatalog, newItem];
                      updateCatalogList(nextList);
                      setNewSvcTitle('');
                      setNewSvcDesc('');
                      setNewSvcProviderId('');
                      setNewSvcProviderRateUSD('0');
                      void persistGlobalSettings(
                        { ...settings, serviceCatalog: nextList },
                        `Added "${newItem.title}" to ${catalogPlatformTab}!`
                      );
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{bi('Add & Save', 'যোগ করুন')}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-semibold text-indigo-300">Provider:</span>
                <select
                  value={newSvcProvider}
                  onChange={(e) => setNewSvcProvider(e.target.value as 'manual' | 'safollow')}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white"
                >
                  <option value="manual">Manual Agency</option>
                  <option value="safollow">SAFollow API</option>
                </select>
                {newSvcProvider === 'safollow' && (
                  <>
                    <input
                      type="text"
                      value={newSvcProviderId}
                      onChange={(e) => setNewSvcProviderId(e.target.value)}
                      placeholder="SAFollow Service ID (e.g. 1245)"
                      className="w-40 rounded-lg border border-indigo-500/40 bg-slate-950 px-2.5 py-1 font-mono text-xs text-white"
                    />
                    <input
                      type="number"
                      step="0.001"
                      min={0}
                      value={newSvcProviderRateUSD}
                      onChange={(e) => setNewSvcProviderRateUSD(e.target.value)}
                      placeholder="Cost USD / 1K"
                      className="w-28 rounded-lg border border-amber-500/40 bg-slate-950 px-2.5 py-1 font-mono text-xs text-amber-200"
                    />
                    <input
                      type="number"
                      min={1}
                      value={newSvcMinQty}
                      onChange={(e) => setNewSvcMinQty(e.target.value)}
                      placeholder="Min Qty"
                      className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                    />
                    <input
                      type="number"
                      min={1}
                      value={newSvcMaxQty}
                      onChange={(e) => setNewSvcMaxQty(e.target.value)}
                      placeholder="Max Qty"
                      className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                    />
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-semibold uppercase text-slate-400">
                  {bi('Quick Tags:', 'দ্রুত ট্যাগ:')}
                </span>
                {[
                  'Bangladeshi Follower · Non-Drop',
                  'Bot Follower · Drop',
                  'Non-Drop',
                  'Drop',
                  '100% Hidden · Non-Drop',
                  '5M+ Group Reach',
                ].map((tagPreset) => (
                  <button
                    key={tagPreset}
                    type="button"
                    onClick={() => setNewSvcBadge(tagPreset)}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-cyan-200 hover:border-blue-500"
                  >
                    + {tagPreset}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              {bi(
                'Tip: Click "Save All Services & Prices" above after editing existing rows so clients immediately see the updated names, Drop/Non-Drop tags, and BDT rates. Combo Packages can also be edited in Global Config.',
                'টিপস: উপরের যেকোনো সার্ভিস এডিট করার পর "সব সার্ভিস ও দাম সেভ করুন" বাটনে চাপলেই ইউজার ড্যাশবোর্ডে সাথে সাথে নতুন নাম ও দাম চলে যাবে।'
              )}
            </p>
          </div>
        );
      })()}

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
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const uid = client?._id || String(tx.userId);
                                  const target = users.find((u) => u._id === uid);
                                  if (target) openManageUserModal(target);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 bg-blue-500/15 px-2.5 py-1 font-semibold text-blue-200 hover:bg-blue-500/25"
                              >
                                <Eye className="h-3 w-3" />
                                <span>Open User Profile</span>
                              </button>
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

          {/* Fixed Package Rates (BDT) */}
          <div className="space-y-3 rounded-xl border border-cyan-500/30 bg-slate-950/75 p-4">
            <h3 className="text-sm font-bold text-white">
              Fixed Package Rates (BDT) — Followers, Views, Group Promo &amp; Animation Video
            </h3>
            <p className="text-xs text-slate-400">
              Changes immediately update follower/likes presets (1K–20K+), paid group promos, and
              per-minute animation video pricing on User Dashboard.
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  { key: 'fbFollowersPer1kBDT', label: '1K FB Followers Rate (৳)' },
                  { key: 'fbLikesPer1kBDT', label: '1K Post Likes / Reactions (৳)' },
                  { key: 'fbVideoViewsPer1kBDT', label: '1K Video Views Rate (৳)' },
                  { key: 'groupPromoPerPostBDT', label: 'Group Promo / Post Rate (৳)' },
                  { key: 'animationBaseBDT', label: 'Animation Video Base Fee (৳)' },
                  { key: 'animationPerMinBDT', label: 'Animation Video Per Minute (৳)' },
                ] as const
              ).map((item) => (
                <div key={item.key}>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    {item.label}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={
                      settings.packageRatesBDT?.[item.key] ??
                      DEFAULT_SETTINGS.packageRatesBDT![item.key]
                    }
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        packageRatesBDT: {
                          ...(prev.packageRatesBDT || DEFAULT_SETTINGS.packageRatesBDT!),
                          [item.key]: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                </div>
              ))}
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

          {/* Global Security & Login OTP Control */}
          <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-slate-950/75 p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <KeyRound className="h-4 w-4 text-emerald-400" />
              <span>
                {bi(
                  'Client Login 2-Step Gmail OTP Control',
                  'ইউজার লগইন ২-স্টেপ জিমেইল OTP নিয়ন্ত্রণ'
                )}
              </span>
            </h3>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-200">
              <input
                type="checkbox"
                checked={settings.requireUserLoginOtp !== false}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, requireUserLoginOtp: e.target.checked }))
                }
                className="h-4 w-4 accent-emerald-600"
              />
              <span>
                {bi(
                  'Require Gmail OTP verification every time a client logs in (uncheck for password-only client login if any user faces Gmail delivery delays; Admin login & Signup always verify Gmail OTP)',
                  'প্রতিবার ক্লায়েন্ট লগইনের সময় জিমেইল OTP চাইবে (কোনো ইউজারের জিমেইলে কোড পেতে সমস্যা হলে এটি আনচেক করে শুধু পাসওয়ার্ড দিয়ে লগইন চালু করতে পারবেন)'
                )}
              </span>
            </label>
          </div>

          {/* Agency Access & Social Contact Links */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                {bi(
                  'Agency FB Profile / Access Link (Replace anytime if ID restricted)',
                  'এজেন্সি ফেসবুক প্রোফাইল / এক্সেস লিংক (আইডি নষ্ট হলে নতুন লিংক দিন)'
                )}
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

          {/* YouTube Video Tutorial Links for FAQ & Guide Page */}
          <div className="space-y-3 rounded-xl border border-red-500/30 bg-slate-950/75 p-4">
            <h3 className="text-sm font-bold text-white">
              {bi(
                'YouTube Video Tutorial Links (Shown on FAQ & Guide Page)',
                'ইউটিউব ভিডিও টিউটোরিয়াল লিংকসমূহ (FAQ & Guide পেজে দেখা যাবে)'
              )}
            </h3>
            <p className="text-xs text-slate-400">
              {bi(
                'Paste your YouTube tutorial links below—users clicking them on /faq will open the video directly on YouTube.',
                'প্রতিটি সার্ভিসের জন্য ইউটিউব টিউটোরিয়াল লিংক দিন—FAQ & Guide পেজে ইউজাররা ক্লিক করে সরাসরি ইউটিউবে ভিডিও দেখতে পারবেন।'
              )}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  { key: 'facebookBoost', label: 'Facebook Boost Video URL' },
                  { key: 'youtubeBoost', label: 'YouTube Boost Video URL' },
                  { key: 'tiktokBoost', label: 'TikTok Boost Video URL' },
                  { key: 'fbFollowers', label: 'Followers / Likes / Views Guide URL' },
                  { key: 'groupPromo', label: 'Group Promotion Guide URL' },
                  { key: 'animationVideo', label: 'Animation & Reels Video Guide URL' },
                ] as const
              ).map((item) => (
                <div key={item.key}>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    {item.label}
                  </label>
                  <input
                    type="url"
                    value={settings.guideVideos?.[item.key] ?? ''}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        guideVideos: {
                          ...(prev.guideVideos || DEFAULT_SETTINGS.guideVideos!),
                          [item.key]: e.target.value,
                        },
                      }))
                    }
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Admin Editable Legal Notice Banner (Bangla) & Audience Targeting Presets */}
          <div id="notice" className="grid gap-4 rounded-xl border border-amber-500/35 bg-slate-950/75 p-4 lg:grid-cols-2">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-amber-300">
                {bi(
                  'Website Legal Notice Banner (Displayed in Bengali across Homepage, Order Form & Footer)',
                  'ওয়েবসাইট নোটিশ / সতর্কবার্তা (হোমপেজ, অর্ডার ফর্ম ও ফুটারে প্রদর্শিত)'
                )}
              </h3>
              <textarea
                rows={4}
                value={settings.disclaimerNotice ?? DEFAULT_SETTINGS.disclaimerNotice ?? ''}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, disclaimerNotice: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs leading-relaxed text-white"
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">
                {bi(
                  'User Dashboard Audience Targeting Presets (Admin Editable)',
                  'অডিয়েন্স টার্গেটিং অপশন (দেশ ও ক্যাটাগরি কন্ট্রোল)'
                )}
              </h3>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Target Countries List (comma-separated)
                </label>
                <input
                  type="text"
                  value={audienceCountriesInput}
                  onChange={(e) => setAudienceCountriesInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Audience Niche Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={audienceNichesInput}
                  onChange={(e) => setAudienceNichesInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Website Maintenance Mode Toggle */}
          <div className="space-y-3 rounded-xl border border-amber-500/35 bg-amber-950/15 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Wrench className="h-4 w-4 text-amber-400" />
                  <span>
                    {bi(
                      'Website Maintenance Mode Switch',
                      'ওয়েবসাইট মেইনটেন্যান্স মোড সুইচ'
                    )}
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  {bi(
                    'Turn on during server updates so visitors see a friendly maintenance notice while Admins keep full access.',
                    'সার্ভার বা বড় আপডেটের সময় এটি চালু করলে সাধারণ ইউজাররা মেইনটেন্যান্স স্ক্রিন দেখবে, তবে অ্যাডমিন প্যানেল চালু থাকবে।'
                  )}
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-500/40 bg-slate-950 px-3 py-1.5 text-xs font-bold text-amber-200">
                <input
                  type="checkbox"
                  checked={Boolean(settings.maintenanceMode?.enabled)}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      maintenanceMode: {
                        ...(prev.maintenanceMode || DEFAULT_SETTINGS.maintenanceMode!),
                        enabled: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 accent-amber-500"
                />
                <span>
                  {settings.maintenanceMode?.enabled
                    ? bi('Maintenance ON', 'মেইনটেন্যান্স চালু')
                    : bi('Site Live (OFF)', 'সাইট চালু আছে')}
                </span>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Notice (English)</label>
                <input
                  type="text"
                  value={
                    settings.maintenanceMode?.messageEn ??
                    DEFAULT_SETTINGS.maintenanceMode!.messageEn
                  }
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      maintenanceMode: {
                        ...(prev.maintenanceMode || DEFAULT_SETTINGS.maintenanceMode!),
                        messageEn: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Notice (বাংলা)</label>
                <input
                  type="text"
                  value={
                    settings.maintenanceMode?.messageBn ??
                    DEFAULT_SETTINGS.maintenanceMode!.messageBn
                  }
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      maintenanceMode: {
                        ...(prev.maintenanceMode || DEFAULT_SETTINGS.maintenanceMode!),
                        messageBn: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Estimated Time</label>
                <input
                  type="text"
                  value={
                    settings.maintenanceMode?.estimatedReturn ??
                    DEFAULT_SETTINGS.maintenanceMode!.estimatedReturn
                  }
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      maintenanceMode: {
                        ...(prev.maintenanceMode || DEFAULT_SETTINGS.maintenanceMode!),
                        estimatedReturn: e.target.value,
                      },
                    }))
                  }
                  placeholder="15-30 minutes"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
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

      {/* Standalone Instant Alerts Card inside Settings Tab */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveAlertsConfig}
          className="space-y-4 rounded-2xl border border-sky-500/30 bg-slate-900/80 p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-white">
                <Bell className="h-4 w-4 text-sky-400" />
                <span>
                  {bi(
                    'Instant Telegram (@Hagurahata_bot) & WhatsApp Order Alerts',
                    'তাৎক্ষণিক Telegram (@Hagurahata_bot) ও WhatsApp নোটিফিকেশন'
                  )}
                </span>
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {bi(
                  'Receive automatic messages on Telegram (and optional WhatsApp via CallMeBot) whenever a client places an order or submits a wallet top-up.',
                  'কোনো ইউজার নতুন অর্ডার বা টপ-আপ রিকোয়েস্ট দিলেই সাথে সাথে Telegram বটে (এবং চাইলে WhatsApp-এ) মেসেজ চলে যাবে।'
                )}
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200">
              <input
                type="checkbox"
                checked={alertsConfig.enabled}
                onChange={(e) =>
                  setAlertsConfig((prev) => ({ ...prev, enabled: e.target.checked }))
                }
                className="h-4 w-4 accent-sky-500"
              />
              <span>{bi('Alerts Enabled', 'অ্যালার্ট চালু আছে')}</span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Telegram Bot Token (from @BotFather)
              </label>
              <input
                type="password"
                value={alertBotTokenInput}
                onChange={(e) => setAlertBotTokenInput(e.target.value)}
                placeholder={
                  alertsConfig.hasBotToken
                    ? `Saved (${alertsConfig.botTokenPreview}) — leave blank to keep`
                    : 'Paste your Telegram bot token...'
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Admin Telegram Chat ID (use @userinfobot)
              </label>
              <input
                type="text"
                value={alertsConfig.adminChatId}
                onChange={(e) =>
                  setAlertsConfig((prev) => ({ ...prev, adminChatId: e.target.value }))
                }
                placeholder="e.g. 5829104712"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                WhatsApp Alert Phone (Optional · CallMeBot, with country code)
              </label>
              <input
                type="text"
                value={alertsConfig.whatsappAlertPhone}
                onChange={(e) =>
                  setAlertsConfig((prev) => ({
                    ...prev,
                    whatsappAlertPhone: e.target.value,
                  }))
                }
                placeholder="e.g. 8801XXXXXXXXX"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                WhatsApp CallMeBot API Key (Optional)
              </label>
              <input
                type="password"
                value={alertWhatsappApiKeyInput}
                onChange={(e) => setAlertWhatsappApiKeyInput(e.target.value)}
                placeholder={
                  alertsConfig.hasWhatsappApiKey
                    ? 'Saved API key — leave blank to keep'
                    : 'Paste CallMeBot apikey (optional)'
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <p className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-400">
            {bi(
              'First-time setup: Open @Hagurahata_bot in Telegram, tap Start (/start), get your Chat ID from @userinfobot, save both above, then click Send Test Alert.',
              'প্রথমবার সেটআপ: টেলিগ্রামে @Hagurahata_bot ওপেন করে Start (/start) চাপুন, @userinfobot থেকে আপনার Chat ID নিয়ে উপরে সেভ করুন, তারপর Send Test Alert-এ ক্লিক করুন।'
            )}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={savingAlerts}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-60"
            >
              {savingAlerts ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>{bi('Save Alert Config', 'অ্যালার্ট কনফিগ সেভ করুন')}</span>
            </button>
            <button
              type="button"
              onClick={handleTestAlerts}
              disabled={testingAlerts}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 disabled:opacity-60"
            >
              {testingAlerts ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>{bi('Send Test Alert', 'টেস্ট অ্যালার্ট পাঠান')}</span>
            </button>
          </div>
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

      {/* TAB 6: USER MANAGEMENT (WITH WALLET BALANCE & FULL USER CONTROL) */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            <div>
              <h2 className="text-sm font-bold text-white">
                {bi(
                  'Client & Reseller Control Center',
                  'ইউজার ও ওয়ালেট ব্যালেন্স কন্ট্রোল সেন্টার'
                )}
              </h2>
              <p className="text-xs text-slate-400">
                {bi(
                  'Add or deduct wallet balance directly (when clients send bKash/Nagad), toggle per-user Login OTP, inspect orders, or create new client accounts.',
                  'যেকোনো ইউজারের ড্যাশবোর্ড ওয়ালেটে টাকা যোগ/বিয়োগ করুন, OTP অন/অফ করুন, অর্ডার দেখুন অথবা সরাসরি নতুন ক্লায়েন্ট অ্যাকাউন্ট তৈরি করুন।'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateUser((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500"
            >
              <UserPlus className="h-4 w-4" />
              <span>{showCreateUser ? 'Close Form' : '+ Create Client User'}</span>
            </button>
          </div>

          {showCreateUser && (
            <form
              onSubmit={handleCreateUser}
              className="grid gap-3 rounded-2xl border border-blue-500/35 bg-slate-900/90 p-5 sm:grid-cols-3"
            >
              <div>
                <label className="mb-1 block text-xs text-slate-300">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Client Name"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Email *</label>
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="client@gmail.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={newUserPhone}
                  onChange={(e) => setNewUserPhone(e.target.value)}
                  placeholder="+88017..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Password (min 6) *</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="Initial password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Initial Wallet (BDT ৳)</label>
                <input
                  type="number"
                  min={0}
                  value={newUserWallet}
                  onChange={(e) => setNewUserWallet(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex flex-col justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 pt-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={newUserTwoFactor}
                    onChange={(e) => setNewUserTwoFactor(e.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                  <span>Require Gmail OTP on login</span>
                </label>
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {creatingUser ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
                  <span>Create Client Account</span>
                </button>
              </div>
            </form>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-950/75 uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Role / 2FA</th>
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
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="uppercase text-blue-300">{u.role}</span>
                        {(u.isReseller || u.role === 'reseller') && (
                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200">
                            {u.resellerDiscountPercent || settings.resellerDefaultDiscountPercent || 15}%
                          </span>
                        )}
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            u.twoFactorEnabled !== false
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {u.twoFactorEnabled !== false ? 'OTP ON' : 'OTP OFF'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold text-cyan-300">
                      ৳{(u.walletBalanceBDT ?? 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-white">
                      <button
                        type="button"
                        onClick={() => setViewingUserOrders(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-300 hover:bg-blue-500/20"
                      >
                        <Eye className="h-3 w-3" />
                        <span>View Orders ({u.orderCount})</span>
                      </button>
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-400">
                      ৳{u.totalSpentBDT.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      {u.role !== 'admin' && (
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => openManageUserModal(u)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-500"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            <span>Wallet / Control</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewingUserOrders(u)}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 font-semibold text-slate-200 hover:border-blue-500"
                          >
                            Orders
                          </button>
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

      {/* ADMIN MODAL 1: VIEW ALL ORDERS FOR A SPECIFIC USER */}
      {viewingUserOrders && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Orders by {viewingUserOrders.name}
                </h3>
                <p className="text-xs text-slate-400">
                  {viewingUserOrders.email} · {viewingUserOrders.phone} · Wallet: ৳
                  {(viewingUserOrders.walletBalanceBDT ?? 0).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingUserOrders(null)}
                className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {orders.filter((o) => {
                const ownerId =
                  typeof o.userId === 'object' && o.userId ? o.userId._id : String(o.userId);
                return ownerId === viewingUserOrders._id;
              }).length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  This user has not submitted any orders yet.
                </p>
              ) : (
                orders
                  .filter((o) => {
                    const ownerId =
                      typeof o.userId === 'object' && o.userId ? o.userId._id : String(o.userId);
                    return ownerId === viewingUserOrders._id;
                  })
                  .map((ord) => (
                    <div
                      key={ord._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-4"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="font-mono font-bold text-white">{ord.orderId}</code>
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-blue-300">
                            {ord.platform} · {ord.serviceType}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[ord.status]}`}
                          >
                            {ord.status}
                          </span>
                        </div>
                        <div className="text-slate-300">
                          ৳{ord.totalBDT.toLocaleString()} · {ord.paymentMethod} (TrxID:{' '}
                          <span className="font-mono text-amber-300">{ord.trxId}</span>)
                        </div>
                        <div className="max-w-lg truncate text-slate-400">{ord.postUrl}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrderForCopy(ord);
                          setViewingUserOrders(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Details &amp; Copy</span>
                      </button>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN MODAL 2: STRUCTURED ORDER DETAILS & ONE-CLICK FIELD COPY */}
      {selectedOrderForCopy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-blue-500/40 bg-slate-900 p-6 shadow-2xl">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                  {bi('Admin Order Setup & Quick Copy', 'অ্যাডমিন অর্ডার ডিটেইলস ও কুইক কপি')}
                </span>
                <h3 className="mt-1 flex flex-wrap items-center gap-2 font-mono text-lg font-bold text-white">
                  <span>{selectedOrderForCopy.orderId}</span>
                  <span className="rounded-full border border-blue-500/40 bg-blue-500/15 px-2.5 py-0.5 font-sans text-xs font-semibold text-blue-300">
                    {selectedOrderForCopy.platform} · {selectedOrderForCopy.serviceType}
                  </span>
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 font-sans text-xs font-semibold text-emerald-300">
                    {selectedOrderForCopy.status}
                  </span>
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {bi(
                    'Click Copy next to any field (or click individual location/interest chips) to paste directly into Meta Ads Manager.',
                    'যেকোনো অপশনের ডান পাশের Copy বাটনে (অথবা আলাদা লোকেশন/ইন্টারেস্ট চিপে) ক্লিক করে কপি করে সরাসরি ফেসবুক অ্যাডস ম্যানেজারে পেস্ট করুন।'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyFullOrder(selectedOrderForCopy)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  {copiedOrderDetails ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedOrderDetails
                      ? bi('Copied All Boost Details!', 'সব ডিটেইলস কপি হয়েছে!')
                      : bi('Copy All Boost Details', 'সব একসাথে কপি করুন')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrderForCopy(null)}
                  className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {(() => {
              const ord = selectedOrderForCopy;
              const owner = typeof ord.userId === 'object' && ord.userId ? ord.userId : null;
              const cityChips = ord.targeting.area
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
              const keywordChips = ord.targeting.audienceKeywords
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);

              return (
                <div className="mt-5 space-y-5">
                  {/* 1. Post Link & Campaign Objective */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-blue-300">
                        {bi('1. Target Post Link & Objective', '১. পোস্ট লিংক ও ক্যাম্পেইনের লক্ষ্য')}
                      </h4>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          ord.pageAccessGranted
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                        }`}
                      >
                        {bi('Page Access:', 'পেজ এক্সেস:')}{' '}
                        {ord.pageAccessGranted ? bi('Granted', 'দেওয়া হয়েছে') : bi('Pending', 'দেওয়া হয়নি')}
                      </span>
                    </div>

                    {renderCopyFieldRow({
                      fieldKey: 'postUrl',
                      label: bi('Target / Post URL', 'পোস্ট / পেজ লিংক'),
                      value: ord.postUrl,
                      href: ord.postUrl,
                    })}

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {renderCopyFieldRow({
                        fieldKey: 'objective',
                        label: bi('Campaign Objective', 'ক্যাম্পেইনের লক্ষ্য'),
                        value: ord.objective,
                      })}
                      {renderCopyFieldRow({
                        fieldKey: 'serviceType',
                        label: bi('Platform & Format', 'প্ল্যাটফর্ম ও ফরম্যাট'),
                        value: `${ord.platform} — ${ord.serviceType}`,
                      })}
                    </div>

                    {ord.adCopy &&
                      renderCopyFieldRow({
                        fieldKey: 'adCopy',
                        label: bi('Attached Ad Copy / Caption', 'অ্যাড কপি / ক্যাপশন'),
                        value: ord.adCopy,
                      })}
                  </div>

                  {/* 1B. Facebook Boost Replica Full Summary Card */}
                  {ord.boostDetails && (
                    <div className="space-y-2.5 rounded-2xl border border-blue-500/35 bg-blue-950/20 p-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-blue-300">
                        {bi(
                          'Facebook Boost Setup Summary (Exact User Selections)',
                          'ফেসবুক বুস্ট সম্পূর্ণ সেটআপ (হুবহু কপি করে অ্যাড রান করুন)'
                        )}
                      </h4>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {renderCopyFieldRow({
                          fieldKey: 'bd-goal',
                          label: 'Goal / Objective',
                          value: ord.boostDetails.goal,
                        })}
                        {renderCopyFieldRow({
                          fieldKey: 'bd-cta',
                          label: 'Action Button (CTA)',
                          value: ord.boostDetails.ctaButton,
                        })}
                        {renderCopyFieldRow({
                          fieldKey: 'bd-special',
                          label: 'Special Ad Category',
                          value: ord.boostDetails.specialCategory,
                        })}
                        {renderCopyFieldRow({
                          fieldKey: 'bd-placements',
                          label: 'Placements',
                          value: ord.boostDetails.placements.join(', '),
                          chips: ord.boostDetails.placements,
                        })}
                        {ord.boostDetails.websiteUrl &&
                          renderCopyFieldRow({
                            fieldKey: 'bd-website',
                            label: 'Website URL',
                            value: ord.boostDetails.websiteUrl,
                            href: ord.boostDetails.websiteUrl,
                          })}
                        {ord.boostDetails.phoneNumber &&
                          renderCopyFieldRow({
                            fieldKey: 'bd-phone',
                            label: 'Call Now Phone',
                            value: ord.boostDetails.phoneNumber,
                          })}
                      </div>
                      {ord.boostDetails.offerText &&
                        renderCopyFieldRow({
                          fieldKey: 'bd-offer',
                          label: 'Advantage+ Creative / Offer Details',
                          value: ord.boostDetails.offerText,
                        })}
                    </div>
                  )}

                  {/* 2A. Audience Targeting (Boost Campaigns & Combos) */}
                  {!ord.quantity && !ord.animationSpec && (
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                        {bi(
                          '2. Facebook / Meta Audience Targeting (Step-by-Step)',
                          '২. ফেসবুক অডিয়েন্স টার্গেটিং (একটি একটি করে কপি করুন)'
                        )}
                      </h4>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {renderCopyFieldRow({
                          fieldKey: 'countries',
                          label: bi('Target Country / Location', 'টার্গেট দেশ'),
                          value: ord.targeting.country.join(', '),
                          chips: ord.targeting.country,
                        })}
                        {renderCopyFieldRow({
                          fieldKey: 'area',
                          label: bi('City / Area', 'নির্দিষ্ট শহর / এলাকা'),
                          value: ord.targeting.area,
                          chips: cityChips,
                        })}
                        {renderCopyFieldRow({
                          fieldKey: 'ageRange',
                          label: bi('Age Range (Min – Max)', 'বয়স সীমা'),
                          value: `${ord.targeting.ageMin} - ${ord.targeting.ageMax}`,
                          chips: [String(ord.targeting.ageMin), String(ord.targeting.ageMax)],
                        })}
                        {renderCopyFieldRow({
                          fieldKey: 'gender',
                          label: bi('Gender', 'লিঙ্গ (Gender)'),
                          value: ord.targeting.gender,
                        })}
                      </div>

                      {renderCopyFieldRow({
                        fieldKey: 'keywords',
                        label: bi(
                          'Detailed Targeting / Interests (Click any chip to copy individually)',
                          'টার্গেট অডিয়েন্স / ইন্টারেস্ট (আলাদা কপি করতে চিপে ক্লিক করুন)'
                        ),
                        value: ord.targeting.audienceKeywords,
                        chips: keywordChips,
                      })}
                    </div>
                  )}

                  {/* 2B. Followers / Group Promo Package Details */}
                  {ord.quantity && (
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                        {bi('2. Package Quantity & Type', '২. প্যাকেজ পরিমাণ ও ধরন')}
                      </h4>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {renderCopyFieldRow({
                          fieldKey: 'quantity',
                          label: bi('Exact Quantity', 'পরিমাণ'),
                          value: String(ord.quantity),
                        })}
                        {renderCopyFieldRow({
                          fieldKey: 'engagementType',
                          label: bi('Service Type', 'সার্ভিসের ধরন'),
                          value: ord.engagementType || ord.serviceType,
                        })}
                      </div>
                    </div>
                  )}

                  {/* 2C. Animation Video Spec */}
                  {ord.animationSpec && (
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">
                        {bi('2. Animation & Reels Production Spec', '২. অ্যানিমেশন ও রিলস ডিটেইলস')}
                      </h4>
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        {renderCopyFieldRow({
                          fieldKey: 'videoStyle',
                          label: bi('Video Style', 'ভিডিও স্টাইল'),
                          value: ord.animationSpec.videoStyle,
                        })}
                        {renderCopyFieldRow({
                          fieldKey: 'videoCategory',
                          label: bi('Category', 'ক্যাটাগরি'),
                          value: ord.animationSpec.videoCategory,
                        })}
                        {renderCopyFieldRow({
                          fieldKey: 'videoDuration',
                          label: bi('Duration', 'দৈর্ঘ্য'),
                          value: `${ord.animationSpec.durationMinutes} min`,
                        })}
                      </div>
                      {renderCopyFieldRow({
                        fieldKey: 'scriptNotes',
                        label: bi('Script / Topic Notes', 'স্ক্রিপ্ট / বিষয়বস্তু'),
                        value: ord.animationSpec.scriptNotes || 'N/A',
                      })}
                    </div>
                  )}

                  {/* 3. Budget, Schedule & Client / Payment Verification */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      {bi('3. Budget, Duration & Client Verification', '৩. বাজেট, সময়সীমা ও ক্লায়েন্ট তথ্য')}
                    </h4>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {renderCopyFieldRow({
                        fieldKey: 'budgetUSD',
                        label: bi('Budget (USD)', 'বাজেট (USD)'),
                        value: String(ord.budgetUSD),
                      })}
                      {renderCopyFieldRow({
                        fieldKey: 'durationDays',
                        label: bi('Duration (Days)', 'সময়সীমা (দিন)'),
                        value: String(ord.durationDays),
                      })}
                      {renderCopyFieldRow({
                        fieldKey: 'totalBDT',
                        label: bi('Total Payable (BDT)', 'মোট টাকা (BDT)'),
                        value: `৳${ord.totalBDT.toLocaleString()}`,
                      })}
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {renderCopyFieldRow({
                        fieldKey: 'clientPhone',
                        label: bi('Client Name & Phone', 'ক্লায়েন্ট নাম ও ফোন'),
                        value: `${owner?.name || 'User'} · ${owner?.phone || 'N/A'}`,
                        chips: owner?.phone ? [owner.name, owner.phone] : undefined,
                      })}
                      {renderCopyFieldRow({
                        fieldKey: 'clientEmail',
                        label: bi('Client Email', 'ক্লায়েন্ট ইমেইল'),
                        value: owner?.email || 'N/A',
                      })}
                      {renderCopyFieldRow({
                        fieldKey: 'paymentInfo',
                        label: bi('Payment Method & Sender', 'পেমেন্ট মাধ্যম ও নম্বর'),
                        value: `${ord.paymentMethod} · ${ord.senderNumber}`,
                        chips: [ord.paymentMethod, ord.senderNumber],
                      })}
                      {renderCopyFieldRow({
                        fieldKey: 'trxId',
                        label: bi('Transaction ID (TrxID)', 'ট্রানজেকশন আইডি'),
                        value: ord.trxId,
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2 text-[11px] text-slate-400">
                      <span>
                        {bi('Created:', 'তৈরির সময়:')} {new Date(ord.createdAt).toLocaleString()}
                      </span>
                      {ord.schedule && (
                        <span>
                          {bi('Schedule:', 'সময়সূচি:')} Daily ${ord.schedule.dailyBudgetUSD}/day · Start{' '}
                          {new Date(ord.schedule.startAt).toLocaleDateString()} ({ord.schedule.scheduleStatus})
                        </span>
                      )}
                      <span>
                        {bi('Payment Verified:', 'পেমেন্ট ভেরিফাইড:')}{' '}
                        <strong className={ord.paymentVerified ? 'text-emerald-400' : 'text-amber-300'}>
                          {ord.paymentVerified ? 'Yes' : 'Pending'}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ADMIN MODAL 3: USER WALLET & FULL PROFILE/OTP CONTROL */}
      {managingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-emerald-500/40 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  User Wallet &amp; Dashboard Control
                </span>
                <h3 className="mt-1 text-lg font-bold text-white">{managingUser.name}</h3>
                <p className="text-xs text-slate-400">
                  {managingUser.email} · {managingUser.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManagingUser(null)}
                className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Section 0: Pending Wallet Requests from this User */}
            {deposits.some((d) => {
              const uid = typeof d.userId === 'object' && d.userId ? d.userId._id : String(d.userId);
              return uid === managingUser._id && d.status === 'Pending';
            }) && (
              <div className="mt-4 space-y-2 rounded-xl border border-cyan-500/40 bg-cyan-950/30 p-3.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-cyan-300">
                  {bi(
                    'Pending Money Requests from this User',
                    'এই ইউজারের অপেক্ষমান টাকা অ্যাডের রিকোয়েস্ট'
                  )}
                </span>
                {deposits
                  .filter((d) => {
                    const uid =
                      typeof d.userId === 'object' && d.userId ? d.userId._id : String(d.userId);
                    return uid === managingUser._id && d.status === 'Pending';
                  })
                  .map((tx) => (
                    <div
                      key={tx._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cyan-500/30 bg-slate-950 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">
                          ৳{tx.amountBDT.toLocaleString()} via {tx.paymentMethod}
                        </p>
                        <p className="font-mono text-[11px] text-amber-300">
                          TrxID: {tx.trxId} ({tx.senderNumber})
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={reviewingTxId === tx._id}
                          onClick={() => void handleReviewDeposit(tx, 'Approved')}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                        >
                          {bi(`Approve +৳${tx.amountBDT}`, `অ্যাপ্রুভ +৳${tx.amountBDT}`)}
                        </button>
                        <button
                          type="button"
                          disabled={reviewingTxId === tx._id}
                          onClick={() => void handleReviewDeposit(tx, 'Rejected')}
                          className="rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-300"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* Section 1: Add or Deduct Wallet Balance */}
            <div className="mt-5 space-y-3 rounded-xl border border-emerald-500/30 bg-slate-950 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Current User Wallet Balance
                </span>
                <span className="text-xl font-extrabold text-emerald-400">
                  ৳{(managingUser.walletBalanceBDT ?? 0).toLocaleString()}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Amount (BDT ৳)</label>
                  <input
                    type="number"
                    min={1}
                    value={walletAdjustAmount}
                    onChange={(e) => setWalletAdjustAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Source / Payment Method</label>
                  <select
                    value={walletAdjustMethod}
                    onChange={(e) => setWalletAdjustMethod(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  >
                    <option value="bKash / Admin Credit">bKash Received</option>
                    <option value="Nagad / Admin Credit">Nagad Received</option>
                    <option value="Rocket / Admin Credit">Rocket Received</option>
                    <option value="Binance Pay / Admin Credit">Binance Pay Received</option>
                    <option value="Admin Adjustment">Admin Manual Adjustment</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Note / TrxID Reference (Optional)
                </label>
                <input
                  type="text"
                  value={walletAdjustNote}
                  onChange={(e) => setWalletAdjustNote(e.target.value)}
                  placeholder="e.g. bKash cash-in from 017..., TrxID: ..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={walletAdjustLoading}
                  onClick={() => void handleWalletAdjust('add')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  <span>+ Add Money to User Wallet</span>
                </button>
                <button
                  type="button"
                  disabled={walletAdjustLoading}
                  onClick={() => void handleWalletAdjust('deduct')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                >
                  <Minus className="h-4 w-4" />
                  <span>- Deduct Balance</span>
                </button>
              </div>
            </div>

            {/* Section 2: Edit Profile & Per-User OTP Toggle */}
            <form
              onSubmit={handleSaveManagedUser}
              className="mt-4 space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4"
            >
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Profile &amp; Gmail OTP Security Settings
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editUserName}
                    onChange={(e) => setEditUserName(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Phone Number</label>
                  <input
                    type="text"
                    required
                    value={editUserPhone}
                    onChange={(e) => setEditUserPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={editUserTwoFactor}
                  onChange={(e) => setEditUserTwoFactor(e.target.checked)}
                  className="h-4 w-4 accent-blue-600"
                />
                <span>Require 2-Step Gmail OTP when this user logs in</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={editUserEmailVerified}
                  onChange={(e) => setEditUserEmailVerified(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
                <span>Email Verified</span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = managingUser;
                      setManagingUser(null);
                      setViewingUserOrders(target);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-blue-500/40 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/20"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Orders ({managingUser.orderCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = managingUser;
                      setManagingUser(null);
                      setActiveTab('inbox');
                      void handleOpenThread(target._id);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Open Chat</span>
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={savingManagedUser}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingManagedUser ? 'Saving...' : 'Save User Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN MODAL 4: SAFOLLOW SERVICES BROWSER */}
      {safollowModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-indigo-500/40 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                  SAFollow API Catalog
                </span>
                <h3 className="mt-1 text-lg font-bold text-white">
                  Live SAFollow Services ({safollowServices.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Search any service below and click &quot;Use ID&quot; to attach its SAFollow
                  Service ID when creating or editing your local service catalog.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSafollowModalOpen(false)}
                className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative my-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={safollowSearch}
                onChange={(e) => setSafollowSearch(e.target.value)}
                placeholder="Search SAFollow service ID, name, or category (e.g. Facebook, Bangladesh, YouTube)..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
              {safollowServices
                .filter((s) => {
                  const q = safollowSearch.trim().toLowerCase();
                  if (!q) return true;
                  return `${s.service} ${s.name} ${s.category || ''}`
                    .toLowerCase()
                    .includes(q);
                })
                .slice(0, 150)
                .map((s) => (
                  <div
                    key={String(s.service)}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-indigo-500/20 px-2 py-0.5 font-mono font-bold text-indigo-300">
                          ID: {s.service}
                        </span>
                        <span className="font-semibold text-white">{s.name}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {s.category || 'General'} · Rate: ${s.rate || '0'}/1K · Min: {s.min || '—'}{' '}
                        · Max: {s.max || '—'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNewSvcProvider('safollow');
                        setNewSvcProviderId(String(s.service));
                        setNewSvcProviderRateUSD(String(s.rate || '0'));
                        setNewSvcMinQty(String(s.min || '100'));
                        setNewSvcMaxQty(String(s.max || '1000000'));
                        if (!newSvcTitle.trim()) setNewSvcTitle(s.name);
                        setSafollowModalOpen(false);
                        setNotice(`Selected SAFollow Service ID ${s.service} (${s.name})`);
                      }}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-500"
                    >
                      Use ID #{s.service}
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        </div>
      }
    >
      <AdminControlContent />
    </Suspense>
  );
}
