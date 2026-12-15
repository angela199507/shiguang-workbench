# 临时 HTTPS 地址（应急给手机/另一半打开）

如果 Railway / Render / Vercel 在当前网络打不开，可以先用 Cloudflare Tunnel 把本机应用临时暴露成一个 `https://xxx.trycloudflare.com` 地址。不需要账号、不需要域名、不需要备案。

> 当前环境实测：`trycloudflare.com` 的地址会被本机代理拦截（浏览器报 `ERR_TUNNEL_CONNECTION_FAILED`）；`localhost.run` 免费隧道能开但会被严重限速并自动更换域名。两者只适合临时救急，不推荐作为长期地址。Railway 的根域名 `railway.com` 被重置时，请优先试 `https://railway.app` 或 `https://my.railway.app`，这两个在当前浏览器可用。

## 适用与限制

- ✅ 手机可以打开、可以添加到主屏幕；另一半也能访问。
- ✅ 数据仍然写在本机的 `data/shiguang.db`。
- ⚠️ 电脑必须保持开机、`npm run dev` 和隧道都在运行。
- ⚠️ 临时地址每次重启隧道都会变，不适合长期正式使用。
- ⚠️ 首次打开的页面需要把网址改成新地址，邀请链接才会带正确域名。

## 步骤

1. 安装 cloudflared：

```bash
brew install cloudflared
```

2. 启动应用（如果还没启动）：

```bash
cd 项目目录
npm run dev
```

3. 另开一个终端，启动临时隧道：

```bash
cloudflared tunnel --url http://localhost:3000
```

4. 终端会输出类似下面的地址，复制它：

```
https://abcd-efgh-ijkl.trycloudflare.com
```

5. 手机浏览器打开这个地址，就能看到应用；添加到主屏幕后图标是你们的合照。

6. 在应用「安装与分享」里复制邀请链接发给另一半。链接会自动使用这个 https 域名。

## 停止

在隧道终端按 `Ctrl + C`。地址随即失效。

## 正式使用

临时隧道适合先试起来。长期稳定使用请部署到自己的服务器或云平台，见 [`deploy.md`](deploy.md)。
