# CRCL Water Stock & Subscription Buffer

A minimal Node.js and Express web tool built for **CRCL by Rasense** (Kothri Kalan campus) after speaking with store manager **Om Bhaiya** on **December 4, 2026**. Students use `/subscription` to submit advance or subscription bottle requests with verification details, and Om Bhaiya uses `/manager` to view stock and crate needs (`12` bottles per crate) with a configurable buffer and update request statuses directly in `db.csv`.

## Context & Fieldwork Summary
- **Place:** CRCL by Rasense, VIT Bhopal University ,Kothri Kalan, MP
- **Person:** Om Bhaiya, Store Manager
- **Date:** December 4, 2026
- **Observation Data:** Collected real entries during my visit (`assi.csv` / `data.csv`) alongside `db.csv` for subscription/advance requests and status updates (`pending` to `fulfilled`). Store photography is not permitted under college/store rules.

## How to Run Locally
1. Install dependencies in the project root:
   ```bash
   npm install express
   ```
2. Start the server:
   ```bash
   node server.js
   ```
3. Open the pages in your browser:
   - Student subscription / advance request page: `http://localhost:3000/subscription` (or `http://localhost:4000/subscription` when running on port `4000`)
   - Om Bhaiya manager & stock dashboard: `http://localhost:3000/manager` (or `http://localhost:4000/manager` when running on port `4000`)

## Actual Output
Real `/manager` dashboard output from running `node server.js` on `./db.csv`:

- **Pending Bottles:** `36`
- **Recommended Stock Bottles (with 20% buffer):** `44`
- **Crates to Keep (12 bottles/crate):** `4`
- **Fulfilled Bottles:** `6`
- **CSV Validation:** `14 valid row(s), 0 bad row(s) skipped.`

![CRCL by Rasense — Om Bhaiya's Stock Dashboard](./manager-dashboard.jpg)

## What This Tool Gets Wrong
- **Short sample vs. full-day shifts:** A narrow observation window cannot capture full-day demand swings (~500 bottles/day on average) across morning, afternoon, and evening rushes.
- **Campus & seasonal shifts:** Sudden exam periods, vacations, holidays, or hostel water cooler breakdowns shift demand in ways a simple buffer constant (`BUFFER_RATIO`) does not model.
- **Evening crowd counting errors:** During heavy evening rushes, manual counting discrepancies at the counter still happen and are not automatically reconciled by `db.csv`.
- **No payment or subscription lifecycle enforcement:** Entries are appended and updated in `db.csv` for stock planning and fulfillment tracking rather than handling payments, billing cycles, or automated expirations.

## Screen Recording
- **3-Minute Walkthrough Video:** https://drive.google.com/file/d/1STXZWclajX3uwmMuUGQljPn4QeTCfHYe/view?usp=sharing

## Repository Contents
- `research.md` — Initial problem statement, existing alternatives, and sources read
- `fieldwork.md` — On-site visit notes, conversation with Om Bhaiya, and data collection notes
- `assi.csv` / `data.csv` — Collected fieldwork entries
- `db.csv` — Subscription/advance request log (`id,username,reg_no,phone,bottle_buyed,timestamp,status`)
- `server.js` — Express server, CSV validation, buffer/crate calculation, and fulfillment status updates
- `subscription.html` — Student advance/subscription request page (`/subscription`)
- `manager.html` — Manager dashboard (`/manager`) to review stock and mark requests fulfilled
- `reflection.md` — Personal reflection written without AI
- `ai-chats/` — Exported AI chat logs used during the assignment
