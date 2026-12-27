'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  XCircle,
} from 'lucide-react';
import PageLoader from '@/components/PageLoader';
import { getCurrentUser } from '@/lib/data-center';
import {
  BillingInterval,
  calculateServerSideOrderPrice,
  createOrderAndCheckout,
  DynamicPackage,
  fetchPackageById,
  fetchVerifiedPaymentStatus,
  formatUsd,
  getLocalQuotes,
  getSupportedPaymentMethods,
  MAX_PAYMENT_USD,
  MIN_PAYMENT_USD,
  OrderRecord,
  PaymentRecord,
} from '@/lib/pricing-payments';

function detectCardBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^6(?:011|5)/.test(digits)) return 'Discover';
  return 'Card';
}

function luhnCheck(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return digits.length >= 13 && sum % 10 === 0;
}

function validateCardFields(
  holder: string,
  number: string,
  expiry: string,
  cvv: string,
): { holder?: string; number?: string; expiry?: string; cvv?: string } {
  const errors: {
    holder?: string;
    number?: string;
    expiry?: string;
    cvv?: string;
  } = {};

  if (holder.trim().length < 2 || !/^[a-zA-Z\s.'-]+$/.test(holder.trim())) {
    errors.holder = 'Enter a valid cardholder name.';
  }

  const digits = number.replace(/\D/g, '');
  const brand = detectCardBrand(digits);
  const expectedLen = brand === 'Amex' ? 15 : 16;
  if (
    (brand === 'Amex' ? digits.length !== 15 : digits.length < 13 || digits.length > 19) ||
    !luhnCheck(digits)
  ) {
    errors.number = `Enter a valid ${expectedLen}-digit ${brand} number.`;
  }

  const expMatch = /^(\d{2})\/(\d{2})$/.exec(expiry.trim());
  if (!expMatch) {
    errors.expiry = 'Use MM/YY format.';
  } else {
    const mm = Number(expMatch[1]);
    const yy = Number(`20${expMatch[2]}`);
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    if (mm < 1 || mm > 12) {
      errors.expiry = 'Month must be 01–12.';
    } else if (yy < curYear || (yy === curYear && mm < curMonth)) {
      errors.expiry = 'Card is expired.';
    }
  }

  const reqCvvLen = brand === 'Amex' ? 4 : 3;
  if (cvv.length !== reqCvvLen) {
    errors.cvv = `Enter ${reqCvvLen}-digit CVV for ${brand}.`;
  }

  return errors;
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const rawAmountParam =
    searchParams.get('amount') ??
    searchParams.get('price') ??
    searchParams.get('customAmount');
  const hasCustomAmountParam = rawAmountParam !== null && rawAmountParam.trim() !== '';
  const packageId = searchParams.get('packageId') || (hasCustomAmountParam ? '' : 'pkg-varsity');
  const billingParam =
    (searchParams.get('billing') as BillingInterval) ||
    (hasCustomAmountParam ? 'ONE_TIME' : 'MONTHLY');
  const quoteId = searchParams.get('quoteId') || undefined;
  const labelParam = searchParams.get('label') || '';

  const [pkg, setPkg] = useState<DynamicPackage | null>(null);
  const [loading, setLoading] = useState(!hasCustomAmountParam);
  const [billing, setBilling] = useState<BillingInterval>(billingParam);
  const [customAmountInput, setCustomAmountInput] = useState<string>(
    rawAmountParam ?? '',
  );
  const [customLabel, setCustomLabel] = useState<string>(labelParam);
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('US');
  const [couponCode, setCouponCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardErrors, setCardErrors] = useState<{
    holder?: string;
    number?: string;
    expiry?: string;
    cvv?: string;
  }>({});
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [simulateOutcome, setSimulateOutcome] = useState<
    'succeeded' | 'pending' | 'failed' | 'cancelled'
  >('succeeded');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    order: OrderRecord;
    payment: PaymentRecord;
  } | null>(null);

  useEffect(() => {
    const u = getCurrentUser();
    if (u?.email) setEmail(u.email);
    if (hasCustomAmountParam) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchPackageById(packageId)
      .then((found) => setPkg(found))
      .finally(() => setLoading(false));
  }, [packageId, hasCustomAmountParam]);

  if (loading) {
    return <PageLoader label="Preparing secure checkout..." rows={3} />;
  }

  if (!hasCustomAmountParam && !pkg) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center">
        <h1 className="text-xl font-bold text-white">Package Not Found</h1>
        <Link
          href="/pricing"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Pricing
        </Link>
      </div>
    );
  }

  const parsedCustomAmount = hasCustomAmountParam
    ? customAmountInput.trim() === ''
      ? Number.NaN
      : Number(Number(customAmountInput).toFixed(2))
    : undefined;

  const quote = quoteId
    ? getLocalQuotes().find((q) => q.id === quoteId)
    : undefined;
  const calc = calculateServerSideOrderPrice(
    pkg,
    billing,
    couponCode,
    quote?.negotiatedAmount,
    parsedCustomAmount,
  );
  const methods = getSupportedPaymentMethods(
    country,
    'USD',
    calc.finalAmount,
  );

  const isCardMethod =
    paymentMethod === 'card' || paymentMethod === 'intl_card';

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!hasCustomAmountParam && !pkg) return;
    if (!acceptedTerms) {
      setErrorMsg('Please accept the Terms, Privacy & Cancellation policy.');
      return;
    }
    let paymentToken: string | undefined;
    if (isCardMethod) {
      const errs = validateCardFields(
        cardHolder,
        cardNumber,
        cardExpiry,
        cardCvv,
      );
      setCardErrors(errs);
      if (Object.keys(errs).length > 0) {
        setErrorMsg('Please fix the highlighted card details below.');
        return;
      }
      const digits = cardNumber.replace(/\D/g, '');
      // Tokenize: never store or transmit raw card numbers or CVV
      paymentToken = `tok_${paymentMethod}_last4_${digits.slice(-4)}`;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await createOrderAndCheckout({
        packageId: pkg?.id,
        packageCode: pkg?.code ?? (hasCustomAmountParam ? 'CUSTOM' : undefined),
        customAmount: parsedCustomAmount,
        customLabel: customLabel.trim() || undefined,
        billingType: billing,
        couponCode: couponCode.trim() || undefined,
        quoteId,
        paymentMethod,
        paymentToken,
        country,
        email: email.trim(),
        simulateOutcome,
      });
      if (!res.ok || !res.order || !res.payment) {
        setErrorMsg(res.message);
        return;
      }
      const verified =
        (await fetchVerifiedPaymentStatus(res.payment.id)) || res.payment;
      setResult({ order: res.order, payment: verified });
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    const st = result.payment.status;
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-center">
        {st === 'succeeded' && (
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
        )}
        {st === 'pending' && (
          <Clock className="mx-auto h-12 w-12 text-amber-400" />
        )}
        {st === 'failed' && (
          <XCircle className="mx-auto h-12 w-12 text-rose-400" />
        )}
        {st === 'cancelled' && (
          <AlertCircle className="mx-auto h-12 w-12 text-slate-400" />
        )}

        <h1 className="mt-3 text-2xl font-bold capitalize text-white">
          Payment {st}
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Order Reference:{' '}
          <code className="text-emerald-300">{result.order.id}</code> ·
          Payment ID:{' '}
          <code className="text-slate-300">
            {result.payment.providerPaymentId}
          </code>
        </p>

        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-left text-xs text-slate-300">
          <div className="flex justify-between py-1">
            <span className="text-slate-400">Package</span>
            <span className="font-semibold text-white">
              {result.order.packageName}
            </span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-400">Billing</span>
            <span>{result.order.billingType}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-400">Total Paid</span>
            <span className="font-bold text-emerald-400">
              ${formatUsd(result.order.finalAmount)} USD
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/account/billing"
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            Go to Billing &amp; Invoices
          </Link>
          <button
            onClick={() => setResult(null)}
            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200"
          >
            New Checkout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/pricing"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Pricing
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleCheckout}
          className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-2"
        >
          <div className="flex items-center justify-between">
            <h1 className="flex items-center gap-2 text-xl font-bold text-white">
              <Lock className="h-5 w-5 text-emerald-400" /> Secure Checkout
            </h1>
            <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-[11px] text-slate-400">
              Hosted Tokenized Checkout
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div>
              <label className="mb-1 block text-slate-300">Billing Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-slate-300">
                Customer Country
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="US">United States (USD)</option>
                <option value="IN">India (International USD)</option>
                <option value="CA">Canada (USD)</option>
                <option value="GB">United Kingdom (USD)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-slate-300">Billing Cycle</label>
              <select
                value={billing}
                onChange={(e) => setBilling(e.target.value as BillingInterval)}
                disabled={Boolean(quote)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                {(pkg?.billingTypes ?? ['ONE_TIME', 'MONTHLY', 'YEARLY']).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {hasCustomAmountParam && (
              <>
                <div>
                  <label className="mb-1 block text-slate-300">
                    Parameterized Amount (USD $5.00 – $15,000.00)
                  </label>
                  <input
                    type="number"
                    min={MIN_PAYMENT_USD}
                    max={MAX_PAYMENT_USD}
                    step="0.01"
                    required
                    value={customAmountInput}
                    onChange={(e) => setCustomAmountInput(e.target.value)}
                    placeholder="49.95"
                    className="w-full rounded-lg border border-emerald-500/50 bg-slate-950 px-3 py-2 font-semibold text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-300">
                    Payment Label (Optional)
                  </label>
                  <input
                    type="text"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="Custom Parameterized Plan"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-slate-300">
                Coupon Code (Optional)
              </label>
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="e.g. KICKOFF20"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 uppercase text-white"
              />
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <label className="block font-medium text-slate-300">
              Supported Payment Methods ({country} · USD)
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              {methods.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setPaymentMethod(m.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    paymentMethod === m.id
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-950'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <CreditCard className="h-3.5 w-3.5 text-emerald-400" />
                    {m.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {m.note}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {isCardMethod && (
            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-white">
                  Card Details (Provider Tokenized)
                  {cardNumber.replace(/\D/g, '').length >= 1 && (
                    <span className="ml-2 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-sky-300">
                      {detectCardBrand(cardNumber.replace(/\D/g, ''))}
                    </span>
                  )}
                </span>
                <span className="text-[10px] text-emerald-300">
                  Raw card number &amp; CVV are never stored
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <input
                    required
                    value={cardHolder}
                    onChange={(e) => {
                      setCardHolder(e.target.value);
                      setCardErrors((prev) => ({ ...prev, holder: undefined }));
                    }}
                    placeholder="Cardholder Name"
                    autoComplete="cc-name"
                    className={`w-full rounded-lg border bg-slate-900 px-3 py-2 text-white ${
                      cardErrors.holder
                        ? 'border-rose-500'
                        : 'border-slate-700'
                    }`}
                  />
                  {cardErrors.holder && (
                    <p className="mt-1 text-[11px] text-rose-400">
                      {cardErrors.holder}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <input
                    required
                    inputMode="numeric"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => {
                      const digits = e.target.value
                        .replace(/\D/g, '')
                        .slice(0, 16);
                      const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                      setCardNumber(formatted);
                      setCardErrors((prev) => ({ ...prev, number: undefined }));
                    }}
                    placeholder="1234 5678 9012 3456"
                    autoComplete="cc-number"
                    className={`w-full rounded-lg border bg-slate-900 px-3 py-2 font-mono text-white ${
                      cardErrors.number
                        ? 'border-rose-500'
                        : 'border-slate-700'
                    }`}
                  />
                  {cardErrors.number && (
                    <p className="mt-1 text-[11px] text-rose-400">
                      {cardErrors.number}
                    </p>
                  )}
                </div>

                <div>
                  <input
                    required
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
                      const formatted =
                        raw.length >= 3
                          ? `${raw.slice(0, 2)}/${raw.slice(2)}`
                          : raw;
                      setCardExpiry(formatted);
                      setCardErrors((prev) => ({ ...prev, expiry: undefined }));
                    }}
                    placeholder="MM/YY"
                    autoComplete="cc-exp"
                    className={`w-full rounded-lg border bg-slate-900 px-3 py-2 text-white ${
                      cardErrors.expiry
                        ? 'border-rose-500'
                        : 'border-slate-700'
                    }`}
                  />
                  {cardErrors.expiry && (
                    <p className="mt-1 text-[11px] text-rose-400">
                      {cardErrors.expiry}
                    </p>
                  )}
                </div>

                <div>
                  <input
                    required
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => {
                      setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setCardErrors((prev) => ({ ...prev, cvv: undefined }));
                    }}
                    placeholder="CVV"
                    autoComplete="cc-csc"
                    className={`w-full rounded-lg border bg-slate-900 px-3 py-2 text-white ${
                      cardErrors.cvv ? 'border-rose-500' : 'border-slate-700'
                    }`}
                  />
                  {cardErrors.cvv && (
                    <p className="mt-1 text-[11px] text-rose-400">
                      {cardErrors.cvv}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs">
            <label className="mb-1 block text-[11px] text-slate-400">
              Checkout Simulation Outcome (Dev/QA)
            </label>
            <select
              value={simulateOutcome}
              onChange={(e) =>
                setSimulateOutcome(
                  e.target.value as
                    | 'succeeded'
                    | 'pending'
                    | 'failed'
                    | 'cancelled',
                )
              }
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
            >
              <option value="succeeded">Succeeded (Verified Webhook)</option>
              <option value="pending">Pending Verification</option>
              <option value="failed">Failed Payment</option>
              <option value="cancelled">Cancelled by User</option>
            </select>
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I agree to the GridironPulse Terms of Service, Privacy Policy, and
              Cancellation/Refund Policy. Subscriptions renew automatically at the
              configured rate unless cancelled before renewal.
            </span>
          </label>

          {errorMsg && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-2.5 text-xs text-rose-200">
              <span>{errorMsg}</span>
              {errorMsg.toLowerCase().includes('sign in') && (
                <Link
                  href="/developers"
                  className="rounded-lg bg-emerald-500 px-3 py-1 font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  Sign In →
                </Link>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !calc.ok}
            className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {submitting
              ? 'Creating Order & Verifying...'
              : `Pay $${formatUsd(calc.finalAmount)} USD`}
          </button>
        </form>

        {/* Order Summary */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-xs">
          <h2 className="text-base font-semibold text-white">Order Summary</h2>
          <div className="mt-4 space-y-2.5 border-b border-slate-800 pb-4">
            <div className="flex justify-between">
              <span className="text-slate-400">Package</span>
              <span className="font-semibold text-white">
                {quote
                  ? `Quote (${quote.companyName})`
                  : hasCustomAmountParam
                    ? customLabel.trim() || 'Custom Parameterized Plan'
                    : pkg?.name}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Billing</span>
              <span className="text-slate-200">{billing}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Base Amount</span>
              <span className="text-slate-200">
                ${formatUsd(calc.baseAmount)} USD
              </span>
            </div>
            {calc.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-300">
                <span>Coupon Discount</span>
                <span>-${formatUsd(calc.discountAmount)} USD</span>
              </div>
            )}
          </div>
          <div className="mt-4 flex justify-between text-sm font-bold text-white">
            <span>Server-Calculated Total</span>
            <span className="text-emerald-400">
              ${formatUsd(calc.finalAmount)} USD
            </span>
          </div>
          {!calc.ok && calc.error && (
            <p className="mt-3 rounded-lg border border-rose-500/40 bg-rose-950/30 p-2.5 text-rose-200">
              {calc.error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={<PageLoader label="Loading checkout..." rows={3} />}
    >
      <CheckoutContent />
    </Suspense>
  );
}
