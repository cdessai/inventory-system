'use client';

import { useEffect, useMemo, useRef, useState, KeyboardEvent } from 'react';
import { CreateSaleDto, PaymentMethod, ProductDto, SaleDto, UnitOfMeasure } from '@inventory/shared-types';
import { apiFetch, ApiError } from '@/lib/api-client';
import { formatMoney } from '@/lib/money';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { CartTable } from './cart-table';
import { UpiQrCode } from './upi-qr-code';
import { PrintReceipt } from './print-receipt';

export interface CartLine {
  productId: string;
  sku: string;
  name: string;
  unitPrice: number;
  taxRate: number;
  quantity: number;
  lineDiscount: number;
  availableQty: number;
  unitOfMeasure: UnitOfMeasure;
}

// Weight/volume units support fractional sale quantities (e.g. 0.750 kg of
// loose produce), and DOZEN commonly sells in halves (half a dozen eggs);
// EACH/PACK/BOX are conventionally sold in whole units. This only drives UI
// affordances (input step, unit label) — the backend accepts up to 3 decimal
// places regardless of unit.
export const allowsFractionalQuantity = (unit: UnitOfMeasure) =>
  [
    UnitOfMeasure.KG,
    UnitOfMeasure.GRAM,
    UnitOfMeasure.LITRE,
    UnitOfMeasure.ML,
    UnitOfMeasure.DOZEN,
  ].includes(unit);

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.CASH]: 'Cash',
  [PaymentMethod.CARD]: 'Card',
  [PaymentMethod.UPI]: 'UPI',
  [PaymentMethod.STORE_CREDIT]: 'Store Credit',
};

/**
 * Product search results can come back as either a bare array or a
 * `{ data: ProductDto[], ... }` paginated envelope depending on the exact
 * list endpoint shape, so handle both defensively.
 */
function extractProductList(res: ProductDto[] | { data: ProductDto[] }): ProductDto[] {
  return Array.isArray(res) ? res : res.data ?? [];
}

