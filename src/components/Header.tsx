import { useState, type FormEvent } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import type { AppRoute, Category, StoreSettings } from '../types.ts';

interface HeaderProps {
  settings: StoreSettings;
  categories: Category[];
  currentRoute: AppRoute;
  cartCount: number;
  wishlistCount: number;
  isCustomerSignedIn: boolean;
  isAdminSignedIn: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenCart: () => void;
}

export function Header({
  settings,
  categories,
  currentRoute,
  cartCount,
  wishlistCount,
  isCustomerSignedIn,
  onNavigate,
  onOpenCart,
}: HeaderProps) {
  const [promoDismissed, setPromoDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    onNavigate({ page: 'shop', search: q || undefined });
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const navLinkClass = (active: boolean) =>
    `text-[13px] whitespace-nowrap shrink-0 transition-colors pb-0.5 cursor-pointer ${
      active
        ? 'text-[#10211D] font-semibold border-b border-[#10211D]'
        : 'text-[#3E4D49] hover:text-[#10211D] border-b border-transparent hover:border-[#10211D]/40'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F5F3ED] border-b border-[#172D29]/18">
      {/* Slim Contained Announcement Line */}
      {settings.promoBannerEnabled && settings.promoBannerText && !promoDismissed && (
        <div className="w-full border-b border-[#C7D0CF]/45 bg-[#ECE8DF]/70">
          <div className="w-full px-6 sm:px-10 lg:px-16 h-8 flex items-center justify-center relative text-[11px] text-[#3E4D49]">
            <p className="truncate pr-7 text-center">{settings.promoBannerText}</p>
            <button
              type="button"
              onClick={() => setPromoDismissed(true)}
              aria-label="Dismiss announcement"
              className="absolute right-4 sm:right-6 p-1 text-[#52605C] hover:text-[#172D29] cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Clean Three-Zone Header */}
      <div className="w-full px-6 sm:px-10 lg:px-16 h-[60px] flex items-center justify-between gap-8">
        {/* Zone 1: Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-1.5 -ml-1.5 text-[#172D29] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate({ page: 'home' });
              setMobileMenuOpen(false);
            }}
            className="font-display text-[19px] sm:text-[21px] font-semibold tracking-[0.04em] text-[#10211D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {settings.brandName}
          </button>
        </div>

        {/* Zone 2: Simple Primary Navigation */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'shop' })}
            className={navLinkClass(currentRoute.page === 'shop' && currentRoute.filter !== 'featured')}
          >
            Shop
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'shop', filter: 'featured' })}
            className={navLinkClass(currentRoute.page === 'shop' && currentRoute.filter === 'featured')}
          >
            Collections
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'track-order' })}
            className={navLinkClass(currentRoute.page === 'track-order')}
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'contact' })}
            className={navLinkClass(currentRoute.page === 'contact')}
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: Minimal Utility Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search catalog"
            className="w-9 h-9 flex items-center justify-center text-[#172D29] hover:text-[#263C4A] transition-colors cursor-pointer"
          >
            <Search className="w-[17px] h-[17px] stroke-[1.6]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'account' })}
            aria-label={isCustomerSignedIn ? 'Your account' : 'Sign in'}
            className="w-9 h-9 hidden sm:flex items-center justify-center text-[#172D29] hover:text-[#263C4A] transition-colors cursor-pointer"
          >
            <User className="w-[17px] h-[17px] stroke-[1.6]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'wishlist' })}
            aria-label="Wishlist"
            className="w-9 h-9 relative flex items-center justify-center text-[#172D29] hover:text-[#263C4A] transition-colors cursor-pointer"
          >
            <Heart className="w-[17px] h-[17px] stroke-[1.6]" />
            {wishlistCount > 0 && (
              <span className="absolute top-1 right-0.5 text-[10px] font-semibold leading-none text-[#172D29] tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Open shopping bag"
            className="ml-1 h-9 px-3 border border-[#172D29]/25 hover:border-[#172D29] text-[#172D29] transition-colors flex items-center gap-1.5 text-[13px] whitespace-nowrap cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.6]" />
            <span className="tabular-nums font-medium">{cartCount}</span>
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#C7D0CF]/65 bg-white">
          <form
            onSubmit={handleSearchSubmit}
            className="w-full px-6 sm:px-10 lg:px-16 py-2.5 flex items-center gap-3"
          >
            <Search className="w-4 h-4 text-[#52605C] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, SKU, finish, or material..."
              className="flex-1 bg-transparent text-sm text-[#172D29] placeholder:text-[#52605C]/70 focus:outline-none py-1.5"
            />
            <button
              type="submit"
              className="h-8 px-4 bg-[#172D29] text-white text-xs font-medium hover:bg-[#263C4A] transition-colors cursor-pointer whitespace-nowrap"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="p-1.5 text-[#52605C] hover:text-[#172D29] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#C7D0CF]/70 bg-white max-h-[80vh] overflow-y-auto">
          <div className="px-5 py-5 space-y-5">
            <div className="flex flex-col space-y-2.5 text-sm text-[#172D29]">
              <button
                type="button"
                onClick={() => {
                  onNavigate({ page: 'shop' });
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1.5 font-medium border-b border-[#ECE8DF]"
              >
                Shop All Products
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate({ page: 'shop', filter: 'featured' });
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1.5 font-medium border-b border-[#ECE8DF]"
              >
                Collections
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate({ page: 'track-order' });
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1.5 font-medium border-b border-[#ECE8DF]"
              >
                Track Order
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate({ page: 'account' });
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1.5 font-medium border-b border-[#ECE8DF]"
              >
                {isCustomerSignedIn ? 'My Account' : 'Sign In / Register'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate({ page: 'about' });
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1.5 font-medium border-b border-[#ECE8DF]"
              >
                About Us
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate({ page: 'contact' });
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1.5 font-medium border-b border-[#ECE8DF]"
              >
                Contact
              </button>
            </div>

            <div>
              <p className="text-[11px] font-medium text-[#52605C] mb-2.5">Categories</p>
              <div className="grid grid-cols-2 gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onNavigate({ page: 'shop', category: cat.slug });
                      setMobileMenuOpen(false);
                    }}
                    className="text-left text-xs text-[#172D29] py-2 px-3 bg-[#F5F3ED] hover:bg-[#ECE8DF] transition-colors truncate"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
