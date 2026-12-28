function getSessionPassword() {
  return sessionStorage.getItem(SESSION_PW_KEY) || "";
}

async function unlockApp(e) {
  e.preventDefault();
  const pw = document.getElementById("pinInput").value;
  const errEl = document.getElementById("lockErr");
  const btn = document.getElementById("unlockBtn");
  const url = getSheetUrl();

  if (!url) {
    errEl.textContent = "DEFAULT_SHEET_URL is not configured in js/config.js.";
    return;
  }

  errEl.textContent = "";
  btn.disabled = true;
  btn.textContent = "Checking...";

  try {
    const res = await fetch(`${url}?key=${encodeURIComponent(pw)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Non-JSON response (check deployment access is set to Anyone)");
    }

    if (data.status === "unauthorized") {
      errEl.textContent = "Wrong password. Try again.";
      document.getElementById("pinInput").value = "";
      return;
    }

    if (!Array.isArray(data.sales)) {
      throw new Error(data.message || "Unexpected response from server");
    }

    sessionStorage.setItem(SESSION_PW_KEY, pw);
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
    document.getElementById("lockScreen").style.display = "none";
    document.getElementById("pinInput").value = "";
  } catch (err) {
    errEl.textContent = `Error: ${err.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = "Unlock App";
  }
}

function lockApp() {
  sessionStorage.removeItem(SESSION_PW_KEY);
  document.getElementById("backupMenu").classList.remove("open");
  document.getElementById("lockScreen").style.display = "grid";
  document.getElementById("lockErr").textContent = "";
  document.getElementById("pinInput").value = "";
}
