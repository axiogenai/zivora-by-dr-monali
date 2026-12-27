import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  hasProcessedEvent,
  markEventProcessed,
  upsertOrderRecord,
} from './_store.js';

/**
 * Tell Vercel serverless runtime NOT to pre-parse the body so we can verify
 * Razorpay's HMAC-SHA256 signature against the exact raw request bytes.
 */
export const config = {
  api: {
    bodyParser: false,
  },
};

interface RazorpayWebhookPayload {
  entity?: string;
  event?: string;
  account_id?: string;
  contains?: string[];
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        method?: string;
        error_description?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
        amount?: number;
        amount_paid?: number;
        currency?: string;
        status?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        amount?: number;
        status?: string;
      };
    };
  };
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

async function readRawBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return sendJson(res, 500, {
      error: 'RAZORPAY_WEBHOOK_SECRET is not configured on the server.',
    });
  }

  const signatureHeader = req.headers['x-razorpay-signature'];
  const signature = Array.isArray(signatureHeader)
    ? signatureHeader[0]
    : signatureHeader;

  if (!signature || !signature.trim()) {
    return sendJson(res, 400, {
      error: 'Missing x-razorpay-signature header.',
    });
  }

  const rawBody = await readRawBody(req);
  if (rawBody.length === 0) {
    return sendJson(res, 400, { error: 'Empty webhook body.' });
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const providedBuf = Buffer.from(signature.trim(), 'utf8');

  const isValid =
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!isValid) {
    return sendJson(res, 400, {
      error: 'Invalid webhook signature.',
    });
  }

  // Idempotency guard via x-razorpay-event-id header
  const eventIdHeader = req.headers['x-razorpay-event-id'];
  const eventId = Array.isArray(eventIdHeader)
    ? eventIdHeader[0]
    : eventIdHeader;

  if (eventId && hasProcessedEvent(eventId)) {
    return sendJson(res, 200, {
      received: true,
      duplicate: true,
      event_id: eventId,
    });
  }

  let data: RazorpayWebhookPayload;
  try {
    data = JSON.parse(rawBody.toString('utf8')) as RazorpayWebhookPayload;
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON webhook payload.' });
  }

  const eventName = data.event || 'unknown';
  const payment = data.payload?.payment?.entity;
  const order = data.payload?.order?.entity;
  const refund = data.payload?.refund?.entity;

  switch (eventName) {
    case 'order.paid': {
      if (order?.id) {
        upsertOrderRecord(order.id, {
          status: 'paid',
          amountPaise: order.amount ?? payment?.amount,
          currency: order.currency ?? payment?.currency ?? 'INR',
          paymentId: payment?.id,
          method: payment?.method,
          verifiedByWebhook: true,
        });
      }
      break;
    }

    case 'payment.authorized': {
      if (payment?.order_id) {
        upsertOrderRecord(payment.order_id, {
          status: 'authorized',
          amountPaise: payment.amount,
          currency: payment.currency ?? 'INR',
          paymentId: payment.id,
          method: payment.method,
          verifiedByWebhook: true,
        });
      }
      break;
    }

    case 'payment.captured': {
      if (payment?.order_id) {
        upsertOrderRecord(payment.order_id, {
          status: 'captured',
          amountPaise: payment.amount,
          currency: payment.currency ?? 'INR',
          paymentId: payment.id,
          method: payment.method,
          verifiedByWebhook: true,
        });
      }
      break;
    }

    case 'payment.failed': {
      if (payment?.order_id) {
        upsertOrderRecord(payment.order_id, {
          status: 'failed',
          amountPaise: payment.amount,
          currency: payment.currency ?? 'INR',
          paymentId: payment.id,
          method: payment.method,
          errorDescription: payment.error_description,
          verifiedByWebhook: true,
        });
      }
      break;
    }

    case 'refund.processed': {
      // Log refund cleanly; attach to order if available
      if (payment?.order_id || order?.id) {
        upsertOrderRecord((payment?.order_id || order?.id) as string, {
          status: 'refunded',
          paymentId: refund?.payment_id ?? payment?.id,
          verifiedByWebhook: true,
        });
      }
      break;
    }

    default:
      // Acknowledge unhandled events with 200 so Razorpay stops retrying
      break;
  }

  if (eventId) {
    markEventProcessed(eventId);
  }

  return sendJson(res, 200, {
    received: true,
    event: eventName,
    event_id: eventId ?? null,
    order_id: order?.id ?? payment?.order_id ?? null,
    payment_id: payment?.id ?? null,
  });
}
