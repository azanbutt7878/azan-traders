import { useCallback, useEffect, useState } from 'react';
import type {
  AppRoute,
  CartItem,
  Category,
  CustomerProfile,
  Order,
  PaymentGatewayAvailability,
  Product,
  StoreSettings,
} from './types.ts';
import { DEFAULT_SETTINGS, SEED_CATEGORIES, SEED_PRODUCTS } from './data/seedCatalog.ts';
import { api } from './lib/api.ts';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { WhatsAppFloat } from './components/WhatsAppFloat.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { OrderTrackingPage } from './pages/OrderTrackingPage.tsx';
import { WishlistPage } from './pages/WishlistPage.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { AboutPage, ContactPage, PolicyPage } from './pages/InfoPages.tsx';

const CART_STORAGE_KEY = 'azan_traders_cart_v1';
const WISHLIST_STORAGE_KEY = 'azan_traders_wishlist_v1';
const DEFAULT_GATEWAYS: PaymentGatewayAvailability = {
  cod: true,
  bankTransfer: true,
  safepayConfigured: false,
  payfastConfigured: false,
};

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [gateways, setGateways] = useState<PaymentGatewayAvailability>(DEFAULT_GATEWAYS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [route, setRoute] = useState<AppRoute>({ page: 'home' });
  const [cart, setCart] = useState<CartItem[]>(() => readStored<CartItem[]>(CART_STORAGE_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() => readStored<string[]>(WISHLIST_STORAGE_KEY, []));
  const [cartOpen, setCartOpen] = useState(false);

  // Auth tokens live strictly in React memory (never persisted in localStorage)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const fetchBootstrap = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      if (!data || typeof data !== 'object') {
        throw new Error('Empty catalog response');
      }
      setProducts(Array.isArray(data.products) ? data.products : []);
      setCategories(
        Array.isArray(data.categories) && data.categories.length > 0
          ? data.categories
          : SEED_CATEGORIES
      );
      setSettings(
        data.settings && typeof data.settings === 'object'
          ? { ...DEFAULT_SETTINGS, ...data.settings }
          : DEFAULT_SETTINGS
      );
      setGateways(
        data.gateways && typeof data.gateways === 'object'
          ? { ...DEFAULT_GATEWAYS, ...data.gateways }
          : DEFAULT_GATEWAYS
      );
      setLoadError('');
    } catch {
      // Static hosts (e.g. Cloudflare Pages without a Node backend) or an uninitialized
      // API serve HTML or errors on /api/bootstrap. Fall back cleanly to the bundled
      // showroom catalog so the storefront, products, cart, and wishlist stay usable.
      setProducts((prev) => (prev.length > 0 ? prev : SEED_PRODUCTS));
      setCategories((prev) => (prev.length > 0 ? prev : SEED_CATEGORIES));
      setSettings((prev) => prev || DEFAULT_SETTINGS);
      setGateways(DEFAULT_GATEWAYS);
      setLoadError('');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
    // Respect ?product=<slug> query links shared via WhatsApp
    const params = new URLSearchParams(window.location.search);
    const productSlug = params.get('product');
    if (productSlug) {
      setRoute({ page: 'product', slug: productSlug });
    }
  }, [fetchBootstrap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore quota errors
    }
  }, [wishlist]);

  // Dynamic page title for SEO / browser tab polish
  useEffect(() => {
    const base = settings.brandName || 'AZAN TRADERS';
    if (route.page === 'product') {
      const p = products.find((item) => item.slug === route.slug);
      document.title = p ? `${p.name} | ${base}` : base;
    } else if (route.page === 'shop') {
      const c = categories.find((cat) => cat.slug === route.category);
      document.title = c ? `${c.name} | ${base}` : `Shop Sanitary Ware | ${base}`;
    } else if (route.page === 'admin') {
      document.title = `Admin Console | ${base}`;
    } else {
      document.title = `${base} — Shaped for Everyday Dignity`;
    }
  }, [route, products, categories, settings.brandName]);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Keep shareable URL clean for product links
    if (next.page === 'product') {
      const url = `${window.location.pathname}?product=${encodeURIComponent(next.slug)}`;
      window.history.replaceState(null, '', url);
    } else if (window.location.search) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: Math.min(product.stock, item.quantity + qty) }
            : item
        );
      }
      return [...prev, { productId: product.id, quantity: Math.min(product.stock, qty) }];
    });
    setCartOpen(true);
  };

  const handleUpdateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    const product = products.find((p) => p.id === productId);
    const maxStock = product ? product.stock : 99;
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, quantity: Math.min(maxStock, qty) } : item))
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const updated = prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId];
      if (customerToken) {
        api.saveWishlist(customerToken, updated).catch(() => {});
      }
      return updated;
    });
  };

  const handleOrderCreated = (order: Order) => {
    setCart([]);
    fetchBootstrap();
    navigate({ page: 'order-confirmation', orderNumber: order.orderNumber, phone: order.phone });
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const activeProduct =
    route.page === 'product' ? products.find((p) => p.slug === route.slug) || null : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F3ED] text-[#172D29]">
      <Header
        settings={settings}
        categories={categories}
        currentRoute={route}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        isCustomerSignedIn={Boolean(customer)}
        isAdminSignedIn={Boolean(adminToken)}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1 w-full">
        {loading ? (
          <div className="max-w-[1120px] mx-auto px-6 py-24 text-center">
            <p className="font-display text-2xl text-[#172D29]">Preparing Showroom...</p>
          </div>
        ) : loadError ? (
          <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
            <h1 className="font-display text-2xl text-[#172D29]">Connection Interrupted</h1>
            <p className="text-sm text-[#52605C]">{loadError}</p>
            <button
              type="button"
              onClick={fetchBootstrap}
              className="h-11 px-6 bg-[#172D29] text-white text-xs font-semibold uppercase tracking-[0.06em] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : route.page === 'home' ? (
          <HomePage
            settings={settings}
            categories={categories}
            products={products}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onNavigate={navigate}
          />
        ) : route.page === 'shop' ? (
          <ShopPage
            categories={categories}
            products={products}
            route={route}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onNavigate={navigate}
          />
        ) : route.page === 'product' ? (
          activeProduct ? (
            <ProductDetailPage
              product={activeProduct}
              categories={categories}
              allProducts={products}
              settings={settings}
              isWishlisted={wishlist.includes(activeProduct.id)}
              wishlist={wishlist}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onNavigate={navigate}
            />
          ) : (
            <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
              <h1 className="font-display text-3xl text-[#172D29]">Product Not Found</h1>
              <p className="text-sm text-[#52605C]">This item may have been removed or renamed.</p>
              <button
                type="button"
                onClick={() => navigate({ page: 'shop' })}
                className="h-11 px-6 bg-[#172D29] text-white text-xs font-semibold uppercase tracking-[0.06em] cursor-pointer"
              >
                Browse Showroom
              </button>
            </div>
          )
        ) : route.page === 'checkout' ? (
          <CheckoutPage
            items={cart}
            products={products}
            settings={settings}
            gateways={gateways}
            customer={customer}
            customerToken={customerToken}
            onOrderCreated={handleOrderCreated}
            onNavigate={navigate}
          />
        ) : route.page === 'order-confirmation' ? (
          <OrderTrackingPage
            settings={settings}
            initialOrderNumber={route.orderNumber}
            initialPhone={route.phone}
            isConfirmation={true}
            onNavigate={navigate}
          />
        ) : route.page === 'track-order' ? (
          <OrderTrackingPage
            settings={settings}
            initialOrderNumber={route.orderNumber}
            onNavigate={navigate}
          />
        ) : route.page === 'wishlist' ? (
          <WishlistPage
            products={products}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onNavigate={navigate}
          />
        ) : route.page === 'account' ? (
          <AccountPage
            customer={customer}
            customerToken={customerToken}
            onAuthSuccess={(tok, profile) => {
              setCustomerToken(tok);
              setCustomer(profile);
              if (profile.wishlist?.length) {
                setWishlist((prev) => Array.from(new Set([...prev, ...profile.wishlist])));
              }
            }}
            onSignOut={() => {
              setCustomerToken(null);
              setCustomer(null);
            }}
            onNavigate={navigate}
          />
        ) : route.page === 'admin' ? (
          <AdminPage
            token={adminToken}
            products={products}
            categories={categories}
            settings={settings}
            onTokenChange={setAdminToken}
            onCatalogRefresh={fetchBootstrap}
          />
        ) : route.page === 'about' ? (
          <AboutPage settings={settings} onNavigate={navigate} />
        ) : route.page === 'contact' ? (
          <ContactPage settings={settings} />
        ) : (
          <PolicyPage type={route.type} settings={settings} />
        )}
      </main>

      <Footer settings={settings} categories={categories} onNavigate={navigate} />

      <CartDrawer
        open={cartOpen}
        items={cart}
        products={products}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={() => {
          setCartOpen(false);
          navigate({ page: 'checkout' });
        }}
        onContinueShopping={() => {
          setCartOpen(false);
          navigate({ page: 'shop' });
        }}
      />

      {route.page !== 'admin' && (
        <WhatsAppFloat whatsappNumber={settings.whatsappNumber} activeProduct={activeProduct} />
      )}
    </div>
  );
}
