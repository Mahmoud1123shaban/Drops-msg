(() => {
  const MAX_SNAPS = 6;
  const snaps = [];
  let viewImages = [];
  let viewIdx = 0;

  const $ = (id) => document.getElementById(id);

  function showToast(message) {
    const toast = $('toast');
    const toastText = $('toastText');
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.remove('opacity-0', 'translate-y-3', 'pointer-events-none');
    toast.classList.add('opacity-100', 'translate-y-0');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-3', 'pointer-events-none');
      toast.classList.remove('opacity-100', 'translate-y-0');
    }, 2400);
  }

  function updateCharCount() {
    const ta = $('msgTextarea');
    const counter = $('msgCharCount');
    if (ta && counter) {
      counter.textContent = `${ta.value.length} / 600`;
    }
  }

  function updateSizeWarning() {
    const warn = $('sizeWarning');
    if (!warn) return;
    const approxBytes = JSON.stringify({
      to: $('toInput')?.value || '',
      from: $('fromInput')?.value || '',
      message: $('msgTextarea')?.value || '',
      spotify: $('spotifyInput')?.value || '',
      images: snaps,
    }).length;
    warn.classList.toggle('hidden', approxBytes < 900000);
  }

  function renderSnapStrip() {
    const wrapper = $('snapStripWrapper');
    const strip = $('snapStrip');
    const label = $('snapCountLabel');
    const previewBtn = $('toggleLivePreviewBtn');
    if (!wrapper || !strip || !label) return;

    label.textContent = `${snaps.length} ADDED`;
    if (previewBtn) {
      previewBtn.classList.toggle('hidden', snaps.length === 0);
    }

    if (!snaps.length) {
      wrapper.classList.add('hidden');
      strip.innerHTML = '';
      $('liveStackBox')?.classList.add('hidden');
      return;
    }

    wrapper.classList.remove('hidden');
    strip.innerHTML = '';

    snaps.forEach((src, i) => {
      const item = document.createElement('div');
      item.className = 'relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border border-white/15 snap-start';
      item.innerHTML = `
        <img src="${src}" alt="Snap ${i + 1}" class="w-full h-full object-cover" />
        <button
          type="button"
          aria-label="Remove snap ${i + 1}"
          class="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/75 text-white text-xs flex items-center justify-center"
        >×</button>
      `;
      item.querySelector('button').addEventListener('click', (e) => {
        e.stopPropagation();
        snaps.splice(i, 1);
        renderSnapStrip();
        renderCreateStackPreview();
        updateSizeWarning();
      });
      strip.appendChild(item);
    });
  }

  function renderCreateStackPreview() {
    const box = $('liveStackBox');
    const stage = $('createStackStage');
    if (!box || !stage || box.classList.contains('hidden')) return;
    if (!window.DropStack || !snaps.length) {
      stage.innerHTML = '';
      return;
    }
    let idx = 0;
    const draw = () => {
      window.DropStack.renderStack(stage, snaps, idx, () => {
        idx = (idx + 1) % snaps.length;
        draw();
      });
    };
    draw();
  }

  async function addFiles(fileList) {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;

    const available = Math.max(0, MAX_SNAPS - snaps.length);
    if (!available) {
      showToast(`MAX ${MAX_SNAPS} SNAPS`);
      return;
    }

    showToast('COMPRESSING SNAPS...');
    for (const file of files.slice(0, available)) {
      try {
        const compressed = window.DropMedia
          ? await window.DropMedia.compressImage(file, 600, 0.65)
          : await readFileAsDataUrl(file);
        snaps.push(compressed);
      } catch (_) {
        showToast('FAILED TO READ IMAGE');
      }
    }

    renderSnapStrip();
    renderCreateStackPreview();
    updateSizeWarning();
    showToast(`${snaps.length} SNAP(S) READY`);
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  }

  function updateSpotifyPreview() {
    const input = $('spotifyInput');
    const clearBtn = $('clearSpotifyBtn');
    const preview = $('createSpotifyPreview');
    if (!input || !preview) return;

    const raw = input.value.trim();
    if (clearBtn) clearBtn.classList.toggle('hidden', !raw);

    const trackId = window.DropSpotify ? window.DropSpotify.extractSpotifyId(raw) : '';
    if (!trackId) {
      preview.classList.add('hidden');
      preview.innerHTML = '';
      return;
    }

    preview.innerHTML = window.DropSpotify.spotifyIframeHTML(trackId);
    preview.classList.remove('hidden');
  }

  function openShareModal(url) {
    const modal = $('shareModal');
    const input = $('shareLinkInput');
    if (!modal || !input) return;
    input.value = url;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeShareModal() {
    const modal = $('shareModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  async function handleDone() {
    const btn = $('doneBtn');
    const to = ($('toInput')?.value || '').trim();
    const from = ($('fromInput')?.value || '').trim();
    const message = ($('msgTextarea')?.value || '').trim();
    const spotifyRaw = ($('spotifyInput')?.value || '').trim();
    const spotifyId = window.DropSpotify ? window.DropSpotify.extractSpotifyId(spotifyRaw) : '';

    if (!message && !snaps.length && !spotifyId) {
      showToast('WRITE A NOTE OR ADD A SNAP');
      return;
    }

    if (typeof window.createRemoteDrop !== 'function') {
      showToast('HASH API MISSING');
      return;
    }

    const originalHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>UPLOADING DROP...</span>';
    }

    try {
      const payload = {
        to,
        from,
        message,
        images: snaps,
        spotifyId,
        createdAt: Date.now(),
      };

      const dropId = await window.createRemoteDrop(payload);
      const hash = typeof window.encodeDropHash === 'function'
        ? window.encodeDropHash(dropId)
        : `#d=${encodeURIComponent(dropId)}`;

      const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(shareUrl).catch(() => {});
      }
      openShareModal(shareUrl);
      showToast('DROP READY!');
    } catch (err) {
      const msg = err?.message || 'UPLOAD FAILED';
      showToast(msg.slice(0, 60));
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = originalHtml;
      }
    }
  }

  function renderViewProgress() {
    const bars = $('viewProgressBars');
    const counter = $('viewCounterPill');
    if (!bars || !counter || !viewImages.length) return;

    counter.textContent = `${String(viewIdx + 1).padStart(2, '0')} / ${String(viewImages.length).padStart(2, '0')}`;
    bars.innerHTML = viewImages
      .map((_, i) => {
        const active = i === viewIdx ? 'bg-limeaccent' : i < viewIdx ? 'bg-white/60' : 'bg-white/15';
        return `<div class="h-1 flex-1 rounded-full ${active} transition-colors"></div>`;
      })
      .join('');
  }

  function renderViewStack() {
    const stage = $('viewStackStage');
    if (!stage || !window.DropStack || !viewImages.length) return;
    renderViewProgress();
    window.DropStack.renderStack(stage, viewImages, viewIdx, () => {
      viewIdx = (viewIdx + 1) % viewImages.length;
      renderViewStack();
    });
  }

  async function initMode() {
    const dropId = typeof window.decodeDropHash === 'function'
      ? window.decodeDropHash(window.location.hash)
      : null;

    const createMode = $('createMode');
    const viewMode = $('viewMode');
    const headerRight = $('headerRight');

    if (!dropId) {
      createMode?.classList.remove('hidden');
      viewMode?.classList.add('hidden');
      viewMode?.classList.remove('flex');
      if (headerRight) headerRight.innerHTML = '';
      return;
    }

    createMode?.classList.add('hidden');
    viewMode?.classList.remove('hidden');
    viewMode?.classList.add('flex');

    if (headerRight) {
      headerRight.innerHTML = `
        <a href="${window.location.pathname}" class="font-mono text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-full bg-white/[0.07] border border-white/10 text-zinc-200 hover:bg-white/15">
          NEW DROP
        </a>
      `;
    }

    $('viewMessageText').textContent = 'Loading drop...';

    try {
      const data = await window.fetchRemoteDrop(dropId);
      const meta = $('viewMeta');
      if (meta) {
        const chips = [];
        if (data?.to) chips.push(`<span class="font-mono text-[10px] uppercase px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-zinc-300">TO: ${escapeHtml(data.to)}</span>`);
        if (data?.from) chips.push(`<span class="font-mono text-[10px] uppercase px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-zinc-300">FROM: ${escapeHtml(data.from)}</span>`);
        meta.innerHTML = chips.join('');
      }

      const msgBox = $('viewMessageBox');
      const msgText = $('viewMessageText');
      if (data?.message) {
        msgText.textContent = data.message;
        msgBox?.classList.remove('hidden');
      } else {
        msgBox?.classList.add('hidden');
      }

      viewImages = Array.isArray(data?.images) ? data.images : [];
      viewIdx = 0;
      const stackSec = $('viewStackSection');
      if (viewImages.length) {
        stackSec?.classList.remove('hidden');
        stackSec?.classList.add('flex');
        renderViewStack();
      } else {
        stackSec?.classList.add('hidden');
        stackSec?.classList.remove('flex');
      }

      const spSec = $('viewSpotifySection');
      const spBox = $('viewSpotifyContainer');
      if (data?.spotifyId && window.DropSpotify && spBox) {
        spBox.innerHTML = window.DropSpotify.spotifyIframeHTML(data.spotifyId);
        spSec?.classList.remove('hidden');
      } else {
        spSec?.classList.add('hidden');
      }
    } catch (_) {
      $('viewMessageText').textContent = 'Drop not found or expired.';
    }
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[m]));
  }

  function bindEvents() {
    $('msgTextarea')?.addEventListener('input', () => {
      updateCharCount();
      updateSizeWarning();
    });

    const fileInput = $('snapFileInput');
    fileInput?.addEventListener('change', (e) => {
      addFiles(e.target.files);
      e.target.value = '';
    });

    const dropzone = $('dropzone');
    if (dropzone) {
      ['dragenter', 'dragover'].forEach((ev) => {
        dropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          dropzone.classList.add('drag-over');
        });
      });
      ['dragleave', 'drop'].forEach((ev) => {
        dropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          dropzone.classList.remove('drag-over');
        });
      });
      dropzone.addEventListener('drop', (e) => {
        addFiles(e.dataTransfer?.files);
      });
    }

    $('toggleLivePreviewBtn')?.addEventListener('click', () => {
      const box = $('liveStackBox');
      if (!box) return;
      const isHidden = box.classList.contains('hidden');
      box.classList.toggle('hidden', !isHidden);
      box.classList.toggle('flex', isHidden);
      if (isHidden) renderCreateStackPreview();
    });

    $('spotifyInput')?.addEventListener('input', updateSpotifyPreview);
    $('clearSpotifyBtn')?.addEventListener('click', () => {
      const input = $('spotifyInput');
      if (input) input.value = '';
      updateSpotifyPreview();
    });

    document.querySelectorAll('.sample-vibe').forEach((btn) => {
      btn.addEventListener('click', () => {
        const track = btn.getAttribute('data-track');
        const input = $('spotifyInput');
        if (input && track) {
          input.value = `https://open.spotify.com/track/${track}`;
          updateSpotifyPreview();
        }
      });
    });

    $('doneBtn')?.addEventListener('click', handleDone);
    $('closeShareModalBtn')?.addEventListener('click', closeShareModal);

    $('copyLinkBtn')?.addEventListener('click', async () => {
      const val = $('shareLinkInput')?.value || '';
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        showToast('COPIED!');
      } catch (_) {
        $('shareLinkInput')?.select();
        showToast('SELECT & COPY');
      }
    });

    $('previewRecipientBtn')?.addEventListener('click', () => {
      const val = $('shareLinkInput')?.value || '';
      if (!val) return;
      const u = new URL(val);
      window.location.hash = u.hash;
      closeShareModal();
      initMode();
    });

    window.addEventListener('hashchange', initMode);
    updateCharCount();
    initMode();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindEvents);
  } else {
    bindEvents();
  }
})();
