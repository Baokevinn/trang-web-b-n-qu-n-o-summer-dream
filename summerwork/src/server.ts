import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import mysql, { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'node:path';
import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const { DB_URL, JWT_SECRET, PORT = '3000' } = process.env;
if (!DB_URL || !JWT_SECRET) throw new Error('Thiếu DB_URL hoặc JWT_SECRET trong file .env');
const db = mysql.createPool(DB_URL);
const app = express();
app.use(express.json({ limit: '12mb' }));
// Phục vụ giao diện và ảnh từ public, không phụ thuộc thư mục đang chạy lệnh.
app.use(express.static(path.join(__dirname, '../public')));
// Ảnh banner và ảnh sản phẩm được lưu trong public/images và phục vụ trực tiếp từ backend.
app.use('/images', express.static(path.join(__dirname, '../public/images')));

const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const token = (id: number, name: string) => ({ name, token: jwt.sign({ id, role: 'customer' }, JWT_SECRET, { expiresIn: '7d' }) });

app.get('/api/products', async (req, res) => {
  const q = text(req.query.q, 100), gender = text(req.query.gender, 10);
  const [rows] = await db.execute('SELECT * FROM products WHERE name LIKE ? AND (? = "" OR gender = ?) ORDER BY id', [`%${q}%`, gender, gender]);
  res.json(rows);
});
app.get('/api/news', async (_req, res) => {
  const [rows] = await db.query('SELECT * FROM news ORDER BY id DESC');
  res.json(rows);
});
app.post('/api/register', async (req, res) => {
  const name = text(req.body?.name, 100), email = text(req.body?.email, 150), password = text(req.body?.password, 72);
  if (!name || !email.includes('@') || password.length < 6) return void res.status(400).json({ error: 'Nhập đủ tên, email và mật khẩu từ 6 ký tự' });
  try {
    const [r] = await db.execute<ResultSetHeader>('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)', [name, email, await bcrypt.hash(password, 10)]);
    res.json(token(r.insertId, name));
  } catch (e) {
    if ((e as { code?: string }).code !== 'ER_DUP_ENTRY') throw e;
    res.status(409).json({ error: 'Email đã được đăng ký' });
  }
});
app.post('/api/login', async (req, res) => {
  const email = text(req.body?.email, 150).toLowerCase();
  const password = text(req.body?.password, 72);
  // Admin được nhận diện trước, tuyệt đối không đăng nhập nhầm vào bảng khách hàng.
  const [admins] = await db.execute<RowDataPacket[]>('SELECT * FROM admins WHERE email=?', [email]);
  if (admins.length) {
    const admin = admins[0];
    if (!(await bcrypt.compare(password, admin.password_hash))) return void res.status(401).json({ error: 'Mật khẩu quản trị không chính xác' });
    return void res.json({ name: admin.name, admin: true, token: jwt.sign({ id: admin.id, role: 'admin' }, JWT_SECRET, { expiresIn: '8h' }) });
  }
  const [rows] = await db.execute<RowDataPacket[]>('SELECT * FROM users WHERE email=?', [email]);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password, u.password_hash))) return void res.status(401).json({ error: 'Sai email hoặc mật khẩu khách hàng' });
  res.json(token(u.id, u.name));
});
app.post('/api/orders', async (req, res) => {
  let userId: number;
  try { const payload = jwt.verify((req.headers.authorization ?? '').replace(/^Bearer\s+/i, ''), JWT_SECRET) as { id: number; role?: string }; if (payload.role !== 'customer') throw new Error('Không phải phiên khách hàng'); userId = payload.id; }
  catch { return void res.status(401).json({ error: 'Vui lòng đăng nhập để đặt hàng' }); }
  const phone = text(req.body?.phone, 20), address = text(req.body?.address, 255), payment = text(req.body?.payment, 20);
  const items: { id: number; size: string; qty: number }[] = Array.isArray(req.body?.items) ? req.body.items : [];
  const valid = items.length > 0 && items.every(i => Number.isInteger(i?.id) && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 99 && ['S','M','L','XL'].includes(i.size));
  if (!/^0\d{9}$/.test(phone) || !address || !['cod','bank','wallet'].includes(payment) || !valid) return void res.status(400).json({ error: 'Thông tin đơn hàng chưa hợp lệ' });
  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    const [o] = await c.execute<ResultSetHeader>('INSERT INTO orders(user_id,phone,address,payment) VALUES(?,?,?,?)', [userId, phone, address, payment]);
    let total = 0;
    for (const i of items) {
      const [p] = await c.execute<RowDataPacket[]>('SELECT price FROM products WHERE id=?', [i.id]);
      if (!p[0]) { await c.rollback(); return void res.status(400).json({ error: 'Sản phẩm không tồn tại' }); }
      total += p[0].price * i.qty;
      await c.execute('INSERT INTO order_items VALUES(?,?,?,?,?)', [o.insertId, i.id, i.size, i.qty, p[0].price]);
    }
    await c.execute('UPDATE orders SET total=? WHERE id=?', [total, o.insertId]);
    await c.commit();
    res.json({ id: o.insertId, total });
  } catch (e) { await c.rollback(); throw e; } finally { c.release(); }
});

