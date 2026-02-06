import { useState } from 'react';

export default function ProfileSelector({ profiles, selectedProfileId, onSelect, onCreate, onDelete }) {
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');

  async function handleAdd(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreate(newName.trim());
    setNewName('');
    setIsAdding(false);
  }

  function handleDelete() {
    if (!selectedProfileId) return;
    const profile = profiles.find((p) => p.id === Number(selectedProfileId));
    if (profile && window.confirm(`Delete profile "${profile.name}" and all its activities?`)) {
      onDelete(selectedProfileId);
    }
  }

  return (
    <div className="profile-selector">
      <label htmlFor="profile-select">Profile:</label>
      <select
        id="profile-select"
        value={selectedProfileId || ''}
        onChange={(e) => onSelect(e.target.value || null)}
      >
        <option value="">All profiles</option>
        {profiles.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>

      {selectedProfileId && (
        <button className="delete-profile-btn" onClick={handleDelete}>Delete</button>
      )}

      {isAdding ? (
        <form className="add-profile-form" onSubmit={handleAdd}>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Child name"
            maxLength={100}
            autoFocus
          />
          <button type="submit">Add</button>
          <button type="button" onClick={() => { setIsAdding(false); setNewName(''); }}>Cancel</button>
        </form>
      ) : (
        <button className="add-profile-btn" onClick={() => setIsAdding(true)}>+ Add Profile</button>
      )}
    </div>
  );
}
