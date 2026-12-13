'use client';

import { useState } from 'react';

/** 统一从这里读取星星人素材。换成自己的图片时，改扩展名或替换 public/stars/ 下同名文件即可。 */
export const ASSET_EXT = 'png';

const SAFE = /^[a-z0-9-]+$/i;

interface Props {
  action: string;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
}

export default function StarIcon({ action, size = 28, className = '', style, title }: Props) {
  const [broken, setBroken] = useState(false);
  const safeAction = SAFE.test(action) ? action : 'brand';
  const src = `/stars/${safeAction}.${ASSET_EXT}`;

  if (broken) {
    return (
      <span
        role="img"
        aria-label={title || safeAction}
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-cream ${className}`}
        style={{ width: size, height: size, ...style }}
      >
        <svg width={size * 0.7} height={size * 0.7} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2 l2.7 6.2 6.7.6 -5.1 4.4 1.6 6.5L12 16.2 6.1 19.7l1.6-6.5L2.6 8.8l6.7-.6z"
            fill="#F5C85B"
          />
        </svg>
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={title || '星星人'}
      width={size}
      height={size}
      draggable={false}
      onError={() => setBroken(true)}
      className={`inline-block shrink-0 select-none object-contain ${className}`}
      style={{ width: size, height: size, ...style }}
    />
  );
}
