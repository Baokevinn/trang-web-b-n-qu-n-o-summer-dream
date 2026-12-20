import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

// Bọc <dialog> gốc của trình duyệt, điều khiển bằng prop `open`
export function Dialog({ open, onClose, className, children }: { open: boolean; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return <dialog ref={ref} className={className} onClose={onClose}>{children}</dialog>;
}
