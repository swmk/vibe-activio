import { useState, useMemo } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';

// Reuse utility functions from ActivityTable
function toDateTimeValue(str) {
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(str)) return str.slice(0, 16);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str + 'T00:00';
  const cleaned = str.replace(/^\w+,\s*/, '').replace(/\s+at\s+/i, ' ');
  const d = new Date(cleaned);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${mo}-${day}T${h}:${mi}`;
}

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
  return str;
}

// Extract date key (YYYY-MM-DD) from any date format
function extractDateKey(scheduleStr) {
  if (!scheduleStr) return null;

  // If already in ISO format (YYYY-MM-DD or YYYY-MM-DDTHH:MM)
  if (/^\d{4}-\d{2}-\d{2}/.test(scheduleStr)) {
    return scheduleStr.split('T')[0];
  }

  // Parse other formats (like "Tuesday, February 10, 2026 at 10:00 AM")
  const cleaned = scheduleStr.replace(/^\w+,\s*/, '').replace(/\s+at\s+/i, ' ');
  const d = new Date(cleaned);
  if (isNaN(d.getTime())) return null;

  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function CalendarView({ activities, onDelete, onUpdate, profiles }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [editingId, setEditingId] = useState(null);
  const [editFields, setEditFields] = useState({ activity: '', schedule: '', place: '', remark: '', profile_id: '' });

  // Group activities by date
  const activitiesByDate = useMemo(() => {
    const map = new Map();
    activities.forEach(activity => {
      // Extract date from schedule (YYYY-MM-DD)
      const dateKey = extractDateKey(activity.schedule);
      if (dateKey) {
        if (!map.has(dateKey)) map.set(dateKey, []);
        map.get(dateKey).push(activity);
      }
    });
    return map;
  }, [activities]);

  // Get activities for selected date
  const selectedDateKey = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [selectedDate]);

  const selectedDateActivities = useMemo(() => {
    return activitiesByDate.get(selectedDateKey) || [];
  }, [activitiesByDate, selectedDateKey]);

  // Tile content - show dots for activities
  function tileContent({ date, view }) {
    if (view !== 'month') return null;

    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${d}`;

    const count = activitiesByDate.get(dateKey)?.length || 0;
    if (count === 0) return null;

    return (
      <div className="calendar-tile-badge">
        {count}
      </div>
    );
  }

  // Handle date selection
  function handleDateClick(date) {
    setSelectedDate(date);
    setEditingId(null); // Close any editing when selecting new date
  }

  // Edit handlers (matching ActivityTable pattern)
  function handleEditClick(a) {
    setEditingId(a.id);
    setEditFields({
      activity: a.activity,
      schedule: toDateTimeValue(a.schedule),
      place: a.place,
      remark: a.remark || '',
      profile_id: a.profile_id ?? '',
    });
  }

  function handleCancel() {
    setEditingId(null);
    setEditFields({ activity: '', schedule: '', place: '', remark: '', profile_id: '' });
  }

  async function handleSave() {
    await onUpdate(editingId, {
      activity: editFields.activity,
      schedule: editFields.schedule,
      place: editFields.place,
      remark: editFields.remark,
      profile_id: editFields.profile_id || null,
    });
    setEditingId(null);
    setEditFields({ activity: '', schedule: '', place: '', remark: '', profile_id: '' });
  }

  function handleFieldChange(field, value) {
    setEditFields((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <div className="calendar-view">
      <div className="calendar-wrapper">
        <Calendar
          onChange={handleDateClick}
          value={selectedDate}
          tileContent={tileContent}
        />
      </div>

      <div className="calendar-activity-panel">
        <h3 className="calendar-activity-panel-title">
          {selectedDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </h3>

        {selectedDateActivities.length === 0 ? (
          <p className="calendar-empty-state">No activities scheduled for this day.</p>
        ) : (
          <div className="calendar-activity-list">
            {selectedDateActivities.map(activity => {
              const isEditing = activity.id === editingId;

              if (isEditing) {
                return (
                  <div key={activity.id} className="calendar-activity-card editing">
                    <div className="calendar-activity-form">
                      <div className="calendar-form-row">
                        <label>Activity</label>
                        <input
                          className="calendar-edit-input"
                          value={editFields.activity}
                          onChange={(e) => handleFieldChange('activity', e.target.value)}
                        />
                      </div>
                      <div className="calendar-form-row">
                        <label>Schedule</label>
                        <input
                          className="calendar-edit-input"
                          type="datetime-local"
                          value={editFields.schedule}
                          onChange={(e) => handleFieldChange('schedule', e.target.value)}
                        />
                      </div>
                      <div className="calendar-form-row">
                        <label>Place</label>
                        <input
                          className="calendar-edit-input"
                          value={editFields.place}
                          onChange={(e) => handleFieldChange('place', e.target.value)}
                        />
                      </div>
                      <div className="calendar-form-row">
                        <label>Remark</label>
                        <input
                          className="calendar-edit-input"
                          value={editFields.remark}
                          onChange={(e) => handleFieldChange('remark', e.target.value)}
                        />
                      </div>
                      <div className="calendar-form-row">
                        <label>Profile</label>
                        <select
                          className="calendar-edit-select"
                          value={editFields.profile_id}
                          onChange={(e) => handleFieldChange('profile_id', e.target.value)}
                        >
                          <option value="">Unassigned</option>
                          {profiles.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="calendar-form-actions">
                        <button className="save-btn" onClick={handleSave}>Save</button>
                        <button className="cancel-btn" onClick={handleCancel}>Cancel</button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={activity.id} className="calendar-activity-card">
                  <div className="calendar-activity-header">
                    <div className="calendar-activity-first-line">
                      <span className="calendar-profile">{activity.profile_name || 'Unassigned'}</span>
                      <span className="calendar-separator">|</span>
                      <span className="calendar-activity-name">{activity.activity}</span>
                      <span className="calendar-separator">|</span>
                      <span className="calendar-time">{formatSchedule(activity.schedule)}</span>
                    </div>
                    <div className="calendar-activity-actions">
                      <button className="edit-btn" onClick={() => handleEditClick(activity)}>Edit</button>
                      <button className="delete-btn" onClick={() => onDelete(activity.id)}>Delete</button>
                    </div>
                  </div>
                  <div className="calendar-activity-location">{activity.place}</div>
                  {activity.remark && (
                    <div className="calendar-activity-remark">{activity.remark}</div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
