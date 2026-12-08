import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Admin-only pages. Place inside <ProtectedRoute>. The backend checks the role too;
// this only gives a friendly message instead of a broken page.
export default function AdminRoute() {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return (
      <section>
        <h1>Access denied</h1>
        <p>This page is available to administrators only.</p>
      </section>
    );
  }
  return <Outlet />;
}
