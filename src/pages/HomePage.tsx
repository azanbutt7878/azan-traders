import { useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import type { AppRoute, Category, Product, StoreSettings } from '../types.ts';
import { buildWhatsAppUrl } from '../lib/format.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ScrollCommodeShowcase } from '../components/ScrollCommodeShowcase.tsx';

interface HomePageProps {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onNavigate: (route: AppRoute) => void;
}

const SERVICE_STANDARDS = [
  {
    index: '01',
    title: 'Nationwide Delivery',
    detail: 'Scheduled dispatch to major cities and building sites across Pakistan.',
  },
  {
    index: '02',
    title: 'Fragile Ware Crating',
    detail: 'Reinforced protective packing for ceramic commodes, basins, and slabs.',
  },
  {
    index: '03',
    title: 'Verified Payments',
    detail: 'Cash on Delivery and bank transfer with showroom confirmation.',
  },
  {
    index: '04',
    title: 'Showroom Guidance',
    detail: 'Direct WhatsApp assistance on dimensions, SKUs, and rough-in specs.',
  },
] as const;

export function HomePage({
  settings,
  categories,
  products,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}: HomePageProps) {
  const [activeShowcase, setActiveShowcase] = useState<'featured' | 'best' | 'new'>('featured');

  const safeProducts = Array.isArray(products) ? products : [];
  const safeCategories = Array.isArray(categories) ? categories : [];
  const categoryById = new Map(safeCategories.map((c) => [c.id, c]));

  const showcaseProducts =
    activeShowcase === 'best'
      ? safeProducts.filter((p) => p.isBestSeller)
      : activeShowcase === 'new'
      ? safeProducts.filter((p) => p.isNewArrival)
      : safeProducts.filter((p) => p.isFeatured);

  const displayedProducts = (showcaseProducts.length > 0 ? showcaseProducts : safeProducts).slice(0, 6);

  // Split headline cleanly at comma for intentional editorial rhythm when applicable
  const headlineParts = settings.heroHeadline.includes(',')
    ? settings.heroHeadline.split(',').map((s) => s.trim())
    : [settings.heroHeadline];

  return (
    <div className="w-full">
      {/* 1. Full-Bleed Edge-to-Edge Hero — Zero Side Borders on Full Screen */}
      <section className="relative w-full min-h-[500px] sm:min-h-[580px] lg:min-h-[640px] flex items-end lg:items-center overflow-hidden bg-[#10211D]">
        <SafeImage
          src={settings.heroImage}
          alt="Azan Traders architectural bathroom showroom"
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0D1A17]/92 via-[#0D1A17]/50 to-[#0D1A17]/15 lg:bg-gradient-to-r lg:from-[#0D1A17]/88 lg:via-[#0D1A17]/52 lg:to-transparent"
        />

        <div className="relative z-10 w-full px-6 sm:px-10 lg:px-16 py-12 sm:py-16">
          <div className="max-w-xl animate-fade-up">
              <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 pb-3 border-b border-[#D6C4A5]/45">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#F5F3ED]">
                  {settings.brandName} · Pakistan
                </p>
                {settings.urduBrandName && (
                  <>
                    <span aria-hidden="true" className="text-[#D6C4A5]/60">·</span>
                    <span dir="rtl" lang="ur" className="font-urdu text-base text-[#D6C4A5] leading-none">
                      {settings.urduBrandName}
                    </span>
                  </>
                )}
              </div>

              <h1 className="mt-5 font-display text-[clamp(2.1rem,3.8vw,3.15rem)] leading-[1.1] font-semibold text-white text-balance">
                {headlineParts.length === 2 ? (
                  <>
                    <span className="block">{headlineParts[0]},</span>
                    <span className="block text-[#D6C4A5] italic font-normal mt-0.5">
                      {headlineParts[1]}
                    </span>
                  </>
                ) : (
                  settings.heroHeadline
                )}
              </h1>

              <p className="mt-4 text-[14px] sm:text-[15px] leading-[1.65] text-[#F2EFE9] max-w-md">
                {settings.heroSubtitle}
              </p>

              {settings.urduTagline && (
                <p
                  dir="rtl"
                  lang="ur"
                  className="mt-3 font-urdu text-base text-[#D6C4A5] text-right sm:text-left"
                >
                  {settings.urduTagline}
                </p>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop' })}
                  className="h-11 px-6 bg-[#D6C4A5] text-[#10211D] text-xs font-semibold tracking-[0.06em] uppercase hover:bg-white transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop', filter: 'featured' })}
                  className="h-11 px-5 border border-[#F5F3ED]/75 text-white text-xs font-medium tracking-[0.06em] uppercase hover:bg-[#F5F3ED] hover:text-[#10211D] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Explore Collection
                </button>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Ruled Service Standards Ledger */}
      <section className="w-full bg-[#F5F3ED] border-y border-[#10211D]/15">
        <div className="w-full px-6 sm:px-10 lg:px-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[#10211D]/12">
            {SERVICE_STANDARDS.map((item) => (
              <div key={item.index} className="py-5 sm:px-6 first:sm:pl-0 last:sm:pr-0">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-[11px] font-medium tabular-nums text-[#3E4D49]">
                    {item.index}
                  </span>
                  <h2 className="text-[13px] font-semibold text-[#10211D] tracking-[0.01em]">
                    {item.title}
                  </h2>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#3E4D49] pl-6">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 1.5 Photorealistic Scroll-Driven Rimless Commode Showcase */}
      <ScrollCommodeShowcase onNavigate={onNavigate} />

      {/* 2. Shop by Architectural Category — Full-Width Edge-to-Edge Plates */}
      <section className="w-full px-6 sm:px-10 lg:px-16 pt-16 sm:pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#172D29]/20">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#3E4D49]">
              Departments
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-[32px] font-semibold text-[#10211D]">
              Showroom Categories
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'shop' })}
            className="text-xs font-semibold tracking-[0.06em] uppercase text-[#10211D] hover:text-[#263C4A] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer pb-0.5 border-b border-[#10211D]/40 hover:border-[#263C4A]"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {safeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate({ page: 'shop', category: cat.slug })}
              className="group relative aspect-[4/3] w-full overflow-hidden bg-[#10211D] text-left cursor-pointer"
            >
              <SafeImage
                src={cat.image}
                alt={cat.name}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0D1A17]/88 via-[#0D1A17]/20 to-transparent"
              />
              <div className="relative z-10 h-full p-4 sm:p-5 flex items-end justify-between gap-2">
                <h3 className="font-display text-[19px] font-medium text-white truncate">
                  {cat.name}
                </h3>
                <ArrowRight className="w-4 h-4 text-[#D6C4A5] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Curated Collection Showcase */}
      <section className="w-full px-6 sm:px-10 lg:px-16 pt-20 pb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-5 border-b border-[#172D29]/20">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#3E4D49]">
              Curated Selection
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-[32px] font-semibold text-[#10211D]">
              Signature Sanitary Ware
            </h2>
          </div>

          <div role="tablist" aria-label="Product showcase filters" className="flex items-center gap-6 overflow-x-auto">
            {(
              [
                { id: 'featured', label: 'Featured' },
                { id: 'best', label: 'Best Sellers' },
                { id: 'new', label: 'New Arrivals' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={activeShowcase === tab.id}
                onClick={() => setActiveShowcase(tab.id)}
                className={`pb-2 text-xs font-semibold tracking-[0.06em] uppercase whitespace-nowrap transition-colors border-b-2 cursor-pointer ${
                  activeShowcase === tab.id
                    ? 'text-[#10211D] border-[#10211D]'
                    : 'text-[#3E4D49] border-transparent hover:text-[#10211D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-4 text-xs text-[#3E4D49]">
          Displayed items marked as Demo Item represent sample showroom pricing until your live inventory is uploaded via the Admin Console.
        </p>

        {displayedProducts.length > 0 ? (
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedProducts.map((product) => (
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
        ) : (
          <div className="mt-7 py-14 text-center border-y border-[#10211D]/15 text-sm text-[#3E4D49]">
            No products are currently listed. Add products from the Admin Console to display them here.
          </div>
        )}
      </section>

      {/* 4. Full-Width Editorial Bathroom Inspiration Banner */}
      <section className="w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#10211D] overflow-hidden">
          <div className="lg:col-span-7 relative min-h-[340px] lg:min-h-[480px]">
            <SafeImage
              src={settings.secondaryBannerImage}
              alt={settings.secondaryBannerTitle}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12 flex flex-col justify-center text-[#F5F3ED]">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#D6C4A5]">
              Bathroom Inspiration
            </p>
            <h2 className="mt-3 font-display text-2xl sm:text-[30px] leading-[1.2] font-semibold text-white text-balance">
              {settings.secondaryBannerTitle}
            </h2>
            <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-[#E6E2D9]">
              {settings.secondaryBannerSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'shop', category: 'vanity-units' })}
                className="h-11 px-6 bg-[#D6C4A5] text-[#10211D] text-xs font-semibold tracking-[0.06em] uppercase hover:bg-white transition-colors cursor-pointer"
              >
                Explore Vanities
              </button>
              <a
                href={buildWhatsAppUrl(settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 px-6 border border-[#F5F3ED]/55 text-white text-xs font-semibold tracking-[0.06em] uppercase hover:border-white transition-colors inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-[#D6C4A5]" />
                <span>Consult Showroom</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