type AdminPayload = { id: number; role: 'admin' };
async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const raw = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    const payload = jwt.verify(raw, JWT_SECRET!) as unknown as AdminPayload;
    if (payload.role !== 'admin') return void res.status(403).json({ error: 'Bạn không có quyền truy cập khu vực quản trị' });
    const [rows] = await db.execute<RowDataPacket[]>('SELECT id FROM admins WHERE id=?', [payload.id]);
    if (!rows.length) return void res.status(403).json({ error: 'Tài khoản quản trị không hợp lệ' });
    next();
  } catch { res.status(401).json({ error: 'Vui lòng đăng nhập bằng tài khoản quản trị' }); }
}
const adminOnly = requireAdmin;

app.get('/api/banners', async (_req, res) => {
  const [rows] = await db.query('SELECT id,title,subtitle,image,href,sort_order FROM banners ORDER BY sort_order,id');
  res.json(rows);
});
app.post('/api/admin/login', async (req, res) => {
  const email = text(req.body?.email, 150).toLowerCase();
  const password = text(req.body?.password, 72);
  const [rows] = await db.execute<RowDataPacket[]>('SELECT * FROM admins WHERE email=?', [email]);
  const admin = rows[0];
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) return void res.status(401).json({ error: 'Sai tài khoản hoặc mật khẩu quản trị' });
  res.json({ name: admin.name, token: jwt.sign({ id: admin.id, role: 'admin' }, JWT_SECRET, { expiresIn: '8h' }) });
});

app.get('/api/admin/customers', adminOnly, async (_req, res) => {
  // Tuyệt đối không trả password_hash hoặc mật khẩu khách hàng về trình duyệt.
  const [rows] = await db.query('SELECT id,name,email FROM users ORDER BY id DESC');
  res.json(rows);
});
app.get('/api/admin/products', adminOnly, async (_req, res) => {
  const [rows] = await db.query('SELECT * FROM products ORDER BY id DESC');
  res.json(rows);
});
app.post('/api/admin/products', adminOnly, async (req, res) => {
  const name = text(req.body?.name, 150), gender = text(req.body?.gender, 10);
  const price = Number(req.body?.price), image = text(req.body?.image, 255);
  if (!name || !['Nam','Nữ'].includes(gender) || !Number.isInteger(price) || price < 0) return void res.status(400).json({ error: 'Thông tin sản phẩm không hợp lệ' });
  const [r] = await db.execute<ResultSetHeader>('INSERT INTO products(name,gender,price,image) VALUES(?,?,?,?)', [name, gender, price, image || null]);
  res.json({ id: r.insertId, message: 'Đã thêm sản phẩm' });
});
app.put('/api/admin/products/:id', adminOnly, async (req, res) => {
  const name = text(req.body?.name, 150), gender = text(req.body?.gender, 10);
  const price = Number(req.body?.price), image = text(req.body?.image, 255);
  if (!name || !['Nam','Nữ'].includes(gender) || !Number.isInteger(price) || price < 0) return void res.status(400).json({ error: 'Thông tin sản phẩm không hợp lệ' });
  const [r] = await db.execute<ResultSetHeader>('UPDATE products SET name=?,gender=?,price=?,image=? WHERE id=?', [name, gender, price, image || null, Number(req.params.id)]);
  if (!r.affectedRows) return void res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
  res.json({ message: 'Đã cập nhật sản phẩm' });
});
app.delete('/api/admin/products/:id', adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  const [used] = await db.execute<RowDataPacket[]>('SELECT COUNT(*) AS total FROM order_items WHERE product_id=?', [id]);
  if (Number(used[0]?.total || 0) > 0) return void res.status(409).json({ error: 'Sản phẩm đã có trong đơn hàng nên không thể xóa để bảo toàn lịch sử' });
  const [r] = await db.execute<ResultSetHeader>('DELETE FROM products WHERE id=?', [id]);
  if (!r.affectedRows) return void res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
  res.json({ message: 'Đã xóa sản phẩm' });
});

