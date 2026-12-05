import type { Sale, StoreConfig } from '../types';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatCurrency(amount: string | number, currencySymbol = '$'): string {
  const numeric = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (Number.isNaN(numeric)) {
    return `${currencySymbol}0.00`;
  }
  return `${currencySymbol}${numeric.toFixed(2)}`;
}

export function buildThermalReceiptHtml(sale: Sale, store: StoreConfig): string {
  const sym = store.currency_symbol || '$';
  const createdDate = new Date(sale.created_at).toLocaleString();
  const discountPct = (parseFloat(sale.discount_rate) * 100).toFixed(1);
  const taxPct = (parseFloat(sale.tax_rate) * 100).toFixed(2);

  const itemRowsHtml = sale.items
    .map(
      (item) => `
        <tr>
          <td colspan="3" class="item-name">${escapeHtml(item.product_name)} (${escapeHtml(item.barcode)})</td>
        </tr>
        <tr class="item-sub">
          <td>${item.quantity} x ${formatCurrency(item.unit_price, sym)}</td>
          <td></td>
          <td class="right">${formatCurrency(item.line_total, sym)}</td>
        </tr>
      `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Receipt ${escapeHtml(sale.receipt_number)}</title>
  <style>
    @page {
      size: 80mm auto;
      margin: 4mm;
    }
    * {
      box-sizing: border-box;
      font-family: "Courier New", Courier, monospace;
    }
    body {
      width: 72mm;
      margin: 0 auto;
      padding: 6px;
      color: #111;
      font-size: 12px;
      line-height: 1.35;
    }
    .center { text-align: center; }
    .right { text-align: right; }
    .bold { font-weight: 700; }
    .store-title { font-size: 15px; font-weight: 700; margin-bottom: 2px; }
    .meta { font-size: 11px; color: #333; margin-bottom: 4px; }
    .divider {
      border-top: 1px dashed #222;
      margin: 8px 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    .item-name {
      padding-top: 4px;
      font-weight: 600;
    }
    .item-sub td {
      padding-bottom: 4px;
      font-size: 11px;
    }
    .totals td {
      padding: 2px 0;
    }
    .grand-total td {
      padding-top: 6px;
      font-size: 14px;
      font-weight: 700;
      border-top: 1px solid #111;
    }
    .footer {
      margin-top: 10px;
      font-size: 11px;
    }
  </style>
</head>
<body>
  <div class="center">
    <div class="store-title">${escapeHtml(store.store_name)}</div>
    <div class="meta">${escapeHtml(store.store_address)}</div>
    <div class="meta">Tel: ${escapeHtml(store.store_phone)}</div>
    <div class="meta">Tax ID: ${escapeHtml(store.store_tax_id)}</div>
  </div>
  <div class="divider"></div>
  <div class="meta">
    <div><strong>Receipt #:</strong> ${escapeHtml(sale.receipt_number)}</div>
    <div><strong>Date:</strong> ${escapeHtml(createdDate)}</div>
    <div><strong>Cashier:</strong> ${escapeHtml(sale.cashier_name)}</div>
    <div><strong>Payment:</strong> ${escapeHtml(sale.payment_method)}</div>
  </div>
  <div class="divider"></div>
  <table>
    <tbody>
      ${itemRowsHtml}
    </tbody>
  </table>
  <div class="divider"></div>
  <table class="totals">
    <tbody>
      <tr>
        <td>Subtotal</td>
        <td class="right">${formatCurrency(sale.subtotal, sym)}</td>
      </tr>
      <tr>
        <td>Discount (${discountPct}%)</td>
        <td class="right">-${formatCurrency(sale.discount_amount, sym)}</td>
      </tr>
      <tr>
        <td>Tax (${taxPct}%)</td>
        <td class="right">${formatCurrency(sale.tax_amount, sym)}</td>
      </tr>
      <tr class="grand-total">
        <td>TOTAL</td>
        <td class="right">${formatCurrency(sale.total_amount, sym)}</td>
      </tr>
      <tr>
        <td>Tendered</td>
        <td class="right">${formatCurrency(sale.amount_tendered, sym)}</td>
      </tr>
      <tr>
        <td>Change Due</td>
        <td class="right">${formatCurrency(sale.change_due, sym)}</td>
      </tr>
    </tbody>
  </table>
  <div class="divider"></div>
  <div class="center footer">
    <div>Thank you for shopping with us!</div>
    <div>Please retain receipt for returns or exchanges.</div>
  </div>
</body>
</html>`;
}

export function printThermalReceipt(sale: Sale, store: StoreConfig): void {
  const html = buildThermalReceiptHtml(sale, store);
  const printWindow = window.open('', '_blank', 'width=400,height=640');
  if (!printWindow) {
    alert('Pop-up blocked. Please allow pop-ups to print the thermal receipt.');
    return;
  }
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  printWindow.onload = () => {
    printWindow.print();
  };
}

export function downloadThermalReceiptHtml(sale: Sale, store: StoreConfig): void {
  const html = buildThermalReceiptHtml(sale, store);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sale.receipt_number}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}