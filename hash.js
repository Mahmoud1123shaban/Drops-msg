export const API_BASE = "https://drops-msg.mahmoud1123shapan.workers.dev";
export const WORKER_API_BASE = API_BASE;
export const DROPS_API_BASE = API_BASE;

export function encodeDropHash(dropId) {
  return `#d=${encodeURIComponent(dropId)}`;
}

export function decodeDropHash(hash = window.location.hash) {
  if (!hash) return null;
  const clean = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!clean.startsWith("d=")) return null;
  const id = decodeURIComponent(clean.slice(2)).trim();
  return id || null;
}

export function getDropIdFromHash(hash = window.location.hash) {
  return decodeDropHash(hash);
}

export async function createRemoteDrop(payload) {
  const res = await fetch(`${API_BASE}/drops`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Upload failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  if (!data || !data.id) {
    throw new Error("Invalid response from server");
  }
  return data.id;
}

export async function fetchRemoteDrop(dropId) {
  const res = await fetch(`${API_BASE}/drops/${encodeURIComponent(dropId)}`);
  if (!res.ok) {
    throw new Error(`Fetch failed (${res.status})`);
  }
  return res.json();
}

// توافق خلفي لو app.js بيستدعي من window من غير import
if (typeof window !== "undefined") {
  window.API_BASE = API_BASE;
  window.WORKER_API_BASE = WORKER_API_BASE;
  window.DROPS_API_BASE = DROPS_API_BASE;
  window.DropHash = {
    API_BASE,
    encodeDropHash,
    decodeDropHash,
    getDropIdFromHash,
    createRemoteDrop,
    fetchRemoteDrop,
    uploadDrop: createRemoteDrop,
    getDrop: fetchRemoteDrop,
  };
  window.encodeDropHash = encodeDropHash;
  window.decodeDropHash = decodeDropHash;
  window.getDropIdFromHash = getDropIdFromHash;
  window.createRemoteDrop = createRemoteDrop;
  window.fetchRemoteDrop = fetchRemoteDrop;
  window.uploadDrop = createRemoteDrop;
  window.getDrop = fetchRemoteDrop;
}
