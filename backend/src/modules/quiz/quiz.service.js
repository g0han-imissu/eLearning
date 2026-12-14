import ApiError from "../../utils/apiError.js";
import * as repo from "./quiz.repository.js";
import prisma from "../../lib/prisma.js";

const assertCanEdit = (lecture, user) => {
  if (!user.roles.includes("ORG_ADMIN") && lecture.ownerId !== user.id) {
    throw new ApiError(403, "You can only edit your own lecture");
  }
};

// Quiz đầy đủ (có đáp án đúng) — chỉ chủ bài giảng / ORG_ADMIN.
// Sinh viên làm bài qua /student/.../attempts (server ẩn đáp án).
export const getQuiz = async (id, user) => {
  const quiz = await repo.findQuizById(id);
  if (!quiz) throw new ApiError(404, "Quiz not found");
  assertCanEdit(quiz.content.module.lecture, user);
  return quiz;
};

// Danh sách quiz/kỳ thi kèm thống kê (GV: bài giảng của mình; ORG_ADMIN: cả tổ chức)
export const listQuizzes = async (user) => {
  const isAdmin = user.roles.includes("ORG_ADMIN");
  const quizzes = await prisma.quiz.findMany({
    where: isAdmin ? {} : { content: { module: { lecture: { ownerId: user.id } } } },
    include: {
      _count: { select: { questions: true } },
      content: {
        select: {
          title: true,
          module: { select: { title: true, lecture: { select: { title: true, isPublished: true, class: { select: { id: true, code: true, title: true } } } } } },
        },
      },
      attempts: { where: { submittedAt: { not: null } }, select: { studentId: true, score: true, passed: true, focusLostCount: true } },
    },
  });

  return quizzes.map(({ attempts, content, _count, ...q }) => {
    const best = new Map();
    for (const a of attempts) {
      const cur = best.get(a.studentId);
      if (!cur || Number(a.score) > Number(cur.score)) best.set(a.studentId, a);
    }
    const bests = [...best.values()];
    return {
      ...q,
      passScore: Number(q.passScore),
      questionCount: _count.questions,
      lecture: content.module.lecture.title,
      isPublished: content.module.lecture.isPublished,
      class: content.module.lecture.class,
      stats: {
        attemptCount: attempts.length,
        studentCount: bests.length,
        avgBestScore: bests.length ? Math.round((bests.reduce((s, a) => s + Number(a.score), 0) / bests.length) * 10) / 10 : null,
        passRate: bests.length ? Math.round((bests.filter((a) => a.passed).length / bests.length) * 1000) / 10 : null,
        suspiciousAttempts: attempts.filter((a) => a.focusLostCount >= SUSPICIOUS_FOCUS_LOST).length,
      },
    };
  });
};

export const SUSPICIOUS_FOCUS_LOST = 3;

// Kết quả từng lần làm của 1 quiz
export const listAttempts = async (id, user) => {
  const quiz = await repo.findQuizById(id);
  if (!quiz) throw new ApiError(404, "Quiz not found");
  assertCanEdit(quiz.content.module.lecture, user);
  const attempts = await prisma.quizAttempt.findMany({
    where: { quizId: id, submittedAt: { not: null } },
    orderBy: { submittedAt: "desc" },
    include: { student: { select: { id: true, fullName: true, email: true, username: true } } },
  });
  return attempts.map((a) => ({
    id: a.id,
    student: a.student,
    score: Number(a.score),
    passed: a.passed,
    startedAt: a.startedAt,
    submittedAt: a.submittedAt,
    durationSec: Math.round((new Date(a.submittedAt) - new Date(a.startedAt)) / 1000),
    focusLostCount: a.focusLostCount,
    suspicious: a.focusLostCount >= SUSPICIOUS_FOCUS_LOST,
  }));
};

