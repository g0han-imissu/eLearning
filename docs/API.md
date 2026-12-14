# API Documentation — eLearning System

> **Lưu ý (12/2026):** bảng **Tổng hợp endpoints** và mục **Luồng nghiệp vụ mới** ở cuối file được cập nhật theo mã nguồn hiện tại và là nguồn chính xác nhất. Các ví dụ chi tiết bên dưới được viết ở giai đoạn đầu: vai trò `ADMIN` nay là `ORG_ADMIN`, và nhiều mục ghi *(planned)* đã được làm (xem bảng cuối).

## Thông tin chung

- **Base URL:** `http://localhost:4000/api`
- **Format:** JSON
- **Authentication:** Bearer Token (JWT)

### Cách xác thực

Sau khi đăng nhập, thêm token vào header của mọi request:
```
Authorization: Bearer <access_token>
```

### Cấu trúc response lỗi

```json
{
  "message": "Mô tả lỗi"
}
```

### Cấu trúc response danh sách (có phân trang)

```json
{
  "data": [...],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10
  }
}
```

### Query params phân trang (dùng cho tất cả GET danh sách)

| Param | Mặc định | Mô tả |
|-------|----------|-------|
| `page` | 1 | Số trang |
| `limit` | 10 | Số bản ghi mỗi trang (tối đa 100) |

---

## 1. Authentication

### POST /auth/register — Đăng ký tài khoản

**Không cần token**

**Request body:**
```json
{
  "email": "student@gmail.com",
  "password": "123456",
  "fullName": "Nguyen Van A",
  "phone": "0901234567"
}
```

**Response 201:**
```json
{
  "message": "Register success, waiting admin approval",
  "user": {
    "id": "clx1abc...",
    "email": "student@gmail.com",
    "status": "PENDING"
  }
}
```

**Lỗi:**
| Code | Mô tả |
|------|-------|
| 400 | Dữ liệu không hợp lệ (thiếu trường, email sai định dạng...) |
| 409 | Email đã tồn tại |

---

### POST /auth/login — Đăng nhập

**Không cần token**

**Request body:**
```json
{
  "email": "student@gmail.com",
  "password": "123456"
}
```

**Response 200:**
```json
{
  "accessToken": "eyJhbGci...",
  "user": {
    "id": "clx1abc...",
    "email": "student@gmail.com",
    "fullName": "Nguyen Van A",
    "roles": ["STUDENT"]
  }
}
```

**Lỗi:**
| Code | Mô tả |
|------|-------|
| 401 | Sai email hoặc mật khẩu |
| 403 | Tài khoản chưa được duyệt (status != ACTIVE) |

---

### POST /auth/logout — Đăng xuất *(planned)*

**Cần token**

**Response 200:**
```json
{ "message": "Logged out successfully" }
```

---

### POST /auth/refresh — Làm mới token *(planned)*

**Request body:**
```json
{ "refreshToken": "eyJhbGci..." }
```

**Response 200:**
```json
{ "accessToken": "eyJhbGci..." }
```

---

## 2. Users (ADMIN only)

### GET /users — Danh sách người dùng

**Cần token | Role: ADMIN**

**Response 200:**
```json
{
  "data": [
    {
      "id": "clx1abc...",
      "email": "student@gmail.com",
      "fullName": "Nguyen Van A",
      "phone": "0901234567",
      "status": "PENDING",
      "createdAt": "2025-01-01T00:00:00.000Z",
      "roles": [
        { "role": { "id": "...", "name": "STUDENT" } }
      ]
    }
  ],
  "meta": { "total": 50, "page": 1, "limit": 10, "totalPages": 5 }
}
```

---

### PATCH /users/:id/status — Cập nhật trạng thái người dùng

**Cần token | Role: ADMIN**

**Request body:**
```json
{ "status": "ACTIVE" }
```
> Giá trị hợp lệ: `PENDING`, `ACTIVE`, `INACTIVE`

**Response 200:** Trả về object user đã cập nhật

---

### PATCH /users/:id/roles — Gán role cho người dùng

**Cần token | Role: ADMIN**

**Request body:**
```json
{ "roleNames": ["TEACHER"] }
```
> Giá trị hợp lệ: `ADMIN`, `TEACHER`, `STUDENT`

