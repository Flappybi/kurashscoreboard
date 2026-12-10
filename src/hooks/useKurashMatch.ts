import { useState, useCallback, useEffect, useRef } from 'react';
import { MatchState, Competitor, INITIAL_COMPETITOR, ScoreType, PenaltyType, ScoreEvent } from '@/types/kurash';
import { isScoreDetails } from '@/lib/scoreboardProtocol';
import type { LiveMatchSession } from '@/lib/scoreboardProtocol';

const createInitialState = (duration: number): MatchState => ({
  green: { ...INITIAL_COMPETITOR, name: 'GREEN ATHLETE', club: 'Team Green' },
  blue: { ...INITIAL_COMPETITOR, name: 'BLUE ATHLETE', club: 'Team Blue' },
  timeRemaining: duration,
  matchDuration: duration,
  isRunning: false,
  jazuActive: false,
  jazuTriggered: false,
  scoreOccurred: false,
  winner: null,
  resultConfirmed: false,
  winReason: null,
  round: 'Round 1',
  weightCategory: '-73 kg',
  scoreHistory: [],
});

const removeLastEvent = (history: ScoreEvent[], competitor: 'blue' | 'green', type: ScoreType | PenaltyType) => {
  let index = history.length - 1;
  while (index >= 0 && (history[index].competitor !== competitor || history[index].type !== type)) index--;
  return index < 0 ? history : history.filter((_, i) => i !== index);
};

