import api from './axios';

export const getMyClasses = () => api.get('/teacher/classes');
export const getClassStudents = (classId) => api.get(`/teacher/classes/${classId}/students`);
export const getClassRequests = (classId) => api.get(`/teacher/classes/${classId}/requests`);
export const handleEnrollmentRequest = (classId, studentId, action) =>
  api.post(`/teacher/classes/${classId}/requests`, { studentId, action });
export const getMyProfile = () => api.get('/teacher/profile');
export const getMyTeacherCourses = () => api.get('/teacher/my-courses');
export const setMyTeacherCourses = (courseIds) => api.put('/teacher/my-courses', { courseIds });

// Bài tập
export const getAssignments = (classId) => api.get(`/teacher/classes/${classId}/assignments`);
export const createAssignment = (classId, data) => api.post(`/teacher/classes/${classId}/assignments`, data);
export const updateAssignment = (classId, id, data) => api.patch(`/teacher/classes/${classId}/assignments/${id}`, data);
export const deleteAssignment = (classId, id) => api.delete(`/teacher/classes/${classId}/assignments/${id}`);
export const getSubmissions = (classId, assignmentId) =>
  api.get(`/teacher/classes/${classId}/assignments/${assignmentId}/submissions`);
export const gradeSubmission = (classId, submissionId, data) =>
  api.patch(`/teacher/classes/${classId}/submissions/${submissionId}`, data);

// Thông báo
export const getAnnouncements = (classId) => api.get(`/teacher/classes/${classId}/announcements`);
export const createAnnouncement = (classId, data) => api.post(`/teacher/classes/${classId}/announcements`, data);
export const deleteAnnouncement = (classId, id) => api.delete(`/teacher/classes/${classId}/announcements/${id}`);

// Báo cáo / KPI
export const getReportsOverview = () => api.get('/teacher/reports/overview');
export const getClassReport = (classId) => api.get(`/teacher/classes/${classId}/report`);
export const downloadClassReport = (classId) =>
  api.get(`/teacher/classes/${classId}/report.xlsx`, { responseType: 'blob' });

// Cài đặt quiz
export const updateQuizSettings = (classId, quizId, data) =>
  api.patch(`/teacher/classes/${classId}/quizzes/${quizId}/settings`, data);