**Response 200:**
```json
{ "message": "Roles updated" }
```

---

## 3. Learning

### GET /learning/programs — Danh sách chương trình đào tạo

**Cần token**

**Response 200:**
```json
{
  "data": [
    {
      "id": "clx1abc...",
      "code": "CNTT",
      "title": "Công nghệ thông tin",
      "description": "...",
      "createdAt": "2025-01-01T00:00:00.000Z"
    }
  ],
  "meta": { "total": 5, "page": 1, "limit": 10, "totalPages": 1 }
}
```

---

### GET /learning/programs/:id — Chi tiết chương trình *(planned)*

**Cần token**

**Response 200:** Trả về object program kèm danh sách courses

---

### POST /learning/programs — Tạo chương trình đào tạo

**Cần token | Role: ADMIN**

**Request body:**
```json
{
  "code": "CNTT",
  "title": "Công nghệ thông tin",
  "description": "Chương trình đào tạo kỹ sư CNTT"
}
```

**Response 201:** Trả về object program vừa tạo

---

### GET /learning/courses — Danh sách môn học

**Cần token**

**Response 200:**
```json
{
  "data": [
    {
      "id": "clx2...",
      "code": "WEB101",
      "title": "Lập trình Web",
      "program": { "id": "...", "title": "Công nghệ thông tin" },
      "createdAt": "2025-01-01T00:00:00.000Z"
    }
  ],
  "meta": { "total": 20, "page": 1, "limit": 10, "totalPages": 2 }
}
```

---

### GET /learning/courses/:id — Chi tiết môn học *(planned)*

**Cần token**

**Response 200:** Trả về object course kèm danh sách classes

---

### POST /learning/courses — Tạo môn học

**Cần token | Role: ADMIN**

**Request body:**
```json
{
  "programId": "clx1abc...",
  "code": "WEB101",
  "title": "Lập trình Web",
  "description": "Học HTML, CSS, JavaScript"
}
```

**Response 201:** Trả về object course vừa tạo

---

### GET /learning/classes — Danh sách lớp học

**Cần token**

**Response 200:**
```json
{
  "data": [
    {
      "id": "clx3...",
      "code": "WEB101-01",
      "title": "Lớp Web 01",
      "status": "OPEN",
      "startDate": "2025-02-01T00:00:00.000Z",
      "endDate": "2025-06-01T00:00:00.000Z",
      "course": { "id": "...", "title": "Lập trình Web" },
      "teacher": { "id": "...", "fullName": "Tran Thi B" },
      "_count": { "enrollments": 32 }
    }
  ],
  "meta": { "total": 15, "page": 1, "limit": 10, "totalPages": 2 }
}
```

---

### GET /learning/classes/:id — Chi tiết lớp học *(planned)*

**Cần token**

**Response 200:** Trả về object class kèm danh sách enrollments và live sessions

---

### POST /learning/classes — Tạo lớp học

**Cần token | Role: ADMIN, TEACHER**

**Request body:**
```json
{
  "courseId": "clx2...",
  "teacherId": "clx_teacher...",
  "code": "WEB101-01",
  "title": "Lớp Web 01",
  "startDate": "2025-02-01T00:00:00.000Z",
  "endDate": "2025-06-01T00:00:00.000Z"
}
```
> Teacher chỉ được tạo lớp cho chính mình (teacherId tự động = id của teacher)

**Response 201:** Trả về object class vừa tạo

---

### POST /learning/enrollments — Đăng ký lớp học

**Cần token | Role: ADMIN, STUDENT**

**Request body:**
```json
{ "classId": "clx3..." }
```
> Student không cần truyền `studentId`, hệ thống tự lấy từ token

**Response 201:**
```json
{
  "id": "clx4...",
  "classId": "clx3...",
  "studentId": "clx_student...",
  "status": "ENROLLED",
  "progress": 0,
  "avgScore": 0
}
```

---

## 4. Content

### GET /content/lectures — Danh sách bài giảng

**Cần token**