app.post('/api/admin/upload', adminOnly, async (req, res) => {
  const data = text(req.body?.data, 11_000_000);
  const match = data.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return void res.status(400).json({ error: 'Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP' });
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > 8 * 1024 * 1024) return void res.status(400).json({ error: 'Ảnh tối đa 8MB' });
  const signatures: Record<string, boolean> = {
    jpg: buffer[0] === 0xff && buffer[1] === 0xd8,
    png: buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])),
    webp: buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
  };
  if (!signatures[ext]) return void res.status(400).json({ error: 'Nội dung ảnh không hợp lệ' });
  const folder = path.join(__dirname, '../public/images/uploads');
  await fs.mkdir(folder, { recursive: true });
  const filename = `${randomUUID()}.${ext}`;
  await fs.writeFile(path.join(folder, filename), buffer);
  res.json({ image: `/images/uploads/${filename}` });
});
app.get('/api/secondary-banner', async (_req, res) => {
  const [rows] = await db.execute<RowDataPacket[]>('SELECT setting_value FROM app_settings WHERE setting_key=?', ['secondary_banner_image']);
  res.json({ image: rows[0]?.setting_value || '/images/store-03.jpg' });
});
app.get('/api/admin/secondary-banner', adminOnly, async (_req, res) => {
  const [rows] = await db.execute<RowDataPacket[]>('SELECT setting_value FROM app_settings WHERE setting_key=?', ['secondary_banner_image']);
  res.json({ image: rows[0]?.setting_value || '/images/store-03.jpg' });
});
app.put('/api/admin/secondary-banner', adminOnly, async (req, res) => {
  const image = text(req.body?.image, 255);
  if (!image || !image.startsWith('/images/')) return void res.status(400).json({ error: 'Ảnh banner không hợp lệ. Hãy tải ảnh lên từ máy tính.' });
  await db.execute('INSERT INTO app_settings(setting_key,setting_value) VALUES(?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)', ['secondary_banner_image', image]);
  res.json({ image, message: 'Đã cập nhật banner phụ' });
});

app.get('/api/admin/banners', adminOnly, async (_req, res) => {
  const [rows] = await db.query('SELECT * FROM banners ORDER BY sort_order,id');
  res.json(rows);
});
app.post('/api/admin/banners', adminOnly, async (req, res) => {
  const title = text(req.body?.title, 150), subtitle = text(req.body?.subtitle, 255);
  const image = text(req.body?.image, 255), href = text(req.body?.href, 255) || '#products-section';
  const sort = Number(req.body?.sort_order || 0);
  if (!title || !image) return void res.status(400).json({ error: 'Vui lòng nhập tiêu đề và chọn ảnh banner' });
  const [r] = await db.execute<ResultSetHeader>('INSERT INTO banners(title,subtitle,image,href,sort_order) VALUES(?,?,?,?,?)', [title, subtitle, image, href, sort]);
  res.json({ id: r.insertId, message: 'Đã thêm banner' });
});
app.put('/api/admin/banners/:id', adminOnly, async (req, res) => {
  const title = text(req.body?.title, 150), subtitle = text(req.body?.subtitle, 255);
  const image = text(req.body?.image, 255), href = text(req.body?.href, 255) || '#products-section';
  const sort = Number(req.body?.sort_order || 0);
  if (!title || !image) return void res.status(400).json({ error: 'Vui lòng nhập tiêu đề và chọn ảnh banner' });
  const [r] = await db.execute<ResultSetHeader>('UPDATE banners SET title=?,subtitle=?,image=?,href=?,sort_order=? WHERE id=?', [title, subtitle, image, href, sort, Number(req.params.id)]);
  if (!r.affectedRows) return void res.status(404).json({ error: 'Không tìm thấy banner' });
  res.json({ message: 'Đã cập nhật banner' });
});
app.delete('/api/admin/banners/:id', adminOnly, async (req, res) => {
  const [r] = await db.execute<ResultSetHeader>('DELETE FROM banners WHERE id=?', [Number(req.params.id)]);
  if (!r.affectedRows) return void res.status(404).json({ error: 'Không tìm thấy banner' });
  res.json({ message: 'Đã xóa banner' });
});

