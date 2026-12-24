import React, { useRef, useEffect, useMemo, useState } from 'react';
import Editor from '@monaco-editor/react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { MonacoBinding } from '../../utils/y-monaco';
import { useRoom } from '../../hooks/useRoom';
import { EDITOR_OPTIONS } from '../../utils/constants';
import { getOrCreateUsername, DEFAULT_EDITOR_SETTINGS } from '../../utils/storage';

// Same palette as globals.css; Monaco only takes hex values
const defineThemes = (monaco) => {
  monaco.editor.defineTheme('score-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '66665e', fontStyle: 'italic' },
      { token: 'keyword', foreground: '1f4fc4' },
      { token: 'string', foreground: '1a7041' },
      { token: 'number', foreground: 'a83f08' },
      { token: 'type', foreground: '7a3a96' }
    ],
    colors: {
      'editor.background': '#ffffff',
      'editor.foreground': '#17160f',
      'editor.lineHighlightBackground': '#f5f5f3',
      'editor.selectionBackground': '#ffe58f',
      'editorLineNumber.foreground': '#7a7a71',
      'editorLineNumber.activeForeground': '#17160f',
      'editorCursor.foreground': '#17160f'
    }
  });
  monaco.editor.defineTheme('score-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: 'a19e90', fontStyle: 'italic' },
      { token: 'keyword', foreground: '93b2ff' },
      { token: 'string', foreground: '74cd9b' },
      { token: 'number', foreground: 'ffab7a' },
      { token: 'type', foreground: 'd6a8ee' }
    ],
    colors: {
      'editor.background': '#191813',
      'editor.foreground': '#f2f0e7',
      'editor.lineHighlightBackground': '#211f19',
      'editor.selectionBackground': '#5c4f1b',
      'editorLineNumber.foreground': '#8c897b',
      'editorLineNumber.activeForeground': '#f2f0e7',
      'editorCursor.foreground': '#ffd23e'
    }
  });
};

const darkMode = window.matchMedia('(prefers-color-scheme: dark)');

const CodeEditor = ({ settings = DEFAULT_EDITOR_SETTINGS }) => {
  const { roomId, language, currentUser, registerCodeGetter, setSyncStatus, setEditor } = useRoom();
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const providerRef = useRef(null);
  const [isEditorReady, setIsEditorReady] = useState(false);
  const [hasSynced, setHasSynced] = useState(false);
  const [isDark, setIsDark] = useState(darkMode.matches);

  useEffect(() => {
    const onChange = (e) => setIsDark(e.matches);
    darkMode.addEventListener('change', onChange);
    return () => darkMode.removeEventListener('change', onChange);
  }, []);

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
    const yText = ydoc.getText('monaco');

    provider.awareness.setLocalStateField('user', {
      name: currentUserRef.current?.username || getOrCreateUsername(),
      color: currentUserRef.current?.color || '#38bdf8'
    });

    const binding = new MonacoBinding(yText, model, new Set([editor]), provider.awareness, monacoRef.current);

    // "Run" and "Download" read the live document on demand. Nothing is pushed
    // into React state per keystroke, so typing never re-renders the app.
    register(() => yText.toString());

    const onStatus = ({ status }) => reportStatus(status);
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
      reportStatus('disconnected');
    };
  }, [isEditorReady, roomId]);

  // 2. Keep our presence (name/color) current without recreating the doc
  useEffect(() => {
    if (!providerRef.current || !currentUser) return;
    providerRef.current.awareness.setLocalStateField('user', {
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
        theme={isDark ? 'score-dark' : 'score-light'}
        beforeMount={defineThemes}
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
