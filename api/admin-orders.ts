import type { IncomingMessage, ServerResponse } from 'node:http';
import Razorpay from 'razorpay';
import { getOrderRecord } from './_store.js';

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  // Optional admin gate if ADMIN_ACCESS_KEY is configured on the server
  const adminKey = process.env.ADMIN_ACCESS_KEY;
  if (adminKey) {
    const header = req.headers['x-admin-key'];
    const provided = Array.isArray(header) ? header[0] : header;
    if (provided !== adminKey) {
      return sendJson(res, 401, { error: 'Unauthorized admin request.' });
    }
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return sendJson(res, 401, {
      error: 'Razorpay credentials are not configured on the server.',
    });
  }

  try {
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const [ordersRes, paymentsRes] = await Promise.all([
      razorpay.orders.all({ count: 50 }),
      razorpay.payments.all({ count: 50 }),
    ]);

    const paymentsByOrder = new Map<string, typeof paymentsRes.items>();
    for (const p of paymentsRes.items || []) {
      const oid = p.order_id || '';
      if (!oid) continue;
      const list = paymentsByOrder.get(oid) || [];
      list.push(p);
      paymentsByOrder.set(oid, list);
    }

    const orders = (ordersRes.items || []).map((o) => {
      const local = getOrderRecord(o.id);
      const orderPayments = (paymentsByOrder.get(o.id) || []).map((p) => ({
        id: p.id,
        status: p.status,
        amount: Number(p.amount),
        currency: p.currency,
        method: p.method,
        captured: Boolean(p.captured),
        email: p.email ?? null,
        contact: p.contact ?? null,
        error_description: p.error_description ?? null,
        created_at: p.created_at,
      }));
      // Reconcile Razorpay eventual consistency: if a payment is already captured,
      // treat the order as paid with the captured sum immediately.
      const capturedSum = orderPayments
        .filter((p) => p.status === 'captured' || p.captured)
        .reduce((sum, p) => sum + p.amount, 0);
      const rawAmount = Number(o.amount);
      const effectiveAmountPaid = Math.max(Number(o.amount_paid), capturedSum);
      const effectiveStatus =
        o.status === 'paid' || effectiveAmountPaid >= rawAmount
          ? 'paid'
          : o.status;
      return {
        id: o.id,
        status: effectiveStatus,
        amount: rawAmount,
        amount_paid: effectiveAmountPaid,
        amount_due: Math.max(0, rawAmount - effectiveAmountPaid),
        currency: o.currency,
        receipt: o.receipt ?? null,
        notes: o.notes ?? {},
        attempts: o.attempts,
        created_at: o.created_at,
        verified_by_signature: Boolean(local?.verifiedBySignature),
        verified_by_webhook: Boolean(local?.verifiedByWebhook),
        payments: orderPayments,
      };
    });

    const payments = (paymentsRes.items || []).map((p) => ({
      id: p.id,
      order_id: p.order_id ?? null,
      status: p.status,
      amount: Number(p.amount),
      currency: p.currency,
      method: p.method,
      captured: Boolean(p.captured),
      email: p.email ?? null,
      contact: p.contact ?? null,
      error_description: p.error_description ?? null,
      created_at: p.created_at,
    }));

    const paidOrders = orders.filter((o) => o.status === 'paid');
    const totalRevenuePaise = paidOrders.reduce(
      (sum, o) => sum + o.amount_paid,
      0
    );
    const capturedCount = payments.filter((p) => p.status === 'captured').length;
    const failedCount = payments.filter((p) => p.status === 'failed').length;
    const pendingOrdersCount = orders.filter(
      (o) => o.status === 'created' || o.status === 'attempted'
    ).length;

    return sendJson(res, 200, {
      mode: keyId.startsWith('rzp_live_') ? 'live' : 'test',
      fetched_at: new Date().toISOString(),
      summary: {
        total_revenue_paise: totalRevenuePaise,
        total_orders: orders.length,
        paid_orders: paidOrders.length,
        pending_orders: pendingOrdersCount,
        captured_payments: capturedCount,
        failed_payments: failedCount,
      },
      orders,
      payments,
    });
  } catch (err: unknown) {
    const apiErr = err as {
      statusCode?: number;
      error?: { description?: string };
      message?: string;
    };
    const code = apiErr?.statusCode === 401 ? 401 : 500;
    return sendJson(res, code, {
      error:
        apiErr?.error?.description ||
        apiErr?.message ||
        'Failed to load Razorpay orders and payments.',
    });
  }
}
