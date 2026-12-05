import React, { useCallback, useEffect, useState } from 'react';
import { fetchDailySalesLedger } from '../api';
import type { DailySalesSummary, Sale } from '../types';
import { formatCurrency } from '../utils/receiptRenderer';

interface DailySalesLedgerProps {
  currencySymbol: string;
  refreshTrigger: number;
  onSelectReceipt: (sale: Sale) => void;
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export const DailySalesLedger: React.FC<DailySalesLedgerProps> = ({
  currencySymbol,
  refreshTrigger,
  onSelectReceipt,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIsoDate);
  const [ledger, setLedger] = useState<DailySalesSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadLedger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDailySalesLedger(selectedDate);
      setLedger(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load daily sales ledger.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    void loadLedger();
  }, [loadLedger, refreshTrigger]);

  return (
    <div className="panel ledger-panel">
      <div className="panel-header">
        <h2>Daily Sales Ledger</h2>
        <div className="inline-controls">
          <input
            type="date"
            className="input"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <button type="button" className="btn btn-secondary" onClick={() => void loadLedger()}>
            Refresh
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading && !ledger && <div className="empty-state">Loading daily sales ledger...</div>}

      {ledger && (
        <>
          <div className="kpi-grid">
            <div className="kpi-box">
              <div className="kpi-label">Transactions</div>
              <div className="kpi-value">{ledger.total_transactions}</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Items Sold</div>
              <div className="kpi-value">{ledger.total_items_sold}</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Discounts Given</div>
              <div className="kpi-value">{formatCurrency(ledger.total_discounts, currencySymbol)}</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Tax Collected</div>
              <div className="kpi-value">{formatCurrency(ledger.total_tax, currencySymbol)}</div>
            </div>
            <div className="kpi-box kpi-highlight">
              <div className="kpi-label">Net Revenue</div>
              <div className="kpi-value">{formatCurrency(ledger.net_revenue, currencySymbol)}</div>
            </div>
          </div>

          {ledger.payment_breakdown.length > 0 && (
            <div className="payment-strip">
              <span className="muted-label">By Payment Method:</span>
              {ledger.payment_breakdown.map((pb) => (
                <span key={pb.payment_method} className="badge badge-neutral">
                  {pb.payment_method}: {pb.transaction_count} txns (
                  {formatCurrency(pb.total_amount, currencySymbol)})
                </span>
              ))}
            </div>
          )}

          {ledger.sales.length === 0 ? (
            <div className="empty-state">No completed sales recorded for {ledger.date}.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Receipt #</th>
                    <th>Time</th>
                    <th>Cashier</th>
                    <th>Payment</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.sales.map((sale) => {
                    const itemCount = sale.items.reduce((acc, i) => acc + i.quantity, 0);
                    return (
                      <tr key={sale.id}>
                        <td className="mono">{sale.receipt_number}</td>
                        <td>{new Date(sale.created_at).toLocaleTimeString()}</td>
                        <td>{sale.cashier_name}</td>
                        <td>{sale.payment_method}</td>
                        <td>{itemCount}</td>
                        <td className="fw-600">
                          {formatCurrency(sale.total_amount, currencySymbol)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={() => onSelectReceipt(sale)}
                          >
                            View / Print
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};