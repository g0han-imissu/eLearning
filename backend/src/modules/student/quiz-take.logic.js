import crypto from "crypto";

// Logic thuần cho làm bài quiz/kỳ thi (không DB) — dễ unit test.

export const SUBMIT_GRACE_MS = 30 * 1000; // bù trễ mạng khi hết giờ

// Thời điểm hết giờ của 1 lần làm: min(bắt đầu + thời lượng, deadline). null = không giới hạn
export const attemptExpiresAt = ({ startedAt, timeLimitMin, deadline }) => {
  const limits = [];
  if (timeLimitMin) limits.push(new Date(startedAt).getTime() + timeLimitMin * 60 * 1000);
  if (deadline) limits.push(new Date(deadline).getTime());
  return limits.length ? new Date(Math.min(...limits)) : null;
};

export const isPastGrace = (expiresAt, now = new Date()) =>
  Boolean(expiresAt) && now.getTime() > new Date(expiresAt).getTime() + SUBMIT_GRACE_MS;

// Xáo trộn ổn định theo seed (attemptId) — mở lại bài vẫn thấy cùng thứ tự
export const seededShuffle = (items, seed) => {
  const arr = [...items];
  let h = crypto.createHash("sha256").update(String(seed)).digest();
  let i = arr.length;
  let k = 0;
  while (i > 1) {
    if (k + 4 > h.length) {
      h = crypto.createHash("sha256").update(h).digest();
      k = 0;
    }
    const r = h.readUInt32BE(k) / 0x100000000;
    k += 4;
    const j = Math.floor(r * i);
    i -= 1;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// Câu hỏi gửi cho sinh viên: KHÔNG có isCorrect
export const publicQuestions = (questions, { shuffle = false, seed = "" } = {}) => {
  const list = shuffle ? seededShuffle(questions, seed) : questions;
  return list.map((q) => ({
    id: q.id,
    content: q.content,
    score: Number(q.score),
    answers: (shuffle ? seededShuffle(q.answers, `${seed}:${q.id}`) : q.answers).map((a) => ({ id: a.id, content: a.content })),
  }));
};

// Chấm điểm phía server. answers: [{ questionId, answerId }]; answerId phải thuộc đúng câu hỏi.
export const gradeAttempt = (questions, answers, passScore) => {
  const picked = new Map();
  for (const a of Array.isArray(answers) ? answers : []) {
    if (a && typeof a.questionId === "string" && typeof a.answerId === "string") picked.set(a.questionId, a.answerId);
  }

  let earned = 0;
  let total = 0;
  const saved = [];
  for (const q of questions) {
    const score = Number(q.score);
    total += score;
    const answerId = picked.get(q.id);
    const answer = answerId ? q.answers.find((x) => x.id === answerId) : null;
    if (answer) saved.push({ questionId: q.id, answerId: answer.id });
    if (answer?.isCorrect) earned += score;
  }

  const scorePercent = total > 0 ? Math.round((earned / total) * 10000) / 100 : 0;
  return {
    answers: saved,
    earnedScore: earned,
    totalScore: total,
    scorePercent,
    passed: scorePercent >= Number(passScore),
  };
};

// Điểm TB của SV trong lớp = trung bình điểm cao nhất của từng quiz
export const averageBestScore = (attempts) => {
  const best = new Map();
  for (const a of attempts) {
    const s = Number(a.score);
    if (!best.has(a.quizId) || s > best.get(a.quizId)) best.set(a.quizId, s);
  }
  if (!best.size) return 0;
  return Math.round(([...best.values()].reduce((x, y) => x + y, 0) / best.size) * 100) / 100;
};
