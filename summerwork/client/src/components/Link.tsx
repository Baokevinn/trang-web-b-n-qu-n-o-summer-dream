import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { navigate, scrollToHash } from '../hooks/useRoute';

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

// Thẻ <a> chuyển trang không reload cho link nội bộ (cùng "/"), link khác chạy bình thường (vd /admin.html)
export function Link({ href, onClick, ...rest }: Props) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === '_blank') return;
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname) return;
    e.preventDefault();
    if (href.startsWith('#')) { history.pushState(null, '', url.hash); scrollToHash(url.hash); }
    else navigate(href);
  };
  return <a href={href} onClick={handle} {...rest} />;
}
