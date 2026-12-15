export interface TelegramOrderAlertPayload {
  event: 'NEW_ORDER' | 'PAYMENT_VERIFIED';
  orderId: string;
  phone: string;
  amountBDT: number;
  amountUSD: number;
  paymentMethod: string;
  trxId: string;
  platform: string;
  status: string;
}

export async function sendTelegramAdminAlert(
  payload: TelegramOrderAlertPayload
): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();

  if (!token || !chatId) {
    return false;
  }

  const header =
    payload.event === 'NEW_ORDER'
      ? '🆕 NEW BOOST ORDER (Pending)'
      : '✅ PAYMENT VERIFIED';

  const text = [
    `*AM Boost Service — ${header}*`,
    `• *Order ID:* \`${payload.orderId}\``,
    `• *Platform:* ${payload.platform}`,
    `• *Phone:* ${payload.phone}`,
    `• *Amount:* ৳${payload.amountBDT.toLocaleString()} ($${payload.amountUSD})`,
    `• *Payment Method:* ${payload.paymentMethod}`,
    `• *TrxID:* \`${payload.trxId}\``,
    `• *Status:* ${payload.status}`,
  ].join('\n');

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'Markdown',
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error('[telegram bot] API error:', res.status, errText);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[telegram bot] Failed to send alert:', (err as Error).message);
    return false;
  }
}
