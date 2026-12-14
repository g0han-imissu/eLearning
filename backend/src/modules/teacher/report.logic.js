// Logic thuần (không truy cập DB) để tính KPI học tập — dễ unit test.

const DAY_MS = 24 * 60 * 60 * 1000;
export const INACTIVE_DAYS = 14;

const round1 = (n) => Math.round(n * 10) / 10;
const avg = (arr) => (arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : null);

// Mức nguy cơ bỏ học: đếm số dấu hiệu xấu
//  - tiến độ < 40%
//  - điểm quiz trung bình < 50 (chỉ khi đã có bài làm)
//  - tỉ lệ tham gia live < 60% (chỉ khi lớp đã có buổi live)
//  - không hoạt động quá 14 ngày (hoặc chưa từng hoạt động)
// 0 dấu hiệu → LOW, 1 → MEDIUM, ≥ 2 → HIGH
export const computeRisk = ({ progress, avgQuizScore, attendanceRate, lastActiveAt }, now = new Date()) => {
  const reasons = [];
  if (progress < 40) reasons.push("Tiến độ thấp");
  if (avgQuizScore !== null && avgQuizScore < 50) reasons.push("Điểm quiz thấp");
  if (attendanceRate !== null && attendanceRate < 60) reasons.push("Ít tham gia live");
  if (!lastActiveAt || now - new Date(lastActiveAt) > INACTIVE_DAYS * DAY_MS) {
    reasons.push(lastActiveAt ? `Không hoạt động > ${INACTIVE_DAYS} ngày` : "Chưa hoạt động");
  }
  const level = reasons.length >= 2 ? "HIGH" : reasons.length === 1 ? "MEDIUM" : "LOW";
  return { level, reasons };
};

const latest = (...dates) => {
  const ts = dates.flat().filter(Boolean).map((d) => new Date(d).getTime());
  return ts.length ? new Date(Math.max(...ts)) : null;
};

/**
 * Gộp dữ liệu thô thành bảng KPI theo từng sinh viên.
 * data = { enrollments, assignments, quizAttempts, liveQuizResults, sessions, attendances, contentActivity }
 */
export const buildReportRows = (data, now = new Date()) => {
  const { enrollments, assignments, quizAttempts, liveQuizResults, sessions, attendances, contentActivity } = data;
  const sessionCount = sessions.length;

  return enrollments.map((e) => {
    const sid = e.student.id;

    // Quiz bài giảng: lấy điểm cao nhất mỗi quiz rồi lấy trung bình
    const bestByQuiz = new Map();
    for (const a of quizAttempts) {
      if (a.studentId !== sid) continue;
      const s = Number(a.score);
      if (!bestByQuiz.has(a.quizId) || s > bestByQuiz.get(a.quizId)) bestByQuiz.set(a.quizId, s);
    }
    const avgQuizScore = avg([...bestByQuiz.values()]);

    const myLive = liveQuizResults.filter((r) => r.studentId === sid);
    const avgLiveQuiz = avg(myLive.map((r) => Number(r.scorePercent)));

    const assignmentScores = assignments.map((asg) => {
      const sub = asg.submissions.find((s) => s.studentId === sid);
      return {
        assignmentId: asg.id,
        title: asg.title,
        maxScore: Number(asg.maxScore),
        score: sub?.score != null ? Number(sub.score) : null,
        status: sub?.status ?? "MISSING",
        submittedAt: sub?.submittedAt ?? null,
      };
    });
    const graded = assignmentScores.filter((x) => x.score !== null && x.maxScore > 0);
    const avgAssignment = avg(graded.map((x) => (x.score / x.maxScore) * 100));

    const myAttendance = attendances.filter((a) => a.userId === sid);
    const present = myAttendance.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
    const attendanceRate = sessionCount ? (present / sessionCount) * 100 : null;

    const lastActiveAt = latest(
      contentActivity.filter((c) => c.studentId === sid).map((c) => c.updatedAt),
      quizAttempts.filter((a) => a.studentId === sid).map((a) => a.submittedAt || a.startedAt),
      assignmentScores.map((x) => x.submittedAt),
      myLive.map((r) => r.createdAt),
      myAttendance.map((a) => a.joinedAt)
    );

    const progress = Number(e.progress);
    const risk = computeRisk({ progress, avgQuizScore, attendanceRate, lastActiveAt }, now);

    return {
      studentId: sid,
      fullName: e.student.fullName,
      email: e.student.email ?? null,
      username: e.student.username ?? null,
      enrollmentStatus: e.status,
      progress: round1(progress),
      avgQuizScore: avgQuizScore === null ? null : round1(avgQuizScore),
      avgLiveQuiz: avgLiveQuiz === null ? null : round1(avgLiveQuiz),
      avgAssignment: avgAssignment === null ? null : round1(avgAssignment),
      attendance: { present, total: sessionCount, rate: attendanceRate === null ? null : round1(attendanceRate) },
      assignments: assignmentScores,
      lastActiveAt,
      riskLevel: risk.level,
      riskReasons: risk.reasons,
    };
  });
};

// Số liệu tổng hợp cho dashboard
export const summarize = (rows) => {
  const pick = (k) => rows.map((r) => r[k]).filter((v) => v !== null && v !== undefined);
  const rates = rows.map((r) => r.attendance.rate).filter((v) => v !== null);
  const round = (v) => (v === null ? null : round1(v));
  return {
    studentCount: rows.length,
    avgProgress: round(avg(pick("progress"))),
    avgQuizScore: round(avg(pick("avgQuizScore"))),
    avgAssignment: round(avg(pick("avgAssignment"))),
    avgAttendance: round(avg(rates)),
    risk: {
      HIGH: rows.filter((r) => r.riskLevel === "HIGH").length,
      MEDIUM: rows.filter((r) => r.riskLevel === "MEDIUM").length,
      LOW: rows.filter((r) => r.riskLevel === "LOW").length,
    },
  };
};
