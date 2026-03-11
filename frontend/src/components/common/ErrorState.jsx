//src/components/common/ErrorState.jsx
export default function ErrorState({ message = "Something went wrong." }) {
  return <div className="error-state">{message}</div>;
}
