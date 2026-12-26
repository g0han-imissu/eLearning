import prisma from "../../lib/prisma.js";
import ApiError from "../../utils/apiError.js";
import { refreshClassProgress } from "../content/content.repository.js";
import {
  attemptExpiresAt, isPastGrace, publicQuestions, gradeAttempt, averageBestScore,
} from "./quiz-take.logic.js";

const ACTIVE_ENROLL = ["ENROLLED", "IN_PROGRESS", "COMPLETED"];

const loadQuizForClass = async (quizId, classId) => {
  const quiz = await prisma.quiz.findFirst({
    // Quiz phải nằm trong bài giảng ĐÃ xuất bản của chính lớp này
    where: { id: quizId, content: { module: { lecture: { classId, isPublished: true } } } },
    include: {
      questions: { orderBy: { orderIndex: "asc" }, include: { answers: { orderBy: { orderIndex: "asc" } } } },
    },
  });
  if (!quiz) throw new ApiError(404, "Không tìm thấy bài kiểm tra trong lớp này");
  return quiz;
};

const assertEnrolled = async (classId, studentId) => {
  const enrollment = await prisma.enrollment.findFirst({
    where: { classId, studentId, status: { in: ACTIVE_ENROLL } },
  });
  if (!enrollment) throw new ApiError(404, "Không tìm thấy lớp học");
  return enrollment;
};

// Chấm + chốt 1 lần làm, cập nhật điểm TB trong lớp
const finalizeAttempt = async (attempt, quiz, answers, focusLostCount) => {
  const result = gradeAttempt(quiz.questions, answers, quiz.passScore);
  const updated = await prisma.quizAttempt.update({
    where: { id: attempt.id },
    data: {
      answers: result.answers,
      score: result.scorePercent,
      passed: result.passed,
      submittedAt: new Date(),
      focusLostCount: Math.max(attempt.focusLostCount ?? 0, Number.isInteger(focusLostCount) ? Math.min(focusLostCount, 10000) : 0),
    },
  });

  const submitted = await prisma.quizAttempt.findMany({
    where: { classId: attempt.classId, studentId: attempt.studentId, submittedAt: { not: null } },
    select: { quizId: true, score: true },
  });
  const enrollment = await prisma.enrollment.findUnique({
    where: { classId_studentId: { classId: attempt.classId, studentId: attempt.studentId } },
  });
  if (enrollment) {
    await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: {
        avgScore: averageBestScore(submitted),
        ...(enrollment.status === "ENROLLED" && { status: "IN_PROGRESS" }),
      },
    });
  }
  // Nộp quiz là hoàn thành nội dung đó, dù làm ở trang học hay ở tab Quiz
  await prisma.contentProgress.upsert({
    where: { contentId_studentId: { contentId: quiz.contentId, studentId: attempt.studentId } },
    update: { completed: true },
    create: { contentId: quiz.contentId, studentId: attempt.studentId, completed: true },
  });
  await refreshClassProgress(attempt.classId, attempt.studentId);
  return { attempt: updated, result };
};

const attemptPayload = (attempt, quiz) => ({
  attemptId: attempt.id,
  startedAt: attempt.startedAt,
  expiresAt: attemptExpiresAt({ startedAt: attempt.startedAt, timeLimitMin: quiz.timeLimitMin, deadline: quiz.deadline }),
  quiz: {
    id: quiz.id,
    title: quiz.title,
    timeLimitMin: quiz.timeLimitMin,
    passScore: Number(quiz.passScore),
    deadline: quiz.deadline,
    maxAttempts: quiz.maxAttempts,
  },
  questions: publicQuestions(quiz.questions, { shuffle: quiz.shuffleQuestions, seed: attempt.id }),
});

