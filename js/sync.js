function setSyncDot(state, label) {
  ["syncDot", "headerSyncDot"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.className = "sync-dot" + (state ? " " + state : "");
  });
  const lbl = document.getElementById("headerSyncLabel");
  if (lbl && label) lbl.textContent = label;
}

function openSheetModal() {
  document.getElementById("sheetUrlInput").value = getSheetUrl();
  document.getElementById("autoSyncToggle").checked = isAutoSyncOn();
  document.getElementById("sheetMsg").textContent = getSheetUrl()
    ? "URL configured. Use Push Now / Pull Now to verify sync."
    : "Paste your deployed Apps Script /exec URL to connect.";
  openModal("sheetModal");
}

function saveSheetUrl() {
  const url = document.getElementById("sheetUrlInput").value.trim();
  const auto = document.getElementById("autoSyncToggle").checked;
  localStorage.setItem(SHEET_URL_KEY, url);
  localStorage.setItem(AUTO_SYNC_KEY, auto ? "true" : "false");

  if (!url) {
    setSyncDot("", "Sheet Sync");
    document.getElementById("sheetMsg").textContent = "Disconnected.";
    return;
  }
  pushToSheet();
}

async function pushToSheet(silent = false) {
  const url = getSheetUrl();
  const key = getSessionPassword();
  const msgEl = document.getElementById("sheetMsg");
  if (!url) {
    setSyncDot("", "Sheet Sync");
    if (!silent) openSheetModal();
    return;
  }
  if (!key) {
    lockApp();
    return;
  }

  setSyncDot("", "Syncing...");
  if (!silent && msgEl) msgEl.textContent = "Sending data to Google Sheet...";

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "syncAll", key, sales, inventory })
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Non-JSON response (check deployment access is set to Anyone)");
    }

    if (data.status === "unauthorized") {
      lockApp();
      return;
    }
    if (data.status !== "ok") {
      throw new Error(data.message || data.status || "Sheet did not confirm save");
    }

    setSyncDot("ok", "Synced ✓");
    if (!silent && msgEl) {
      msgEl.textContent = `Confirmed: ${data.count ?? sales.length} sale(s) & ${data.inventoryCount ?? inventory.length} stock item(s) saved.`;
    }
  } catch (err) {
    setSyncDot("err", "Sync Error");
    if (!silent && msgEl) {
      msgEl.textContent = `Sync failed: ${err.message}. Check your /exec URL and deployment permissions.`;
    }
    console.error("Google Sheet push failed:", err);
  }
}

async function pullFromSheet() {
  const url = getSheetUrl();
  const key = getSessionPassword();
  const msgEl = document.getElementById("sheetMsg");
  if (!url) {
    setSyncDot("", "Sheet Sync");
    openSheetModal();
    return;
  }
  if (!key) {
    lockApp();
    return;
  }

  setSyncDot("", "Pulling...");
  if (msgEl) msgEl.textContent = "Reading data from Google Sheet...";

  try {
    const res = await fetch(`${url}?key=${encodeURIComponent(key)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Non-JSON response (check deployment access is set to Anyone)");
    }

    if (data.status === "unauthorized") {
      lockApp();
      return;
    }
    if (!Array.isArray(data.sales)) {
      throw new Error("Sheet returned unexpected format");
    }

    sales = data.sales.map(s => ({
      ...s,
      id: Number(s.id) || Date.now(),
      costPrice: Number(s.costPrice) || 0,
      salePrice: Number(s.salePrice) || 0,
      paidAmount: Number(s.paidAmount) || 0
    }));
    persist();

    if (Array.isArray(data.inventory)) {
      inventory = data.inventory.map(i => ({
        ...i,
        id: Number(i.id) || Date.now(),
        qty: Number(i.qty) || 0,
        costPrice: Number(i.costPrice) || 0,
        salePrice: Number(i.salePrice) || 0
      }));
      localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
      if (typeof renderInventory === "function") renderInventory();
    }

    setSyncDot("ok", "Synced ✓");
    if (msgEl) msgEl.textContent = `Confirmed: pulled ${sales.length} sale(s) & ${inventory.length} stock item(s).`;
  } catch (err) {
    setSyncDot("err", "Sync Error");
    if (msgEl) msgEl.textContent = `Pull failed: ${err.message}`;
    console.error("Google Sheet pull failed:", err);
  }
}
