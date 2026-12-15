import type { Metadata, Viewport } from 'next';
import './globals.css';

// 微信/社交分享卡片必须使用绝对 HTTPS 地址，否则对方抓不到封面图。
// 优先用运行时注入的站点地址，未配置时回退到正式域名。
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://shiguang-production-0dd5865f.up.railway.app';

export const metadata: Metadata = {
  title: '拾光工作台 · 把生活一点点收好',
  description: '情侣共用的温柔生活手账：待办、账目、运动、身体、心情、碎碎念，都收在同一个空间里。',
  applicationName: '拾光工作台',
  metadataBase: new URL(SITE_URL),
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' }],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    title: '拾光工作台',
    statusBarStyle: 'default',
  },
  openGraph: {
    title: '拾光工作台 · 把生活一点点收好',
    description: '两个人一起写的电子手账：待办、账目、运动、身体、心情、碎碎念，都收在同一个空间里。',
    images: [
      {
        url: '/icons/share-cover.png',
        width: 1200,
        height: 630,
        alt: '拾光工作台 · 把生活一点点收好',
      },
    ],
    type: 'website',
    siteName: '拾光工作台',
    locale: 'zh_CN',
  },
  twitter: {
    card: 'summary_large_image',
    title: '拾光工作台 · 把生活一点点收好',
    description: '两个人一起写的电子手账。',
    images: ['/icons/share-cover.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#F5C85B',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="description" content="两个人一起写的电子手账：待办、账目、运动、身体、心情、碎碎念，都收在同一个空间里。" />
        <meta property="og:url" content={SITE_URL} />
        <meta itemProp="name" content="拾光工作台 · 把生活一点点收好" />
        <meta itemProp="description" content="两个人一起写的电子手账。" />
        <meta itemProp="image" content={`${SITE_URL}/icons/share-cover.png`} />
      </head>
      <body>{children}</body>
    </html>
  );
}
