export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
  };
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
  handler: (response: RazorpaySuccessResponse) => void;
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: 'payment.failed',
    cb: (resp: RazorpayFailureResponse) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

export interface LiveOrderStatus {
  order_id: string;
  status: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt?: string;
  attempts: number;
  verified_by_signature: boolean;
  verified_by_webhook: boolean;
  payments: Array<{
    id: string;
    status: string;
    amount: number;
    currency: string;
    method: string;
    captured: boolean;
    error_description: string | null;
    created_at: number;
  }>;
}

export type CheckoutOutcome =
  | {
      status: 'verified';
      orderId: string;
      paymentId: string;
      paymentStatus: string;
      method?: string;
      amountPaise: number;
      currency: string;
    }
  | { status: 'cancelled' }
  | { status: 'failed'; message: string };

async function ensureRazorpayScript(): Promise<void> {
  if (typeof window === 'undefined') {
    throw new Error('Razorpay Checkout can only run in the browser.');
  }
  if (window.Razorpay) return;

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Razorpay Checkout SDK.')),
        { once: true }
      );
      if (window.Razorpay) resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('Failed to load Razorpay Checkout SDK.'));
    document.head.appendChild(script);
  });
}

export interface StartCheckoutParams {
  items: Array<{ productId: string; quantity: number }>;
  description: string;
  receipt?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
}

export async function startRazorpayCheckout({
  items,
  description,
  receipt,
  prefill,
}: StartCheckoutParams): Promise<CheckoutOutcome> {
  const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID;
  if (!keyId) {
    return {
      status: 'failed',
      message:
        'Missing VITE_RAZORPAY_KEY_ID environment variable. Add it to .env or Vercel project settings.',
    };
  }

  if (!items.length) {
    return { status: 'failed', message: 'Your bag is empty.' };
  }

  try {
    await ensureRazorpayScript();
  } catch (err) {
    return {
      status: 'failed',
      message:
        err instanceof Error
          ? err.message
          : 'Could not load Razorpay Checkout script.',
    };
  }

  // Step 1: Create order via backend (server computes authoritative price from catalog!)
  let orderData: { order_id: string; amount: number; currency: string };
  try {
    const res = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        currency: 'INR',
        receipt: receipt || `drm_${Date.now()}`,
      }),
    });
    const json = (await res.json()) as {
      order_id?: string;
      amount?: number;
      currency?: string;
      error?: string;
    };
    if (!res.ok || !json.order_id || !json.amount) {
      return {
        status: 'failed',
        message: json.error || `Order creation failed (HTTP ${res.status}).`,
      };
    }
    orderData = {
      order_id: json.order_id,
      amount: json.amount,
      currency: json.currency ?? 'INR',
    };
  } catch {
    return {
      status: 'failed',
      message: 'Unable to reach /api/create-order. Make sure the server is running.',
    };
  }

  // Step 2: Open Razorpay Checkout modal & Step 3: verify signature server-side
  return await new Promise<CheckoutOutcome>((resolve) => {
    let settled = false;
    const finish = (outcome: CheckoutOutcome) => {
      if (settled) return;
      settled = true;
      resolve(outcome);
    };

    const RazorpayCtor = window.Razorpay;
    if (!RazorpayCtor) {
      finish({ status: 'failed', message: 'Razorpay SDK unavailable.' });
      return;
    }

    const rzp = new RazorpayCtor({
      key: keyId,
      amount: orderData.amount,
      currency: orderData.currency,
      name: 'Dr Monalis',
      description,
      order_id: orderData.order_id,
      prefill: {
        name: prefill?.name || undefined,
        email: prefill?.email || undefined,
        contact: prefill?.contact || undefined,
      },
      theme: {
        color: '#2D2620',
      },
      modal: {
        ondismiss: () => finish({ status: 'cancelled' }),
      },
      handler: async (response) => {
        try {
          const verifyRes = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const verifyJson = (await verifyRes.json()) as {
            verified?: boolean;
            order_id?: string;
            payment_id?: string;
            payment_status?: string;
            method?: string;
            error?: string;
          };

          if (!verifyRes.ok || !verifyJson.verified) {
            finish({
              status: 'failed',
              message:
                verifyJson.error ||
                'Payment signature verification failed. Please contact support.',
            });
            return;
          }

          finish({
            status: 'verified',
            orderId: verifyJson.order_id || response.razorpay_order_id,
            paymentId: verifyJson.payment_id || response.razorpay_payment_id,
            paymentStatus: verifyJson.payment_status || 'verified',
            method: verifyJson.method,
            amountPaise: orderData.amount,
            currency: orderData.currency,
          });
        } catch {
          finish({
            status: 'failed',
            message: 'Unable to verify payment signature with the server.',
          });
        }
      },
    });

    rzp.on('payment.failed', (resp) => {
      finish({
        status: 'failed',
        message:
          resp.error?.description ||
          resp.error?.reason ||
          'Payment failed. Please try again.',
      });
    });

    rzp.open();
  });
}

export async function fetchOrderStatus(
  orderId: string
): Promise<LiveOrderStatus> {
  const res = await fetch(
    `/api/order-status?order_id=${encodeURIComponent(orderId)}`
  );
  const json = (await res.json()) as LiveOrderStatus & { error?: string };
  if (!res.ok) {
    throw new Error(json.error || `Failed to load order status (HTTP ${res.status}).`);
  }
  return json;
}

export function formatInr(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}
