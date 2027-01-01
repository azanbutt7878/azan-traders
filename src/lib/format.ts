import type { Product, StockStatus, StoreSettings } from '../types.ts';

export function formatPkr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `PKR ${safe.toLocaleString('en-PK')}`;
}

export function getStockStatus(product: Product): StockStatus {
  if (product.stock <= 0) return 'out_of_stock';
  if (product.stock <= product.lowStockThreshold) return 'low_stock';
  return 'in_stock';
}

export function getStockLabel(product: Product): string {
  const status = getStockStatus(product);
  if (status === 'out_of_stock') return 'Out of Stock';
  if (status === 'low_stock') return `Low Stock (${product.stock} left)`;
  return 'In Stock';
}

export function buildWhatsAppUrl(
  whatsappNumber: string,
  options?: { product?: Product; customMessage?: string }
): string {
  const digits = (whatsappNumber || '923000000000').replace(/\D/g, '') || '923000000000';
  let text = options?.customMessage;
  if (!text && options?.product) {
    const productUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?product=${encodeURIComponent(options.product.slug)}`
        : '';
    text = `Assalam-o-Alaikum Azan Traders, I would like to inquire about:\n\nProduct: ${options.product.name}\nSKU: ${options.product.sku}\nPrice: ${formatPkr(options.product.pricePkr)}\nLink: ${productUrl}`;
  } else if (!text) {
    text = 'Assalam-o-Alaikum Azan Traders, I would like assistance with your sanitary ware and ceramics collection.';
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function estimateShipping(
  city: string,
  subtotalPkr: number,
  hasFragile: boolean,
  settings: StoreSettings
): { shippingPkr: number; fragileHandlingPkr: number; totalShippingPkr: number; isFree: boolean; estimatedDays: string } {
  const normalizedCity = city.trim().toLowerCase();
  const zone = settings.shippingZones.find((z) => z.city.toLowerCase() === normalizedCity);
  const estimatedDays = zone?.estimatedDays || '3–6 Business Days';

  if (subtotalPkr === 0) {
    return { shippingPkr: 0, fragileHandlingPkr: 0, totalShippingPkr: 0, isFree: false, estimatedDays };
  }
  if (settings.freeDeliveryThresholdPkr > 0 && subtotalPkr >= settings.freeDeliveryThresholdPkr) {
    return { shippingPkr: 0, fragileHandlingPkr: 0, totalShippingPkr: 0, isFree: true, estimatedDays };
  }

  const shippingPkr = zone ? zone.ratePkr : settings.defaultShippingRatePkr;
  const fragileHandlingPkr = hasFragile
    ? zone
      ? zone.fragileSurchargePkr
      : settings.defaultFragileSurchargePkr
    : 0;

  return {
    shippingPkr,
    fragileHandlingPkr,
    totalShippingPkr: shippingPkr + fragileHandlingPkr,
    isFree: false,
    estimatedDays,
  };
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
