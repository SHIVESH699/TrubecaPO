# Trubeca™ PO Portal

Production-ready Pharmaceutical Purchase Order Management System for **Trubeca™**.

## Features
- **Branding**: Controlled from one file (`src/config/brand.js`) with your Trubeca Lifesciences logo already integrated at `public/logo.png`.
- **194-Medicine Master List**: Complete catalog in `src/data/medicines.json` with searchable (name or composition) & category-filterable dropdowns (`NAME | pack size | packing style`).
- **Purchase Orders**: Auto-generated PO numbers, editable auto-filled rates/MRPs, freight charges, direct net pricing, one-click status flow (`Ordered → Shipped → Received / Partially Received / Cancelled`).
- **Receiving & Payments**: Partial receipts, batch & expiry tracking, invoice capture, colour-highlighted quantity & price variances, and Unpaid / Partial / Paid tracking.
- **Dashboard Analytics**: Date range & supplier filters, KPI cards in Indian ₹ formatting, status donut chart, monthly spend bar chart, Top 5 suppliers & Top 5 medicines.
- **Print & PDF**: One-click PDF download and browser print with the Trubeca™ letterhead.
- **Backup**: Export & Import full Excel (`.xlsx`) and `.csv` files directly from the browser.

## Run Locally
```bash
npm install
npm run dev
```

## Build for Production (Vercel)
```bash
npm run build
```
Output directory: `dist`
