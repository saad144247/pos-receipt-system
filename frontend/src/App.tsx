import React, { useCallback, useEffect, useState } from 'react';
import {
  adjustProductStock,
  createProduct,
  fetchLowStockProducts,
  fetchProductByBarcode,
  fetchProducts,
  fetchStoreConfig,
  submitCheckout,
} from './api';
import { BarcodeScannerInput } from './components/BarcodeScannerInput';
import { CheckoutCart } from './components/CheckoutCart';
import { DailySalesLedger } from './components/DailySalesLedger';
import { LowStockAlerts } from './components/LowStockAlerts';
import { ProductManager } from './components/ProductManager';
import { ThermalReceiptModal } from './components/ThermalReceiptModal';
import type {
  CartLineItem,
  PaymentMethod,
  Product,
  ProductCreatePayload,
  Sale,
  StoreConfig,
} from './types';

const DEFAULT_STORE: StoreConfig = {
  store_name: 'RapidMart Retail POS',
  store_address: '142 Commerce Street, Suite 100',
  store_phone: '+1 (555) 234-8910',
  store_tax_id: 'TAX-98-7654321',
  default_tax_rate: 0.08,
  currency_symbol: '$',
};

export const App: React.FC = () => {
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE);
  const [products, setProducts] = useState<Product[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartLineItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [cashierName, setCashierName] = useState('Register 01');
  const [isScanning, setIsScanning] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<Sale | null>(null);
  const [ledgerRefreshTick, setLedgerRefreshTick] = useState(0);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const refreshInventory = useCallback(async (search?: string) => {
    const [catalogData, lowStockData] = await Promise.all([
      fetchProducts(search, false),
      fetchLowStockProducts(),
    ]);
    setProducts(catalogData);
    setLowStockProducts(lowStockData);
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const cfg = await fetchStoreConfig();
        setStoreConfig(cfg);
      } catch {
        // Keep defaults if config endpoint is unreachable momentarily
      }
      try {
        await refreshInventory();
      } catch (err) {
        setBanner({
          type: 'err',
          text: err instanceof Error ? err.message : 'Unable to load products from backend.',
        });
      }
    })();
  }, [refreshInventory]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void refreshInventory(searchQuery).catch((err) => {
        setBanner({
          type: 'err',
          text: err instanceof Error ? err.message : 'Search failed.',
        });
      });
    }, 180);
    return () => clearTimeout(handle);
  }, [searchQuery, refreshInventory]);

  const addProductToCart = useCallback((product: Product) => {
    if (product.stock_quantity <= 0) {
      setBanner({
        type: 'err',
        text: `${product.name} is out of stock.`,
      });
      return;
    }

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.product.id === product.id);
      if (existingIndex >= 0) {
        const existing = prevCart[existingIndex];
        if (existing.quantity >= product.stock_quantity) {
          setBanner({
            type: 'err',
            text: `Cannot exceed available stock (${product.stock_quantity}) for ${product.name}.`,
          });
          return prevCart;
        }
        const next = [...prevCart];
        next[existingIndex] = {
          product,
          quantity: existing.quantity + 1,
        };
        return next;
      }
      return [...prevCart, { product, quantity: 1 }];
    });
  }, []);

  const handleScanBarcode = useCallback(
    async (barcode: string) => {
      setIsScanning(true);
      setBanner(null);
      try {
        const product = await fetchProductByBarcode(barcode);
        addProductToCart(product);
        setBanner({
          type: 'ok',
          text: `Scanned ${product.name} (${product.barcode})`,
        });
      } catch (err) {
        setBanner({
          type: 'err',
          text: err instanceof Error ? err.message : `Barcode '${barcode}' not found.`,
        });
      } finally {
        setIsScanning(false);
      }
    },
    [addProductToCart]
  );

  const handleUpdateQuantity = (productId: number, newQuantity: number) => {
    setBanner(null);
    if (newQuantity <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        const capped = Math.min(newQuantity, item.product.stock_quantity);
        return { ...item, quantity: capped };
      })
    );
  };

  const handleRemoveItem = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleCompleteSale = async (params: {
    discountPercent: number;
    taxRate: number;
    paymentMethod: PaymentMethod;
    amountTendered: number;
    cashierName: string;
  }) => {
    setIsCheckingOut(true);
    setBanner(null);
    try {
      const completedSale = await submitCheckout({
        items: cart.map((entry) => ({
          product_id: entry.product.id,
          quantity: entry.quantity,
        })),
        discount_percent: params.discountPercent,
        tax_rate: params.taxRate,
        payment_method: params.paymentMethod,
        amount_tendered: params.amountTendered,
        cashier_name: params.cashierName,
      });

      setCart([]);
      setActiveReceipt(completedSale);
      setLedgerRefreshTick((tick) => tick + 1);
      await refreshInventory(searchQuery);
      setBanner({
        type: 'ok',
        text: `Sale completed! Receipt ${completedSale.receipt_number} generated.`,
      });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Checkout failed.',
      });
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleCreateProduct = async (payload: ProductCreatePayload) => {
    await createProduct(payload);
    await refreshInventory(searchQuery);
    setBanner({
      type: 'ok',
      text: `Created product '${payload.name}' (${payload.barcode}).`,
    });
  };

  const handleAdjustStock = async (productId: number, delta: number) => {
    try {
      const updated = await adjustProductStock(productId, delta);
      setCart((prev) =>
        prev.map((item) =>
          item.product.id === productId
            ? {
                ...item,
                product: updated,
                quantity: Math.min(item.quantity, Math.max(0, updated.stock_quantity)),
              }
            : item
        )
      );
      await refreshInventory(searchQuery);
      setBanner({
        type: 'ok',
        text: `Updated stock for ${updated.name} to ${updated.stock_quantity} units.`,
      });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Stock adjustment failed.',
      });
    }
  };

  return (
    <div className="app-shell">
      <header className="top-header">
        <div>
          <h1 className="brand-title">{storeConfig.store_name}</h1>
          <p className="brand-subtitle">
            Retail Checkout Terminal · Atomic Stock Ledger · Thermal Receipt Engine
          </p>
        </div>
        <div className="header-stats">
          <span className="pill">Catalog: {products.length}</span>
          <span className={`pill ${lowStockProducts.length > 0 ? 'pill-warn' : 'pill-ok'}`}>
            Low Stock: {lowStockProducts.length}
          </span>
        </div>
      </header>

      {banner && (
        <div className={`banner ${banner.type === 'ok' ? 'banner-ok' : 'banner-err'}`}>
          <span>{banner.text}</span>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => setBanner(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <main className="pos-layout">
        <section className="pos-col-left">
          <BarcodeScannerInput onScanBarcode={handleScanBarcode} isScanning={isScanning} />
          <ProductManager
            products={products}
            currencySymbol={storeConfig.currency_symbol}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onAddToCart={addProductToCart}
            onCreateProduct={handleCreateProduct}
            onAdjustStock={handleAdjustStock}
          />
        </section>

        <section className="pos-col-right">
          <CheckoutCart
            items={cart}
            currencySymbol={storeConfig.currency_symbol}
            defaultTaxRate={storeConfig.default_tax_rate}
            cashierName={cashierName}
            isSubmitting={isCheckingOut}
            onCashierNameChange={setCashierName}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
            onCompleteSale={handleCompleteSale}
          />
          <LowStockAlerts
            lowStockProducts={lowStockProducts}
            currencySymbol={storeConfig.currency_symbol}
            onQuickRestock={handleAdjustStock}
            onAddToCart={addProductToCart}
          />
        </section>
      </main>

      <section className="ledger-section">
        <DailySalesLedger
          currencySymbol={storeConfig.currency_symbol}
          refreshTrigger={ledgerRefreshTick}
          onSelectReceipt={(sale) => setActiveReceipt(sale)}
        />
      </section>

      <ThermalReceiptModal
        sale={activeReceipt}
        storeConfig={storeConfig}
        onClose={() => setActiveReceipt(null)}
      />
    </div>
  );
};

export default App;