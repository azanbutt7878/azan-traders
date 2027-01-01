import { Minus, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import type { CartItem, Product, StoreSettings } from '../types.ts';
import { estimateShipping, formatPkr } from '../lib/format.ts';
import { SafeImage } from './SafeImage.tsx';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: () => void;
  onContinueShopping: () => void;
}

export function CartDrawer({
  open,
  items,
  products,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  onContinueShopping,
}: CartDrawerProps) {
  if (!open) return null;

  const enriched = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is { productId: string; quantity: number; product: Product } => Boolean(entry));

  const subtotalPkr = enriched.reduce((sum, entry) => sum + entry.product.pricePkr * entry.quantity, 0);
  const hasFragile = enriched.some((entry) => entry.product.isFragile);
  const shipping = estimateShipping(settings.city, subtotalPkr, hasFragile, settings);
  const remainingForFree = Math.max(0, settings.freeDeliveryThresholdPkr - subtotalPkr);
  const totalPkr = subtotalPkr + shipping.totalShippingPkr;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-[#172D29]/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-md bg-[#F5F3ED] h-full flex flex-col border-l border-[#C7D0CF]">
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#C7D0CF]/70 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl text-[#172D29]">Shopping Bag</h2>
            <p className="text-xs text-[#52605C] mt-0.5 tabular-nums">
              {enriched.reduce((s, e) => s + e.quantity, 0)} item{enriched.length === 1 && enriched[0].quantity === 1 ? '' : 's'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="w-10 h-10 flex items-center justify-center text-[#172D29] hover:bg-[#F5F3ED] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {enriched.length > 0 && settings.freeDeliveryThresholdPkr > 0 && (
          <div className="px-6 py-3 bg-[#172D29] text-[#F5F3ED] text-xs">
            {remainingForFree === 0 ? (
              <p className="text-[#D6C4A5]">Your order qualifies for complimentary standard delivery across Pakistan.</p>
            ) : (
              <p>
                Add <span className="text-[#D6C4A5] font-semibold tabular-nums">{formatPkr(remainingForFree)}</span> more for free delivery.
              </p>
            )}
          </div>
        )}

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {enriched.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <p className="font-display text-xl text-[#172D29]">Your bag is empty</p>
              <p className="mt-2 text-sm text-[#52605C] max-w-xs">
                Explore our ceramic commodes, floating vanities, basins, and brushed brass fittings.
              </p>
              <button
                type="button"
                onClick={onContinueShopping}
                className="mt-6 h-11 px-6 bg-[#172D29] text-white text-xs font-medium tracking-[0.06em] uppercase hover:bg-[#263C4A] transition-colors cursor-pointer"
              >
                Explore Showroom
              </button>
            </div>
          ) : (
            enriched.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="bg-white border border-[#C7D0CF]/60 p-3.5 flex gap-3.5"
              >
                <div className="w-24 h-20 bg-[#ECE8DF] shrink-0 overflow-hidden">
                  <SafeImage src={product.images[0]} alt={product.name} />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-[0.05em] text-[#52605C] truncate">
                        {product.sku}
                      </p>
                      <h3 className="text-sm font-medium text-[#172D29] leading-snug line-clamp-2">
                        {product.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(product.id)}
                      aria-label={`Remove ${product.name}`}
                      className="text-[#52605C] hover:text-[#7A2E2E] p-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-[#C7D0CF]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(product.id, quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 flex items-center justify-center text-[#172D29] hover:bg-[#F5F3ED] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-xs font-semibold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={quantity >= product.stock}
                        onClick={() => onUpdateQty(product.id, quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-8 h-8 flex items-center justify-center text-[#172D29] hover:bg-[#F5F3ED] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#172D29] tabular-nums">
                      {formatPkr(product.pricePkr * quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary Footer */}
        {enriched.length > 0 && (
          <div className="p-6 bg-white border-t border-[#C7D0CF]/70 space-y-3">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-[#52605C]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#172D29]">{formatPkr(subtotalPkr)}</span>
              </div>
              <div className="flex items-center justify-between text-[#52605C]">
                <span>Est. Delivery ({settings.city})</span>
                <span className="tabular-nums text-[#172D29]">
                  {shipping.isFree ? 'Free' : formatPkr(shipping.shippingPkr)}
                </span>
              </div>
              {!shipping.isFree && shipping.fragileHandlingPkr > 0 && (
                <div className="flex items-center justify-between text-[#52605C]">
                  <span>Fragile Ceramic Crating</span>
                  <span className="tabular-nums text-[#172D29]">{formatPkr(shipping.fragileHandlingPkr)}</span>
                </div>
              )}
              <div className="pt-2.5 border-t border-[#ECE8DF] flex items-center justify-between font-semibold text-[#172D29]">
                <span>Estimated Total</span>
                <span className="text-base tabular-nums">{formatPkr(totalPkr)}</span>
              </div>
            </div>

            {hasFragile && (
              <div className="flex items-start gap-2 text-[11px] text-[#52605C]">
                <ShieldCheck className="w-4 h-4 text-[#172D29] shrink-0 mt-0.5" />
                <span>Exact city-specific rate &amp; fragile sanitary ware protection are calculated at checkout.</span>
              </div>
            )}

            <button
              type="button"
              onClick={onCheckout}
              className="w-full h-12 bg-[#172D29] text-white text-xs font-semibold tracking-[0.08em] uppercase hover:bg-[#263C4A] transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
