import { IMetrics } from '../models/Order';

interface MetaActionEntry {
  action_type?: string;
  value?: string;
}

interface MetaInsightRow {
  spend?: string;
  reach?: string;
  impressions?: string;
  clicks?: string;
  actions?: MetaActionEntry[];
}

export type MetaSyncResult =
  | { ok: true; metrics: IMetrics }
  | { ok: false; reason: string };

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeDerivedMetrics(
  params: {
    reach: number;
    impressions: number;
    clicks: number;
    spendUSD: number;
    leadOrMessageCount?: number;
  },
  usdRate: number,
  syncSource: 'meta-api' | 'manual'
): IMetrics {
  const reach = Math.max(0, Math.floor(params.reach || 0));
  const impressions = Math.max(0, Math.floor(params.impressions || 0));
  const clicks = Math.max(0, Math.floor(params.clicks || 0));
  const spendUSD = Math.max(0, roundTwo(params.spendUSD || 0));
  const spendBDT = Math.round(spendUSD * Math.max(1, usdRate));
  const cpcBDT = clicks > 0 ? roundTwo(spendBDT / clicks) : 0;
  const cpmBDT = impressions > 0 ? roundTwo((spendBDT / impressions) * 1000) : 0;
  const leadCount =
    params.leadOrMessageCount && params.leadOrMessageCount > 0
      ? params.leadOrMessageCount
      : clicks;
  const cplBDT = leadCount > 0 ? roundTwo(spendBDT / leadCount) : 0;

  return {
    reach,
    impressions,
    clicks,
    spendUSD,
    spendBDT,
    cpcBDT,
    cpmBDT,
    cplBDT,
    lastSyncedAt: new Date(),
    syncSource,
  };
}

export async function fetchMetaCampaignInsights(
  targetMetaObjectId: string,
  usdRate: number
): Promise<MetaSyncResult> {
  const accessToken = process.env.META_ACCESS_TOKEN?.trim();
  const apiVersion = process.env.META_API_VERSION?.trim() || 'v21.0';
  const cleanId = targetMetaObjectId.trim();

  if (!cleanId) {
    return { ok: false, reason: 'No Meta Campaign ID or Ad Set ID mapped to this order.' };
  }

  if (!accessToken) {
    return {
      ok: false,
      reason:
        'META_ACCESS_TOKEN is not configured in server/.env. Configure it to sync live Meta Marketing API insights.',
    };
  }

  const fields = 'spend,reach,impressions,clicks,actions';
  const url = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(
    cleanId
  )}/insights?fields=${encodeURIComponent(fields)}&date_preset=maximum&access_token=${encodeURIComponent(
    accessToken
  )}`;

  try {
    const res = await fetch(url, { method: 'GET' });
    const body = (await res.json().catch(() => null)) as
      | { data?: MetaInsightRow[]; error?: { message?: string } }
      | null;

    if (!res.ok) {
      return {
        ok: false,
        reason: body?.error?.message || `Meta Graph API returned status ${res.status}`,
      };
    }

    const row = body?.data?.[0];
    if (!row) {
      return {
        ok: true,
        metrics: computeDerivedMetrics(
          { reach: 0, impressions: 0, clicks: 0, spendUSD: 0 },
          usdRate,
          'meta-api'
        ),
      };
    }

    const actions = Array.isArray(row.actions) ? row.actions : [];
    const leadOrMsgActions = actions
      .filter((a) =>
        [
          'onsite_conversion.messaging_conversation_started_7d',
          'onsite_conversion.total_messaging_connection',
          'lead',
          'onsite_conversion.lead_grouped',
          'link_click',
        ].includes(String(a.action_type || ''))
      )
      .reduce((sum, a) => sum + (Number(a.value) || 0), 0);

    const clicks = Math.max(Number(row.clicks || 0), leadOrMsgActions);
    const metrics = computeDerivedMetrics(
      {
        reach: Number(row.reach || 0),
        impressions: Number(row.impressions || 0),
        clicks,
        spendUSD: Number(row.spend || 0),
        leadOrMessageCount: leadOrMsgActions > 0 ? leadOrMsgActions : clicks,
      },
      usdRate,
      'meta-api'
    );

    return { ok: true, metrics };
  } catch (err) {
    return {
      ok: false,
      reason: `Network error reaching Meta Graph API: ${(err as Error).message}`,
    };
  }
}
