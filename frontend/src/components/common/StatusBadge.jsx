//src/components/common/StatusBadge.jsx
export default function StatusBadge({ status }) {
  const normalized = status || "UNKNOWN";

  return (
    <span className={`status-badge status-${normalized.toLowerCase()}`}>
      {normalized.replace("_", " ")}
    </span>
  );
}