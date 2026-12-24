import React, { useEffect, useState } from 'react';
import { Users, MessageSquare, Keyboard } from 'lucide-react';
import { useRoom } from '../../hooks/useRoom';
import { LANGUAGES, RUNNABLE_LANGUAGES } from '../../utils/constants';

/** Cursor position + selection, read straight from Monaco so typing doesn't re-render the app. */
const CursorPosition = ({ editor }) => {
  const [pos, setPos] = useState({ line: 1, column: 1, selected: 0 });

  useEffect(() => {
    if (!editor) return undefined;
    const update = () => {
      const position = editor.getPosition();
      const selection = editor.getSelection();
      const model = editor.getModel();
      const selected = selection && model ? model.getValueInRange(selection).length : 0;
      if (position) setPos({ line: position.lineNumber, column: position.column, selected });
    };
    update();
    const disposable = editor.onDidChangeCursorSelection(update);
    return () => disposable.dispose();
  }, [editor]);

  return (
    <span>
      Ln {pos.line}, Col {pos.column}
      {pos.selected > 0 && ` (${pos.selected} selected)`}
    </span>
  );
};

const StatusBar = ({ unreadMessages, onOpenChat, onOpenPeople, onShowShortcuts }) => {
  const { editor, language, users, executionState, syncStatus } = useRoom();
  const languageName = LANGUAGES.find((l) => l.id === language)?.name || language;
  const runnable = RUNNABLE_LANGUAGES.has(language);
  const { status, executionTime, runBy } = executionState;

  let runSummary = null;
  if (status === 'queued' || status === 'running') {
    runSummary = <span className="info">{runBy ? `${runBy} is running code...` : 'Running...'}</span>;
  } else if (status === 'completed') {
    runSummary = <span className="ok">Last run finished in {executionTime} ms</span>;
  } else if (status === 'failed') {
    runSummary = <span className="bad">Last run failed</span>;
  }

  return (
    <footer className="status-bar">
      <div className="group">
        <span className={syncStatus === 'connected' ? '' : 'warn'} title={syncStatus === 'connected' ? 'Shared document is in sync' : 'Waiting for the shared document'}>
          {syncStatus === 'connected' ? 'Synced' : 'Syncing'}
        </span>
        <button onClick={onOpenPeople} title="Show people in this room" aria-label={`${users.length} in this room`}>
          <Users size={14} /> {users.length}
        </button>
        <button onClick={onOpenChat} title="Open chat (Ctrl+Shift+M)">
          <MessageSquare size={14} />
          {unreadMessages > 0 ? <strong className="info">{unreadMessages} new</strong> : 'Chat'}
        </button>
        <span className="hide-mobile">{runSummary}</span>
      </div>

      <div className="group">
        <CursorPosition editor={editor} />
        <span className="hide-mobile">{languageName}{runnable ? '' : ' (edit only)'}</span>
        <button className="hide-mobile" onClick={onShowShortcuts} title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts">
          <Keyboard size={14} />
        </button>
      </div>
    </footer>
  );
};

export default StatusBar;
