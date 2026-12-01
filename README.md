# 🚀 JobPortal - Nền Tảng Tuyển Dụng Việc Làm (SQL Server + AI + AWS CI/CD)

Website tìm việc làm (**JobPortal**) gồm 3 phân hệ **Ứng viên**, **Nhà tuyển dụng** (kèm gói VIP) & **Quản trị viên**, tích hợp **5 tính năng AI** (Gemini / OpenAI) và sử dụng **Microsoft SQL Server** làm cơ sở dữ liệu chính, sẵn sàng triển khai trên **AWS EC2 + Docker Compose + Nginx + GitHub Actions CI/CD**.

---

## 🛠 Công Nghệ Sử Dụng

- **Frontend (`client/`)**: React 18, TypeScript, Vite 5, Tailwind CSS, React Router DOM v6, Zustand, Axios, Recharts, Lucide React, React Hot Toast.
- **Backend (`server/`)**: Node.js 22, Express, TypeScript, **`mssql` (Tedious driver)**, JWT, Bcryptjs, Multer, `pdf-parse`, `mammoth`, Gemini / OpenAI API.
- **Database**: **Microsoft SQL Server** (14 bảng nghiệp vụ & AI; tự động tạo database `JobPortalDb`, tạo bảng và nạp dữ liệu mẫu từ [`server/data/snapshot.json`](./server/data/snapshot.json) khi khởi chạy lần đầu).
- **DevOps & AWS**: Docker Multi-stage, Docker Compose (SQL Server 2022 + Backend API + Frontend Nginx Reverse Proxy), GitHub Actions SSH deploy lên AWS EC2.

---

## ⚙️ 1. Cấu Hình Biến Môi Trường (`server/.env`)

Tạo file `server/.env` từ [`server/.env.example`](./server/.env.example):

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=<your-strong-random-jwt-secret>
JWT_EXPIRES_IN=7d
UPLOAD_DIR=uploads
CORS_ORIGIN=http://localhost:5173,http://localhost:3000

# Microsoft SQL Server (Tedious driver)
DB_HOST=localhost          # Khi chạy bằng Docker Compose, đặt DB_HOST=sqlserver
DB_PORT=1433
DB_NAME=JobPortalDb
DB_USER=sa
DB_PASSWORD=<your-strong-sqlserver-password>
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=true
AUTO_SEED_2GB=false

# AI Integration (Gemini hoặc OpenAI)
AI_PROVIDER=gemini
AI_MODEL=gemini-3-flash-preview
AI_API_KEY=
```

> **Lưu ý về mật khẩu SQL Server**: Microsoft SQL Server yêu cầu mật khẩu phức tạp (tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, chữ số hoặc ký tự đặc biệt). Không commit `server/.env` lên Git.

---

## 💻 2. Chạy Ở Môi Trường Local

Cài đặt dependencies và build:

```bash
npm --prefix server ci
npm --prefix client ci
npm run build
```

Khởi chạy ứng dụng ở chế độ dev (`http://localhost:5000` & `http://localhost:5173`):

```bash
npm run dev
```

*(Hoặc chạy riêng từng phần: `npm run server` và `npm run client`).*

---

## 🐳 3. Triển Khai Với Docker Compose (AWS EC2 / Linux)

Đảm bảo file `server/.env` đặt `DB_HOST=sqlserver` (hoặc endpoint Amazon RDS for SQL Server nếu dùng DB ngoài), `DB_USER=sa` và `DB_PASSWORD` đủ mạnh:

```bash
docker compose up -d --build
docker compose logs -f
```

- **Frontend Nginx**: cổng `80` và `3000` (reverse proxy `/api/` với timeout `120s` cho AI endpoints và `/uploads/` sang `backend:5000`).
- **Backend API**: bind nội bộ `127.0.0.1:5000:5000`.
- **SQL Server 2022 Express**: bind nội bộ `127.0.0.1:1433:1433` (không mở port 1433 ra Internet), lưu dữ liệu bền vững trong volume `mssql_data`.
- **Lưu ý tài nguyên AWS EC2**: SQL Server Linux container yêu cầu tối thiểu ~2 GB bộ nhớ khả dụng. Nếu máy chủ EC2 dùng gói < 2 GiB RAM (ví dụ `t3.small` 1.9 GiB RAM), cần tạo thêm file Swap >= 2 GB trên EC2 trước khi chạy `sqlserver` container, hoặc trỏ `DB_HOST` sang Amazon RDS for SQL Server.

---

## 🔄 4. Quy Trình CI/CD (GitHub Actions → AWS EC2)

Workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) kích hoạt khi push lên nhánh `main`:
1. **`ci-build`**: Cài dependencies (`npm ci`) và chạy `npm run build` kiểm tra cả `server` và `client`.
2. **`cd-deploy`**: SSH vào EC2 qua Secrets (`EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`), kéo code mới, kiểm tra `server/.env` + `DB_PASSWORD`, và thực thi `docker compose up -d --build`.
