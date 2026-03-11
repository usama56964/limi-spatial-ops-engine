
//src/components/common/LoadingState.jsx
export default function LoadingState({ message = "Loading..." }) {
  return <div className="loading-state">{message}</div>;
}