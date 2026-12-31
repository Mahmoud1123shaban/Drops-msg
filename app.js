// ==================== STATE ====================
let draftSnaps = [];
let draftTrackId = '';
let generatedHash = '';

let viewData = null;
let viewIndex = 0;
let createPreviewIndex = 0;
let isSubmittingDrop = false;

// ==================== DOM ====================
const headerRight = document.getElementById('headerRight');
const createMode = document.getElementById('createMode');
const viewMode = document.getElementById('viewMode');

const toInput = document.getElementById('toInput');
const fromInput = document.getElementById('fromInput');
const msgTextarea = document.getElementById('msgTextarea');
const msgCharCount = document.getElementById('msgCharCount');

const dropzone = document.getElementById('dropzone');
const snapFileInput = document.getElementById('snapFileInput');
const snapCountLabel = document.getElementById('snapCountLabel');
const snapStripWrapper = document.getElementById('snapStripWrapper');
const snapStrip = document.getElementById('snapStrip');
const toggleLivePreviewBtn = document.getElementById('toggleLivePreviewBtn');
const liveStackBox = document.getElementById('liveStackBox');
const createStackStage = document.getElementById('createStackStage');

const spotifyInput = document.getElementById('spotifyInput');
const clearSpotifyBtn = document.getElementById('clearSpotifyBtn');
const createSpotifyPreview = document.getElementById('createSpotifyPreview');

const sizeWarning = document.getElementById('sizeWarning');
const doneBtn = document.getElementById('doneBtn');

const shareModal = document.getElementById('shareModal');
const closeShareModalBtn = document.getElementById('closeShareModalBtn');
const shareLinkInput = document.getElementById('shareLinkInput');
const copyLinkBtn = document.getElementById('copyLinkBtn');
const previewRecipientBtn = document.getElementById('previewRecipientBtn');

const viewMeta = document.getElementById('viewMeta');
const viewMessageBox = document.getElementById('viewMessageBox');
const viewMessageText = document.getElementById('viewMessageText');
const viewStackSection = document.getElementById('viewStackSection');
const viewProgressBars = document.getElementById('viewProgressBars');
const viewCounterPill = document.getElementById('viewCounterPill');
const viewStackStage = document.getElementById('viewStackStage');
const viewSpotifySection = document.getElementById('viewSpotifySection');
const viewSpotifyContainer = document.getElementById('viewSpotifyContainer');

const toast = document.getElementById('toast');
const toastText = document.getElementById('toastText');

// ==================== HELPERS ====================
let toastTimer = null;
function showToast(msg) {
  toastText.textContent = msg;
  toast.classList.remove('opacity-0', 'translate-y-3');
  toast.classList.add('opacity-100', 'translate-y-0');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('opacity-100', 'translate-y-0');
    toast.classList.add('opacity-0', 'translate-y-3');
  }, 2000);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getDraftPayload() {
  return {
    t: toInput.value.trim(),
    f: fromInput.value.trim(),
    m: msgTextarea.value.trim(),
    i: draftSnaps,
    s: draftTrackId,
  };
}

// ==================== CREATE MODE LOGIC ====================
function setCreateHeader() {
  headerRight.innerHTML = `
    <span class="font-mono text-[10px] tracking-[0.2em] uppercase px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-zinc-300">
      COMPOSE
    </span>
  `;
}

msgTextarea.addEventListener('input', () => {
  msgCharCount.textContent = `${msgTextarea.value.length} / 600`;
});

function checkPayloadSize() {
  const approxLen = JSON.stringify({
    t: toInput.value,
    f: fromInput.value,
    m: msgTextarea.value,
    i: draftSnaps,
    s: draftTrackId,
  }).length;
  sizeWarning.classList.toggle('hidden', approxLen < 120000);
}

function renderDraftSnaps() {
  snapCountLabel.textContent = `${draftSnaps.length} ADDED`;
  const hasSnaps = draftSnaps.length > 0;
  snapStripWrapper.classList.toggle('hidden', !hasSnaps);
  toggleLivePreviewBtn.classList.toggle('hidden', !hasSnaps);

  if (!hasSnaps) {
    liveStackBox.classList.add('hidden');
    liveStackBox.classList.remove('flex');
  }

  snapStrip.innerHTML = draftSnaps
    .map(
      (src, idx) => `
      <div class="relative shrink-0 snap-start w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl overflow-hidden border border-white/15 bg-zinc-900">
        <img src="${src}" alt="Snap ${idx + 1}" class="w-full h-full object-cover" />
        <button
          type="button"
          data-remove="${idx}"
          class="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/80 hover:bg-rose-500 text-white text-sm leading-none flex items-center justify-center transition-colors"
          title="Remove"
        >×</button>
      </div>
    `
    )
    .join('');

  snapStrip.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.remove);
      draftSnaps.splice(idx, 1);
      if (createPreviewIndex >= draftSnaps.length) createPreviewIndex = 0;
      renderDraftSnaps();
      checkPayloadSize();
    });
  });

  if (!liveStackBox.classList.contains('hidden') && draftSnaps.length) {
    window.DropStack.renderStack(createStackStage, draftSnaps, createPreviewIndex, () => {
      createPreviewIndex = (createPreviewIndex + 1) % draftSnaps.length;
      renderDraftSnaps();
    });
  }
}

