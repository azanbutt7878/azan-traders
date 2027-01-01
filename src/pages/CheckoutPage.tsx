import { useState, type FormEvent } from 'react';
import { Building2, CreditCard, Lock, ShieldCheck, Truck, Wallet } from 'lucide-react';
import type {
  AppRoute,
  CartItem,
  CustomerProfile,
  Order,
  PaymentGatewayAvailability,
  PaymentMethod,
  Product,
  StoreSettings,
} from '../types.ts';
import { PAKISTAN_PROVINCES } from '../data/seedCatalog.ts';
import { api } from '../lib/api.ts';
import { estimateShipping, formatPkr } from '../lib/format.ts';
import { SafeImage } from '../components/SafeImage.tsx';

interface CheckoutPageProps {
  items: CartItem[];
  products: Product[];
  settings: StoreSettings;
  gateways: PaymentGatewayAvailability;
  customer: CustomerProfile | null;
  customerToken: string | null;
  onOrderCreated: (order: Order) => void;
  onNavigate: (route: AppRoute) => void;
}

export function CheckoutPage({
  items,
  products,
  settings,
  gateways,
  customer,
  customerToken,
  onOrderCreated,
  onNavigate,
}: CheckoutPageProps) {
  const [customerName, setCustomerName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [province, setProvince] = useState('Punjab');
  const [citySelection, setCitySelection] = useState(settings.shippingZones[0]?.city || 'Lahore');
  const [customCity, setCustomCity] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    gateways.cod ? 'COD' : gateways.bankTransfer ? 'BANK_TRANSFER' : 'COD'
  );
  const [paymentReference, setPaymentReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const enriched = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is { productId: string; quantity: number; product: Product } => Boolean(entry));

  const effectiveCity = citySelection === '__other__' ? customCity.trim() : citySelection;
  const subtotalPkr = enriched.reduce((sum, e) => sum + e.product.pricePkr * e.quantity, 0);
  const hasFragile = enriched.some((e) => e.product.isFragile);
  const shipping = estimateShipping(effectiveCity || settings.city, subtotalPkr, hasFragile, settings);
  const totalPkr = subtotalPkr + shipping.totalShippingPkr;

  if (enriched.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#172D29]">Your shopping bag is empty</h1>
        <p className="mt-3 text-sm text-[#52605C]">
          Add sanitary ware or ceramic products to proceed to checkout.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'shop' })}
          className="mt-6 h-12 px-7 bg-[#172D29] text-white text-xs font-semibold tracking-[0.08em] uppercase hover:bg-[#263C4A] cursor-pointer"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!effectiveCity) {
      setError('Please enter your delivery city.');
      return;
    }
    if (paymentMethod === 'SAFEPAY' && !gateways.safepayConfigured) {
      setError('Safepay is not configured on this server yet. Please choose Cash on Delivery or Bank Transfer.');
      return;
    }
    if (paymentMethod === 'PAYFAST' && !gateways.payfastConfigured) {
      setError('PayFast is not configured on this server yet. Please choose Cash on Delivery or Bank Transfer.');
      return;
    }

    setSubmitting(true);
    try {
      const { order } = await api.createOrder(
        {
          customerName: customerName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          province,
          city: effectiveCity,
          address: address.trim(),
          notes: notes.trim() || undefined,
          paymentMethod,
          paymentReference: paymentMethod === 'BANK_TRANSFER' ? paymentReference.trim() || undefined : undefined,
          items: enriched.map((e) => ({ productId: e.product.id, quantity: e.quantity })),
        },
        customerToken
      );
      onOrderCreated(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 bg-white border border-[#C7D0CF] text-sm text-[#172D29] placeholder:text-[#52605C]/65 focus:outline-none focus:border-[#172D29]';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#C7D0CF]/70">
        <p className="text-[11px] uppercase tracking-[0.12em] text-[#52605C]">Checkout · Pakistan</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl text-[#172D29]">
          Delivery &amp; Payment
        </h1>
        {!customer && (
          <p className="mt-2 text-xs text-[#52605C]">
            Checking out as a guest.{' '}
            <button
              type="button"
              onClick={() => onNavigate({ page: 'account' })}
              className="underline text-[#172D29] font-medium cursor-pointer"
            >
              Sign in
            </button>{' '}
            to save this order to your account history.
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Delivery & Payment Details */}
        <div className="lg:col-span-7 space-y-8">
          <section className="bg-white border border-[#C7D0CF]/70 p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-xl text-[#172D29]">1. Customer &amp; Delivery Address</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#172D29] mb-1.5" htmlFor="chk-name">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g., Usman Ahmed"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#172D29] mb-1.5" htmlFor="chk-phone">
                  Phone / WhatsApp Number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#172D29] mb-1.5" htmlFor="chk-email">
                Email Address (Optional — for receipt updates)
              </label>
              <input
                id="chk-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#172D29] mb-1.5" htmlFor="chk-province">
                  Province / Territory *
                </label>
                <select
                  id="chk-province"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className={inputClass}
                >
                  {PAKISTAN_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#172D29] mb-1.5" htmlFor="chk-city">
                  City *
                </label>
                <select
                  id="chk-city"
                  value={citySelection}
                  onChange={(e) => {
                    setCitySelection(e.target.value);
                    const matched = settings.shippingZones.find((z) => z.city === e.target.value);
                    if (matched) setProvince(matched.province);
                  }}
                  className={inputClass}
                >
                  {settings.shippingZones.map((zone) => (
                    <option key={zone.city} value={zone.city}>
                      {zone.city} ({formatPkr(zone.ratePkr)})
                    </option>
                  ))}
                  <option value="__other__">Other Pakistani City</option>
                </select>
              </div>
            </div>

            {citySelection === '__other__' && (
              <div>
                <label className="block text-xs font-medium text-[#172D29] mb-1.5" htmlFor="chk-custom-city">
                  Enter Your City Name *
                </label>
                <input
                  id="chk-custom-city"
                  type="text"
                  required
                  value={customCity}
                  onChange={(e) => setCustomCity(e.target.value)}
                  placeholder="e.g., Abbottabad, Bahawalpur, Sukkur"
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#172D29] mb-1.5" htmlFor="chk-address">
                Full Street Address &amp; Landmark *
              </label>
              <textarea
                id="chk-address"
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House / Plot number, Street, Phase / Sector, Block, Nearby Landmark"
                className="w-full p-3.5 bg-white border border-[#C7D0CF] text-sm text-[#172D29] placeholder:text-[#52605C]/65 focus:outline-none focus:border-[#172D29]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#172D29] mb-1.5" htmlFor="chk-notes">
                Delivery Instructions (Optional)
              </label>
              <input
                id="chk-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Site engineer contact, lift availability, preferred call window..."
                className={inputClass}
              />
            </div>
          </section>

          {/* Payment Methods */}
          <section className="bg-white border border-[#C7D0CF]/70 p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-xl text-[#172D29]">2. Payment Method</h2>

            <div className="space-y-3">
              {/* Cash on Delivery */}
              {gateways.cod && (
                <label
                  className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'COD'
                      ? 'border-[#172D29] bg-[#F5F3ED]'
                      : 'border-[#C7D0CF] bg-white hover:border-[#263C4A]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="mt-1 accent-[#172D29]"
                  />
                  <Wallet className="w-5 h-5 text-[#172D29] shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold text-[#172D29]">Cash on Delivery (COD)</p>
                    <p className="text-xs text-[#52605C] mt-0.5">
                      Pay in PKR upon inspection and delivery at your doorstep.
                    </p>
                  </div>
                </label>
              )}

              {/* Bank Transfer */}
              {gateways.bankTransfer && (
                <label
                  className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'BANK_TRANSFER'
                      ? 'border-[#172D29] bg-[#F5F3ED]'
                      : 'border-[#C7D0CF] bg-white hover:border-[#263C4A]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'BANK_TRANSFER'}
                    onChange={() => setPaymentMethod('BANK_TRANSFER')}
                    className="mt-1 accent-[#172D29]"
                  />
                  <Building2 className="w-5 h-5 text-[#172D29] shrink-0 mt-0.5" />
                  <div className="flex-1 text-sm">
                    <p className="font-semibold text-[#172D29]">Bank Transfer (Admin Verified)</p>
                    <p className="text-xs text-[#52605C] mt-0.5">
                      Direct deposit / Raast / IBFT verified by Azan Traders before dispatch.
                    </p>
                    {paymentMethod === 'BANK_TRANSFER' && (
                      <div className="mt-4 pt-3.5 border-t border-[#C7D0CF]/70 space-y-2.5 text-xs">
                        <div className="bg-white p-3 border border-[#C7D0CF]/60 space-y-1">
                          <p><span className="text-[#52605C]">Bank:</span> <strong className="text-[#172D29]">{settings.bankName}</strong></p>
                          <p><span className="text-[#52605C]">Account Title:</span> <strong className="text-[#172D29]">{settings.bankAccountTitle}</strong></p>
                          <p><span className="text-[#52605C]">Account #:</span> <strong className="text-[#172D29] tabular-nums">{settings.bankAccountNumber}</strong></p>
                          <p><span className="text-[#52605C]">IBAN:</span> <strong className="text-[#172D29] tabular-nums">{settings.bankIban}</strong></p>
                        </div>
                        <p className="text-[#52605C]">{settings.bankInstructions}</p>
                        <div>
                          <label className="block font-medium text-[#172D29] mb-1" htmlFor="bank-ref">
                            Transaction Reference / STAN (Optional now, or share via WhatsApp)
                          </label>
                          <input
                            id="bank-ref"
                            type="text"
                            value={paymentReference}
                            onChange={(e) => setPaymentReference(e.target.value)}
                            placeholder="e.g., IBFT-849201"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </label>
              )}

              {/* Safepay */}
              <div
                className={`flex items-start gap-3.5 p-4 border ${
                  gateways.safepayConfigured
                    ? paymentMethod === 'SAFEPAY'
                      ? 'border-[#172D29] bg-[#F5F3ED]'
                      : 'border-[#C7D0CF] bg-white'
                    : 'border-[#C7D0CF]/70 bg-[#ECE8DF]/40 opacity-85'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  disabled={!gateways.safepayConfigured}
                  checked={paymentMethod === 'SAFEPAY'}
                  onChange={() => setPaymentMethod('SAFEPAY')}
                  className="mt-1 accent-[#172D29]"
                />
                <CreditCard className="w-5 h-5 text-[#263C4A] shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-[#172D29]">
                    Online Card Payment — Safepay Pakistan
                  </p>
                  <p className="text-xs text-[#52605C] mt-0.5">
                    {gateways.safepayConfigured
                      ? 'Pay securely with Visa, Mastercard, or Pakistani bank card.'
                      : 'Unavailable until SAFEPAY_API_KEY and SAFEPAY_SECRET_KEY are configured in server secrets. We never simulate payments.'}
                  </p>
                </div>
              </div>

              {/* PayFast */}
              <div
                className={`flex items-start gap-3.5 p-4 border ${
                  gateways.payfastConfigured
                    ? paymentMethod === 'PAYFAST'
                      ? 'border-[#172D29] bg-[#F5F3ED]'
                      : 'border-[#C7D0CF] bg-white'
                    : 'border-[#C7D0CF]/70 bg-[#ECE8DF]/40 opacity-85'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  disabled={!gateways.payfastConfigured}
                  checked={paymentMethod === 'PAYFAST'}
                  onChange={() => setPaymentMethod('PAYFAST')}
                  className="mt-1 accent-[#172D29]"
                />
                <CreditCard className="w-5 h-5 text-[#263C4A] shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-[#172D29]">
                    Online Payment — PayFast Pakistan
                  </p>
                  <p className="text-xs text-[#52605C] mt-0.5">
                    {gateways.payfastConfigured
                      ? 'Supports debit/credit cards and local wallets via PayFast.'
                      : 'Unavailable until PAYFAST_MERCHANT_ID and PAYFAST_SECURED_KEY are configured in server secrets.'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28 bg-white border border-[#C7D0CF]/70 p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-xl text-[#172D29]">Order Summary</h2>

          <ul className="divide-y divide-[#ECE8DF] max-h-72 overflow-y-auto pr-1">
            {enriched.map(({ product, quantity }) => (
              <li key={product.id} className="py-3 flex items-center gap-3.5">
                <div className="w-16 h-14 bg-[#ECE8DF] shrink-0 overflow-hidden">
                  <SafeImage src={product.images[0]} alt={product.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-[#172D29] line-clamp-1">{product.name}</p>
                  <p className="text-[11px] text-[#52605C] tabular-nums">
                    {product.sku} · Qty {quantity}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#172D29] tabular-nums shrink-0">
                  {formatPkr(product.pricePkr * quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-[#C7D0CF]/70 space-y-2.5 text-sm">
            <div className="flex justify-between text-[#52605C]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#172D29]">{formatPkr(subtotalPkr)}</span>
            </div>
            <div className="flex justify-between text-[#52605C]">
              <span>Delivery ({effectiveCity || 'Pakistan'})</span>
              <span className="tabular-nums text-[#172D29]">
                {shipping.isFree ? 'Free' : formatPkr(shipping.shippingPkr)}
              </span>
            </div>
            {!shipping.isFree && shipping.fragileHandlingPkr > 0 && (
              <div className="flex justify-between text-[#52605C]">
                <span>Fragile Sanitary Ware Crating</span>
                <span className="tabular-nums text-[#172D29]">{formatPkr(shipping.fragileHandlingPkr)}</span>
              </div>
            )}
            <div className="pt-3 border-t border-[#ECE8DF] flex justify-between font-semibold text-[#172D29] text-base">
              <span>Total Payable</span>
              <span className="tabular-nums">{formatPkr(totalPkr)}</span>
            </div>
          </div>

          <div className="space-y-2 text-[11px] text-[#52605C]">
            <p className="flex items-center gap-2">
              <Truck className="w-3.5 h-3.5 text-[#172D29]" />
              <span>Estimated dispatch window: {shipping.estimatedDays}</span>
            </p>
            {hasFragile && (
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#172D29]" />
                <span>Includes reinforced handling for fragile ceramics &amp; stone.</span>
              </p>
            )}
            <p className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-[#172D29]" />
              <span>Totals are verified and recalculated securely by our server.</span>
            </p>
          </div>

          {error && (
            <div role="alert" className="p-3 bg-[#7A2E2E]/10 border border-[#7A2E2E]/30 text-xs text-[#7A2E2E]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 bg-[#172D29] text-white text-xs font-semibold tracking-[0.08em] uppercase hover:bg-[#263C4A] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting ? 'Confirming Order...' : `Place Order · ${formatPkr(totalPkr)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
