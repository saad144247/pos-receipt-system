import React, { useEffect, useState } from 'react';
import type { CartLineItem, PaymentMethod } from '../types';
import { formatCurrency } from '../utils/receiptRenderer';

interface CheckoutCartProps {
  items: CartLineItem[];
  currencySymbol: string;
  defaultTaxRate: number;
  cashierName: string;
  isSubmitting: boolean;
  onCashierNameChange: (name: string) => void;
  onUpdateQuantity: (productId: number, newQuantity: number) => void;
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
  onCompleteSale: (params: {
    discountPercent: number;
    taxRate: number;
    paymentMethod: PaymentMethod;
    amountTendered: number;
    cashierName: string;
  }) => Promise<void>;
}

export const CheckoutCart: React.FC<CheckoutCartProps> = ({
  items,
  currencySymbol,
  defaultTaxRate,
  cashierName,
  isSubmitting,
  onCashierNameChange,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCompleteSale,
}) => {
  const [discountPercentInput, setDiscountPercentInput] = useState('0');
  const [taxPercentInput, setTaxPercentInput] = useState((defaultTaxRate * 100).toFixed(2));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [tenderedInput, setTenderedInput] = useState('');

  useEffect(() => {
    setTaxPercentInput((defaultTaxRate * 100).toFixed(2));
  }, [defaultTaxRate]);

  const subtotal = items.reduce((sum, entry) => {
    const unit = parseFloat(entry.product.unit_price) || 0;
    return sum + unit * entry.quantity;
  }, 0);

  const parsedDiscountPct = Math.max(0, Math.min(100, parseFloat(discountPercentInput) || 0));
  const parsedTaxRate = Math.max(0, Math.min(1, (parseFloat(taxPercentInput) || 0) / 100));

  const discountAmount = subtotal * (parsedDiscountPct / 100);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = taxableAmount * parsedTaxRate;
  const totalDue = taxableAmount + taxAmount;

  const numericTendered =
    tenderedInput.trim() === '' ? totalDue : Math.max(0, parseFloat(tenderedInput) || 0);
  const changeDue = Math.max(0, numericTendered - totalDue);
  const canSubmit = items.length > 0 && !isSubmitting && numericTendered >= totalDue;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    await onCompleteSale({
      discountPercent: parsedDiscountPct,
      taxRate: parsedTaxRate,
      paymentMethod,
      amountTendered: numericTendered,
      cashierName: cashierName.trim() || 'Register 01',
    });
    setTenderedInput('');
  };

  return (
    <div className="panel cart-panel">
      <div className="panel-header">
        <h2>Live Checkout Cart ({items.reduce((acc, i) => acc + i.quantity, 0)} items)</h2>
        {items.length > 0 && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClearCart}
            disabled={isSubmitting}
          >
            Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          Cart is empty. Scan a barcode or select an item from inventory to begin checkout.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Line Total</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map(({ product, quantity }) => {
                const unitPrice = parseFloat(product.unit_price);
                const lineTotal = unitPrice * quantity;
                return (
                  <tr key={product.id}>
                    <td>
                      <div className="fw-600">{product.name}</div>
                      <div className="text-muted-sm">
                        {product.barcode} · Stock: {product.stock_quantity}
                      </div>
                    </td>
                    <td>{formatCurrency(unitPrice, currencySymbol)}</td>
                    <td>
                      <div className="qty-controls">
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          onClick={() => onUpdateQuantity(product.id, quantity - 1)}
                          disabled={isSubmitting}
                        >
                          -
                        </button>
                        <span className="qty-value">{quantity}</span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          onClick={() => onUpdateQuantity(product.id, quantity + 1)}
                          disabled={isSubmitting || quantity >= product.stock_quantity}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="fw-600">{formatCurrency(lineTotal, currencySymbol)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-xs"
                        onClick={() => onRemoveItem(product.id)}
                        disabled={isSubmitting}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <form onSubmit={handleCheckoutSubmit} className="checkout-form">
        <div className="form-grid-2">
          <label className="field">
            <span>Cashier / Register</span>
            <input
              type="text"
              className="input"
              value={cashierName}
              onChange={(e) => onCashierNameChange(e.target.value)}
              disabled={isSubmitting}
            />
          </label>

          <label className="field">
            <span>Payment Method</span>
            <select
              className="input"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              disabled={isSubmitting}
            >
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="MOBILE_PAY">Mobile Pay</option>
            </select>
          </label>

          <label className="field">
            <span>Discount (%)</span>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              className="input"
              value={discountPercentInput}
              onChange={(e) => setDiscountPercentInput(e.target.value)}
              disabled={isSubmitting}
            />
          </label>

          <label className="field">
            <span>Tax Rate (%)</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              className="input"
              value={taxPercentInput}
              onChange={(e) => setTaxPercentInput(e.target.value)}
              disabled={isSubmitting}
            />
          </label>
        </div>

        <label className="field">
          <span>Amount Tendered (blank = exact total)</span>
          <input
            type="number"
            step="0.01"
            min="0"
            className="input"
            placeholder={totalDue.toFixed(2)}
            value={tenderedInput}
            onChange={(e) => setTenderedInput(e.target.value)}
            disabled={isSubmitting}
          />
        </label>

        <div className="totals-box">
          <div className="total-row">
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal, currencySymbol)}</span>
          </div>
          <div className="total-row">
            <span>Discount ({parsedDiscountPct.toFixed(1)}%)</span>
            <span>-{formatCurrency(discountAmount, currencySymbol)}</span>
          </div>
          <div className="total-row">
            <span>Tax ({(parsedTaxRate * 100).toFixed(2)}%)</span>
            <span>{formatCurrency(taxAmount, currencySymbol)}</span>
          </div>
          <div className="total-row grand">
            <span>Total Due</span>
            <span>{formatCurrency(totalDue, currencySymbol)}</span>
          </div>
          <div className="total-row">
            <span>Change Due</span>
            <span>{formatCurrency(changeDue, currencySymbol)}</span>
          </div>
        </div>

        {numericTendered < totalDue && items.length > 0 && (
          <div className="alert alert-warning">
            Amount tendered is less than total due.
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-block btn-lg"
          disabled={!canSubmit}
        >
          {isSubmitting
            ? 'Processing Transaction...'
            : `Complete Sale & Generate Receipt (${formatCurrency(totalDue, currencySymbol)})`}
        </button>
      </form>
    </div>
  );
};