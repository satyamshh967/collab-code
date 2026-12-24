import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Dices, RefreshCw, X } from 'lucide-react';
import Brand from '../components/Layout/Brand';
import CreateRoom from '../components/Room/CreateRoom';
import JoinRoom from '../components/Room/JoinRoom';
import { api } from '../services/api';
import { LANGUAGES } from '../utils/constants';
import { generateUsername } from '../utils/helpers';
import { getRecentRooms, forgetRoom, getUsername, setUsername as saveUsername } from '../utils/storage';

const timeAgo = (ts) => {
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
};

const languageName = (id) => LANGUAGES.find((l) => l.id === id)?.name || id;

const EXAMPLE = [
  { name: 'Asha', color: '#3b82f6', code: 'const queue = [start];' },
  { name: 'Ben', color: '#ef4444', code: 'while (queue.length) {' },
  { name: 'Chen', color: '#10b981', code: '  visit(queue.shift());' }
];

const RoomRow = ({ room, details, children }) => (
  <li>
    <Link to={`/room/${room.id}`}>
      <strong className="truncate">{room.name || `Room ${room.id}`}</strong>
      <span>{details.filter(Boolean).join(', ')}</span>
    </Link>
    {children}
  </li>
);

const HomePage = () => {
  const [username, setUsername] = useState(() => getUsername() || generateUsername());
  const [activeRooms, setActiveRooms] = useState([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);
  const [roomsError, setRoomsError] = useState(false);
  const [recentRooms, setRecentRooms] = useState(getRecentRooms);

  const fetchRooms = useCallback(async () => {
    setIsLoadingRooms(true);
    try {
      const rooms = await api.getRooms();
      // Busiest rooms first; empty rooms are shown as idle at the bottom
      setActiveRooms((rooms || []).slice().sort((a, b) => (b.usersCount || 0) - (a.usersCount || 0)));
      setRoomsError(false);
    } catch (e) {
      setRoomsError(true);
    } finally {
      setIsLoadingRooms(false);
    }
  }, []);

  // Keep the list fresh while the page is visible
  useEffect(() => {
    fetchRooms();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') fetchRooms();
    }, 15000);
    return () => clearInterval(timer);
  }, [fetchRooms]);

  const handleSaveUsername = () => saveUsername(username.trim().slice(0, 32) || generateUsername());

  const handleForgetRoom = (id) => {
    forgetRoom(id);
    setRecentRooms(getRecentRooms());
  };

  const online = (id) => {
    const count = activeRooms.find((r) => r.id === id)?.usersCount;
    return count > 0 && `${count} online`;
  };

  return (
    <div className="home">
      <header className="cover">
        <Brand />
        <h1>Write code together in one file.</h1>
        <p>Make a room and send the link. Everyone types at once, and when someone runs the code, the whole room sees the result.</p>
        <figure className="example">
          <ol className="system">
            {EXAMPLE.map(({ name, color, code }) => (
              <li key={name}>
                <span className="name">{name}<i className="part-line" style={{ background: color }} /></span>
                <code>{code}<i className="caret" style={{ background: color }} /></code>
              </li>
            ))}
          </ol>
          <figcaption>Example: three people, each on their own line of the same file.</figcaption>
        </figure>
      </header>

      <main className="start">
        <label className="field" htmlFor="username"><span>Your name</span></label>
        <div className="row">
          <input id="username" className="input" value={username} maxLength={32} onChange={(e) => setUsername(e.target.value)} />
          <button type="button" className="btn" onClick={() => setUsername(generateUsername())}>
            <Dices size={16} /> Random
          </button>
        </div>

        <section>
          <h2>Start a room</h2>
          <CreateRoom onSaveUsername={handleSaveUsername} />
        </section>

        <section>
          <h2>Join a room</h2>
          <JoinRoom onSaveUsername={handleSaveUsername} />
        </section>

        {recentRooms.length > 0 && (
          <section>
            <h2>Your recent rooms</h2>
            <ul className="room-list">
              {recentRooms.map((room) => (
                <RoomRow key={room.id} room={room} details={[online(room.id), languageName(room.language), timeAgo(room.visitedAt)]}>
                  <button className="icon-btn" onClick={() => handleForgetRoom(room.id)} title="Remove from this list" aria-label={`Remove ${room.name} from recent rooms`}>
                    <X size={16} />
                  </button>
                </RoomRow>
              ))}
            </ul>
          </section>
        )}

        <section>
          <div className="section-head">
            <h2>Open rooms</h2>
            <button className="icon-btn" onClick={fetchRooms} title="Refresh the list" aria-label="Refresh open rooms">
              <RefreshCw size={16} className={isLoadingRooms ? 'spin' : ''} />
            </button>
          </div>
          {roomsError ? (
            <p className="bad" role="alert">Can't reach the server. Trying again every 15 seconds.</p>
          ) : activeRooms.length === 0 ? (
            <p className="muted">No rooms are open. Create one above and it shows up here.</p>
          ) : (
            <ul className="room-list">
              {activeRooms.map((room) => (
                <RoomRow key={room.id} room={room} details={[online(room.id) || 'empty', languageName(room.language), room.isInterviewRoom && 'interview']} />
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
};

export default HomePage;
