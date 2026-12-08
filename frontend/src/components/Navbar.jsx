import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

// Top navigation. On small screens the links collapse behind a menu button.
// Auth-aware links (Projects, Admin, Logout) are added in Stage 3.
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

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
          <NavLink to="/status" onClick={close}>Status</NavLink>
        </nav>
      </div>
    </header>
  );
}
