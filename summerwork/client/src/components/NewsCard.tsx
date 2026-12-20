import type { News } from '../types';
import { imageFallbacks, imagePath } from '../utils';
import { Link } from './Link';
import { SafeImg } from './SafeImg';

export function NewsCard({ item, index }: { item: News; index: number }) {
  const url = `/?news=${encodeURIComponent(item.id)}`;
  const fallback = imageFallbacks[(index + 8) % imageFallbacks.length];
  return (
    <article className="news-card">
      <Link className="news-photo-link" href={url}><SafeImg src={imagePath(item.image, fallback)} fallback={fallback} alt={item.title} loading="lazy" /></Link>
      <div className="news-card-content">
        <h3><Link href={url}>{item.title}</Link></h3>
        <p>{item.body}</p>
        <Link className="news-read" href={url}>Đọc bài viết →</Link>
      </div>
    </article>
  );
}

export function NewsGrid({ news, limit, className, error }: { news: News[] | null; limit?: number; className: string; error?: boolean }) {
  if (error) return <div className={className}><p className="col-span-full muted">Không tải được tin tức. Vui lòng thử lại sau.</p></div>;
  if (news === null) return <div className={className}><p className="col-span-full py-8 text-center muted">Đang tải...</p></div>;
  const list = limit ? news.slice(0, limit) : news;
  return (
    <div className={className}>
      {list.length ? list.map((n, i) => <NewsCard key={n.id} item={n} index={i} />) : <p className="col-span-full py-8 text-center muted">Chưa có tin tức.</p>}
    </div>
  );
}
