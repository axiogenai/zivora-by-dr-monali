import type { IncomingMessage, ServerResponse } from 'node:http';
import Razorpay from 'razorpay';
import { PRODUCT_CATALOG } from './_catalog.js';
import { upsertOrderRecord } from './_store.js';

interface OrderItemInput {
  productId?: string;
  quantity?: number;
}

interface CreateOrderBody {
  items?: OrderItemInput[];
  amount?: number;
  currency?: string;
  receipt?: string;
}

interface ApiRequest extends IncomingMessage {
  body?: CreateOrderBody | string;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

async function readBody(req: ApiRequest): Promise<CreateOrderBody> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return req.body ? (JSON.parse(req.body) as CreateOrderBody) : {};
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as CreateOrderBody) : {};
}

export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return sendJson(res, 401, {
      error: 'Razorpay credentials are not configured on the server.',
    });
  }

  let body: CreateOrderBody;
  try {
    body = await readBody(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON request body.' });
  }

  const currency =
    typeof body.currency === 'string' && body.currency.trim()
      ? body.currency.trim().toUpperCase()
      : 'INR';
  const receipt =
    typeof body.receipt === 'string' && body.receipt.trim()
      ? body.receipt.trim().slice(0, 40)
      : `drm_${Date.now()}`;

  let computedAmount = 0;
  const notes: Record<string, string> = {};

  if (Array.isArray(body.items) && body.items.length > 0) {
    const summaryParts: string[] = [];
    for (const entry of body.items) {
      const productId = entry?.productId?.trim();
      const qty = Number(entry?.quantity);
      if (!productId || !PRODUCT_CATALOG[productId]) {
        return sendJson(res, 400, {
          error: `Unknown product ID: ${String(productId || '')}`,
        });
      }
      if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
        return sendJson(res, 400, {
          error: `Invalid quantity for ${productId}. Must be between 1 and 50.`,
        });
      }
      const catalogItem = PRODUCT_CATALOG[productId];
      computedAmount += catalogItem.pricePaise * qty;
      summaryParts.push(`${productId}:${qty}`);
    }
    notes.items = summaryParts.join(',').slice(0, 250);
  } else {
    computedAmount = Number(body.amount);
  }

  if (
    !Number.isFinite(computedAmount) ||
    !Number.isInteger(computedAmount) ||
    computedAmount < 100
  ) {
    return sendJson(res, 400, {
      error: 'Amount must be an integer of at least 100 paise.',
    });
  }

  try {
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount: computedAmount,
      currency,
      receipt,
      notes,
    });

    upsertOrderRecord(order.id, {
      status: order.status,
      amountPaise: Number(order.amount),
      currency: order.currency,
    });

    return sendJson(res, 200, {
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err: unknown) {
    const apiErr = err as {
      statusCode?: number;
      error?: { description?: string; code?: string };
      message?: string;
    };

    if (apiErr?.statusCode === 401) {
      return sendJson(res, 401, {
        error: apiErr.error?.description || 'Razorpay authentication failed.',
      });
    }

    return sendJson(res, 500, {
      error:
        apiErr?.error?.description ||
        apiErr?.message ||
        'Failed to create Razorpay order.',
    });
  }
}
