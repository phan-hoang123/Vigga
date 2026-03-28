# Vigga Dashboard

Demo website quản lý hệ thống chăn nuôi gà ứng dụng AI.

## Công nghệ
- Frontend: HTML / CSS / JS
- Backend: Node.js + Express
- Database: MySQL

## Tính năng hiện có
- Login tách riêng `login.html`
- Nhiều trang riêng: dashboard, barns, sensors, alerts, camera, users, production, finance, analytics
- Dashboard premium + role badge + header user
- CRUD chuồng trại
- CRUD user cơ bản (tạo, đổi role, xóa - chặn xóa admin)
- Liên kết cảm biến với chuồng trại: nhiệt độ, độ ẩm, nước, thông gió ở barn tự cập nhật theo sensor tương ứng
- Phần cảm biến đã Việt hóa; bỏ cảm biến ammonia/gas khỏi giao diện và dữ liệu API
- Quản lý sản lượng trứng/thịt, doanh thu/chi phí/lợi nhuận, giá sản phẩm
- Chỉ số % tăng năng suất, % giảm rủi ro, % giảm chi phí
- Tìm kiếm user / chuồng trại
- Camera, AI vision
- Dữ liệu MySQL
- Toast/feedback UI

## Chạy dự án
```bash
npm install
npm start
```

## Import DB
Import lại file `vigga_dashboard.sql` vào MySQL trước nếu muốn dùng các bảng/cột mới nhất.

## Entry point
Mở: `http://localhost:3000/login.html`
