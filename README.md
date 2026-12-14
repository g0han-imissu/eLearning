# eLearning — Nền tảng LMS đa tổ chức

Hệ thống quản lý học tập dạng SaaS. Mỗi trường hoặc doanh nghiệp đăng ký một tổ chức riêng, dữ liệu được tách theo tổ chức.

- **Backend:** Node.js, Express 5, Prisma 7, PostgreSQL, Socket.IO, JWT có refresh token, Zod
- **Frontend:** React 19, Vite, Tailwind 4, Zustand, React Router 7
- **Dịch vụ ngoài:** Agora (video live), Cloudinary (lưu file), Gmail SMTP (email)
- **Triển khai:** `render.yaml`, một service Express phục vụ cả API lẫn bản build của frontend; database Postgres trên Neon

## Vai trò và chức năng

| Vai trò | Làm được gì |
|---|---|
| **Super Admin** (`/super`) | Duyệt hoặc từ chối yêu cầu đăng ký tổ chức, khoá hoặc mở lại tổ chức, xem thống kê nền tảng |
| **Org Admin** (`/admin`) | Quản lý người dùng (thêm tay hoặc import Excel, có rollback), chương trình, môn học, lớp; dashboard KPI các lớp; trang Kì thi |
| **Giảng viên** (`/teacher`) | Soạn bài giảng (video, tài liệu, bài kiểm tra); quản lý lớp, bài tập, chấm điểm, thông báo; dạy live và phát quiz; báo cáo lớp kèm xuất Excel; trang Kì thi |
| **Sinh viên** (`/student`) | Học bài (hệ thống lưu tiến độ), làm bài kiểm tra có giờ, nộp bài tập, xem điểm, vào lớp live, nhắn tin |

Chi tiết từng chức năng:
- **Kỳ thi online:** server giữ đáp án, tính giờ và chấm điểm. Có giới hạn số lượt, hạn chót, xáo câu hỏi và đáp án. Hệ thống đếm số lần sinh viên rời tab và đánh dấu nghi vấn khi từ 3 lần trở lên.
- **Quiz trong buổi live:** server chấm, sinh viên không nhận được đáp án. Giảng viên có thể nạp câu hỏi từ bài kiểm tra có sẵn.
- **Báo cáo KPI:** tiến độ, điểm quiz, điểm bài tập, tỉ lệ tham gia live, và **mức nguy cơ bỏ học** (Thấp / Trung bình / Cao, kèm lý do). Xuất được ra Excel.
- **Thông báo realtime** khi có bài tập mới, thông báo mới, bài được chấm, hoặc buổi live bắt đầu.
- **Tài khoản:** xác thực email, kích hoạt tài khoản, bắt buộc đổi mật khẩu ở lần đăng nhập đầu, **quên mật khẩu qua OTP**.
- **Bảo mật:** phân quyền theo vai trò (RBAC) và tách dữ liệu theo tổ chức; validate dữ liệu đầu vào bằng Zod, chặn mass assignment; rate limit cho đăng nhập và OTP; CORS giới hạn khi chạy production; mật khẩu tạm từ import tự xoá sau 7 ngày.

## Cài đặt và chạy local

Yêu cầu: Node.js 22 trở lên (CI dùng Node 26) và một database PostgreSQL (local hoặc Neon miễn phí).

```bash
# Backend
cd backend
cp .env.example .env          # điền DATABASE_URL, JWT_SECRET, ...
npm install
npx prisma migrate deploy     # tạo hoặc cập nhật bảng
npm run seed                  # tạo các vai trò và tài khoản Super Admin
npm run seed:demo             # (tuỳ chọn) dữ liệu demo, mật khẩu chung Demo@123
npm run dev                   # http://localhost:4000

# Frontend (terminal khác)
cd frontend
npm install
npm run dev                   # http://localhost:5173 (proxy /api và /socket.io sang 4000)
```

Tài khoản sau khi seed:
- Super Admin: `superadmin@lms.local` / `SuperAdmin@123`. Đổi bằng `SUPER_ADMIN_EMAIL` và `SUPER_ADMIN_PASSWORD`.
- Demo (sau `seed:demo`), mật khẩu chung `Demo@123`:
  - Org Admin: `admin@demo.lms`
  - Giảng viên: `gv1@demo.lms`, `gv2@demo.lms`
  - Sinh viên: `sv1@demo.lms` … `sv6@demo.lms`

Muốn xoá dữ liệu demo: `npm run seed:demo -- --reset`.

## Kiểm thử

```bash
cd backend && npm test        # 30 unit test (node:test), không cần database
cd frontend && npm run lint && npm run build
```

GitHub Actions (`.github/workflows/ci.yml`) chạy các lệnh trên mỗi lần push lên `master` và mỗi pull request.

## Cấu trúc mã

- `backend/src/modules/<module>/`: `*.routes.js` → `*.controller.js` → `*.service.js` → `*.repository.js` (Prisma). Có thêm `*.schemas.js` (Zod) và `*.logic.js` (logic thuần, dễ test).
- `backend/src/lib/`: `prisma.js` (tự giới hạn query theo tổ chức), `socket.js` (live room và quiz), `notify.js`, `liveQuiz.js`, `maintenance.js`, `email.js`
- `backend/src/middlewares/`: xác thực, RBAC, `validate`, `rateLimit`, upload, xử lý lỗi
- `backend/test/`: unit test
- `frontend/src/pages/<vai trò>/`, `frontend/src/components/`, `frontend/src/api/`

## Tài liệu

- [`docs/API.md`](docs/API.md): danh sách endpoint (bảng cuối file sinh từ mã nguồn), các luồng nghiệp vụ, sự kiện Socket.IO
- [`docs/DATABASE.md`](docs/DATABASE.md): mô tả các bảng (nguồn chính xác là `backend/prisma/schema.prisma`)
- [`docs/HUONG_DAN_XU_LY.md`](docs/HUONG_DAN_XU_LY.md): việc cần làm để triển khai các thay đổi mới, kiểm tra thủ công, việc còn tồn đọng
