import { useState } from 'react';
import {
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  ZoomIn,
  X,
} from 'lucide-react';
import type { AppRoute, Category, Product, StoreSettings } from '../types.ts';
import { buildWhatsAppUrl, formatPkr, getStockLabel, getStockStatus } from '../lib/format.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { ProductCard } from '../components/ProductCard.tsx';

interface ProductDetailPageProps {
  product: Product;
  categories: Category[];
  allProducts: Product[];
  settings: StoreSettings;
  isWishlisted: boolean;
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, qty: number) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ProductDetailPage({
  product,
  categories,
  allProducts,
  settings,
  isWishlisted,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}: ProductDetailPageProps) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const category = categories.find((c) => c.id === product.categoryId);
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const stockStatus = getStockStatus(product);
  const outOfStock = stockStatus === 'out_of_stock';
  const activeImage = product.images[activeImageIdx] || product.images[0];

  const related = allProducts
    .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 3);

  const whatsAppHref = buildWhatsAppUrl(settings.whatsappNumber, { product });

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#52605C] mb-8">
        <button type="button" onClick={() => onNavigate({ page: 'home' })} className="hover:text-[#172D29] cursor-pointer">
          Home
        </button>
        <span aria-hidden="true">/</span>
        {category && (
          <>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop', category: category.slug })}
              className="hover:text-[#172D29] cursor-pointer"
            >
              {category.name}
            </button>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="text-[#172D29]">{product.name}</span>
      </nav>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Sticky Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-28 space-y-4">
          <div className="relative aspect-[4/3] bg-white border border-[#C7D0CF]/70 overflow-hidden group">
            <SafeImage
              src={activeImage}
              alt={`${product.name} view ${activeImageIdx + 1}`}
              loading="eager"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom photograph"
              className="absolute bottom-4 right-4 h-10 px-3.5 bg-white/95 hover:bg-white border border-[#C7D0CF] text-[#172D29] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
              <span>Zoom</span>
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`Show image ${idx + 1}`}
                  className={`aspect-[4/3] overflow-hidden border-2 transition-colors cursor-pointer bg-[#ECE8DF] ${
                    idx === activeImageIdx ? 'border-[#172D29]' : 'border-transparent hover:border-[#C7D0CF]'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.name} thumbnail ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase & Specification Module */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border-b border-[#C7D0CF]/70 pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.08em] text-[#52605C]">
              <span>{category?.name || 'Sanitary Ware'}</span>
              <span aria-hidden="true">·</span>
              <span>{product.subcategory}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">SKU: {product.sku}</span>
            </div>

            <h1 className="mt-3 font-display text-3xl sm:text-[36px] leading-[1.15] text-[#172D29]">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-[#172D29] tabular-nums">
                {formatPkr(product.pricePkr)}
              </span>
              {product.compareAtPricePkr && product.compareAtPricePkr > product.pricePkr && (
                <span className="text-sm text-[#52605C] line-through tabular-nums">
                  {formatPkr(product.compareAtPricePkr)}
                </span>
              )}
            </div>

            <div className="mt-2.5 flex items-center gap-2 text-xs">
              <span
                className={`font-semibold ${
                  stockStatus === 'out_of_stock'
                    ? 'text-[#7A2E2E]'
                    : stockStatus === 'low_stock'
                    ? 'text-[#856228]'
                    : 'text-[#172D29]'
                }`}
              >
                {getStockLabel(product)}
              </span>
              {product.isDemo && (
                <>
                  <span aria-hidden="true" className="text-[#52605C]">·</span>
                  <span className="text-[#52605C]">Demo listing — replace in Admin Console</span>
                </>
              )}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#52605C]">
              {product.description || product.shortDescription}
            </p>
          </div>

          {/* Quantity & Primary Actions */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#172D29]/30 bg-white h-12">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-11 h-full flex items-center justify-center text-[#172D29] hover:bg-[#F5F3ED] disabled:opacity-35 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  disabled={outOfStock || quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  aria-label="Increase quantity"
                  className="w-11 h-full flex items-center justify-center text-[#172D29] hover:bg-[#F5F3ED] disabled:opacity-35 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onAddToCart(product, quantity)}
                className={`flex-1 h-12 px-6 text-xs font-semibold tracking-[0.08em] uppercase inline-flex items-center justify-center gap-2 transition-colors ${
                  outOfStock
                    ? 'bg-[#ECE8DF] text-[#52605C] cursor-not-allowed'
                    : 'bg-[#172D29] text-white hover:bg-[#263C4A] cursor-pointer'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className="w-12 h-12 bg-white border border-[#172D29]/30 hover:border-[#172D29] flex items-center justify-center cursor-pointer"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isWishlisted ? 'fill-[#172D29] text-[#172D29]' : 'text-[#172D29] stroke-[1.6]'
                  }`}
                />
              </button>
            </div>

            <a
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 border border-[#263C4A] text-[#263C4A] hover:bg-[#263C4A] hover:text-white transition-colors text-xs font-semibold tracking-[0.06em] uppercase inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Inquire on WhatsApp (Includes SKU &amp; Link)</span>
            </a>
          </div>

          {/* Delivery Notes */}
          <div className="bg-white border border-[#C7D0CF]/70 p-4 space-y-2.5 text-xs text-[#52605C]">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#172D29] shrink-0 mt-0.5" />
              <span>
                Pakistan-wide delivery available. Free standard shipping on orders over{' '}
                <strong className="text-[#172D29] tabular-nums">{formatPkr(settings.freeDeliveryThresholdPkr)}</strong>.
              </span>
            </div>
            {product.isFragile && (
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#172D29] shrink-0 mt-0.5" />
                <span>Fragile ceramic / stone item — dispatched with protective wooden/foam crating.</span>
              </div>
            )}
          </div>

          {/* Core Attributes & Specifications Table */}
          <div className="pt-2">
            <h2 className="font-display text-xl text-[#172D29] mb-4">Product Specifications</h2>
            <dl className="divide-y divide-[#C7D0CF]/60 border-y border-[#C7D0CF]/60 text-sm">
              {[
                { label: 'Dimensions', value: product.dimensions },
                { label: 'Material', value: product.material },
                { label: 'Colour', value: product.color },
                { label: 'Finish', value: product.finish },
                { label: 'Warranty', value: product.warranty },
                ...product.specifications,
              ]
                .filter((row) => row.value)
                .map((row) => (
                  <div key={row.label} className="py-3 grid grid-cols-12 gap-4">
                    <dt className="col-span-5 text-xs uppercase tracking-[0.04em] text-[#52605C]">
                      {row.label}
                    </dt>
                    <dd className="col-span-7 text-[#172D29] font-medium">{row.value}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-[#C7D0CF]/70">
          <h2 className="font-display text-2xl sm:text-3xl text-[#172D29] mb-7">
            Related Selections
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                category={categoryById.get(item.categoryId)}
                isWishlisted={wishlist.includes(item.id)}
                onToggleWishlist={onToggleWishlist}
                onViewDetails={(slug) => {
                  setActiveImageIdx(0);
                  setQuantity(1);
                  onNavigate({ page: 'product', slug });
                }}
                onAddToCart={(p) => onAddToCart(p, 1)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Lightbox */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product photograph"
          className="fixed inset-0 z-50 bg-[#172D29]/90 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom view"
            className="absolute top-5 right-5 w-11 h-11 bg-white text-[#172D29] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-5xl max-h-[85vh] w-full flex items-center justify-center overflow-hidden bg-white p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <SafeImage
              src={activeImage}
              alt={product.name}
              className="max-h-[80vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
