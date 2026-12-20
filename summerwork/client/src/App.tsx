import { useEffect, useState } from 'react';
import { api, errMsg } from './api';
import { AccountDialog } from './components/AccountDialog';
import { AuthDialog } from './components/AuthDialog';
import { CartDialog } from './components/CartDialog';
import { Categories } from './components/Categories';
import { NewsDetail, ProductDetail } from './components/Details';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { Link } from './components/Link';
import { NewsGrid } from './components/NewsCard';
import { NewsPage, StorePage } from './components/Pages';
import { ProductCard } from './components/ProductCard';
import { Footer, Services, SplitSection } from './components/Sections';
import { useAuth } from './hooks/useAuth';
import { useCart } from './hooks/useCart';
import { scrollToHash, useRoute } from './hooks/useRoute';
import type { News, Product } from './types';

export default function App() {
  const route = useRoute();
  const auth = useAuth();
  const cart = useCart();

  const [q, setQ] = useState('');
  const [gender, setGender] = useState(route.gender);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [news, setNews] = useState<News[] | null>(null);
  const [newsError, setNewsError] = useState(false);
  const [msg, setMsg] = useState('');
  const [dialog, setDialog] = useState<'auth' | 'cart' | 'account' | null>(null);

  // URL /?gender=Nữ đổi -> lọc lại sản phẩm
  useEffect(() => setGender(route.gender), [route.gender]);

  useEffect(() => {
    let off = false;
    api<Product[]>(`/api/products?q=${encodeURIComponent(q)}&gender=${encodeURIComponent(gender)}`)
      .then(d => { if (!off) { setProducts(d); setProductsLoaded(true); } })
      .catch(e => { if (!off) setMsg(errMsg(e)); });
    return () => { off = true; };
  }, [q, gender]);

  useEffect(() => {
    api<News[]>('/api/news').then(n => setNews(n || [])).catch(() => { setNews([]); setNewsError(true); });
  }, []);

  // Mở trang với #products-section thì cuộn tới đó
  useEffect(() => { if (location.hash) setTimeout(() => scrollToHash(location.hash), 0); }, []);

  const addToCart = (p: Product, size: string, qty: number) => {
    cart.add({ id: p.id, name: p.name, price: p.price, size, qty });
    setMsg('Đã thêm sản phẩm vào giỏ hàng.');
  };
  const logout = () => { auth.logout(); setDialog(null); setMsg('Bạn đã đăng xuất.'); };
  const pickCategory = (search: string) => {
    setQ(search); setGender('');
    document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const newsItem = route.news ? news?.find(x => String(x.id) === route.news) : undefined;
  const product = route.product ? products.find(x => String(x.id) === route.product) : undefined;
  const onNewsPage = route.page === 'news' || route.page === 'blog';
  const onStorePage = route.page === 'store';

  useEffect(() => {
    document.title = route.news ? `${newsItem?.title ?? 'Bài viết'} | Summer Dream`
      : route.product ? `${product?.name ?? 'Sản phẩm'} | Summer Dream`
      : onNewsPage ? 'Blog | Summer Dream'
      : onStorePage ? 'Thông tin cửa hàng | Summer Dream'
      : 'Summer Dream | Fashion Store';
  }, [route.news, route.product, newsItem, product, onNewsPage, onStorePage]);

  let view;
  if (route.news) {
    view = <section className="detail-page">{news === null ? <p className="detail-empty">Đang tải...</p> : <NewsDetail item={newsItem} />}</section>;
  } else if (route.product) {
    view = <section className="detail-page">{!productsLoaded ? <p className="detail-empty">Đang tải...</p> : <ProductDetail key={route.product} p={product} onAdd={addToCart} />}</section>;
  } else if (onNewsPage) {
    view = <NewsPage news={news} error={newsError} />;
  } else if (onStorePage) {
    view = <StorePage />;
  } else {
    view = (
      <>
        <HeroCarousel products={products} news={news ?? []} />
        <Categories onPick={pickCategory} />
        <section id="products-section" className="mx-auto max-w-6xl px-4 pb-12 pt-8">
          <h2 className="section-title">Sản phẩm nổi bật</h2>
          <div className="tabs">
            {[['', 'Tất cả'], ['Nữ', 'Nữ'], ['Nam', 'Nam']].map(([g, label]) => (
              <button key={g} className={`tab nav-btn ${gender === g ? 'active' : ''}`} onClick={() => { setGender(g); }}>{label}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {products.map(p => <ProductCard key={p.id} p={p} onAdd={addToCart} />)}
            {productsLoaded && !products.length && <p className="col-span-full py-12 text-center muted">Không tìm thấy sản phẩm.</p>}
          </div>
        </section>
        <SplitSection />
        <section className="mx-auto max-w-6xl px-4 pb-12 pt-14">
          <h2 className="section-title mb-8">Đang thịnh hành</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {products.length ? [...products].reverse().slice(0, 4).map(p => <ProductCard key={p.id} p={p} compact />)
              : <p className="col-span-full py-8 text-center muted">Chưa có sản phẩm.</p>}
          </div>
        </section>
        <section id="news-section" className="mx-auto max-w-6xl px-4 pb-12">
          <h2 className="section-title mb-8">Blog</h2>
          <NewsGrid news={news} limit={3} error={newsError} className="grid gap-6 md:grid-cols-3" />
          <p className="mt-8 text-center"><Link className="split-btn" href="/?page=news">Xem tất cả tin tức</Link></p>
        </section>
        <Services />
      </>
    );
  }

  return (
    <>
      <Header
        q={q} onSearch={setQ} count={cart.count}
        customerName={auth.name} loggedIn={auth.loggedIn}
        onOpenAuth={() => setDialog(auth.loggedIn ? 'account' : 'auth')}
        onOpenCart={() => setDialog('cart')}
      />
      <p id="msg" role="status" className="mx-auto max-w-7xl px-4 text-sm text-red-700">{msg}</p>
      <main id="top">{view}</main>
      <Footer />
      <AuthDialog open={dialog === 'auth'} onClose={() => setDialog(d => (d === 'auth' ? null : d))} onLoggedIn={auth.login} />
      <CartDialog open={dialog === 'cart'} onClose={() => setDialog(d => (d === 'cart' ? null : d))}
        cart={cart.cart} total={cart.total} token={auth.token} onRemove={cart.remove} onOrdered={cart.clear} />
      <AccountDialog open={dialog === 'account'} onClose={() => setDialog(d => (d === 'account' ? null : d))}
        name={auth.name} token={auth.token} onLogout={logout} />
    </>
  );
}
