# Web-Based POS & Receipt Processing System

A full-stack Point-of-Sale (POS) and retail inventory management platform built with **React, TypeScript, and Vite** on the frontend and **Python, FastAPI, and SQLAlchemy** on the backend. It supports rapid keyboard/wedge or camera barcode lookup, live checkout cart pricing with discounts and taxes, atomic stock decrements, low-stock alerts, daily sales ledgers, and printable thermal receipts.

## Live Demo

- **Frontend (POS Terminal):** [https://pos-receipt-system-eta.vercel.app](https://pos-receipt-system-eta.vercel.app)
- **Backend API (Swagger Docs):** [https://pos-receipt-backend.vercel.app/docs](https://pos-receipt-backend.vercel.app/docs)
- **Repository:** [https://github.com/saad144247/pos-receipt-system](https://github.com/saad144247/pos-receipt-system)

## Key Features

- **Fast Barcode Lookup & Camera Scanning:** Scan products via USB/HID wedge scanner, type a barcode manually, or use the built-in camera scanner.
- **Live Checkout Cart:** Add items, adjust quantities, apply percentage discounts and tax rates, calculate tendered cash and change due, and complete checkouts.
- **Atomic Inventory & Stock Control:** Automatically decrements product stock on completed sales, tracks low-stock thresholds, supports quick stock adjustments, and lets you create or update products.
- **Daily Sales Ledger & Thermal Receipts:** Generates unique receipt IDs, tracks daily sales summaries, and renders printable thermal receipts.

## Architecture Overview

```text
+-----------------------------------+        HTTP / JSON (/api/*)        +-------------------------------------+
|   React + TypeScript + Vite UI    | <---------------------------------> |        FastAPI REST Backend         |
|  - BarcodeScannerInput & Camera   |                                     |  - /api/products (CRUD & Stock)     |
|  - Live Checkout Cart             |                                     |  - /api/sales/checkout (Atomic Tx)  |
|  - Low-Stock Alerts & Catalog     |                                     |  - /api/reports/daily-sales         |
|  - Daily Sales Ledger             |                                     +------------------+------------------+
|  - Thermal Receipt Print/HTML     |                                                        | SQLAlchemy 2.0
+-----------------------------------+                                                        v
                                                                       +-------------------------------------+
                                                                       |   SQLite (Default) / PostgreSQL     |
                                                                       |  - products                         |
                                                                       |  - sales                            |
                                                                       |  - sale_items                       |
                                                                       +-------------------------------------+


Project Structure

pos-receipt-system/
├── backend/
│   └── ...                  # FastAPI routes, SQLAlchemy models, schemas, and DB setup
├── frontend/
│   ├── src/
│   │   ├── api.ts           # API client using VITE_API_BASE_URL with /api fallback
│   │   └── ...              # POS UI components, scanner, cart, ledger, and receipt view
│   └── ...                  # Vite + TypeScript config
└── README.md
```

Local Setup
1. Backend (FastAPI)

cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload


2. Frontend (React + Vite)

cd frontend
npm install
npm run dev

To point the frontend at a custom backend URL locally, set VITE_API_BASE_URL in a .env file inside frontend/:

VITE_API_BASE_URL=[http://127.0.0.1:8000/api](http://127.0.0.1:8000/api)