**Response 200:**
```json
{
  "data": [
    {
      "id": "clx5...",
      "title": "Bài giảng HTML cơ bản",
      "isPublished": true,
      "course": { "id": "...", "title": "Lập trình Web" },
      "owner": { "id": "...", "fullName": "Tran Thi B" },
      "modules": [
        {
          "id": "...",
          "title": "Chương 1: Giới thiệu HTML",
          "orderIndex": 1,
          "contents": [
            { "id": "...", "title": "Video giới thiệu", "type": "VIDEO", "orderIndex": 1 },
            { "id": "...", "title": "Bài tập 1", "type": "QUIZ", "orderIndex": 2 }
          ]
        }
      ]
    }
  ],
  "meta": { "total": 8, "page": 1, "limit": 10, "totalPages": 1 }
}
```

---

### GET /content/lectures/:id — Chi tiết bài giảng *(planned)*

**Cần token**

**Response 200:** Trả về bài giảng đầy đủ kèm video/document/quiz

---

### POST /content/lectures — Tạo bài giảng

**Cần token | Role: ADMIN, TEACHER**

**Request body:**
```json
{
  "courseId": "clx2...",
  "title": "Bài giảng HTML cơ bản",
  "description": "Học các thẻ HTML cơ bản"
}
```

**Response 201:** Trả về object lecture vừa tạo

---

### POST /content/modules — Tạo module trong bài giảng

**Cần token | Role: ADMIN, TEACHER**

**Request body:**
```json
{
  "lectureId": "clx5...",
  "title": "Chương 1: Giới thiệu HTML",
  "description": "...",
  "orderIndex": 1
}
```

**Response 201:** Trả về object module vừa tạo

---

### POST /content/contents — Tạo nội dung trong module

**Cần token | Role: ADMIN, TEACHER**

**Request body (Video):**
```json
{
  "moduleId": "clx6...",
  "type": "VIDEO",
  "title": "Video giới thiệu HTML",
  "orderIndex": 1,
  "payload": {
    "videoUrl": "https://youtube.com/...",
    "provider": "youtube",
    "durationSecond": 600
  }
}
```

**Request body (Document):**
```json
{
  "moduleId": "clx6...",
  "type": "DOCUMENT",
  "title": "Slide bài giảng",
  "orderIndex": 2,
  "payload": {
    "fileUrl": "https://storage.example.com/slide.pdf",
    "fileType": "pdf",
    "fileSize": 2048
  }
}
```

**Request body (Quiz):**
```json
{
  "moduleId": "clx6...",
  "type": "QUIZ",
  "title": "Kiểm tra chương 1",
  "orderIndex": 3,
  "payload": {
    "title": "Quiz HTML cơ bản",
    "timeLimitMin": 30,
    "passScore": 60
  }
}
```

**Response 201:** Trả về object content vừa tạo

---

### POST /content/quizzes/:quizId/questions — Thêm câu hỏi vào quiz *(planned)*

**Cần token | Role: ADMIN, TEACHER**

**Request body:**
```json
{
  "content": "HTML viết tắt của gì?",
  "orderIndex": 1,
  "score": 1,
  "answers": [
    { "content": "HyperText Markup Language", "isCorrect": true, "orderIndex": 1 },
    { "content": "High Tech Modern Language", "isCorrect": false, "orderIndex": 2 },
    { "content": "Home Tool Markup Language", "isCorrect": false, "orderIndex": 3 }
  ]
}
```

**Response 201:** Trả về câu hỏi kèm đáp án

---

## 5. Live Session

### GET /live/sessions/:classId — Danh sách buổi học trực tiếp của lớp

**Cần token**

**Path param:** `classId` — ID của lớp học

**Response 200:**
```json
{
  "data": [
    {
      "id": "clx7...",
      "title": "Buổi học 1: Giới thiệu môn học",
      "meetingUrl": "https://meet.google.com/abc-xyz",
      "startAt": "2025-02-10T07:00:00.000Z",
      "endAt": "2025-02-10T09:00:00.000Z",
      "_count": { "attendances": 28 }
    }
  ],
  "meta": { "total": 10, "page": 1, "limit": 10, "totalPages": 1 }
}
```

---

### POST /live/sessions — Tạo buổi học trực tiếp

**Cần token | Role: ADMIN, TEACHER**

**Request body:**
```json
{
  "classId": "clx3...",
  "title": "Buổi học 1: Giới thiệu môn học",
  "description": "...",
  "meetingUrl": "https://meet.google.com/abc-xyz",
  "startAt": "2025-02-10T07:00:00.000Z",
  "endAt": "2025-02-10T09:00:00.000Z"
}
```

