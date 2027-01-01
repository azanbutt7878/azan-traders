import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DEFAULT_SETTINGS, SEED_CATEGORIES, SEED_PRODUCTS } from './src/data/seedCatalog.ts';
import type {
  Category,
  CustomerProfile,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  StoreSettings,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'auth.json');
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const SRC_ASSETS_DIR = path.resolve(__dirname, 'src', 'assets');
const DIST_DIR = path.resolve(__dirname, 'dist');

// Ensure directories exist safely
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Ephemeral in-memory fallback session secret (never written to disk or .env.example)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordSalt: string;
  passwordHash: string;
  wishlist: string[];
  createdAt: string;
}

interface StoreData {
  products: Product[];
  categories: Category[];
  orders: Order[];
  settings: StoreSettings;
  customers: StoredCustomer[];
  orderSeq: number;
}

interface AdminCredentialFile {
  salt: string;
  hash: string;
  createdAt: string;
}

function readJsonSafe<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  const tmpFile = path.resolve(dir, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, filePath);
}

function loadStore(): StoreData {
  const existing = readJsonSafe<StoreData>(STORE_FILE);
  if (existing && Array.isArray(existing.products) && Array.isArray(existing.categories)) {
    return {
      products: existing.products,
      categories: existing.categories,
      orders: Array.isArray(existing.orders) ? existing.orders : [],
      settings: { ...DEFAULT_SETTINGS, ...(existing.settings || {}) },
      customers: Array.isArray(existing.customers) ? existing.customers : [],
      orderSeq: typeof existing.orderSeq === 'number' ? existing.orderSeq : 1001,
    };
  }
  const initial: StoreData = {
    products: SEED_PRODUCTS,
    categories: SEED_CATEGORIES,
    orders: [],
    settings: DEFAULT_SETTINGS,
    customers: [],
    orderSeq: 1001,
  };
  writeJsonAtomic(STORE_FILE, initial);
  return initial;
}

let store: StoreData = loadStore();

function persistStore(): void {
  writeJsonAtomic(STORE_FILE, store);
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function constantTimeStringMatch(input: string, target: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(target).digest();
  return crypto.timingSafeEqual(a, b);
}

interface SessionPayload {
  role: 'admin' | 'customer';
  sub: string;
  exp: number;
}

function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    if (parsed.role !== 'admin' && parsed.role !== 'customer') return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Administrator sign-in required.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access denied.' });
    return;
  }
  next();
}

function requireCustomer(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to your account.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'customer') {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  (req as Request & { customerId?: string }).customerId = payload.sub;
  next();
}

function sanitizeImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanNum(val: unknown, fallback = 0, min = 0, max = 100000000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function getGatewayAvailability() {
  return {
    cod: store.settings.codEnabled,
    bankTransfer: store.settings.bankTransferEnabled,
    safepayConfigured: Boolean(process.env.SAFEPAY_API_KEY && process.env.SAFEPAY_SECRET_KEY),
    payfastConfigured: Boolean(process.env.PAYFAST_MERCHANT_ID && process.env.PAYFAST_SECURED_KEY),
  };
}

function toPublicCustomer(c: StoredCustomer): CustomerProfile {
  return {
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    wishlist: c.wishlist,
    createdAt: c.createdAt,
  };
}

function calculateShipping(
  city: string,
  subtotalPkr: number,
  hasFragile: boolean,
  settings: StoreSettings
): { shippingPkr: number; fragileHandlingPkr: number } {
  const normalizedCity = city.trim().toLowerCase();
  const zone = settings.shippingZones.find((z) => z.city.toLowerCase() === normalizedCity);
  const baseRate = zone ? zone.ratePkr : settings.defaultShippingRatePkr;
  const fragileFee = hasFragile ? (zone ? zone.fragileSurchargePkr : settings.defaultFragileSurchargePkr) : 0;

  if (settings.freeDeliveryThresholdPkr > 0 && subtotalPkr >= settings.freeDeliveryThresholdPkr) {
    return { shippingPkr: 0, fragileHandlingPkr: 0 };
  }
  return { shippingPkr: baseRate, fragileHandlingPkr: fragileFee };
}

function detectImageExtension(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // JPEG
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // PNG
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // WebP ("RIFF....WEBP")
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const VALID_PAYMENT_STATUSES: PaymentStatus[] = [
  'Pending COD',
  'Awaiting Verification',
  'Pending Gateway',
  'Paid',
  'Rejected',
  'Refunded',
];

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '7mb' }));

