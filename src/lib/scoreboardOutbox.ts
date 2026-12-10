import { isScoreboardResult, sameScoreboardResult } from './scoreboardProtocol';
import type { ScoreboardResult } from './scoreboardProtocol';
const KEY = 'kurash_scoreboard_outbox_v1';
type Entry = { result: ScoreboardResult; sent: boolean };
export class ResultOutbox {
  private entries: Record<string, Entry>;
  private flushing: Promise<void> | null = null;
  constructor(private storage: Pick<Storage, 'getItem' | 'setItem'>) {
    const raw = storage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Object.entries(parsed).every(([key, value]) => {
      const entry = value as Entry; return entry && isScoreboardResult(entry.result) && key === entry.result.sessionId && typeof entry.sent === 'boolean';
    })) throw new Error('Data hasil tertunda rusak. Pulihkan penyimpanan scoreboard sebelum melanjutkan.');
    this.entries = parsed;
  }
  get(id: string) { return this.entries[id]?.result; }
  private save(next: Record<string, Entry>) { this.storage.setItem(KEY, JSON.stringify(next)); this.entries = next; }
  enqueue(result: ScoreboardResult) {
    if (!isScoreboardResult(result)) throw new Error('Hasil scoreboard tidak valid.');
    const existing = this.entries[result.sessionId];
    if (existing) {
      if (!sameScoreboardResult(existing.result, result)) throw new Error('Sesi ini sudah memiliki hasil berbeda.');
      return;
    }
    this.save({ ...this.entries, [result.sessionId]: { result, sent: false } });
  }
  flush(send: (result: ScoreboardResult) => Promise<boolean | void>): Promise<void> {
    if (this.flushing) return this.flushing;
    this.flushing = (async () => {
      for (const [id, entry] of Object.entries(this.entries)) {
        if (entry.sent) continue;
        if (await send(entry.result) === false) continue;
        this.save({ ...this.entries, [id]: { ...entry, sent: true } });
      }
    })().finally(() => { this.flushing = null; });
    return this.flushing;
  }
}
