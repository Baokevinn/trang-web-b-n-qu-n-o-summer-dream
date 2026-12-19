type Product = { id: number; name: string; gender: string; price: number; image: string | null; description?: string | null };
type Banner = { id: number; title: string; subtitle: string; image: string; href: string; sort_order: number };
type News = { id: number; title: string; body: string; image?: string | null; created_at?: string | null };
type Item = { id: number; name: string; price: number; size: string; qty: number };

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const val = (id: string) => $<HTMLInputElement>(id).value;
const money = (n: number) => n.toLocaleString('vi-VN') + '₫';
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const imageFallbacks = [
  '/images/product-01.webp', '/images/product-02.webp', '/images/product-03.webp',
  '/images/product-04.webp', '/images/product-05.webp', '/images/product-06.webp',
  '/images/product-07.webp', '/images/product-08.webp', '/images/editorial-01.jpg',
  '/images/editorial-02.jpg', '/images/editorial-03.jpg', '/images/editorial-04.jpg',
  '/images/editorial-05.jpg', '/images/editorial-06.jpg', '/images/editorial-07.jpg'
];
const legacyImageMap: Record<string, string> = {
  'tải xuống.webp': '/images/product-01.webp', 'tải xuống 1.webp': '/images/product-02.webp',
  'tải xuống 2.webp': '/images/product-03.webp', 'tải xuống 3.webp': '/images/product-04.webp',
  'tải xuống 4.webp': '/images/product-05.webp', 'tải xuống 5.webp': '/images/product-06.webp',
  'tải xuống 6.webp': '/images/product-07.webp', 'tải xuống 7.webp': '/images/product-08.webp',
  'anh nu.webp': '/images/editorial-01.jpg', 'images.jpe': '/images/editorial-02.jpg',
  'images 2.jpe': '/images/editorial-03.jpg', 'images 3.jpe': '/images/editorial-04.jpg',
  'images 4.jpe': '/images/editorial-05.jpg', 'images 5.jpe': '/images/editorial-06.jpg',
  'images 6.jpe': '/images/editorial-07.jpg'
};
let cart: Item[] = JSON.parse(localStorage.getItem('cart') ?? '[]');
let token = localStorage.getItem('token') ?? '';
const savedCustomerName = localStorage.getItem('summerDreamCustomerName') ?? '';
if (token && savedCustomerName) $('openAuth').textContent = `Xin chào ${savedCustomerName}`;
const statusLabel: Record<string, string> = { pending: 'Chờ duyệt', approved: 'Đã duyệt', shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã hủy' };
const escHtml = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
function logout() {
  token = '';
  localStorage.removeItem('token');
  localStorage.removeItem('summerDreamCustomerName');
  $('openAuth').textContent = 'Đăng nhập';
  $<HTMLDialogElement>('account').close();
  $('msg').textContent = 'Bạn đã đăng xuất.';
}
async function loadMyOrders() {
  const box = $('myOrders'); $('accountMsg').textContent = '';
  box.innerHTML = '<p class="muted">Đang tải...</p>';
  const res = await fetch('/api/my-orders', { headers: { Authorization: `Bearer ${token}` } });
  const data = await res.json();
  if (res.status === 401) { logout(); return; }
  if (!res.ok) throw new Error(data.error || 'Không tải được đơn hàng');
  box.innerHTML = (data as any[]).map(o => `<div class="border p-3"><div class="flex justify-between"><b>Đơn #${o.id}</b><span>${statusLabel[o.status] ?? escHtml(o.status)}</span></div>
    <div class="muted">${(o.items as any[]).map(i => `${escHtml(i.name)} (${escHtml(i.size)}) x${i.qty}`).join(', ')}</div>
    <div>Tổng: ${money(o.total)}</div>${o.status === 'pending' ? `<button type="button" class="underline" data-cancel-order="${o.id}">Hủy đơn</button>` : ''}</div>`).join('') || '<p class="muted">Bạn chưa có đơn hàng nào.</p>';
}
let products: Product[] = [];
let newsItems: News[] = [];
let gender = new URLSearchParams(location.search).get('gender') || '';
let searchOverride = '';
let heroSlideIndex = 0;
let heroTimer: number | undefined;

function setHeroSlide(nextIndex: number) {
  const slides = Array.from(document.querySelectorAll<HTMLElement>('.hero-slide'));
  const dots = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-hero-dot]'));
  if (!slides.length) return;
  heroSlideIndex = (nextIndex + slides.length) % slides.length;
  slides.forEach((slide, index) => slide.classList.toggle('is-active', index === heroSlideIndex));
  dots.forEach((dot, index) => {
    dot.classList.toggle('is-active', index === heroSlideIndex);
    dot.setAttribute('aria-pressed', String(index === heroSlideIndex));
  });
}
function startHeroAutoplay() {
  if (heroTimer !== undefined) window.clearInterval(heroTimer);
  heroTimer = window.setInterval(() => setHeroSlide(heroSlideIndex + 1), 6000);
}
async function initHeroCarousel() {
  try {
    const banners = await api<Banner[]>('/api/banners');
    if (banners.length) {
      const carousel = document.querySelector<HTMLElement>('.hero-carousel');
      if (carousel) {
        const slides = banners.map((b, i) => `<a class="hero-slide ${i === 0 ? 'is-active' : ''}" data-hero-link="${i === 0 ? 'women' : i === 1 ? 'sale' : 'news'}" href="${esc(b.href || '#products-section')}" aria-label="${esc(b.title)}"><img src="${esc(imagePath(b.image, imageFallbacks[0]))}" alt="${esc(b.title)}"><span class="hero-slide-copy"><span class="hero-slide-kicker">SUMMER DREAM</span><span class="hero-slide-title sm">${esc(b.title)}</span>${b.subtitle ? `<span class="hero-slide-desc">${esc(b.subtitle)}</span>` : ''}<span class="hero-slide-cta">KHÁM PHÁ NGAY</span></span></a>`).join('');
        const dots = banners.map((b, i) => `<button class="hero-dot ${i === 0 ? 'is-active' : ''}" type="button" data-hero-dot="${i}" aria-label="${esc(b.title)}"></button>`).join('');
        carousel.innerHTML = `${slides}<button class="hero-arrow hero-prev" id="heroPrev" type="button" aria-label="Banner trước">‹</button><button class="hero-arrow hero-next" id="heroNext" type="button" aria-label="Banner tiếp theo">›</button><div class="hero-dots" aria-label="Chọn banner">${dots}</div>`;
      }
    }
  } catch (error) { console.warn('Không tải được banner động:', error); }
  $('heroPrev')?.addEventListener('click', () => { setHeroSlide(heroSlideIndex - 1); startHeroAutoplay(); });
  $('heroNext')?.addEventListener('click', () => { setHeroSlide(heroSlideIndex + 1); startHeroAutoplay(); });
  document.querySelectorAll<HTMLButtonElement>('[data-hero-dot]').forEach(dot => {
    dot.addEventListener('click', () => { setHeroSlide(Number(dot.dataset.heroDot) || 0); startHeroAutoplay(); });
  });
  const carousel = document.querySelector<HTMLElement>('.hero-carousel');
  carousel?.addEventListener('mouseenter', () => { if (heroTimer !== undefined) window.clearInterval(heroTimer); });
  carousel?.addEventListener('mouseleave', startHeroAutoplay);
  setHeroSlide(0);
  startHeroAutoplay();
}
function updateHeroLinks() {
  const saleLink = document.querySelector<HTMLAnchorElement>('[data-hero-link="sale"]');
  const womenLink = document.querySelector<HTMLAnchorElement>('[data-hero-link="women"]');
  const newsLink = document.querySelector<HTMLAnchorElement>('[data-hero-link="news"]');
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (saleLink) saleLink.href = products[0] ? `/?product=${encodeURIComponent(products[0].id)}` : '#products-section';
  const womenProduct = products.find(p => ['nu', 'female', 'women'].includes(normalize(p.gender || '')));
  if (womenLink) womenLink.href = womenProduct ? `/?product=${encodeURIComponent(womenProduct.id)}` : '/?gender=Nữ#products-section';
  if (newsLink) newsLink.href = newsItems[0] ? `/?news=${encodeURIComponent(newsItems[0].id)}` : '#news-section';
}

