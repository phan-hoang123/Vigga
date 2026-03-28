CREATE DATABASE IF NOT EXISTS vigga_dashboard;
USE vigga_dashboard;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(100) NOT NULL,
  role VARCHAR(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS barns (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  chickens INT NOT NULL,
  temp INT NOT NULL,
  humidity INT NOT NULL,
  status VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  level VARCHAR(20) NOT NULL,
  message VARCHAR(255) NOT NULL,
  time VARCHAR(20) NOT NULL
);

CREATE TABLE IF NOT EXISTS sensors (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  barn_name VARCHAR(100),
  value VARCHAR(50) NOT NULL,
  health VARCHAR(20) NOT NULL
);

CREATE TABLE IF NOT EXISTS cameras (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  area VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL,
  note VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS ai_vision (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  barn VARCHAR(100) NOT NULL,
  confidence VARCHAR(20) NOT NULL
);

CREATE TABLE IF NOT EXISTS activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  time VARCHAR(20) NOT NULL,
  text VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS production_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  record_date DATE NOT NULL,
  egg_quantity INT DEFAULT 0,
  meat_quantity_kg DECIMAL(10,2) DEFAULT 0,
  mortality_rate DECIMAL(5,2) DEFAULT 0,
  feed_used_kg DECIMAL(10,2) DEFAULT 0
);

CREATE TABLE IF NOT EXISTS financial_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  record_date DATE NOT NULL,
  revenue DECIMAL(12,2) DEFAULT 0,
  cost DECIMAL(12,2) DEFAULT 0,
  profit DECIMAL(12,2) DEFAULT 0,
  note VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS product_prices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_name VARCHAR(50) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  price DECIMAL(12,2) NOT NULL,
  applied_date DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS performance_metrics (
  id INT AUTO_INCREMENT PRIMARY KEY,
  metric_date DATE NOT NULL,
  productivity_growth_percent DECIMAL(6,2) DEFAULT 0,
  risk_reduction_percent DECIMAL(6,2) DEFAULT 0,
  cost_reduction_percent DECIMAL(6,2) DEFAULT 0
);

DROP DATABASE vigga_dashboard;
CREATE DATABASE vigga_dashboard;
USE vigga_dashboard;

ALTER TABLE sensors
ADD COLUMN barn_name VARCHAR(100);

UPDATE sensors SET barn_name = 'Chuồng A2' WHERE id = 'S-01';
UPDATE sensors SET barn_name = 'Chuồng B1' WHERE id = 'S-02';
UPDATE sensors SET barn_name = 'Chuồng B2' WHERE id = 'S-03';
UPDATE sensors SET barn_name = 'Chuồng C1' WHERE id = 'S-04';
UPDATE sensors SET barn_name = 'Chuồng C2' WHERE id = 'S-05';


INSERT INTO users (username, password, role) VALUES
('admin', '123456', 'Administrator'),
('manager', '123456', 'Farm Manager');

INSERT INTO barns (name, chickens, temp, humidity, status) VALUES
('Chuồng A1', 2100, 29, 67, 'Ổn định'),
('Chuồng A2', 1950, 31, 72, 'Cảnh báo nhiệt độ'),
('Chuồng B1', 2200, 28, 66, 'Ổn định'),
('Chuồng B2', 1800, 30, 70, 'Theo dõi'),
('Chuồng C1', 2300, 29, 69, 'Ổn định'),
('Chuồng C2', 2100, 28, 65, 'Ổn định');

INSERT INTO alerts (level, message, time) VALUES
('High', 'Chuồng A2 vượt ngưỡng nhiệt độ cho phép', '08:20'),
('Medium', 'Mức tiêu thụ nước tại Chuồng B2 giảm nhẹ', '09:10'),
('Low', 'Cần kiểm tra quạt thông gió ở Chuồng C1', '10:05');

INSERT INTO sensors (id, name, type, barn_name, value, health) VALUES
('S-01', 'Temp Sensor A2', 'Temperature', 'Chuồng A2', '31°C', 'Warning'),
('S-02', 'Humidity Sensor B1', 'Humidity', 'Chuồng B1', '66%', 'Good'),
('S-03', 'Water Flow B2', 'Water', 'Chuồng B2', '42 L/h', 'Watch'),
('S-04', 'Ventilation C1', 'Airflow', 'Chuồng C1', 'Normal', 'Good'),
('S-05', 'Ammonia C2', 'Gas', 'Chuồng C2', '12 ppm', 'Good');

INSERT INTO cameras (id, name, area, status, note) VALUES
('CAM-01', 'Camera Chuồng A1', 'A1', 'Online', 'Theo dõi khu ăn uống'),
('CAM-02', 'Camera Chuồng A2', 'A2', 'Online', 'AI vision phát hiện tụ tập bất thường'),
('CAM-03', 'Camera Chuồng B1', 'B1', 'Offline', 'Mất kết nối tạm thời'),
('CAM-04', 'Camera Chuồng C1', 'C1', 'Online', 'Theo dõi lưu lượng đàn');

INSERT INTO ai_vision (title, barn, confidence) VALUES
('Phát hiện tụ tập bất thường', 'Chuồng A2', '91%'),
('Giảm vận động đàn gà', 'Chuồng B2', '87%'),
('Mức ăn tiêu thụ thấp hơn trung bình', 'Chuồng C1', '84%');

INSERT INTO activities (time, text) VALUES
('07:40', 'AI phát hiện nhiệt độ tăng tại Chuồng A2'),
('08:15', 'Hệ thống cập nhật dữ liệu thức ăn toàn trại'),
('09:05', 'Quản trị viên chỉnh sửa thông tin Chuồng B2'),
('10:10', 'Cảnh báo mức nước thấp được ghi nhận');

INSERT INTO production_records (record_date, egg_quantity, meat_quantity_kg, mortality_rate, feed_used_kg) VALUES
('2026-03-24', 5200, 180.5, 5.2, 810),
('2026-03-25', 5400, 190.0, 4.9, 825),
('2026-03-26', 5600, 205.0, 4.7, 830),
('2026-03-27', 5750, 214.5, 4.5, 840);

INSERT INTO financial_records (record_date, revenue, cost, profit, note) VALUES
('2026-03-24', 18500000, 11200000, 7300000, 'Doanh thu trứng và thịt'),
('2026-03-25', 19200000, 11450000, 7750000, 'Sản lượng ổn định'),
('2026-03-26', 20100000, 11600000, 8500000, 'Năng suất cải thiện'),
('2026-03-27', 20900000, 11700000, 9200000, 'Hiệu quả tốt hơn');

INSERT INTO product_prices (product_name, unit, price, applied_date) VALUES
('Trứng gà', 'VND/10 quả', 32000, '2026-03-24'),
('Thịt gà', 'VND/kg', 85000, '2026-03-24');

INSERT INTO performance_metrics (metric_date, productivity_growth_percent, risk_reduction_percent, cost_reduction_percent) VALUES
('2026-03-24', 8.5, 15.0, 6.0),
('2026-03-25', 10.2, 18.0, 7.5),
('2026-03-26', 12.8, 22.0, 9.0),
('2026-03-27', 15.0, 25.0, 10.5);