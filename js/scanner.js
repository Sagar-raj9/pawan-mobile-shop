let html5QrScanner = null;
let activeImeiTarget = "";

async function openScanner(targetInputId) {
  activeImeiTarget = targetInputId;
  document.getElementById("scannerStatus").textContent = "Starting camera...";
  openModal("scannerModal");

  if (typeof Html5Qrcode === "undefined") {
    document.getElementById("scannerStatus").textContent = "Scanner library failed to load. Check internet connection.";
    return;
  }

  try {
    html5QrScanner = new Html5Qrcode("scannerReader");
    await html5QrScanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 260, height: 120 } },
      (decodedText) => {
        const scanned = decodedText.trim();
        const el = document.getElementById(activeImeiTarget);
        if (el) {
          el.value = scanned;
          if (typeof autoFillFromInventoryByImei === "function") {
            autoFillFromInventoryByImei(el);
          }
        }
        closeScanner();
      },
      () => {}
    );
    document.getElementById("scannerStatus").textContent = "Point your camera at the IMEI barcode on the box.";
  } catch (err) {
    document.getElementById("scannerStatus").textContent = "Camera unavailable. Allow camera permission (HTTPS/localhost required).";
  }
}

async function closeScanner() {
  if (html5QrScanner) {
    try {
      await html5QrScanner.stop();
      await html5QrScanner.clear();
    } catch {}
    html5QrScanner = null;
  }
  closeModal("scannerModal");
}
