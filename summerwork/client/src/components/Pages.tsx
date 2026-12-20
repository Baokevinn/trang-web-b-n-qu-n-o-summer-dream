import type { News } from '../types';
import { Link } from './Link';
import { NewsGrid } from './NewsCard';

export function NewsPage({ news, error }: { news: News[] | null; error: boolean }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-16 pt-10">
      <div className="detail-breadcrumb"><Link href="/">Trang chủ</Link> / Blog</div>
      <p className="detail-kicker">SUMMER DREAM · JOURNAL</p>
      <h1 className="section-title mb-3">Blog</h1>
      <p className="muted mb-8 text-center text-sm">Xu hướng, cách phối đồ và mẹo chọn quần áo từ Summer Dream.</p>
      <NewsGrid news={news} error={error} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" />
    </section>
  );
}

export function StorePage() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-16 pt-10">
      <div className="detail-breadcrumb"><Link href="/">Trang chủ</Link> / Thông tin cửa hàng</div>
      <div className="store-page-banner">
        <img src="/images/store-banner.jpg" alt="Không gian cửa hàng Summer Dream" />
        <div className="store-page-banner-copy">
          <span>SUMMER DREAM · STORE</span>
          <h1>KHÔNG GIAN CỬA HÀNG</h1>
          <p>Khám phá không gian mua sắm và những bộ sưu tập mới tại Summer Dream.</p>
        </div>
      </div>
      <p className="detail-kicker">SUMMER DREAM · STORE</p>
      <h1 className="section-title mb-8">Thông tin cửa hàng</h1>
      <div className="store-info-grid">
        <article className="store-info-card"><h2>Địa chỉ</h2><p>[Địa chỉ cửa hàng của bạn]</p></article>
        <article className="store-info-card"><h2>Liên hệ</h2><p>Điện thoại: [Số điện thoại]</p><p>Email: [Email cửa hàng]</p></article>
        <article className="store-info-card"><h2>Giờ mở cửa</h2><p>[Thứ Hai – Chủ Nhật: giờ mở cửa]</p></article>
      </div>
      <p className="muted mt-8 text-center text-sm">Summer Dream cảm ơn bạn đã ghé thăm!</p>
      <p className="mt-8 text-center"><Link className="split-btn" href="/">Quay lại trang chủ</Link></p>
    </section>
  );
}
