import crypto from 'crypto';

/** Deterministic 32-bit PRNG (Mulberry32) */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic RFC-4122-shaped v4-compatible UUID derived from a unique key */
export function deterministicUuid(key: string): string {
  const hash = crypto.createHash('sha256').update(key).digest('hex');
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `4${hash.slice(13, 16)}`,
    `8${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join('-');
}

export function stripVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, (ch) => (ch === 'đ' ? 'd' : 'D'))
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim();
}

export interface DomainSpec {
  domainKey: string;
  categories: { name: string; slug: string; icon: string }[];
  majors: string[];
  educations: string[];
  skills: string[];
  roles: string[];
  specializations: string[];
  workContexts: string[];
  companyPrefixes: string[];
  companySuffixes: string[];
}

export const DOMAIN_SPECS: DomainSpec[] = [
  {
    domainKey: 'it',
    categories: [
      { name: 'Phát triển Backend & API', slug: 'backend-api', icon: 'Code' },
      { name: 'Phát triển Frontend & Web', slug: 'frontend-web', icon: 'Code' },
      { name: 'Mobile App (iOS / Android)', slug: 'mobile-app', icon: 'Code' },
      { name: 'Data Engineering & AI / ML', slug: 'data-ai-ml', icon: 'Cpu' },
      { name: 'DevOps, Cloud & Hạ tầng', slug: 'devops-cloud', icon: 'Database' },
      { name: 'Kiểm thử phần mềm (QA / QC)', slug: 'qa-testing', icon: 'Shield' },
      { name: 'An toàn thông tin (Cybersecurity)', slug: 'cybersecurity', icon: 'Shield' },
      { name: 'Phân tích nghiệp vụ (BA / Product)', slug: 'business-analyst-product', icon: 'Briefcase' },
    ],
    majors: ['Công nghệ thông tin', 'Khoa học máy tính', 'Kỹ thuật phần mềm', 'Hệ thống thông tin', 'Toán - Tin ứng dụng', 'An toàn thông tin'],
    educations: ['Cử nhân Công nghệ thông tin', 'Kỹ sư Kỹ thuật phần mềm', 'Thạc sĩ Khoa học máy tính', 'Cử nhân Hệ thống thông tin'],
    skills: ['TypeScript', 'React', 'Node.js', 'SQL Server', 'Java', 'Spring Boot', 'Python', 'Go', 'Docker', 'Kubernetes', 'AWS', 'PostgreSQL', 'Redis', 'CI/CD', 'GraphQL', 'Next.js', '.NET Core', 'Azure', 'Selenium', 'PyTorch'],
    roles: [
      'Backend Software Engineer', 'Frontend Developer', 'Fullstack Developer', 'Mobile Developer', 'DevOps Engineer',
      'Cloud Architect', 'Data Engineer', 'AI / Machine Learning Engineer', 'QA Automation Engineer',
      'Business Analyst (IT)', 'Product Owner', 'Site Reliability Engineer', 'Cybersecurity Specialist', 'Solution Architect',
    ],
    specializations: ['Fintech Core', 'E-Commerce High Traffic', 'Banking OpenAPI', 'Enterprise ERP SaaS', 'Real-time Analytics', 'Cloud Microservices', 'AI Copilot', 'Payment Gateway', 'Logistics Platform', 'Super App'],
    workContexts: ['Hybrid', 'Sản phẩm Global', 'Chuyển đổi số', 'Core Banking', 'Startup tăng trưởng nhanh', 'Đội ngũ Agile 40+'],
    companyPrefixes: ['VietTech', 'SaigonCloud', 'HanoiSoft', 'FinNext', 'SkyData', 'AetherLabs', 'BlueOrbit', 'PixelForge', 'SmartCore', 'NovaStack', 'MekongAI', 'TrueLink'],
    companySuffixes: ['Software', 'Digital Solutions', 'Technology JSC', 'Labs Vietnam', 'Cloud Systems', 'Tech Holdings'],
  },
  {
    domainKey: 'marketing',
    categories: [
      { name: 'Digital Marketing & Ads', slug: 'digital-marketing-ads', icon: 'Megaphone' },
      { name: 'Content Marketing & PR', slug: 'content-marketing-pr', icon: 'Megaphone' },
      { name: 'SEO / Performance Marketing', slug: 'seo-performance', icon: 'TrendingUp' },
      { name: 'Quản trị thương hiệu (Brand)', slug: 'brand-management', icon: 'Globe' },
    ],
    majors: ['Marketing', 'Truyền thông đa phương tiện', 'Quản trị kinh doanh', 'Quan hệ công chúng (PR)'],
    educations: ['Cử nhân Marketing', 'Cử nhân Truyền thông', 'Thạc sĩ Quản trị Thương hiệu', 'Cử nhân Kinh tế đối ngoại'],
    skills: ['Facebook Ads', 'Google Ads', 'TikTok Ads', 'SEO On-page', 'Google Analytics 4', 'Content Strategy', 'Copywriting', 'CRM HubSpot', 'PR Event', 'Social Listening', 'A/B Testing', 'Canva / Figma'],
    roles: [
      'Digital Marketing Executive', 'Performance Marketing Specialist', 'Content Marketing Lead', 'SEO Manager',
      'Brand Executive', 'Social Media Specialist', 'Trade Marketing Executive', 'PR & Communications Manager',
    ],
    specializations: ['FMCG & Bán lẻ', 'Thương mại điện tử', 'Saas B2B', 'Fintech & Ví điện tử', 'Bất động sản', 'EdTech', 'Mỹ phẩm & Làm đẹp'],
    workContexts: ['Chiến dịch đa kênh', 'Growth Hacking', 'Thương hiệu dẫn đầu', 'Thị trường Đông Nam Á'],
    companyPrefixes: ['AuraMedia', 'VinaBrand', 'PulseDigital', 'BrightWave', 'KitePR', 'GrowthSpark', 'SunMedia'],
    companySuffixes: ['Agency', 'Communications', 'Media JSC', 'Digital Group', 'Marketing Partners'],
  },
  {
    domainKey: 'sales',
    categories: [
      { name: 'Kinh doanh B2B / Enterprise', slug: 'b2b-enterprise-sales', icon: 'TrendingUp' },
      { name: 'Phát triển thị trường (BD)', slug: 'business-development', icon: 'Briefcase' },
      { name: 'Thương mại điện tử (E-Commerce)', slug: 'ecommerce-retail', icon: 'ShoppingBag' },
    ],
    majors: ['Quản trị kinh doanh', 'Thương mại quốc tế', 'Kinh tế', 'Marketing bán hàng'],
    educations: ['Cử nhân Quản trị kinh doanh', 'Cử nhân Thương mại quốc tế', 'Cử nhân Kinh tế', 'Cao đẳng Quản trị bán hàng'],
    skills: ['B2B Sales', 'Salesforce CRM', 'Đàm phán hợp đồng', 'Phát triển khách hàng mới', 'Account Management', 'Key Account', 'Kỹ năng thuyết trình', 'Quản lý KPI doanh số', 'E-commerce Operations'],
    roles: [
      'Chuyên viên Kinh doanh B2B', 'Business Development Manager', 'Key Account Executive', 'E-Commerce Operations Specialist',
      'Trưởng nhóm Kinh doanh Khu vực', 'Chuyên viên Tư vấn Giải pháp', 'Partnership Manager', 'Marketplace Merchandiser',
    ],
    specializations: ['Giải pháp SaaS Doanh nghiệp', 'Tài chính - Bảo hiểm', 'Sàn TMĐT', 'Thiết bị Công nghiệp', 'Logistics Quốc tế', 'Chuỗi Bán lẻ'],
    workContexts: ['Hoa hồng hấp dẫn', 'Thị trường miền Nam', 'Khách hàng Enterprise', 'Mở rộng đối tác'],
    companyPrefixes: ['Thịnh Vượng', 'Đông Dương', 'Đại Nam', 'Kim Long', 'Bình Minh', 'Phú Quốc', 'Hoàng Gia'],
    companySuffixes: ['Commerce', 'Trading JSC', 'Retail Group', 'Business Solutions', 'Distribution'],
  },
  {
    domainKey: 'finance',
    categories: [
      { name: 'Kế toán tổng hợp & Thuế', slug: 'accounting-tax', icon: 'DollarSign' },
      { name: 'Kiểm toán & Kiểm soát nội bộ', slug: 'audit-compliance', icon: 'Shield' },
      { name: 'Ngân hàng & Tín dụng', slug: 'banking-credit', icon: 'DollarSign' },
    ],
    majors: ['Kế toán', 'Kiểm toán', 'Tài chính - Ngân hàng', 'Tài chính doanh nghiệp', 'Kinh tế học'],
    educations: ['Cử nhân Kế toán - Kiểm toán', 'Cử nhân Tài chính Ngân hàng', 'Thạc sĩ Tài chính (CFA / ACCA)', 'Cử nhân Kinh tế tài chính'],
    skills: ['MISA AMIS', 'SAP FI/CO', 'Chuẩn mực VAS/IFRS', 'Kê khai thuế GTGT/TNDN', 'Excel nâng cao & VBA', 'Phân tích BCTC', 'Thẩm định tín dụng', 'Kiểm soát rủi ro', 'Power BI'],
    roles: [
      'Kế toán Tổng hợp', 'Kế toán Thuế', 'Chuyên viên Kiểm toán Nội bộ', 'Chuyên viên Phân tích Tài chính (FP&A)',
      'Chuyên viên Thẩm định Tín dụng', 'Kế toán Trưởng', 'Chuyên viên Nguồn vốn (Treasury)', 'Kiểm soát viên Tài chính',
    ],
    specializations: ['Chuỗi bán lẻ & F&B', 'Ngân hàng số', 'Doanh nghiệp FDI Sản xuất', 'Công ty Chứng khoán', 'Tập đoàn Đa ngành', 'Logistics & XNK'],
    workContexts: ['Theo chuẩn IFRS', 'Hệ thống ERP SAP', 'Báo cáo quản trị', 'Môi trường minh bạch'],
    companyPrefixes: ['Việt Tín', 'An Phát', 'Bảo Việt', 'Sài Gòn Capital', 'Hòa Bình', 'Nam Á'],
    companySuffixes: ['Finance', 'Audit & Tax', 'Holdings', 'Capital Partners', 'Advisory JSC'],
  },
  {
    domainKey: 'hr',
    categories: [
      { name: 'Tuyển dụng & Thu hút nhân tài', slug: 'talent-acquisition', icon: 'Users' },
      { name: 'C&B - Tiền lương & Phúc lợi', slug: 'compensation-benefits', icon: 'Users' },
      { name: 'Hành chính văn phòng & Pháp lý', slug: 'admin-office', icon: 'Briefcase' },
    ],
    majors: ['Quản trị nhân lực', 'Quản trị kinh doanh', 'Luật kinh tế', 'Tâm lý học tổ chức'],
    educations: ['Cử nhân Quản trị nhân lực', 'Cử nhân Luật', 'Thạc sĩ Quản trị tổ chức', 'Cử nhân Hành chính học'],
    skills: ['IT Recruitment', 'Headhunting', 'Tính lương C&B & BHXH', 'Luật Lao động Việt Nam', 'HRIS', 'Đào tạo & L&D', 'Employer Branding', 'Xây dựng KPI/OKR', 'Quản trị văn phòng'],
    roles: [
      'IT Recruiter / Talent Acquisition', 'Chuyên viên C&B Tổng hợp', 'HR Business Partner (HRBP)',
      'Chuyên viên Đào tạo & Phát triển (L&D)', 'Chuyên viên Hành chính Nhân sự', 'Trưởng phòng Nhân sự',
    ],
    specializations: ['Khối Công nghệ 500+ nhân sự', 'Nhà máy Sản xuất FDI', 'Chuỗi Cửa hàng Toàn quốc', 'Tập đoàn Dịch vụ', 'Startup Công nghệ'],
    workContexts: ['Văn hóa cởi mở', 'Phát triển con người', 'Quy trình chuẩn hóa', 'Đãi ngộ cạnh tranh'],
    companyPrefixes: ['Nhân Lực Việt', 'TalentHub', 'ConnectHR', 'Bình An', 'Tâm Việt', 'Sen Vàng'],
    companySuffixes: ['HR Solutions', 'Talent Partners', 'Group', 'Management JSC', 'Services'],
  },
  {
    domainKey: 'design',
    categories: [
      { name: 'Thiết kế Đồ họa & Sáng tạo', slug: 'graphic-design', icon: 'Palette' },
      { name: 'Kiến trúc & Thiết kế Nội thất', slug: 'architecture-interior', icon: 'Building' },
    ],
    majors: ['Thiết kế đồ họa', 'Mỹ thuật ứng dụng', 'Kiến trúc', 'Thiết kế nội thất', 'Tương tác người - máy'],
    educations: ['Cử nhân Thiết kế Đồ họa', 'Kiến trúc sư', 'Cử nhân Mỹ thuật công nghiệp', 'Cao đẳng Thiết kế Sáng tạo'],
    skills: ['Figma', 'Adobe Photoshop', 'Illustrator', 'After Effects', 'AutoCAD', '3ds Max', 'SketchUp', 'UI System', 'Motion Graphics', 'Branding Guideline'],
    roles: [
      'Senior UI/UX Designer', 'Product Designer', 'Graphic Designer', 'Motion Graphics Designer',
      'Kiến trúc sư Nội thất', 'Creative Art Director', '3D Visualization Artist',
    ],
    specializations: ['Mobile App & Web SaaS', 'Thương hiệu & Bao bì', 'Biệt thự & Căn hộ cao cấp', 'Game & Entertainment', 'Video Marketing'],
    workContexts: ['Studio sáng tạo', 'Thiết kế Design System', 'Dự án Quốc tế', 'Không gian làm việc mở'],
    companyPrefixes: ['Canvas Studio', 'Lumina Art', 'ArchSpace', 'Kreativ', 'Mộc An', 'PixelHouse'],
    companySuffixes: ['Design Studio', 'Creative', 'Architecture', 'Media & Art', 'JSC'],
  },
  {
    domainKey: 'education',
    categories: [
      { name: 'Giảng dạy & Đào tạo chuyên môn', slug: 'education-teaching', icon: 'GraduationCap' },
      { name: 'Đào tạo Anh ngữ & EdTech', slug: 'english-edtech', icon: 'GraduationCap' },
    ],
    majors: ['Sư phạm Anh', 'Ngôn ngữ Anh', 'Quản lý giáo dục', 'Công nghệ giáo dục'],
    educations: ['Cử nhân Sư phạm / Ngôn ngữ Anh (IELTS 7.5+)', 'Thạc sĩ TESOL', 'Cử nhân Quản lý Giáo dục', 'Chứng chỉ CELTA'],
    skills: ['IELTS Teaching', 'Curriculum Design', 'LMS Moodle / Canvas', 'Quản lý lớp học', 'Coaching & Mentoring', 'Giao tiếp sư phạm', 'Đánh giá năng lực'],
    roles: [
      'Giáo viên Tiếng Anh / IELTS', 'Chuyên viên Học thuật (Academic)', 'Giảng viên Đào tạo Công nghệ',
      'Quản lý Chương trình Đào tạo', 'Tư vấn Tuyển sinh Giáo dục', 'Instructional Designer',
    ],
    specializations: ['Luyện thi IELTS / SAT', 'Lập trình cho thiếu nhi & Sinh viên', 'Đào tạo Doanh nghiệp', 'Trường Quốc tế Liên cấp', 'Nền tảng EdTech'],
    workContexts: ['Môi trường học thuật chuẩn quốc tế', 'Hệ thống trường liên cấp', 'Đào tạo trực tuyến'],
    companyPrefixes: ['EduFuture', 'Việt Mỹ', 'Tri Thức Mới', 'Horizon', 'SmartEdu', 'GlobalMind'],
    companySuffixes: ['Academy', 'Education Group', 'EdTech', 'International School', 'Training Center'],
  },
  {
    domainKey: 'logistics',
    categories: [
      { name: 'Logistics & Xuất nhập khẩu', slug: 'logistics-import-export', icon: 'Truck' },
      { name: 'Quản lý chuỗi cung ứng & Kho vận', slug: 'supply-chain-warehouse', icon: 'Truck' },
    ],
    majors: ['Kinh tế vận tải biển', 'Logistics & Quản lý chuỗi cung ứng', 'Kinh doanh quốc tế', 'Ngoại thương'],
    educations: ['Cử nhân Logistics & Chuỗi cung ứng', 'Cử nhân Kinh tế đối ngoại', 'Cử nhân Thương mại Quốc tế'],
    skills: ['Khai báo Hải quan VNACCS', 'Incoterms 2020', 'WMS / SAP MM', 'Booking tàu biển & Air Freight', 'Quản lý tồn kho', 'Đàm phán Forwarder', 'Chứng từ C/O & L/C'],
    roles: [
      'Chuyên viên Chứng từ Xuất nhập khẩu', 'Supply Chain Planner', 'Freight Forwarder Executive',
      'Quản lý Kho vận (Warehouse Manager)', 'Chuyên viên Thu mua Quốc tế (Purchasing)', 'Điều phối Vận tải',
    ],
    specializations: ['Cảng biển & Sea Freight', 'E-Commerce Fulfillment', 'Chuỗi lạnh Thực phẩm', 'Nhà máy Điện tử FDI', 'Chuyển phát nhanh Toàn quốc'],
    workContexts: ['Kho vận tự động hóa', 'Khu công nghiệp trọng điểm', 'Cảng Cát Lái / Hải Phòng'],
    companyPrefixes: ['Đông Hải', 'TransViet', 'MekongCargo', 'Sài Gòn Port', 'Pacific Link', 'Việt Logi'],
    companySuffixes: ['Logistics', 'Supply Chain', 'Freight Forwarding', 'Shipping JSC', 'Express'],
  },
  {
    domainKey: 'engineering',
    categories: [
      { name: 'Kỹ thuật Cơ khí & Chế tạo', slug: 'mechanical-engineering', icon: 'Wrench' },
      { name: 'Điện - Điện tử & Tự động hóa', slug: 'electrical-automation', icon: 'Cpu' },
      { name: 'Xây dựng & Quản lý dự án công trình', slug: 'construction-civil', icon: 'Building' },
    ],
    majors: ['Kỹ thuật cơ khí', 'Kỹ thuật điện - tự động hóa', 'Cơ điện tử', 'Xây dựng dân dụng & công nghiệp'],
    educations: ['Kỹ sư Cơ khí Chế tạo', 'Kỹ sư Điện - Tự động hóa', 'Kỹ sư Xây dựng', 'Kỹ sư Cơ điện tử'],
    skills: ['AutoCAD / SolidWorks', 'Lập trình PLC Siemens / Mitsubishi', 'SCADA', 'Quản lý bảo trì TPM', 'QS / Dự toán xây dựng', 'ISO 9001', 'An toàn lao động HSE', 'BIM Revit'],
    roles: [
      'Kỹ sư Tự động hóa PLC', 'Kỹ sư Cơ khí Thiết kế', 'Kỹ sư Bảo trì Nhà máy',
      'Kỹ sư Giám sát Xây dựng (MEP)', 'Trưởng ca Sản xuất', 'Kỹ sư QA/QC Nhà máy',
    ],
    specializations: ['Nhà máy Bán dẫn & Điện tử', 'Dây chuyền FMCG Tự động', 'Năng lượng mặt trời & Điện gió', 'Cao ốc & Hạ tầng đô thị', 'Cơ khí chính xác CNC'],
    workContexts: ['KCN VSIP / Khu CNC', 'Dự án trọng điểm', 'Tiêu chuẩn Nhật Bản / Châu Âu'],
    companyPrefixes: ['Bách Khoa', 'Cơ Điện Việt', 'Tân Cảng', 'Delta', 'Hải Đăng', 'Minh Hưng'],
    companySuffixes: ['Engineering', 'Manufacturing JSC', 'Industrial', 'Construction Group', 'Automation'],
  },
  {
    domainKey: 'other',
    categories: [
      { name: 'Y tế - Dược phẩm & HealthTech', slug: 'healthcare-pharma', icon: 'HeartPulse' },
      { name: 'Bất động sản & Quản lý tài sản', slug: 'real-estate', icon: 'Building' },
      { name: 'Luật - Pháp chế doanh nghiệp', slug: 'legal-compliance', icon: 'Scale' },
      { name: 'Du lịch - Nhà hàng - Khách sạn', slug: 'hospitality-tourism', icon: 'Plane' },
    ],
    majors: ['Dược học', 'Quản trị khách sạn', 'Luật kinh tế', 'Bất động sản', 'Quản trị dịch vụ'],
    educations: ['Dược sĩ Đại học', 'Cử nhân Luật', 'Cử nhân Quản trị Khách sạn Du lịch', 'Cử nhân Kinh doanh Bất động sản'],
    skills: ['Tư vấn Pháp lý Hợp đồng', 'Đăng ký lưu hành thuốc GMP', 'Quản lý vận hành 5 sao', 'Môi giới & Thẩm định BĐS', 'Chăm sóc khách hàng VIP', 'Đàm phán thương mại'],
    roles: [
      'Chuyên viên Pháp chế Doanh nghiệp', 'Trình dược viên Kênh Bệnh viện (ETC)', 'Quản lý Vận hành Khách sạn',
      'Chuyên viên Tư vấn Đầu tư Bất động sản', 'Luật sư Nội bộ (In-house Counsel)', 'Điều hành Tour Quốc tế',
    ],
    specializations: ['Hệ thống Bệnh viện Tư nhân', 'Nghỉ dưỡng Resort 5 sao', 'Pháp chế Công nghệ & M&A', 'Dự án Đô thị Thông minh'],
    workContexts: ['Dịch vụ cao cấp', 'Chuẩn mực quốc tế', 'Phúc lợi toàn diện'],
    companyPrefixes: ['Phúc An', 'SunHorizon', 'LexViet', 'Sức Sống Mới', 'Nam Long', 'Pearl Bay'],
    companySuffixes: ['Pharma', 'Hospitality', 'Legal Partners', 'Real Estate', 'Healthcare JSC'],
  },
];

export const VIETNAM_CITIES = [
  { city: 'TP. Hồ Chí Minh', weight: 0.36 },
  { city: 'Hà Nội', weight: 0.32 },
  { city: 'Đà Nẵng', weight: 0.10 },
  { city: 'Bình Dương', weight: 0.05 },
  { city: 'Đồng Nai', weight: 0.03 },
  { city: 'Hải Phòng', weight: 0.03 },
  { city: 'Cần Thơ', weight: 0.03 },
  { city: 'Bắc Ninh', weight: 0.02 },
  { city: 'Remote', weight: 0.04 },
  { city: 'Khánh Hòa', weight: 0.02 },
];

export const VN_SURNAMES = [
  'Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng',
  'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Trịnh', 'Đinh', 'Tạ', 'Mai',
  'Đoàn', 'Trương', 'Châu', 'Cao', 'Lương', 'Vương', 'Tô', 'Hà', 'Tăng', 'Kiều',
];

export const VN_MIDDLES_MALE = [
  'Văn', 'Minh', 'Hoàng', 'Quốc', 'Gia', 'Thanh', 'Đức', 'Tuấn', 'Hữu', 'Công', 'Quang', 'Bảo', 'Anh', 'Nhật',
];
export const VN_MIDDLES_FEMALE = [
  'Thị', 'Ngọc', 'Thùy', 'Phương', 'Minh', 'Thanh', 'Khánh', 'Bích', 'Bảo', 'Gia', 'Kim', 'Thu', 'Hồng', 'Quỳnh',
];

export const VN_GIVEN_MALE = [
  'An', 'Bình', 'Dũng', 'Duy', 'Đạt', 'Hải', 'Hiếu', 'Hoàng', 'Hùng', 'Huy',
  'Khang', 'Khoa', 'Khôi', 'Kiên', 'Lâm', 'Long', 'Minh', 'Nam', 'Nghĩa', 'Phong',
  'Phúc', 'Quân', 'Quang', 'Sơn', 'Tâm', 'Tân', 'Thắng', 'Thành', 'Thịnh', 'Tiến',
  'Toàn', 'Trí', 'Trung', 'Tú', 'Tuấn', 'Tùng', 'Việt', 'Vinh', 'Vũ',
];
export const VN_GIVEN_FEMALE = [
  'Ánh', 'Châu', 'Chi', 'Dung', 'Giang', 'Hà', 'Hạnh', 'Hiền', 'Hoa', 'Hương',
  'Khánh', 'Lam', 'Lan', 'Linh', 'Ly', 'Mai', 'My', 'Ngân', 'Ngọc', 'Nhi',
  'Nhung', 'Oanh', 'Phương', 'Quyên', 'Quỳnh', 'Tâm', 'Thảo', 'Thu', 'Thúy', 'Tiên',
  'Trang', 'Trinh', 'Trúc', 'Uyên', 'Vân', 'Vy', 'Xuân', 'Yến',
];

export const COMPANY_SIZES = [
  '10 - 50 nhân viên',
  '50 - 150 nhân viên',
  '150 - 500 nhân viên',
  '500 - 1,000 nhân viên',
  '1,000 - 5,000 nhân viên',
  '5,000+ nhân viên',
];

export const JOB_TYPES: Array<'full-time' | 'part-time' | 'remote' | 'contract' | 'internship'> = [
  'full-time',
  'full-time',
  'full-time',
  'full-time',
  'remote',
  'part-time',
  'contract',
  'internship',
];

export const JOB_LEVELS: Array<'intern' | 'junior' | 'middle' | 'senior' | 'lead' | 'manager'> = [
  'intern',
  'junior',
  'middle',
  'senior',
  'lead',
  'manager',
];

const LOGO_PALETTES = [
  ['#4F46E5', '#6366F1'],
  ['#0EA5E9', '#0284C7'],
  ['#10B981', '#059669'],
  ['#F59E0B', '#D97706'],
  ['#EF4444', '#DC2626'],
  ['#8B5CF6', '#7C3AED'],
  ['#EC4899', '#DB2777'],
  ['#14B8A6', '#0D9488'],
];

/**
 * Generates an inline SVG data-URI monogram logo so every simulated company
 * renders reliably without third-party hotlink errors or broken images.
 */
export function buildCompanySvgLogo(name: string, index: number): string {
  const words = stripVietnamese(name)
    .split(/\s+/)
    .filter((w) => w.length > 0 && !['Cong', 'ty', 'Co', 'phan', 'TNHH', 'Tap', 'doan', 'JSC'].includes(w));
  const initials = ((words[0]?.[0] || 'C') + (words[1]?.[0] || words[0]?.[1] || 'P')).toUpperCase();
  const [c1] = LOGO_PALETTES[index % LOGO_PALETTES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${c1}"/><text x="32" y="42" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-size="25" font-weight="700">${initials}</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

export function pickWeightedCity(rng: () => number): string {
  const r = rng();
  let acc = 0;
  for (const item of VIETNAM_CITIES) {
    acc += item.weight;
    if (r <= acc) return item.city;
  }
  return 'TP. Hồ Chí Minh';
}

export function pickSubset<T>(arr: T[], min: number, max: number, rng: () => number): T[] {
  const count = Math.min(arr.length, min + Math.floor(rng() * (max - min + 1)));
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/** Generate a realistic timestamp with upward monthly growth curve across [startDate, endDate] */
export function randomDateInRange(start: Date, end: Date, rng: () => number, growthBias = 1.4): Date {
  const s = start.getTime();
  const e = Math.max(s + 60000, end.getTime());
  // Power curve skews more records slightly toward recent months while still populating all 12 months
  const u = Math.pow(rng(), 1 / growthBias);
  return new Date(s + u * (e - s));
}

export function formatSqlDateOnly(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function salaryRangeForLevel(level: string, domainKey: string, rng: () => number): [number, number] {
  const mult = domainKey === 'it' ? 1.25 : domainKey === 'finance' || domainKey === 'engineering' ? 1.05 : 0.95;
  let baseMin = 12;
  let spread = 8;
  switch (level) {
    case 'intern':
      baseMin = 4 + Math.floor(rng() * 3);
      spread = 3;
      break;
    case 'junior':
      baseMin = 10 + Math.floor(rng() * 6);
      spread = 6;
      break;
    case 'middle':
      baseMin = 18 + Math.floor(rng() * 10);
      spread = 10;
      break;
    case 'senior':
      baseMin = 30 + Math.floor(rng() * 15);
      spread = 16;
      break;
    case 'lead':
      baseMin = 42 + Math.floor(rng() * 18);
      spread = 22;
      break;
    case 'manager':
      baseMin = 38 + Math.floor(rng() * 20);
      spread = 25;
      break;
  }
  const minM = Math.max(4, Math.round(baseMin * mult));
  const maxM = minM + Math.max(3, Math.round(spread * mult));
  return [minM * 1_000_000, maxM * 1_000_000];
}
