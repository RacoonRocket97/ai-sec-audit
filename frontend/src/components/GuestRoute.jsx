import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';

// Login/Register pages: a logged-in user is sent to the projects page instead.
export default function GuestRoute() {
  const { user, initializing } = useAuth();
  if (initializing) return <Spinner label="Checking session..." />;
  if (user) return <Navigate to="/projects" replace />;
  return <Outlet />;
}