// Static safe assets (uploads & src/assets)
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    dotfiles: 'deny',
    index: false,
    maxAge: '7d',
  })
);
if (fs.existsSync(SRC_ASSETS_DIR)) {
  app.use(
    '/src/assets',
    express.static(SRC_ASSETS_DIR, {
      dotfiles: 'deny',
      index: false,
      maxAge: '7d',
    })
  );
}

// ---------- PUBLIC STOREFRONT ROUTES ----------

app.get('/api/bootstrap', (_req, res) => {
  const safeProducts = Array.isArray(store.products) ? store.products : [];
  const safeCategories = Array.isArray(store.categories) ? store.categories : SEED_CATEGORIES;
  res.json({
    products: safeProducts,
    categories: [...safeCategories].sort((a, b) => a.displayOrder - b.displayOrder),
    settings: store.settings && typeof store.settings === 'object' ? store.settings : DEFAULT_SETTINGS,
    gateways: getGatewayAvailability(),
  });
});

app.get('/api/products', (req, res) => {
  const category = cleanStr(req.query.category, 80);
  const subcategory = cleanStr(req.query.subcategory, 80);
  const search = cleanStr(req.query.search, 120).toLowerCase();
  const minPrice = req.query.minPrice !== undefined ? Number(req.query.minPrice) : NaN;
  const maxPrice = req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : NaN;
  const sort = cleanStr(req.query.sort, 40);

  let results = [...store.products];

  if (category) {
    const matchedCat = store.categories.find(
      (c) => c.id === category || c.slug.toLowerCase() === category.toLowerCase()
    );
    if (matchedCat) {
      results = results.filter((p) => p.categoryId === matchedCat.id);
    }
  }
  if (subcategory && subcategory !== 'All') {
    results = results.filter((p) => p.subcategory.toLowerCase() === subcategory.toLowerCase());
  }
  if (search) {
    results = results.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.sku.toLowerCase().includes(search) ||
        p.material.toLowerCase().includes(search) ||
        p.subcategory.toLowerCase().includes(search) ||
        p.shortDescription.toLowerCase().includes(search)
    );
  }
  if (Number.isFinite(minPrice)) {
    results = results.filter((p) => p.pricePkr >= minPrice);
  }
  if (Number.isFinite(maxPrice)) {
    results = results.filter((p) => p.pricePkr <= maxPrice);
  }

  switch (sort) {
    case 'price_asc':
      results.sort((a, b) => a.pricePkr - b.pricePkr);
      break;
    case 'price_desc':
      results.sort((a, b) => b.pricePkr - a.pricePkr);
      break;
    case 'newest':
      results.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case 'featured':
      results.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
      break;
    default:
      break;
  }

  res.json({ products: results });
});

app.get('/api/products/:slugOrId', (req, res) => {
  const key = cleanStr(req.params.slugOrId, 120);
  const product = store.products.find((p) => p.slug === key || p.id === key);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const related = store.products
    .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 4);
  res.json({ product, related });
});

app.get('/api/payments/status', (_req, res) => {
  res.json(getGatewayAvailability());
});

