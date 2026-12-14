# Hướng dẫn xử lý: các thay đổi trên branch `feat/improvements`

File này dành cho người triển khai (chủ nhóm). Nó ghi lại những gì đã thay đổi, những việc **bắt buộc** phải làm khi đưa lên môi trường thật, cách kiểm tra thủ công, và các việc còn tồn đọng.

> **Trạng thái:** mọi thay đổi đã được commit trên branch `feat/improvements`, **chưa push**, **chưa chạy thử với database thật**. Đã kiểm tra: 30 unit test backend đạt, frontend lint sạch và build thành công, migration được sinh bằng `prisma migrate diff`.

---

## 1. Tóm tắt thay đổi

| Nhóm | Nội dung |
|---|---|
| Sửa lỗi bảo mật | Quiz live: sinh viên nhận được đáp án và tự gửi điểm → server giữ đáp án và tự chấm; chỉ giảng viên được phát hoặc kết thúc quiz |
| | `GET /quizzes/:id` lộ đáp án cho mọi người dùng → chỉ chủ bài giảng hoặc Org Admin |
| | Giảng viên sửa được lớp của người khác và đổi được `teacherId` → đã chặn |
| | Mass assignment (client tự gửi `ownerId`, `quizId`, `organizationId`…) → validate bằng Zod và loại bỏ trường lạ |
| | `JWT_SECRET` có giá trị mặc định, CORS mở cho mọi nguồn, đăng nhập/OTP không giới hạn số lần → đã sửa |
| | Mật khẩu tạm dạng thô lưu vĩnh viễn → tự xoá sau 7 ngày |
| Sửa lỗi chức năng | Sinh viên không làm được quiz trong bài giảng vì câu hỏi không được tải; `avgScore` bị ghi đè bằng điểm lần cuối |
| Tính năng mới | Kỳ thi online (giới hạn giờ, số lượt, xáo câu, đếm số lần rời tab) và trình soạn câu hỏi |
| | Báo cáo KPI và mức nguy cơ bỏ học, xuất Excel; bảng KPI trên dashboard Org Admin |
| | Thông báo realtime (bài tập, thông báo lớp, bài được chấm, buổi live bắt đầu) |
| | Quên mật khẩu qua OTP; chọn quiz có sẵn khi phát quiz live |
| Chất lượng | 30 unit test, CI GitHub Actions, dữ liệu demo (`seed:demo`), tách component lớn, cập nhật tài liệu |

Danh sách commit: `git log --oneline master..feat/improvements`.

---

## 2. Việc BẮT BUỘC khi triển khai

### 2.1 Migration database
Có migration mới: `backend/prisma/migrations/20261214000000_quiz_exam_settings`. Migration này chỉ **thêm cột**, không xoá dữ liệu:
```sql
ALTER TABLE "quiz_attempts" ADD COLUMN "focusLostCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "quizzes" ADD COLUMN "maxAttempts" INTEGER, ADD COLUMN "shuffleQuestions" BOOLEAN NOT NULL DEFAULT false;
```
- **Trên Render:** `startCommand` trong `render.yaml` đã chạy sẵn `npx prisma migrate deploy`, nên migration tự áp dụng khi deploy.
- **Ở local:** chạy `cd backend && npx prisma migrate deploy`, sau đó chạy `npx prisma generate`.

### 2.2 Biến môi trường (Render dashboard / `backend/.env`)
| Biến | Bắt buộc? | Ghi chú |
|---|---|---|
| `JWT_SECRET` | **Có, khi production** | Phải dài **tối thiểu 32 ký tự**, nếu không server **từ chối khởi động**. `render.yaml` dùng `generateValue: true`; hãy kiểm tra độ dài giá trị Render đã sinh, nếu ngắn hơn 32 thì tự đặt lại. |
| `CLIENT_URL` | **Có** | Đúng domain thật, ví dụ `https://<app>.onrender.com`. Khi production, CORS (API và socket) chỉ cho phép origin này. |
| `CORS_ORIGINS` | Không | Danh sách origin phân tách bằng dấu phẩy, ghi đè `CLIENT_URL`. Chỉ cần khi frontend chạy ở domain khác. |
| `TEMP_PASSWORD_TTL_DAYS` | Không | Số ngày giữ mật khẩu tạm dạng thô sau khi import (mặc định 7). |
| `EMAIL_USER`, `EMAIL_PASS` | Nên có | Cần cho chức năng quên mật khẩu. Nếu chưa cấu hình email, OTP được in ra log server (chỉ khi không phải production). |

