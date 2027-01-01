import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, PackageCheck, Search, Truck } from 'lucide-react';
import type { AppRoute, Order, OrderStatus, StoreSettings } from '../types.ts';
import { api } from '../lib/api.ts';
import { buildWhatsAppUrl, formatDateTime, formatPkr } from '../lib/format.ts';
import { SafeImage } from '../components/SafeImage.tsx';

const STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

interface OrderTrackingPageProps {
  settings: StoreSettings;
  initialOrderNumber?: string;
  initialPhone?: string;
  isConfirmation?: boolean;
  onNavigate: (route: AppRoute) => void;
}

export function OrderTrackingPage({
  settings,
  initialOrderNumber = '',
  initialPhone = '',
  isConfirmation = false,
  onNavigate,
}: OrderTrackingPageProps) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tracked, setTracked] = useState<Omit<Order, 'id' | 'customerId' | 'phone' | 'address' | 'email'> | null>(null);

  const runLookup = async (num: string, ph: string) => {
    setError('');
    setLoading(true);
    try {
      const { order } = await api.trackOrder(num.trim(), ph.trim());
      setTracked(order);
    } catch (err) {
      setTracked(null);
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderNumber && initialPhone) {
      runLookup(initialOrderNumber, initialPhone);
    }
  }, [initialOrderNumber, initialPhone]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runLookup(orderNumber, phone);
  };

  const currentStepIdx = tracked ? STEPS.indexOf(tracked.orderStatus) : -1;

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {isConfirmation && tracked ? (
        <div className="bg-[#172D29] text-white p-8 mb-8">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-7 h-7 text-[#D6C4A5] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#D6C4A5]">Order Received</p>
              <h1 className="mt-1 font-display text-3xl text-white">
                Thank you, {tracked.customerName}
              </h1>
              <p className="mt-2 text-sm text-[#C7D0CF]">
                Your order <strong className="text-white tabular-nums">{tracked.orderNumber}</strong> has been recorded. Keep your order number and phone number handy to track status updates anytime.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="pb-6 border-b border-[#C7D0CF]/70 mb-8">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#52605C]">Pakistan-Wide Dispatch</p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl text-[#172D29]">
            Track Your Order
          </h1>
          <p className="mt-2 text-sm text-[#52605C]">
            Enter your order number and at least the last 4 digits of the phone number used at checkout.
          </p>
        </div>
      )}

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#C7D0CF]/70 p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-[#172D29] mb-1.5" htmlFor="track-num">
            Order Number
          </label>
          <input
            id="track-num"
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="e.g., AT-2026-1001"
            className="w-full h-11 px-3.5 bg-[#F5F3ED]/60 border border-[#C7D0CF] text-sm text-[#172D29] tabular-nums"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-xs font-medium text-[#172D29] mb-1.5" htmlFor="track-phone">
            Phone (or last 4 digits)
          </label>
          <input
            id="track-phone"
            type="text"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g., 4567"
            className="w-full h-11 px-3.5 bg-[#F5F3ED]/60 border border-[#C7D0CF] text-sm text-[#172D29] tabular-nums"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#172D29] text-white text-xs font-semibold tracking-[0.06em] uppercase hover:bg-[#263C4A] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Checking...' : 'Track'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="mt-5 p-4 bg-[#7A2E2E]/10 border border-[#7A2E2E]/30 text-sm text-[#7A2E2E]">
          {error}
        </div>
      )}

      {/* Tracked Result */}
      {tracked && (
        <div className="mt-8 bg-white border border-[#C7D0CF]/70 p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#ECE8DF]">
            <div>
              <p className="text-xs uppercase tracking-[0.08em] text-[#52605C]">Order Reference</p>
              <h2 className="mt-1 font-display text-2xl text-[#172D29] tabular-nums">
                {tracked.orderNumber}
              </h2>
              <p className="mt-1 text-xs text-[#52605C]">
                Placed {formatDateTime(tracked.createdAt)} · {tracked.city}, {tracked.province}
              </p>
            </div>
            <div className="text-left sm:text-right text-xs space-y-1">
              <p className="font-semibold text-[#172D29]">Order Status: {tracked.orderStatus}</p>
              <p className="text-[#52605C]">Payment: {tracked.paymentMethod} · {tracked.paymentStatus}</p>
              {tracked.trackingNumber && (
                <p className="text-[#263C4A] font-medium tabular-nums">
                  {tracked.courierName || 'Courier'}: {tracked.trackingNumber}
                </p>
              )}
            </div>
          </div>

          {/* Progress Steps */}
          {tracked.orderStatus === 'Cancelled' ? (
            <div className="p-4 bg-[#7A2E2E]/10 border border-[#7A2E2E]/25 text-sm text-[#7A2E2E]">
              This order has been cancelled. Contact our showroom on WhatsApp if you need assistance.
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div key={step} className="text-center">
                    <div
                      className={`h-1.5 mb-2 transition-colors ${
                        done ? 'bg-[#172D29]' : 'bg-[#ECE8DF]'
                      }`}
                    />
                    <span className={`text-[11px] sm:text-xs font-medium ${done ? 'text-[#172D29]' : 'text-[#52605C]'}`}>
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Items */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#52605C] mb-3 flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#172D29]" />
              <span>Order Items</span>
            </h3>
            <ul className="divide-y divide-[#ECE8DF] border-y border-[#ECE8DF]">
              {tracked.items.map((item) => (
                <li key={`${item.productId}-${item.sku}`} className="py-3.5 flex items-center gap-4">
                  <div className="w-16 h-14 bg-[#ECE8DF] shrink-0 overflow-hidden">
                    <SafeImage src={item.image} alt={item.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#172D29]">{item.name}</p>
                    <p className="text-xs text-[#52605C] tabular-nums">
                      SKU: {item.sku} · Qty {item.quantity} × {formatPkr(item.unitPricePkr)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#172D29] tabular-nums">
                    {formatPkr(item.lineTotalPkr)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pt-4 space-y-1.5 text-sm max-w-xs ml-auto">
              <div className="flex justify-between text-[#52605C]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPkr(tracked.subtotalPkr)}</span>
              </div>
              <div className="flex justify-between text-[#52605C]">
                <span>Delivery</span>
                <span className="tabular-nums">{formatPkr(tracked.shippingPkr)}</span>
              </div>
              {tracked.fragileHandlingPkr > 0 && (
                <div className="flex justify-between text-[#52605C]">
                  <span>Fragile Handling</span>
                  <span className="tabular-nums">{formatPkr(tracked.fragileHandlingPkr)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-[#ECE8DF] flex justify-between font-semibold text-[#172D29]">
                <span>Total</span>
                <span className="tabular-nums">{formatPkr(tracked.totalPkr)}</span>
              </div>
            </div>
          </div>

          {/* Activity Timeline */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#52605C] mb-3 flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#172D29]" />
              <span>Status Updates</span>
            </h3>
            <ul className="space-y-3 border-t border-[#ECE8DF] pt-4">
              {tracked.timeline.map((evt, idx) => (
                <li key={`${evt.timestamp}-${idx}`} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-sm">
                  <div>
                    <strong className="text-[#172D29]">{evt.status}</strong>
                    <span className="text-[#52605C]"> — {evt.note}</span>
                  </div>
                  <span className="text-xs text-[#52605C] tabular-nums shrink-0">
                    {formatDateTime(evt.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-[#ECE8DF] flex flex-wrap gap-3 justify-between">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop' })}
              className="h-11 px-6 border border-[#172D29]/30 text-[#172D29] text-xs font-semibold tracking-[0.06em] uppercase hover:border-[#172D29] cursor-pointer"
            >
              Continue Shopping
            </button>
            <a
              href={buildWhatsAppUrl(settings.whatsappNumber, {
                customMessage: `Assalam-o-Alaikum Azan Traders, I am following up on order ${tracked.orderNumber}.`,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-6 bg-[#172D29] text-white text-xs font-semibold tracking-[0.06em] uppercase hover:bg-[#263C4A] inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4 text-[#D6C4A5]" />
              <span>WhatsApp Order Support</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