**Response 201:** Trả về object session vừa tạo

---

### POST /live/attendance — Điểm danh sinh viên

**Cần token | Role: ADMIN, TEACHER**

**Request body:**
```json
{
  "sessionId": "clx7...",
  "userId": "clx_student...",
  "status": "PRESENT",
  "joinedAt": "2025-02-10T07:05:00.000Z",
  "durationMin": 110
}
```
> Giá trị `status`: `PRESENT`, `ABSENT`, `LATE`

**Response 200:** Trả về object attendance đã cập nhật

---

### GET /live/sessions/:sessionId/attendance — Danh sách điểm danh *(planned)*

**Cần token | Role: ADMIN, TEACHER**

**Response 200:**
```json
{
  "data": [
    {
      "userId": "...",
      "status": "PRESENT",
      "joinedAt": "2025-02-10T07:05:00.000Z",
      "durationMin": 110,
      "user": { "id": "...", "fullName": "Nguyen Van A", "email": "..." }
    }
  ]
}
```

---

## 6. Student

### GET /student/me — Thông tin cá nhân sinh viên

**Cần token | Role: STUDENT**

**Response 200:**
```json
{
  "id": "clx_student...",
  "email": "student@gmail.com",
  "fullName": "Nguyen Van A",
  "phone": "0901234567",
  "avatarUrl": null,
  "status": "ACTIVE",
  "enrollments": [
    {
      "id": "...",
      "status": "IN_PROGRESS",
      "progress": 45.5,
      "avgScore": 72.0,
      "class": {
        "id": "...",
        "title": "Lớp Web 01",
        "course": { "title": "Lập trình Web" }
      }
    }
  ]
}
```

---

### GET /student/progress — Tiến độ học tập tổng quan

**Cần token | Role: STUDENT**

**Response 200:**
```json
{
  "kpi": {
    "totalClasses": 4,
    "completedClasses": 1,
    "avgProgress": 52.25,
    "avgScore": 68.5
  },
  "enrollments": [
    {
      "id": "...",
      "status": "IN_PROGRESS",
      "progress": 45.5,
      "avgScore": 72.0,
      "class": { "id": "...", "title": "Lớp Web 01" }
    }
  ]
}
```

---

### POST /student/quizzes/:quizId/submit — Nộp bài quiz *(planned)*

**Cần token | Role: STUDENT**

**Request body:**
```json
{
  "answers": [
    { "questionId": "q1...", "answerId": "a1..." },
    { "questionId": "q2...", "answerId": "a3..." }
  ]
}
```

**Response 200:**
```json
{
  "score": 8.0,
  "totalScore": 10.0,
  "passed": true,
  "correctCount": 8,
  "totalQuestions": 10
}
```

---

### GET /student/quizzes/:quizId/result — Kết quả quiz *(planned)*

**Cần token | Role: STUDENT**

**Response 200:** Trả về kết quả bài làm kèm đáp án đúng

---

## 7. Upload

> **Lưu ý:** Upload endpoint phải gọi **trước** khi tạo content. Lấy URL từ response rồi mới gọi `POST /content/contents`.

### POST /upload/video — Upload video lên Cloudinary

**Cần token | Role: ADMIN, TEACHER**

**Request:** `multipart/form-data`, field tên `file`

> Định dạng cho phép: `mp4`, `webm`, `mov` — tối đa 500MB

**Response 200:**
```json
{
  "url": "https://res.cloudinary.com/your_cloud/video/upload/elearning/videos/abc123.mp4",
  "publicId": "elearning/videos/abc123",
  "durationSecond": 360,
  "provider": "cloudinary"
}
```

---

### POST /upload/document — Upload tài liệu lên Cloudinary

**Cần token | Role: ADMIN, TEACHER**

**Request:** `multipart/form-data`, field tên `file`

> Định dạng cho phép: `pdf`, `doc`, `docx` — tối đa 20MB

**Response 200:**
```json
{
  "url": "https://res.cloudinary.com/your_cloud/raw/upload/elearning/documents/abc123.pdf",
  "publicId": "elearning/documents/abc123",
  "fileType": "application/pdf",
  "fileSize": 204800,
  "provider": "cloudinary"
}
```

