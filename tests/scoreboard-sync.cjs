const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { transformSync } = require('esbuild');
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (m, file) => m._compile(transformSync(fs.readFileSync(file, 'utf8'), { loader: ext === '.tsx' ? 'tsx' : 'ts', jsx: 'automatic', format: 'cjs' }).code, file);
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function(id, ...args) { return originalResolve.call(this, id.startsWith('@/') ? path.resolve(__dirname, '../src', id.slice(2)) : id, ...args); };
const React = require('react');
const { act, create } = require('react-test-renderer');
const { useKurashMatch } = require('../src/hooks/useKurashMatch.ts');
const protocol = require('../src/lib/scoreboardProtocol.ts');
const session = id => ({ protocolVersion: 1, eventId: 'event', matchId: 'match-' + id, sessionId: id, tatami: 1, category: 'Senior', round: 'Final', matchNumber: 1, matchDuration: 180, blue: { id: 'b', name: 'Blue One', club: 'B', country: 'ID', score: 0 }, green: { id: 'g', name: 'Green One', club: 'G', country: 'ID', score: 0 }, status: 'ready', updatedAt: 1 });
function mountMatch() { let api; let renderer; function Probe() { api = useKurashMatch(); return null; } act(() => { renderer = create(React.createElement(Probe)); }); return { get api() { return api; }, unmount() { act(() => renderer.unmount()); } }; }

test('sync hook keeps the same session timer and publishes only the matching session winner', async () => {
  const hookFile = path.resolve(__dirname, '../src/hooks/useScoreboardSync.ts');
  if (!fs.existsSync(hookFile)) { assert.equal(false, true, 'sync hook is missing'); return; }
  const listeners = new Map(); const remote = new Map([['liveMatch', session('one')], ['.info/connected', true]]);
  const local = new Map(); global.localStorage = { getItem: k => local.get(k) ?? null, setItem: (k,v) => local.set(k,v) };
  function notify(key) { for (const cb of listeners.get(key) || []) cb({ val: () => structuredClone(remote.get(key) ?? null) }); }
  const originalLoad = Module._load;
  Module._load = function(id) {
    if (id === '@/firebase') return { db: {} };
    if (id === 'firebase/database') return {
      ref: (_, key) => key,
      onValue: (key, cb) => { const set = listeners.get(key) ?? new Set(); set.add(cb); listeners.set(key, set); cb({ val: () => structuredClone(remote.get(key) ?? null) }); return () => set.delete(cb); },
      get: async key => ({ val: () => structuredClone(remote.get(key) ?? null) }),
      runTransaction: async (key, update) => { const next = update(structuredClone(remote.get(key) ?? null)); if (next === undefined) return { committed: false, snapshot: { val: () => remote.get(key) ?? null } }; remote.set(key, next); notify(key); return { committed: true, snapshot: { val: () => next } }; },
    };
    return originalLoad.apply(this, arguments);
  };
  let useSync; try { ({ useScoreboardSync: useSync } = require(hookFile)); } finally { Module._load = originalLoad; }
  let api, sync, renderer;
  function Probe() { api = useKurashMatch(); sync = useSync(api.state, api.loadSession, api.resetMatch); return null; }
  await act(async () => { renderer = create(React.createElement(Probe)); });
  assert.equal(api.state.sessionId, 'one'); assert.equal(sync.session.sessionId, 'one');
  await act(async () => { api.addScore('blue', 'chala'); });
  const before = api.state.timeRemaining;
  await act(async () => { remote.set('liveMatch', { ...remote.get('liveMatch'), updatedAt: 2 }); notify('liveMatch'); });
  assert.equal(api.state.blue.chala, 1); assert.equal(api.state.timeRemaining, before);
  await act(async () => { api.addScore('blue', 'khalol'); });
  assert.equal(remote.has('matchResults/one'), false, 'candidate result must not be sent');
  await act(async () => { await sync.retry(); });
  assert.equal(remote.has('matchResults/one'), false, 'retry must not confirm a result');
  await act(async () => { api.correctResult(); });
  assert.equal(api.state.blue.khalol, 0);
  assert.equal(api.state.blue.chala, 1);
  await act(async () => { api.addScore('blue', 'khalol'); });
  await act(async () => { api.confirmResult(); });
  const sent = remote.get('matchResults/one');
  assert.equal(sent.winner, 'blue'); assert.equal(sent.matchId, 'match-one'); assert.equal(sent.details.blue.khalol, 1);
  await act(async () => { remote.set('liveMatch', session('two')); notify('liveMatch'); });
  assert.equal(api.state.sessionId, 'two'); assert.equal(api.state.winner, null); assert.equal(api.state.isRunning, false);
  assert.equal(remote.has('matchResults/two'), false);
  act(() => renderer.unmount());
});