export function Checkout({ cashierId }: { cashierId?: string }) {
  const [cart, setCart] = useState<CartLine[]>([]);

  // Barcode scan state
  const [barcode, setBarcode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const barcodeRef = useRef<HTMLInputElement>(null);

  // Text-search fallback state (used when a barcode scan misses)
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<ProductDto[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [amountTendered, setAmountTendered] = useState('');
  const [upiConfirmed, setUpiConfirmed] = useState(false);
  const [additionalDiscount, setAdditionalDiscount] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SaleDto | null>(null);

  useEffect(() => {
    barcodeRef.current?.focus();
  }, []);

  function addProductToCart(product: ProductDto) {
    const availableQty = product.inventory?.quantityOnHand
      ? parseFloat(product.inventory.quantityOnHand)
      : 0;
    let blocked = false;

    setCart((prev) => {
      const existing = prev.find((line) => line.productId === product.id);
      if (existing) {
        if (existing.quantity >= availableQty) {
          blocked = true;
          return prev.map((line) =>
            line.productId === product.id ? { ...line, availableQty } : line,
          );
        }
        return prev.map((line) =>
          line.productId === product.id
            ? { ...line, quantity: line.quantity + 1, availableQty }
            : line,
        );
      }

      if (availableQty <= 0) {
        blocked = true;
      }

      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          unitPrice: parseFloat(product.sellingPrice),
          taxRate: parseFloat(product.taxRate ?? '0'),
          quantity: availableQty > 0 ? 1 : 0,
          lineDiscount: 0,
          availableQty,
          unitOfMeasure: product.unitOfMeasure,
        },
      ];
    });

    if (blocked) {
      setScanError(`${product.name}: no more stock available (only ${availableQty} on hand).`);
    } else {
      setScanError(null);
    }
  }

  async function handleBarcodeSubmit() {
    const code = barcode.trim();
    if (!code) return;

    setScanning(true);
    setScanError(null);
    setShowSearch(false);
    try {
      const product = await apiFetch<ProductDto>(
        `/products/lookup?barcode=${encodeURIComponent(code)}`,
      );
      addProductToCart(product);
      setBarcode('');
      setSearchResults([]);
      setSearchTerm('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setScanError(`No product found for barcode "${code}".`);
        setShowSearch(true);
      } else {
        setScanError(err instanceof Error ? err.message : 'Lookup failed. Please try again.');
      }
    } finally {
      setScanning(false);
      barcodeRef.current?.focus();
    }
  }

  function handleBarcodeKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleBarcodeSubmit();
    }
  }

  async function handleSearchSubmit() {
    const term = searchTerm.trim();
    if (!term) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const res = await apiFetch<ProductDto[] | { data: ProductDto[] }>(
        `/products?search=${encodeURIComponent(term)}&pageSize=10`,
      );
      const list = extractProductList(res);
      setSearchResults(list);
      if (list.length === 0) {
        setSearchError('No matching products.');
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Search failed. Please try again.');
    } finally {
      setSearching(false);
    }
  }

  function handleSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearchSubmit();
    }
  }

  function handlePickSearchResult(product: ProductDto) {
    addProductToCart(product);
    setSearchResults([]);
    setSearchTerm('');
    setShowSearch(false);
    barcodeRef.current?.focus();
  }

  function handleQuantityChange(productId: string, quantity: number) {
    setCart((prev) =>
      prev.map((line) => {
        if (line.productId !== productId) return line;
        const safe = Number.isFinite(quantity) ? quantity : 0;
        const clamped = Math.max(0, Math.min(safe, line.availableQty));
        return { ...line, quantity: clamped };
      }),
    );
  }

  function handleDiscountChange(productId: string, lineDiscount: number) {
    setCart((prev) =>
      prev.map((line) => {
        if (line.productId !== productId) return line;
        const gross = line.unitPrice * line.quantity;
        const safe = Number.isFinite(lineDiscount) ? lineDiscount : 0;
        const clamped = Math.max(0, Math.min(safe, gross));
        return { ...line, lineDiscount: clamped };
      }),
    );
  }

  function handleRemoveLine(productId: string) {
    setCart((prev) => prev.filter((line) => line.productId !== productId));
  }

  // Mirrors the server's Decimal math in sales.service.ts so the on-screen
  // total matches what the API will actually charge: subtotal is net of
  // per-line discounts, tax applies per-line on top of that (split evenly
  // into CGST/SGST — this is an intra-state-only system, no IGST), and the
  // top-level "additional discount" is subtracted last.
  const totals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    for (const line of cart) {
      const lineTotal = Math.max(line.unitPrice * line.quantity - line.lineDiscount, 0);
      subtotal += lineTotal;
      tax += (lineTotal * line.taxRate) / 100;
    }
    const cgst = tax / 2;
    const sgst = tax / 2;
    const discount = Math.min(Number(additionalDiscount) || 0, subtotal + tax);
    const grandTotal = Math.max(subtotal + tax - discount, 0);
    return { subtotal, tax, cgst, sgst, discount, grandTotal };
  }, [cart, additionalDiscount]);

  const hasStockIssue = cart.some((line) => line.quantity <= 0 || line.quantity > line.availableQty);
  const tenderedNumber = Number(amountTendered);
  const cashInsufficient =
    paymentMethod === PaymentMethod.CASH &&
    (amountTendered.trim() === '' || Number.isNaN(tenderedNumber) || tenderedNumber < totals.grandTotal);
  const changeDue = paymentMethod === PaymentMethod.CASH && !cashInsufficient
    ? tenderedNumber - totals.grandTotal
    : 0;
  // UPI is settled outside this app (customer pays via the QR code), so
  // there's nothing to validate numerically — the cashier just has to
  // affirm the payment actually landed before the sale can be finalized.
  const upiUnconfirmed = paymentMethod === PaymentMethod.UPI && !upiConfirmed;

  const canSubmit =
    cart.length > 0 && !hasStockIssue && !cashInsufficient && !upiUnconfirmed && !submitting;

  // A confirmation only applies to the total it was given for — if the
  // cart or payment method changes afterward, require re-confirming.
  useEffect(() => {
    setUpiConfirmed(false);
  }, [paymentMethod, totals.grandTotal]);

  async function handleCompleteSale() {
    if (!canSubmit) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload: CreateSaleDto = {
        lines: cart.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
          ...(line.lineDiscount > 0 ? { lineDiscount: line.lineDiscount } : {}),
        })),
        paymentMethod,
        ...(paymentMethod === PaymentMethod.CASH ? { amountTendered: tenderedNumber } : {}),
        ...(totals.discount > 0 ? { discountTotal: totals.discount } : {}),
      };
      const sale = await apiFetch<SaleDto>('/sales', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setReceipt(sale);
      setCart([]);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError ? err.message : 'Failed to complete sale. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleNewSale() {
    setReceipt(null);
    setCart([]);
    setAmountTendered('');
    setAdditionalDiscount('0');
    setPaymentMethod(PaymentMethod.CASH);
    setUpiConfirmed(false);
    setSubmitError(null);
    setBarcode('');
    setSearchTerm('');
    setSearchResults([]);
    setScanError(null);
    setShowSearch(false);
    barcodeRef.current?.focus();
  }

  if (receipt) {
    return (
      <>
        <div className="mx-auto max-w-md print:hidden">
          <Card className="flex flex-col gap-4">
            <div className="text-center">
              <p className="text-sm text-slate-500">Sale Complete</p>
              <h2 className="text-2xl font-semibold text-slate-900">{receipt.receiptNumber}</h2>
            </div>
            <div className="space-y-1 border-y border-slate-200 py-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span>{formatMoney(receipt.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">CGST</span>
                <span>{formatMoney(receipt.cgstTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SGST</span>
                <span>{formatMoney(receipt.sgstTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Discount</span>
                <span>-{formatMoney(receipt.discountTotal)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-slate-900">
                <span>Grand Total</span>
                <span>{formatMoney(receipt.grandTotal)}</span>
              </div>
              {receipt.paymentMethod === PaymentMethod.CASH && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tendered</span>
                    <span>{formatMoney(receipt.amountTendered ?? '0')}</span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span className="text-slate-500">Change Due</span>
                    <span>{formatMoney(receipt.changeGiven ?? '0')}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between pt-2">
                <span className="text-slate-500">Payment Method</span>
                <span>{PAYMENT_METHOD_LABELS[receipt.paymentMethod]}</span>
              </div>
            </div>
            <p className="text-center text-sm text-slate-500">Thank you, visit again!</p>
            <div className="flex gap-3">
              <Button className="flex-1" onClick={handleNewSale}>New Sale</Button>
              <Button variant="secondary" onClick={() => window.print()}>Print Receipt</Button>
            </div>
          </Card>
        </div>
        <PrintReceipt sale={receipt} />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Label htmlFor="barcode">Scan Barcode / SKU</Label>
            <Input
              id="barcode"
              ref={barcodeRef}
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={handleBarcodeKeyDown}
              placeholder="Scan or type a barcode, then press Enter"
              disabled={scanning}
              autoComplete="off"
            />
          </div>
          <Button onClick={handleBarcodeSubmit} disabled={scanning || !barcode.trim()}>
            {scanning ? 'Looking up…' : 'Add'}
          </Button>
        </div>

        {scanError && <p className="mt-2 text-sm text-red-600">{scanError}</p>}

        {(showSearch || searchTerm) && (
          <div className="mt-4 border-t border-slate-200 pt-4">
            <Label htmlFor="product-search">Can&apos;t scan it? Search by name or SKU</Label>
            <div className="flex gap-3">
              <Input
                id="product-search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search products…"
                disabled={searching}
              />
              <Button
                variant="secondary"
                onClick={handleSearchSubmit}
                disabled={searching || !searchTerm.trim()}
              >
                {searching ? 'Searching…' : 'Search'}
              </Button>
            </div>
            {searchError && <p className="mt-2 text-sm text-red-600">{searchError}</p>}
            {searchResults.length > 0 && (
              <ul className="mt-2 divide-y divide-slate-100 rounded-md border border-slate-200">
                {searchResults.map((product) => (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => handlePickSearchResult(product)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"
                    >
                      <span>
                        <span className="font-medium text-slate-900">{product.name}</span>{' '}
                        <span className="text-slate-500">({product.sku})</span>
                      </span>
                      <span className="text-slate-500">
                        {formatMoney(product.sellingPrice)} ·{' '}
                        {product.inventory?.quantityOnHand
                          ? parseFloat(product.inventory.quantityOnHand)
                          : 0}{' '}
                        in stock
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>

      <CartTable
        cart={cart}
        onQuantityChange={handleQuantityChange}
        onDiscountChange={handleDiscountChange}
        onRemove={handleRemoveLine}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Totals</h3>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span>{formatMoney(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">CGST</span>
              <span>{formatMoney(totals.cgst)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">SGST</span>
              <span>{formatMoney(totals.sgst)}</span>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="additional-discount">Additional Discount (₹)</Label>
              <Input
                id="additional-discount"
                type="number"
                min={0}
                step="0.01"
                value={additionalDiscount}
                onChange={(e) => setAdditionalDiscount(e.target.value)}
                className="w-24"
              />
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
              <span>Grand Total</span>
              <span>{formatMoney(totals.grandTotal)}</span>
            </div>
          </div>
        </Card>

        <Card className="border-emerald-100">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900"><span className="h-2 w-2 rounded-full bg-emerald-500" />Payment</h3>
          <div className="space-y-3">
            <div>
              <Label htmlFor="payment-method">Payment Method</Label>
              <Select
                id="payment-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                {Object.values(PaymentMethod).map((method) => (
                  <option key={method} value={method}>
                    {PAYMENT_METHOD_LABELS[method]}
                  </option>
                ))}
              </Select>
            </div>

            {paymentMethod === PaymentMethod.CASH && (
              <div>
                <Label htmlFor="amount-tendered">Amount Tendered (₹)</Label>
                <Input
                  id="amount-tendered"
                  type="number"
                  min={0}
                  step="0.01"
                  value={amountTendered}
                  onChange={(e) => setAmountTendered(e.target.value)}
                />
                <p className="mt-1 text-sm text-slate-500">
                  Change Due: {formatMoney(Math.max(changeDue, 0))}
                </p>
              </div>
            )}

            {paymentMethod === PaymentMethod.UPI && (
              <div className="space-y-3">
                <UpiQrCode amount={totals.grandTotal} note={`Sale ${formatMoney(totals.grandTotal)}`} />
                <label className="flex items-start gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={upiConfirmed}
                    onChange={(e) => setUpiConfirmed(e.target.checked)}
                  />
                  <span>Customer has completed the UPI payment</span>
                </label>
              </div>
            )}

            {submitError && <p className="text-sm text-red-600">{submitError}</p>}

            <Button
              className="w-full"
              onClick={handleCompleteSale}
              disabled={!canSubmit}
            >
              {submitting ? 'Processing…' : 'Complete Sale'}
            </Button>
            {hasStockIssue && (
              <p className="text-sm text-red-600">
                Resolve the stock quantities highlighted above before checking out.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
