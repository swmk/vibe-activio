import React, { useState, useMemo } from 'react';

const SORTABLE_COLUMNS = [
  { key: 'activity', label: 'Activity' },
  { key: 'schedule', label: 'Schedule' },
  { key: 'place', label: 'Place' },
  { key: 'remark', label: 'Remark' },
];

function toDateTimeValue(str) {
  if (!str) return '';
  // Already datetime-local format (YYYY-MM-DDTHH:MM)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(str)) return str.slice(0, 16);
  // Already YYYY-MM-DD (from previous edits), treat as midnight
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str + 'T00:00';
  // Strip leading day-of-week (e.g. "Tuesday, ") and "at" before time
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
  // Match datetime-local format YYYY-MM-DDTHH:MM
  const dtMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (dtMatch) {
    const d = new Date(Number(dtMatch[1]), Number(dtMatch[2]) - 1, Number(dtMatch[3]), Number(dtMatch[4]), Number(dtMatch[5]));
    if (isNaN(d.getTime())) return str;
    return d.toLocaleString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  // Match date-only format YYYY-MM-DD
  const dMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dMatch) {
    const d = new Date(Number(dMatch[1]), Number(dMatch[2]) - 1, Number(dMatch[3]));
    if (isNaN(d.getTime())) return str;
    return d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  }
  return str;
}

export default function ActivityTable({ activities, onDelete, onUpdate, profiles, groupByProfile }) {
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const [editingId, setEditingId] = useState(null);
  const [editFields, setEditFields] = useState({ activity: '', schedule: '', place: '', remark: '', profile_id: '' });

  function handleSort(key) {
    if (sortColumn === key) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(key);
      setSortDirection('asc');
    }
  }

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

  const sorted = useMemo(() => {
    if (!sortColumn) return activities;
    return [...activities].sort((a, b) => {
      const aVal = (a[sortColumn] || '').toLowerCase();
      const bVal = (b[sortColumn] || '').toLowerCase();
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [activities, sortColumn, sortDirection]);

  const grouped = useMemo(() => {
    if (!groupByProfile) return null;
    const groups = new Map();
    for (const a of sorted) {
      const key = a.profile_name || 'Unassigned';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(a);
    }
    // Move "Unassigned" to the end
    const unassigned = groups.get('Unassigned');
    if (unassigned) {
      groups.delete('Unassigned');
      groups.set('Unassigned', unassigned);
    }
    return groups;
  }, [sorted, groupByProfile]);

  if (activities.length === 0) {
    return <p className="empty-state">No activities yet. Paste a message above to get started.</p>;
  }

  function sortArrow(key) {
    if (sortColumn !== key) return ' ⇅';
    return sortDirection === 'asc' ? ' ↑' : ' ↓';
  }

  function renderRow(a) {
    const isEditing = a.id === editingId;

    if (isEditing) {
      return (
        <tr key={a.id} className="editing-row">
          <td><input className="edit-input" value={editFields.activity} onChange={(e) => handleFieldChange('activity', e.target.value)} /></td>
          <td><input className="edit-input" type="datetime-local" value={editFields.schedule} onChange={(e) => handleFieldChange('schedule', e.target.value)} /></td>
          <td><input className="edit-input" value={editFields.place} onChange={(e) => handleFieldChange('place', e.target.value)} /></td>
          <td><input className="edit-input" value={editFields.remark} onChange={(e) => handleFieldChange('remark', e.target.value)} /></td>
          <td>
            <select
              className="edit-profile-select"
              value={editFields.profile_id}
              onChange={(e) => handleFieldChange('profile_id', e.target.value)}
            >
              <option value="">Unassigned</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </td>
          <td>
            <div className="actions-cell">
              <button className="save-btn" onClick={handleSave}>Save</button>
              <button className="cancel-btn" onClick={handleCancel}>Cancel</button>
            </div>
          </td>
        </tr>
      );
    }

    return (
      <tr key={a.id}>
        <td>{a.activity}</td>
        <td>{formatSchedule(a.schedule)}</td>
        <td>{a.place}</td>
        <td>{a.remark}</td>
        <td className="profile-cell">{a.profile_name || 'Unassigned'}</td>
        <td>
          <div className="actions-cell">
            <button className="edit-btn" onClick={() => handleEditClick(a)}>Edit</button>
            <button className="delete-btn" onClick={() => onDelete(a.id)}>Delete</button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            {SORTABLE_COLUMNS.map((col) => (
              <th key={col.key} className="sortable-th" onClick={() => handleSort(col.key)}>
                {col.label}{sortArrow(col.key)}
              </th>
            ))}
            <th>Profile</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {grouped
            ? [...grouped.entries()].map(([profileName, items]) => (
                <React.Fragment key={profileName}>
                  <tr className="group-header">
                    <td colSpan={6}>{profileName}</td>
                  </tr>
                  {items.map((a) => renderRow(a))}
                </React.Fragment>
              ))
            : sorted.map((a) => renderRow(a))}
        </tbody>
      </table>
    </div>
  );
}
