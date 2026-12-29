let sales = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let currentTab = "all";
let phoneRowCounter = 0;

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sales));
  render();
}

function setTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".seg-tab[data-tab]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  render();
}

function render() {
  const custSales = sales.filter(s => s.buyerType === "Customer");
  const retSales = sales.filter(s => s.buyerType === "Retailer");
  const dueSales = sales.filter(s => Number(s.salePrice) - Number(s.paidAmount) > 0);

  const totalRev = sales.reduce((a, s) => a + Number(s.salePrice), 0);
  const custRev = custSales.reduce((a, s) => a + Number(s.salePrice), 0);
  const retRev = retSales.reduce((a, s) => a + Number(s.salePrice), 0);
  const totalProfit = sales.reduce((a, s) => a + (Number(s.salePrice) - Number(s.costPrice)), 0);
  const totalDues = dueSales.reduce((a, s) => a + (Number(s.salePrice) - Number(s.paidAmount)), 0);
  const margin = totalRev > 0 ? ((totalProfit / totalRev) * 100).toFixed(1) : "0.0";
  const perPhone = sales.length > 0 ? totalProfit / sales.length : 0;

  document.getElementById("kpiRevenue").textContent = fmtINR(totalRev);
  document.getElementById("kpiRevCust").textContent = fmtINR(custRev);
  document.getElementById("kpiRevRet").textContent = fmtINR(retRev);
  document.getElementById("kpiProfit").textContent = fmtINR(totalProfit);
  document.getElementById("kpiMargin").textContent = margin + "%";
  document.getElementById("kpiPerPhone").textContent = fmtINR(perPhone);
  document.getElementById("kpiCount").textContent = sales.length;
  document.getElementById("kpiCustCount").textContent = custSales.length;
  document.getElementById("kpiRetCount").textContent = retSales.length;
  document.getElementById("kpiDues").textContent = fmtINR(totalDues);
  document.getElementById("kpiUnpaidCount").textContent = dueSales.length;

  document.getElementById("tabAllCnt").textContent = sales.length;
  document.getElementById("tabCustCnt").textContent = custSales.length;
  document.getElementById("tabRetCnt").textContent = retSales.length;
  document.getElementById("tabDueCnt").textContent = dueSales.length;

  const q = (document.getElementById("searchInput").value || "").toLowerCase();
  const stFilter = document.getElementById("statusFilter").value;
  const condFilter = document.getElementById("condFilter").value;

  const filtered = sales.filter(s => {
    if (currentTab === "Customer" && s.buyerType !== "Customer") return false;
    if (currentTab === "Retailer" && s.buyerType !== "Retailer") return false;
    if (currentTab === "dues" && Number(s.salePrice) - Number(s.paidAmount) <= 0) return false;
    if (stFilter !== "all" && getStatus(s) !== stFilter) return false;
    if (condFilter !== "all" && s.condition !== condFilter) return false;
    const hay = `${s.invoice} ${s.imei1} ${s.imei2} ${s.buyerName} ${s.shopName} ${s.phone} ${s.model}`.toLowerCase();
    return hay.includes(q);
  });

  const tbody = document.getElementById("salesBody");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:34px;">No matching sales found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(s => {
    const profit = Number(s.salePrice) - Number(s.costPrice);
    const due = Math.max(0, Number(s.salePrice) - Number(s.paidAmount));
    const st = getStatus(s);
    return `
      <tr>
        <td>
          <div class="cell-main">${s.invoice}</div>
          <div class="cell-sub">${formatDateOnly(s.date)}</div>
        </td>
        <td>
          <div class="cell-main">${s.model}<span class="tag ${s.condition === 'New' ? 'tag-new' : 'tag-used'}">${s.condition}</span></div>
          <div class="cell-sub">${s.storage || '-'} • ${s.color || '-'}</div>
          <div class="imei-text">IMEI: ${s.imei1}${s.imei2 ? ' / ' + s.imei2 : ''}</div>
        </td>
        <td>
          <div class="cell-main">${s.buyerName}<span class="tag ${s.buyerType === 'Customer' ? 'tag-cust' : 'tag-ret'}">${s.buyerType}</span></div>
          ${s.shopName ? `<div class="cell-shop">${s.shopName}</div>` : ''}
          <div class="cell-sub">${s.phone || '-'}</div>
        </td>
        <td class="right">
          <div class="cell-main">${fmtINR(s.salePrice)}</div>
          <div class="cell-sub">Cost: ${fmtINR(s.costPrice)}</div>
        </td>
        <td class="right">
          <span class="${profit >= 0 ? 'profit-pos' : 'profit-neg'}">${profit >= 0 ? '+' : ''}${fmtINR(profit)}</span>
        </td>
        <td>
          <span class="status-badge status-${st}">${st}</span>
          ${due > 0 ? `<div class="due-text">Due: ${fmtINR(due)}</div>` : ''}
          <div class="mode-text">${s.paymentMode}</div>
        </td>
        <td class="right">
          <div class="row-actions">
            ${due > 0 ? `<button class="btn btn-mark-paid" onclick="markPaid(${s.id})">Mark Paid</button>` : ''}
            ${due > 0 ? `<button class="btn btn-whatsapp" title="${s.phone ? 'Send payment reminder on WhatsApp' : 'Add buyer phone number'}" onclick="sendDueWhatsApp(${s.id})">WhatsApp</button>` : ''}
            <button class="icon-btn" title="Print Receipt" onclick="printReceipt(${s.id})">🖨</button>
            <button class="icon-btn" title="Edit" onclick="openSaleModal(${s.id})">✎</button>
            <button class="icon-btn del" title="Delete" onclick="deleteSale(${s.id})">🗑</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

// MODAL & MULTI-PHONE HELPERS
function toggleShopField() {
  const isRet = document.getElementById("fBuyerType").value === "Retailer";
  const isEdit = Boolean(document.getElementById("editId").value);
  document.getElementById("shopFieldWrap").style.display = isRet ? "block" : "none";
  document.getElementById("addMorePhoneBtn").style.display = (isRet && !isEdit) ? "inline-flex" : "none";
  document.getElementById("paidLabel").textContent = (isRet && !isEdit) ? "Total Amount Paid (₹)" : "Amount Paid (₹)";
  updateBulkSummary();
}

function addPhoneRow(data = {}) {
  phoneRowCounter++;
  const rid = phoneRowCounter;
  const imei1Id = `imei1_${rid}`;
  const imei2Id = `imei2_${rid}`;
  const container = document.getElementById("phoneItemsContainer");
  const idx = container.children.length + 1;

  const card = document.createElement("div");
  card.className = "phone-item-card";
  card.dataset.rowId = rid;
  card.innerHTML = `
    <div class="phone-item-head">
      <span class="phone-title">Phone #${idx}</span>
      ${idx > 1 ? `<button type="button" class="btn-remove-phone" onclick="removePhoneRow(this)">Remove</button>` : ''}
    </div>
    <div class="form-grid">
      <div class="field"><label>Phone Model</label><input class="p-model" placeholder="e.g. Apple iPhone 15" value="${data.model || ''}" required /></div>
      <div class="field">
        <label>Condition</label>
        <select class="p-condition">
          <option value="New" ${data.condition === 'Used' ? '' : 'selected'}>New</option>
          <option value="Used" ${data.condition === 'Used' ? 'selected' : ''}>Used</option>
        </select>
      </div>
      <div class="field"><label>Storage / RAM</label><input class="p-storage" placeholder="e.g. 8GB / 256GB" value="${data.storage && data.storage !== '-' ? data.storage : ''}" /></div>
      <div class="field"><label>Color</label><input class="p-color" placeholder="e.g. Obsidian Midnight" value="${data.color && data.color !== '-' ? data.color : ''}" /></div>
      <div class="field">
        <label>IMEI 1</label>
        <div class="input-with-btn">
          <input id="${imei1Id}" class="p-imei1" required placeholder="15-digit IMEI" value="${data.imei1 || ''}" oninput="autoFillFromInventoryByImei(this)" />
          <button type="button" class="btn-cam" title="Scan IMEI 1 Barcode" onclick="openScanner('${imei1Id}')">📷</button>
        </div>
      </div>
      <div class="field">
        <label>IMEI 2 (Optional)</label>
        <div class="input-with-btn">
          <input id="${imei2Id}" class="p-imei2" placeholder="Optional" value="${data.imei2 || ''}" oninput="autoFillFromInventoryByImei(this)" />
          <button type="button" class="btn-cam" title="Scan IMEI 2 Barcode" onclick="openScanner('${imei2Id}')">📷</button>
        </div>
      </div>
      <div class="field"><label>Cost Price (₹)</label><input type="number" step="1" class="p-cost" required value="${data.costPrice ?? ''}" oninput="updateBulkSummary()" /></div>
      <div class="field"><label>Sale Price (₹)</label><input type="number" step="1" class="p-sale" required value="${data.salePrice ?? ''}" oninput="updateBulkSummary()" /></div>
    </div>
  `;
  container.appendChild(card);
  renumberPhoneRows();
  updateBulkSummary();
}

function removePhoneRow(btn) {
  btn.closest(".phone-item-card").remove();
  renumberPhoneRows();
  updateBulkSummary();
}

function renumberPhoneRows() {
  const cards = document.querySelectorAll("#phoneItemsContainer .phone-item-card");
  cards.forEach((c, i) => {
    c.querySelector(".phone-title").textContent = `Phone #${i + 1}`;
  });
}

