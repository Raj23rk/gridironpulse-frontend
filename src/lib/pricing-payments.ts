import { API_BASE } from './api';
import { getAuthHeaders, getCurrentUser } from './data-center';

export type PackageStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type PackageVisibility = 'PUBLIC' | 'PRIVATE';
export type BillingInterval = 'MONTHLY' | 'YEARLY' | 'ONE_TIME';
export type PaymentStatus =
  | 'created'
  | 'pending'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'partially_refunded'
  | 'refunded';

export const MIN_PAYMENT_USD = 5;
export const MAX_PAYMENT_USD = 15000;

export interface DynamicPackage {
  id: string;
  code: string;
  name: string;
  description: string;
  status: PackageStatus;
  visibility: PackageVisibility;
  featured: boolean;
  displayOrder: number;
  currency: 'USD';
  monthlyPrice: number;
  yearlyPrice: number;
  oneTimePrice?: number;
  setupFee: number;
  trialDays: number;
  billingTypes: BillingInterval[];
  apiRequestsLimit: string;
  downloadLimit: string;
  userSeats: number;
  dataHistory: string;
  supportTier: string;
  features: string[];
  availableFrom?: string;
  availableUntil?: string;
}

export interface CouponCode {
  id: string;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  validUntil: string;
  usageLimit: number;
  usedCount: number;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface OrderRecord {
  id: string;
  userId: string;
  userEmail: string;
  packageId: string;
  packageName: string;
  billingType: BillingInterval;
  amount: number;
  discountAmount: number;
  finalAmount: number;
  currency: 'USD';
  status: PaymentStatus;
  couponCode?: string;
  quoteId?: string;
  paymentMethod: string;
  country: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  provider: string;
  providerPaymentId: string;
  sessionId: string;
  status: PaymentStatus;
  amount: number;
  currency: 'USD';
  paidAt?: string;
}

export interface InvoiceRecord {
  id: string;
  orderId: string;
  invoiceNumber: string;
  amount: number;
  currency: 'USD';
  status: PaymentStatus;
  issuedAt: string;
}

export interface CustomerSubscription {
  id: string;
  userId: string;
  userEmail: string;
  packageId: string;
  packageCode: string;
  packageName: string;
  billingType: BillingInterval;
  status: 'ACTIVE' | 'CANCELLED' | 'PAST_DUE' | 'TRIALING';
  amount: number;
  currency: 'USD';
  startAt: string;
  renewAt: string;
  endAt?: string;
  cancelAtPeriodEnd: boolean;
}

export interface EnterpriseQuote {
  id: string;
  companyName: string;
  contactEmail: string;
  requiredProducts: string;
  userCount: number;
  apiVolume: string;
  durationMonths: number;
  notes: string;
  status: 'REQUESTED' | 'QUOTED' | 'APPROVED' | 'PAID' | 'EXPIRED';
  negotiatedAmount?: number;
  currency: 'USD';
  validUntil?: string;
  terms?: string;
  paymentLink?: string;
  approvedBy?: string;
  createdAt: string;
}

export interface PricingAuditLog {
  id: string;
  adminEmail: string;
  action: string;
  entityType: 'PACKAGE' | 'COUPON' | 'QUOTE' | 'ORDER' | 'SUBSCRIPTION';
  entityId: string;
  oldValue: string;
  newValue: string;
  createdAt: string;
}

export const SEED_PACKAGES: DynamicPackage[] = [
  {
    id: 'pkg-rookie',
    code: 'ROOKIE',
    name: 'Rookie',
    description:
      'Basic dashboard, limited player/team stats, and sample downloads.',
    status: 'ACTIVE',
    visibility: 'PUBLIC',
    featured: false,
    displayOrder: 1,
    currency: 'USD',
    monthlyPrice: 5,
    yearlyPrice: 49,
    setupFee: 0,
    trialDays: 0,
    billingTypes: ['MONTHLY', 'YEARLY'],
    apiRequestsLimit: '100 req / day',
    downloadLimit: '5 sample files / mo',
    userSeats: 1,
    dataHistory: 'Current season',
    supportTier: 'Community FAQ',
    features: [
      'Basic dashboard & live game slate',
      'Top-20 player & team leaderboards',
      '5 sample CSV/PDF downloads per month',
      '1 seat included',
    ],
  },
  {
    id: 'pkg-varsity',
    code: 'VARSITY',
    name: 'Varsity',
    description:
      'Fantasy tools, weekly reports, and defined download allowance.',
    status: 'ACTIVE',
    visibility: 'PUBLIC',
    featured: false,
    displayOrder: 2,
    currency: 'USD',
    monthlyPrice: 25,
    yearlyPrice: 240,
    oneTimePrice: 35,
    setupFee: 0,
    trialDays: 7,
    billingTypes: ['MONTHLY', 'YEARLY', 'ONE_TIME'],
    apiRequestsLimit: '2,500 req / day',
    downloadLimit: '30 datasets / mo',
    userSeats: 1,
    dataHistory: '3 seasons (2024–2026)',
    supportTier: 'Email Support (48h)',
    features: [
      'Full Fantasy & Dynasty Data Center sheets',
      'EPA, success rate, target share & red-zone splits',
      '30 dataset downloads per month',
      '7-day free trial on monthly/yearly',
    ],
  },
  {
    id: 'pkg-pro-bettor',
    code: 'PRO_BETTOR',
    name: 'Pro Bettor',
    description:
      'Advanced analytics, prop tools, weather splits, and higher usage limits.',
    status: 'ACTIVE',
    visibility: 'PUBLIC',
    featured: true,
    displayOrder: 3,
    currency: 'USD',
    monthlyPrice: 99,
    yearlyPrice: 949,
    oneTimePrice: 129,
    setupFee: 0,
    trialDays: 7,
    billingTypes: ['MONTHLY', 'YEARLY', 'ONE_TIME'],
    apiRequestsLimit: '25,000 req / day',
    downloadLimit: '100 datasets / mo',
    userSeats: 3,
    dataHistory: '10 seasons (2017–2026)',
    supportTier: 'Priority Email (12h)',
    features: [
      'Everything in Varsity + Betting & Prop Analytics',
      'Opponent-adjusted EPA, CPOE, PROE & weather splits',
      'Unlimited CSV/Excel exports & 100 Data Center downloads',
      'Up to 3 team seats',
    ],
  },
  {
    id: 'pkg-syndicate',
    code: 'SYNDICATE',
    name: 'Syndicate & API',
    description:
      'Premium datasets, bulk play-by-play downloads, and expanded API allowance.',
    status: 'ACTIVE',
    visibility: 'PUBLIC',
    featured: false,
    displayOrder: 4,
    currency: 'USD',
    monthlyPrice: 499,
    yearlyPrice: 4990,
    setupFee: 0,
    trialDays: 0,
    billingTypes: ['MONTHLY', 'YEARLY'],
    apiRequestsLimit: '250,000 req / day',
    downloadLimit: 'Unlimited downloads',
    userSeats: 10,
    dataHistory: 'Full Super Bowl Era',
    supportTier: 'Dedicated Slack & Ticket',
    features: [
      'Programmatic REST API & key management',
      'Full Play-by-Play Parquet/JSON bulk dumps',
      'Python, R & SQL starter notebooks',
      'Commercial attribution rights & 10 seats',
    ],
  },
  {
    id: 'pkg-enterprise',
    code: 'ENTERPRISE',
    name: 'Enterprise Custom',
    description:
      'Negotiated data/API access, multiple users, custom SLA, and invoice billing ($5,000–$15,000).',
    status: 'ACTIVE',
    visibility: 'PUBLIC',
    featured: false,
    displayOrder: 5,
    currency: 'USD',
    monthlyPrice: 5000,
    yearlyPrice: 15000,
    setupFee: 0,
    trialDays: 0,
    billingTypes: ['YEARLY', 'ONE_TIME'],
    apiRequestsLimit: 'Custom (1M+ req/day)',
    downloadLimit: 'Unlimited + Custom Feeds',
    userSeats: 50,
    dataHistory: 'Full Archive + Custom ETL',
    supportTier: 'Dedicated Account Engineer',
    features: [
      'Custom contract from $5,000 to $15,000 USD',
      'Multi-seat organization provisioning',
      'Dedicated data feeds & SLA guarantees',
      'Invoice / wire / hosted checkout payment link',
    ],
  },
];

const SEED_COUPONS: CouponCode[] = [
  {
    id: 'cpn-kickoff20',
    code: 'KICKOFF20',
    discountType: 'PERCENTAGE',
    discountValue: 20,
    validUntil: '2027-02-28',
    usageLimit: 500,
    usedCount: 14,
    status: 'ACTIVE',
  },
  {
    id: 'cpn-gridiron10',
    code: 'GRIDIRON10',
    discountType: 'FIXED',
    discountValue: 10,
    validUntil: '2027-02-28',
    usageLimit: 250,
    usedCount: 8,
    status: 'ACTIVE',
  },
];

const KEY_PACKAGES = 'gp_dyn_packages_v1';
const KEY_COUPONS = 'gp_dyn_coupons_v1';
const KEY_ORDERS = 'gp_dyn_orders_v1';
const KEY_PAYMENTS = 'gp_dyn_payments_v1';
const KEY_SUBS = 'gp_dyn_subs_v1';
const KEY_QUOTES = 'gp_dyn_quotes_v1';
const KEY_AUDIT = 'gp_dyn_audit_v1';

function readLS<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, val: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore
  }
}

