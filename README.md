# 🚀 TimViec - Nền Tảng Tuyển Dụng Việc Làm (AWS EC2 + Docker + CI/CD)

Website tìm việc làm (**TimViec / Job Portal**) gồm 3 phân hệ: **Ứng viên (Candidate)**, **Nhà tuyển dụng (Employer)** và **Quản trị viên (Admin)**, triển khai trên hạ tầng **AWS EC2 + Docker Compose + Nginx + GitHub Actions CI/CD**.

---

## 🛠 Công Nghệ Sử Dụng

- **Frontend (`client/`)**: React 18, TypeScript, Vite 5, Tailwind CSS, React Router DOM v6, Zustand, Axios, Recharts, Lucide React, React Hot Toast.
- **Backend (`server/`)**: Node.js 20, Express, TypeScript, Mongoose (MongoDB Atlas), JWT, Bcryptjs, Multer.
- **Database**: MongoDB Atlas (xem thêm hướng dẫn chuyển đổi dữ liệu tại [MONGODB_MIGRATION.md](./MONGODB_MIGRATION.md)).
- **DevOps & AWS**: Docker Multi-stage, Docker Compose (Backend API + Frontend Nginx Reverse Proxy), GitHub Actions SSH deploy lên AWS EC2.

---

## ⚙️ 1. Cấu Hình Biến Môi Trường

Tạo file `server/.env` từ mẫu [`server/.env.example`](./server/.env.example):

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/TimViecDB?retryWrites=true&w=majority
JWT_SECRET=<your-strong-random-jwt-secret>
JWT_EXPIRES_IN=7d
UPLOAD_DIR=uploads
CORS_ORIGIN=http://localhost:5173,http://localhost:3000
```

> **Lưu ý bảo mật**: Không commit file `server/.env` lên Git. Trên máy chủ AWS EC2, đảm bảo tồn tại file `~/DevOps/server/.env` với `MONGODB_URI` và `JWT_SECRET` hợp lệ trước khi deploy.

---

## 💻 2. Chạy Ở Môi Trường Local

Cài đặt dependencies cho cả `server` và `client`:

```bash
npm --prefix server ci
npm --prefix client ci
```

Khởi chạy ở 2 terminal:

```bash
# Terminal 1 - Backend API (cổng 5000)
npm run server

# Terminal 2 - Frontend Vite (cổng 5173, tự động proxy /api và /uploads sang 5000)
npm run client
```

Build production kiểm tra toàn bộ TypeScript & bundle:

```bash
npm run build
```

---

## 🐳 3. Triển Khai Với Docker Compose (AWS EC2 / Local)

```bash
# Build và khởi chạy Backend API + Frontend Nginx
docker compose up -d --build

# Xem log
docker compose logs -f

# Dừng hệ thống (giữ nguyên Docker volume timviec_uploads)
docker compose down
```

- Frontend (Nginx): cổng `80` và `3000` (tự động reverse proxy `/api/` và `/uploads/` tới `backend:5000`).
- Backend API: cổng `5000`, dữ liệu file upload (CV, avatar, logo) được lưu bền vững trong Docker volume `timviec_uploads`.

---

## 🔄 4. Quy Trình CI/CD (GitHub Actions → AWS EC2)

Workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) kích hoạt tự động khi push lên nhánh `main`:
1. **`ci-build`**: Cài đặt dependencies và chạy `npm run build` cho cả `server` và `client`.
2. **`cd-deploy`**: Kết nối SSH tới AWS EC2 qua Secrets (`EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`), kéo code mới từ `origin/main` và thực thi `docker compose up -d --build`.
