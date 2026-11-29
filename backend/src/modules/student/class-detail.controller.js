import * as cd from "./class-detail.service.js";

const h = (fn) => async (req, res, next) => {
  try { res.json(await fn(req)); } catch (e) { next(e); }
};

export const overview = h((req) => cd.getOverview({ classId: req.params.classId, studentId: req.user.id }));
export const contents = h((req) => cd.getContents({ classId: req.params.classId, studentId: req.user.id }));
export const documentPreview = async (req, res, next) => {
  try {
    const { file, mimeType } = await cd.getDocumentPreview({
      classId: req.params.classId,
      contentId: req.params.contentId,
      studentId: req.user.id,
    });
    const extension = mimeType === "application/pdf" ? "pdf" : "docx";
    res.set({
      "Content-Type": mimeType,
      "Content-Disposition": `inline; filename="lecture.${extension}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    }).send(file);
  } catch (e) { next(e); }
};
export const saveProgress = h((req) => cd.saveContentProgress({
  classId: req.params.classId,
  contentId: req.params.contentId,
  studentId: req.user.id,
  completed: req.body.completed,
  lastPositionSec: req.body.lastPositionSec,
}));
export const quizzes = h((req) => cd.getQuizzes({ classId: req.params.classId, studentId: req.user.id }));
export const liveQuizResults = h((req) => cd.getLiveQuizResults({ classId: req.params.classId, studentId: req.user.id }));
export const saveLiveQuizResult = h((req) => cd.saveLiveQuizResult({
  sessionId: req.body.sessionId,
  studentId: req.user.id,
  title: req.body.title,
  quizSnapshot: req.body.quizSnapshot,
  answers: req.body.answers,
  correct: req.body.correct,
  total: req.body.total,
  scorePercent: req.body.scorePercent,
}));
export const quizAttempt = h((req) => cd.getQuizAttempt({ attemptId: req.params.attemptId, studentId: req.user.id }));
export const assignments = h((req) => cd.getAssignments({ classId: req.params.classId, studentId: req.user.id }));
export const submitAssignment = h((req) => cd.submitAssignment({
  classId: req.params.classId,
  assignmentId: req.params.assignmentId,
  studentId: req.user.id,
  fileUrl: req.body.fileUrl,
  note: req.body.note,
}));
export const grades = h((req) => cd.getGrades({ classId: req.params.classId, studentId: req.user.id }));
export const members = h((req) => cd.getMembers({ classId: req.params.classId, studentId: req.user.id }));
export const announcements = h((req) => cd.getAnnouncements({ classId: req.params.classId, studentId: req.user.id }));
export const markAnnouncementRead = h((req) => cd.markAnnouncementRead({
  classId: req.params.classId,
  announcementId: req.params.announcementId,
  studentId: req.user.id,
}));
export const resources = h((req) => cd.getResources({ classId: req.params.classId, studentId: req.user.id, search: req.query.search }));