// ===== Đơn hàng: khách theo dõi, admin duyệt và giao hàng =====
const ORDER_STATUSES = ['pending', 'approved', 'shipping', 'delivered', 'cancelled'] as const;
type OrderStatus = typeof ORDER_STATUSES[number];
// Luồng hợp lệ: chờ duyệt -> đã duyệt -> đang giao -> đã giao; hủy được khi chưa giao.
const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['approved', 'cancelled'],
  approved: ['shipping', 'cancelled'],
  shipping: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: []
};
async function loadOrders(where: string, params: unknown[]) {
  const [orders] = await db.execute<RowDataPacket[]>(
    `SELECT o.id,o.user_id,u.name AS customer_name,u.email AS customer_email,o.phone,o.address,o.payment,o.total,o.status,o.created_at,o.cancelled_at
     FROM orders o JOIN users u ON u.id=o.user_id ${where} ORDER BY o.id DESC LIMIT 200`, params as (string | number)[]);
  if (!orders.length) return [];
  const ids = orders.map(o => o.id as number);
  const [items] = await db.query<RowDataPacket[]>(
    `SELECT oi.order_id,oi.size,oi.qty,oi.price,p.name FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id IN (?)`, [ids]);
  return orders.map(o => ({ ...o, items: items.filter(i => i.order_id === o.id) }));
}
function customerId(req: Request): number {
  const payload = jwt.verify((req.headers.authorization ?? '').replace(/^Bearer\s+/i, ''), JWT_SECRET!) as unknown as { id: number; role?: string };
  if (payload.role !== 'customer') throw new Error('Không phải phiên khách hàng');
  return payload.id;
}
app.get('/api/my-orders', async (req, res) => {
  let uid: number;
  try { uid = customerId(req); } catch { return void res.status(401).json({ error: 'Vui lòng đăng nhập để xem đơn hàng' }); }
  res.json(await loadOrders('WHERE o.user_id=? AND (o.status <> \"cancelled\" OR o.cancelled_at IS NULL OR o.cancelled_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR))', [uid]));
});
app.post('/api/my-orders/:id/cancel', async (req, res) => {
  let uid: number;
  try { uid = customerId(req); } catch { return void res.status(401).json({ error: 'Vui lòng đăng nhập' }); }
  const [r] = await db.execute<ResultSetHeader>("UPDATE orders SET status='cancelled', cancelled_at=NOW() WHERE id=? AND user_id=? AND status='pending'", [Number(req.params.id), uid]);
  if (!r.affectedRows) return void res.status(409).json({ error: 'Chỉ hủy được đơn đang chờ duyệt' });
  res.json({ ok: true });
});
app.get('/api/admin/orders', adminOnly, async (req, res) => {
  const status = text(req.query.status, 20);
  if (status && !ORDER_STATUSES.includes(status as OrderStatus)) return void res.status(400).json({ error: 'Trạng thái không hợp lệ' });
  res.json(await (status ? loadOrders('WHERE o.status=?', [status]) : loadOrders('', [])));
});
app.put('/api/admin/orders/:id/status', adminOnly, async (req, res) => {
  const next = text(req.body?.status, 20) as OrderStatus;
  if (!ORDER_STATUSES.includes(next)) return void res.status(400).json({ error: 'Trạng thái không hợp lệ' });
  const id = Number(req.params.id);
  const [rows] = await db.execute<RowDataPacket[]>('SELECT status FROM orders WHERE id=?', [id]);
  if (!rows.length) return void res.status(404).json({ error: 'Không tìm thấy đơn hàng' });
  const current = rows[0].status as OrderStatus;
  if (!NEXT_STATUS[current]?.includes(next)) return void res.status(409).json({ error: 'Không thể chuyển đơn từ trạng thái hiện tại sang trạng thái này' });
  // Điều kiện status=current chặn hai admin bấm cùng lúc.
  const [r] = await db.execute<ResultSetHeader>("UPDATE orders SET status=?, cancelled_at=CASE WHEN ?=\'cancelled\' THEN NOW() ELSE cancelled_at END WHERE id=? AND status=?", [next, next, id, current]);
  if (!r.affectedRows) return void res.status(409).json({ error: 'Đơn hàng vừa được cập nhật, hãy tải lại danh sách' });
  res.json({ id, status: next });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Máy chủ gặp lỗi, thử lại sau' });
});

