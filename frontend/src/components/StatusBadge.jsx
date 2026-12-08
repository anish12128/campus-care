import { Clock, Wrench, CheckCircle2, AlertTriangle } from 'lucide-react';
import { STATUSES, STATUS_LABELS } from '../utils/constants';

export function StatusBadge({ status }) {
  if (status === STATUSES.PENDING) {
    return (
      <span className="badge badge-pending">
        <Clock size={12} />
        {STATUS_LABELS[status]}
      </span>
    );
  }
  if (status === STATUSES.IN_PROGRESS) {
    return (
      <span className="badge badge-progress">
        <Wrench size={12} />
        {STATUS_LABELS[status]}
      </span>
    );
  }
  return (
    <span className="badge badge-resolved">
      <CheckCircle2 size={12} />
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function UrgencyBadge({ urgency }) {
  const cls =
    urgency === 'HIGH'
      ? 'badge-urgency-high'
      : urgency === 'MEDIUM'
      ? 'badge-urgency-medium'
      : 'badge-urgency-low';

  return (
    <span className={`badge ${cls}`}>
      {urgency === 'HIGH' && <AlertTriangle size={12} />}
      {urgency}
    </span>
  );
}
