import type { PortraitCutStyle } from '../types/family';

export function isWeChatBrowser(): boolean {
  return /MicroMessenger/i.test(navigator.userAgent);
}

export function isMobileDevice(): boolean {
  return /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent);
}

/**
 * Rotates a data URL clockwise by 90 degrees so elders can fix sideways photos in 1 tap.
 */
export function rotateImageDataUrl(dataUrl: string, degrees = 90): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const rad = (degrees * Math.PI) / 180;
      const swap = Math.abs(degrees) % 180 === 90;
      const w = swap ? img.naturalHeight : img.naturalWidth;
      const h = swap ? img.naturalWidth : img.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.translate(w / 2, h / 2);
      ctx.rotate(rad);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => reject(new Error('图片旋转失败'));
    img.src = dataUrl;
  });
}

/**
 * Compresses a high-res PNG data URL into a crisp JPEG suitable for posting back to the cloud wall.
 */
export function compressDataUrlToJpeg(dataUrl: string, maxSide = 1600, quality = 0.88): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('图片压缩失败'));
    img.src = dataUrl;
  });
}

/**
 * EXIF-safe client-side compression so 10MB+ iPhone/Android photos
 * upload fast over 4G and never OOM WeChat's embedded webview.
 */
export async function compressPhotoFile(
  file: File,
  maxSide = 1400,
  quality = 0.86
): Promise<string> {
  // Prefer createImageBitmap (respects EXIF orientation natively on modern iOS/Android)
  if ('createImageBitmap' in window) {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(bitmap, 0, 0, w, h);
      bitmap.close();
      return canvas.toDataURL('image/jpeg', quality);
    } catch {
      // Fall back to HTMLImageElement below
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('无法读取图片，请尝试更换相册中的 JPG/PNG 照片'));
    };
    img.src = url;
  });
}

export function loadImageCors(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`图片加载失败: ${src}`));
    img.src = src;
  });
}

/**
 * Zero-network-dependency portrait cutout & festive framing engine.
 * Works instantaneously (<40ms) on every iPhone, Android, iPad, and PC without 40MB overseas CDN models.
 */
