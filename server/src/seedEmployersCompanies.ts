import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db, initializeDatabase } from './config/database';
import { CategoryModel } from './models/Category';

interface SeedEmployerSpec {
  email: string;
  contactName: string;
  phone: string;
  companyName: string;
  logo: string;
  website: string;
  description: string;
  location: string;
  size: string;
  industry: string;
  isPremium: boolean;
  jobs: {
    categoryKeyword: string;
    title: string;
    description: string;
    requirements: string;
    salaryMin: number;
    salaryMax: number;
    location: string;
    jobType: 'full-time' | 'part-time' | 'remote' | 'contract' | 'internship';
    level: 'intern' | 'junior' | 'middle' | 'senior' | 'lead' | 'manager';
    status: 'approved' | 'pending';
    deadline: string;
  }[];
}

const NEW_EMPLOYERS: SeedEmployerSpec[] = [
  {
    email: 'momo@jobportal.com',
    contactName: 'Trần Hoàng Minh (MoMo HR)',
    phone: '0908112233',
    companyName: 'MoMo (M_Service)',
    logo: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=150&auto=format&fit=crop&q=80',
    website: 'https://momo.vn',
    description:
      'MoMo là Siêu Ứng Dụng Tài Chính hàng đầu Việt Nam phục vụ hơn 30 triệu người dùng với hệ sinh thái thanh toán, đầu tư và bảo hiểm số.',
    location: 'TP. Hồ Chí Minh',
    size: '2,000 - 5,000 nhân viên',
    industry: 'Fintech & Ví điện tử',
    isPremium: true,
    jobs: [
      {
        categoryKeyword: 'Công nghệ',
        title: 'Senior Java / Kotlin Microservices Engineer (Fintech)',
        description:
          'Thiết kế và phát triển các dịch vụ thanh toán thời gian thực chịu tải hàng triệu giao dịch mỗi ngày cho hệ sinh thái MoMo.',
        requirements:
          '- Tối thiểu 3 năm kinh nghiệm Java/Spring Boot hoặc Kotlin.\n- Kinh nghiệm Kafka, Redis, Distributed Tracing.',
        salaryMin: 35000000,
        salaryMax: 58000000,
        location: 'TP. Hồ Chí Minh',
        jobType: 'full-time',
        level: 'senior',
        status: 'approved',
        deadline: '2027-01-30',
      },
      {
        categoryKeyword: 'Tài chính',
        title: 'Chuyên viên Kiểm soát Rủi ro Thanh toán (Risk Analyst)',
        description:
          'Phân tích hành vi giao dịch, xây dựng rule phòng chống gian lận tài chính và tối ưu quy trình kiểm soát rủi ro.',
        requirements:
          '- Tốt nghiệp Tài chính - Ngân hàng hoặc Khoa học dữ liệu.\n- Thành thạo SQL, Python là lợi thế.',
        salaryMin: 22000000,
        salaryMax: 34000000,
        location: 'TP. Hồ Chí Minh',
        jobType: 'full-time',
        level: 'middle',
        status: 'approved',
        deadline: '2027-01-20',
      },
    ],
  },
  {
    email: 'shopee@jobportal.com',
    contactName: 'Lê Ngọc Anh (Shopee Talent)',
    phone: '0918223344',
    companyName: 'Shopee Vietnam',
    logo: 'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?w=150&auto=format&fit=crop&q=80',
    website: 'https://careers.shopee.vn',
    description:
      'Shopee là nền tảng thương mại điện tử hàng đầu tại Đông Nam Á và Đài Loan, kết nối hàng triệu người mua và nhà bán hàng mỗi ngày.',
    location: 'TP. Hồ Chí Minh, Hà Nội',
    size: '5,000+ nhân viên',
    industry: 'Thương mại điện tử',
    isPremium: true,
    jobs: [
      {
        categoryKeyword: 'Công nghệ',
        title: 'Backend Software Engineer (Go / Python - E-Commerce)',
        description:
          'Phát triển hệ thống tìm kiếm, khuyến mãi Flash Sale và xử lý đơn hàng quy mô khu vực.',
        requirements:
          '- 2+ năm kinh nghiệm Go, Python hoặc C++.\n- Hiểu sâu về thuật toán, cơ sở dữ liệu phân tán.',
        salaryMin: 32000000,
        salaryMax: 52000000,
        location: 'Hà Nội',
        jobType: 'full-time',
        level: 'middle',
        status: 'approved',
        deadline: '2027-02-01',
      },
      {
        categoryKeyword: 'Marketing',
        title: 'Campaign Marketing Executive (Mega Sale)',
        description:
          'Lên ý tưởng và điều phối các chiến dịch 9.9, 11.11, 12.12 phối hợp cùng KOL/Affiliate và các nhãn hàng lớn.',
        requirements:
          '- Từ 1.5 năm kinh nghiệm Brand/Campaign Marketing.\n- Sáng tạo, chịu áp lực tốt trong mùa cao điểm.',
        salaryMin: 18000000,
        salaryMax: 28000000,
        location: 'TP. Hồ Chí Minh',
        jobType: 'full-time',
        level: 'junior',
        status: 'approved',
        deadline: '2027-01-15',
      },
    ],
  },
  {
    email: 'grab@jobportal.com',
    contactName: 'Phạm Quốc Bảo (Grab Careers)',
    phone: '0909334455',
    companyName: 'Grab Vietnam',
    logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=150&auto=format&fit=crop&q=80',
    website: 'https://grab.careers',
    description:
      'Grab là siêu ứng dụng đa dịch vụ hàng đầu Đông Nam Á cung cấp dịch vụ đặt xe, giao đồ ăn GrabFood và thanh toán không tiền mặt.',
    location: 'TP. Hồ Chí Minh',
    size: '1,000 - 3,000 nhân viên',
    industry: 'Siêu ứng dụng & Vận tải số',
    isPremium: true,
    jobs: [
      {
        categoryKeyword: 'Công nghệ',
        title: 'Lead iOS Developer (Swift / SwiftUI)',
        description:
          'Dẫn dắt đội ngũ phát triển tính năng bản đồ, định vị và thanh toán trên ứng dụng Grab iOS.',
        requirements:
          '- 4+ năm kinh nghiệm phát triển iOS native.\n- Am hiểu kiến trúc Clean/MVVM và tối ưu bộ nhớ.',
        salaryMin: 40000000,
        salaryMax: 65000000,
        location: 'TP. Hồ Chí Minh',
        jobType: 'full-time',
        level: 'lead',
        status: 'approved',
        deadline: '2027-01-25',
      },
      {
        categoryKeyword: 'Bán hàng',
        title: 'Merchant Acquisition Specialist (GrabFood)',
        description:
          'Mở rộng mạng lưới đối tác nhà hàng/quán ăn tham gia hệ sinh thái GrabFood tại khu vực TP.HCM.',
        requirements:
          '- Kinh nghiệm kinh doanh/phát triển thị trường từ 1 năm.\n- Kỹ năng giao tiếp và đàm phán thuyết phục.',
        salaryMin: 14000000,
        salaryMax: 24000000,
        location: 'TP. Hồ Chí Minh',
        jobType: 'full-time',
        level: 'junior',
        status: 'approved',
        deadline: '2027-01-18',
      },
    ],
  },
  {
    email: 'tiki@jobportal.com',
    contactName: 'Nguyễn Minh Thư (Tiki HR)',
    phone: '0933445566',
    companyName: 'Tiki Corporation',
    logo: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=150&auto=format&fit=crop&q=80',
    website: 'https://tiki.vn',
    description:
      'Tiki là sàn thương mại điện tử uy tín tại Việt Nam nổi tiếng với dịch vụ giao nhanh TikiNOW 2 giờ và kho vận hiện đại.',
    location: 'TP. Hồ Chí Minh',
    size: '1,000 - 2,000 nhân viên',
    industry: 'Thương mại điện tử & Logistics',
    isPremium: false,
    jobs: [
      {
        categoryKeyword: 'Quản lý',
        title: 'Product Owner (Warehouse & Logistics Tech)',
        description:
          'Phát triển hệ thống quản lý kho vận thông minh WMS và tối ưu lộ trình giao hàng TikiNOW.',
        requirements:
          '- 2+ năm kinh nghiệm Product Owner / BA.\n- Tư duy hệ thống tốt, am hiểu chuỗi cung ứng.',
        salaryMin: 26000000,
        salaryMax: 40000000,
        location: 'TP. Hồ Chí Minh',
        jobType: 'full-time',
        level: 'middle',
        status: 'approved',
        deadline: '2027-01-22',
      },
      {
        categoryKeyword: 'Chăm sóc',
        title: 'Chuyên viên Giải quyết Khiếu nại Khách hàng',
        description:
          'Hỗ trợ xử lý các đơn hàng phát sinh vấn đề, đảm bảo trải nghiệm mua sắm hài lòng cho khách hàng Tiki.',
        requirements:
          '- Kiên nhẫn, khéo léo trong xử lý tình huống.\n- Ưu tiên ứng viên từng làm CSKH sàn TMĐT.',
        salaryMin: 11000000,
        salaryMax: 16000000,
        location: 'TP. Hồ Chí Minh',
        jobType: 'full-time',
        level: 'junior',
        status: 'pending',
        deadline: '2027-01-28',
      },
    ],
  },
  {
    email: 'vinbigdata@jobportal.com',
    contactName: 'Đỗ Hải Đăng (VinBigData Talent)',
    phone: '0944556677',
    companyName: 'VinBigData (Vingroup)',
    logo: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=150&auto=format&fit=crop&q=80',
    website: 'https://vinbigdata.com',
    description:
      'VinBigData là công ty nghiên cứu và phát triển Trí tuệ nhân tạo (AI), Generative AI và Dữ liệu lớn hàng đầu thuộc Tập đoàn Vingroup.',
    location: 'Hà Nội',
    size: '500 - 1,000 nhân viên',
    industry: 'Trí tuệ nhân tạo (AI) & Big Data',
    isPremium: true,
    jobs: [
      {
        categoryKeyword: 'Công nghệ',
        title: 'AI Research Engineer (NLP & Large Language Models)',
        description:
          'Nghiên cứu, huấn luyện và tinh chỉnh các mô hình ngôn ngữ lớn tiếng Việt (ViGPT) và trợ lý ảo thông minh.',
        requirements:
          '- Thành thạo PyTorch, Transformers, RAG, Fine-tuning LLM.\n- Có công bố khoa học hoặc dự án AI thực tế là lợi thế lớn.',
        salaryMin: 40000000,
        salaryMax: 70000000,
        location: 'Hà Nội',
        jobType: 'full-time',
        level: 'senior',
        status: 'approved',
        deadline: '2027-02-10',
      },
      {
        categoryKeyword: 'Thiết kế',
        title: 'UI/UX Designer (AI Assistant Platform)',
        description:
          'Thiết kế giao diện tương tác hội thoại AI và dashboard quản trị tri thức doanh nghiệp.',
        requirements:
          '- Thành thạo Figma, tư duy sản phẩm hiện đại.\n- Ít nhất 2 năm kinh nghiệm thiết kế B2B SaaS.',
        salaryMin: 20000000,
        salaryMax: 32000000,
        location: 'Hà Nội',
        jobType: 'full-time',
        level: 'middle',
        status: 'approved',
        deadline: '2027-01-29',
      },
    ],
  },
  {
    email: 'kms@jobportal.com',
    contactName: 'Võ Thị Thảo Nhi (KMS Recruitment)',
    phone: '0965667788',
    companyName: 'KMS Technology',
    logo: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=150&auto=format&fit=crop&q=80',
    website: 'https://kms-technology.com',
    description:
      'KMS Technology là doanh nghiệp phát triển phần mềm và tư vấn công nghệ hàng đầu với hơn 1,500 kỹ sư tại Việt Nam và Hoa Kỳ.',
    location: 'TP. Hồ Chí Minh, Đà Nẵng',
    size: '1,000 - 2,000 nhân viên',
    industry: 'Công nghệ thông tin',
    isPremium: false,
    jobs: [
      {
        categoryKeyword: 'Công nghệ',
        title: 'Automation QA Engineer (Selenium / Cypress / Playwright)',
        description:
          'Xây dựng framework kiểm thử tự động cho các sản phẩm Healthcare và Fintech của khách hàng Mỹ.',
        requirements:
          '- Từ 2 năm kinh nghiệm Automation Testing với Java/JS/TS.\n- Tiếng Anh giao tiếp khá.',
        salaryMin: 22000000,
        salaryMax: 35000000,
        location: 'Đà Nẵng',
        jobType: 'full-time',
        level: 'middle',
        status: 'approved',
        deadline: '2027-01-24',
      },
      {
        categoryKeyword: 'Nhân sự',
        title: 'IT Talent Acquisition Specialist',
        description:
          'Triển khai quy trình tuyển dụng kỹ sư phần mềm tại thị trường Đà Nẵng và TP. Hồ Chí Minh.',
        requirements:
          '- Kinh nghiệm tuyển dụng IT từ 1.5 năm.\n- Tiếng Anh đọc viết tốt.',
        salaryMin: 16000000,
        salaryMax: 24000000,
        location: 'Đà Nẵng',
        jobType: 'full-time',
        level: 'junior',
        status: 'pending',
        deadline: '2027-01-31',
      },
    ],
  },
  {
    email: 'techcombank@jobportal.com',
    contactName: 'Hoàng Gia Huy (Techcombank Digital HR)',
    phone: '0976778899',
    companyName: 'Techcombank Digital',
    logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=150&auto=format&fit=crop&q=80',
    website: 'https://techcombankjobs.com',
    description:
      'Khối Công nghệ & Ngân hàng số Techcombank dẫn đầu chuyển đổi số ngành tài chính Việt Nam với nền tảng Cloud-native hiện đại.',
    location: 'Hà Nội, TP. Hồ Chí Minh',
    size: '5,000+ nhân viên',
    industry: 'Ngân hàng số & Fintech',
    isPremium: true,
    jobs: [
      {
        categoryKeyword: 'Công nghệ',
        title: 'Cloud Security Architect (AWS & Kubernetes)',
        description:
          'Thiết kế kiến trúc bảo mật hạ tầng ngân hàng số trên AWS và đảm bảo tuân thủ tiêu chuẩn PCI-DSS.',
        requirements:
          '- 5+ năm kinh nghiệm Cloud Security / DevSecOps.\n- Chứng chỉ AWS Security hoặc CISSP là điểm cộng lớn.',
        salaryMin: 45000000,
        salaryMax: 75000000,
        location: 'Hà Nội',
        jobType: 'full-time',
        level: 'senior',
        status: 'approved',
        deadline: '2027-02-05',
      },
      {
        categoryKeyword: 'Tài chính',
        title: 'Data Analyst (Retail Banking)',
        description:
          'Phân tích hành vi khách hàng cá nhân, tối ưu hóa tỷ lệ sử dụng thẻ và sản phẩm đầu tư trên Techcombank Mobile.',
        requirements:
          '- Thành thạo SQL, PowerBI/Tableau và Python.\n- Tư duy logic sắc bén.',
        salaryMin: 24000000,
        salaryMax: 38000000,
        location: 'Hà Nội',
        jobType: 'full-time',
        level: 'middle',
        status: 'approved',
        deadline: '2027-01-27',
      },
    ],
  },
  {
    email: 'rikkeisoft@jobportal.com',
    contactName: 'Nguyễn Thanh Tùng (Rikkeisoft HR)',
    phone: '0988990011',
    companyName: 'Rikkeisoft',
    logo: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=150&auto=format&fit=crop&q=80',
    website: 'https://rikkeisoft.com',
    description:
      'Rikkeisoft là tập đoàn công nghệ phát triển phần mềm hàng đầu Việt Nam có chi nhánh tại Hà Nội, Đà Nẵng, TP.HCM và Tokyo.',
    location: 'Hà Nội, Đà Nẵng, TP. Hồ Chí Minh',
    size: '1,600+ nhân viên',
    industry: 'Công nghệ thông tin & Outsourcing',
    isPremium: false,
    jobs: [
      {
        categoryKeyword: 'Công nghệ',
        title: 'Bridge Software Engineer (BrSE Tiếng Nhật N2)',
        description:
          'Làm cầu nối kỹ thuật trực tiếp với khách hàng Nhật Bản, phân tích yêu cầu và quản lý chất lượng bàn giao.',
        requirements:
          '- Có chứng chỉ JLPT N2 trở lên.\n- Có nền tảng lập trình Web hoặc Mobile tối thiểu 2 năm.',
        salaryMin: 30000000,
        salaryMax: 50000000,
        location: 'Hà Nội',
        jobType: 'full-time',
        level: 'senior',
        status: 'approved',
        deadline: '2027-01-26',
      },
      {
        categoryKeyword: 'Công nghệ',
        title: 'Junior .NET / Angular Developer',
        description:
          'Tham gia phát triển ứng dụng quản trị doanh nghiệp cho đối tác thị trường Nhật Bản.',
        requirements:
          '- Có từ 1 năm kinh nghiệm C# .NET Core và SQL Server.\n- Nhiệt huyết, ham học hỏi.',
        salaryMin: 14000000,
        salaryMax: 22000000,
        location: 'Đà Nẵng',
        jobType: 'full-time',
        level: 'junior',
        status: 'pending',
        deadline: '2027-02-02',
      },
    ],
  },
  {
    email: 'base@jobportal.com',
    contactName: 'Phạm Hồng Ngọc (Base.vn)',
    phone: '0912009988',
    companyName: 'Base.vn',
    logo: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=150&auto=format&fit=crop&q=80',
    website: 'https://base.vn',
    description:
      'Base.vn là nền tảng SaaS quản trị doanh nghiệp phổ biến nhất Việt Nam phục vụ hơn 9,000+ doanh nghiệp.',
    location: 'Hà Nội',
    size: '300 - 500 nhân viên',
    industry: 'Nền tảng Quản trị Doanh nghiệp SaaS',
    isPremium: false,
    jobs: [
      {
        categoryKeyword: 'Bán hàng',
        title: 'B2B SaaS Account Executive',
        description:
          'Tư vấn giải pháp chuyển đổi số quản trị nhân sự và quy trình cho Ban Giám Đốc các doanh nghiệp vừa và lớn.',
        requirements:
          '- 1+ năm kinh nghiệm tư vấn B2B hoặc phần mềm doanh nghiệp.\n- Kỹ năng thuyết trình, đàm phán xuất sắc.',
        salaryMin: 18000000,
        salaryMax: 35000000,
        location: 'Hà Nội',
        jobType: 'full-time',
        level: 'middle',
        status: 'approved',
        deadline: '2027-01-21',
      },
      {
        categoryKeyword: 'Công nghệ',
        title: 'Fullstack PHP / TypeScript Engineer (SaaS)',
        description:
          'Phát triển và tối ưu các ứng dụng quản trị Base Workflow, Base HRM phục vụ hàng trăm nghìn người dùng đồng thời.',
        requirements:
          '- Kinh nghiệm PHP / Node.js, TypeScript, MySQL/SQL Server.\n- Tư duy viết code sạch và tối ưu truy vấn.',
        salaryMin: 20000000,
        salaryMax: 32000000,
        location: 'Hà Nội',
        jobType: 'full-time',
        level: 'middle',
        status: 'pending',
        deadline: '2027-02-03',
      },
    ],
  },
];

