//src/components/common/RoleGate.jsx
export default function RoleGate({ role, roles = [], children, fallback = null }) {
  const allowed = roles.includes(role);
  return allowed ? children : fallback;
}