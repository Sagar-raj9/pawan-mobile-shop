function getShopInfo() {
  const saved = JSON.parse(localStorage.getItem(SHOP_KEY) || "null") || {};
  return {
    name: saved.name || "Pawan Communication & Mobile Shop",
    gst: saved.gst || "10HBSPK6366R1ZP",
    addr: saved.addr || "",
    phone: saved.phone || "",
    gstRate: saved.gstRate ?? 18,
    terms: saved.terms || "Goods once sold will not be taken back. Warranty as per manufacturer policy."
  };
}

function getShopInfo() {
  const saved = JSON.parse(localStorage.getItem(SHOP_KEY) || "null") || {};
  return {
    name: saved.name || "Pawan Communication & Mobile Shop",
    gst: saved.gst || "10HBSPK6366R1ZP",
    addr: saved.addr || "Ghangati Chakia Bihar, 845412",
    phone: saved.phone || "+91 6299045965",
    gstRate: saved.gstRate ?? 18,
    terms: saved.terms || "Goods once sold will not be taken back. Warranty as per manufacturer policy."
  };
}

function openShopSettings() {
  const shop = getShopInfo();
  document.getElementById("sName").value = shop.name;
  document.getElementById("sGst").value = shop.gst;
  document.getElementById("sAddr").value = shop.addr;
  document.getElementById("sPhone").value = shop.phone;
  document.getElementById("sGstRate").value = String(shop.gstRate);
  document.getElementById("sTerms").value = shop.terms;
  openModal("shopModal");
}


function saveShopSettings() {
  const info = {
    name: document.getElementById("sName").value.trim() || "Pawan Communication & Mobile Shop",
    gst: document.getElementById("sGst").value.trim().toUpperCase(),
    addr: document.getElementById("sAddr").value.trim(),
    phone: document.getElementById("sPhone").value.trim(),
    gstRate: Number(document.getElementById("sGstRate").value) || 0,
    terms: document.getElementById("sTerms").value.trim()
  };
  localStorage.setItem(SHOP_KEY, JSON.stringify(info));
  closeModal("shopModal");
  alert("Shop & GST details saved! They will appear on all printed invoices.");
}

