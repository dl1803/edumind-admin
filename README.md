# EduMind Admin Web (Next.js 14)

Hệ thống Quản trị & Điều hành nền tảng học trực tuyến thông minh EduMind.

## Tech Stack
- **Framework:** Next.js 14 (App Router)
- **UI Library:** React 18, TypeScript
- **Styling:** Tailwind CSS 3.4
- **State Management & Data Fetching:** Zustand 4, TanStack Query 5 (React Query)
- **Form & Validation:** React Hook Form, Zod
- **Icons:** Phosphor Icons React
- **HTTP Client:** Axios
- **Testing:** Jest, React Testing Library, User Event

## Yêu cầu môi trường
- Node.js >= 18.17 (`node -v`)
- npm >= 9.x

## Cài đặt & Khởi chạy

1. Cài đặt các gói phụ thuộc:
   ```bash
   npm install
   ```

2. Cấu hình biến môi trường:
   Sao chép `.env.example` thành `.env.local` và cập nhật thông số cần thiết:
   ```bash
   cp .env.example .env.local
   ```

3. Khởi chạy máy chủ phát triển:
   ```bash
   npm run dev
   ```
   Mở [http://localhost:3000](http://localhost:3000) trên trình duyệt.

4. Kiểm thử (Unit Tests):
   ```bash
   npm test
   ```

5. Đóng gói kiểm tra (Production Build):
   ```bash
   npm run build
   ```

## Triển khai Production

1. Tạo file `.env.production` ở thư mục gốc (file này đã được gitignore, không commit):
   ```env
   NEXT_PUBLIC_API_BASE_URL=<URL API production, kết thúc bằng /api>
   NEXT_PUBLIC_APP_NAME=EduMind Admin
   NEXT_PUBLIC_USE_MOCK=false
   NEXT_PUBLIC_USE_MOCK_TRANSCRIPT=false
   NEXT_PUBLIC_USE_MOCK_QUESTION=false
   NEXT_PUBLIC_USE_MOCK_EXERCISE=false
   NEXT_PUBLIC_USE_MOCK_REPORTS=false
   ```
   Bắt buộc đặt `NEXT_PUBLIC_USE_MOCK=false`, nếu thiếu hệ thống sẽ đăng nhập bằng dữ liệu giả. Các cờ chuyên biệt cũng đặt `false` để tránh biến môi trường sẵn có ghi đè.
2. Các biến `NEXT_PUBLIC_*` được nhúng vào bản build. Khi đổi giá trị phải build lại.
3. Build và chạy:
   ```bash
   npm ci
   npm run lint
   npm run build
   npm run start
   ```
   Ứng dụng chạy tại cổng 3000.
4. Backend phải cho phép CORS với origin mà Web Admin được truy cập.
5. Nếu Web Admin chạy qua HTTPS thì URL API cũng phải là HTTPS (trình duyệt chặn nội dung hỗn hợp).