export const useKurashMatch = (initialDuration: number = 240) => {
  const [state, setState] = useState<MatchState>(() => createInitialState(initialDuration));
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const loadSession = useCallback((session: LiveMatchSession, snapshot?: MatchState) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const fresh = createInitialState(session.matchDuration);
    const valid = snapshot?.sessionId === session.sessionId && isScoreDetails(snapshot.blue) && isScoreDetails(snapshot.green)
      && Number.isFinite(snapshot.timeRemaining) && snapshot.timeRemaining >= 0 && snapshot.timeRemaining <= session.matchDuration
      && Array.isArray(snapshot.scoreHistory) && [null, 'blue', 'green'].includes(snapshot.winner);
    setState({
      ...(valid ? snapshot : fresh), sessionId: session.sessionId, isRunning: false,
      matchDuration: session.matchDuration, round: session.round, weightCategory: session.category,
      blue: { ...(valid ? snapshot.blue : fresh.blue), name: session.blue.name, club: session.blue.club },
      green: { ...(valid ? snapshot.green : fresh.green), name: session.green.name, club: session.green.club },
    });
  }, []);

  const getJazuTime = useCallback((duration: number) => {
    return duration / 2;
  }, []);

  const calculateTotalPoints = useCallback((competitor: Competitor): number => {
    // Khalol = instant win (handled separately)
    // Yonbosh = 1 point each (2 = win)
    // Chala = 0.5 points each
    // Penalties give points to opponent (handled in comparison)
    return competitor.yonbosh + (competitor.chala * 0.5);
  }, []);

  const calculatePenaltyPoints = useCallback((competitor: Competitor): number => {
    // Tanbek = 0.5 (equivalent to Chala for opponent)
    // Dakki = 1 (equivalent to Yonbosh for opponent)
    // Girom = instant loss (handled separately)
    return competitor.dakki + (competitor.tanbek * 0.5);
  }, []);

  const getLastScorer = useCallback((history: ScoreEvent[]): 'green' | 'blue' | null => {
    const scoringEvents = history.filter(e => 
      ['khalol', 'yonbosh', 'chala'].includes(e.type) ||
      ['tanbek', 'dakki', 'girom'].includes(e.type)
    );
    if (scoringEvents.length === 0) return null;
    return scoringEvents[scoringEvents.length - 1].competitor;
  }, []);

  const checkWinner = useCallback((currentState: MatchState): { winner: 'green' | 'blue' | null; reason: string | null } => {
    const { green, blue, scoreHistory } = currentState;

    // Check for Khalol (instant win)
    if (green.khalol > 0) return { winner: 'green', reason: 'KHALOL' };
    if (blue.khalol > 0) return { winner: 'blue', reason: 'KHALOL' };

    // Check for Girom (instant loss for the one who got it)
    if (green.girom > 0) return { winner: 'blue', reason: 'GIROM (Green)' };
    if (blue.girom > 0) return { winner: 'green', reason: 'GIROM (Blue)' };

    // Check for 2 Yonbosh (win)
    if (green.yonbosh >= 2) return { winner: 'green', reason: '2 YONBOSH' };
    if (blue.yonbosh >= 2) return { winner: 'blue', reason: '2 YONBOSH' };

    // Check if opponent has 2 Dakki (equivalent to 2 Yonbosh for us)
    if (blue.dakki >= 2) return { winner: 'green', reason: '2 DAKKI (Blue)' };
    if (green.dakki >= 2) return { winner: 'blue', reason: '2 DAKKI (Green)' };

    // If time is up, compare scores
    if (currentState.timeRemaining <= 0) {
      const greenScore = calculateTotalPoints(green) + calculatePenaltyPoints(blue);
      const blueScore = calculateTotalPoints(blue) + calculatePenaltyPoints(green);

      if (greenScore > blueScore) return { winner: 'green', reason: 'POINTS' };
      if (blueScore > greenScore) return { winner: 'blue', reason: 'POINTS' };

      // If equal, last scorer wins
      const lastScorer = getLastScorer(scoreHistory);
      if (lastScorer) {
        return { winner: lastScorer, reason: 'LAST SCORE' };
      }

      // True tie (shouldn't happen in official matches)
      return { winner: null, reason: null };
    }

    return { winner: null, reason: null };
  }, [calculateTotalPoints, calculatePenaltyPoints, getLastScorer]);

  const addScore = useCallback((competitor: 'green' | 'blue', scoreType: ScoreType) => {
    setState(prev => {
      if (prev.winner) return prev;

      const newState = { ...prev };
      const comp = { ...prev[competitor] };
      
      comp[scoreType]++;
      
      // Auto-upgrade: 2 Yonbosh = Khalol
      if (scoreType === 'yonbosh' && comp.yonbosh >= 2) {
        comp.yonbosh = 0;
        comp.khalol++;
      }
      
      newState[competitor] = comp;
      newState.scoreOccurred = true;
      newState.jazuActive = false;
      newState.scoreHistory = [
        ...prev.scoreHistory,
        { type: scoreType, timestamp: Date.now(), competitor }
      ];

      const winCheck = checkWinner(newState);
      if (winCheck.winner) {
        newState.correctionSnapshot = { ...prev, isRunning: false, correctionSnapshot: undefined, resultConfirmed: false };
        newState.resultConfirmed = false;
        newState.winner = winCheck.winner;
        newState.winReason = winCheck.reason;
        newState.isRunning = false;
      }

      return newState;
    });
  }, [checkWinner]);

  const addPenalty = useCallback((competitor: 'green' | 'blue', penaltyType: PenaltyType) => {
    setState(prev => {
      if (prev.winner) return prev;

      const newState = { ...prev };
      const comp = { ...prev[competitor] };
      const opponent = competitor === 'green' ? 'blue' : 'green';
      const opponentComp = { ...prev[opponent] };
      
      if (penaltyType === 'tanbek') {
        comp.tanbek++;
        opponentComp.chala++; // Opponent gets Chala
        // Auto-upgrade: 2 Tanbek = 1 Dakki
        if (comp.tanbek >= 2) {
          comp.tanbek -= 2;
          comp.dakki++;
          opponentComp.chala = Math.max(0, opponentComp.chala - 2); // Remove 2 Chala from opponent
          opponentComp.yonbosh++; // Opponent gets Yonbosh
          // Auto-upgrade: 2 Yonbosh = Khalol
          if (opponentComp.yonbosh >= 2) {
            opponentComp.yonbosh = 0;
            opponentComp.khalol++;
          }
        }
      } else if (penaltyType === 'dakki') {
        comp.dakki++;
        opponentComp.yonbosh++; // Opponent gets Yonbosh
        // Auto-upgrade: 2 Yonbosh = Khalol
        if (opponentComp.yonbosh >= 2) {
          opponentComp.yonbosh = 0;
          opponentComp.khalol++;
        }
      } else if (penaltyType === 'girom') {
        comp.girom++;
        opponentComp.khalol++; // Opponent gets Khalol
      }

      newState[competitor] = comp;
      newState[opponent] = opponentComp;
      newState.scoreOccurred = true;
      newState.jazuActive = false;
      newState.scoreHistory = [
        ...prev.scoreHistory,
        { type: penaltyType, timestamp: Date.now(), competitor }
      ];

      const winCheck = checkWinner(newState);
      if (winCheck.winner) {
        newState.correctionSnapshot = { ...prev, isRunning: false, correctionSnapshot: undefined, resultConfirmed: false };
        newState.resultConfirmed = false;
        newState.winner = winCheck.winner;
        newState.winReason = winCheck.reason;
        newState.isRunning = false;
      }

      return newState;
    });
  }, [checkWinner]);

  const removeScore = useCallback((competitor: 'green' | 'blue', scoreType: ScoreType) => {
    setState(prev => {
      if (prev.winner) return prev;
      const comp = { ...prev[competitor] };
      if (comp[scoreType] > 0) {
        comp[scoreType]--;
        return { ...prev, [competitor]: comp, scoreHistory: removeLastEvent(prev.scoreHistory, competitor, scoreType) };
      }
      return prev;
    });
  }, []);
  const removePenalty = useCallback((competitor: 'green' | 'blue', penaltyType: PenaltyType) => {
  setState(prev => {
    if (prev.winner) return prev;

    const newState = { ...prev };
    const comp = { ...prev[competitor] };
    const opponent = competitor === 'green' ? 'blue' : 'green';
    const opponentComp = { ...prev[opponent] };

    if (penaltyType === 'tanbek' && comp.tanbek > 0) {
      comp.tanbek--;
      if (opponentComp.chala > 0) opponentComp.chala--;
    }

    if (penaltyType === 'dakki' && comp.dakki > 0) {
      comp.dakki--;
      if (opponentComp.yonbosh > 0) opponentComp.yonbosh--;
    }

    if (penaltyType === 'girom' && comp.girom > 0) {
      comp.girom--;
      if (opponentComp.khalol > 0) opponentComp.khalol--;
    }

    newState[competitor] = comp;
    newState[opponent] = opponentComp;
    if (comp[penaltyType] < prev[competitor][penaltyType]) {
      newState.scoreHistory = removeLastEvent(prev.scoreHistory, competitor, penaltyType);
    }

    return newState;
  });
}, []);


  // const removePenalty = useCallback((competitor: 'green' | 'blue', penaltyType: PenaltyType) => {
  //   setState(prev => {
  //     if (prev.winner) return prev;
  //     const comp = { ...prev[competitor] };
  //     if (comp[penaltyType] > 0) {
  //       comp[penaltyType]--;
  //     }
  //     return { ...prev, [competitor]: comp };
  //   });
  // }, []);

  const toggleTimer = useCallback(() => {
    setState(prev => {
      if (prev.winner || prev.timeRemaining <= 0) return prev;
      if (prev.jazuActive && !prev.scoreOccurred) return prev; // Can't start if JAZU and no score
      return { ...prev, isRunning: !prev.isRunning };
    });
  }, []);

  const correctResult = useCallback(() => {
    setState(prev => {
      if (!prev.winner || prev.resultConfirmed) return prev;
      // Keep the current score and remaining time. The operator can edit them
      // after returning to the scoreboard; nothing is rolled back implicitly.
      return { ...prev, isRunning: false, winner: null, winReason: null, resultConfirmed: false, correctionSnapshot: undefined };
    });
  }, []);

  const confirmResult = useCallback(() => {
    setState(prev => !prev.winner || prev.resultConfirmed ? prev : {
      ...prev, isRunning: false, resultConfirmed: true, correctionSnapshot: undefined,
    });
  }, []);

  const reviewResult = useCallback(() => {
    setState(prev => {
      if (prev.winner || prev.resultConfirmed || prev.timeRemaining > 0) return prev;
      const result = checkWinner(prev);
      return result.winner ? { ...prev, winner: result.winner, winReason: result.reason, isRunning: false,
        resultConfirmed: false, correctionSnapshot: { ...prev, isRunning: false, correctionSnapshot: undefined } } : prev;
    });
  }, [checkWinner]);

  const resetMatch = useCallback((duration?: number) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setState(createInitialState(duration ?? state.matchDuration));
  }, [state.matchDuration]);

  const setMatchDuration = useCallback((duration: number) => {
    setState(prev => ({
      ...prev,
      matchDuration: duration,
      timeRemaining: duration,
    }));
  }, []);

  const setRound = useCallback((round: string) => {
    setState(prev => ({ ...prev, round }));
  }, []);

  const setWeightCategory = useCallback((weightCategory: string) => {
    setState(prev => ({ ...prev, weightCategory }));
  }, []);

  const setCompetitorName = useCallback((competitor: 'green' | 'blue', name: string) => {
    setState(prev => ({
      ...prev,
      [competitor]: { ...prev[competitor], name }
    }));
  }, []);

  const setCompetitorClub = useCallback((competitor: 'green' | 'blue', club: string) => {
    setState(prev => ({
      ...prev,
      [competitor]: { ...prev[competitor], club }
    }));
  }, []);

  // Timer effect
  const hasAnyScore = (state: MatchState) => {
  return (
    state.green.chala > 0 ||
    state.green.yonbosh > 0 ||
    state.green.khalol > 0 ||
    state.green.tanbek > 0 ||
    state.green.dakki > 0 ||
    state.green.girom > 0 ||
    state.blue.chala > 0 ||
    state.blue.yonbosh > 0 ||
    state.blue.khalol > 0 ||
    state.blue.tanbek > 0 ||
    state.blue.dakki > 0 ||
    state.blue.girom > 0
  );
};

  useEffect(() => {
    if (state.isRunning && !state.winner) {
      timerRef.current = setInterval(() => {
        setState(prev => {
          if (!prev.isRunning || prev.winner) return prev;

          const newTime = prev.timeRemaining - 1;
          const jazuTime = getJazuTime(prev.matchDuration);

          // Check for JAZU
          if (newTime <= jazuTime && !prev.jazuTriggered && !hasAnyScore(prev)) {
 
            return {
              ...prev,
              timeRemaining: newTime,
              isRunning: false,
              jazuActive: true,
              jazuTriggered: true,
            };
          }

          // Check for time up
          if (newTime <= 0) {
            const finalState = { ...prev, timeRemaining: 0, isRunning: false };
            const winCheck = checkWinner(finalState);
            return {
              ...finalState,
              winner: winCheck.winner,
              winReason: winCheck.reason,
              resultConfirmed: false,
              correctionSnapshot: winCheck.winner ? { ...finalState, correctionSnapshot: undefined } : undefined,
            };
          }

          return { ...prev, timeRemaining: newTime };
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [state.isRunning, state.winner, getJazuTime, checkWinner]);

  return {
    correctResult,
    confirmResult,
    reviewResult,
    loadSession,
    state,
    addScore,
    addPenalty,
    removeScore,
    removePenalty,
    toggleTimer,
    resetMatch,
    setMatchDuration,
    setRound,
    setWeightCategory,
    setCompetitorName,
    setCompetitorClub,
  };
};
