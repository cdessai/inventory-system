'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const UPI_VPA = process.env.NEXT_PUBLIC_UPI_VPA || 'grocerystore@upi';
const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME || "Chaitanya’s Super Mart";

function buildUpiUri(amount: number, note: string): string {
  const params = new URLSearchParams({
    pa: UPI_VPA,
    pn: STORE_NAME,
    am: amount.toFixed(2),
    cu: 'INR',
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}

/**
 * Renders a UPI payment QR code (scannable by GPay, PhonePe, Paytm, or any
 * UPI app) generated entirely client-side — no payment gateway, no network
 * call, works offline at the till. Since the payment itself happens outside
 * this app, the caller is responsible for having the cashier confirm receipt
 * before completing the sale.
 */
export function UpiQrCode({ amount, note = 'POS Sale' }: { amount: number; note?: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (amount <= 0) {
      setDataUrl(null);
      return;
    }
    QRCode.toDataURL(buildUpiUri(amount, note), { margin: 1, width: 220 })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setError('Could not generate QR code.');
      });
    return () => {
      cancelled = true;
    };
  }, [amount, note]);

  if (amount <= 0) {
    return <p className="text-sm text-slate-500">Add items to the cart to generate a QR code.</p>;
  }

  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50/30 p-4">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!error && !dataUrl && <p className="text-sm text-slate-500">Generating QR code…</p>}
      {dataUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={dataUrl} alt="Scan with GPay / any UPI app to pay" width={220} height={220} />
      )}
      <p className="text-center text-sm text-slate-600">
        Scan with GPay, PhonePe, or any UPI app to pay <span className="font-semibold">₹{amount.toFixed(2)}</span>
      </p>
      <p className="text-xs text-slate-400">{UPI_VPA}</p>
    </div>
  );
}
