import type { AppRoute, Category, Product } from '../types.ts';
import { ProductCard } from '../components/ProductCard.tsx';

interface WishlistPageProps {
  products: Product[];
  categories: Category[];
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onNavigate: (route: AppRoute) => void;
}

export function WishlistPage({
  products,
  categories,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}: WishlistPageProps) {
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const saved = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-12">
      <div className="pb-6 border-b border-[#C7D0CF]/70">
        <p className="text-[11px] uppercase tracking-[0.12em] text-[#52605C]">Saved Selection</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl text-[#172D29]">Your Wishlist</h1>
        <p className="mt-2 text-sm text-[#52605C] tabular-nums">
          {saved.length} saved item{saved.length === 1 ? '' : 's'}
        </p>
      </div>

      {saved.length === 0 ? (
        <div className="py-20 text-center bg-white border border-[#C7D0CF]/60 mt-8">
          <h2 className="font-display text-2xl text-[#172D29]">No saved items yet</h2>
          <p className="mt-2 text-sm text-[#52605C]">
            Save commodes, basins, tiles, or fixtures while planning your bathroom renovation.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'shop' })}
            className="mt-6 h-11 px-6 bg-[#172D29] text-white text-xs font-semibold tracking-[0.06em] uppercase hover:bg-[#263C4A] cursor-pointer"
          >
            Browse Showroom
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {saved.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              category={categoryById.get(product.categoryId)}
              isWishlisted={true}
              onToggleWishlist={onToggleWishlist}
              onViewDetails={(slug) => onNavigate({ page: 'product', slug })}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </div>
  );
}
