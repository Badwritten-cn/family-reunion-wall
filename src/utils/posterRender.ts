import type {
  FamilyPhoto,
  PosterThemeId,
  SceneThemeId,
  StudioLayer,
  StudioSticker,
} from '../types/family';
import { buildStyledPortraitCanvas, loadImageCors } from './imageProcess';

function drawStudioSticker(
  ctx: CanvasRenderingContext2D,
  sticker: StudioSticker,
  W: number,
  H: number
) {
  const cx = sticker.x * W;
  const cy = sticker.y * H;
  const base = W * 0.095 * sticker.scale;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((sticker.rotation * Math.PI) / 180);
  ctx.shadowColor = 'rgba(25, 8, 5, 0.32)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;

  if (sticker.kind === 'red-scarf') {
    // Cozy knitted Chinese New Year red scarf with golden stripe & hanging tail
    ctx.fillStyle = '#D62822';
    ctx.strokeStyle = '#991410';
    ctx.lineWidth = Math.max(2, base * 0.025);
    // Hanging tail
    ctx.beginPath();
    ctx.roundRect(base * 0.16, base * 0.05, base * 0.34, base * 0.72, base * 0.08);
    ctx.fill();
    ctx.stroke();
    // Gold stripes on tail
    ctx.fillStyle = '#F5CE78';
    ctx.fillRect(base * 0.17, base * 0.56, base * 0.32, base * 0.06);
    // Fringe tassels
    ctx.strokeStyle = '#F5CE78';
    ctx.lineWidth = Math.max(2, base * 0.025);
    for (let i = 0; i < 5; i++) {
      const fx = base * 0.2 + i * base * 0.065;
      ctx.beginPath();
      ctx.moveTo(fx, base * 0.77);
      ctx.lineTo(fx, base * 0.92);
      ctx.stroke();
    }
    // Neck wrap collar
    ctx.fillStyle = '#E03128';
    ctx.strokeStyle = '#8F130F';
    ctx.beginPath();
    ctx.roundRect(-base * 0.62, -base * 0.22, base * 1.24, base * 0.38, base * 0.16);
    ctx.fill();
    ctx.stroke();
    // Gold decorative knit accent
    ctx.strokeStyle = 'rgba(245, 206, 120, 0.85)';
    ctx.setLineDash([base * 0.07, base * 0.05]);
    ctx.beginPath();
    ctx.moveTo(-base * 0.5, -base * 0.03);
    ctx.lineTo(base * 0.5, -base * 0.03);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (sticker.kind === 'gold-fu') {
    // Classic diamond red-and-gold inverted/upright 福 plaque
    const r = base * 0.56;
    ctx.save();
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#C9201A';
    ctx.strokeStyle = '#F4CE74';
    ctx.lineWidth = Math.max(3, base * 0.04);
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    ctx.fillStyle = '#FDE7B2';
    ctx.font = `900 ${Math.round(base * 0.72)}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('福', 0, base * 0.04);
  } else if (sticker.kind === 'lantern') {
    const rx = base * 0.52;
    const ry = base * 0.42;
    ctx.fillStyle = '#DE2A20';
    ctx.strokeStyle = '#F4CE74';
    ctx.lineWidth = Math.max(3, base * 0.035);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F4CE74';
    ctx.fillRect(-rx * 0.42, -ry - base * 0.08, rx * 0.84, base * 0.12);
    ctx.fillRect(-rx * 0.42, ry - base * 0.04, rx * 0.84, base * 0.12);
    ctx.strokeStyle = '#F4CE74';
    ctx.beginPath();
    ctx.moveTo(0, ry + base * 0.08);
    ctx.lineTo(0, ry + base * 0.45);
    ctx.stroke();
  } else {
    // High-res festive emoji emblem stickers (firecracker / sparkle / cheers)
    const char =
      sticker.kind === 'firecracker' ? '🧨' : sticker.kind === 'sparkle' ? '🎆' : '🥂';
    ctx.font = `${Math.round(base * 1.05)}px -apple-system, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, 0, 0);
  }

  ctx.restore();
}