// Create order with server-side price/total calculation and stock deduction
app.post('/api/orders', (req, res) => {
  const body = req.body || {};
  const customerName = cleanStr(body.customerName, 100);
  const phone = cleanStr(body.phone, 24);
  const email = cleanStr(body.email, 120);
  const province = cleanStr(body.province, 80);
  const city = cleanStr(body.city, 80);
  const address = cleanStr(body.address, 300);
  const notes = cleanStr(body.notes, 400);
  const paymentMethod = cleanStr(body.paymentMethod, 30) as PaymentMethod;
  const paymentReference = cleanStr(body.paymentReference, 120);
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (!customerName || !phone || !province || !city || !address) {
    res.status(400).json({ error: 'Please complete your name, phone, province, city, and full delivery address.' });
    return;
  }
  if (!/^[+\d\s\-()]{7,20}$/.test(phone)) {
    res.status(400).json({ error: 'Please enter a valid Pakistani phone number.' });
    return;
  }
  if (rawItems.length === 0 || rawItems.length > 50) {
    res.status(400).json({ error: 'Your cart is empty or contains invalid items.' });
    return;
  }

  const allowedMethods: PaymentMethod[] = ['COD', 'BANK_TRANSFER', 'SAFEPAY', 'PAYFAST'];
  if (!allowedMethods.includes(paymentMethod)) {
    res.status(400).json({ error: 'Selected payment method is not valid.' });
    return;
  }

  const gateways = getGatewayAvailability();
  if (paymentMethod === 'COD' && !gateways.cod) {
    res.status(400).json({ error: 'Cash on Delivery is currently disabled.' });
    return;
  }
  if (paymentMethod === 'BANK_TRANSFER' && !gateways.bankTransfer) {
    res.status(400).json({ error: 'Bank transfer is currently disabled.' });
    return;
  }
  if (paymentMethod === 'SAFEPAY' && !gateways.safepayConfigured) {
    res.status(503).json({
      error: 'Safepay online payments require SAFEPAY_API_KEY and SAFEPAY_SECRET_KEY to be configured on the server. Please choose Cash on Delivery or Bank Transfer.',
    });
    return;
  }
  if (paymentMethod === 'PAYFAST' && !gateways.payfastConfigured) {
    res.status(503).json({
      error: 'PayFast online payments require PAYFAST_MERCHANT_ID and PAYFAST_SECURED_KEY to be configured on the server. Please choose Cash on Delivery or Bank Transfer.',
    });
    return;
  }

  // Recompute items strictly from authoritative product store
  const orderItems: Order['items'] = [];
  let subtotalPkr = 0;
  let hasFragile = false;
  const stockUpdates: Array<{ product: Product; qty: number }> = [];

  for (const raw of rawItems) {
    const productId = cleanStr(raw?.productId, 80);
    const qty = Math.floor(cleanNum(raw?.quantity, 0, 1, 99));
    if (!productId || qty < 1) {
      res.status(400).json({ error: 'Invalid cart item quantity.' });
      return;
    }
    const product = store.products.find((p) => p.id === productId);
    if (!product) {
      res.status(400).json({ error: 'One or more products in your cart are no longer available.' });
      return;
    }
    if (product.stock < qty) {
      res.status(409).json({ error: `Insufficient stock for ${product.name}. Only ${product.stock} available.` });
      return;
    }
    const lineTotal = product.pricePkr * qty;
    subtotalPkr += lineTotal;
    if (product.isFragile) hasFragile = true;

    orderItems.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      image: product.images[0] || '',
      unitPricePkr: product.pricePkr,
      quantity: qty,
      lineTotalPkr: lineTotal,
      isFragile: product.isFragile,
    });
    stockUpdates.push({ product, qty });
  }

  // Associate signed-in customer if valid bearer token provided
  let customerId: string | null = null;
  const bearer = extractBearer(req);
  if (bearer) {
    const payload = verifyToken(bearer);
    if (payload && payload.role === 'customer') {
      customerId = payload.sub;
    }
  }

  const { shippingPkr, fragileHandlingPkr } = calculateShipping(city, subtotalPkr, hasFragile, store.settings);
  const totalPkr = subtotalPkr + shippingPkr + fragileHandlingPkr;

  const now = new Date().toISOString();
  const orderNumber = `AT-${new Date().getFullYear()}-${store.orderSeq++}`;
  const paymentStatus: PaymentStatus =
    paymentMethod === 'COD'
      ? 'Pending COD'
      : paymentMethod === 'BANK_TRANSFER'
      ? 'Awaiting Verification'
      : 'Pending Gateway';

  const order: Order = {
    id: crypto.randomUUID(),
    orderNumber,
    customerId,
    customerName,
    phone,
    email: email || undefined,
    province,
    city,
    address,
    notes: notes || undefined,
    items: orderItems,
    subtotalPkr,
    shippingPkr,
    fragileHandlingPkr,
    totalPkr,
    paymentMethod,
    paymentStatus,
    paymentReference: paymentReference || undefined,
    orderStatus: 'Pending',
    timeline: [
      {
        status: 'Pending',
        note:
          paymentMethod === 'BANK_TRANSFER'
            ? 'Order placed. Awaiting administrator verification of bank transfer.'
            : paymentMethod === 'COD'
            ? 'Order placed with Cash on Delivery.'
            : 'Order initiated. Awaiting gateway payment verification.',
        timestamp: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  // Reserve/deduct inventory on COD & Bank Transfer orders
  for (const upd of stockUpdates) {
    upd.product.stock = Math.max(0, upd.product.stock - upd.qty);
    upd.product.updatedAt = now;
  }

  store.orders.unshift(order);
  persistStore();

  res.status(201).json({ order });
});

// Order tracking (requires order number + phone suffix for PII protection)
app.get('/api/orders/track', (req, res) => {
  const orderNumber = cleanStr(req.query.orderNumber, 40).toUpperCase();
  const phoneDigits = cleanStr(req.query.phone, 24).replace(/\D/g, '');

  if (!orderNumber || phoneDigits.length < 4) {
    res.status(400).json({ error: 'Enter your order number and at least the last 4 digits of your phone number.' });
    return;
  }

  const order = store.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
  if (!order) {
    res.status(404).json({ error: 'No matching order was found.' });
    return;
  }

  const storedDigits = order.phone.replace(/\D/g, '');
  if (!storedDigits.endsWith(phoneDigits) && storedDigits !== phoneDigits) {
    res.status(403).json({ error: 'Phone number does not match this order.' });
    return;
  }

  // Return tracking-safe view (masked address for extra caution if partial phone used)
  res.json({
    order: {
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      city: order.city,
      province: order.province,
      items: order.items,
      subtotalPkr: order.subtotalPkr,
      shippingPkr: order.shippingPkr,
      fragileHandlingPkr: order.fragileHandlingPkr,
      totalPkr: order.totalPkr,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      trackingNumber: order.trackingNumber,
      courierName: order.courierName,
      timeline: order.timeline,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    },
  });
});

// Real Pakistani gateway endpoints (never simulate fake success!)
app.post('/api/payments/safepay/create-session', (_req, res) => {
  if (!process.env.SAFEPAY_API_KEY || !process.env.SAFEPAY_SECRET_KEY) {
    res.status(503).json({
      error: 'Safepay gateway credentials are not configured on the server. Add SAFEPAY_API_KEY and SAFEPAY_SECRET_KEY to enable live online payments.',
    });
    return;
  }
  res.status(501).json({
    error: 'Safepay credentials detected. Connect your merchant webhook URL and tracker flow to complete production activation.',
  });
});

app.post('/api/payments/payfast/initiate', (_req, res) => {
  if (!process.env.PAYFAST_MERCHANT_ID || !process.env.PAYFAST_SECURED_KEY) {
    res.status(503).json({
      error: 'PayFast gateway credentials are not configured on the server. Add PAYFAST_MERCHANT_ID and PAYFAST_SECURED_KEY to enable live online payments.',
    });
    return;
  }
  res.status(501).json({
    error: 'PayFast credentials detected. Connect your merchant callback URL to complete production activation.',
  });
});

// ---------- CUSTOMER ACCOUNT ROUTES ----------

app.post('/api/auth/register', (req, res) => {
  const name = cleanStr(req.body?.name, 80);
  const email = cleanStr(req.body?.email, 120).toLowerCase();
  const phone = cleanStr(req.body?.phone, 24);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || !email || !email.includes('@') || password.length < 8) {
    res.status(400).json({ error: 'Provide your name, a valid email, and a password of at least 8 characters.' });
    return;
  }
  if (store.customers.some((c) => c.email === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const { salt, hash } = hashPassword(password);
  const customer: StoredCustomer = {
    id: crypto.randomUUID(),
    name,
    email,
    phone,
    passwordSalt: salt,
    passwordHash: hash,
    wishlist: [],
    createdAt: new Date().toISOString(),
  };
  store.customers.push(customer);
  persistStore();

  const token = signToken({ role: 'customer', sub: customer.id, exp: Date.now() + 7 * 24 * 3600 * 1000 });
  res.status(201).json({ token, customer: toPublicCustomer(customer) });
});

app.post('/api/auth/login', (req, res) => {
  const email = cleanStr(req.body?.email, 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const customer = store.customers.find((c) => c.email === email);
  if (!customer || !verifyPassword(password, customer.passwordSalt, customer.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signToken({ role: 'customer', sub: customer.id, exp: Date.now() + 7 * 24 * 3600 * 1000 });
  res.json({ token, customer: toPublicCustomer(customer) });
});

app.get('/api/auth/me', requireCustomer, (req, res) => {
  const customerId = (req as Request & { customerId?: string }).customerId;
  const customer = store.customers.find((c) => c.id === customerId);
  if (!customer) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const orders = store.orders.filter((o) => o.customerId === customer.id);
  res.json({ customer: toPublicCustomer(customer), orders });
});

app.put('/api/auth/wishlist', requireCustomer, (req, res) => {
  const customerId = (req as Request & { customerId?: string }).customerId;
  const customer = store.customers.find((c) => c.id === customerId);
  if (!customer) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const list = Array.isArray(req.body?.wishlist) ? req.body.wishlist : [];
  customer.wishlist = list
    .filter((id: unknown): id is string => typeof id === 'string')
    .filter((id: string) => store.products.some((p) => p.id === id))
    .slice(0, 100);
  persistStore();
  res.json({ wishlist: customer.wishlist });
});

// ---------- ADMIN AUTH ROUTES ----------

app.get('/api/admin/auth-status', (_req, res) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const fileCred = readJsonSafe<AdminCredentialFile>(AUTH_FILE);
  res.json({
    needsSetup: !envConfigured && !fileCred,
    envOverride: envConfigured,
  });
});

// One-time first-run admin setup when ADMIN_PASSCODE is unset
app.post('/api/admin/claim', (req, res) => {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    res.status(409).json({ error: 'Administrator passcode is configured via server environment.' });
    return;
  }
  if (readJsonSafe<AdminCredentialFile>(AUTH_FILE)) {
    res.status(409).json({ error: 'Administrator account has already been set up. Please sign in.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8) {
    res.status(400).json({ error: 'Choose an administrator password with at least 8 characters.' });
    return;
  }
  const { salt, hash } = hashPassword(password);
  writeJsonAtomic(AUTH_FILE, {
    salt,
    hash,
    createdAt: new Date().toISOString(),
  } satisfies AdminCredentialFile);

  const token = signToken({ role: 'admin', sub: 'owner', exp: Date.now() + 24 * 3600 * 1000 });
  res.status(201).json({ token });
});

app.post('/api/admin/login', (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) {
    res.status(400).json({ error: 'Enter your administrator password.' });
    return;
  }

  // Env ADMIN_PASSCODE always takes precedence
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    if (!constantTimeStringMatch(password, envPass)) {
      res.status(401).json({ error: 'Incorrect administrator password.' });
      return;
    }
    const token = signToken({ role: 'admin', sub: 'owner', exp: Date.now() + 24 * 3600 * 1000 });
    res.json({ token });
    return;
  }

  const fileCred = readJsonSafe<AdminCredentialFile>(AUTH_FILE);
  if (!fileCred) {
    res.status(409).json({ error: 'Administrator setup required first.' });
    return;
  }
  if (!verifyPassword(password, fileCred.salt, fileCred.hash)) {
    res.status(401).json({ error: 'Incorrect administrator password.' });
    return;
  }
  const token = signToken({ role: 'admin', sub: 'owner', exp: Date.now() + 24 * 3600 * 1000 });
  res.json({ token });
});

// ---------- PROTECTED ADMIN ROUTES ----------

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const activeOrders = store.orders.filter((o) => o.orderStatus !== 'Cancelled');
  const totalSalesPkr = activeOrders.reduce((sum, o) => sum + o.totalPkr, 0);
  const pendingOrders = store.orders.filter((o) => o.orderStatus === 'Pending').length;
  const awaitingVerificationCount = store.orders.filter((o) => o.paymentStatus === 'Awaiting Verification').length;
  const lowStockProducts = store.products.filter((p) => p.stock <= p.lowStockThreshold);
  const outOfStockCount = store.products.filter((p) => p.stock === 0).length;

  res.json({
    totalSalesPkr,
    totalOrders: store.orders.length,
    pendingOrders,
    awaitingVerificationCount,
    lowStockProducts,
    outOfStockCount,
    totalProducts: store.products.length,
    recentOrders: store.orders.slice(0, 10),
  });
});

// Admin image upload (strict magic-byte check + path confinement)
app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Upload a valid JPEG, PNG, or WebP image file.' });
    return;
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 4 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be smaller than 4 MB.' });
    return;
  }
  const detected = detectImageExtension(buffer);
  if (!detected) {
    res.status(400).json({ error: 'File content does not match a valid image format.' });
    return;
  }
  const fileName = `${crypto.randomUUID()}${detected.ext}`;
  const resolvedPath = path.resolve(UPLOADS_DIR, fileName);
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload destination.' });
    return;
  }
  fs.writeFileSync(resolvedPath, buffer);
  res.status(201).json({ url: `/uploads/${fileName}` });
});