### 2.3 Thay đổi API có thể ảnh hưởng client khác
- **Đã gỡ** `POST /api/student/quiz-submit`. Thay bằng `POST /student/classes/:classId/quizzes/:quizId/attempts`, sau đó `POST /student/quiz-attempts/:id/submit`.
- **Đã gỡ** `POST /api/student/live-quiz-results`. Kết quả quiz live giờ do socket server tự lưu.
- `GET /api/quizzes/:id` giờ chỉ dành cho chủ bài giảng hoặc Org Admin.
- Sự kiện socket `quiz:submit` giờ nhận `{ selections: [chỉ số đáp án] }` thay cho `{ result }`.

Frontend trong repo đã được cập nhật theo các thay đổi này. Nếu có client khác (ví dụ app mobile) thì client đó cũng cần sửa.

---

## 3. Dựng môi trường để test

1. Tạo database PostgreSQL. Cách nhanh nhất là Neon miễn phí: tạo project mới **dành riêng để test**, không dùng chung DB production.
2. Trong `backend/`, chạy `cp .env.example .env`, rồi điền `DATABASE_URL`, `JWT_SECRET` và (nếu có) Email, Agora, Cloudinary.
3. Chạy lần lượt:
   ```bash
   cd backend && npm install && npx prisma migrate deploy && npm run seed && npm run seed:demo && npm run dev
   cd frontend && npm install && npm run dev
   ```
4. Mở http://localhost:5173. Tài khoản demo dùng mật khẩu `Demo@123`: `admin@demo.lms`, `gv1@demo.lms`, `sv1@demo.lms` … `sv6@demo.lms`.

> Video live cần `AGORA_APP_ID` và `AGORA_APP_CERTIFICATE`. Upload file cần Cloudinary, nếu không có thì file được lưu cục bộ trong `backend/uploads`.

---

## 4. Checklist kiểm tra thủ công

Đánh dấu ✅ khi đã thử:

**Kỳ thi / quiz bài giảng**
- [ ] `gv1` vào Bài giảng → lớp WEB01 → bấm biểu tượng soạn câu hỏi trên "Kiểm tra giữa kỳ JavaScript" → sửa câu hỏi, đổi thời gian → Lưu → mở lại thấy đúng.
- [ ] `sv1` vào lớp → tab Quiz → Làm lại (còn 1 lượt) → bấm Bắt đầu → đồng hồ chạy; chuyển sang tab khác rồi quay lại thì thấy cảnh báo "rời trang".
- [ ] Mở DevTools → Network: response của `.../attempts` **không** chứa `isCorrect`.
- [ ] Nộp bài → điểm hiện ra; dùng hết lượt thì nút "Làm lại" biến mất.
- [ ] Đặt thời gian 1 phút, để hết giờ → bài tự nộp. Gửi tay request submit sau khi hết giờ thì bị từ chối.
- [ ] `gv1` vào trang Kì thi → Kết quả → thấy lượt làm của sv3 bị đánh dấu "Nghi vấn" (dữ liệu demo).

**Quiz live** (cần Agora)
- [ ] `gv1` vào phòng dạy, `sv1` vào cùng phòng (2 trình duyệt) → GV tạo quiz, hoặc chọn "Dùng bài kiểm tra có sẵn" → phát.
- [ ] Ở tab của SV, kiểm tra payload `quiz:launched` (DevTools → Network → WS): **không** có `isCorrect`.
- [ ] SV nộp → thấy điểm do server chấm; GV thấy kết quả. SV thử emit `quiz:launch` từ console → nhận `quiz:error`.

**Báo cáo**
- [ ] `gv1` → Lớp học → "Báo cáo & xuất Excel" → thấy đủ 3 mức nguy cơ → Tải Excel → mở file thấy 3 sheet.
- [ ] `admin@demo.lms` → Dashboard → bảng "KPI học tập theo lớp".

