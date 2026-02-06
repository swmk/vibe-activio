export default function ProcessingFeedback({ activities, onDismiss }) {
  if (!activities || activities.length === 0) return null;

  // Format schedule for display
  function formatSchedule(str) {
    if (!str) return '';
    const dtMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
    if (dtMatch) {
      const d = new Date(Number(dtMatch[1]), Number(dtMatch[2]) - 1, Number(dtMatch[3]), Number(dtMatch[4]), Number(dtMatch[5]));
      if (isNaN(d.getTime())) return str;
      return d.toLocaleString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    }
    const dMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dMatch) {
      const d = new Date(Number(dMatch[1]), Number(dMatch[2]) - 1, Number(dMatch[3]));
      if (isNaN(d.getTime())) return str;
      return d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
    }
    // Handle formatted dates
    const cleaned = str.replace(/^\w+,\s*/, '').replace(/\s+at\s+/i, ' ');
    return str;
  }

  return (
    <div className="processing-feedback">
      <div className="processing-feedback-header">
        <h3>Processing Complete</h3>
        <button onClick={onDismiss} className="dismiss-btn">×</button>
      </div>
      <div className="processing-feedback-content">
        <p className="processing-feedback-intro">Successfully extracted {activities.length} {activities.length === 1 ? 'activity' : 'activities'}:</p>
        <div className="processing-feedback-list">
          {activities.map((activity, index) => (
            <div key={index} className="processing-feedback-item">
              <div className="feedback-item-number">{index + 1}</div>
              <div className="feedback-item-details">
                <div className="feedback-detail">
                  <span className="feedback-label">Profile:</span> {activity.profile_name || 'Unassigned'}
                </div>
                <div className="feedback-detail">
                  <span className="feedback-label">Activity:</span> {activity.activity}
                </div>
                <div className="feedback-detail">
                  <span className="feedback-label">Schedule:</span> {formatSchedule(activity.schedule)}
                </div>
                <div className="feedback-detail">
                  <span className="feedback-label">Place:</span> {activity.place}
                </div>
                {activity.remark && (
                  <div className="feedback-detail">
                    <span className="feedback-label">Remark:</span> {activity.remark}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
