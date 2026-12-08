import { ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/constants';

export default function Navbar() {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="brand-title">CampusCare</div>
            <div className="brand-tagline">Report. Respond. Resolve.</div>
          </div>
        </div>

        <div className="navbar-user">
          <span className="role-pill">{ROLE_LABELS[user.role] || user.role}</span>
          <div className="user-chip">
            <div className="user-chip-name">{user.name}</div>
            <div className="user-chip-meta">
              {user.register_number ? `${user.register_number} • ` : ''}
              {user.department}
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="btn btn-ghost-light btn-sm"
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
