import { useEffect, useState } from 'react';
import type { ImgHTMLAttributes } from 'react';

// Ảnh tự đổi sang ảnh dự phòng nếu tải lỗi (thay cho onerror trong HTML cũ)
export function SafeImg({ src, fallback, ...rest }: ImgHTMLAttributes<HTMLImageElement> & { src: string; fallback: string }) {
  const [cur, setCur] = useState(src);
  useEffect(() => setCur(src), [src]);
  return <img {...rest} src={cur} onError={() => { if (cur !== fallback) setCur(fallback); }} />;
}
