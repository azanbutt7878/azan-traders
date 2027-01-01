import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { AppRoute, Category, Product } from '../types.ts';
import { ProductCard } from '../components/ProductCard.tsx';

interface ShopPageProps {
  categories: Category[];
  products: Product[];
  route: Extract<AppRoute, { page: 'shop' }>;
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ShopPage({
  categories,
  products,
  route,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}: ShopPageProps) {
  const [searchTerm, setSearchTerm] = useState(route.search || '');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'newest'>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);

  const activeCategory = categories.find((c) => c.slug === route.category);
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (activeCategory) {
      list = list.filter((p) => p.categoryId === activeCategory.id);
    }
    if (route.subcategory && route.subcategory !== 'All') {
      list = list.filter((p) => p.subcategory.toLowerCase() === route.subcategory!.toLowerCase());
    }
    if (route.filter === 'best') list = list.filter((p) => p.isBestSeller);
    if (route.filter === 'new') list = list.filter((p) => p.isNewArrival);
    if (route.filter === 'featured') list = list.filter((p) => p.isFeatured);

    const q = (searchTerm || route.search || '').trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.finish.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q)
      );
    }

    const min = minPrice ? Number(minPrice) : NaN;
    const max = maxPrice ? Number(maxPrice) : NaN;
    if (Number.isFinite(min)) list = list.filter((p) => p.pricePkr >= min);
    if (Number.isFinite(max)) list = list.filter((p) => p.pricePkr <= max);
    if (inStockOnly) list = list.filter((p) => p.stock > 0);

    switch (sortBy) {
      case 'price_asc':
        list.sort((a, b) => a.pricePkr - b.pricePkr);
        break;
      case 'price_desc':
        list.sort((a, b) => b.pricePkr - a.pricePkr);
        break;
      case 'newest':
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      default:
        list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
        break;
    }
    return list;
  }, [products, activeCategory, route.subcategory, route.filter, route.search, searchTerm, minPrice, maxPrice, inStockOnly, sortBy]);

  const clearFilters = () => {
    setSearchTerm('');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setSortBy('featured');
    onNavigate({ page: 'shop', category: route.category });
  };

  const pageHeading = activeCategory
    ? activeCategory.name
    : route.filter === 'best'
    ? 'Best Sellers'
    : route.filter === 'new'
    ? 'New Arrivals'
    : route.filter === 'featured'
    ? 'Featured Collection'
    : 'All Sanitary Ware & Ceramics';

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-12">
      {/* Page Header */}
      <div className="pb-8 border-b border-[#C7D0CF]/70">
        <div className="flex items-center gap-2 text-xs text-[#52605C]">
          <button type="button" onClick={() => onNavigate({ page: 'home' })} className="hover:text-[#172D29] cursor-pointer">
            Home
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#172D29]">{activeCategory ? activeCategory.name : 'Shop'}</span>
        </div>
        <h1 className="mt-3 font-display text-3xl sm:text-4xl text-[#172D29]">{pageHeading}</h1>
        <p className="mt-2 text-sm text-[#52605C] max-w-2xl">
          {activeCategory?.description ||
            'Browse architectural ceramics, rimless commodes, floating vanity units, basins, faucets, showers, tiles, and accessories. All prices shown in PKR.'}
        </p>

        {/* Horizontal Category Strip */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'shop' })}
            className={`h-9 px-4 text-xs font-medium tracking-wide whitespace-nowrap transition-colors border cursor-pointer ${
              !route.category
                ? 'bg-[#172D29] text-white border-[#172D29]'
                : 'bg-white text-[#172D29] border-[#C7D0CF] hover:border-[#172D29]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate({ page: 'shop', category: cat.slug })}
              className={`h-9 px-4 text-xs font-medium tracking-wide whitespace-nowrap transition-colors border cursor-pointer ${
                route.category === cat.slug
                  ? 'bg-[#172D29] text-white border-[#172D29]'
                  : 'bg-white text-[#172D29] border-[#C7D0CF] hover:border-[#172D29]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Subcategory Underline Selector */}
        {activeCategory && activeCategory.subcategories.length > 0 && (
          <div className="mt-5 flex items-center gap-5 overflow-x-auto border-t border-[#ECE8DF] pt-4">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop', category: activeCategory.slug })}
              className={`text-xs font-medium pb-1 whitespace-nowrap border-b-2 cursor-pointer ${
                !route.subcategory
                  ? 'text-[#172D29] border-[#263C4A]'
                  : 'text-[#52605C] border-transparent hover:text-[#172D29]'
              }`}
            >
              All {activeCategory.name}
            </button>
            {activeCategory.subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => onNavigate({ page: 'shop', category: activeCategory.slug, subcategory: sub })}
                className={`text-xs font-medium pb-1 whitespace-nowrap border-b-2 cursor-pointer ${
                  route.subcategory === sub
                    ? 'text-[#172D29] border-[#263C4A]'
                    : 'text-[#52605C] border-transparent hover:text-[#172D29]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="py-5 border-b border-[#C7D0CF]/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#52605C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, SKU, finish..."
              className="w-full h-10 pl-9 pr-3 bg-white border border-[#C7D0CF] text-xs text-[#172D29] placeholder:text-[#52605C]/70"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#52605C] hidden sm:block" />
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min PKR"
              className="w-28 h-10 px-3 bg-white border border-[#C7D0CF] text-xs text-[#172D29] tabular-nums"
            />
            <span className="text-xs text-[#52605C]">–</span>
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max PKR"
              className="w-28 h-10 px-3 bg-white border border-[#C7D0CF] text-xs text-[#172D29] tabular-nums"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#172D29] cursor-pointer select-none px-1">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#172D29] w-4 h-4"
            />
            <span>In Stock Only</span>
          </label>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4">
          <span className="text-xs text-[#52605C] tabular-nums">
            {filteredProducts.length} product{filteredProducts.length === 1 ? '' : 's'}
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort products"
            className="h-10 px-3 bg-white border border-[#C7D0CF] text-xs text-[#172D29]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest First</option>
          </select>
          {(searchTerm || minPrice || maxPrice || inStockOnly || route.search) && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-10 px-3 text-xs text-[#263C4A] hover:text-[#172D29] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="py-20 text-center bg-white border border-[#C7D0CF]/60 mt-8">
          <h2 className="font-display text-2xl text-[#172D29]">No matching products</h2>
          <p className="mt-2 text-sm text-[#52605C]">
            Try broadening your search, adjusting the price range, or exploring another department.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-6 h-11 px-6 bg-[#172D29] text-white text-xs font-semibold tracking-[0.06em] uppercase hover:bg-[#263C4A] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              category={categoryById.get(product.categoryId)}
              isWishlisted={wishlist.includes(product.id)}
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
