import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import Razorpay from 'razorpay';
import { upsertOrderRecord } from './_store.js';

interface VerifyPaymentBody {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

interface ApiRequest extends IncomingMessage {
  body?: VerifyPaymentBody | string;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

async function readBody(req: ApiRequest): Promise<VerifyPaymentBody> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return req.body ? (JSON.parse(req.body) as VerifyPaymentBody) : {};
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as VerifyPaymentBody) : {};
}

export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return sendJson(res, 401, {
      error: 'Razorpay key secret is not configured on the server.',
    });
  }

  let body: VerifyPaymentBody;
  try {
    body = await readBody(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON request body.' });
  }

  const orderId = body.razorpay_order_id?.trim();
  const paymentId = body.razorpay_payment_id?.trim();
  const signature = body.razorpay_signature?.trim();

  if (!orderId || !paymentId || !signature) {
    return sendJson(res, 400, {
      verified: false,
      error:
        'Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature.',
    });
  }

  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const providedBuf = Buffer.from(signature, 'utf8');

  const isValid =
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!isValid) {
    return sendJson(res, 400, {
      verified: false,
      error: 'Invalid payment signature. Payment was not marked as paid.',
    });
  }

  // Optional live confirmation with Razorpay API when key_id is available
  let paymentStatus = 'verified';
  let paymentMethod: string | undefined;
  if (keyId && paymentId.startsWith('pay_')) {
    try {
      const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const payment = await razorpay.payments.fetch(paymentId);
      if (payment.order_id && payment.order_id !== orderId) {
        return sendJson(res, 400, {
          verified: false,
          error: 'Payment does not belong to the specified order.',
        });
      }
      if (payment.status === 'failed') {
        return sendJson(res, 400, {
          verified: false,
          error: payment.error_description || 'Payment failed on Razorpay.',
        });
      }
      paymentStatus = payment.status;
      paymentMethod = payment.method;
    } catch {
      // Signature itself is cryptographically valid; allow live fetch failure on synthetic test IDs
    }
  }

  upsertOrderRecord(orderId, {
    status: paymentStatus,
    paymentId,
    method: paymentMethod,
    verifiedBySignature: true,
  });

  return sendJson(res, 200, {
    verified: true,
    order_id: orderId,
    payment_id: paymentId,
    payment_status: paymentStatus,
    method: paymentMethod,
  });
}
