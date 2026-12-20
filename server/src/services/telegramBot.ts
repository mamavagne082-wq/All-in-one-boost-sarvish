import { Settings } from '../models/Settings';

export interface TelegramOrderAlertPayload {
  event: 'NEW_ORDER' | 'PAYMENT_VERIFIED' | 'WALLET_TOPUP' | 'TEST_ALERT';
  orderId: string;
  clientName?: string;
  phone: string;
  amountBDT: number;
  amountUSD: number;
  paymentMethod: string;
  trxId: string;
  platform: string;
  serviceType?: string;
  postUrl?: string;
  status: string;
}

export interface AlertDispatchResult {
  telegramSent: boolean;
  whatsappSent: boolean;
  error?: string;
}

function escapeHtml(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function resolveAlertCredentials() {
  let dbCfg: {
    enabled?: boolean;
    botToken?: string;
    adminChatId?: string;
    whatsappAlertPhone?: string;
    whatsappApiKey?: string;
  } | null = null;

  try {
    const doc = await Settings.findOne({ key: 'global' }).select('telegramConfig').lean();
    dbCfg = doc?.telegramConfig || null;
  } catch {
    dbCfg = null;
  }

  const enabled = dbCfg?.enabled !== false;
  const botToken = dbCfg?.botToken?.trim() || process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const adminChatId = dbCfg?.adminChatId?.trim() || process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() || '';
  const whatsappAlertPhone =
    dbCfg?.whatsappAlertPhone?.trim() || process.env.WHATSAPP_ALERT_PHONE?.trim() || '';
  const whatsappApiKey =
    dbCfg?.whatsappApiKey?.trim() || process.env.WHATSAPP_CALLMEBOT_API_KEY?.trim() || '';

  return {
    enabled,
    botToken,
    adminChatId,
    whatsappAlertPhone,
    whatsappApiKey,
  };
}

function buildAlertLines(payload: TelegramOrderAlertPayload) {
  const header =
    payload.event === 'WALLET_TOPUP'
      ? '💰 NEW WALLET TOP-UP REQUEST'
      : payload.event === 'PAYMENT_VERIFIED'
        ? '✅ PAYMENT VERIFIED / WALLET PAID'
        : payload.event === 'TEST_ALERT'
          ? '🔔 TEST ALERT — AM BOOST SERVICE'
          : '🆕 NEW BOOST ORDER (Pending)';

  const plainLines = [
    `AM Boost Service — ${header}`,
    `• Order/Ref ID: ${payload.orderId}`,
    ...(payload.clientName ? [`• Client: ${payload.clientName}`] : []),
    `• Service: ${payload.platform}${payload.serviceType ? ` · ${payload.serviceType}` : ''}`,
    `• Sender / Phone: ${payload.phone}`,
    `• Amount: ৳${payload.amountBDT.toLocaleString()}${
      payload.amountUSD > 0 ? ` ($${payload.amountUSD})` : ''
    }`,
    `• Payment: ${payload.paymentMethod}`,
    `• TrxID: ${payload.trxId}`,
    ...(payload.postUrl ? [`• Link: ${payload.postUrl}`] : []),
    `• Status: ${payload.status}`,
  ];

  const htmlLines = [
    `<b>AM Boost Service — ${escapeHtml(header)}</b>`,
    `• <b>Ref ID:</b> <code>${escapeHtml(payload.orderId)}</code>`,
    ...(payload.clientName ? [`• <b>Client:</b> ${escapeHtml(payload.clientName)}`] : []),
    `• <b>Service:</b> ${escapeHtml(payload.platform)}${
      payload.serviceType ? ` · ${escapeHtml(payload.serviceType)}` : ''
    }`,
    `• <b>Sender / Phone:</b> ${escapeHtml(payload.phone)}`,
    `• <b>Amount:</b> ৳${payload.amountBDT.toLocaleString()}${
      payload.amountUSD > 0 ? ` ($${payload.amountUSD})` : ''
    }`,
    `• <b>Payment:</b> ${escapeHtml(payload.paymentMethod)}`,
    `• <b>TrxID:</b> <code>${escapeHtml(payload.trxId)}</code>`,
    ...(payload.postUrl ? [`• <b>Link:</b> ${escapeHtml(payload.postUrl)}`] : []),
    `• <b>Status:</b> ${escapeHtml(payload.status)}`,
  ];

  return {
    plainText: plainLines.join('\n'),
    htmlText: htmlLines.join('\n'),
  };
}

export async function sendTelegramAdminAlert(
  payload: TelegramOrderAlertPayload
): Promise<AlertDispatchResult> {
  const cfg = await resolveAlertCredentials();
  if (!cfg.enabled) {
    return { telegramSent: false, whatsappSent: false, error: 'Admin alerts are disabled.' };
  }

  const { plainText, htmlText } = buildAlertLines(payload);
  let telegramSent = false;
  let whatsappSent = false;
  let lastError: string | undefined;

  if (cfg.botToken && cfg.adminChatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${cfg.botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: cfg.adminChatId,
          text: htmlText,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.error('[telegram bot] API error:', res.status, errText);
        lastError = `Telegram API error (${res.status}): ${errText}`;
      } else {
        telegramSent = true;
      }
    } catch (err) {
      lastError = (err as Error).message;
      console.error('[telegram bot] Failed to send alert:', lastError);
    }
  } else if (payload.event === 'TEST_ALERT') {
    lastError = 'Telegram Bot Token and Admin Chat ID are required.';
  }

  if (cfg.whatsappAlertPhone && cfg.whatsappApiKey) {
    try {
      const cleanPhone = cfg.whatsappAlertPhone.replace(/[^\d+]/g, '');
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
        cleanPhone
      )}&text=${encodeURIComponent(plainText)}&apikey=${encodeURIComponent(cfg.whatsappApiKey)}`;
      const waRes = await fetch(url);
      if (waRes.ok) {
        whatsappSent = true;
      } else {
        const waErr = await waRes.text().catch(() => '');
        console.error('[whatsapp alert] API error:', waRes.status, waErr);
      }
    } catch (err) {
      console.error('[whatsapp alert] Failed:', (err as Error).message);
    }
  }

  return { telegramSent, whatsappSent, error: lastError };
}