test('loading a new session resets all scoring state and leaves timer stopped', () => {
  const app = mountMatch();
  assert.equal(typeof app.api.loadSession, 'function');
  act(() => app.api.loadSession(session('one')));
  assert.equal(app.api.state.blue.name, 'Blue One'); assert.equal(app.api.state.timeRemaining, 180);
  act(() => app.api.addScore('blue', 'khalol'));
  assert.equal(app.api.state.winner, 'blue');
  act(() => app.api.loadSession({ ...session('two'), green: { ...session('two').green, name: 'Next Green' } }));
  assert.equal(app.api.state.sessionId, 'two'); assert.equal(app.api.state.winner, null);
  assert.equal(app.api.state.blue.khalol, 0); assert.equal(app.api.state.scoreHistory.length, 0);
  assert.equal(app.api.state.isRunning, false); assert.equal(app.api.state.green.name, 'Next Green');
  app.unmount();
});
test('restoring a matching session preserves scores but pauses timer', () => {
  const app = mountMatch(); assert.equal(typeof app.api.loadSession, 'function');
  act(() => app.api.loadSession(session('one')));
  act(() => { app.api.addScore('blue', 'chala'); app.api.toggleTimer(); });
  const saved = { ...app.api.state, timeRemaining: 123 };
  act(() => app.api.loadSession(session('one'), saved));
  assert.equal(app.api.state.blue.chala, 1); assert.equal(app.api.state.timeRemaining, 123); assert.equal(app.api.state.isRunning, false);
  act(() => app.api.loadSession(session('two'), saved));
  assert.equal(app.api.state.blue.chala, 0); assert.equal(app.api.state.timeRemaining, 180);
  app.unmount();
});
test('outbox persists final results and retries without changing the winner', async () => {
  const file = path.resolve(__dirname, '../src/lib/scoreboardOutbox.ts');
  const out = fs.existsSync(file) ? require(file) : {};
  assert.equal(typeof out.ResultOutbox, 'function');
  const data = new Map(); const storage = { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v) };
  const result = { protocolVersion: 1, eventId: 'event', matchId: 'match-one', sessionId: 'one', blueId: 'b', greenId: 'g', winner: 'blue', scores: { blue: 1, green: 0.5 }, details: { blue: protocol.emptyDetails(), green: protocol.emptyDetails() }, winReason: 'POINTS', winDuration: 1000, endTime: '2026-10-09T00:00:01.000Z' };
  let sends = 0; let fail = true;
  let box = new out.ResultOutbox(storage); box.enqueue(result);
  await assert.rejects(box.flush(async r => { assert.equal(r.winner, 'blue'); if (fail) throw Error('offline'); sends++; }));
  box = new out.ResultOutbox(storage); fail = false; await box.flush(async r => { sends++; assert.equal(r.sessionId, 'one'); });
  await box.flush(async () => sends++); assert.equal(sends, 1);
  box.enqueue(result); box.enqueue(Object.fromEntries(Object.entries(result).reverse())); assert.throws(() => box.enqueue({ ...result, winner: 'green' }));
});

