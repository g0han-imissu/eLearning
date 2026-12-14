import prisma from "../../lib/prisma.js";
import ApiError from "../../utils/apiError.js";
import { notifyClassStudents, notifyUsers } from "../../lib/notify.js";

// GV chỉ thao tác trên lớp mình phụ trách; ORG_ADMIN thao tác mọi lớp trong org
export const assertClassAccess = async ({ classId, user }) => {
  const isAdmin = user.roles.includes("ORG_ADMIN");
  const classItem = await prisma.class.findFirst({
    where: isAdmin ? { id: classId } : { id: classId, teacherId: user.id },
  });
  if (!classItem) throw new ApiError(404, "Class not found or not assigned");
  return classItem;
};

const normalizeDeadline = (deadline) => {
  if (!deadline) return null;
  const d = new Date(deadline);
  if (Number.isNaN(d.getTime())) throw new ApiError(400, "Deadline không hợp lệ");
  return d;
};

/* ================= Assignments ================= */

export const listAssignments = async ({ classId, user }) => {
  await assertClassAccess({ classId, user });
  return prisma.assignment.findMany({
    where: { classId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { submissions: true } } },
  });
};

export const createAssignment = async ({ classId, user, data }) => {
  await assertClassAccess({ classId, user });
  if (!data.title || data.title.length < 2) throw new ApiError(400, "Thiếu tiêu đề bài tập");
  const created = await prisma.assignment.create({
    data: {
      classId,
      title: data.title,
      description: data.description || null,
      fileUrl: data.fileUrl || null,
      deadline: normalizeDeadline(data.deadline),
      maxScore: data.maxScore ?? 10,
      allowResubmit: data.allowResubmit ?? true,
      isPublished: data.isPublished ?? true,
    },
  });
  if (created.isPublished) {
    notifyClassStudents(classId, { type: "ASSIGNMENT", title: `Bài tập mới: ${created.title}`, link: `/student/class/${classId}` });
  }
  return created;
};

export const updateAssignment = async ({ classId, assignmentId, user, data }) => {
  await assertClassAccess({ classId, user });
  const existing = await prisma.assignment.findFirst({ where: { id: assignmentId, classId } });
  if (!existing) throw new ApiError(404, "Assignment not found");
  return prisma.assignment.update({
    where: { id: assignmentId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.fileUrl !== undefined && { fileUrl: data.fileUrl }),
      ...(data.deadline !== undefined && { deadline: normalizeDeadline(data.deadline) }),
      ...(data.maxScore !== undefined && { maxScore: data.maxScore }),
      ...(data.allowResubmit !== undefined && { allowResubmit: data.allowResubmit }),
      ...(data.isPublished !== undefined && { isPublished: data.isPublished }),
    },
  });
};

export const deleteAssignment = async ({ classId, assignmentId, user }) => {
  await assertClassAccess({ classId, user });
  const existing = await prisma.assignment.findFirst({ where: { id: assignmentId, classId } });
  if (!existing) throw new ApiError(404, "Assignment not found");
  await prisma.assignment.delete({ where: { id: assignmentId } });
  return { message: "Đã xóa bài tập" };
};

export const listSubmissions = async ({ classId, assignmentId, user }) => {
  await assertClassAccess({ classId, user });
  const assignment = await prisma.assignment.findFirst({ where: { id: assignmentId, classId } });
  if (!assignment) throw new ApiError(404, "Assignment not found");
  const submissions = await prisma.assignmentSubmission.findMany({
    where: { assignmentId },
    orderBy: { submittedAt: "desc" },
    include: { student: { select: { id: true, fullName: true, avatarUrl: true, userCode: true } } },
  });
  return { assignment, submissions };
};

export const gradeSubmission = async ({ classId, submissionId, user, score, feedback }) => {
  await assertClassAccess({ classId, user });
  const submission = await prisma.assignmentSubmission.findFirst({
    where: { id: submissionId, assignment: { classId } },
    include: { assignment: { select: { maxScore: true, title: true } } },
  });
  if (!submission) throw new ApiError(404, "Submission not found");
  const s = Number(score);
  if (Number.isNaN(s) || s < 0 || s > Number(submission.assignment.maxScore)) {
    throw new ApiError(400, `Điểm phải từ 0 đến ${submission.assignment.maxScore}`);
  }
  const graded = await prisma.assignmentSubmission.update({
    where: { id: submissionId },
    data: { score: s, feedback: feedback ?? null, status: "GRADED", gradedAt: new Date() },
  });
  notifyUsers(user.organizationId, [submission.studentId], {
    type: "GRADED",
    title: `Bài nộp đã được chấm: ${s}/${Number(submission.assignment.maxScore)} điểm`,
    body: submission.assignment.title,
    classId,
    link: `/student/class/${classId}`,
  });
  return graded;
};

/* ================= Announcements ================= */

export const listAnnouncements = async ({ classId, user }) => {
  await assertClassAccess({ classId, user });
  return prisma.announcement.findMany({
    where: { classId },
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { id: true, fullName: true } },
      _count: { select: { reads: true } },
    },
  });
};

export const createAnnouncement = async ({ classId, user, title, body }) => {
  await assertClassAccess({ classId, user });
  if (!title || !body) throw new ApiError(400, "Thiếu tiêu đề hoặc nội dung");
  const created = await prisma.announcement.create({
    data: { classId, authorId: user.id, title, body },
  });
  notifyClassStudents(classId, { type: "ANNOUNCEMENT", title: `Thông báo: ${title}`, link: `/student/class/${classId}` });
  return created;
};

export const deleteAnnouncement = async ({ classId, announcementId, user }) => {
  await assertClassAccess({ classId, user });
  const existing = await prisma.announcement.findFirst({ where: { id: announcementId, classId } });
  if (!existing) throw new ApiError(404, "Announcement not found");
  await prisma.announcement.delete({ where: { id: announcementId } });
  return { message: "Đã xóa thông báo" };
};

/* ================= Quiz settings (deadline, hiện đáp án) ================= */

export const updateQuizSettings = async ({ classId, quizId, user, deadline, showAnswers }) => {
  await assertClassAccess({ classId, user });
  const quiz = await prisma.quiz.findFirst({
    where: { id: quizId, content: { module: { lecture: { classId } } } },
  });
  if (!quiz) throw new ApiError(404, "Quiz not found in this class");
  return prisma.quiz.update({
    where: { id: quizId },
    data: {
      ...(deadline !== undefined && { deadline: normalizeDeadline(deadline) }),
      ...(showAnswers !== undefined && { showAnswers: Boolean(showAnswers) }),
    },
  });
};
