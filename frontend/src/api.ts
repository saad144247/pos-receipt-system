import type {
  CheckoutPayload,
  DailySalesSummary,
  Product,
  ProductCreatePayload,
  ProductUpdatePayload,
  Sale,
  StoreConfig,
} from './types';

type ViteEnvMeta = ImportMeta & {
  env?: {
    VITE_API_BASE_URL?: string;
  };
};

const rawApiBase = (import.meta as ViteEnvMeta).env?.VITE_API_BASE_URL?.trim();
const API_BASE = rawApiBase ? rawApiBase.replace(/\/+$/, '') : '/api';

async function parseResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const errorBody = await res.json();
      if (typeof errorBody?.detail === 'string') {
        message = errorBody.detail;
      }
    } catch {
      // Fallback to status message if body is not JSON
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export async function fetchStoreConfig(): Promise<StoreConfig> {
  const res = await fetch(`${API_BASE}/config/store`);
  return parseResponse<StoreConfig>(res);
}

export async function fetchProducts(search?: string, lowStockOnly = false): Promise<Product[]> {
  const params = new URLSearchParams();
  if (search && search.trim()) {
    params.set('search', search.trim());
  }
  if (lowStockOnly) {
    params.set('low_stock_only', 'true');
  }
  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${API_BASE}/products${query}`);
  return parseResponse<Product[]>(res);
}

export async function fetchProductByBarcode(barcode: string): Promise<Product> {
  const encoded = encodeURIComponent(barcode.trim());
  const res = await fetch(`${API_BASE}/products/barcode/${encoded}`);
  return parseResponse<Product>(res);
}

export async function fetchLowStockProducts(): Promise<Product[]> {
  const res = await fetch(`${API_BASE}/products/low-stock`);
  return parseResponse<Product[]>(res);
}

export async function createProduct(payload: ProductCreatePayload): Promise<Product> {
  const res = await fetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseResponse<Product>(res);
}

export async function updateProduct(productId: number, payload: ProductUpdatePayload): Promise<Product> {
  const res = await fetch(`${API_BASE}/products/${productId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseResponse<Product>(res);
}

export async function adjustProductStock(productId: number, delta: number): Promise<Product> {
  const res = await fetch(`${API_BASE}/products/${productId}/adjust-stock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ delta }),
  });
  return parseResponse<Product>(res);
}

export async function submitCheckout(payload: CheckoutPayload): Promise<Sale> {
  const res = await fetch(`${API_BASE}/sales/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseResponse<Sale>(res);
}

export async function fetchSales(limit = 50): Promise<Sale[]> {
  const res = await fetch(`${API_BASE}/sales?limit=${limit}`);
  return parseResponse<Sale[]>(res);
}

export async function fetchSaleById(saleId: number): Promise<Sale> {
  const res = await fetch(`${API_BASE}/sales/${saleId}`);
  return parseResponse<Sale>(res);
}

export async function fetchDailySalesLedger(targetDate?: string): Promise<DailySalesSummary> {
  const params = new URLSearchParams();
  if (targetDate) {
    params.set('target_date', targetDate);
  }
  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${API_BASE}/reports/daily-sales${query}`);
  return parseResponse<DailySalesSummary>(res);
}