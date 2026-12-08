import { NavLink } from 'react-router-dom';

// Tabs shown on top of every admin page.
export default function AdminNav() {
  return (
    <nav className="admin-nav" aria-label="Administration">
      <NavLink to="/admin/users">Users</NavLink>
      <NavLink to="/admin/scans">Scans &amp; statistics</NavLink>
    </nav>
  );
}
