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

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return sendJson(res, 401, {
      error: 'Razorpay credentials are not configured on the server.',
    });
  }

  const url = new URL(req.url || '/', 'http://localhost');
  const orderId = url.searchParams.get('order_id')?.trim();

  if (!orderId || !orderId.startsWith('order_')) {
    return sendJson(res, 400, {
      error: 'Provide a valid Razorpay order_id query parameter.',
    });
  }

  try {
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const [order, paymentsRes] = await Promise.all([
      razorpay.orders.fetch(orderId),
      razorpay.orders.fetchPayments(orderId),
    ]);

    const localRecord = getOrderRecord(orderId);
    const payments = (paymentsRes.items || []).map((p) => ({
      id: p.id,
      status: p.status,
      amount: p.amount,
      currency: p.currency,
      method: p.method,
      email: p.email,
      contact: p.contact,
      captured: p.captured,
      error_description: p.error_description ?? null,
      created_at: p.created_at,
    }));

    const capturedSum = payments
      .filter((p) => p.status === 'captured' || p.captured)
      .reduce((sum, p) => sum + Number(p.amount), 0);
    const rawAmount = Number(order.amount);
    const effectiveAmountPaid = Math.max(Number(order.amount_paid), capturedSum);
    const effectiveStatus =
      order.status === 'paid' || effectiveAmountPaid >= rawAmount
        ? 'paid'
        : order.status;

    return sendJson(res, 200, {
      order_id: order.id,
      status: effectiveStatus,
      amount: rawAmount,
      amount_paid: effectiveAmountPaid,
      amount_due: Math.max(0, rawAmount - effectiveAmountPaid),
      currency: order.currency,
      receipt: order.receipt,
      attempts: order.attempts,
      created_at: order.created_at,
      verified_by_signature: Boolean(localRecord?.verifiedBySignature),
      verified_by_webhook: Boolean(localRecord?.verifiedByWebhook),
      payments,
    });
  } catch (err: unknown) {
    const apiErr = err as {
      statusCode?: number;
      error?: { description?: string };
      message?: string;
    };
    const code = apiErr?.statusCode === 404 ? 404 : apiErr?.statusCode === 401 ? 401 : 500;
    return sendJson(res, code, {
      error:
        apiErr?.error?.description ||
        apiErr?.message ||
        'Failed to fetch order status.',
    });
  }
}
