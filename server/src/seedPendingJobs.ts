import { db, initializeDatabase } from './config/database';
import { v4 as uuidv4 } from 'uuid';

async function seedPendingJobs() {
  await initializeDatabase();
  const companies = (await db.all('SELECT id, company_name FROM companies')) as { id: string; company_name: string }[];
  const categories = (await db.all('SELECT id, name FROM categories')) as { id: string; name: string }[];

  const findCompanyId = (keyword: string) =>
    companies.find((c) => c.company_name.toLowerCase().includes(keyword.toLowerCase()))?.id || companies[0]?.id;

  const findCategoryId = (keyword: string) =>
    categories.find((c) => c.name.toLowerCase().includes(keyword.toLowerCase()))?.id || categories[0]?.id;

  if (!companies.length || !categories.length) {
    throw new Error('Không tìm thấy công ty hoặc danh mục trong database.');
  }

  const fptId = findCompanyId('FPT');
  const vngId = findCompanyId('VNG');
  const viettelId = findCompanyId('Viettel');

  const catIT = findCategoryId('Công nghệ');
  const catDesign = findCategoryId('Thiết kế');
  const catMkt = findCategoryId('Marketing');
  const catFinance = findCategoryId('Tài chính');
  const catHR = findCategoryId('Nhân sự');
  const catSales = findCategoryId('Bán hàng');
  const catPM = findCategoryId('Quản lý');
  const catCS = findCategoryId('Chăm sóc');

  const pendingJobs = [
    {
      company_id: vngId,
      category_id: catIT,
      title: 'Senior Golang Backend Engineer (ZaloPay)',
      description:
        'Tham gia thiết kế, xây dựng và tối ưu các hệ thống thanh toán chịu tải cao cho hàng chục triệu người dùng tại Việt Nam.\n- Phát triển microservices hiệu năng cao bằng Golang & gRPC.\n- Tối ưu hóa database phân tán (PostgreSQL, Redis, Kafka).',
      requirements:
        '- Tối thiểu 3 năm kinh nghiệm phát triển backend với Golang.\n- Am hiểu kiến trúc Microservices, Message Queue (Kafka/RabbitMQ) và caching.\n- Có tư duy tốt về bảo mật hệ thống tài chính.',
      salary_min: 35000000,
      salary_max: 55000000,
      location: 'TP. Hồ Chí Minh',
      job_type: 'full-time',
      level: 'senior',
      deadline: '2026-12-30',
    },
    {
      company_id: vngId,
      category_id: catIT,
      title: 'Mobile Flutter Developer (iOS & Android)',
      description:
        'Phát triển ứng dụng di động đa nền tảng với trải nghiệm mượt mà, giao diện hiện đại cho hệ sinh thái sản phẩm số của VNG.\n- Phối hợp chặt chẽ cùng UI/UX Designer và Backend Team để hoàn thiện tính năng mới.',
      requirements:
        '- Ít nhất 2 năm kinh nghiệm làm việc với Flutter / Dart.\n- Nắm vững state management (Bloc, Riverpod hoặc Provider).\n- Có ứng dụng đã phát hành trên App Store / Google Play.',
      salary_min: 22000000,
      salary_max: 35000000,
      location: 'TP. Hồ Chí Minh',
      job_type: 'full-time',
      level: 'middle',
      deadline: '2027-01-15',
    },
    {
      company_id: vngId,
      category_id: catMkt,
      title: 'Performance Marketing Specialist',
      description:
        'Lập kế hoạch và triển khai các chiến dịch quảng cáo trả phí trên Facebook, Google, TikTok nhằm tối ưu chi phí chuyển đổi người dùng mới (UA).\n- Theo dõi, phân tích chỉ số ROAS, CAC, Retention hàng ngày.',
      requirements:
        '- Từ 1.5 năm kinh nghiệm chạy performance ads ngân sách lớn.\n- Thành thạo Google Analytics 4, AppsFlyer hoặc Adjust.\n- Tư duy phân tích số liệu nhạy bén.',
      salary_min: 18000000,
      salary_max: 28000000,
      location: 'TP. Hồ Chí Minh',
      job_type: 'full-time',
      level: 'middle',
      deadline: '2026-12-25',
    },
    {
      company_id: vngId,
      category_id: catIT,
      title: 'Data Engineer (Big Data & Lakehouse)',
      description:
        'Xây dựng pipeline xử lý dữ liệu thời gian thực và kho dữ liệu tập trung phục vụ phân tích kinh doanh và các mô hình Machine Learning.',
      requirements:
        '- Thành thạo Python/Scala, SQL và Apache Spark.\n- Có kinh nghiệm với Airflow, Kafka, ClickHouse hoặc BigQuery.\n- Hiểu rõ quy trình ETL/ELT.',
      salary_min: 28000000,
      salary_max: 45000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'middle',
      deadline: '2027-01-10',
    },
    {
      company_id: vngId,
      category_id: catDesign,
      title: 'Game UI/UX Designer',
      description:
        'Thiết kế giao diện người dùng (HUD, Menu, Inventory, Shop) cho các tựa game mobile phát hành tại thị trường Đông Nam Á.',
      requirements:
        '- Có kinh nghiệm thiết kế UI game tối thiểu 1 năm.\n- Sử dụng thành thạo Figma, Photoshop, Illustrator.\n- Yêu thích và am hiểu tâm lý người chơi game.',
      salary_min: 16000000,
      salary_max: 26000000,
      location: 'TP. Hồ Chí Minh',
      job_type: 'full-time',
      level: 'junior',
      deadline: '2026-12-28',
    },
    {
      company_id: viettelId,
      category_id: catIT,
      title: 'Kỹ sư An toàn Thông tin (SOC Tier 2)',
      description:
        'Giám sát an ninh mạng 24/7, phân tích cảnh báo từ hệ thống SIEM/SOAR, điều tra sự cố bảo mật và đề xuất phương án khắc phục kịp thời.',
      requirements:
        '- Có kiến thức vững về mạng máy tính, Linux/Windows Server và phân tích log.\n- Ưu tiên ứng viên có chứng chỉ CEH, CompTIA Security+ hoặc CySA+.',
      salary_min: 25000000,
      salary_max: 40000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'middle',
      deadline: '2027-01-20',
    },
    {
      company_id: viettelId,
      category_id: catIT,
      title: 'Kỹ sư Triển khai Cloud & Kubernetes',
      description:
        'Vận hành hạ tầng Private Cloud và cụm Kubernetes quy mô lớn phục vụ các dịch vụ viễn thông và chuyển đổi số quốc gia.',
      requirements:
        '- Thành thạo Docker, Kubernetes, Terraform và Ansible.\n- Có kinh nghiệm quản trị hệ thống Linux và giám sát Prometheus/Grafana.',
      salary_min: 26000000,
      salary_max: 42000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'senior',
      deadline: '2027-01-05',
    },
    {
      company_id: viettelId,
      category_id: catSales,
      title: 'Chuyên viên Kinh doanh Giải pháp Doanh nghiệp (B2B)',
      description:
        'Tư vấn và phát triển khách hàng doanh nghiệp sử dụng các giải pháp Cloud, chữ ký số, hóa đơn điện tử và hạ tầng viễn thông của Viettel.',
      requirements:
        '- Tốt nghiệp Đại học chuyên ngành Kinh tế, Quản trị kinh doanh hoặc CNTT.\n- Kỹ năng giao tiếp, thuyết trình và đàm phán hợp đồng tốt.',
      salary_min: 15000000,
      salary_max: 30000000,
      location: 'Đà Nẵng',
      job_type: 'full-time',
      level: 'junior',
      deadline: '2026-12-31',
    },
    {
      company_id: viettelId,
      category_id: catCS,
      title: 'Chuyên viên Chăm sóc Khách hàng Doanh nghiệp VIP',
      description:
        'Tiếp nhận yêu cầu, hỗ trợ kỹ thuật bước đầu và duy trì mối quan hệ hợp tác bền vững với nhóm khách hàng doanh nghiệp trọng điểm.',
      requirements:
        '- Giọng nói chuẩn, tác phong chuyên nghiệp.\n- Có ít nhất 1 năm kinh nghiệm CSKH B2B hoặc tài khoản lớn.',
      salary_min: 12000000,
      salary_max: 18000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'junior',
      deadline: '2026-12-22',
    },
    {
      company_id: viettelId,
      category_id: catPM,
      title: 'Quản lý Dự án Chuyển đổi Số (IT Project Manager)',
      description:
        'Điều phối các dự án xây dựng phần mềm chính phủ điện tử và giải pháp doanh nghiệp lớn từ giai đoạn khởi tạo tới bàn giao vận hành.',
      requirements:
        '- Có tối thiểu 3 năm kinh nghiệm ở vị trí IT PM.\n- Nắm vững quy trình Agile/Scrum và PMP.\n- Khả năng quản lý rủi ro và giao tiếp với các bên liên quan xuất sắc.',
      salary_min: 32000000,
      salary_max: 50000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'manager',
      deadline: '2027-01-18',
    },
    {
      company_id: fptId,
      category_id: catIT,
      title: 'Kỹ sư AI / Computer Vision (Remote)',
      description:
        'Nghiên cứu và phát triển các mô hình nhận diện hình ảnh, OCR và phân tích video thời gian thực cho khách hàng Nhật Bản và châu Âu.',
      requirements:
        '- Thành thạo Python, PyTorch hoặc TensorFlow, OpenCV.\n- Có kinh nghiệm triển khai mô hình lên TensorRT / ONNX Runtime.\n- Giao tiếp tiếng Anh tốt.',
      salary_min: 30000000,
      salary_max: 52000000,
      location: 'Remote',
      job_type: 'remote',
      level: 'senior',
      deadline: '2027-01-25',
    },
    {
      company_id: fptId,
      category_id: catFinance,
      title: 'Chuyên viên Kế toán Tổng hợp Quốc tế',
      description:
        'Thực hiện kiểm soát số liệu tài chính, lập báo cáo theo chuẩn VAS/IFRS và phối hợp kiểm toán định kỳ cho các chi nhánh nước ngoài.',
      requirements:
        '- Tốt nghiệp chuyên ngành Kế toán - Kiểm toán.\n- Có từ 2 năm kinh nghiệm kế toán tổng hợp.\n- Tiếng Anh đọc viết tốt, ưu tiên có ACCA/CPA.',
      salary_min: 18000000,
      salary_max: 27000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'middle',
      deadline: '2026-12-29',
    },
    {
      company_id: fptId,
      category_id: catHR,
      title: 'Chuyên viên Tuyển dụng IT (IT Recruiter)',
      description:
        'Tìm kiếm, sàng lọc hồ sơ và kết nối các ứng viên lập trình viên, QA, DevOps cho các dự án phần mềm xuất khẩu quy mô lớn.',
      requirements:
        '- Tối thiểu 1 năm kinh nghiệm tuyển dụng nhân sự khối Công nghệ.\n- Am hiểu các kỹ năng lập trình cơ bản để trao đổi chuyên sâu với ứng viên.',
      salary_min: 14000000,
      salary_max: 22000000,
      location: 'Đà Nẵng',
      job_type: 'full-time',
      level: 'junior',
      deadline: '2027-01-12',
    },
    {
      company_id: fptId,
      category_id: catIT,
      title: 'Thực tập sinh QA / Automation Tester',
      description:
        'Được đào tạo bài bản quy trình kiểm thử phần mềm tự động với Selenium, Playwright, API Testing và tham gia dự án thực tế có mentor hướng dẫn.',
      requirements:
        '- Sinh viên năm cuối hoặc mới tốt nghiệp ngành CNTT.\n- Có kiến thức cơ bản về lập trình Java/JavaScript và SQL.',
      salary_min: 5000000,
      salary_max: 8000000,
      location: 'TP. Hồ Chí Minh',
      job_type: 'internship',
      level: 'intern',
      deadline: '2027-01-30',
    },
    {
      company_id: fptId,
      category_id: catDesign,
      title: 'Product UI/UX Designer (Enterprise SaaS)',
      description:
        'Thiết kế trải nghiệm người dùng và xây dựng Design System cho nền tảng quản trị doanh nghiệp thế hệ mới.',
      requirements:
        '- Từ 2 năm kinh nghiệm thiết kế sản phẩm Web App / SaaS.\n- Thành thạo Figma, prototyping và nghiên cứu hành vi người dùng.',
      salary_min: 20000000,
      salary_max: 32000000,
      location: 'Hà Nội',
      job_type: 'full-time',
      level: 'middle',
      deadline: '2027-01-08',
    },
  ];

  let inserted = 0;
  for (const job of pendingJobs) {
    const exists = await db.get('SELECT id FROM jobs WHERE title = ? AND company_id = ?', [job.title, job.company_id]);
    if (!exists) {
      await db.run(
        `INSERT INTO jobs (id, company_id, category_id, title, description, requirements, salary_min, salary_max, location, job_type, level, status, deadline)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
        [
          uuidv4(),
          job.company_id,
          job.category_id,
          job.title,
          job.description,
          job.requirements,
          job.salary_min,
          job.salary_max,
          job.location,
          job.job_type,
          job.level,
          job.deadline,
        ]
      );
      inserted++;
    }
  }

  const stats = await db.all('SELECT status, COUNT(*) as count FROM jobs GROUP BY status');
  console.log(`✅ Đã thêm ${inserted} tin tuyển dụng chờ duyệt (pending).`);
  console.log('📊 Thống kê tin tuyển dụng hiện tại:', stats);
  process.exit(0);
}

seedPendingJobs().catch((err) => {
  console.error(err);
  process.exit(1);
});