// Products CRUD
app.post('/api/admin/products', requireAdmin, (req, res) => {
  const b = req.body || {};
  const name = cleanStr(b.name, 140);
  const sku = cleanStr(b.sku, 60).toUpperCase();
  const categoryId = cleanStr(b.categoryId, 80);

  if (!name || !sku || !categoryId) {
    res.status(400).json({ error: 'Product name, SKU, and category are required.' });
    return;
  }
  if (!store.categories.some((c) => c.id === categoryId)) {
    res.status(400).json({ error: 'Selected category does not exist.' });
    return;
  }
  if (store.products.some((p) => p.sku.toUpperCase() === sku)) {
    res.status(409).json({ error: 'A product with this SKU already exists.' });
    return;
  }

  const rawImages = Array.isArray(b.images) ? b.images : [];
  const images = rawImages.map(sanitizeImageUrl).filter((u: string | null): u is string => Boolean(u)).slice(0, 8);
  const now = new Date().toISOString();
  const baseSlug = slugify(name) || `product-${Date.now()}`;
  const slug = store.products.some((p) => p.slug === baseSlug) ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const specs = Array.isArray(b.specifications)
    ? b.specifications
        .slice(0, 20)
        .map((s: unknown) => ({
          label: cleanStr((s as { label?: string })?.label, 60),
          value: cleanStr((s as { value?: string })?.value, 160),
        }))
        .filter((s: { label: string; value: string }) => s.label && s.value)
    : [];

  const product: Product = {
    id: `prod-${crypto.randomUUID().slice(0, 8)}`,
    sku,
    name,
    slug,
    categoryId,
    subcategory: cleanStr(b.subcategory, 80) || 'General',
    pricePkr: Math.round(cleanNum(b.pricePkr, 0, 0, 50000000)),
    compareAtPricePkr: b.compareAtPricePkr ? Math.round(cleanNum(b.compareAtPricePkr, 0, 0, 50000000)) : null,
    stock: Math.floor(cleanNum(b.stock, 0, 0, 100000)),
    lowStockThreshold: Math.floor(cleanNum(b.lowStockThreshold, 3, 0, 1000)),
    images: images.length > 0 ? images : ['/src/assets/images/cat_tiles_showroom_1798652550747.jpg'],
    shortDescription: cleanStr(b.shortDescription, 280),
    description: cleanStr(b.description, 2500),
    dimensions: cleanStr(b.dimensions, 120),
    material: cleanStr(b.material, 120),
    color: cleanStr(b.color, 80),
    finish: cleanStr(b.finish, 80),
    warranty: cleanStr(b.warranty, 120),
    isFragile: Boolean(b.isFragile),
    isFeatured: Boolean(b.isFeatured),
    isBestSeller: Boolean(b.isBestSeller),
    isNewArrival: Boolean(b.isNewArrival),
    isDemo: Boolean(b.isDemo),
    specifications: specs,
    createdAt: now,
    updatedAt: now,
  };

  store.products.unshift(product);
  persistStore();
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const existing = store.products[idx];
  const b = req.body || {};

  const sku = cleanStr(b.sku ?? existing.sku, 60).toUpperCase();
  if (store.products.some((p) => p.id !== id && p.sku.toUpperCase() === sku)) {
    res.status(409).json({ error: 'Another product already uses this SKU.' });
    return;
  }
  const categoryId = cleanStr(b.categoryId ?? existing.categoryId, 80);
  if (!store.categories.some((c) => c.id === categoryId)) {
    res.status(400).json({ error: 'Selected category does not exist.' });
    return;
  }

  const rawImages = Array.isArray(b.images) ? b.images : existing.images;
  const images = rawImages.map(sanitizeImageUrl).filter((u: string | null): u is string => Boolean(u)).slice(0, 8);
  const specs = Array.isArray(b.specifications)
    ? b.specifications
        .slice(0, 20)
        .map((s: unknown) => ({
          label: cleanStr((s as { label?: string })?.label, 60),
          value: cleanStr((s as { value?: string })?.value, 160),
        }))
        .filter((s: { label: string; value: string }) => s.label && s.value)
    : existing.specifications;

  const updated: Product = {
    ...existing,
    sku,
    name: cleanStr(b.name ?? existing.name, 140) || existing.name,
    categoryId,
    subcategory: cleanStr(b.subcategory ?? existing.subcategory, 80) || existing.subcategory,
    pricePkr: b.pricePkr !== undefined ? Math.round(cleanNum(b.pricePkr, existing.pricePkr, 0, 50000000)) : existing.pricePkr,
    compareAtPricePkr:
      b.compareAtPricePkr === null || b.compareAtPricePkr === ''
        ? null
        : b.compareAtPricePkr !== undefined
        ? Math.round(cleanNum(b.compareAtPricePkr, 0, 0, 50000000))
        : existing.compareAtPricePkr,
    stock: b.stock !== undefined ? Math.floor(cleanNum(b.stock, existing.stock, 0, 100000)) : existing.stock,
    lowStockThreshold:
      b.lowStockThreshold !== undefined
        ? Math.floor(cleanNum(b.lowStockThreshold, existing.lowStockThreshold, 0, 1000))
        : existing.lowStockThreshold,
    images: images.length > 0 ? images : existing.images,
    shortDescription: cleanStr(b.shortDescription ?? existing.shortDescription, 280),
    description: cleanStr(b.description ?? existing.description, 2500),
    dimensions: cleanStr(b.dimensions ?? existing.dimensions, 120),
    material: cleanStr(b.material ?? existing.material, 120),
    color: cleanStr(b.color ?? existing.color, 80),
    finish: cleanStr(b.finish ?? existing.finish, 80),
    warranty: cleanStr(b.warranty ?? existing.warranty, 120),
    isFragile: b.isFragile !== undefined ? Boolean(b.isFragile) : existing.isFragile,
    isFeatured: b.isFeatured !== undefined ? Boolean(b.isFeatured) : existing.isFeatured,
    isBestSeller: b.isBestSeller !== undefined ? Boolean(b.isBestSeller) : existing.isBestSeller,
    isNewArrival: b.isNewArrival !== undefined ? Boolean(b.isNewArrival) : existing.isNewArrival,
    isDemo: b.isDemo !== undefined ? Boolean(b.isDemo) : existing.isDemo,
    specifications: specs,
    updatedAt: new Date().toISOString(),
  };

  store.products[idx] = updated;
  persistStore();
  res.json({ product: updated });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  store.products.splice(idx, 1);
  persistStore();
  res.json({ deleted: true });
});