export function getLocalPackages(): DynamicPackage[] {
  const stored = readLS<DynamicPackage[] | null>(KEY_PACKAGES, null);
  if (stored && stored.length > 0) return stored;
  writeLS(KEY_PACKAGES, SEED_PACKAGES);
  return SEED_PACKAGES;
}

export function saveLocalPackages(pkgs: DynamicPackage[]): void {
  writeLS(KEY_PACKAGES, pkgs);
}

export function getLocalCoupons(): CouponCode[] {
  const stored = readLS<CouponCode[] | null>(KEY_COUPONS, null);
  if (stored && stored.length > 0) return stored;
  writeLS(KEY_COUPONS, SEED_COUPONS);
  return SEED_COUPONS;
}

export function saveLocalCoupons(coupons: CouponCode[]): void {
  writeLS(KEY_COUPONS, coupons);
}

export function getLocalOrders(): OrderRecord[] {
  return readLS<OrderRecord[]>(KEY_ORDERS, []);
}

export function getLocalPayments(): PaymentRecord[] {
  return readLS<PaymentRecord[]>(KEY_PAYMENTS, []);
}

export function getLocalQuotes(): EnterpriseQuote[] {
  return readLS<EnterpriseQuote[]>(KEY_QUOTES, []);
}

export function getPricingAuditLogs(): PricingAuditLog[] {
  return readLS<PricingAuditLog[]>(KEY_AUDIT, []);
}

