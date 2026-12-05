export type PaymentMethod = 'CASH' | 'CARD' | 'MOBILE_PAY';

export interface StoreConfig {
  store_name: string;
  store_address: string;
  store_phone: string;
  store_tax_id: string;
  default_tax_rate: number;
  currency_symbol: string;
}

export interface Product {
  id: number;
  barcode: string;
  sku: string;
  name: string;
  category: string;
  unit_price: string;
  stock_quantity: number;
  low_stock_threshold: number;
  is_low_stock: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductCreatePayload {
  barcode: string;
  sku: string;
  name: string;
  category: string;
  unit_price: number;
  stock_quantity: number;
  low_stock_threshold: number;
}

export interface ProductUpdatePayload {
  barcode?: string;
  sku?: string;
  name?: string;
  category?: string;
  unit_price?: number;
  stock_quantity?: number;
  low_stock_threshold?: number;
}

export interface CartLineItem {
  product: Product;
  quantity: number;
}

export interface CheckoutItemPayload {
  product_id: number;
  quantity: number;
}

export interface CheckoutPayload {
  items: CheckoutItemPayload[];
  discount_percent: number;
  tax_rate?: number;
  payment_method: PaymentMethod;
  amount_tendered?: number;
  cashier_name: string;
}

export interface SaleItem {
  id: number;
  product_id: number;
  barcode: string;
  sku: string;
  product_name: string;
  quantity: number;
  unit_price: string;
  line_total: string;
}

export interface Sale {
  id: number;
  receipt_number: string;
  cashier_name: string;
  payment_method: PaymentMethod | string;
  subtotal: string;
  discount_rate: string;
  discount_amount: string;
  tax_rate: string;
  tax_amount: string;
  total_amount: string;
  amount_tendered: string;
  change_due: string;
  created_at: string;
  items: SaleItem[];
}

export interface PaymentBreakdown {
  payment_method: string;
  transaction_count: number;
  total_amount: string;
}

export interface DailySalesSummary {
  date: string;
  total_transactions: number;
  total_items_sold: number;
  gross_subtotal: string;
  total_discounts: string;
  total_tax: string;
  net_revenue: string;
  payment_breakdown: PaymentBreakdown[];
  sales: Sale[];
}