import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check, Copy, SmilePlus, Settings2, Download, PanelRightClose, PanelRightOpen,
  LogOut, Minus, Plus
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useRoom } from '../../hooks/useRoom';
import { useSocket } from '../../hooks/useSocket';
import { usePopover } from '../../hooks/usePopover';
import LanguageSelector from '../Editor/LanguageSelector';
import Brand from './Brand';

const QUICK_REACTIONS = ['🔥', '🚀', '🎉', '❤️', '👏', '🧠', '💡', '🐛', '👀', '✅'];

const FILE_EXTENSIONS = {
  javascript: 'js', typescript: 'ts', python: 'py', java: 'java', cpp: 'cpp', go: 'go', rust: 'rs'
};

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    return false;
  }
};

/** Everyone in the room, joined by one bracket. The bracket breaks while the connection is down. */
const Parts = ({ users, currentUser, onOpenPeople }) => {
  const { isConnected } = useSocket();
  const { syncStatus } = useRoom();
  const problem = !isConnected ? 'Reconnecting' : syncStatus !== 'connected' ? 'Syncing' : null;
  const shown = users.slice(0, 3);

  return (
    <>
      <button
        className={`parts system hide-mobile ${problem ? 'broken' : ''}`}
        onClick={onOpenPeople}
        title="Show people in this room"
        aria-label={`${users.length} ${users.length === 1 ? 'person' : 'people'} in this room`}
      >
        {shown.map((u) => (
          <span key={u.id} className="truncate">
            {u.id === currentUser?.id ? 'You' : u.username}
            <i className="part-line" style={{ background: u.color }} />
          </span>
        ))}
        {users.length > shown.length && <span>+{users.length - shown.length}</span>}
      </button>
      {problem && <span className="status" role="status"><span className="spinner" />{problem}</span>}
    </>
  );
};

const Header = ({ onOpenPeople, sidebarOpen, onToggleSidebar, editorSettings, onEditorSettingsChange, onShowShortcuts }) => {
  const navigate = useNavigate();
  const { roomId, roomInfo, users, currentUser, language, leaveRoom, sendReaction, getCurrentCode } = useRoom();
  const [copiedLink, setCopiedLink] = useState(false);
  const reactions = usePopover();
  const settings = usePopover();

  const handleLeave = () => {
    if (window.confirm('Leave this room? Your code stays here for others.')) {
      leaveRoom();
      navigate('/');
    }
  };

  const copyInviteLink = async () => {
    if (!roomId) return;
    if (await copyText(`${window.location.origin}/room/${roomId}`)) {
      setCopiedLink(true);
      toast.success('Invite link copied');
      setTimeout(() => setCopiedLink(false), 2000);
    } else {
      toast.error('Could not access the clipboard');
    }
  };

  const copyRoomId = async () => {
    if (roomId && await copyText(roomId)) toast.success(`Room code ${roomId} copied`);
  };

  const downloadCode = () => {
    const code = getCurrentCode();
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${language === 'java' ? 'Main' : 'main'}.${FILE_EXTENSIONS[language] || 'txt'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const setFontSize = (delta) => {
    const next = Math.min(24, Math.max(10, editorSettings.fontSize + delta));
    onEditorSettingsChange({ fontSize: next });
  };

  return (
    <header className="room-header">
      <div className="group identity">
        <Brand iconOnly />
        <div className="room-title">
          <strong className="truncate" title={roomInfo?.name}>{roomInfo?.name || 'Joining room...'}</strong>
          <button onClick={copyRoomId} title="Copy room code">{roomId} <Copy size={12} /></button>
        </div>
        <Parts users={users} currentUser={currentUser} onOpenPeople={onOpenPeople} />
      </div>

      <div className="group actions">
        <LanguageSelector />

        <div className="popover-anchor" ref={reactions.ref}>
          <button className="icon-btn" onClick={reactions.toggle} title="Send a reaction everyone sees" aria-haspopup="true" aria-expanded={reactions.open}>
            <SmilePlus size={18} />
          </button>
          {reactions.open && (
            <div className="popover emoji">
              {QUICK_REACTIONS.map((emoji) => (
                <button key={emoji} onClick={() => sendReaction(emoji)} title={`React with ${emoji}`}>{emoji}</button>
              ))}
            </div>
          )}
        </div>

        <div className="popover-anchor" ref={settings.ref}>
          <button className="icon-btn" onClick={settings.toggle} title="Editor settings" aria-haspopup="true" aria-expanded={settings.open}>
            <Settings2 size={18} />
          </button>
          {settings.open && (
            <div className="popover">
              <div className="menu-row">
                <span>Font size</span>
                <span className="stepper">
                  <button className="icon-btn" onClick={() => setFontSize(-1)} aria-label="Smaller font"><Minus size={14} /></button>
                  {editorSettings.fontSize}
                  <button className="icon-btn" onClick={() => setFontSize(1)} aria-label="Larger font"><Plus size={14} /></button>
                </span>
              </div>
              <button className="menu-row" onClick={() => onEditorSettingsChange({ wordWrap: !editorSettings.wordWrap })} role="switch" aria-checked={editorSettings.wordWrap}>
                Word wrap<span className="switch" />
              </button>
              <button className="menu-row" onClick={() => onEditorSettingsChange({ minimap: !editorSettings.minimap })} role="switch" aria-checked={editorSettings.minimap}>
                Minimap<span className="switch" />
              </button>
              <hr />
              <button className="menu-row" onClick={() => { settings.close(); downloadCode(); }}>
                Download file<Download size={16} />
              </button>
              <button className="menu-row" onClick={() => { settings.close(); onShowShortcuts(); }}>
                Keyboard shortcuts<kbd>?</kbd>
              </button>
            </div>
          )}
        </div>

        <button className="icon-btn" onClick={onToggleSidebar} title="Toggle sidebar (Ctrl+B)" aria-pressed={sidebarOpen}>
          {sidebarOpen ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
        </button>
        <button className="icon-btn" onClick={handleLeave} title="Leave room">
          <LogOut size={18} />
        </button>
        <button className="btn small primary" onClick={copyInviteLink} title="Copy invite link">
          {copiedLink ? <Check size={14} /> : <Copy size={14} />}
          {copiedLink ? 'Copied' : 'Invite'}
        </button>
      </div>
    </header>
  );
};

export default Header;
