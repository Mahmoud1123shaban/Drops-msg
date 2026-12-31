const WORKER_BASE =
  (typeof window !== "undefined" && (window.API_BASE || window.WORKER_API_BASE || window.DROPS_API_BASE)) ||
  "https://drops-msg.mahmoud1123shapan.workers.dev";

function cleanBase(url) {
  return String(url || "").trim().replace(/\/+$/, "");
}

function getHashApi() {
  const w = typeof window !== "undefined" ? window : {};
  return {
    apiBase: cleanBase(w.API_BASE || w.WORKER_API_BASE || w.DROPS_API_BASE || WORKER_BASE),
    encodeDropHash:
      w.encodeDropHash ||
      ((id) => `#d=${encodeURIComponent(id)}`),
    decodeDropHash:
      w.decodeDropHash ||
      ((hash = window.location.hash) => {
        if (!hash) return null;
        const clean = hash.startsWith("#") ? hash.slice(1) : hash;
        if (!clean.startsWith("d=")) return null;
        const id = decodeURIComponent(clean.slice(2)).trim();
        return id || null;
      }),
    createRemoteDrop:
      w.createRemoteDrop ||
      w.uploadDrop ||
      (async (payload) => {
        const base = cleanBase(w.API_BASE || WORKER_BASE);
        const res = await fetch(`${base}/drops`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          throw new Error(`Upload failed (${res.status}): ${errText}`);
        }
        const data = await res.json();
        if (!data || !data.id) throw new Error("Invalid response from server");
        return data.id;
      }),
    fetchRemoteDrop:
      w.fetchRemoteDrop ||
      w.getDrop ||
      (async (dropId) => {
        const base = cleanBase(w.API_BASE || WORKER_BASE);
        const res = await fetch(`${base}/drops/${encodeURIComponent(dropId)}`);
        if (!res.ok) throw new Error(`Fetch failed (${res.status})`);
        return res.json();
      }),
  };
}

function findMessageInput() {
  return (
    document.querySelector("#messageInput, #dropInput, #msgInput, textarea[name='message'], textarea") ||
    document.querySelector("input[type='text']:not([readonly])")
  );
}

function findDoneButton() {
  const byId = document.querySelector("#doneBtn, #generateBtn, #submitDrop, [data-action='done']");
  if (byId) return byId;

  const candidates = Array.from(document.querySelectorAll("button, [role='button'], input[type='submit']"));
  return (
    candidates.find((el) => {
      const txt = (el.textContent || el.value || "").trim().toLowerCase();
      return txt.includes("done") || txt.includes("generate") || txt.includes("تم") || txt.includes("إنشاء");
    }) || null
  );
}

function findResultContainer() {
  return (
    document.querySelector("#shareUrl, #resultLink, #linkOutput, #dropLink, [data-role='share-link']") || null
  );
}

function findViewerContainer() {
  return (
    document.querySelector("#viewer, #dropView, #messageView, #readBox, [data-role='viewer']") || null
  );
}

function setStatus(text, isError = false) {
  const statusEl = document.querySelector("#status, #statusText, [data-role='status']");
  if (statusEl) {
    statusEl.textContent = text;
    statusEl.style.color = isError ? "#ff6b6b" : "";
  }
}

function buildShareUrl(dropId, api) {
  const url = new URL(window.location.href);
  url.hash = api.encodeDropHash(dropId);
  return url.toString();
}

async function handleDoneClick(event) {
  if (event) event.preventDefault();

  const api = getHashApi();
  const input = findMessageInput();
  const btn = findDoneButton();
  const output = findResultContainer();

  const message = input ? String(input.value || "").trim() : "";
  if (!message) {
    setStatus("اكتب رسالة الأول قبل الضغط على DONE", true);
    return;
  }

  if (!api.apiBase || api.apiBase.includes("YOUR_WORKER")) {
    setStatus("API_BASE غير مضبوط", true);
    return;
  }

  const originalText = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "UPLOADING DROP...";
  }
  setStatus("جاري رفع الرسالة...");

  try {
    const payload = {
      message,
      createdAt: new Date().toISOString(),
    };

    const dropId = await api.createRemoteDrop(payload);
    const shareUrl = buildShareUrl(dropId, api);

    if (output) {
      if ("value" in output) output.value = shareUrl;
      else output.textContent = shareUrl;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }

    setStatus(`تم إنشاء الرابط: ${shareUrl}`);
  } catch (err) {
    setStatus(err && err.message ? err.message : "فشل إنشاء الرابط", true);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText || "DONE";
    }
  }
}

async function loadDropFromHashIfPresent() {
  const api = getHashApi();
  const dropId = api.decodeDropHash(window.location.hash);
  if (!dropId) return;

  const viewer = findViewerContainer();
  const input = findMessageInput();
  setStatus("جاري تحميل الرسالة...");

  try {
    const data = await api.fetchRemoteDrop(dropId);
    const text = typeof data === "string" ? data : data?.message || JSON.stringify(data);

    if (viewer) {
      viewer.textContent = text;
      viewer.style.display = "";
    } else if (input) {
      input.value = text;
    }
    setStatus("");
  } catch (err) {
    setStatus("الرابط غير موجود أو انتهت صلاحيته", true);
  }
}

function initApp() {
  const btn = findDoneButton();
  if (btn && !btn.dataset.dropBound) {
    btn.dataset.dropBound = "1";
    btn.addEventListener("click", handleDoneClick);
  }

  const form = btn ? btn.closest("form") : document.querySelector("form");
  if (form && !form.dataset.dropBound) {
    form.dataset.dropBound = "1";
    form.addEventListener("submit", handleDoneClick);
  }

  loadDropFromHashIfPresent();
  window.addEventListener("hashchange", loadDropFromHashIfPresent);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
