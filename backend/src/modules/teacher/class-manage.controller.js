import * as cm from "./class-manage.service.js";

const h = (fn, status = 200) => async (req, res, next) => {
  try { res.status(status).json(await fn(req)); } catch (e) { next(e); }
};

export const listAssignments = h((req) => cm.listAssignments({ classId: req.params.classId, user: req.user }));
export const createAssignment = h((req) => cm.createAssignment({ classId: req.params.classId, user: req.user, data: req.body }), 201);
export const updateAssignment = h((req) => cm.updateAssignment({ classId: req.params.classId, assignmentId: req.params.assignmentId, user: req.user, data: req.body }));
export const deleteAssignment = h((req) => cm.deleteAssignment({ classId: req.params.classId, assignmentId: req.params.assignmentId, user: req.user }));
export const listSubmissions = h((req) => cm.listSubmissions({ classId: req.params.classId, assignmentId: req.params.assignmentId, user: req.user }));
export const gradeSubmission = h((req) => cm.gradeSubmission({
  classId: req.params.classId,
  submissionId: req.params.submissionId,
  user: req.user,
  score: req.body.score,
  feedback: req.body.feedback,
}));

export const listAnnouncements = h((req) => cm.listAnnouncements({ classId: req.params.classId, user: req.user }));
export const createAnnouncement = h((req) => cm.createAnnouncement({ classId: req.params.classId, user: req.user, title: req.body.title, body: req.body.body }), 201);
export const deleteAnnouncement = h((req) => cm.deleteAnnouncement({ classId: req.params.classId, announcementId: req.params.announcementId, user: req.user }));

export const updateQuizSettings = h((req) => cm.updateQuizSettings({
  classId: req.params.classId,
  quizId: req.params.quizId,
  user: req.user,
  deadline: req.body.deadline,
  showAnswers: req.body.showAnswers,
}));
