export default function StatCard({ label, value, icon: Icon, tone = 'navy' }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value ?? 0}</div>
      </div>
      {Icon && (
        <div className={`stat-icon stat-icon-${tone}`} aria-hidden="true">
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
