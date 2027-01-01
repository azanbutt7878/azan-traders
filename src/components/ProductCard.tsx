import { Heart, ShoppingBag, Eye } from 'lucide-react';
import type { Category, Product } from '../types.ts';
import { formatPkr, getStockLabel, getStockStatus } from '../lib/format.ts';
import { SafeImage } from './SafeImage.tsx';

interface ProductCardProps {
  product: Product;
  category?: Category;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onViewDetails: (slug: string) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({
  product,
  category,
  isWishlisted,
  onToggleWishlist,
  onViewDetails,
  onAddToCart,
}: ProductCardProps) {
  const stockStatus = getStockStatus(product);
  const stockLabel = getStockLabel(product);
  const outOfStock = stockStatus === 'out_of_stock';

  return (
    <article className="group flex flex-col">
      {/* Full-Bleed Edge-to-Edge Image Frame — Zero Boxy White Border */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#ECE8DF]">
        <button
          type="button"
          onClick={() => onViewDetails(product.slug)}
          className="absolute inset-0 w-full h-full block text-left cursor-pointer"
          aria-label={`View details for ${product.name}`}
        >
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-9 h-9 bg-[#F5F3ED]/90 hover:bg-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isWishlisted ? 'fill-[#10211D] text-[#10211D]' : 'text-[#10211D] stroke-[1.6]'
            }`}
          />
        </button>
      </div>

      {/* Borderless Editorial Metadata Sitting Directly on Warm Ivory */}
      <div className="pt-4 pb-5 flex flex-col flex-1 border-b border-[#10211D]/18">
        <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.06em] uppercase text-[#3E4D49]">
          <span className="truncate">{category?.name || product.subcategory}</span>
          <span className="shrink-0 tabular-nums">{product.sku}</span>
        </div>

        <button
          type="button"
          onClick={() => onViewDetails(product.slug)}
          className="mt-1.5 text-left cursor-pointer"
        >
          <h3 className="font-display text-[18px] font-semibold leading-snug text-[#10211D] group-hover:text-[#263C4A] transition-colors line-clamp-2">
            {product.name}
          </h3>
        </button>

        <div className="mt-1.5 flex items-center gap-2 text-xs text-[#3E4D49]">
          <span
            className={
              stockStatus === 'out_of_stock'
                ? 'text-[#7A2E2E] font-medium'
                : stockStatus === 'low_stock'
                ? 'text-[#7D581F] font-medium'
                : 'text-[#10211D]'
            }
          >
            {stockLabel}
          </span>
          {product.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span>Demo Item</span>
            </>
          )}
        </div>

        <div className="mt-auto pt-3 flex items-baseline justify-between gap-3">
          <span className="text-[15px] font-semibold text-[#10211D] tabular-nums">
            {formatPkr(product.pricePkr)}
          </span>
          {product.compareAtPricePkr && product.compareAtPricePkr > product.pricePkr && (
            <span className="text-xs text-[#3E4D49] line-through tabular-nums">
              {formatPkr(product.compareAtPricePkr)}
            </span>
          )}
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(product.slug)}
            className="h-10 px-3 border border-[#10211D]/30 text-[#10211D] text-xs font-medium tracking-wide hover:border-[#10211D] hover:bg-white transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 stroke-[1.6]" />
            <span>View Details</span>
          </button>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onAddToCart(product)}
            className={`h-10 px-3 text-xs font-medium tracking-wide flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              outOfStock
                ? 'bg-[#ECE8DF] text-[#3E4D49] cursor-not-allowed'
                : 'bg-[#10211D] text-white hover:bg-[#263C4A] cursor-pointer'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 stroke-[1.6]" />
            <span>{outOfStock ? 'Unavailable' : 'Add to Cart'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
