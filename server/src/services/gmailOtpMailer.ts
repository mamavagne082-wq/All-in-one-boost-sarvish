import crypto from 'crypto';
import dns from 'node:dns/promises';
import path from 'path';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { OtpPurpose } from '../models/OtpCode';

export interface OtpDeliveryResult {
  deliveryMode: 'gmail';
  messageId: string;
}

function reloadEnvIfNeeded(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  dotenv.config({ path: envPath, override: true, quiet: true });
}

function getGmailCredentials(): { user: string; pass: string } | null {
  const user = process.env.GMAIL_USER?.trim();
  const appPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '').trim();
  if (!user || !appPass) return null;
  return { user, pass: appPass };
}

function getHttpsDeliveryConfig() {
  return {
    webhookUrl:
      process.env.GMAIL_WEBHOOK_URL?.trim() ||
      process.env.EMAIL_WEBHOOK_URL?.trim() ||
      '',
    webhookSecret:
      process.env.GMAIL_WEBHOOK_SECRET?.trim() ||
      process.env.EMAIL_WEBHOOK_SECRET?.trim() ||
      '',
    brevoApiKey: process.env.BREVO_API_KEY?.trim() || '',
    resendApiKey: process.env.RESEND_API_KEY?.trim() || '',
    resendFromEmail: process.env.RESEND_FROM_EMAIL?.trim() || 'onboarding@resend.dev',
    senderEmail: process.env.GMAIL_USER?.trim() || process.env.SMTP_FROM_EMAIL?.trim() || '',
  };
}

export function isGmailConfigured(): boolean {
  reloadEnvIfNeeded();
  const smtp = getGmailCredentials();
  const https = getHttpsDeliveryConfig();
  return Boolean(smtp || https.webhookUrl || https.brevoApiKey || https.resendApiKey);
}

export function getOtpExpiryMinutes(): number {
  const raw = Number(process.env.OTP_EXPIRES_MINUTES);
  if (Number.isFinite(raw) && raw >= 1 && raw <= 30) {
    return Math.floor(raw);
  }
  return 5;
}

export function generateNumericOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(email: string, purpose: OtpPurpose, otp: string): string {
  return crypto
    .createHash('sha256')
    .update(`${email.trim().toLowerCase()}:${purpose}:${otp.trim()}`)
    .digest('hex');
}

export function maskEmailAddress(email: string): string {
  const clean = email.trim().toLowerCase();
  const [localPart, domain] = clean.split('@');
  if (!localPart || !domain) return clean;
  if (localPart.length <= 4) {
    return `${localPart[0] || '*'}***@${domain}`;
  }
  const head = localPart.slice(0, Math.min(7, localPart.length - 3));
  const tail = localPart.slice(-2);
  return `${head}***${tail}@${domain}`;
}

async function resolveIpv4Host(hostname: string): Promise<string> {
  try {
    const resolved = await dns.lookup(hostname, { family: 4 });
    return resolved.address;
  } catch {
    return hostname;
  }
}

