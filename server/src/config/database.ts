import sql from 'mssql';
import fs from 'fs';
import path from 'path';
import { applyExtendedSchema } from './schemaExtensions';

export type SqlAuthMode = 'sql' | 'windows';

export interface SqlConnectionSettings {
  authMode: SqlAuthMode;
  server: string;
  port?: number;
  instanceName?: string;
  legacyServerString: string;
  odbcDriver: string;
  database: string;
  user: string;
  password: string;
  encrypt: boolean;
  trustServerCertificate: boolean;
  connectionTimeout: number;
  requestTimeout: number;
}

function parseServerAndInstance(): { server: string; instanceName?: string; legacyServerString: string } {
  const rawHost = (process.env.DB_HOST || process.env.MSSQL_HOST || '').trim();
  const legacyServer = (process.env.MSSQL_SERVER || '').trim();

  if (rawHost) {
    const instanceName = process.env.DB_INSTANCE?.trim() || undefined;
    return {
      server: rawHost,
      instanceName,
      legacyServerString: legacyServer || (instanceName ? `${rawHost}\\${instanceName}` : rawHost),
    };
  }

  if (legacyServer) {
    const parts = legacyServer.split('\\');
    const hostPart = parts[0] === '.' || !parts[0] ? 'localhost' : parts[0];
    return {
      server: hostPart,
      instanceName: parts[1] || process.env.DB_INSTANCE?.trim() || undefined,
      legacyServerString: legacyServer,
    };
  }

  return {
    server: 'localhost',
    instanceName: process.env.DB_INSTANCE?.trim() || undefined,
    legacyServerString: '.\\SQLEXPRESS',
  };
}

export function getSqlSettings(): SqlConnectionSettings {
  const { server, instanceName, legacyServerString } = parseServerAndInstance();
  const database = (process.env.DB_NAME || process.env.MSSQL_DATABASE || 'JobPortalDb').trim();
  const user = (process.env.DB_USER || process.env.MSSQL_USER || '').trim();
  const password = process.env.DB_PASSWORD ?? process.env.MSSQL_PASSWORD ?? '';
  const portRaw = process.env.DB_PORT || process.env.MSSQL_PORT;
  const parsedPort = portRaw ? parseInt(portRaw, 10) : 1433;
  const port = instanceName && !portRaw ? undefined : (Number.isFinite(parsedPort) ? parsedPort : 1433);

  const explicitAuthMode = (process.env.DB_AUTH_MODE || '').trim().toLowerCase();
  const authMode: SqlAuthMode =
    explicitAuthMode === 'windows' ||
    (process.platform === 'win32' && !explicitAuthMode && !user && !password)
      ? 'windows'
      : 'sql';

  const odbcDriver = (process.env.MSSQL_ODBC_DRIVER || 'ODBC Driver 17 for SQL Server').trim();
  const encrypt = (process.env.DB_ENCRYPT || 'true').trim().toLowerCase() !== 'false';
  const trustServerCertificate = (process.env.DB_TRUST_SERVER_CERTIFICATE || 'true').trim().toLowerCase() !== 'false';
  const connectionTimeout = Math.max(5000, parseInt(process.env.DB_CONNECTION_TIMEOUT || '30000', 10) || 30000);
  const requestTimeout = Math.max(5000, parseInt(process.env.DB_REQUEST_TIMEOUT || '30000', 10) || 30000);

  return {
    authMode,
    server,
    port,
    instanceName,
    legacyServerString,
    odbcDriver,
    database,
    user,
    password,
    encrypt,
    trustServerCertificate,
    connectionTimeout,
    requestTimeout,
  };
}

function resolveDriverModule(authMode: SqlAuthMode): any {
  if (authMode === 'windows') {
    if (process.platform !== 'win32') {
      throw new Error('Windows Authentication (msnodesqlv8) chỉ hỗ trợ trên Windows. Hãy cấu hình DB_USER và DB_PASSWORD cho Linux/Docker.');
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('mssql/msnodesqlv8');
    } catch {
      throw new Error('Thiếu driver msnodesqlv8 cho Windows Authentication. Hãy chạy npm --prefix server install msnodesqlv8 hoặc cấu hình DB_USER/DB_PASSWORD.');
    }
  }
  return sql;
}

