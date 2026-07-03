# TaskFlow - Quản lý dự án và công việc

Dự án quản lý dự án và công việc, dùng NodeJS, Express, MongoDB, JWT ở backend và React + Vite ở frontend.

## Live Demo

Frontend: https://demo.tuan.website  
Backend API: https://taskflow-backend-ry76.onrender.com  
API Health: https://taskflow-backend-ry76.onrender.com/api/health

## Tài khoản demo

Admin: admin@taskflow.local / 123456  
Manager: manager@taskflow.local / 123456  
Member: member@taskflow.local / 123456  
Designer: designer@taskflow.local / 123456  

Tài khoản `designer@taskflow.local` có vai trò Thành viên, dùng để kiểm tra nhiều thành viên trong cùng dự án.

## Chức năng chính

- Đăng ký, đăng nhập, xác thực JWT.
- Phân quyền Quản trị viên / Quản lý / Thành viên.
- Quản lý người dùng.
- Quản lý dự án.
- Thêm/xoá thành viên khỏi dự án.
- Quản lý công việc.
- Gán công việc cho thành viên trong dự án.
- Đổi trạng thái công việc.
- Bình luận trong công việc.
- Lịch sử hoạt động có trang chi tiết.
- Tổng quan thống kê dự án/công việc.
- Tìm kiếm, lọc, phân trang ở API.

## Yêu cầu môi trường

- NodeJS 18+ hoặc 20+
- npm
- MongoDB local hoặc MongoDB Atlas

## Cài đặt

```bash
cd taskflow-fullstack-final-v11
npm install
npm run install:all
```

Tạo file môi trường:

```bash
cd backend
cp .env.example .env

cd ../frontend
cp .env.example .env
```

File `backend/.env` mẫu:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/taskflow
JWT_SECRET=replace_this_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

File `frontend/.env` mẫu:

```env
VITE_API_URL=http://localhost:5000/api
```

## Chạy dự án

Đảm bảo MongoDB đã chạy, sau đó:

```bash
npm run seed
npm run dev
```

Mở trình duyệt:

```txt
Frontend: http://localhost:5173
Backend:  http://localhost:5000
Tài liệu API: http://localhost:5000/api/docs
```

### Quản trị viên

- Đăng nhập bằng tài khoản quản trị viên.
- Vào `Người dùng`: tạo, sửa, xoá người dùng.
- Thử tạo người dùng với mật khẩu dưới 6 ký tự để kiểm tra thông báo lỗi.
- Vào `Dự án`: tạo, sửa, xoá dự án.
- Mở chi tiết dự án: thêm/xoá thành viên.
- Vào `Công việc`: tạo, sửa, xoá công việc, đổi dự án và đổi người được gán.
- Vào `Hoạt động`: bấm từng hoạt động để xem chi tiết.

### Quản lý

- Đăng nhập bằng tài khoản quản lý.
- Mở dự án mình tham gia/quản lý.
- Thêm/xoá thành viên khỏi dự án.
- Tạo công việc trong dự án.
- Sửa công việc, gán lại thành viên, đổi trạng thái, mức ưu tiên và hạn hoàn thành.
- Kiểm tra lịch sử hoạt động.

### Thành viên

- Đăng nhập bằng tài khoản thành viên.
- Vào `Công việc`: chỉ thấy công việc được gán cho mình.
- Đổi trạng thái công việc được gán.
- Mở bình luận và gửi bình luận.
- Kiểm tra không thấy công việc không được gán.

## Lệnh kiểm tra source

```bash
npm run smoke
npm run check
```

`npm run smoke` kiểm tra backend app và tài liệu API có import được không.

`npm run check` kiểm tra cú pháp backend và build production frontend.

## Lỗi thường gặp

### Port 5000 đã bị dùng

```bash
sudo lsof -i :5000
sudo kill -9 <PID>
```

Hoặc đổi port:

- `backend/.env`: đổi `PORT=5001`
- `frontend/.env`: đổi `VITE_API_URL=http://localhost:5001/api`

### MongoDB chưa kết nối

Kiểm tra `MONGO_URI` trong `backend/.env`. Nếu dùng MongoDB Atlas, cần đảm bảo đúng tên đăng nhập/mật khẩu và đã cho phép IP.
