import { Link } from './Link';

export function SplitSection() {
  return (
    <section className="split">
      <div className="split-copy">
        <h2>Thời trang nữ</h2>
        <p>Phom dáng thoải mái, màu sắc dễ phối cho đi làm lẫn đi chơi.</p>
        <Link className="split-btn" href="/?gender=Nữ#products-section">Xem ngay</Link>
      </div>
      <div className="split-photo"><img src="/images/store-03.jpg" alt="Thời trang nữ" loading="lazy" /></div>
    </section>
  );
}

const svgProps = { width: 30, height: 30, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
const services = [
  { t: 'Giao hàng', s: 'Toàn quốc', d: 'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z' },
  { t: 'Đổi trả', s: 'Trong [số ngày] ngày', d: 'M4 12a8 8 0 018-8 8 8 0 016.5 3.5M20 12a8 8 0 01-8 8 8 8 0 01-6.5-3.5M18 3v5h-5M6 21v-5h5' },
  { t: 'Thanh toán', s: 'COD, chuyển khoản', d: 'M3 6h18v12H3zM3 10h18' },
  { t: 'Hỗ trợ', s: '[Số điện thoại]', d: 'M4 13v-1a8 8 0 0116 0v1M4 13h3v5H4zM17 13h3v5h-3z' },
];

export function Services() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-12">
      <div className="services">
        {services.map(x => (
          <div className="service" key={x.t}>
            <svg {...svgProps}><path d={x.d} /></svg>
            <div><b>{x.t}</b><small>{x.s}</small></div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer px-4 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="footer-grid">
          <div><b className="tracking-widest text-lg">SUMMER DREAM</b><span className="muted text-sm">Thời trang dành cho phong cách của bạn</span><span className="muted text-sm">[Địa chỉ] · [Số điện thoại]</span></div>
          <div><h4>Địa chỉ</h4><Link href="/?page=store">Thông tin cửa hàng</Link><span>[Địa chỉ cửa hàng]</span><span>[Số điện thoại]</span></div>
          <div><h4>Hỗ trợ</h4><a href="#">Đổi trả</a><a href="#">Giao hàng</a><a href="#">Bảng size</a></div>
          <div><h4>Theo dõi</h4><a href="#">Facebook</a><a href="#">Instagram</a><a href="#">Zalo</a></div>
        </div>
        <p className="muted mt-8 text-xs">© 2026 Summer Dream. All rights reserved.</p>
      </div>
    </footer>
  );
}