function updateBulkSummary() {
  const cards = document.querySelectorAll("#phoneItemsContainer .phone-item-card");
  const summaryEl = document.getElementById("bulkSummary");
  if (cards.length <= 1) {
    summaryEl.style.display = "none";
    document.getElementById("saveSaleBtn").textContent = "Save Sale";
    return;
  }
  let totalCost = 0, totalSale = 0;
  cards.forEach(c => {
    totalCost += Number(c.querySelector(".p-cost").value) || 0;
    totalSale += Number(c.querySelector(".p-sale").value) || 0;
  });
  summaryEl.style.display = "flex";
  document.getElementById("bulkCountText").textContent = `${cards.length} Phones in this Bill`;
  document.getElementById("bulkTotalText").textContent = `Sale: ${fmtINR(totalSale)} | Cost: ${fmtINR(totalCost)} | Profit: ${fmtINR(totalSale - totalCost)}`;
  document.getElementById("saveSaleBtn").textContent = `Save All (${cards.length}) Phones`;
}

function openModal(id) { document.getElementById(id).classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }

function openSaleModal(id = null) {
  document.getElementById("saleForm").reset();
  document.getElementById("editId").value = id || "";
  document.getElementById("phoneItemsContainer").innerHTML = "";

  if (id) {
    const s = sales.find(x => x.id === id);
    if (!s) return;
    document.getElementById("saleModalTitle").textContent = "Edit Sale " + s.invoice;
    fInvoice.value = s.invoice; fDate.value = formatDateOnly(s.date); fBuyerType.value = s.buyerType;
    fBuyerName.value = s.buyerName; fShopName.value = s.shopName || ""; fPhone.value = s.phone || "";
    fPaid.value = s.paidAmount; fMode.value = s.paymentMode; fNotes.value = s.notes || "";
    addPhoneRow(s);
  } else {
    document.getElementById("saleModalTitle").textContent = "Add New Sale";
    const maxInv = sales.reduce((max, s) => {
      const num = parseInt(String(s.invoice || "").replace(/\D/g, ""), 10);
      return !isNaN(num) && num > max ? num : max;
    }, 1000);
    fInvoice.value = "INV-" + (maxInv + 1);
    fDate.value = formatDateOnly(new Date().toISOString());
    addPhoneRow();
  }
  toggleShopField();
  openModal("saleModal");
}
function autoFillFromInventoryByImei(inputEl) {
  const card = inputEl.closest(".phone-item-card");
  if (!card || !Array.isArray(inventory) || inventory.length === 0) return;

  const imei = String(inputEl.value || "").trim().toLowerCase();
  if (!imei) return;

  const item = inventory.find(i =>
    String(i.serial || "").trim().toLowerCase() === imei
  );
  if (!item) return;

  const modelEl = card.querySelector(".p-model");
  const condEl = card.querySelector(".p-condition");
  const storageEl = card.querySelector(".p-storage");
  const costEl = card.querySelector(".p-cost");
  const saleEl = card.querySelector(".p-sale");

  if (modelEl && !modelEl.value.trim()) {
    modelEl.value = `${item.brand ? item.brand + " " : ""}${item.model || ""}`.trim();
  }
  if (condEl && item.condition) condEl.value = item.condition;
  if (storageEl && !storageEl.value.trim() && item.specs) storageEl.value = item.specs;
  if (costEl && !costEl.value) costEl.value = item.costPrice ?? "";
  if (saleEl && !saleEl.value) saleEl.value = item.salePrice ?? "";

  if (typeof updateBulkSummary === "function") updateBulkSummary();
}

