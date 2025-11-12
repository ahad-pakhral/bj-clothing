


export interface ProductVariant {
  color: string;
  size: string;
  stock: number;
  id?: string; 
}

export interface Product {
  id: string; 
  name: string;
  name_lowercase?: string;
  name_keywords?: string[]; 
  price: number; 
  originalPrice?: number | null;
  image: string; 
  images?: string[]; // New field for gallery images

  categoryId?: string; 
  collectionId?: string; 
  dropId?: string; 

  rating?: number;
  materials?: string[]; 
  occasion?: string;
  description?: string;
  
  availableColors: string[]; 
  availableSizes: string[];  
  variants: ProductVariant[]; 

  status?: 'draft' | 'published';

  createdAt?: Date;
  updatedAt?: Date;
}

export interface Testimonial {
  id: string;
  name: string;
  review: string;
  rating: number;
  image?: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  heroImage?: string;
  status?: 'draft' | 'published';
  createdAt?: Date;
  updatedAt?: Date;
}
export type CategoryDataInput = Omit<Category, 'id' | 'createdAt' | 'updatedAt'>;


export interface Collection {
  id: string;
  name: string;
  description?: string;
  heroImage?: string; 
  image?: string; 
  isFeatured?: boolean;
  status?: 'draft' | 'published';
  createdAt?: Date;
  updatedAt?: Date;
}
export type CollectionDataInput = Omit<Collection, 'id' | 'createdAt' | 'updatedAt' | 'image'>;

export interface Drop {
  id: string;
  name: string;
  description?: string;
  heroImage?: string;
  isFeatured?: boolean;
  status?: 'draft' | 'published';
  createdAt?: Date;
  updatedAt?: Date;
}
export type DropDataInput = Omit<Drop, 'id' | 'createdAt' | 'updatedAt'>;

export interface UserData {
  id: string; 
  uid: string; // Add uid to match what AuthContext expects
  email?: string | null; 
  displayName?: string | null; 
  role?: 'user' | 'admin' | 'super_admin';
  passwordHash?: string; // Hashed password using bcrypt
  preferences?: Record<string, any>; 
  createdAt?: Date;
  updatedAt?: Date;
}

export type OrderStatus = 'Pending' | 'Processing' | 'Handed to Courier' | 'Delivered' | 'Cancelled';
export type OrderSortOption = 'date-desc' | 'date-asc' | 'total-desc' | 'total-asc';

export interface OrderFilters {
  searchTerm?: string;
  status?: OrderStatus | 'all';
  sort?: OrderSortOption;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  productName: string;
  variantName: string;
  quantity: number;
  price: number; 
}

export interface Order {
  id: string; 
  userId?: string | null; // Allow null for guest orders
  customerName: string; 
  customerEmail: string;
  customerPhone?: string | null;
  date: string; 
  subtotal: number;
  shippingCost: number;
  couponDiscount?: number;
  couponCode?: string;
  shippingDiscount?: number;
  totalAmount: number;
  status: OrderStatus;
  items: OrderItem[];
  shippingAddress: {
    street: string;
    city: string;
    postalCode: string;
    country: string;
  };
  orderNotes?: string | null;
  courierDetails?: string | null;
  paymentMethod?: 'card' | 'cod';
  paymentStatus?: 'pending' | 'paid' | 'failed';
  paymentIntentId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CartItem {
  cartItemId: string; // Unique ID for the cart item, e.g., `${productId}_${variantId}`
  productId: string;
  variantId: string;
  name: string;
  variantName: string;
  image: string;
  price: number;
  quantity: number;
  stock: number;
}


export interface SelectOption {
  id: string; 
  name: string; 
}

export type OptionType = 'productCategories' | 'productCollections' | 'productDrops';


export interface HomepageConfig { 
  id: string; 
  heroImageURL?: string | null;
  showFeaturedCollection?: boolean;
  featuredCollectionId?: string | null;
  showFeaturedDrop?: boolean;
  featuredDropId?: string | null;
  showFeaturedCategories?: boolean;
  featuredCategoryIds?: string[]; 
  updatedAt?: Date;
}

export type HomepageConfigInput = Omit<HomepageConfig, 'id' | 'updatedAt'>;

export type ProductSortOption = 'createdAt-desc' | 'createdAt-asc' | 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc';


export interface ShopFilters {
  searchTerm?: string;
  status?: 'all' | 'published' | 'draft';
  categoryIds?: string[];
  collectionIds?: string[];
  dropIds?: string[];
  minPrice?: number;
  maxPrice?: number;
  sizes?: string[];
  colors?: string[];
  materials?: string[];
  occasions?: string[];
  sort?: ProductSortOption;
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  order?: number;
  createdAt?: Date;
  updatedAt?: Date;
}
export type FAQInput = Omit<FAQ, 'id' | 'createdAt' | 'updatedAt'>;


// Coupon system types
export type CouponType = 'percentage' | 'fixed_amount' | 'free_delivery';
export type CouponConditionType = 'minimum_amount' | 'specific_products' | 'none';
export type CouponLimitType = 'time' | 'usage' | 'both' | 'none';

export interface CouponCondition {
  type: CouponConditionType;
  minimumAmount?: number;
  productIds?: string[];
}

export interface CouponLimit {
  type: CouponLimitType;
  startDate?: string;
  endDate?: string;
  maxUsage?: number;
  currentUsage?: number;
}

export interface Coupon {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: CouponType;
  value: number; // percentage (1-100) or fixed amount
  condition: CouponCondition;
  limit: CouponLimit;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type CouponInput = Omit<Coupon, 'id' | 'createdAt' | 'updatedAt'>;

export interface CouponValidationResult {
  isValid: boolean;
  coupon?: Coupon;
  error?: string;
  discount?: {
    amount: number;
    shippingDiscount: number;
  };
}

export interface ContactInfo {
  email?: string;
  phone?: string;
  address?: string;
}
export type ContactInfoInput = ContactInfo; 

export interface HeaderLink {
  text: string;
  href: string;
}

export interface HeaderConfig {
  links: HeaderLink[];
}

export interface FooterLink {
  text: string;
  href: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export interface FooterConfig {
  columns: FooterColumn[];
}

export interface PageContent {
  // Homepage Sections
  home_hero_title?: string;
  home_hero_subtitle?: string;
  home_hero_button_text?: string;
  home_hero_button_url?: string;
  home_hero_button_enabled?: boolean;

