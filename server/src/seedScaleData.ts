import bcrypt from 'bcryptjs';
import { db, initializeDatabase } from './config/database';
import {
  DOMAIN_SPECS,
  COMPANY_SIZES,
  JOB_TYPES,
  JOB_LEVELS,
  VN_SURNAMES,
  VN_MIDDLES_MALE,
  VN_MIDDLES_FEMALE,
  VN_GIVEN_MALE,
  VN_GIVEN_FEMALE,
  buildCompanySvgLogo,
  createRng,
  deterministicUuid,
  formatSqlDateOnly,
  pickSubset,
  pickWeightedCity,
  randomDateInRange,
  salaryRangeForLevel,
  stripVietnamese,
} from './data/vietnameseDataGenerators';

const TARGETS = {
  categories: 42,
  companies: 350,
  employers: 600,
  candidates: 15000,
  jobs: 3500,
  resumes: 8500,
  applications: 32000,
  savedJobs: 14000,
  jobViews: 150000,
  notifications: 22000,
};

type TxLike = {
  run: (sqlText: string, params?: any[]) => Promise<{ changes: number }>;
};

function formatSqlLiteral(val: any): string {
  if (val === undefined || val === null) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  if (typeof val === 'boolean') return val ? '1' : '0';
  if (val instanceof Date) {
    return `CONVERT(DATETIME2, '${val.toISOString().slice(0, 23)}', 126)`;
  }
  return `N'${String(val).replace(/'/g, "''")}'`;
}

async function batchInsert(
  tx: TxLike,
  table: string,
  columns: string[],
  rows: any[][],
  logLabel?: string
): Promise<number> {
  if (rows.length === 0) return 0;
  // SQL Server VALUES supports up to 1,000 rows per INSERT; 500 rows with zero ODBC bound params runs 30x faster
  const batchSize = 500;
  const colList = columns.join(', ');

  let inserted = 0;
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const tuples = chunk.map((r) => `(${r.map(formatSqlLiteral).join(', ')})`).join(',\n');
    await tx.run(`INSERT INTO ${table} (${colList}) VALUES\n${tuples}`);
    inserted += chunk.length;
    if (logLabel && (inserted % 5000 === 0 || inserted === rows.length)) {
      console.log(`   -> ${logLabel}: ${inserted.toLocaleString('vi-VN')} / ${rows.length.toLocaleString('vi-VN')}`);
    }
  }
  return inserted;
}

async function transactionalChunkInsert(
  table: string,
  columns: string[],
  rows: any[][],
  logLabel: string,
  txChunkSize = 3000
): Promise<void> {
  if (rows.length === 0) return;
  for (let start = 0; start < rows.length; start += txChunkSize) {
    const slice = rows.slice(start, start + txChunkSize);
    await db.withTransaction(async (tx) => {
      await batchInsert(tx, table, columns, slice);
    });
    const done = Math.min(rows.length, start + slice.length);
    console.log(`   -> ${logLabel}: ${done.toLocaleString('vi-VN')} / ${rows.length.toLocaleString('vi-VN')}`);
  }
}

function getDomainKeyFromSlugOrName(slug: string, name: string): string {
  const txt = `${slug} ${name}`.toLowerCase();
  if (/it|software|backend|frontend|mobile|data|ai|devops|qa|cyber|product|code|cong nghe/.test(txt)) return 'it';
  if (/marketing|seo|brand|content|truyen thong/.test(txt)) return 'marketing';
  if (/sales|kinh doanh|ecommerce|business-dev|commerce/.test(txt)) return 'sales';
  if (/finance|tai chinh|ke toan|audit|bank|accounting/.test(txt)) return 'finance';
  if (/hr|nhan su|talent|c&b|compensation|admin-office|hanh chinh/.test(txt)) return 'hr';
  if (/design|thiet ke|graphic|architecture|ui-ux/.test(txt)) return 'design';
  if (/education|giao duc|giang day|edtech|english/.test(txt)) return 'education';
  if (/logistics|supply-chain|xuat nhap khau|kho van/.test(txt)) return 'logistics';
  if (/engineering|co khi|dien|tu dong hoa|xay dung|mechanical|electrical|construction/.test(txt)) return 'engineering';
  return 'other';
}

