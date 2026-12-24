import React, { useState, useRef, useEffect } from 'react';
import { useRoom } from '../../hooks/useRoom';
import { formatTime } from '../../utils/helpers';
import { Send } from 'lucide-react';
import { fireEmojiBurst } from '../../utils/emojiBurst';

const CHAT_EMOJIS = ['🔥', '🚀', '🎉', '💡', '🐛', '👏', '❤️'];

const ChatPanel = () => {
  const { chatMessages, sendMessage, currentUser } = useRoom();
  const [text, setText] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [chatMessages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (text.trim()) {
      sendMessage(text.trim());
      setText('');
    }
  };

  const handleQuickReaction = (emoji) => {
    fireEmojiBurst(emoji);
    sendMessage(emoji);
  };

  const isMine = (msg) => Boolean(currentUser) && (msg.userId ? msg.userId === currentUser.id : msg.username === currentUser.username);

  return (
    <div className="panel">
      <div className="panel-scroll" ref={listRef}>
        {chatMessages.length === 0 && <p className="muted">No messages yet. Everyone in the room can read this chat.</p>}
        {chatMessages.map((msg, i) => {
          const key = msg.id || i;
          if (msg.type === 'system') return <p key={key} className="message system-note">{msg.text}</p>;

          const prev = chatMessages[i - 1];
          const sameAuthor = prev && prev.type !== 'system' && prev.userId === msg.userId && prev.username === msg.username;
          return (
            <div key={key} className={`message ${sameAuthor ? 'joined' : ''}`}>
              {!sameAuthor && (
                <header>
                  <i className="swatch" style={{ background: msg.color || 'var(--control-line)' }} />
                  <strong className="truncate">{isMine(msg) ? 'You' : msg.username}</strong>
                  <time>{formatTime(msg.timestamp)}</time>
                </header>
              )}
              <p>{msg.text}</p>
            </div>
          );
        })}
      </div>

      <div className="emoji-row">
        {CHAT_EMOJIS.map((emoji) => (
          <button key={emoji} onClick={() => handleQuickReaction(emoji)} title={`Send ${emoji}`}>{emoji}</button>
        ))}
      </div>

      <form onSubmit={handleSend}>
        <input
          className="input"
          placeholder="Message the room"
          maxLength={2000}
          aria-label="Chat message"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="btn primary" title="Send message"><Send size={16} /></button>
      </form>
    </div>
  );
};

export default ChatPanel;
