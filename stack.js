// Instagram DM-style square photo stack renderer
window.DropStack = (() => {
  let isFlipping = false;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function renderStack(stageEl, images, currentIdx, onFlip) {
    if (!images || !images.length) {
      stageEl.innerHTML = '';
      return;
    }

    const visibleCount = Math.min(images.length, 4);
    const isNarrow = window.innerWidth < 400;
    const deckStyles = isNarrow
      ? [
          { rotate: 0, scale: 1, tx: 0, ty: 0, opacity: 1, z: 40 },
          { rotate: 3, scale: 0.955, tx: 7, ty: 8, opacity: 0.85, z: 30 },
          { rotate: -3.4, scale: 0.91, tx: -7, ty: 15, opacity: 0.65, z: 20 },
          { rotate: 2, scale: 0.865, tx: 3, ty: 22, opacity: 0.4, z: 10 },
        ]
      : [
          { rotate: 0, scale: 1, tx: 0, ty: 0, opacity: 1, z: 40 },
          { rotate: 3.6, scale: 0.955, tx: 10, ty: 10, opacity: 0.85, z: 30 },
          { rotate: -4, scale: 0.91, tx: -10, ty: 18, opacity: 0.65, z: 20 },
          { rotate: 2.2, scale: 0.865, tx: 4, ty: 26, opacity: 0.4, z: 10 },
        ];

    stageEl.innerHTML = '';
    for (let offset = visibleCount - 1; offset >= 0; offset--) {
      const idx = (currentIdx + offset) % images.length;
      const st = deckStyles[offset];

      const card = document.createElement('div');
      card.className = 'snap-card';
      card.style.zIndex = st.z;
      card.style.opacity = st.opacity;
      card.style.transform = `translate3d(${st.tx}px, ${st.ty}px, 0) rotate(${st.rotate}deg) scale(${st.scale})`;

      card.innerHTML = `
        <img
          src="${images[idx]}"
          alt="Snap ${idx + 1}"
          draggable="false"
          class="w-full h-full object-cover pointer-events-none"
        />
        <div class="absolute top-3 left-3 sm:top-3.5 sm:left-3.5 pointer-events-none">
          <span class="font-mono text-[10px] tracking-widest px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white/90">
            ${pad2(idx + 1)}
          </span>
        </div>
      `;

      if (offset === 0 && images.length > 1) {
        card.addEventListener('click', () => {
          if (isFlipping) return;
          isFlipping = true;
          card.classList.add('tossing');
          setTimeout(() => {
            onFlip();
            isFlipping = false;
          }, 260);
        });
      }
      stageEl.appendChild(card);
    }
  }

  return { renderStack, pad2 };
})();
