export type Product = { id: number; name: string; gender: string; price: number; image: string | null; description?: string | null };
export type Banner = { id: number; title: string; subtitle: string; image: string; href: string; sort_order: number };
export type News = { id: number; title: string; body: string; image?: string | null; created_at?: string | null };
export type Item = { id: number; name: string; price: number; size: string; qty: number };
export type Order = { id: number; status: string; total: number; items: { name: string; size: string; qty: number }[] };
