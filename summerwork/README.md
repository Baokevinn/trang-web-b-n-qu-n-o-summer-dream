# SUMMER DREAM - Shop quần áo

## Chạy dự án
1. Giải nén thư mục `workbanner`.
2. Giữ file `.env` đang dùng; không xóa hoặc ghi đè. Nếu chưa có, sao chép `.env.example` thành `.env`.
3. Cấu hình MySQL và tài khoản quản trị riêng trong `.env`:
   - `DB_URL="mysql://root:MAT_KHAU@localhost:3306/shop"` (điền đúng mật khẩu MySQL của bạn)
   - `JWT_SECRET` là chuỗi bí mật dài, tự đặt.
   - `ADMIN_EMAIL` và `ADMIN_PASSWORD` là email/mật khẩu đăng nhập trang quản trị; mật khẩu tối thiểu 8 ký tự.
4. Chạy:
```powershell
npm install
npm run build
npm start
```
5. Mở cửa hàng: `http://localhost:3000`
6. Mở quản trị: `http://localhost:3000/admin.html`

## Chức năng quản trị
- **Sản phẩm:** xem danh sách, thêm, sửa, xóa sản phẩm. Có tên, giới tính, giá và đường dẫn ảnh.
- **Khách hàng:** chỉ xem mã khách hàng, họ tên và email. Không có API nào trả mật khẩu hoặc password hash về trang quản trị.
- **Banner trang chủ:** thêm, sửa, xóa banner; tải ảnh JPG/PNG/WEBP tối đa 8MB trực tiếp lên backend; chỉnh tiêu đề, mô tả, liên kết và thứ tự hiển thị. Ảnh được lưu trong `public/images/uploads/`, dữ liệu banner lưu trong MySQL và tự hiển thị ở trang chủ.
- **Đăng nhập:** admin dùng tài khoản riêng lấy từ `ADMIN_EMAIL`/`ADMIN_PASSWORD`; tài khoản khách không thể dùng token khách để gọi API admin. Khách vẫn đăng ký/đăng nhập ở cửa hàng như trước.

Server tự tạo bảng `admins` và `banners` nếu chưa có, đồng thời thêm 3 banner mặc định khi bảng banner còn trống. Các bảng sản phẩm/khách hàng hiện tại được giữ nguyên.

## Lưu ý
- Không đưa `.env` lên GitHub hoặc chia sẻ công khai.
- Không dùng mật khẩu mẫu trong `.env.example`; hãy đổi thành mật khẩu riêng mạnh.
- Không xóa sản phẩm đã có trong đơn hàng để giữ lịch sử đơn hàng.
- Banner mặc định dùng ảnh có sẵn trong `public/images/`.

## Giao diện React (thư mục `client/`)
Trang cửa hàng được viết bằng React + TypeScript + Tailwind (Vite). Trang quản trị `admin.html` giữ nguyên.
- `npm install` (tự cài luôn thư mục `client/`), sau đó `npm run build` rồi `npm start` như bình thường. Bản build React được ghi vào `public/`.
- Sửa giao diện có hot-reload: chạy `npm start` ở một terminal (server port 3000), terminal khác chạy `npm run dev:client`, mở `http://localhost:5173`.
- Thư mục `web/` và `public/app.js` (giao diện cũ) không còn được dùng, có thể xóa.
