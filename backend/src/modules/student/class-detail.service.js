import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import prisma from "../../lib/prisma.js";
import ApiError from "../../utils/apiError.js";

const ACTIVE_ENROLL = ["ENROLLED", "IN_PROGRESS", "COMPLETED"];
const UPLOAD_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../uploads");

// Mọi API chi tiết lớp đều đi qua đây — SV chưa ghi danh không thấy gì (404)
const assertEnrolled = async (classId, studentId) => {
  const enrollment = await prisma.enrollment.findFirst({
    where: { classId, studentId, status: { in: ACTIVE_ENROLL } },
  });
  if (!enrollment) throw new ApiError(404, "Không tìm thấy lớp học");
  return enrollment;
};

const publishedContentWhere = (classId) => ({
  module: { lecture: { classId, isPublished: true } },
});

/* ================= Tổng quan ================= */

export const getOverview = async ({ classId, studentId }) => {
  const enrollment = await assertEnrolled(classId, studentId);

  const [classItem, contentCounts, assignmentCount, latestAnnouncement, upcomingAssignments, quizContents, myAttempts, lastProgress] =
    await Promise.all([
      prisma.class.findUnique({
        where: { id: classId },
        include: {
          course: { include: { program: true } },
          teacher: { select: { id: true, fullName: true, avatarUrl: true, specialization: true, bio: true } },
          _count: { select: { enrollments: true, liveSessions: true } },
        },
      }),
      prisma.content.groupBy({
        by: ["type"],
        where: publishedContentWhere(classId),
        _count: true,
      }),
      prisma.assignment.count({ where: { classId, isPublished: true } }),
      prisma.announcement.findFirst({
        where: { classId },
        orderBy: { createdAt: "desc" },
        include: { author: { select: { fullName: true } } },
      }),
      prisma.assignment.findMany({
        where: { classId, isPublished: true, deadline: { gte: new Date() } },
        orderBy: { deadline: "asc" },
        take: 3,
        include: { submissions: { where: { studentId }, select: { id: true, status: true } } },
      }),
      prisma.content.findMany({
        where: { ...publishedContentWhere(classId), type: "QUIZ" },
        select: { quiz: { select: { id: true } } },
      }),
      prisma.quizAttempt.findMany({ where: { classId, studentId }, select: { quizId: true } }),
      prisma.contentProgress.findFirst({
        where: { studentId, completed: false, content: publishedContentWhere(classId) },
        orderBy: { updatedAt: "desc" },
        include: { content: { select: { id: true, title: true, type: true, module: { select: { lectureId: true, title: true } } } } },
      }),
    ]);

  const counts = Object.fromEntries(contentCounts.map((c) => [c.type, c._count]));
  const attemptedQuizIds = new Set(myAttempts.map((a) => a.quizId));
  const pendingQuizzes = quizContents.filter((c) => c.quiz && !attemptedQuizIds.has(c.quiz.id)).length;

  return {
    class: classItem,
    enrollment: { status: enrollment.status, progress: enrollment.progress, avgScore: enrollment.avgScore },
    stats: {
      videos: counts.VIDEO || 0,
      documents: counts.DOCUMENT || 0,
      quizzes: counts.QUIZ || 0,
      assignments: assignmentCount,
    },
    latestAnnouncement,
    upcomingAssignments,
    pendingQuizzes,
    continueLearning: lastProgress?.content ?? null,
  };
};

/* ================= Nội dung học + tiến độ ================= */

