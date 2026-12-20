import { useEffect, useState } from 'react';
import { api, ApiError, errMsg } from '../api';
import type { Order } from '../types';
import { money, statusLabel } from '../utils';
import { Dialog } from './Dialog';

type Props = { open: boolean; onClose: () => void; name: string; token: string; onLogout: () => void };

export function AccountDialog({ open, onClose, name, token, onLogout }: Props) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [msg, setMsg] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!open || !token) return;
    let off = false;
    setMsg(''); setOrders(null);
    api<Order[]>('/api/my-orders', { token })
      .then(d => { if (!off) setOrders(d); })
      .catch(e => {
        if (off) return;
        if (e instanceof ApiError && e.status === 401) onLogout();
        else setMsg(errMsg(e, 'Không tải được đơn hàng'));
      });
    return () => { off = true; };
  }, [open, token, tick]);

  const cancel = async (id: number) => {
    try {
      await api(`/api/my-orders/${id}/cancel`, { method: 'POST', token });
      setTick(t => t + 1);
    } catch (e) { setMsg(errMsg(e, 'Không thể hủy đơn')); }
  };

  return (
    <Dialog open={open} onClose={onClose} className="w-[min(94vw,520px)] p-5">
      <div className="flex flex-col gap-3">
        <p className="text-xs font-bold tracking-[.2em] text-stone-500">SUMMER DREAM · TÀI KHOẢN</p>
        <h2 className="text-2xl font-bold">Xin chào {name}</h2>
        <h3 className="font-bold">Đơn hàng của tôi</h3>
        <div className="flex flex-col gap-2 text-sm">
          {orders === null ? (!msg && <p className="muted">Đang tải...</p>)
            : orders.length ? orders.map(o => (
              <div className="border p-3" key={o.id}>
                <div className="flex justify-between"><b>Đơn #{o.id}</b><span>{statusLabel[o.status] ?? o.status}</span></div>
                <div className="muted">{o.items.map(i => `${i.name} (${i.size}) x${i.qty}`).join(', ')}</div>
                <div>Tổng: {money(o.total)}</div>
                {o.status === 'pending' && <button type="button" className="underline" onClick={() => cancel(o.id)}>Hủy đơn</button>}
              </div>
            )) : <p className="muted">Bạn chưa có đơn hàng nào.</p>}
        </div>
        <p role="status" className="text-sm text-red-700">{msg}</p>
        <button type="button" className="bg-red-900 p-3 font-bold text-white" onClick={onLogout}>Đăng xuất</button>
        <form method="dialog"><button className="text-sm underline">Đóng</button></form>
      </div>
    </Dialog>
  );
}