async function api<T = any>(url: string, body?: object): Promise<T> {
  const res = await fetch(url, body && { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Có lỗi xảy ra');
  return data as T;
}
function imagePath(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  const original = String(value).trim();
  if (/^(https?:|data:)/i.test(original)) return original;
  let path = original.replace(/^public\//i, '').replace(/^\/+/, '');
  try { path = decodeURIComponent(path); } catch { /* Giữ nguyên đường dẫn nếu URL encoding không hợp lệ. */ }
  const base = path.split('/').pop() || path;
  const mapped = legacyImageMap[base.toLocaleLowerCase('vi')] || legacyImageMap[base.toLowerCase()];
  if (mapped) return mapped;
  if (path.startsWith('images/')) return '/' + path;
  return fallback;
}
function productImage(p: Product): string {
  return imagePath(p.image, imageFallbacks[(Math.max(1, Number(p.id) || 1) - 1) % imageFallbacks.length]);
}
function imageError(fallback: string): string {
  return `this.onerror=null;this.src='${fallback}'`;
}
function renderNewsCards() {
  $('news').innerHTML = newsItems.map((item, index) => {
    const url = `/?news=${encodeURIComponent(item.id)}`;
    const photo = imagePath(item.image, imageFallbacks[(index + 8) % imageFallbacks.length]);
    return `<article class="news-card"><a class="news-photo-link" href="${url}"><img src="${esc(photo)}" alt="${esc(item.title)}" loading="lazy" onerror="${imageError(imageFallbacks[(index + 8) % imageFallbacks.length])}"></a><div class="news-card-content"><h3><a href="${url}">${esc(item.title)}</a></h3><p>${esc(item.body)}</p><a class="news-read" href="${url}">Đọc bài viết →</a></div></article>`;
  }).join('') || '<p class="col-span-full py-8 text-center muted">Chưa có tin tức.</p>';
  const allNews = document.getElementById('newsAll');
  if (allNews) allNews.innerHTML = $('news').innerHTML;
  Array.from($('news').children).slice(3).forEach(c => c.remove());
  updateHeroLinks();
  renderPageDetail();
}
function renderPageDetail() {
  const params = new URLSearchParams(location.search);
  const productId = params.get('product');
  const newsId = params.get('news');
  const box = $('detailPage');
  const homeSections = Array.from(document.querySelectorAll<HTMLElement>('#top > section:not(#detailPage):not(#newsPage):not(#storePage)'));
  const newsPage = document.getElementById('newsPage');
  const storePage = document.getElementById('storePage');
  const page = params.get('page');
  const onNewsPage = (page === 'news' || page === 'blog');
  const onStorePage = page === 'store';
  if (!productId && !newsId) {
    box.hidden = true;
    if (newsPage) newsPage.hidden = !onNewsPage;
    if (storePage) storePage.hidden = !onStorePage;
    homeSections.forEach(section => section.hidden = onNewsPage || onStorePage);
    document.title = onNewsPage ? 'Blog | Summer Dream' : onStorePage ? 'Thông tin cửa hàng | Summer Dream' : 'Summer Dream | Fashion Store';
    if (onNewsPage || onStorePage) window.scrollTo(0, 0);
    return;
  }
  if (newsPage) newsPage.hidden = true;
  if (storePage) storePage.hidden = true;
  homeSections.forEach(section => section.hidden = true);
  box.hidden = false;
  if (newsId) {
    const item = newsItems.find(x => String(x.id) === newsId);
    if (!item) {
      box.innerHTML = '<p class="detail-empty">Không tìm thấy bài viết.</p><a class="detail-back" href="/?page=blog">← Quay lại Blog</a>';
      return;
    }
    document.title = `${item.title} | Summer Dream`;
    box.innerHTML = `<div class="detail-breadcrumb"><a href="/">Trang chủ</a> / <a href="/?page=blog">Blog</a> / ${esc(item.title)}</div><article class="news-detail"><p class="detail-kicker">SUMMER DREAM · TIN TỨC</p><h1>${esc(item.title)}</h1>${item.created_at ? `<p class="news-date">${esc(new Date(item.created_at).toLocaleDateString('vi-VN'))}</p>` : ''}<div class="news-body">${esc(item.body).replace(/\r?\n/g, '<br><br>')}</div><a class="detail-back" href="/?page=blog">← Quay lại danh sách Blog</a></article>`;
    return;
  }
  const p = products.find(x => String(x.id) === productId);
  if (!p) {
    box.innerHTML = '<p class="detail-empty">Không tìm thấy sản phẩm.</p><a class="detail-back" href="/">← Quay lại cửa hàng</a>';
    return;
  }
  document.title = `${p.name} | Summer Dream`;
  const sizeId = `detail-size-${p.id}`;
  const photo = productImage(p);
  const description = p.description || `Thiết kế ${p.name} mang phong cách dễ mặc, dễ phối và phù hợp cho nhiều dịp. Chọn kích cỡ phù hợp trước khi thêm vào giỏ hàng.`;
  box.innerHTML = `<div class="detail-breadcrumb"><a href="/">Trang chủ</a> / <a href="/#products-section">Sản phẩm</a> / ${esc(p.name)}</div><div class="detail-layout"><div class="detail-photo"><img src="${esc(photo)}" alt="${esc(p.name)}" onerror="${imageError(imageFallbacks[0])}"></div><div class="detail-info"><p class="detail-kicker">SUMMER DREAM · FASHION</p><h1>${esc(p.name)}</h1><p class="detail-code">Mã sản phẩm: SD-${esc(p.id)}</p><p class="detail-price">${money(Number(p.price))}</p><p class="detail-description">${esc(description)}</p><label class="detail-label" for="${sizeId}">KÍCH CỠ</label><select id="${sizeId}" class="detail-size"><option>S</option><option selected>M</option><option>L</option><option>XL</option></select><label class="detail-label" for="detailQty">SỐ LƯỢNG</label><input id="detailQty" class="detail-qty" type="number" min="1" max="99" value="1"><button class="detail-add" data-add="${p.id}" data-detail-size="${sizeId}">THÊM VÀO GIỎ HÀNG</button><p class="detail-support">Hỗ trợ đổi trả · Giao hàng toàn quốc</p><a class="detail-back" href="/">← Tiếp tục mua sắm</a></div></div>`;
}
async function loadProducts() {
  const q = searchOverride || val('q');
  products = await api<Product[]>(`/api/products?q=${encodeURIComponent(q)}&gender=${encodeURIComponent(gender)}`);
  $('products').innerHTML = products.map(p => {
    const src = productImage(p);
    const url = `/?product=${encodeURIComponent(p.id)}`;
    return `<article class="product-card flex flex-col gap-1"><a class="product-link" href="${url}"><div class="product-photo"><img src="${esc(src)}" alt="${esc(p.name)}" loading="lazy" onerror="${imageError(imageFallbacks[0])}"></div><h3>${esc(p.name)}</h3></a><p class="product-price">${money(Number(p.price))}</p><select id="size${p.id}" aria-label="Chọn size"><option>S</option><option selected>M</option><option>L</option><option>XL</option></select><button data-add="${p.id}">Thêm vào giỏ</button><a class="product-detail-link" href="${url}">Xem chi tiết sản phẩm →</a></article>`;
  }).join('') || '<p class="col-span-full py-12 text-center muted">Không tìm thấy sản phẩm.</p>';
  renderTrendy();
  updateHeroLinks();
  renderPageDetail();
}
function renderTrendy() {
  const box = document.getElementById('trendy');
  if (!box) return;
  const cards = Array.from(document.querySelectorAll<HTMLElement>('#products .product-card')).reverse().slice(0, 4);
  box.innerHTML = cards.map(c => {
    const copy = c.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('select, button').forEach(x => x.remove());
    return copy.outerHTML;
  }).join('') || '<p class="col-span-full py-8 text-center muted">Chưa có sản phẩm.</p>';
}
function drawCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
  $('count').textContent = String(cart.reduce((s, i) => s + i.qty, 0));
  $('lines').innerHTML = cart.map((i, n) => `<div class="flex justify-between gap-2 border-b border-stone-700 py-2"><span>${esc(i.name)} (${esc(i.size)}) × ${i.qty}</span><button data-remove="${n}" class="underline">Xóa</button></div>`).join('') || '<p>Giỏ hàng trống.</p>';
  $('total').textContent = money(cart.reduce((s, i) => s + i.price * i.qty, 0));
}
let authMode: 'login' | 'register' = 'login';
function setAuthMode(mode: 'login' | 'register') {
  authMode = mode;
  const registering = mode === 'register';
  $('authTitle').textContent = registering ? 'Tạo tài khoản khách hàng' : 'Đăng nhập khách hàng';
  $('authDescription').textContent = registering
    ? 'Tạo tài khoản để mua sắm và theo dõi đơn hàng tại Summer Dream.'
    : 'Đăng nhập để đặt hàng và theo dõi đơn hàng của bạn.';
  $('name').hidden = !registering; ($('name') as HTMLInputElement).required = registering;
  ($('password') as HTMLInputElement).autocomplete = registering ? 'new-password' : 'current-password';
  $('customerLogin').hidden = registering; $('customerRegister').hidden = !registering;
  $('authSwitchText').textContent = registering ? 'Đã có tài khoản?' : 'Chưa có tài khoản?';
  $('switchAuth').textContent = registering ? 'Đăng nhập ngay' : 'Đăng ký ngay';
  $('authMsg').textContent = '';
}
async function auth(path: 'login' | 'register') {
  const r = await api<{ token: string; name: string; admin?: boolean }>(`/api/${path}`, { name: val('name'), email: val('email'), password: val('password') });
  if (r.admin) {
    localStorage.removeItem('token');
    sessionStorage.setItem('summerDreamAdminToken', r.token);
    location.href = '/admin.html';
    return;
  }
  token = r.token; localStorage.setItem('token', token);
  localStorage.setItem('summerDreamCustomerName', r.name);
  $('openAuth').textContent = `Xin chào ${r.name}`;
}
const run = (p: Promise<unknown>) => p.catch(e => { $('msg').textContent = e instanceof Error ? e.message : 'Có lỗi xảy ra'; });

document.addEventListener('click', e => {
  const target = e.target as HTMLElement;
  const t = target.closest('button');
  if (!t) return;
  const d = (t as HTMLButtonElement).dataset;
  if (d.add) {
    const p = products.find(x => x.id === Number(d.add));
    if (!p) return;
    const size = d.detailSize ? val(d.detailSize) : val(`size${p.id}`);
    const qty = d.detailSize ? Math.max(1, Math.min(99, Number(val('detailQty')) || 1)) : 1;
    const old = cart.find(i => i.id === p.id && i.size === size);
    if (old) old.qty += qty; else cart.push({ id: p.id, name: p.name, price: p.price, size, qty });
    drawCart();
    $('msg').textContent = 'Đã thêm sản phẩm vào giỏ hàng.';
  }
  if (d.remove !== undefined) { cart.splice(Number(d.remove), 1); drawCart(); }
  if (d.gender !== undefined) {
    gender = d.gender;
    document.querySelectorAll<HTMLElement>('[data-gender]').forEach(x => x.classList.toggle('active', x.dataset.gender === gender));
    searchOverride = ''; run(loadProducts());
  }
  if (d.search) { searchOverride = d.search; $<HTMLInputElement>('q').value = d.search; gender = ''; run(loadProducts()); $('products-section').scrollIntoView({ behavior: 'smooth' }); }
  if (t.id === 'openCart') $<HTMLDialogElement>('cart').showModal();
  if (t.id === 'openAuth') {
    if (token) { $('accountName').textContent = `Xin chào ${localStorage.getItem('summerDreamCustomerName') ?? ''}`; $<HTMLDialogElement>('account').showModal(); run(loadMyOrders()); }
    else { setAuthMode('login'); $<HTMLDialogElement>('auth').showModal(); }
  }
  if (t.id === 'logoutBtn') logout();
  if (d.cancelOrder) {
    fetch(`/api/my-orders/${d.cancelOrder}/cancel`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
      .then(async r => { if (!r.ok) throw new Error((await r.json()).error || 'Không thể hủy đơn'); return loadMyOrders(); })
      .catch(err => { $('accountMsg').textContent = err instanceof Error ? err.message : 'Không thể hủy đơn'; });
  }
  if (t.id === 'switchAuth') setAuthMode(authMode === 'login' ? 'register' : 'login');
  if (d.auth) {
    $('authMsg').textContent = '';
    auth(d.auth as 'login' | 'register').then(() => { $<HTMLDialogElement>('auth').close(); })
      .catch(err => { $('authMsg').textContent = err.message; });
  }
  if (t.id === 'order') api<{ id: number; total: number }>('/api/orders', { phone: val('phone'), address: val('address'), payment: val('payment'), items: cart })
    .then(r => { cart = []; drawCart(); $('orderMsg').textContent = `Đã đặt đơn #${r.id}, tổng ${money(r.total)}`; })
    .catch(err => { $('orderMsg').textContent = err instanceof Error ? err.message : 'Không thể đặt hàng'; });
});
$('q').addEventListener('input', () => { searchOverride = ''; run(loadProducts()); });
$('clearSearch').addEventListener('click', () => { $<HTMLInputElement>('q').value = ''; searchOverride = ''; run(loadProducts()); $('q').focus(); });
$('q').addEventListener('keydown', e => { if (e.key === 'Escape') { $<HTMLInputElement>('q').value = ''; searchOverride = ''; run(loadProducts()); } });
drawCart();
document.querySelectorAll<HTMLButtonElement>('[data-gender]').forEach(button => button.classList.toggle('active', button.dataset.gender === gender));
initHeroCarousel();
run(loadProducts());
run(api<News[]>('/api/news').then(n => { newsItems = n || []; renderNewsCards(); }).catch(e => { $('news').innerHTML = '<p class="muted">Không tải được tin tức. Vui lòng thử lại sau.</p>'; renderPageDetail(); }));
