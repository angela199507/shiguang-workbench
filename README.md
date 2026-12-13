# 拾光工作台 · SHIGUANG DAYBOOK

> 把生活一点点收好。

一款面向情侣的、低压力的温柔生活工作台。待办、账目、运动、身体、心情、碎碎念，都收在同一个空间里，像一本两个人一起写的电子手账。

## ✦ 已经实现的能力

- **8 个完整模块**：首页 / 待办日程 / 记账 / 健身 / 经期 / 备忘录 / 心情记录 / 每日打卡，全部支持增删改查、搜索、筛选与统计。
- **情侣共享**：一个空间两名成员；邀请码 / 邀请链接；单人模式数据加入空间后自动并入；每条记录显示「谁记的」；逐条隐私开关；经期默认仅自己可见、共享时只给关怀提示；首页与统计支持「只看我 / 看我们」。
- **真实持久化**：Next.js App Router + TypeScript + Tailwind CSS + SQLite（better-sqlite3）。所有数据走 REST 接口，金额以**分**为整数存储，展示时格式化为 `¥1,234.50`。
- **双端适配**：桌面固定侧边导航；移动端顶部栏、抽屉、底部导航、安全区适配、禁止横向滚动。
- **PWA**：manifest、Service Worker（App Shell 离线）、192/512/180 图标（当前为你们的合照，可一键切回星星人）、favicon、分享封面，可添加到手机桌面。
- **交互细节**：乐观更新与失败回滚、删除二次确认、保存防重复、Toast、骨架屏、空状态 / 无结果 / 错误态、`prefers-reduced-motion` 降级。

## ✦ 本地运行

```bash
# Node.js 18.17+（推荐 20 / 22）
npm install          # 会自动建库并写入示例数据
npm run dev
```

打开 <http://localhost:3000>。在引导页可以：

1. 填昵称「建一个小空间」——先单人用也可以；
2. 填 TA 给的邀请码「加入 TA 的空间」——你原来的记录会自动并进去；
3. 点「先去示例空间逛逛」——用示例账号体验全部功能（邀请码 `DEMO2026`）。

常用命令：

```bash
npm run dev        # 开发服务器
npm run build      # 生产构建
npm run start      # 生产启动
npm run typecheck  # TypeScript 检查
npm run db:init    # 幂等初始化数据库 + 示例数据
npm run assets     # 重新生成星星人 SVG 与 PWA 图标
```

数据库文件默认在 `data/shiguang.db`，可用 `.env` 里的 `DATABASE_PATH` 修改。复制 `.env.example` 为 `.env.local` 即可配置。

手机上想先预览（同一 Wi-Fi 下）：

```bash
npm run dev      # 另开一个终端保持运行
npm run lan      # 输出局域网地址，例如 http://192.168.1.16:3000
```

手机浏览器打开这个地址即可。局域网是 http，Service Worker 与系统通知可能不可用；正式安装和分享仍需公网 HTTPS。

## ✦ 三个常见问题

### 1. 怎么下载并安装这个 App？

它是一个 PWA，不用去应用商店下载安装包：

1. 先把项目部署到一个**公网 HTTPS 地址**（见下方「部署说明」的 Railway / Render 方案）。本机 `localhost:3000` 只有你自己能打开，手机和另一半都访问不了。
2. 手机打开这个网址：
   - **iPhone**：必须用 **Safari** → 底部分享按钮 → 「添加到主屏幕」→ 添加。
   - **安卓**：用 **Chrome** → 右上角「⋮」→ 「安装应用 / 添加到主屏幕」。
   - **电脑**：Chrome / Edge 地址栏右侧的安装图标 → 安装。
3. 桌面图标就是你们选的合照。iPhone 请不要用微信内置浏览器打开。

应用内也做了引导页：侧边栏 / 抽屉 → 「安装与分享」，会自动判断当前设备并给出步骤，还能扫二维码打开链接。

### 2. 怎么分享给我的另一半？

1. 在应用里点「邀请 TA 一起写」（或「安装与分享」），复制**邀请链接**或**邀请码**。
2. 对方用手机打开链接，输入昵称，点「加入空间」。
3. 加入后两人看到同一份数据；如果你之前用过单人模式，记录会自动并进共享空间。
4. 每条记录都会显示是谁记的；经期默认仅自己可见，对方只会看到关怀提示。

