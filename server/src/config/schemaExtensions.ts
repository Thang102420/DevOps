export interface SqlExecutor {
  exec(sqlText: string): Promise<void>;
}

/**
 * Additive SQL Server schema extensions & performance indexes.
 * Non-destructive: safe to run repeatedly on existing production/development databases.
 */
export async function applyExtendedSchema(db: SqlExecutor): Promise<void> {
  // Batch 1: Additive columns on existing tables + new domain tables
  await db.exec(`
    IF COL_LENGTH('dbo.users', 'is_simulated') IS NULL
      ALTER TABLE dbo.users ADD is_simulated BIT NOT NULL CONSTRAINT DF_users_is_simulated DEFAULT 0;

    IF COL_LENGTH('dbo.profiles', 'education') IS NULL
      ALTER TABLE dbo.profiles ADD education NVARCHAR(255) NULL;

    IF COL_LENGTH('dbo.profiles', 'major') IS NULL
      ALTER TABLE dbo.profiles ADD major NVARCHAR(255) NULL;

    IF COL_LENGTH('dbo.profiles', 'expected_salary') IS NULL
      ALTER TABLE dbo.profiles ADD expected_salary INT NULL;

    IF COL_LENGTH('dbo.profiles', 'employer_company_id') IS NULL
      ALTER TABLE dbo.profiles ADD employer_company_id NVARCHAR(64) NULL;

    IF COL_LENGTH('dbo.profiles', 'is_simulated') IS NULL
      ALTER TABLE dbo.profiles ADD is_simulated BIT NOT NULL CONSTRAINT DF_profiles_is_simulated DEFAULT 0;

    IF COL_LENGTH('dbo.companies', 'is_simulated') IS NULL
      ALTER TABLE dbo.companies ADD is_simulated BIT NOT NULL CONSTRAINT DF_companies_is_simulated DEFAULT 0;

    IF COL_LENGTH('dbo.categories', 'is_simulated') IS NULL
      ALTER TABLE dbo.categories ADD is_simulated BIT NOT NULL CONSTRAINT DF_categories_is_simulated DEFAULT 0;

    IF COL_LENGTH('dbo.jobs', 'views_count') IS NULL
      ALTER TABLE dbo.jobs ADD views_count INT NOT NULL CONSTRAINT DF_jobs_views_count DEFAULT 0;

    IF COL_LENGTH('dbo.jobs', 'skills') IS NULL
      ALTER TABLE dbo.jobs ADD skills NVARCHAR(MAX) NULL;

    IF COL_LENGTH('dbo.jobs', 'is_simulated') IS NULL
      ALTER TABLE dbo.jobs ADD is_simulated BIT NOT NULL CONSTRAINT DF_jobs_is_simulated DEFAULT 0;

    IF COL_LENGTH('dbo.applications', 'is_simulated') IS NULL
      ALTER TABLE dbo.applications ADD is_simulated BIT NOT NULL CONSTRAINT DF_applications_is_simulated DEFAULT 0;

    IF COL_LENGTH('dbo.candidate_resumes', 'is_simulated') IS NULL
      ALTER TABLE dbo.candidate_resumes ADD is_simulated BIT NOT NULL CONSTRAINT DF_candidate_resumes_is_simulated DEFAULT 0;

    IF OBJECT_ID('dbo.saved_jobs', 'U') IS NULL
    CREATE TABLE dbo.saved_jobs (
      id NVARCHAR(64) NOT NULL PRIMARY KEY,
      user_id NVARCHAR(64) NOT NULL,
      job_id NVARCHAR(64) NOT NULL,
      is_simulated BIT NOT NULL CONSTRAINT DF_saved_jobs_is_simulated DEFAULT 0,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
      CONSTRAINT UQ_saved_jobs_user_job UNIQUE (user_id, job_id),
      FOREIGN KEY (user_id) REFERENCES dbo.users(id) ON DELETE CASCADE,
      FOREIGN KEY (job_id) REFERENCES dbo.jobs(id)
    );

    IF OBJECT_ID('dbo.notifications', 'U') IS NULL
    CREATE TABLE dbo.notifications (
      id NVARCHAR(64) NOT NULL PRIMARY KEY,
      user_id NVARCHAR(64) NOT NULL,
      type NVARCHAR(50) NOT NULL DEFAULT 'system',
      title NVARCHAR(255) NOT NULL,
      message NVARCHAR(1000) NOT NULL,
      link NVARCHAR(500) NULL,
      is_read BIT NOT NULL CONSTRAINT DF_notifications_is_read DEFAULT 0,
      is_simulated BIT NOT NULL CONSTRAINT DF_notifications_is_simulated DEFAULT 0,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
      FOREIGN KEY (user_id) REFERENCES dbo.users(id) ON DELETE CASCADE
    );

    IF OBJECT_ID('dbo.job_views', 'U') IS NULL
    CREATE TABLE dbo.job_views (
      id NVARCHAR(64) NOT NULL PRIMARY KEY,
      job_id NVARCHAR(64) NOT NULL,
      user_id NVARCHAR(64) NULL,
      session_key NVARCHAR(100) NULL,
      source NVARCHAR(50) NOT NULL DEFAULT 'web',
      is_simulated BIT NOT NULL CONSTRAINT DF_job_views_is_simulated DEFAULT 0,
      viewed_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
      FOREIGN KEY (job_id) REFERENCES dbo.jobs(id) ON DELETE CASCADE
    );
  `);

  // Batch 2: Nonclustered performance indexes (compiled after Batch 1 alters complete)
  await db.exec(`
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_users_role_created' AND object_id = OBJECT_ID('dbo.users'))
      CREATE NONCLUSTERED INDEX IX_users_role_created ON dbo.users(role, created_at DESC) INCLUDE (status);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_users_created_at' AND object_id = OBJECT_ID('dbo.users'))
      CREATE NONCLUSTERED INDEX IX_users_created_at ON dbo.users(created_at DESC) INCLUDE (role, status);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_companies_premium_created' AND object_id = OBJECT_ID('dbo.companies'))
      CREATE NONCLUSTERED INDEX IX_companies_premium_created ON dbo.companies(is_premium DESC, created_at DESC) INCLUDE (company_name, industry, location);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_jobs_status_created' AND object_id = OBJECT_ID('dbo.jobs'))
      CREATE NONCLUSTERED INDEX IX_jobs_status_created ON dbo.jobs(status, created_at DESC) INCLUDE (company_id, category_id, location, job_type, level, salary_min, salary_max, views_count, deadline);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_jobs_company_status_created' AND object_id = OBJECT_ID('dbo.jobs'))
      CREATE NONCLUSTERED INDEX IX_jobs_company_status_created ON dbo.jobs(company_id, status, created_at DESC) INCLUDE (category_id, views_count, deadline);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_jobs_category_status' AND object_id = OBJECT_ID('dbo.jobs'))
      CREATE NONCLUSTERED INDEX IX_jobs_category_status ON dbo.jobs(category_id, status);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_jobs_created_at' AND object_id = OBJECT_ID('dbo.jobs'))
      CREATE NONCLUSTERED INDEX IX_jobs_created_at ON dbo.jobs(created_at DESC) INCLUDE (status, company_id, category_id, views_count);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_applications_job_status_applied' AND object_id = OBJECT_ID('dbo.applications'))
      CREATE NONCLUSTERED INDEX IX_applications_job_status_applied ON dbo.applications(job_id, status, applied_at DESC) INCLUDE (candidate_id);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_applications_candidate_applied' AND object_id = OBJECT_ID('dbo.applications'))
      CREATE NONCLUSTERED INDEX IX_applications_candidate_applied ON dbo.applications(candidate_id, applied_at DESC) INCLUDE (job_id, status);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_applications_applied_status' AND object_id = OBJECT_ID('dbo.applications'))
      CREATE NONCLUSTERED INDEX IX_applications_applied_status ON dbo.applications(applied_at DESC, status) INCLUDE (job_id, candidate_id);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_applications_job_candidate' AND object_id = OBJECT_ID('dbo.applications'))
      CREATE NONCLUSTERED INDEX IX_applications_job_candidate ON dbo.applications(job_id, candidate_id);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_jobs_status_deadline' AND object_id = OBJECT_ID('dbo.jobs'))
      CREATE NONCLUSTERED INDEX IX_jobs_status_deadline ON dbo.jobs(status, deadline) INCLUDE (company_id, category_id, views_count);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_profiles_user_details' AND object_id = OBJECT_ID('dbo.profiles'))
      CREATE NONCLUSTERED INDEX IX_profiles_user_details ON dbo.profiles(user_id) INCLUDE (full_name, location, expected_salary);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_saved_jobs_user_created' AND object_id = OBJECT_ID('dbo.saved_jobs'))
      CREATE NONCLUSTERED INDEX IX_saved_jobs_user_created ON dbo.saved_jobs(user_id, created_at DESC) INCLUDE (job_id);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_saved_jobs_job_id' AND object_id = OBJECT_ID('dbo.saved_jobs'))
      CREATE NONCLUSTERED INDEX IX_saved_jobs_job_id ON dbo.saved_jobs(job_id);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_notifications_user_read_created' AND object_id = OBJECT_ID('dbo.notifications'))
      CREATE NONCLUSTERED INDEX IX_notifications_user_read_created ON dbo.notifications(user_id, is_read, created_at DESC);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_job_views_job_viewed' AND object_id = OBJECT_ID('dbo.job_views'))
      CREATE NONCLUSTERED INDEX IX_job_views_job_viewed ON dbo.job_views(job_id, viewed_at DESC);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_job_views_viewed_at' AND object_id = OBJECT_ID('dbo.job_views'))
      CREATE NONCLUSTERED INDEX IX_job_views_viewed_at ON dbo.job_views(viewed_at DESC) INCLUDE (job_id);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_candidate_resumes_cand_created' AND object_id = OBJECT_ID('dbo.candidate_resumes'))
      CREATE NONCLUSTERED INDEX IX_candidate_resumes_cand_created ON dbo.candidate_resumes(candidate_id, created_at DESC);
  `);

  // Batch 3: Admin AI Analysis & Audit History (non-duplicate additive table)
  await db.exec(`
    IF OBJECT_ID('dbo.ai_admin_analyses', 'U') IS NULL
    CREATE TABLE dbo.ai_admin_analyses (
      id NVARCHAR(64) NOT NULL PRIMARY KEY,
      analysis_type NVARCHAR(50) NOT NULL,
      target_type NVARCHAR(50) NULL,
      target_id NVARCHAR(64) NULL,
      target_label NVARCHAR(255) NULL,
      performed_by NVARCHAR(64) NOT NULL,
      ai_mode NVARCHAR(30) NOT NULL DEFAULT 'llm',
      provider NVARCHAR(30) NULL,
      model NVARCHAR(80) NULL,
      score INT NULL,
      recommendation NVARCHAR(60) NULL,
      summary NVARCHAR(1000) NULL,
      signals_json NVARCHAR(MAX) NOT NULL,
      outcome_status NVARCHAR(60) NULL,
      created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ai_admin_analyses_type_target' AND object_id = OBJECT_ID('dbo.ai_admin_analyses'))
      CREATE NONCLUSTERED INDEX IX_ai_admin_analyses_type_target ON dbo.ai_admin_analyses(analysis_type, target_id, created_at DESC);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ai_admin_analyses_actor' AND object_id = OBJECT_ID('dbo.ai_admin_analyses'))
      CREATE NONCLUSTERED INDEX IX_ai_admin_analyses_actor ON dbo.ai_admin_analyses(performed_by, created_at DESC);
  `);
}
