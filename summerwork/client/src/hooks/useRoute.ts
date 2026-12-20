import { useSyncExternalStore } from 'react';

// Router rất nhỏ dựa trên query string, giữ nguyên URL cũ: /?product=1, /?news=2, /?page=blog, /?gender=Nữ
const NAV_EVENT = 'app:navigate';

export function scrollToHash(hash: string) {
  const id = hash ? decodeURIComponent(hash.slice(1)) : '';
  const el = id ? document.getElementById(id) : null;
  if (el) el.scrollIntoView({ behavior: 'smooth' });
  else window.scrollTo(0, 0);
}

export function navigate(to: string) {
  const url = new URL(to, location.href);
  const next = url.pathname + url.search + url.hash;
  if (next !== location.pathname + location.search + location.hash) history.pushState(null, '', next);
  window.dispatchEvent(new Event(NAV_EVENT));
  requestAnimationFrame(() => scrollToHash(url.hash));
}

const subscribe = (cb: () => void) => {
  window.addEventListener('popstate', cb);
  window.addEventListener(NAV_EVENT, cb);
  return () => { window.removeEventListener('popstate', cb); window.removeEventListener(NAV_EVENT, cb); };
};

export function useRoute() {
  const search = useSyncExternalStore(subscribe, () => location.search);
  const p = new URLSearchParams(search);
  return { product: p.get('product'), news: p.get('news'), page: p.get('page'), gender: p.get('gender') || '' };
}