// Bắt đầu (hoặc tiếp tục) làm bài
export const startAttempt = async ({ classId, quizId, studentId }) => {
  await assertEnrolled(classId, studentId);
  const quiz = await loadQuizForClass(quizId, classId);
  if (quiz.questions.length === 0) throw new ApiError(400, "Bài kiểm tra chưa có câu hỏi");
  if (quiz.deadline && new Date(quiz.deadline) < new Date()) throw new ApiError(400, "Bài kiểm tra đã quá hạn");

  // Còn lần làm dở → tiếp tục nếu còn giờ, hết giờ thì chốt với đáp án đã lưu (thường là 0 điểm)
  const open = await prisma.quizAttempt.findFirst({
    where: { quizId, studentId, classId, submittedAt: null },
    orderBy: { startedAt: "desc" },
  });
  if (open) {
    const expiresAt = attemptExpiresAt({ startedAt: open.startedAt, timeLimitMin: quiz.timeLimitMin, deadline: quiz.deadline });
    if (!isPastGrace(expiresAt)) return { ...attemptPayload(open, quiz), resumed: true };
    await finalizeAttempt(open, quiz, open.answers, open.focusLostCount);
  }

  if (quiz.maxAttempts) {
    const used = await prisma.quizAttempt.count({ where: { quizId, studentId, submittedAt: { not: null } } });
    if (used >= quiz.maxAttempts) throw new ApiError(400, `Bạn đã dùng hết ${quiz.maxAttempts} lần làm bài`);
  }

  const attempt = await prisma.quizAttempt.create({
    data: { quizId, studentId, classId, answers: [], score: 0, passed: false },
  });
  return { ...attemptPayload(attempt, quiz), resumed: false };
};

// Nộp bài — server chấm, chặn nộp sau khi hết giờ
export const submitAttempt = async ({ attemptId, studentId, answers, focusLostCount }) => {
  const attempt = await prisma.quizAttempt.findFirst({ where: { id: attemptId, studentId } });
  if (!attempt) throw new ApiError(404, "Không tìm thấy lần làm bài");
  if (attempt.submittedAt) throw new ApiError(400, "Bài này đã được nộp");

  await assertEnrolled(attempt.classId, studentId);
  const quiz = await loadQuizForClass(attempt.quizId, attempt.classId);
  const expiresAt = attemptExpiresAt({ startedAt: attempt.startedAt, timeLimitMin: quiz.timeLimitMin, deadline: quiz.deadline });

  if (isPastGrace(expiresAt)) {
    // Quá giờ: chốt với đáp án đã lưu trước đó, bỏ qua đáp án gửi muộn
    const { result } = await finalizeAttempt(attempt, quiz, attempt.answers, focusLostCount);
    throw new ApiError(400, `Đã hết thời gian làm bài. Bài được chốt với ${result.scorePercent}%.`);
  }

  const { attempt: saved, result } = await finalizeAttempt(attempt, quiz, answers, focusLostCount);
  return {
    attemptId: saved.id,
    quizId: quiz.id,
    earnedScore: result.earnedScore,
    totalScore: result.totalScore,
    scorePercent: result.scorePercent,
    passed: result.passed,
    passScore: Number(quiz.passScore),
  };
};

// Lưu nháp đáp án + số lần rời tab trong lúc làm (để không mất bài khi rớt mạng)
export const saveDraft = async ({ attemptId, studentId, answers, focusLostCount }) => {
  const attempt = await prisma.quizAttempt.findFirst({ where: { id: attemptId, studentId, submittedAt: null } });
  if (!attempt) throw new ApiError(404, "Không tìm thấy lần làm bài đang mở");
  const quiz = await loadQuizForClass(attempt.quizId, attempt.classId);
  const expiresAt = attemptExpiresAt({ startedAt: attempt.startedAt, timeLimitMin: quiz.timeLimitMin, deadline: quiz.deadline });
  if (isPastGrace(expiresAt)) throw new ApiError(400, "Đã hết thời gian làm bài");

  const { answers: clean } = gradeAttempt(quiz.questions, answers, quiz.passScore);
  await prisma.quizAttempt.update({
    where: { id: attempt.id },
    data: {
      answers: clean,
      focusLostCount: Math.max(attempt.focusLostCount, Number.isInteger(focusLostCount) ? Math.min(focusLostCount, 10000) : 0),
    },
  });
  return { ok: true };
};
