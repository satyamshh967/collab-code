import React, { useState } from 'react';
import { useRoom } from '../../hooks/useRoom';
import { formatTime } from '../../utils/helpers';
import { LANGUAGES } from '../../utils/constants';
import toast from 'react-hot-toast';

const SnapshotPanel = () => {
  const { snapshots, saveSnapshot, restoreSnapshot } = useRoom();
  const [label, setLabel] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    if (label.trim()) {
      saveSnapshot(label.trim());
      setLabel('');
    } else {
      toast.error('Name the snapshot first');
    }
  };

  return (
    <div className="panel">
      <form onSubmit={handleSave}>
        <input
          className="input"
          placeholder="Snapshot name"
          aria-label="Snapshot name"
          maxLength={80}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <button type="submit" className="btn primary">Save</button>
      </form>

      <ul className="panel-scroll">
        {snapshots.length === 0 && (
          <li className="snapshot muted">Save a copy of the code before a big change, then restore it if you need to. Ctrl+S saves one named with the time.</li>
        )}
        {snapshots.map((snap) => (
          <li key={snap.id} className="snapshot">
            <div>
              <strong className="truncate">{snap.label}</strong>
              <div className="muted">
                {formatTime(snap.timestamp)}
                {snap.language && `, ${LANGUAGES.find((l) => l.id === snap.language)?.name || snap.language}`}
              </div>
            </div>
            <button
              className="btn small"
              onClick={() => {
                if (window.confirm(`Restore "${snap.label}"? This replaces the current code for everyone in the room.`)) {
                  restoreSnapshot(snap.id);
                }
              }}
            >
              Restore
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default SnapshotPanel;
