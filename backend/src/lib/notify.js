import crypto from "crypto";
import { prismaAdmin } from "./prisma.js";
import { emitToUsers } from "./socket.js";

// Thông báo realtime qua Socket.IO (phòng cá nhân của từng user).
// "Fire-and-forget": lỗi gửi thông báo không bao giờ làm hỏng thao tác chính.

const ACTIVE_ENROLL = ["ENROLLED", "IN_PROGRESS", "COMPLETED"];

const build = ({ type, title, body, link, classId }) => ({
  id: crypto.randomUUID(),
  type, // ASSIGNMENT | ANNOUNCEMENT | GRADED | LIVE | EXAM
  title,
  body: body || "",
  link: link || null,
  classId: classId || null,
  createdAt: new Date().toISOString(),
});

export const notifyUsers = (orgId, userIds, payload) => {
  try {
    if (!orgId || !userIds?.length) return;
    emitToUsers(orgId, userIds, "notification", build(payload));
  } catch (e) {
    console.error("notifyUsers failed:", e.message);
  }
};

// Gửi tới mọi sinh viên đang học trong lớp
export const notifyClassStudents = (classId, payload) => {
  (async () => {
    const cls = await prismaAdmin.class.findUnique({
      where: { id: classId },
      select: { organizationId: true, title: true, enrollments: { where: { status: { in: ACTIVE_ENROLL } }, select: { studentId: true } } },
    });
    if (!cls) return;
    notifyUsers(cls.organizationId, cls.enrollments.map((e) => e.studentId), {
      ...payload,
      classId,
      body: payload.body ?? cls.title,
    });
  })().catch((e) => console.error("notifyClassStudents failed:", e.message));
};