for (const kind of ['khalol', 'yonbosh', 'girom', 'dakki', 'tanbek']) test('correction restores both athletes before winning ' + kind, () => {
  const app = mountMatch();
  act(() => app.api.loadSession(session('review')));
  act(() => app.api.addScore('blue', 'chala'));
  if (kind === 'yonbosh' || kind === 'dakki' || kind === 'tanbek') act(() => app.api.addScore('blue', 'yonbosh'));
  if (kind === 'tanbek') act(() => app.api.addPenalty('green', 'tanbek'));
  const before = structuredClone(app.api.state);
  act(() => kind === 'khalol' || kind === 'yonbosh' ? app.api.addScore('blue', kind) : app.api.addPenalty('green', kind));
  assert.equal(app.api.state.winner, 'blue');
  assert.equal(app.api.state.resultConfirmed, false);
  const saved = JSON.parse(JSON.stringify(app.api.state));
  act(() => app.api.loadSession(session('review'), saved));
  act(() => app.api.correctResult());
  assert.equal(app.api.state.winner, null);
  assert.equal(app.api.state.isRunning, false);
  assert.equal(app.api.state.timeRemaining, before.timeRemaining);
  assert.deepEqual(app.api.state.blue, before.blue);
  assert.deepEqual(app.api.state.green, before.green);
  assert.deepEqual(app.api.state.scoreHistory, before.scoreHistory);
  app.unmount();
});
test('confirmed result cannot be corrected or confirmed twice', () => {
 const app = mountMatch();
 act(() => app.api.addScore('blue', 'khalol'));
 act(() => app.api.confirmResult());
 const confirmed = app.api.state;
 assert.equal(confirmed.resultConfirmed, true);
 act(() => { app.api.correctResult(); app.api.confirmResult(); });
 assert.deepEqual(app.api.state, confirmed);
 app.unmount();
});

test('time-expiry result can be reviewed after score correction without adding time', () => {
 const interval = global.setInterval, clear = global.clearInterval;
 let tick, app;
 global.setInterval = callback => { tick = callback; return 1; };
 global.clearInterval = () => {};
 try {
  app = mountMatch();
  act(() => app.api.loadSession({ ...session('expired'), matchDuration: 2 }));
  act(() => { app.api.addScore('blue', 'yonbosh'); app.api.addScore('green', 'chala'); app.api.toggleTimer(); });
  act(() => tick()); act(() => tick());
  assert.equal(app.api.state.winner, 'blue');
  assert.equal(app.api.state.resultConfirmed, false);
  act(() => app.api.correctResult());
  assert.equal(app.api.state.timeRemaining, 0);
  assert.equal(app.api.state.isRunning, false);
  act(() => app.api.toggleTimer());
  assert.equal(app.api.state.isRunning, false, 'expired timer cannot restart');
  act(() => app.api.removeScore('blue', 'yonbosh'));
  act(() => app.api.reviewResult());
  assert.equal(app.api.state.winner, 'green');
  assert.equal(app.api.state.timeRemaining, 0);
  act(() => app.api.confirmResult());
  assert.equal(app.api.state.resultConfirmed, true);
 } finally { app?.unmount(); global.setInterval = interval; global.clearInterval = clear; }
});

test('removing a score removes its history before reviewing an expired result', () => {
 const app = mountMatch();
 act(() => app.api.loadSession(session('history')));
 act(() => app.api.addScore('blue', 'chala'));
 const saved = { ...app.api.state, timeRemaining: 0 };
 act(() => app.api.loadSession(session('history'), saved));
 act(() => app.api.reviewResult());
 act(() => app.api.correctResult());
 act(() => app.api.removeScore('blue', 'chala'));
 act(() => app.api.reviewResult());
 assert.equal(app.api.state.winner, null, 'a removed scorer must not win a zero-score tie');
 assert.equal(app.api.state.scoreHistory.length, 0);
 app.unmount();
});