function findMatchingInventoryItem(record, requireStock = false) {
  if (!Array.isArray(inventory) || inventory.length === 0) return null;

  const clean = (v) => String(v || "").toLowerCase().replace(/[\s\-_/]/g, "");
  const imei1 = clean(record.imei1);
  const imei2 = clean(record.imei2);
  const saleModel = String(record.model || "").trim().toLowerCase();

  // 1. Match by IMEI 1 or IMEI 2 against inventory serial/IMEI
  let item = inventory.find(i => {
    if (requireStock && Number(i.qty) <= 0) return false;
    const ser = clean(i.serial);
    if (!ser) return false;
    return (
      ser === imei1 ||
      (imei2 && ser === imei2) ||
      (imei1 && ser.includes(imei1)) ||
      (imei2 && ser.includes(imei2))
    );
  });
  if (item) return item;

  // 2. Match by "Brand Model" OR "Model" only
  if (saleModel) {
    item = inventory.find(i => {
      if (requireStock && Number(i.qty) <= 0) return false;
      const invModel = String(i.model || "").trim().toLowerCase();
      const invFull = `${String(i.brand || "").trim()} ${invModel}`.trim().toLowerCase();
      return (
        invFull === saleModel ||
        invModel === saleModel ||
        (invModel && saleModel.includes(invModel))
      );
    });
  }
  return item || null;
}

