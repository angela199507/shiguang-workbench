# 拾光工作台 · 部署到公网 HTTPS

目标：拿到一个 `https://...` 的地址，手机能安装、另一半能打开邀请链接、数据长期保存。

## 开始前

1. 把项目放到 Git 仓库（GitHub / GitLab 均可）。仓库根目录应包含 `Dockerfile`、`package.json`、`src/`、`public/`。
2. 确认 `.gitignore` 里 `data/*.db` 被忽略——数据库不要提交到仓库。
3. 本项目用 SQLite + better-sqlite3（原生模块），**必须用 Docker 或带持久化磁盘的 Node 主机**；Vercel / Cloudflare 的纯 Serverless 不能直接用，见文末。

Dockerfile 已配置好：容器内数据库路径为 `/app/data/shiguang.db`，请把持久化卷挂到 `/app/data`。

---

## 方案 A：Railway（最省事，推荐）

1. 打开 <https://railway.app>（或 <https://my.railway.app>）→ 登录 → **New Project** → **Deploy from GitHub repo** → 选择仓库。

   > 如果 `https://railway.com` 显示 `ERR_CONNECTION_RESET`，这是当前网络对该根域名的限制，不是你的操作问题。换用 `railway.app` 或 `my.railway.app` 即可，它们是同一个服务；也可以用 <https://railway.com/new> 直接进入新建项目页。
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

> **费用（2026 年现状）**：Railway 已没有常驻免费层。新账号只有一次性 $5 Trial 额度，用完必须升级 Hobby（$5/月，需要绑银行卡）。不方便绑卡就走方案 B 的付费 Starter，或用方案 C 的 VPS。

### 方案 A+：不用 GitHub，从本机直接推（Railway CLI）

不想建 GitHub 仓库的话，Railway 可以吃本机目录，构建仍然读仓库里的 `Dockerfile`：

```bash
# 1. 安装 CLI（二选一）
npm i -g @railway/cli
# 或：brew install railway

# 2. 登录（会打开浏览器；远程/无浏览器时加 --browserless 拿配对码）
railway login

# 3. 在项目根目录建服务并上传代码
cd /Users/pangpang/WorkBuddy/2026-12-13-22-17-28
railway init            # 输入项目名，例如 shiguang

railway up              # 上传并触发 Docker 构建，看到 Build Logs

# 4. 生成公网域名（返回 https://xxx.up.railway.app）
railway domain

# 5. 之后改代码只需重复 railway up
```

持久化卷 CLI 建不了，仍需去网页：项目 → 服务 → **Settings → Volumes → Add Volume**，Mount path 填 `/app/data`。变量同理在网页 Variables 里加。**注意：先加卷再传业务数据，卷挂上会清空容器内 `/app/data`。**

代价：没有 Git 就没有自动部署，每次更新要手动 `railway up`；也没法回滚到某个 commit。长期用还是建议方案 A。

---

## 方案 B：Render（需要一个付费实例，否则数据留不住）

1. 打开 <https://dashboard.render.com> → **New** → **Blueprint** → 连接仓库 → 选择 `render.yaml`。
2. Render 会按蓝图创建 Docker Web Service，并自动挂载名为 `shiguang-data` 的磁盘到 `/data`，数据库路径为 `/data/shiguang.db`。
3. 在服务的 Environment 里添加 `NEXT_PUBLIC_SITE_URL` = Render 给你的 `https://xxx.onrender.com`。
4. 部署完成后打开域名验证。

> **关键修正**：Render 的 Free 实例**不支持持久磁盘（Persistent Disk 是付费实例专属）**，用免费层跑这个应用，每次重部署或休眠重启后数据库都是空的。所以 `render.yaml` 里写的是 `plan: starter`（约 $7/月）。这意味着 Render 这条路的成本比 Railway Hobby（$5/月）更高，也没有免费可用的说法——除非把数据库换成外部的 Turso / Neon，见文末说明。
>
> 付费 Starter 不会休眠；只有 Free 实例才闲置 15 分钟休眠、下次访问等 30 秒左右。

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

## 两个容易搞错的细节

### `NEXT_PUBLIC_SITE_URL` 到底影响什么

- **邀请链接不依赖它**。链接是在浏览器里用当前域名拼的（`Entry.tsx` 的 `origin`、`InstallShareView.tsx`），不设这个变量，邀请链接仍然是 `https://你的域名/?invite=...`。
- **它只影响分享卡片的图**。代码里只有 `src/app/layout.tsx` 的 `metadataBase` 读它，决定 `og:image` 这类元信息的绝对地址。不设的话，发到微信/飞书分享时卡片图可能不显示，功能本身不受影响。
- **它是构建期内联变量**，必须在平台构建前就配好；部署后再加只对下一次构建生效（Railway 改变量会自动触发重建）。
- `DATABASE_PATH` 不用配，Dockerfile 里已固定为 `/app/data/shiguang.db`。

### 本地已有数据怎么带到线上

本地 `data/shiguang.db` 里现在是 53 条记录、1 个空间、2 名成员。线上是全新空库——`.gitignore` 排除了 db，`.dockerignore` 也排除了 `data/`，不会跟着镜像走。

两个选择：

**① 线上重新开始（最省事）**：打开域名 → 建空间 → 「安装与分享」复制邀请链接给 TA。旧库留在本地当参考，本地 `npm run dev` 仍能看到。

**② 把旧库搬进线上卷（保留记录）**：适合不想重录的情况，一次性操作，现有库只有 61 KB。

```bash
# 本地：导出并编码
base64 -i data/shiguang.db | tr -d '\n' > /tmp/sq.b64

# 进入线上容器（Railway CLI，服务需处于运行状态）
railway ssh

# 容器内：粘贴 /tmp/sq.b64 的内容
cat > /tmp/sq.b64 <<'EOF'
把本地 /tmp/sq.b64 的全部内容粘贴到这一行
EOF
base64 -d /tmp/sq.b64 > /app/data/shiguang.db && ls -lh /app/data
```

要点：**先挂好卷再写库**（挂卷会覆盖容器内 `/app/data`）；写入时尽量没人访问，写完后在应用里刷新验证记录是否出现（WAL 模式的文件建议在本地先 `PRAGMA wal_checkpoint(TRUNCATE)`，或直接用 Node 打开一次再关闭，确保数据都落在主文件里）。

数据量再大就别用粘贴了，改成写一个调用 `/api/records` 的导入脚本更稳。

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
