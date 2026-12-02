# ==========================================
# Stage 1: Build TypeScript Backend
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=optional || npm install --omit=optional

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ==========================================
# Stage 2: Production Runtime
# ==========================================
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev --omit=optional || npm install --omit=dev --omit=optional

COPY --from=builder /app/dist ./dist
COPY data ./data
COPY uploads ./uploads
RUN mkdir -p /app/uploads/avatars /app/uploads/cvs /app/uploads/logos

EXPOSE 5000

CMD ["node", "dist/server.js"]
