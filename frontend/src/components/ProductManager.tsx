import React, { useState } from 'react';
import type { Product, ProductCreatePayload } from '../types';
import { formatCurrency } from '../utils/receiptRenderer';

interface ProductManagerProps {
  products: Product[];
  currencySymbol: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onAddToCart: (product: Product) => void;
  onCreateProduct: (payload: ProductCreatePayload) => Promise<void>;
  onAdjustStock: (productId: number, delta: number) => Promise<void>;
}

export const ProductManager: React.FC<ProductManagerProps> = ({
  products,
  currencySymbol,
  searchQuery,
  onSearchChange,
  onAddToCart,
  onCreateProduct,
  onAdjustStock,
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('General');
  const [unitPrice, setUnitPrice] = useState('4.99');
  const [stockQuantity, setStockQuantity] = useState('20');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await onCreateProduct({
        barcode: barcode.trim(),
        sku: sku.trim(),
        name: name.trim(),
        category: category.trim() || 'General',
        unit_price: parseFloat(unitPrice) || 0,
        stock_quantity: parseInt(stockQuantity, 10) || 0,
        low_stock_threshold: parseInt(lowStockThreshold, 10) || 0,
      });
      setBarcode('');
      setSku('');
      setName('');
      setCategory('General');
      setUnitPrice('4.99');
      setStockQuantity('20');
      setLowStockThreshold('5');
      setShowCreateForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel inventory-panel">
      <div className="panel-header">
        <h2>Catalog & Inventory ({products.length})</h2>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowCreateForm((prev) => !prev)}
        >
          {showCreateForm ? 'Cancel New Product' : '+ New Product'}
        </button>
      </div>

      {showCreateForm && (
        <form onSubmit={handleCreateSubmit} className="create-product-form">
          <h3>Register New Product</h3>
          {formError && <div className="alert alert-danger">{formError}</div>}
          <div className="form-grid-3">
            <label className="field">
              <span>Barcode</span>
              <input
                type="text"
                className="input"
                required
                placeholder="8901000000099"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
              />
            </label>
            <label className="field">
              <span>SKU</span>
              <input
                type="text"
                className="input"
                required
                placeholder="NEW-009"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Product Name</span>
              <input
                type="text"
                className="input"
                required
                placeholder="Matcha Green Tea Tin"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Category</span>
              <input
                type="text"
                className="input"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Unit Price</span>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input"
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Initial Stock</span>
              <input
                type="number"
                min="0"
                className="input"
                required
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Low-Stock Alert Threshold</span>
              <input
                type="number"
                min="0"
                className="input"
                required
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
              />
            </label>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Product'}
          </button>
        </form>
      )}

      <div className="search-row">
        <input
          type="text"
          className="input"
          placeholder="Filter catalog by name, barcode, SKU, or category..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Barcode / SKU</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>
                  <div className="fw-600">{product.name}</div>
                  <div className="text-muted-sm">{product.category}</div>
                </td>
                <td className="mono">
                  <div>{product.barcode}</div>
                  <div className="text-muted-sm">{product.sku}</div>
                </td>
                <td className="fw-600">
                  {formatCurrency(product.unit_price, currencySymbol)}
                </td>
                <td>
                  <span
                    className={`badge ${product.is_low_stock ? 'badge-danger' : 'badge-ok'}`}
                  >
                    {product.stock_quantity}
                  </span>
                </td>
                <td>
                  <div className="action-row">
                    <button
                      type="button"
                      className="btn btn-primary btn-xs"
                      onClick={() => onAddToCart(product)}
                      disabled={product.stock_quantity <= 0}
                    >
                      + Cart
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      onClick={() => void onAdjustStock(product.id, 5)}
                    >
                      +5 Stock
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};