async function start() {
  await db.query(`CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE, password_hash VARCHAR(100) NOT NULL
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS banners (
    id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(150) NOT NULL,
    subtitle VARCHAR(255) DEFAULT '', image VARCHAR(255) NOT NULL,
    href VARCHAR(255) DEFAULT '#products-section', sort_order INT NOT NULL DEFAULT 0
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS app_settings (setting_key VARCHAR(100) PRIMARY KEY, setting_value VARCHAR(255) NOT NULL)`);
  await db.execute('INSERT IGNORE INTO app_settings(setting_key,setting_value) VALUES(?,?)', ['secondary_banner_image', '/images/store-03.jpg']);
  // Thêm cột trạng thái đơn hàng cho CSDL cũ (đơn cũ coi như đã giao xong để không lẫn vào hàng chờ duyệt).
  const [cancelledAtCol] = await db.query<RowDataPacket[]>("SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='orders' AND COLUMN_NAME='cancelled_at'");
  if (!cancelledAtCol.length) {
    await db.query('ALTER TABLE orders ADD COLUMN cancelled_at DATETIME NULL');
    // Các đơn đã hủy trước khi bổ sung cột được tính là vừa hủy để khách còn thấy trong 24 giờ đầu.
    await db.query("UPDATE orders SET cancelled_at=NOW() WHERE status='cancelled' AND cancelled_at IS NULL");
  }
  const [statusCol] = await db.query<RowDataPacket[]>("SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='orders' AND COLUMN_NAME='status'");
  if (!statusCol.length) {
    await db.query("ALTER TABLE orders ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'pending'");
    await db.query("UPDATE orders SET status='delivered'");
  }
  const [seedState] = await db.execute<RowDataPacket[]>('SELECT setting_value FROM app_settings WHERE setting_key=?', ['default_banners_seeded']);
  if (!seedState.length) {
    const defaults = [
      ['SUMMER DREAM', 'Bộ sưu tập mới, nhẹ nhàng và dễ phối cho mỗi ngày.', '/images/banner-home-02-women.jpg', '/?gender=Nữ#products-section', 1],
      ['SALE OFF 70%', 'Ưu đãi đặc biệt dành cho bộ sưu tập mùa này.', '/images/banner-home-01-sale.jpg', '#products-section', 2],
      ['CẢM HỨNG PHONG CÁCH', 'Khám phá cách phối đồ và những xu hướng mới.', '/images/banner-home-03-style.jpg', '/?page=news', 3]
    ];
    for (const b of defaults) await db.execute('INSERT INTO banners(title,subtitle,image,href,sort_order) VALUES(?,?,?,?,?)', b);
    await db.execute('INSERT INTO app_settings(setting_key,setting_value) VALUES(?,?)', ['default_banners_seeded', '1']);
  }
  // Tạo/cập nhật tài khoản quản trị riêng từ biến môi trường; không dùng tài khoản khách.
  const adminEmail = text(process.env.ADMIN_EMAIL, 150).toLowerCase();
  const adminPassword = text(process.env.ADMIN_PASSWORD, 72);
  if (adminEmail && adminPassword.length >= 8) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await db.execute('INSERT INTO admins(name,email,password_hash) VALUES(?,?,?) ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash)', ['Quản trị viên', adminEmail, hash]);
  } else {
    console.warn('Chưa cấu hình ADMIN_EMAIL/ADMIN_PASSWORD (tối thiểu 8 ký tự) trong .env');
  }
  app.listen(Number(PORT), () => console.log(`http://localhost:${PORT}`));
}
start().catch(err => { console.error('Không thể khởi động server:', err); process.exit(1); });

