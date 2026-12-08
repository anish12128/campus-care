import { X } from 'lucide-react';
import { StatusBadge, UrgencyBadge } from './StatusBadge';
import { formatDateTime, ROLE_LABELS } from '../utils/constants';

export default function ComplaintDetailModal({
  complaint,
  loading,
  showStudentDetails = false,
  onClose,
}) {
  if (!complaint && !loading) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div className="modal-title">
              {complaint ? complaint.complaint_id : 'Loading Complaint...'}
            </div>
            {complaint && (
              <div className="complaint-sub-meta">
                Submitted on {formatDateTime(complaint.created_at)}
              </div>
            )}
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {loading && !complaint ? (
            <div className="state-box">Loading complaint details...</div>
          ) : (
            <>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  marginBottom: '0.85rem',
                }}
              >
                <StatusBadge status={complaint.status} />
                <UrgencyBadge urgency={complaint.urgency} />
              </div>

              <h3
                style={{
                  fontSize: '1.05rem',
                  color: 'var(--navy-900)',
                  marginBottom: '0.75rem',
                }}
              >
                {complaint.title}
              </h3>

              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">Category</div>
                  <div className="detail-item-value">{complaint.category}</div>
                </div>
                <div>
                  <div className="detail-item-label">Campus Location</div>
                  <div className="detail-item-value">{complaint.location}</div>
                </div>
                <div>
                  <div className="detail-item-label">Last Updated</div>
                  <div className="detail-item-value">
                    {formatDateTime(complaint.updated_at)}
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Resolved At</div>
                  <div className="detail-item-value">
                    {formatDateTime(complaint.resolved_at)}
                  </div>
                </div>

                {showStudentDetails && (
                  <>
                    <div>
                      <div className="detail-item-label">Student Name</div>
                      <div className="detail-item-value">
                        {complaint.student_name} ({complaint.student_register_number})
                      </div>
                    </div>
                    <div>
                      <div className="detail-item-label">Department / Contact</div>
                      <div className="detail-item-value">
                        {complaint.student_department} • {complaint.student_mobile}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <div className="detail-item-label" style={{ marginBottom: '0.35rem' }}>
                  Description
                </div>
                <p
                  style={{
                    fontSize: '0.9rem',
                    color: 'var(--text-primary)',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {complaint.description}
                </p>
              </div>

              <div>
                <div className="detail-item-label">Status Timeline</div>
                {complaint.history && complaint.history.length > 0 ? (
                  <div className="timeline">
                    {complaint.history.map((item) => (
                      <div key={item.id} className="timeline-item">
                        <div className="timeline-head">
                          <StatusBadge status={item.new_status} />
                          <span className="complaint-sub-meta">
                            {formatDateTime(item.created_at)}
                          </span>
                        </div>
                        {item.remarks && (
                          <div className="timeline-remark">{item.remarks}</div>
                        )}
                        <div className="timeline-actor">
                          Updated by {item.updated_by_name} (
                          {ROLE_LABELS[item.updated_by_role] || item.updated_by_role})
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="complaint-sub-meta" style={{ marginTop: '0.4rem' }}>
                    {complaint.latest_remarks || 'No status updates recorded yet.'}
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
