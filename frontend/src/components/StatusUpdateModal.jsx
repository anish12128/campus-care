import { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { STATUS_LABELS } from '../utils/constants';

export default function StatusUpdateModal({
  complaint,
  targetStatus,
  actionLabel,
  submitting,
  error,
  onConfirm,
  onClose,
}) {
  const [remarks, setRemarks] = useState('');

  if (!complaint || !targetStatus) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(remarks.trim());
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: '500px' }}>
        <div className="modal-header">
          <div>
            <div className="modal-title">{actionLabel}</div>
            <div className="complaint-sub-meta">
              {complaint.complaint_id} • {complaint.title}
            </div>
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

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-error">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <p
              style={{
                fontSize: '0.9rem',
                color: 'var(--text-secondary)',
                marginBottom: '1rem',
              }}
            >
              Update status from{' '}
              <strong>{STATUS_LABELS[complaint.status] || complaint.status}</strong> to{' '}
              <strong>{STATUS_LABELS[targetStatus] || targetStatus}</strong>.
            </p>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="status-remarks">
                Action Remarks (Optional)
              </label>
              <textarea
                id="status-remarks"
                className="form-control"
                rows={3}
                maxLength={500}
                placeholder="Enter technician assignment or resolution notes..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Updating...' : `Confirm ${actionLabel}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
