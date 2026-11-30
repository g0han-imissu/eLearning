import prisma from "../../lib/prisma.js";

export const findClassById = (id) => prisma.class.findUnique({ where: { id } });

export const createLiveSession = (data) => prisma.liveSession.create({ data });

export const findLiveSessionWithClass = (id) =>
  prisma.liveSession.findUnique({ where: { id }, include: { class: true } });

const SESSION_PARTICIPANTS_INCLUDE = {
  class: {
    include: {
      teacher: { select: { id: true, fullName: true, avatarUrl: true } },
      enrollments: {
        where: { status: { in: ["ENROLLED", "IN_PROGRESS", "COMPLETED"] } },
        select: {
          student: { select: { id: true, fullName: true, avatarUrl: true } },
        },
      },
    },
  },
  attendances: {
    select: {
      userId: true,
      agoraUid: true,
      user: {
        select: {
          id: true,
          fullName: true,
          avatarUrl: true,
          roles: { include: { role: { select: { name: true } } } },
        },
      },
    },
  },
};

export const findLiveSessionWithParticipants = (id) =>
  prisma.liveSession.findUnique({
    where: { id },
    include: SESSION_PARTICIPANTS_INCLUDE,
  });

export const findSessionAttendances = (sessionId) =>
  prisma.sessionAttendance.findMany({
    where: { sessionId },
    select: { userId: true, agoraUid: true },
  });

// Buổi live đang mở của lớp (chưa kết thúc, bắt đầu trong vòng 12h)
export const findActiveSessionByClass = (classId) =>
  prisma.liveSession.findFirst({
    where: {
      classId,
      endAt: null,
      startAt: { gte: new Date(Date.now() - 12 * 3600 * 1000) },
    },
    orderBy: { startAt: "desc" },
    include: { class: true },
  });

export const upsertAttendance = ({ sessionId, userId, status, joinedAt, durationMin, agoraUid }) =>
  prisma.sessionAttendance.upsert({
    where: { sessionId_userId: { sessionId, userId } },
    create: { sessionId, userId, status, joinedAt, durationMin, agoraUid },
    update: { status, joinedAt, durationMin, agoraUid },
  });

export const findEnrollmentByClassAndStudent = (classId, studentId) =>
  prisma.enrollment.findUnique({
    where: { classId_studentId: { classId, studentId } },
  });

export const findSessionsByClass = ({ classId, skip, take }) =>
  prisma.$transaction([
    prisma.liveSession.findMany({
      where: { classId },
      skip, take,
      orderBy: { startAt: "desc" },
      include: { _count: { select: { attendances: true } } },
    }),
    prisma.liveSession.count({ where: { classId } }),
  ]);