export function buildStyledPortraitCanvas(
  img: HTMLImageElement,
  style: PortraitCutStyle,
  tolerance = 36,
  label = '',
  city = ''
): HTMLCanvasElement {
  const W = 420;
  const H = 500;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d')!;

  // Cover-crop source image centered slightly upward (head-friendly)
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const srcRatio = iw / ih;
  const dstRatio = W / H;
  let sx = 0,
    sy = 0,
    sw = iw,
    sh = ih;
  if (srcRatio > dstRatio) {
    sw = ih * dstRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / dstRatio;
    sy = Math.max(0, (ih - sh) * 0.28);
  }

  if (style === 'gold-medallion') {
    const cx = W / 2;
    const cy = H * 0.45;
    const r = 178;

    // Soft shadow
    ctx.save();
    ctx.shadowColor = 'rgba(35, 16, 12, 0.35)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.fillStyle = '#e6b85c';
    ctx.fill();
    ctx.restore();

    // Inner portrait clip
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, sx, sy, sw, sh, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    // Festive double gold ring
    ctx.strokeStyle = '#f5d27a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#a31c17';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 11, 0, Math.PI * 2);
    ctx.stroke();

    // Name ribbon at bottom
    if (label) {
      ctx.fillStyle = '#9f1d18';
      ctx.strokeStyle = '#f3cd74';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cx - 98, cy + r - 20, 196, 46, 23);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5dc';
      ctx.font = 'bold 22px -apple-system, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(city ? `${label} · ${city}` : label, cx, cy + r + 10);
    }
    return out;
  }

  if (style === 'polaroid-card') {
    ctx.save();
    ctx.shadowColor = 'rgba(30, 16, 10, 0.32)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.roundRect(24, 18, W - 48, H - 36, 12);
    ctx.fill();
    ctx.restore();

    ctx.drawImage(img, sx, sy, sw, sh, 44, 38, W - 88, H - 144);
    ctx.strokeStyle = 'rgba(35, 26, 22, 0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 38, W - 88, H - 144);

    ctx.fillStyle = '#2b1e19';
    ctx.font = 'bold 24px -apple-system, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label || '家人', W / 2, H - 68);
    if (city) {
      ctx.fillStyle = '#a32820';
      ctx.font = '600 17px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(`📍 ${city}`, W / 2, H - 38);
    }
    return out;
  }

  if (style === 'soft-halo') {
    const tmp = document.createElement('canvas');
    tmp.width = W;
    tmp.height = H;
    const tCtx = tmp.getContext('2d')!;
    tCtx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
    tCtx.globalCompositeOperation = 'destination-in';

    const grad = tCtx.createRadialGradient(W / 2, H * 0.44, 70, W / 2, H * 0.48, W * 0.48);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.68, 'rgba(0,0,0,0.96)');
    grad.addColorStop(0.88, 'rgba(0,0,0,0.4)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    tCtx.fillStyle = grad;
    tCtx.fillRect(0, 0, W, H);

    ctx.drawImage(tmp, 0, 0);
    return out;
  }

  // 'smart-cutout': Edge-connected border flood-fill + feathered alpha matte
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  const imgData = ctx.getImageData(0, 0, W, H);
  const d = imgData.data;

  // Sample border reference colors (top-left, top-right, top-mid, left-mid, right-mid)
  const samples = [
    [4, 4],
    [W - 5, 4],
    [Math.floor(W / 2), 4],
    [4, Math.floor(H * 0.3)],
    [W - 5, Math.floor(H * 0.3)],
  ].map(([x, y]) => {
    const idx = (y * W + x) * 4;
    return [d[idx], d[idx + 1], d[idx + 2]];
  });

  const tol = Math.max(12, Math.min(85, tolerance));
  const visited = new Uint8Array(W * H);
  const bgMask = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  function colorDist(idx: number, ref: number[]) {
    const dr = d[idx] - ref[0];
    const dg = d[idx + 1] - ref[1];
    const db = d[idx + 2] - ref[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
  }

  function isProtectedCore(p: number) {
    const x = p % W;
    const y = (p - x) / W;
    const dx = (x - W * 0.5) / (W * 0.16);
    const dy = (y - H * 0.36) / (H * 0.15);
    return dx * dx + dy * dy < 1;
  }

  function isBgLike(p: number) {
    if (isProtectedCore(p)) return false;
    const idx = p * 4;
    for (let s = 0; s < samples.length; s++) {
      if (colorDist(idx, samples[s]) <= tol * 0.95) return true;
    }
    return false;
  }

  // Seed flood fill from outer edges (top, left, right)
  for (let x = 0; x < W; x++) {
    const pTop = x;
    if (isBgLike(pTop)) {
      visited[pTop] = 1;
      queue[tail++] = pTop;
    }
  }
  for (let y = 0; y < H; y++) {
    for (const x of [0, W - 1]) {
      const p = y * W + x;
      if (!visited[p] && isBgLike(p)) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    }
  }

  while (head < tail) {
    const p = queue[head++];
    bgMask[p] = 1;
    const x = p % W;
    const y = (p - x) / W;
    const neighbors = [];
    if (x > 0) neighbors.push(p - 1);
    if (x < W - 1) neighbors.push(p + 1);
    if (y > 0) neighbors.push(p - W);
    if (y < H - 1) neighbors.push(p + W);

    for (let i = 0; i < neighbors.length; i++) {
      const np = neighbors[i];
      if (!visited[np]) {
        visited[np] = 1;
        if (isBgLike(np)) queue[tail++] = np;
      }
    }
  }

  // Apply alpha + soft shoulder feathering at bottom edge so people sit naturally in scene
  for (let y = 0; y < H; y++) {
    const bottomFade = y > H - 55 ? Math.max(0, (H - y) / 55) : 1;
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      if (bgMask[p]) {
        d[p * 4 + 3] = 0;
      } else {
        // Check 1-2px edge for soft anti-aliasing
        let bgNeighbors = 0;
        if (x > 1 && bgMask[p - 2]) bgNeighbors++;
        if (x < W - 2 && bgMask[p + 2]) bgNeighbors++;
        if (y > 1 && bgMask[p - W * 2]) bgNeighbors++;
        if (y < H - 2 && bgMask[p + W * 2]) bgNeighbors++;
        const edgeAlpha = bgNeighbors > 0 ? Math.max(0.35, 1 - bgNeighbors * 0.22) : 1;
        d[p * 4 + 3] = Math.round(d[p * 4 + 3] * edgeAlpha * bottomFade);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}
