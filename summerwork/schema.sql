SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS shop CHARACTER SET utf8mb4;
USE shop;
CREATE TABLE users(id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE, password_hash VARCHAR(100) NOT NULL);
CREATE TABLE products(id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150) NOT NULL, gender VARCHAR(10) NOT NULL, price INT NOT NULL, image VARCHAR(255));
CREATE TABLE orders(id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, phone VARCHAR(20) NOT NULL, address VARCHAR(255) NOT NULL, payment VARCHAR(20) NOT NULL, total INT NOT NULL DEFAULT 0, status VARCHAR(20) NOT NULL DEFAULT 'pending', cancelled_at DATETIME NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(user_id) REFERENCES users(id));
CREATE TABLE order_items(order_id INT NOT NULL, product_id INT NOT NULL, size VARCHAR(5) NOT NULL, qty INT NOT NULL, price INT NOT NULL, FOREIGN KEY(order_id) REFERENCES orders(id), FOREIGN KEY(product_id) REFERENCES products(id));
CREATE TABLE news(id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(200) NOT NULL, body TEXT NOT NULL);
INSERT INTO products(name,gender,price) VALUES ('Áo thun basic','Nữ',199000),('Sơ mi linen','Nam',389000),('Quần ống rộng','Nữ',429000),('Váy midi','Nữ',459000),('Quần kaki','Nam',399000),('Áo khoác gió','Nam',549000);
INSERT INTO news(title,body) VALUES ('Phối đồ công sở','Sơ mi linen đi cùng quần ống rộng, thêm giày đế thấp.'),('Chăm sóc vải linen','Giặt nước mát, phơi trong bóng râm.');

-- Bảng quản trị và banner (server cũng tự tạo nếu chưa tồn tại)
CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL
);
CREATE TABLE IF NOT EXISTS banners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  subtitle VARCHAR(255) DEFAULT '',
  image VARCHAR(255) NOT NULL,
  href VARCHAR(255) DEFAULT '#products-section',
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value VARCHAR(255) NOT NULL
);