export function buildMssqlConfig(databaseOverride?: string, requestTimeoutOverride?: number): any {
  const settings = getSqlSettings();
  const targetDb = databaseOverride || settings.database;

  if (settings.authMode === 'windows') {
    const connStr =
      process.env.MSSQL_CONNECTION_STRING && targetDb === settings.database
        ? process.env.MSSQL_CONNECTION_STRING
        : `Driver={${settings.odbcDriver}};Server=${settings.legacyServerString};Database=${targetDb};Trusted_Connection=yes;TrustServerCertificate=yes;`;

    return {
      connectionString: connStr,
      connectionTimeout: settings.connectionTimeout,
      requestTimeout: requestTimeoutOverride ?? settings.requestTimeout,
      pool: {
        max: 20,
        min: 2,
        idleTimeoutMillis: 30000,
      },
    };
  }

  if (!settings.user || !settings.password) {
    throw new Error(
      'Thiếu DB_USER hoặc DB_PASSWORD trong biến môi trường / server/.env để kết nối Microsoft SQL Server (Tedious driver).'
    );
  }

  const options: sql.IOptions = {
    encrypt: settings.encrypt,
    trustServerCertificate: settings.trustServerCertificate,
  };
  if (settings.instanceName && !process.env.DB_PORT) {
    options.instanceName = settings.instanceName;
  }

  return {
    server: settings.server,
    ...(settings.port && !options.instanceName ? { port: settings.port } : {}),
    database: targetDb,
    user: settings.user,
    password: settings.password,
    connectionTimeout: settings.connectionTimeout,
    requestTimeout: requestTimeoutOverride ?? settings.requestTimeout,
    pool: {
      max: 20,
      min: 2,
      idleTimeoutMillis: 30000,
    },
    options,
  };
}

export async function createSqlPool(databaseOverride?: string, requestTimeoutOverride?: number): Promise<any> {
  const settings = getSqlSettings();
  const driver = resolveDriverModule(settings.authMode);
  const pool = new driver.ConnectionPool(buildMssqlConfig(databaseOverride, requestTimeoutOverride));
  return pool.connect();
}

/**
 * Convert `?` positional placeholders in SQL statements into named T-SQL parameters (`@arg0`, `@arg1`, ...).
 * Preserves `?` inside single-quoted string literals.
 */
