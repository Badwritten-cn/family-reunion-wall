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

  if (sticker.kind === 'fu-goat') {
    // 🐑 Festive 2027 Year of the Goat Mascot Medallion
    const r = base * 0.58;
    ctx.fillStyle = '#C9201A';
    ctx.strokeStyle = '#F5CE78';
    ctx.lineWidth = Math.max(3, base * 0.045);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy cloud wool crown + cute goat face
    ctx.fillStyle = '#FFF8EC';
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI + (i / 5) * Math.PI;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.36, -r * 0.24 + Math.sin(a) * r * 0.18, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    // Golden curled horns
    ctx.strokeStyle = '#F5CE78';
    ctx.lineWidth = Math.max(3, base * 0.055);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.35, r * 0.18, Math.PI * 0.3, Math.PI * 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.32, -r * 0.35, r * 0.18, -Math.PI * 0.4, Math.PI * 0.7);
    ctx.stroke();

    // Face
    ctx.fillStyle = '#FCE6CB';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.08, r * 0.34, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#231A16';
    ctx.beginPath();
    ctx.arc(-r * 0.12, r * 0.04, r * 0.05, 0, Math.PI * 2);
    ctx.arc(r * 0.12, r * 0.04, r * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#A8261E';
    ctx.lineWidth = Math.max(2, base * 0.03);
    ctx.beginPath();
    ctx.arc(0, r * 0.12, r * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Bottom gold ribbon "羊年大吉"
    ctx.fillStyle = '#F5CE78';
    ctx.beginPath();
    ctx.roundRect(-r * 0.72, r * 0.46, r * 1.44, r * 0.42, r * 0.2);
    ctx.fill();
    ctx.fillStyle = '#8F1612';
    ctx.font = `900 ${Math.round(r * 0.28)}px -apple-system, "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('羊年大吉', 0, r * 0.67);
  } else if (sticker.kind === 'red-scarf') {
    ctx.fillStyle = '#D62822';
    ctx.strokeStyle = '#991410';
    ctx.lineWidth = Math.max(2, base * 0.025);
    ctx.beginPath();
    ctx.roundRect(base * 0.16, base * 0.05, base * 0.34, base * 0.72, base * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F5CE78';
    ctx.fillRect(base * 0.17, base * 0.56, base * 0.32, base * 0.06);
    ctx.strokeStyle = '#F5CE78';
    ctx.lineWidth = Math.max(2, base * 0.025);
    for (let i = 0; i < 5; i++) {
      const fx = base * 0.2 + i * base * 0.065;
      ctx.beginPath();
      ctx.moveTo(fx, base * 0.77);
      ctx.lineTo(fx, base * 0.92);
      ctx.stroke();
    }
    ctx.fillStyle = '#E03128';
    ctx.strokeStyle = '#8F130F';
    ctx.beginPath();
    ctx.roundRect(-base * 0.62, -base * 0.22, base * 1.24, base * 0.38, base * 0.16);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 206, 120, 0.85)';
    ctx.setLineDash([base * 0.07, base * 0.05]);
    ctx.beginPath();
    ctx.moveTo(-base * 0.5, -base * 0.03);
    ctx.lineTo(base * 0.5, -base * 0.03);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (sticker.kind === 'gold-fu') {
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
    const char =
      sticker.kind === 'firecracker' ? '🧨' : sticker.kind === 'sparkle' ? '🎆' : '🥂';
    ctx.font = `${Math.round(base * 1.05)}px -apple-system, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, 0, 0);
  }

  ctx.restore();
}

function drawAuspiciousCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-44, 8, 22, 0, Math.PI * 2);
  ctx.arc(-16, -6, 30, 0, Math.PI * 2);
  ctx.arc(20, -2, 26, 0, Math.PI * 2);
  ctx.arc(48, 10, 18, 0, Math.PI * 2);
  ctx.fillRect(-48, 8, 98, 20);
  ctx.fill();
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
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#5A1111');
    bg.addColorStop(0.55, '#991E1A');
    bg.addColorStop(0.82, '#6A1612');
    bg.addColorStop(1, '#3D130F');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.5, H * 0.48, 40, W * 0.5, H * 0.48, W * 0.55);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.32)');
    glow.addColorStop(0.6, 'rgba(255, 160, 80, 0.08)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const floor = ctx.createLinearGradient(0, H * 0.74, 0, H);
    floor.addColorStop(0, '#5A271B');
    floor.addColorStop(1, '#2D110B');
    ctx.fillStyle = floor;
    ctx.fillRect(0, H * 0.74, W, H * 0.26);

    ctx.fillStyle = '#3B0F0C';
    ctx.fillRect(0, 0, W, H * 0.05);
    ctx.fillStyle = '#E5B95C';
    ctx.fillRect(0, H * 0.05, W, 5);

    const lanternXs = [W * 0.1, W * 0.24, W * 0.76, W * 0.9];
    lanternXs.forEach((lx, idx) => {
      const ly = H * (idx === 0 || idx === 3 ? 0.15 : 0.125);
      const lr = idx === 0 || idx === 3 ? W * 0.034 : W * 0.026;
      ctx.strokeStyle = '#F2CE7A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lx, H * 0.05);
      ctx.lineTo(lx, ly - lr);
      ctx.stroke();

      const lg = ctx.createRadialGradient(lx, ly, lr * 0.2, lx, ly, lr * 2.4);
      lg.addColorStop(0, 'rgba(255, 224, 130, 0.55)');
      lg.addColorStop(1, 'rgba(255, 224, 130, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, lr * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#DC2F24';
      ctx.strokeStyle = '#F2CE7A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(lx, ly, lr * 1.15, lr * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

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

    for (let i = 0; i < 36; i++) {
      const bx = (((i * 197) % 100) / 100) * W;
      const by = (((i * 131) % 72) / 100) * H + H * 0.1;
      const br = 4 + (i % 5) * 4;
      ctx.fillStyle = `rgba(255, 223, 145, ${0.08 + (i % 4) * 0.05})`;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'studio-red') {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 60, W * 0.5, H * 0.5, W * 0.72);
    bg.addColorStop(0, '#C72C24');
    bg.addColorStop(0.55, '#9B1A15');
    bg.addColorStop(1, '#580D0B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(243, 205, 116, 0.75)';
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.strokeStyle = 'rgba(243, 205, 116, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(52, 52, W - 104, H - 104);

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
  } else if (theme === 'fireworks') {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#131833');
    sky.addColorStop(0.55, '#331A38');
    sky.addColorStop(0.85, '#662028');
    sky.addColorStop(1, '#260E14');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const bursts = [
      [W * 0.16, H * 0.24, '#FFD166', 110],
      [W * 0.84, H * 0.22, '#FF7A6B', 125],
      [W * 0.5, H * 0.15, '#FCE59A', 85],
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

    ctx.fillStyle = 'rgba(255, 198, 120, 0.14)';
    ctx.fillRect(0, H * 0.76, W, 6);
    ctx.fillStyle = '#2B1418';
    ctx.fillRect(0, H * 0.76 + 6, W, H * 0.24);
  } else if (theme === 'reunion-feast') {
    // 🥟 Warm New Year's Eve Banquet Dining Room
    const wall = ctx.createRadialGradient(W * 0.5, H * 0.35, 80, W * 0.5, H * 0.5, W * 0.72);
    wall.addColorStop(0, '#8A281A');
    wall.addColorStop(0.55, '#5E1812');
    wall.addColorStop(1, '#310C09');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, H);

    // Warm wooden dining wainscot panels & side spring couplets
    ctx.strokeStyle = 'rgba(243, 205, 116, 0.22)';
    ctx.lineWidth = 3;
    for (let x = W * 0.12; x < W * 0.9; x += W * 0.19) {
      ctx.strokeRect(x, H * 0.14, W * 0.16, H * 0.58);
    }

    // Left & Right 2027 Year of the Goat decorative spring couplets
    const couplets: [number, string[]][] = [
      [W * 0.055, ['三', '阳', '开', '泰']],
      [W * 0.945, ['喜', '气', '洋', '洋']],
    ];
    couplets.forEach(([cx, chars]) => {
      const cw = W * 0.048;
      const ch = H * 0.42;
      const cy = H * 0.22;
      ctx.fillStyle = '#C9241D';
      ctx.strokeStyle = '#F3CD74';
      ctx.lineWidth = 3;
      ctx.fillRect(cx - cw / 2, cy, cw, ch);
      ctx.strokeRect(cx - cw / 2, cy, cw, ch);
      ctx.fillStyle = '#FDE7B2';
      ctx.font = `900 ${Math.round(cw * 0.6)}px serif`;
      ctx.textAlign = 'center';
      chars.forEach((chStr, idx) => {
        ctx.fillText(chStr, cx, cy + ch * (0.21 + idx * 0.215));
      });
    });

    // Warm glowing chandelier halo above center
    const lampGlow = ctx.createRadialGradient(W * 0.5, H * 0.08, 20, W * 0.5, H * 0.28, W * 0.48);
    lampGlow.addColorStop(0, 'rgba(255, 224, 150, 0.45)');
    lampGlow.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(0, 0, W, H);
  } else if (theme === 'guochao-ink') {
    // 🏔️ Modern Guochao Blue-Green Landscape & Golden Clouds on Rice Paper
    const paper = ctx.createLinearGradient(0, 0, 0, H);
    paper.addColorStop(0, '#F7EFE0');
    paper.addColorStop(0.55, '#EFE1C4');
    paper.addColorStop(1, '#DFCAA2');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);

    // Warm vermilion sun disc behind mountains
    ctx.fillStyle = '#D13B2E';
    ctx.beginPath();
    ctx.arc(W * 0.78, H * 0.27, W * 0.075, 0, Math.PI * 2);
    ctx.fill();

    // Distant ochre-teal mountain layers (千里江山)
    const drawMountain = (pts: [number, number][], fill: string, rim: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, H);
      pts.forEach(([px, py]) => ctx.lineTo(px * W, py * H));
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 4;
      ctx.stroke();
    };

    drawMountain(
      [
        [0, 0.66],
        [0.14, 0.46],
        [0.28, 0.58],
        [0.44, 0.39],
        [0.62, 0.56],
        [0.82, 0.42],
        [1, 0.58],
      ],
      'rgba(61, 118, 108, 0.42)',
      'rgba(205, 162, 84, 0.65)'
    );

    drawMountain(
      [
        [0, 0.78],
        [0.18, 0.58],
        [0.36, 0.72],
        [0.54, 0.6],
        [0.74, 0.72],
        [0.9, 0.54],
        [1, 0.7],
      ],
      'rgba(29, 77, 74, 0.72)',
      'rgba(227, 185, 100, 0.85)'
    );

    // Golden auspicious clouds
    drawAuspiciousCloud(ctx, W * 0.16, H * 0.26, W / 1150, 'rgba(255, 250, 238, 0.72)');
    drawAuspiciousCloud(ctx, W * 0.82, H * 0.36, W / 1250, 'rgba(255, 250, 238, 0.68)');
    drawAuspiciousCloud(ctx, W * 0.25, H * 0.76, W / 1000, 'rgba(250, 240, 218, 0.6)');
    drawAuspiciousCloud(ctx, W * 0.76, H * 0.78, W / 1050, 'rgba(250, 240, 218, 0.6)');

    // Traditional vermilion editorial border + seal stamp
    ctx.strokeStyle = '#A8261E';
    ctx.lineWidth = 5;
    ctx.strokeRect(32, 32, W - 64, H - 64);
    ctx.strokeStyle = 'rgba(184, 134, 52, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 46, W - 92, H - 92);

    // Red stamp seal on top right
    ctx.fillStyle = '#B8251E';
    ctx.beginPath();
    ctx.roundRect(W - 150, 74, 72, 136, 8);
    ctx.fill();
    ctx.fillStyle = '#FDF6E9';
    ctx.font = '900 34px serif';
    ctx.textAlign = 'center';
    ctx.fillText('丁', W - 114, 118);
    ctx.fillText('未', W - 114, 156);
    ctx.fillText('吉', W - 114, 194);
  } else {
    // ❄️ Warm Winter Lattice Window + Snowflakes + Red Plum Blossoms
    const dusk = ctx.createLinearGradient(0, 0, 0, H);
    dusk.addColorStop(0, '#1B2D45');
    dusk.addColorStop(0.5, '#33445C');
    dusk.addColorStop(0.82, '#6A3A36');
    dusk.addColorStop(1, '#3B1B18');
    ctx.fillStyle = dusk;
    ctx.fillRect(0, 0, W, H);

    // Circular traditional moon-window opening
    const wx = W / 2;
    const wy = H * 0.48;
    const wr = Math.min(W, H) * 0.42;
    const winGlow = ctx.createRadialGradient(wx, wy, wr * 0.15, wx, wy, wr * 1.15);
    winGlow.addColorStop(0, 'rgba(255, 224, 170, 0.45)');
    winGlow.addColorStop(0.7, 'rgba(235, 160, 110, 0.18)');
    winGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = winGlow;
    ctx.fillRect(0, 0, W, H);

    // Subtle wooden lattice lines
    ctx.strokeStyle = 'rgba(243, 205, 116, 0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(wx, wy, wr + 16, 0, Math.PI * 2);
    ctx.stroke();

    // Falling snow bokeh
    for (let i = 0; i < 64; i++) {
      const sx = (((i * 173 + 37) % 100) / 100) * W;
      const sy = (((i * 97 + 19) % 85) / 100) * H;
      const sr = 2.5 + (i % 5) * 2.2;
      ctx.fillStyle = `rgba(255, 250, 244, ${0.28 + (i % 4) * 0.16})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Red plum branches from top-left and top-right
    const drawBranch = (startX: number, dir: number) => {
      ctx.strokeStyle = '#2B1814';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, H * 0.16);
      ctx.quadraticCurveTo(startX + dir * W * 0.16, H * 0.22, startX + dir * W * 0.26, H * 0.34);
      ctx.stroke();

      const blossoms = [
        [startX + dir * W * 0.08, H * 0.19, 14],
        [startX + dir * W * 0.14, H * 0.22, 18],
        [startX + dir * W * 0.19, H * 0.27, 15],
        [startX + dir * W * 0.24, H * 0.32, 13],
        [startX + dir * W * 0.12, H * 0.15, 11],
      ];
      blossoms.forEach(([bx, by, r]) => {
        ctx.fillStyle = '#E03C38';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(bx + Math.cos(a) * r * 0.65, by + Math.sin(a) * r * 0.65, r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FFE494';
        ctx.beginPath();
        ctx.arc(bx, by, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
    };
    drawBranch(0, 1);
    drawBranch(W, -1);
  }
}

function drawFeastForegroundTable(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.save();
  // Round red festive tablecloth foreground rim
  const tableGrad = ctx.createLinearGradient(0, H * 0.8, 0, H);
  tableGrad.addColorStop(0, '#C72920');
  tableGrad.addColorStop(0.35, '#9E1A15');
  tableGrad.addColorStop(1, '#630E0C');
  ctx.fillStyle = tableGrad;
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 1.03, W * 0.62, H * 0.22, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Golden table edge trim
  ctx.strokeStyle = '#F3CD74';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 1.03, W * 0.62, H * 0.22, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Decorative festive dish plates (left: dumplings, center: golden fish bowl, right: tea/oranges)
  const dishes = [
    { x: W * 0.24, y: H * 0.885, label: '🥟', r: W * 0.042 },
    { x: W * 0.5, y: H * 0.865, label: '🍲', r: W * 0.052 },
    { x: W * 0.76, y: H * 0.885, label: '🍊', r: W * 0.042 },
  ];
  dishes.forEach((d) => {
    ctx.fillStyle = '#FFF7EA';
    ctx.strokeStyle = '#E5B95C';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, d.r * 1.35, d.r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = `${Math.round(d.r * 1.15)}px -apple-system, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.label, d.x, d.y - d.r * 0.12);
  });
  ctx.restore();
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

  const isLightScene = options.scene === 'guochao-ink';

  // Header festive title
  ctx.fillStyle = isLightScene ? '#9E1F1A' : '#FDE7B2';
  ctx.textAlign = 'center';
  ctx.font = `900 ${Math.round(W * 0.035)}px -apple-system, "PingFang SC", serif`;
  ctx.fillText(options.familyTitle, W / 2, H * 0.125);

  ctx.fillStyle = isLightScene ? '#4A392C' : 'rgba(253, 231, 178, 0.88)';
  ctx.font = `600 ${Math.round(W * 0.015)}px -apple-system, "PingFang SC", sans-serif`;
  ctx.fillText(options.subtitle, W / 2, H * 0.17);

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

      ctx.save();
      ctx.fillStyle = isLightScene ? 'rgba(42, 32, 22, 0.18)' : 'rgba(24, 8, 6, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + drawH * 0.44, drawW * 0.34, drawH * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.drawImage(styled, cx - drawW / 2, cy - drawH / 2, drawW, drawH);

      if (layer.style === 'smart-cutout' || layer.style === 'soft-halo') {
        const tag = `${photo.memberName} · ${photo.city}`;
        ctx.font = `700 ${Math.round(W * 0.014)}px -apple-system, "PingFang SC", sans-serif`;
        const tw = ctx.measureText(tag).width + 40;
        const th = Math.round(W * 0.026);
        const ty = cy + drawH * 0.44;
        ctx.fillStyle = isLightScene ? 'rgba(158, 31, 26, 0.9)' : 'rgba(42, 12, 10, 0.78)';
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

  // Optional New Year's Eve banquet table foreground
  if (options.scene === 'reunion-feast') {
    drawFeastForegroundTable(ctx, W, H);
  }

  // Render draggable festive stickers on top
  for (const sticker of options.stickers || []) {
    drawStudioSticker(ctx, sticker, W, H);
  }

  // Bottom warm union ribbon
  const cities = Array.from(
    new Set(visibleLayers.map((l) => photoMap.get(l.photoId)?.city).filter(Boolean))
  );
  const distPart = options.distanceNote ? `  |  ${options.distanceNote}` : '';
  const footerText =
    cities.length > 0
      ? `📍 ${cities.join(' · ')}${distPart}  |  跨越山海，此刻同框`
      : `跨越山海，此刻同框 · ${new Date().getFullYear()}`;

  ctx.fillStyle = isLightScene ? 'rgba(28, 56, 54, 0.86)' : 'rgba(24, 7, 6, 0.68)';
  ctx.fillRect(0, H - Math.round(H * 0.072), W, Math.round(H * 0.072));
  ctx.fillStyle = '#FDE7B2';
  ctx.font = `700 ${Math.round(W * 0.0155)}px -apple-system, "PingFang SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(footerText, W / 2, H - Math.round(H * 0.026));

  return canvas;
}

function drawCroppedImg(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 10,
  circle = false
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const srcR = iw / ih;
  const dstR = w / h;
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
  if (circle) {
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
  } else {
    ctx.roundRect(x, y, w, h, radius);
  }
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function drawFeb2027Calendar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.fillStyle = '#FFF9EE';
  ctx.strokeStyle = '#E5B95C';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.fill();
  ctx.stroke();

  // Header strip
  ctx.fillStyle = '#A81E18';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 66, [20, 20, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#FDE7B2';
  ctx.font = '900 30px -apple-system, "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('2027 年 2 月 · 丁未羊年新春月历', x + 32, y + 44);
  ctx.textAlign = 'right';
  ctx.font = '700 24px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText('2/5 除夕 · 2/6 大年初一 · 2/20 元宵节', x + w - 32, y + 43);

  const days = ['一', '二', '三', '四', '五', '六', '日'];
  const colW = (w - 64) / 7;
  const startX = x + 32;
  ctx.textAlign = 'center';
  ctx.font = '700 24px -apple-system, "PingFang SC", sans-serif';
  days.forEach((d, idx) => {
    ctx.fillStyle = idx >= 5 ? '#B8251E' : '#7D665B';
    ctx.fillText(`周${d}`, startX + colW * (idx + 0.5), y + 106);
  });

  // Feb 1, 2027 is Monday (index 0), 28 days -> exact 4 rows!
  const specials: Record<number, string> = { 5: '除夕', 6: '初一', 7: '初二', 20: '元宵' };
  const rowH = (h - 132) / 4;
  for (let day = 1; day <= 28; day++) {
    const col = (day - 1) % 7;
    const row = Math.floor((day - 1) / 7);
    const cx = startX + colW * (col + 0.5);
    const cy = y + 126 + rowH * (row + 0.5);

    const tag = specials[day];
    if (tag) {
      ctx.fillStyle = day === 6 ? '#B8251E' : '#FCE5C2';
      ctx.beginPath();
      ctx.roundRect(cx - colW * 0.42, cy - rowH * 0.4, colW * 0.84, rowH * 0.8, 12);
      ctx.fill();
    }

    ctx.fillStyle = day === 6 ? '#FFF7E8' : col >= 5 || tag ? '#B8251E' : '#231A16';
    ctx.font = '800 30px ui-monospace, monospace';
    ctx.fillText(String(day), cx, cy + (tag ? -2 : 8));
    if (tag) {
      ctx.fillStyle = day === 6 ? '#FDE7B2' : '#9F1D18';
      ctx.font = '700 18px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(tag, cx, cy + 24);
    }
  }
  ctx.restore();
}

export async function renderReunionPosterCanvas(options: {
  photos: FamilyPhoto[];
  theme: PosterThemeId;
  familyTitle: string;
  subtitle: string;
  distanceNote?: string;
}): Promise<HTMLCanvasElement> {
  const W = 1800;
  const H = 2400;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const theme = options.theme;
  const displayPhotos = options.photos.slice(0, theme === 'calendar-2027' || theme === 'cinema-film' ? 6 : 9);
  const count = Math.max(1, displayPhotos.length);
  const cities = Array.from(new Set(options.photos.map((p) => p.city)));
  const distLine = options.distanceNote
    ? `${options.distanceNote} · 共汇聚 ${options.photos.length} 份家人心意`
    : `共汇聚 ${options.photos.length} 份家人心意 · 跨越 ${cities.join(' / ')}`;

  if (theme === 'cinema-film') {
    // 🎬 Retro Cinema Film Strip Poster
    ctx.fillStyle = '#141211';
    ctx.fillRect(0, 0, W, H);

    // Side sprocket holes
    ctx.fillStyle = '#2B2623';
    for (let y = 70; y < H - 70; y += 92) {
      ctx.beginPath();
      ctx.roundRect(38, y, 52, 38, 8);
      ctx.roundRect(W - 90, y, 52, 38, 8);
      ctx.fill();
    }

    // Gold vertical film edge code
    ctx.fillStyle = '#E5B95C';
    ctx.textAlign = 'center';
    ctx.font = '700 28px ui-monospace, monospace';
    ctx.fillText('KODAK WARM 400 · SPRING FESTIVAL FAMILY REEL · 2027', W / 2, 118);

    ctx.fillStyle = '#FFF5E1';
    ctx.font = '900 80px -apple-system, "PingFang SC", serif';
    ctx.fillText(options.familyTitle, W / 2, 224);

    ctx.fillStyle = '#D9B675';
    ctx.font = '600 32px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(`“${options.subtitle}”`, W / 2, 286);

    const cols = count <= 2 ? 1 : 2;
    const rows = Math.ceil(displayPhotos.length / cols);
    const areaX = 148;
    const areaY = 345;
    const areaW = W - 296;
    const areaH = 1820;
    const gap = 42;
    const frameW = (areaW - gap * (cols - 1)) / cols;
    const frameH = Math.min(580, (areaH - gap * (rows - 1)) / rows);

    for (let i = 0; i < displayPhotos.length; i++) {
      const p = displayPhotos[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = areaX + col * (frameW + gap);
      const y = areaY + row * (frameH + gap);

      // Film frame border
      ctx.fillStyle = '#1E1B19';
      ctx.strokeStyle = 'rgba(229, 185, 92, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x, y, frameW, frameH, 12);
      ctx.fill();
      ctx.stroke();

      try {
        const img = await loadImageCors(p.imageUrl);
        drawCroppedImg(ctx, img, x + 16, y + 16, frameW - 32, frameH - 118, 8);
      } catch {
        ctx.fillStyle = '#2A2522';
        ctx.fillRect(x + 16, y + 16, frameW - 32, frameH - 118);
      }

      // Cinema subtitle overlay strip
      ctx.fillStyle = '#E5B95C';
      ctx.textAlign = 'left';
      ctx.font = '700 24px ui-monospace, monospace';
      ctx.fillText(`SCENE 0${i + 1} · ${p.memberName} (${p.city})`, x + 22, y + frameH - 64);

      ctx.fillStyle = '#FFF5E1';
      ctx.font = '500 25px -apple-system, "PingFang SC", sans-serif';
      const sub = p.blessing.length > 22 ? p.blessing.slice(0, 22) + '…' : p.blessing;
      ctx.fillText(sub, x + 22, y + frameH - 24);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#E5B95C';
    ctx.font = '700 30px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(distLine, W / 2, H - 102);
    return canvas;
  }

  if (theme === 'calendar-2027') {
    // 🗓️ Classic 2027 Chinese New Year Wall Calendar Poster
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#B3211A');
    bg.addColorStop(0.55, '#8F1612');
    bg.addColorStop(1, '#5D0D0A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#F2CE7A';
    ctx.lineWidth = 8;
    ctx.strokeRect(42, 42, W - 84, H - 84);
    ctx.strokeStyle = 'rgba(242, 206, 122, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 58, W - 116, H - 116);

    // Calendar header banner
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F5CE78';
    ctx.font = '800 32px -apple-system, "PingFang SC", serif';
    ctx.fillText('岁 次 丁 未 · 阖 家 团 圆 传 家 挂 历', W / 2, 132);
    ctx.fillStyle = '#FFF7E8';
    ctx.font = '900 84px -apple-system, "PingFang SC", serif';
    ctx.fillText(options.familyTitle, W / 2, 232);
    ctx.fillStyle = '#FCE5C2';
    ctx.font = '600 32px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(options.subtitle, W / 2, 294);

    // Photo grid (upper 60% of poster)
    const cols = count <= 2 ? count : count <= 4 ? 2 : 3;
    const rows = Math.ceil(displayPhotos.length / cols);
    const areaX = 104;
    const areaY = 348;
    const areaW = W - 208;
    const areaH = 1260;
    const gap = 36;
    const cardW = (areaW - gap * (cols - 1)) / cols;
    const cardH = Math.min(600, (areaH - gap * (rows - 1)) / rows);

    for (let i = 0; i < displayPhotos.length; i++) {
      const p = displayPhotos[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = areaX + col * (cardW + gap);
      const y = areaY + row * (cardH + gap);

      ctx.fillStyle = '#FFFBF3';
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 16);
      ctx.fill();

      const imgH = cardH - 110;
      try {
        const img = await loadImageCors(p.imageUrl);
        drawCroppedImg(ctx, img, x + 16, y + 16, cardW - 32, imgH, 10);
      } catch {
        ctx.fillStyle = '#E8DDD0';
        ctx.fillRect(x + 16, y + 16, cardW - 32, imgH);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#231A16';
      ctx.font = '900 32px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(p.memberName, x + 22, y + imgH + 62);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#B8251E';
      ctx.font = '700 26px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(`📍 ${p.city}`, x + cardW - 22, y + imgH + 60);
    }

    // Authentic 2027 Spring Festival February Calendar block
    drawFeb2027Calendar(ctx, 104, 1650, W - 208, 550);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#F5CE78';
    ctx.font = '700 30px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(distLine, W / 2, H - 102);
    return canvas;
  }

  if (theme === 'paper-cut') {
    // 🧧 Traditional Red Paper-Cut Window Lattice Poster
    ctx.fillStyle = '#FBF2E3';
    ctx.fillRect(0, 0, W, H);

    // Ornate red paper-cut border with corner medallions
    ctx.strokeStyle = '#C3211B';
    ctx.lineWidth = 14;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.strokeStyle = '#C3211B';
    ctx.lineWidth = 3;
    ctx.strokeRect(72, 72, W - 144, H - 144);

    // Corner decorative red diamond 福 tiles
    const corners = [
      [110, 110],
      [W - 110, 110],
      [110, H - 110],
      [W - 110, H - 110],
    ];
    corners.forEach(([cx, cy]) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#C3211B';
      ctx.fillRect(-34, -34, 68, 68);
      ctx.strokeStyle = '#F4CE74';
      ctx.lineWidth = 3;
      ctx.strokeRect(-28, -28, 56, 56);
      ctx.restore();
      ctx.fillStyle = '#FFF5E1';
      ctx.font = '900 34px serif';
      ctx.textAlign = 'center';
      ctx.fillText('福', cx, cy + 12);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#C3211B';
    ctx.font = '900 84px -apple-system, "PingFang SC", serif';
    ctx.fillText(options.familyTitle, W / 2, 224);
    ctx.fillStyle = '#7A5037';
    ctx.font = '600 34px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(options.subtitle, W / 2, 290);

    const cols = count <= 2 ? count : count <= 4 ? 2 : 3;
    const rows = Math.ceil(displayPhotos.length / cols);
    const areaX = 128;
    const areaY = 360;
    const areaW = W - 256;
    const areaH = 1740;
    const gap = 48;
    const cellW = (areaW - gap * (cols - 1)) / cols;
    const cellH = Math.min(760, (areaH - gap * (rows - 1)) / rows);

    for (let i = 0; i < displayPhotos.length; i++) {
      const p = displayPhotos[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = areaX + col * (cellW + gap);
      const y = areaY + row * (cellH + gap);
      const dia = Math.min(cellW - 40, cellH - 170);
      const cx = x + cellW / 2;
      const cy = y + dia / 2 + 24;

      // Red paper-cut circular window ring
      ctx.strokeStyle = '#C3211B';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, dia / 2 + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#E5B95C';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, dia / 2 + 22, 0, Math.PI * 2);
      ctx.stroke();

      try {
        const img = await loadImageCors(p.imageUrl);
        drawCroppedImg(ctx, img, cx - dia / 2, cy - dia / 2, dia, dia, 0, true);
      } catch {
        ctx.fillStyle = '#E8DDD0';
        ctx.beginPath();
        ctx.arc(cx, cy, dia / 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Red ribbon name badge
      ctx.fillStyle = '#C3211B';
      ctx.beginPath();
      ctx.roundRect(cx - 140, cy + dia / 2 + 24, 280, 54, 27);
      ctx.fill();
      ctx.fillStyle = '#FFF7E8';
      ctx.font = '800 28px -apple-system, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${p.memberName} · ${p.city}`, cx, cy + dia / 2 + 60);

      ctx.fillStyle = '#5C4539';
      ctx.font = '500 24px -apple-system, "PingFang SC", sans-serif';
      const bText = p.blessing.length > 18 ? p.blessing.slice(0, 18) + '…' : p.blessing;
      ctx.fillText(bText, cx, cy + dia / 2 + 114);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#B8251E';
    ctx.font = '800 32px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(distLine, W / 2, H - 115);
    return canvas;
  }

  // Default: 'magazine-red' or 'warm-polaroid'
  const isRed = theme === 'magazine-red';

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

  ctx.strokeStyle = isRed ? 'rgba(245, 206, 120, 0.5)' : 'rgba(184, 37, 30, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(140, 350);
  ctx.lineTo(W - 140, 350);
  ctx.stroke();

  const cols = count <= 2 ? count : count <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(displayPhotos.length / cols));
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
      drawCroppedImg(ctx, img, x + pad, y + pad, cardW - pad * 2, imgH, 10);
    } catch {
      ctx.fillStyle = '#E8DDD0';
      ctx.fillRect(x + pad, y + pad, cardW - pad * 2, imgH);
    }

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

  ctx.textAlign = 'center';
  ctx.fillStyle = isRed ? '#F5CE78' : '#9F1D18';
  ctx.font = '700 32px -apple-system, "PingFang SC", sans-serif';
  ctx.fillText(distLine, W / 2, H - 110);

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