---

### POST /upload/image — Upload ảnh lên Cloudinary

**Cần token**

**Request:** `multipart/form-data`, field tên `file`

> Định dạng cho phép: `jpg`, `png`, `webp` — tối đa 5MB. Ảnh tự động resize tối đa 800px.

**Response 200:**
```json
{
  "url": "https://res.cloudinary.com/your_cloud/image/upload/elearning/images/abc123.jpg",
  "publicId": "elearning/images/abc123",
  "provider": "cloudinary"
}
```

---

### Luồng upload video hoàn chỉnh

```
Bước 1: POST /api/upload/video  → nhận { url, durationSecond }
Bước 2: POST /api/content/contents với payload:
{
  "type": "VIDEO",
  "payload": {
    "videoUrl": "<url từ bước 1>",
    "durationSecond": <durationSecond từ bước 1>,
    "provider": "cloudinary"
  }
}
```

---

## 8. Teacher

### GET /teacher/classes — Danh sách lớp đang dạy

**Cần token | Role: TEACHER, ADMIN**

**Response 200:**
```json
[
  {
    "id": "clx3...",
    "code": "WEB101-01",
    "title": "Lớp Web 01",
    "status": "OPEN",
    "course": {
      "title": "Lập trình Web",
      "program": { "title": "Công nghệ thông tin" }
    },
    "_count": {
      "enrollments": 32,
      "liveSessions": 10
    }
  }
]
```

---

### GET /teacher/classes/:classId/students — Danh sách sinh viên trong lớp

**Cần token | Role: TEACHER, ADMIN**

**Response 200:**
```json
{
  "classId": "clx3...",
  "metrics": {
    "totalStudents": 32,
    "completedStudents": 5,
    "inProgressStudents": 20,
    "avgProgress": 48.2,
    "avgScore": 65.4
  },
  "enrollments": [
    {
      "id": "...",
      "status": "IN_PROGRESS",
      "progress": 60.0,
      "avgScore": 75.0,
      "student": {
        "id": "...",
        "email": "student@gmail.com",
        "fullName": "Nguyen Van A",
        "status": "ACTIVE"
      }
    }
  ]
}
```

---

## Tổng hợp endpoints (cập nhật 12/2026, sinh từ mã nguồn)

Base `/api`. Mọi endpoint (trừ Public) cần `Authorization: Bearer <accessToken>`; dữ liệu tự động giới hạn trong tổ chức của người gọi (trừ `/platform`).
Vai trò: `SUPER_ADMIN` (quản trị nền tảng), `ORG_ADMIN` (quản trị tổ chức), `TEACHER`, `STUDENT`.
Ghi chú "Đã đăng nhập": mọi vai trò; service kiểm tra thêm quyền sở hữu (ví dụ GV chỉ sửa lớp/bài giảng của mình).

