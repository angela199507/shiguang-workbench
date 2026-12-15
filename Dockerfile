# 拾光工作台 · 生产镜像（Next.js + better-sqlite3）
# 数据请挂载持久化卷到 /app/data，并设置 DATABASE_PATH=/app/data/shiguang.db

FROM node:22-bookworm-slim AS deps
WORKDIR /app
# better-sqlite3 / sharp 需要编译原生模块
RUN apt-get update && apt-get install -y --no-install-recommends \
      python3 make g++ ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json* ./
# postinstall 会执行 init-db.mjs，需要提前带上脚本与 schema
COPY scripts/init-db.mjs ./scripts/init-db.mjs
COPY src/lib/schema.sql ./src/lib/schema.sql
RUN npm ci --no-audit --no-fund

FROM deps AS builder
WORKDIR /app
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_PATH=/app/data/shiguang.db

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
# db.ts 运行时读取 src/lib/schema.sql，必须带上
COPY --from=builder /app/src ./src
COPY --from=builder /app/next.config.mjs ./next.config.mjs
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/next-env.d.ts ./next-env.d.ts

RUN mkdir -p /app/data && chown -R node:node /app
EXPOSE 3000

# 平台挂载的持久卷属主可能是 root，需要必须以 root 启动来修复权限、初始化数据库，
# 再降权到 node 用户运行应用。用gosu 避免 shell exec 带来的信号转发问题。
RUN apt-get update && apt-get install -y --no-install-recommends gosu \
    && rm -rf /var/lib/apt/lists/*
COPY --from=builder /app/scripts ./scripts

CMD ["sh", "-c", "mkdir -p /app/data && chown -R node:node /app/data && exec gosu node sh -c 'node scripts/init-db.mjs && npm run start'"]
