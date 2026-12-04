# CRCL Water Buffer

Minimal full-stack Node.js + Express web app with two pages (`/subscription` for students and `/manager` for Om Bhaiya) backed by `./db.csv` at CRCL by Rasense.

- **Place:** CRCL by Rasense
- **Person:** Om Bhaiya (Store Manager)
- **Date:** December 4, 2026

## How to Run Locally

```bash
npm install express
node server.js
```

Then open:
- **Student Advance Request Page:** `http://localhost:4000/subscription` (or `http://localhost:4000`)
- **Om Bhaiya's Manager Dashboard:** `http://localhost:4000/manager`

*(Port `4000` is used by default because `3000` is occupied by Antigravity IDE; override anytime with `PORT=5000 node server.js`.)*

To adjust thresholds live during a call, edit the constants at the top of `server.js`:
- `const BUFFER_RATIO = 0.2;` (20% buffer on pending bottles)
- `const CRATE_SIZE = 12;` (12 bottles per crate)

## `db.csv` Format (7 Columns)

```csv
id,username,reg_no,phone,bottle_buyed,timestamp,status
```

- `status` is either `pending` or `fulfilled`.

## Actual Output

Real output from running on `./db.csv` (13 recorded entries):

- **Pending Bottles:** `37`
- **Recommended Stock Bottles (with 20% buffer):** `45` (`Math.ceil(37 * 1.2)`)
- **Crates to Keep (12 bottles/crate):** `4` (`Math.ceil(45 / 12)`)
- **Fulfilled Bottles:** `0`
- **Valid Rows:** `13` (`0` bad rows skipped)

## What This Tool Gets Wrong

- **Not all students fill the advance link:** Walk-in buyers who never open `/subscription` still buy at the counter, so `db.csv` only captures advance/logged demand.
- **Walk-in spikes & ~500 daily bottle shifts:** CRCL by Rasense sells roughly ~500 bottles/day with sharp swings from weather, classes, exams, and vacations that a fixed 20% buffer cannot predict.
- **Evening crowd counting discrepancies:** Heavy evening rushes create bursts at the counter where manual counting or delayed `Mark Fulfilled` clicks can drift from physical shelf stock.
- **No subscription billing or verification:** Appending rows to `db.csv` tracks requested bottle counts and fulfillment status only—it does not verify payments, recurring billing, or plan expiry.

## Screen Recording

- **3-Minute Walkthrough Video:** [Add walkthrough video link here](#)
