import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Build ra ../public để server Express (src/server.ts) phục vụ như cũ.
// emptyOutDir: false để KHÔNG xóa admin.html, admin.js và thư mục images.
export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: { outDir: '../public', emptyOutDir: false },
  server: {
    port: 5173,
    // Khi chạy `npm run dev`, API và ảnh được lấy từ server Express (đổi 3000 nếu PORT khác)
    proxy: { '/api': 'http://localhost:3000', '/images': 'http://localhost:3000' },
  },
});
