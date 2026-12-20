import { useEffect, useState } from 'react';
import { api } from '../api';
import type { Banner, News, Product } from '../types';
import { imageFallbacks, imagePath } from '../utils';
import { Link } from './Link';

type Slide = { key: string; href: string; img: string; alt: string; label: string; kicker?: string; title?: string; small?: boolean; desc?: string; cta?: string };

export function HeroCarousel({ products, news }: { products: Product[]; news: News[] }) {
  const [banners, setBanners] = useState<Banner[] | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    api<Banner[]>('/api/banners').then(setBanners).catch(e => { console.warn('Không tải được banner động:', e); setBanners([]); });
  }, []);

  // Banner mặc định (khi admin chưa tạo banner nào) – link tự trỏ tới sản phẩm/tin đầu tiên
  const normalize = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const womenProduct = products.find(p => ['nu', 'female', 'women'].includes(normalize(p.gender || '')));
  const defaults: Slide[] = [
    { key: 'women', href: womenProduct ? `/?product=${womenProduct.id}` : '/?gender=Nữ#products-section', img: '/images/banner-home-02-women.jpg', alt: 'Summer Dream - thời trang nữ', label: 'Xem thời trang nữ', kicker: 'Summer', title: 'DREAM', desc: 'Bộ sưu tập mới, nhẹ nhàng và dễ phối cho mỗi ngày.', cta: 'MUA NGAY' },
    { key: 'sale', href: products[0] ? `/?product=${products[0].id}` : '#products-section', img: '/images/banner-home-01-sale.jpg', alt: 'Sale off 70%', label: 'Chương trình giảm giá 70%' },
    { key: 'news', href: news[0] ? `/?news=${news[0].id}` : '#news-section', img: '/images/banner-home-03-style.jpg', alt: 'Cảm hứng phong cách', label: 'Đọc tin tức', kicker: 'Style', title: 'CẢM HỨNG PHONG CÁCH', small: true, desc: 'Khám phá cách phối đồ và những xu hướng mới.', cta: 'ĐỌC TIN TỨC' },
  ];
  const slides: Slide[] = banners === null ? [] : banners.length
    ? banners.map(b => ({ key: String(b.id), href: b.href || '#products-section', img: imagePath(b.image, imageFallbacks[0]), alt: b.title, label: b.title, kicker: 'SUMMER DREAM', title: b.title, small: true, desc: b.subtitle || undefined, cta: 'KHÁM PHÁ NGAY' }))
    : defaults;

  const n = slides.length;
  const active = n ? index % n : 0;
  const go = (i: number) => setIndex((i + n) % n);

  useEffect(() => {
    if (paused || n < 2) return;
    const t = window.setInterval(() => setIndex(i => (i + 1) % n), 6000);
    return () => window.clearInterval(t);
  }, [paused, n, index]);

  return (
    <section className="hero-carousel" aria-label="Banner thời trang nổi bật"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {slides.map((s, i) => (
        <Link key={s.key} href={s.href} aria-label={s.label} className={`hero-slide ${i === active ? 'is-active' : ''}`}>
          <img src={s.img} alt={s.alt} />
          {s.title && (
            <span className="hero-slide-copy">
              <span className="hero-slide-kicker">{s.kicker}</span>
              <span className={`hero-slide-title ${s.small ? 'sm' : ''}`}>{s.title}</span>
              {s.desc && <span className="hero-slide-desc">{s.desc}</span>}
              <span className="hero-slide-cta">{s.cta}</span>
            </span>
          )}
        </Link>
      ))}
      {n > 0 && <>
        <button className="hero-arrow hero-prev" type="button" aria-label="Banner trước" onClick={() => go(active - 1)}>‹</button>
        <button className="hero-arrow hero-next" type="button" aria-label="Banner tiếp theo" onClick={() => go(active + 1)}>›</button>
        <div className="hero-dots" aria-label="Chọn banner">
          {slides.map((s, i) => (
            <button key={s.key} type="button" aria-label={s.label} aria-pressed={i === active}
              className={`hero-dot ${i === active ? 'is-active' : ''}`} onClick={() => go(i)} />
          ))}
        </div>
      </>}
    </section>
  );
}
