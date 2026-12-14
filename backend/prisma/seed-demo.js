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
  const org = await prisma.organization.create({ data: { name: "Trường Demo LMS", slug: ORG_SLUG, code: "DEMO", status: "ACTIVE" } });

  const mkUser = async (role, email, fullName, extra = {}) => {
    const user = await prisma.user.create({
      data: { organizationId: org.id, email, fullName, passwordHash, status: "ACTIVE", ...extra },
    });
    await prisma.userRole.create({ data: { userId: user.id, roleId: roles[role] } });
    return user;
  };

  await mkUser("ORG_ADMIN", "admin@demo.lms", "Quản trị Demo");
  const gv1 = await mkUser("TEACHER", "gv1@demo.lms", "Trần Thị Giảng", { specialization: "Công nghệ Web", bio: "Giảng viên bộ môn Công nghệ phần mềm" });
  const gv2 = await mkUser("TEACHER", "gv2@demo.lms", "Lê Văn Dạy", { specialization: "Cơ sở dữ liệu" });
  const studentNames = ["Nguyễn Văn An", "Phạm Thị Bình", "Hoàng Minh Châu", "Đỗ Thu Dung", "Vũ Quốc Em", "Bùi Lan Giang"];
  const students = [];
  for (const [i, name] of studentNames.entries()) {
    students.push(await mkUser("STUDENT", `sv${i + 1}@demo.lms`, name, { userCode: `SV00${i + 1}` }));
  }

  const program = await prisma.program.create({
    data: { organizationId: org.id, code: "CNTT", title: "Công nghệ thông tin", description: "Chương trình kỹ sư CNTT" },
  });
  const course = await prisma.course.create({
    data: { organizationId: org.id, programId: program.id, code: "IT3080", title: "Công nghệ Web", description: "HTML, CSS, JavaScript, Node.js" },
  });
  const course2 = await prisma.course.create({
    data: { organizationId: org.id, programId: program.id, code: "IT3090", title: "Cơ sở dữ liệu" },
  });
  await prisma.teacherCourse.createMany({ data: [{ teacherId: gv1.id, courseId: course.id }, { teacherId: gv2.id, courseId: course2.id }] });

  const cls = await prisma.class.create({
    data: {
      organizationId: org.id, courseId: course.id, teacherId: gv1.id,
      code: "WEB01", title: "Công nghệ Web — Nhóm 1", status: "OPEN",
      startDate: daysAgo(30), endDate: new Date(Date.now() + 60 * DAY),
    },
  });
  await prisma.class.create({
    data: { organizationId: org.id, courseId: course2.id, teacherId: gv2.id, code: "CSDL01", title: "Cơ sở dữ liệu — Nhóm 1", status: "OPEN" },
  });

  // Tiến độ khác nhau để báo cáo có đủ mức nguy cơ
  const progress = [95, 80, 60, 35, 15, 5];
  for (const [i, s] of students.entries()) {
    await prisma.enrollment.create({
      data: { organizationId: org.id, classId: cls.id, studentId: s.id, status: i < 5 ? "IN_PROGRESS" : "ENROLLED", progress: progress[i] },
    });
  }

  // Bài giảng: 2 chương, có video, tài liệu và bài kiểm tra
  const lecture = await prisma.lecture.create({
    data: { organizationId: org.id, courseId: course.id, classId: cls.id, ownerId: gv1.id, title: "Bài giảng Công nghệ Web", isPublished: true },
  });
  const ch1 = await prisma.module.create({ data: { lectureId: lecture.id, title: "Chương 1: HTML & CSS", orderIndex: 1 } });
  const ch2 = await prisma.module.create({ data: { lectureId: lecture.id, title: "Chương 2: JavaScript", orderIndex: 2 } });

  const video = await prisma.content.create({
    data: { moduleId: ch1.id, type: "VIDEO", title: "Giới thiệu HTML", orderIndex: 1, video: { create: { videoUrl: SAMPLE_VIDEO, provider: "external", durationSecond: 5 } } },
  });
  await prisma.content.create({
    data: { moduleId: ch1.id, type: "DOCUMENT", title: "Slide CSS cơ bản", orderIndex: 2, document: { create: { fileUrl: SAMPLE_PDF, fileType: "application/pdf" } } },
  });
  const quizContent = await prisma.content.create({
    data: {
      moduleId: ch2.id, type: "QUIZ", title: "Kiểm tra giữa kỳ JavaScript", orderIndex: 1,
      quiz: { create: { title: "Kiểm tra giữa kỳ JavaScript", timeLimitMin: 10, passScore: 60, maxAttempts: 2, shuffleQuestions: true, showAnswers: true } },
    },
    include: { quiz: true },
  });
  const quiz = quizContent.quiz;
  const bank = [
    ["Từ khoá nào khai báo hằng trong JavaScript?", ["var", "let", "const", "static"], 2],
    ["typeof null trả về gì?", ["\"null\"", "\"object\"", "\"undefined\"", "\"number\""], 1],
    ["Phương thức nào thêm phần tử vào cuối mảng?", ["push()", "pop()", "shift()", "concat()"], 0],
    ["=== khác == ở điểm nào?", ["Không khác", "So sánh cả kiểu dữ liệu", "Chỉ dùng cho số", "Chỉ dùng cho chuỗi"], 1],
  ];
  const questionRows = [];
  for (const [qi, [content, answers, correct]] of bank.entries()) {
    const q = await prisma.question.create({
      data: {
        quizId: quiz.id, content, orderIndex: qi, score: 1,
        answers: { create: answers.map((a, ai) => ({ content: a, isCorrect: ai === correct, orderIndex: ai })) },
      },
      include: { answers: true },
    });
    questionRows.push(q);
  }

  // Lượt làm bài mẫu (đúng 4/4, 3/4, 1/4) — sv3 có dấu hiệu rời tab nhiều lần
  const answerSet = (nCorrect) => questionRows.map((q, i) => ({
    questionId: q.id,
    answerId: (i < nCorrect ? q.answers.find((a) => a.isCorrect) : q.answers.find((a) => !a.isCorrect)).id,
  }));
  const attempts = [[0, 4, 0], [1, 3, 1], [2, 3, 5], [3, 1, 0]];
  for (const [si, nCorrect, focusLost] of attempts) {
    const score = (nCorrect / bank.length) * 100;
    await prisma.quizAttempt.create({
      data: {
        quizId: quiz.id, studentId: students[si].id, classId: cls.id, answers: answerSet(nCorrect),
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

  // Hoạt động học gần đây (để tính "hoạt động gần nhất")
  for (const si of [0, 1, 2]) {
    await prisma.contentProgress.create({ data: { contentId: video.id, studentId: students[si].id, completed: true, lastPositionSec: 5 } });
  }

  // Bài tập + bài nộp
  const asg = await prisma.assignment.create({
    data: { classId: cls.id, title: "Bài tập 1: Trang giới thiệu cá nhân", description: "Dựng trang HTML/CSS giới thiệu bản thân.", deadline: new Date(Date.now() + 7 * DAY), maxScore: 10 },
  });
  await prisma.assignmentSubmission.createMany({
    data: [
      { assignmentId: asg.id, studentId: students[0].id, fileUrl: SAMPLE_PDF, status: "GRADED", score: 9, feedback: "Rất tốt", gradedAt: daysAgo(1) },
      { assignmentId: asg.id, studentId: students[1].id, fileUrl: SAMPLE_PDF, status: "GRADED", score: 7 },
      { assignmentId: asg.id, studentId: students[2].id, fileUrl: SAMPLE_PDF, status: "SUBMITTED" },
    ],
  });

  await prisma.announcement.create({
    data: { classId: cls.id, authorId: gv1.id, title: "Chào mừng đến lớp Công nghệ Web", body: "Các bạn xem bài giảng chương 1 trước buổi học trực tuyến tuần này nhé." },
  });

  // 2 buổi live đã diễn ra + điểm danh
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

  console.log("Đã tạo dữ liệu demo. Mật khẩu chung:", PASSWORD);
  console.log("  Org Admin : admin@demo.lms");
  console.log("  Giảng viên: gv1@demo.lms (lớp WEB01), gv2@demo.lms (lớp CSDL01)");
  console.log("  Sinh viên : sv1@demo.lms … sv6@demo.lms (lớp WEB01)");
  console.log("  Mã lớp để SV mới đăng ký: WEB01");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
