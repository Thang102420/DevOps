# ==========================================
# Stage 1: Build Frontend (Node.js 20 Alpine)
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /app

# Copy client package files and install dependencies
COPY client/package*.json ./
RUN npm ci || npm install

# Copy client source code and build production bundle
COPY client/ ./
RUN npm run build

# ==========================================
# Stage 2: Serve with Nginx Alpine (Lightweight)
# ==========================================
FROM nginx:alpine AS runner

# Xóa cấu hình mặc định của Nginx
RUN rm -rf /etc/nginx/conf.d/*

# Copy cấu hình Nginx tối ưu cho React SPA & Reverse Proxy API/Uploads
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy build artifacts từ Stage 1
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