也可以把二维码给 TA 扫。邀请链接形如 `https://你的域名/?invite=邀请码`。邀请码可以在邀请面板里重新生成（旧码会失效）。

### 3. 以后有更新或优化需求，能随时更新吗？

可以。

- **开发中**：直接在这里告诉我需求，我改代码，本地 `npm run dev` 会自动热更新。
- **已部署**：改完代码推送到 Git 仓库，平台会自动重新构建发布。数据库文件挂在持久化目录（`DATABASE_PATH`），记录不会丢。
- **手机端**：已经添加到主屏幕的图标不用删，PWA 下次打开会自动拿到新版本；改照片、改提醒、加字段都支持。
- **注意**：Vercel / Cloudflare 的 Serverless 文件系统是临时的，需要按文档里的说明改用 Turso / D1 才能持久保存数据；最省事的是 Railway / Render / VPS 挂载持久化卷。

## ✦ 目录结构

```
src/
  app/
    layout.tsx              # 根布局、PWA meta、主题
    page.tsx                # 应用入口
    globals.css             # 设计令牌 / 基础样式
    api/
      session/              # 登录、建空间、加入空间、退出
      session/demo/         # 一键体验
      bootstrap/            # 一次性拉取会话 + 记录 + 统计
      records/              # 列表 / 新增 / 详情 / 修改 / 删除 / 状态切换
      space/invite/         # 邀请码校验与刷新
      checkin-items/        # 打卡项管理
      hugs/                 # 抱抱
      stats/                # 统计聚合
  components/
    App.tsx                 # 应用框架与离线提示
    DataProvider.tsx        # 全局数据、乐观更新、Toast
    Navigation.tsx          # 桌面侧栏 / 移动顶栏 / 抽屉 / 底栏
    Entry.tsx               # 引导页与邀请面板
    StarIcon.tsx            # 星星人图标组件
    RecordForm.tsx          # 统一新增 / 编辑弹窗
    Calendar.tsx            # 月历与热力图
    ui.tsx                  # 通用 UI（弹窗、确认、空态、骨架、筛选栏…）
    modules/                # 8 个模块页面
  lib/
    db.ts                   # 数据访问、可见性过滤、统计聚合
    schema.sql              # 表结构
    types.ts / constants.ts / format.ts / auth.ts
scripts/
  init-db.mjs              # 初始化 + 种子数据
  gen-assets.mjs           # 星星人 SVG + PWA PNG 生成
public/
  stars/                   # 星星人动作素材（可替换为你的原图）
  icons/                   # PWA / Apple Touch / 分享封面
  manifest.webmanifest
  sw.js
```

## ✦ 星星人素材替换

当前 `public/stars/` 下是脚本生成的同系列矢量星星人（8 个功能动作 + 品牌 / 开心 / 抱抱 / 坐姿）。`StarIcon` 只从该目录按动作名读取：

```tsx
<StarIcon action="todo" size={28} />
```

把你提供的正方形星星人图片按同名文件覆盖即可（`brand.svg`、`home.svg`、`todo.svg`、`ledger.svg`、`fitness.svg`、`cycle.svg`、`memo.svg`、`mood.svg`、`checkin.svg`、`happy.svg`、`hug.svg`）。如果换成 PNG，把 `src/components/StarIcon.tsx` 顶部的 `ASSET_EXT` 改为 `'png'`，并同步更新 `public/sw.js` 缓存列表与 `scripts/gen-assets.mjs` 中的图标来源。缺失或加载失败时组件会降级为同色系占位，不会用其它图标顶替。

### 换成两人的照片（人像 + 星星人身体）

已提供一键脚本，把照片裁成圆形头像放进星星人身体里，保留「加油头带 / 眼镜钢笔 / 哑铃 / 托腮 / 写字 / 抱本子」等动作配件，小尺寸仍能区分模块。脚本只读取你通过参数明确指定的本地文件。

```bash
npm run assets:photos -- \
  --me "/绝对路径/我的照片.jpg" \
  --ta "/绝对路径/TA的照片.jpg" \
  --couple "/绝对路径/合照.jpg"   # 可选，用于品牌图标与分享封面
```

