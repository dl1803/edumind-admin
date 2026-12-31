# EduMind Admin Web

Ứng dụng web quản trị cho hệ thống EduMind (Next.js App Router, TypeScript).

## Stack

Phiên bản chi tiết xem tại [`package.json`](package.json).

- **Framework:** Next.js (App Router), React, TypeScript
- **Styling:** Tailwind CSS, `clsx`, `tailwind-merge`
- **State & Fetching:** TanStack Query, Zustand, Axios
- **Form & Validation:** React Hook Form, Zod
- **UI & Media:** Recharts, TipTap, `hls.js`, `@dnd-kit`, Phosphor Icons, `react-toastify`, `date-fns`
- **Test & Lint:** Jest, React Testing Library, ESLint

## Routes chính

- `/login`: đăng nhập quản trị
- `/dashboard`: tổng quan
- `/courses`: khóa học (`new`, `[id]`, `[id]/edit`, `categories`)
- `/categories`: danh mục khóa học
- `/videos`: danh sách video, `upload`, `pipeline`, `transcript`
- `/questions`: ngân hàng câu hỏi (`new`, `[id]/edit`)
- `/exercises`: bài tập / kiểm tra (`new`, `[id]/edit`)
- `/instructors`: giảng viên (`new`, `[id]/edit`)
- `/students`: học viên (`[id]`)
- `/revenue`: doanh thu, giao dịch
- `/reports`: báo cáo (`learning`, `ai`)
- `/settings`: cấu hình hệ thống

Route phát triển (không dùng cho vận hành): `/ui-demo` (chỉ mở ngoài `production`), `/dev/data-table`.

## Cấu trúc thư mục

```text
src/
├── app/            # App Router pages, layouts, providers
│   ├── (dashboard)/
│   ├── login/
│   └── ui-demo/
├── components/     # UI components dùng chung và theo module
├── config/         # Cấu hình menu sidebar
├── context/        # React Context
├── hooks/          # Custom hooks, React Query hooks
├── lib/            # Helpers, validators, token storage, chunk upload
├── services/       # Axios client, API services, mock data (services/mock/)
├── types/          # TypeScript types/interfaces
└── middleware.ts   # Kiểm tra cookie access_token và role admin
```

## Yêu cầu

- Node.js (phiên bản tương thích Next.js trong `package.json`)
- npm

## Chạy local

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Cập nhật giá trị trong `.env.local` trước khi chạy. Mặc định Next.js lắng nghe tại `http://localhost:3000`.

## Biến môi trường

| Biến | Ghi chú | Mặc định |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL của Backend API (kết thúc bằng `/api`) | `http://localhost:8000/api` (dev), rỗng (production) |
| `NEXT_PUBLIC_APP_NAME` | Tên hiển thị | `EduMind Admin` |
| `NEXT_PUBLIC_USE_MOCK` | Bật mock toàn cục khi đặt bằng `true` | `false` |
| `NEXT_PUBLIC_USE_MOCK_TRANSCRIPT` | Ghi đè mock cho module transcript | Theo `NEXT_PUBLIC_USE_MOCK` |
| `NEXT_PUBLIC_USE_MOCK_QUESTION` | Ghi đè mock cho ngân hàng câu hỏi | Theo `NEXT_PUBLIC_USE_MOCK` |
| `NEXT_PUBLIC_USE_MOCK_EXERCISE` | Ghi đè mock cho bài tập / kiểm tra | Theo `NEXT_PUBLIC_USE_MOCK` |
| `NEXT_PUBLIC_USE_MOCK_REPORTS` | Ghi đè mock cho báo cáo (chưa liệt kê trong `.env.example`) | Theo `NEXT_PUBLIC_USE_MOCK` |

Biến `NEXT_PUBLIC_*` được nhúng vào client bundle lúc build; không đặt secret tại đây và phải build lại sau khi thay đổi giá trị.

## Auth & Middleware

- `src/middleware.ts` đọc cookie `access_token`, kiểm tra định dạng JWT, `exp` và `role === 'admin'`.
- Truy cập route bảo vệ khi thiếu token hoặc token không hợp lệ sẽ redirect về `/login?redirect=<path>`.
- Truy cập `/login` khi đã có token hợp lệ sẽ redirect về `/dashboard`.
- Cấu hình HTTP client và xử lý refresh token xem tại `src/services/api-client.ts` và `src/lib/token-storage.ts`.

## Scripts

```bash
npm run dev     # Chạy dev server
npm run lint    # ESLint
npm test        # Jest unit/component tests
npm run build   # Build production
npm run start   # Chạy bản build production
```

## Deploy production

1. Tạo `.env.production` (đã gitignore):

   ```env
   NEXT_PUBLIC_API_BASE_URL=<API_BASE_URL>
   NEXT_PUBLIC_APP_NAME=EduMind Admin
   NEXT_PUBLIC_USE_MOCK=false
   NEXT_PUBLIC_USE_MOCK_TRANSCRIPT=false
   NEXT_PUBLIC_USE_MOCK_QUESTION=false
   NEXT_PUBLIC_USE_MOCK_EXERCISE=false
   NEXT_PUBLIC_USE_MOCK_REPORTS=false
   ```

   Mặc định code tắt mock khi không khai báo biến; vẫn đặt tường minh `false` ở production để tránh ghi đè từ môi trường CI/server.

2. Chạy build và start:

   ```bash
   npm ci
   npm run lint
   npm run build
   npm run start
   ```

3. Backend phải bật CORS cho origin của Web Admin. Khi chạy qua HTTPS, `NEXT_PUBLIC_API_BASE_URL` phải dùng HTTPS (tránh mixed content).

## License

[MIT](LICENSE)
