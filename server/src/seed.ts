import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import initSqlJs from 'sql.js';
import mongoose from 'mongoose';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

/**
 * One-time migration of the project's existing SQLite data into MongoDB Atlas.
 * Existing SQLite tables are imported as MongoDB collections with their
 * original string IDs and field names so that the REST API keeps its contract.
 */
async function migrateSQLiteToMongo(): Promise<void> {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) throw new Error('Thiếu MONGODB_URI trong server/.env');
  const sqlitePath = path.resolve(__dirname, '..', 'database.sqlite');
  if (!fs.existsSync(sqlitePath)) throw new Error(`Không tìm thấy dữ liệu SQLite cũ: ${sqlitePath}`);

  const SQL = await initSqlJs();
  const sqlite = new SQL.Database(new Uint8Array(fs.readFileSync(sqlitePath)));
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  try {
    const tables = ['users', 'profiles', 'companies', 'categories', 'jobs', 'applications'];
    for (const table of tables) {
      const statement = sqlite.prepare(`SELECT * FROM ${table}`);
      const rows: Record<string, any>[] = [];
      while (statement.step()) rows.push(statement.getAsObject() as Record<string, any>);
      statement.free();
      if (!rows.length) {
        console.log(`ℹ️ ${table}: không có dữ liệu, bỏ qua`);
        continue;
      }
      const collection = mongoose.connection.collection(table);
      const operations = rows.map(row => ({
        replaceOne: {
          filter: { id: String(row.id) },
          replacement: { ...row, id: String(row.id), _id: String(row.id) },
          upsert: true
        }
      }));
      const result = await collection.bulkWrite(operations, { ordered: false });
      console.log(`✅ ${table}: ${rows.length} bản ghi (upserted ${result.upsertedCount}, modified ${result.modifiedCount})`);
    }
    console.log('🎉 Chuyển dữ liệu SQLite sang MongoDB Atlas hoàn tất.');
  } finally {
    sqlite.close();
    await mongoose.disconnect();
  }
}

migrateSQLiteToMongo().catch(error => {
  console.error('❌ Migration failed:', error.message || error);
  process.exit(1);
});
