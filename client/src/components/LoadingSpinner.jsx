export default function LoadingSpinner({ message = 'Adding activities...' }) {
  return (
    <div className="spinner-wrapper">
      <div className="spinner" />
      <p>{message}</p>
    </div>
  );
}
