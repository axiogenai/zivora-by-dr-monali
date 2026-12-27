import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  Loader2,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatInr } from '../lib/razorpay';

interface AdminPayment {
  id: string;
  order_id?: string | null;
  status: string;
  amount: number;
  currency: string;
  method: string;
  captured: boolean;
  email: string | null;
  contact: string | null;
  error_description: string | null;
  created_at: number;
}

interface AdminOrder {
  id: string;
  status: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string | null;
  notes: Record<string, string>;
  attempts: number;
  created_at: number;
  verified_by_signature: boolean;
  verified_by_webhook: boolean;
  payments: AdminPayment[];
}

interface AdminDashboardPayload {
  mode: 'test' | 'live';
  fetched_at: string;
  summary: {
    total_revenue_paise: number;
    total_orders: number;
    paid_orders: number;
    pending_orders: number;
    captured_payments: number;
    failed_payments: number;
  };
  orders: AdminOrder[];
  payments: AdminPayment[];
}

interface AdminDashboardProps {
  onBackToStore: () => void;
}

function formatIst(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusPillClasses(status: string): string {
  switch (status) {
    case 'paid':
    case 'captured':
      return 'border-[#5E9370]/40 bg-[#DCEBDD] text-[#1B432C]';
    case 'authorized':
    case 'attempted':
      return 'border-[#A68B5B]/45 bg-[#EFE6D2] text-[#5C4520]';
    case 'failed':
      return 'border-[#A65353]/40 bg-[#F4E4E4] text-[#6B2323]';
    default:
      return 'border-[#CFC5B4] bg-[#EFEBE3] text-[#4F463C]';
  }
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBackToStore,
}) => {
  const [data, setData] = useState<AdminDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'orders' | 'payments'>('orders');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin-orders');
      const json = (await res.json()) as AdminDashboardPayload & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || `Failed to load data (HTTP ${res.status}).`);
      }
      setData(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to fetch Razorpay orders.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      const inOrder =
        o.id.toLowerCase().includes(q) ||
        (o.receipt || '').toLowerCase().includes(q) ||
        (o.notes?.items || '').toLowerCase().includes(q);
      const inPay = o.payments.some(
        (p) =>
          p.id.toLowerCase().includes(q) ||
          (p.email || '').toLowerCase().includes(q) ||
          (p.contact || '').toLowerCase().includes(q)
      );
      return inOrder || inPay;
    });
  }, [data, query, statusFilter]);

  const filteredPayments = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.payments.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        (p.order_id || '').toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q) ||
        (p.contact || '').toLowerCase().includes(q) ||
        (p.method || '').toLowerCase().includes(q)
      );
    });
  }, [data, query, statusFilter]);

  return (
    <div className="min-h-screen w-full bg-[#FAF6F0] text-[#2D2620]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E4DAC9] bg-[#FAF6F0]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D8CEBC] transition-colors hover:bg-[#EFE7DA]"
              aria-label="Back to store"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-xl uppercase leading-none md:text-2xl">
                  Dr Monalis Admin
                </h1>
                <span className="rounded-full border border-[#C9BC9F] bg-[#EFE8DA] px-2 py-0.5 font-body text-[10px] font-bold uppercase tracking-[0.1em] text-[#5C4A2A]">
                  {data?.mode === 'live' ? 'Live' : 'Test Mode'}
                </span>
              </div>
              <p className="mt-0.5 font-body text-xs text-[#6B5F52]">
                Live Razorpay orders, payments, and webhook status
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {data?.fetched_at && (
              <span className="hidden font-body text-xs text-[#7C6F62] sm:inline">
                Updated{' '}
                {new Date(data.fetched_at).toLocaleTimeString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            )}
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2D2620] px-4 py-2 font-body text-xs font-semibold text-[#FAF6F0] transition-colors hover:bg-[#433930] disabled:opacity-65"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-5 py-6 md:px-8 md:py-8">
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 border border-[#A65353]/40 bg-[#F4E4E4] p-4 font-body text-sm text-[#6B2323]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="border border-[#E2D8C8] bg-[#F5E6D3] p-4 md:p-5">
            <div className="flex items-center justify-between text-[#5A2F12]">
              <span className="font-body text-xs font-semibold uppercase tracking-[0.1em]">
                Revenue
              </span>
              <IndianRupee className="h-4 w-4" />
            </div>
            <p className="font-display mt-3 text-2xl text-[#5A2F12] md:text-3xl">
              {data ? formatInr(data.summary.total_revenue_paise) : '—'}
            </p>
            <p className="mt-1 font-body text-xs text-[#5A2F12]/75">
              From paid Razorpay orders
            </p>
          </div>

          <div className="border border-[#E2D8C8] bg-[#DCEBDD] p-4 md:p-5">
            <div className="flex items-center justify-between text-[#1B432C]">
              <span className="font-body text-xs font-semibold uppercase tracking-[0.1em]">
                Paid Orders
              </span>
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <p className="font-display mt-3 text-2xl text-[#1B432C] md:text-3xl">
              {data ? data.summary.paid_orders : '—'}
            </p>
            <p className="mt-1 font-body text-xs text-[#1B432C]/75">
              of {data ? data.summary.total_orders : 0} total orders
            </p>
          </div>

          <div className="border border-[#E2D8C8] bg-[#ECE6DA] p-4 md:p-5">
            <div className="flex items-center justify-between text-[#3B3529]">
              <span className="font-body text-xs font-semibold uppercase tracking-[0.1em]">
                Pending
              </span>
              <Clock className="h-4 w-4" />
            </div>
            <p className="font-display mt-3 text-2xl text-[#3B3529] md:text-3xl">
              {data ? data.summary.pending_orders : '—'}
            </p>
            <p className="mt-1 font-body text-xs text-[#3B3529]/75">
              Created / awaiting payment
            </p>
          </div>

          <div className="border border-[#E2D8C8] bg-white p-4 md:p-5">
            <div className="flex items-center justify-between text-[#2D2620]">
              <span className="font-body text-xs font-semibold uppercase tracking-[0.1em]">
                Payments
              </span>
              <CreditCard className="h-4 w-4" />
            </div>
            <p className="font-display mt-3 text-2xl text-[#2D2620] md:text-3xl">
              {data ? data.summary.captured_payments : '—'}
            </p>
            <p className="mt-1 font-body text-xs text-[#6B5F52]">
              Captured · {data ? data.summary.failed_payments : 0} failed
            </p>
          </div>
        </section>

        {/* Controls Bar */}
        <section className="mt-6 flex flex-col gap-3 border border-[#E2D8C8] bg-white p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('orders');
                setStatusFilter('all');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-body text-xs font-semibold transition-colors ${
                activeTab === 'orders'
                  ? 'bg-[#2D2620] text-[#FAF6F0]'
                  : 'border border-[#DDD3C3] text-[#4F463C] hover:bg-[#F5EFE6]'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Orders ({data?.orders.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('payments');
                setStatusFilter('all');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-body text-xs font-semibold transition-colors ${
                activeTab === 'payments'
                  ? 'bg-[#2D2620] text-[#FAF6F0]'
                  : 'border border-[#DDD3C3] text-[#4F463C] hover:bg-[#F5EFE6]'
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Payments ({data?.payments.length ?? 0})
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C7F70]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ID, email, phone..."
                className="w-full rounded-full border border-[#D8CEBC] bg-[#FAF6F0] py-2 pl-8 pr-4 font-body text-xs text-[#2D2620] outline-none placeholder:text-[#96897B] focus:border-[#2D2620] sm:w-56"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(activeTab === 'orders'
                ? ['all', 'paid', 'created', 'attempted']
                : ['all', 'captured', 'authorized', 'failed']
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3 py-1.5 font-body text-[11px] font-semibold capitalize transition-colors ${
                    statusFilter === st
                      ? 'border border-[#2D2620] bg-[#2D2620]/10 text-[#2D2620]'
                      : 'border border-[#E2D8C8] text-[#6B5F52] hover:bg-[#F5EFE6]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Table Content (Desktop >= md) + Stacked Cards (Mobile < md) */}
        <section className="mt-4 border border-[#E2D8C8] bg-white">
          {loading && !data ? (
            <div className="flex items-center justify-center gap-2 py-20 font-body text-sm text-[#6B5F52]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading live orders from Razorpay...
            </div>
          ) : activeTab === 'orders' ? (
            <>
              {/* Mobile Order Cards */}
              <div className="divide-y divide-[#ECE3D5] md:hidden">
                {filteredOrders.length === 0 ? (
                  <p className="px-4 py-12 text-center font-body text-sm text-[#7C6F62]">
                    No matching orders found.
                  </p>
                ) : (
                  filteredOrders.map((order) => {
                    const primaryPay = order.payments[0];
                    return (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="flex w-full flex-col gap-2.5 p-4 text-left font-body transition-colors hover:bg-[#FAF6F0]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-bold text-[#2D2620]">
                              {order.id}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#7C6F62]">
                              {order.receipt || 'No receipt'} · {formatIst(order.created_at)}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${statusPillClasses(order.status)}`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0 truncate text-[#4F463C]">
                            {primaryPay?.email || order.notes?.items || 'No customer info'}
                          </div>
                          <div className="shrink-0 font-bold tabular-nums text-[#2D2620]">
                            {formatInr(order.amount)}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          {order.verified_by_webhook && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#5E9370]/35 bg-[#DCEBDD] px-1.5 py-0.5 font-semibold text-[#1B432C]">
                              <ShieldCheck className="h-3 w-3" />
                              Webhook
                            </span>
                          )}
                          {order.verified_by_signature && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#A68B5B]/40 bg-[#EFE6D2] px-1.5 py-0.5 font-semibold text-[#5C4520]">
                              HMAC
                            </span>
                          )}
                          {order.amount_paid > 0 && (
                            <span className="font-semibold text-[#1B432C]">
                              Paid {formatInr(order.amount_paid)}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Desktop Orders Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[780px] border-collapse text-left font-body">
                <thead>
                  <tr className="border-b border-[#E5DBC9] bg-[#F5EFE6] text-[11px] font-bold uppercase tracking-[0.12em] text-[#62564A]">
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Receipt / Items</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Verification</th>
                    <th className="px-4 py-3">Created (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE3D5] text-sm">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-sm text-[#7C6F62]"
                      >
                        No matching orders found.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => {
                      const primaryPay = order.payments[0];
                      return (
                        <tr
                          key={order.id}
                          onClick={() => setSelectedOrder(order)}
                          className="cursor-pointer transition-colors hover:bg-[#FAF6F0]"
                        >
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#2D2620]">
                            {order.id}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#4F463C]">
                            <div className="font-medium">
                              {order.receipt || '—'}
                            </div>
                            {order.notes?.items && (
                              <div className="mt-0.5 text-[11px] text-[#7C6F62]">
                                {order.notes.items}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#4F463C]">
                            <div>{primaryPay?.email || '—'}</div>
                            {primaryPay?.contact && (
                              <div className="text-[11px] text-[#7C6F62]">
                                {primaryPay.contact}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs font-bold tabular-nums text-[#2D2620]">
                            <div>{formatInr(order.amount)}</div>
                            {order.amount_paid > 0 && (
                              <div className="text-[11px] font-medium text-[#1B432C]">
                                Paid {formatInr(order.amount_paid)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${statusPillClasses(order.status)}`}
                            >
                              {order.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-[11px] text-[#5A4F44]">
                            <div className="flex flex-wrap gap-1">
                              {order.verified_by_webhook && (
                                <span className="inline-flex items-center gap-1 rounded border border-[#5E9370]/35 bg-[#DCEBDD] px-1.5 py-0.5 font-semibold text-[#1B432C]">
                                  <ShieldCheck className="h-3 w-3" />
                                  Webhook
                                </span>
                              )}
                              {order.verified_by_signature && (
                                <span className="inline-flex items-center gap-1 rounded border border-[#A68B5B]/40 bg-[#EFE6D2] px-1.5 py-0.5 font-semibold text-[#5C4520]">
                                  HMAC
                                </span>
                              )}
                              {!order.verified_by_webhook &&
                                !order.verified_by_signature && (
                                  <span className="text-[#8C7F70]">
                                    Razorpay API
                                  </span>
                                )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#6B5F52]">
                            {formatIst(order.created_at)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              </div>
            </>
          ) : (
            <>
              {/* Mobile Payment Cards */}
              <div className="divide-y divide-[#ECE3D5] md:hidden">
                {filteredPayments.length === 0 ? (
                  <p className="px-4 py-12 text-center font-body text-sm text-[#7C6F62]">
                    No matching payments found.
                  </p>
                ) : (
                  filteredPayments.map((p) => (
                    <div key={p.id} className="space-y-2 p-4 font-body">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs font-bold text-[#2D2620]">
                            {p.id}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-[#6B5F52]">
                            {p.order_id || '—'}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${statusPillClasses(p.status)}`}
                        >
                          {p.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold uppercase text-[#4F463C]">
                          {p.method || '—'} · {p.email || p.contact || 'No contact'}
                        </span>
                        <span className="font-bold tabular-nums text-[#2D2620]">
                          {formatInr(p.amount)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#7C6F62]">
                        {formatIst(p.created_at)}
                      </p>
                      {p.error_description && (
                        <div className="border border-[#A65353]/30 bg-[#F4E4E4] p-2 text-[11px] text-[#6B2323]">
                          {p.error_description}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Desktop Payments Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] border-collapse text-left font-body">
                <thead>
                  <tr className="border-b border-[#E5DBC9] bg-[#F5EFE6] text-[11px] font-bold uppercase tracking-[0.12em] text-[#62564A]">
                    <th className="px-4 py-3">Payment ID</th>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Time (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE3D5] text-sm">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-sm text-[#7C6F62]"
                      >
                        No matching payments found.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF6F0]">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#2D2620]">
                          {p.id}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#5A4F44]">
                          {p.order_id || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold uppercase text-[#4F463C]">
                          {p.method || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#4F463C]">
                          <div>{p.email || '—'}</div>
                          {p.contact && (
                            <div className="text-[11px] text-[#7C6F62]">
                              {p.contact}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-bold tabular-nums text-[#2D2620]">
                          {formatInr(p.amount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${statusPillClasses(p.status)}`}
                          >
                            {p.status}
                          </span>
                          {p.error_description && (
                            <div className="mt-1 max-w-[200px] text-[11px] text-[#6B2323]">
                              {p.error_description}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#6B5F52]">
                          {formatIst(p.created_at)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              </div>
            </>
          )}
        </section>

        {/* Webhook Setup Reference Note */}
        <section className="mt-6 border border-[#E2D8C8] bg-[#F5EFE6] p-4 font-body text-xs leading-relaxed text-[#5A4F44] md:p-5">
          <p className="font-bold uppercase tracking-[0.12em] text-[#2D2620]">
            Webhook Endpoint
          </p>
          <p className="mt-1">
            Configure{' '}
            <code className="border border-[#D8CEBC] bg-white px-1.5 py-0.5 font-mono text-[11px]">
              POST /api/razorpay-webhook
            </code>{' '}
            in your Razorpay Dashboard with events{' '}
            <strong>order.paid</strong>, <strong>payment.captured</strong>,{' '}
            <strong>payment.authorized</strong>, <strong>payment.failed</strong>,
            and <strong>refund.processed</strong> using{' '}
            <code className="border border-[#D8CEBC] bg-white px-1.5 py-0.5 font-mono text-[11px]">
              RAZORPAY_WEBHOOK_SECRET
            </code>
            .
          </p>
        </section>
      </main>

      {/* Order Detail Drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-[80] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Order Details"
        >
          <button
            type="button"
            onClick={() => setSelectedOrder(null)}
            aria-label="Close details"
            className="absolute inset-0 bg-[#1F1914]/45 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#DFD5C5] bg-[#FAF6F0] text-[#2D2620]">
            <div className="flex items-center justify-between border-b border-[#E5DBC9] px-5 py-4">
              <h2 className="font-display text-lg uppercase">Order Details</h2>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D8CEBC] hover:bg-[#EFE7DA]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 font-body text-xs">
              <div className="space-y-2 border border-[#E2D8C8] bg-white p-4">
                <div className="flex justify-between gap-2">
                  <span className="text-[#6F6255]">Order ID</span>
                  <span className="font-mono font-semibold">
                    {selectedOrder.id}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6F6255]">Status</span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${statusPillClasses(selectedOrder.status)}`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6F6255]">Amount</span>
                  <span className="font-bold tabular-nums">
                    {formatInr(selectedOrder.amount)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6F6255]">Amount Paid</span>
                  <span className="font-bold tabular-nums text-[#1B432C]">
                    {formatInr(selectedOrder.amount_paid)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6F6255]">Receipt</span>
                  <span>{selectedOrder.receipt || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6F6255]">Created</span>
                  <span>{formatIst(selectedOrder.created_at)}</span>
                </div>
                {selectedOrder.notes?.items && (
                  <div className="flex justify-between gap-2 border-t border-[#ECE3D5] pt-2">
                    <span className="text-[#6F6255]">Items</span>
                    <span className="font-medium">
                      {selectedOrder.notes.items}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#62564A]">
                  Payment Attempts ({selectedOrder.payments.length})
                </p>
                {selectedOrder.payments.length === 0 ? (
                  <div className="border border-[#E2D8C8] bg-white p-4 text-[#7C6F62]">
                    No payment attempts yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedOrder.payments.map((p) => (
                      <div
                        key={p.id}
                        className="space-y-1.5 border border-[#E2D8C8] bg-white p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold">{p.id}</span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${statusPillClasses(p.status)}`}
                          >
                            {p.status}
                          </span>
                        </div>
                        <div className="flex justify-between text-[#5A4F44]">
                          <span className="uppercase">{p.method}</span>
                          <span className="font-bold tabular-nums">
                            {formatInr(p.amount)}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#7C6F62]">
                          {p.email || 'No email'} · {p.contact || 'No phone'}
                        </div>
                        {p.error_description && (
                          <div className="border border-[#A65353]/30 bg-[#F4E4E4] p-2 text-[11px] text-[#6B2323]">
                            {p.error_description}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