// Categories CRUD
app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const b = req.body || {};
  const name = cleanStr(b.name, 80);
  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const slug = slugify(name) || `category-${Date.now()}`;
  const subcategories = Array.isArray(b.subcategories)
    ? b.subcategories.map((s: unknown) => cleanStr(s, 60)).filter(Boolean).slice(0, 20)
    : [];
  const category: Category = {
    id: `cat-${crypto.randomUUID().slice(0, 8)}`,
    name,
    slug,
    description: cleanStr(b.description, 400),
    image: sanitizeImageUrl(b.image) || '/src/assets/images/cat_tiles_showroom_1798652550747.jpg',
    subcategories,
    displayOrder: Math.floor(cleanNum(b.displayOrder, store.categories.length + 1, 1, 100)),
  };
  store.categories.push(category);
  persistStore();
  res.status(201).json({ category });
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const idx = store.categories.findIndex((c) => c.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  const existing = store.categories[idx];
  const b = req.body || {};
  const subcategories = Array.isArray(b.subcategories)
    ? b.subcategories.map((s: unknown) => cleanStr(s, 60)).filter(Boolean).slice(0, 20)
    : existing.subcategories;

  const updated: Category = {
    ...existing,
    name: cleanStr(b.name ?? existing.name, 80) || existing.name,
    description: cleanStr(b.description ?? existing.description, 400),
    image: sanitizeImageUrl(b.image) || existing.image,
    subcategories,
    displayOrder: b.displayOrder !== undefined ? Math.floor(cleanNum(b.displayOrder, existing.displayOrder, 1, 100)) : existing.displayOrder,
  };
  store.categories[idx] = updated;
  persistStore();
  res.json({ category: updated });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  if (store.products.some((p) => p.categoryId === id)) {
    res.status(409).json({ error: 'Move or delete products in this category before removing it.' });
    return;
  }
  const idx = store.categories.findIndex((c) => c.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  store.categories.splice(idx, 1);
  persistStore();
  res.json({ deleted: true });
});

