import { Router } from "express";
import { me, myProgress, updateProgress, myEnrollments, joinByCode } from "./student.controller.js";
import * as quizTake from "./quiz-take.controller.js";
import * as classDetail from "./class-detail.controller.js";

const router = Router();

router.get("/me", me);
router.get("/progress", myProgress);
router.get("/enrollments", myEnrollments);
router.post("/join", joinByCode);
router.patch("/progress", updateProgress);

// Chi tiết lớp học — mọi endpoint đều kiểm tra SV đã ghi danh
router.get("/classes/:classId/overview", classDetail.overview);
router.get("/classes/:classId/contents", classDetail.contents);
router.get("/classes/:classId/contents/:contentId/document-preview", classDetail.documentPreview);
router.post("/classes/:classId/contents/:contentId/progress", classDetail.saveProgress);
router.get("/classes/:classId/quizzes", classDetail.quizzes);
router.get("/classes/:classId/live-quiz-results", classDetail.liveQuizResults);
// Kết quả quiz live do socket server tự chấm và lưu (src/lib/socket.js) — không có endpoint ghi
router.get("/quiz-attempts/:attemptId", classDetail.quizAttempt);
// Làm bài quiz / kỳ thi — server giữ đáp án, tính giờ và chấm điểm
router.post("/classes/:classId/quizzes/:quizId/attempts", quizTake.start);
router.put("/quiz-attempts/:attemptId/draft", quizTake.draft);
router.post("/quiz-attempts/:attemptId/submit", quizTake.submit);
router.get("/classes/:classId/assignments", classDetail.assignments);
router.post("/classes/:classId/assignments/:assignmentId/submissions", classDetail.submitAssignment);
router.get("/classes/:classId/grades", classDetail.grades);
router.get("/classes/:classId/members", classDetail.members);
router.get("/classes/:classId/announcements", classDetail.announcements);
router.post("/classes/:classId/announcements/:announcementId/read", classDetail.markAnnouncementRead);
router.get("/classes/:classId/resources", classDetail.resources);

export default router;