| Method | Endpoint | Vai trò |
|--------|----------|---------|
| POST | /organization-registrations | Public (rate limit) |
| POST | /auth/register | Public (rate limit) |
| GET | /auth/verify-email | Public (rate limit) |
| POST | /auth/activate | Public (rate limit) |
| POST | /auth/login | Public (rate limit) |
| POST | /auth/refresh | Public (rate limit) |
| POST | /auth/forgot-password | Public (rate limit) |
| POST | /auth/reset-password | Public (rate limit) |
| POST | /auth/logout | Đã đăng nhập |
| POST | /auth/first-password | Đã đăng nhập (rate limit) |
| POST | /auth/change-password/request | Đã đăng nhập (rate limit) |
| POST | /auth/change-password/confirm | Đã đăng nhập (rate limit) |
| PATCH | /auth/profile | Đã đăng nhập |
| GET | /users | ORG_ADMIN |
| POST | /users | ORG_ADMIN |
| GET | /users/import-template | ORG_ADMIN |
| POST | /users/import | ORG_ADMIN |
| GET | /users/import-jobs | ORG_ADMIN |
| GET | /users/import-jobs/:id | ORG_ADMIN |
| GET | /users/import-jobs/:id/credentials | ORG_ADMIN |
| DELETE | /users/import-jobs/:id/credentials | ORG_ADMIN |
| POST | /users/import-jobs/:id/rollback | ORG_ADMIN |
| PATCH | /users/:id/status | ORG_ADMIN |
| PATCH | /users/:id/roles | ORG_ADMIN |
| GET | /learning/programs | Đã đăng nhập |
| POST | /learning/programs | ORG_ADMIN |
| GET | /learning/programs/:id | Đã đăng nhập |
| PATCH | /learning/programs/:id | ORG_ADMIN |
| DELETE | /learning/programs/:id | ORG_ADMIN |
| GET | /learning/courses | Đã đăng nhập |
| POST | /learning/courses | ORG_ADMIN |
| GET | /learning/courses/:id | Đã đăng nhập |
| GET | /learning/courses/:id/teachers | ORG_ADMIN |
| PATCH | /learning/courses/:id | ORG_ADMIN |
| DELETE | /learning/courses/:id | ORG_ADMIN |
| GET | /learning/classes | Đã đăng nhập |
| POST | /learning/classes | ORG_ADMIN, TEACHER |
| GET | /learning/classes/:id | Đã đăng nhập |
| PATCH | /learning/classes/:id | ORG_ADMIN, TEACHER |
| DELETE | /learning/classes/:id | ORG_ADMIN |
| POST | /learning/enrollments | ORG_ADMIN, STUDENT |
| GET | /content/lectures | Đã đăng nhập |
| POST | /content/lectures | ORG_ADMIN, TEACHER |
| GET | /content/lectures/:id | Đã đăng nhập |
| PATCH | /content/lectures/:id | ORG_ADMIN, TEACHER |
| DELETE | /content/lectures/:id | ORG_ADMIN, TEACHER |
| POST | /content/modules | ORG_ADMIN, TEACHER |
| GET | /content/modules/:id | Đã đăng nhập |
| PATCH | /content/modules/:id | ORG_ADMIN, TEACHER |
| DELETE | /content/modules/:id | ORG_ADMIN, TEACHER |
| POST | /content/contents | ORG_ADMIN, TEACHER |
| GET | /content/contents/:id | Đã đăng nhập |
| PATCH | /content/contents/:id | ORG_ADMIN, TEACHER |
| DELETE | /content/contents/:id | ORG_ADMIN, TEACHER |
| GET | /live/sessions/:classId | Đã đăng nhập |
| POST | /live/sessions | ORG_ADMIN, TEACHER |
| POST | /live/sessions/:sessionId/join | Đã đăng nhập |
| GET | /live/sessions/:sessionId/participants | Đã đăng nhập |
| POST | /live/attendance | ORG_ADMIN, TEACHER |
| GET | /student/me | STUDENT |
| GET | /student/progress | STUDENT |
| GET | /student/enrollments | STUDENT |
| POST | /student/join | STUDENT |
| PATCH | /student/progress | STUDENT |
| GET | /student/classes/:classId/overview | STUDENT |
| GET | /student/classes/:classId/contents | STUDENT |
| GET | /student/classes/:classId/contents/:contentId/document-preview | STUDENT |
| POST | /student/classes/:classId/contents/:contentId/progress | STUDENT |
| GET | /student/classes/:classId/quizzes | STUDENT |
| GET | /student/classes/:classId/live-quiz-results | STUDENT |
| GET | /student/quiz-attempts/:attemptId | STUDENT |
| POST | /student/classes/:classId/quizzes/:quizId/attempts | STUDENT |
| PUT | /student/quiz-attempts/:attemptId/draft | STUDENT |
| POST | /student/quiz-attempts/:attemptId/submit | STUDENT |
| GET | /student/classes/:classId/assignments | STUDENT |
| POST | /student/classes/:classId/assignments/:assignmentId/submissions | STUDENT |
| GET | /student/classes/:classId/grades | STUDENT |
| GET | /student/classes/:classId/members | STUDENT |
| GET | /student/classes/:classId/announcements | STUDENT |
| POST | /student/classes/:classId/announcements/:announcementId/read | STUDENT |
| GET | /student/classes/:classId/resources | STUDENT |
| GET | /teacher/reports/overview | TEACHER, ORG_ADMIN |
| GET | /teacher/classes/:classId/report | TEACHER, ORG_ADMIN |
| GET | /teacher/classes/:classId/report.xlsx | TEACHER, ORG_ADMIN |
| GET | /teacher/classes/:classId/assignments | TEACHER, ORG_ADMIN |
| POST | /teacher/classes/:classId/assignments | TEACHER, ORG_ADMIN |
| PATCH | /teacher/classes/:classId/assignments/:assignmentId | TEACHER, ORG_ADMIN |
| DELETE | /teacher/classes/:classId/assignments/:assignmentId | TEACHER, ORG_ADMIN |
| GET | /teacher/classes/:classId/assignments/:assignmentId/submissions | TEACHER, ORG_ADMIN |
| PATCH | /teacher/classes/:classId/submissions/:submissionId | TEACHER, ORG_ADMIN |
| GET | /teacher/classes/:classId/announcements | TEACHER, ORG_ADMIN |
| POST | /teacher/classes/:classId/announcements | TEACHER, ORG_ADMIN |
| DELETE | /teacher/classes/:classId/announcements/:announcementId | TEACHER, ORG_ADMIN |
| PATCH | /teacher/classes/:classId/quizzes/:quizId/settings | TEACHER, ORG_ADMIN |
| GET | /teacher/profile | TEACHER, ORG_ADMIN |
| GET | /teacher/my-courses | TEACHER, ORG_ADMIN |
| PUT | /teacher/my-courses | TEACHER, ORG_ADMIN |
| GET | /teacher/classes | TEACHER, ORG_ADMIN |
| GET | /teacher/classes/:classId/students | TEACHER, ORG_ADMIN |
| GET | /teacher/classes/:classId/requests | TEACHER, ORG_ADMIN |
| POST | /teacher/classes/:classId/requests | TEACHER, ORG_ADMIN |
| POST | /upload/video | ORG_ADMIN, TEACHER |
| POST | /upload/document | ORG_ADMIN, TEACHER |
| POST | /upload/image | Đã đăng nhập |
| POST | /upload/file | Đã đăng nhập |
| GET | /quizzes | ORG_ADMIN, TEACHER |
| GET | /quizzes/:id | ORG_ADMIN, TEACHER |
| GET | /quizzes/:id/attempts | ORG_ADMIN, TEACHER |
| PUT | /quizzes/:id/questions | ORG_ADMIN, TEACHER |
| PATCH | /quizzes/:id | ORG_ADMIN, TEACHER |
| POST | /quizzes/questions | ORG_ADMIN, TEACHER |
| PATCH | /quizzes/questions/:id | ORG_ADMIN, TEACHER |
| DELETE | /quizzes/questions/:id | ORG_ADMIN, TEACHER |
| POST | /quizzes/answers | ORG_ADMIN, TEACHER |
| PATCH | /quizzes/answers/:id | ORG_ADMIN, TEACHER |
| DELETE | /quizzes/answers/:id | ORG_ADMIN, TEACHER |
| GET | /messages/conversations | Đã đăng nhập |
| POST | /messages/conversations | Đã đăng nhập |
| GET | /messages/conversations/:id/messages | Đã đăng nhập |
| POST | /messages/conversations/:id/messages | Đã đăng nhập |
| POST | /messages/conversations/:id/read | Đã đăng nhập |
| GET | /messages/unread-count | Đã đăng nhập |
| GET | /messages/contacts | Đã đăng nhập |
| GET | /platform/organization-registrations | SUPER_ADMIN |
| GET | /platform/organization-registrations/:id | SUPER_ADMIN |
| POST | /platform/organization-registrations/:id/approve | SUPER_ADMIN |
| POST | /platform/organization-registrations/:id/reject | SUPER_ADMIN |
| GET | /platform/organizations | SUPER_ADMIN |
| GET | /platform/organizations/:id | SUPER_ADMIN |
| PATCH | /platform/organizations/:id/suspend | SUPER_ADMIN |
| PATCH | /platform/organizations/:id/activate | SUPER_ADMIN |
| GET | /platform/stats | SUPER_ADMIN |

