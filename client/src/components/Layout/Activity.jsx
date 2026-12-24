import React, { forwardRef, useEffect, useRef } from 'react';
import { useRoom } from '../../hooks/useRoom';
import { useSocket } from '../../hooks/useSocket';
import { SAMPLES, TICK_MS, toPoints, trackActivity } from '../../utils/activity';

const MAX_LINES = 6; // shortcut: only six people get a line, let the strip scroll if big rooms become common
const FLAT = toPoints(Array(SAMPLES + 1).fill(0));
const SLIDE = [{ transform: 'none' }, { transform: `translateX(-${100 / (SAMPLES - 1)}%)` }];

export const ActivityLine = forwardRef(({ name, color, points = FLAT }, ref) => (
  <li>
    <span className="name"><i className="swatch" style={{ background: color }} /><span className="truncate">{name}</span></span>
    <svg ref={ref} viewBox={`0 0 ${SAMPLES - 1} 64`} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} vectorEffect="non-scaling-stroke" />
    </svg>
  </li>
));

/** One line per person for the last minute. It rises while they type and breaks up while the connection is down. */
const Activity = ({ onOpenPeople }) => {
  const { users, currentUser, awareness, syncStatus } = useRoom();
  const { isConnected } = useSocket();
  const svgs = useRef(new Map());
  // You come first, so your own typing always shows even in a big room
  const isMe = (u) => u.id === currentUser?.id;
  const shown = [...users].sort((a, b) => isMe(b) - isMe(a)).slice(0, MAX_LINES);

  // Drawn straight into the SVG, so typing never re-renders the app
  useEffect(() => {
    if (!awareness) return undefined;
    const activity = trackActivity(awareness);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let ticks = 0;
    const timer = setInterval(() => {
      activity.tick();
      ticks += 1;
      if (reducedMotion.matches && ticks % 8) return;
      activity.lines.forEach((levels, id) => {
        const svg = svgs.current.get(id);
        if (!svg) return;
        svg.firstChild.setAttribute('points', toPoints(levels));
        if (!reducedMotion.matches) svg.animate(SLIDE, { duration: TICK_MS, fill: 'forwards' });
      });
    }, TICK_MS);
    return () => {
      clearInterval(timer);
      activity.stop();
    };
  }, [awareness]);

  return (
    <section
      className={`activity ${isConnected && syncStatus === 'connected' ? '' : 'broken'}`}
      style={{ '--n': shown.length }}
      aria-label="People in this room"
    >
      <ul>
        {shown.map((u) => (
          <ActivityLine
            key={u.id}
            ref={(el) => (el ? svgs.current.set(u.id, el) : svgs.current.delete(u.id))}
            name={isMe(u) ? 'You' : u.username}
            color={u.color}
          />
        ))}
      </ul>
      {users.length > MAX_LINES && <button className="link-btn" onClick={onOpenPeople}>{users.length - MAX_LINES} more</button>}
    </section>
  );
};

export default Activity;
