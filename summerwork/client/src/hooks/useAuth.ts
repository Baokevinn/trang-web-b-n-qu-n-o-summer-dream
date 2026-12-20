import { useCallback, useState } from 'react';

export function useAuth() {
  const [token, setToken] = useState(() => localStorage.getItem('token') ?? '');
  const [name, setName] = useState(() => localStorage.getItem('summerDreamCustomerName') ?? '');

  const login = useCallback((t: string, n: string) => {
    setToken(t); setName(n);
    localStorage.setItem('token', t);
    localStorage.setItem('summerDreamCustomerName', n);
  }, []);
  const logout = useCallback(() => {
    setToken(''); setName('');
    localStorage.removeItem('token');
    localStorage.removeItem('summerDreamCustomerName');
  }, []);

  return { token, name, loggedIn: Boolean(token), login, logout };
}
