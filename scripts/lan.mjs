/** 输出局域网访问地址，方便手机在同一 Wi-Fi 下预览 */
import os from 'node:os';

const nets = os.networkInterfaces();
const ips = [];
for (const name of Object.keys(nets)) {
  for (const net of nets[name] || []) {
    if (net.family === 'IPv4' && !net.internal) ips.push({ name, address: net.address });
  }
}

const port = process.env.PORT || 3000;
console.log('\n拾光工作台 · 手机预览地址\n');
if (!ips.length) {
  console.log('没有找到局域网 IP，请确认已连接 Wi-Fi。');
} else {
  for (const { name, address } of ips) {
    console.log(`  ${name.padEnd(14)} http://${address}:${port}`);
  }
  console.log('\n用手机浏览器打开上面的地址（需与电脑同一 Wi-Fi）。');
}
console.log('\n注意：');
console.log('  · 局域网地址是 http，PWA 的 Service Worker 与系统通知可能不可用。');
console.log('  · 要让另一半在外网访问、正式安装到桌面，需要部署到公网 HTTPS 地址。');
console.log('  · 先运行 npm run dev，再用这个地址访问。\n');
