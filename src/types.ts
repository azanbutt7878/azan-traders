export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'COD' | 'BANK_TRANSFER' | 'SAFEPAY' | 'PAYFAST';

export type PaymentStatus =
  | 'Pending COD'
  | 'Awaiting Verification'
  | 'Pending Gateway'
  | 'Paid'
  | 'Rejected'
  | 'Refunded';

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  categoryId: string;
  subcategory: string;
  pricePkr: number;
  compareAtPricePkr?: number | null;
  stock: number;
  lowStockThreshold: number;
  images: string[];
  shortDescription: string;
  description: string;
  dimensions: string;
  material: string;
  color: string;
  finish: string;
  warranty: string;
  isFragile: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isDemo: boolean;
  specifications: ProductSpec[];
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  subcategories: string[];
  displayOrder: number;
}

export interface ShippingZone {
  city: string;
  province: string;
  ratePkr: number;
  fragileSurchargePkr: number;
  estimatedDays: string;
}

export interface StoreSettings {
  brandName: string;
  tagline: string;
  urduBrandName?: string;
  urduTagline?: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroImage: string;
  promoBannerEnabled: boolean;
  promoBannerText: string;
  secondaryBannerTitle: string;
  secondaryBannerSubtitle: string;
  secondaryBannerImage: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  showroomAddress: string;
  showroomHours: string;
  city: string;
  freeDeliveryThresholdPkr: number;
  defaultShippingRatePkr: number;
  defaultFragileSurchargePkr: number;
  shippingZones: ShippingZone[];
  bankTransferEnabled: boolean;
  bankName: string;
  bankAccountTitle: string;
  bankAccountNumber: string;
  bankIban: string;
  bankInstructions: string;
  codEnabled: boolean;
  aboutStory: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  image: string;
  unitPricePkr: number;
  quantity: number;
  lineTotalPkr: number;
  isFragile: boolean;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  note: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string | null;
  customerName: string;
  phone: string;
  email?: string;
  province: string;
  city: string;
  address: string;
  notes?: string;
  items: OrderItem[];
  subtotalPkr: number;
  shippingPkr: number;
  fragileHandlingPkr: number;
  totalPkr: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  orderStatus: OrderStatus;
  trackingNumber?: string;
  courierName?: string;
  timeline: OrderStatusEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  wishlist: string[];
  createdAt: string;
}

export interface PaymentGatewayAvailability {
  cod: boolean;
  bankTransfer: boolean;
  safepayConfigured: boolean;
  payfastConfigured: boolean;
}

export interface AdminOverview {
  totalSalesPkr: number;
  totalOrders: number;
  pendingOrders: number;
  awaitingVerificationCount: number;
  lowStockProducts: Product[];
  outOfStockCount: number;
  totalProducts: number;
  recentOrders: Order[];
}

export interface BootstrapData {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  gateways: PaymentGatewayAvailability;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'shop'; category?: string; subcategory?: string; search?: string; filter?: 'best' | 'new' | 'featured' }
  | { page: 'product'; slug: string }
  | { page: 'checkout' }
  | { page: 'order-confirmation'; orderNumber: string; phone: string }
  | { page: 'track-order'; orderNumber?: string }
  | { page: 'wishlist' }
  | { page: 'account' }
  | { page: 'admin' }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'policy'; type: 'privacy' | 'shipping' | 'terms' | 'refund' };
