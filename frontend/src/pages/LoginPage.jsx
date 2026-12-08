import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  GraduationCap,
  Wrench,
  Building2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES, ROLE_DASHBOARD_PATHS } from '../utils/constants';

const ROLE_OPTIONS = [
  {
    value: ROLES.STUDENT,
    label: 'Student Login',
    shortLabel: 'Student',
    icon: GraduationCap,
    demoEmail: 'aarav.student@campuscare.edu',
  },
  {
    value: ROLES.TECHNICIAN_HEAD,
    label: 'Technician Head Login',
    shortLabel: 'Technician Head',
    icon: Wrench,
    demoEmail: 'tech.head@campuscare.edu',
  },
  {
    value: ROLES.VICE_PRINCIPAL,
    label: 'Vice Principal Login',
    shortLabel: 'Vice Principal',
    icon: Building2,
    demoEmail: 'vice.principal@campuscare.edu',
  },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState(ROLES.STUDENT);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(ROLE_DASHBOARD_PATHS[user.role] || '/', { replace: true });
    }
  }, [user, navigate]);

  const handleRoleSelect = (roleValue) => {
    setSelectedRole(roleValue);
    setError('');
  };

  const handleDemoFill = (roleOption) => {
    setSelectedRole(roleOption.value);
    setEmail(roleOption.demoEmail);
    setPassword('Campus@2026');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({
        email: email.trim(),
        password,
        role: selectedRole,
      });
      navigate(ROLE_DASHBOARD_PATHS[loggedInUser.role] || '/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.value === selectedRole);

  return (
    <div className="login-page page-enter">
      <section className="login-hero">
        <div>
          <div className="login-hero-badge">
            <ShieldCheck size={16} />
            CampusCare Portal
          </div>
          <h1>Smart Campus Complaint &amp; Instant Response System</h1>
          <p>
            <strong>Report. Respond. Resolve.</strong> One centralized platform connecting
            students with the Technician Head and Vice Principal for transparent, fast
            campus issue resolution.
          </p>

          <div className="workflow-steps">
            <div className="workflow-step">
              <div className="workflow-num">1</div>
              <div>
                <strong>Students Report</strong>
                <div style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
                  Submit categorized campus issues with location &amp; urgency in seconds.
                </div>
              </div>
            </div>
            <div className="workflow-step">
              <div className="workflow-num">2</div>
              <div>
                <strong>Technician Head Responds</strong>
                <div style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
                  Accept complaints, dispatch maintenance, and update live work progress.
                </div>
              </div>
            </div>
            <div className="workflow-step">
              <div className="workflow-num">3</div>
              <div>
                <strong>Vice Principal Oversees</strong>
                <div style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
                  Monitor high-urgency issues, filter records, and ensure timely resolution.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2rem' }}>
          CampusCare • Centralized College Operations &amp; Maintenance Platform
        </div>
      </section>

      <main className="login-form-panel">
        <div className="login-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <div className="brand-icon">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.35rem', color: 'var(--navy-900)' }}>
                CampusCare
              </h2>
              <div style={{ fontSize: '0.8rem', color: 'var(--teal-600)', fontWeight: 600 }}>
                Report. Respond. Resolve.
              </div>
            </div>
          </div>

          <p
            style={{
              fontSize: '0.88rem',
              color: 'var(--text-secondary)',
              marginTop: '1rem',
            }}
          >
            Select your role and sign in with your institutional account.
          </p>

          <div className="role-selector" role="tablist" aria-label="Select login role">
            {ROLE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isActive = selectedRole === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`role-option ${isActive ? 'active' : ''}`}
                  onClick={() => handleRoleSelect(opt.value)}
                >
                  <Icon size={18} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Institutional Email
              </label>
              <input
                id="login-email"
                type="email"
                className="form-control"
                placeholder={activeRoleMeta?.demoEmail || 'name@campuscare.edu'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                className="form-control"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.68rem 1rem', marginTop: '0.25rem' }}
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : `Sign in as ${activeRoleMeta?.shortLabel}`}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="demo-box">
            <div className="demo-box-title">Demo Accounts (Quick Fill)</div>
            <div className="demo-actions">
              {ROLE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleDemoFill(opt)}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
