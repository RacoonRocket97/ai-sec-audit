import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Top navigation. Shows different links for guests, users and admins.
// On small screens the links collapse behind a menu button.
export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const onLogout = async () => {
    close();
    await logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={close}>
          AISec Audit
        </Link>
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen((v) => !v)}
        >
          Menu
        </button>
        <nav id="main-nav" aria-label="Main" className={open ? 'nav open' : 'nav'}>
          {user ? (
            <>
              <NavLink to="/projects" onClick={close}>Projects</NavLink>
              {isAdmin && <NavLink to="/admin/users" onClick={close}>Admin</NavLink>}
              <span className="nav-user">{user.name}{isAdmin ? ' (admin)' : ''}</span>
              <button type="button" className="btn-link" onClick={onLogout}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>Log in</NavLink>
              <NavLink to="/register" onClick={close}>Register</NavLink>
            </>
          )}
          <NavLink to="/status" onClick={close}>Status</NavLink>
        </nav>
      </div>
    </header>
  );
}
