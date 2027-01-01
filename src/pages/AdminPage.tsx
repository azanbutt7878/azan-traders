import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  FolderTree,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Pencil,
  Plus,
  Settings,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type {
  AdminOverview,
  Category,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ShippingZone,
  StoreSettings,
} from '../types.ts';
import { api } from '../lib/api.ts';
import { formatDateTime, formatPkr } from '../lib/format.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { AdminProductForm } from '../components/AdminProductForm.tsx';

type AdminTab = 'overview' | 'products' | 'categories' | 'orders' | 'settings';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'Pending COD',
  'Awaiting Verification',
  'Pending Gateway',
  'Paid',
  'Rejected',
  'Refunded',
];

interface AdminPageProps {
  token: string | null;
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  onTokenChange: (token: string | null) => void;
  onCatalogRefresh: () => Promise<void>;
}

export function AdminPage({
  token,
  products,
  categories,
  settings,
  onTokenChange,
  onCatalogRefresh,
}: AdminPageProps) {
  const [authStatus, setAuthStatus] = useState<{ needsSetup: boolean; envOverride: boolean } | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Product Form State
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSubs, setCatSubs] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  // Settings Draft
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);
  const [newZone, setNewZone] = useState<ShippingZone>({
    city: '',
    province: 'Punjab',
    ratePkr: 2000,
    fragileSurchargePkr: 1200,
    estimatedDays: '2–4 Business Days',
  });

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (!token) {
      api
        .getAdminAuthStatus()
        .then(setAuthStatus)
        .catch(() => setAuthStatus({ needsSetup: false, envOverride: false }));
      return;
    }
    loadAdminData(token);
  }, [token]);

  const loadAdminData = async (tok: string) => {
    try {
      const [ov, ordRes] = await Promise.all([api.getAdminOverview(tok), api.getAdminOrders(tok)]);
      setOverview(ov);
      setOrders(ordRes.orders);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    }
  };

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setErrorMessage('');
    window.setTimeout(() => setStatusMessage(''), 4000);
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      if (authStatus?.needsSetup) {
        if (password.length < 8) throw new Error('Choose a password with at least 8 characters.');
        if (password !== confirmPassword) throw new Error('Passwords do not match.');
        const res = await api.claimAdmin(password);
        onTokenChange(res.token);
      } else {
        const res = await api.loginAdmin(password);
        onTokenChange(res.token);
      }
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDeleteProduct = async (prod: Product) => {
    if (!token) return;
    try {
      await api.deleteProduct(token, prod.id);
      await onCatalogRefresh();
      await loadAdminData(token);
      notify(`Deleted ${prod.name}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not delete product.');
    }
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !catName.trim()) return;
    const payload: Partial<Category> = {
      name: catName.trim(),
      description: catDesc.trim(),
      subcategories: catSubs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    try {
      if (editingCatId) {
        await api.updateCategory(token, editingCatId, payload);
        notify('Category updated.');
      } else {
        await api.createCategory(token, payload);
        notify('Category created.');
      }
      setCatName('');
      setCatDesc('');
      setCatSubs('');
      setEditingCatId(null);
      await onCatalogRefresh();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save category.');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!token) return;
    try {
      await api.deleteCategory(token, id);
      await onCatalogRefresh();
      notify('Category deleted.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not delete category.');
    }
  };

  const handleOrderUpdate = async (
    orderId: string,
    updates: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus; courierName?: string; trackingNumber?: string }
  ) => {
    if (!token) return;
    try {
      const { order } = await api.updateOrder(token, orderId, updates);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)));
      await loadAdminData(token);
      await onCatalogRefresh();
      notify(`Updated ${order.orderNumber}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not update order.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await api.updateSettings(token, settingsDraft);
      await onCatalogRefresh();
      notify('Store settings, banners & delivery rules saved.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save settings.');
    }
  };

  // ---------- UNAUTHENTICATED GATE ----------
  if (!token) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-[#C7D0CF] p-8 space-y-6">
          <div className="text-center">
            <div className="w-11 h-11 mx-auto bg-[#172D29] text-[#D6C4A5] flex items-center justify-center mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#52605C]">Owner Portal</p>
            <h1 className="mt-1 font-display text-3xl text-[#172D29]">
              {authStatus?.needsSetup ? 'Set Up Admin Access' : 'Admin Console Sign In'}
            </h1>
            <p className="mt-2 text-xs text-[#52605C] leading-relaxed">
              {authStatus?.needsSetup
                ? 'First-time setup: create a strong administrator password (stored as a salted scrypt hash). This setup form locks immediately after saving.'
                : authStatus?.envOverride
                ? 'Sign in with your configured ADMIN_PASSCODE environment secret.'
                : 'Enter your administrator password to manage products, SKUs, stock, orders, and showroom banners.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#172D29] mb-1" htmlFor="adm-pw">
                Administrator Password
              </label>
              <input
                id="adm-pw"
                type="password"
                required
                minLength={authStatus?.needsSetup ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 px-3.5 border border-[#C7D0CF] text-sm"
              />
            </div>

            {authStatus?.needsSetup && (
              <div>
                <label className="block text-xs font-medium text-[#172D29] mb-1" htmlFor="adm-pw-confirm">
                  Confirm Password
                </label>
                <input
                  id="adm-pw-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-11 px-3.5 border border-[#C7D0CF] text-sm"
                />
              </div>
            )}

            {authError && (
              <div role="alert" className="p-3 bg-[#7A2E2E]/10 border border-[#7A2E2E]/30 text-xs text-[#7A2E2E]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-11 bg-[#172D29] text-white text-xs font-semibold uppercase tracking-[0.08em] hover:bg-[#263C4A] cursor-pointer"
            >
              {authBusy ? 'Verifying...' : authStatus?.needsSetup ? 'Create Admin Password' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'settings', label: 'Store & Delivery', icon: Settings },
  ];

  const inputClass = 'w-full h-10 px-3 bg-white border border-[#C7D0CF] text-sm text-[#172D29]';

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#C7D0CF]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#52605C]">Azan Traders Back Office</p>
          <h1 className="mt-1 font-display text-3xl text-[#172D29]">Administrator Dashboard</h1>
        </div>
        <button
          type="button"
          onClick={() => onTokenChange(null)}
          className="h-10 px-4 border border-[#172D29]/30 text-xs font-semibold uppercase tracking-[0.06em] text-[#172D29] hover:border-[#172D29] inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Lock Console</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#C7D0CF]/70 mt-4">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setActiveTab(id);
              setShowProductForm(false);
              setEditingProduct(null);
            }}
            className={`h-11 px-4 text-xs font-semibold uppercase tracking-[0.05em] inline-flex items-center gap-2 whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              activeTab === id
                ? 'border-[#172D29] text-[#172D29]'
                : 'border-transparent text-[#52605C] hover:text-[#172D29]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {statusMessage && (
        <div className="mt-5 p-3.5 bg-[#172D29] text-[#D6C4A5] text-xs font-medium">{statusMessage}</div>
      )}
      {errorMessage && (
        <div role="alert" className="mt-5 p-3.5 bg-[#7A2E2E]/10 border border-[#7A2E2E]/30 text-[#7A2E2E] text-xs">
          {errorMessage}
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && overview && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Sales (Non-Cancelled)', value: formatPkr(overview.totalSalesPkr) },
              { label: 'Total Orders', value: String(overview.totalOrders) },
              { label: 'Pending Orders', value: String(overview.pendingOrders) },
              { label: 'Awaiting Bank Verification', value: String(overview.awaitingVerificationCount) },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-[#C7D0CF]/70 p-5">
                <p className="text-[11px] uppercase tracking-[0.06em] text-[#52605C]">{kpi.label}</p>
                <p className="mt-2 font-display text-2xl sm:text-3xl text-[#172D29] tabular-nums">{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Low Stock */}
            <section className="bg-white border border-[#C7D0CF]/70 p-6">
              <h2 className="font-display text-xl text-[#172D29] flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-[#856228]" />
                <span>Low-Stock &amp; Out-of-Stock ({overview.lowStockProducts.length})</span>
              </h2>
              {overview.lowStockProducts.length === 0 ? (
                <p className="text-sm text-[#52605C]">All products are currently above low-stock thresholds.</p>
              ) : (
                <ul className="divide-y divide-[#ECE8DF]">
                  {overview.lowStockProducts.map((p) => (
                    <li key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-[#172D29] truncate">{p.name}</p>
                        <p className="text-xs text-[#52605C] tabular-nums">{p.sku}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('products');
                          setEditingProduct(p);
                          setShowProductForm(true);
                        }}
                        className="text-xs font-semibold text-[#856228] hover:underline whitespace-nowrap tabular-nums cursor-pointer"
                      >
                        {p.stock === 0 ? 'Out of Stock — Edit' : `${p.stock} left — Edit`}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Recent Orders */}
            <section className="bg-white border border-[#C7D0CF]/70 p-6">
              <h2 className="font-display text-xl text-[#172D29] mb-4">Recent Orders</h2>
              {overview.recentOrders.length === 0 ? (
                <p className="text-sm text-[#52605C]">No customer orders placed yet.</p>
              ) : (
                <ul className="divide-y divide-[#ECE8DF]">
                  {overview.recentOrders.slice(0, 6).map((ord) => (
                    <li key={ord.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div>
                        <p className="font-semibold text-[#172D29] tabular-nums">{ord.orderNumber}</p>
                        <p className="text-xs text-[#52605C]">
                          {ord.customerName} · {ord.city} · {ord.orderStatus}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-[#172D29]">{formatPkr(ord.totalPkr)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB: PRODUCTS */}
      {activeTab === 'products' && (
        <div className="mt-8 space-y-6">
          {showProductForm ? (
            <AdminProductForm
              token={token}
              categories={categories}
              initialProduct={editingProduct}
              onCancel={() => {
                setShowProductForm(false);
                setEditingProduct(null);
              }}
              onSaved={async () => {
                setShowProductForm(false);
                setEditingProduct(null);
                await onCatalogRefresh();
                await loadAdminData(token);
                notify('Product saved successfully.');
              }}
            />
          ) : (
            <>
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-[#52605C] tabular-nums">{products.length} catalog items</p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setShowProductForm(true);
                  }}
                  className="h-10 px-5 bg-[#172D29] text-white text-xs font-semibold uppercase tracking-[0.06em] hover:bg-[#263C4A] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>

              <div className="bg-white border border-[#C7D0CF]/70 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#C7D0CF] bg-[#F5F3ED]/60 text-[11px] uppercase tracking-[0.06em] text-[#52605C]">
                    <tr>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4 text-right">Price</th>
                      <th className="py-3 px-4 text-center">Stock</th>
                      <th className="py-3 px-4">Flags</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE8DF]">
                    {products.map((prod) => (
                      <tr key={prod.id}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[220px]">
                            <div className="w-12 h-10 bg-[#ECE8DF] shrink-0 overflow-hidden">
                              <SafeImage src={prod.images[0]} alt={prod.name} />
                            </div>
                            <span className="font-medium text-[#172D29] line-clamp-1">{prod.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#52605C] tabular-nums whitespace-nowrap">{prod.sku}</td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap">{formatPkr(prod.pricePkr)}</td>
                        <td className="py-3 px-4 text-center tabular-nums">
                          <span className={prod.stock <= prod.lowStockThreshold ? 'text-[#856228] font-semibold' : ''}>
                            {prod.stock}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#52605C] whitespace-nowrap">
                          {[
                            prod.isFeatured && 'Featured',
                            prod.isBestSeller && 'Best',
                            prod.isNewArrival && 'New',
                            prod.isDemo && 'Demo',
                          ]
                            .filter(Boolean)
                            .join(' · ') || '—'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(prod);
                              setShowProductForm(true);
                            }}
                            aria-label={`Edit ${prod.name}`}
                            className="p-2 text-[#172D29] hover:text-[#263C4A] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(prod)}
                            aria-label={`Delete ${prod.name}`}
                            className="p-2 text-[#52605C] hover:text-[#7A2E2E] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleSaveCategory} className="lg:col-span-4 bg-white border border-[#C7D0CF]/70 p-6 space-y-4">
            <h2 className="font-display text-xl text-[#172D29]">
              {editingCatId ? 'Edit Category' : 'Add Category'}
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#172D29] mb-1">Category Name *</label>
              <input required value={catName} onChange={(e) => setCatName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#172D29] mb-1">Description</label>
              <textarea rows={3} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} className="w-full p-3 border border-[#C7D0CF] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#172D29] mb-1">Subcategories (comma-separated)</label>
              <input value={catSubs} onChange={(e) => setCatSubs(e.target.value)} placeholder="One-Piece, Wall-Hung, Rimless" className={inputClass} />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 h-10 bg-[#172D29] text-white text-xs font-semibold uppercase tracking-[0.06em] cursor-pointer">
                {editingCatId ? 'Update' : 'Create'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatDesc('');
                    setCatSubs('');
                  }}
                  className="h-10 px-4 border border-[#C7D0CF] text-xs cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#C7D0CF]/70 divide-y divide-[#ECE8DF]">
            {categories.map((cat) => (
              <div key={cat.id} className="p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-display text-lg text-[#172D29]">{cat.name}</h3>
                  <p className="text-xs text-[#52605C] mt-0.5 line-clamp-1">{cat.description}</p>
                  <p className="text-xs text-[#263C4A] mt-1">
                    {cat.subcategories.join(' · ') || 'No subcategories'}
                  </p>
                </div>
                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(cat.id);
                      setCatName(cat.name);
                      setCatDesc(cat.description);
                      setCatSubs(cat.subcategories.join(', '));
                    }}
                    className="p-2 text-[#172D29] cursor-pointer"
                    aria-label={`Edit ${cat.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="p-2 text-[#52605C] hover:text-[#7A2E2E] cursor-pointer"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: ORDERS */}
      {activeTab === 'orders' && (
        <div className="mt-8 space-y-5">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#C7D0CF]/70 p-12 text-center text-sm text-[#52605C]">
              Orders placed through the storefront checkout will appear here for fulfillment and bank transfer verification.
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-white border border-[#C7D0CF]/70 p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-[#ECE8DF] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <strong className="font-display text-xl text-[#172D29] tabular-nums">{order.orderNumber}</strong>
                      <span className="text-xs text-[#52605C]">· {formatDateTime(order.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-sm text-[#172D29]">
                      {order.customerName} · <span className="tabular-nums">{order.phone}</span>
                      {order.email ? ` · ${order.email}` : ''}
                    </p>
                    <p className="text-xs text-[#52605C] mt-0.5">
                      {order.address}, {order.city}, {order.province}
                    </p>
                    {order.paymentReference && (
                      <p className="mt-1 text-xs font-medium text-[#263C4A] tabular-nums">
                        Bank Ref: {order.paymentReference}
                      </p>
                    )}
                  </div>
                  <div className="text-left lg:text-right">
                    <p className="text-lg font-semibold text-[#172D29] tabular-nums">{formatPkr(order.totalPkr)}</p>
                    <p className="text-xs text-[#52605C]">{order.paymentMethod} · {order.paymentStatus}</p>
                  </div>
                </div>

                <ul className="text-xs text-[#52605C] space-y-1">
                  {order.items.map((item) => (
                    <li key={`${item.productId}-${item.sku}`} className="flex justify-between">
                      <span>{item.quantity} × {item.name} ({item.sku})</span>
                      <span className="tabular-nums">{formatPkr(item.lineTotalPkr)}</span>
                    </li>
                  ))}
                </ul>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#ECE8DF]">
                  <div>
                    <label className="block text-[11px] uppercase text-[#52605C] mb-1">Order Status</label>
                    <select
                      value={order.orderStatus}
                      onChange={(e) => handleOrderUpdate(order.id, { orderStatus: e.target.value as OrderStatus })}
                      className={inputClass}
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase text-[#52605C] mb-1">Payment Status</label>
                    <select
                      value={order.paymentStatus}
                      onChange={(e) => handleOrderUpdate(order.id, { paymentStatus: e.target.value as PaymentStatus })}
                      className={inputClass}
                    >
                      {PAYMENT_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase text-[#52605C] mb-1">Courier</label>
                    <input
                      defaultValue={order.courierName || ''}
                      onBlur={(e) => handleOrderUpdate(order.id, { courierName: e.target.value })}
                      placeholder="TCS / Daewoo Cargo"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase text-[#52605C] mb-1">Tracking #</label>
                    <input
                      defaultValue={order.trackingNumber || ''}
                      onBlur={(e) => handleOrderUpdate(order.id, { trackingNumber: e.target.value })}
                      placeholder="Enter tracking number"
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: SETTINGS & DELIVERY */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="mt-8 space-y-6">
          <section className="bg-white border border-[#C7D0CF]/70 p-6 space-y-4">
            <h2 className="font-display text-xl text-[#172D29]">Homepage Banners &amp; Identity</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Brand Name</label>
                <input value={settingsDraft.brandName} onChange={(e) => setSettingsDraft({ ...settingsDraft, brandName: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tagline (English)</label>
                <input value={settingsDraft.tagline} onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Urdu Brand Name</label>
                <input dir="rtl" lang="ur" value={settingsDraft.urduBrandName || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, urduBrandName: e.target.value })} placeholder="اذان ٹریڈرز" className={`${inputClass} font-urdu text-base`} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Urdu Tagline / Slogan</label>
                <input dir="rtl" lang="ur" value={settingsDraft.urduTagline || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, urduTagline: e.target.value })} placeholder="ہر روز کے سکون کا معیار" className={`${inputClass} font-urdu text-base`} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Hero Headline</label>
                <input value={settingsDraft.heroHeadline} onChange={(e) => setSettingsDraft({ ...settingsDraft, heroHeadline: e.target.value })} className={inputClass} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Hero Subtitle</label>
                <input value={settingsDraft.heroSubtitle} onChange={(e) => setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })} className={inputClass} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Top Announcement Banner</label>
                <input value={settingsDraft.promoBannerText} onChange={(e) => setSettingsDraft({ ...settingsDraft, promoBannerText: e.target.value })} className={inputClass} />
              </div>
              <label className="inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={settingsDraft.promoBannerEnabled}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, promoBannerEnabled: e.target.checked })}
                  className="accent-[#172D29]"
                />
                <span>Show top announcement strip</span>
              </label>
            </div>
          </section>

          <section className="bg-white border border-[#C7D0CF]/70 p-6 space-y-4">
            <h2 className="font-display text-xl text-[#172D29]">Business Contact &amp; WhatsApp</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Phone Number</label>
                <input value={settingsDraft.phone} onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">WhatsApp Number (with 92 country code)</label>
                <input value={settingsDraft.whatsappNumber} onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email Address</label>
                <input value={settingsDraft.email} onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Showroom Hours</label>
                <input value={settingsDraft.showroomHours} onChange={(e) => setSettingsDraft({ ...settingsDraft, showroomHours: e.target.value })} className={inputClass} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Showroom Address</label>
                <input value={settingsDraft.showroomAddress} onChange={(e) => setSettingsDraft({ ...settingsDraft, showroomAddress: e.target.value })} className={inputClass} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">About Us Story</label>
                <textarea rows={3} value={settingsDraft.aboutStory} onChange={(e) => setSettingsDraft({ ...settingsDraft, aboutStory: e.target.value })} className="w-full p-3 border border-[#C7D0CF] text-sm" />
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#C7D0CF]/70 p-6 space-y-4">
            <h2 className="font-display text-xl text-[#172D29]">Bank Transfer &amp; Payment Options</h2>
            <div className="flex flex-wrap gap-6 text-xs">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={settingsDraft.codEnabled} onChange={(e) => setSettingsDraft({ ...settingsDraft, codEnabled: e.target.checked })} className="accent-[#172D29]" />
                <span>Enable Cash on Delivery</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={settingsDraft.bankTransferEnabled} onChange={(e) => setSettingsDraft({ ...settingsDraft, bankTransferEnabled: e.target.checked })} className="accent-[#172D29]" />
                <span>Enable Bank Transfer (Admin Verified)</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Bank Name</label>
                <input value={settingsDraft.bankName} onChange={(e) => setSettingsDraft({ ...settingsDraft, bankName: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Account Title</label>
                <input value={settingsDraft.bankAccountTitle} onChange={(e) => setSettingsDraft({ ...settingsDraft, bankAccountTitle: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Account Number</label>
                <input value={settingsDraft.bankAccountNumber} onChange={(e) => setSettingsDraft({ ...settingsDraft, bankAccountNumber: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">IBAN</label>
                <input value={settingsDraft.bankIban} onChange={(e) => setSettingsDraft({ ...settingsDraft, bankIban: e.target.value })} className={inputClass} />
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#C7D0CF]/70 p-6 space-y-4">
            <h2 className="font-display text-xl text-[#172D29]">Pakistan-Wide Delivery &amp; Fragile Rates</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Free Delivery Threshold (PKR)</label>
                <input type="number" min="0" value={settingsDraft.freeDeliveryThresholdPkr} onChange={(e) => setSettingsDraft({ ...settingsDraft, freeDeliveryThresholdPkr: Number(e.target.value) })} className={`${inputClass} tabular-nums`} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Default Shipping Rate (PKR)</label>
                <input type="number" min="0" value={settingsDraft.defaultShippingRatePkr} onChange={(e) => setSettingsDraft({ ...settingsDraft, defaultShippingRatePkr: Number(e.target.value) })} className={`${inputClass} tabular-nums`} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Default Fragile Surcharge (PKR)</label>
                <input type="number" min="0" value={settingsDraft.defaultFragileSurchargePkr} onChange={(e) => setSettingsDraft({ ...settingsDraft, defaultFragileSurchargePkr: Number(e.target.value) })} className={`${inputClass} tabular-nums`} />
              </div>
            </div>

            <div className="overflow-x-auto border-t border-[#ECE8DF] pt-4">
              <table className="w-full text-xs text-left">
                <thead className="text-[#52605C] uppercase">
                  <tr>
                    <th className="py-2 pr-3">City</th>
                    <th className="py-2 pr-3">Province</th>
                    <th className="py-2 pr-3">Standard (PKR)</th>
                    <th className="py-2 pr-3">Fragile Fee (PKR)</th>
                    <th className="py-2 pr-3">ETA</th>
                    <th className="py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DF]">
                  {settingsDraft.shippingZones.map((zone, idx) => (
                    <tr key={`${zone.city}-${idx}`}>
                      <td className="py-2 pr-3 font-medium text-[#172D29]">{zone.city}</td>
                      <td className="py-2 pr-3 text-[#52605C]">{zone.province}</td>
                      <td className="py-2 pr-3 tabular-nums">{formatPkr(zone.ratePkr)}</td>
                      <td className="py-2 pr-3 tabular-nums">{formatPkr(zone.fragileSurchargePkr)}</td>
                      <td className="py-2 pr-3 text-[#52605C]">{zone.estimatedDays}</td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsDraft({
                              ...settingsDraft,
                              shippingZones: settingsDraft.shippingZones.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-[#7A2E2E] cursor-pointer"
                          aria-label={`Remove ${zone.city}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end pt-2">
              <input placeholder="City" value={newZone.city} onChange={(e) => setNewZone({ ...newZone, city: e.target.value })} className={inputClass} />
              <input placeholder="Province" value={newZone.province} onChange={(e) => setNewZone({ ...newZone, province: e.target.value })} className={inputClass} />
              <input type="number" placeholder="Rate" value={newZone.ratePkr} onChange={(e) => setNewZone({ ...newZone, ratePkr: Number(e.target.value) })} className={`${inputClass} tabular-nums`} />
              <input type="number" placeholder="Fragile" value={newZone.fragileSurchargePkr} onChange={(e) => setNewZone({ ...newZone, fragileSurchargePkr: Number(e.target.value) })} className={`${inputClass} tabular-nums`} />
              <input placeholder="2–4 Days" value={newZone.estimatedDays} onChange={(e) => setNewZone({ ...newZone, estimatedDays: e.target.value })} className={inputClass} />
              <button
                type="button"
                onClick={() => {
                  if (!newZone.city.trim()) return;
                  setSettingsDraft({ ...settingsDraft, shippingZones: [...settingsDraft.shippingZones, newZone] });
                  setNewZone({ city: '', province: 'Punjab', ratePkr: 2000, fragileSurchargePkr: 1200, estimatedDays: '2–4 Business Days' });
                }}
                className="h-10 bg-[#263C4A] text-white text-xs font-semibold uppercase cursor-pointer"
              >
                Add City
              </button>
            </div>
          </section>

          <div className="flex justify-end">
            <button type="submit" className="h-12 px-8 bg-[#172D29] text-white text-xs font-semibold uppercase tracking-[0.08em] hover:bg-[#263C4A] cursor-pointer">
              Save All Store Settings
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
