import React from 'react';
import type { Sale, StoreConfig } from '../types';
import {
  downloadThermalReceiptHtml,
  formatCurrency,
  printThermalReceipt,
} from '../utils/receiptRenderer';

interface ThermalReceiptModalProps {
  sale: Sale | null;
  storeConfig: StoreConfig;
  onClose: () => void;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({
  sale,
  storeConfig,
  onClose,
}) => {
  if (!sale) {
    return null;
  }

  const sym = storeConfig.currency_symbol || '$';
  const discountPct = (parseFloat(sale.discount_rate) * 100).toFixed(1);
  const taxPct = (parseFloat(sale.tax_rate) * 100).toFixed(2);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Thermal Receipt">
      <div className="modal-card receipt-modal-card">
        <div className="modal-header">
          <h3>Thermal Receipt — {sale.receipt_number}</h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="thermal-paper">
          <div className="thermal-center thermal-bold thermal-title">
            {storeConfig.store_name}
          </div>
          <div className="thermal-center thermal-meta">{storeConfig.store_address}</div>
          <div className="thermal-center thermal-meta">Tel: {storeConfig.store_phone}</div>
          <div className="thermal-center thermal-meta">Tax ID: {storeConfig.store_tax_id}</div>

          <hr className="thermal-dashed" />

          <div className="thermal-meta">
            <div>
              <strong>Receipt:</strong> {sale.receipt_number}
            </div>
            <div>
              <strong>Date:</strong> {new Date(sale.created_at).toLocaleString()}
            </div>
            <div>
              <strong>Cashier:</strong> {sale.cashier_name}
            </div>
            <div>
              <strong>Payment:</strong> {sale.payment_method}
            </div>
          </div>

          <hr className="thermal-dashed" />

          <div className="thermal-items">
            {sale.items.map((item) => (
              <div key={item.id} className="thermal-item-block">
                <div className="thermal-bold">
                  {item.product_name} ({item.barcode})
                </div>
                <div className="thermal-line">
                  <span>
                    {item.quantity} x {formatCurrency(item.unit_price, sym)}
                  </span>
                  <span>{formatCurrency(item.line_total, sym)}</span>
                </div>
              </div>
            ))}
          </div>

          <hr className="thermal-dashed" />

          <div className="thermal-line">
            <span>Subtotal</span>
            <span>{formatCurrency(sale.subtotal, sym)}</span>
          </div>
          <div className="thermal-line">
            <span>Discount ({discountPct}%)</span>
            <span>-{formatCurrency(sale.discount_amount, sym)}</span>
          </div>
          <div className="thermal-line">
            <span>Tax ({taxPct}%)</span>
            <span>{formatCurrency(sale.tax_amount, sym)}</span>
          </div>
          <div className="thermal-line thermal-grand">
            <span>TOTAL</span>
            <span>{formatCurrency(sale.total_amount, sym)}</span>
          </div>
          <div className="thermal-line">
            <span>Tendered</span>
            <span>{formatCurrency(sale.amount_tendered, sym)}</span>
          </div>
          <div className="thermal-line">
            <span>Change Due</span>
            <span>{formatCurrency(sale.change_due, sym)}</span>
          </div>

          <hr className="thermal-dashed" />

          <div className="thermal-center thermal-meta">
            Thank you for your purchase!
          </div>
        </div>

        <div className="modal-footer-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => printThermalReceipt(sale, storeConfig)}
          >
            Print Thermal Receipt
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => downloadThermalReceiptHtml(sale, storeConfig)}
          >
            Download HTML Invoice
          </button>
        </div>
      </div>
    </div>
  );
};