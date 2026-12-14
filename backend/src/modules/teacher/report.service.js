import * as XLSX from "xlsx";
import prisma from "../../lib/prisma.js";
import { assertClassAccess } from "./class-manage.service.js";
import { buildReportRows, summarize } from "./report.logic.js";

const ACTIVE_ENROLL = ["ENROLLED", "IN_PROGRESS", "COMPLETED"];

// Đọc toàn bộ dữ liệu thô của 1 lớp (prisma đã scope theo organization)
const loadClassData = async (classId) => {
  const [enrollments, assignments, quizAttempts, liveQuizResults, sessions, contentActivity] = await Promise.all([
    prisma.enrollment.findMany({
      where: { classId, status: { in: ACTIVE_ENROLL } },
      include: { student: { select: { id: true, fullName: true, email: true, username: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.assignment.findMany({
      where: { classId },
      orderBy: { createdAt: "asc" },
      include: { submissions: { select: { studentId: true, score: true, status: true, submittedAt: true } } },
    }),
    prisma.quizAttempt.findMany({
      where: { classId, submittedAt: { not: null } },
      select: { quizId: true, studentId: true, score: true, startedAt: true, submittedAt: true },
    }),
    prisma.liveQuizResult.findMany({
      where: { classId },
      select: { studentId: true, scorePercent: true, createdAt: true },
    }),
    prisma.liveSession.findMany({
      where: { classId },
      select: { id: true, title: true, startAt: true },
      orderBy: { startAt: "asc" },
    }),
    prisma.contentProgress.findMany({
      where: { content: { module: { lecture: { classId } } } },
      select: { studentId: true, updatedAt: true },
    }),
  ]);

  const attendances = sessions.length
    ? await prisma.sessionAttendance.findMany({
        where: { sessionId: { in: sessions.map((s) => s.id) } },
        select: { sessionId: true, userId: true, status: true, joinedAt: true },
      })
    : [];

  return { enrollments, assignments, quizAttempts, liveQuizResults, sessions, attendances, contentActivity };
};

export const getClassReport = async ({ classId, user }) => {
  const classItem = await assertClassAccess({ classId, user });
  const data = await loadClassData(classId);
  const rows = buildReportRows(data);
  return {
    class: { id: classItem.id, code: classItem.code, title: classItem.title },
    summary: summarize(rows),
    assignments: data.assignments.map((a) => ({ id: a.id, title: a.title, maxScore: Number(a.maxScore) })),
    sessions: data.sessions,
    students: rows,
    // Ma trận điểm danh cho sheet Excel
    _attendances: data.attendances,
  };
};

const RISK_LABEL = { HIGH: "Cao", MEDIUM: "Trung bình", LOW: "Thấp" };
const ATT_LABEL = { PRESENT: "Có mặt", LATE: "Muộn", ABSENT: "Vắng" };
const fmtDate = (d) => (d ? new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "");
const val = (v) => (v === null || v === undefined ? "" : v);

// Xuất Excel: sheet Bảng điểm, Điểm danh, Tổng quan
export const exportClassReportXlsx = async ({ classId, user }) => {
  const report = await getClassReport({ classId, user });
  const wb = XLSX.utils.book_new();

  const gradeRows = report.students.map((s, i) => {
    const row = {
      STT: i + 1,
      "Họ tên": s.fullName,
      "Email / Tên đăng nhập": s.email || s.username || "",
      "Tiến độ (%)": s.progress,
      "Quiz bài giảng TB (%)": val(s.avgQuizScore),
      "Quiz live TB (%)": val(s.avgLiveQuiz),
      "Bài tập TB (%)": val(s.avgAssignment),
      "Tham gia live (%)": val(s.attendance.rate),
    };
    for (const a of s.assignments) {
      row[`BT: ${a.title} (/${a.maxScore})`] = a.score ?? (a.status === "MISSING" ? "Chưa nộp" : "Chưa chấm");
    }
    row["Hoạt động gần nhất"] = fmtDate(s.lastActiveAt);
    row["Nguy cơ bỏ học"] = RISK_LABEL[s.riskLevel];
    row["Lý do"] = s.riskReasons.join("; ");
    return row;
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(gradeRows.length ? gradeRows : [{ "Thông báo": "Lớp chưa có sinh viên" }]), "Bảng điểm");

  const attIndex = new Map(report._attendances.map((a) => [`${a.sessionId}|${a.userId}`, a.status]));
  const attRows = report.students.map((s, i) => {
    const row = { STT: i + 1, "Họ tên": s.fullName };
    report.sessions.forEach((ses, j) => {
      const key = `Buổi ${j + 1}: ${ses.title} (${fmtDate(ses.startAt)})`;
      row[key] = ATT_LABEL[attIndex.get(`${ses.id}|${s.studentId}`)] || "Vắng";
    });
    row["Có mặt"] = `${s.attendance.present}/${s.attendance.total}`;
    return row;
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(attRows.length ? attRows : [{ "Thông báo": "Chưa có dữ liệu" }]), "Điểm danh");

  const sm = report.summary;
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      { "Chỉ số": "Lớp", "Giá trị": `${report.class.code} — ${report.class.title}` },
      { "Chỉ số": "Số sinh viên", "Giá trị": sm.studentCount },
      { "Chỉ số": "Tiến độ trung bình (%)", "Giá trị": val(sm.avgProgress) },
      { "Chỉ số": "Điểm quiz trung bình (%)", "Giá trị": val(sm.avgQuizScore) },
      { "Chỉ số": "Điểm bài tập trung bình (%)", "Giá trị": val(sm.avgAssignment) },
      { "Chỉ số": "Tỉ lệ tham gia live (%)", "Giá trị": val(sm.avgAttendance) },
      { "Chỉ số": "Nguy cơ cao", "Giá trị": sm.risk.HIGH },
      { "Chỉ số": "Nguy cơ trung bình", "Giá trị": sm.risk.MEDIUM },
      { "Chỉ số": "Xuất lúc", "Giá trị": fmtDate(new Date()) },
    ]),
    "Tổng quan"
  );

  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  const safeCode = String(report.class.code).replace(/[^\w.-]+/g, "_");
  return { buffer, fileName: `bao-cao-${safeCode}.xlsx` };
};
