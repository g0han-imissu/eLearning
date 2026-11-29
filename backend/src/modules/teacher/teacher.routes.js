import { Router } from "express";
import {
  listMyTeachingClasses, listStudentsByClass, getPendingRequests, approveOrRejectRequest,
  getMyProfile, getMyTeacherCourses, setMyTeacherCourses,
} from "./teacher.controller.js";
import * as classManage from "./class-manage.controller.js";

const router = Router();

// Bài tập
router.get("/classes/:classId/assignments", classManage.listAssignments);
router.post("/classes/:classId/assignments", classManage.createAssignment);
router.patch("/classes/:classId/assignments/:assignmentId", classManage.updateAssignment);
router.delete("/classes/:classId/assignments/:assignmentId", classManage.deleteAssignment);
router.get("/classes/:classId/assignments/:assignmentId/submissions", classManage.listSubmissions);
router.patch("/classes/:classId/submissions/:submissionId", classManage.gradeSubmission);

// Thông báo
router.get("/classes/:classId/announcements", classManage.listAnnouncements);
router.post("/classes/:classId/announcements", classManage.createAnnouncement);
router.delete("/classes/:classId/announcements/:announcementId", classManage.deleteAnnouncement);

// Cài đặt quiz (deadline, hiện đáp án)
router.patch("/classes/:classId/quizzes/:quizId/settings", classManage.updateQuizSettings);

router.get("/profile", getMyProfile);
router.get("/my-courses", getMyTeacherCourses);
router.put("/my-courses", setMyTeacherCourses);
router.get("/classes", listMyTeachingClasses);
router.get("/classes/:classId/students", listStudentsByClass);
router.get("/classes/:classId/requests", getPendingRequests);
router.post("/classes/:classId/requests", approveOrRejectRequest);

export default router;
