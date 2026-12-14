import crypto from "crypto";

// Quiz live do server giữ và tự chấm — client sinh viên không bao giờ nhận đáp án đúng
// và không được tự gửi điểm.

const MAX_QUESTIONS = 50;
const MAX_ANSWERS = 10;
const MAX_TEXT = 1000;
const MIN_TIME = 5;
const MAX_TIME = 3600;
const SUBMIT_GRACE_MS = 5000; // bù trễ mạng khi hết giờ

const text = (v) => (typeof v === "string" ? v.trim().slice(0, MAX_TEXT) : "");

// Chuẩn hoá quiz giảng viên gửi lên. Trả null nếu dữ liệu không hợp lệ.
export const normalizeQuiz = (raw) => {
  if (!raw || typeof raw !== "object") return null;
  const title = text(raw.title);
  if (!title || !Array.isArray(raw.questions) || raw.questions.length === 0) return null;
  if (raw.questions.length > MAX_QUESTIONS) return null;

  const questions = [];
  for (const q of raw.questions) {
    const content = text(q?.content);
    if (!content || !Array.isArray(q.answers)) return null;
    const answers = q.answers
      .slice(0, MAX_ANSWERS)
      .map((a) => ({ content: text(a?.content), isCorrect: a?.isCorrect === true }));
    if (answers.length < 2 || !answers.some((a) => a.isCorrect)) return null;
    questions.push({ content, answers });
  }

  const t = Number(raw.timeLimitSec);
  const timeLimitSec = Number.isFinite(t) ? Math.min(MAX_TIME, Math.max(MIN_TIME, Math.round(t))) : 30;

  return {
    id: crypto.randomUUID(),
    title,
    timeLimitSec,
    questions,
    launchedAt: Date.now(),
    submissions: new Map(), // userId -> kết quả đã chấm
  };
};

// Bản gửi cho sinh viên: bỏ isCorrect
export const publicQuiz = (quiz) => ({
  id: quiz.id,
  title: quiz.title,
  timeLimitSec: quiz.timeLimitSec,
  questions: quiz.questions.map((q) => ({
    content: q.content,
    answers: q.answers.map((a) => ({ content: a.content })),
  })),
});

// Bản đầy đủ (có đáp án) để lưu lịch sử / cho sinh viên xem lại sau khi đã nộp
export const fullSnapshot = (quiz) => ({
  title: quiz.title,
  timeLimitSec: quiz.timeLimitSec,
  questions: quiz.questions,
});

export const isSubmissionOpen = (quiz, now = Date.now()) =>
  now <= quiz.launchedAt + quiz.timeLimitSec * 1000 + SUBMIT_GRACE_MS;

// selections: mảng chỉ số đáp án đã chọn theo thứ tự câu hỏi (null = bỏ trống)
export const gradeQuiz = (quiz, selections) => {
  const picked = Array.isArray(selections) ? selections : [];
  let correct = 0;
  const answers = quiz.questions.map((q, qi) => {
    const raw = picked[qi];
    const ai = Number.isInteger(raw) && raw >= 0 && raw < q.answers.length ? raw : null;
    const isCorrect = ai !== null && q.answers[ai].isCorrect;
    if (isCorrect) correct++;
    return { questionIndex: qi, selectedIndex: ai, isCorrect };
  });
  const total = quiz.questions.length;
  const scorePercent = Math.round((correct / total) * 10000) / 100;
  return { correct, total, scorePercent, answers };
};
