# Chuyển Timviec-main sang MongoDB Atlas

Backend đã chuyển tầng lưu trữ chính sang MongoDB Atlas (Mongoose). Các endpoint và giao diện client hiện có được giữ nguyên; các model/controller chuyển sang truy vấn bất đồng bộ.

## 1. Cấu hình Atlas

1. Trong MongoDB Atlas, tạo Database User có quyền `readWrite` trên database cần dùng.
2. Vào **Network Access** và cho phép IP máy chạy backend.
3. Lấy connection string dạng **mongodb+srv** trong Connect → Drivers → Node.js.

## 2. Tạo file môi trường

Tại thư mục `server`, sao chép `.env.example` thành `.env` rồi điền URI thật:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/TimViecDB?retryWrites=true&w=majority
JWT_SECRET=<a-long-random-secret>
JWT_EXPIRES_IN=7d
UPLOAD_DIR=uploads
```

Không commit hoặc chia sẻ file `.env`. Nếu mật khẩu chứa ký tự đặc biệt, URL-encode phần mật khẩu. Không đặt URI trực tiếp dưới dạng một dòng không có tên biến.

## 3. Cài đặt và chuyển dữ liệu SQLite cũ

Tại thư mục gốc:

```powershell
npm --prefix server install
npm --prefix client install
npm run migrate:sqlite
```

Lệnh migration đọc `server/database.sqlite` chỉ ở chế độ read-only và upsert sáu bảng cũ vào các collection `users`, `profiles`, `companies`, `categories`, `jobs`, `applications` trên MongoDB. Có thể chạy lại mà không tạo bản ghi trùng theo `id`.

Sau khi kiểm tra dữ liệu trên Atlas, backend không còn đọc/ghi SQLite trong luồng hoạt động bình thường. File SQLite được giữ lại làm nguồn dự phòng cho lần chuyển dữ liệu; không xóa cho đến khi xác nhận dữ liệu Atlas đầy đủ.

## 4. Chạy ứng dụng

Mở hai terminal:

```powershell
# Terminal 1 - backend
npm run server
```

```powershell
# Terminal 2 - frontend
npm run client
```

Kiểm tra backend: `http://localhost:5000/api/health`. Khi kết nối thành công, server in `MongoDB Atlas connected`.

## 5. Dữ liệu demo

Dữ liệu đã có trong SQLite cũ được chuyển nguyên trạng, gồm cả hash mật khẩu hiện có. Không cần chạy seed SQL cũ. Không nhập mật khẩu tài khoản mẫu lên môi trường production; đổi mật khẩu hoặc tạo tài khoản mới trước khi triển khai công khai.
