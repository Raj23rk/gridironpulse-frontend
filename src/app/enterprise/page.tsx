'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, Send } from 'lucide-react';
import {
  EnterpriseQuote,
  getLocalQuotes,
  submitEnterpriseQuoteRequest,
} from '@/lib/pricing-payments';

export default function EnterprisePage() {
  const [companyName, setCompanyName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [requiredProducts, setRequiredProducts] = useState(
    'Full Play-by-Play Parquet + REST API + Betting & Prop Datasets',
  );
  const [userCount, setUserCount] = useState('15');
  const [apiVolume, setApiVolume] = useState('500,000 requests/day');
  const [durationMonths, setDurationMonths] = useState('12');
  const [notes, setNotes] = useState('');
  const [quotes, setQuotes] = useState<EnterpriseQuote[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    setQuotes(getLocalQuotes());
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await submitEnterpriseQuoteRequest({
      companyName: companyName.trim(),
      contactEmail: contactEmail.trim(),
      requiredProducts: requiredProducts.trim(),
      userCount: Number(userCount) || 5,
      apiVolume: apiVolume.trim(),
      durationMonths: Number(durationMonths) || 12,
      notes: notes.trim(),
    });
    setMsg(res.message);
    setQuotes(getLocalQuotes());
    setCompanyName('');
    setNotes('');
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <Link
          href="/pricing"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Pricing
        </Link>
        <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-white">
          <Building2 className="h-6 w-6 text-amber-400" />
          Enterprise Custom Quote Request ($5,000–$15,000)
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Submit your organization&apos;s user seats, API volume, data products,
          and contract duration. Approved quotations receive a dedicated
          checkout payment link.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-xs text-emerald-200">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-xs"
        >
          <h2 className="text-base font-semibold text-white">
            1. Submit Custom Requirements
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Company / Media Outlet Name"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              required
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="Work Email"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              type="number"
              min={1}
              value={userCount}
              onChange={(e) => setUserCount(e.target.value)}
              placeholder="Required Users / Seats"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              value={apiVolume}
              onChange={(e) => setApiVolume(e.target.value)}
              placeholder="API Volume"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              type="number"
              min={1}
              value={durationMonths}
              onChange={(e) => setDurationMonths(e.target.value)}
              placeholder="Contract Duration (Months)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              required
              value={requiredProducts}
              onChange={(e) => setRequiredProducts(e.target.value)}
              placeholder="Required Data Products"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white sm:col-span-2"
            />
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Custom SLA, commercial redistribution rights, or billing notes..."
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white sm:col-span-2"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Send className="h-3.5 w-3.5" /> Submit Quote Request
          </button>
        </form>

        <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h2 className="text-base font-semibold text-white">
            2. Your Quotations &amp; Payment Links ({quotes.length})
          </h2>
          {quotes.length === 0 ? (
            <p className="text-xs text-slate-400">
              No enterprise requests submitted yet. Once an admin reviews and
              quotes your request, your approval &amp; payment link will appear
              here.
            </p>
          ) : (
            <div className="space-y-3">
              {quotes.map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">
                      {q.companyName} ({q.userCount} seats)
                    </span>
                    <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {q.status}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-400">{q.requiredProducts}</p>
                  {q.negotiatedAmount && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2">
                      <div>
                        <span className="font-bold text-emerald-400">
                          ${q.negotiatedAmount.toLocaleString()} {q.currency}
                        </span>
                        {q.terms && (
                          <span className="ml-2 text-[11px] text-slate-400">
                            {q.terms}
                          </span>
                        )}
                      </div>
                      {q.paymentLink && q.status !== 'PAID' && (
                        <Link
                          href={q.paymentLink}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp;
                          Pay
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
