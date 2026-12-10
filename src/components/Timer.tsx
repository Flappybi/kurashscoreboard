import { FC } from 'react';

interface TimerProps {
  timeRemaining: number;
  isRunning: boolean;
  jazuActive: boolean;
  matchDuration: number;
  onToggleTimer: () => void;
  onSetDuration: (duration: number) => void;
  disabled: boolean;
  durationLocked?: boolean;
}

export const Timer: FC<TimerProps> = ({ 
  timeRemaining, 
  isRunning, 
  jazuActive, 
  matchDuration,
  onToggleTimer,
  onSetDuration,
  disabled,
  durationLocked = false
}) => {
  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;


  return (
    <div className="flex flex-col items-center justify-center gap-4">
      {/* Duration Toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => onSetDuration(240)}
          disabled={durationLocked || disabled || isRunning || timeRemaining !== matchDuration}
          className={`px-4 py-2 rounded-lg font-display font-bold transition-all ${
            matchDuration === 240 
              ? 'bg-timer text-white' 
              : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
          } disabled:opacity-50`}
        >
          4:00
        </button>
        <button
          onClick={() => onSetDuration(180)}
          disabled={durationLocked || disabled || isRunning || timeRemaining !== matchDuration}
          className={`px-4 py-2 rounded-lg font-display font-bold transition-all ${
            matchDuration === 180 
              ? 'bg-timer text-white' 
              : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
          } disabled:opacity-50`}
        >
          3:00
        </button>
        <button
          onClick={() => onSetDuration(120)}
          disabled={durationLocked || disabled || isRunning || timeRemaining !== matchDuration}
          className={`px-4 py-2 rounded-lg font-display font-bold transition-all ${
            matchDuration === 120 
              ? 'bg-timer text-white' 
              : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
          } disabled:opacity-50`}
        >
          2:00
        </button>
      </div>

      {/* Clickable Timer */}
      <button
        onClick={onToggleTimer}
        disabled={disabled}
        className={`timer-display text-7xl md:text-9xl font-bold cursor-pointer hover:scale-105 transition-transform ${
          !isRunning && timeRemaining > 0 ? 'opacity-70' : ''
        } ${isRunning ? 'animate-pulse' : ''} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {timeString}
      </button>

      {jazuActive && (
        <div className="jazu-indicator text-3xl md:text-5xl font-bold tracking-widest animate-slide-in">
          JAZU
        </div>
      )}
    </div>
  );
};
