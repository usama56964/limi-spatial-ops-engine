//src/components/common/EmptyState.jsx
export default function EmptyState({ title = "No data found." }) {
  return <div className="empty-state">{title}</div>;
}
