import { useEffect, useState, useCallback } from 'react';
import {
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  AlertCircle,
  Search,
  Eye,
  Check,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import { StatusBadge, UrgencyBadge } from '../components/StatusBadge';
import SkeletonTable from '../components/SkeletonTable';
import ComplaintDetailModal from '../components/ComplaintDetailModal';
import StatusUpdateModal from '../components/StatusUpdateModal';
import { complaintsApi, statsApi } from '../services/api';
import { STATUSES, formatDateTime } from '../utils/constants';

const STATUS_TABS = [
  { value: 'ALL', label: 'All Complaints' },
  { value: STATUSES.PENDING, label: 'Pending' },
  { value: STATUSES.IN_PROGRESS, label: 'In Progress' },
  { value: STATUSES.RESOLVED, label: 'Resolved' },
];

export default function TechnicianDashboard() {
  const [stats, setStats] = useState({ total: 0, pending: 0, in_progress: 0, resolved: 0 });
  const [complaints, setComplaints] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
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
          status: statusFilter,
          search: searchTerm.trim(),
        }),
      ]);
      setStats(statsData);
      setComplaints(listData);
    } catch (err) {
      setError(err.message || 'Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm]);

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

  const handleAcceptComplaint = async (complaint) => {
    setError('');
    setSuccessMsg('');
    try {
      const updated = await complaintsApi.updateStatus(complaint.complaint_id, {
        status: STATUSES.IN_PROGRESS,
        remarks: 'Complaint accepted by Technician Head.',
      });
      setSuccessMsg(
        `Accepted ${updated.complaint_id} and moved status to In Progress.`
      );
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to accept complaint.');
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
            <span className="eyebrow-tag">Operations Queue</span>
            <h1 className="page-title">Technician Head Operations</h1>
            <p className="page-subtitle">
              Accept incoming student complaints, manage repairs, and confirm resolution
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadData}>
            Refresh Queue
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

        <section className="stats-grid" aria-label="Technician queue statistics">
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
            <h2 className="panel-title">All Student Complaints</h2>
            <div className="tabs-row">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  className={`tab-btn ${statusFilter === tab.value ? 'active' : ''}`}
                  onClick={() => setStatusFilter(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-bar">
            <div className="search-input-wrap">
              <Search size={16} />
              <input
                type="text"
                className="search-input"
                placeholder="Search by Complaint ID, title, location, or student..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <SkeletonTable rows={5} />
          ) : complaints.length === 0 ? (
            <div className="state-box">
              <ClipboardList size={32} style={{ opacity: 0.45 }} />
              <h3>No complaints match your filter</h3>
              <p>Try switching status tabs or clearing the search field.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Complaint ID</th>
                    <th>Student Details</th>
                    <th>Issue, Category &amp; Location</th>
                    <th>Urgency</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((c) => {
                    const isPending = c.status === STATUSES.PENDING;
                    const isInProgress = c.status === STATUSES.IN_PROGRESS;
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
                          <div className="complaint-sub-meta">
                            {c.category} • {c.location}
                          </div>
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
                              View
                            </button>

                            {isPending && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-accent btn-sm"
                                  onClick={() => handleAcceptComplaint(c)}
                                >
                                  <Check size={14} />
                                  Accept Complaint
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-info btn-sm"
                                  onClick={() => {
                                    setUpdateError('');
                                    setActionModal({
                                      complaint: c,
                                      targetStatus: STATUSES.IN_PROGRESS,
                                      actionLabel: 'Mark as In Progress',
                                    });
                                  }}
                                >
                                  <Wrench size={14} />
                                  Mark In Progress
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              disabled={!isInProgress}
                              title={
                                isInProgress
                                  ? 'Mark complaint as resolved'
                                  : isPending
                                  ? 'Accept or mark In Progress before resolving'
                                  : 'Already resolved'
                              }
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
                              Mark Resolved
                            </button>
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
