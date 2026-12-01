import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const serverDir = path.join(rootDir, 'server');
const clientDir = path.join(rootDir, 'client');

function run(cmd, cwd = rootDir) {
  console.log(`\n▶ [${path.basename(cwd)}] ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

function ensureEnvFile() {
  const envPath = path.join(serverDir, '.env');
  const examplePath = path.join(serverDir, '.env.example');

  if (!fs.existsSync(envPath) && fs.existsSync(examplePath)) {
    fs.copyFileSync(examplePath, envPath);
    console.log('✅ Đã tự động tạo server/.env từ server/.env.example');
  }
  return envPath;
}

function writeApiKeyToEnv(envPath, key) {
  const cleanKey = (key || '').trim();
  if (!cleanKey || !fs.existsSync(envPath)) return false;

  const content = fs.readFileSync(envPath, 'utf8');
  const updated = /^AI_API_KEY=/m.test(content)
    ? content.replace(/^AI_API_KEY=.*$/m, `AI_API_KEY=${cleanKey}`)
    : `${content.trimEnd()}\nAI_API_KEY=${cleanKey}\n`;
  fs.writeFileSync(envPath, updated, 'utf8');
  console.log('✅ Đã lưu AI_API_KEY vào server/.env (được .gitignore bảo vệ).');
  return true;
}

async function maybeConfigureApiKey(envPath) {
  const args = process.argv.slice(2);
  const keyArg = args.find((a) => a.startsWith('--key='));
  if (keyArg) {
    writeApiKeyToEnv(envPath, keyArg.slice('--key='.length));
    return;
  }

  // Only prompt interactively when explicitly requested (--ask-key) so multi-line paste never eats next commands
  if (args.includes('--ask-key') && process.stdin.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const key = await new Promise((resolve) => {
      rl.question('🔑 Nhập Gemini AI_API_KEY (nhấn Enter để bỏ qua): ', (ans) => {
        rl.close();
        resolve((ans || '').trim());
      });
    });
    if (key) writeApiKeyToEnv(envPath, key);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const envPath = ensureEnvFile();

  if (args.includes('--only-key')) {
    await maybeConfigureApiKey(envPath);
    return;
  }

  console.log('🚀 Bắt đầu thiết lập tự động dự án Timviec...');
  run('npm install', serverDir);
  run('npm install', clientDir);
  await maybeConfigureApiKey(envPath);
  run('npm run build', serverDir);

  console.log('\n🎉 Hoàn tất thiết lập! Chạy "npm run dev" để khởi động hệ thống.');
}

main().catch((err) => {
  console.error('❌ Lỗi khi thiết lập:', err?.message || err);
  process.exit(1);
});
