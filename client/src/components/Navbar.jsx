import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
export default function Navbar() {
  const { session, logout } = useAuth();
  return (
    <header className="topbar">
      <Link className="brand" to="/">
        <span className="brand-icon" aria-hidden="true">
          ✓
        </span>{' '}
        taskwell<span className="brand-period">.</span>
      </Link>
      <nav aria-label="Main navigation">
        {session ? (
          <>
            <span className="account-email">{session.user.email}</span>
            <button className="button ghost" onClick={() => logout()}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link className="button secondary" to="/register">
              Create account
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