- 分配：首页 / 记账 / 备忘录 / 打卡用「我」，待办 / 健身 / 经期 / 心情用「TA」；有合照时品牌、开心、抱抱形象用合照。
- 默认按图片中心偏上（0.5, 0.42）裁脸。脸不在中间可加 `--me-focus 0.5,0.35`、`--ta-focus 0.5,0.38`（值为图片宽高的比例，左上为 0,0）。
- 暂不支持 HEIC，请先导出为 JPG / PNG。
- 脚本会自动切换 `StarIcon` 扩展名、PWA 图标、分享封面与 Service Worker 缓存；原矢量图备份在 `public/stars/original-svg/`。
- 想切回星星人：`npm run assets`。

> 注意：照片会出现在 App 桌面图标和分享封面里，分享给他人时可见，请确认照片方便公开。

当前使用的是同一张红底双人近照作为 8 个模块的头像，白纱双人照作为品牌 / 分享封面。`--me-crop` / `--ta-crop` 用来从横幅合照里框住两个人，`--couple-attention` 让竖幅合照自动取景：

```bash
npm run assets:photos -- \
  --me "/Users/pangpang/Documents/备婚/婚纱照/第三版/HG9A1403.jpg" \
  --ta "/Users/pangpang/Documents/备婚/婚纱照/第三版/HG9A1403.jpg" \
  --couple "/Users/pangpang/Documents/备婚/婚纱照/第三版/HG9A0984 拷贝.jpg" \
  --me-crop 1000,0,4000,4000 --ta-crop 1000,0,4000,4000 --couple-attention
```

裁切框格式是 `left,top,width,height`（原图像素）。原始照片没有被修改或复制到项目里，项目里只保存合成后的图标。

## ✦ 数据模型

统一记录表 `records`：

```
id, space_id, user_id, module, title, content,
occurred_at, time, amount, status, visibility, meta(JSON), created_at, updated_at
```

- `module`：`home | todo | ledger | fitness | cycle | memo | mood | checkin`
- `amount`：记账为**分**；健身为分钟（千卡在 `meta.kcal`）
- `status`：待办完成状态 / 打卡状态
- `meta`：分类、地点、心情分数、周期天数、强度、打卡项 id 等
- `visibility`：`private | shared`，服务端强制过滤，TA 看不到你的私人记录

另有 `spaces`（空间 + 邀请码）、`users`（昵称 + 头像色）、`checkin_items`（自定义打卡项）、`hugs`（抱抱）。

## ✦ 主要 REST 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/bootstrap` | 会话 + 全部可见记录 + 打卡项 + 统计 |
| POST/PATCH/DELETE | `/api/session` | 建空间 / 加入空间 / 退出 |
| POST | `/api/session/demo` | 进入示例空间 |
| GET/POST | `/api/space/invite` | 校验邀请码 / 刷新邀请码 |
| GET/POST | `/api/records` | 列表（搜索、筛选、分页、排序）/ 新增 |
| GET/PATCH/DELETE | `/api/records/:id` | 详情 / 编辑 / 删除 |
| PATCH | `/api/records/:id/status` | 待办与打卡状态切换 |
| GET/POST | `/api/checkin-items` | 打卡项列表 / 新增 |
| PATCH/DELETE | `/api/checkin-items/:id` | 编辑 / 停用 / 删除 |
| POST | `/api/hugs` | 送一个抱抱 |
| GET | `/api/stats` | 统计聚合 |

## ✦ 温柔提醒

侧边栏 / 移动抽屉里的「温柔提醒」提供三类提醒设置，配置按成员存库：

1. **站起来活动**：工作日 10:30、16:00（时间可改，支持多个时间点）。
2. **每小时喝水**：工作日 09:00–18:00，每 60 分钟（起止时间、间隔可改）。
3. **准备睡觉**：每天 22:00（可改）。

两种提醒方式：