function deductFromInventoryBySale(record) {
  const item = findMatchingInventoryItem(record, true);
  if (item && Number(item.qty) > 0) {
    item.qty = Math.max(0, Number(item.qty) - 1);
    return true;
  }
  return false;
}
function restoreInventoryBySale(record) {
  const item = findMatchingInventoryItem(record, false);
  if (item) {
    item.qty = (Number(item.qty) || 0) + 1;
    return true;
  }
  return false;
}


function saveSale(e) {
  e.preventDefault();
  const editId = document.getElementById("editId").value;
  const cards = Array.from(document.querySelectorAll("#phoneItemsContainer .phone-item-card"));
  const totalPaidInput = Number(fPaid.value) || 0;

  if (editId) {
    const c = cards[0];
    const record = {
      id: Number(editId),
      invoice: fInvoice.value.trim(),
      date: fDate.value,
      buyerType: fBuyerType.value,
      buyerName: fBuyerName.value.trim(),
      shopName: fShopName.value.trim(),
      phone: fPhone.value.trim(),
      model: c.querySelector(".p-model").value.trim(),
      condition: c.querySelector(".p-condition").value,
      storage: c.querySelector(".p-storage").value.trim() || "-",
      color: c.querySelector(".p-color").value.trim() || "-",
      imei1: c.querySelector(".p-imei1").value.trim(),
      imei2: c.querySelector(".p-imei2").value.trim(),
      costPrice: Number(c.querySelector(".p-cost").value) || 0,
      salePrice: Number(c.querySelector(".p-sale").value) || 0,
      paidAmount: totalPaidInput,
      paymentMode: fMode.value,
      notes: fNotes.value.trim()
    };
    const idx = sales.findIndex(x => x.id === Number(editId));
    if (idx > -1) sales[idx] = record;
  } else {
    // Check for duplicate IMEI 1 before saving
    for (const c of cards) {
      const enteredImei = c.querySelector(".p-imei1").value.trim();
      const dup = sales.find(x => String(x.imei1 || "").trim() === enteredImei);
      if (dup) {
        const proceed = confirm(
          `IMEI ${enteredImei} is already sold to ${dup.buyerName} (${dup.invoice}). Save anyway?`
        );
        if (!proceed) return;
      }
    }

    let remainingPaid = totalPaidInput;
    const baseId = Date.now();
    let deductedCount = 0;

    const newRecords = cards.map((c, i) => {
      const salePrice = Number(c.querySelector(".p-sale").value) || 0;
      const paidForThis = Math.min(salePrice, Math.max(0, remainingPaid));
      remainingPaid -= paidForThis;

      const record = {
        id: baseId + i,
        invoice: fInvoice.value.trim(),
        date: fDate.value,
        buyerType: fBuyerType.value,
        buyerName: fBuyerName.value.trim(),
        shopName: fShopName.value.trim(),
        phone: fPhone.value.trim(),
        model: c.querySelector(".p-model").value.trim(),
        condition: c.querySelector(".p-condition").value,
        storage: c.querySelector(".p-storage").value.trim() || "-",
        color: c.querySelector(".p-color").value.trim() || "-",
        imei1: c.querySelector(".p-imei1").value.trim(),
        imei2: c.querySelector(".p-imei2").value.trim(),
        costPrice: Number(c.querySelector(".p-cost").value) || 0,
        salePrice,
        paidAmount: paidForThis,
        paymentMode: fMode.value,
        notes: fNotes.value.trim()
      };

      if (deductFromInventoryBySale(record)) {
        deductedCount++;
      }
      return record;
    });

    sales.unshift(...newRecords);

    if (deductedCount > 0 && typeof persistInventory === "function") {
      persistInventory();
    }
  }

  closeModal("saleModal");
  persist();
  if (getSheetUrl() && isAutoSyncOn()) pushToSheet(true);
}


