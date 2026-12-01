import fs from 'fs';
import path from 'path';

const CVS_DIR = path.resolve(__dirname, '..', '..', 'server', 'uploads', 'cvs');

if (!fs.existsSync(CVS_DIR)) {
  fs.mkdirSync(CVS_DIR, { recursive: true });
}

interface CVData {
  fileName: string;
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skills: string[];
  experience: { role: string; company: string; period: string; details: string }[];
  education: string;
}

const CVS: CVData[] = [
  {
    fileName: 'sample_cv_1.pdf',
    fullName: 'NGUYEN VAN AN',
    title: 'Senior Frontend Developer (React, TypeScript, Next.js)',
    email: 'an.nguyen.it@gmail.com',
    phone: '0912345671',
    location: 'Hà Nội, Việt Nam',
    summary: '4+ năm kinh nghiệm lập trình Frontend web applications quy mô lớn. Chuyên sâu về React, TypeScript, Next.js, kiến trúc Micro-Frontend và tối ưu hiệu năng.',
    skills: ['React 18', 'TypeScript', 'Next.js', 'Redux Toolkit', 'TailwindCSS', 'Jest', 'Webpack', 'CI/CD'],
    experience: [
      {
        role: 'Senior Frontend Engineer',
        company: 'FPT Software & Fintech Clients',
        period: '2022 - Hiện tại',
        details: 'Phát triển kiến trúc giao diện sàn giao dịch số phục vụ hơn 500k người dùng. Tối ưu Core Web Vitals giúp điểm hiệu năng tăng 40%.'
      },
      {
        role: 'Frontend Developer',
        company: 'VNG Corporation',
        period: '2020 - 2022',
        details: 'Xây dựng các module thanh toán và ví điện tử ZaloPay Web SDK với chuẩn bảo mật PCI-DSS.'
      }
    ],
    education: 'Cử nhân Công nghệ Thông tin - Đại học Bách Khoa Hà Nội (GPA: 3.6/4.0)'
  },
  {
    fileName: 'sample_cv_2.pdf',
    fullName: 'TRAN THI THAO',
    title: 'Senior Backend Engineer (Node.js, Express, Microservices)',
    email: 'thao.tran.dev@gmail.com',
    phone: '0987654322',
    location: 'TP. Hồ Chí Minh, Việt Nam',
    summary: 'Kỹ sư Backend giàu kinh nghiệm thiết kế kiến trúc phân tán, RESTful & gRPC APIs, cơ sở dữ liệu lớn và caching đa tầng.',
    skills: ['Node.js', 'NestJS', 'Express', 'PostgreSQL', 'Redis', 'Kafka', 'Docker', 'Kubernetes'],
    experience: [
      {
        role: 'Lead Backend Developer',
        company: 'Viettel Digital Solutions',
        period: '2021 - Hiện tại',
        details: 'Thiết kế hệ thống xử lý giao dịch thời gian thực với Kafka và Redis, đảm bảo throughput 20.000 TPS.'
      },
      {
        role: 'Software Engineer',
        company: 'Techcombank Digital Hub',
        period: '2019 - 2021',
        details: 'Xây dựng Core Banking APIs và tích hợp các cổng thanh toán Napas, Visa, Mastercard.'
      }
    ],
    education: 'Kỹ sư Khoa học Máy tính - Đại học Quốc Gia TP.HCM'
  },
  {
    fileName: 'sample_cv_3.pdf',
    fullName: 'LE HOANG NAM',
    title: 'Lead DevOps / Cloud Solutions Architect',
    email: 'nam.le.devops@gmail.com',
    phone: '0903456783',
    location: 'Hà Nội & Toàn quốc',
    summary: 'Chuyên gia điện toán đám mây và tự động hóa hạ tầng AWS/GCP. Kinh nghiệm triển khai kiến trúc Zero-Downtime và tuân thủ bảo mật.',
    skills: ['AWS', 'Kubernetes', 'Terraform', 'Ansible', 'GitLab CI', 'Prometheus', 'Grafana', 'Linux'],
    experience: [
      {
        role: 'Lead DevOps Engineer',
        company: 'Global Cloud Systems',
        period: '2021 - Hiện tại',
        details: 'Quản lý cluster Kubernetes đa vùng (Multi-Region) trên AWS. Rút ngắn chu kỳ release sản phẩm từ 1 tuần xuống 15 phút.'
      },
      {
        role: 'System Administrator',
        company: 'CMC Telecom',
        period: '2018 - 2021',
        details: 'Vận hành hạ tầng mạng viễn thông và bảo mật hệ thống trung tâm dữ liệu Tier III.'
      }
    ],
    education: 'Thạc sĩ Mạng máy tính & An toàn thông tin - Học viện Công nghệ Bưu chính Viễn thông'
  },
  {
    fileName: 'sample_cv_4.pdf',
    fullName: 'PHAM MINH TUAN',
    title: 'Senior Mobile Engineer (Flutter & iOS/Android Native)',
    email: 'tuan.pham.mobile@gmail.com',
    phone: '0938123454',
    location: 'Đà Nẵng, Việt Nam',
    summary: 'Lập trình viên ứng dụng di động đam mê trải nghiệm mượt mà, thành thạo cả Flutter đa nền tảng và Swift/Kotlin Native.',
    skills: ['Flutter', 'Dart', 'Swift', 'Kotlin', 'BLoC Pattern', 'Clean Architecture', 'REST API', 'Firebase'],
    experience: [
      {
        role: 'Senior Mobile Developer',
        company: 'Mobile Solutions SEA',
        period: '2022 - Hiện tại',
        details: 'Phát triển ứng dụng tài chính cá nhân với hơn 1 triệu lượt tải trên App Store và Google Play.'
      },
      {
        role: 'Mobile Developer',
        company: 'App Production Studio',
        period: '2020 - 2022',
        details: 'Xây dựng 6 ứng dụng đặt lịch và thương mại điện tử với Flutter và Firebase.'
      }
    ],
    education: 'Cử nhân Kỹ thuật Phần mềm - Đại học Bách Khoa Đà Nẵng'
  },
  {
    fileName: 'sample_cv_5.pdf',
    fullName: 'DANG NGOC ANH',
    title: 'QA / QC Automation Lead (Playwright, Cypress, CI/CD)',
    email: 'anh.dang.qa@gmail.com',
    phone: '0978901235',
    location: 'Hà Nội, Việt Nam',
    summary: 'Trưởng nhóm kiểm thử phần mềm chuyên xây dựng Automation Framework từ đầu, kiểm thử tải (Performance/Load) và bảo mật API.',
    skills: ['Playwright', 'Cypress', 'Selenium', 'Postman', 'k6', 'JMeter', 'TypeScript', 'Jira'],
    experience: [
      {
        role: 'Automation QA Lead',
        company: 'Fintech Hub Vietnam',
        period: '2021 - Hiện tại',
        details: 'Thiết kế Automation Framework bao phủ 92% luồng nghiệp vụ chính, giảm 70% thời gian Regression Testing.'
      },
      {
        role: 'Software QA Engineer',
        company: 'FPT Software',
        period: '2019 - 2021',
        details: 'Viết test case, test plan và thực hiện kiểm thử chức năng cho khách hàng Nhật Bản.'
      }
    ],
    education: 'Cử nhân Hệ thống Thông tin Quản lý - Đại học Kinh tế Quốc dân'
  }
];

