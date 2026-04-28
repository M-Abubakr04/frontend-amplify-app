// ─── Billing Plans ────────────────────────────────────────────────────────────

export interface BillingPlan {
  id: number;
  name: string;
  title: string;
  price: number;
  period: "month" | "year";
  active_profiles: number;
  capability: string;
  [key: string]: unknown;
}

export interface BillingPlansResponse {
  success: boolean;
  data: BillingPlan[];
}

export interface SortedPlans {
  trainer: {
    month: BillingPlan[];
    year: BillingPlan[];
  };
  gym: {
    month: BillingPlan[];
    year: BillingPlan[];
  };
}

// ─── Subscription ─────────────────────────────────────────────────────────────

export interface BillingPaymentSource {
  masked_number: string;
  card_type: string;
  month: number;
  year: number;
  [key: string]: unknown;
}

export interface BillingSubscriptionData {
  id?: string;
  plan_id?: string;
  status?: string;
  coupon?: string | null;
  coupons?: { coupon_id: string; applied_count: number; object: string }[];
  trial_start?: number | null;
  trial_end?: number | null;
  plan_amount?: number;
  plan_unit_price?: number;
  next_billing_at?: number;
  current_term_start?: number;
  current_term_end?: number;
  billing_period?: number;
  billing_period_unit?: string;
  auto_collection?: string;
  addons?: {
    id: string;
    quantity: number;
    unit_price: number;
    amount: number;
    object: string;
  }[];
  [key: string]: unknown;
}

export interface BillingSubscription {
  id: number;
  status: string;
  next_billing_at: number;
  plan: BillingPlan | null;
  payment_source: BillingPaymentSource | null;
  subscription_data: BillingSubscriptionData;
  [key: string]: unknown;
}

export interface BillingSubscriptionResponse {
  success: boolean;
  data: BillingSubscription;
}

// ─── Invoices ─────────────────────────────────────────────────────────────────

export interface BillingInvoice {
  id: string;
  date: number;
  product: string;
  total: number;
  status: string;
  [key: string]: unknown;
}

export interface BillingInvoicesMeta {
  data: BillingInvoice[];
  total?: number;
  per_page?: number;
  current_page?: number;
  [key: string]: unknown;
}

export interface BillingInvoicesResponse {
  success: boolean;
  data: BillingInvoicesMeta;
}

export interface InvoiceDownloadResponse {
  success: boolean;
  data: {
    download_url: string;
  };
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export interface UpdateSubscriptionPayload {
  plan_id: number;
}

export interface ApplyCouponPayload {
  coupon: string;
}

export interface ApplyCouponResponse {
  applied: boolean;
  [key: string]: unknown;
}

// ─── Component Props ──────────────────────────────────────────────────────────

export interface PlanChangeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: BillingPlan | null;
  currentSubscription: BillingSubscription | null;
  actionType: "Upgrade" | "Downgrade";
  onSuccess: () => void;
}

export interface CouponModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

// ─── Page Tabs ────────────────────────────────────────────────────────────────

export type BillingTabId = "plan" | "invoices";

export interface BillingTabDef {
  id: BillingTabId;
  label: string;
}

export const BILLING_TAB_LABELS: Record<BillingTabId, string> = {
  plan: "Your Plan",
  invoices: "Invoices",
};
