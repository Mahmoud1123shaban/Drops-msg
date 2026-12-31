// Square snap compression via Canvas
window.DropMedia = (() => {
  function compressImage(file, maxDim = 600, quality = 0.65) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const w = img.width;
          const h = img.height;
          const size = Math.min(w, h);
          const sx = (w - size) / 2;
          const sy = (h - size) / 2;
          const target = Math.min(size, maxDim);
          canvas.width = target;
          canvas.height = target;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, sx, sy, size, size, 0, 0, target, target);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  return { compressImage };
})();
