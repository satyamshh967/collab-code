import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { LANGUAGES, RUNNABLE_LANGUAGES } from '../../utils/constants';
import { generateRoomId } from '../../utils/storage';

const LANGUAGE_GROUPS = [
  { label: 'Can run', languages: LANGUAGES.filter((l) => RUNNABLE_LANGUAGES.has(l.id)) },
  { label: 'Edit only', languages: LANGUAGES.filter((l) => !RUNNABLE_LANGUAGES.has(l.id)) }
];

const CreateRoom = ({ onSaveUsername }) => {
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [isInterview, setIsInterview] = useState(false);
  const [busy, setBusy] = useState(null); // 'room' | 'scratchpad' | null
  const navigate = useNavigate();

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Give the room a name first');
      return;
    }
    setBusy('room');
    try {
      onSaveUsername();
      const room = await api.createRoom({ name: name.trim(), language, isInterview });
      navigate(`/room/${room.id || room.roomId}`);
    } catch (err) {
      toast.error(err.message || 'Could not create the room. Try again.');
      setBusy(null);
    }
  };

  const handleScratchpad = async () => {
    setBusy('scratchpad');
    onSaveUsername();
    try {
      const room = await api.createRoom({ name: 'Scratchpad', language });
      navigate(`/room/${room.id || room.roomId}`);
    } catch (e) {
      navigate(`/room/${generateRoomId()}`); // offline API: an ad-hoc room still works
    }
  };

  return (
    <form onSubmit={handleCreate}>
      <label className="field">
        <span>Room name</span>
        <input className="input" placeholder="Graph practice" value={name} onChange={(e) => setName(e.target.value)} required />
      </label>

      <fieldset>
        <legend>Language</legend>
        {LANGUAGE_GROUPS.map((group) => (
          <div className="chips" key={group.label}>
            <span>{group.label}</span>
            {group.languages.map((lang) => (
              <label key={lang.id}>
                <input
                  type="radio"
                  name="language"
                  className="visually-hidden"
                  checked={language === lang.id}
                  onChange={() => setLanguage(lang.id)}
                />
                <span className="chip">{lang.name}</span>
              </label>
            ))}
          </div>
        ))}
      </fieldset>

      <label className="toggle-row">
        <span>
          <strong>Interview room</strong>
          <span className="muted">Shows everyone a countdown that you control.</span>
        </span>
        <input type="checkbox" role="switch" className="visually-hidden" checked={isInterview} onChange={(e) => setIsInterview(e.target.checked)} />
        <span className="switch" />
      </label>

      <div className="row">
        <button type="submit" className="btn primary" disabled={Boolean(busy)}>
          {busy === 'room' && <span className="spinner" />}
          Create room
        </button>
        <button type="button" className="btn" onClick={handleScratchpad} disabled={Boolean(busy)} title="Opens an unnamed room in the language you picked">
          {busy === 'scratchpad' && <span className="spinner" />}
          Open a scratchpad
        </button>
      </div>
    </form>
  );
};

export default CreateRoom;
