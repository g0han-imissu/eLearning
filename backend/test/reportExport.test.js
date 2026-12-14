// Xuất Excel báo cáo lớp với Prisma giả lập.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";

const now = new Date();
const fake = {
  enrollment: { findMany: async () => [{ status: "ENROLLED", progress: 55, student: { id: "a", fullName: "Nguyễn An", email: "an@x.vn" } }] },
  assignment: { findMany: async () => [{ id: "as1", title: "BT1", maxScore: 10, submissions: [{ studentId: "a", score: 9, status: "GRADED", submittedAt: now }] }] },
  quizAttempt: { findMany: async () => [] },
  liveQuizResult: { findMany: async () => [] },
  liveSession: { findMany: async () => [{ id: "s1", title: "Buổi 1", startAt: now }] },
  contentProgress: { findMany: async () => [] },
  sessionAttendance: { findMany: async () => [{ sessionId: "s1", userId: "a", status: "PRESENT", joinedAt: now }] },
};
mock.module("../src/lib/prisma.js", { exports: { default: fake, prismaAdmin: fake } });
mock.module("../src/modules/teacher/class-manage.service.js", {
  exports: { assertClassAccess: async () => ({ id: "c1", code: "IT 01", title: "Web" }) },
});

const { exportClassReportXlsx } = await import("../src/modules/teacher/report.service.js");

test("excel has grade, attendance and summary sheets", async () => {
  const { buffer, fileName } = await exportClassReportXlsx({ classId: "c1", user: {} });
  assert.equal(fileName, "bao-cao-IT_01.xlsx");
  const wb = XLSX.read(buffer, { type: "buffer" });
  assert.deepEqual(wb.SheetNames, ["Bảng điểm", "Điểm danh", "Tổng quan"]);

  const [row] = XLSX.utils.sheet_to_json(wb.Sheets["Bảng điểm"]);
  assert.equal(row["Họ tên"], "Nguyễn An");
  assert.equal(row["BT: BT1 (/10)"], 9);
  assert.equal(row["Tham gia live (%)"], 100);

  const [att] = XLSX.utils.sheet_to_json(wb.Sheets["Điểm danh"]);
  assert.equal(att["Có mặt"], "1/1");
});
