import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { ProductSlide } from '../data/products';
import {
  CheckoutOutcome,
  LiveOrderStatus,
  fetchOrderStatus,
  formatInr,
  startRazorpayCheckout,
} from '../lib/razorpay';

export interface CartItem {
  product: ProductSlide;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onClearCart,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [liveStatus, setLiveStatus] = useState<LiveOrderStatus | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'error' | 'cancelled';
    text: string;
  } | null>(null);
  const [receipt, setReceipt] = useState<Extract<
    CheckoutOutcome,
    { status: 'verified' }
  > | null>(null);

  if (!isOpen) return null;

  const subtotalPaise = items.reduce(
    (sum, item) => sum + item.product.pricePaise * item.quantity,
    0
  );
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const handlePay = async () => {
    if (subtotalPaise < 100 || isProcessing) return;
    setStatusMessage(null);
    setLiveStatus(null);
    setIsProcessing(true);

    const summary = items
      .map((item) => `${item.product.name} x${item.quantity}`)
      .join(', ')
      .slice(0, 120);

    const outcome = await startRazorpayCheckout({
      items: items.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      })),
      description: summary || 'Dr Monalis Order',
      receipt: `drm_${Date.now()}`,
      prefill: {
        name: customerName.trim(),
        email: customerEmail.trim(),
        contact: customerPhone.trim(),
      },
    });

    setIsProcessing(false);

    if (outcome.status === 'verified') {
      setReceipt(outcome);
      onClearCart();
      // Pull authoritative status from Razorpay API immediately
      try {
        const fresh = await fetchOrderStatus(outcome.orderId);
        setLiveStatus(fresh);
      } catch {
        // Receipt already verified via HMAC-SHA256
      }
    } else if (outcome.status === 'cancelled') {
      setStatusMessage({
        type: 'cancelled',
        text: 'Checkout closed. Your bag is saved whenever you are ready.',
      });
    } else {
      setStatusMessage({
        type: 'error',
        text: outcome.message,
      });
    }
  };

  const handleRefreshStatus = async () => {
    if (!receipt || isCheckingStatus) return;
    setIsCheckingStatus(true);
    try {
      const fresh = await fetchOrderStatus(receipt.orderId);
      setLiveStatus(fresh);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Unable to fetch order status.',
      });
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handleResetAndClose = () => {
    setReceipt(null);
    setLiveStatus(null);
    setStatusMessage(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag & Checkout"
    >
      {/* Backdrop */}
      <button
        type="button"
        onClick={handleResetAndClose}
        aria-label="Close bag"
        className="absolute inset-0 bg-[#1F1914]/45 backdrop-blur-[2px]"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#DFD5C5] bg-[#FAF6F0] text-[#2D2620]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5DBC9] px-5 py-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5" />
            <h2 className="font-display text-xl uppercase tracking-tight">
              Your Bag
            </h2>
            {!receipt && (
              <span className="rounded-full border border-[#D8CEBC] bg-[#F2EBE0] px-2 py-0.5 font-body text-[11px] font-semibold tabular-nums">
                {itemCount}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DDD3C3] transition-colors hover:bg-[#EFE7DA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 md:px-6">
          {receipt ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#5E9370]/40 bg-[#DCEBDD] text-[#1B432C]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h3 className="font-display mt-4 text-2xl uppercase">
                Order Confirmed
              </h3>
              <p className="mt-1 max-w-xs font-body text-sm text-[#5A4F44]">
                Payment signature verified with Razorpay Test Mode.
              </p>

              <div className="mt-6 w-full space-y-2.5 border border-[#E2D8C8] bg-[#F4EEE4] p-4 text-left font-body text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6F6255]">Order Status</span>
                  <span className="rounded-full border border-[#5E9370]/35 bg-[#DCEBDD] px-2 py-0.5 text-[11px] font-bold uppercase text-[#1B432C]">
                    {liveStatus?.status || receipt.paymentStatus}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6F6255]">Amount Paid</span>
                  <span className="font-bold tabular-nums text-[#2D2620]">
                    {formatInr(liveStatus?.amount_paid || receipt.amountPaise)}
                  </span>
                </div>
                {(liveStatus?.payments[0]?.method || receipt.method) && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#6F6255]">Method</span>
                    <span className="font-semibold uppercase text-[#2D2620]">
                      {liveStatus?.payments[0]?.method || receipt.method}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6F6255]">Payment ID</span>
                  <span className="truncate font-mono text-[11px] font-semibold text-[#2D2620]">
                    {receipt.paymentId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6F6255]">Order ID</span>
                  <span className="truncate font-mono text-[11px] font-semibold text-[#2D2620]">
                    {receipt.orderId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[#E0D6C6] pt-2">
                  <span className="text-[#6F6255]">Webhook Sync</span>
                  <span className="font-semibold text-[#2D2620]">
                    {liveStatus?.verified_by_webhook ? 'Received' : 'Signature Verified'}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex w-full flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={handleRefreshStatus}
                  disabled={isCheckingStatus}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#D4C9B8] px-4 py-2.5 font-body text-xs font-semibold text-[#2D2620] transition-colors hover:bg-[#EFE7DA] disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`}
                  />
                  Refresh Status
                </button>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="inline-flex flex-1 items-center justify-center rounded-full bg-[#2D2620] px-5 py-2.5 font-body text-xs font-semibold text-[#FAF6F0] transition-colors hover:bg-[#433930]"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-[#A79887]" />
              <p className="mt-3 font-display text-xl uppercase text-[#2D2620]">
                Bag Is Empty
              </p>
              <p className="mt-1 max-w-[240px] font-body text-sm text-[#6B5F52]">
                Add any Dr Monalis essential from the lineup to test checkout.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <ul className="space-y-3">
                {items.map(({ product, quantity }) => (
                  <li
                    key={product.id}
                    className="flex items-center gap-3.5 border border-[#E2D8C8] p-3"
                    style={{ backgroundColor: product.bgColor }}
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate font-body text-sm font-bold"
                        style={{ color: product.textColor }}
                      >
                        {product.name}
                      </p>
                      <p
                        className="font-body text-xs opacity-75"
                        style={{ color: product.textColor }}
                      >
                        {product.volume} · {formatInr(product.pricePaise)}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="inline-flex items-center border border-black/15 bg-white/60">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, -1)}
                            aria-label={`Decrease quantity of ${product.name}`}
                            className="flex h-7 w-7 items-center justify-center hover:bg-black/5"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[26px] text-center font-body text-xs font-bold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, 1)}
                            aria-label={`Increase quantity of ${product.name}`}
                            className="flex h-7 w-7 items-center justify-center hover:bg-black/5"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="ml-auto flex h-7 w-7 items-center justify-center text-[#5A4F44] hover:text-[#7D2E2E]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="space-y-2.5 border-t border-[#E5DBC9] pt-4">
                <p className="font-body text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B5F52]">
                  Customer Details (Optional)
                </p>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name"
                  className="w-full border border-[#D8CEBC] bg-white px-3.5 py-2.5 font-body text-sm text-[#2D2620] outline-none transition-colors placeholder:text-[#9A8E80] focus:border-[#2D2620]"
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full border border-[#D8CEBC] bg-white px-3.5 py-2.5 font-body text-sm text-[#2D2620] outline-none transition-colors placeholder:text-[#9A8E80] focus:border-[#2D2620]"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone number"
                    className="w-full border border-[#D8CEBC] bg-white px-3.5 py-2.5 font-body text-sm text-[#2D2620] outline-none transition-colors placeholder:text-[#9A8E80] focus:border-[#2D2620]"
                  />
                </div>
              </div>

              {statusMessage && (
                <div
                  role="alert"
                  className={`flex items-start gap-2.5 border p-3 font-body text-xs leading-relaxed ${
                    statusMessage.type === 'error'
                      ? 'border-[#A65353]/40 bg-[#F4E4E4] text-[#6B2323]'
                      : 'border-[#B89A6A]/45 bg-[#F4EDE0] text-[#5C4520]'
                  }`}
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{statusMessage.text}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {!receipt && items.length > 0 && (
          <div className="border-t border-[#E5DBC9] bg-[#F5EFE6] px-5 py-4 md:px-6">
            <div className="mb-3 flex items-center justify-between font-body">
              <span className="text-sm font-medium text-[#6B5F52]">Subtotal</span>
              <span className="text-lg font-bold tabular-nums text-[#2D2620]">
                {formatInr(subtotalPaise)}
              </span>
            </div>
            <button
              type="button"
              disabled={isProcessing}
              onClick={handlePay}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2D2620] px-6 py-3.5 font-body text-sm font-semibold text-[#FAF6F0] transition-colors hover:bg-[#433930] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Opening Razorpay...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  Pay {formatInr(subtotalPaise)} with Razorpay
                </>
              )}
            </button>
            <p className="mt-2.5 text-center font-body text-[11px] text-[#7C6F62]">
              Test Mode active · No real money is charged
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};
