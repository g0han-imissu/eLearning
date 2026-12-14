import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReportRows, summarize, computeRisk } from "../src/modules/teacher/report.logic.js";

const now = new Date("2026-12-14T00:00:00Z");

const data = {
  enrollments: [
    { status: "ENROLLED", progress: 90, student: { id: "a", fullName: "An" } },
    { status: "ENROLLED", progress: 10, student: { id: "b", fullName: "Bình" } },
  ],
  assignments: [{ id: "as1", title: "BT1", maxScore: 10, submissions: [{ studentId: "a", score: 8, status: "GRADED", submittedAt: "2026-12-10" }] }],
  quizAttempts: [
    { quizId: "q1", studentId: "a", score: 40, submittedAt: "2026-12-01" },
    { quizId: "q1", studentId: "a", score: 90, submittedAt: "2026-12-12" },
    { quizId: "q1", studentId: "b", score: 20, submittedAt: "2026-10-01" },
  ],
  liveQuizResults: [{ studentId: "a", scorePercent: 100, createdAt: "2026-12-13" }],
  sessions: [{ id: "s1" }, { id: "s2" }],
  attendances: [
    { sessionId: "s1", userId: "a", status: "PRESENT", joinedAt: "2026-12-13" },
    { sessionId: "s2", userId: "a", status: "LATE" },
  ],
  contentActivity: [],
};

test("per-student KPIs", () => {
  const [a, b] = buildReportRows(data, now);
  assert.equal(a.avgQuizScore, 90, "best score per quiz");
  assert.equal(a.avgAssignment, 80);
  assert.deepEqual(a.attendance, { present: 2, total: 2, rate: 100 });
  assert.equal(a.riskLevel, "LOW");
  assert.equal(b.attendance.rate, 0);
  assert.equal(b.assignments[0].status, "MISSING");
  assert.equal(b.riskLevel, "HIGH");
  assert.equal(b.riskReasons.length, 4);
});

test("summary aggregates", () => {
  const s = summarize(buildReportRows(data, now));
  assert.equal(s.studentCount, 2);
  assert.equal(s.avgProgress, 50);
  assert.deepEqual(s.risk, { HIGH: 1, MEDIUM: 0, LOW: 1 });
});

test("risk ignores signals with no data", () => {
  assert.equal(computeRisk({ progress: 100, avgQuizScore: null, attendanceRate: null, lastActiveAt: now }, now).level, "LOW");
  assert.equal(computeRisk({ progress: 30, avgQuizScore: null, attendanceRate: null, lastActiveAt: now }, now).level, "MEDIUM");
  assert.equal(computeRisk({ progress: 30, avgQuizScore: null, attendanceRate: null, lastActiveAt: null }, now).level, "HIGH");
});