export function logPricingAudit(
  adminEmail: string,
  action: string,
  entityType: PricingAuditLog['entityType'],
  entityId: string,
  oldValue: string,
  newValue: string,
): void {
  const logs = getPricingAuditLogs();
  const entry: PricingAuditLog = {
    id: `paud-${Date.now()}`,
    adminEmail,
    action,
    entityType,
    entityId,
    oldValue,
    newValue,
    createdAt: new Date().toISOString(),
  };
  writeLS(KEY_AUDIT, [entry, ...logs].slice(0, 150));
}

export function getSupportedPaymentMethods(
  country: string,
  currency: string,
  amount: number,
): Array<{ id: string; label: string; note: string }> {
  const methods: Array<{ id: string; label: string; note: string }> = [
    {
      id: 'card',
      label: 'Credit / Debit Card (Hosted Checkout)',
      note: 'Visa, Mastercard, Amex in USD',
    },
  ];
  if (country === 'US') {
    methods.push({
      id: 'ach',
      label: 'US Bank Transfer (ACH)',
      note: 'Recommended for $500+ USD orders',
    });
  }
  if (country === 'IN') {
    methods.push({
      id: 'intl_card',
      label: 'International Card / Export-Compliant Wire',
      note: `Supports ${currency} cross-border settlement`,
    });
  }
  if (amount >= 1000) {
    methods.push({
      id: 'wire_invoice',
      label: 'Corporate Wire / Payment Link',
      note: 'Subject to merchant high-value limit approval',
    });
  }
  return methods;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizePackage(raw: any): DynamicPackage {
  const seed = SEED_PACKAGES.find(
    (s) => s.code === raw.code || s.id === raw.id || s.id === raw._id,
  );
  const pricesArr: Array<{
    amount: number;
    currency?: string;
    billingType: BillingInterval;
    setupFee?: number;
    trialDays?: number;
    isActive?: boolean;
  }> = Array.isArray(raw.prices) ? raw.prices.filter((p: { isActive?: boolean }) => p.isActive !== false) : [];

  const monthlyObj = pricesArr.find((p) => p.billingType === 'MONTHLY');
  const yearlyObj = pricesArr.find((p) => p.billingType === 'YEARLY');
  const oneTimeObj = pricesArr.find((p) => p.billingType === 'ONE_TIME');

  const billingTypes: BillingInterval[] =
    Array.isArray(raw.billingTypes) && raw.billingTypes.length > 0
      ? raw.billingTypes
      : pricesArr.length > 0
        ? Array.from(new Set(pricesArr.map((p) => p.billingType)))
        : seed?.billingTypes ?? ['MONTHLY'];

  const rawFeatures = Array.isArray(raw.features) ? raw.features : [];
  const isObjFeatures =
    rawFeatures.length > 0 && typeof rawFeatures[0] === 'object';

  const findFeat = (key: string) =>
    isObjFeatures
      ? rawFeatures.find(
          (f: { featureKey?: string }) => f.featureKey === key,
        )?.limitValue
      : undefined;

  const featureStrings: string[] = isObjFeatures
    ? rawFeatures
        .filter((f: { enabled?: boolean }) => f.enabled !== false)
        .map(
          (f: { label?: string; limitValue?: string }) =>
            `${f.label ?? ''}${f.limitValue ? `: ${f.limitValue}` : ''}`,
        )
    : rawFeatures.length > 0
      ? rawFeatures
      : seed?.features ?? [];

  const monthlyPrice =
    raw.monthlyPrice ??
    monthlyObj?.amount ??
    oneTimeObj?.amount ??
    seed?.monthlyPrice ??
    5;
  const yearlyPrice =
    raw.yearlyPrice ??
    yearlyObj?.amount ??
    seed?.yearlyPrice ??
    monthlyPrice * 10;

  return {
    id: raw.id ?? raw._id ?? seed?.id ?? `pkg-${Date.now()}`,
    code: raw.code ?? seed?.code ?? 'CUSTOM',
    name: raw.name ?? seed?.name ?? 'Package',
    description: raw.description ?? seed?.description ?? '',
    status: (raw.status ?? 'ACTIVE') as PackageStatus,
    visibility: (raw.visibility ?? 'PUBLIC') as PackageVisibility,
    featured: Boolean(raw.featured),
    displayOrder: raw.displayOrder ?? seed?.displayOrder ?? 10,
    currency: 'USD',
    monthlyPrice,
    yearlyPrice,
    oneTimePrice: raw.oneTimePrice ?? oneTimeObj?.amount ?? seed?.oneTimePrice,
    setupFee:
      raw.setupFee ?? monthlyObj?.setupFee ?? yearlyObj?.setupFee ?? seed?.setupFee ?? 0,
    trialDays:
      raw.trialDays ?? monthlyObj?.trialDays ?? yearlyObj?.trialDays ?? seed?.trialDays ?? 0,
    billingTypes,
    apiRequestsLimit:
      raw.apiRequestsLimit ?? findFeat('api_requests') ?? seed?.apiRequestsLimit ?? '—',
    downloadLimit:
      raw.downloadLimit ?? findFeat('downloads') ?? seed?.downloadLimit ?? '—',
    userSeats: Number(
      (raw.userSeats ??
        String(findFeat('seats') ?? seed?.userSeats ?? 1).replace(/\D+/g, '')) ||
        1,
    ),
    dataHistory: raw.dataHistory ?? seed?.dataHistory ?? 'Current season',
    supportTier: raw.supportTier ?? seed?.supportTier ?? 'Email Support',
    features: featureStrings,
  };
}

export async function fetchPublicPackages(): Promise<{
  packages: DynamicPackage[];
  source: 'live' | 'catalog';
}> {
  try {
    const res = await fetch(`${API_BASE}/pricing/packages`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = (await res.json()) as unknown[];
      return { packages: data.map(normalizePackage), source: 'live' };
    }
  } catch {
    // fallback
  }
  const visible = getLocalPackages()
    .filter((p) => p.status === 'ACTIVE' && p.visibility === 'PUBLIC')
    .sort((a, b) => a.displayOrder - b.displayOrder);
  return { packages: visible, source: 'catalog' };
}

export async function fetchPackageById(
  id: string,
): Promise<DynamicPackage | null> {
  try {
    const res = await fetch(`${API_BASE}/pricing/packages/${id}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      return normalizePackage(await res.json());
    }
  } catch {
    // fallback
  }
  return (
    getLocalPackages().find((p) => p.id === id || p.code === id) ?? null
  );
}

export function formatUsd(amount: number): string {
  const rounded = Number(amount.toFixed(2));
  const hasCents = Math.abs(rounded % 1) > 0.0001;
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

export function calculateServerSideOrderPrice(
  pkg: DynamicPackage | null,
  billingType: BillingInterval,
  couponCode?: string,
  quoteAmount?: number,
  customAmount?: number,
): {
  ok: boolean;
  baseAmount: number;
  discountAmount: number;
  finalAmount: number;
  error?: string;
} {
  let baseAmount =
    customAmount !== undefined
      ? Number(Number(customAmount).toFixed(2))
      : quoteAmount !== undefined
        ? Number(Number(quoteAmount).toFixed(2))
        : pkg
          ? billingType === 'YEARLY'
            ? pkg.yearlyPrice
            : billingType === 'ONE_TIME'
              ? pkg.oneTimePrice ?? pkg.monthlyPrice
              : pkg.monthlyPrice
          : 0;

  if (
    pkg &&
    pkg.setupFee > 0 &&
    quoteAmount === undefined &&
    customAmount === undefined
  ) {
    baseAmount = Number((baseAmount + pkg.setupFee).toFixed(2));
  }

  let discountAmount = 0;
  if (couponCode && couponCode.trim()) {
    const cpn = getLocalCoupons().find(
      (c) =>
        c.code.toUpperCase() === couponCode.trim().toUpperCase() &&
        c.status === 'ACTIVE' &&
        c.usedCount < c.usageLimit,
    );
    if (!cpn) {
      return {
        ok: false,
        baseAmount,
        discountAmount: 0,
        finalAmount: baseAmount,
        error: 'Invalid, expired, or exhausted coupon code.',
      };
    }
    discountAmount =
      cpn.discountType === 'PERCENTAGE'
        ? Number(((baseAmount * cpn.discountValue) / 100).toFixed(2))
        : Number(cpn.discountValue.toFixed(2));
  }

  const finalAmount = Number(Math.max(0, baseAmount - discountAmount).toFixed(2));
  if (
    Number.isNaN(finalAmount) ||
    finalAmount < MIN_PAYMENT_USD ||
    finalAmount > MAX_PAYMENT_USD
  ) {
    return {
      ok: false,
      baseAmount,
      discountAmount,
      finalAmount,
      error: `Payable amount ($${Number.isNaN(finalAmount) ? '0' : formatUsd(finalAmount)}) must be between $${MIN_PAYMENT_USD} and $${MAX_PAYMENT_USD.toLocaleString()} USD.`,
    };
  }
  return { ok: true, baseAmount, discountAmount, finalAmount };
}

export async function createOrderAndCheckout(params: {
  packageId?: string;
  packageCode?: string;
  customAmount?: number;
  customLabel?: string;
  billingType: BillingInterval;
  couponCode?: string;
  quoteId?: string;
  paymentMethod: string;
  paymentToken?: string;
  country: string;
  email: string;
  simulateOutcome?: 'succeeded' | 'pending' | 'failed' | 'cancelled';
}): Promise<{
  ok: boolean;
  order?: OrderRecord;
  payment?: PaymentRecord;
  message: string;
}> {
  const user = getCurrentUser();
  try {
    const orderRes = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(params),
    });
    if (orderRes.ok) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rawOrder = (await orderRes.json()) as any;
      const order: OrderRecord = {
        id: rawOrder.id ?? rawOrder._id,
        userId: rawOrder.userId ?? user?.id ?? '',
        userEmail: rawOrder.userEmail ?? params.email,
        packageId: rawOrder.packageId ?? params.packageId ?? 'custom',
        packageName:
          rawOrder.customLabel ||
          rawOrder.packageName ||
          rawOrder.packageCode ||
          params.customLabel ||
          params.packageId ||
          'Custom Amount',
        billingType: rawOrder.billingType ?? params.billingType,
        amount: rawOrder.amount ?? rawOrder.subtotal ?? 0,
        discountAmount: rawOrder.discountAmount ?? 0,
        finalAmount:
          rawOrder.finalAmount ?? rawOrder.totalAmount ?? rawOrder.amount ?? 0,
        currency: rawOrder.currency ?? 'USD',
        status: rawOrder.status ?? 'created',
        couponCode: rawOrder.couponCode || undefined,
        quoteId: rawOrder.quoteId,
        paymentMethod: params.paymentMethod,
        country: params.country,
        createdAt: rawOrder.createdAt ?? new Date().toISOString(),
      };
      const chkRes = await fetch(`${API_BASE}/payments/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          orderId: order.id,
          paymentMethod: params.paymentMethod,
          country: params.country,
          simulateOutcome: params.simulateOutcome,
        }),
      });
      if (chkRes.ok) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rawPay = (await chkRes.json()) as any;
        const payment: PaymentRecord = {
          id: rawPay.id ?? rawPay.paymentId ?? rawPay._id,
          orderId: rawPay.orderId ?? order.id,
          provider: rawPay.provider ?? 'hosted_checkout',
          providerPaymentId:
            rawPay.providerPaymentId ?? rawPay.sessionId ?? rawPay.paymentId,
          sessionId: rawPay.sessionId ?? '',
          status: rawPay.status ?? 'pending',
          amount: rawPay.amount ?? order.finalAmount,
          currency: rawPay.currency ?? 'USD',
          paidAt: rawPay.paidAt,
        };
        return {
          ok: true,
          order,
          payment,
          message: 'Checkout session created.',
        };
      }
      const chkErr = await chkRes.text();
      return { ok: false, message: chkErr || `Checkout failed (${chkRes.status})` };
    } else if (orderRes.status !== 404) {
      const rawErr = await orderRes.text();
      let friendly = rawErr;
      try {
        const parsed = JSON.parse(rawErr) as { message?: string };
        if (parsed.message) friendly = parsed.message;
      } catch {
        // keep raw text
      }
      if (orderRes.status === 401) {
        return {
          ok: false,
          message:
            'Your session is missing or expired. Please sign in again at the API Portal (/developers) before checkout.',
        };
      }
      return { ok: false, message: friendly };
    }
  } catch {
    // fallback
  }

  const isCustom = params.customAmount !== undefined;
  const pkg = !isCustom
    ? getLocalPackages().find(
        (p) =>
          p.id === params.packageId ||
          (params.packageCode && p.code === params.packageCode),
      ) ?? null
    : null;
  if (!isCustom && !pkg) return { ok: false, message: 'Package not found.' };

  const quote = params.quoteId
    ? getLocalQuotes().find((q) => q.id === params.quoteId)
    : undefined;

  const calc = calculateServerSideOrderPrice(
    pkg,
    params.billingType,
    params.couponCode,
    quote?.negotiatedAmount,
    params.customAmount,
  );
  if (!calc.ok) {
    return { ok: false, message: calc.error || 'Invalid order amount.' };
  }

  const outcome = params.simulateOutcome || 'succeeded';
  const order: OrderRecord = {
    id: `ord-${Date.now()}`,
    userId: user?.id || 'guest',
    userEmail: params.email || user?.email || 'customer@gridironpulse.io',
    packageId: pkg?.id ?? 'custom',
    packageName: quote
      ? `Enterprise Quote (${quote.companyName})`
      : isCustom
        ? params.customLabel?.trim() || 'Custom Parameterized Plan'
        : pkg!.name,
    billingType: params.billingType,
    amount: calc.baseAmount,
    discountAmount: calc.discountAmount,
    finalAmount: calc.finalAmount,
    currency: 'USD',
    status: outcome,
    couponCode: params.couponCode?.trim().toUpperCase() || undefined,
    quoteId: params.quoteId,
    paymentMethod: params.paymentMethod,
    country: params.country,
    createdAt: new Date().toISOString(),
  };

  const payment: PaymentRecord = {
    id: `pay-${Date.now()}`,
    orderId: order.id,
    provider: 'hosted_checkout',
    providerPaymentId: `pi_${Math.random().toString(36).slice(2, 10)}`,
    sessionId: `cs_${Math.random().toString(36).slice(2, 10)}`,
    status: outcome,
    amount: calc.finalAmount,
    currency: 'USD',
    paidAt: outcome === 'succeeded' ? new Date().toISOString() : undefined,
  };

  writeLS(KEY_ORDERS, [order, ...getLocalOrders()]);
  writeLS(KEY_PAYMENTS, [payment, ...getLocalPayments()]);

  if (outcome === 'succeeded') {
    if (order.couponCode) {
      const updatedCoupons = getLocalCoupons().map((c) =>
        c.code === order.couponCode ? { ...c, usedCount: c.usedCount + 1 } : c,
      );
      saveLocalCoupons(updatedCoupons);
    }
    if (quote) {
      const updatedQuotes = getLocalQuotes().map((q) =>
        q.id === quote.id ? { ...q, status: 'PAID' as const } : q,
      );
      writeLS(KEY_QUOTES, updatedQuotes);
    }
    const renewAt = new Date();
    if (params.billingType === 'YEARLY') {
      renewAt.setFullYear(renewAt.getFullYear() + 1);
    } else {
      renewAt.setMonth(renewAt.getMonth() + 1);
    }
    const sub: CustomerSubscription = {
      id: `sub-${Date.now()}`,
      userId: order.userId,
      userEmail: order.userEmail,
      packageId: pkg?.id ?? 'custom',
      packageCode: pkg?.code ?? 'CUSTOM',
      packageName: order.packageName,
      billingType: params.billingType,
      status: 'ACTIVE',
      amount: calc.finalAmount,
      currency: 'USD',
      startAt: new Date().toISOString(),
      renewAt: renewAt.toISOString(),
      cancelAtPeriodEnd: false,
    };
    const subs = readLS<CustomerSubscription[]>(KEY_SUBS, []).filter(
      (s) => s.userEmail !== order.userEmail,
    );
    writeLS(KEY_SUBS, [sub, ...subs]);
  }

  return {
    ok: true,
    order,
    payment,
    message:
      outcome === 'succeeded'
        ? 'Payment verified and subscription activated.'
        : `Payment status: ${outcome}.`,
  };
}

