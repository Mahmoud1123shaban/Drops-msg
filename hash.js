(() => {
  const API_BASE = "https://drops-msg.mahmoud1123shapan.workers.dev";

  function cleanBase(url) {
    return String(url || "").trim().replace(/\/+$/, "");
  }

  function encodeDropHash(dropId) {
    return `#d=${encodeURIComponent(String(dropId || "").trim())}`;
  }

  function decodeDropHash(hash = window.location.hash) {
    if (!hash) return null;
    const clean = hash.startsWith("#") ? hash.slice(1) : hash;
    if (!clean.startsWith("d=")) return null;
    const id = decodeURIComponent(clean.slice(2)).trim();
    return id || null;
  }

  async function createRemoteDrop(payload) {
    const base = cleanBase(API_BASE);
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
    if (!data || !data.id) {
      throw new Error("Invalid response from server");
    }
    return data.id;
  }

  async function fetchRemoteDrop(dropId) {
    const base = cleanBase(API_BASE);
    const res = await fetch(`${base}/drops/${encodeURIComponent(dropId)}`);
    if (!res.ok) {
      throw new Error(`Fetch failed (${res.status})`);
    }
    return res.json();
  }

  window.API_BASE = API_BASE;
  window.WORKER_API_BASE = API_BASE;
  window.DROPS_API_BASE = API_BASE;

  window.encodeDropHash = encodeDropHash;
  window.decodeDropHash = decodeDropHash;
  window.createRemoteDrop = createRemoteDrop;
  window.fetchRemoteDrop = fetchRemoteDrop;
  window.uploadDrop = createRemoteDrop;
  window.getDrop = fetchRemoteDrop;

  window.DropHash = {
    API_BASE,
    encodeDropHash,
    decodeDropHash,
    createRemoteDrop,
    fetchRemoteDrop,
    uploadDrop: createRemoteDrop,
    getDrop: fetchRemoteDrop,
  };
})();
