"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const promise_1 = __importDefault(require("mysql2/promise"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const node_path_1 = __importDefault(require("node:path"));
const promises_1 = __importDefault(require("node:fs/promises"));
const node_crypto_1 = require("node:crypto");
const { DB_URL, JWT_SECRET, PORT = '3000' } = process.env;
if (!DB_URL || !JWT_SECRET)
    throw new Error('Thiếu DB_URL hoặc JWT_SECRET trong file .env');
const db = promise_1.default.createPool(DB_URL);
const app = (0, express_1.default)();
app.use(express_1.default.json({ limit: '12mb' }));
// Phục vụ giao diện và ảnh từ public, không phụ thuộc thư mục đang chạy lệnh.
app.use(express_1.default.static(node_path_1.default.join(__dirname, '../public')));
// Ảnh banner và ảnh sản phẩm được lưu trong public/images và phục vụ trực tiếp từ backend.
app.use('/images', express_1.default.static(node_path_1.default.join(__dirname, '../public/images')));
const text = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const token = (id, name) => ({ name, token: jsonwebtoken_1.default.sign({ id, role: 'customer' }, JWT_SECRET, { expiresIn: '7d' }) });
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
    if (!name || !email.includes('@') || password.length < 6)
        return void res.status(400).json({ error: 'Nhập đủ tên, email và mật khẩu từ 6 ký tự' });
    try {
        const [r] = await db.execute('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)', [name, email, await bcryptjs_1.default.hash(password, 10)]);
        res.json(token(r.insertId, name));
    }
    catch (e) {
        if (e.code !== 'ER_DUP_ENTRY')
            throw e;
        res.status(409).json({ error: 'Email đã được đăng ký' });
    }
});
app.post('/api/login', async (req, res) => {
    const email = text(req.body?.email, 150).toLowerCase();
    const password = text(req.body?.password, 72);
    // Admin được nhận diện trước, tuyệt đối không đăng nhập nhầm vào bảng khách hàng.
    const [admins] = await db.execute('SELECT * FROM admins WHERE email=?', [email]);
    if (admins.length) {
        const admin = admins[0];
        if (!(await bcryptjs_1.default.compare(password, admin.password_hash)))
            return void res.status(401).json({ error: 'Mật khẩu quản trị không chính xác' });
        return void res.json({ name: admin.name, admin: true, token: jsonwebtoken_1.default.sign({ id: admin.id, role: 'admin' }, JWT_SECRET, { expiresIn: '8h' }) });
    }
    const [rows] = await db.execute('SELECT * FROM users WHERE email=?', [email]);
    const u = rows[0];
    if (!u || !(await bcryptjs_1.default.compare(password, u.password_hash)))
        return void res.status(401).json({ error: 'Sai email hoặc mật khẩu khách hàng' });
    res.json(token(u.id, u.name));
});
app.post('/api/orders', async (req, res) => {
    let userId;
    try {
        const payload = jsonwebtoken_1.default.verify((req.headers.authorization ?? '').replace(/^Bearer\s+/i, ''), JWT_SECRET);
        if (payload.role !== 'customer')
            throw new Error('Không phải phiên khách hàng');
        userId = payload.id;
    }
    catch {
        return void res.status(401).json({ error: 'Vui lòng đăng nhập để đặt hàng' });
    }
    const phone = text(req.body?.phone, 20), address = text(req.body?.address, 255), payment = text(req.body?.payment, 20);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const valid = items.length > 0 && items.every(i => Number.isInteger(i?.id) && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 99 && ['S', 'M', 'L', 'XL'].includes(i.size));
    if (!/^0\d{9}$/.test(phone) || !address || !['cod', 'bank', 'wallet'].includes(payment) || !valid)
        return void res.status(400).json({ error: 'Thông tin đơn hàng chưa hợp lệ' });
    const c = await db.getConnection();
    try {
        await c.beginTransaction();
        const [o] = await c.execute('INSERT INTO orders(user_id,phone,address,payment) VALUES(?,?,?,?)', [userId, phone, address, payment]);
        let total = 0;
        for (const i of items) {
            const [p] = await c.execute('SELECT price FROM products WHERE id=?', [i.id]);
            if (!p[0]) {
                await c.rollback();
                return void res.status(400).json({ error: 'Sản phẩm không tồn tại' });
            }
            total += p[0].price * i.qty;
            await c.execute('INSERT INTO order_items VALUES(?,?,?,?,?)', [o.insertId, i.id, i.size, i.qty, p[0].price]);
        }
        await c.execute('UPDATE orders SET total=? WHERE id=?', [total, o.insertId]);
        await c.commit();
        res.json({ id: o.insertId, total });
    }
    catch (e) {
        await c.rollback();
        throw e;
    }
    finally {
        c.release();
    }
});
async function requireAdmin(req, res, next) {
    try {
        const raw = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
        const payload = jsonwebtoken_1.default.verify(raw, JWT_SECRET);
        if (payload.role !== 'admin')
            return void res.status(403).json({ error: 'Bạn không có quyền truy cập khu vực quản trị' });
        const [rows] = await db.execute('SELECT id FROM admins WHERE id=?', [payload.id]);
        if (!rows.length)
            return void res.status(403).json({ error: 'Tài khoản quản trị không hợp lệ' });
        next();
    }
    catch {
        res.status(401).json({ error: 'Vui lòng đăng nhập bằng tài khoản quản trị' });
    }
}
const adminOnly = requireAdmin;
app.get('/api/banners', async (_req, res) => {
    const [rows] = await db.query('SELECT id,title,subtitle,image,href,sort_order FROM banners ORDER BY sort_order,id');
    res.json(rows);
});
app.post('/api/admin/login', async (req, res) => {
    const email = text(req.body?.email, 150).toLowerCase();
    const password = text(req.body?.password, 72);
    const [rows] = await db.execute('SELECT * FROM admins WHERE email=?', [email]);
    const admin = rows[0];
    if (!admin || !(await bcryptjs_1.default.compare(password, admin.password_hash)))
        return void res.status(401).json({ error: 'Sai tài khoản hoặc mật khẩu quản trị' });
    res.json({ name: admin.name, token: jsonwebtoken_1.default.sign({ id: admin.id, role: 'admin' }, JWT_SECRET, { expiresIn: '8h' }) });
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
    if (!name || !['Nam', 'Nữ'].includes(gender) || !Number.isInteger(price) || price < 0)
        return void res.status(400).json({ error: 'Thông tin sản phẩm không hợp lệ' });
    const [r] = await db.execute('INSERT INTO products(name,gender,price,image) VALUES(?,?,?,?)', [name, gender, price, image || null]);
    res.json({ id: r.insertId, message: 'Đã thêm sản phẩm' });
});
app.put('/api/admin/products/:id', adminOnly, async (req, res) => {
    const name = text(req.body?.name, 150), gender = text(req.body?.gender, 10);
    const price = Number(req.body?.price), image = text(req.body?.image, 255);
    if (!name || !['Nam', 'Nữ'].includes(gender) || !Number.isInteger(price) || price < 0)
        return void res.status(400).json({ error: 'Thông tin sản phẩm không hợp lệ' });
    const [r] = await db.execute('UPDATE products SET name=?,gender=?,price=?,image=? WHERE id=?', [name, gender, price, image || null, Number(req.params.id)]);
    if (!r.affectedRows)
        return void res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
    res.json({ message: 'Đã cập nhật sản phẩm' });
});
app.delete('/api/admin/products/:id', adminOnly, async (req, res) => {
    const id = Number(req.params.id);
    const [used] = await db.execute('SELECT COUNT(*) AS total FROM order_items WHERE product_id=?', [id]);
    if (Number(used[0]?.total || 0) > 0)
        return void res.status(409).json({ error: 'Sản phẩm đã có trong đơn hàng nên không thể xóa để bảo toàn lịch sử' });
    const [r] = await db.execute('DELETE FROM products WHERE id=?', [id]);
    if (!r.affectedRows)
        return void res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
    res.json({ message: 'Đã xóa sản phẩm' });
});
app.post('/api/admin/upload', adminOnly, async (req, res) => {
    const data = text(req.body?.data, 11_000_000);
    const match = data.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match)
        return void res.status(400).json({ error: 'Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP' });
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (!buffer.length || buffer.length > 8 * 1024 * 1024)
        return void res.status(400).json({ error: 'Ảnh tối đa 8MB' });
    const signatures = {
        jpg: buffer[0] === 0xff && buffer[1] === 0xd8,
        png: buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
        webp: buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
    };
    if (!signatures[ext])
        return void res.status(400).json({ error: 'Nội dung ảnh không hợp lệ' });
    const folder = node_path_1.default.join(__dirname, '../public/images/uploads');
    await promises_1.default.mkdir(folder, { recursive: true });
    const filename = `${(0, node_crypto_1.randomUUID)()}.${ext}`;
    await promises_1.default.writeFile(node_path_1.default.join(folder, filename), buffer);
    res.json({ image: `/images/uploads/${filename}` });
});
app.get('/api/admin/banners', adminOnly, async (_req, res) => {
    const [rows] = await db.query('SELECT * FROM banners ORDER BY sort_order,id');
    res.json(rows);
});
app.post('/api/admin/banners', adminOnly, async (req, res) => {
    const title = text(req.body?.title, 150), subtitle = text(req.body?.subtitle, 255);
    const image = text(req.body?.image, 255), href = text(req.body?.href, 255) || '#products-section';
    const sort = Number(req.body?.sort_order || 0);
    if (!title || !image)
        return void res.status(400).json({ error: 'Vui lòng nhập tiêu đề và chọn ảnh banner' });
    const [r] = await db.execute('INSERT INTO banners(title,subtitle,image,href,sort_order) VALUES(?,?,?,?,?)', [title, subtitle, image, href, sort]);
    res.json({ id: r.insertId, message: 'Đã thêm banner' });
});
app.put('/api/admin/banners/:id', adminOnly, async (req, res) => {
    const title = text(req.body?.title, 150), subtitle = text(req.body?.subtitle, 255);
    const image = text(req.body?.image, 255), href = text(req.body?.href, 255) || '#products-section';
    const sort = Number(req.body?.sort_order || 0);
    if (!title || !image)
        return void res.status(400).json({ error: 'Vui lòng nhập tiêu đề và chọn ảnh banner' });
    const [r] = await db.execute('UPDATE banners SET title=?,subtitle=?,image=?,href=?,sort_order=? WHERE id=?', [title, subtitle, image, href, sort, Number(req.params.id)]);
    if (!r.affectedRows)
        return void res.status(404).json({ error: 'Không tìm thấy banner' });
    res.json({ message: 'Đã cập nhật banner' });
});
app.delete('/api/admin/banners/:id', adminOnly, async (req, res) => {
    const [r] = await db.execute('DELETE FROM banners WHERE id=?', [Number(req.params.id)]);
    if (!r.affectedRows)
        return void res.status(404).json({ error: 'Không tìm thấy banner' });
    res.json({ message: 'Đã xóa banner' });
});
app.use((err, _req, res, _next) => {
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
    const [seedState] = await db.execute('SELECT setting_value FROM app_settings WHERE setting_key=?', ['default_banners_seeded']);
    if (!seedState.length) {
        const defaults = [
            ['SUMMER DREAM', 'Bộ sưu tập mới, nhẹ nhàng và dễ phối cho mỗi ngày.', '/images/banner-home-02-women.jpg', '/?gender=Nữ#products-section', 1],
            ['SALE OFF 70%', 'Ưu đãi đặc biệt dành cho bộ sưu tập mùa này.', '/images/banner-home-01-sale.jpg', '#products-section', 2],
            ['CẢM HỨNG PHONG CÁCH', 'Khám phá cách phối đồ và những xu hướng mới.', '/images/banner-home-03-style.jpg', '/?page=news', 3]
        ];
        for (const b of defaults)
            await db.execute('INSERT INTO banners(title,subtitle,image,href,sort_order) VALUES(?,?,?,?,?)', b);
        await db.execute('INSERT INTO app_settings(setting_key,setting_value) VALUES(?,?)', ['default_banners_seeded', '1']);
    }
    // Tạo/cập nhật tài khoản quản trị riêng từ biến môi trường; không dùng tài khoản khách.
    const adminEmail = text(process.env.ADMIN_EMAIL, 150).toLowerCase();
    const adminPassword = text(process.env.ADMIN_PASSWORD, 72);
    if (adminEmail && adminPassword.length >= 8) {
        const hash = await bcryptjs_1.default.hash(adminPassword, 10);
        await db.execute('INSERT INTO admins(name,email,password_hash) VALUES(?,?,?) ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash)', ['Quản trị viên', adminEmail, hash]);
    }
    else {
        console.warn('Chưa cấu hình ADMIN_EMAIL/ADMIN_PASSWORD (tối thiểu 8 ký tự) trong .env');
    }
    app.listen(Number(PORT), () => console.log(`http://localhost:${PORT}`));
}
start().catch(err => { console.error('Không thể khởi động server:', err); process.exit(1); });
