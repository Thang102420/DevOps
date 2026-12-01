import bcrypt from 'bcryptjs';
import { db, initializeDatabase } from './config/database';
import { v4 as uuidv4 } from 'uuid';

async function seed() {
  console.log('🌱 Starting database seeding...');
  await initializeDatabase();

  // Clear existing data
  await db.exec('DELETE FROM applications');
  await db.exec('DELETE FROM jobs');
  await db.exec('DELETE FROM companies');
  await db.exec('DELETE FROM profiles');
  await db.exec('DELETE FROM categories');
  await db.exec('DELETE FROM users');

  const defaultPasswordHash = await bcrypt.hash('123456', 10);
  const adminPasswordHash = await bcrypt.hash('admin123', 10);

  // 1. Create Admin
  const adminId = uuidv4();
  await db.run(
    `INSERT INTO users (id, email, password_hash, role, status) VALUES (?, ?, ?, 'admin', 'active')`,
    [adminId, 'admin@jobportal.com', adminPasswordHash]
  );

  await db.run(
    `INSERT INTO profiles (id, user_id, full_name, phone, bio, location) VALUES (?, ?, N'Hệ thống Quản Trị Viên', '0901234567', N'Admin của JobPortal SaaS Platform', N'Hà Nội, Việt Nam')`,
    [uuidv4(), adminId]
  );

  console.log('✅ Admin user created: admin@jobportal.com / admin123');

  // 2. Create Employers & Companies
  const employers = [
    {
      id: uuidv4(),
      email: 'fpt@jobportal.com',
      company_name: 'FPT Software',
      website: 'https://fptsoftware.com',
      logo: 'https://images.unsplash.com/photo-1542744094-3a31f272c490?w=150&auto=format&fit=crop&q=80',
      description: 'FPT Software là công ty thành viên của Tập đoàn FPT, nhà cung cấp dịch vụ công nghệ thông tin và chuyển đổi số hàng đầu tại Việt Nam và khu vực châu Á - Thái Bình Dương.',
      location: 'Hà Nội, Đà Nẵng, TP. Hồ Chí Minh',
      size: '10,000+ nhân viên',
      industry: 'Công nghệ thông tin'
    },
    {
      id: uuidv4(),
      email: 'vng@jobportal.com',
      company_name: 'VNG Corporation',
      website: 'https://vng.com.vn',
      logo: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=150&auto=format&fit=crop&q=80',
      description: 'VNG Corporation là công ty công nghệ kỳ lân đầu tiên của Việt Nam với các sản phẩm Zalo, ZaloPay, VNGGames và nhiều nền tảng số hàng triệu người dùng.',
      location: 'TP. Hồ Chí Minh, Hà Nội',
      size: '3,000 - 5,000 nhân viên',
      industry: 'Internet & Trò chơi trực tuyến'
    },
    {
      id: uuidv4(),
      email: 'viettel@jobportal.com',
      company_name: 'Viettel Telecom',
      website: 'https://viettel.vn',
      logo: 'https://images.unsplash.com/photo-1572021335469-31706a17aaef?w=150&auto=format&fit=crop&q=80',
      description: 'Tập đoàn Công nghiệp - Viễn thông Quân đội (Viettel) là doanh nghiệp viễn thông và công nghệ thông tin lớn nhất Việt Nam.',
      location: 'Hà Nội, Toàn quốc',
      size: '50,000+ nhân viên',
      industry: 'Viễn thông & Công nghệ cao'
    }
  ];

  const companyMap: Record<string, string> = {};

  for (const emp of employers) {
    await db.run(
      `INSERT INTO users (id, email, password_hash, role, status) VALUES (?, ?, ?, 'employer', 'active')`,
      [emp.id, emp.email, defaultPasswordHash]
    );

    await db.run(
      `INSERT INTO profiles (id, user_id, full_name, phone, location) VALUES (?, ?, ?, '0987654321', ?)`,
      [uuidv4(), emp.id, `Đại diện ${emp.company_name}`, emp.location]
    );

    const compId = uuidv4();
    companyMap[emp.company_name] = compId;

    const isVip = emp.company_name.includes('FPT');
    await db.run(
      `INSERT INTO companies (id, user_id, company_name, logo, website, description, location, size, industry, is_premium, premium_plan, premium_until)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        compId,
        emp.id,
        emp.company_name,
        emp.logo,
        emp.website,
        emp.description,
        emp.location,
        emp.size,
        emp.industry,
        isVip ? 1 : 0,
        isVip ? 'vip' : 'free',
        isVip ? '2028-12-31 23:59:59' : null,
      ]
    );
  }

  console.log('✅ 3 Employers and Companies created');

  // 3. Create Candidates
  const candidates = [
    {
      email: 'an.nguyen@email.com',
      name: 'Nguyễn Văn An',
      phone: '0912345678',
      location: 'Hà Nội',
      bio: 'Frontend Developer 3 năm kinh nghiệm với React, TypeScript, Next.js, Tailwind CSS.',
      skills: JSON.stringify(['React', 'TypeScript', 'Tailwind CSS', 'Next.js', 'Redux', 'Git']),
      experience: JSON.stringify([
        { company: 'Công ty Công nghệ ABC', position: 'Frontend Developer', from: '2022', to: 'Hiện tại', description: 'Phát triển hệ thống Dashboard và Design System cho khách hàng doanh nghiệp' },
        { company: 'Tech Startup XYZ', position: 'Junior Web Dev', from: '2021', to: '2022', description: 'Xây dựng website bán hàng React' }
      ])
    },
    {
      email: 'binh.tran@email.com',
      name: 'Trần Thị Bình',
      phone: '0923456789',
      location: 'TP. Hồ Chí Minh',
      bio: 'UI/UX Designer đam mê thiết kế trải nghiệm người dùng tinh tế, hệ thống Design System chuẩn mực.',
      skills: JSON.stringify(['Figma', 'UI/UX Design', 'Design System', 'Prototyping', 'User Research']),
      experience: JSON.stringify([
        { company: 'Creative Studio Alpha', position: 'Lead UI/UX Designer', from: '2021', to: 'Hiện tại', description: 'Thiết kế app Fintech và E-commerce cho thị trường Đông Nam Á' }
      ])
    },
    {
      email: 'nam.le@email.com',
      name: 'Lê Hoàng Nam',
      phone: '0934567890',
      location: 'Đà Nẵng',
      bio: 'Fullstack / Backend Developer chuyên Node.js, Express, PostgreSQL, Docker, Microservices.',
      skills: JSON.stringify(['Node.js', 'Express', 'PostgreSQL', 'Docker', 'Redis', 'NestJS']),
      experience: JSON.stringify([
        { company: 'Software Solutions Corp', position: 'Senior Backend Engineer', from: '2020', to: 'Hiện tại', description: 'Thiết kế RESTful & GraphQL API phục vụ 500k active users' }
      ])
    },
    {
      email: 'tuan.pham@email.com',
      name: 'Phạm Minh Tuấn',
      phone: '0945678901',
      location: 'Hà Nội',
      bio: 'Product Manager với 4+ năm kinh nghiệm quản lý sản phẩm SaaS B2B.',
      skills: JSON.stringify(['Product Management', 'Agile/Scrum', 'Data Analysis', 'Jira', 'Roadmapping']),
      experience: JSON.stringify([
        { company: 'V-Tech Platform', position: 'Product Manager', from: '2021', to: 'Hiện tại', description: 'Quản lý vòng đời sản phẩm giải pháp ERP đám mây' }
      ])
    },
    {
      email: 'ha.vu@email.com',
      name: 'Vũ Thu Hà',
      phone: '0956789012',
      location: 'TP. Hồ Chí Minh',
      bio: 'Chuyên viên tuyển dụng Nhân sự IT (Tech Recruiter) giàu kinh nghiệm săn headhunt.',
      skills: JSON.stringify(['Tech Recruiting', 'Talent Acquisition', 'HR Strategy', 'Interviewing']),
      experience: JSON.stringify([
        { company: 'Headhunt Agency Viet', position: 'Senior Tech Recruiter', from: '2022', to: 'Hiện tại', description: 'Tuyển dụng nhân sự cấp cao ngành IT' }
      ])
    }
  ];

  const candidateIds: string[] = [];
  for (const cand of candidates) {
    const candId = uuidv4();
    candidateIds.push(candId);

    await db.run(
      `INSERT INTO users (id, email, password_hash, role, status) VALUES (?, ?, ?, 'candidate', 'active')`,
      [candId, cand.email, defaultPasswordHash]
    );

    await db.run(
      `INSERT INTO profiles (id, user_id, full_name, phone, bio, location, skills, experience, cv_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, '/uploads/sample_cv.pdf')`,
      [uuidv4(), candId, cand.name, cand.phone, cand.bio, cand.location, cand.skills, cand.experience]
    );
  }

  console.log('✅ 5 Candidates created with rich profiles');

  // 4. Create Categories
  const categories = [
    { name: 'Công nghệ thông tin', slug: 'it-software', icon: 'Code' },
    { name: 'Thiết kế / UI-UX', slug: 'design', icon: 'Palette' },
    { name: 'Marketing / Truyền thông', slug: 'marketing', icon: 'Megaphone' },
    { name: 'Tài chính - Kế toán', slug: 'finance', icon: 'DollarSign' },
    { name: 'Nhân sự / Hành chính', slug: 'hr', icon: 'Users' },
    { name: 'Bán hàng / Kinh doanh', slug: 'sales', icon: 'TrendingUp' },
    { name: 'Quản lý dự án', slug: 'project-management', icon: 'Briefcase' },
    { name: 'Chăm sóc khách hàng', slug: 'customer-support', icon: 'Headphones' }
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of categories) {
    const catId = uuidv4();
    categoryMap[cat.slug] = catId;
    await db.run(
      `INSERT INTO categories (id, name, slug, icon, job_count) VALUES (?, ?, ?, ?, 0)`,
      [catId, cat.name, cat.slug, cat.icon]
    );
  }

  console.log('✅ 8 Categories created');

  // 5. Create Jobs
  const jobs = [
    {
      company: 'FPT Software',
      category: 'it-software',
      title: 'Senior Frontend Developer (React/TypeScript)',
      description: `Chúng tôi tìm kiếm Senior Frontend Developer gia nhập dự án chuyển đổi số cho đối tác tài chính hàng đầu Nhật Bản và Mỹ.

Trách nhiệm:
- Xây dựng giao diện web ứng dụng quy mô lớn với React, TypeScript, Tailwind CSS.
- Tối ưu hóa hiệu năng website (Core Web Vitals), đảm bảo responsiveness cao cấp.
- Tham gia thiết kế kiến trúc Frontend, Code Review và định hướng kỹ thuật cho các Junior.
- Phối hợp chặt chẽ với UI/UX Designer và Backend team.`,
      requirements: `- Có từ 3+ năm kinh nghiệm lập trình Frontend với ReactJS và TypeScript.
- Nắm vững CSS3, Tailwind CSS hoặc styled-components.
- Có kinh nghiệm với State Management: Zustand, Redux Toolkit.
- Hiểu biết về Webpack, Vite, CI/CD là lợi thế lớn.
- Khả năng đọc hiểu tài liệu tiếng Anh tốt.`,
      salary_min: 25000000,
      salary_max: 45000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'senior',
      status: 'approved',
      deadline: '2026-12-30'
    },
    {
      company: 'FPT Software',
      category: 'it-software',
      title: 'Node.js Backend Engineer (Express / NestJS)',
      description: `Tham gia phát triển hệ thống Microservices xử lý hàng triệu giao dịch mỗi ngày.

Trách nhiệm:
- Thiết kế và phát triển RESTful APIs & GraphQL tốc độ cao.
- Thiết kế cơ sở dữ liệu quan hệ (PostgreSQL / MySQL) và tối ưu hóa query.
- Triển khai caching bằng Redis và message queue (RabbitMQ / Kafka).`,
      requirements: `- Ít nhất 2 năm kinh nghiệm làm việc với Node.js, Express hoặc NestJS.
- Sử dụng thành thạo PostgreSQL / MySQL, viết SQL query tối ưu.
- Hiểu biết về Docker, CI/CD, Git flow.
- Tinh thần trách nhiệm cao, giải quyết vấn đề tốt.`,
      salary_min: 20000000,
      salary_max: 38000000,
      location: 'Đà Nẵng',
      job_type: 'full-time',
      level: 'middle',
      status: 'approved',
      deadline: '2026-12-25'
    },
    {
      company: 'VNG Corporation',
      category: 'it-software',
      title: 'Fullstack Web Developer (React + Node.js)',
      description: `VNG Corporation tìm kiếm đồng đội Fullstack phát triển sản phẩm Zalo Web Ecosystem.

Trách nhiệm:
- Phát triển tính năng end-to-end cho ứng dụng web người dùng.
- Tích hợp các cổng thanh toán ZaloPay và dịch vụ bên thứ ba.
- Đảm bảo độ trễ thấp và bảo mật dữ liệu người dùng.`,
      requirements: `- 3+ năm kinh nghiệm Fullstack (React, Node.js, TypeScript).
- Hiểu rõ về kiến trúc RESTful API, WebSocket, Real-time communication.
- Kinh nghiệm làm việc với NoSQL và SQL databases.
- Tư duy làm sản phẩm hướng tới người dùng cuối.`,
      salary_min: 30000000,
      salary_max: 55000000,
      location: 'TP. Hồ Chí Minh',
      job_type: 'full-time',
      level: 'senior',
      status: 'approved',
      deadline: '2026-12-31'
    },
    {
      company: 'VNG Corporation',
      category: 'design',
      title: 'Senior Product Designer (UI/UX)',
      description: `Thiết kế trải nghiệm cho sản phẩm công nghệ có hàng chục triệu người dùng hàng ngày.

Trách nhiệm:
- Phân tích hành vi người dùng, vẽ User Journey Map và Wireframes.
- Thiết kế UI đẹp mắt, hiện đại theo Design System chuẩn SaaS/Fintech.
- Thực hiện usability testing và lặp lại thiết kế dựa trên dữ liệu định lượng.`,
      requirements: `- Có portfolio ấn tượng về Product / App / Web design.
- Thành thạo Figma, Design Tokens, Auto-layout, Component variants.
- 3+ năm kinh nghiệm làm Product Designer / UI/UX Designer.
- Có khả năng giao tiếp và thuyết trình ý tưởng thiết kế rõ ràng.`,
      salary_min: 25000000,
      salary_max: 42000000,
      location: 'TP. Hồ Chí Minh',
      job_type: 'full-time',
      level: 'senior',
      status: 'approved',
      deadline: '2026-12-20'
    },
    {
      company: 'Viettel Telecom',
      category: 'it-software',
      title: 'DevOps / Cloud Infrastructure Engineer',
      description: `Quản trị và vận hành hệ thống hạ tầng đám mây Viettel Cloud và Private Cloud quy mô lớn.

Trách nhiệm:
- Xây dựng và duy trì hệ thống CI/CD pipeline (GitLab CI, ArgoCD).
- Quản trị cụm Kubernetes (K8s), Docker containers.
- Giám sát hệ thống với Prometheus, Grafana, ELK Stack.`,
      requirements: `- 2+ năm kinh nghiệm ở vị trí DevOps / SRE / Sysadmin.
- Kinh nghiệm thực chiến với Kubernetes, Docker, Linux administration.
- Thành thạo Terraform hoặc Ansible, scripting Bash/Python.
- Ưu tiên có chứng chỉ CKA / CKAD hoặc AWS / GCP Certified.`,
      salary_min: 28000000,
      salary_max: 50000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'middle',
      status: 'approved',
      deadline: '2026-12-31'
    },
    {
      company: 'Viettel Telecom',
      category: 'marketing',
      title: 'Digital Marketing Specialist (Growth & Performance)',
      description: `Lên chiến dịch truyền thông và tối ưu hiệu suất tăng trưởng người dùng số.

Trách nhiệm:
- Lập kế hoạch và chạy các chiến dịch Performance Marketing (Google Ads, Meta Ads, TikTok Ads).
- Theo dõi chỉ số CAC, LTV, ROAS và tối ưu hóa chuyển đổi (CRO).
- Phối hợp với Content team để sản xuất tài liệu quảng cáo hấp dẫn.`,
      requirements: `- 2+ năm kinh nghiệm chạy ads đa nền tảng ngân sách lớn.
- Kỹ năng phân tích số liệu mạnh mẽ với Google Analytics 4, Looker Studio.
- Sáng tạo, nhạy bén với xu hướng truyền thông số.`,
      salary_min: 15000000,
      salary_max: 25000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'middle',
      status: 'approved',
      deadline: '2026-12-15'
    },
    {
      company: 'FPT Software',
      category: 'project-management',
      title: 'Technical Project Manager / Scrum Master',
      description: `Quản lý các dự án phần mềm Offshore với khách hàng Nhật Bản, Bắc Mỹ.

Trách nhiệm:
- Điều phối tiến độ dự án, quản trị rủi ro và phạm vi dự án (Scope/Budget/Timeline).
- Dẫn dắt các buổi Sprint Planning, Daily Scrum, Retrospective.
- Là cầu nối chính giữa Business stakeholders và đội ngũ phát triển kỹ thuật.`,
      requirements: `- 3+ năm kinh nghiệm làm PM hoặc Scrum Master trong công ty phần mềm.
- Nắm vững Scrum/Agile Framework, có chứng chỉ PMP hoặc PSM là lợi thế.
- Tiếng Anh giao tiếp lưu loát phục vụ khách hàng quốc tế.`,
      salary_min: 30000000,
      salary_max: 55000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'lead',
      status: 'approved',
      deadline: '2026-12-30'
    },
    {
      company: 'VNG Corporation',
      category: 'finance',
      title: 'Chuyên viên Kế toán Doanh nghiệp & Thuế',
      description: `Phụ trách công tác kế toán tổng hợp, quyết toán thuế cho các mảng kinh doanh số.

Trách nhiệm:
- Kiểm tra tính hợp lệ của chứng từ, lập báo cáo tài chính hàng quý/năm.
- Thực hiện kê khai các sắc thuế: GTGT, TNDN, TNCN đúng hạn.
- Làm việc với cơ quan kiểm toán độc lập và cơ quan thuế.`,
      requirements: `- Tốt nghiệp Đại học chuyên ngành Kế toán, Kiểm toán, Tài chính.
- 2+ năm kinh nghiệm làm kế toán tổng hợp ở doanh nghiệp vừa và lớn.
- Thành thạo phần mềm kế toán MISA, SAP hoặc Oracle ERP.`,
      salary_min: 14000000,
      salary_max: 22000000,
      location: 'TP. Hồ Chí Minh',
      job_type: 'full-time',
      level: 'middle',
      status: 'approved',
      deadline: '2026-12-28'
    },
    {
      company: 'Viettel Telecom',
      category: 'hr',
      title: 'Chuyên viên Tuyển dụng Nhân tài (Talent Acquisition)',
      description: `Tìm kiếm, kết nối và thu hút những kỹ sư công nghệ hàng đầu gia nhập tập đoàn.

Trách nhiệm:
- Xây dựng mạng lưới ứng viên công nghệ thông tin tiềm năng.
- Tổ chức các buổi phỏng vấn đánh giá năng lực ứng viên.
- Phối hợp tổ chức các sự kiện tuyển dụng tại các trường đại học (Career Day).`,
      requirements: `- 1-3 năm kinh nghiệm trong lĩnh vực IT Recruitment hoặc Headhunt.
- Khả năng giao tiếp, thương lượng và thuyết phục ứng viên xuất sắc.
- Năng động, cầu tiến, chủ động trong công việc.`,
      salary_min: 13000000,
      salary_max: 20000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'junior',
      status: 'approved',
      deadline: '2026-12-18'
    },
    {
      company: 'FPT Software',
      category: 'it-software',
      title: 'Junior React Frontend Developer',
      description: `Cơ hội tuyệt vời cho các bạn trẻ đam mê Frontend phát triển kỹ năng cùng các chuyên gia hàng đầu.`,
      requirements: `- Có kiến thức vững chắc về JavaScript/TypeScript, HTML5, CSS3.
- Đã làm đồ án hoặc có kinh nghiệm 6 tháng - 1 năm với React.
- Thái độ học hỏi cao, sẵn sàng tiếp thu công nghệ mới.`,
      salary_min: 10000000,
      salary_max: 18000000,
      location: 'Đà Nẵng',
      job_type: 'full-time',
      level: 'junior',
      status: 'approved',
      deadline: '2026-12-25'
    },
    {
      company: 'VNG Corporation',
      category: 'sales',
      title: 'B2B Corporate Sales Executive',
      description: `Phát triển mạng lưới đối tác doanh nghiệp sử dụng các giải pháp phần mềm và cổng thanh toán.`,
      requirements: `- Đam mê kinh doanh giải pháp B2B / SaaS.
- Khả năng đàm phán hợp đồng thương mại xuất sắc.
- Chịu được áp lực chỉ tiêu doanh số (KPIs).`,
      salary_min: 15000000,
      salary_max: 30000000,
      location: 'TP. Hồ Chí Minh',
      job_type: 'full-time',
      level: 'middle',
      status: 'approved',
      deadline: '2026-12-31'
    },
    {
      company: 'FPT Software',
      category: 'it-software',
      title: 'Remote Senior Python / AI Engineer',
      description: `Làm việc từ xa (100% Remote) phát triển các mô hình học máy (Machine Learning) và AI Agents.`,
      requirements: `- 3+ năm làm việc với Python, PyTorch, LangChain, OpenAI APIs.
- Hiểu biết sâu về Retrieval Augmented Generation (RAG) và Fine-tuning LLM.
- Khả năng làm việc độc lập tự giác cao.`,
      salary_min: 35000000,
      salary_max: 65000000,
      location: 'Remote',
      job_type: 'remote',
      level: 'senior',
      status: 'approved',
      deadline: '2027-01-15'
    },
    {
      company: 'Viettel Telecom',
      category: 'customer-support',
      title: 'Chuyên viên Chăm sóc Khách hàng Doanh nghiệp',
      description: `Hỗ trợ giải đáp thắc mắc và xử lý khiếu nại kỹ thuật cho khách hàng khối doanh nghiệp.`,
      requirements: `- Giọng nói chuẩn, truyền cảm, giao tiếp khéo léo.
- Kiên nhẫn, bình tĩnh xử lý tình huống phát sinh.
- Sử dụng thành thạo máy tính và phần mềm CRM.`,
      salary_min: 9000000,
      salary_max: 14000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'junior',
      status: 'approved',
      deadline: '2026-12-20'
    },
    {
      company: 'VNG Corporation',
      category: 'it-software',
      title: 'Intern Lập trình Web Fullstack (Mùa hè 2026)',
      description: `Chương trình thực tập sinh có lương, được đào tạo bài bản bởi các Tech Lead hàng đầu.`,
      requirements: `- Sinh viên năm cuối hoặc mới tốt nghiệp ngành CNTT.
- Nắm chắc kiến thức cấu trúc dữ liệu và giải thuật.
- Cam kết thực tập full-time tối thiểu 3 tháng.`,
      salary_min: 6000000,
      salary_max: 9000000,
      location: 'TP. Hồ Chí Minh',
      job_type: 'internship',
      level: 'intern',
      status: 'approved',
      deadline: '2026-12-31'
    },
    {
      company: 'FPT Software',
      category: 'it-software',
      title: 'Chuyên viên Kiểm thử Tự động (Automation QA / QC)',
      description: `Thiết kế framework kiểm thử tự động với Playwright, Cypress và Selenium.`,
      requirements: `- 2+ năm kinh nghiệm Automation Test bằng TypeScript / Java / Python.
- Kinh nghiệm viết test script API và E2E.
- Tinh thần tỉ mỉ, cẩn trọng trong công việc.`,
      salary_min: 18000000,
      salary_max: 30000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'middle',
      status: 'pending', // Pending job for admin demo
      deadline: '2026-12-28'
    }
  ];

  const jobIds: string[] = [];
  for (const job of jobs) {
    const jobId = uuidv4();
    jobIds.push(jobId);
    const compId = companyMap[job.company];
    const catId = categoryMap[job.category];

    await db.run(
      `INSERT INTO jobs (id, company_id, category_id, title, description, requirements, salary_min, salary_max, location, job_type, level, status, deadline)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        jobId,
        compId,
        catId,
        job.title,
        job.description,
        job.requirements,
        job.salary_min,
        job.salary_max,
        job.location,
        job.job_type,
        job.level,
        job.status,
        job.deadline,
      ]
    );
  }

  console.log(`✅ ${jobs.length} Jobs created`);

  // Update categories job counts
  for (const cat of categories) {
    const catId = categoryMap[cat.slug];
    const countResult = await db.get<{ count: number }>(
      "SELECT COUNT(*) as count FROM jobs WHERE category_id = ? AND status = 'approved'",
      [catId]
    );
    await db.run('UPDATE categories SET job_count = ? WHERE id = ?', [countResult?.count || 0, catId]);
  }

  // 6. Create Applications
  const applications = [
    {
      job_idx: 0, // Senior Frontend Developer (FPT)
      cand_idx: 0, // Nguyễn Văn An
      status: 'interview',
      cover_letter: 'Tôi có hơn 3 năm kinh nghiệm làm việc chuyên sâu với React và TypeScript, rất mong muốn có cơ hội gia nhập FPT Software.'
    },
    {
      job_idx: 2, // Fullstack Web Developer (VNG)
      cand_idx: 0, // Nguyễn Văn An
      status: 'reviewing',
      cover_letter: 'Chào anh/chị, tôi rất quan tâm đến vị trí Fullstack Developer tại VNG. Tôi tự tin có thể đóng góp hiệu quả vào sản phẩm của công ty.'
    },
    {
      job_idx: 3, // Senior Product Designer (VNG)
      cand_idx: 1, // Trần Thị Bình
      status: 'accepted',
      cover_letter: 'Kính gửi nhà tuyển dụng VNG, tôi gửi kèm CV và Portfolio các sản phẩm UI/UX đã thiết kế trong 3 năm qua.'
    },
    {
      job_idx: 1, // Node.js Backend Engineer (FPT)
      cand_idx: 2, // Lê Hoàng Nam
      status: 'received',
      cover_letter: 'Tôi có thế mạnh về Node.js và thiết kế hệ thống Microservices quy mô lớn.'
    },
    {
      job_idx: 6, // TPM / Scrum Master (FPT)
      cand_idx: 3, // Phạm Minh Tuấn
      status: 'reviewing',
      cover_letter: 'Với 4 năm làm Product Manager và Scrum Master, tôi tin mình phù hợp với văn hóa dự án quốc tế của FPT.'
    },
    {
      job_idx: 8, // Chuyên viên Tuyển dụng (Viettel)
      cand_idx: 4, // Vũ Thu Hà
      status: 'interview',
      cover_letter: 'Tôi có mạng lưới ứng viên công nghệ sâu rộng và mong muốn gia nhập đội ngũ tuyển dụng của Viettel.'
    },
    {
      job_idx: 9, // Junior React Frontend Developer (FPT)
      cand_idx: 0, // Nguyễn Văn An
      status: 'accepted',
      cover_letter: 'Hồ sơ ứng tuyển vị trí Frontend Developer.'
    },
    {
      job_idx: 11, // Remote Senior Python / AI Engineer (FPT)
      cand_idx: 2, // Lê Hoàng Nam
      status: 'rejected',
      cover_letter: 'Tôi rất quan tâm đến các dự án AI & LLM mà công ty đang phát triển.'
    }
  ];

  for (const app of applications) {
    await db.run(
      `INSERT INTO applications (id, job_id, candidate_id, cv_file, cover_letter, status)
       VALUES (?, ?, ?, '/uploads/sample_cv.pdf', ?, ?)`,
      [
        uuidv4(),
        jobIds[app.job_idx],
        candidateIds[app.cand_idx],
        app.cover_letter,
        app.status,
      ]
    );
  }

  console.log(`✅ ${applications.length} Applications created`);

  console.log('\n🎉 Database seeding completed successfully!');
  console.log('----------------------------------------------------');
  console.log('📌 Accounts to test:');
  console.log('Admin:       admin@jobportal.com / admin123');
  console.log('Employer:    fpt@jobportal.com / 123456');
  console.log('Employer:    vng@jobportal.com / 123456');
  console.log('Candidate:   an.nguyen@email.com / 123456');
  console.log('Candidate:   binh.tran@email.com / 123456');
  console.log('----------------------------------------------------');
}

seed().catch(err => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
