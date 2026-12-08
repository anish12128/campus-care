export default function SkeletonTable({ rows = 4 }) {
  return (
    <div className="skeleton-wrap" role="status" aria-label="Loading complaints">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="skeleton-row" />
      ))}
    </div>
  );
}
