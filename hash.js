export const API_BASE = "https://drops-msg.mahmoud1123shapan.workers.dev";

export function encodeDropHash(dropId) {
  return `#d=${encodeURIComponent(dropId)}`;
}

export function decodeDropHash(hash = window.location.hash) {
  if (!hash || !hash.startsWith("#d=")) return null;
  const id = decodeURIComponent(hash.slice(3)).trim();
  return id || null;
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
