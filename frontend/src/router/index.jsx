import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RequireAuth, RequireRole, RootRedirect } from './guards';

import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import VerifyEmailPage from '../pages/auth/VerifyEmailPage';
import ActivateAccountPage from '../pages/auth/ActivateAccountPage';
import FirstPasswordPage from '../pages/auth/FirstPasswordPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import OrgRegisterPage from '../pages/public/OrgRegisterPage';

import AdminLayout from '../components/layout/AdminLayout';
import TeacherLayout from '../components/layout/TeacherLayout';
import StudentLayout from '../components/layout/StudentLayout';
import SuperAdminLayout from '../components/layout/SuperAdminLayout';

import SuperAdminDashboard from '../pages/superadmin/DashboardPage';
import SuperAdminRequests from '../pages/superadmin/OrgRequestsPage';
import SuperAdminOrganizations from '../pages/superadmin/OrganizationsPage';

import AdminDashboard from '../pages/admin/DashboardPage';
import AdminUsers from '../pages/admin/UsersPage';
import AdminPrograms from '../pages/admin/ProgramsPage';
import AdminCourses from '../pages/admin/CoursesPage';
import AdminClasses from '../pages/admin/ClassesPage';
import AdminExams from '../pages/admin/ExamsPage';

import TeacherClasses from '../pages/teacher/ClassesPage';
import TeacherLectures from '../pages/teacher/LecturesPage';
import TeacherLive from '../pages/teacher/LivePage';
import TeacherCoursePreferences from '../pages/teacher/CoursesPreferencePage';

import StudentClasses from '../pages/student/ClassesPage';
import StudentLecture from '../pages/student/LecturePage';
import StudentLive from '../pages/student/LivePage';
import StudentClassDetail from '../pages/student/ClassDetailPage';

import MessagesPage from '../pages/MessagesPage';
import ProfilePage from '../pages/ProfilePage';

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/verify-email', element: <VerifyEmailPage /> },
  { path: '/activate-account', element: <ActivateAccountPage /> },
  { path: '/first-password', element: <FirstPasswordPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/org-register', element: <OrgRegisterPage /> },

  {
    path: '/super',
    element: <RequireAuth><RequireRole role="SUPER_ADMIN"><SuperAdminLayout /></RequireRole></RequireAuth>,
    children: [
      { index: true, element: <SuperAdminDashboard /> },
      { path: 'requests', element: <SuperAdminRequests /> },
      { path: 'organizations', element: <SuperAdminOrganizations /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },

  {
    path: '/admin',
    element: <RequireAuth><RequireRole role={['ORG_ADMIN', 'ADMIN']}><AdminLayout /></RequireRole></RequireAuth>,
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: 'users', element: <AdminUsers /> },
      { path: 'programs', element: <AdminPrograms /> },
      { path: 'courses', element: <AdminCourses /> },
      { path: 'classes', element: <AdminClasses /> },
      { path: 'exams', element: <AdminExams /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },

  {
    path: '/teacher',
    element: <RequireAuth><RequireRole role="TEACHER"><TeacherLayout /></RequireRole></RequireAuth>,
    children: [
      { index: true, element: <TeacherClasses /> },
      { path: 'lectures', element: <TeacherLectures /> },
      { path: 'exams', element: <AdminExams /> },
      { path: 'my-courses', element: <TeacherCoursePreferences /> },
      { path: 'live/:sessionId', element: <TeacherLive /> },
      { path: 'messages', element: <MessagesPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },

  {
    path: '/student',
    element: <RequireAuth><RequireRole role="STUDENT"><StudentLayout /></RequireRole></RequireAuth>,
    children: [
      { index: true, element: <StudentClasses /> },
      { path: 'class/:classId', element: <StudentClassDetail /> },
      { path: 'lecture/:classId', element: <StudentLecture /> },
      { path: 'live/:sessionId', element: <StudentLive /> },
      { path: 'messages', element: <MessagesPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },

  { path: '/', element: <RootRedirect /> },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export default router;
