#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'local-data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'photos.json');

const PORT = Number(process.env.API_PORT || 5176);
const FAMILY_PASSCODE = process.env.FAMILY_PASSCODE || '2027';
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || '202788';
const FAMILY_TITLE = process.env.FAMILY_TITLE || '2027 我们的家 · 云团圆';

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function makeSampleSvgDataUrl(name, bgColor, shirtColor, skinColor, glasses = false) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="720" viewBox="0 0 600 720">
    <rect width="600" height="720" fill="${bgColor}"/>
    <circle cx="300" cy="240" r="112" fill="${skinColor}"/>
    <path d="M188 220 C188 125 412 125 412 220 C390 175 210 175 188 220 Z" fill="#2b211c"/>
    <circle cx="260" cy="235" r="10" fill="#231a16"/>
    <circle cx="340" cy="235" r="10" fill="#231a16"/>
    ${glasses ? '<rect x="234" y="216" width="52" height="36" rx="10" fill="none" stroke="#3c2f28" stroke-width="5"/><rect x="314" y="216" width="52" height="36" rx="10" fill="none" stroke="#3c2f28" stroke-width="5"/><line x1="286" y1="234" x2="314" y2="234" stroke="#3c2f28" stroke-width="5"/>' : ''}
    <path d="M262 288 Q300 322 338 288" fill="none" stroke="#8f3028" stroke-width="8" stroke-linecap="round"/>
    <path d="M120 720 C130 470 205 405 300 405 C395 405 470 470 480 720 Z" fill="${shirtColor}"/>
    <path d="M245 405 Q300 455 355 405 L340 495 L260 495 Z" fill="#d93829"/>
    <text x="300" y="662" text-anchor="middle" font-size="34" font-weight="700" fill="#fff5e4" font-family="sans-serif">${name}（示例人像）</text>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function seedSamplesIfNeeded() {
  if (fs.existsSync(DB_PATH)) return;
  const now = Date.now();
  const samples = [
    {
      id: 'sample-dad',
      memberName: '爸爸',
      relation: '家长',
      city: '老家',
      blessing: '家里灯笼都挂好啦，今年虽隔山海，心在一起就是团圆！',
      category: 'portrait',
      imageUrl: makeSampleSvgDataUrl('爸爸', '#f5efe6', '#6e2320', '#f0c7a5', true),
      createdAt: new Date(now - 3600 * 1000 * 5).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-mom',
      memberName: '妈妈',
      relation: '家长',
      city: '老家',
      blessing: '饺子和红烧肉都在锅里，你们在外面一定要吃顿好的！',
      category: 'portrait',
      imageUrl: makeSampleSvgDataUrl('妈妈', '#f4ece3', '#b83227', '#f5cfb1', false),
      createdAt: new Date(now - 3600 * 1000 * 4).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-me',
      memberName: '小宇',
      relation: '儿子',
      city: '上海',
      blessing: '在上海举杯遥祝全家新春快乐，明年一定早早买票回家！',
      category: 'portrait',
      imageUrl: makeSampleSvgDataUrl('小宇', '#edf2f4', '#264653', '#f2caa8', false),
      createdAt: new Date(now - 3600 * 1000 * 2).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-sis',
      memberName: '姐姐',
      relation: '女儿',
      city: '深圳',
      blessing: '深圳今天暖阳高照，祝爸妈身体健康、万事顺意！',
      category: 'portrait',
      imageUrl: makeSampleSvgDataUrl('姐姐', '#f6eee8', '#9c2f44', '#f7d5b8', false),
      createdAt: new Date(now - 3600 * 1000).toISOString(),
      isSample: true,
    },
  ];
  fs.writeFileSync(DB_PATH, JSON.stringify(samples, null, 2));
}

function readDb() {
  seedSamplesIfNeeded();
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
  } catch {
    return [];
  }
}

function writeDb(items) {
  fs.writeFileSync(DB_PATH, JSON.stringify(items, null, 2));
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, x-family-passcode, x-admin-passcode',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  });
  res.end(JSON.stringify(data));
}

function readBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('文件体积超过 8MB 限制'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, x-family-passcode, x-admin-passcode',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    });
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = url.pathname;

  // Serve uploaded images
  if (req.method === 'GET' && pathname.startsWith('/uploads/')) {
    const filename = path.basename(pathname);
    const full = path.join(UPLOAD_DIR, filename);
    if (!fs.existsSync(full)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filename).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': 'public, max-age=31536000',
      'Access-Control-Allow-Origin': '*',
    });
    fs.createReadStream(full).pipe(res);
    return;
  }

  if (req.method === 'GET' && pathname === '/api/info') {
    sendJson(res, 200, {
      familyTitle: FAMILY_TITLE,
      mode: 'local',
      hasPasscode: Boolean(FAMILY_PASSCODE),
    });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/verify') {
    try {
      const body = JSON.parse(await readBody(req, 16 * 1024));
      const ok = String(body.passcode || '').trim() === FAMILY_PASSCODE;
      const isAdmin = String(body.passcode || '').trim() === ADMIN_PASSCODE;
      sendJson(res, 200, { ok: ok || isAdmin, isAdmin });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return;
  }

  // Passcode check for all protected routes
  const pass = String(req.headers['x-family-passcode'] || '').trim();
  const adminPass = String(req.headers['x-admin-passcode'] || '').trim();
  if (pass !== FAMILY_PASSCODE && pass !== ADMIN_PASSCODE) {
    sendJson(res, 401, { error: '家族暗号不正确，请重新输入' });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/photos') {
    const items = readDb();
    sendJson(res, 200, { photos: items });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/photos') {
    try {
      const body = JSON.parse(await readBody(req));
      const { memberName, relation, city, blessing, category, imageDataUrl } = body;
      if (!memberName || !city || !imageDataUrl) {
        sendJson(res, 400, { error: '请填写称谓、所在城市并选择照片' });
        return;
      }
      const match = /^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i.exec(imageDataUrl);
      if (!match) {
        sendJson(res, 400, { error: '不支持的图片格式' });
        return;
      }
      const ext = match[1].toLowerCase() === 'png' ? 'png' : match[1].toLowerCase() === 'webp' ? 'webp' : 'jpg';
      const id = `p-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const filename = `${id}.${ext}`;
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), Buffer.from(match[2], 'base64'));

      const photo = {
        id,
        memberName: String(memberName).trim().slice(0, 16),
        relation: String(relation || '家人').trim().slice(0, 12),
        city: String(city).trim().slice(0, 18),
        blessing: String(blessing || '新春快乐，阖家团圆！').trim().slice(0, 80),
        category: ['portrait', 'dinner', 'festive', 'moment'].includes(category) ? category : 'portrait',
        imageUrl: `/uploads/${filename}`,
        createdAt: new Date().toISOString(),
        isSample: false,
      };

      const items = readDb();
      items.unshift(photo);
      writeDb(items);
      sendJson(res, 201, { photo });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/clear-samples') {
    if (adminPass !== ADMIN_PASSCODE && pass !== ADMIN_PASSCODE) {
      sendJson(res, 403, { error: '需要发起人管理口令（默认 202788）' });
      return;
    }
    const items = readDb().filter((p) => !p.isSample);
    writeDb(items);
    sendJson(res, 200, { photos: items });
    return;
  }

  if (req.method === 'DELETE' && pathname.startsWith('/api/photos/')) {
    if (adminPass !== ADMIN_PASSCODE && pass !== ADMIN_PASSCODE) {
      sendJson(res, 403, { error: '需要发起人管理口令（默认 202788）' });
      return;
    }
    const id = pathname.replace('/api/photos/', '');
    const items = readDb();
    const target = items.find((p) => p.id === id);
    if (target && target.imageUrl.startsWith('/uploads/')) {
      const f = path.join(UPLOAD_DIR, path.basename(target.imageUrl));
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
    const next = items.filter((p) => p.id !== id);
    writeDb(next);
    sendJson(res, 200, { ok: true, photos: next });
    return;
  }

  sendJson(res, 404, { error: 'Not Found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🏮 Local Family API listening on http://0.0.0.0:${PORT} (暗号: ${FAMILY_PASSCODE}, 管理口令: ${ADMIN_PASSCODE})`);
});
