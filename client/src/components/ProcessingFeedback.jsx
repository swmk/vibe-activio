export default function ProcessingFeedback({ activities, onDismiss }) {
  if (!activities || activities.length === 0) return null;

  // Group activities by profile
  const profileGroups = activities.reduce((acc, activity) => {
    const profile = activity.profile_name || 'Unassigned';
    acc[profile] = (acc[profile] || 0) + 1;
    return acc;
  }, {});

  // Create summary message
  const summaryParts = Object.entries(profileGroups).map(([profile, count]) => {
    const taskWord = count === 1 ? 'task' : 'tasks';
    return `${count} ${taskWord} added to ${profile}`;
  });

  const summaryMessage = summaryParts.join(' • ');

  return (
    <div className="processing-notification">
      <div className="notification-content">
        <svg className="notification-icon" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
        <span className="notification-message">{summaryMessage}</span>
        <button onClick={onDismiss} className="notification-dismiss">×</button>
      </div>
    </div>
  );
}
