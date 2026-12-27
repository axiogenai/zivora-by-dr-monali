/**
 * Lightweight in-memory idempotency & order-event log.
 * Tracks processed Razorpay webhook event IDs and latest status per order during
 * local development and warm serverless invocations.
 * Swap with a persistent store (Postgres / Redis / Upstash) for durable multi-instance records.
 */
export interface StoredOrderRecord {
  orderId: string;
  status: string;
  amountPaise: number;
  currency: string;
  paymentId?: string;
  method?: string;
  errorDescription?: string;
  verifiedBySignature?: boolean;
  verifiedByWebhook?: boolean;
  updatedAt: string;
}

const processedWebhookEvents = new Set<string>();
const orderRecords = new Map<string, StoredOrderRecord>();

export function hasProcessedEvent(eventId: string): boolean {
  return processedWebhookEvents.has(eventId);
}

export function markEventProcessed(eventId: string): void {
  processedWebhookEvents.add(eventId);
  // Prevent unbounded growth on long-running local dev processes
  if (processedWebhookEvents.size > 2000) {
    const oldest = processedWebhookEvents.values().next().value;
    if (oldest) processedWebhookEvents.delete(oldest);
  }
}

export function upsertOrderRecord(
  orderId: string,
  patch: Partial<Omit<StoredOrderRecord, 'orderId' | 'updatedAt'>>
): StoredOrderRecord {
  const existing = orderRecords.get(orderId);
  const next: StoredOrderRecord = {
    orderId,
    status: patch.status ?? existing?.status ?? 'created',
    amountPaise: patch.amountPaise ?? existing?.amountPaise ?? 0,
    currency: patch.currency ?? existing?.currency ?? 'INR',
    paymentId: patch.paymentId ?? existing?.paymentId,
    method: patch.method ?? existing?.method,
    errorDescription: patch.errorDescription ?? existing?.errorDescription,
    verifiedBySignature:
      patch.verifiedBySignature ?? existing?.verifiedBySignature,
    verifiedByWebhook: patch.verifiedByWebhook ?? existing?.verifiedByWebhook,
    updatedAt: new Date().toISOString(),
  };
  orderRecords.set(orderId, next);
  return next;
}

export function getOrderRecord(orderId: string): StoredOrderRecord | undefined {
  return orderRecords.get(orderId);
}
