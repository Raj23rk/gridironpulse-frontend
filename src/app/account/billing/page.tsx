'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  FileText,
  XCircle,
} from 'lucide-react';
import PageLoader from '@/components/PageLoader';
import {
  cancelCustomerSubscription,
  CustomerSubscription,
  DynamicPackage,
  fetchCustomerSubscription,
  fetchPublicPackages,
  InvoiceRecord,
  OrderRecord,
} from '@/lib/pricing-payments';

export default function CustomerBillingPage() {
  const [subscription, setSubscription] =
    useState<CustomerSubscription | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [packages, setPackages] = useState<DynamicPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [subRes, pkgRes] = await Promise.all([
        fetchCustomerSubscription(),
        fetchPublicPackages(),
      ]);
      setSubscription(subRes.subscription);
      setOrders(subRes.orders);
      setInvoices(subRes.invoices);
      setPackages(pkgRes.packages);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCancel() {
    const res = await cancelCustomerSubscription();
    setMsg(res.message);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Pricing
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-white">
            Customer Billing &amp; Subscription
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            View your active plan, renewal date, upgrade/downgrade options,
            invoices, and payment history.
          </p>
        </div>

        <Link
          href="/pricing"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
        >
          Browse Packages <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-xs text-emerald-200">
          {msg}
        </div>
      )}

      {loading ? (
        <PageLoader label="Loading subscription & invoices..." rows={3} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Current Plan */}
          <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <CreditCard className="h-4 w-4 text-emerald-400" /> Current Plan
            </h2>

            {subscription ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-white">
                      {subscription.packageName}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        subscription.status === 'ACTIVE'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {subscription.status}
                    </span>
                  </div>
                  <div className="mt-2 text-slate-400">
                    ${subscription.amount.toLocaleString()} {subscription.currency} ·{' '}
                    {subscription.billingType}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Next renewal:{' '}
                    {new Date(subscription.renewAt).toLocaleDateString()}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-slate-300">
                    Upgrade / Downgrade Plan
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {packages
                      .filter(
                        (p) =>
                          p.code !== 'ENTERPRISE' &&
                          p.id !== subscription.packageId,
                      )
                      .map((p) => (
                        <Link
                          key={p.id}
                          href={`/checkout?packageId=${p.id}&billing=${subscription.billingType}`}
                          className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-emerald-500"
                        >
                          Switch to {p.name} (${p.monthlyPrice}/mo)
                        </Link>
                      ))}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Plan changes apply immediately with prorated credit for
                    remaining billing days.
                  </p>
                </div>

                {subscription.status === 'ACTIVE' && (
                  <button
                    onClick={handleCancel}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                  >
                    <XCircle className="h-4 w-4" /> Cancel Subscription
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs text-slate-400">
                No active paid subscription found. Choose a package on the
                Pricing page to get started.
              </div>
            )}
          </section>

          {/* Invoices & Payment History */}
          <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-2">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <FileText className="h-4 w-4 text-sky-400" /> Invoices &amp;
              Payment History ({orders.length})
            </h2>

            {orders.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-8 text-center text-xs text-slate-400">
                No orders or invoices recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400">
                    <tr>
                      <th className="px-3 py-2.5">Order / Invoice</th>
                      <th className="px-3 py-2.5">Package</th>
                      <th className="px-3 py-2.5">Amount</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-slate-200">
                    {orders.map((ord) => {
                      const inv = invoices.find((i) => i.orderId === ord.id);
                      return (
                        <tr key={ord.id}>
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-white">
                              {inv ? inv.invoiceNumber : ord.id}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {ord.paymentMethod}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            {ord.packageName} ({ord.billingType})
                          </td>
                          <td className="px-3 py-2.5 font-semibold">
                            ${(ord.finalAmount ?? 0).toLocaleString()}{' '}
                            {ord.currency}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                                ord.status === 'succeeded'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : ord.status === 'pending'
                                    ? 'bg-amber-500/15 text-amber-300'
                                    : 'bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {ord.status === 'succeeded' && (
                                <CheckCircle2 className="h-3 w-3" />
                              )}
                              {ord.status}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-slate-400">
                            {new Date(ord.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