export async function fetchVerifiedPaymentStatus(
  paymentId: string,
): Promise<PaymentRecord | null> {
  try {
    const res = await fetch(`${API_BASE}/payments/${paymentId}/status`, {
      cache: 'no-store',
      headers: getAuthHeaders(),
    });
    if (res.ok) return (await res.json()) as PaymentRecord;
  } catch {
    // fallback
  }
  return getLocalPayments().find((p) => p.id === paymentId) ?? null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeOrder(raw: any): OrderRecord {
  const pkgMatch = SEED_PACKAGES.find(
    (p) => p.code === raw.packageCode || p.id === raw.packageId,
  );
  return {
    id: raw.id ?? raw._id ?? raw.orderNumber ?? `ord-${Date.now()}`,
    userId: raw.userId ?? '',
    userEmail: raw.userEmail ?? '',
    packageId: raw.packageId ?? pkgMatch?.id ?? '',
    packageName:
      raw.packageName ?? pkgMatch?.name ?? raw.packageCode ?? 'Package',
    billingType: (raw.billingType ?? 'MONTHLY') as BillingInterval,
    amount: raw.amount ?? raw.subtotal ?? 0,
    discountAmount: raw.discountAmount ?? 0,
    finalAmount:
      raw.finalAmount ?? raw.totalAmount ?? raw.amount ?? raw.subtotal ?? 0,
    currency: raw.currency ?? 'USD',
    status: (raw.status ?? 'pending') as PaymentStatus,
    couponCode: raw.couponCode || undefined,
    quoteId: raw.quoteId,
    paymentMethod: raw.paymentMethod ?? 'hosted_checkout',
    country: raw.country ?? 'US',
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export async function fetchCustomerSubscription(): Promise<{
  subscription: CustomerSubscription | null;
  orders: OrderRecord[];
  invoices: InvoiceRecord[];
}> {
  const user = getCurrentUser();
  try {
    const res = await fetch(`${API_BASE}/account/subscription`, {
      cache: 'no-store',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = (await res.json()) as any;
      return {
        subscription: data.subscription ?? null,
        orders: Array.isArray(data.orders)
          ? data.orders.map(normalizeOrder)
          : [],
        invoices: Array.isArray(data.invoices) ? data.invoices : [],
      };
    }
  } catch {
    // fallback
  }

  const email = user?.email;
  const subs = readLS<CustomerSubscription[]>(KEY_SUBS, []);
  const subscription =
    subs.find((s) => !email || s.userEmail === email) ?? subs[0] ?? null;
  const orders = getLocalOrders().filter(
    (o) => !email || o.userEmail === email,
  );
  const invoices: InvoiceRecord[] = orders
    .filter((o) => o.status === 'succeeded' || o.status === 'refunded')
    .map((o, idx) => ({
      id: `inv-${o.id}`,
      orderId: o.id,
      invoiceNumber: `GP-2026-${String(1000 + idx)}`,
      amount: o.finalAmount,
      currency: 'USD',
      status: o.status,
      issuedAt: o.createdAt,
    }));

  return { subscription, orders, invoices };
}

export async function cancelCustomerSubscription(): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    const res = await fetch(`${API_BASE}/subscriptions/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    });
    if (res.ok) {
      return {
        ok: true,
        message: 'Subscription scheduled for cancellation at period end.',
      };
    }
  } catch {
    // fallback
  }

  const user = getCurrentUser();
  const subs = readLS<CustomerSubscription[]>(KEY_SUBS, []);
  const updated = subs.map((s) =>
    !user || s.userEmail === user.email
      ? { ...s, cancelAtPeriodEnd: true, status: 'CANCELLED' as const }
      : s,
  );
  writeLS(KEY_SUBS, updated);
  return {
    ok: true,
    message:
      'Subscription cancelled according to published policy. Access remains until the current billing period ends.',
  };
}

export async function submitEnterpriseQuoteRequest(payload: {
  companyName: string;
  contactEmail: string;
  requiredProducts: string;
  userCount: number;
  apiVolume: string;
  durationMonths: number;
  notes: string;
}): Promise<{ ok: boolean; quote: EnterpriseQuote; message: string }> {
  try {
    const res = await fetch(`${API_BASE}/enterprise/quote-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const quote = (await res.json()) as EnterpriseQuote;
      return { ok: true, quote, message: 'Enterprise request submitted.' };
    }
  } catch {
    // fallback
  }
  const quote: EnterpriseQuote = {
    id: `qt-${Date.now()}`,
    ...payload,
    status: 'REQUESTED',
    currency: 'USD',
    createdAt: new Date().toISOString(),
  };
  writeLS(KEY_QUOTES, [quote, ...getLocalQuotes()]);
  return {
    ok: true,
    quote,
    message: 'Enterprise request submitted for admin review.',
  };
}

export async function saveAdminPackage(
  pkg: DynamicPackage,
  isNew: boolean,
  adminEmail: string,
): Promise<{ ok: boolean; message: string }> {
  if (
    pkg.monthlyPrice < MIN_PAYMENT_USD ||
    pkg.monthlyPrice > MAX_PAYMENT_USD
  ) {
    return {
      ok: false,
      message: `Price must be within $${MIN_PAYMENT_USD}–$${MAX_PAYMENT_USD.toLocaleString()} USD.`,
    };
  }
  try {
    const url = isNew
      ? `${API_BASE}/admin/packages`
      : `${API_BASE}/admin/packages/${pkg.id}`;
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(pkg),
    });
    if (res.ok) {
      return { ok: true, message: 'Package saved.' };
    }
  } catch {
    // fallback
  }

  const current = getLocalPackages();
  const prev = current.find((p) => p.id === pkg.id);
  const next = isNew
    ? [pkg, ...current]
    : current.map((p) => (p.id === pkg.id ? pkg : p));
  saveLocalPackages(next);
  logPricingAudit(
    adminEmail,
    isNew ? 'CREATE_PACKAGE' : 'UPDATE_PACKAGE',
    'PACKAGE',
    pkg.id,
    prev ? `$${prev.monthlyPrice}/mo (${prev.status})` : 'none',
    `$${pkg.monthlyPrice}/mo (${pkg.status})`,
  );
  return { ok: true, message: `Saved package "${pkg.name}".` };
}

