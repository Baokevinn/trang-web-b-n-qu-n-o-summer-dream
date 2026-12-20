import { useState } from 'react';
import { api, errMsg } from '../api';
import type { Item } from '../types';
import { money } from '../utils';
import { Dialog } from './Dialog';

type Props = { open: boolean; onClose: () => void; cart: Item[]; total: number; token: string; onRemove: (i: number) => void; onOrdered: () => void };

export function CartDialog({ open, onClose, cart, total, token, onRemove, onOrdered }: Props) {
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [payment, setPayment] = useState('cod');
  const [msg, setMsg] = useState('');

  const order = async () => {
    try {
      const r = await api<{ id: number; total: number }>('/api/orders', { body: { phone, address, payment, items: cart }, token });
      onOrdered();
      setMsg(`Đã đặt đơn #${r.id}, tổng ${money(r.total)}`);
    } catch (e) { setMsg(errMsg(e, 'Không thể đặt hàng')); }
  };

  return (
    <Dialog open={open} onClose={onClose} className="w-[min(94vw,480px)] p-5">
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold">Giỏ hàng</h2>
        <div>
          {cart.length ? cart.map((i, n) => (
            <div key={`${i.id}-${i.size}`} className="flex justify-between gap-2 border-b border-stone-700 py-2">
              <span>{i.name} ({i.size}) × {i.qty}</span>
              <button className="underline" onClick={() => onRemove(n)}>Xóa</button>
            </div>
          )) : <p>Giỏ hàng trống.</p>}
        </div>
        <b>Tổng: <span>{money(total)}</span></b>
        <input placeholder="Số điện thoại" value={phone} onChange={e => setPhone(e.target.value)} />
        <input placeholder="Địa chỉ giao hàng" value={address} onChange={e => setAddress(e.target.value)} />
        <select aria-label="Thanh toán" value={payment} onChange={e => setPayment(e.target.value)}>
          <option value="cod">Tiền mặt khi nhận hàng</option>
          <option value="bank">Chuyển khoản</option>
          <option value="wallet">Ví điện tử</option>
        </select>
        <button id="order" className="bg-red-900 p-3 font-bold" onClick={order}>Đặt hàng</button>
        <p role="status">{msg}</p>
        <form method="dialog"><button className="underline">Đóng</button></form>
      </div>
    </Dialog>
  );
}
