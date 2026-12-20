export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

type Init = { method?: string; body?: object; token?: string };

export async function api<T = any>(url: string, init: Init = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (init.body) headers['Content-Type'] = 'application/json';
  if (init.token !== undefined) headers.Authorization = `Bearer ${init.token}`;
  const res = await fetch(url, {
    method: init.method ?? (init.body ? 'POST' : 'GET'),
    headers,
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError((data as any).error || 'Có lỗi xảy ra', res.status);
  return data as T;
}

export const errMsg = (e: unknown, fallback = 'Có lỗi xảy ra') => (e instanceof Error ? e.message : fallback);
