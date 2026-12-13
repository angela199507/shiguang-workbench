# 拾光工作台 · 部署到公网 HTTPS

目标：拿到一个 `https://...` 的地址，手机能安装、另一半能打开邀请链接、数据长期保存。

## 开始前

1. 把项目放到 Git 仓库（GitHub / GitLab 均可）。仓库根目录应包含 `Dockerfile`、`package.json`、`src/`、`public/`。
2. 确认 `.gitignore` 里 `data/*.db` 被忽略——数据库不要提交到仓库。
3. 本项目用 SQLite + better-sqlite3（原生模块），**必须用 Docker 或带持久化磁盘的 Node 主机**；Vercel / Cloudflare 的纯 Serverless 不能直接用，见文末。

Dockerfile 已配置好：容器内数据库路径为 `/app/data/shiguang.db`，请把持久化卷挂到 `/app/data`。

---

## 方案 A：Railway（最省事，推荐）

1. 打开 <https://railway.com> → 登录 → **New Project** → **Deploy from GitHub repo** → 选择仓库。
2. Railway 会读取仓库里的 `railway.json`，自动用 `Dockerfile` 构建。等构建完成。
3. 添加持久化卷（关键，否则重启后数据没了）：
   - 进入项目 → 服务 → **Settings** → **Volumes** → **Add Volume**
   - Mount path 填 `/app/data`
4. 生成公网域名：
   - **Settings** → **Networking** → **Generate Domain**
   - 得到类似 `https://shiguang-production.up.railway.app` 的地址
5. 设置环境变量（Settings → Variables）：
   - `NEXT_PUBLIC_SITE_URL` = 上一步拿到的完整域名（不要带末尾 `/`）
   - `DATABASE_PATH` 可省略，Dockerfile 已设为 `/app/data/shiguang.db`
6. 变量改完会自动重新部署。打开域名，应该看到引导页。
7. 建好空间后，在「安装与分享」里复制邀请链接发给另一半。

> 免费额度有用量限制，个人情侣使用通常够；如果服务长时间无请求被暂停，首次访问可能慢几秒。

---

## 方案 B：Render（有免费层，注意冷启动）

1. 打开 <https://dashboard.render.com> → **New** → **Blueprint** → 连接仓库 → 选择 `render.yaml`。
2. Render 会按蓝图创建 Docker Web Service，并自动挂载名为 `shiguang-data` 的磁盘到 `/data`，数据库路径为 `/data/shiguang.db`。
3. 在服务的 Environment 里添加 `NEXT_PUBLIC_SITE_URL` = Render 给你的 `https://xxx.onrender.com`。
4. 部署完成后打开域名验证。

> Render 免费层闲置约 15 分钟后休眠，下次访问会等 30 秒左右。介意的话选付费 Starter 或用 Railway。

---

## 方案 C：自己的服务器 / VPS（完全可控）

假设已有一台 Ubuntu 服务器和一个域名 `shiguang.example.com`，且 3000 端口只对本机开放。

```bash
# 1. 安装 Docker（如果还没有）
curl -fsSL https://get.docker.com | sudo sh

# 2. 拉代码
sudo git clone https://github.com/你的账号/你的仓库.git /srv/shiguang
cd /srv/shiguang

# 3. 构建镜像
sudo docker build -t shiguang .

# 4. 启动（数据挂在宿主机 /srv/shiguang/data）
sudo mkdir -p /srv/shiguang/data
sudo docker run -d --name shiguang \
  -p 127.0.0.1:3000:3000 \
  -v /srv/shiguang/data:/app/data \
  -e DATABASE_PATH=/app/data/shiguang.db \
  -e NEXT_PUBLIC_SITE_URL=https://shiguang.example.com \
  --restart unless-stopped \
  shiguang
```

配置 Nginx 反向代理和 HTTPS：

```bash
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx
sudo nano /etc/nginx/sites-available/shiguang
```

写入：

```nginx
server {
    listen 80;
    server_name shiguang.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

启用并申请证书：

```bash
sudo ln -s /etc/nginx/sites-available/shiguang /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d shiguang.example.com
```

Certbot 会自动配置 HTTPS 和续期。打开 `https://shiguang.example.com` 验证。

---

## Vercel / Cloudflare 说明

这两个平台的 Serverless 文件系统是临时的，SQLite 文件会在冷启动后丢失，不能直接用当前配置：

- **Vercel**：把 `src/lib/db.ts` 的 `getDb()` 换成 Turso（libSQL）客户端，环境变量加 `TURSO_DATABASE_URL`、`TURSO_AUTH_TOKEN`，然后用 Vercel 导入仓库一键部署。
- **Cloudflare**：用 OpenNext Cloudflare + D1 绑定，把 `getDb()` 换成 D1 的 `prepare().bind()`，执行 `src/lib/schema.sql` 建表后 `wrangler deploy`。

业务逻辑和界面不需要改，改动集中在 `db.ts`。想省事就用上面的 Railway / Render / VPS 方案。

---

## 部署后验证清单

- [ ] `https://你的域名` 能打开引导页，图标是你们的合照。
- [ ] 建空间后刷新页面，记录仍在（说明持久卷生效）。
- [ ] 「安装与分享」里的邀请链接是 `https://你的域名/?invite=...`，不是 localhost。
- [ ] 手机 Safari / Chrome 能打开并添加到主屏幕。
- [ ] 另一半用邀请链接加入后，两人看到同一份数据。
- [ ] 经期默认仅自己可见，TA 端只显示关怀提示。

## 以后更新

- **Railway / Render**：改完代码 `git push`，平台自动重新构建。数据库在挂载卷里，不会丢。
- **VPS**：

```bash
cd /srv/shiguang
sudo git pull
sudo docker build -t shiguang-new .
sudo docker rm -f shiguang
sudo docker run -d --name shiguang \
  -p 127.0.0.1:3000:3000 \
  -v /srv/shiguang/data:/app/data \
  -e DATABASE_PATH=/app/data/shiguang.db \
  -e NEXT_PUBLIC_SITE_URL=https://shiguang.example.com \
  --restart unless-stopped \
  shiguang-new
```

- 手机主屏幕上的旧图标不用删，PWA 下次打开会自动更新。
- 如果改了 Service Worker 缓存版本（`public/sw.js` 的 `CACHE`），更新会更干净。
