import { useState, useEffect } from 'react';
import ProfileSelector from './components/ProfileSelector';
import ActivityForm from './components/ActivityForm';
import ActivityTable from './components/ActivityTable';
import ViewToggle from './components/ViewToggle';
import CalendarView from './components/CalendarView';
import LoadingSpinner from './components/LoadingSpinner';
import ProcessingFeedback from './components/ProcessingFeedback';
import { fetchActivities, parseText, deleteActivity, updateActivity, fetchProfiles, createProfile, deleteProfile } from './services/api';

export default function App() {
  const [activities, setActivities] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [currentView, setCurrentView] = useState('list');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [processingFeedback, setProcessingFeedback] = useState(null);

  useEffect(() => {
    fetchProfiles()
      .then(setProfiles)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    fetchActivities(selectedProfileId)
      .then(setActivities)
      .catch((err) => setError(err.message));
  }, [selectedProfileId]);

  async function handleParse(text) {
    setIsLoading(true);
    setError(null);
    setProcessingFeedback(null);
    try {
      const newActivities = await parseText(text, selectedProfileId);
      setActivities((prev) => [...newActivities, ...prev]);
      // Show processing feedback
      setProcessingFeedback(newActivities);
      // Auto-dismiss after 10 seconds
      setTimeout(() => setProcessingFeedback(null), 10000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleUpdate(id, fields) {
    try {
      const updated = await updateActivity(id, fields);
      setActivities((prev) => prev.map((a) => (a.id === id ? updated : a)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteActivity(id);
      setActivities((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateProfile(name) {
    try {
      const profile = await createProfile(name);
      setProfiles((prev) => [...prev, profile].sort((a, b) => a.name.localeCompare(b.name)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteProfile(id) {
    try {
      await deleteProfile(id);
      setProfiles((prev) => prev.filter((p) => p.id !== Number(id)));
      if (selectedProfileId === id) {
        setSelectedProfileId(null);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app">
      <header>
        <h1>Activio</h1>
        <p>Paste school messages to extract and track activities</p>
      </header>

      <main>
        <div className="card">
          <ProfileSelector
            profiles={profiles}
            selectedProfileId={selectedProfileId}
            onSelect={setSelectedProfileId}
            onCreate={handleCreateProfile}
            onDelete={handleDeleteProfile}
          />
        </div>

        <div className="card">
          <ActivityForm onSubmit={handleParse} isLoading={isLoading} />
        </div>

        <div className="card">
          <ViewToggle currentView={currentView} onViewChange={setCurrentView} />
        </div>

        {error && (
          <div className="error">
            {error}
            <button onClick={() => setError(null)}>Dismiss</button>
          </div>
        )}

        {isLoading && <LoadingSpinner message="Processing your input..." />}

        {processingFeedback && (
          <ProcessingFeedback
            activities={processingFeedback}
            onDismiss={() => setProcessingFeedback(null)}
          />
        )}

        {currentView === 'list' ? (
          <ActivityTable activities={activities} onDelete={handleDelete} onUpdate={handleUpdate} profiles={profiles} groupByProfile={!selectedProfileId} />
        ) : (
          <CalendarView activities={activities} onDelete={handleDelete} onUpdate={handleUpdate} profiles={profiles} />
        )}
      </main>
    </div>
  );
}