function buildPdf(cv: CVData): Buffer {
  const textStream = `
BT
/F1 18 Tf
50 740 Td
(${cv.fullName} - CURRICULUM VITAE) Tj
0 -24 Td
/F1 12 Tf
(${cv.title}) Tj
0 -20 Td
/F1 10 Tf
(Email: ${cv.email} | Phone: ${cv.phone} | Location: ${cv.location}) Tj
0 -25 Td
/F1 12 Tf
(1. PROFESSIONAL SUMMARY) Tj
0 -16 Td
/F1 10 Tf
(${cv.summary}) Tj
0 -25 Td
/F1 12 Tf
(2. CORE TECHNICAL SKILLS) Tj
0 -16 Td
/F1 10 Tf
(${cv.skills.join(' - ')}) Tj
0 -25 Td
/F1 12 Tf
(3. WORK EXPERIENCE) Tj
${cv.experience.map(exp => `
0 -16 Td
/F1 11 Tf
(* ${exp.role} at ${exp.company} (${exp.period})) Tj
0 -14 Td
/F1 9 Tf
(${exp.details}) Tj
`).join('')}
0 -25 Td
/F1 12 Tf
(4. EDUCATION & CERTIFICATIONS) Tj
0 -16 Td
/F1 10 Tf
(${cv.education}) Tj
ET
`;

  const streamLength = Buffer.byteLength(textStream, 'utf8');

  const pdfContent = `%PDF-1.4
1 0 obj
<< /Title (${cv.fullName} - CV) /Creator (JobPortal) /Author (${cv.fullName}) >>
endobj
2 0 obj
<< /Type /Catalog /Pages 3 0 R >>
endobj
3 0 obj
<< /Type /Pages /Kids [4 0 R] /Count 1 >>
endobj
4 0 obj
<< /Type /Page /Parent 3 0 R /MediaBox [0 0 612 792] /Contents 5 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >>
endobj
5 0 obj
<< /Length ${streamLength} >>
stream
${textStream}
endstream
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000100 00000 n 
0000000147 00000 n 
0000000204 00000 n 
0000000346 00000 n 
trailer
<< /Size 6 /Root 2 0 R >>
startxref
${450 + streamLength}
%%EOF`;

  return Buffer.from(pdfContent, 'utf8');
}

console.log('📄 Bắt đầu tạo các file PDF CV chuyên nghiệp cho ứng viên...');
for (const cv of CVS) {
  const filePath = path.join(CVS_DIR, cv.fileName);
  const pdfBuffer = buildPdf(cv);
  fs.writeFileSync(filePath, pdfBuffer);
  console.log(`✅ Đã tạo file CV: ${filePath} (${pdfBuffer.length} bytes)`);
}

// Also create default sample_cv.pdf if not exists
const defaultSamplePath = path.join(CVS_DIR, 'sample_cv.pdf');
if (!fs.existsSync(defaultSamplePath)) {
  fs.writeFileSync(defaultSamplePath, buildPdf(CVS[0]));
  console.log(`✅ Đã tạo file: ${defaultSamplePath}`);
}

console.log('🎉 Hoàn tất tạo toàn bộ file PDF CV trong thư mục server/uploads/cvs!');