- **手机系统闹铃（真正到点响）**：点「下载日历提醒」得到 `shiguang-reminders.ics`，用手机自带日历打开导入即可。文件包含重复规则（工作日 / 每天）和 `VALARM` 到点提醒，iOS 与安卓都会走系统通知。改了设置后需要重新下载导入一次。
- **应用内提醒**：App 打开时每 20 秒检查一次，到点弹轻量提示；点「开启浏览器通知」并授权后，页面在后台时还会弹一条系统通知。

> 说明：Web/PWA 不能创建手机系统闹钟，也无法在页面完全关闭后靠浏览器自行定时。所以「手机闹铃」这部分由日历文件承担；浏览器通知需要 App 保持打开或后台运行，iOS 上还需要先「添加到主屏幕」并授权通知。工作日按周一至周五判断，不含法定节假日。

接口：`GET/PATCH /api/reminders`（配置），`GET /api/reminders/ics`（日历文件）。

## ✦ 部署说明

### A. 推荐：Railway / Render / 自建 VPS（带持久化磁盘）

仓库里已经备好 `Dockerfile`、`railway.json`、`render.yaml`，会自动构建 Next.js 和原生 SQLite 模块。**完整逐步操作（含卷挂载、域名、HTTPS、验证清单）见 [`docs/deploy.md`](docs/deploy.md)。**

简要流程：

1. 把代码推到 Git 仓库。
2. Railway 导入仓库会自动识别 Dockerfile；Render 可用 `render.yaml` 一键创建。
3. 挂载持久化卷到 `/app/data`（Render 蓝图已配好 `/data`）。
4. 生成平台域名，把 `NEXT_PUBLIC_SITE_URL` 设为这个 `https://` 地址并重新部署。
5. 打开域名建空间，在应用内复制邀请链接给另一半。

### B. Vercel

> ⚠️ Vercel Serverless 的文件系统是临时的，直接用 SQLite 会在冷启动后丢失数据。需要把 `src/lib/db.ts` 的 `getDb()` 换成 Turso（libSQL）远程客户端，其余查询 SQL 与 API 代码不需要改。

1. 在 [turso.tech](https://turso.tech) 建库，拿到 `libsql://...` 地址和 token；用其控制台执行 `src/lib/schema.sql`。
2. 安装 `@libsql/client`，把 `getDb()` 改为返回 libSQL client，并把 db.ts 中的同步调用改为对应 `execute()`（项目内所有调用点都在 async 路由中，改动集中在一个文件）。
3. Vercel 导入仓库，Framework 选 Next.js，构建 `npm run build`。
4. 环境变量：`TURSO_DATABASE_URL`、`TURSO_AUTH_TOKEN`、`NEXT_PUBLIC_SITE_URL`。
5. 部署后打开域名，建空间即可。

也可以直接用 `vercel --prod` 命令行一键部署（在完成第 2 步适配之后）。

### C. Cloudflare（Workers / Pages + D1）

1. `npx wrangler d1 create shiguang`，把输出的 `database_id` 写进 `wrangler.toml`。
2. `npx wrangler d1 execute shiguang --file=src/lib/schema.sql` 初始化表。
3. 用 OpenNext Cloudflare（`npm i @opennextjs/cloudflare`）包装 Next 应用，绑定 D1 到 `DB`。
4. 把 `getDb()` 换成 `getCloudflareContext().env.DB`（D1 的 `prepare().bind().all()/run()` 与当前 SQL 完全兼容）。
5. `npm run build && npx opennextjs-cloudflare build && npx wrangler deploy`。

> 如果想省事，优先用方案 A；Vercel / Cloudflare 的适配集中在对 `getDb()` 的替换，业务逻辑与界面都不用动。

## ✦ 验收自查

- 8 个模块均可进入且数据真实落库，刷新仍在。
- 金额整数存储，无浮点误差；结余 = 收入 - 支出。
- 待办勾选乐观更新，失败回滚；删除二次确认。
- 日历可切月、点日期筛选、恢复整月。
- 经期默认 `private`，共享给 TA 时只显示关怀提示。
- 备忘录便签循环配色；心情五种 + 最近 7 次柱状趋势。
- 打卡可自定义项、连续天数、双方对比、月历热力。
- 手机端无横向滚动，顶底栏不遮挡内容，支持安全区。
- 可添加到主屏幕，图标为星星人。
- 空态 / 加载态 / 错误态与中文文案完整。
