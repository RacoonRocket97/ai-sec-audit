// Empty-result state: a message and an optional action (e.g. "Create project").
export default function EmptyState({ title, message, children }) {
  return (
    <div className="empty-state">
      <p className="empty-title">{title}</p>
      {message && <p className="text-muted">{message}</p>}
      {children}
    </div>
  );
}