Body của các endpoint ghi (learning, content, quizzes, live) được kiểm tra bằng Zod; **trường lạ bị loại bỏ** (không thể tự gửi `organizationId`, `ownerId`, `quizId`…). Lỗi kiểm tra trả `400 { "message": "<field>: <lỗi>" }`. Vượt giới hạn tần suất trả `429` kèm header `Retry-After`.

---

## Luồng nghiệp vụ mới

### Quên mật khẩu
1. `POST /auth/forgot-password` `{ email }` — luôn trả cùng một thông báo (không lộ email nào tồn tại). Gửi OTP 6 số, hiệu lực 10 phút.
2. `POST /auth/reset-password` `{ email, otp, newPassword }` — sai OTP một lần là mã bị huỷ; thành công thì đăng xuất mọi thiết bị.

### Kỳ thi / quiz trong bài giảng (server chấm)
- GV soạn: `GET /quizzes/:id` (có đáp án, chỉ chủ bài giảng / ORG_ADMIN) → `PATCH /quizzes/:id` (cài đặt: `title, timeLimitMin, passScore, deadline, maxAttempts, shuffleQuestions, showAnswers`) → `PUT /quizzes/:id/questions` `{ questions: [{ id?, content, score, answers: [{ id?, content, isCorrect }] }] }` (lưu cả bộ, giữ id câu cũ).
- SV làm bài:
  1. `POST /student/classes/:classId/quizzes/:quizId/attempts` → `{ attemptId, expiresAt, quiz, questions }` — câu hỏi **không** có `isCorrect`, có thể đã xáo; nếu còn lượt làm dở thì trả lại lượt đó (`resumed: true`).
  2. `PUT /student/quiz-attempts/:attemptId/draft` `{ answers: [{ questionId, answerId }], focusLostCount }` — lưu nháp.
  3. `POST /student/quiz-attempts/:attemptId/submit` (cùng body) → `{ scorePercent, passed, earnedScore, totalScore }`. Nộp sau `expiresAt` + 30 giây bị từ chối và bài được chốt với nháp đã lưu.