export const getContents = async ({ classId, studentId }) => {
  await assertEnrolled(classId, studentId);

  const lectures = await prisma.lecture.findMany({
    where: { classId, isPublished: true },
    orderBy: { createdAt: "asc" },
    include: {
      modules: {
        orderBy: { orderIndex: "asc" },
        include: {
          contents: {
            orderBy: { orderIndex: "asc" },
            include: {
              video: { select: { videoUrl: true, durationSecond: true, provider: true } },
              document: { select: { fileUrl: true, fileType: true, fileSize: true } },
              quiz: { select: { id: true, title: true, timeLimitMin: true, passScore: true, deadline: true, _count: { select: { questions: true } } } },
            },
          },
        },
      },
    },
  });

  const contentIds = lectures.flatMap((l) => l.modules.flatMap((m) => m.contents.map((c) => c.id)));
  const progress = contentIds.length
    ? await prisma.contentProgress.findMany({ where: { studentId, contentId: { in: contentIds } } })
    : [];
  const progressMap = Object.fromEntries(progress.map((p) => [p.contentId, { completed: p.completed, lastPositionSec: p.lastPositionSec }]));

  return { lectures, progress: progressMap };
};

export const getDocumentPreview = async ({ classId, contentId, studentId }) => {
  await assertEnrolled(classId, studentId);
  const content = await prisma.content.findFirst({
    where: { id: contentId, type: "DOCUMENT", ...publishedContentWhere(classId) },
    select: { document: { select: { fileUrl: true, fileType: true } } },
  });
  const document = content?.document;
  if (!document?.fileUrl) throw new ApiError(404, "Không tìm thấy tài liệu");

  const mimeType = document.fileType?.toLowerCase();
  const allowedTypes = new Set([
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ]);
  if (!allowedTypes.has(mimeType)) throw new ApiError(415, "Định dạng tài liệu này chưa hỗ trợ xem trước");

  let file;
  if (document.fileUrl.startsWith("/uploads/")) {
    const localPath = path.resolve(UPLOAD_ROOT, document.fileUrl.slice("/uploads/".length));
    if (!localPath.startsWith(`${UPLOAD_ROOT}${path.sep}`)) throw new ApiError(400, "Đường dẫn tài liệu không hợp lệ");
    try {
      file = await readFile(localPath);
    } catch {
      throw new ApiError(404, "Không tìm thấy file tài liệu trên máy chủ");
    }
  } else {
    let remoteUrl;
    try { remoteUrl = new URL(document.fileUrl); } catch { throw new ApiError(400, "Đường dẫn tài liệu không hợp lệ"); }
    if (remoteUrl.protocol !== "https:" || remoteUrl.hostname !== "res.cloudinary.com") {
      throw new ApiError(400, "Nguồn tài liệu không được hỗ trợ");
    }
    try {
      const response = await fetch(remoteUrl, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new ApiError(502, "Cloudinary không trả được file tài liệu");
      const contentLength = Number(response.headers.get("content-length")) || 0;
      if (contentLength > 20 * 1024 * 1024) throw new ApiError(413, "Tài liệu vượt quá giới hạn xem trước");
      file = Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(502, "Không thể tải tài liệu từ Cloudinary");
    }
  }

  if (file.length > 20 * 1024 * 1024) throw new ApiError(413, "Tài liệu vượt quá giới hạn xem trước");
  if (mimeType === "application/pdf" && file.subarray(0, 5).toString() !== "%PDF-") {
    throw new ApiError(415, "File được tải lên không phải PDF hợp lệ");
  }
  if (mimeType.endsWith("wordprocessingml.document") && file.subarray(0, 2).toString() !== "PK") {
    throw new ApiError(415, "File được tải lên không phải DOCX hợp lệ");
  }

  return { file, mimeType };
};

export const saveContentProgress = async ({ classId, contentId, studentId, completed, lastPositionSec }) => {
  await assertEnrolled(classId, studentId);

  // Content phải thuộc đúng lớp này (đã published) — chống ghi tiến độ chéo lớp
  const content = await prisma.content.findFirst({
    where: { id: contentId, ...publishedContentWhere(classId) },
    select: { id: true, type: true, video: { select: { durationSecond: true } } },
  });
  if (!content) throw new ApiError(404, "Content not found");

  if (completed === true && content.type === "DOCUMENT" && Number(lastPositionSec) < 300) {
    throw new ApiError(400, "Cần đọc tài liệu đủ 5 phút để hoàn thành");
  }
  if (completed === true && content.type === "VIDEO" && content.video?.durationSecond && Number(lastPositionSec) < content.video.durationSecond - 1) {
    throw new ApiError(400, "Cần xem hết video để hoàn thành");
  }

  await prisma.contentProgress.upsert({
    where: { contentId_studentId: { contentId, studentId } },
    update: {
      ...(completed !== undefined && { completed }),
      ...(lastPositionSec !== undefined && { lastPositionSec }),
    },
    create: { contentId, studentId, completed: Boolean(completed), lastPositionSec: lastPositionSec ?? 0 },
  });

  // Tính lại % tiến độ enrollment từ server — không tin số liệu client
  const [total, done] = await Promise.all([
    prisma.content.count({ where: publishedContentWhere(classId) }),
    prisma.contentProgress.count({ where: { studentId, completed: true, content: publishedContentWhere(classId) } }),
  ]);
  const progress = total > 0 ? Math.round((done / total) * 10000) / 100 : 0;
  const enrollment = await prisma.enrollment.findFirst({ where: { classId, studentId } });
  const status = progress >= 100 ? "COMPLETED" : progress > 0 ? "IN_PROGRESS" : enrollment.status;
  await prisma.enrollment.update({
    where: { classId_studentId: { classId, studentId } },
    data: { progress, status, ...(status === "COMPLETED" && !enrollment.completedAt && { completedAt: new Date() }) },
  });

  return { progress, completedCount: done, totalCount: total };
};

/* ================= Quiz ================= */

// Lưu kết quả quiz phát trong buổi live — gọi ngay khi SV nộp bài trong phòng live
export const saveLiveQuizResult = async ({ sessionId, studentId, title, quizSnapshot, answers, correct, total, scorePercent }) => {
  const session = await prisma.liveSession.findUnique({
    where: { id: sessionId },
    select: { id: true, classId: true },
  });
  if (!session) throw new ApiError(404, "Session not found");
  await assertEnrolled(session.classId, studentId);

  if (!title || !Array.isArray(quizSnapshot?.questions)) throw new ApiError(400, "Thiếu dữ liệu quiz");

  return prisma.liveQuizResult.create({
    data: {
      sessionId,
      classId: session.classId,
      studentId,
      title,
      quizSnapshot,
      answers: answers ?? [],
      correct: Number(correct) || 0,
      total: Number(total) || quizSnapshot.questions.length,
      scorePercent: Math.max(0, Math.min(100, Number(scorePercent) || 0)),
    },
  });
};

export const getLiveQuizResults = async ({ classId, studentId }) => {
  await assertEnrolled(classId, studentId);
  return prisma.liveQuizResult.findMany({
    where: { classId, studentId },
    orderBy: { createdAt: "desc" },
  });
};

export const getQuizzes = async ({ classId, studentId }) => {
  await assertEnrolled(classId, studentId);

  const contents = await prisma.content.findMany({
    where: { ...publishedContentWhere(classId), type: "QUIZ" },
    include: {
      quiz: { include: { _count: { select: { questions: true } } } },
      module: { select: { title: true, lecture: { select: { title: true } } } },
    },
  });

  const quizIds = contents.map((c) => c.quiz?.id).filter(Boolean);
  const attempts = quizIds.length
    ? await prisma.quizAttempt.findMany({
        where: { studentId, quizId: { in: quizIds } },
        orderBy: { startedAt: "desc" },
      })
    : [];

  return contents.map((c) => {
    const my = attempts.filter((a) => a.quizId === c.quiz.id);
    const best = my.reduce((b, a) => (!b || Number(a.score) > Number(b.score) ? a : b), null);
    return {
      contentId: c.id,
      quizId: c.quiz.id,
      title: c.quiz.title || c.title,
      lecture: c.module.lecture.title,
      module: c.module.title,
      questionCount: c.quiz._count.questions,
      timeLimitMin: c.quiz.timeLimitMin,
      passScore: c.quiz.passScore,
      deadline: c.quiz.deadline,
      showAnswers: c.quiz.showAnswers,
      attemptCount: my.length,
      bestScore: best ? best.score : null,
      bestAttemptId: best ? best.id : null,
      passed: best ? best.passed : null,
      expired: c.quiz.deadline ? new Date(c.quiz.deadline) < new Date() : false,
    };
  });
};

export const getQuizAttempt = async ({ attemptId, studentId }) => {
  const attempt = await prisma.quizAttempt.findFirst({
    where: { id: attemptId, studentId },
    include: {
      quiz: {
        include: {
          questions: {
            orderBy: { orderIndex: "asc" },
            include: { answers: { orderBy: { orderIndex: "asc" } } },
          },
        },
      },
    },
  });
  if (!attempt) throw new ApiError(404, "Attempt not found");

  const showAnswers = attempt.quiz.showAnswers;
  const myAnswers = attempt.answers || [];
  const questions = attempt.quiz.questions.map((q) => ({
    id: q.id,
    content: q.content,
    score: q.score,
    myAnswerId: myAnswers.find((a) => a.questionId === q.id)?.answerId ?? null,
    answers: q.answers.map((a) => ({
      id: a.id,
      content: a.content,
      // Chỉ lộ đáp án đúng khi giảng viên cho phép
      ...(showAnswers && { isCorrect: a.isCorrect }),
    })),
  }));

  return {
    id: attempt.id,
    quizTitle: attempt.quiz.title,
    score: attempt.score,
    passed: attempt.passed,
    passScore: attempt.quiz.passScore,
    submittedAt: attempt.submittedAt,
    showAnswers,
    questions,
  };
};

/* ================= Assignments ================= */

export const getAssignments = async ({ classId, studentId }) => {
  await assertEnrolled(classId, studentId);
  return prisma.assignment.findMany({
    where: { classId, isPublished: true },
    orderBy: [{ deadline: "asc" }, { createdAt: "desc" }],
    include: { submissions: { where: { studentId } } },
  });
};

export const submitAssignment = async ({ classId, assignmentId, studentId, fileUrl, note }) => {
  await assertEnrolled(classId, studentId);
  if (!fileUrl) throw new ApiError(400, "Thiếu file bài nộp");

  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, classId, isPublished: true },
  });
  if (!assignment) throw new ApiError(404, "Assignment not found");
  if (assignment.deadline && new Date(assignment.deadline) < new Date()) {
    throw new ApiError(400, "Đã quá hạn nộp bài");
  }

  const existing = await prisma.assignmentSubmission.findUnique({
    where: { assignmentId_studentId: { assignmentId, studentId } },
  });
  if (existing) {
    if (!assignment.allowResubmit) throw new ApiError(400, "Bài tập này không cho phép nộp lại");
    return prisma.assignmentSubmission.update({
      where: { assignmentId_studentId: { assignmentId, studentId } },
      data: { fileUrl, note, attempt: existing.attempt + 1, status: "SUBMITTED", score: null, feedback: existing.feedback, submittedAt: new Date() },
    });
  }
  return prisma.assignmentSubmission.create({
    data: { assignmentId, studentId, fileUrl, note },
  });
};

