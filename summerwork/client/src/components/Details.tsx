import { useState } from 'react';
import type { News, Product } from '../types';
import { imageFallbacks, money, productImage } from '../utils';
import { Link } from './Link';
import { SafeImg } from './SafeImg';

export function ProductDetail({ p, onAdd }: { p: Product | undefined; onAdd: (p: Product, size: string, qty: number) => void }) {
  const [size, setSize] = useState('M');
  const [qty, setQty] = useState('1');
  if (!p) return <><p className="detail-empty">Không tìm thấy sản phẩm.</p><Link className="detail-back" href="/">← Quay lại cửa hàng</Link></>;
  const description = p.description || `Thiết kế ${p.name} mang phong cách dễ mặc, dễ phối và phù hợp cho nhiều dịp. Chọn kích cỡ phù hợp trước khi thêm vào giỏ hàng.`;
  const sizeId = `detail-size-${p.id}`;
  return (
    <>
      <div className="detail-breadcrumb"><Link href="/">Trang chủ</Link> / <Link href="/#products-section">Sản phẩm</Link> / {p.name}</div>
      <div className="detail-layout">
        <div className="detail-photo"><SafeImg src={productImage(p)} fallback={imageFallbacks[0]} alt={p.name} /></div>
        <div className="detail-info">
          <p className="detail-kicker">SUMMER DREAM · FASHION</p>
          <h1>{p.name}</h1>
          <p className="detail-code">Mã sản phẩm: SD-{p.id}</p>
          <p className="detail-price">{money(Number(p.price))}</p>
          <p className="detail-description">{description}</p>
          <label className="detail-label" htmlFor={sizeId}>KÍCH CỠ</label>
          <select id={sizeId} className="detail-size" value={size} onChange={e => setSize(e.target.value)}>
            {['S', 'M', 'L', 'XL'].map(s => <option key={s}>{s}</option>)}
          </select>
          <label className="detail-label" htmlFor="detailQty">SỐ LƯỢNG</label>
          <input id="detailQty" className="detail-qty" type="number" min={1} max={99} value={qty} onChange={e => setQty(e.target.value)} />
          <button className="detail-add" onClick={() => onAdd(p, size, Math.max(1, Math.min(99, Number(qty) || 1)))}>THÊM VÀO GIỎ HÀNG</button>
          <p className="detail-support">Hỗ trợ đổi trả · Giao hàng toàn quốc</p>
          <Link className="detail-back" href="/">← Tiếp tục mua sắm</Link>
        </div>
      </div>
    </>
  );
}

export function NewsDetail({ item }: { item: News | undefined }) {
  if (!item) return <><p className="detail-empty">Không tìm thấy bài viết.</p><Link className="detail-back" href="/?page=blog">← Quay lại Blog</Link></>;
  const lines = item.body.split(/\r?\n/);
  return (
    <>
      <div className="detail-breadcrumb"><Link href="/">Trang chủ</Link> / <Link href="/?page=blog">Blog</Link> / {item.title}</div>
      <article className="news-detail">
        <p className="detail-kicker">SUMMER DREAM · TIN TỨC</p>
        <h1>{item.title}</h1>
        {item.created_at && <p className="news-date">{new Date(item.created_at).toLocaleDateString('vi-VN')}</p>}
        <div className="news-body">
          {lines.map((line, i) => <span key={i}>{i > 0 && <><br /><br /></>}{line}</span>)}
        </div>
        <Link className="detail-back" href="/?page=blog">← Quay lại danh sách Blog</Link>
      </article>
    </>
  );
}
