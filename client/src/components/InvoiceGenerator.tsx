'use client';

import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { CheckCircle2, Download, FileText, Mail, Printer, X } from 'lucide-react';
import { usePreferences } from './AppPreferencesProvider';
import { AgencySettings, AuthUser, BoostOrder } from '@/lib/api';

interface InvoiceGeneratorProps {
  order: BoostOrder;
  client: Pick<AuthUser, 'name' | 'email' | 'phone'>;
  invoiceSettings?: AgencySettings['invoiceSettings'];
}

export function InvoiceGenerator({
  order,
  client,
  invoiceSettings = {
    showFeeBreakdown: true,
    whiteLabelMode: false,
    footerNotes:
      'Terms & Policy: AM Boost Service operates strictly as a paid advertising agency. Clients are 100% responsible for submitted content.',
  },
}: InvoiceGeneratorProps) {
  const { bi } = usePreferences();
  const [previewOpen, setPreviewOpen] = useState(false);

  const isWhiteLabel = Boolean(invoiceSettings.whiteLabelMode);
  const issuerTitle = isWhiteLabel
    ? order.clientTag || 'Digital Campaign Billing Statement'
    : 'AM Boost Service';
  const issuerSubtitle = isWhiteLabel
    ? 'White-Label Client Campaign Invoice'
    : 'এএম বুস্ট সার্ভিস · Official Ad Agency Invoice';
  const footerNoteText = isWhiteLabel
    ? 'Notice: Paid media campaign invoice. Client retains sole responsibility for promoted ad content.'
    : invoiceSettings.footerNotes;

  const invoiceId = `INV-${order.orderId}`;
  const formattedDate = new Date(order.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const baseBDT =
    order.baseBDT && order.baseBDT > 0 ? order.baseBDT : Math.round(order.totalBDT / 1.15);
  const resellerDiscountBDT = order.resellerDiscountBDT || 0;
  const discountBDT = order.discountBDT || 0;
  const remaining = Math.max(
    0,
    order.totalBDT + discountBDT + resellerDiscountBDT - baseBDT
  );
  const feeBDT =
    order.feeBDT && order.feeBDT > 0 ? order.feeBDT : Math.round(remaining * (2 / 3));
  const vatBDT =
    order.vatBDT && order.vatBDT > 0 ? order.vatBDT : Math.max(0, remaining - feeBDT);
  const invoiceStatus = order.paymentVerified ? 'Paid' : 'Pending Verification';

  const mailtoHref = `mailto:${encodeURIComponent(client.email)}?subject=${encodeURIComponent(
    `${isWhiteLabel ? 'Campaign' : 'AM Boost Service'} Invoice ${invoiceId} (${invoiceStatus})`
  )}&body=${encodeURIComponent(
    [
      `Hello ${client.name},`,
      '',
      `Here is your official invoice summary:`,
      `Invoice ID: ${invoiceId}`,
      `Order ID: ${order.orderId}`,
      ...(order.clientTag ? [`Client Tag: ${order.clientTag}`] : []),
      `Date: ${formattedDate}`,
      `Platform: ${order.platform} (${order.serviceType})`,
      `Objective: ${order.objective}`,
      ...(invoiceSettings.showFeeBreakdown
        ? [
            `Base Ad Cost: BDT ${baseBDT.toLocaleString()}`,
            `Agency Fee: BDT ${feeBDT.toLocaleString()}`,
            `System VAT: BDT ${vatBDT.toLocaleString()}`,
            ...(resellerDiscountBDT > 0
              ? [`Reseller Discount: -BDT ${resellerDiscountBDT.toLocaleString()}`]
              : []),
            ...(discountBDT > 0 ? [`Promo Discount: -BDT ${discountBDT.toLocaleString()}`] : []),
          ]
        : []),
      `Total Amount: BDT ${order.totalBDT.toLocaleString()}`,
      `Payment Method: ${order.paymentMethod} (${order.trxId})`,
      `Status: ${invoiceStatus}`,
      '',
      footerNoteText,
    ].join('\n')
  )}`;

  function handleDownloadPdf() {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 595, 95, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(issuerTitle, 42, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(147, 197, 253);
    doc.text(
      isWhiteLabel ? 'Campaign Billing Statement' : 'Multi-Platform Digital Marketing & Ad Boost Agency',
      42,
      60
    );

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('OFFICIAL INVOICE', 420, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Invoice ID: ${invoiceId}`, 420, 60);
    doc.text(`Date: ${formattedDate}`, 420, 76);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Billed To:', 42, 130);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(order.clientTag ? `${client.name} (${order.clientTag})` : client.name, 42, 148);
    doc.text(`Phone: ${client.phone}`, 42, 163);
    doc.text(`Email: ${client.email}`, 42, 178);

    doc.setFont('helvetica', 'bold');
    doc.text('Payment Details:', 330, 130);
    doc.setFont('helvetica', 'normal');
    doc.text(`Status: ${invoiceStatus}`, 330, 148);
    doc.text(`Method: ${order.paymentMethod}`, 330, 163);
    doc.text(`TrxID: ${order.trxId} (${order.senderNumber})`, 330, 178);

    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(42, 205, 511, 88, 6, 6, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Campaign & Service Details', 56, 226);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Order Reference: ${order.orderId}   |   Platform: ${order.platform}`, 56, 245);
    doc.text(`Service Type: ${order.serviceType}   |   Objective: ${order.objective}`, 56, 261);
    doc.text(
      `Duration: ${order.durationDays} Days   |   Targeting: ${order.targeting.country.join(', ')} (Age ${order.targeting.ageMin}-${order.targeting.ageMax})`,
      56,
      277
    );

    let y = 325;
    doc.setFillColor(30, 41, 59);
    doc.rect(42, y, 511, 26, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Description', 56, y + 17);
    doc.text('Amount (BDT)', 455, y + 17);

    const rows: [string, string][] = invoiceSettings.showFeeBreakdown
      ? [
          [`Base Ad Budget ($${order.budgetUSD.toFixed(2)} USD)`, `BDT ${baseBDT.toLocaleString()}`],
          ['Service Fee', `BDT ${feeBDT.toLocaleString()}`],
          ['System VAT', `BDT ${vatBDT.toLocaleString()}`],
        ]
      : [
          [
            `${order.platform} — ${order.serviceType} (Flat Package Total)`,
            `BDT ${(order.totalBDT + discountBDT + resellerDiscountBDT).toLocaleString()}`,
          ],
        ];

    if (resellerDiscountBDT > 0) {
      rows.push([
        `Partner Discount (${order.resellerDiscountPercent || 0}%)`,
        `- BDT ${resellerDiscountBDT.toLocaleString()}`,
      ]);
    }
    if (discountBDT > 0) {
      rows.push([
        `Promo Discount (${order.promoCode || 'PROMO'} - ${order.discountPercent || 0}%)`,
        `- BDT ${discountBDT.toLocaleString()}`,
      ]);
    }

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    rows.forEach(([label, val]) => {
      y += 28;
      doc.line(42, y + 20, 553, y + 20);
      doc.text(label, 56, y + 12);
      doc.text(val, 455, y + 12);
    });

    y += 38;
    doc.setFillColor(239, 246, 255);
    doc.rect(42, y, 511, 32, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(29, 78, 216);
    doc.text(`Total (${invoiceStatus})`, 56, y + 21);
    doc.text(`BDT ${order.totalBDT.toLocaleString()}`, 455, y + 21);

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const wrappedFooter = doc.splitTextToSize(footerNoteText, 510);
    doc.text(wrappedFooter, 42, 768);

    const filename = isWhiteLabel
      ? `Invoice-${order.orderId}.pdf`
      : `AM-Boost-Invoice-${order.orderId}.pdf`;
    doc.save(filename);
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          title={bi('View Printable Invoice', 'প্রিন্টযোগ্য ইনভয়েস দেখুন')}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-blue-500"
        >
          <FileText className="h-3 w-3 text-blue-400" />
          <span>{bi('Invoice', 'ইনভয়েস')}</span>
        </button>

        {order.paymentVerified && (
          <button
            type="button"
            onClick={handleDownloadPdf}
            title={bi('Download Paid PDF Invoice', 'পেইড PDF ইনভয়েস ডাউনলোড করুন')}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
          >
            <Download className="h-3 w-3" />
            <span>PDF</span>
          </button>
        )}
      </div>

      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">{issuerTitle}</h3>
                <p className="text-xs text-slate-500">{issuerSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500">{bi('Invoice ID', 'ইনভয়েস আইডি')}</span>
                <p className="font-mono font-bold text-slate-900">{invoiceId}</p>
              </div>
              <div>
                <span className="text-slate-500">{bi('Date', 'তারিখ')}</span>
                <p className="font-semibold text-slate-900">{formattedDate}</p>
              </div>
              <div>
                <span className="text-slate-500">{bi('Client Name', 'ক্লায়েন্টের নাম')}</span>
                <p className="font-semibold text-slate-900">
                  {client.name}
                  {order.clientTag ? ` (${order.clientTag})` : ''}
                </p>
              </div>
              <div>
                <span className="text-slate-500">{bi('Status', 'স্ট্যাটাস')}</span>
                <p
                  className={`inline-flex items-center gap-1 font-bold ${
                    order.paymentVerified ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {order.paymentVerified && <CheckCircle2 className="h-3.5 w-3.5" />}
                  <span>
                    {order.paymentVerified
                      ? bi('Paid', 'পরিশোধিত (Paid)')
                      : bi('Pending Verification', 'যাচাই চলছে')}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-slate-100 p-3 text-xs">
              <p className="font-bold text-slate-800">{bi('Service Details', 'সার্ভিসের বিবরণ')}</p>
              <p className="mt-1 text-slate-600">
                {order.platform} · {order.serviceType} · {order.objective} ({order.durationDays}{' '}
                {bi('days', 'দিন')})
              </p>
              <p className="mt-0.5 text-slate-500">
                {bi('Method:', 'মাধ্যম:')} {order.paymentMethod} | TrxID: {order.trxId}
              </p>
            </div>

            <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-xs">
              {invoiceSettings.showFeeBreakdown ? (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {bi('Base Budget', 'মূল বাজেট')} (${order.budgetUSD.toFixed(2)})
                    </span>
                    <span>৳{baseBDT.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>{bi('Service Fee', 'সার্ভিস ফি')}</span>
                    <span>৳{feeBDT.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>{bi('System VAT', 'সিস্টেম ভ্যাট')}</span>
                    <span>৳{vatBDT.toLocaleString()}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-slate-600">
                  <span>{order.platform} {bi('Flat Package Total', 'ফ্ল্যাট প্যাকেজ মোট')}</span>
                  <span>
                    ৳{(order.totalBDT + discountBDT + resellerDiscountBDT).toLocaleString()}
                  </span>
                </div>
              )}
              {resellerDiscountBDT > 0 && (
                <div className="flex justify-between font-semibold text-indigo-600">
                  <span>
                    {bi('Partner Discount', 'পার্টনার ছাড়')} ({order.resellerDiscountPercent}%)
                  </span>
                  <span>- ৳{resellerDiscountBDT.toLocaleString()}</span>
                </div>
              )}
              {discountBDT > 0 && (
                <div className="flex justify-between font-semibold text-emerald-600">
                  <span>
                    {bi('Promo', 'প্রোমো')} ({order.promoCode})
                  </span>
                  <span>- ৳{discountBDT.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                <span>
                  {bi('Total', 'সর্বমোট')} ({invoiceStatus})
                </span>
                <span>৳{order.totalBDT.toLocaleString()}</span>
              </div>
            </div>

            <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-500">
              {footerNoteText}
            </p>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>{bi('Email Invoice', 'ইমেইল করুন')}</span>
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{bi('Print', 'প্রিন্ট')}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{bi('Download PDF', 'PDF ডাউনলোড')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
