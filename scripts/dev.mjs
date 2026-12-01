import fs from 'fs';
import path from 'path';
import { execSync, spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const serverDir = path.join(rootDir, 'server');
const clientDir = path.join(rootDir, 'client');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function ensureReady() {
  const envPath = path.join(serverDir, '.env');
  const examplePath = path.join(serverDir, '.env.example');
  if (!fs.existsSync(envPath) && fs.existsSync(examplePath)) {
    fs.copyFileSync(examplePath, envPath);
    console.log('ℹ️ Đã tự động tạo server/.env từ server/.env.example.');
  }

  // Install dependencies automatically on fresh clone if missing key packages
  if (!fs.existsSync(path.join(serverDir, 'node_modules', 'pdf-parse'))) {
    console.log('📦 Đang tự động cài đặt dependencies cho server...');
    execSync('npm install', { cwd: serverDir, stdio: 'inherit' });
  }
  if (!fs.existsSync(path.join(clientDir, 'node_modules', 'vite'))) {
    console.log('📦 Đang tự động cài đặt dependencies cho client...');
    execSync('npm install', { cwd: clientDir, stdio: 'inherit' });
  }
  if (!fs.existsSync(path.join(serverDir, 'dist', 'server.js'))) {
    console.log('🔨 Đang build TypeScript cho server...');
    execSync('npm run build', { cwd: serverDir, stdio: 'inherit' });
  }
}

function startProcess(name, args, cwd) {
  const child = spawn(npmCmd, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`❌ [${name}] đã dừng với mã lỗi ${code}`);
    }
  });
  return child;
}

ensureReady();
console.log('🚀 Đang khởi động đồng thời Backend (http://localhost:5000) & Frontend (http://localhost:5173)...');

const serverProc = startProcess('server', ['run', 'dev'], serverDir);
const clientProc = startProcess('client', ['run', 'dev'], clientDir);

function shutdown() {
  serverProc.kill();
  clientProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