export function drawFestiveBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  theme: SceneThemeId
) {
  ctx.clearRect(0, 0, W, H);

  if (theme === 'courtyard') {
    // Warm crimson evening sky + golden courtyard eaves
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#5A1111');
    bg.addColorStop(0.55, '#991E1A');
    bg.addColorStop(0.82, '#6A1612');
    bg.addColorStop(1, '#3D130F');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Warm central lantern glow
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.48, 40, W * 0.5, H * 0.48, W * 0.55);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.32)');
    glow.addColorStop(0.6, 'rgba(255, 160, 80, 0.08)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Wooden warm floor stage
    const floor = ctx.createLinearGradient(0, H * 0.74, 0, H);
    floor.addColorStop(0, '#5A271B');
    floor.addColorStop(1, '#2D110B');
    ctx.fillStyle = floor;
    ctx.fillRect(0, H * 0.74, W, H * 0.26);

    // Decorative roof beam & lanterns
    ctx.fillStyle = '#3B0F0C';
    ctx.fillRect(0, 0, W, H * 0.05);
    ctx.fillStyle = '#E5B95C';
    ctx.fillRect(0, H * 0.05, W, 5);

    const lanternXs = [W * 0.1, W * 0.24, W * 0.76, W * 0.9];
    lanternXs.forEach((lx, idx) => {
      const ly = H * (idx === 0 || idx === 3 ? 0.15 : 0.125);
      const lr = idx === 0 || idx === 3 ? W * 0.034 : W * 0.026;
      // String
      ctx.strokeStyle = '#F2CE7A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lx, H * 0.05);
      ctx.lineTo(lx, ly - lr);
      ctx.stroke();

      // Halo
      const lg = ctx.createRadialGradient(lx, ly, lr * 0.2, lx, ly, lr * 2.4);
      lg.addColorStop(0, 'rgba(255, 224, 130, 0.55)');
      lg.addColorStop(1, 'rgba(255, 224, 130, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, lr * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Lantern body
      ctx.fillStyle = '#DC2F24';
      ctx.strokeStyle = '#F2CE7A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(lx, ly, lr * 1.15, lr * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Gold caps & tassel
      ctx.fillStyle = '#F2CE7A';
      ctx.fillRect(lx - lr * 0.45, ly - lr * 0.98, lr * 0.9, 10);
      ctx.fillRect(lx - lr * 0.45, ly + lr * 0.86, lr * 0.9, 10);
      ctx.strokeStyle = '#F2CE7A';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(lx, ly + lr * 0.96);
      ctx.lineTo(lx, ly + lr * 1.75);
      ctx.stroke();
    });

    // Subtle golden bokeh dots
    for (let i = 0; i < 36; i++) {
      const bx = ((i * 197) % 100) / 100 * W;
      const by = ((i * 131) % 72) / 100 * H + H * 0.1;
      const br = 4 + (i % 5) * 4;
      ctx.fillStyle = `rgba(255, 223, 145, ${0.08 + (i % 4) * 0.05})`;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'studio-red') {
    // Classic Chinese lacquer red studio portrait backdrop
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 60, W * 0.5, H * 0.5, W * 0.72);
    bg.addColorStop(0, '#C72C24');
    bg.addColorStop(0.55, '#9B1A15');
    bg.addColorStop(1, '#580D0B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Ornate double gold studio frame
    ctx.strokeStyle = 'rgba(243, 205, 116, 0.75)';
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.strokeStyle = 'rgba(243, 205, 116, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(52, 52, W - 104, H - 104);

    // Large subtle watermark 福 emblem in center background
    ctx.save();
    ctx.translate(W / 2, H * 0.4);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = 'rgba(243, 205, 116, 0.16)';
    ctx.lineWidth = 8;
    ctx.strokeRect(-180, -180, 360, 360);
    ctx.restore();
    ctx.fillStyle = 'rgba(243, 205, 116, 0.12)';
    ctx.font = `900 ${Math.round(W * 0.12)}px serif`;
    ctx.textAlign = 'center';
    ctx.fillText('福', W / 2, H * 0.45);
  } else {
    // Fireworks New Year Eve night terrace
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#131833');
    sky.addColorStop(0.55, '#331A38');
    sky.addColorStop(0.85, '#662028');
    sky.addColorStop(1, '#260E14');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Fireworks bursts
    const bursts = [
      [W * 0.18, H * 0.24, '#FFD166', 110],
      [W * 0.82, H * 0.22, '#FF7A6B', 125],
      [W * 0.5, H * 0.16, '#FCE59A', 90],
    ] as const;
    bursts.forEach(([fx, fy, color, rad]) => {
      for (let k = 0; k < 24; k++) {
        const ang = (k / 24) * Math.PI * 2;
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx + Math.cos(ang) * (rad * 0.22), fy + Math.sin(ang) * (rad * 0.22));
        ctx.lineTo(fx + Math.cos(ang) * rad, fy + Math.sin(ang) * rad);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });

    // Warm terrace floor glow
    ctx.fillStyle = 'rgba(255, 198, 120, 0.14)';
    ctx.fillRect(0, H * 0.76, W, 6);
    ctx.fillStyle = '#2B1418';
    ctx.fillRect(0, H * 0.76 + 6, W, H * 0.24);
  }
}

export async function renderGroupPortraitCanvas(options: {
  photos: FamilyPhoto[];
  layers: StudioLayer[];
  stickers?: StudioSticker[];
  scene: SceneThemeId;
  familyTitle: string;
  subtitle: string;
  distanceNote?: string;
  width?: number;
  height?: number;
}): Promise<HTMLCanvasElement> {
  const W = options.width || 2400;
  const H = options.height || 1600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  drawFestiveBackdrop(ctx, W, H, options.scene);

  // Header festive title
  ctx.fillStyle = '#FDE7B2';
  ctx.textAlign = 'center';
  ctx.font = `900 ${Math.round(W * 0.035)}px -apple-system, "PingFang SC", serif`;
  ctx.fillText(options.familyTitle, W / 2, H * 0.13);

  ctx.fillStyle = 'rgba(253, 231, 178, 0.88)';
  ctx.font = `600 ${Math.round(W * 0.015)}px -apple-system, "PingFang SC", sans-serif`;
  ctx.fillText(options.subtitle, W / 2, H * 0.175);

  const photoMap = new Map(options.photos.map((p) => [p.id, p]));
  const visibleLayers = [...options.layers]
    .filter((l) => l.visible && photoMap.has(l.photoId))
    .sort((a, b) => a.zIndex - b.zIndex);

  for (const layer of visibleLayers) {
    const photo = photoMap.get(layer.photoId)!;
    try {
      const img = await loadImageCors(photo.imageUrl);
      const styled = buildStyledPortraitCanvas(
        img,
        layer.style,
        layer.tolerance,
        photo.memberName,
        photo.city
      );
      const drawW = W * 0.24 * layer.scale;
      const drawH = (styled.height / styled.width) * drawW;
      const cx = layer.x * W;
      const cy = layer.y * H;

      // Grounding shadow
      ctx.save();
      ctx.fillStyle = 'rgba(24, 8, 6, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + drawH * 0.44, drawW * 0.34, drawH * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.drawImage(styled, cx - drawW / 2, cy - drawH / 2, drawW, drawH);

      // Name pill below cutout/soft-halo portraits
      if (layer.style === 'smart-cutout' || layer.style === 'soft-halo') {
        const tag = `${photo.memberName} · ${photo.city}`;
        ctx.font = `700 ${Math.round(W * 0.014)}px -apple-system, "PingFang SC", sans-serif`;
        const tw = ctx.measureText(tag).width + 40;
        const th = Math.round(W * 0.026);
        const ty = cy + drawH * 0.44;
        ctx.fillStyle = 'rgba(42, 12, 10, 0.78)';
        ctx.strokeStyle = 'rgba(243, 205, 116, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(cx - tw / 2, ty - th / 2, tw, th, th / 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFF5DC';
        ctx.textAlign = 'center';
        ctx.fillText(tag, cx, ty + th * 0.22);
      }
    } catch {
      // Skip broken image gracefully
    }
  }

  // Render draggable festive stickers on top
  for (const sticker of options.stickers || []) {
    drawStudioSticker(ctx, sticker, W, H);
  }

  // Bottom warm union ribbon with all cities & distance milestone
  const cities = Array.from(
    new Set(visibleLayers.map((l) => photoMap.get(l.photoId)?.city).filter(Boolean))
  );
  const distPart = options.distanceNote ? `  |  ${options.distanceNote}` : '';
  const footerText =
    cities.length > 0
      ? `📍 ${cities.join(' · ')}${distPart}  |  跨越山海，此刻同框`
      : `跨越山海，此刻同框 · ${new Date().getFullYear()}`;

  ctx.fillStyle = 'rgba(24, 7, 6, 0.62)';
  ctx.fillRect(0, H - Math.round(H * 0.075), W, Math.round(H * 0.075));
  ctx.fillStyle = '#FDE7B2';
  ctx.font = `700 ${Math.round(W * 0.0155)}px -apple-system, "PingFang SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(footerText, W / 2, H - Math.round(H * 0.028));

  return canvas;
}

export async function renderReunionPosterCanvas(options: {
  photos: FamilyPhoto[];
  theme: PosterThemeId;
  familyTitle: string;
  subtitle: string;
}): Promise<HTMLCanvasElement> {
  const W = 1800;
  const H = 2400;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const isRed = options.theme === 'magazine-red';

  // Background
  if (isRed) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#A51D17');
    bg.addColorStop(1, '#68100D');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#E8BE67';
    ctx.lineWidth = 8;
    ctx.strokeRect(46, 46, W - 92, H - 92);
  } else {
    ctx.fillStyle = '#FAF2E6';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#C9963B';
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, W - 84, H - 84);
  }

  // Masthead
  ctx.textAlign = 'center';
  ctx.fillStyle = isRed ? '#F5CE78' : '#B8251E';
  ctx.font = '800 34px ui-monospace, monospace';
  ctx.fillText('SPRING FESTIVAL FAMILY EDITION · 新春特刊', W / 2, 138);

  ctx.fillStyle = isRed ? '#FFF7E8' : '#231A16';
  ctx.font = '900 84px -apple-system, "PingFang SC", serif';
  ctx.fillText(options.familyTitle, W / 2, 240);

  ctx.fillStyle = isRed ? 'rgba(255,242,216,0.85)' : '#6C5447';
  ctx.font = '600 34px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText(options.subtitle, W / 2, 304);

  // Decorative divider
  ctx.strokeStyle = isRed ? 'rgba(245, 206, 120, 0.5)' : 'rgba(184, 37, 30, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(140, 350);
  ctx.lineTo(W - 140, 350);
  ctx.stroke();

  const displayPhotos = options.photos.slice(0, 9);
  const count = displayPhotos.length;
  const cols = count <= 2 ? count : count <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(count / cols));

  const areaX = 110;
  const areaY = 400;
  const areaW = W - 220;
  const areaH = 1760;
  const gap = 46;
  const cardW = (areaW - gap * (cols - 1)) / cols;
  const cardH = Math.min(820, (areaH - gap * (rows - 1)) / rows);

  for (let i = 0; i < displayPhotos.length; i++) {
    const p = displayPhotos[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = areaX + col * (cardW + gap);
    const y = areaY + row * (cardH + gap);

    ctx.save();
    if (!isRed) {
      const tilt = ((i % 3) - 1) * 0.025;
      ctx.translate(x + cardW / 2, y + cardH / 2);
      ctx.rotate(tilt);
      ctx.translate(-(x + cardW / 2), -(y + cardH / 2));
    }

    // Polaroid card body
    ctx.shadowColor = 'rgba(20, 8, 5, 0.25)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 16);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    const pad = 22;
    const imgH = cardH - 165;
    try {
      const img = await loadImageCors(p.imageUrl);
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const dstW = cardW - pad * 2;
      const srcR = iw / ih;
      const dstR = dstW / imgH;
      let sx = 0,
        sy = 0,
        sw = iw,
        sh = ih;
      if (srcR > dstR) {
        sw = ih * dstR;
        sx = (iw - sw) / 2;
      } else {
        sh = iw / dstR;
        sy = Math.max(0, (ih - sh) * 0.25);
      }
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + pad, y + pad, dstW, imgH, 10);
      ctx.clip();
      ctx.drawImage(img, sx, sy, sw, sh, x + pad, y + pad, dstW, imgH);
      ctx.restore();
    } catch {
      ctx.fillStyle = '#E8DDD0';
      ctx.fillRect(x + pad, y + pad, cardW - pad * 2, imgH);
    }

    // Text captions
    ctx.textAlign = 'left';
    ctx.fillStyle = '#231A16';
    ctx.font = '900 34px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(p.memberName, x + pad + 4, y + pad + imgH + 52);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#B8251E';
    ctx.font = '700 26px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(`📍 ${p.city}`, x + cardW - pad - 4, y + pad + imgH + 50);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#6B5549';
    ctx.font = '500 24px -apple-system, "PingFang SC", sans-serif';
    const bText = p.blessing.length > 22 ? p.blessing.slice(0, 22) + '…' : p.blessing;
    ctx.fillText(bText, x + pad + 4, y + pad + imgH + 104);
    ctx.restore();
  }

  // Footer
  const cities = Array.from(new Set(options.photos.map((p) => p.city)));
  ctx.textAlign = 'center';
  ctx.fillStyle = isRed ? '#F5CE78' : '#9F1D18';
  ctx.font = '700 32px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText(
    `共汇聚 ${options.photos.length} 份家人心意 · 跨越 ${cities.join(' / ')}`,
    W / 2,
    H - 110
  );

  return canvas;
}

export function buildAiPortraitPrompt(photos: FamilyPhoto[], familyTitle: string): string {
  const members = photos
    .map((p, i) => `${i + 1}. ${p.memberName}（来自${p.city}，${p.relation}）`)
    .join('\n');
  return [
    `请基于上传的 ${photos.length} 位家人参考照片与站位构图草图，生成一张高还原度、温馨电影感的新春全家福影楼大片：`,
    `主题：${familyTitle}`,
    `人物清单（务必严格保持每位家人的真实五官与辨识度，不要换脸）：`,
    members,
    `画面风格：温暖的中国新年家庭客厅背景，悬挂柔和红灯笼与暖金色灯光，自然喜庆的针织毛衣与红色围巾点缀，胶片质感、自然微笑、真实人像光影融为一体，4K 超清人像摄影。`,
  ].join('\n');
}
