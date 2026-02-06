import { useState } from 'react';

export default function ActivityForm({ onSubmit, isLoading }) {
  const [text, setText] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim() || isLoading) return;
    onSubmit(text);
    setText('');
  }

  return (
    <form className="activity-form" onSubmit={handleSubmit}>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste a school email, WhatsApp message, or notice here..."
        rows={5}
        maxLength={5000}
        disabled={isLoading}
      />
      <button type="submit" disabled={!text.trim() || isLoading}>
        {isLoading ? 'Parsing...' : 'Extract Activities'}
      </button>
    </form>
  );
}