toggleLivePreviewBtn.addEventListener('click', () => {
  const willShow = liveStackBox.classList.contains('hidden');
  liveStackBox.classList.toggle('hidden', !willShow);
  liveStackBox.classList.toggle('flex', willShow);
  toggleLivePreviewBtn.textContent = willShow ? 'HIDE STACK' : 'PREVIEW STACK';
  if (willShow && draftSnaps.length) {
    window.DropStack.renderStack(createStackStage, draftSnaps, createPreviewIndex, () => {
      createPreviewIndex = (createPreviewIndex + 1) % draftSnaps.length;
      renderDraftSnaps();
    });
  }
});

async function handleSnapFiles(files) {
  const imgs = Array.from(files).filter((f) => f.type.startsWith('image/'));
  if (!imgs.length) return;
  showToast('COMPRESSING...');
  for (const file of imgs) {
    try {
      const dataUrl = await window.DropMedia.compressImage(file, 600, 0.65);
      draftSnaps.push(dataUrl);
    } catch (err) {
      console.error('Image compression failed', err);
    }
  }
  renderDraftSnaps();
  checkPayloadSize();
  showToast(`ADDED ${imgs.length} SNAP${imgs.length > 1 ? 'S' : ''}`);
}

snapFileInput.addEventListener('change', (e) => {
  handleSnapFiles(e.target.files);
  snapFileInput.value = '';
});

['dragenter', 'dragover'].forEach((evt) => {
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });
});

['dragleave', 'drop'].forEach((evt) => {
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
  });
});

dropzone.addEventListener('drop', (e) => {
  if (e.dataTransfer && e.dataTransfer.files.length) {
    handleSnapFiles(e.dataTransfer.files);
  }
});

function updateSpotifyPreview(id) {
  draftTrackId = id;
  clearSpotifyBtn.classList.toggle('hidden', !id);
  if (id) {
    createSpotifyPreview.innerHTML = window.DropSpotify.spotifyIframeHTML(id);
    createSpotifyPreview.classList.remove('hidden');
  } else {
    createSpotifyPreview.innerHTML = '';
    createSpotifyPreview.classList.add('hidden');
  }
}

spotifyInput.addEventListener('input', () => {
  const id = window.DropSpotify.extractSpotifyId(spotifyInput.value);
  updateSpotifyPreview(id);
});

clearSpotifyBtn.addEventListener('click', () => {
  spotifyInput.value = '';
  updateSpotifyPreview('');
});

document.querySelectorAll('.sample-vibe').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.track;
    spotifyInput.value = `https://open.spotify.com/track/${id}`;
    updateSpotifyPreview(id);
    showToast('SOUNDTRACK SET');
  });
});

doneBtn.addEventListener('click', async () => {
  if (isSubmittingDrop) return;

  const payload = getDraftPayload();
  if (!payload.m && !payload.i.length && !payload.s) {
    showToast('ADD A MESSAGE, SNAP, OR SONG FIRST');
    return;
  }

  if (!window.DropHash.isWorkerConfigured()) {
    showToast('SET WORKER API_BASE FIRST');
    return;
  }

  isSubmittingDrop = true;
  doneBtn.disabled = true;
  doneBtn.classList.add('opacity-70', 'cursor-not-allowed');
  showToast('UPLOADING DROP...');

  try {
    const id = await window.DropHash.saveDrop(payload);
    generatedHash = `d=${id}`;
    const baseUrl = window.location.href.split('#')[0];
    shareLinkInput.value = `${baseUrl}#${generatedHash}`;
    shareModal.classList.remove('hidden');
    shareModal.classList.add('flex');
    showToast('DROP READY!');
  } catch (err) {
    console.error(err);
    showToast('COULD NOT GENERATE LINK');
  } finally {
    isSubmittingDrop = false;
    doneBtn.disabled = false;
    doneBtn.classList.remove('opacity-70', 'cursor-not-allowed');
  }
});

closeShareModalBtn.addEventListener('click', () => {
  shareModal.classList.add('hidden');
  shareModal.classList.remove('flex');
});

