import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { createSqlPool, getSqlSettings, initializeDatabase, sql } from './config/database';

const TARGET_USED_MB = 2160; // ~2.11 GB real data pages -> .mdf file >= 2.15 GB

const RESUME_TEMPLATES = [
  `Họ và tên: Nguyễn Hoàng Long
Vị trí ứng tuyển: Senior Fullstack Engineer (React, Node.js, Cloud)
Kinh nghiệm: 6 năm phát triển hệ thống tài chính phân tán, kiến trúc Microservices và tối ưu cơ sở dữ liệu lớn.
Kỹ năng cốt lõi: JavaScript, TypeScript, ReactJS, Next.js, Node.js, SQL Server, Docker, Kubernetes, Redis, Kafka.
Chứng chỉ: AWS Certified Solutions Architect Professional, Certified Kubernetes Administrator (CKA).`,

  `Họ và tên: Trần Thị Mai Phương
Vị trí ứng tuyển: Lead DevOps / Site Reliability Engineer
Kinh nghiệm: 8 năm xây dựng và vận hành hạ tầng Cloud Hybrid, hệ thống CI/CD đa môi trường cho các tập đoàn ngân hàng.
Kỹ năng: Linux, Terraform, Ansible, Jenkins, GitLab CI, ArgoCD, Prometheus, Grafana, SQL Server AlwaysOn.
Thành tích: Đảm bảo SLA 99.99% qua các chiến dịch cao điểm.`,

  `Họ và tên: Lê Văn Tuấn
Vị trí ứng tuyển: Data Engineer / Machine Learning Ops
Kinh nghiệm: 5 năm xây dựng Data Pipeline, Data Lakehouse và xử lý luồng dữ liệu thời gian thực (Real-time Streaming).
Kỹ năng: Python, PySpark, Apache Airflow, Kafka, SQL Server BI, ClickHouse, Docker, MLflow.`,
];

const AUDIT_EVENT_TYPES = [
  'USER_LOGIN_SUCCESS',
  'JOB_APPLICATION_SUBMITTED',
  'RESUME_PARSED_ATS',
  'EMPLOYER_VIP_UPGRADED',
  'SEARCH_QUERY_INDEXED',
  'SYSTEM_BACKUP_COMPLETED',
  'SECURITY_TOKEN_REFRESH',
];

async function getDbMetrics(pool: any) {
  const res = await pool.request().query(`
    SELECT
      name,
      type_desc,
      CAST(size * 8.0 / 1024 AS DECIMAL(12, 2)) AS size_mb,
      CAST(FILEPROPERTY(name, 'SpaceUsed') * 8.0 / 1024 AS DECIMAL(12, 2)) AS used_mb,
      physical_name
    FROM sys.database_files;
  `);
  const rows = res.recordset as any[];
  const mdf = rows.find((r) => r.type_desc === 'ROWS');
  const ldf = rows.find((r) => r.type_desc === 'LOG');
  return { mdf, ldf };
}

