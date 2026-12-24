import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? '⌘' : 'Ctrl';

const SHORTCUTS = [
  { keys: [MOD, 'Enter'], label: 'Run code' },
  { keys: [MOD, 'S'], label: 'Save a snapshot' },
  { keys: [MOD, 'B'], label: 'Toggle sidebar' },
  { keys: [MOD, 'J'], label: 'Toggle output panel' },
  { keys: [MOD, 'Shift', 'M'], label: 'Open chat' },
  { keys: [MOD, 'F'], label: 'Find in file' },
  { keys: ['Alt', '↑ / ↓'], label: 'Move line up / down' },
  { keys: [MOD, '/'], label: 'Toggle comment' },
  { keys: ['?'], label: 'Show this help' }
];

const ShortcutsModal = ({ onClose }) => {
  const dialogRef = useRef(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="shortcuts"
      aria-labelledby="shortcuts-title"
      onClose={onClose}
      onPointerDown={(e) => {
        // Only the backdrop: a press on the dialog's own padding also targets the dialog
        const box = e.currentTarget.getBoundingClientRect();
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) onClose();
      }}
    >
      <div className="section-head">
        <h2 id="shortcuts-title">Keyboard shortcuts</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <dl>
        {SHORTCUTS.map(({ keys, label }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</dd>
          </div>
        ))}
      </dl>
    </dialog>
  );
};

export default ShortcutsModal;