- Thống kê: `GET /quizzes` (danh sách + tỉ lệ đạt, điểm TB, số lượt nghi vấn), `GET /quizzes/:id/attempts` (từng lượt, thời gian làm, số lần rời tab; ≥ 3 lần = nghi vấn).
- Endpoint cũ `POST /student/quiz-submit` và `POST /student/live-quiz-results` **đã bị gỡ** (cho phép gửi điểm tuỳ ý).

### Báo cáo & KPI
- `GET /teacher/classes/:classId/report` — từng SV: `progress, avgQuizScore, avgLiveQuiz, avgAssignment, attendance, lastActiveAt, riskLevel (LOW|MEDIUM|HIGH), riskReasons`.
- `GET /teacher/classes/:classId/report.xlsx` — file Excel 3 sheet: Bảng điểm, Điểm danh, Tổng quan.
- `GET /teacher/reports/overview` — tóm tắt mọi lớp (GV: lớp của mình; ORG_ADMIN: cả tổ chức).
- Mức nguy cơ: đếm dấu hiệu (tiến độ < 40%, quiz < 50%, tham gia live < 60%, không hoạt động > 14 ngày); 1 dấu hiệu = MEDIUM, ≥ 2 = HIGH.

### Socket.IO (cùng host, `auth: { token }`)
| Sự kiện | Chiều | Mô tả |
|---|---|---|
| `join-room` `{ sessionId }` | client → server | Vào phòng live (server kiểm tra ghi danh / giảng viên) |
| `quiz:launch` `{ quiz }` | GV → server | Chỉ TEACHER/ORG_ADMIN trong phòng. Server giữ đáp án |
| `quiz:launched` | server → SV | Quiz **không** có `isCorrect` |
| `quiz:submit` `{ selections: [index…] }` | SV → server | Server chấm, mỗi SV nộp 1 lần, đúng thời gian |
| `quiz:graded` | server → SV | Điểm của chính SV |
| `quiz:result` | server → GV | Kết quả từng SV (chỉ gửi cho GV/admin) |
| `quiz:end` / `quiz:ended` | GV → server → phòng | Kết thúc quiz |
| `quiz:error` | server → client | Lỗi (không có quyền, hết giờ, quiz không hợp lệ) |
| `notification` | server → user | Thông báo realtime: `{ type, title, body, link }`, type là ASSIGNMENT, ANNOUNCEMENT, GRADED hoặc LIVE |
| `message:new`, `message:seen` | server → user | Chat |