// Orders Management
app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  res.json({ orders: store.orders });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const order = store.orders.find((o) => o.id === id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const b = req.body || {};
  const now = new Date().toISOString();
  let statusChangedNote = '';

  if (b.orderStatus !== undefined) {
    if (!VALID_ORDER_STATUSES.includes(b.orderStatus)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    if (order.orderStatus !== b.orderStatus) {
      // Restock items if transitioning to Cancelled
      if (b.orderStatus === 'Cancelled' && order.orderStatus !== 'Cancelled') {
        for (const item of order.items) {
          const prod = store.products.find((p) => p.id === item.productId);
          if (prod) prod.stock += item.quantity;
        }
      }
      order.orderStatus = b.orderStatus;
      statusChangedNote = cleanStr(b.note, 240) || `Order status updated to ${b.orderStatus}.`;
    }
  }

  if (b.paymentStatus !== undefined) {
    if (!VALID_PAYMENT_STATUSES.includes(b.paymentStatus)) {
      res.status(400).json({ error: 'Invalid payment status.' });
      return;
    }
    if (order.paymentStatus !== b.paymentStatus) {
      order.paymentStatus = b.paymentStatus;
      const pNote = `Payment marked as ${b.paymentStatus}.`;
      statusChangedNote = statusChangedNote ? `${statusChangedNote} ${pNote}` : pNote;
    }
  }

  if (b.courierName !== undefined) order.courierName = cleanStr(b.courierName, 80);
  if (b.trackingNumber !== undefined) order.trackingNumber = cleanStr(b.trackingNumber, 80);

  if (statusChangedNote) {
    order.timeline.push({
      status: order.orderStatus,
      note: statusChangedNote,
      timestamp: now,
    });
  }
  order.updatedAt = now;
  persistStore();
  res.json({ order });
});