function convertPlaceholders(sqlText: string): string {
  let index = 0;
  let inSingleQuote = false;
  let result = '';

  for (let i = 0; i < sqlText.length; i++) {
    const ch = sqlText[i];
    if (ch === "'") {
      if (inSingleQuote && sqlText[i + 1] === "'") {
        result += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      result += ch;
    } else if (ch === '?' && !inSingleQuote) {
      result += `@arg${index++}`;
    } else {
      result += ch;
    }
  }
  return result;
}

function bindParameters(request: any, driver: any, params: any[] = []): any {
  const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;

  flatParams.forEach((val: any, idx: number) => {
    if (val === undefined || val === null) {
      request.input(`arg${idx}`, driver.NVarChar, null);
    } else if (typeof val === 'number') {
      if (Number.isInteger(val)) {
        request.input(`arg${idx}`, driver.Int, val);
      } else {
        request.input(`arg${idx}`, driver.Float, val);
      }
    } else if (typeof val === 'boolean') {
      request.input(`arg${idx}`, driver.Int, val ? 1 : 0);
    } else if (val instanceof Date) {
      request.input(`arg${idx}`, driver.DateTime2, val);
    } else if (Buffer.isBuffer(val)) {
      request.input(`arg${idx}`, driver.VarBinary(driver.MAX), val);
    } else {
      request.input(`arg${idx}`, driver.NVarChar(driver.MAX), String(val));
    }
  });

  return request;
}

class SqlServerDatabase {
  private pool: any = null;
  private driver: any = sql;

  async init(): Promise<void> {
    if (this.pool?.connected) return;

    const settings = getSqlSettings();
    this.driver = resolveDriverModule(settings.authMode);
    const safeDbName = settings.database.replace(/[^a-zA-Z0-9_]/g, '');

    // 1. Ensure target database exists via master (gracefully continue if restricted e.g. on managed RDS)
    let masterPool: any = null;
    try {
      masterPool = await createSqlPool('master');
      await masterPool.request().query(`
        IF DB_ID(N'${safeDbName}') IS NULL
        BEGIN
          CREATE DATABASE [${safeDbName}];
        END
      `);
    } catch (err: any) {
      console.warn(`⚠️ Không thể kiểm tra/tạo database qua master (${err?.message || err}). Đang thử kết nối trực tiếp vào ${settings.database}...`);
    } finally {
      if (masterPool) {
        await masterPool.close().catch(() => {});
      }
    }

    // 2. Connect persistent pool to target database
    this.pool = await createSqlPool(settings.database);
  }

  private createRequest(params: any[] = []): any {
    if (!this.pool) throw new Error('Database not initialized');
    return bindParameters(this.pool.request(), this.driver, params);
  }

  async all<T = any>(sqlText: string, params: any[] = []): Promise<T[]> {
    const converted = convertPlaceholders(sqlText);
    const req = this.createRequest(params);
    const result = await req.query(converted);
    return (result.recordset || []) as T[];
  }

  async get<T = any>(sqlText: string, params: any[] = []): Promise<T | undefined> {
    const rows = await this.all<T>(sqlText, params);
    return rows[0];
  }

  async run(sqlText: string, params: any[] = []): Promise<{ changes: number }> {
    const converted = convertPlaceholders(sqlText);
    const req = this.createRequest(params);
    const result = await req.query(converted);
    const changes = Array.isArray(result.rowsAffected)
      ? result.rowsAffected.reduce((sum: number, n: number) => sum + n, 0)
      : 0;
    return { changes };
  }

  async exec(sqlText: string): Promise<void> {
    if (!this.pool) throw new Error('Database not initialized');
    await this.pool.request().query(sqlText);
  }

  async withTransaction<T>(fn: (tx: {
    all: <R = any>(sqlText: string, params?: any[]) => Promise<R[]>;
    get: <R = any>(sqlText: string, params?: any[]) => Promise<R | undefined>;
    run: (sqlText: string, params?: any[]) => Promise<{ changes: number }>;
  }) => Promise<T>): Promise<T> {
    if (!this.pool) throw new Error('Database not initialized');
    const driver = this.driver;
    const transaction = new driver.Transaction(this.pool);
    await transaction.begin();
    try {
      const txRunner = {
        all: async <R = any>(sqlText: string, params: any[] = []): Promise<R[]> => {
          const req = bindParameters(new driver.Request(transaction), driver, params);
          const result = await req.query(convertPlaceholders(sqlText));
          return (result.recordset || []) as R[];
        },
        get: async <R = any>(sqlText: string, params: any[] = []): Promise<R | undefined> => {
          const rows = await txRunner.all<R>(sqlText, params);
          return rows[0];
        },
        run: async (sqlText: string, params: any[] = []): Promise<{ changes: number }> => {
          const req = bindParameters(new driver.Request(transaction), driver, params);
          const result = await req.query(convertPlaceholders(sqlText));
          const changes = Array.isArray(result.rowsAffected)
            ? result.rowsAffected.reduce((sum: number, n: number) => sum + n, 0)
            : 0;
          return { changes };
        },
      };
      const output = await fn(txRunner);
      await transaction.commit();
      return output;
    } catch (error) {
      await transaction.rollback().catch(() => {});
      throw error;
    }
  }

  async ping(): Promise<boolean> {
    if (!this.pool || !this.pool.connected) return false;
    try {
      await this.pool.request().query('SELECT 1 AS ok');
      return true;
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.close();
      this.pool = null;
    }
  }

  getPool(): any {
    return this.pool;
  }
}

const db = new SqlServerDatabase();

export async function initializeDatabase(): Promise<void> {
  await db.init();
  const settings = getSqlSettings();

  await db.exec(`
    IF OBJECT_ID(N'dbo.users', N'U') IS NULL
    CREATE TABLE dbo.users (
      id NVARCHAR(64) PRIMARY KEY,
      email NVARCHAR(255) NOT NULL UNIQUE,
      password_hash NVARCHAR(255) NOT NULL,
      role NVARCHAR(20) NOT NULL CHECK (role IN ('candidate', 'employer', 'admin')),
      status NVARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked')),
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.profiles', N'U') IS NULL
    CREATE TABLE dbo.profiles (
      id NVARCHAR(64) PRIMARY KEY,
      user_id NVARCHAR(64) NOT NULL UNIQUE FOREIGN KEY REFERENCES dbo.users(id) ON DELETE CASCADE,
      full_name NVARCHAR(255) NOT NULL DEFAULT '',
      phone NVARCHAR(50) DEFAULT '',
      avatar NVARCHAR(500) DEFAULT '',
      cv_url NVARCHAR(500) DEFAULT '',
      bio NVARCHAR(MAX) DEFAULT '',
      skills NVARCHAR(MAX) DEFAULT '[]',
      experience NVARCHAR(MAX) DEFAULT '[]',
      location NVARCHAR(255) DEFAULT ''
    );

    IF OBJECT_ID(N'dbo.companies', N'U') IS NULL
    CREATE TABLE dbo.companies (
      id NVARCHAR(64) PRIMARY KEY,
      user_id NVARCHAR(64) NOT NULL UNIQUE FOREIGN KEY REFERENCES dbo.users(id) ON DELETE CASCADE,
      company_name NVARCHAR(255) NOT NULL,
      logo NVARCHAR(500) DEFAULT '',
      website NVARCHAR(500) DEFAULT '',
      description NVARCHAR(MAX) DEFAULT '',
      location NVARCHAR(255) DEFAULT '',
      size NVARCHAR(100) DEFAULT '',
      industry NVARCHAR(255) DEFAULT '',
      is_premium INT DEFAULT 0,
      premium_plan NVARCHAR(50) DEFAULT 'free',
      premium_until NVARCHAR(50) NULL,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.categories', N'U') IS NULL
    CREATE TABLE dbo.categories (
      id NVARCHAR(64) PRIMARY KEY,
      name NVARCHAR(255) NOT NULL,
      slug NVARCHAR(255) NOT NULL UNIQUE,
      icon NVARCHAR(100) DEFAULT 'Briefcase',
      job_count INT DEFAULT 0
    );

    IF OBJECT_ID(N'dbo.jobs', N'U') IS NULL
    CREATE TABLE dbo.jobs (
      id NVARCHAR(64) PRIMARY KEY,
      company_id NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES dbo.companies(id) ON DELETE CASCADE,
      category_id NVARCHAR(64) NULL FOREIGN KEY REFERENCES dbo.categories(id),
      title NVARCHAR(500) NOT NULL,
      description NVARCHAR(MAX) NOT NULL,
      requirements NVARCHAR(MAX) DEFAULT '',
      salary_min INT DEFAULT 0,
      salary_max INT DEFAULT 0,
      location NVARCHAR(255) DEFAULT '',
      job_type NVARCHAR(50) NOT NULL DEFAULT 'full-time' CHECK (job_type IN ('full-time', 'part-time', 'remote', 'contract', 'internship')),
      level NVARCHAR(50) DEFAULT 'junior' CHECK (level IN ('intern', 'junior', 'middle', 'senior', 'lead', 'manager')),
      status NVARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'hidden', 'expired')),
      deadline NVARCHAR(50) NULL,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
      updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.applications', N'U') IS NULL
    CREATE TABLE dbo.applications (
      id NVARCHAR(64) PRIMARY KEY,
      job_id NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES dbo.jobs(id) ON DELETE CASCADE,
      candidate_id NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES dbo.users(id),
      cv_file NVARCHAR(500) DEFAULT '',
      cover_letter NVARCHAR(MAX) DEFAULT '',
      status NVARCHAR(50) NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'reviewing', 'interview', 'accepted', 'rejected')),
      applied_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.candidate_resumes', N'U') IS NULL
    CREATE TABLE dbo.candidate_resumes (
      id NVARCHAR(64) PRIMARY KEY,
      candidate_id NVARCHAR(64) NULL,
      file_name NVARCHAR(255) NULL,
      file_type NVARCHAR(100) NULL,
      parsed_text NVARCHAR(MAX) NULL,
      document_data VARBINARY(MAX) NULL,
      metadata NVARCHAR(MAX) NULL,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.recruitment_audit_logs', N'U') IS NULL
    CREATE TABLE dbo.recruitment_audit_logs (
      id NVARCHAR(64) PRIMARY KEY,
      event_type NVARCHAR(100) NOT NULL,
      actor_id NVARCHAR(64) NULL,
      ip_address NVARCHAR(100) NULL,
      user_agent NVARCHAR(500) NULL,
      details NVARCHAR(MAX) NULL,
      payload VARBINARY(MAX) NULL,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.ai_conversations', N'U') IS NULL
    CREATE TABLE dbo.ai_conversations (
      id NVARCHAR(64) PRIMARY KEY,
      user_id NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES dbo.users(id) ON DELETE CASCADE,
      title NVARCHAR(255) NOT NULL DEFAULT N'Cuộc trò chuyện mới',
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
      updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.ai_messages', N'U') IS NULL
    CREATE TABLE dbo.ai_messages (
      id NVARCHAR(64) PRIMARY KEY,
      conversation_id NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES dbo.ai_conversations(id) ON DELETE CASCADE,
      role NVARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
      content NVARCHAR(MAX) NOT NULL,
      recommended_job_ids NVARCHAR(MAX) DEFAULT '[]',
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.ai_cv_analyses', N'U') IS NULL
    CREATE TABLE dbo.ai_cv_analyses (
      id NVARCHAR(64) PRIMARY KEY,
      user_id NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES dbo.users(id) ON DELETE CASCADE,
      job_id NVARCHAR(64) NULL,
      source_file_name NVARCHAR(255) NOT NULL DEFAULT '',
      extracted_text NVARCHAR(MAX) NOT NULL,
      analysis_json NVARCHAR(MAX) NOT NULL,
      consent_confirmed INT NOT NULL DEFAULT 1,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.ai_job_recommendations', N'U') IS NULL
    CREATE TABLE dbo.ai_job_recommendations (
      id NVARCHAR(64) PRIMARY KEY,
      user_id NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES dbo.users(id) ON DELETE CASCADE,
      preferences_json NVARCHAR(MAX) NOT NULL DEFAULT '{}',
      recommendations_json NVARCHAR(MAX) NOT NULL,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.ai_interview_sessions', N'U') IS NULL
    CREATE TABLE dbo.ai_interview_sessions (
      id NVARCHAR(64) PRIMARY KEY,
      user_id NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES dbo.users(id) ON DELETE CASCADE,
      job_id NVARCHAR(64) NULL,
      role_title NVARCHAR(255) NOT NULL,
      industry NVARCHAR(255) NOT NULL DEFAULT '',
      level NVARCHAR(50) NOT NULL DEFAULT 'junior',
      questions_json NVARCHAR(MAX) NOT NULL DEFAULT '[]',
      answers_json NVARCHAR(MAX) NOT NULL DEFAULT '[]',
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
      updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.ai_candidate_evaluations', N'U') IS NULL
    CREATE TABLE dbo.ai_candidate_evaluations (
      id NVARCHAR(64) PRIMARY KEY,
      application_id NVARCHAR(64) NOT NULL UNIQUE FOREIGN KEY REFERENCES dbo.applications(id) ON DELETE CASCADE,
      company_id NVARCHAR(64) NOT NULL,
      evaluated_by NVARCHAR(64) NOT NULL,
      evaluation_json NVARCHAR(MAX) NOT NULL,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
      updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF OBJECT_ID(N'dbo.premium_payments', N'U') IS NULL
    CREATE TABLE dbo.premium_payments (
      id NVARCHAR(64) PRIMARY KEY,
      order_code NVARCHAR(50) NOT NULL UNIQUE,
      company_id NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES dbo.companies(id) ON DELETE CASCADE,
      user_id NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES dbo.users(id),
      plan_id NVARCHAR(50) NOT NULL CHECK (plan_id IN ('pro', 'vip')),
      plan_name NVARCHAR(255) NOT NULL,
      duration_months INT NOT NULL DEFAULT 1,
      amount INT NOT NULL,
      payment_method NVARCHAR(50) NOT NULL DEFAULT 'vietqr' CHECK (payment_method IN ('vietqr', 'momo_qr', 'vnpay_qr')),
      status NVARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'waiting_verification', 'paid', 'rejected', 'cancelled', 'expired')),
      transfer_note NVARCHAR(255) NOT NULL,
      qr_payload NVARCHAR(MAX) DEFAULT '',
      bank_code NVARCHAR(50) DEFAULT '',
      account_number NVARCHAR(100) DEFAULT '',
      account_name NVARCHAR(255) DEFAULT '',
      transaction_ref NVARCHAR(255) DEFAULT '',
      admin_note NVARCHAR(500) DEFAULT '',
      paid_at DATETIME2 NULL,
      verified_by NVARCHAR(64) NULL,
      expires_at DATETIME2 NOT NULL,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
      updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
  `);

  // Auto-bootstrap database from snapshot.json if fresh/empty
  try {
    const userCountRow = await db.get<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM dbo.users');
    if ((userCountRow?.cnt || 0) === 0) {
      await bootstrapFromSnapshot();
    }
  } catch (err) {
    console.error('⚠️ Auto-bootstrap snapshot warning:', err);
  }

  // Apply non-destructive additive tables, columns & performance indexes
  await applyExtendedSchema(db);

  // Optional 2GB database expansion (disabled by default in production to protect AWS disk/RAM)
  if (process.env.AUTO_SEED_2GB === 'true' && process.env._SEEDING_2GB !== '1') {
    try {
      const mdfRow = await db.get<{ used_mb: number; size_mb: number }>(
        "SELECT CAST(FILEPROPERTY(name, 'SpaceUsed') * 8.0 / 1024 AS FLOAT) AS used_mb, CAST(size * 8.0 / 1024 AS FLOAT) AS size_mb FROM sys.database_files WHERE type_desc = 'ROWS'"
      );
      if ((mdfRow?.used_mb || 0) < 2048 || (mdfRow?.size_mb || 0) < 2048) {
        process.env._SEEDING_2GB = '1';
        const { ensureDatabase2GB } = require('../seedLargeSqlServerDb');
        await ensureDatabase2GB();
      }
    } catch (err) {
      console.error('⚠️ AUTO_SEED_2GB warning:', err);
    }
  }

  // Ensure FPT Software demo account keeps VIP Premium status
  try {
    await db.exec(`
      UPDATE dbo.companies
      SET is_premium = 1, premium_plan = 'vip', premium_until = '2028-12-31 23:59:59'
      WHERE (company_name LIKE N'%FPT%' OR user_id IN (SELECT id FROM dbo.users WHERE email = 'fpt@jobportal.com'))
        AND (is_premium IS NULL OR is_premium = 0);
    `);
  } catch {
    // ignore if tables are empty
  }

  const targetDesc =
    settings.authMode === 'windows'
      ? `${settings.legacyServerString} / ${settings.database} (Windows Auth)`
      : `${settings.server}${settings.port ? ':' + settings.port : ''} / ${settings.database} (Tedious SQL Auth)`;
  console.log(`✅ Connected to SQL Server (${targetDesc})`);
}

export async function closeDatabase(): Promise<void> {
  await db.close();
}

function toSqlDate(val: any): string | null {
  if (!val) return null;
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) {
    return s.replace(' ', 'T');
  }
  return s;
}