  home_craftsmanship_title?: string;
  home_craftsmanship_subtitle?: string;
  home_craftsmanship_body?: string;
  home_craftsmanship_button_text?: string;
  home_craftsmanship_button_url?: string;
  home_craftsmanship_button_enabled?: boolean;
  home_craftsmanship_image_url?: string;

  home_featured_grid_title?: string;
  home_featured_grid_subtitle?: string;
  home_featured_grid_image_1_url?: string;
  home_featured_grid_image_2_url?: string;
  home_featured_grid_image_3_url?: string;
  home_featured_grid_image_4_url?: string;

  home_closing_statement_title?: string;
  home_closing_statement_body?: string;
  home_closing_statement_image_url?: string;

  // Other Page Titles/Subtitles
  about_title?: string;
  about_subtitle?: string;
  about_body?: string;
  about_image_url?: string;

  shop_title?: string;
  shop_subtitle?: string;

  collections_title?: string;
  collections_subtitle?: string;

  contact_title?: string;
  contact_subtitle?: string;
  
  faqs_title?: string;
  faqs_subtitle?: string;
}

export interface ThemeContent {
    [themeName: string]: Partial<PageContent>;
}

export interface SiteSettings {
  siteBannerText?: string;
  showSiteBanner?: boolean;
  contactInfo?: ContactInfo;
  headerConfig?: HeaderConfig;
  footerConfig?: FooterConfig;
  developerMode_disableCache?: boolean;
  activeTheme?: string;
  pageContent?: PageContent; // Kept for backwards compatibility, but new data will use themeContent
  themeContent?: ThemeContent;
  updatedAt?: Date; 
}
export type SiteSettingsInput = Omit<SiteSettings, 'updatedAt'>;


export interface CheckoutFormValues {
  customerName: string;
  customerEmail?: string; // Now optional here, will be required for guests
  customerPhone?: string;
  shippingAddressStreet: string;
  shippingAddressCity: string;
  shippingAddressPostalCode: string;
  shippingAddressCountry: string;
  orderNotes?: string;
}

export type ProductDataInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'name_lowercase' | 'name_keywords'>;

// Analytics Types
export interface DashboardStats {
  totalRevenue: number;
  totalSales: number;
  newCustomers: number;
  totalProducts: number;
}

export interface SalesData {
  date: string;
  total: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  totalSold: number;
}

// Review Types
export interface Review {
  id: string;
  productId: string;
  userId: string;
  displayName: string;
  rating: number; // 1-5
  text: string;
  createdAt: Date;
}
export type ReviewInput = Omit<Review, 'id' | 'createdAt'>;

// Theme types
export type ThemeColors = {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  border: string;
  input: string;
  ring: string;
};

export interface Theme {
  name: string;
  label: string;
  colors: Partial<ThemeColors>;
}
