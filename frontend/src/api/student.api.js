import api from './axios';

export const getMe = () => api.get('/student/me');
export const getMyEnrollments = () => api.get('/student/enrollments');
export const getMyProgress = () => api.get('/student/progress');
export const joinClassByCode = (code) => api.post('/student/join', { code });
export const submitQuiz = (data) => api.post('/student/quiz-submit', data);
export const updateProgress = (data) => api.patch('/student/progress', data);

// Chi tiết lớp học
export const getClassOverview = (classId) => api.get(`/student/classes/${classId}/overview`);
export const getClassContents = (classId) => api.get(`/student/classes/${classId}/contents`);
export const getClassDocumentPreview = (classId, contentId) =>
  api.get(`/student/classes/${classId}/contents/${contentId}/document-preview`, { responseType: 'arraybuffer' });
export const saveContentProgress = (classId, contentId, data) =>
  api.post(`/student/classes/${classId}/contents/${contentId}/progress`, data);
export const getClassQuizzes = (classId) => api.get(`/student/classes/${classId}/quizzes`);
export const getLiveQuizResults = (classId) => api.get(`/student/classes/${classId}/live-quiz-results`);
export const saveLiveQuizResult = (data) => api.post('/student/live-quiz-results', data);
export const getQuizAttempt = (attemptId) => api.get(`/student/quiz-attempts/${attemptId}`);
export const getClassAssignments = (classId) => api.get(`/student/classes/${classId}/assignments`);
export const submitAssignment = (classId, assignmentId, data) =>
  api.post(`/student/classes/${classId}/assignments/${assignmentId}/submissions`, data);
export const getClassGrades = (classId) => api.get(`/student/classes/${classId}/grades`);
export const getClassMembers = (classId) => api.get(`/student/classes/${classId}/members`);
export const getClassAnnouncements = (classId) => api.get(`/student/classes/${classId}/announcements`);
export const markAnnouncementRead = (classId, announcementId) =>
  api.post(`/student/classes/${classId}/announcements/${announcementId}/read`);
export const getClassResources = (classId, search) =>
  api.get(`/student/classes/${classId}/resources`, { params: { search } });
