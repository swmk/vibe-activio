const BASE = '/api/activities';
const PROFILES_BASE = '/api/profiles';

export async function fetchActivities(profileId) {
  const url = profileId ? `${BASE}?profile_id=${profileId}` : BASE;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch activities');
  const data = await res.json();
  return data.activities;
}

export async function parseText(text, profileId) {
  const body = { text };
  if (profileId) body.profile_id = profileId;
  const res = await fetch(`${BASE}/parse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to parse text');
  }
  const data = await res.json();
  return data.activities;
}

export async function updateActivity(id, fields) {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to update activity');
  }
  const data = await res.json();
  return data.activity;
}

export async function deleteActivity(id) {
  const res = await fetch(`${BASE}/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete activity');
}

export async function fetchProfiles() {
  const res = await fetch(PROFILES_BASE);
  if (!res.ok) throw new Error('Failed to fetch profiles');
  const data = await res.json();
  return data.profiles;
}

export async function createProfile(name) {
  const res = await fetch(PROFILES_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to create profile');
  }
  const data = await res.json();
  return data.profile;
}

export async function deleteProfile(id) {
  const res = await fetch(`${PROFILES_BASE}/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete profile');
}
