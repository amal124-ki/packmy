export interface PackageDateItem {
  id: number;
  start_date: string;
  end_date: string;
  available_slots: number;
  booked_slots: number;
  remaining_slots: number;
  price_override: number | null;
  is_active: boolean;
}

export interface ItineraryActivity {
  time: string;
  title: string;
  description: string;
  duration: string;
}

export interface OptionalActivity {
  title: string;
  description: string;
  price: number;
}

export interface PackageItineraryDay {
  id?: number;
  day_number: number;
  title: string;
  summary: string;
  image_url: string;
  meals: string;
  transport: string;
  activities: ItineraryActivity[];
  optional_activities: OptionalActivity[];
}

export interface PackageReviewItem {
  id: number;
  package_id: number;
  package_title: string;
  package_slug: string;
  user_name: string;
  user_avatar: string;
  rating: number;
  title: string;
  comment: string;
  verified_booking: boolean;
  created_at: string;
}

export interface PackageCardItem {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  destination: string;
  category: string;
  duration_days: number;
  duration_nights: number;
  price_per_person: number;
  promo_price: number | null;
  effective_price: number;
  discount_pct: number;
  capacity: number;
  hero_image: string;
  highlights: string[];
  is_published: boolean;
  is_featured: boolean;
  is_recommended: boolean;
  avg_rating: number | null;
  review_count: number;
  next_available_date: string | null;
  available_dates_count: number;
  bookings_count: number;
}

export interface PackageDetailItem extends PackageCardItem {
  gallery: string[];
  description: string;
  inclusions: string[];
  exclusions: string[];
  accommodation_details: string;
  transportation_details: string;
  important_info: string;
  dates: PackageDateItem[];
  itinerary_days: PackageItineraryDay[];
  reviews: PackageReviewItem[];
}

export interface PaymentMethodConfig {
  id: string;
  label: string;
  description: string;
}

export interface PaymentConfig {
  mode: 'test' | 'live' | string;
  provider: string;
  currency: string;
  methods: PaymentMethodConfig[];
}

export interface CheckoutQuote {
  unit_price: number;
  travellers: number;
  subtotal: number;
  addons: { title: string; price: number }[];
  addons_total: number;
  discount_amount: number;
  promo_code: string;
  promo_valid: boolean;
  promo_message: string;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
}

export interface PendingBookingDraft {
  package_id: number;
  package_slug: string;
  package_title: string;
  package_destination: string;
  package_image: string;
  duration_days: number;
  duration_nights: number;
  package_date_id: number | null;
  travel_date: string;
  travellers: number;
  optional_addons: { title: string; price: number }[];
  promo_code: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  special_requests?: string;
  idempotency_key: string;
}

export interface PaymentRecord {
  id: number;
  transaction_ref: string;
  booking_id: number;
  booking_reference: string;
  package_title: string;
  amount: number;
  currency: string;
  payment_method: string;
  payment_mode: string;
  provider: string;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded' | string;
  paid_at: string | null;
  created_at: string;
}

export interface BookingRecord {
  id: number;
  reference: string;
  user_id: number;
  package_id: number;
  package_slug: string;
  package_title: string;
  package_destination: string;
  package_image: string;
  duration_days: number;
  duration_nights: number;
  package_date_id: number | null;
  travel_date: string;
  travel_date_display: string;
  travellers: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  special_requests: string;
  optional_addons: { title: string; price: number }[];
  promo_code: string;
  unit_price: number;
  subtotal: number;
  addons_total: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  status: 'pending_payment' | 'confirmed' | 'completed' | 'cancelled' | string;
  cancellation_reason: string;
  payment_status: string;
  payment_mode: string;
  latest_payment: PaymentRecord | null;
  payments: PaymentRecord[];
  created_at: string;
}

export interface StorefrontDestination {
  name: string;
  package_count: number;
  min_price: number;
  image: string;
}

export interface StorefrontPromo {
  code: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_spend: number;
  valid_until: string | null;
}

export interface StorefrontData {
  featured_packages: PackageCardItem[];
  recommended_packages: PackageCardItem[];
  promo_packages: PackageCardItem[];
  destinations: StorefrontDestination[];
  active_promos: StorefrontPromo[];
  recent_reviews: PackageReviewItem[];
  stats: {
    total_packages: number;
    total_destinations: number;
    total_attractions: number;
    total_bookings: number;
  };
}

export function formatRM(amount: number): string {
  return `RM ${Number(amount || 0).toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatRMWhole(amount: number): string {
  return `RM ${Math.round(Number(amount || 0)).toLocaleString('en-MY')}`;
}
