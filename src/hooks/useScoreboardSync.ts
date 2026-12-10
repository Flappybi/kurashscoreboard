import { useCallback, useEffect, useRef, useState } from 'react';
import { get, onValue, ref, runTransaction } from 'firebase/database';
import { db } from '@/firebase';
import type { MatchState } from '@/types/kurash';
import { isLiveMatchSession, isScoreboardResult, resultMatchesSession, sameScoreboardResult } from '@/lib/scoreboardProtocol';
import type { LiveMatchSession, ScoreboardResult, ScoreDetails } from '@/lib/scoreboardProtocol';
import { ResultOutbox } from '@/lib/scoreboardOutbox';

const details = (c: ScoreDetails): ScoreDetails => ({ khalol: c.khalol, yonbosh: c.yonbosh, chala: c.chala, tanbek: c.tanbek, dakki: c.dakki, girom: c.girom });
const total = (c: ScoreDetails, opponent: ScoreDetails) => c.yonbosh + c.chala * 0.5 + opponent.dakki + opponent.tanbek * 0.5;
export function useScoreboardSync(state: MatchState, loadSession: (s: LiveMatchSession, snapshot?: MatchState) => void, resetMatch: () => void, selectedTatami: number) {
  const [session, setSession] = useState<LiveMatchSession | null>(null);
  const [connected, setConnected] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('Menunggu pertandingan dari management.');
  const loadedId = useRef<string | null>(null);
  const current = useRef({ state, loadSession, resetMatch, session, connected, manualMode });
  current.current = { state, loadSession, resetMatch, session, connected, manualMode };
  const [box] = useState(() => {
    try { return { value: new ResultOutbox(localStorage), error: '' }; }
    catch (e) { return { value: null, error: e instanceof Error ? e.message : 'Penyimpanan scoreboard tidak tersedia.' }; }
  });
  const report = useCallback((e: unknown) => setError(e instanceof Error ? e.message : 'Sinkronisasi scoreboard gagal.'), []);
  const flush = useCallback(async () => {
    if (!box.value || !current.current.connected) return;
    await box.value.flush(async result => {
      const stored = (await get(ref(db, 'matchResults/' + result.sessionId))).val();
      if (stored) {
        if (!isScoreboardResult(stored) || !sameScoreboardResult(stored, result)) throw new Error('Sesi ini sudah memiliki hasil berbeda di Firebase.');
        return true;
      }
      const activeEvents = (await get(ref(db, `liveMatches/${result.eventId}`))).val();
      const active = activeEvents && Object.values(activeEvents as Record<string, unknown>).find(value => isLiveMatchSession(value) && value.sessionId === result.sessionId);
      if (!isLiveMatchSession(active) || !resultMatchesSession(result, active)) return false;
      const saved = await runTransaction(ref(db, 'matchResults/' + result.sessionId), old => {
        if (old == null) return result;
        if (isScoreboardResult(old) && sameScoreboardResult(old, result)) return old;
        return undefined;
      }, { applyLocally: false });
      if (!saved.committed) throw new Error('Hasil sesi berbeda sudah tercatat. Periksa management.');
      setNotice('Hasil tersimpan di Firebase. Menunggu pembaruan bagan dan laga berikutnya.');
      setError('');
      return true;
    });
  }, [box]);
  const capture = useCallback(() => {
    const { state: s, session: match, manualMode: manual } = current.current;
    if (!box.value) throw new Error(box.error);
    if (!match || manual || !s.winner || s.resultConfirmed !== true || s.sessionId !== match.sessionId || loadedId.current !== match.sessionId) return;
    if (box.value.get(match.sessionId)) return;
    const result: ScoreboardResult = {
      protocolVersion: 1, eventId: match.eventId, matchId: match.matchId, sessionId: match.sessionId,
      blueId: match.blue.id, greenId: match.green.id, winner: s.winner,
      scores: { blue: total(s.blue, s.green), green: total(s.green, s.blue) },
      details: { blue: details(s.blue), green: details(s.green) }, winReason: s.winReason ?? '',
      winDuration: Math.max(0, Math.round((s.matchDuration - s.timeRemaining) * 1000)), endTime: new Date().toISOString(),
    };
    box.value.enqueue(result);
    setNotice('Hasil tersimpan di perangkat. Mengirim ke management…');
  }, [box]);
  const retry = useCallback(async () => {
    try { capture(); await flush(); } catch (e) { report(e); }
  }, [capture, flush, report]);
  useEffect(() => onValue(ref(db, '.info/connected'), s => setConnected(s.val() === true), report), [report]);
  useEffect(() => {
    loadedId.current = null;
    if (manualMode) { current.current.resetMatch(); setSession(null); return; }
    return onValue(ref(db, 'liveMatches'), snapshot => {
      const events = snapshot.val() ?? {};
      const value = Object.values(events as Record<string, Record<string, unknown>>)
        .map(event => event?.[String(selectedTatami)])
        .find(session => isLiveMatchSession(session));
      if (!isLiveMatchSession(value)) {
        if (loadedId.current) current.current.resetMatch();
        loadedId.current = null; setSession(null);
        setNotice(value == null ? 'Menunggu pertandingan dari management.' : 'Format laga lama belum cocok. Siapkan sesi baru dari management.');
        return;
      }
      setSession(value);
      if (loadedId.current === value.sessionId) return;
      loadedId.current = value.sessionId;
      let saved: MatchState | undefined;
      try {
        const raw = localStorage.getItem(`kurash_scoreboard_snapshot_v1_${selectedTatami}`);
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed?.sessionId === value.sessionId) saved = parsed.state;
      } catch (e) { report(e); }
      current.current.loadSession(value, saved);
      setNotice('Pertandingan siap. Operator dapat memulai timer.'); setError('');
    }, report);
  }, [manualMode, report, selectedTatami]);
  useEffect(() => {
    if (!connected) return;
    void retry();
    const timer = setInterval(() => { void retry(); }, 5000);
    return () => clearInterval(timer);
  }, [connected, retry]);
  const writing = useRef(false);
  const dirty = useRef(false);
  const publishScore = useCallback(async () => {
    dirty.current = true;
    if (writing.current) return;
    writing.current = true;
    try {
      while (dirty.current) {
        dirty.current = false;
        const { state: s, session: match, connected: online, manualMode: manual } = current.current;
        if (!online || manual || !match || s.sessionId !== match.sessionId || loadedId.current !== match.sessionId || s.winner) continue;
        await runTransaction(ref(db, `liveMatches/${match.eventId}/${match.tatami}`), old => {
          if (!isLiveMatchSession(old) || old.sessionId !== match.sessionId || old.status === 'finished') return undefined;
          const startedAt = old.startedAt ?? (s.isRunning ? new Date().toISOString() : undefined);
          return { ...old, blue: { ...old.blue, score: total(s.blue, s.green) }, green: { ...old.green, score: total(s.green, s.blue) },
            ...(startedAt ? { startedAt, status: 'live' } : {}), updatedAt: Date.now() };
        }, { applyLocally: false });
      }
    } catch (e) { report(e); }
    finally { writing.current = false; }
  }, [report]);
  const sessionId = session?.sessionId;
  useEffect(() => {
    const match = current.current.session;
    if (!match || manualMode || state.sessionId !== match.sessionId || loadedId.current !== match.sessionId) return;
    try {
      localStorage.setItem(`kurash_scoreboard_snapshot_v1_${match.tatami}`, JSON.stringify({ sessionId: match.sessionId, state }));
      capture();
    } catch (e) { report(e); return; }
    void flush().catch(report);
    void publishScore();
  }, [state, sessionId, connected, manualMode, capture, flush, publishScore, report]);
  const resultLocked = state.resultConfirmed === true || session?.status === 'finished' || Boolean(state.sessionId && box.value?.get(state.sessionId));
  return { session, connected, manualMode, setManualMode, error: box.error || error, notice, retry, resultLocked };
}

