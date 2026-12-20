import { useRef } from 'react';
import { Link } from './Link';

type Props = {
  q: string; onSearch: (v: string) => void;
  count: number; customerName: string; loggedIn: boolean;
  onOpenAuth: () => void; onOpenCart: () => void;
};

export function Header({ q, onSearch, count, customerName, loggedIn, onOpenAuth, onOpenCart }: Props) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <header className="site-header sticky top-0 z-20">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
        <Link href="/" className="brand text-xl">SUMMER <span>DREAM</span></Link>
        <nav className="nav-wrap flex flex-wrap items-center gap-1 md:ml-6">
          <Link className="nav-btn" href="/">Trang chủ</Link>
          <Link className="nav-btn" href="/#products-section">Sản phẩm</Link>
          <Link className="nav-btn" href="/?page=blog">Blog</Link>
          <Link className="nav-btn" href="/?page=store">Thông tin cửa hàng</Link>
        </nav>
        <label className="search-box" htmlFor="q">
          <span aria-hidden="true" className="text-stone-400">⌕</span>
          <input
            id="q" ref={input} type="search" autoComplete="off" aria-label="Tìm sản phẩm" placeholder="Tìm tên sản phẩm..."
            value={q} onChange={e => onSearch(e.target.value)}
            onKeyDown={e => { if (e.key === 'Escape') onSearch(''); }}
          />
          <button type="button" className="search-clear" aria-label="Xóa tìm kiếm" title="Xóa"
            onClick={() => { onSearch(''); input.current?.focus(); }}>×</button>
        </label>
        <div className="flex items-center gap-2">
          <button className="nav-btn" onClick={onOpenAuth}>{loggedIn && customerName ? `Xin chào ${customerName}` : 'Đăng nhập'}</button>
          <button className="cart-btn" onClick={onOpenCart}>Giỏ hàng ({count})</button>
        </div>
      </div>
    </header>
  );
}
