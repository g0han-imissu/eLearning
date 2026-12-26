// Dữ liệu mẫu để demo / chấm đồ án. Chạy sau `npm run seed` (cần role):
//   npm run seed:demo
// Idempotent: nếu tổ chức demo đã tồn tại thì bỏ qua. Xoá: npm run seed:demo -- --reset
import pkg from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
  console.error("Không chạy seed demo trên production (thêm --force nếu thật sự muốn).");
  process.exit(1);
}

const { PrismaClient } = pkg;
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const ORG_SLUG = "demo";
const PASSWORD = "Demo@123";
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n) => new Date(Date.now() - n * DAY);
const daysFromNow = (n) => new Date(Date.now() + n * DAY);

const SAMPLE_VIDEO = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";
const SAMPLE_PDF = "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";

async function reset() {
  const org = await prisma.organization.findUnique({ where: { slug: ORG_SLUG } });
  if (!org) return console.log("Không có dữ liệu demo để xoá.");
  // Xoá theo thứ tự phụ thuộc (các bảng con cascade theo class/lecture/user)
  await prisma.class.deleteMany({ where: { organizationId: org.id } });
  await prisma.lecture.deleteMany({ where: { organizationId: org.id } });
  await prisma.course.deleteMany({ where: { organizationId: org.id } });
  await prisma.program.deleteMany({ where: { organizationId: org.id } });
  await prisma.enrollment.deleteMany({ where: { organizationId: org.id } });
  await prisma.conversation.deleteMany({ where: { organizationId: org.id } });
  await prisma.importJob.deleteMany({ where: { organizationId: org.id } });
  await prisma.user.deleteMany({ where: { organizationId: org.id } });
  await prisma.organization.delete({ where: { id: org.id } });
  console.log("Đã xoá tổ chức demo.");
}

async function createQuizWithQuestions(moduleId, orderIndex, quizConfig, bank) {
  const content = await prisma.content.create({
    data: {
      moduleId,
      type: "QUIZ",
      title: quizConfig.title,
      orderIndex,
      quiz: { create: quizConfig },
    },
    include: { quiz: true },
  });
  const quiz = content.quiz;
  const questionRows = [];
  for (const [qi, [qText, answers, correct]] of bank.entries()) {
    const q = await prisma.question.create({
      data: {
        quizId: quiz.id,
        content: qText,
        orderIndex: qi,
        score: 1,
        answers: {
          create: answers.map((a, ai) => ({ content: a, isCorrect: ai === correct, orderIndex: ai })),
        },
      },
      include: { answers: true },
    });
    questionRows.push(q);
  }
  return { quiz, questionRows };
}

// Bài làm mẫu: nCorrect câu đầu đúng, còn lại sai
const answerSet = (questionRows, nCorrect) => questionRows.map((q, i) => ({
  questionId: q.id,
  answerId: q.answers.find((a) => a.isCorrect === (i < nCorrect)).id,
}));

// Đánh dấu hoàn thành `count` nội dung đầu tiên của lớp rồi tính tiến độ từ đó, để số trên dashboard
// khớp với trang học. Quiz chỉ được tính khi sinh viên có bài nộp (attemptedQuizId).
async function completeLessons({ classId, studentId, count, attemptedQuizId, activeAt }) {
  const contents = await prisma.content.findMany({
    where: { module: { lecture: { classId, isPublished: true } } },
    orderBy: [{ module: { orderIndex: "asc" } }, { orderIndex: "asc" }],
    include: { video: true, quiz: true },
  });
  const quizzes = contents.filter((c) => c.quiz && c.quiz.id === attemptedQuizId);
  const lessons = contents.filter((c) => c.type !== "QUIZ");
  const finished = [...quizzes, ...lessons].slice(0, count);
  await prisma.contentProgress.createMany({
    data: finished.map((c) => ({
      contentId: c.id, studentId, completed: true, updatedAt: activeAt,
      lastPositionSec: c.type === "VIDEO" ? c.video.durationSecond ?? 0 : c.type === "DOCUMENT" ? 300 : 0,
    })),
  });
  const progress = Math.round((finished.length / contents.length) * 10000) / 100;
  await prisma.enrollment.update({ where: { classId_studentId: { classId, studentId } }, data: { progress } });
}

