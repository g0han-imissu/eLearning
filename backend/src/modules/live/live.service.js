import agoraPkg from "agora-token";
const { RtcTokenBuilder, RtcRole } = agoraPkg;
import ApiError from "../../utils/apiError.js";
import { notifyClassStudents } from "../../lib/notify.js";
import { agoraAppId, agoraAppCertificate } from "../../config/env.js";
import * as repo from "./live.repository.js";
import { resolveAgoraUidForUser } from "./agoraUid.js";

const ACTIVE_ENROLL_STATUSES = new Set(["ENROLLED", "IN_PROGRESS", "COMPLETED"]);

const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));
  return { skip: (page - 1) * limit, take: limit, page, limit };
};

export const listSessionsByClass = async ({ classId, query }) => {
  if (!classId) throw new ApiError(400, "Missing classId");
  const { skip, take, page, limit } = parsePagination(query);
  const [sessions, total] = await repo.findSessionsByClass({ classId, skip, take });
  return { data: sessions, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const createLiveSession = async ({ body, user }) => {
  const classItem = await repo.findClassById(body.classId);
  if (!classItem) throw new ApiError(404, "Class not found");
  if (!user.roles.includes("ORG_ADMIN") && classItem.teacherId !== user.id) {
    throw new ApiError(403, "You can only create session for assigned classes");
  }
  return repo.createLiveSession(body);
};

const resolveSessionRole = (session, userId, userRoles = []) => {
  if (session.class.teacherId === userId) return "TEACHER";
  if (userRoles.includes("ORG_ADMIN")) return "ORG_ADMIN";
  return "STUDENT";
};

const assertSessionAccess = async (session, user) => {
  const isOrgAdmin = user.roles.includes("ORG_ADMIN");
  const isClassTeacher = session.class.teacherId === user.id;
  if (isOrgAdmin || isClassTeacher) return;

  const enrollment = await repo.findEnrollmentByClassAndStudent(session.classId, user.id);
  if (!enrollment || !ACTIVE_ENROLL_STATUSES.has(enrollment.status)) {
    throw new ApiError(403, "You are not enrolled in this class");
  }
};

const buildSessionParticipantsDirectory = (session) => {
  const byUserId = new Map();
  const allocatedAttendances = [...(session.attendances || [])];

  const registerMember = ({ id, fullName, avatarUrl, role }) => {
    if (!id || byUserId.has(id)) return;
    const agoraUid = resolveAgoraUidForUser(id, allocatedAttendances);
    if (!allocatedAttendances.some((a) => a.userId === id && a.agoraUid != null)) {
      allocatedAttendances.push({ userId: id, agoraUid });
    }
    byUserId.set(id, {
      userId: id,
      fullName,
      avatarUrl: avatarUrl ?? null,
      agoraUid,
      role,
    });
  };

  if (session.class.teacher) {
    registerMember({ ...session.class.teacher, role: "TEACHER" });
  }

  for (const enr of session.class.enrollments || []) {
    if (enr.student) {
      registerMember({ ...enr.student, role: "STUDENT" });
    }
  }

  for (const att of session.attendances || []) {
    if (!att.user) continue;
    const roleNames = (att.user.roles || []).map((r) => r.role?.name).filter(Boolean);
    registerMember({
      ...att.user,
      role: resolveSessionRole(session, att.user.id, roleNames),
    });
  }

  return Array.from(byUserId.values());
};

export const joinSession = async ({ sessionId, user }) => {
  // Chấp nhận cả sessionId lẫn classId (các nút "Vào live" điều hướng bằng classId):
  // - GV/Admin vào bằng classId: tìm buổi live đang mở, chưa có thì tự tạo
  // - SV vào bằng classId: tìm buổi live đang mở; chưa có → báo chưa bắt đầu
  let session = await repo.findLiveSessionWithClass(sessionId);
  const isTeacherOrAdmin = user.roles.includes("ORG_ADMIN") || user.roles.includes("TEACHER");

  if (!session) {
    const classItem = await repo.findClassById(sessionId);
    if (!classItem) throw new ApiError(404, "Session not found");

    session = await repo.findActiveSessionByClass(classItem.id);
    if (!session) {
      if (!isTeacherOrAdmin) {
        throw new ApiError(404, "Buổi học trực tuyến chưa bắt đầu. Vui lòng chờ giảng viên mở phòng.");
      }
      if (classItem.teacherId !== user.id && !user.roles.includes("ORG_ADMIN")) {
        throw new ApiError(403, "You can only start session for assigned classes");
      }
      const created = await repo.createLiveSession({
        classId: classItem.id,
        title: `Buổi học trực tiếp ${new Date().toLocaleDateString("vi-VN")}`,
        startAt: new Date(),
      });
      session = await repo.findLiveSessionWithClass(created.id);
      notifyClassStudents(classItem.id, {
        type: "LIVE",
        title: "Buổi học trực tuyến đã bắt đầu",
        body: classItem.title,
        link: `/student/live/${classItem.id}`,
      });
    }
  }

  await assertSessionAccess(session, user);

  if (!agoraAppId || !agoraAppCertificate) {
    throw new ApiError(500, "Agora is not configured");
  }

  const attendances = await repo.findSessionAttendances(session.id);
  const uid = resolveAgoraUidForUser(user.id, attendances);
  const channelName = session.id;
  const expireTs = Math.floor(Date.now() / 1000) + 2 * 3600; // 2 giờ

  const token = RtcTokenBuilder.buildTokenWithUid(
    agoraAppId,
    agoraAppCertificate,
    channelName,
    uid,
    RtcRole.PUBLISHER,
    expireTs,
    expireTs,
  );

  await repo.upsertAttendance({
    sessionId: session.id,
    userId: user.id,
    status: "PRESENT",
    joinedAt: new Date(),
    durationMin: 0,
    agoraUid: uid,
  });

  const sessionWithParticipants = await repo.findLiveSessionWithParticipants(session.id);
  const role = resolveSessionRole(sessionWithParticipants, user.id, user.roles);
  const participants = buildSessionParticipantsDirectory(sessionWithParticipants);

  // sessionId thật — frontend dùng để join phòng socket và ánh xạ danh tính người tham gia
  return {
    token,
    channelName,
    appId: agoraAppId,
    uid,
    sessionId: session.id,
    classId: session.classId,
    teacherId: session.class.teacherId,
    role,
    user: { userId: user.id, fullName: user.fullName, role },
    participants,
  };
};

export const getSessionParticipants = async ({ sessionId, user }) => {
  let session = await repo.findLiveSessionWithParticipants(sessionId);
  if (!session) {
    const active = await repo.findActiveSessionByClass(sessionId);
    if (active) {
      session = await repo.findLiveSessionWithParticipants(active.id);
    }
  }
  if (!session) throw new ApiError(404, "Session not found");

  await assertSessionAccess(session, user);

  return {
    sessionId: session.id,
    classId: session.classId,
    teacherId: session.class.teacherId,
    participants: buildSessionParticipantsDirectory(session),
  };
};

export const markAttendance = async ({ body, user }) => {
  const { sessionId, userId, status, joinedAt, durationMin } = body;
  const session = await repo.findLiveSessionWithClass(sessionId);
  if (!session) throw new ApiError(404, "Session not found");
  if (!user.roles.includes("ORG_ADMIN") && session.class.teacherId !== user.id) {
    throw new ApiError(403, "You can only update attendance in assigned classes");
  }
  return repo.upsertAttendance({ sessionId, userId, status, joinedAt, durationMin });
};
