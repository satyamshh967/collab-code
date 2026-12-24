import React, { useRef, useEffect, useMemo, useState } from 'react';
import Editor from '@monaco-editor/react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { MonacoBinding } from '../../utils/y-monaco';
import { useRoom } from '../../hooks/useRoom';
import { EDITOR_OPTIONS } from '../../utils/constants';
import { getOrCreateUsername, DEFAULT_EDITOR_SETTINGS } from '../../utils/storage';

// Same palette as globals.css; Monaco only takes hex values. Only literals get colour,
// so nothing in the code competes with people's cursors.
const defineTheme = (monaco) => {
  monaco.editor.defineTheme('sleeve', {
    base: 'vs-dark',
    inherit: false,
    rules: [
      { token: '', foreground: 'cfcfcf', background: '0b0b0b' },
      { token: 'comment', foreground: '969696' },
      { token: 'keyword', foreground: 'ffffff', fontStyle: 'bold' },
      { token: 'string', foreground: 'ffd23f' },
      { token: 'number', foreground: 'ffd23f' }
    ],
    colors: {
      'editor.background': '#0b0b0b',
      'editor.foreground': '#cfcfcf',
      'editor.lineHighlightBackground': '#181818',
      'editor.lineHighlightBorder': '#181818',
      'editor.selectionBackground': '#4a4a4a',
      'editorLineNumber.foreground': '#8a8a8a',
      'editorLineNumber.activeForeground': '#f4f4f4',
      'editorCursor.foreground': '#ffffff',
      'editorBracketHighlight.foreground1': '#cfcfcf',
      'editorBracketHighlight.foreground2': '#cfcfcf',
      'editorBracketHighlight.foreground3': '#cfcfcf',
      'editorWidget.background': '#181818',
      'editorWidget.border': '#8a8a8a',
      'focusBorder': '#f4f4f4'
    }
  });
};

const CodeEditor = ({ settings = DEFAULT_EDITOR_SETTINGS }) => {
  const { roomId, language, currentUser, registerCodeGetter, setSyncStatus, setAwareness, setEditor } = useRoom();
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const providerRef = useRef(null);
  const [isEditorReady, setIsEditorReady] = useState(false);
  const [hasSynced, setHasSynced] = useState(false);

  // Context callbacks are stable, but keep refs so the Yjs effect below only
  // re-runs when the room (not a callback identity) changes.
  const callbacksRef = useRef({ registerCodeGetter, setSyncStatus });
  callbacksRef.current = { registerCodeGetter, setSyncStatus };
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setEditor(editor);
    setIsEditorReady(true);
    editor.focus();
  };

  useEffect(() => () => setEditor(null), [setEditor]);

  // 1. One Yjs document + provider + Monaco binding per room session
  useEffect(() => {
    if (!isEditorReady || !roomId) return undefined;
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!model) return undefined;

    const { registerCodeGetter: register, setSyncStatus: reportStatus } = callbacksRef.current;
    setHasSynced(false);
    reportStatus('connecting');

    const ydoc = new Y.Doc();
    const serverHttpUrl = process.env.REACT_APP_SERVER_URL || 'http://localhost:3001';
    const wsUrl = `${serverHttpUrl.replace(/^http/, 'ws')}/yjs`;
    const provider = new WebsocketProvider(wsUrl, roomId, ydoc, { connect: true });
    providerRef.current = provider;
    setAwareness(provider.awareness);
    const yText = ydoc.getText('monaco');

    provider.awareness.setLocalStateField('user', {
      id: currentUserRef.current?.id,
      name: currentUserRef.current?.username || getOrCreateUsername(),
      color: currentUserRef.current?.color || '#38bdf8'
    });

    const binding = new MonacoBinding(yText, model, new Set([editor]), provider.awareness, monacoRef.current);

    // "Run" and "Download" read the live document on demand. Nothing is pushed
    // into React state per keystroke, so typing never re-renders the app.
    register(() => yText.toString());

    // An open socket is not a loaded document: onSync reports 'connected' once the text is here
    const onStatus = ({ status }) => reportStatus(status === 'connected' && !provider.synced ? 'connecting' : status);
    const onSync = (isSynced) => {
      if (isSynced) {
        setHasSynced(true);
        reportStatus('connected');
      }
    };
    provider.on('status', onStatus);
    provider.on('sync', onSync);

    return () => {
      register(null);
      provider.off('status', onStatus);
      provider.off('sync', onSync);
      provider.awareness.setLocalState(null);
      binding.destroy();
      provider.destroy();
      ydoc.destroy();
      providerRef.current = null;
      setAwareness(null);
      reportStatus('disconnected');
    };
  }, [isEditorReady, roomId, setAwareness]);

  // 2. Keep our presence (name/color) current without recreating the doc
  useEffect(() => {
    if (!providerRef.current || !currentUser) return;
    providerRef.current.awareness.setLocalStateField('user', {
      id: currentUser.id,
      name: currentUser.username,
      color: currentUser.color || '#38bdf8'
    });
  }, [currentUser]);

  // 3. Syntax highlighting follows the room language
  useEffect(() => {
    const model = editorRef.current?.getModel();
    if (monacoRef.current && model) {
      monacoRef.current.editor.setModelLanguage(model, language);
    }
  }, [language, isEditorReady]);

  const options = useMemo(() => ({
    ...EDITOR_OPTIONS,
    fontSize: settings.fontSize,
    minimap: { enabled: settings.minimap },
    wordWrap: settings.wordWrap ? 'on' : 'off'
  }), [settings.fontSize, settings.minimap, settings.wordWrap]);

  return (
    <div>
      <Editor
        height="100%"
        defaultLanguage={language}
        theme="sleeve"
        beforeMount={defineTheme}
        defaultValue=""
        onMount={handleEditorDidMount}
        options={options}
        loading={<span className="status muted"><span className="spinner" />Loading editor...</span>}
      />
      {isEditorReady && !hasSynced && (
        <span className="status warn"><span className="spinner" />Loading shared document...</span>
      )}
    </div>
  );
};

export default CodeEditor;