function markPaid(id) {
  const s = sales.find(x => x.id === id);
  if (!s) return;
  s.paidAmount = s.salePrice;
  persist();
  if (getSheetUrl() && isAutoSyncOn()) pushToSheet(true);
}

function sendDueWhatsApp(id) {
  const s = sales.find(x => x.id === id);
  if (!s) return;

  const due = Math.max(0, Number(s.salePrice) - Number(s.paidAmount));
  if (due <= 0) return;

  let phone = String(s.phone || "").replace(/\D/g, "");
  if (!phone) {
    alert("Please add the buyer's phone number before sending a WhatsApp reminder.");
    openSaleModal(id);
    return;
  }
  if (phone.startsWith("0") && phone.length === 11) phone = phone.slice(1);
  if (phone.length === 10) phone = "91" + phone;

  const shop = getShopInfo();

  const message = [
    `Namaste ${s.buyerName || "Sir/Madam"},`,
    "",
    `A payment of ${fmtINR(due)} is pending for invoice ${s.invoice}.`,
    `Phone/Model: ${s.model || "-"}`,
    `Sale Amount: ${fmtINR(s.salePrice)} | Paid: ${fmtINR(s.paidAmount)}`,
    "",
    `Please clear the remaining amount at your convenience.`,
    "",
    shop.name,
    shop.phone ? `Contact: ${shop.phone}` : ""
  ].filter(Boolean).join("\n");

  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
}

function deleteSale(id) {
  const s = sales.find(x => x.id === id);
  if (!s) return;
  if (!confirm("Delete this sale record? (Matching stock item will be restored +1)")) return;

  if (restoreInventoryBySale(s) && typeof persistInventory === "function") {
    persistInventory();
  }
  sales = sales.filter(x => x.id !== id);
  persist();
  if (getSheetUrl() && isAutoSyncOn()) pushToSheet(true);
}


// BACKUP MENU & EXPORTS
function toggleBackupMenu(e) {
  e.stopPropagation();
  document.getElementById("backupMenu").classList.toggle("open");
}
document.addEventListener("click", () => document.getElementById("backupMenu").classList.remove("open"));

function exportCSV() {
  const headers = ["Invoice","Date","Buyer Type","Buyer","Shop","Phone","Model","Storage","Color","Condition","IMEI 1","IMEI 2","Cost","Sale","Paid","Due","Profit","Mode","Status"];
  const rows = sales.map(s => [
    s.invoice, s.date, s.buyerType, s.buyerName, s.shopName, s.phone,
    s.model, s.storage, s.color, s.condition, s.imei1, s.imei2,
    s.costPrice, s.salePrice, s.paidAmount, s.salePrice - s.paidAmount,
    s.salePrice - s.costPrice, s.paymentMode, getStatus(s)
  ]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  a.download = "pawan-communication-sales.csv";
  a.click();
}

function downloadBackupJSON() {
  const payload = { sales, inventory };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
  a.download = "pawan-communication-backup.json";
  a.click();
}

function restoreBackupJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (Array.isArray(parsed)) {
        sales = parsed;
        persist();
        alert("Sales backup restored!");
      } else if (parsed && Array.isArray(parsed.sales)) {
        sales = parsed.sales;
        persist();
        if (Array.isArray(parsed.inventory)) {
          inventory = parsed.inventory;
          persistInventory();
        }
        alert("Sales & Inventory backup restored!");
      }
    } catch {
      alert("Invalid backup JSON file.");
    }
  };
  reader.readAsText(file);
}

// Auto-save DEFAULT_SHEET_URL on first visit
if (DEFAULT_SHEET_URL && !DEFAULT_SHEET_URL.includes("YOUR_DEPLOYED_ID") && !localStorage.getItem(SHEET_URL_KEY)) {
  localStorage.setItem(SHEET_URL_KEY, DEFAULT_SHEET_URL);
}

// Keep unlocked only if this tab already authenticated with Google Apps Script
if (getSessionPassword()) {
  document.getElementById("lockScreen").style.display = "none";
  render();
  pullFromSheet();
}
