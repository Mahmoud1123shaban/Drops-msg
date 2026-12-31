const WORKER_BASE =
  (typeof window !== "undefined" &&
    (window.API_BASE || window.WORKER_API_BASE || window.DROPS_API_BASE)) ||
  "https://drops-msg.mahmoud1123shapan.workers.dev";

const MAX_PAYLOAD_CHARS = 1200000;

function cleanBase(url) {
  return String(url || "").trim().replace(/\/+$/, "");
}

function getHashApi() {
  const w = typeof window !== "undefined" ? window : {};
  return {
    apiBase: cleanBase(
      w.API_BASE || w.WORKER_API_BASE || w.DROPS_API_BASE || WORKER_BASE
    ),
    encodeDropHash:
      w.encodeDropHash || ((id) => `#d=${encodeURIComponent(id)}`),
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
    document.querySelector(
      "#messageInput, #dropInput, #msgInput, textarea[name='message'], textarea"
    ) || document.querySelector("input[type='text']:not([readonly])")
  );
}

function findImageInputs() {
  return Array.from(
    document.querySelectorAll("input[type='file'][accept*='image'], input[type='file']")
  );
}

function findDoneButton() {
  const byId = document.querySelector(
    "#doneBtn, #generateBtn, #submitDrop, [data-action='done']"
  );
  if (byId) return byId;

  const candidates = Array.from(
    document.querySelectorAll("button, [role='button'], input[type='submit']")
  );
  return (
    candidates.find((el) => {
      const txt = (el.textContent || el.value || "").trim().toLowerCase();
      return (
        txt.includes("done") ||
        txt.includes("generate") ||
        txt.includes("تم") ||
        txt.includes("إنشاء")
      );
    }) || null
  );
}

function findResultContainer() {
  return (
    document.querySelector(
      "#shareUrl, #resultLink, #linkOutput, #dropLink, [data-role='share-link']"
    ) || null
  );
}

function findViewerContainer() {
  return (
    document.querySelector(
      "#viewer, #dropView, #messageView, #readBox, [data-role='viewer']"
    ) || null
  );
}

function setStatus(text, isError = false) {
  let statusEl = document.querySelector(
    "#status, #statusText, [data-role='status']"
  );
  if (!statusEl) {
    statusEl = document.getElementById("dropErrorBox");
    if (!statusEl) {
      statusEl = document.createElement("div");
      statusEl.id = "dropErrorBox";
      statusEl.style.marginTop = "10px";
      statusEl.style.padding = "8px 10px";
      statusEl.style.borderRadius = "8px";
      statusEl.style.fontSize = "13px";
      statusEl.style.wordBreak = "break-word";
      const btn = findDoneButton();
      if (btn && btn.parentNode) {
        btn.parentNode.insertBefore(statusEl, btn.nextSibling);
      } else {
        document.body.appendChild(statusEl);
      }
    }
  }
  statusEl.textContent = text;
  statusEl.style.display = text ? "block" : "none";
  statusEl.style.color = isError ? "#ff6b6b" : "#9be564";
  statusEl.style.background = isError
    ? "rgba(255,107,107,0.12)"
    : "rgba(155,229,100,0.12)";
}

function compressImageFile(file, maxSide = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("تعذر قراءة الصورة"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("ملف الصورة غير صالح"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function collectImages() {
  const inputs = findImageInputs();
  const files = [];
  for (const inp of inputs) {
    if (inp.files && inp.files.length) {
      for (const f of inp.files) {
        if (f.type.startsWith("image/")) files.push(f);
      }
    }
  }
  const images = [];
  for (const file of files.slice(0, 4)) {
    const dataUrl = await compressImageFile(file);
    images.push({ name: file.name, dataUrl });
  }
  return images;
}

function buildShareUrl(dropId, api) {
  const url = new URL(window.location.href);
  url.hash = api.encodeDropHash(dropId);
  return url.toString();
}

function renderImagesInViewer(viewer, images) {
  if (!viewer || !Array.isArray(images) || !images.length) return;
  const wrap = document.createElement("div");
  wrap.style.display = "grid";
  wrap.style.gap = "8px";
  wrap.style.marginTop = "10px";
  for (const imgData of images) {
    const src = typeof imgData === "string" ? imgData : imgData?.dataUrl;
    if (!src) continue;
    const el = document.createElement("img");
    el.src = src;
    el.alt = imgData?.name || "drop image";
    el.style.maxWidth = "100%";
    el.style.borderRadius = "8px";
    wrap.appendChild(el);
  }
  viewer.appendChild(wrap);
}

async function handleDoneClick(event) {
  if (event) event.preventDefault();

  const api = getHashApi();
  const input = findMessageInput();
  const btn = findDoneButton();
  const output = findResultContainer();

  const message = input ? String(input.value || "").trim() : "";
  let images = [];
  try {
    images = await collectImages();
  } catch (err) {
    setStatus(err.message || "مشكلة في قراءة الصور", true);
    return;
  }

  if (!message && !images.length) {
    setStatus("اكتب رسالة أو اختر صورة قبل الضغط على DONE", true);
    return;
  }

  const payload = {
    message,
    images,
    createdAt: new Date().toISOString(),
  };

  if (JSON.stringify(payload).length > MAX_PAYLOAD_CHARS) {
    setStatus("حجم الصور كبير جدًا على الـ Worker، قلل عددها أو حجمها", true);
    return;
  }

  const originalText = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "UPLOADING DROP...";
  }
  setStatus("جاري رفع الرسالة والصور...");

  try {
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
    const msg = err && err.message ? err.message : "فشل إنشاء الرابط";
    setStatus(`فشل الرفع: ${msg}`, true);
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
    const text =
      typeof data === "string"
        ? data
        : data?.message || JSON.stringify(data);

    if (viewer) {
      viewer.textContent = text;
      viewer.style.display = "";
      renderImagesInViewer(viewer, data?.images);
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
