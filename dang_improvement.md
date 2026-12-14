# Phần cải tiến của Đăng (`dang9805`)

Tổng hợp những gì mình đã sửa và bổ sung cho dự án eLearning. Toàn bộ thay đổi nằm trên branch **`feat/improvements`**, chia thành 14 commit: 100 file thay đổi, khoảng 4.700 dòng thêm và 1.200 dòng xoá.

- Hướng dẫn triển khai và checklist kiểm tra: [`docs/HUONG_DAN_XU_LY.md`](docs/HUONG_DAN_XU_LY.md)
- Tổng quan dự án: [`README.md`](README.md)

---

## Quy trình làm việc

1. **Đọc và tìm hiểu dự án:** kiến trúc, vai trò người dùng, các API, và luồng duyệt đăng ký tổ chức (Super Admin duyệt).
2. **Lập danh sách việc cần làm**, chia 3 mức ưu tiên: (1) lỗi bảo mật và tính đúng đắn, (2) tính năng còn dang dở hoặc nên có, (3) chất lượng mã và vận hành.
3. **Làm lần lượt từng mục**, mỗi mục một commit. Sau mỗi mục đều chạy test, lint và build để kiểm tra.

---

## 1. Sửa lỗi bảo mật và tính đúng đắn

| Vấn đề phát hiện | Cách sửa |
|---|---|
| Quiz trong buổi live: trình duyệt của sinh viên nhận được **đáp án đúng**, và điểm do trình duyệt tự tính rồi gửi lên. Sinh viên sửa request là được 100 điểm. Sinh viên cũng phát hoặc kết thúc quiz được. | Server giữ đáp án và tự chấm. Sinh viên chỉ gửi đáp án mình chọn. Chỉ giảng viên được phát hoặc kết thúc quiz. Kết quả chỉ gửi cho giảng viên. |
| `GET /quizzes/:id` trả **đáp án đúng** cho bất kỳ ai đã đăng nhập. | Chỉ giảng viên phụ trách bài giảng hoặc Org Admin xem được. |
| Giảng viên **sửa được lớp của giảng viên khác** và đổi được giảng viên phụ trách. | Kiểm tra quyền sở hữu lớp; không cho chuyển lớp sang giảng viên hoặc môn khác. |
| Nhiều API ghi thẳng `req.body` vào database (lỗi mass assignment), ví dụ chuyển câu hỏi sang quiz của người khác. | Thêm middleware validate dùng Zod; các trường lạ bị loại bỏ. |
| `JWT_SECRET` có giá trị mặc định, CORS mở cho mọi nguồn, đăng nhập và OTP không giới hạn số lần thử. | Bắt buộc có secret từ 32 ký tự khi chạy production; CORS chỉ cho domain của app; thêm rate limit. |
| Mật khẩu tạm (dạng thô) của tài khoản import được lưu vĩnh viễn. | Tự xoá sau 7 ngày; dọn luôn OTP và refresh token đã hết hạn. |
| Quiz trong bài giảng: sinh viên **không làm được** vì câu hỏi không được tải; bài nộp không kiểm tra quiz thuộc lớp nào; điểm trung bình bị ghi đè bằng điểm lần nộp cuối. | Làm lại toàn bộ luồng làm bài (xem mục Kỳ thi online bên dưới). |

## 2. Tính năng mới

- **Kỳ thi online**
  - Server phát câu hỏi không kèm đáp án, tự tính giờ và tự chấm điểm.
  - Có giới hạn số lượt làm, hạn chót, xáo câu hỏi và đáp án, lưu nháp tự động.
  - Đếm số lần sinh viên rời tab; từ 3 lần trở lên được đánh dấu nghi vấn.
  - Giảng viên có trình soạn câu hỏi; có trang "Kì thi" cho giảng viên và Org Admin.
- **Báo cáo KPI và cảnh báo bỏ học**
  - Theo dõi tiến độ, điểm quiz, điểm bài tập, tỉ lệ tham gia live, lần hoạt động gần nhất.
  - Mức nguy cơ bỏ học Thấp / Trung bình / Cao, kèm lý do.
  - Xuất Excel 3 sheet: Bảng điểm, Điểm danh, Tổng quan. Dashboard Org Admin có bảng KPI theo lớp.
- **Thông báo realtime:** khi có bài tập mới, thông báo lớp, bài được chấm, hoặc buổi live bắt đầu. Có chuông thông báo, toast và lịch sử.
- **Quên mật khẩu** qua mã OTP gửi email. Hệ thống không để lộ email nào có tài khoản; nhập sai OTP một lần là mã bị huỷ.
- **Phát quiz live từ bài kiểm tra có sẵn** thay vì phải gõ lại câu hỏi.

## 3. Chất lượng mã và vận hành

- **30 unit test** dùng `node:test`, không cần database. Chạy bằng `cd backend && npm test`.
- **CI GitHub Actions:** chạy test backend, lint và build frontend mỗi khi push hoặc mở pull request.
- **Dữ liệu demo:** chạy `npm run seed:demo`, mật khẩu chung `Demo@123`. Có đủ dữ liệu để demo mọi chức năng.
- **Tách component lớn:** trang chi tiết lớp của sinh viên từ 750 xuống còn khoảng 105 dòng; trang quản lý lớp của admin từ 503 xuống còn khoảng 380 dòng.
- **Cập nhật tài liệu:** viết lại README; `docs/API.md` có bảng 132 endpoint sinh từ mã nguồn kèm các sự kiện Socket.IO; cập nhật `docs/DATABASE.md`.

## Danh sách commit

| Commit | Nội dung |
|---|---|
| `8aa49a9` | Chấm quiz live phía server, ẩn đáp án |
| `0d3139d` | Bắt buộc JWT secret, giới hạn CORS, rate limit đăng nhập/OTP |
| `153521f` | Validate dữ liệu gửi lên, chặn mass assignment, sửa quyền sửa lớp |
| `fb64e4f` | Quên mật khẩu qua OTP |
| `40206d7` | Báo cáo KPI, cảnh báo bỏ học, xuất Excel |
| `a5562eb` | Kỳ thi online (tính giờ và chấm điểm phía server) |
| `24e13d3` | Nạp câu hỏi có sẵn vào quiz live |
| `3b4e6db` | Thông báo realtime |
| `3ae3ad1` | Tự xoá mật khẩu tạm hết hạn |
| `014b375` | Unit test backend |
| `f7da86c` | CI GitHub Actions |
| `28c050d` | Dữ liệu demo |
| `a84226a` | Tách các trang lớn thành component |
| `8db8758` | Cập nhật tài liệu và hướng dẫn triển khai |

## Đã kiểm tra / chưa kiểm tra

- ✅ 30/30 unit test backend đạt; frontend lint sạch và build thành công; migration sinh bằng `prisma migrate diff`.
- ⏳ **Chưa chạy end-to-end với database thật** (máy chưa có PostgreSQL). Các bước kiểm tra thủ công nằm trong `docs/HUONG_DAN_XU_LY.md`.
- ⏳ Branch chưa push lên repo nhóm vì tài khoản `dang9805` chưa có quyền ghi.

## Việc còn lại

- **Ghi hình buổi live:** cần Agora Cloud Recording (trả phí) và kho lưu file (S3…). Đã ghi sẵn các bước trong file hướng dẫn.
- **Nâng cấp thư viện `xlsx`:** bản trên npm có lỗ hổng đã công bố khi đọc file người dùng tải lên.
- **Chạy nhiều server:** rate limit, quiz live và thông báo đang lưu trong bộ nhớ của một server; nếu chạy nhiều instance cần chuyển sang Redis.
