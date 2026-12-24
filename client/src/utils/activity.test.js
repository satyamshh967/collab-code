import { trackActivity, toPoints, SAMPLES } from './activity';

const fakeAwareness = () => {
  const states = new Map();
  let listener;
  return {
    getStates: () => states,
    on: (_, fn) => { listener = fn; },
    off: () => { listener = null; },
    set(client, id, edits) {
      const known = states.has(client);
      states.set(client, { user: { id }, selection: { edits } });
      listener({ added: known ? [] : [client], updated: known ? [client] : [], removed: [] });
    }
  };
};

test('a line rises for the person who typed and returns to flat', () => {
  const awareness = fakeAwareness();
  const activity = trackActivity(awareness);
  awareness.set(1, 'asha', 0);
  awareness.set(2, 'ben', 500); // typed before we joined: not new activity
  awareness.set(1, 'asha', 3);
  awareness.set(2, 'ben', 500); // only moved the cursor
  activity.tick();
  expect([...activity.lines.keys()]).toEqual(['asha']);
  expect(activity.lines.get('asha')).toHaveLength(SAMPLES + 1);
  expect(activity.lines.get('asha')[SAMPLES]).toBe(3);

  for (let i = 0; i < SAMPLES + 20; i++) activity.tick();
  expect(activity.lines.size).toBe(0);
});

test('one peer cannot push a line out of its row', () => {
  const awareness = fakeAwareness();
  const activity = trackActivity(awareness);
  awareness.set(1, 'asha', 0);
  for (let i = 1; i < 50; i++) {
    awareness.set(1, 'asha', i * 1e6);
    activity.tick();
  }
  const heights = toPoints(activity.lines.get('asha')).split(' ').map((p) => Number(p.split(',')[1]));
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(4);
});