// Store Settings
app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  res.json({ settings: store.settings, gateways: getGatewayAvailability() });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const b = req.body || {};
  const existing = store.settings;

  const shippingZones = Array.isArray(b.shippingZones)
    ? b.shippingZones
        .slice(0, 60)
        .map((z: unknown) => {
          const obj = z as Record<string, unknown>;
          return {
            city: cleanStr(obj.city, 60),
            province: cleanStr(obj.province, 60),
            ratePkr: Math.round(cleanNum(obj.ratePkr, 0, 0, 200000)),
            fragileSurchargePkr: Math.round(cleanNum(obj.fragileSurchargePkr, 0, 0, 200000)),
            estimatedDays: cleanStr(obj.estimatedDays, 40) || '2–5 Business Days',
          };
        })
        .filter((z: { city: string; province: string }) => Boolean(z.city && z.province))
    : existing.shippingZones;

  store.settings = {
    ...existing,
    brandName: cleanStr(b.brandName ?? existing.brandName, 80) || existing.brandName,
    tagline: cleanStr(b.tagline ?? existing.tagline, 120),
    urduBrandName: cleanStr(b.urduBrandName ?? existing.urduBrandName, 80),
    urduTagline: cleanStr(b.urduTagline ?? existing.urduTagline, 160),
    heroHeadline: cleanStr(b.heroHeadline ?? existing.heroHeadline, 120) || existing.heroHeadline,
    heroSubtitle: cleanStr(b.heroSubtitle ?? existing.heroSubtitle, 240),
    heroImage: sanitizeImageUrl(b.heroImage) || existing.heroImage,
    promoBannerEnabled: b.promoBannerEnabled !== undefined ? Boolean(b.promoBannerEnabled) : existing.promoBannerEnabled,
    promoBannerText: cleanStr(b.promoBannerText ?? existing.promoBannerText, 220),
    secondaryBannerTitle: cleanStr(b.secondaryBannerTitle ?? existing.secondaryBannerTitle, 120),
    secondaryBannerSubtitle: cleanStr(b.secondaryBannerSubtitle ?? existing.secondaryBannerSubtitle, 280),
    secondaryBannerImage: sanitizeImageUrl(b.secondaryBannerImage) || existing.secondaryBannerImage,
    phone: cleanStr(b.phone ?? existing.phone, 40),
    whatsappNumber: cleanStr(b.whatsappNumber ?? existing.whatsappNumber, 30).replace(/\D/g, ''),
    email: cleanStr(b.email ?? existing.email, 120),
    showroomAddress: cleanStr(b.showroomAddress ?? existing.showroomAddress, 240),
    showroomHours: cleanStr(b.showroomHours ?? existing.showroomHours, 160),
    city: cleanStr(b.city ?? existing.city, 60),
    freeDeliveryThresholdPkr: Math.round(cleanNum(b.freeDeliveryThresholdPkr ?? existing.freeDeliveryThresholdPkr, 0, 0, 10000000)),
    defaultShippingRatePkr: Math.round(cleanNum(b.defaultShippingRatePkr ?? existing.defaultShippingRatePkr, 0, 0, 200000)),
    defaultFragileSurchargePkr: Math.round(cleanNum(b.defaultFragileSurchargePkr ?? existing.defaultFragileSurchargePkr, 0, 0, 200000)),
    shippingZones,
    bankTransferEnabled: b.bankTransferEnabled !== undefined ? Boolean(b.bankTransferEnabled) : existing.bankTransferEnabled,
    bankName: cleanStr(b.bankName ?? existing.bankName, 120),
    bankAccountTitle: cleanStr(b.bankAccountTitle ?? existing.bankAccountTitle, 120),
    bankAccountNumber: cleanStr(b.bankAccountNumber ?? existing.bankAccountNumber, 80),
    bankIban: cleanStr(b.bankIban ?? existing.bankIban, 80),
    bankInstructions: cleanStr(b.bankInstructions ?? existing.bankInstructions, 500),
    codEnabled: b.codEnabled !== undefined ? Boolean(b.codEnabled) : existing.codEnabled,
    aboutStory: cleanStr(b.aboutStory ?? existing.aboutStory, 2000),
    updatedAt: new Date().toISOString(),
  };
  persistStore();
  res.json({ settings: store.settings });
});

// Unknown API route handler
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Global error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AZAN TRADERS server running on port ${PORT}`);
  });
}

startServer();
