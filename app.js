// ============================================================================
// Frontend Controller for CRCL by Rasense Advance Water Stock Planner
// ============================================================================

const form = document.getElementById('advance-order-form');
const usernameInput = document.getElementById('username-input');
const bottlesInput = document.getElementById('bottles-input');
const submitBtn = document.getElementById('submit-btn');
const feedbackEl = document.getElementById('form-feedback');
const quickButtons = Array.from(document.querySelectorAll('.quick-btn'));

/**
 * Keep quick-select button highlight in sync with the custom number input.
 */
function syncQuickButtons(value) {
  const num = Number(value);
  for (const btn of quickButtons) {
    const matches = Number(btn.dataset.bottles) === num;
    btn.setAttribute('aria-pressed', String(matches));
  }
}

/**
 * Render summary metrics, bad-row warnings, and valid entries table from db.csv.
 */
function renderSummary(data) {
  const {
    validRows,
    badRows,
    totalUpcomingBottles,
    recommendedStockBottles,
    cratesToKeep,
    bufferRatio,
    crateSize,
  } = data;

  // Primary summary for Om Bhaiya
  document.getElementById('upcoming-bottles').textContent = String(totalUpcomingBottles);
  document.getElementById('recommended-bottles').textContent = String(recommendedStockBottles);
  document.getElementById('buffer-formula').textContent =
    `ceil(${totalUpcomingBottles} × (1 + ${bufferRatio}))`;

  document.getElementById('crates-to-keep').textContent = String(cratesToKeep);
  document.getElementById('crate-formula').textContent =
    `ceil(${recommendedStockBottles} / ${crateSize} per crate)`;

  // Supporting row counts
  document.getElementById('valid-count').textContent = String(validRows.length);
  document.getElementById('bad-count').textContent = String(badRows.length);

  // Validation panel + console logging
  const panel = document.getElementById('validation-panel');
  const summary = document.getElementById('validation-summary');
  const badList = document.getElementById('bad-rows-list');
  badList.replaceChildren();

  if (badRows.length === 0) {
    panel.className = 'card status-ok';
    summary.textContent = `All ${validRows.length} data rows are valid (0 bad rows skipped).`;
    badList.hidden = true;
  } else {
    panel.className = 'card status-warn';
    summary.textContent = `${badRows.length} bad row(s) flagged and skipped (${validRows.length} valid).`;
    badList.hidden = false;

    for (const bad of badRows) {
      const li = document.createElement('li');
      li.textContent = `Line ${bad.lineNumber}: ${bad.reason} — "${bad.rawLine}"`;
      badList.appendChild(li);
    }

    console.warn(`[CRCL Water Buffer] Flagged ${badRows.length} bad row(s):`);
    console.table(badRows);
  }

  // Render valid rows table safely using textContent
  const tbody = document.getElementById('valid-rows-body');
  tbody.replaceChildren();

  validRows.forEach((row, index) => {
    const tr = document.createElement('tr');

    const idxCell = document.createElement('td');
    idxCell.textContent = String(index + 1);

    const userCell = document.createElement('th');
    userCell.scope = 'row';
    userCell.textContent = row.username;

    const bottlesCell = document.createElement('td');
    bottlesCell.className = 'num';
    bottlesCell.textContent = String(row.bottle_buyed);

    const timeCell = document.createElement('td');
    timeCell.textContent = row.timestamp;

    tr.append(idxCell, userCell, bottlesCell, timeCell);
    tbody.appendChild(tr);
  });
}

/**
 * Safely parse a JSON response, surfacing a clear hint if HTML was returned.
 */
async function parseJsonResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Expected JSON from the API but received HTML. Run `node server.js` and open http://localhost:4000.'
    );
  }
  return response.json();
}

/**
 * Fetch current db.csv summary from GET /api/data.
 */
async function loadData() {
  try {
    const response = await fetch('/api/data', { cache: 'no-store' });
    const data = await parseJsonResponse(response);
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    renderSummary(data);
  } catch (error) {
    console.error('[CRCL Water Buffer] Failed to load data:', error);
    const panel = document.getElementById('validation-panel');
    panel.className = 'card status-warn';
    document.getElementById('validation-summary').textContent =
      `Error loading data: ${error.message}`;
  }
}

// Quick bottle count buttons update the custom number input
for (const btn of quickButtons) {
  btn.addEventListener('click', () => {
    bottlesInput.value = btn.dataset.bottles;
    syncQuickButtons(bottlesInput.value);
  });
}

bottlesInput.addEventListener('input', () => {
  syncQuickButtons(bottlesInput.value);
});

// Submit advance bottle request to POST /api/advance-order
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  feedbackEl.textContent = '';

  const username = usernameInput.value.trim();
  const bottle_buyed = Number(bottlesInput.value);

  if (!username) {
    feedbackEl.textContent = 'Please enter a username.';
    return;
  }
  if (!Number.isFinite(bottle_buyed) || bottle_buyed <= 0) {
    feedbackEl.textContent = 'Please enter a positive number of bottles.';
    return;
  }

  submitBtn.disabled = true;
  try {
    const response = await fetch('/api/advance-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, bottle_buyed }),
    });
    const data = await parseJsonResponse(response);
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }

    renderSummary(data);
    feedbackEl.textContent = `Submitted ${username} (${bottle_buyed} bottle${bottle_buyed === 1 ? '' : 's'}) to db.csv.`;
    usernameInput.value = '';
    bottlesInput.value = '1';
    syncQuickButtons(1);
    usernameInput.focus();
  } catch (error) {
    feedbackEl.textContent = `Error: ${error.message}`;
  } finally {
    submitBtn.disabled = false;
  }
});

loadData();