export async function seedScaleData(): Promise<void> {
  const startMs = Date.now();
  console.log('==================================================================');
  console.log('🚀 NÂNG CẤP QUY MÔ DỮ LIỆU TOÀN HỆ THỐNG TUYỂN DỤNG (SQL SERVER)');
  console.log('==================================================================');

  await initializeDatabase();

  const rng = createRng(20261202);
  const now = new Date();
  const historyStart = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
  const simulatedPasswordHash = await bcrypt.hash('Demo@123456', 10);

  // Snapshot baseline counts
  const baseline = await db.get<any>(`
    SELECT
      (SELECT COUNT(*) FROM dbo.users) AS totalUsers,
      (SELECT COUNT(*) FROM dbo.users WHERE role = 'candidate') AS candidates,
      (SELECT COUNT(*) FROM dbo.users WHERE role = 'employer') AS employers,
      (SELECT COUNT(*) FROM dbo.companies) AS companies,
      (SELECT COUNT(*) FROM dbo.categories) AS categories,
      (SELECT COUNT(*) FROM dbo.jobs) AS jobs,
      (SELECT COUNT(*) FROM dbo.candidate_resumes) AS resumes,
      (SELECT COUNT(*) FROM dbo.applications) AS applications,
      (SELECT COUNT(*) FROM dbo.saved_jobs) AS savedJobs,
      (SELECT COUNT(*) FROM dbo.job_views) AS jobViews,
      (SELECT COUNT(*) FROM dbo.notifications) AS notifications
  `);

  console.log('📊 Hiện trạng ban đầu:', baseline);

  // ------------------------------------------------------------------
  // 1. CATEGORIES (Target: 42 total, keeping existing 8 intact)
  // ------------------------------------------------------------------
  const existingCats = await db.all<{ id: string; name: string; slug: string }>('SELECT id, name, slug FROM dbo.categories');
  const existingSlugs = new Set(existingCats.map((c) => c.slug));
  const categoryRowsToInsert: any[][] = [];

  for (const domain of DOMAIN_SPECS) {
    for (const cat of domain.categories) {
      if (existingSlugs.has(cat.slug)) continue;
      if (existingCats.length + categoryRowsToInsert.length >= TARGETS.categories) break;
      const catId = deterministicUuid(`sim-cat-${cat.slug}`);
      categoryRowsToInsert.push([catId, cat.name, cat.slug, cat.icon, 0, 1]);
      existingSlugs.add(cat.slug);
    }
  }

  if (categoryRowsToInsert.length > 0) {
    await db.withTransaction(async (tx) => {
      await batchInsert(tx, 'dbo.categories', ['id', 'name', 'slug', 'icon', 'job_count', 'is_simulated'], categoryRowsToInsert, 'Ngành nghề');
    });
  }

  const allCategories = await db.all<{ id: string; name: string; slug: string }>('SELECT id, name, slug FROM dbo.categories');
  const categoriesWithDomain = allCategories.map((c) => ({
    ...c,
    domainKey: getDomainKeyFromSlugOrName(c.slug, c.name),
  }));

  // ------------------------------------------------------------------
  // 2. EMPLOYERS & COMPANIES (Targets: 260 companies, 360 employers)
  // ------------------------------------------------------------------
  const existingUsers = await db.all<{ id: string; email: string; role: string; created_at: Date }>('SELECT id, email, role, created_at FROM dbo.users');
  const existingEmails = new Set(existingUsers.map((u) => u.email.toLowerCase()));
  const existingUserIds = new Set(existingUsers.map((u) => u.id));

  const existingCompanies = await db.all<{ id: string; user_id: string; company_name: string; industry: string; is_premium: number; created_at: Date }>(
    'SELECT id, user_id, company_name, industry, is_premium, created_at FROM dbo.companies'
  );
  const existingCompanyNames = new Set(existingCompanies.map((c) => c.company_name.toLowerCase()));

  const companiesNeeded = Math.max(0, TARGETS.companies - existingCompanies.length);
  const currentEmployersCount = existingUsers.filter((u) => u.role === 'employer').length;
  const employersNeeded = Math.max(companiesNeeded, TARGETS.employers - currentEmployersCount);

  const empUsersRows: any[][] = [];
  const empProfileRows: any[][] = [];
  const companyRows: any[][] = [];
  const generatedCompanyPool: { id: string; company_name: string; industry: string; domainKey: string; location: string; is_premium: number; created_at: Date; ownerUserId: string }[] = [];

  for (const ec of existingCompanies) {
    generatedCompanyPool.push({
      id: ec.id,
      company_name: ec.company_name,
      industry: ec.industry || 'Công nghệ thông tin',
      domainKey: getDomainKeyFromSlugOrName('', ec.industry || 'it'),
      location: 'TP. Hồ Chí Minh',
      is_premium: Number(ec.is_premium || 0),
      created_at: new Date(ec.created_at),
      ownerUserId: ec.user_id,
    });
  }

  let empSeq = 1;
  while (empUsersRows.length < employersNeeded) {
    const email = `hr.recruiter${empSeq}@employer.jobportal.demo`;
    const userId = deterministicUuid(`sim-emp-${empSeq}`);
    empSeq++;
    if (existingEmails.has(email) || existingUserIds.has(userId)) continue;
    existingEmails.add(email);
    existingUserIds.add(userId);

    const isFemale = rng() < 0.62;
    const surname = VN_SURNAMES[Math.floor(rng() * VN_SURNAMES.length)];
    const mid = isFemale
      ? VN_MIDDLES_FEMALE[Math.floor(rng() * VN_MIDDLES_FEMALE.length)]
      : VN_MIDDLES_MALE[Math.floor(rng() * VN_MIDDLES_MALE.length)];
    const given = isFemale
      ? VN_GIVEN_FEMALE[Math.floor(rng() * VN_GIVEN_FEMALE.length)]
      : VN_GIVEN_MALE[Math.floor(rng() * VN_GIVEN_MALE.length)];
    const fullName = `${surname} ${mid} ${given}`;
    const phone = `0${['90', '91', '98', '32', '88'][empSeq % 5]}00${String(10000 + (empSeq % 89999))}`;
    const city = pickWeightedCity(rng);
    const createdAt = randomDateInRange(historyStart, new Date(now.getTime() - 12 * 24 * 60 * 60 * 1000), rng, 0.95);

    empUsersRows.push([userId, email, simulatedPasswordHash, 'employer', 'active', 1, createdAt]);

    if (companyRows.length < companiesNeeded) {
      const domain = DOMAIN_SPECS[(companyRows.length) % DOMAIN_SPECS.length];
      let companyName = '';
      let attempts = 0;
      while (!companyName || existingCompanyNames.has(companyName.toLowerCase())) {
        const prefix = domain.companyPrefixes[(companyRows.length + attempts) % domain.companyPrefixes.length];
        const suffix = domain.companySuffixes[(Math.floor((companyRows.length + attempts) / domain.companyPrefixes.length) + attempts) % domain.companySuffixes.length];
        const regionTag = attempts > 0 ? ` ${['Miền Nam', 'Miền Bắc', 'Miền Trung', 'Global', 'Group', 'Asia', '247', 'Plus', 'Pro', 'Hub'][attempts % 10]} ${attempts}` : '';
        const legalForm = ['Công ty CP', 'TNHH', 'Tập đoàn', ''][attempts % 4];
        companyName = `${legalForm ? legalForm + ' ' : ''}${prefix} ${suffix}${regionTag}`.trim();
        attempts++;
      }
      existingCompanyNames.add(companyName.toLowerCase());

      const compId = deterministicUuid(`sim-comp-${companyName}`);
      const isVip = rng() < 0.22 ? 1 : 0;
      const vipPlans = ['vip', 'vip_quarterly', 'vip_yearly'];
      const vipPlan = isVip ? vipPlans[Math.floor(rng() * vipPlans.length)] : null;
      const vipUntil = isVip ? '2027-12-31' : null;
      const slugHost = stripVietnamese(companyName).toLowerCase().replace(/\s+/g, '').slice(0, 22) || 'company';
      const logo = buildCompanySvgLogo(companyName, companyRows.length + 1);
      const size = COMPANY_SIZES[Math.floor(rng() * COMPANY_SIZES.length)];
      const compCity = city === 'Remote' ? 'TP. Hồ Chí Minh' : city;
      const desc = `${companyName} là doanh nghiệp hoạt động nổi bật trong lĩnh vực ${domain.categories[0].name} tại ${compCity} với quy mô ${size}. Doanh nghiệp chú trọng đầu tư công nghệ hiện đại, quy trình làm việc minh bạch và lộ trình phát triển nhân sự dài hạn.`;

      companyRows.push([
        compId,
        userId,
        companyName,
        logo,
        `https://${slugHost}.demo.vn`,
        desc,
        compCity,
        size,
        domain.categories[0].name,
        isVip,
        vipPlan,
        vipUntil,
        1,
        createdAt,
      ]);

      generatedCompanyPool.push({
        id: compId,
        company_name: companyName,
        industry: domain.categories[0].name,
        domainKey: domain.domainKey,
        location: compCity,
        is_premium: isVip,
        created_at: createdAt,
        ownerUserId: userId,
      });

      empProfileRows.push([
        deterministicUuid(`sim-emp-prof-${userId}`),
        userId,
        fullName,
        phone,
        `HR Manager tại ${companyName}`,
        '["Tuyển dụng","Quản trị nhân sự","Phỏng vấn năng lực"]',
        '[]',
        compCity,
        compId,
        1,
      ]);
    } else {
      // Secondary HR recruiter linked to a larger company
      const parentComp = generatedCompanyPool[empSeq % generatedCompanyPool.length];
      empProfileRows.push([
        deterministicUuid(`sim-emp-prof-${userId}`),
        userId,
        fullName,
        phone,
        `Talent Acquisition Specialist tại ${parentComp.company_name}`,
        '["IT Sourcing","Headhunting","Employer Branding"]',
        '[]',
        parentComp.location,
        parentComp.id,
        1,
      ]);
    }
  }

  if (empUsersRows.length > 0) {
    await db.withTransaction(async (tx) => {
      await batchInsert(
        tx,
        'dbo.users',
        ['id', 'email', 'password_hash', 'role', 'status', 'is_simulated', 'created_at'],
        empUsersRows,
        'Tài khoản NTD'
      );
      await batchInsert(
        tx,
        'dbo.companies',
        ['id', 'user_id', 'company_name', 'logo', 'website', 'description', 'location', 'size', 'industry', 'is_premium', 'premium_plan', 'premium_until', 'is_simulated', 'created_at'],
        companyRows,
        'Công ty'
      );
      await batchInsert(
        tx,
        'dbo.profiles',
        ['id', 'user_id', 'full_name', 'phone', 'bio', 'skills', 'experience', 'location', 'employer_company_id', 'is_simulated'],
        empProfileRows,
        'Hồ sơ NTD'
      );
    });
  }

  // ------------------------------------------------------------------
  // 3. CANDIDATES (Target: 6,500)
  // ------------------------------------------------------------------
  const existingCandidates = existingUsers.filter((u) => u.role === 'candidate');
  const candidatesNeeded = Math.max(0, TARGETS.candidates - existingCandidates.length);

  const candUsersRows: any[][] = [];
  const candProfileRows: any[][] = [];
  const candidatePool: { id: string; full_name: string; domainKey: string; city: string; created_at: Date; hasCv: boolean }[] = [];

  for (const ec of existingCandidates) {
    candidatePool.push({
      id: ec.id,
      full_name: 'Ứng viên hệ thống',
      domainKey: 'it',
      city: 'TP. Hồ Chí Minh',
      created_at: new Date(ec.created_at),
      hasCv: true,
    });
  }

  let candSeq = 1;
  while (candUsersRows.length < candidatesNeeded) {
    const userId = deterministicUuid(`sim-cand-${candSeq}`);
    const isFemale = rng() < 0.46;
    const surname = VN_SURNAMES[Math.floor(rng() * VN_SURNAMES.length)];
    const mid = isFemale
      ? VN_MIDDLES_FEMALE[Math.floor(rng() * VN_MIDDLES_FEMALE.length)]
      : VN_MIDDLES_MALE[Math.floor(rng() * VN_MIDDLES_MALE.length)];
    const given = isFemale
      ? VN_GIVEN_FEMALE[Math.floor(rng() * VN_GIVEN_FEMALE.length)]
      : VN_GIVEN_MALE[Math.floor(rng() * VN_GIVEN_MALE.length)];
    const fullName = `${surname} ${mid} ${given}`;
    const handle = stripVietnamese(fullName).toLowerCase().replace(/\s+/g, '.');
    const email = `${handle}.${candSeq}@candidate.jobportal.demo`;
    candSeq++;

    if (existingEmails.has(email) || existingUserIds.has(userId)) continue;
    existingEmails.add(email);
    existingUserIds.add(userId);

    const domain = DOMAIN_SPECS[Math.floor(rng() * DOMAIN_SPECS.length)];
    const city = pickWeightedCity(rng);
    const createdAt = randomDateInRange(historyStart, new Date(now.getTime() - 2 * 60 * 60 * 1000), rng, 0.95);
    const phone = `0${['90', '91', '98', '97', '32', '35', '70', '88'][candSeq % 8]}00${String(10000 + (candSeq % 89999))}`;
    const education = domain.educations[Math.floor(rng() * domain.educations.length)];
    const major = domain.majors[Math.floor(rng() * domain.majors.length)];
    const skills = pickSubset(domain.skills, 4, 7, rng);
    const expYears = Math.floor(rng() * 8);
    const expEntries = expYears === 0 ? [] : [
      {
        company: `${domain.companyPrefixes[candSeq % domain.companyPrefixes.length]} ${domain.companySuffixes[candSeq % domain.companySuffixes.length]}`,
        position: domain.roles[candSeq % domain.roles.length],
        from: `${2026 - Math.min(6, expYears)}-03`,
        to: 'Hiện tại',
        description: `Tham gia triển khai dự án ${domain.specializations[candSeq % domain.specializations.length]} sử dụng ${skills.slice(0, 3).join(', ')}.`,
      },
    ];
    const expectedSalary = (8 + expYears * 5 + Math.floor(rng() * 8)) * 1_000_000;
    const hasCv = rng() < 0.72;
    const cvUrl = hasCv ? `/uploads/simulated/cv_${userId.slice(0, 8)}.pdf` : null;
    const bio = `Ứng viên chuyên ngành ${major} (${expYears} năm kinh nghiệm), định hướng phát triển chuyên sâu về ${skills.slice(0, 3).join(', ')} tại ${city}.`;

    candUsersRows.push([userId, email, simulatedPasswordHash, 'candidate', rng() < 0.985 ? 'active' : 'blocked', 1, createdAt]);
    candProfileRows.push([
      deterministicUuid(`sim-cand-prof-${userId}`),
      userId,
      fullName,
      phone,
      cvUrl,
      bio,
      JSON.stringify(skills),
      JSON.stringify(expEntries),
      city,
      education,
      major,
      expectedSalary,
      1,
    ]);

    candidatePool.push({
      id: userId,
      full_name: fullName,
      domainKey: domain.domainKey,
      city,
      created_at: createdAt,
      hasCv,
    });
  }

  if (candUsersRows.length > 0) {
    await transactionalChunkInsert(
      'dbo.users',
      ['id', 'email', 'password_hash', 'role', 'status', 'is_simulated', 'created_at'],
      candUsersRows,
      'Tài khoản Ứng viên',
      3000
    );
    await transactionalChunkInsert(
      'dbo.profiles',
      ['id', 'user_id', 'full_name', 'phone', 'cv_url', 'bio', 'skills', 'experience', 'location', 'education', 'major', 'expected_salary', 'is_simulated'],
      candProfileRows,
      'Hồ sơ Ứng viên',
      3000
    );
  }

  // ------------------------------------------------------------------
  // 4. JOBS (Target: 1,500)
  // ------------------------------------------------------------------
  const existingJobs = await db.all<{ id: string; company_id: string; category_id: string | null; title: string; status: string; deadline: string | null; created_at: Date }>(
    'SELECT id, company_id, category_id, title, status, deadline, created_at FROM dbo.jobs'
  );
  const existingJobTitlesPerComp = new Set(existingJobs.map((j) => `${j.company_id}:${j.title.toLowerCase()}`));
  const existingJobIds = new Set(existingJobs.map((j) => j.id));
  const jobsNeeded = Math.max(0, TARGETS.jobs - existingJobs.length);

  const flagshipCompanies = generatedCompanyPool.filter((c) => existingCompanies.some((ec) => ec.id === c.id && c.is_premium));
  const fptComp = generatedCompanyPool.find((c) => c.company_name.toLowerCase().includes('fpt'));

  const jobRows: any[][] = [];
  const allJobPool: {
    id: string;
    company_id: string;
    category_id: string | null;
    domainKey: string;
    title: string;
    status: string;
    deadline: string | null;
    created_at: Date;
    isVipCompany: boolean;
    popularityWeight: number;
  }[] = [];

  for (const ej of existingJobs) {
    const comp = generatedCompanyPool.find((c) => c.id === ej.company_id);
    const cat = categoriesWithDomain.find((c) => c.id === ej.category_id);
    allJobPool.push({
      id: ej.id,
      company_id: ej.company_id,
      category_id: ej.category_id,
      domainKey: cat?.domainKey || comp?.domainKey || 'it',
      title: ej.title,
      status: ej.status,
      deadline: ej.deadline,
      created_at: new Date(ej.created_at),
      isVipCompany: Boolean(comp?.is_premium),
      popularityWeight: (fptComp && ej.company_id === fptComp.id ? 6.0 : comp?.is_premium ? 2.2 : 1.0) * (1 + rng() * 2.5),
    });
  }

  let jobSeq = 1;
  while (jobRows.length < jobsNeeded) {
    let jobId = deterministicUuid(`sim-job-${jobSeq}`);
    while (existingJobIds.has(jobId)) {
      jobSeq++;
      jobId = deterministicUuid(`sim-job-${jobSeq}`);
    }
    existingJobIds.add(jobId);

    // Ensure flagship demo accounts (especially FPT Software) have rich job & expired coverage too
    let comp = generatedCompanyPool[Math.floor(rng() * generatedCompanyPool.length)];
    if (fptComp && jobRows.length < Math.min(320, Math.floor(jobsNeeded * 0.22))) {
      comp = fptComp;
    } else if (flagshipCompanies.length > 0 && jobRows.length < Math.floor(jobsNeeded * 0.36)) {
      comp = flagshipCompanies[jobRows.length % flagshipCompanies.length];
    }
    const domain = DOMAIN_SPECS.find((d) => d.domainKey === comp.domainKey) || DOMAIN_SPECS[0];
    const domainCats = categoriesWithDomain.filter((c) => c.domainKey === domain.domainKey);
    const cat = domainCats.length > 0
      ? domainCats[Math.floor(rng() * domainCats.length)]
      : categoriesWithDomain[Math.floor(rng() * categoriesWithDomain.length)];

    const level = JOB_LEVELS[Math.floor(rng() * JOB_LEVELS.length)];
    const jobType = JOB_TYPES[Math.floor(rng() * JOB_TYPES.length)];
    const role = domain.roles[Math.floor(rng() * domain.roles.length)];
    const spec = domain.specializations[Math.floor(rng() * domain.specializations.length)];
    const ctx = domain.workContexts[Math.floor(rng() * domain.workContexts.length)];
    const city = rng() < 0.55 ? comp.location : pickWeightedCity(rng);
    const levelLabel = level === 'intern' ? 'Intern' : level === 'junior' ? 'Junior' : level === 'middle' ? 'Middle' : level === 'senior' ? 'Senior' : level === 'lead' ? 'Team Lead' : 'Manager';

    let title = `${levelLabel} ${role} (${spec} - ${ctx})`;
    if (existingJobTitlesPerComp.has(`${comp.id}:${title.toLowerCase()}`)) {
      title = `${levelLabel} ${role} - ${city} (#${jobSeq})`;
    }
    existingJobTitlesPerComp.add(`${comp.id}:${title.toLowerCase()}`);

    const statusRoll = rng();
    let status: 'approved' | 'expired' | 'pending' | 'hidden' | 'rejected' = 'approved';
    if (statusRoll >= 0.68 && statusRoll < 0.84) status = 'expired';
    else if (statusRoll >= 0.84 && statusRoll < 0.92) status = 'pending';
    else if (statusRoll >= 0.92 && statusRoll < 0.97) status = 'hidden';
    else if (statusRoll >= 0.97) status = 'rejected';

    const compCreatedMs = comp.created_at.getTime();
    let createdAt: Date;
    let deadlineStr: string;

    if (status === 'expired') {
      const yesterdayMs = now.getTime() - 24 * 60 * 60 * 1000;
      if (compCreatedMs < yesterdayMs - 5 * 24 * 60 * 60 * 1000) {
        const maxExpiredStart = new Date(yesterdayMs - 5 * 24 * 60 * 60 * 1000);
        createdAt = randomDateInRange(new Date(compCreatedMs), maxExpiredStart, rng, 0.95);
        const deadlineDate = new Date(
          Math.min(yesterdayMs, createdAt.getTime() + (4 + Math.floor(rng() * 40)) * 24 * 60 * 60 * 1000)
        );
        deadlineStr = formatSqlDateOnly(deadlineDate);
      } else {
        const minValidStart = new Date(Math.min(compCreatedMs, yesterdayMs - 24 * 60 * 60 * 1000));
        createdAt = randomDateInRange(minValidStart, new Date(yesterdayMs - 3600 * 1000), rng, 1.0);
        deadlineStr = formatSqlDateOnly(new Date(yesterdayMs));
      }
    } else if (status === 'pending') {
      const recentStart = new Date(Math.max(compCreatedMs, now.getTime() - 21 * 24 * 60 * 60 * 1000));
      createdAt = randomDateInRange(recentStart, now, rng, 1.3);
      const futureDeadline = new Date(now.getTime() + (20 + Math.floor(rng() * 60)) * 24 * 60 * 60 * 1000);
      deadlineStr = formatSqlDateOnly(futureDeadline);
    } else {
      const safeStart = new Date(Math.min(compCreatedMs, now.getTime() - 5 * 24 * 60 * 60 * 1000));
      createdAt = randomDateInRange(safeStart, new Date(now.getTime() - 6 * 60 * 60 * 1000), rng, 0.95);
      const futureDeadline = new Date(now.getTime() + (10 + Math.floor(rng() * 140)) * 24 * 60 * 60 * 1000);
      deadlineStr = formatSqlDateOnly(futureDeadline);
    }

    const reqSkills = pickSubset(domain.skills, 3, 6, rng);
    const [salaryMin, salaryMax] = salaryRangeForLevel(level, domain.domainKey, rng);
    const description = [
      `Vị trí ${role} (${levelLabel}) tại ${comp.company_name} phụ trách mảng ${spec} theo định hướng ${ctx}.`,
      `- Phối hợp cùng đội ngũ chuyên môn thiết kế, tối ưu và vận hành các giải pháp thuộc hệ sinh thái ${comp.industry}.`,
      `- Chủ động sử dụng bộ kỹ năng ${reqSkills.join(', ')} nhằm nâng cao hiệu suất công việc và chất lượng sản phẩm.`,
      `- Tham gia đánh giá chất lượng định kỳ, cải tiến quy trình và đề xuất sáng kiến mới cho phòng ban.`,
    ].join('\n');

    const requirements = [
      `- Tốt nghiệp chuyên ngành ${domain.majors[0]} hoặc lĩnh vực tương đương.`,
      `- Nắm vững kỹ năng: ${reqSkills.join(', ')}.`,
      `- Kinh nghiệm phù hợp với cấp bậc ${levelLabel}, tư duy phân tích vấn đề tốt và giao tiếp chủ động.`,
      `- Ưu tiên ứng viên có kinh nghiệm thực chiến với các dự án quy mô ${comp.industry}.`,
    ].join('\n');

    // jobId already reserved above
    jobSeq++;

    jobRows.push([
      jobId,
      comp.id,
      cat.id,
      title,
      description,
      requirements,
      salaryMin,
      salaryMax,
      city,
      jobType,
      level,
      status,
      deadlineStr,
      0,
      JSON.stringify(reqSkills),
      1,
      createdAt,
      createdAt,
    ]);

    allJobPool.push({
      id: jobId,
      company_id: comp.id,
      category_id: cat.id,
      domainKey: domain.domainKey,
      title,
      status,
      deadline: deadlineStr,
      created_at: createdAt,
      isVipCompany: Boolean(comp.is_premium),
      popularityWeight: (fptComp && comp.id === fptComp.id ? 6.5 : comp.is_premium ? 2.4 : 1.0) * (0.5 + rng() * 2.5),
    });
  }

  if (jobRows.length > 0) {
    await db.withTransaction(async (tx) => {
      await batchInsert(
        tx,
        'dbo.jobs',
        ['id', 'company_id', 'category_id', 'title', 'description', 'requirements', 'salary_min', 'salary_max', 'location', 'job_type', 'level', 'status', 'deadline', 'views_count', 'skills', 'is_simulated', 'created_at', 'updated_at'],
        jobRows,
        'Tin tuyển dụng'
      );
    });
  }

  // ------------------------------------------------------------------
  // 5. CV RESUMES (Target: 5,600 — lightweight metadata without BLOB bloat)
  // ------------------------------------------------------------------
  const existingResumeRows = await db.all<{ id: string }>('SELECT id FROM dbo.candidate_resumes');
  const existingResumeIds = new Set(existingResumeRows.map((r) => r.id));
  const resumesNeeded = Math.max(0, TARGETS.resumes - existingResumeRows.length);
  const resumeRows: any[][] = [];

  let resumeSeq = 1;
  for (let i = 1; i <= resumesNeeded; i++) {
    let resumeId = deterministicUuid(`sim-resume-${resumeSeq}`);
    while (existingResumeIds.has(resumeId)) {
      resumeSeq++;
      resumeId = deterministicUuid(`sim-resume-${resumeSeq}`);
    }
    existingResumeIds.add(resumeId);
    resumeSeq++;

    const cand = candidatePool[(i * 7) % candidatePool.length];
    const domain = DOMAIN_SPECS.find((d) => d.domainKey === cand.domainKey) || DOMAIN_SPECS[0];
    const skills = pickSubset(domain.skills, 4, 6, rng);
    const slugName = stripVietnamese(cand.full_name).replace(/\s+/g, '_') || 'UngVien';
    const roleHint = stripVietnamese(domain.roles[i % domain.roles.length]).replace(/\s+/g, '_').slice(0, 28);
    const createdAt = randomDateInRange(cand.created_at, now, rng, 1.1);
    const parsedText = `Họ tên: ${cand.full_name}\nVị trí mục tiêu: ${domain.roles[i % domain.roles.length]}\nĐịa điểm: ${cand.city}\nKỹ năng nổi bật: ${skills.join(', ')}\nHọc vấn: ${domain.educations[i % domain.educations.length]} - Chuyên ngành ${domain.majors[i % domain.majors.length]}.`;
    const metadata = JSON.stringify({
      skills,
      major: domain.majors[i % domain.majors.length],
      education: domain.educations[i % domain.educations.length],
      targetRole: domain.roles[i % domain.roles.length],
      simulated: true,
    });

    resumeRows.push([
      resumeId,
      cand.id,
      `CV_${slugName}_${roleHint}.pdf`,
      'application/pdf',
      parsedText,
      metadata,
      1,
      createdAt,
    ]);
  }

  if (resumeRows.length > 0) {
    await db.withTransaction(async (tx) => {
      await batchInsert(
        tx,
        'dbo.candidate_resumes',
        ['id', 'candidate_id', 'file_name', 'file_type', 'parsed_text', 'metadata', 'is_simulated', 'created_at'],
        resumeRows,
        'Hồ sơ CV'
      );
    });
  }

  // ------------------------------------------------------------------
  // 6. APPLICATIONS (Target: 14,000, strictly eligible jobs & unique pairs)
  // ------------------------------------------------------------------
  const existingApps = await db.all<{ id: string; job_id: string; candidate_id: string }>('SELECT id, job_id, candidate_id FROM dbo.applications');
  const existingAppIds = new Set(existingApps.map((a) => a.id));
  const appPairSet = new Set(existingApps.map((a) => `${a.job_id}:${a.candidate_id}`));
  const existingAppCountByJob = new Map<string, number>();
  for (const a of existingApps) {
    existingAppCountByJob.set(a.job_id, (existingAppCountByJob.get(a.job_id) || 0) + 1);
  }

  const eligibleJobs = allJobPool.filter((j) => ['approved', 'expired', 'hidden'].includes(j.status));
  // Create candidate buckets by domain for semantic matching (~65% domain match)
  const candByDomain = new Map<string, typeof candidatePool>();
  for (const c of candidatePool) {
    const arr = candByDomain.get(c.domainKey) || [];
    arr.push(c);
    candByDomain.set(c.domainKey, arr);
  }

  const appsNeeded = Math.max(0, TARGETS.applications - existingApps.length);
  const appRows: any[][] = [];

  // Build weighted job picker array so popular/VIP jobs organically have higher application volume
  const totalWeight = eligibleJobs.reduce((s, j) => s + j.popularityWeight, 0);
  const jobCumWeights: number[] = [];
  let running = 0;
  for (const j of eligibleJobs) {
    running += j.popularityWeight / totalWeight;
    jobCumWeights.push(running);
  }
  const pickWeightedEligibleJob = () => {
    const r = rng();
    let lo = 0;
    let hi = jobCumWeights.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (jobCumWeights[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    return eligibleJobs[lo];
  };

  let appSeq = 1;
  let guard = 0;
  const maxGuard = appsNeeded * 12 + 5000;
  const sampleAppsForNotifications: { id: string; jobId: string; jobTitle: string; companyId: string; ownerUserId: string; candidateId: string; status: string; appliedAt: Date }[] = [];

  const companyById = new Map(generatedCompanyPool.map((c) => [c.id, c]));

  while (appRows.length < appsNeeded && guard < maxGuard) {
    guard++;
    const job = pickWeightedEligibleJob();
    const sameDomainList = candByDomain.get(job.domainKey);
    const useDomainMatch = sameDomainList && sameDomainList.length > 0 && rng() < 0.65;
    const cand = useDomainMatch
      ? sameDomainList[Math.floor(rng() * sameDomainList.length)]
      : candidatePool[Math.floor(rng() * candidatePool.length)];

    const pairKey = `${job.id}:${cand.id}`;
    if (appPairSet.has(pairKey)) continue;
    appPairSet.add(pairKey);

    const jobDeadlineEnd = job.deadline ? new Date(`${job.deadline}T23:59:59Z`) : now;
    const endBound = new Date(Math.min(now.getTime(), jobDeadlineEnd.getTime()));
    const startBound = new Date(Math.min(endBound.getTime() - 60000, Math.max(job.created_at.getTime(), cand.created_at.getTime())));
    const appliedAt = randomDateInRange(startBound, endBound, rng, 1.35);

    const ageDays = (now.getTime() - appliedAt.getTime()) / (24 * 60 * 60 * 1000);
    const sRoll = rng();
    let status: 'received' | 'reviewing' | 'interview' | 'accepted' | 'rejected';
    if (ageDays <= 10) {
      if (sRoll < 0.45) status = 'received';
      else if (sRoll < 0.80) status = 'reviewing';
      else if (sRoll < 0.94) status = 'interview';
      else status = 'rejected';
    } else {
      if (sRoll < 0.16) status = 'received';
      else if (sRoll < 0.44) status = 'reviewing';
      else if (sRoll < 0.69) status = 'interview';
      else if (sRoll < 0.84) status = 'accepted';
      else status = 'rejected';
    }

    let appId = deterministicUuid(`sim-app-${appSeq}`);
    while (existingAppIds.has(appId)) {
      appSeq++;
      appId = deterministicUuid(`sim-app-${appSeq}`);
    }
    existingAppIds.add(appId);
    appSeq++;
    const cvFile = `/uploads/simulated/cv_${cand.id.slice(0, 8)}.pdf`;
    const coverLetter = `Kính gửi Quý công ty, tôi rất quan tâm đến vị trí ${job.title} và mong muốn đóng góp năng lực chuyên môn của mình vào sự phát triển của đội ngũ.`;

    appRows.push([appId, job.id, cand.id, cvFile, coverLetter, status, 1, appliedAt]);
    existingAppCountByJob.set(job.id, (existingAppCountByJob.get(job.id) || 0) + 1);

    if (sampleAppsForNotifications.length < 7000) {
      const comp = companyById.get(job.company_id);
      if (comp) {
        sampleAppsForNotifications.push({
          id: appId,
          jobId: job.id,
          jobTitle: job.title,
          companyId: comp.id,
          ownerUserId: comp.ownerUserId,
          candidateId: cand.id,
          status,
          appliedAt,
        });
      }
    }
  }

  if (appRows.length > 0) {
    await transactionalChunkInsert(
      'dbo.applications',
      ['id', 'job_id', 'candidate_id', 'cv_file', 'cover_letter', 'status', 'is_simulated', 'applied_at'],
      appRows,
      'Lượt ứng tuyển',
      4500
    );
  }

  // ------------------------------------------------------------------
  // 7. SAVED JOBS (Target: 7,200)
  // ------------------------------------------------------------------
  const existingSaved = await db.all<{ id: string; user_id: string; job_id: string }>('SELECT id, user_id, job_id FROM dbo.saved_jobs');
  const existingSavedIds = new Set(existingSaved.map((s) => s.id));
  const savedSet = new Set(existingSaved.map((s) => `${s.user_id}:${s.job_id}`));
  const savedNeeded = Math.max(0, TARGETS.savedJobs - existingSaved.length);
  const savedRows: any[][] = [];

  let saveSeq = 1;
  // Ensure existing demo candidates also have a few saved jobs for interactive UI demos
  existingCandidates.slice(0, 15).forEach((ec, cIdx) => {
    for (let k = 0; k < 4 && savedRows.length < savedNeeded; k++) {
      const job = eligibleJobs[(k * 17 + cIdx * 13) % eligibleJobs.length];
      const pairKey = `${ec.id}:${job.id}`;
      if (savedSet.has(pairKey)) continue;
      savedSet.add(pairKey);
      const createdAt = randomDateInRange(job.created_at, now, rng, 1.5);
      savedRows.push([deterministicUuid(`sim-save-demo-${ec.id}-${job.id}`), ec.id, job.id, 1, createdAt]);
    }
  });
  guard = 0;
  while (savedRows.length < savedNeeded && guard < savedNeeded * 10 + 2000) {
    guard++;
    const job = pickWeightedEligibleJob();
    const sameDomainList = candByDomain.get(job.domainKey);
    const cand = sameDomainList && sameDomainList.length > 0 && rng() < 0.55
      ? sameDomainList[Math.floor(rng() * sameDomainList.length)]
      : candidatePool[Math.floor(rng() * candidatePool.length)];
    const pairKey = `${cand.id}:${job.id}`;
    if (savedSet.has(pairKey)) continue;
    savedSet.add(pairKey);

    let saveId = deterministicUuid(`sim-save-${saveSeq}`);
    while (existingSavedIds.has(saveId)) {
      saveSeq++;
      saveId = deterministicUuid(`sim-save-${saveSeq}`);
    }
    existingSavedIds.add(saveId);
    saveSeq++;
    const startBound = new Date(Math.min(now.getTime() - 60000, Math.max(job.created_at.getTime(), cand.created_at.getTime())));
    const createdAt = randomDateInRange(startBound, now, rng, 1.1);
    savedRows.push([saveId, cand.id, job.id, 1, createdAt]);
  }

  if (savedRows.length > 0) {
    await transactionalChunkInsert('dbo.saved_jobs', ['id', 'user_id', 'job_id', 'is_simulated', 'created_at'], savedRows, 'Việc làm đã lưu', 4000);
  }

  // ------------------------------------------------------------------
  // 8. JOB VIEWS (Target: 72,000 rows in dbo.job_views + sync jobs.views_count)
  // ------------------------------------------------------------------
  const existingViewIdsRows = await db.all<{ id: string }>('SELECT id FROM dbo.job_views');
  const existingViewIds = new Set(existingViewIdsRows.map((v) => v.id));
  const existingViewCount = existingViewIdsRows.length;
  const viewsNeeded = Math.max(0, TARGETS.jobViews - existingViewCount);
  const viewRows: any[][] = [];
  let viewSeq = 1;
  const nextViewId = () => {
    let vid = deterministicUuid(`sim-view-${viewSeq}`);
    while (existingViewIds.has(vid)) {
      viewSeq++;
      vid = deterministicUuid(`sim-view-${viewSeq}`);
    }
    existingViewIds.add(vid);
    viewSeq++;
    return vid;
  };

  if (viewsNeeded > 0) {
    // Also fetch actual DB view counts per job so we only top up jobs whose view_count < appCnt * 3
    const existingViewCountRows = await db.all<{ job_id: string; cnt: number }>('SELECT job_id, COUNT(*) AS cnt FROM dbo.job_views GROUP BY job_id');
    const existingViewByJob = new Map(existingViewCountRows.map((r) => [r.job_id, Number(r.cnt)]));

    // Phase 8a: Guarantee every job with K applications has >= max(6, K*3) realistic views
    for (const job of eligibleJobs) {
      if (viewRows.length >= viewsNeeded) break;
      const appCnt = existingAppCountByJob.get(job.id) || 0;
      const minViews = Math.max(appCnt * 3, job.isVipCompany ? 18 : 6);
      const alreadyViews = existingViewByJob.get(job.id) || 0;
      const neededForJob = Math.max(0, minViews - alreadyViews);
      if (neededForJob === 0) continue;

      const jobDeadlineEnd = job.deadline ? new Date(`${job.deadline}T23:59:59Z`) : now;
      const endBound = new Date(Math.min(now.getTime(), jobDeadlineEnd.getTime()));
      const startBound = new Date(Math.min(endBound.getTime() - 60000, job.created_at.getTime()));

      for (let v = 0; v < neededForJob && viewRows.length < viewsNeeded; v++) {
        const idx = viewRows.length + 1;
        const viewedAt = randomDateInRange(startBound, endBound, rng, 1.15);
        const candId = rng() < 0.65 ? candidatePool[Math.floor(rng() * candidatePool.length)].id : null;
        const source = ['web', 'web', 'web', 'search', 'mobile'][idx % 5];
        viewRows.push([
          nextViewId(),
          job.id,
          candId,
          `sess_${(idx % 12000).toString(36)}`,
          source,
          1,
          viewedAt,
        ]);
      }
    }

    // Phase 8b: Distribute remaining organic views weighted by job popularity
    while (viewRows.length < viewsNeeded) {
      const idx = viewRows.length + 1;
      const job = pickWeightedEligibleJob();
      const jobDeadlineEnd = job.deadline ? new Date(`${job.deadline}T23:59:59Z`) : now;
      const endBound = new Date(Math.min(now.getTime(), jobDeadlineEnd.getTime()));
      const startBound = new Date(Math.min(endBound.getTime() - 60000, job.created_at.getTime()));
      const viewedAt = randomDateInRange(startBound, endBound, rng, 1.2);
      const candId = rng() < 0.6 ? candidatePool[Math.floor(rng() * candidatePool.length)].id : null;
      const source = ['web', 'web', 'web', 'search', 'mobile'][idx % 5];
      viewRows.push([
        nextViewId(),
        job.id,
        candId,
        `sess_${(idx % 15000).toString(36)}`,
        source,
        1,
        viewedAt,
      ]);
    }

    await transactionalChunkInsert(
      'dbo.job_views',
      ['id', 'job_id', 'user_id', 'session_key', 'source', 'is_simulated', 'viewed_at'],
      viewRows,
      'Lượt xem tin',
      6000
    );
  }

  // ------------------------------------------------------------------
  // 9. NOTIFICATIONS (Target: 12,500)
  // ------------------------------------------------------------------
  const existingNotifRows = await db.all<{ id: string }>('SELECT id FROM dbo.notifications');
  const existingNotifIds = new Set(existingNotifRows.map((n) => n.id));
  const existingNotifCount = existingNotifRows.length;
  const notifsNeeded = Math.max(0, TARGETS.notifications - existingNotifCount);
  const notifRows: any[][] = [];
  let notifSeq = 1;

  if (notifsNeeded > 0 && sampleAppsForNotifications.length === 0) {
    const dbApps = await db.all<any>(
      `SELECT TOP 4000 a.id, a.job_id AS jobId, j.title AS jobTitle, j.company_id AS companyId,
              c.user_id AS ownerUserId, a.candidate_id AS candidateId, a.status, a.applied_at AS appliedAt
       FROM dbo.applications a
       INNER JOIN dbo.jobs j ON a.job_id = j.id
       INNER JOIN dbo.companies c ON j.company_id = c.id
       ORDER BY a.applied_at DESC`
    );
    for (const r of dbApps) {
      sampleAppsForNotifications.push({
        id: r.id,
        jobId: r.jobId,
        jobTitle: r.jobTitle,
        companyId: r.companyId,
        ownerUserId: r.ownerUserId,
        candidateId: r.candidateId,
        status: r.status,
        appliedAt: new Date(r.appliedAt),
      });
    }
  }

  for (let i = 1; i <= notifsNeeded; i++) {
    let id = deterministicUuid(`sim-notif-${notifSeq}`);
    while (existingNotifIds.has(id)) {
      notifSeq++;
      id = deterministicUuid(`sim-notif-${notifSeq}`);
    }
    existingNotifIds.add(id);
    notifSeq++;
    const refApp = sampleAppsForNotifications.length > 0 ? sampleAppsForNotifications[i % sampleAppsForNotifications.length] : null;
    let userId: string;
    let type: string;
    let title: string;
    let message: string;
    let link: string;
    let createdAt: Date;

    if (refApp && i % 3 !== 0) {
      // Candidate application status notification
      userId = refApp.candidateId;
      type = 'application_status';
      const statusLabelMap: Record<string, string> = {
        received: 'đã được tiếp nhận',
        reviewing: 'đang được bộ phận nhân sự xem xét',
        interview: 'đã được mời tham gia phỏng vấn',
        accepted: 'đã trúng tuyển thành công',
        rejected: 'chưa phù hợp ở đợt tuyển dụng này',
      };
      title = `Cập nhật hồ sơ: ${refApp.jobTitle.slice(0, 65)}`;
      message = `Hồ sơ ứng tuyển của bạn cho vị trí "${refApp.jobTitle}" ${statusLabelMap[refApp.status] || 'đã được cập nhật'}.`;
      link = '/applied-jobs';
      createdAt = new Date(Math.min(now.getTime(), refApp.appliedAt.getTime() + (1 + Math.floor(rng() * 7)) * 24 * 60 * 60 * 1000));
    } else if (refApp && i % 5 === 0) {
      // Employer new CV notification
      userId = refApp.ownerUserId;
      type = 'new_application';
      title = `Có hồ sơ ứng viên mới nộp vào "${refApp.jobTitle.slice(0, 55)}"`;
      message = `Một ứng viên vừa gửi CV ứng tuyển vào tin tuyển dụng "${refApp.jobTitle}". Hãy xem xét và phản hồi sớm.`;
      link = `/employer/candidates?jobId=${refApp.jobId}`;
      createdAt = refApp.appliedAt;
    } else {
      // Candidate recommended job alert
      const cand = candidatePool[i % candidatePool.length];
      const job = eligibleJobs[i % eligibleJobs.length];
      userId = cand.id;
      type = 'job_recommendation';
      title = `Gợi ý việc làm mới phù hợp kỹ năng của bạn`;
      message = `Vị trí "${job.title}" tại khu vực ${cand.city} đang tuyển dụng với mức đãi ngộ hấp dẫn.`;
      link = `/jobs/${job.id}`;
      const startBound = new Date(Math.min(now.getTime() - 60000, Math.max(cand.created_at.getTime(), job.created_at.getTime())));
      createdAt = randomDateInRange(startBound, now, rng, 1.5);
    }

    const ageDays = (now.getTime() - createdAt.getTime()) / (24 * 60 * 60 * 1000);
    const isRead = ageDays > 14 ? (rng() < 0.8 ? 1 : 0) : rng() < 0.35 ? 1 : 0;

    notifRows.push([id, userId, type, title, message, link, isRead, 1, createdAt]);
  }

  if (notifRows.length > 0) {
    // Also prepend welcome/summary alerts for existing admin/employers/candidates so Notification Bell feels alive
    if (existingNotifCount === 0) {
      const adminUser = existingUsers.find((u) => u.role === 'admin');
      if (adminUser && notifRows.length > 2) {
        notifRows[0] = [
          deterministicUuid('sim-notif-admin-welcome'),
          adminUser.id,
          'system',
          'Hệ thống đã đồng bộ dữ liệu thống kê quy mô lớn',
          'Dashboard và Báo cáo phân tích hiện đang sử dụng dữ liệu tổng hợp trực tiếp từ SQL Server.',
          '/admin/analytics',
          0,
          1,
          now,
        ];
      }
      existingUsers
        .filter((u) => u.role === 'employer')
        .slice(0, 12)
        .forEach((emp, idx) => {
          if (idx + 1 < notifRows.length) {
            notifRows[idx + 1] = [
              deterministicUuid(`sim-notif-emp-demo-${emp.id}`),
              emp.id,
              'new_application',
              'Có hồ sơ ứng viên mới quan tâm tin tuyển dụng của bạn',
              'Hãy truy cập trang Quản lý ứng viên để duyệt CV và mời phỏng vấn các ứng viên tiềm năng.',
              '/employer/candidates',
              0,
              1,
              new Date(now.getTime() - (idx + 1) * 3600 * 1000),
            ];
          }
        });
      existingCandidates.slice(0, 15).forEach((cand, idx) => {
        const pos = idx + 15;
        if (pos < notifRows.length) {
          notifRows[pos] = [
            deterministicUuid(`sim-notif-cand-demo-${cand.id}`),
            cand.id,
            'job_recommendation',
            'Nhiều cơ hội việc làm mới phù hợp với hồ sơ của bạn',
            'Khám phá bảng tổng quan ứng viên để xem các vị trí gợi ý và theo dõi trạng thái hồ sơ đã nộp.',
            '/dashboard',
            0,
            1,
            new Date(now.getTime() - (idx + 1) * 1800 * 1000),
          ];
        }
      });
    }

    await transactionalChunkInsert(
      'dbo.notifications',
      ['id', 'user_id', 'type', 'title', 'message', 'link', 'is_read', 'is_simulated', 'created_at'],
      notifRows,
      'Thông báo',
      4500
    );
  }

  // ------------------------------------------------------------------
  // 10. SYNCHRONIZE DENORMALIZED COUNTERS FROM SQL SERVER SOURCE OF TRUTH
  // ------------------------------------------------------------------
  console.log('🔄 Đang đồng bộ jobs.views_count và categories.job_count từ dữ liệu thực tế SQL Server...');
  await db.exec(`
    UPDATE j
    SET j.views_count = ISNULL(v.cnt, 0)
    FROM dbo.jobs j
    LEFT JOIN (
      SELECT job_id, COUNT(*) AS cnt FROM dbo.job_views GROUP BY job_id
    ) v ON j.id = v.job_id;

    UPDATE c
    SET c.job_count = ISNULL(x.cnt, 0)
    FROM dbo.categories c
    LEFT JOIN (
      SELECT category_id, COUNT(*) AS cnt
      FROM dbo.jobs
      WHERE status = 'approved'
        AND (deadline IS NULL OR deadline = '' OR deadline >= CONVERT(VARCHAR(10), GETDATE(), 120))
      GROUP BY category_id
    ) x ON c.id = x.category_id;
  `);

  const finalStats = await db.get<any>(`
    SELECT
      (SELECT COUNT(*) FROM dbo.users) AS totalUsers,
      (SELECT COUNT(*) FROM dbo.users WHERE role = 'candidate') AS candidates,
      (SELECT COUNT(*) FROM dbo.users WHERE role = 'employer') AS employers,
      (SELECT COUNT(*) FROM dbo.companies) AS companies,
      (SELECT COUNT(*) FROM dbo.categories) AS categories,
      (SELECT COUNT(*) FROM dbo.jobs) AS jobs,
      (SELECT COUNT(*) FROM dbo.candidate_resumes) AS resumes,
      (SELECT COUNT(*) FROM dbo.applications) AS applications,
      (SELECT COUNT(*) FROM dbo.saved_jobs) AS savedJobs,
      (SELECT COUNT(*) FROM dbo.job_views) AS jobViews,
      (SELECT ISNULL(SUM(views_count), 0) FROM dbo.jobs) AS jobViewsSumCheck,
      (SELECT COUNT(*) FROM dbo.notifications) AS notifications
  `);

  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(2);
  console.log('==================================================================');
  console.log(`✅ HOÀN TẤT NÂNG CẤP DỮ LIỆU TRONG ${elapsedSec}s`);
  console.log('📈 Tổng số bản ghi sau khi hoàn thành:', finalStats);
  console.log('==================================================================');
}

if (require.main === module) {
  seedScaleData()
    .then(async () => {
      await db.close();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('❌ Seed scale data failed:', err);
      await db.close().catch(() => {});
      process.exit(1);
    });
}
