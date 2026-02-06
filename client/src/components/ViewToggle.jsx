export default function ViewToggle({ currentView, onViewChange }) {
  return (
    <div className="view-toggle">
      <button
        className={`view-toggle-btn ${currentView === 'list' ? 'active' : ''}`}
        onClick={() => onViewChange('list')}
      >
        List View
      </button>
      <button
        className={`view-toggle-btn ${currentView === 'calendar' ? 'active' : ''}`}
        onClick={() => onViewChange('calendar')}
      >
        Calendar View
      </button>
    </div>
  );
}