export async function createAdminEnterpriseQuote(
  quoteId: string,
  negotiatedAmount: number,
  validUntil: string,
  terms: string,
  adminEmail: string,
): Promise<{ ok: boolean; message: string }> {
  if (negotiatedAmount < 5000 || negotiatedAmount > MAX_PAYMENT_USD) {
    return {
      ok: false,
      message: 'Enterprise quote amount must be between $5,000 and $15,000 USD.',
    };
  }
  try {
    await fetch(`${API_BASE}/admin/enterprise-quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ quoteId, negotiatedAmount, validUntil, terms }),
    });
    await fetch(`${API_BASE}/admin/enterprise-quotes/${quoteId}/payment-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    });
  } catch {
    // fallback
  }

  const paymentLink = `/checkout?packageId=pkg-enterprise&billing=YEARLY&quoteId=${quoteId}`;
  const updated = getLocalQuotes().map((q) =>
    q.id === quoteId
      ? {
          ...q,
          status: 'QUOTED' as const,
          negotiatedAmount,
          validUntil,
          terms,
          paymentLink,
          approvedBy: adminEmail,
        }
      : q,
  );
  writeLS(KEY_QUOTES, updated);
  logPricingAudit(
    adminEmail,
    'CREATE_QUOTE_AND_LINK',
    'QUOTE',
    quoteId,
    'REQUESTED',
    `QUOTED $${negotiatedAmount}`,
  );
  return {
    ok: true,
    message: `Quotation ($${negotiatedAmount.toLocaleString()}) & payment link generated.`,
  };
}

export function refundOrderLocally(
  orderId: string,
  partialAmount: number | undefined,
  adminEmail: string,
): void {
  const orders = getLocalOrders().map((o) =>
    o.id === orderId
      ? {
          ...o,
          status: (partialAmount && partialAmount < o.finalAmount
            ? 'partially_refunded'
            : 'refunded') as PaymentStatus,
        }
      : o,
  );
  writeLS(KEY_ORDERS, orders);
  logPricingAudit(
    adminEmail,
    'REFUND_ORDER',
    'ORDER',
    orderId,
    'succeeded',
    partialAmount ? `partially_refunded ($${partialAmount})` : 'refunded',
  );
}
