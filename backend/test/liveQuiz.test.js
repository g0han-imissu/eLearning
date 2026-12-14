import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeQuiz, publicQuiz, fullSnapshot, gradeQuiz, isSubmissionOpen } from "../src/lib/liveQuiz.js";

const raw = {
  title: "  Kiểm tra nhanh ",
  timeLimitSec: 20,
  questions: [
    { content: "1+1", answers: [{ content: "1" }, { content: "2", isCorrect: true }] },
    { content: "2+2", answers: [{ content: "4", isCorrect: true }, { content: "5" }] },
  ],
};

test("normalizeQuiz trims and keeps answers", () => {
  const q = normalizeQuiz(raw);
  assert.equal(q.title, "Kiểm tra nhanh");
  assert.equal(q.questions.length, 2);
  assert.equal(q.timeLimitSec, 20);
});

test("normalizeQuiz rejects invalid quizzes", () => {
  assert.equal(normalizeQuiz(null), null);
  assert.equal(normalizeQuiz({ title: "t", questions: [] }), null);
  assert.equal(normalizeQuiz({ title: "t", questions: [{ content: "x", answers: [{ content: "a" }, { content: "b" }] }] }), null, "no correct answer");
  assert.equal(normalizeQuiz({ title: "t", questions: [{ content: "x", answers: [{ content: "a", isCorrect: true }] }] }), null, "only one answer");
});

test("timeLimitSec is clamped", () => {
  assert.equal(normalizeQuiz({ ...raw, timeLimitSec: 1 }).timeLimitSec, 5);
  assert.equal(normalizeQuiz({ ...raw, timeLimitSec: 99999 }).timeLimitSec, 3600);
  assert.equal(normalizeQuiz({ ...raw, timeLimitSec: "abc" }).timeLimitSec, 30);
});

test("publicQuiz never contains correct answers", () => {
  const pub = publicQuiz(normalizeQuiz(raw));
  assert.ok(!JSON.stringify(pub).includes("isCorrect"));
  assert.ok(JSON.stringify(fullSnapshot(normalizeQuiz(raw))).includes("isCorrect"));
});

test("gradeQuiz scores on the server", () => {
  const q = normalizeQuiz(raw);
  assert.equal(gradeQuiz(q, [1, 0]).scorePercent, 100);
  assert.equal(gradeQuiz(q, [1, 1]).scorePercent, 50);
  assert.equal(gradeQuiz(q, [null, null]).correct, 0);
  assert.equal(gradeQuiz(q, [99, -1]).correct, 0, "out of range index");
  assert.equal(gradeQuiz(q, ["1", 0.5]).correct, 0, "non-integer index");
  assert.equal(gradeQuiz(q, "garbage").correct, 0);
});

test("submission window closes after time limit + grace", () => {
  const q = normalizeQuiz(raw);
  assert.ok(isSubmissionOpen(q, q.launchedAt + 20000));
  assert.ok(isSubmissionOpen(q, q.launchedAt + 24000));
  assert.ok(!isSubmissionOpen(q, q.launchedAt + 26000));
});
