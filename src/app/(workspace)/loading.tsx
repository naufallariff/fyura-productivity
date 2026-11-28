export default function Loading() {
  return (
    <div aria-label="Loading your workspace" role="status">
      <div className="skeleton" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
