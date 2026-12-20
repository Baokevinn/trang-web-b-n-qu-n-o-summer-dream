import type { Product } from './types';

export const money = (n: number) => n.toLocaleString('vi-VN') + '₫';

export const imageFallbacks = [
  '/images/product-01.webp', '/images/product-02.webp', '/images/product-03.webp',
  '/images/product-04.webp', '/images/product-05.webp', '/images/product-06.webp',
  '/images/product-07.webp', '/images/product-08.webp', '/images/editorial-01.jpg',
  '/images/editorial-02.jpg', '/images/editorial-03.jpg', '/images/editorial-04.jpg',
  '/images/editorial-05.jpg', '/images/editorial-06.jpg', '/images/editorial-07.jpg',
];

const legacyImageMap: Record<string, string> = {
  'tải xuống.webp': '/images/product-01.webp', 'tải xuống 1.webp': '/images/product-02.webp',
  'tải xuống 2.webp': '/images/product-03.webp', 'tải xuống 3.webp': '/images/product-04.webp',
  'tải xuống 4.webp': '/images/product-05.webp', 'tải xuống 5.webp': '/images/product-06.webp',
  'tải xuống 6.webp': '/images/product-07.webp', 'tải xuống 7.webp': '/images/product-08.webp',
  'anh nu.webp': '/images/editorial-01.jpg', 'images.jpe': '/images/editorial-02.jpg',
  'images 2.jpe': '/images/editorial-03.jpg', 'images 3.jpe': '/images/editorial-04.jpg',
  'images 4.jpe': '/images/editorial-05.jpg', 'images 5.jpe': '/images/editorial-06.jpg',
  'images 6.jpe': '/images/editorial-07.jpg',
};

export function imagePath(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  const original = String(value).trim();
  if (/^(https?:|data:)/i.test(original)) return original;
  let path = original.replace(/^public\//i, '').replace(/^\/+/, '');
  try { path = decodeURIComponent(path); } catch { /* giữ nguyên nếu URL encoding không hợp lệ */ }
  const base = path.split('/').pop() || path;
  const mapped = legacyImageMap[base.toLocaleLowerCase('vi')] || legacyImageMap[base.toLowerCase()];
  if (mapped) return mapped;
  if (path.startsWith('images/')) return '/' + path;
  return fallback;
}

export const productImage = (p: Product) =>
  imagePath(p.image, imageFallbacks[(Math.max(1, Number(p.id) || 1) - 1) % imageFallbacks.length]);

export const statusLabel: Record<string, string> = {
  pending: 'Chờ duyệt', approved: 'Đã duyệt', shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã hủy',
};