/* ================= Điểm ================= */

export const getGrades = async ({ classId, studentId }) => {
  const enrollment = await assertEnrolled(classId, studentId);
  const [quizzes, assignments] = await Promise.all([
    getQuizzes({ classId, studentId }),
    prisma.assignment.findMany({
      where: { classId, isPublished: true },
      orderBy: { createdAt: "asc" },
      include: { submissions: { where: { studentId }, select: { score: true, status: true, feedback: true, submittedAt: true } } },
    }),
  ]);

  return {
    quizzes: quizzes.map((q) => ({ title: q.title, bestScore: q.bestScore, passed: q.passed, attemptCount: q.attemptCount })),
    assignments: assignments.map((a) => ({
      title: a.title,
      maxScore: a.maxScore,
      score: a.submissions[0]?.score ?? null,
      status: a.submissions[0]?.status ?? null,
      feedback: a.submissions[0]?.feedback ?? null,
    })),
    summary: { progress: enrollment.progress, avgScore: enrollment.avgScore, status: enrollment.status },
  };
};

/* ================= Thành viên ================= */

export const getMembers = async ({ classId, studentId }) => {
  await assertEnrolled(classId, studentId);
  const classItem = await prisma.class.findUnique({
    where: { id: classId },
    include: {
      teacher: { select: { id: true, fullName: true, avatarUrl: true, specialization: true } },
      enrollments: {
        where: { status: { in: ACTIVE_ENROLL } },
        include: { student: { select: { id: true, fullName: true, avatarUrl: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  return {
    teacher: classItem.teacher,
    students: classItem.enrollments.map((e) => e.student),
  };
};

/* ================= Thông báo ================= */

export const getAnnouncements = async ({ classId, studentId }) => {
  await assertEnrolled(classId, studentId);
  const items = await prisma.announcement.findMany({
    where: { classId },
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { id: true, fullName: true, avatarUrl: true } },
      reads: { where: { userId: studentId }, select: { readAt: true } },
    },
  });
  return items.map(({ reads, ...a }) => ({ ...a, isRead: reads.length > 0 }));
};

export const markAnnouncementRead = async ({ classId, announcementId, studentId }) => {
  await assertEnrolled(classId, studentId);
  const ann = await prisma.announcement.findFirst({ where: { id: announcementId, classId }, select: { id: true } });
  if (!ann) throw new ApiError(404, "Announcement not found");
  await prisma.announcementRead.upsert({
    where: { announcementId_userId: { announcementId, userId: studentId } },
    update: {},
    create: { announcementId, userId: studentId },
  });
  return { message: "OK" };
};

/* ================= Tài nguyên ================= */

export const getResources = async ({ classId, studentId, search }) => {
  await assertEnrolled(classId, studentId);
  const [contents, assignments] = await Promise.all([
    prisma.content.findMany({
      where: {
        ...publishedContentWhere(classId),
        type: { in: ["VIDEO", "DOCUMENT"] },
        ...(search && { title: { contains: search, mode: "insensitive" } }),
      },
      include: {
        video: { select: { videoUrl: true, durationSecond: true } },
        document: { select: { fileUrl: true, fileType: true, fileSize: true } },
        module: { select: { title: true, lecture: { select: { title: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.assignment.findMany({
      where: {
        classId, isPublished: true, fileUrl: { not: null },
        ...(search && { title: { contains: search, mode: "insensitive" } }),
      },
      select: { id: true, title: true, fileUrl: true, createdAt: true },
    }),
  ]);

  return [
    ...contents.map((c) => ({
      id: c.id,
      kind: c.type,
      title: c.title,
      url: c.type === "VIDEO" ? c.video?.videoUrl : c.document?.fileUrl,
      meta: c.type === "VIDEO" ? { durationSecond: c.video?.durationSecond } : { fileType: c.document?.fileType, fileSize: c.document?.fileSize },
      source: `${c.module.lecture.title} › ${c.module.title}`,
      createdAt: c.createdAt,
    })),
    ...assignments.map((a) => ({
      id: a.id,
      kind: "ASSIGNMENT_FILE",
      title: `Đề bài: ${a.title}`,
      url: a.fileUrl,
      meta: {},
      source: "Bài tập",
      createdAt: a.createdAt,
    })),
  ].sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt));
};