async function main() {
  if (process.argv.includes("--reset")) return reset();

  if (await prisma.organization.findUnique({ where: { slug: ORG_SLUG } })) {
    console.log("Tổ chức demo đã tồn tại — bỏ qua. (Dùng --reset để xoá rồi chạy lại.)");
    return;
  }

  const roles = Object.fromEntries((await prisma.role.findMany()).map((r) => [r.name, r.id]));
  for (const r of ["ORG_ADMIN", "TEACHER", "STUDENT"]) {
    if (!roles[r]) throw new Error(`Thiếu role ${r}. Chạy "npm run seed" trước.`);
  }

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const org = await prisma.organization.create({
    data: { name: "Trường Demo LMS", slug: ORG_SLUG, code: "DEMO", status: "ACTIVE" },
  });

  const mkUser = async (role, email, fullName, extra = {}) => {
    const user = await prisma.user.create({
      data: { organizationId: org.id, email, fullName, passwordHash, status: "ACTIVE", ...extra },
    });
    await prisma.userRole.create({ data: { userId: user.id, roleId: roles[role] } });
    return user;
  };

  await mkUser("ORG_ADMIN", "admin@demo.lms", "Quản trị Demo");
  const gv1 = await mkUser("TEACHER", "gv1@demo.lms", "Trần Thị Giảng", {
    specialization: "Công nghệ Web",
    bio: "Giảng viên bộ môn Công nghệ phần mềm — chuyên sâu React, Node.js và kiến trúc Web hiện đại.",
  });
  const gv2 = await mkUser("TEACHER", "gv2@demo.lms", "Lê Văn Dạy", {
    specialization: "Cơ sở dữ liệu",
    bio: "Giảng viên bộ môn Hệ thống thông tin — chuyên gia thiết kế CSDL quan hệ và tối ưu hóa SQL.",
  });

  const studentNames = ["Nguyễn Văn An", "Phạm Thị Bình", "Hoàng Minh Châu", "Đỗ Thu Dung", "Vũ Quốc Em", "Bùi Lan Giang"];
  const students = [];
  for (const [i, name] of studentNames.entries()) {
    students.push(await mkUser("STUDENT", `sv${i + 1}@demo.lms`, name, { userCode: `SV00${i + 1}` }));
  }

  const program = await prisma.program.create({
    data: { organizationId: org.id, code: "CNTT", title: "Công nghệ thông tin", description: "Chương trình kỹ sư CNTT" },
  });
  const course = await prisma.course.create({
    data: { organizationId: org.id, programId: program.id, code: "IT3080", title: "Công nghệ Web", description: "HTML5, CSS3, JavaScript, React & Node.js" },
  });
  const course2 = await prisma.course.create({
    data: { organizationId: org.id, programId: program.id, code: "IT3090", title: "Cơ sở dữ liệu", description: "Mô hình ERD, SQL, Chuẩn hóa & Indexing" },
  });
  await prisma.teacherCourse.createMany({
    data: [
      { teacherId: gv1.id, courseId: course.id },
      { teacherId: gv2.id, courseId: course2.id },
    ],
  });

  const cls = await prisma.class.create({
    data: {
      organizationId: org.id, courseId: course.id, teacherId: gv1.id,
      code: "WEB01", title: "Công nghệ Web — Nhóm 1", status: "OPEN",
      startDate: daysAgo(30), endDate: daysFromNow(60),
    },
  });
  const cls2 = await prisma.class.create({
    data: {
      organizationId: org.id, courseId: course2.id, teacherId: gv2.id,
      code: "CSDL01", title: "Cơ sở dữ liệu — Nhóm 1", status: "OPEN",
      startDate: daysAgo(20), endDate: daysFromNow(70),
    },
  });

  // ── Ghi danh WEB01 (6 SV — đủ mức nguy cơ) ───────────────────────────────
  // Tiến độ được tính ở dưới bằng completeLessons, không ghi số cố định
  for (const s of students) {
    await prisma.enrollment.create({
      data: { organizationId: org.id, classId: cls.id, studentId: s.id, status: "IN_PROGRESS" },
    });
  }

  // ── Ghi danh CSDL01 (sv1..sv4) ───────────────────────────────────────────
  for (const s of students.slice(0, 4)) {
    await prisma.enrollment.create({
      data: { organizationId: org.id, classId: cls2.id, studentId: s.id, status: "IN_PROGRESS" },
    });
  }

  // =========================================================================
  // LỚP WEB01: 4 CHƯƠNG BÀI GIẢNG, 2 QUIZ, 4 BÀI TẬP, 3 THÔNG BÁO
  // =========================================================================
  const lecture = await prisma.lecture.create({
    data: { organizationId: org.id, courseId: course.id, classId: cls.id, ownerId: gv1.id, title: "Bài giảng Công nghệ Web Full-Stack", isPublished: true },
  });

  const ch1 = await prisma.module.create({ data: { lectureId: lecture.id, title: "Chương 1: HTML5 & CSS3 Hiện đại", orderIndex: 1 } });
  const ch2 = await prisma.module.create({ data: { lectureId: lecture.id, title: "Chương 2: JavaScript ES6+ & DOM", orderIndex: 2 } });
  const ch3 = await prisma.module.create({ data: { lectureId: lecture.id, title: "Chương 3: React & Xây dựng SPA", orderIndex: 3 } });
  const ch4 = await prisma.module.create({ data: { lectureId: lecture.id, title: "Chương 4: Backend Node.js & REST API", orderIndex: 4 } });

  // Chương 1
  await prisma.content.create({
    data: { moduleId: ch1.id, type: "VIDEO", title: "Bài 1.1: Cấu trúc ngữ nghĩa HTML5", orderIndex: 1, video: { create: { videoUrl: SAMPLE_VIDEO, provider: "external", durationSecond: 420 } } },
  });
  await prisma.content.create({
    data: { moduleId: ch1.id, type: "DOCUMENT", title: "Bài 1.2: Slide CSS Flexbox & Grid Layout", orderIndex: 2, document: { create: { fileUrl: SAMPLE_PDF, fileType: "application/pdf" } } },
  });
  await prisma.content.create({
    data: { moduleId: ch1.id, type: "VIDEO", title: "Bài 1.3: Responsive Design với Tailwind CSS", orderIndex: 3, video: { create: { videoUrl: SAMPLE_VIDEO, provider: "external", durationSecond: 540 } } },
  });

  // Chương 2
  await prisma.content.create({
    data: { moduleId: ch2.id, type: "VIDEO", title: "Bài 2.1: ES6+, Promise & Async/Await", orderIndex: 1, video: { create: { videoUrl: SAMPLE_VIDEO, provider: "external", durationSecond: 600 } } },
  });
  await prisma.content.create({
    data: { moduleId: ch2.id, type: "DOCUMENT", title: "Bài 2.2: Tài liệu thao tác DOM & Events", orderIndex: 2, document: { create: { fileUrl: SAMPLE_PDF, fileType: "application/pdf" } } },
  });
  const jsBank = [
    ["Từ khoá nào khai báo hằng trong JavaScript?", ["var", "let", "const", "static"], 2],
    ["typeof null trả về gì?", ["\"null\"", "\"object\"", "\"undefined\"", "\"number\""], 1],
    ["Phương thức nào thêm phần tử vào cuối mảng?", ["push()", "pop()", "shift()", "concat()"], 0],
    ["=== khác == ở điểm nào?", ["Không khác", "So sánh cả kiểu dữ liệu", "Chỉ dùng cho số", "Chỉ dùng cho chuỗi"], 1],
  ];
  const { quiz, questionRows } = await createQuizWithQuestions(
    ch2.id,
    3,
    { title: "Kiểm tra giữa kỳ JavaScript", timeLimitMin: 10, passScore: 60, maxAttempts: 2, shuffleQuestions: true, showAnswers: true },
    jsBank,
  );

  // Chương 3
  await prisma.content.create({
    data: { moduleId: ch3.id, type: "VIDEO", title: "Bài 3.1: Component, Props & State trong React", orderIndex: 1, video: { create: { videoUrl: SAMPLE_VIDEO, provider: "external", durationSecond: 720 } } },
  });
  await prisma.content.create({
    data: { moduleId: ch3.id, type: "DOCUMENT", title: "Bài 3.2: Tổng hợp React Hooks (useState, useEffect)", orderIndex: 2, document: { create: { fileUrl: SAMPLE_PDF, fileType: "application/pdf" } } },
  });
  const reactBank = [
    ["Hook nào dùng để quản lý state trong function component?", ["useEffect", "useState", "useRef", "useMemo"], 1],
    ["Dependency array rỗng [] trong useEffect có ý nghĩa gì?", ["Chạy sau mỗi lần render", "Chỉ chạy 1 lần khi mount", "Không bao giờ chạy", "Chỉ chạy khi unmount"], 1],
    ["Thuộc tính nào giúp React định danh phần tử khi render danh sách?", ["id", "index", "key", "name"], 2],
    ["JSX được biên dịch thành lời gọi hàm nào?", ["React.createElement", "document.createElement", "React.renderHTML", "window.jsx"], 0],
  ];
  await createQuizWithQuestions(
    ch3.id,
    3,
    { title: "Bài kiểm tra nhanh React Hooks", timeLimitMin: 15, passScore: 70, maxAttempts: 3, shuffleQuestions: true, showAnswers: true },
    reactBank,
  );

  // Chương 4
  await prisma.content.create({
    data: { moduleId: ch4.id, type: "VIDEO", title: "Bài 4.1: Xây dựng RESTful API với Express 5 & Prisma", orderIndex: 1, video: { create: { videoUrl: SAMPLE_VIDEO, provider: "external", durationSecond: 810 } } },
  });
  await prisma.content.create({
    data: { moduleId: ch4.id, type: "DOCUMENT", title: "Bài 4.2: Xác thực JWT, Refresh Token & Bảo mật API", orderIndex: 2, document: { create: { fileUrl: SAMPLE_PDF, fileType: "application/pdf" } } },
  });

  // Lượt làm bài mẫu (đúng 4/4, 3/4, 1/4) — sv3 có dấu hiệu rời tab nhiều lần
  const attempts = [[0, 4, 0], [1, 3, 1], [2, 3, 5], [3, 1, 0]];
  for (const [si, nCorrect, focusLost] of attempts) {
    const score = (nCorrect / jsBank.length) * 100;
    await prisma.quizAttempt.create({
      data: {
        quizId: quiz.id, studentId: students[si].id, classId: cls.id, answers: answerSet(questionRows, nCorrect),
        score, passed: score >= 60, startedAt: daysAgo(3 + si), submittedAt: new Date(daysAgo(3 + si).getTime() + 6 * 60 * 1000),
        focusLostCount: focusLost,
      },
    });
  }
  const avg = { 0: 100, 1: 75, 2: 75, 3: 25 };
  for (const [si, a] of Object.entries(avg)) {
    await prisma.enrollment.update({
      where: { classId_studentId: { classId: cls.id, studentId: students[si].id } },
      data: { avgScore: a },
    });
  }

  // Nội dung đã học của từng SV (trên 11 nội dung) và lần học gần nhất — đủ các mức nguy cơ
  const learned = [[10, 1], [9, 2], [7, 3], [4, 5], [2, 18], [1, 20]];
  for (const [si, [count, activeDaysAgo]] of learned.entries()) {
    await completeLessons({
      classId: cls.id, studentId: students[si].id, count,
      attemptedQuizId: si < attempts.length ? quiz.id : null, activeAt: daysAgo(activeDaysAgo),
    });
  }

  // 4 Bài tập cho WEB01
  const asg1 = await prisma.assignment.create({
    data: {
      classId: cls.id,
      title: "Bài tập 1: Trang Portfolio giới thiệu cá nhân",
      description: "Thiết kế và dựng trang Portfolio responsive bằng HTML5 + CSS3 Flexbox/Grid, có đầy đủ mục Giới thiệu, Kỹ năng, Dự án và Liên hệ.",
      deadline: daysFromNow(3),
      maxScore: 10,
    },
  });
  const asg2 = await prisma.assignment.create({
    data: {
      classId: cls.id,
      title: "Bài tập 2: Ứng dụng Todo List với JavaScript DOM",
      description: "Xây dựng ứng dụng quản lý công việc cho phép thêm, sửa, xóa, lọc theo trạng thái và lưu dữ liệu vào localStorage.",
      deadline: daysFromNow(7),
      maxScore: 10,
    },
  });
  await prisma.assignment.create({
    data: {
      classId: cls.id,
      title: "Bài tập 3: Giao diện Dashboard quản lý bằng React & Tailwind",
      description: "Tạo trang Dashboard có Sidebar, thẻ thống kê KPI, bảng dữ liệu có tìm kiếm/lọc và chuyển đổi chế độ Sáng/Tối.",
      deadline: daysFromNow(14),
      maxScore: 10,
    },
  });
  await prisma.assignment.create({
    data: {
      classId: cls.id,
      title: "Bài tập 4: Xây dựng REST API Quản lý Thư viện (Node.js + Prisma)",
      description: "Thiết kế API CRUD cho Sách và Phiếu mượn, có validate dữ liệu bằng Zod và phân quyền bằng JWT.",
      deadline: daysFromNow(21),
      maxScore: 10,
    },
  });

  await prisma.assignmentSubmission.createMany({
    data: [
      { assignmentId: asg1.id, studentId: students[0].id, fileUrl: SAMPLE_PDF, status: "GRADED", score: 9.5, feedback: "Bố cục đẹp, responsive tốt trên cả mobile và desktop!", gradedAt: daysAgo(1) },
      { assignmentId: asg1.id, studentId: students[1].id, fileUrl: SAMPLE_PDF, status: "GRADED", score: 8, feedback: "Hoàn thành tốt yêu cầu, cần chăm chút thêm khoảng cách chữ.", gradedAt: daysAgo(1) },
      { assignmentId: asg1.id, studentId: students[2].id, fileUrl: SAMPLE_PDF, status: "SUBMITTED" },
      { assignmentId: asg2.id, studentId: students[0].id, fileUrl: SAMPLE_PDF, status: "SUBMITTED" },
    ],
  });

  await prisma.announcement.createMany({
    data: [
      { classId: cls.id, authorId: gv1.id, title: "Chào mừng đến lớp Công nghệ Web — Nhóm 1", body: "Các bạn xem trước bài giảng Chương 1 & 2 và hoàn thành Bài tập 1 trước cuối tuần này nhé." },
      { classId: cls.id, authorId: gv1.id, title: "Đã mở Bài kiểm tra nhanh React Hooks", body: "Bài kiểm tra gồm 4 câu hỏi trắc nghiệm (15 phút, tối đa 3 lượt làm). Các bạn ôn kỹ phần useState và useEffect trước khi làm." },
      { classId: cls.id, authorId: gv1.id, title: "Nhắc lịch nộp Bài tập 2: Todo List JS", body: "Hạn nộp Bài tập 2 còn 7 ngày. Các bạn nhớ nộp kèm file báo cáo PDF hoặc link GitHub." },
    ],
  });

  // 2 buổi live đã diễn ra + điểm danh (WEB01)
  const sessions = [];
  for (const d of [10, 3]) {
    sessions.push(await prisma.liveSession.create({
      data: { classId: cls.id, title: `Buổi học trực tuyến ${daysAgo(d).toLocaleDateString("vi-VN")}`, startAt: daysAgo(d), endAt: new Date(daysAgo(d).getTime() + 90 * 60 * 1000) },
    }));
  }
  const present = [[0, 1, 2, 3], [0, 1]]; // sv3 vắng 1 buổi → mức nguy cơ "Trung bình"
  for (const [i, ses] of sessions.entries()) {
    for (const si of present[i]) {
      await prisma.sessionAttendance.create({
        data: { sessionId: ses.id, userId: students[si].id, status: "PRESENT", joinedAt: ses.startAt, durationMin: 80 },
      });
    }
  }

  // =========================================================================
  // LỚP CSDL01: 3 CHƯƠNG BÀI GIẢNG, 1 QUIZ, 3 BÀI TẬP, 2 THÔNG BÁO
  // =========================================================================
  const lecture2 = await prisma.lecture.create({
    data: { organizationId: org.id, courseId: course2.id, classId: cls2.id, ownerId: gv2.id, title: "Bài giảng Cơ sở dữ liệu quan hệ", isPublished: true },
  });
  const dbCh1 = await prisma.module.create({ data: { lectureId: lecture2.id, title: "Chương 1: Mô hình Thực thể - Liên kết (ERD)", orderIndex: 1 } });
  const dbCh2 = await prisma.module.create({ data: { lectureId: lecture2.id, title: "Chương 2: Ngôn ngữ truy vấn SQL", orderIndex: 2 } });
  const dbCh3 = await prisma.module.create({ data: { lectureId: lecture2.id, title: "Chương 3: Chuẩn hóa dữ liệu & Indexing", orderIndex: 3 } });

  await prisma.content.create({
    data: { moduleId: dbCh1.id, type: "VIDEO", title: "Bài 1.1: Phân tích yêu cầu & Vẽ sơ đồ ERD", orderIndex: 1, video: { create: { videoUrl: SAMPLE_VIDEO, provider: "external", durationSecond: 510 } } },
  });
  await prisma.content.create({
    data: { moduleId: dbCh1.id, type: "DOCUMENT", title: "Bài 1.2: Quy tắc chuyển đổi ERD sang mô hình quan hệ", orderIndex: 2, document: { create: { fileUrl: SAMPLE_PDF, fileType: "application/pdf" } } },
  });
  await prisma.content.create({
    data: { moduleId: dbCh2.id, type: "VIDEO", title: "Bài 2.1: SELECT, JOIN, GROUP BY & HAVING trong PostgreSQL", orderIndex: 1, video: { create: { videoUrl: SAMPLE_VIDEO, provider: "external", durationSecond: 690 } } },
  });
  const sqlBank = [
    ["Mệnh đề nào dùng để lọc kết quả sau khi gom nhóm GROUP BY?", ["WHERE", "HAVING", "ORDER BY", "DISTINCT"], 1],
    ["Loại JOIN nào trả về tất cả bản ghi bảng trái dù không khớp bảng phải?", ["INNER JOIN", "RIGHT JOIN", "LEFT JOIN", "CROSS JOIN"], 2],
    ["Khóa chính (PRIMARY KEY) có đặc điểm nào sau đây?", ["Cho phép NULL", "Có thể trùng lặp", "Duy nhất và không NULL", "Chỉ áp dụng cho kiểu INT"], 2],
    ["Lệnh SQL nào dùng để xóa toàn bộ cấu trúc bảng khỏi database?", ["DELETE TABLE", "DROP TABLE", "TRUNCATE TABLE", "REMOVE TABLE"], 1],
  ];
  const { quiz: sqlQuiz, questionRows: sqlRows } = await createQuizWithQuestions(
    dbCh2.id,
    2,
    { title: "Trắc nghiệm SQL cơ bản & nâng cao", timeLimitMin: 15, passScore: 60, maxAttempts: 2, shuffleQuestions: true, showAnswers: true },
    sqlBank,
  );
  await prisma.content.create({
    data: { moduleId: dbCh3.id, type: "DOCUMENT", title: "Bài 3.1: Các dạng chuẩn 1NF, 2NF, 3NF, BCNF & B-Tree Index", orderIndex: 1, document: { create: { fileUrl: SAMPLE_PDF, fileType: "application/pdf" } } },
  });

  // Bài làm và nội dung đã học của sv1..sv4 (trên 5 nội dung): [số câu đúng, số nội dung]
  const dbLearned = [[4, 4], [3, 3], [3, 2], [2, 1]];
  for (const [si, [nCorrect, count]] of dbLearned.entries()) {
    const studentId = students[si].id;
    const score = (nCorrect / sqlBank.length) * 100;
    const startedAt = daysAgo(2 + si);
    await prisma.quizAttempt.create({
      data: {
        quizId: sqlQuiz.id, studentId, classId: cls2.id, answers: answerSet(sqlRows, nCorrect),
        score, passed: score >= 60, startedAt, submittedAt: new Date(startedAt.getTime() + 8 * 60 * 1000),
      },
    });
    await completeLessons({ classId: cls2.id, studentId, count, attemptedQuizId: sqlQuiz.id, activeAt: startedAt });
    await prisma.enrollment.update({ where: { classId_studentId: { classId: cls2.id, studentId } }, data: { avgScore: score } });
  }

  const dbAsg1 = await prisma.assignment.create({
    data: {
      classId: cls2.id,
      title: "Bài tập 1: Thiết kế sơ đồ ERD hệ thống Quản lý Bán hàng",
      description: "Xác định các thực thể (Khách hàng, Đơn hàng, Sản phẩm, Danh mục), khóa chính/khóa ngoại và bản số quan hệ.",
      deadline: daysFromNow(4),
      maxScore: 10,
    },
  });
  await prisma.assignment.create({
    data: {
      classId: cls2.id,
      title: "Bài tập 2: Thực hành 15 câu truy vấn SQL trên PostgreSQL",
      description: "Viết truy vấn sử dụng INNER JOIN, LEFT JOIN, Subquery, Window Function và nộp file .sql kèm kết quả.",
      deadline: daysFromNow(10),
      maxScore: 10,
    },
  });
  await prisma.assignment.create({
    data: {
      classId: cls2.id,
      title: "Bài tập 3: Chuẩn hóa lược đồ quan hệ về dạng chuẩn 3NF",
      description: "Phân tích phụ thuộc hàm, tìm khóa tối thiểu và tách bảng đạt chuẩn 3NF không mất mát thông tin.",
      deadline: daysFromNow(18),
      maxScore: 10,
    },
  });

  await prisma.assignmentSubmission.createMany({
    data: [
      { assignmentId: dbAsg1.id, studentId: students[0].id, fileUrl: SAMPLE_PDF, status: "GRADED", score: 8.5, feedback: "Sơ đồ ERD rõ ràng, đúng bản số quan hệ.", gradedAt: daysAgo(1) },
      { assignmentId: dbAsg1.id, studentId: students[1].id, fileUrl: SAMPLE_PDF, status: "SUBMITTED" },
    ],
  });

  await prisma.announcement.createMany({
    data: [
      { classId: cls2.id, authorId: gv2.id, title: "Tài liệu thực hành PostgreSQL học kỳ mới", body: "Các bạn tải slide Chương 1 & 2 trong mục Bài học và cài đặt pgAdmin để thực hành SQL." },
      { classId: cls2.id, authorId: gv2.id, title: "Lưu ý khi nộp Bài tập 1 (ERD)", body: "Nộp sơ đồ dưới dạng file PDF hoặc ảnh độ phân giải cao, ghi rõ họ tên và mã sinh viên." },
    ],
  });

  console.log("Đã tạo dữ liệu demo đầy đủ. Mật khẩu chung:", PASSWORD);
  console.log("  Org Admin : admin@demo.lms");
  console.log("  Giảng viên: gv1@demo.lms (lớp WEB01), gv2@demo.lms (lớp CSDL01)");
  console.log("  Sinh viên : sv1@demo.lms … sv6@demo.lms (WEB01), sv1..sv4 (CSDL01)");
  console.log("  Mã lớp để SV mới đăng ký: WEB01, CSDL01");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