export async function ensureDatabase2GB(): Promise<void> {
  const dbName = getSqlSettings().database;
  console.log('==============================================================');
  console.log('🚀 NẠP DỮ LIỆU ĐẠT >= 2 GB CHO MICROSOFT SQL SERVER (' + dbName + ')');
  console.log('==============================================================');

  await initializeDatabase();

  const pool = await createSqlPool(dbName, 180000);

  try {
    let { mdf, ldf } = await getDbMetrics(pool);
    console.log(
      `📊 Dung lượng ban đầu -> .mdf: ${mdf.size_mb} MB (used: ${mdf.used_mb} MB) | .ldf: ${ldf.size_mb} MB`
    );

    if (Number(mdf.used_mb) >= TARGET_USED_MB && Number(mdf.size_mb) >= 2048) {
      console.log(`✅ File .mdf đã đạt >= 2 GB (${mdf.size_mb} MB). Không cần nạp thêm.`);
      return;
    }

    // Fetch real candidate IDs from dbo.users
    const candRes = await pool.request().query("SELECT id FROM dbo.users WHERE role = 'candidate'");
    const candidateIds: string[] = (candRes.recordset || []).map((r: any) => r.id);
    if (candidateIds.length === 0) {
      candidateIds.push(uuidv4());
    }

    // Ensure at least 16 seed rows of 2 MB each exist in dbo.candidate_resumes
    const countRes = await pool.request().query('SELECT COUNT(*) AS cnt FROM dbo.candidate_resumes');
    const existingResumes = Number(countRes.recordset[0].cnt || 0);

    if (existingResumes < 16) {
      console.log('📦 Đang khởi tạo các bản ghi CV mẫu dung lượng lớn (2 MB / bản ghi)...');
      const chunkBytes = 2 * 1024 * 1024; // 2 MB
      for (let i = existingResumes; i < 16; i++) {
        const pdfHeader = Buffer.from(`%PDF-1.4\n% Seed Resume Document #${i + 1}\n`);
        const payload = Buffer.concat([pdfHeader, crypto.randomBytes(chunkBytes - pdfHeader.length)]);
        const candId = candidateIds[i % candidateIds.length];
        const resumeId = uuidv4();
        const req = pool.request();
        req.input('id', sql.NVarChar(64), resumeId);
        req.input('candId', sql.NVarChar(64), candId);
        req.input('fileName', sql.NVarChar(255), `CV_Archive_${i + 1}_${resumeId.slice(0, 6)}.pdf`);
        req.input('fileType', sql.NVarChar(100), 'application/pdf');
        req.input('parsedText', sql.NVarChar(sql.MAX), RESUME_TEMPLATES[i % RESUME_TEMPLATES.length]);
        req.input('docData', sql.VarBinary(sql.MAX), payload);
        req.input(
          'meta',
          sql.NVarChar(sql.MAX),
          JSON.stringify({ score: 85 + (i % 15), verified: true, engine: 'SQL Server 2025' })
        );
        await req.query(`
          INSERT INTO dbo.candidate_resumes (id, candidate_id, file_name, file_type, parsed_text, document_data, metadata)
          VALUES (@id, @candId, @fileName, @fileType, @parsedText, @docData, @meta)
        `);
      }

      // Also seed initial audit logs (128 KB payload each x 16 rows)
      for (let i = 0; i < 16; i++) {
        const req = pool.request();
        req.input('id', sql.NVarChar(64), uuidv4());
        req.input('eventType', sql.NVarChar(100), AUDIT_EVENT_TYPES[i % AUDIT_EVENT_TYPES.length]);
        req.input('actorId', sql.NVarChar(64), candidateIds[i % candidateIds.length]);
        req.input('ip', sql.NVarChar(100), `192.168.10.${(i % 200) + 1}`);
        req.input('ua', sql.NVarChar(500), 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0');
        req.input('details', sql.NVarChar(sql.MAX), `Initial SQL Server audit log entry #${i + 1}`);
        req.input('payload', sql.VarBinary(sql.MAX), crypto.randomBytes(128 * 1024));
        await req.query(`
          INSERT INTO dbo.recruitment_audit_logs (id, event_type, actor_id, ip_address, user_agent, details, payload)
          VALUES (@id, @eventType, @actorId, @ip, @ua, @details, @payload)
        `);
      }
      await pool.request().query('CHECKPOINT;');
    }

    // Replicate inside SQL Server engine in ~32 MB batches (16 rows x 2 MB) until Target reached
    let batch = 0;
    const startTime = Date.now();
    console.log(`⏳ Đang ghi dữ liệu vào ${dbName}.mdf... Mục tiêu >= ${TARGET_USED_MB} MB (~2.11 GB)`);

    while (Number(mdf.used_mb) < TARGET_USED_MB) {
      batch++;
      await pool.request().query(`
        INSERT INTO dbo.candidate_resumes (id, candidate_id, file_name, file_type, parsed_text, document_data, metadata)
        SELECT TOP 16
          CONVERT(NVARCHAR(64), NEWID()),
          candidate_id,
          CONCAT('CV_', LEFT(CONVERT(NVARCHAR(36), NEWID()), 8), '.pdf'),
          file_type,
          parsed_text,
          document_data,
          metadata
        FROM dbo.candidate_resumes
        ORDER BY created_at ASC;

        INSERT INTO dbo.recruitment_audit_logs (id, event_type, actor_id, ip_address, user_agent, details, payload)
        SELECT TOP 16
          CONVERT(NVARCHAR(64), NEWID()),
          event_type,
          actor_id,
          ip_address,
          user_agent,
          CONCAT('Audit batch #${batch} - ', LEFT(CONVERT(NVARCHAR(36), NEWID()), 8)),
          payload
        FROM dbo.recruitment_audit_logs
        ORDER BY created_at ASC;

        CHECKPOINT;
      `);

      ({ mdf, ldf } = await getDbMetrics(pool));
      const pct = Math.min(100, (Number(mdf.used_mb) / TARGET_USED_MB) * 100).toFixed(1);
      const gbSize = (Number(mdf.size_mb) / 1024).toFixed(2);
      const gbUsed = (Number(mdf.used_mb) / 1024).toFixed(2);
      process.stdout.write(
        `\r👉 Tiến độ: ${pct}% | .mdf size: ${mdf.size_mb} MB (${gbSize} GB) | used: ${mdf.used_mb} MB (${gbUsed} GB) | Lô: ${batch}`
      );
    }

    console.log('\n🧹 Đang tối ưu kích thước file log (.ldf)...');
    const logLogicalName = (ldf?.name || `${dbName}_log`).replace(/'/g, "''");
    await pool.request().query(`
      CHECKPOINT;
      DBCC SHRINKFILE (N'${logLogicalName}', 32) WITH NO_INFOMSGS;
    `);

    ({ mdf, ldf } = await getDbMetrics(pool));
    const totals = await pool.request().query(`
      SELECT
        (SELECT COUNT(*) FROM dbo.candidate_resumes) AS resumes_count,
        (SELECT COUNT(*) FROM dbo.recruitment_audit_logs) AS audits_count;
    `);

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log('==============================================================');
    console.log('🎉 HOÀN TẤT NẠP DỮ LIỆU >= 2 GB CHO SQL SERVER!');
    console.log(`📁 File .mdf: ${mdf.physical_name}`);
    console.log(`📦 Dung lượng .mdf: ${mdf.size_mb} MB (${(Number(mdf.size_mb) / 1024).toFixed(2)} GB) | Data Used: ${mdf.used_mb} MB`);
    console.log(`📝 Dung lượng .ldf: ${ldf.size_mb} MB`);
    console.log(
      `📊 Tổng bản ghi phụ thêm: ${totals.recordset[0].resumes_count} CVs + ${totals.recordset[0].audits_count} Audit Logs`
    );
    console.log(`⏱️ Thời gian thực thi: ${elapsed} giây`);
    console.log('==============================================================');
  } finally {
    await pool.close();
  }
}

if (require.main === module) {
  ensureDatabase2GB()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Lỗi khi nạp dữ liệu lớn cho SQL Server:', err);
      process.exit(1);
    });
}