async function seedEmployersAndCompanies() {
  console.log('🚀 Đang thêm Nhà tuyển dụng và Doanh nghiệp vào SQL Server...');
  await initializeDatabase();

  const passwordHash = await bcrypt.hash('123456', 10);
  const categories = await db.all<{ id: string; name: string }>('SELECT id, name FROM categories');
  const findCatId = (keyword: string) =>
    categories.find((c) => c.name.toLowerCase().includes(keyword.toLowerCase()))?.id || categories[0]?.id || null;

  let employersAdded = 0;
  let companiesAdded = 0;
  let jobsAdded = 0;

  for (const spec of NEW_EMPLOYERS) {
    let user = await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?', [spec.email]);
    let userId: string;

    if (!user) {
      userId = uuidv4();
      await db.run(
        `INSERT INTO users (id, email, password_hash, role, status) VALUES (?, ?, ?, 'employer', 'active')`,
        [userId, spec.email, passwordHash]
      );
      await db.run(
        `INSERT INTO profiles (id, user_id, full_name, phone, location) VALUES (?, ?, ?, ?, ?)`,
        [uuidv4(), userId, spec.contactName, spec.phone, spec.location]
      );
      employersAdded++;
    } else {
      userId = user.id;
    }

    let company = await db.get<{ id: string }>('SELECT id FROM companies WHERE user_id = ?', [userId]);
    let companyId: string;

    if (!company) {
      companyId = uuidv4();
      await db.run(
        `INSERT INTO companies (id, user_id, company_name, logo, website, description, location, size, industry, is_premium, premium_plan, premium_until)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          companyId,
          userId,
          spec.companyName,
          spec.logo,
          spec.website,
          spec.description,
          spec.location,
          spec.size,
          spec.industry,
          spec.isPremium ? 1 : 0,
          spec.isPremium ? 'vip' : 'free',
          spec.isPremium ? '2028-12-31 23:59:59' : null,
        ]
      );
      companiesAdded++;
    } else {
      companyId = company.id;
    }

    for (const j of spec.jobs) {
      const exists = await db.get('SELECT id FROM jobs WHERE title = ? AND company_id = ?', [j.title, companyId]);
      if (!exists) {
        await db.run(
          `INSERT INTO jobs (id, company_id, category_id, title, description, requirements, salary_min, salary_max, location, job_type, level, status, deadline)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            uuidv4(),
            companyId,
            findCatId(j.categoryKeyword),
            j.title,
            j.description,
            j.requirements,
            j.salaryMin,
            j.salaryMax,
            j.location,
            j.jobType,
            j.level,
            j.status,
            j.deadline,
          ]
        );
        jobsAdded++;
      }
    }
  }

  await CategoryModel.updateAllJobCounts();

  const totalEmployers = (await db.get<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM users WHERE role = 'employer'"))?.cnt;
  const totalCompanies = (await db.get<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM companies'))?.cnt;
  const totalJobs = (await db.get<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM jobs'))?.cnt;

  console.log(`✅ Đã thêm ${employersAdded} Nhà tuyển dụng, ${companiesAdded} Doanh nghiệp, ${jobsAdded} Tin tuyển dụng.`);
  console.log(`📊 Tổng hiện có -> Nhà tuyển dụng: ${totalEmployers} | Doanh nghiệp: ${totalCompanies} | Việc làm: ${totalJobs}`);
  process.exit(0);
}

seedEmployersAndCompanies().catch((err) => {
  console.error('❌ Lỗi khi thêm nhà tuyển dụng & doanh nghiệp:', err);
  process.exit(1);
});
