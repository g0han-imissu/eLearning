import { test } from "node:test";
import assert from "node:assert/strict";
import {
  attemptExpiresAt, isPastGrace, publicQuestions, gradeAttempt, averageBestScore, seededShuffle,
} from "../src/modules/student/quiz-take.logic.js";

const questions = [
  { id: "q1", content: "1+1", score: 1, answers: [{ id: "a1", content: "1", isCorrect: false }, { id: "a2", content: "2", isCorrect: true }] },
  { id: "q2", content: "2+2", score: 3, answers: [{ id: "b1", content: "4", isCorrect: true }, { id: "b2", content: "5", isCorrect: false }] },
];

test("questions sent to students have no isCorrect", () => {
  const pub = publicQuestions(questions, { shuffle: true, seed: "x" });
  assert.ok(!JSON.stringify(pub).includes("isCorrect"));
  assert.equal(pub.length, 2);
});

test("shuffle is stable per attempt and keeps all items", () => {
  const items = Array.from({ length: 20 }, (_, i) => i);
  const a = seededShuffle(items, "attempt-1");
  assert.deepEqual(a, seededShuffle(items, "attempt-1"));
  assert.deepEqual([...a].sort((x, y) => x - y), items);
  assert.notDeepEqual(a, seededShuffle(items, "attempt-2"));
});

test("grading is weighted by question score", () => {
  const full = gradeAttempt(questions, [{ questionId: "q1", answerId: "a2" }, { questionId: "q2", answerId: "b1" }], 50);
  assert.equal(full.scorePercent, 100);
  assert.ok(full.passed);
  const partial = gradeAttempt(questions, [{ questionId: "q2", answerId: "b1" }], 80);
  assert.equal(partial.scorePercent, 75);
  assert.equal(partial.passed, false);
});

test("answers from another question or unknown ids are ignored", () => {
  const r = gradeAttempt(questions, [{ questionId: "q1", answerId: "b1" }, { questionId: "zz", answerId: "a2" }], 50);
  assert.equal(r.scorePercent, 0);
  assert.deepEqual(r.answers, []);
  assert.equal(gradeAttempt(questions, null, 50).scorePercent, 0);
});

test("expiry uses the earlier of time limit and deadline", () => {
  const startedAt = new Date("2026-12-14T10:00:00Z");
  assert.equal(attemptExpiresAt({ startedAt, timeLimitMin: 15 }).toISOString(), "2026-12-14T10:15:00.000Z");
  assert.equal(
    attemptExpiresAt({ startedAt, timeLimitMin: 15, deadline: "2026-12-14T10:10:00Z" }).toISOString(),
    "2026-12-14T10:10:00.000Z"
  );
  assert.equal(attemptExpiresAt({ startedAt }), null);
});

test("30s grace after expiry", () => {
  const exp = new Date("2026-12-14T10:10:00Z");
  assert.equal(isPastGrace(exp, new Date("2026-12-14T10:10:29Z")), false);
  assert.equal(isPastGrace(exp, new Date("2026-12-14T10:10:31Z")), true);
  assert.equal(isPastGrace(null), false);
});

test("class average uses each quiz's best score", () => {
  assert.equal(averageBestScore([{ quizId: "x", score: 40 }, { quizId: "x", score: 80 }, { quizId: "y", score: 60 }]), 70);
  assert.equal(averageBestScore([]), 0);
});
