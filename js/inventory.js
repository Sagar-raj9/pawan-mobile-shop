let inventory = JSON.parse(localStorage.getItem(INVENTORY_KEY) || "[]");
let activeMainView = "sales"; // "sales" | "inventory"

function persistInventory() {
  localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
  renderInventory();
}

function switchMainView(view) {
  activeMainView = view;
  document.getElementById("salesSection").style.display = view === "sales" ? "block" : "none";
  document.getElementById("inventorySection").style.display = view === "inventory" ? "block" : "none";
  document.getElementById("viewBtnSales").classList.toggle("active", view === "sales");
  document.getElementById("viewBtnInventory").classList.toggle("active", view === "inventory");
  if (view === "inventory") renderInventory();
}

function renderInventory() {
  const catFilter = (document.getElementById("invCatFilter")?.value || "all");
  const q = (document.getElementById("invSearchInput")?.value || "").toLowerCase();

  const totalItems = inventory.length;
  const totalQty = inventory.reduce((a, i) => a + (Number(i.qty) || 0), 0);
  const stockValue = inventory.reduce((a, i) => a + ((Number(i.qty) || 0) * (Number(i.costPrice) || 0)), 0);
  const lowStock = inventory.filter(i => (Number(i.qty) || 0) <= 2).length;

  document.getElementById("invKpiItems").textContent = totalItems;
  document.getElementById("invKpiQty").textContent = totalQty;
  document.getElementById("invKpiValue").textContent = fmtINR(stockValue);
  document.getElementById("invKpiLow").textContent = lowStock;

  const filtered = inventory.filter(i => {
    if (catFilter !== "all" && i.category !== catFilter) return false;
    const hay = `${i.category} ${i.brand} ${i.model} ${i.specs} ${i.serial} ${i.supplier}`.toLowerCase();
    return hay.includes(q);
  });

  const tbody = document.getElementById("inventoryBody");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:34px;">No inventory items found. Click "+ Add Stock" to add products.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(i => {
    const qty = Number(i.qty) || 0;
    const badgeClass = qty === 0 ? "status-Pending" : (qty <= 2 ? "status-Partial" : "status-Paid");
    const statusLabel = qty === 0 ? "Out of Stock" : (qty <= 2 ? "Low Stock" : "In Stock");
    return `
      <tr>
        <td>
          <div class="cell-main">${i.category}</div>
          <div class="cell-sub">${i.brand || "-"}</div>
        </td>
        <td>
          <div class="cell-main">${i.model}<span class="tag ${i.condition === 'New' ? 'tag-new' : 'tag-used'}">${i.condition}</span></div>
          <div class="cell-sub">${i.specs || "-"}</div>
          ${i.serial ? `<div class="imei-text">SN/IMEI: ${i.serial}</div>` : ""}
        </td>
        <td class="right"><strong>${qty}</strong></td>
        <td class="right">
          <div class="cell-main">${fmtINR(i.salePrice)}</div>
          <div class="cell-sub">Cost: ${fmtINR(i.costPrice)}</div>
        </td>
        <td><span class="status-badge ${badgeClass}">${statusLabel}</span></td>
        <td><div class="cell-sub">${i.supplier || "-"}</div></td>
        <td class="right">
          <div class="row-actions">
            <button class="icon-btn" title="+1 Stock" onclick="adjustStock(${i.id}, 1)">＋</button>
            <button class="icon-btn" title="-1 Stock" onclick="adjustStock(${i.id}, -1)">－</button>
            <button class="icon-btn" title="Edit" onclick="openInventoryModal(${i.id})">✎</button>
            <button class="icon-btn del" title="Delete" onclick="deleteInventoryItem(${i.id})">🗑</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function openInventoryModal(id = null) {
  document.getElementById("inventoryForm").reset();
  document.getElementById("invEditId").value = id || "";
  if (id) {
    const item = inventory.find(x => x.id === id);
    if (!item) return;
    document.getElementById("invModalTitle").textContent = "Edit Stock Item";
    document.getElementById("invCategory").value = item.category;
    document.getElementById("invBrand").value = item.brand || "";
    document.getElementById("invModel").value = item.model || "";
    document.getElementById("invCondition").value = item.condition || "New";
    document.getElementById("invSpecs").value = item.specs || "";
    document.getElementById("invSerial").value = item.serial || "";
    document.getElementById("invQty").value = item.qty ?? 1;
    document.getElementById("invCost").value = item.costPrice ?? "";
    document.getElementById("invSale").value = item.salePrice ?? "";
    document.getElementById("invSupplier").value = item.supplier || "";
  } else {
    document.getElementById("invModalTitle").textContent = "Add Inventory Stock";
    document.getElementById("invQty").value = 1;
  }
  openModal("inventoryModal");
}

function saveInventoryItem(e) {
  e.preventDefault();
  const editId = document.getElementById("invEditId").value;
  const record = {
    id: editId ? Number(editId) : Date.now(),
    category: document.getElementById("invCategory").value,
    brand: document.getElementById("invBrand").value.trim(),
    model: document.getElementById("invModel").value.trim(),
    condition: document.getElementById("invCondition").value,
    specs: document.getElementById("invSpecs").value.trim(),
    serial: document.getElementById("invSerial").value.trim(),
    qty: Math.max(0, Number(document.getElementById("invQty").value) || 0),
    costPrice: Number(document.getElementById("invCost").value) || 0,
    salePrice: Number(document.getElementById("invSale").value) || 0,
    supplier: document.getElementById("invSupplier").value.trim()
  };

  if (editId) {
    const idx = inventory.findIndex(x => x.id === Number(editId));
    if (idx > -1) inventory[idx] = record;
  } else {
    inventory.unshift(record);
  }

  closeModal("inventoryModal");
  persistInventory();
  if (getSheetUrl() && isAutoSyncOn()) pushToSheet(true);
}

function adjustStock(id, delta) {
  const item = inventory.find(x => x.id === id);
  if (!item) return;
  item.qty = Math.max(0, (Number(item.qty) || 0) + delta);
  persistInventory();
  if (getSheetUrl() && isAutoSyncOn()) pushToSheet(true);
}

function deleteInventoryItem(id) {
  if (!confirm("Delete this item from inventory?")) return;
  inventory = inventory.filter(x => x.id !== id);
  persistInventory();
  if (getSheetUrl() && isAutoSyncOn()) pushToSheet(true);
}
