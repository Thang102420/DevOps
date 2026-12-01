import fs from 'fs';
import path from 'path';
import { db, initializeDatabase } from './config/database';

const SNAPSHOT_DIR = path.resolve(__dirname, '..', 'data');
const SNAPSHOT_PATH = path.join(SNAPSHOT_DIR, 'snapshot.json');

function serializeDate(val: any): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

async function exportSnapshot() {
  console.log('📦 Đang xuất dữ liệu nghiệp vụ từ SQL Server ra snapshot.json...');
  await initializeDatabase();

  const users = (await db.all('SELECT * FROM dbo.users ORDER BY created_at ASC')).map((u: any) => ({
    ...u,
    created_at: serializeDate(u.created_at),
  }));

  const profiles = await db.all('SELECT * FROM dbo.profiles');

  const companies = (await db.all('SELECT * FROM dbo.companies ORDER BY created_at ASC')).map((c: any) => ({
    ...c,
    created_at: serializeDate(c.created_at),
  }));

  const categories = await db.all('SELECT * FROM dbo.categories ORDER BY name ASC');

  const jobs = (await db.all('SELECT * FROM dbo.jobs ORDER BY created_at ASC')).map((j: any) => ({
    ...j,
    created_at: serializeDate(j.created_at),
    updated_at: serializeDate(j.updated_at),
  }));

  const applications = (await db.all('SELECT * FROM dbo.applications ORDER BY applied_at ASC')).map((a: any) => ({
    ...a,
    applied_at: serializeDate(a.applied_at),
  }));

  if (!fs.existsSync(SNAPSHOT_DIR)) {
    fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
  }

  const snapshot = {
    exportedAt: new Date().toISOString(),
    users,
    profiles,
    companies,
    categories,
    jobs,
    applications,
  };

  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2), 'utf8');
  const sizeKB = (fs.statSync(SNAPSHOT_PATH).size / 1024).toFixed(2);

  console.log(`✅ Đã xuất snapshot thành công: ${SNAPSHOT_PATH} (${sizeKB} KB)`);
  console.log(
    `📊 Chi tiết: ${users.length} users | ${profiles.length} profiles | ${companies.length} companies | ${categories.length} categories | ${jobs.length} jobs | ${applications.length} applications`
  );
  process.exit(0);
}

exportSnapshot().catch((err) => {
  console.error('❌ Lỗi khi xuất snapshot:', err);
  process.exit(1);
});