// Lưu cả bộ câu hỏi (giữ id cũ để bài đã nộp vẫn xem lại được)
export const replaceQuestions = async ({ id, questions, user }) => {
  const quiz = await repo.findQuizById(id);
  if (!quiz) throw new ApiError(404, "Quiz not found");
  assertCanEdit(quiz.content.module.lecture, user);

  const existingQ = new Map(quiz.questions.map((q) => [q.id, q]));
  for (const q of questions) {
    if (q.id && !existingQ.has(q.id)) throw new ApiError(400, "Câu hỏi không thuộc quiz này");
    if (q.id) {
      const ansIds = new Set(existingQ.get(q.id).answers.map((a) => a.id));
      if (q.answers.some((a) => a.id && !ansIds.has(a.id))) throw new ApiError(400, "Đáp án không thuộc câu hỏi này");
    }
  }

  await prisma.$transaction(async (tx) => {
    const keepIds = new Set(questions.filter((q) => q.id).map((q) => q.id));
    const toDelete = quiz.questions.filter((q) => !keepIds.has(q.id)).map((q) => q.id);
    if (toDelete.length) await tx.question.deleteMany({ where: { id: { in: toDelete } } });

    // Đẩy orderIndex sang vùng tạm để tránh vi phạm unique (quizId, orderIndex) khi sắp xếp lại
    for (const q of quiz.questions.filter((x) => keepIds.has(x.id))) {
      await tx.question.update({ where: { id: q.id }, data: { orderIndex: -1 - q.orderIndex - 100000 } });
    }

    for (const [qi, q] of questions.entries()) {
      let questionId = q.id;
      if (questionId) {
        await tx.question.update({ where: { id: questionId }, data: { content: q.content, score: q.score, orderIndex: qi } });
        const old = existingQ.get(questionId).answers;
        const keepA = new Set(q.answers.filter((a) => a.id).map((a) => a.id));
        const delA = old.filter((a) => !keepA.has(a.id)).map((a) => a.id);
        if (delA.length) await tx.answer.deleteMany({ where: { id: { in: delA } } });
        for (const a of old.filter((x) => keepA.has(x.id))) {
          await tx.answer.update({ where: { id: a.id }, data: { orderIndex: -1 - a.orderIndex - 100000 } });
        }
      } else {
        const created = await tx.question.create({ data: { quizId: id, content: q.content, score: q.score, orderIndex: qi } });
        questionId = created.id;
      }
      for (const [ai, a] of q.answers.entries()) {
        if (a.id) {
          await tx.answer.update({ where: { id: a.id }, data: { content: a.content, isCorrect: a.isCorrect, orderIndex: ai } });
        } else {
          await tx.answer.create({ data: { questionId, content: a.content, isCorrect: a.isCorrect, orderIndex: ai } });
        }
      }
    }
  });

  return repo.findQuizById(id);
};

export const updateQuiz = async ({ id, body, user }) => {
  const quiz = await repo.findQuizById(id);
  if (!quiz) throw new ApiError(404, "Quiz not found");
  assertCanEdit(quiz.content.module.lecture, user);
  return repo.updateQuiz(id, body);
};

export const createQuestion = async ({ body, user }) => {
  const quiz = await repo.findQuizById(body.quizId);
  if (!quiz) throw new ApiError(404, "Quiz not found");
  assertCanEdit(quiz.content.module.lecture, user);
  return repo.createQuestion(body);
};

export const updateQuestion = async ({ id, body, user }) => {
  const question = await repo.findQuestionById(id);
  if (!question) throw new ApiError(404, "Question not found");
  assertCanEdit(question.quiz.content.module.lecture, user);
  return repo.updateQuestion(id, body);
};

export const deleteQuestion = async ({ id, user }) => {
  const question = await repo.findQuestionById(id);
  if (!question) throw new ApiError(404, "Question not found");
  assertCanEdit(question.quiz.content.module.lecture, user);
  return repo.deleteQuestion(id);
};

export const createAnswer = async ({ body, user }) => {
  const question = await repo.findQuestionById(body.questionId);
  if (!question) throw new ApiError(404, "Question not found");
  assertCanEdit(question.quiz.content.module.lecture, user);
  return repo.createAnswer(body);
};

export const updateAnswer = async ({ id, body, user }) => {
  const answer = await repo.findAnswerById(id);
  if (!answer) throw new ApiError(404, "Answer not found");
  assertCanEdit(answer.question.quiz.content.module.lecture, user);
  return repo.updateAnswer(id, body);
};

export const deleteAnswer = async ({ id, user }) => {
  const answer = await repo.findAnswerById(id);
  if (!answer) throw new ApiError(404, "Answer not found");
  assertCanEdit(answer.question.quiz.content.module.lecture, user);
  return repo.deleteAnswer(id);
};
