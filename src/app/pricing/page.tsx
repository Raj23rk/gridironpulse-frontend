'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  CreditCard,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import PageLoader from '@/components/PageLoader';
import {
  BillingInterval,
  DynamicPackage,
  fetchPublicPackages,
  formatUsd,
  MAX_PAYMENT_USD,
  MIN_PAYMENT_USD,
} from '@/lib/pricing-payments';

const PRESET_AMOUNTS = [19.78, 49.95, 67.23, 250, 2500, 15000];

function PricingContent() {
  const searchParams = useSearchParams();
  const rawParamAmount =
    searchParams.get('amount') ??
    searchParams.get('price') ??
    searchParams.get('customAmount');
  const paramBilling = searchParams.get('billing') as BillingInterval | null;
  const paramLabel = searchParams.get('label') ?? '';

  const [packages, setPackages] = useState<DynamicPackage[]>([]);
  const [billing, setBilling] = useState<BillingInterval>('MONTHLY');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [customAmountInput, setCustomAmountInput] = useState<string>(
    rawParamAmount ?? '0',
  );
  const [customBilling, setCustomBilling] = useState<BillingInterval>(
    paramBilling && ['MONTHLY', 'YEARLY', 'ONE_TIME'].includes(paramBilling)
      ? paramBilling
      : 'ONE_TIME',
  );
  const [customLabel, setCustomLabel] = useState<string>(paramLabel);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (rawParamAmount !== null) {
      setCustomAmountInput(rawParamAmount);
    }
    if (
      paramBilling &&
      ['MONTHLY', 'YEARLY', 'ONE_TIME'].includes(paramBilling)
    ) {
      setCustomBilling(paramBilling);
    }
    if (paramLabel) {
      setCustomLabel(paramLabel);
    }
  }, [rawParamAmount, paramBilling, paramLabel]);

  useEffect(() => {
    setLoading(true);
    fetchPublicPackages()
      .then((res) => setPackages(res.packages))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const parsedCustomAmount = Number(
    Number(customAmountInput || 0).toFixed(2),
  );
  const isCustomValid =
    customAmountInput.trim() !== '' &&
    !Number.isNaN(parsedCustomAmount) &&
    parsedCustomAmount >= MIN_PAYMENT_USD &&
    parsedCustomAmount <= MAX_PAYMENT_USD;

  const checkoutQuery = new URLSearchParams();
  if (isCustomValid) {
    checkoutQuery.set('amount', parsedCustomAmount.toFixed(2));
  }
  checkoutQuery.set('billing', customBilling);
  if (customLabel.trim()) {
    checkoutQuery.set('label', customLabel.trim());
  }
  const checkoutHref = `/checkout?${checkoutQuery.toString()}`;
  const pricingSharePath = `/pricing?${checkoutQuery.toString()}`;

  function handleCopyLink() {
    if (typeof window === 'undefined') return;
    navigator.clipboard
      ?.writeText(`${window.location.origin}${checkoutHref}`)
      .then(() => {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      })
      .catch(() => {});
  }

  return (
    <div className="space-y-10">
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
          <CreditCard className="h-3.5 w-3.5" /> Dynamic Packages · USD $5 –
          $15,000
        </div>
        <h1 className="mt-3 text-3xl font-bold text-white">
          Transparent Plans for Every Sunday Edge
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-400">
          Choose monthly, yearly, or one-time billing where enabled, or request
          a custom Enterprise contract.
        </p>

        <div className="mt-5 inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1">
          {(
            [
              { id: 'MONTHLY', label: 'Monthly' },
              { id: 'YEARLY', label: 'Yearly' },
              { id: 'ONE_TIME', label: 'One-Time Pass' },
            ] as const
          ).map((b) => (
            <button
              key={b.id}
              onClick={() => setBilling(b.id)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                billing === b.id
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs">
          <Link
            href="/account/billing"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 hover:border-emerald-500/50"
          >
            Customer Billing Area →
          </Link>
          <Link
            href="/enterprise"
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-semibold text-amber-300 hover:bg-amber-500/20"
          >
            Enterprise Quote Request
          </Link>
          <Link
            href="/admin/pricing"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-300 hover:border-slate-500"
          >
            Admin Pricing Panel
          </Link>
        </div>
      </div>

      {loading ? (
        <PageLoader label="Loading dynamic packages..." rows={4} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {packages.map((pkg) => {
              const isEnterprise = pkg.code === 'ENTERPRISE';
              const supportsSelected = pkg.billingTypes.includes(billing);
              const activeBilling = supportsSelected
                ? billing
                : pkg.billingTypes[0] || 'MONTHLY';
              const price =
                activeBilling === 'YEARLY'
                  ? pkg.yearlyPrice
                  : activeBilling === 'ONE_TIME'
                    ? pkg.oneTimePrice ?? pkg.monthlyPrice
                    : pkg.monthlyPrice;

              const isSelected = selectedId === pkg.id;

              return (
                <div
                  key={pkg.id}
                  onClick={() => setSelectedId(pkg.id)}
                  className={`group flex min-w-0 cursor-pointer flex-col justify-between rounded-2xl border p-3.5 transition-all duration-200 ${
                    isSelected
                      ? 'border-2 border-emerald-400 bg-emerald-950/25 ring-2 ring-emerald-400/30 shadow-lg shadow-emerald-500/20'
                      : 'border-slate-700/60 bg-[#0e1628] hover:-translate-y-0.5 hover:border-emerald-400 hover:bg-emerald-950/15 hover:ring-2 hover:ring-emerald-400/25'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                        {pkg.code}
                      </span>
                      <div className="flex items-center gap-1">
                        {pkg.featured && (
                          <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300">
                            Popular
                          </span>
                        )}
                        {pkg.trialDays > 0 && (
                          <span className="rounded-full bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-sky-300">
                            {pkg.trialDays}d Trial
                          </span>
                        )}
                      </div>
                    </div>

                    <h2 className="mt-1.5 text-lg font-bold text-white">
                      {pkg.name}
                    </h2>
                    <div className="mt-1 text-xl font-bold text-white">
                      {isEnterprise
                        ? '$5k–$15k'
                        : `$${price.toLocaleString()}`}
                      <span className="text-[11px] font-normal text-slate-400">
                        {isEnterprise
                          ? ' / custom'
                          : activeBilling === 'YEARLY'
                            ? ' / yr'
                            : activeBilling === 'ONE_TIME'
                              ? ' 1x'
                              : ' / mo'}
                      </span>
                    </div>
                    {pkg.setupFee > 0 && (
                      <div className="mt-0.5 text-[10px] text-amber-300">
                        + ${pkg.setupFee} setup fee
                      </div>
                    )}
                    <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-400">
                      {pkg.description}
                    </p>

                    <div className="mt-3 space-y-1 rounded-xl border border-slate-800/90 bg-slate-950/60 p-2.5 text-[10px] text-slate-300">
                      <div className="flex justify-between gap-1">
                        <span className="text-slate-400">API</span>
                        <span className="truncate font-semibold">
                          {pkg.apiRequestsLimit}
                        </span>
                      </div>
                      <div className="flex justify-between gap-1">
                        <span className="text-slate-400">Downloads</span>
                        <span className="truncate font-semibold">
                          {pkg.downloadLimit}
                        </span>
                      </div>
                      <div className="flex justify-between gap-1">
                        <span className="text-slate-400">Seats</span>
                        <span className="font-semibold">{pkg.userSeats}</span>
                      </div>
                      <div className="flex justify-between gap-1">
                        <span className="text-slate-400">History</span>
                        <span className="truncate font-semibold">
                          {pkg.dataHistory}
                        </span>
                      </div>
                      <div className="flex justify-between gap-1">
                        <span className="text-slate-400">Support</span>
                        <span className="truncate font-semibold">
                          {pkg.supportTier}
                        </span>
                      </div>
                    </div>

                    <ul className="mt-3 space-y-1.5 text-[11px] text-slate-300">
                      {pkg.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-1.5">
                          <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6">
                    {isEnterprise ? (
                      <Link
                        href="/enterprise"
                        onClick={(e) => e.stopPropagation()}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition ${
                          isSelected
                            ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                            : 'border border-amber-500/40 bg-amber-500/15 text-amber-300 group-hover:border-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950'
                        }`}
                      >
                        <Building2 className="h-4 w-4" /> Request Custom Quote
                      </Link>
                    ) : (
                      <Link
                        href={`/checkout?packageId=${pkg.id}&billing=${activeBilling}`}
                        onClick={(e) => e.stopPropagation()}
                        className={`block w-full rounded-xl py-2.5 text-center text-xs font-semibold transition ${
                          isSelected
                            ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                            : 'border border-slate-600/70 bg-slate-950/60 text-white group-hover:border-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950'
                        }`}
                      >
                        Select {pkg.name}
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Parameterized Custom Amount Builder ($5 - $15,000 USD) */}
          <section
            id="custom-amount"
            className={`rounded-2xl border p-6 transition ${
              rawParamAmount !== null
                ? 'border-2 border-emerald-400 bg-emerald-950/20 shadow-lg shadow-emerald-500/15'
                : 'border-slate-800 bg-[#0e1628]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  <SlidersHorizontal className="h-4 w-4" /> Parameterized
                  Checkout · ${MIN_PAYMENT_USD}.00 – $
                  {MAX_PAYMENT_USD.toLocaleString()}.00 USD
                </div>
                <h2 className="mt-1 text-lg font-bold text-white">
                  Pay Any Exact Amount via Parameters
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Enter any exact USD amount (including cents like $49.95,
                  $19.78, or $67.23) or pass{' '}
                  <code className="rounded bg-slate-900 px-1.5 py-0.5 text-emerald-300">
                    ?amount=49.95
                  </code>{' '}
                  in the URL.
                </p>
              </div>
              {rawParamAmount !== null && (
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  Loaded from URL parameter: ${rawParamAmount}
                </span>
              )}
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Amount (USD)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                    $
                  </span>
                  <input
                    type="number"
                    min={MIN_PAYMENT_USD}
                    max={MAX_PAYMENT_USD}
                    step="0.01"
                    value={customAmountInput}
                    onChange={(e) => setCustomAmountInput(e.target.value)}
                    placeholder="49.95"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-7 pr-3 text-sm font-semibold text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Billing Parameter
                </label>
                <select
                  value={customBilling}
                  onChange={(e) =>
                    setCustomBilling(e.target.value as BillingInterval)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="ONE_TIME">One-Time (1x)</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="YEARLY">Yearly</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Reference / Label (Optional)
                </label>
                <input
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="e.g. Custom Data Pack"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="flex flex-col justify-end gap-2">
                {isCustomValid ? (
                  <Link
                    href={checkoutHref}
                    className="flex w-full items-center justify-center rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                  >
                    Pay ${formatUsd(parsedCustomAmount)} USD →
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-full cursor-not-allowed rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-500"
                  >
                    Enter $5.00 – $15,000.00
                  </button>
                )}
              </div>
            </div>

            {!isCustomValid &&
              customAmountInput.trim() !== '' &&
              Number(customAmountInput) !== 0 && (
                <p className="mt-2 text-xs text-rose-400">
                  Amount must be between ${MIN_PAYMENT_USD}.00 and $
                  {MAX_PAYMENT_USD.toLocaleString()}.00 USD.
                </p>
              )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-400">Examples:</span>
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCustomAmountInput(amt.toFixed(2))}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      parsedCustomAmount === amt
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    ${formatUsd(amt)}
                  </button>
                ))}
              </div>

              {isCustomValid && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <code className="rounded bg-slate-950 px-2 py-1 text-emerald-300">
                    {pricingSharePath}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-emerald-400"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedLink ? 'Copied!' : 'Copy Checkout URL'}
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Plan Comparison Matrix */}
          <section className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#0e1628] p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Plan
              Comparison
            </h2>
            <table className="mt-4 w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2.5">Package</th>
                  <th className="py-2.5">Monthly</th>
                  <th className="py-2.5">Yearly</th>
                  <th className="py-2.5">API Allowance</th>
                  <th className="py-2.5">Downloads</th>
                  <th className="py-2.5">Seats</th>
                  <th className="py-2.5">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-200">
                {packages.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 font-semibold text-white">
                      {p.name}
                    </td>
                    <td className="py-2.5">${p.monthlyPrice.toLocaleString()}</td>
                    <td className="py-2.5">${p.yearlyPrice.toLocaleString()}</td>
                    <td className="py-2.5">{p.apiRequestsLimit}</td>
                    <td className="py-2.5">{p.downloadLimit}</td>
                    <td className="py-2.5">{p.userSeats}</td>
                    <td className="py-2.5 text-slate-400">{p.supportTier}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      {/* Seasonal Add-On Bundles */}
      <section className="rounded-xl border border-slate-800 bg-[#0e1628] p-6">
        <div className="flex items-center gap-2 text-amber-300">
          <Sparkles className="h-4 w-4" />
          <h2 className="text-sm font-semibold uppercase tracking-wider">
            Optional Seasonal Add-On Bundles
          </h2>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-white">
                Draft &amp; Combine Kit
              </h3>
              <span className="font-bold text-emerald-400">$19 one-time</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              April scouting combine measurables, Speed/Burst thresholds, and
              draft capital hit-rate studies.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-white">
                Playoffs &amp; Super Bowl Pack
              </h3>
              <span className="font-bold text-emerald-400">$15 one-time</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              January postseason bracket matrices, Super Bowl era box scores,
              and live win-probability cheat sheets.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading pricing..." rows={4} />}>
      <PricingContent />
    </Suspense>
  );
}