async function bootstrapFromSnapshot(): Promise<void> {
  const snapshotPath = path.resolve(__dirname, '..', '..', 'data', 'snapshot.json');
  if (!fs.existsSync(snapshotPath)) {
    console.log('ℹ️ Không tìm thấy snapshot.json để nạp dữ liệu tự động.');
    return;
  }

  console.log('🌱 Phát hiện Database trống -> Đang tự động nạp dữ liệu từ snapshot.json...');
  const raw = fs.readFileSync(snapshotPath, 'utf8');
  const snapshot = JSON.parse(raw);

  for (const u of snapshot.users || []) {
    await db.run(
      'INSERT INTO dbo.users (id, email, password_hash, role, status, created_at) VALUES (?, ?, ?, ?, ?, COALESCE(?, SYSUTCDATETIME()))',
      [u.id, u.email, u.password_hash, u.role, u.status || 'active', toSqlDate(u.created_at)]
    );
  }

  for (const p of snapshot.profiles || []) {
    await db.run(
      `INSERT INTO dbo.profiles (id, user_id, full_name, phone, avatar, cv_url, bio, skills, experience, location)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.id,
        p.user_id,
        p.full_name || '',
        p.phone || '',
        p.avatar || '',
        p.cv_url || '',
        p.bio || '',
        p.skills || '[]',
        p.experience || '[]',
        p.location || '',
      ]
    );
  }

  for (const c of snapshot.companies || []) {
    await db.run(
      `INSERT INTO dbo.companies (id, user_id, company_name, logo, website, description, location, size, industry, is_premium, premium_plan, premium_until, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, SYSUTCDATETIME()))`,
      [
        c.id,
        c.user_id,
        c.company_name,
        c.logo || '',
        c.website || '',
        c.description || '',
        c.location || '',
        c.size || '',
        c.industry || '',
        c.is_premium ? 1 : 0,
        c.premium_plan || 'free',
        c.premium_until || null,
        toSqlDate(c.created_at),
      ]
    );
  }

  for (const cat of snapshot.categories || []) {
    await db.run(
      'INSERT INTO dbo.categories (id, name, slug, icon, job_count) VALUES (?, ?, ?, ?, ?)',
      [cat.id, cat.name, cat.slug, cat.icon || 'Briefcase', cat.job_count || 0]
    );
  }

  for (const j of snapshot.jobs || []) {
    await db.run(
      `INSERT INTO dbo.jobs (id, company_id, category_id, title, description, requirements, salary_min, salary_max, location, job_type, level, status, deadline, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, SYSUTCDATETIME()), COALESCE(?, SYSUTCDATETIME()))`,
      [
        j.id,
        j.company_id,
        j.category_id || null,
        j.title,
        j.description,
        j.requirements || '',
        j.salary_min || 0,
        j.salary_max || 0,
        j.location || '',
        j.job_type || 'full-time',
        j.level || 'junior',
        j.status || 'pending',
        j.deadline || null,
        toSqlDate(j.created_at),
        toSqlDate(j.updated_at),
      ]
    );
  }

  for (const a of snapshot.applications || []) {
    await db.run(
      `INSERT INTO dbo.applications (id, job_id, candidate_id, cv_file, cover_letter, status, applied_at)
       VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, SYSUTCDATETIME()))`,
      [
        a.id,
        a.job_id,
        a.candidate_id,
        a.cv_file || '',
        a.cover_letter || '',
        a.status || 'received',
        toSqlDate(a.applied_at),
      ]
    );
  }

  await db.exec(`
    UPDATE c
    SET c.job_count = (
      SELECT COUNT(*) FROM dbo.jobs j WHERE j.category_id = c.id AND j.status = 'approved'
    )
    FROM dbo.categories c;
  `);

  console.log(
    `✅ Tự động khôi phục thành công: ${snapshot.users?.length || 0} tài khoản, ${snapshot.companies?.length || 0} doanh nghiệp, ${snapshot.jobs?.length || 0} tin tuyển dụng, ${snapshot.applications?.length || 0} hồ sơ ứng tuyển!`
  );
}

export { db, sql };
