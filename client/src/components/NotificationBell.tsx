'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, RefreshCw, Sparkles, Tag, Wallet, Zap } from 'lucide-react';
import {
  NotificationItem,
  fetchNotifications,
  getStoredUser,
  markAllNotificationsRead,
} from '@/lib/api';
import { usePreferences } from './AppPreferencesProvider';

const TYPE_STYLE: Record<NotificationItem['type'], string> = {
  promo: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  rate: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  order: 'border-blue-500/40 bg-blue-500/10 text-blue-300',
  wallet: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
  system: 'border-slate-700 bg-slate-900 text-slate-300',
};

export function NotificationBell() {
  const router = useRouter();
  const { bi } = usePreferences();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchNotifications();
      setItems(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // Ignore transient offline errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchNotifications()
      .then((res) => {
        if (!cancelled) {
          setItems(res.notifications);
          setUnreadCount(res.unreadCount);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  }

  function renderIcon(type: NotificationItem['type']) {
    if (type === 'promo') return <Tag className="h-3.5 w-3.5 text-emerald-400" />;
    if (type === 'rate') return <Sparkles className="h-3.5 w-3.5 text-amber-400" />;
    if (type === 'wallet') return <Wallet className="h-3.5 w-3.5 text-cyan-400" />;
    return <Zap className="h-3.5 w-3.5 text-blue-400" />;
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        aria-label={bi('Notifications', 'নোটিফিকেশন')}
        className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 transition hover:border-blue-500 hover:text-white sm:h-9 sm:w-9"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl z-50 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              {bi(`Notifications (${unreadCount} unread)`, `নোটিফিকেশন (${unreadCount} অপঠিত)`)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadNotifications()}
                className="text-slate-400 hover:text-white"
                title={bi('Refresh', 'রিফ্রেশ')}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>{bi('Read all', 'সব পঠিত')}</span>
                </button>
              )}
            </div>
          </div>

          <div className="max-h-80 space-y-2 overflow-y-auto p-3">
            {items.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                {bi(
                  'No notifications yet. Promo broadcasts & rate updates appear here.',
                  'এখনো কোনো নোটিফিকেশন নেই। প্রোমো অফার ও রেট আপডেট এখানে দেখাবে।'
                )}
              </p>
            ) : (
              items.map((n) => {
                const isAdmin = getStoredUser()?.role === 'admin';
                const targetUrl = isAdmin
                  ? n.type === 'wallet'
                    ? n.relatedUserId
                      ? `/admin?tab=users&inspectUser=${encodeURIComponent(n.relatedUserId)}`
                      : '/admin?tab=wallet'
                    : n.type === 'order'
                      ? '/admin?tab=orders'
                      : '/admin'
                  : n.type === 'wallet' || n.type === 'order'
                    ? '/dashboard#orders'
                    : '/dashboard';

                return (
                  <button
                    key={n._id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push(targetUrl);
                    }}
                    className={`block w-full rounded-xl border p-3 text-left text-xs transition hover:border-blue-400 ${
                      n.isRead
                        ? 'border-slate-800 bg-slate-900/50 opacity-80'
                        : TYPE_STYLE[n.type]
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-bold text-white">
                        {renderIcon(n.type)}
                        {n.title}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(n.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-300">{n.message}</p>
                    {isAdmin && n.type === 'wallet' && (
                      <span className="mt-1.5 inline-block font-semibold text-cyan-300">
                        {bi(
                          'Click to open user profile & approve balance →',
                          'ইউজারের প্রোফাইল খুলে টাকা অ্যাপ্রুভ করতে ক্লিক করুন →'
                        )}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
