import { useEffect, useState } from 'react';
import { api, errMsg } from '../api';
import { Dialog } from './Dialog';

type Props = { open: boolean; onClose: () => void; onLoggedIn: (token: string, name: string) => void };

export function AuthDialog({ open, onClose, onLoggedIn }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const registering = mode === 'register';

  useEffect(() => { if (open) { setMode('login'); setMsg(''); } }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      const r = await api<{ token: string; name: string; admin?: boolean }>(`/api/${mode}`, { body: { name, email, password } });
      if (r.admin) {
        localStorage.removeItem('token');
        sessionStorage.setItem('summerDreamAdminToken', r.token);
        location.href = '/admin.html';
        return;
      }
      onLoggedIn(r.token, r.name);
      setPassword('');
      onClose();
    } catch (err) { setMsg(errMsg(err)); }
  };

  return (
    <Dialog open={open} onClose={onClose} className="w-[min(92vw,420px)] p-6">
      <div className="flex flex-col gap-3">
        <p className="text-xs font-bold tracking-[.2em] text-stone-500">SUMMER DREAM · KHÁCH HÀNG</p>
        <h2 className="text-2xl font-bold">{registering ? 'Tạo tài khoản khách hàng' : 'Đăng nhập khách hàng'}</h2>
        <p className="text-sm text-stone-600">
          {registering ? 'Tạo tài khoản để mua sắm và theo dõi đơn hàng tại Summer Dream.' : 'Đăng nhập để đặt hàng và theo dõi đơn hàng của bạn.'}
        </p>
        <form onSubmit={submit} className="flex flex-col gap-3">
          {registering && <input placeholder="Họ và tên" autoComplete="name" required value={name} onChange={e => setName(e.target.value)} />}
          <input type="email" placeholder="Email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" placeholder="Mật khẩu (ít nhất 6 ký tự)" autoComplete={registering ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} />
          <button type="submit" data-auth={mode} className="bg-red-900 p-3 font-bold text-white">
            {registering ? 'Đăng ký tài khoản' : 'Đăng nhập khách hàng'}
          </button>
        </form>
        <p className="text-center text-sm">
          <span>{registering ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}</span>{' '}
          <button type="button" className="font-bold text-red-900 underline" onClick={() => { setMode(registering ? 'login' : 'register'); setMsg(''); }}>
            {registering ? 'Đăng nhập ngay' : 'Đăng ký ngay'}
          </button>
        </p>
        <p className="border-t pt-3 text-center text-xs text-stone-500">Đăng nhập quản trị viên ở trang quản trị riêng.</p>
        <form method="dialog"><button className="text-sm underline">Đóng</button></form>
        <p role="alert" className="text-sm text-red-700">{msg}</p>
      </div>
    </Dialog>
  );
}
