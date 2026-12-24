import React, { useEffect, useMemo, useState } from 'react';
import { useRoom } from '../../hooks/useRoom';

const formatDuration = (ms) => {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60).toString().padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
};

const InterviewBanner = () => {
  const { interview, currentUser, endInterview, extendInterview } = useRoom();
  const [now, setNow] = useState(Date.now());

  // Server time minus local time when this snapshot arrived, so every
  // participant's countdown agrees even if their clocks differ.
  const skew = useMemo(() => (interview?.serverNow ? interview.serverNow - Date.now() : 0), [interview]);

  const ended = Boolean(interview?.endedAt);
  useEffect(() => {
    if (!interview || ended) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [interview, ended]);

  if (!interview) return null;

  const serverNow = ended ? interview.endedAt : now + skew;
  const elapsed = interview.startedAt ? serverNow - interview.startedAt : 0;
  const remaining = interview.durationMs - elapsed;
  const overtime = remaining < 0;
  const urgent = !ended && remaining < 5 * 60 * 1000;
  const isHost = Boolean(currentUser?.isOwner);

  return (
    <div role="timer" aria-live="off" className={`interview ${urgent ? 'bad' : ''}`}>
      <span>{ended ? 'Interview ended' : 'Interview'}</span>

      <time>
        {ended
          ? `Total time ${formatDuration(elapsed)}`
          : overtime
            ? `Over time by ${formatDuration(-remaining)}`
            : `${formatDuration(remaining)} left`}
      </time>

      {isHost && !ended ? (
        <span className="group">
          <button className="btn small" onClick={extendInterview} title="Add 10 minutes for everyone">Add 10 min</button>
          <button className="btn small" onClick={() => window.confirm('End the interview for everyone?') && endInterview()}>End</button>
        </span>
      ) : (
        <span className="muted hide-mobile">{isHost ? '' : 'The host controls the clock'}</span>
      )}
    </div>
  );
};

export default InterviewBanner;
