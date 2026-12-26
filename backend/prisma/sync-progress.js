// Đồng bộ lại tiến độ học đã lưu trong bảng enrollments với nội dung sinh viên thật sự hoàn thành.
//   npm run progress:sync              chỉ xem trước, không ghi gì
//   npm run progress:sync -- --apply   ghi vào database
import "../src/config/env.js";
import { prismaAdmin as prisma } from "../src/lib/prisma.js";
import { progressState } from "../src/modules/content/progress.logic.js";

const apply = process.argv.includes("--apply");
const published = (classId) => ({ module: { lecture: { classId, isPublished: true } } });

async function main() {
  const classes = await prisma.class.findMany({ select: { id: true, code: true } });
  let changed = 0;
  for (const cls of classes) {
    const contents = await prisma.content.findMany({ where: published(cls.id), select: { id: true, quiz: { select: { id: true } } } });
    const enrollments = await prisma.enrollment.findMany({
      where: { classId: cls.id, status: { in: ["ENROLLED", "IN_PROGRESS", "COMPLETED"] } },
      include: { student: { select: { fullName: true } } },
    });
    for (const e of enrollments) {
      const [completed, attempts] = await Promise.all([
        prisma.contentProgress.findMany({ where: { studentId: e.studentId, completed: true, content: published(cls.id) }, select: { contentId: true } }),
        prisma.quizAttempt.findMany({ where: { studentId: e.studentId, classId: cls.id, submittedAt: { not: null } }, select: { quizId: true } }),
      ]);
      const done = new Set(completed.map((x) => x.contentId));
      const attempted = new Set(attempts.map((x) => x.quizId));
      // Quiz đã nộp nhưng trước đây chưa được tính là hoàn thành
      const missing = contents.filter((x) => x.quiz && attempted.has(x.quiz.id) && !done.has(x.id));
      const state = progressState({ total: contents.length, done: done.size + missing.length, enrollment: e });
      if (missing.length === 0 && Number(e.progress) === state.progress && e.status === state.status) continue;

      changed += 1;
      console.log(`${cls.code}  ${e.student.fullName}: ${Number(e.progress)}% → ${state.progress}%`);
      if (!apply) continue;
      await prisma.$transaction([
        ...missing.map((x) => prisma.contentProgress.upsert({
          where: { contentId_studentId: { contentId: x.id, studentId: e.studentId } },
          update: { completed: true },
          create: { contentId: x.id, studentId: e.studentId, completed: true },
        })),
        prisma.enrollment.update({ where: { id: e.id }, data: state }),
      ]);
    }
  }
  if (changed === 0) console.log("Tiến độ đã khớp, không cần sửa.");
  else console.log(apply ? `Đã cập nhật ${changed} sinh viên.` : `Có ${changed} sinh viên lệch. Thêm "-- --apply" để ghi vào database.`);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
