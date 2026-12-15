'use client';

import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { usePreferences } from './AppPreferencesProvider';
import { BoostOrder } from '@/lib/api';

interface AdsPerformanceChartProps {
  orders: BoostOrder[];
}

export function AdsPerformanceChart({ orders }: AdsPerformanceChartProps) {
  const { bi } = usePreferences();
  const [selectedOrderId, setSelectedOrderId] = useState<string>('ALL');

  const chartData = useMemo(() => {
    const scoped =
      selectedOrderId === 'ALL'
        ? orders
        : orders.filter((o) => o.orderId === selectedOrderId);

    const byDate = new Map<
      string,
      {
        date: string;
        reach: number;
        impressions: number;
        conversions: number;
        ctrSum: number;
        cpcSum: number;
        count: number;
      }
    >();

    for (const order of scoped) {
      const series = order.performanceSeries && order.performanceSeries.length > 0
        ? order.performanceSeries
        : [
            {
              date: new Date(order.metrics.lastSyncedAt || order.createdAt)
                .toISOString()
                .slice(0, 10),
              reach: order.metrics.reach || 0,
              impressions: order.metrics.impressions || 0,
              ctr:
                order.metrics.impressions > 0
                  ? Math.round((order.metrics.clicks / order.metrics.impressions) * 10000) / 100
                  : 0,
              cpc: order.metrics.cpcBDT ?? 0,
              conversions: order.metrics.clicks || 0,
            },
          ];

      for (const pt of series) {
        const existing = byDate.get(pt.date) ?? {
          date: pt.date,
          reach: 0,
          impressions: 0,
          conversions: 0,
          ctrSum: 0,
          cpcSum: 0,
          count: 0,
        };
        existing.reach += pt.reach;
        existing.impressions += pt.impressions;
        existing.conversions += pt.conversions;
        existing.ctrSum += pt.ctr;
        existing.cpcSum += pt.cpc;
        existing.count += 1;
        byDate.set(pt.date, existing);
      }
    }

    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((entry) => ({
        date: entry.date,
        reach: entry.reach,
        impressions: entry.impressions,
        conversions: entry.conversions,
        ctr: Math.round((entry.ctrSum / entry.count) * 100) / 100,
        cpc: Math.round((entry.cpcSum / entry.count) * 100) / 100,
      }));
  }, [orders, selectedOrderId]);

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300">
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-white">
              {bi('Graphical Ads Performance Canvas', 'গ্রাফিক্যাল অ্যাড পারফরম্যান্স ক্যানভাস')}
            </h2>
            <p className="text-xs text-slate-400">
              {bi(
                'Time-series analytics for Reach, Impressions, CTR (%), CPC (৳), and Conversions.',
                'রিচ, ইম্প্রেশন, CTR (%), CPC (৳) ও কনভার্সনের সময়ভিত্তিক চার্ট বিশ্লেষণ।'
              )}
            </p>
          </div>
        </div>

        <select
          value={selectedOrderId}
          onChange={(e) => setSelectedOrderId(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-blue-500"
        >
          <option value="ALL">
            {bi(`All My Campaigns (${orders.length})`, `আমার সব ক্যাম্পেইন (${orders.length})`)}
          </option>
          {orders.map((o) => (
            <option key={o.orderId} value={o.orderId}>
              {o.orderId} · {o.platform}
            </option>
          ))}
        </select>
      </div>

      {chartData.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs text-slate-500">
          <BarChart3 className="h-7 w-7 text-slate-600" />
          <p>
            {bi(
              'Launch a campaign or sync Meta Insights to visualize time-series performance charts.',
              'চার্ট দেখতে একটি ক্যাম্পেইন চালু করুন অথবা Meta Insights সিঙ্ক করুন।'
            )}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* Chart 1: Reach & Impressions */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-300">
              {bi('Reach & Impressions Over Time', 'সময় অনুযায়ী রিচ ও ইম্প্রেশন')}
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="reachGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="imprGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#020617',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area
                    type="monotone"
                    dataKey="reach"
                    name="Reach"
                    stroke="#3b82f6"
                    fill="url(#reachGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="impressions"
                    name="Impressions"
                    stroke="#8b5cf6"
                    fill="url(#imprGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: CTR, CPC & Conversions/Leads */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-300">
              CTR (%), CPC (৳) &amp; Conversions / Leads
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#020617',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line
                    type="monotone"
                    dataKey="conversions"
                    name="Conversions / Clicks"
                    stroke="#10b981"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="ctr"
                    name="CTR (%)"
                    stroke="#06b6d4"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="cpc"
                    name="CPC (৳)"
                    stroke="#f59e0b"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
