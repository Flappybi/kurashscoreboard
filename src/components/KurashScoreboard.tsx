import { FC, useEffect, useState } from 'react';
import { useKurashMatch } from '@/hooks/useKurashMatch';
import { useScoreboardSync } from '@/hooks/useScoreboardSync';
import { Timer } from './Timer';
import { CompetitorPanel } from './CompetitorPanel';
import { MatchInfo } from './MatchInfo';
import { ControlPanel } from './ControlPanel';
import { WinnerSplash } from './WinnerSplash';
import { Wifi, WifiOff } from 'lucide-react';
import type { ScoreType, PenaltyType } from '@/types/kurash';

export const KurashScoreboard: FC = () => {
  const match = useKurashMatch(240);
  const { state } = match;
  const [selectedTatami, setSelectedTatami] = useState(() => {
    const query = Number(new URLSearchParams(window.location.search).get('tatami'));
    const saved = Number(localStorage.getItem('kurash_scoreboard_tatami'));
    return Number.isSafeInteger(query) && query > 0 ? query : Number.isSafeInteger(saved) && saved > 0 ? saved : 1;
  });
  const sync = useScoreboardSync(state, match.loadSession, match.resetMatch, selectedTatami);
  const [splash, setSplash] = useState<{ winner: 'blue' | 'green'; winnerName: string; winReason: string | null } | null>(null);
  useEffect(() => {
    if (state.winner) setSplash({ winner: state.winner, winnerName: state[state.winner].name, winReason: state.winReason });
    else setSplash(null);
  }, [state]);
  const waiting = !sync.manualMode && !sync.session;
  const disabled = waiting || (!!sync.session && state.sessionId !== sync.session.sessionId) || !!state.winner || sync.session?.status === 'finished';
  const panel = (side: 'green' | 'blue') => <CompetitorPanel
    key={(sync.session?.sessionId ?? 'manual') + side}
    competitor={state[side]} color={side} isWinner={state.winner === side} winReason={state.winReason ?? undefined}
    onSetName={sync.manualMode ? name => match.setCompetitorName(side, name) : undefined}
    onSetClub={sync.manualMode ? club => match.setCompetitorClub(side, club) : undefined}
    onAddScore={type => match.addScore(side, type as ScoreType)}
    onRemoveScore={type => match.removeScore(side, type as ScoreType)}
    onAddPenalty={type => match.addPenalty(side, type as PenaltyType)}
    onRemovePenalty={type => match.removePenalty(side, type as PenaltyType)} disabled={disabled} />;
  return <div className="min-h-screen bg-background flex flex-col">
    <div className="px-4 py-3 bg-gray-900 text-white flex flex-wrap justify-center items-center gap-3 text-sm">
      {sync.connected ? <Wifi size={18} /> : <WifiOff size={18} />}
      <span>{sync.connected ? 'Firebase terhubung' : 'Firebase belum terhubung'}</span>
      {!sync.manualMode && <label className="flex items-center gap-2">Scoreboard untuk matras
        <select aria-label="Matras scoreboard" value={selectedTatami} onChange={event => {
          const next = Number(event.target.value);
          if (sync.session && !window.confirm(`Pindah dari Tatami ${selectedTatami} ke Tatami ${next}? Pertandingan di Tatami ${selectedTatami} tetap berjalan; scoreboard ini akan menampilkan matras baru.`)) {
            event.currentTarget.value = String(selectedTatami);
            return;
          }
          setSelectedTatami(next); localStorage.setItem('kurash_scoreboard_tatami', String(next));
        }} className="text-gray-900 rounded px-2 py-1">
          {Array.from({ length: 10 }, (_, i) => i + 1).map(tatami => <option key={tatami} value={tatami}>Tatami {tatami}</option>)}
        </select>
      </label>}
      <span>{sync.manualMode ? 'Mode manual' : sync.session ? 'Tatami ' + sync.session.tatami + ' · Pertandingan #' + sync.session.matchNumber : 'Menunggu Tatami ' + selectedTatami}</span>
      <button onClick={() => sync.setManualMode(!sync.manualMode)} disabled={!!sync.session && sync.session.status !== 'finished'} className="border rounded px-3 py-1 disabled:opacity-40">
        {sync.manualMode ? 'Hubungkan ke management' : 'Mode manual'}
      </button>
    </div>
    <p role="status" className="px-4 py-2 text-center text-blue-200 bg-blue-950">{sync.notice}</p>
    {sync.error && <div role="alert" className="p-3 bg-red-950 text-red-100 text-center">
      {sync.error} <button className="ml-3 underline" onClick={() => { void sync.retry(); }}>Coba kirim lagi</button>
    </div>}
    {splash && <WinnerSplash {...splash} onClose={() => setSplash(null)}
      canCorrect
      onCorrect={!sync.resultLocked ? match.correctResult : undefined}
      onConfirm={!sync.resultLocked ? match.confirmResult : undefined} />}
    {waiting ? <div className="flex-1 flex flex-col items-center justify-center gap-4 p-12 text-center">
      <h1 className="text-3xl font-bold">Menunggu pertandingan</h1>
      <p>Pilih “Siapkan di scoreboard” pada management app untuk mengirim pertandingan pertama.</p>
      <p>Laga berikutnya akan disiapkan otomatis setelah hasil tersimpan di bagan.</p>
    </div> : <>
      <div className="py-4 md:py-6 bg-card/50 border-b border-border">
        <MatchInfo round={state.round} weightCategory={state.weightCategory} onSetRound={sync.manualMode ? match.setRound : undefined} onSetWeight={sync.manualMode ? match.setWeightCategory : undefined} />
      </div>
      {panel('green')}
      <div className="flex-1 flex items-center justify-center py-6 md:py-10 bg-gradient-to-b from-card/30 to-background">
        <Timer timeRemaining={state.timeRemaining} isRunning={state.isRunning} jazuActive={state.jazuActive} matchDuration={state.matchDuration}
          onToggleTimer={match.toggleTimer} onSetDuration={match.setMatchDuration} durationLocked={!sync.manualMode}
          disabled={disabled || (state.jazuActive && !state.scoreOccurred)} />
      </div>
      {panel('blue')}
      <div className="p-4 md:p-6 bg-card/30 border-t border-border">
        {!state.winner && state.timeRemaining === 0 && <button onClick={match.reviewResult} disabled={disabled} className="mb-4 px-6 py-3 bg-blue-600 text-white rounded-lg disabled:opacity-40">Periksa hasil setelah koreksi</button>}
        <ControlPanel state={state} onReset={() => { match.resetMatch(); setSplash(null); }} contestOrderMatch={sync.manualMode ? undefined : sync.session} />
      </div>
    </>}
    <div className="px-4 py-2 bg-gray-900 text-center text-xs text-gray-400">
      {sync.manualMode ? 'Mode manual · hasil tidak dikirim ke turnamen' : 'Sahkan hasil untuk memperbarui bagan · timer dimulai operator'}
    </div>
  </div>;
};

