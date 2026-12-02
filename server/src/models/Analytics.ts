import { db } from '../config/database';

export type AnalyticsPeriod = 'day' | 'week' | 'month' | 'year';

export interface AnalyticsFilterInput {
  period?: string;
  year?: string;
  month?: string;
  startDate?: string;
  endDate?: string;
}

function calcGrowthRate(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function normalizePeriod(raw?: string): AnalyticsPeriod {
  if (raw === 'day' || raw === 'week' || raw === 'month' || raw === 'year') return raw;
  return 'month';
}

function resolveDateRange(filters: AnalyticsFilterInput): {
  period: AnalyticsPeriod;
  rangeStart: Date;
  rangeEnd: Date;
} {
  const period = normalizePeriod(filters.period);
  const now = new Date();
  let rangeEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  let rangeStart: Date;

  if (filters.startDate || filters.endDate) {
    rangeStart = filters.startDate ? new Date(`${filters.startDate}T00:00:00Z`) : new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    if (filters.endDate) {
      rangeEnd = new Date(`${filters.endDate}T23:59:59Z`);
    }
    return { period, rangeStart, rangeEnd };
  }

  const parsedYear = filters.year && filters.year !== 'all' ? Number(filters.year) : NaN;
  const parsedMonth = filters.month && filters.month !== 'all' ? Number(filters.month) : NaN;

  if (!Number.isNaN(parsedYear)) {
    if (!Number.isNaN(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12) {
      rangeStart = new Date(Date.UTC(parsedYear, parsedMonth - 1, 1));
      rangeEnd = new Date(Date.UTC(parsedYear, parsedMonth, 1));
    } else {
      rangeStart = new Date(Date.UTC(parsedYear, 0, 1));
      rangeEnd = new Date(Date.UTC(parsedYear + 1, 0, 1));
    }
    return { period, rangeStart, rangeEnd };
  }

  switch (period) {
    case 'day':
      rangeStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case 'week':
      rangeStart = new Date(now.getTime() - 16 * 7 * 24 * 60 * 60 * 1000);
      break;
    case 'year':
      rangeStart = new Date(Date.UTC(now.getUTCFullYear() - 3, 0, 1));
      break;
    case 'month':
    default:
      rangeStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
      break;
  }

  return { period, rangeStart, rangeEnd };
}

function sqlBucketExpr(columnName: string, period: AnalyticsPeriod): string {
  switch (period) {
    case 'day':
      return `CONVERT(VARCHAR(10), ${columnName}, 120)`;
    case 'week':
      // Monday date YYYY-MM-DD of each ISO week for guaranteed chronological sorting
      return `CONVERT(VARCHAR(10), DATEADD(DAY, -((DATEPART(WEEKDAY, ${columnName}) + @@DATEFIRST - 2) % 7), CAST(${columnName} AS DATE)), 120)`;
    case 'year':
      return `CAST(YEAR(${columnName}) AS VARCHAR(4))`;
    case 'month':
    default:
      return `CONVERT(VARCHAR(7), ${columnName}, 120)`;
  }
}

export const AnalyticsModel = {
  async getAdminDashboardSummary() {
    const now = new Date();
    const thisMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const lastMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const seriesStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));

    const [
      totalsRow,
      monthMetricsRow,
      roleDistribution,
      statusDistribution,
      monthlyJobs,
      monthlyUsers,
      monthlyApps,
      monthlyViews,
    ] = await Promise.all([
      db.get<any>(`
        SELECT
          (SELECT COUNT(*) FROM dbo.users) AS totalUsers,
          (SELECT COUNT(*) FROM dbo.users WHERE role = 'candidate') AS totalCandidates,
          (SELECT COUNT(*) FROM dbo.users WHERE role = 'employer') AS totalEmployers,
          (SELECT COUNT(*) FROM dbo.companies) AS totalCompanies,
          (SELECT COUNT(*) FROM dbo.jobs) AS totalJobs,
          (SELECT COUNT(*) FROM dbo.jobs WHERE status = 'pending') AS pendingJobs,
          (SELECT COUNT(*) FROM dbo.jobs WHERE status = 'approved' AND (deadline IS NULL OR deadline = '' OR deadline >= CONVERT(VARCHAR(10), GETDATE(), 120))) AS approvedJobs,
          (SELECT COUNT(*) FROM dbo.jobs WHERE status = 'expired' OR (status = 'approved' AND deadline IS NOT NULL AND deadline <> '' AND deadline < CONVERT(VARCHAR(10), GETDATE(), 120))) AS expiredJobs,
          (SELECT COUNT(*) FROM dbo.applications) AS totalApplications,
          (SELECT COUNT(*) FROM dbo.candidate_resumes) AS totalResumes,
          (SELECT COUNT(*) FROM dbo.saved_jobs) AS totalSavedJobs,
          (SELECT COUNT(*) FROM dbo.notifications) AS totalNotifications,
          (SELECT COUNT(*) FROM dbo.job_views) AS totalVisits
      `),
      db.get<any>(
        `SELECT
          (SELECT COUNT(*) FROM dbo.users WHERE created_at >= ?) AS newUsersThisMonth,
          (SELECT COUNT(*) FROM dbo.users WHERE created_at >= ? AND created_at < ?) AS newUsersLastMonth,
          (SELECT COUNT(*) FROM dbo.jobs WHERE created_at >= ?) AS newJobsThisMonth,
          (SELECT COUNT(*) FROM dbo.jobs WHERE created_at >= ? AND created_at < ?) AS newJobsLastMonth,
          (SELECT COUNT(*) FROM dbo.applications WHERE applied_at >= ?) AS newAppsThisMonth,
          (SELECT COUNT(*) FROM dbo.applications WHERE applied_at >= ? AND applied_at < ?) AS newAppsLastMonth`,
        [
          thisMonthStart,
          lastMonthStart,
          thisMonthStart,
          thisMonthStart,
          lastMonthStart,
          thisMonthStart,
          thisMonthStart,
          lastMonthStart,
          thisMonthStart,
        ]
      ),
      db.all<{ role: string; count: number }>('SELECT role, COUNT(*) AS count FROM dbo.users GROUP BY role'),
      db.all<{ status: string; count: number }>('SELECT status, COUNT(*) AS count FROM dbo.applications GROUP BY status'),
      db.all<{ month: string; count: number }>(
        `SELECT CONVERT(VARCHAR(7), created_at, 120) AS month, COUNT(*) AS count
         FROM dbo.jobs WHERE created_at >= ? GROUP BY CONVERT(VARCHAR(7), created_at, 120) ORDER BY month ASC`,
        [seriesStart]
      ),
      db.all<{ month: string; count: number }>(
        `SELECT CONVERT(VARCHAR(7), created_at, 120) AS month, COUNT(*) AS count
         FROM dbo.users WHERE created_at >= ? GROUP BY CONVERT(VARCHAR(7), created_at, 120) ORDER BY month ASC`,
        [seriesStart]
      ),
      db.all<{ month: string; count: number }>(
        `SELECT CONVERT(VARCHAR(7), applied_at, 120) AS month, COUNT(*) AS count
         FROM dbo.applications WHERE applied_at >= ? GROUP BY CONVERT(VARCHAR(7), applied_at, 120) ORDER BY month ASC`,
        [seriesStart]
      ),
      db.all<{ month: string; count: number }>(
        `SELECT CONVERT(VARCHAR(7), viewed_at, 120) AS month, COUNT(*) AS count
         FROM dbo.job_views WHERE viewed_at >= ? GROUP BY CONVERT(VARCHAR(7), viewed_at, 120) ORDER BY month ASC`,
        [seriesStart]
      ),
    ]);

    const newUsersThisMonth = Number(monthMetricsRow?.newUsersThisMonth || 0);
    const newUsersLastMonth = Number(monthMetricsRow?.newUsersLastMonth || 0);
    const newJobsThisMonth = Number(monthMetricsRow?.newJobsThisMonth || 0);
    const newJobsLastMonth = Number(monthMetricsRow?.newJobsLastMonth || 0);
    const newApplicationsThisMonth = Number(monthMetricsRow?.newAppsThisMonth || 0);
    const newApplicationsLastMonth = Number(monthMetricsRow?.newAppsLastMonth || 0);

    const monthSet = new Set<string>([
      ...monthlyJobs.map((r) => r.month),
      ...monthlyUsers.map((r) => r.month),
      ...monthlyApps.map((r) => r.month),
      ...monthlyViews.map((r) => r.month),
    ]);
    const jobsMap = new Map(monthlyJobs.map((r) => [r.month, Number(r.count)]));
    const usersMap = new Map(monthlyUsers.map((r) => [r.month, Number(r.count)]));
    const appsMap = new Map(monthlyApps.map((r) => [r.month, Number(r.count)]));
    const viewsMap = new Map(monthlyViews.map((r) => [r.month, Number(r.count)]));

    const activitySeries = Array.from(monthSet)
      .sort()
      .map((m) => ({
        month: m,
        users: usersMap.get(m) || 0,
        jobs: jobsMap.get(m) || 0,
        applications: appsMap.get(m) || 0,
        views: viewsMap.get(m) || 0,
      }));

    return {
      totalUsers: Number(totalsRow?.totalUsers || 0),
      totalCandidates: Number(totalsRow?.totalCandidates || 0),
      totalEmployers: Number(totalsRow?.totalEmployers || 0),
      totalCompanies: Number(totalsRow?.totalCompanies || 0),
      totalJobs: Number(totalsRow?.totalJobs || 0),
      pendingJobs: Number(totalsRow?.pendingJobs || 0),
      approvedJobs: Number(totalsRow?.approvedJobs || 0),
      expiredJobs: Number(totalsRow?.expiredJobs || 0),
      totalApplications: Number(totalsRow?.totalApplications || 0),
      totalResumes: Number(totalsRow?.totalResumes || 0),
      totalSavedJobs: Number(totalsRow?.totalSavedJobs || 0),
      totalNotifications: Number(totalsRow?.totalNotifications || 0),
      totalVisits: Number(totalsRow?.totalVisits || 0),
      newUsersThisMonth,
      newUsersLastMonth,
      userGrowthRate: calcGrowthRate(newUsersThisMonth, newUsersLastMonth),
      newJobsThisMonth,
      newJobsLastMonth,
      jobGrowthRate: calcGrowthRate(newJobsThisMonth, newJobsLastMonth),
      newApplicationsThisMonth,
      newApplicationsLastMonth,
      applicationGrowthRate: calcGrowthRate(newApplicationsThisMonth, newApplicationsLastMonth),
      roleDistribution,
      statusDistribution,
      monthlyGrowth: monthlyJobs,
      activitySeries,
    };
  },

  async getAdminAnalytics(filters: AnalyticsFilterInput) {
    const { period, rangeStart, rangeEnd } = resolveDateRange(filters);

    const userBucket = sqlBucketExpr('created_at', period);
    const jobBucket = sqlBucketExpr('created_at', period);
    const appBucket = sqlBucketExpr('applied_at', period);
    const viewBucket = sqlBucketExpr('viewed_at', period);

    const [
      candidatesTimeline,
      employersTimeline,
      jobsTimeline,
      appsRawTimeline,
      viewsRawTimeline,
      jobsByCategory,
      applicationsByStatus,
      topAppliedJobs,
      topRecruitingCompanies,
    ] = await Promise.all([
      db.all<{ label: string; count: number }>(
        `SELECT ${userBucket} AS label, COUNT(*) AS count
         FROM dbo.users
         WHERE role = 'candidate' AND created_at >= ? AND created_at < ?
         GROUP BY ${userBucket} ORDER BY label ASC`,
        [rangeStart, rangeEnd]
      ),
      db.all<{ label: string; count: number }>(
        `SELECT ${userBucket} AS label, COUNT(*) AS count
         FROM dbo.users
         WHERE role = 'employer' AND created_at >= ? AND created_at < ?
         GROUP BY ${userBucket} ORDER BY label ASC`,
        [rangeStart, rangeEnd]
      ),
      db.all<{ label: string; count: number }>(
        `SELECT ${jobBucket} AS label, COUNT(*) AS count
         FROM dbo.jobs
         WHERE created_at >= ? AND created_at < ?
         GROUP BY ${jobBucket} ORDER BY label ASC`,
        [rangeStart, rangeEnd]
      ),
      db.all<{ label: string; count: number }>(
        `SELECT ${appBucket} AS label, COUNT(*) AS count
         FROM dbo.applications
         WHERE applied_at >= ? AND applied_at < ?
         GROUP BY ${appBucket} ORDER BY label ASC`,
        [rangeStart, rangeEnd]
      ),
      db.all<{ label: string; count: number }>(
        `SELECT ${viewBucket} AS label, COUNT(*) AS count
         FROM dbo.job_views
         WHERE viewed_at >= ? AND viewed_at < ?
         GROUP BY ${viewBucket} ORDER BY label ASC`,
        [rangeStart, rangeEnd]
      ),
      db.all<{ name: string; count: number; applications_count: number }>(
        `SELECT TOP 15
           c.name,
           ISNULL(js.job_count, 0) AS count,
           ISNULL(ap.app_count, 0) AS applications_count
         FROM dbo.categories c
         LEFT JOIN (
           SELECT category_id, COUNT(*) AS job_count
           FROM dbo.jobs
           WHERE created_at >= ? AND created_at < ?
           GROUP BY category_id
         ) js ON js.category_id = c.id
         LEFT JOIN (
           SELECT j.category_id, COUNT(*) AS app_count
           FROM dbo.applications a
           INNER JOIN dbo.jobs j ON a.job_id = j.id
           WHERE a.applied_at >= ? AND a.applied_at < ?
           GROUP BY j.category_id
         ) ap ON ap.category_id = c.id
         ORDER BY count DESC, applications_count DESC`,
        [rangeStart, rangeEnd, rangeStart, rangeEnd]
      ),
      db.all<{ status: string; count: number }>(
        `SELECT status, COUNT(*) AS count
         FROM dbo.applications
         WHERE applied_at >= ? AND applied_at < ?
         GROUP BY status`,
        [rangeStart, rangeEnd]
      ),
      db.all<{
        id: string;
        title: string;
        company_name: string;
        status: string;
        views_count: number;
        applications_count: number;
      }>(
        `SELECT TOP 10
           j.id, j.title, c.company_name, j.status,
           ISNULL(j.views_count, 0) AS views_count,
           ast.applications_count
         FROM (
           SELECT TOP 20 job_id, COUNT(*) AS applications_count
           FROM dbo.applications
           WHERE applied_at >= ? AND applied_at < ?
           GROUP BY job_id
           ORDER BY applications_count DESC
         ) ast
         INNER JOIN dbo.jobs j ON ast.job_id = j.id
         INNER JOIN dbo.companies c ON j.company_id = c.id
         ORDER BY ast.applications_count DESC, j.views_count DESC`,
        [rangeStart, rangeEnd]
      ),
      db.all<{
        id: string;
        company_name: string;
        industry: string;
        is_premium: number;
        jobs_count: number;
        applications_count: number;
        views_count: number;
      }>(
        `SELECT TOP 10
           c.id,
           c.company_name,
           ISNULL(c.industry, N'Khác') AS industry,
           ISNULL(c.is_premium, 0) AS is_premium,
           jstats.jobs_count,
           ISNULL(astats.applications_count, 0) AS applications_count,
           jstats.views_count
         FROM dbo.companies c
         INNER JOIN (
           SELECT company_id, COUNT(*) AS jobs_count, ISNULL(SUM(ISNULL(views_count, 0)), 0) AS views_count
           FROM dbo.jobs
           WHERE created_at >= ? AND created_at < ?
           GROUP BY company_id
         ) jstats ON jstats.company_id = c.id
         LEFT JOIN (
           SELECT j.company_id, COUNT(*) AS applications_count
           FROM dbo.applications a
           INNER JOIN dbo.jobs j ON a.job_id = j.id
           WHERE a.applied_at >= ? AND a.applied_at < ?
           GROUP BY j.company_id
         ) astats ON astats.company_id = c.id
         ORDER BY jstats.jobs_count DESC, applications_count DESC`,
        [rangeStart, rangeEnd, rangeStart, rangeEnd]
      ),
    ]);

    // Merge labels across series so charts align cleanly
    const allLabels = Array.from(
      new Set<string>([
        ...candidatesTimeline.map((r) => r.label),
        ...employersTimeline.map((r) => r.label),
        ...jobsTimeline.map((r) => r.label),
        ...appsRawTimeline.map((r) => r.label),
        ...viewsRawTimeline.map((r) => r.label),
      ])
    ).sort();

    const candMap = new Map(candidatesTimeline.map((r) => [r.label, Number(r.count)]));
    const empMap = new Map(employersTimeline.map((r) => [r.label, Number(r.count)]));
    const jobMap = new Map(jobsTimeline.map((r) => [r.label, Number(r.count)]));
    const appMap = new Map(appsRawTimeline.map((r) => [r.label, Number(r.count)]));
    const viewMap = new Map(viewsRawTimeline.map((r) => [r.label, Number(r.count)]));

    const unifiedTimeline = allLabels.map((label) => ({
      label,
      candidates: candMap.get(label) || 0,
      employers: empMap.get(label) || 0,
      users: (candMap.get(label) || 0) + (empMap.get(label) || 0),
      jobs: jobMap.get(label) || 0,
      applications: appMap.get(label) || 0,
      views: viewMap.get(label) || 0,
    }));

    return {
      period,
      rangeStart: rangeStart.toISOString(),
      rangeEnd: rangeEnd.toISOString(),
      unifiedTimeline,
      candidatesTimeline: allLabels.map((label) => ({ label, count: candMap.get(label) || 0 })),
      employersTimeline: allLabels.map((label) => ({ label, count: empMap.get(label) || 0 })),
      jobsTimeline: allLabels.map((label) => ({ label, count: jobMap.get(label) || 0 })),
      applicationsTimeline: allLabels.map((label) => ({
        label,
        count: appMap.get(label) || 0,
        views: viewMap.get(label) || 0,
      })),
      monthlyJobs: allLabels.map((label) => ({ month: label, count: jobMap.get(label) || 0 })),
      monthlyApplications: allLabels.map((label) => ({ month: label, count: appMap.get(label) || 0 })),
      monthlyUsers: allLabels.map((label) => ({
        month: label,
        count: (candMap.get(label) || 0) + (empMap.get(label) || 0),
      })),
      jobsByCategory,
      applicationsByStatus,
      topAppliedJobs,
      topRecruitingCompanies,
      summaryTotals: {
        candidates: unifiedTimeline.reduce((s, r) => s + r.candidates, 0),
        employers: unifiedTimeline.reduce((s, r) => s + r.employers, 0),
        jobs: unifiedTimeline.reduce((s, r) => s + r.jobs, 0),
        applications: unifiedTimeline.reduce((s, r) => s + r.applications, 0),
        views: unifiedTimeline.reduce((s, r) => s + r.views, 0),
      },
    };
  },

  async getEmployerDashboard(companyId: string, filters: AnalyticsFilterInput = {}) {
    const { period, rangeStart, rangeEnd } = resolveDateRange(filters);
    const appBucket = sqlBucketExpr('a.applied_at', period);
    const viewBucket = sqlBucketExpr('jv.viewed_at', period);

    const [jobStatsRow, appStatusRows, appsTrend, viewsTrend, topJobs] = await Promise.all([
      db.get<any>(
        `SELECT
           COUNT(*) AS totalJobs,
           SUM(CASE WHEN status = 'approved' AND (deadline IS NULL OR deadline = '' OR deadline >= CONVERT(VARCHAR(10), GETDATE(), 120)) THEN 1 ELSE 0 END) AS activeJobs,
           SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingJobs,
           SUM(CASE WHEN status = 'expired' OR (status = 'approved' AND deadline IS NOT NULL AND deadline <> '' AND deadline < CONVERT(VARCHAR(10), GETDATE(), 120)) THEN 1 ELSE 0 END) AS expiredJobs,
           SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) AS hiddenJobs,
           ISNULL(SUM(ISNULL(views_count, 0)), 0) AS totalViews
         FROM dbo.jobs
         WHERE company_id = ?`,
        [companyId]
      ),
      db.all<{ status: string; count: number }>(
        `SELECT a.status, COUNT(*) AS count
         FROM dbo.applications a
         INNER JOIN dbo.jobs j ON a.job_id = j.id
         WHERE j.company_id = ?
         GROUP BY a.status`,
        [companyId]
      ),
      db.all<{ label: string; count: number }>(
        `SELECT ${appBucket} AS label, COUNT(*) AS count
         FROM dbo.applications a
         INNER JOIN dbo.jobs j ON a.job_id = j.id
         WHERE j.company_id = ? AND a.applied_at >= ? AND a.applied_at < ?
         GROUP BY ${appBucket} ORDER BY label ASC`,
        [companyId, rangeStart, rangeEnd]
      ),
      db.all<{ label: string; count: number }>(
        `SELECT ${viewBucket} AS label, COUNT(*) AS count
         FROM dbo.job_views jv
         INNER JOIN dbo.jobs j ON jv.job_id = j.id
         WHERE j.company_id = ? AND jv.viewed_at >= ? AND jv.viewed_at < ?
         GROUP BY ${viewBucket} ORDER BY label ASC`,
        [companyId, rangeStart, rangeEnd]
      ),
      db.all<any>(
        `SELECT TOP 5
           j.id, j.title, j.status, j.location, j.deadline,
           ISNULL(j.views_count, 0) AS views_count,
           COUNT(a.id) AS applications_count
         FROM dbo.jobs j
         LEFT JOIN dbo.applications a ON a.job_id = j.id
         WHERE j.company_id = ?
         GROUP BY j.id, j.title, j.status, j.location, j.deadline, j.views_count, j.created_at
         ORDER BY applications_count DESC, j.views_count DESC, j.created_at DESC`,
        [companyId]
      ),
    ]);

    const statusMap = new Map(appStatusRows.map((r) => [r.status, Number(r.count)]));
    const totalApplications = appStatusRows.reduce((s, r) => s + Number(r.count), 0);
    const receivedApps = statusMap.get('received') || 0;
    const reviewingApps = statusMap.get('reviewing') || 0;
    const interviewApps = statusMap.get('interview') || 0;
    const acceptedApps = statusMap.get('accepted') || 0;
    const rejectedApps = statusMap.get('rejected') || 0;

    const labels = Array.from(
      new Set([...appsTrend.map((r) => r.label), ...viewsTrend.map((r) => r.label)])
    ).sort();
    const appMap = new Map(appsTrend.map((r) => [r.label, Number(r.count)]));
    const viewMap = new Map(viewsTrend.map((r) => [r.label, Number(r.count)]));

    return {
      period,
      stats: {
        totalJobs: Number(jobStatsRow?.totalJobs || 0),
        activeJobs: Number(jobStatsRow?.activeJobs || 0),
        pendingJobs: Number(jobStatsRow?.pendingJobs || 0),
        expiredJobs: Number(jobStatsRow?.expiredJobs || 0),
        hiddenJobs: Number(jobStatsRow?.hiddenJobs || 0),
        totalViews: Number(jobStatsRow?.totalViews || 0),
        totalApplications,
        pendingApplications: receivedApps + reviewingApps,
        approvedApplications: acceptedApps,
        acceptedApplications: acceptedApps,
        rejectedApplications: rejectedApps,
        receivedApplications: receivedApps,
        reviewingApplications: reviewingApps,
        interviewApplications: interviewApps,
      },
      applicationsByStatus: appStatusRows,
      applicationsTrend: labels.map((label) => ({
        label,
        applications: appMap.get(label) || 0,
        views: viewMap.get(label) || 0,
      })),
      topJobs,
    };
  },

  async getCandidateDashboard(userId: string) {
    const [
      profileRow,
      appStatusRows,
      savedCountRow,
      resumesCountRow,
      unreadNotifRow,
      recentApplications,
      recentSavedJobs,
      activityHistory,
    ] = await Promise.all([
      db.get<any>('SELECT * FROM dbo.profiles WHERE user_id = ?', [userId]),
      db.all<{ status: string; count: number }>(
        'SELECT status, COUNT(*) AS count FROM dbo.applications WHERE candidate_id = ? GROUP BY status',
        [userId]
      ),
      db.get<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM dbo.saved_jobs WHERE user_id = ?', [userId]),
      db.get<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM dbo.candidate_resumes WHERE candidate_id = ?', [userId]),
      db.get<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM dbo.notifications WHERE user_id = ? AND is_read = 0', [userId]),
      db.all<any>(
        `SELECT TOP 6
           a.id, a.job_id, a.status, a.applied_at,
           j.title AS job_title, j.location, j.salary_min, j.salary_max,
           c.id AS company_id, c.company_name, c.logo AS company_logo
         FROM dbo.applications a
         INNER JOIN dbo.jobs j ON a.job_id = j.id
         INNER JOIN dbo.companies c ON j.company_id = c.id
         WHERE a.candidate_id = ?
         ORDER BY a.applied_at DESC`,
        [userId]
      ),
      db.all<any>(
        `SELECT TOP 4
           sj.id, sj.job_id, sj.created_at,
           j.title, j.location, j.salary_min, j.salary_max, j.job_type, j.deadline, j.status,
           c.id AS company_id, c.company_name, c.logo AS company_logo
         FROM dbo.saved_jobs sj
         INNER JOIN dbo.jobs j ON sj.job_id = j.id
         INNER JOIN dbo.companies c ON j.company_id = c.id
         WHERE sj.user_id = ?
         ORDER BY sj.created_at DESC`,
        [userId]
      ),
      db.all<any>(
        `SELECT TOP 10 * FROM (
           SELECT * FROM (
             SELECT TOP 10
               CONCAT('app-', a.id) AS id,
               'application' AS activity_type,
               CONCAT(N'Đã ứng tuyển vào ', j.title) AS title,
               CONCAT(c.company_name, N' • Trạng thái: ', a.status) AS description,
               '/applied-jobs' AS link,
               a.applied_at AS occurred_at
             FROM dbo.applications a
             INNER JOIN dbo.jobs j ON a.job_id = j.id
             INNER JOIN dbo.companies c ON j.company_id = c.id
             WHERE a.candidate_id = ?
             ORDER BY a.applied_at DESC
           ) app_events
           UNION ALL
           SELECT * FROM (
             SELECT TOP 10
               CONCAT('save-', sj.id) AS id,
               'saved_job' AS activity_type,
               CONCAT(N'Đã lưu việc làm ', j.title) AS title,
               c.company_name AS description,
               CONCAT('/jobs/', j.id) AS link,
               sj.created_at AS occurred_at
             FROM dbo.saved_jobs sj
             INNER JOIN dbo.jobs j ON sj.job_id = j.id
             INNER JOIN dbo.companies c ON j.company_id = c.id
             WHERE sj.user_id = ?
             ORDER BY sj.created_at DESC
           ) save_events
           UNION ALL
           SELECT * FROM (
             SELECT TOP 10
               CONCAT('notif-', n.id) AS id,
               n.type AS activity_type,
               n.title,
               n.message AS description,
               ISNULL(n.link, '/notifications') AS link,
               n.created_at AS occurred_at
             FROM dbo.notifications n
             WHERE n.user_id = ?
             ORDER BY n.created_at DESC
           ) notif_events
         ) timeline
         ORDER BY occurred_at DESC`,
        [userId, userId, userId]
      ),
    ]);

    // Calculate profile completeness
    let filled = 0;
    const totalFields = 6;
    if (profileRow?.full_name) filled++;
    if (profileRow?.phone) filled++;
    if (profileRow?.location) filled++;
    if (profileRow?.bio) filled++;
    if (profileRow?.skills && profileRow.skills !== '[]') filled++;
    if (profileRow?.cv_url || Number(resumesCountRow?.cnt || 0) > 0) filled++;
    const profileCompleteness = Math.round((filled / totalFields) * 100);

    // Recommend matching active jobs candidate hasn't applied to yet
    const candidateLoc = profileRow?.location ? String(profileRow.location) : '';
    let firstSkill = '';
    if (profileRow?.skills) {
      try {
        const parsed = JSON.parse(profileRow.skills);
        if (Array.isArray(parsed) && parsed.length > 0) firstSkill = String(parsed[0]);
      } catch {
        firstSkill = '';
      }
    }

    const recommendedJobs = await db.all<any>(
      `SELECT TOP 6
         j.id, j.title, j.location, j.job_type, j.level, j.salary_min, j.salary_max,
         j.deadline, ISNULL(j.views_count, 0) AS views_count, j.created_at,
         c.id AS company_id, c.company_name, c.logo AS company_logo, c.is_premium AS company_is_premium,
         cat.name AS category_name,
         (
           CASE WHEN c.is_premium = 1 THEN 3 ELSE 0 END +
           CASE WHEN ? <> '' AND j.location LIKE ? THEN 2 ELSE 0 END +
           CASE WHEN ? <> '' AND (j.title LIKE ? OR j.skills LIKE ?) THEN 3 ELSE 0 END
         ) AS match_score
       FROM dbo.jobs j
       INNER JOIN dbo.companies c ON j.company_id = c.id
       LEFT JOIN dbo.categories cat ON j.category_id = cat.id
       WHERE j.status = 'approved'
         AND (j.deadline IS NULL OR j.deadline = '' OR j.deadline >= CONVERT(VARCHAR(10), GETDATE(), 120))
         AND NOT EXISTS (
           SELECT 1 FROM dbo.applications a WHERE a.job_id = j.id AND a.candidate_id = ?
         )
       ORDER BY match_score DESC, j.views_count DESC, j.created_at DESC`,
      [
        candidateLoc,
        `%${candidateLoc}%`,
        firstSkill,
        `%${firstSkill}%`,
        `%${firstSkill}%`,
        userId,
      ]
    );

    const statusMap = new Map(appStatusRows.map((r) => [r.status, Number(r.count)]));
    const totalApplications = appStatusRows.reduce((s, r) => s + Number(r.count), 0);
    const pendingApplications =
      (statusMap.get('received') || 0) +
      (statusMap.get('reviewing') || 0) +
      (statusMap.get('interview') || 0);
    const acceptedApplications = statusMap.get('accepted') || 0;
    const rejectedApplications = statusMap.get('rejected') || 0;

    return {
      stats: {
        totalApplications,
        pendingApplications,
        acceptedApplications,
        rejectedApplications,
        savedJobsCount: Number(savedCountRow?.cnt || 0),
        unreadNotifications: Number(unreadNotifRow?.cnt || 0),
        resumesCount: Number(resumesCountRow?.cnt || 0) + (profileRow?.cv_url ? 1 : 0),
        profileCompleteness,
      },
      statusBreakdown: appStatusRows,
      recentApplications,
      recentSavedJobs,
      recommendedJobs,
      activityHistory,
    };
  },
};
