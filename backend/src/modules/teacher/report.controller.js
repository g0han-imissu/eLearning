import prisma from "../../lib/prisma.js";
import * as report from "./report.service.js";

// GET /teacher/classes/:classId/report — KPI từng sinh viên (JSON)
export const classReport = async (req, res, next) => {
  try {
    const { _attendances, ...data } = await report.getClassReport({ classId: req.params.classId, user: req.user });
    res.json(data);
  } catch (e) {
    next(e);
  }
};

// GET /teacher/classes/:classId/report.xlsx — tải file Excel
export const classReportXlsx = async (req, res, next) => {
  try {
    const { buffer, fileName } = await report.exportClassReportXlsx({ classId: req.params.classId, user: req.user });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.send(buffer);
  } catch (e) {
    next(e);
  }
};

// GET /teacher/reports/overview — tóm tắt KPI mọi lớp (GV: lớp của mình; ORG_ADMIN: cả tổ chức)
export const overview = async (req, res, next) => {
  try {
    const isAdmin = req.user.roles.includes("ORG_ADMIN");
    const classes = await prisma.class.findMany({
      where: isAdmin ? { status: { not: "ARCHIVED" } } : { teacherId: req.user.id, status: { not: "ARCHIVED" } },
      select: { id: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    const items = [];
    for (const c of classes) {
      const r = await report.getClassReport({ classId: c.id, user: req.user });
      items.push({
        class: r.class,
        summary: r.summary,
        atRisk: r.students
          .filter((s) => s.riskLevel === "HIGH")
          .map((s) => ({ studentId: s.studentId, fullName: s.fullName, reasons: s.riskReasons })),
      });
    }
    res.json({ classes: items });
  } catch (e) {
    next(e);
  }
};