async function sendViaGmailWebhook(params: {
  webhookUrl: string;
  webhookSecret: string;
  toEmail: string;
  subject: string;
  text: string;
  html: string;
}): Promise<OtpDeliveryResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(params.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: params.webhookSecret,
        to: params.toEmail,
        subject: params.subject,
        text: params.text,
        html: params.html,
      }),
      signal: controller.signal,
    });

    const rawText = await res.text();
    let parsed: { ok?: boolean; error?: string; messageId?: string } | null = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }

    if (!res.ok) {
      throw new Error(parsed?.error || `Gmail webhook error (${res.status})`);
    }
    if (!parsed || parsed.ok !== true) {
      throw new Error(
        parsed?.error ||
          'Gmail webhook returned non-JSON response. Make sure Apps Script Web App access is set to "Anyone".'
      );
    }

    console.log(`[GMAIL WEBHOOK OTP] Delivered -> To: ${params.toEmail}`);

    return {
      deliveryMode: 'gmail',
      messageId: parsed?.messageId || `webhook-${Date.now()}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaBrevoHttps(params: {
  apiKey: string;
  senderEmail: string;
  toEmail: string;
  subject: string;
  text: string;
  html: string;
}): Promise<OtpDeliveryResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': params.apiKey,
      },
      body: JSON.stringify({
        sender: { name: 'AM Boost Service', email: params.senderEmail },
        to: [{ email: params.toEmail }],
        subject: params.subject,
        htmlContent: params.html,
        textContent: params.text,
      }),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => null)) as {
      messageId?: string;
      message?: string;
    } | null;

    if (!res.ok) {
      throw new Error(data?.message || `Brevo API failed (${res.status})`);
    }

    return {
      deliveryMode: 'gmail',
      messageId: data?.messageId || `brevo-${Date.now()}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaResendHttps(params: {
  apiKey: string;
  fromEmail: string;
  toEmail: string;
  subject: string;
  text: string;
  html: string;
}): Promise<OtpDeliveryResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const cleanFrom = params.fromEmail.includes('<')
      ? params.fromEmail
      : `AM Boost Service <${params.fromEmail}>`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify({
        from: cleanFrom,
        to: [params.toEmail],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => null)) as {
      id?: string;
      message?: string;
    } | null;

    if (!res.ok) {
      throw new Error(data?.message || `Resend API failed (${res.status})`);
    }

    return {
      deliveryMode: 'gmail',
      messageId: data?.id || `resend-${Date.now()}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaGmailSmtp(params: {
  gmailUser: string;
  gmailPass: string;
  cleanRecipient: string;
  subject: string;
  text: string;
  html: string;
  purpose: OtpPurpose;
}): Promise<OtpDeliveryResult> {
  const smtpHostIp = await resolveIpv4Host('smtp.gmail.com');
  const attempts: Array<{ port: number; secure: boolean; requireTLS?: boolean }> = [
    { port: 587, secure: false, requireTLS: true },
    { port: 465, secure: true },
  ];

  let lastError: Error | null = null;

  for (const cfg of attempts) {
    const transporter = nodemailer.createTransport({
      host: smtpHostIp,
      port: cfg.port,
      secure: cfg.secure,
      requireTLS: cfg.requireTLS,
      tls: {
        servername: 'smtp.gmail.com',
      },
      pool: false,
      connectionTimeout: 7000,
      greetingTimeout: 7000,
      socketTimeout: 10000,
      auth: {
        user: params.gmailUser,
        pass: params.gmailPass,
      },
    });

    try {
      const info = await transporter.sendMail({
        from: `"AM Boost Service" <${params.gmailUser}>`,
        replyTo: params.gmailUser,
        to: params.cleanRecipient,
        subject: params.subject,
        headers: {
          'X-Entity-Ref-ID': crypto.randomUUID(),
        },
        text: params.text,
        html: params.html,
      });

      if (info.rejected && info.rejected.length > 0) {
        throw new Error(`Gmail rejected OTP delivery to ${params.cleanRecipient}.`);
      }
      if (!info.accepted || info.accepted.length === 0) {
        throw new Error(`Gmail did not confirm acceptance for ${params.cleanRecipient}.`);
      }

      console.log(
        `[GMAIL OTP] Delivered (${params.purpose}) via SMTP:${cfg.port} | From: ${params.gmailUser} -> To: ${params.cleanRecipient} | MessageId: ${info.messageId}`
      );

      return {
        deliveryMode: 'gmail',
        messageId: info.messageId,
      };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const lower = lastError.message.toLowerCase();
      // Do not retry second port for credential errors
      if (lower.includes('invalid login') || lower.includes('username and password not accepted')) {
        throw lastError;
      }
    } finally {
      transporter.close();
    }
  }

  throw lastError || new Error('Gmail SMTP connection timed out.');
}

async function dispatchEmailThroughConfiguredChannel(params: {
  cleanRecipient: string;
  subject: string;
  text: string;
  html: string;
  tag: string;
}): Promise<OtpDeliveryResult> {
  if (!isGmailConfigured()) {
    throw new Error(
      'Email OTP service is not configured. Set GMAIL_WEBHOOK_URL, BREVO_API_KEY, RESEND_API_KEY, or GMAIL_USER + GMAIL_APP_PASSWORD.'
    );
  }

  const smtpCreds = getGmailCredentials();
  const httpsCfg = getHttpsDeliveryConfig();

  // 1. Prefer HTTPS delivery channels (works cleanly on Render Free tier where SMTP ports 465/587 are blocked)
  if (httpsCfg.webhookUrl) {
    return sendViaGmailWebhook({
      webhookUrl: httpsCfg.webhookUrl,
      webhookSecret: httpsCfg.webhookSecret,
      toEmail: params.cleanRecipient,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
  }

  if (httpsCfg.brevoApiKey && httpsCfg.senderEmail) {
    return sendViaBrevoHttps({
      apiKey: httpsCfg.brevoApiKey,
      senderEmail: httpsCfg.senderEmail,
      toEmail: params.cleanRecipient,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
  }

  if (httpsCfg.resendApiKey) {
    return sendViaResendHttps({
      apiKey: httpsCfg.resendApiKey,
      fromEmail: httpsCfg.resendFromEmail,
      toEmail: params.cleanRecipient,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
  }

  // 2. Fallback to Gmail SMTP over forced IPv4 (ports 587 then 465)
  if (smtpCreds) {
    try {
      return await sendViaGmailSmtp({
        gmailUser: smtpCreds.user,
        gmailPass: smtpCreds.pass,
        cleanRecipient: params.cleanRecipient,
        subject: params.subject,
        text: params.text,
        html: params.html,
        purpose: (params.tag === 'signup' || params.tag === 'password-reset'
          ? params.tag
          : 'login') as OtpPurpose,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/timeout|etimedout|econnrefused|ehostunreach/i.test(msg)) {
        throw new Error(
          'Gmail SMTP connection timed out on this server (Render Free blocks outbound SMTP ports 465/587). Add GMAIL_WEBHOOK_URL, BREVO_API_KEY, or RESEND_API_KEY in Render Environment to deliver OTP over HTTPS.'
        );
      }
      throw err;
    }
  }

  throw new Error('No working email transport is configured.');
}

export async function sendOtpViaGmail(params: {
  toEmail: string;
  otp: string;
  purpose: OtpPurpose;
  recipientName?: string;
}): Promise<OtpDeliveryResult> {
  const { toEmail, otp, purpose, recipientName } = params;
  const cleanRecipient = toEmail.trim().toLowerCase();
  const expiryMin = getOtpExpiryMinutes();

  const actionTitleEn =
    purpose === 'signup'
      ? 'Complete Your Sign Up'
      : purpose === 'password-reset'
        ? 'Reset Your Password'
        : '2-Step Login Verification';
  const actionTitleBn =
    purpose === 'signup'
      ? 'সাইন আপ ভেরিফিকেশন কোড'
      : purpose === 'password-reset'
        ? 'পাসওয়ার্ড রিসেট ভেরিফিকেশন কোড'
        : 'টু-স্টেপ লগইন ভেরিফিকেশন কোড';
  const timeTag = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const safeName = (recipientName || 'Client').replace(/[<>&"]/g, '');
  const subject = `AM Boost Service Verification Code (${timeTag})`;
  const text = `AM Boost Service\n\n${actionTitleEn}\nHello ${safeName},\nYour 6-digit verification code is: ${otp}\nAccount email: ${cleanRecipient}\nValid for ${expiryMin} minutes. Do not share this code with anyone.`;

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 520px; margin: 0 auto; background: #ffffff; color: #0f172a; padding: 28px; border-radius: 12px; border: 1px solid #e2e8f0;">
      <h2 style="margin: 0 0 4px; color: #1d4ed8; font-size: 20px;">AM Boost Service</h2>
      <p style="margin: 0 0 18px; font-size: 13px; color: #475569;">${actionTitleEn} &bull; ${actionTitleBn}</p>
      <p style="font-size: 14px; line-height: 1.6; color: #1e293b;">
        Hello <strong>${safeName}</strong>,<br/>
        Use the 6-digit verification code below to continue (নিচের ৬ সংখ্যার OTP কোডটি ব্যবহার করুন):
      </p>
      <div style="margin: 20px 0; padding: 16px; text-align: center; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px;">
        <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #0f172a; font-family: monospace;">${otp}</span>
      </div>
      <p style="font-size: 12px; color: #475569; line-height: 1.6;">
        Account email: <strong>${cleanRecipient}</strong><br/>
        This code expires in <strong>${expiryMin} minutes</strong> (মেয়াদ ${expiryMin} মিনিট). Never share this code with anyone.<br/>
        If you did not request this, you can safely ignore this message.
      </p>
    </div>
  `;

  return dispatchEmailThroughConfiguredChannel({
    cleanRecipient,
    subject,
    text,
    html,
    tag: purpose,
  });
}

function escapeHtmlEmail(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function sendBalanceAddedEmail(params: {
  toEmail: string;
  recipientName?: string;
  amountBDT: number;
  newBalanceBDT: number;
  txId: string;
  paymentMethod: string;
}): Promise<void> {
  if (!isGmailConfigured() || !params.toEmail) return;
  const cleanRecipient = params.toEmail.trim().toLowerCase();
  const safeName = escapeHtmlEmail(params.recipientName || 'Client');
  const safeTxId = escapeHtmlEmail(params.txId);
  const safeMethod = escapeHtmlEmail(params.paymentMethod);

  const subject = `Balance Added! ৳${params.amountBDT.toLocaleString()} credited — AM Boost Service`;
  const text = `AM Boost Service\n\nHello ${params.recipientName || 'Client'},\nYour wallet top-up has been approved!\nAmount Added: ৳${params.amountBDT.toLocaleString()}\nMethod: ${params.paymentMethod}\nTransaction Ref: ${params.txId}\nCurrent Wallet Balance: ৳${params.newBalanceBDT.toLocaleString()}\n\nThank you for choosing AM Boost Service.`;

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 540px; margin: 0 auto; background: #ffffff; color: #0f172a; padding: 28px; border-radius: 14px; border: 1px solid #e2e8f0;">
      <h2 style="margin: 0 0 6px; color: #16a34a; font-size: 20px;">Balance Added Successfully!</h2>
      <p style="margin: 0 0 18px; font-size: 13px; color: #475569;">AM Boost Service &bull; ওয়ালেট টপ-আপ অনুমোদিত হয়েছে</p>
      <p style="font-size: 14px; line-height: 1.6; color: #1e293b;">
        Hello <strong>${safeName}</strong>,<br/>
        Great news! Your wallet top-up request has been verified and credited to your account.
      </p>
      <div style="margin: 18px 0; padding: 16px; background: #f0fdf4; border: 1px solid #86efac; border-radius: 10px;">
        <p style="margin: 0 0 6px; font-size: 13px; color: #166534;">Amount Credited (যোগ হওয়া ব্যালেন্স)</p>
        <p style="margin: 0; font-size: 28px; font-weight: 800; color: #15803d;">+৳${params.amountBDT.toLocaleString()}</p>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #334155;">
        <tr><td style="padding: 6px 0; color: #64748b;">Payment Method:</td><td style="padding: 6px 0; font-weight: 600;">${safeMethod}</td></tr>
        <tr><td style="padding: 6px 0; color: #64748b;">Reference ID:</td><td style="padding: 6px 0; font-family: monospace;">${safeTxId}</td></tr>
        <tr><td style="padding: 6px 0; color: #64748b;">Current Wallet Balance:</td><td style="padding: 6px 0; font-weight: 700; color: #0f172a;">৳${params.newBalanceBDT.toLocaleString()}</td></tr>
      </table>
      <p style="margin-top: 18px; font-size: 12px; color: #64748b;">
        You can now place 1-click boost orders anytime from your AM Boost Ads Manager.
      </p>
    </div>
  `;

  try {
    await dispatchEmailThroughConfiguredChannel({
      cleanRecipient,
      subject,
      text,
      html,
      tag: 'wallet-approved',
    });
  } catch (err) {
    console.error('[EMAIL NOTIFY] Balance Added email error:', err);
  }
}

export async function sendOrderCompletedEmail(params: {
  toEmail: string;
  recipientName?: string;
  orderId: string;
  platform: string;
  serviceType: string;
  totalBDT: number;
  postUrl?: string;
}): Promise<void> {
  if (!isGmailConfigured() || !params.toEmail) return;
  const cleanRecipient = params.toEmail.trim().toLowerCase();
  const safeName = escapeHtmlEmail(params.recipientName || 'Client');
  const safeOrderId = escapeHtmlEmail(params.orderId);
  const safePlatform = escapeHtmlEmail(params.platform);
  const safeService = escapeHtmlEmail(params.serviceType);
  const safeUrl = escapeHtmlEmail(params.postUrl || '');

  const subject = `Order Completed! #${params.orderId} (${params.platform}) — AM Boost Service`;
  const text = `AM Boost Service\n\nHello ${params.recipientName || 'Client'},\nYour order #${params.orderId} has been marked as Completed!\nPlatform: ${params.platform}\nService: ${params.serviceType}\nTotal: ৳${params.totalBDT.toLocaleString()}\n\nLog in to your AM Boost Ads Manager to view metrics and download your PDF receipt.`;

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 540px; margin: 0 auto; background: #ffffff; color: #0f172a; padding: 28px; border-radius: 14px; border: 1px solid #e2e8f0;">
      <h2 style="margin: 0 0 6px; color: #1d4ed8; font-size: 20px;">Order Completed!</h2>
      <p style="margin: 0 0 18px; font-size: 13px; color: #475569;">AM Boost Service &bull; আপনার অর্ডার সফলভাবে সম্পন্ন হয়েছে</p>
      <p style="font-size: 14px; line-height: 1.6; color: #1e293b;">
        Hello <strong>${safeName}</strong>,<br/>
        Your campaign/service order <strong>#${safeOrderId}</strong> is now marked as <strong>Completed</strong>!
      </p>
      <table style="width: 100%; margin: 16px 0; border-collapse: collapse; font-size: 13px; color: #334155; background: #f8fafc; border-radius: 10px;">
        <tr><td style="padding: 8px 12px; color: #64748b;">Order ID:</td><td style="padding: 8px 12px; font-weight: 700; font-family: monospace;">${safeOrderId}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748b;">Platform:</td><td style="padding: 8px 12px; font-weight: 600;">${safePlatform}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748b;">Service:</td><td style="padding: 8px 12px;">${safeService}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748b;">Amount:</td><td style="padding: 8px 12px; font-weight: 700; color: #15803d;">৳${params.totalBDT.toLocaleString()}</td></tr>
        ${safeUrl ? `<tr><td style="padding: 8px 12px; color: #64748b;">Link:</td><td style="padding: 8px 12px; word-break: break-all;">${safeUrl}</td></tr>` : ''}
      </table>
      <p style="font-size: 12px; color: #64748b;">
        Open your AM Boost Service Ads Manager to inspect final performance metrics and download your PDF invoice/receipt.
      </p>
    </div>
  `;

  try {
    await dispatchEmailThroughConfiguredChannel({
      cleanRecipient,
      subject,
      text,
      html,
      tag: 'order-completed',
    });
  } catch (err) {
    console.error('[EMAIL NOTIFY] Order Completed email error:', err);
  }
}
