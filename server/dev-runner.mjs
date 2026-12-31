#!/usr/bin/env node
import { spawn } from 'node:child_process';
import os from 'node:os';

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) return net.address;
    }
  }
  return '127.0.0.1';
}

const api = spawn(process.execPath, ['server/local-api.mjs'], { stdio: 'inherit' });
const web = spawn('npx', ['vite', '--host', '0.0.0.0', '--port', '5175'], { stdio: 'inherit' });

setTimeout(() => {
  const ip = getLanIp();
  console.log(`\n📱 手机同一 Wi-Fi 实测地址: http://${ip}:5175/`);
  console.log(`💻 电脑访问地址:           http://127.0.0.1:5175/\n`);
}, 1500);

function cleanup() {
  api.kill();
  web.kill();
  process.exit(0);
}
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