shareModal.addEventListener('click', (e) => {
  if (e.target === shareModal) {
    shareModal.classList.add('hidden');
    shareModal.classList.remove('flex');
  }
});

copyLinkBtn.addEventListener('click', () => {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(shareLinkInput.value).catch(() => {
      shareLinkInput.select();
      document.execCommand('copy');
    });
  } else {
    shareLinkInput.select();
    document.execCommand('copy');
    window.getSelection().removeAllRanges();
  }
  copyLinkBtn.textContent = 'COPIED!';
  showToast('LINK COPIED!');
  setTimeout(() => {
    copyLinkBtn.textContent = 'COPY LINK';
  }, 1800);
});

previewRecipientBtn.addEventListener('click', async () => {
  shareModal.classList.add('hidden');
  shareModal.classList.remove('flex');
  if (generatedHash) {
    window.location.hash = generatedHash;
  }
  enterViewMode(getDraftPayload());
});

// ==================== VIEW MODE LOGIC ====================
function enterViewMode(data) {
  viewData = data;
  viewIndex = 0;

  createMode.classList.add('hidden');
  viewMode.classList.remove('hidden');
  viewMode.classList.add('flex');

  headerRight.innerHTML = `
    <button
      id="newDropBtn"
      type="button"
      class="font-mono text-[10px] tracking-[0.16em] uppercase px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/15 active:scale-95 border border-white/10 text-zinc-300 hover:text-white transition-all"
    >
      + NEW DROP
    </button>
  `;

  document.getElementById('newDropBtn').addEventListener('click', () => {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    enterCreateMode();
  });

  const badges = [];
  if (data.t) {
    badges.push(`<span class="font-mono text-[10px] tracking-[0.18em] uppercase px-3 py-1 rounded-full bg-limeaccent/10 border border-limeaccent/30 text-limeaccent">FOR ${escapeHtml(data.t)}</span>`);
  }
  if (data.f) {
    badges.push(`<span class="font-mono text-[10px] tracking-[0.18em] uppercase px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-zinc-300">FROM ${escapeHtml(data.f)}</span>`);
  }
  viewMeta.innerHTML = badges.join('');

  if (data.m) {
    viewMessageBox.classList.remove('hidden');
    viewMessageText.textContent = data.m;
  } else {
    viewMessageBox.classList.add('hidden');
  }

  if (data.i && data.i.length) {
    viewStackSection.classList.remove('hidden');
    viewStackSection.classList.add('flex');
    renderViewStack();
  } else {
    viewStackSection.classList.add('hidden');
    viewStackSection.classList.remove('flex');
  }

  if (data.s) {
    viewSpotifySection.classList.remove('hidden');
    viewSpotifyContainer.innerHTML = window.DropSpotify.spotifyIframeHTML(data.s);
  } else {
    viewSpotifySection.classList.add('hidden');
    viewSpotifyContainer.innerHTML = '';
  }
}

function renderViewStack() {
  const imgs = viewData.i || [];
  if (!imgs.length) return;

  viewProgressBars.innerHTML = imgs
    .map((_, idx) => {
      const filled = idx <= viewIndex;
      return `
        <div class="h-[3px] flex-1 rounded-full overflow-hidden bg-white/15">
          <div class="h-full rounded-full transition-all duration-300 ${
            filled ? 'bg-limeaccent w-full' : 'w-0'
          }"></div>
        </div>
      `;
    })
    .join('');

  viewCounterPill.textContent = `${window.DropStack.pad2(viewIndex + 1)} / ${window.DropStack.pad2(imgs.length)}`;

  window.DropStack.renderStack(viewStackStage, imgs, viewIndex, () => {
    viewIndex = (viewIndex + 1) % imgs.length;
    renderViewStack();
  });
}

function enterCreateMode() {
  viewMode.classList.add('hidden');
  viewMode.classList.remove('flex');
  createMode.classList.remove('hidden');
  setCreateHeader();
}

async function initFromHash() {
  const dropId = window.DropHash.parseDropHash();
  if (!dropId) {
    enterCreateMode();
    return;
  }

  showToast('LOADING DROP...');
  try {
    const decoded = await window.DropHash.fetchDrop(dropId);
    enterViewMode(decoded);
  } catch (err) {
    console.error('Failed to load drop:', err);
    showToast('DROP EXPIRED OR INVALID');
    enterCreateMode();
  }
}

window.addEventListener('resize', () => {
  if (!viewMode.classList.contains('hidden') && viewData && viewData.i && viewData.i.length) {
    renderViewStack();
  } else if (!liveStackBox.classList.contains('hidden') && draftSnaps.length) {
    renderDraftSnaps();
  }
});

window.addEventListener('hashchange', initFromHash);
initFromHash();
