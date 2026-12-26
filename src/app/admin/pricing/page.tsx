'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Copy,
  CreditCard,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/data-center';
import {
  CouponCode,
  createAdminEnterpriseQuote,
  DynamicPackage,
  EnterpriseQuote,
  getLocalCoupons,
  getLocalOrders,
  getLocalPackages,
  getLocalQuotes,
  getPricingAuditLogs,
  logPricingAudit,
  OrderRecord,
  PackageStatus,
  PackageVisibility,
  PricingAuditLog,
  refundOrderLocally,
  saveAdminPackage,
  saveLocalCoupons,
} from '@/lib/pricing-payments';

type Tab = 'packages' | 'promotions' | 'quotes' | 'orders' | 'reports';

export default function AdminPricingPage() {
  const [authorized, setAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState('admin@gridironpulse.io');
  const [tab, setTab] = useState<Tab>('packages');
  const [banner, setBanner] = useState<string | null>(null);

  const [packages, setPackages] = useState<DynamicPackage[]>([]);
  const [coupons, setCoupons] = useState<CouponCode[]>([]);
  const [quotes, setQuotes] = useState<EnterpriseQuote[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<PricingAuditLog[]>([]);
  const [orderSearch, setOrderSearch] = useState('');

  // Package Form
  const [showPkgForm, setShowPkgForm] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pCode, setPCode] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pMonthly, setPMonthly] = useState('25');
  const [pYearly, setPYearly] = useState('240');
  const [pOneTime, setPOneTime] = useState('');
  const [pSetup, setPSetup] = useState('0');
  const [pTrial, setPTrial] = useState('7');
  const [pApiLimit, setPApiLimit] = useState('5,000 req / day');
  const [pDownloads, setPDownloads] = useState('50 datasets / mo');
  const [pSeats, setPSeats] = useState('1');
  const [pHistory, setPHistory] = useState('5 seasons');
  const [pSupport, setPSupport] = useState('Email Support');
  const [pVisibility, setPVisibility] = useState<PackageVisibility>('PUBLIC');
  const [pStatus, setPStatus] = useState<PackageStatus>('ACTIVE');
  const [pFeatured, setPFeatured] = useState(false);
  const [pOrder, setPOrder] = useState('6');

  // Coupon Form
  const [cCode, setCCode] = useState('');
  const [cType, setCType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE');
  const [cValue, setCValue] = useState('15');
  const [cLimit, setCLimit] = useState('100');
  const [cValid, setCValid] = useState('2027-02-28');

  // Quote Modal/Inline
  const [quoteAmount, setQuoteAmount] = useState('7500');
  const [quoteValid, setQuoteValid] = useState('2027-01-31');
  const [quoteTerms, setQuoteTerms] = useState('Net 15 · Annual Contract');

  function refreshAll() {
    setPackages(getLocalPackages());
    setCoupons(getLocalCoupons());
    setQuotes(getLocalQuotes());
    setOrders(getLocalOrders());
    setAuditLogs(getPricingAuditLogs());
  }

  useEffect(() => {
    const u = getCurrentUser();
    const localAdmin =
      typeof window !== 'undefined' &&
      localStorage.getItem('gp_admin_session') === 'true';
    const isAdmin =
      localAdmin ||
      Boolean(
        u &&
          (u.role === 'ADMIN' ||
            u.tier === 'SYNDICATE' ||
            u.email.toLowerCase().includes('admin')),
      );
    setAuthorized(isAdmin);
    if (u?.email) setAdminEmail(u.email);
    refreshAll();
  }, []);

  function openNewPkg() {
    setEditingPkgId(null);
    setPName('');
    setPCode('');
    setPDesc('');
    setPMonthly('49');
    setPYearly('490');
    setPOneTime('');
    setPSetup('0');
    setPTrial('7');
    setPOrder(String(packages.length + 1));
    setPVisibility('PUBLIC');
    setPStatus('ACTIVE');
    setPFeatured(false);
    setShowPkgForm(true);
  }

  function openEditPkg(pkg: DynamicPackage) {
    setEditingPkgId(pkg.id);
    setPName(pkg.name);
    setPCode(pkg.code);
    setPDesc(pkg.description);
    setPMonthly(String(pkg.monthlyPrice));
    setPYearly(String(pkg.yearlyPrice));
    setPOneTime(pkg.oneTimePrice ? String(pkg.oneTimePrice) : '');
    setPSetup(String(pkg.setupFee));
    setPTrial(String(pkg.trialDays));
    setPApiLimit(pkg.apiRequestsLimit);
    setPDownloads(pkg.downloadLimit);
    setPSeats(String(pkg.userSeats));
    setPHistory(pkg.dataHistory);
    setPSupport(pkg.supportTier);
    setPVisibility(pkg.visibility);
    setPStatus(pkg.status);
    setPFeatured(pkg.featured);
    setPOrder(String(pkg.displayOrder));
    setShowPkgForm(true);
  }

  async function handleSavePkg(e: React.FormEvent) {
    e.preventDefault();
    const pkg: DynamicPackage = {
      id: editingPkgId || `pkg-${Date.now()}`,
      code: pCode.trim().toUpperCase(),
      name: pName.trim(),
      description: pDesc.trim(),
      status: pStatus,
      visibility: pVisibility,
      featured: pFeatured,
      displayOrder: Number(pOrder) || 10,
      currency: 'USD',
      monthlyPrice: Number(pMonthly),
      yearlyPrice: Number(pYearly),
      oneTimePrice: pOneTime ? Number(pOneTime) : undefined,
      setupFee: Number(pSetup) || 0,
      trialDays: Number(pTrial) || 0,
      billingTypes: pOneTime
        ? ['MONTHLY', 'YEARLY', 'ONE_TIME']
        : ['MONTHLY', 'YEARLY'],
      apiRequestsLimit: pApiLimit,
      downloadLimit: pDownloads,
      userSeats: Number(pSeats) || 1,
      dataHistory: pHistory,
      supportTier: pSupport,
      features: [
        `${pApiLimit} API allowance`,
        `${pDownloads} downloads`,
        `${pSeats} user seats`,
        `${pHistory} data history`,
      ],
    };
    const res = await saveAdminPackage(pkg, !editingPkgId, adminEmail);
    setBanner(res.message);
    if (res.ok) setShowPkgForm(false);
    refreshAll();
  }

  async function handleDuplicatePkg(pkg: DynamicPackage) {
    const copy: DynamicPackage = {
      ...pkg,
      id: `pkg-${Date.now()}`,
      code: `${pkg.code}_COPY`,
      name: `${pkg.name} (Copy)`,
      status: 'INACTIVE',
      displayOrder: packages.length + 1,
    };
    const res = await saveAdminPackage(copy, true, adminEmail);
    setBanner(res.message);
    refreshAll();
  }

  async function handleQuickStatus(pkg: DynamicPackage, status: PackageStatus) {
    const res = await saveAdminPackage({ ...pkg, status }, false, adminEmail);
    setBanner(res.message);
    refreshAll();
  }

  function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    const coupon: CouponCode = {
      id: `cpn-${Date.now()}`,
      code: cCode.trim().toUpperCase(),
      discountType: cType,
      discountValue: Number(cValue),
      validUntil: cValid,
      usageLimit: Number(cLimit) || 100,
      usedCount: 0,
      status: 'ACTIVE',
    };
    saveLocalCoupons([coupon, ...coupons]);
    logPricingAudit(
      adminEmail,
      'CREATE_COUPON',
      'COUPON',
      coupon.code,
      'none',
      `${coupon.discountType} ${coupon.discountValue}`,
    );
    setCCode('');
    setBanner(`Created coupon ${coupon.code}.`);
    refreshAll();
  }

  async function handleSendQuote(quoteId: string) {
    const res = await createAdminEnterpriseQuote(
      quoteId,
      Number(quoteAmount),
      quoteValid,
      quoteTerms,
      adminEmail,
    );
    setBanner(res.message);
    refreshAll();
  }

  function handleRefund(orderId: string) {
    refundOrderLocally(orderId, undefined, adminEmail);
    setBanner(`Issued refund for order ${orderId}.`);
    refreshAll();
  }

  if (!authorized) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-amber-500/40 bg-amber-950/20 p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-400" />
        <h1 className="mt-3 text-xl font-bold text-white">
          Admin Authorization Required
        </h1>
        <p className="mt-2 text-xs text-slate-300">
          Sign in via the Admin Portal (`admin@gridironpulse.io` /
          `AdminPulse2025!`) to configure packages, promotions, enterprise
          quotes, and refunds.
        </p>
        <Link
          href="/admin/data-center"
          className="mt-5 inline-block rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
        >
          Go to Admin Login
        </Link>
      </div>
    );
  }

  const totalSales = orders
    .filter((o) => o.status === 'succeeded')
    .reduce((sum, o) => sum + o.finalAmount, 0);
  const filteredOrders = orders.filter(
    (o) =>
      !orderSearch.trim() ||
      o.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.userEmail.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.packageName.toLowerCase().includes(orderSearch.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Public Pricing
          </Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-white">
            <ShieldCheck className="h-6 w-6 text-amber-400" />
            Admin: Dynamic Pricing &amp; Payment Management
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Actor: <strong className="text-slate-200">{adminEmail}</strong> ·
            Enforces USD $5–$15,000 limits with full audit logging.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'packages', label: 'Packages' },
              { id: 'promotions', label: 'Promotions' },
              { id: 'quotes', label: 'Enterprise Quotes' },
              { id: 'orders', label: 'Orders & Refunds' },
              { id: 'reports', label: 'Reports & Audit' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-slate-700 bg-slate-950 text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-xs text-emerald-200">
          <span>{banner}</span>
          <button onClick={() => setBanner(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* PACKAGES TAB */}
      {tab === 'packages' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={openNewPkg}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              <Plus className="h-4 w-4" /> Create Package
            </button>
          </div>

          {showPkgForm && (
            <form
              onSubmit={handleSavePkg}
              className="space-y-4 rounded-2xl border border-emerald-500/40 bg-slate-900 p-5 text-xs"
            >
              <h2 className="text-base font-semibold text-white">
                {editingPkgId ? 'Edit Package & Pricing' : 'New Package'}
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Package Name"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  required
                  value={pCode}
                  onChange={(e) => setPCode(e.target.value)}
                  placeholder="Code (e.g. VARSITY_PRO)"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 uppercase text-white"
                />
                <input
                  type="number"
                  value={pOrder}
                  onChange={(e) => setPOrder(e.target.value)}
                  placeholder="Display Order"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  required
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  placeholder="Description"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white sm:col-span-3"
                />
                <input
                  type="number"
                  min={5}
                  max={15000}
                  value={pMonthly}
                  onChange={(e) => setPMonthly(e.target.value)}
                  placeholder="Monthly Price ($5-$15,000)"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  type="number"
                  min={5}
                  max={15000}
                  value={pYearly}
                  onChange={(e) => setPYearly(e.target.value)}
                  placeholder="Yearly Price"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  type="number"
                  value={pOneTime}
                  onChange={(e) => setPOneTime(e.target.value)}
                  placeholder="One-Time Price (optional)"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  type="number"
                  value={pSetup}
                  onChange={(e) => setPSetup(e.target.value)}
                  placeholder="Setup Fee"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  type="number"
                  value={pTrial}
                  onChange={(e) => setPTrial(e.target.value)}
                  placeholder="Trial Days"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  value={pApiLimit}
                  onChange={(e) => setPApiLimit(e.target.value)}
                  placeholder="API Requests Limit"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  value={pDownloads}
                  onChange={(e) => setPDownloads(e.target.value)}
                  placeholder="Download Limit"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  type="number"
                  value={pSeats}
                  onChange={(e) => setPSeats(e.target.value)}
                  placeholder="User Seats"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  value={pHistory}
                  onChange={(e) => setPHistory(e.target.value)}
                  placeholder="Data History"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  value={pSupport}
                  onChange={(e) => setPSupport(e.target.value)}
                  placeholder="Support Tier"
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
                <select
                  value={pVisibility}
                  onChange={(e) =>
                    setPVisibility(e.target.value as PackageVisibility)
                  }
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                >
                  <option value="PUBLIC">PUBLIC</option>
                  <option value="PRIVATE">PRIVATE</option>
                </select>
                <select
                  value={pStatus}
                  onChange={(e) => setPStatus(e.target.value as PackageStatus)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={pFeatured}
                  onChange={(e) => setPFeatured(e.target.checked)}
                />
                Featured Package
              </label>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-slate-950"
                >
                  Save Package
                </button>
                <button
                  type="button"
                  onClick={() => setShowPkgForm(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-950 text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Order / Package</th>
                  <th className="px-3 py-2.5">Pricing (USD)</th>
                  <th className="px-3 py-2.5">Limits</th>
                  <th className="px-3 py-2.5">Visibility / Status</th>
                  <th className="px-3 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-200">
                {packages.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-white">
                        #{p.displayOrder} · {p.name} ({p.code})
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {p.supportTier}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      ${p.monthlyPrice}/mo · ${p.yearlyPrice}/yr
                      {p.oneTimePrice ? ` · $${p.oneTimePrice} 1x` : ''}
                    </td>
                    <td className="px-3 py-2.5 text-slate-400">
                      {p.apiRequestsLimit} · {p.userSeats} seats
                    </td>
                    <td className="px-3 py-2.5">
                      {p.visibility} ·{' '}
                      <span className="font-semibold text-emerald-300">
                        {p.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => openEditPkg(p)}
                          className="rounded border border-slate-700 px-2 py-1 text-[11px] hover:border-emerald-500"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDuplicatePkg(p)}
                          className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-[11px]"
                        >
                          <Copy className="h-3 w-3" /> Duplicate
                        </button>
                        {p.status !== 'ACTIVE' ? (
                          <button
                            onClick={() => handleQuickStatus(p, 'ACTIVE')}
                            className="rounded border border-emerald-500/40 px-2 py-1 text-[11px] text-emerald-300"
                          >
                            Activate
                          </button>
                        ) : (
                          <button
                            onClick={() => handleQuickStatus(p, 'INACTIVE')}
                            className="rounded border border-amber-500/40 px-2 py-1 text-[11px] text-amber-300"
                          >
                            Deactivate
                          </button>
                        )}
                        {p.status !== 'ARCHIVED' && (
                          <button
                            onClick={() => handleQuickStatus(p, 'ARCHIVED')}
                            className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-400"
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PROMOTIONS TAB */}
      {tab === 'promotions' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleCreateCoupon}
            className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-xs"
          >
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Tag className="h-4 w-4 text-emerald-400" /> Create Coupon Code
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={cCode}
                onChange={(e) => setCCode(e.target.value)}
                placeholder="Code (e.g. PLAYOFF25)"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 uppercase text-white"
              />
              <select
                value={cType}
                onChange={(e) =>
                  setCType(e.target.value as 'PERCENTAGE' | 'FIXED')
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed USD ($)</option>
              </select>
              <input
                type="number"
                value={cValue}
                onChange={(e) => setCValue(e.target.value)}
                placeholder="Value"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
              <input
                type="number"
                value={cLimit}
                onChange={(e) => setCLimit(e.target.value)}
                placeholder="Usage Limit"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
              <input
                type="date"
                value={cValid}
                onChange={(e) => setCValid(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-slate-950"
            >
              Create Coupon
            </button>
          </form>

          <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-xs">
            <h2 className="text-base font-semibold text-white">
              Active Coupons ({coupons.length})
            </h2>
            {coupons.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5"
              >
                <div>
                  <span className="font-bold text-emerald-300">{c.code}</span> ·{' '}
                  {c.discountType === 'PERCENTAGE'
                    ? `${c.discountValue}% off`
                    : `$${c.discountValue} off`}
                  <div className="text-[10px] text-slate-400">
                    Used {c.usedCount}/{c.usageLimit} · Valid until{' '}
                    {c.validUntil}
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ENTERPRISE QUOTES TAB */}
      {tab === 'quotes' && (
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-xs">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Building2 className="h-4 w-4 text-amber-400" /> Enterprise Quote
            Requests ({quotes.length})
          </h2>

          <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3 sm:grid-cols-3">
            <input
              type="number"
              min={5000}
              max={15000}
              value={quoteAmount}
              onChange={(e) => setQuoteAmount(e.target.value)}
              placeholder="Negotiated USD ($5,000-$15,000)"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
            />
            <input
              type="date"
              value={quoteValid}
              onChange={(e) => setQuoteValid(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
            />
            <input
              value={quoteTerms}
              onChange={(e) => setQuoteTerms(e.target.value)}
              placeholder="Terms"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
            />
          </div>

          {quotes.length === 0 ? (
            <p className="text-slate-400">
              No enterprise quote requests yet. Customers can submit requests at{' '}
              <Link href="/enterprise" className="text-emerald-400 underline">
                /enterprise
              </Link>
              .
            </p>
          ) : (
            <div className="space-y-3">
              {quotes.map((q) => (
                <div
                  key={q.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="font-semibold text-white">
                      {q.companyName} · {q.contactEmail} ({q.userCount} seats)
                    </div>
                    <div className="text-slate-400">
                      {q.requiredProducts} · {q.apiVolume} · {q.durationMonths}m
                    </div>
                    {q.negotiatedAmount && (
                      <div className="mt-1 text-emerald-300">
                        Quoted: ${q.negotiatedAmount.toLocaleString()} USD (
                        {q.status})
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleSendQuote(q.id)}
                    className="shrink-0 rounded-lg bg-amber-400 px-3 py-2 font-semibold text-slate-950"
                  >
                    Set Quote &amp; Payment Link
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ORDERS & REFUNDS TAB */}
      {tab === 'orders' && (
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <CreditCard className="h-4 w-4 text-sky-400" /> Orders &amp;
              Refunds ({filteredOrders.length})
            </h2>
            <input
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search order ID, email, package..."
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left">
              <thead className="bg-slate-950 text-slate-400">
                <tr>
                  <th className="px-3 py-2">Order ID</th>
                  <th className="px-3 py-2">Customer</th>
                  <th className="px-3 py-2">Package</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-200">
                {filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-3 py-2 font-mono">{o.id}</td>
                    <td className="px-3 py-2">{o.userEmail}</td>
                    <td className="px-3 py-2">
                      {o.packageName} ({o.billingType})
                    </td>
                    <td className="px-3 py-2 font-semibold">
                      ${o.finalAmount.toLocaleString()} {o.currency}
                    </td>
                    <td className="px-3 py-2 capitalize">{o.status}</td>
                    <td className="px-3 py-2">
                      {o.status === 'succeeded' && (
                        <button
                          onClick={() => handleRefund(o.id)}
                          className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-300"
                        >
                          <RotateCcw className="h-3 w-3" /> Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORTS & AUDIT TAB */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Succeeded Sales</div>
              <div className="mt-1 text-2xl font-bold text-emerald-400">
                ${totalSales.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Succeeded Orders</div>
              <div className="mt-1 text-2xl font-bold text-white">
                {orders.filter((o) => o.status === 'succeeded').length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Pending / Failed</div>
              <div className="mt-1 text-2xl font-bold text-amber-300">
                {
                  orders.filter(
                    (o) => o.status === 'pending' || o.status === 'failed',
                  ).length
                }
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Refunded</div>
              <div className="mt-1 text-2xl font-bold text-rose-300">
                {
                  orders.filter(
                    (o) =>
                      o.status === 'refunded' ||
                      o.status === 'partially_refunded',
                  ).length
                }
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-xs">
            <h2 className="text-base font-semibold text-white">
              Pricing &amp; Access Audit Log ({auditLogs.length})
            </h2>
            <div className="mt-3 space-y-2">
              {auditLogs.length === 0 ? (
                <p className="text-slate-400">No audit entries yet.</p>
              ) : (
                auditLogs.slice(0, 20).map((a) => (
                  <div
                    key={a.id}
                    className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2"
                  >
                    <div className="flex justify-between font-semibold text-slate-200">
                      <span>
                        {a.action} ({a.entityType}: {a.entityId})
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {a.adminEmail}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      Before: {a.oldValue} → After: {a.newValue}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
