const express = require('express');
const fs = require('fs');
const path = require('path');

// ============================================================================
// Threshold Constants (modify these live during a call)
// ============================================================================
const BUFFER_RATIO = 0.2; // 20% safety buffer on pending bottles
const CRATE_SIZE = 12;    // 12 bottles per crate
const PORT = process.env.PORT || 4000;
const DB_PATH = path.join(__dirname, 'db.csv');
const CSV_HEADER = 'id,username,reg_no,phone,bottle_buyed,timestamp,status';

const app = express();
app.use(express.json());

/**
 * Ensure ./db.csv exists with the 7-column header.
 */
function ensureDbExists() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, `${CSV_HEADER}\n`, 'utf8');
  }
}

/**
 * Format a Date as "YYYY-MM-DD HH:MM" in local time.
 */
function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/**
 * Strip commas/newlines from user text so CSV columns stay aligned.
 */
function sanitizeCsvField(value) {
  return typeof value === 'string' ? value.replace(/[\r\n,]+/g, ' ').trim() : '';
}

/**
 * Read ./db.csv, skip blank lines and header, validate all 7 columns,
 * and compute pending/fulfilled totals, recommended stock, and crates.
 */
function readAndComputeOrders() {
  ensureDbExists();
  const csvText = fs.readFileSync(DB_PATH, 'utf8');
  const lines = csvText.split(/\r?\n/);
  const validRows = [];
  const badRows = [];
  let headerSkipped = false;
  let maxId = 0;

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const rawLine = lines[i];

    // Skip blank lines
    if (rawLine.trim() === '') {
      continue;
    }

    // Skip the first non-blank line (CSV header)
    if (!headerSkipped) {
      headerSkipped = true;
      continue;
    }

    const cols = rawLine.split(',').map((cell) => cell.trim());
    const [
      idRaw = '',
      username = '',
      reg_no = '',
      phone = '',
      bottleRaw = '',
      timestamp = '',
      status = '',
    ] = cols;

    const reasons = [];
    const id = Number(idRaw);
    const bottles = Number(bottleRaw);

    if (cols.length < 7) {
      reasons.push(`expected 7 columns, found ${cols.length}`);
    }
    if (!idRaw || !Number.isInteger(id) || id <= 0) {
      reasons.push(`invalid id ("${idRaw}")`);
    } else if (id > maxId) {
      maxId = id;
    }
    if (!username) {
      reasons.push('missing username');
    }
    if (!reg_no) {
      reasons.push('missing reg_no');
    }
    if (!phone) {
      reasons.push('missing phone');
    }
    if (!bottleRaw || !Number.isFinite(bottles) || bottles <= 0) {
      reasons.push(`invalid bottle_buyed ("${bottleRaw}")`);
    }
    if (!timestamp) {
      reasons.push('missing timestamp');
    }
    if (status !== 'pending' && status !== 'fulfilled') {
      reasons.push(`invalid status ("${status}")`);
    }

    if (reasons.length > 0) {
      badRows.push({
        lineNumber,
        rawLine,
        reason: reasons.join('; '),
      });
      continue;
    }

    validRows.push({
      id,
      username,
      reg_no,
      phone,
      bottle_buyed: bottles,
      timestamp,
      status,
    });
  }

  const pendingBottles = validRows
    .filter((row) => row.status === 'pending')
    .reduce((sum, row) => sum + row.bottle_buyed, 0);

  const fulfilledBottles = validRows
    .filter((row) => row.status === 'fulfilled')
    .reduce((sum, row) => sum + row.bottle_buyed, 0);

  const recommendedStockBottles = Math.ceil(pendingBottles * (1 + BUFFER_RATIO));
  const cratesToKeep = Math.ceil(recommendedStockBottles / CRATE_SIZE);

  return {
    validRows,
    badRows,
    pendingBottles,
    fulfilledBottles,
    recommendedStockBottles,
    cratesToKeep,
    bufferRatio: BUFFER_RATIO,
    crateSize: CRATE_SIZE,
    nextId: maxId + 1,
  };
}

// ============================================================================
// Page Routes
// ============================================================================
app.get(['/', '/subscription'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'subscription.html'));
});

