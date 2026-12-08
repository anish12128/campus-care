import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_DASHBOARD_PATHS } from '../utils/constants';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="boot-loader" role="status" aria-live="polite">
        <div className="boot-brand">
          <span className="boot-badge">CC</span>
          <span className="boot-title">
            CAMPUS<span>CARE</span>
          </span>
        </div>
        <div className="boot-track">
          <div className="boot-fill" />
        </div>
        <p className="boot-caption">Verifying workspace session</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const redirectPath = ROLE_DASHBOARD_PATHS[user.role] || '/';
    return <Navigate to={redirectPath} replace />;
  }

  return children;
}
