import React from 'react';
import type { Product } from '../types';
import { formatCurrency } from '../utils/receiptRenderer';

interface LowStockAlertsProps {
  lowStockProducts: Product[];
  currencySymbol: string;
  onQuickRestock: (productId: number, delta: number) => Promise<void>;
  onAddToCart: (product: Product) => void;
}

export const LowStockAlerts: React.FC<LowStockAlertsProps> = ({
  lowStockProducts,
  currencySymbol,
  onQuickRestock,
  onAddToCart,
}) => {
  return (
    <div className="panel alerts-panel">
      <div className="panel-header">
        <h2>Low-Stock Alerts ({lowStockProducts.length})</h2>
      </div>

      {lowStockProducts.length === 0 ? (
        <div className="empty-state">All tracked products are above their low-stock thresholds.</div>
      ) : (
        <ul className="alert-list">
          {lowStockProducts.map((product) => (
            <li key={product.id} className="alert-item">
              <div className="alert-item-info">
                <div className="fw-600">
                  {product.name}{' '}
                  <span className="badge badge-danger">
                    {product.stock_quantity} left (min {product.low_stock_threshold})
                  </span>
                </div>
                <div className="text-muted-sm">
                  Barcode: {product.barcode} · SKU: {product.sku} ·{' '}
                  {formatCurrency(product.unit_price, currencySymbol)}
                </div>
              </div>
              <div className="alert-item-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => void onQuickRestock(product.id, 10)}
                >
                  +10 Restock
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  onClick={() => onAddToCart(product)}
                  disabled={product.stock_quantity <= 0}
                >
                  Cart
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};