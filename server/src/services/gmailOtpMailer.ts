import crypto from 'crypto';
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

export function isGmailConfigured(): boolean {
  reloadEnvIfNeeded();
  const user = process.env.GMAIL_USER?.trim();
  const appPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '').trim();
  return Boolean(user && appPass);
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

export async function sendOtpViaGmail(params: {
  toEmail: string;
  otp: string;
  purpose: OtpPurpose;
  recipientName?: string;
}): Promise<OtpDeliveryResult> {
  const { toEmail, otp, purpose, recipientName } = params;
  const cleanRecipient = toEmail.trim().toLowerCase();
  const expiryMin = getOtpExpiryMinutes();

  if (!isGmailConfigured()) {
    throw new Error(
      'Gmail OTP service is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in server/.env.'
    );
  }

  const gmailUser = process.env.GMAIL_USER!.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD!.replace(/\s+/g, '').trim();

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    pool: false,
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
    auth: {
      user: gmailUser,
      pass: gmailPass,
    },
  });

  const actionTitleEn =
    purpose === 'signup' ? 'Complete Your Sign Up' : '2-Step Login Verification';
  const actionTitleBn =
    purpose === 'signup' ? 'সাইন আপ ভেরিফিকেশন কোড' : 'টু-স্টেপ লগইন ভেরিফিকেশন কোড';
  const timeTag = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const safeName = (recipientName || 'Client').replace(/[<>&"]/g, '');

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

  try {
    const info = await transporter.sendMail({
      from: `"AM Boost Service" <${gmailUser}>`,
      replyTo: gmailUser,
      to: cleanRecipient,
      subject: `AM Boost Service Verification Code (${timeTag})`,
      headers: {
        'X-Entity-Ref-ID': crypto.randomUUID(),
      },
      text: `AM Boost Service\n\n${actionTitleEn}\nHello ${safeName},\nYour 6-digit verification code is: ${otp}\nAccount email: ${cleanRecipient}\nValid for ${expiryMin} minutes. Do not share this code with anyone.`,
      html,
    });

    if (info.rejected && info.rejected.length > 0) {
      throw new Error(`Gmail rejected OTP delivery to ${cleanRecipient}.`);
    }
    if (!info.accepted || info.accepted.length === 0) {
      throw new Error(`Gmail did not confirm acceptance for ${cleanRecipient}.`);
    }

    console.log(
      `[GMAIL OTP] Delivered (${purpose}) | From: ${gmailUser} -> To: ${cleanRecipient} | Accepted: ${info.accepted.join(',')} | MessageId: ${info.messageId} | Response: ${info.response}`
    );

    return {
      deliveryMode: 'gmail',
      messageId: info.messageId,
    };
  } finally {
    transporter.close();
  }
}
