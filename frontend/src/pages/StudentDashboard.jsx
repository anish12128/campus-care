import { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  AlertCircle,
  Eye,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import { StatusBadge, UrgencyBadge } from '../components/StatusBadge';
import SkeletonTable from '../components/SkeletonTable';
import ComplaintDetailModal from '../components/ComplaintDetailModal';
import { useAuth } from '../context/AuthContext';
import { complaintsApi, statsApi } from '../services/api';
import { CATEGORIES, URGENCIES, formatDateTime } from '../utils/constants';

const INITIAL_FORM = {
  title: '',
  category: CATEGORIES[0],
  location: '',
  description: '',
  urgency: 'MEDIUM',
};

export default function StudentDashboard() {
  const { user } = useAuth();

  const [stats, setStats] = useState({ total: 0, pending: 0, in_progress: 0, resolved: 0 });
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showFormModal, setShowFormModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, listData] = await Promise.all([
        statsApi.getDashboardStats(),
        complaintsApi.list(),
      ]);
      setStats(statsData);
      setComplaints(listData);
    } catch (err) {
      setError(err.message || 'Failed to load your complaints.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenDetail = async (complaintId) => {
    setDetailLoading(true);
    setSelectedComplaint(null);
    try {
      const full = await complaintsApi.getById(complaintId);
      setSelectedComplaint(full);
    } catch (err) {
      setError(err.message || 'Could not load complaint details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    setFormError('');

    if (form.title.trim().length < 5) {
      setFormError('Complaint title must be at least 5 characters.');
      return;
    }
    if (form.location.trim().length < 2) {
      setFormError('Please specify the campus location.');
      return;
    }
    if (form.description.trim().length < 10) {
      setFormError('Please provide a detailed description (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const created = await complaintsApi.create({
        title: form.title.trim(),
        category: form.category,
        location: form.location.trim(),
        description: form.description.trim(),
        urgency: form.urgency,
      });
      setForm(INITIAL_FORM);
      setShowFormModal(false);
      setSuccessMsg(
        `Complaint submitted successfully! Your tracking ID is ${created.complaint_id} (Status: PENDING).`
      );
      await loadData();
    } catch (err) {
      setFormError(err.message || 'Failed to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-enter">
      <Navbar />
      <main className="dashboard-main">
        <div className="page-header">
          <div>
            <span className="eyebrow-tag">Student Portal</span>
            <h1 className="page-title">Welcome, {user?.name}</h1>
            <p className="page-subtitle">
              {user?.register_number} • {user?.department} ({user?.academic_year})
            </p>
          </div>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => {
              setFormError('');
              setShowFormModal(true);
            }}
          >
            <Plus size={18} />
            Report New Complaint
          </button>
        </div>

        {successMsg && (
          <div className="alert alert-success" role="status">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span style={{ flex: 1 }}>{successMsg}</span>
            <button
              type="button"
              className="icon-close-btn"
              onClick={() => setSuccessMsg('')}
              aria-label="Dismiss message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <section className="stats-grid" aria-label="Complaint summary statistics">
          <StatCard
            label="Total Complaints"
            value={stats.total}
            icon={ClipboardList}
            tone="navy"
          />
          <StatCard
            label="Pending"
            value={stats.pending}
            icon={Clock}
            tone="amber"
          />
          <StatCard
            label="In Progress"
            value={stats.in_progress}
            icon={Wrench}
            tone="cyan"
          />
          <StatCard
            label="Resolved"
            value={stats.resolved}
            icon={CheckCircle2}
            tone="green"
          />
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">My Complaints</h2>
              <p className="complaint-sub-meta">
                Track real-time resolution updates from the Technician Head and Vice Principal
              </p>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadData}>
              Refresh
            </button>
          </div>

          {loading ? (
            <SkeletonTable rows={4} />
          ) : complaints.length === 0 ? (
            <div className="state-box">
              <ClipboardList size={32} style={{ opacity: 0.45 }} />
              <h3>No complaints submitted yet</h3>
              <p>Click &ldquo;Report New Complaint&rdquo; to submit a campus issue.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Complaint ID</th>
                    <th>Issue &amp; Location</th>
                    <th>Category</th>
                    <th>Urgency</th>
                    <th>Status</th>
                    <th>Latest Update</th>
                    <th>Submitted</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className="complaint-id-code">{c.complaint_id}</span>
                      </td>
                      <td>
                        <div className="complaint-title-cell">{c.title}</div>
                        <div className="complaint-sub-meta">{c.location}</div>
                      </td>
                      <td>{c.category}</td>
                      <td>
                        <UrgencyBadge urgency={c.urgency} />
                      </td>
                      <td>
                        <StatusBadge status={c.status} />
                      </td>
                      <td style={{ maxWidth: '240px' }}>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {c.latest_remarks || 'Awaiting review'}
                        </div>
                      </td>
                      <td className="complaint-sub-meta">
                        {formatDateTime(c.created_at)}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleOpenDetail(c.complaint_id)}
                        >
                          <Eye size={14} />
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {showFormModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <div className="modal-title">Report New Campus Complaint</div>
                <div className="complaint-sub-meta">
                  Your report is routed directly to the Technician Head and Vice Principal
                </div>
              </div>
              <button
                type="button"
                className="icon-close-btn"
                onClick={() => setShowFormModal(false)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitComplaint}>
              <div className="modal-body">
                {formError && (
                  <div className="alert alert-error" role="alert">
                    <AlertCircle size={18} />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="complaint-title">
                    Complaint Title
                  </label>
                  <input
                    id="complaint-title"
                    type="text"
                    className="form-control"
                    placeholder="e.g., Classroom ceiling fan and tube light not working"
                    maxLength={200}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="complaint-category">
                      Complaint Category
                    </label>
                    <select
                      id="complaint-category"
                      className="form-control"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="complaint-urgency">
                      Urgency Level
                    </label>
                    <select
                      id="complaint-urgency"
                      className="form-control"
                      value={form.urgency}
                      onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                    >
                      {URGENCIES.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="complaint-location">
                    Campus Location
                  </label>
                  <input
                    id="complaint-location"
                    type="text"
                    className="form-control"
                    placeholder="e.g., Academic Block B - Room 304"
                    maxLength={150}
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="complaint-description">
                    Detailed Description
                  </label>
                  <textarea
                    id="complaint-description"
                    className="form-control"
                    rows={4}
                    maxLength={3000}
                    placeholder="Describe the exact issue, duration, and any safety hazards..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowFormModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-accent" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Complaint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ComplaintDetailModal
        complaint={selectedComplaint}
        loading={detailLoading}
        showStudentDetails={false}
        onClose={() => {
          setSelectedComplaint(null);
          setDetailLoading(false);
        }}
      />
    </div>
  );
}