app.get('/manager', (_req, res) => {
  res.sendFile(path.join(__dirname, 'manager.html'));
});

// ============================================================================
// API Routes
// ============================================================================

/**
 * GET /api/orders
 * Reads ./db.csv, validates rows, and returns summary + rows.
 */
app.get('/api/orders', (_req, res) => {
  try {
    const { nextId, ...summary } = readAndComputeOrders();
    res.json(summary);
  } catch (error) {
    console.error('Error reading db.csv:', error);
    res.status(500).json({ error: 'Failed to read db.csv' });
  }
});

/**
 * POST /api/orders
 * Validates { username, reg_no, phone, bottle_buyed }, assigns next integer id,
 * appends pending row to ./db.csv, and returns the created order.
 */
app.post('/api/orders', (req, res) => {
  const username = sanitizeCsvField(req.body?.username);
  const reg_no = sanitizeCsvField(req.body?.reg_no);
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
  const bottle_buyed = Number(req.body?.bottle_buyed);

  if (!username) {
    return res.status(400).json({ error: 'Student name (username) is required.' });
  }
  if (!reg_no) {
    return res.status(400).json({ error: 'College registration number (reg_no) is required.' });
  }
  if (!/^\d{10}$/.test(phone)) {
    return res.status(400).json({ error: 'Phone number must be a valid 10-digit number.' });
  }
  if (!Number.isFinite(bottle_buyed) || bottle_buyed <= 0) {
    return res.status(400).json({ error: 'bottle_buyed must be a positive number.' });
  }

  try {
    const { nextId } = readAndComputeOrders();
    const newOrder = {
      id: nextId,
      username,
      reg_no,
      phone,
      bottle_buyed,
      timestamp: formatTimestamp(),
      status: 'pending',
    };

    const existing = fs.readFileSync(DB_PATH, 'utf8');
    const needsLeadingNewline = existing.length > 0 && !existing.endsWith('\n');
    const csvRow =
      `${needsLeadingNewline ? '\n' : ''}` +
      `${newOrder.id},${newOrder.username},${newOrder.reg_no},${newOrder.phone},` +
      `${newOrder.bottle_buyed},${newOrder.timestamp},${newOrder.status}\n`;

    fs.appendFileSync(DB_PATH, csvRow, 'utf8');
    return res.status(201).json(newOrder);
  } catch (error) {
    console.error('Error appending order to db.csv:', error);
    return res.status(500).json({ error: 'Failed to save order to db.csv' });
  }
});

/**
 * PATCH /api/orders/:id/fulfill
 * Finds the row by id in ./db.csv, updates status from "pending" to "fulfilled",
 * rewrites ./db.csv cleanly preserving all rows, and returns the updated summary.
 */
app.patch('/api/orders/:id/fulfill', (req, res) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return res.status(400).json({ error: 'Invalid order id.' });
  }

  try {
    ensureDbExists();
    const lines = fs.readFileSync(DB_PATH, 'utf8').split(/\r?\n/);
    const updatedLines = [];
    let headerSeen = false;
    let found = false;

    for (const rawLine of lines) {
      if (rawLine.trim() === '') {
        continue;
      }
      if (!headerSeen) {
        headerSeen = true;
        updatedLines.push(rawLine);
        continue;
      }

      const cols = rawLine.split(',').map((cell) => cell.trim());
      if (cols.length >= 7 && Number(cols[0]) === targetId) {
        found = true;
        cols[6] = 'fulfilled';
        updatedLines.push(cols.join(','));
      } else {
        updatedLines.push(rawLine);
      }
    }

    if (!found) {
      return res.status(404).json({ error: `Order #${targetId} not found.` });
    }

    fs.writeFileSync(DB_PATH, `${updatedLines.join('\n')}\n`, 'utf8');
    const { nextId, ...summary } = readAndComputeOrders();
    return res.json(summary);
  } catch (error) {
    console.error('Error fulfilling order in db.csv:', error);
    return res.status(500).json({ error: 'Failed to update db.csv' });
  }
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`CRCL Water Buffer server running at http://localhost:${PORT}`);
  console.log(`  Student page: http://localhost:${PORT}/subscription`);
  console.log(`  Manager page: http://localhost:${PORT}/manager`);
});