**Thông báo realtime**
- [ ] `sv1` đang mở trang; `gv1` đăng thông báo hoặc tạo bài tập hoặc chấm bài của sv1 → chuông ở sv1 hiện toast và badge.

**Tài khoản và bảo mật**
- [ ] Trang đăng nhập → "Quên mật khẩu?" → nhập email → nhận OTP (email hoặc log server) → đặt mật khẩu mới → đăng nhập được.
- [ ] Đăng nhập sai liên tục 11 lần với cùng email → nhận thông báo chặn (HTTP 429).
- [ ] Đăng nhập bằng một tài khoản GV khác, gọi `PATCH /api/learning/classes/<id lớp của gv1>` → 403.
- [ ] Chạy server với `NODE_ENV=production` mà thiếu `JWT_SECRET` → server không khởi động.

**Tự động**
- [ ] `cd backend && npm test` → 30/30 đạt.
- [ ] Sau khi push, kiểm tra tab Actions trên GitHub: CI xanh.

---

## 5. Việc cần làm tiếp / còn tồn đọng

### 5.1 Ghi hình buổi live (chưa làm, có chủ đích)
Cần **Agora Cloud Recording**. Dịch vụ này **tính phí theo phút ghi hình** và cần thêm:
1. Bật Cloud Recording trong Agora Console; tạo **Customer ID / Customer Secret** (RESTful API key).
2. Một **kho lưu file**: AWS S3, Alibaba OSS, Azure Blob… (Agora không cho dùng Cloudinary trực tiếp). Cần bucket, access key và secret key.
3. Biến môi trường dự kiến: `AGORA_CUSTOMER_ID`, `AGORA_CUSTOMER_SECRET`, `RECORDING_VENDOR`, `RECORDING_REGION`, `RECORDING_BUCKET`, `RECORDING_ACCESS_KEY`, `RECORDING_SECRET_KEY`.
4. Phần code cần làm:
   - Backend: `POST /live/sessions/:id/recording/start` (gọi Agora `acquire` rồi `start`, mode `mix`) và `.../stop`.
   - Thêm bảng `live_recordings` (sessionId, resourceId, sid, fileUrl, status).
   - Frontend: nút Ghi hình / Dừng cho GV; tab "Bản ghi" ở trang lớp cho SV.
5. Ước tính chi phí trước khi bật: xem bảng giá Cloud Recording trên trang Agora.

### 5.2 Hạn chế đã biết
- **Thư viện `xlsx` 0.18.5 (bản trên npm) có lỗ hổng đã công bố** khi *đọc* file do người dùng tải lên (prototype pollution, ReDoS). Chức năng import người dùng đang dùng nó để đọc file. Nên nâng lên bản SheetJS mới tải từ CDN chính thức (`https://cdn.sheetjs.com/`), vì npm không còn cập nhật. Phần *xuất* Excel không bị ảnh hưởng.
- Rate limit, quiz live đang chạy và thông báo đều lưu **trong bộ nhớ của một server**. Nếu chạy nhiều instance cần chuyển sang Redis. Khi server restart, quiz live đang chạy sẽ mất.
- Lịch sử thông báo chỉ lưu ở `localStorage` của trình duyệt. Muốn đồng bộ nhiều thiết bị thì cần thêm bảng `notifications`.
- `GET /teacher/reports/overview` tính lần lượt từng lớp (tối đa 50 lớp). Khi tổ chức có nhiều lớp nên cache lại hoặc tính sẵn.
- Phần ví dụ chi tiết trong `docs/API.md` vẫn là bản cũ. Bảng cuối file là bản mới nhất.
- Frontend chưa có test tự động (mới chỉ có lint và build trong CI).
- Prisma CLI báo có bản 8.0 (major). Chưa nâng cấp; khi nâng cần đọc hướng dẫn migration của Prisma.

### 5.3 Gợi ý tiếp theo
- Ngân hàng câu hỏi dùng chung giữa các lớp, nhập câu hỏi từ Excel.
- Lưu thông báo vào DB, có thêm thông báo qua email.
- Dashboard riêng cho giảng viên (hiện báo cáo nằm trong từng thẻ lớp).
