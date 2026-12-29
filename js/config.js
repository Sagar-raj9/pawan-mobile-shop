const STORAGE_KEY = "ravi_mobile_hub_sales_v1";
const SHEET_URL_KEY = "ravi_mobile_hub_sheet_url";
const AUTO_SYNC_KEY = "ravi_mobile_hub_auto_sync";
const SHOP_KEY = "ravi_mobile_hub_shop_info";
const SESSION_PW_KEY = "pawan_session_pw";
const INVENTORY_KEY = "pawan_inventory_v1";

// PASTE YOUR ACTUAL DEPLOYED APPS SCRIPT /exec URL BELOW (NO PASSWORD IS STORED HERE):
const DEFAULT_SHEET_URL = "https://script.google.com/macros/s/AKfycbxL-4XuQcSzb16lfwZ2OcNuk7Wy-UrUeADe4LpUo0qpgzKDPE0NzoDNBhRnIR9UVmOK/exec";

const fmtINR = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");

const getStatus = (s) => {
  const due = Number(s.salePrice) - Number(s.paidAmount);
  if (due <= 0) return "Paid";
  if (Number(s.paidAmount) > 0) return "Partial";
  return "Pending";
};

function getSheetUrl() {
  const saved = localStorage.getItem(SHEET_URL_KEY);
  if (saved) return saved;
  if (DEFAULT_SHEET_URL && !DEFAULT_SHEET_URL.includes("YOUR_DEPLOYED_ID")) {
    return DEFAULT_SHEET_URL;
  }
  return "";
}

function isAutoSyncOn() {
  return localStorage.getItem(AUTO_SYNC_KEY) !== "false";
}
function formatDateOnly(val) {
  if (!val) return "";
  const str = String(val);
  // If it's an ISO timestamp (e.g. 2026-12-28T18:30:00.000Z), convert to local IST date
  if (str.includes("T")) {
    const d = new Date(str);
    if (!isNaN(d)) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }
  }
  return str.slice(0, 10);
}

