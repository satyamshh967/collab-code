import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Copy, Trash2, ChevronDown, ChevronUp, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useRoom } from '../../hooks/useRoom';
import { LANGUAGES, RUNNABLE_LANGUAGES } from '../../utils/constants';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

const STATUS_TONE = { queued: 'info', running: 'info', completed: 'ok', failed: 'bad' };

const RunStatus = ({ status, exitCode, executionTime, elapsed }) => {
  if (status === 'idle') return null;
  const running = status === 'queued' || status === 'running';
  return (
    <span className={`status ${STATUS_TONE[status]}`}>
      {running
        ? <>{status === 'queued' ? 'Queued' : 'Running'} {elapsed} s</>
        : <><i className="barline" />Exit {exitCode ?? (status === 'failed' ? 1 : 0)}{executionTime ? `, ${executionTime} ms` : ''}</>}
    </span>
  );
};

const OutputPanel = ({ height = 260, collapsed = false, onToggleCollapse }) => {
  const { roomId, language, executionState, runCode, clearExecutionOutput } = useRoom();
  const [tab, setTab] = useState('output');
  const [stdin, setStdin] = useState('');
  const [copied, setCopied] = useState(false);
  const [elapsed, setElapsed] = useState('0.0');
  const terminalRef = useRef(null);

  const { status, output, error, exitCode, executionTime, runBy, isOwnRun, jobId } = executionState;
  const isRunning = status === 'queued' || status === 'running';
  const canRun = RUNNABLE_LANGUAGES.has(language);
  const languageName = LANGUAGES.find((l) => l.id === language)?.name || language;

  // Program input is per room
  useEffect(() => { setStdin(''); }, [roomId]);

  // Live stopwatch while a run is in flight
  useEffect(() => {
    if (!isRunning) return undefined;
    const start = Date.now();
    setElapsed('0.0');
    const timer = setInterval(() => setElapsed(((Date.now() - start) / 1000).toFixed(1)), 100);
    return () => clearInterval(timer);
  }, [isRunning, jobId]);

  // Jump to the output when a run starts, and keep it scrolled to the end
  useEffect(() => {
    if (isRunning) setTab('output');
  }, [isRunning]);
  useEffect(() => {
    const el = terminalRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [output, error, tab]);

  const handleRun = useCallback(() => {
    if (!canRun) {
      toast.error(`Running ${languageName} isn't supported yet. Try JavaScript, Python or Java.`);
      return;
    }
    if (collapsed) onToggleCollapse?.();
    runCode(language, stdin);
  }, [canRun, languageName, runCode, language, stdin, collapsed, onToggleCollapse]);

  // Ctrl/Cmd+Enter runs from anywhere. Capture phase so it fires before
  // Monaco, which otherwise consumes Ctrl+Enter ("insert line below").
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (!isRunning) handleRun();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isRunning, handleRun]);

  const handleCopyOutput = async () => {
    const text = [output, error].filter(Boolean).join('\n');
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {
      toast.error('Could not access the clipboard');
    }
  };

  const hasOutput = Boolean(output || error);

  const showTab = (next) => {
    setTab(next);
    if (collapsed) onToggleCollapse?.();
  };

  return (
    <section className="output-panel" style={{ height: collapsed ? 40 : height }} aria-label="Program output">
      {status !== 'idle' && <i key={isRunning ? 'running' : jobId} className={`run-rule ${STATUS_TONE[status]}`} />}
      <div className="output-toolbar">
        <div className="group">
          <button className="icon-btn" onClick={onToggleCollapse} title={collapsed ? 'Expand panel (Ctrl+J)' : 'Collapse panel (Ctrl+J)'}>
            {collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          <button className="icon-btn" aria-pressed={tab === 'output'} onClick={() => showTab('output')}>Output</button>
          <button className="icon-btn" aria-pressed={tab === 'input'} onClick={() => showTab('input')} title="Text passed to your program's standard input">
            Input{stdin && ' (set)'}
          </button>
          <RunStatus status={status} exitCode={exitCode} executionTime={executionTime} elapsed={elapsed} />
          {runBy && status !== 'idle' && !isOwnRun && <span className="muted truncate hide-mobile">run by {runBy}</span>}
        </div>

        <div className="group">
          {hasOutput && (
            <button className="icon-btn hide-mobile" onClick={handleCopyOutput} title="Copy output">
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          )}
          <button className="icon-btn hide-mobile" onClick={clearExecutionOutput} title="Clear output" disabled={!hasOutput && status === 'idle'}>
            <Trash2 size={16} />
          </button>
          <button
            className="btn small run"
            onClick={handleRun}
            disabled={isRunning || !canRun}
            title={canRun ? `Run code (${isMac ? '⌘' : 'Ctrl'}+Enter)` : `Running ${languageName} isn't supported yet (JavaScript, Python and Java can run)`}
          >
            {isRunning ? <span className="spinner" /> : <Play size={14} fill="currentColor" />}
            {isRunning ? 'Running' : 'Run'}
          </button>
        </div>
      </div>

      {!collapsed && tab === 'output' && (
        <div className="terminal" ref={terminalRef} aria-live="polite">
          {hasOutput ? (
            <>
              {output && <div>{output}</div>}
              {error && <div className="bad">{error}</div>}
            </>
          ) : isRunning ? (
            <p className="hint">{status === 'queued' ? 'Waiting for a sandbox...' : 'Running...'}</p>
          ) : status === 'completed' ? (
            <p className="hint">The program finished and printed nothing.</p>
          ) : canRun ? (
            <p className="hint">
              Press <kbd>{isMac ? '⌘' : 'Ctrl'}</kbd> <kbd>Enter</kbd> to run this {languageName} file. Everyone in the room sees the result.
              <br />If it reads input, type that in the <button className="link-btn" onClick={() => setTab('input')}>Input tab</button> first.
            </p>
          ) : (
            <p className="hint">You can edit {languageName} here but not run it yet. Switch to JavaScript, Python or Java to run code.</p>
          )}
        </div>
      )}

      {!collapsed && tab === 'input' && (
        <textarea
          className="stdin-input"
          value={stdin}
          onChange={(e) => setStdin(e.target.value)}
          placeholder={'Your program reads this as standard input when you press Run.\nPut one value per line.'}
          spellCheck={false}
          aria-label="Program input (stdin)"
        />
      )}
    </section>
  );
};

export default OutputPanel;
