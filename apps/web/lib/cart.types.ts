
export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  default_currency: string;
}

export interface MenuCategory {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
}

export interface ModifierOption {
  id: string;
  name: string;
  price_adjustment: number | string;
  display_order: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  selection_type: "single" | "multiple";
  min_selections: number;
  max_selections: number | null;
  is_required: boolean;
  display_order: number;
  options: ModifierOption[];
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price: number | string;
  currency: string;
  preparation_time_minutes: number | null;
  is_available: boolean;
  display_order: number;
  modifier_groups: ModifierGroup[];
}

export interface SelectedModifierGroup {
  groupId: string;
  groupName: string;
  options: {
    id: string;
    name: string;
    unitPrice: number;
  }[];
}

export interface CartLine {
  key: string;
  item: MenuItem;
  quantity: number;
  selectedModifiers: SelectedModifierGroup[];
  note: string;
  unitPrice: number;
}

export type PaymentMethod =
  | "cash"
  | "mtn_momo"
  | "orange_money"
  | "card";

export interface CheckoutResult {
  orderId: string;
  orderNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: PaymentMethod;
  currency: string;
  subtotal: string;
  total: string;
}

export interface CheckoutApiResponse {
  success: boolean;
  message?: string;
  data?: CheckoutResult;
}
