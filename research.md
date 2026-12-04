# Research: CRCL by Rasense Drinking Water Stock & Subscription Buffer

## The Problem
Students at my college routinely face drinking water shortages and buy ₹20 water bottles at CRCL by Rasense.
Because daily demand shifts with weather, classes, and hostel water availability, ordering stock is mostly guesswork.
Running short by evening loses ₹20 sales, while ordering extra crates ties up cash and shelf space.
Using student monthly bottle subscriptions can create more predictable baseline demand for the counter staff.
Even with subscriptions, walk-in spikes still require a simple buffer calculation so stock stays balanced.

## Existing Solutions and Why They Do Not Fit
1. **Khatabook / Vyapar (Small-Business Ledger & Billing Apps)**
   - Built to track customer credit balances, invoices, and general expense/revenue entries.
   - Does not model recurring student bottle subscriptions alongside walk-in spikes or suggest a crate buffer for CRCL by Rasense.

2. **TrakOp / Bottled Water Distribution ERPs**
   - Designed for water bottling plants, delivery routes, and multi-warehouse distributors.
   - Too heavy and operational-scale for a single campus counter at CRCL by Rasense managing daily bottle stock and a simple buffer.

## Sources Read
1. **Inventory Management: Reorder Point & Safety Stock Basics**
   - Explains how pairing expected baseline demand with a buffer (safety stock) absorbs short-term demand spikes.
   - Helps keep the calculation deterministic and easy to adjust without needing complex forecasting models.
   - Shows why over-buffering wastes space while under-buffering causes stockouts during peak hours.

2. **Subscription & Recurring Demand vs. Spot Demand in Retail**
   - Covers how recurring commitments stabilize part of a seller's baseline while spot/walk-in buyers stay variable.
   - Useful for separating committed subscriber bottles from irregular walk-in bottle purchases in my CSV data.
   - Keeps the logic transparent enough that I can inspect rows and change thresholds live during the call.
