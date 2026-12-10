import { useState, useEffect } from 'react';

interface LiveMatchData {
  id: string;
  matchNumber: number;
  category: string;
  round: string;
  blue: {
    id: string;
    name: string;
    country: string;
    club: string;
    score: number;
  };
  green: {
    id: string;
    name: string;
    country: string;
    club: string;
    score: number;
  };
  status: 'live' | 'finished' | 'pending';
  startTime: string;
  tatami?: number;
  winner?: 'blue' | 'green' | 'draw';
  scores?: {
    blue: number;
    green: number;
  };
  timer?: number;
}

export const useContestOrderListener = () => {
  const [liveMatch, setLiveMatch] = useState<LiveMatchData | null>(null);
  const [lastUpdate, setLastUpdate] = useState<number>(0);
  const [matchHistory, setMatchHistory] = useState<LiveMatchData[]>([]);

  useEffect(() => {
    // Load initial data dari localStorage
    const savedMatch = localStorage.getItem('kurash_live_match');
    const savedHistory = localStorage.getItem('kurash_match_history');
    
    if (savedMatch) {
      const match = JSON.parse(savedMatch);
      if (match.status === 'live') {
        setLiveMatch(match);
      }
    }
    
    if (savedHistory) {
      setMatchHistory(JSON.parse(savedHistory));
    }

    // Listen to storage events (untuk tab/window lain)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'kurash_live_match') {
        if (e.newValue) {
          const match = JSON.parse(e.newValue);
          console.log('Received live match update:', match);
          setLiveMatch(match);
          setLastUpdate(Date.now());
          
          if (match.status === 'finished') {
            // Add to history
            setMatchHistory(prev => [match, ...prev.slice(0, 9)]);
            setLiveMatch(null);
          }
        } else {
          // Match cleared
          setLiveMatch(null);
        }
      }
    };

    // Polling fallback setiap 500ms
    let lastTimestamp = 0;
    const pollInterval = setInterval(() => {
      const saved = localStorage.getItem('kurash_live_match');
      if (saved) {
        const match = JSON.parse(saved);
        if (match.timestamp > lastTimestamp) {
          lastTimestamp = match.timestamp;
          setLiveMatch(match);
          
          if (match.status === 'finished') {
            setMatchHistory(prev => [match, ...prev.slice(0, 9)]);
            setLiveMatch(null);
          }
        }
      }
    }, 500);

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(pollInterval);
    };
  }, []);

  // Format time untuk display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return {
    liveMatch,
    matchHistory,
    lastUpdate,
    formatTime,
  };
};