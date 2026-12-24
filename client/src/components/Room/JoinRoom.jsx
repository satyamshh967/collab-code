import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ROOM_ID_PATTERN } from '../../utils/storage';

// Accepts a bare room code or a full invite link
const extractRoomId = (text) => {
  const trimmed = (text || '').trim();
  const match = trimmed.match(/\/room\/([A-Za-z0-9_-]+)/);
  return match ? match[1] : trimmed.replace(/^#/, '');
};

const JoinRoom = ({ onSaveUsername }) => {
  const [roomId, setRoomId] = useState('');
  const navigate = useNavigate();

  const handlePaste = async () => {
    try {
      setRoomId(extractRoomId(await navigator.clipboard.readText()));
    } catch (e) {
      toast.error('Could not read the clipboard. Paste into the box instead.');
    }
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!ROOM_ID_PATTERN.test(roomId)) {
      toast.error('Room codes use only letters, numbers, - and _');
      return;
    }
    onSaveUsername();
    navigate(`/room/${roomId}`);
  };

  return (
    <form onSubmit={handleJoin} className="row field">
      <input
        className="input"
        placeholder="Invite link or room code"
        aria-label="Invite link or room code"
        value={roomId}
        onChange={(e) => setRoomId(extractRoomId(e.target.value))}
        required
      />
      <button type="button" className="btn" onClick={handlePaste}>Paste</button>
      <button type="submit" className="btn primary">Join</button>
    </form>
  );
};

export default JoinRoom;