function printReceipt(id) {
  const s = sales.find(x => x.id === id);
  if (!s) return;

  const items = sales.filter(x => x.invoice === s.invoice && x.buyerName === s.buyerName);
  const shop = getShopInfo();
  const displayDate = typeof formatDateOnly === "function" ? formatDateOnly(s.date) : String(s.date || "").slice(0, 10);

  const totalAmount = items.reduce((sum, item) => sum + Number(item.salePrice), 0);
  const totalPaid = items.reduce((sum, item) => sum + Number(item.paidAmount), 0);
  const balanceDue = Math.max(0, totalAmount - totalPaid);

  const gstRate = Number(shop.gstRate) || 0;
  const taxableValue = gstRate > 0 ? totalAmount / (1 + gstRate / 100) : totalAmount;
  const totalGst = gstRate > 0 ? totalAmount - taxableValue : 0;
  const halfGst = totalGst / 2;

  const rowsHtml = items.map((item, idx) => `
    <tr>
      <td style="text-align:center;">${idx + 1}</td>
      <td>
        <strong>${item.model}</strong> (${item.condition})<br/>
        <span style="font-size:11px;color:#555;">
          ${item.storage && item.storage !== '-' ? item.storage + ' • ' : ''}${item.color && item.color !== '-' ? item.color + '<br/>' : ''}
          IMEI 1: ${item.imei1}${item.imei2 ? ' | IMEI 2: ' + item.imei2 : ''}
        </span>
      </td>
      <td style="text-align:right;">${fmtINR(item.salePrice)}</td>
    </tr>
  `).join("");

  const w = window.open("", "_blank", "width=760,height=900");
  w.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Tax Invoice - ${s.invoice}</title>
      <style>
        * { box-sizing: border-box; font-family: Arial, sans-serif; }
        body { margin: 0; padding: 28px; color: #111; background: #fff; }
        .invoice-box { max-width: 720px; margin: 0 auto; border: 1px solid #cbd5e1; padding: 24px; }
        .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1e293b; padding-bottom: 14px; margin-bottom: 16px; }
        .shop-name { font-size: 22px; font-weight: 800; color: #1e293b; margin: 0 0 4px; }
        .shop-meta { font-size: 12px; color: #475569; line-height: 1.5; }
        .inv-title { text-align: right; }
        .inv-title h2 { margin: 0; font-size: 18px; color: #4f46e5; letter-spacing: 0.5px; }
        .inv-title div { font-size: 12px; margin-top: 4px; color: #334155; }
        .buyer-box { background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px 14px; border-radius: 6px; margin-bottom: 18px; font-size: 13px; line-height: 1.55; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 13px; }
        th { background: #1e293b; color: #fff; padding: 9px 10px; text-align: left; font-size: 12px; }
        td { padding: 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
        .totals-wrap { display: flex; justify-content: flex-end; }
        .totals { width: 290px; font-size: 13px; }
        .totals div { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px dashed #cbd5e1; }
        .totals .grand { font-size: 15px; font-weight: 800; color: #1e293b; border-top: 2px solid #1e293b; border-bottom: 2px solid #1e293b; padding: 8px 0; margin-top: 4px; }
        .due { color: #e11d48; font-weight: 700; }
        .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 34px; font-size: 11px; color: #475569; }
        .sig { text-align: center; border-top: 1px solid #334155; padding-top: 6px; width: 180px; font-weight: 700; color: #1e293b; }
        .print-btn { display: block; margin: 18px auto 0; padding: 10px 22px; background: #4f46e5; color: #fff; border: none; border-radius: 6px; font-weight: 700; cursor: pointer; }
        @media print { .print-btn { display: none; } body { padding: 0; } .invoice-box { border: none; } }
      </style>
    </head>
    <body>
      <div class="invoice-box">
        <div class="top">
          <div>
            <div class="shop-name">${shop.name}</div>
            <div class="shop-meta">
              ${shop.addr ? `${shop.addr}<br/>` : ''}
              ${shop.phone ? `Phone: ${shop.phone}<br/>` : ''}
              ${shop.gst ? `<strong>GSTIN: ${shop.gst}</strong>` : '<em>Add GSTIN via Shop Info button</em>'}
            </div>
          </div>
          <div class="inv-title">
            <h2>${shop.gst ? 'TAX INVOICE' : 'INVOICE'}</h2>
            <div><strong>Invoice No:</strong> ${s.invoice}</div>
            <div><strong>Date:</strong> ${displayDate}</div>
            <div><strong>Payment:</strong> ${s.paymentMode}</div>
          </div>
        </div>

        <div class="buyer-box">
          <strong>Bill To:</strong> ${s.buyerName} (${s.buyerType})<br/>
          ${s.shopName ? `<strong>Shop:</strong> ${s.shopName}<br/>` : ''}
          ${s.phone ? `<strong>Phone:</strong> ${s.phone}` : ''}
        </div>

        <table>
          <thead>
            <tr>
              <th style="width:45px;text-align:center;">#</th>
              <th>Item Description &amp; IMEI</th>
              <th style="width:130px;text-align:right;">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div class="totals-wrap">
          <div class="totals">
            ${gstRate > 0 ? `
              <div><span>Taxable Value</span><span>${fmtINR(taxableValue)}</span></div>
              <div><span>CGST (${gstRate / 2}%)</span><span>${fmtINR(halfGst)}</span></div>
              <div><span>SGST (${gstRate / 2}%)</span><span>${fmtINR(halfGst)}</span></div>
            ` : ''}
            <div class="grand"><span>Total Amount</span><span>${fmtINR(totalAmount)}</span></div>
            <div><span>Amount Paid</span><span>${fmtINR(totalPaid)}</span></div>
            ${balanceDue > 0 ? `<div class="due"><span>Balance Due</span><span>${fmtINR(balanceDue)}</span></div>` : `<div><span>Status</span><span style="color:#059669;font-weight:700;">PAID</span></div>`}
          </div>
        </div>

        <div class="footer">
          <div style="max-width:60%;">
            <strong>Terms &amp; Conditions:</strong><br/>
            ${shop.terms || ''}
          </div>
          <div class="sig">Authorised Signatory<br/><span style="font-weight:400;font-size:10px;">${shop.name}</span></div>
        </div>
      </div>

      <button class="print-btn" onclick="window.print()">🖨 Print / Save as PDF</button>
    </body>
    </html>
  `);
  w.document.close();
}
