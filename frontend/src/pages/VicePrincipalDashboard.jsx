import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Search,
  Eye,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import { StatusBadge, UrgencyBadge } from '../components/StatusBadge';
import SkeletonTable from '../components/SkeletonTable';
import ComplaintDetailModal from '../components/ComplaintDetailModal';
import StatusUpdateModal from '../components/StatusUpdateModal';
import { complaintsApi, statsApi } from '../services/api';
import { CATEGORIES, STATUSES, formatDateTime } from '../utils/constants';

export default function VicePrincipalDashboard() {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    in_progress: 0,
    resolved: 0,
    high_urgency: 0,
  });
  const [complaints, setComplaints] = useState([]);
  const [searchId, setSearchId] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyUnresolved, setOnlyUnresolved] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [actionModal, setActionModal] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, listData] = await Promise.all([
        statsApi.getDashboardStats(),
        complaintsApi.list({
          search: searchId.trim(),
          category: categoryFilter,
          status: statusFilter,
        }),
      ]);
      setStats(statsData);
      setComplaints(listData);
    } catch (err) {
      setError(err.message || 'Failed to load campus complaints.');
    } finally {
      setLoading(false);
    }
  }, [searchId, categoryFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const visibleComplaints = useMemo(() => {
    if (!onlyUnresolved) return complaints;
    return complaints.filter((c) => c.status !== STATUSES.RESOLVED);
  }, [complaints, onlyUnresolved]);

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

  const handleConfirmStatusUpdate = async (remarks) => {
    if (!actionModal) return;
    setUpdating(true);
    setUpdateError('');
    try {
      const updated = await complaintsApi.updateStatus(
        actionModal.complaint.complaint_id,
        {
          status: actionModal.targetStatus,
          remarks,
        }
      );
      setActionModal(null);
      setSuccessMsg(
        `Complaint ${updated.complaint_id} updated to ${updated.status.replace('_', ' ')}.`
      );
      await loadData();
    } catch (err) {
      setUpdateError(err.message || 'Failed to update complaint status.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="page-enter">
      <Navbar />
      <main className="dashboard-main">
        <div className="page-header">
          <div>
            <span className="eyebrow-tag">Administration Oversight</span>
            <h1 className="page-title">Vice Principal Oversight Dashboard</h1>
            <p className="page-subtitle">
              Monitor all campus complaints, track high-urgency issues, and oversee resolution
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadData}>
            Refresh Data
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

        <section className="stats-grid" aria-label="Campus-wide complaint statistics">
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
          <StatCard
            label="High Urgency"
            value={stats.high_urgency}
            icon={AlertTriangle}
            tone="red"
          />
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Campus Complaint Registry</h2>
              <p className="complaint-sub-meta">
                Showing {visibleComplaints.length} complaint
                {visibleComplaints.length === 1 ? '' : 's'}
              </p>
            </div>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: 'var(--navy-900)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={onlyUnresolved}
                onChange={(e) => setOnlyUnresolved(e.target.checked)}
              />
              Monitor Unresolved Only
            </label>
          </div>

          <div className="filter-bar">
            <div className="search-input-wrap">
              <Search size={16} />
              <input
                type="text"
                className="search-input"
                placeholder="Search by Complaint ID (e.g. CC-2026-0001), student, or location..."
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
              />
            </div>

            <select
              className="filter-select"
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              className="filter-select"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value={STATUSES.PENDING}>Pending</option>
              <option value={STATUSES.IN_PROGRESS}>In Progress</option>
              <option value={STATUSES.RESOLVED}>Resolved</option>
            </select>
          </div>

          {loading ? (
            <SkeletonTable rows={5} />
          ) : visibleComplaints.length === 0 ? (
            <div className="state-box">
              <ClipboardList size={32} style={{ opacity: 0.45 }} />
              <h3>No matching complaints found</h3>
              <p>Adjust your search ID or category/status filters.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Complaint ID</th>
                    <th>Student Details</th>
                    <th>Description &amp; Location</th>
                    <th>Category</th>
                    <th>Urgency</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleComplaints.map((c) => {
                    const isPending = c.status === STATUSES.PENDING;
                    const isResolved = c.status === STATUSES.RESOLVED;
                    return (
                      <tr key={c.id}>
                        <td>
                          <span className="complaint-id-code">{c.complaint_id}</span>
                        </td>
                        <td>
                          <div className="complaint-title-cell">{c.student_name}</div>
                          <div className="complaint-sub-meta">
                            {c.student_register_number} • {c.student_department}
                          </div>
                          <div className="complaint-sub-meta">{c.student_mobile}</div>
                        </td>
                        <td style={{ maxWidth: '300px' }}>
                          <div className="complaint-title-cell">{c.title}</div>
                          <div className="complaint-sub-meta">{c.location}</div>
                          <div
                            style={{
                              fontSize: '0.8rem',
                              color: 'var(--text-secondary)',
                              marginTop: '0.25rem',
                            }}
                          >
                            {c.description.length > 90
                              ? `${c.description.slice(0, 90)}...`
                              : c.description}
                          </div>
                        </td>
                        <td>{c.category}</td>
                        <td>
                          <UrgencyBadge urgency={c.urgency} />
                        </td>
                        <td>
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="complaint-sub-meta">
                          {formatDateTime(c.created_at)}
                        </td>
                        <td>
                          <div className="action-group">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleOpenDetail(c.complaint_id)}
                            >
                              <Eye size={14} />
                              Details
                            </button>

                            {isPending && (
                              <button
                                type="button"
                                className="btn btn-info btn-sm"
                                onClick={() => {
                                  setUpdateError('');
                                  setActionModal({
                                    complaint: c,
                                    targetStatus: STATUSES.IN_PROGRESS,
                                    actionLabel: 'Mark In Progress',
                                  });
                                }}
                              >
                                <Wrench size={14} />
                                In Progress
                              </button>
                            )}

                            {!isResolved && (
                              <button
                                type="button"
                                className="btn btn-success btn-sm"
                                onClick={() => {
                                  setUpdateError('');
                                  setActionModal({
                                    complaint: c,
                                    targetStatus: STATUSES.RESOLVED,
                                    actionLabel: 'Mark as Resolved',
                                  });
                                }}
                              >
                                <CheckCircle2 size={14} />
                                Resolve
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <ComplaintDetailModal
        complaint={selectedComplaint}
        loading={detailLoading}
        showStudentDetails
        onClose={() => {
          setSelectedComplaint(null);
          setDetailLoading(false);
        }}
      />

      <StatusUpdateModal
        complaint={actionModal?.complaint}
        targetStatus={actionModal?.targetStatus}
        actionLabel={actionModal?.actionLabel}
        submitting={updating}
        error={updateError}
        onConfirm={handleConfirmStatusUpdate}
        onClose={() => {
          setActionModal(null);
          setUpdateError('');
        }}
      />
    </div>
  );
}
