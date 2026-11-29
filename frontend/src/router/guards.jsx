import { Navigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';

export function RequireAuth({ children }) {
  const token = useAuthStore((state) => state.accessToken);
  return token ? children : <Navigate to="/login" replace />;
}

export function RequireRole({ role, children }) {
  const user = useAuthStore((state) => state.user);
  const roles = Array.isArray(role) ? role : [role];
  return roles.some((item) => user?.roles?.includes(item))
    ? children
    : <Navigate to="/login" replace />;
}

export function RootRedirect() {
  const user = useAuthStore((state) => state.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.roles?.includes('SUPER_ADMIN')) return <Navigate to="/super" replace />;
  if (user.roles?.includes('ORG_ADMIN') || user.roles?.includes('ADMIN')) return <Navigate to="/admin" replace />;
  if (user.roles?.includes('TEACHER')) return <Navigate to="/teacher" replace />;
  return <Navigate to="/student" replace />;
}
