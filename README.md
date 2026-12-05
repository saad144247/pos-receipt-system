# Web-Based POS & Receipt Processing System

A full-stack Point-of-Sale (POS) and retail inventory management platform built with **React, TypeScript, Vite** on the frontend and **Python, FastAPI, SQLAlchemy** on the backend. It supports rapid keyboard/wedge or camera barcode lookup, live checkout cart pricing with discounts and taxes, atomic stock decrements, low-stock alerts, daily sales ledgers, and printable thermal receipts.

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