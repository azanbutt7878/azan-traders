import type {
  AdminOverview,
  BootstrapData,
  Category,
  CustomerProfile,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  StoreSettings,
} from '../types.ts';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.toLowerCase().includes('application/json');
  let data: unknown = null;
  if (isJson) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  if (!isJson || data === null || typeof data !== 'object') {
    throw new Error('Backend API is unavailable or returned an unexpected response.');
  }
  return data as T;
}

export const api = {
  getBootstrap: () => requestJson<BootstrapData>('/api/bootstrap'),

  getProduct: (slugOrId: string) =>
    requestJson<{ product: Product; related: Product[] }>(`/api/products/${encodeURIComponent(slugOrId)}`),

  createOrder: (
    payload: {
      customerName: string;
      phone: string;
      email?: string;
      province: string;
      city: string;
      address: string;
      notes?: string;
      paymentMethod: PaymentMethod;
      paymentReference?: string;
      items: Array<{ productId: string; quantity: number }>;
    },
    customerToken?: string | null
  ) =>
    requestJson<{ order: Order }>('/api/orders', {
      method: 'POST',
      headers: customerToken ? { Authorization: `Bearer ${customerToken}` } : undefined,
      body: JSON.stringify(payload),
    }),

  trackOrder: (orderNumber: string, phone: string) =>
    requestJson<{
      order: Omit<Order, 'id' | 'customerId' | 'phone' | 'address' | 'email'>;
    }>(`/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`),

  // Customer auth
  registerCustomer: (payload: { name: string; email: string; phone: string; password: string }) =>
    requestJson<{ token: string; customer: CustomerProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginCustomer: (email: string, password: string) =>
    requestJson<{ token: string; customer: CustomerProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getMe: (token: string) =>
    requestJson<{ customer: CustomerProfile; orders: Order[] }>('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  saveWishlist: (token: string, wishlist: string[]) =>
    requestJson<{ wishlist: string[] }>('/api/auth/wishlist', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ wishlist }),
    }),

  // Admin auth
  getAdminAuthStatus: () =>
    requestJson<{ needsSetup: boolean; envOverride: boolean }>('/api/admin/auth-status'),

  claimAdmin: (password: string) =>
    requestJson<{ token: string }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  loginAdmin: (password: string) =>
    requestJson<{ token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  // Admin protected endpoints
  getAdminOverview: (token: string) =>
    requestJson<AdminOverview>('/api/admin/overview', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  uploadImage: (token: string, dataUrl: string) =>
    requestJson<{ url: string }>('/api/admin/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ dataUrl }),
    }),

  createProduct: (token: string, payload: Partial<Product>) =>
    requestJson<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateProduct: (token: string, id: string, payload: Partial<Product>) =>
    requestJson<{ product: Product }>(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  deleteProduct: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),

  createCategory: (token: string, payload: Partial<Category>) =>
    requestJson<{ category: Category }>('/api/admin/categories', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateCategory: (token: string, id: string, payload: Partial<Category>) =>
    requestJson<{ category: Category }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  deleteCategory: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),

  getAdminOrders: (token: string) =>
    requestJson<{ orders: Order[] }>('/api/admin/orders', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  updateOrder: (
    token: string,
    id: string,
    payload: {
      orderStatus?: OrderStatus;
      paymentStatus?: PaymentStatus;
      courierName?: string;
      trackingNumber?: string;
      note?: string;
    }
  ) =>
    requestJson<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateSettings: (token: string, payload: Partial<StoreSettings>) =>
    requestJson<{ settings: StoreSettings }>('/api/admin/settings', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
};
