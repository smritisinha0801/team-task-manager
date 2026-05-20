import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="nav-inner">
        <div className="brand">📋 TaskHub</div>
        <div className="links">
          <Link to="/">Dashboard</Link>
          <Link to="/projects">Projects</Link>
          <Link to="/my-tasks">My Tasks</Link>
        </div>
        <div className="user">
          {user.name}{' '}
          <span className={`badge badge-${user.role.toLowerCase()}`}>
            {user.role}
          </span>
        </div>
        <button
          className="btn btn-sm"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          Logout
        </button>
      </div>
    </nav>
  );
}
