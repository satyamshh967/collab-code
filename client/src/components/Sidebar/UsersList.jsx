import React from 'react';
import { Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import { useRoom } from '../../hooks/useRoom';

const UsersList = () => {
  const { users, currentUser } = useRoom();

  const handleCopyUsername = async (username) => {
    try {
      await navigator.clipboard.writeText(username);
      toast.success(`Copied "${username}"`);
    } catch (e) {
      toast.error('Could not access the clipboard');
    }
  };

  if (users.length === 0) return <p className="empty">Joining the room...</p>;

  return (
    <div className="panel-scroll" style={{ height: '100%' }}>
      <ul className="people system">
        {users.map((user) => (
          <li key={user.id}>
            <div>
              <strong className="truncate">{user.username}</strong>
              <span className="muted">{[user.id === currentUser?.id && 'you', user.isOwner && 'host'].filter(Boolean).join(', ')}</span>
              <button className="icon-btn" onClick={() => handleCopyUsername(user.username)} title="Copy name" aria-label={`Copy ${user.username}`}>
                <Copy size={14} />
              </button>
            </div>
            <i className="part-line" style={{ background: user.color }} />
          </li>
        ))}
      </ul>
    </div>
  );
};

export default UsersList;
