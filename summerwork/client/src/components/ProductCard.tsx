import { useState } from 'react';
import type { Product } from '../types';
import { imageFallbacks, money, productImage } from '../utils';
import { Link } from './Link';
import { SafeImg } from './SafeImg';

type Props = { p: Product; compact?: boolean; onAdd?: (p: Product, size: string, qty: number) => void };

export function ProductCard({ p, compact, onAdd }: Props) {
  const [size, setSize] = useState('M');
  const url = `/?product=${encodeURIComponent(p.id)}`;
  return (
    <article className="product-card flex flex-col gap-1">
      <Link className="product-link" href={url}>
        <div className="product-photo"><SafeImg src={productImage(p)} fallback={imageFallbacks[0]} alt={p.name} loading="lazy" /></div>
        <h3>{p.name}</h3>
      </Link>
      <p className="product-price">{money(Number(p.price))}</p>
      {!compact && <>
        <select aria-label="Chọn size" value={size} onChange={e => setSize(e.target.value)}>
          {['S', 'M', 'L', 'XL'].map(s => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => onAdd?.(p, size, 1)}>Thêm vào giỏ</button>
      </>}
      <Link className="product-detail-link" href={url}>Xem chi tiết sản phẩm →</Link>
    </article>
  );
}
