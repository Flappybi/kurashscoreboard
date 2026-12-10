import { FC, useState } from 'react';
import { Competitor, ScoreType, PenaltyType } from '@/types/kurash';
import { Input } from '@/components/ui/input';

interface CompetitorPanelProps {
  competitor: Competitor;
  color: 'blue' | 'green';
  isWinner?: boolean;
  winReason?: string;
  onSetName?: (name: string) => void;
  onSetClub?: (club: string) => void;
  onAddScore?: (type: string) => void;
  onRemoveScore?: (type: string) => void;
  onAddPenalty?: (type: string) => void;
  onRemovePenalty?: (type: string) => void;
  disabled?: boolean;
  showControls?: boolean;
  externalSource?: boolean;
}
export const CompetitorPanel: FC<CompetitorPanelProps> = ({ 
  competitor, 
  color, 
  isWinner,
  winReason,
  onSetName,
  onSetClub,
  onAddScore,
  onRemoveScore,
  onAddPenalty,
  onRemovePenalty,
  disabled
}) => {
  const [editingName, setEditingName] = useState(false);
  const [editingClub, setEditingClub] = useState(false);
  const panelClass = color === 'green' ? 'competitor-green' : 'competitor-blue';

  const handleScoreClick = (type: ScoreType, e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled) return;
    onAddScore(type);
  };

  const handleScoreRightClick = (type: ScoreType, e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled) return;
    onRemoveScore(type);
  };

  const handlePenaltyClick = (type: PenaltyType, e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled) return;
    onAddPenalty(type);
  };

  const handlePenaltyRightClick = (type: PenaltyType, e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled) return;
    onRemovePenalty(type);
  };

  return (
    <div className={`competitor-panel ${panelClass} ${isWinner ? 'win-indicator' : ''} p-4 md:p-6`}>
      {isWinner && (
        <div className="absolute top-2 right-4 md:top-4 md:right-8 bg-accent text-accent-foreground px-3 py-1 md:px-4 md:py-2 rounded-lg font-display text-lg md:text-2xl font-bold tracking-wide animate-slide-in">
          WINNER - {winReason}
        </div>
      )}
      
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Athlete Info - Editable */}
        <div className="flex-1 text-center md:text-left">
          {editingName ? (
            <Input
              autoFocus
              value={competitor.name}
              onChange={(e) => onSetName?.(e.target.value)}
              onBlur={() => setEditingName(false)}
              onKeyDown={(e) => e.key === 'Enter' && setEditingName(false)}
              className="bg-black/30 border-white/30 text-white font-display text-2xl md:text-4xl font-bold h-auto py-1"
              placeholder={color === 'green' ? 'GREEN ATHLETE' : 'BLUE ATHLETE'}
            />
          ) : (
            <h2 
              onClick={() => { if (onSetName) setEditingName(true); }}
              className="font-display text-3xl md:text-5xl font-bold tracking-wide text-white drop-shadow-lg cursor-pointer hover:opacity-80 transition-opacity"
            >
              {competitor.name || (color === 'green' ? 'GREEN ATHLETE' : 'BLUE ATHLETE')}
            </h2>
          )}
          {editingClub ? (
            <Input
              autoFocus
              value={competitor.club}
              onChange={(e) => onSetClub?.(e.target.value)}
              onBlur={() => setEditingClub(false)}
              onKeyDown={(e) => e.key === 'Enter' && setEditingClub(false)}
              className="bg-black/30 border-white/30 text-white/80 text-lg md:text-xl h-auto py-1 mt-1"
              placeholder="Club / Country"
            />
          ) : (
            <p 
              onClick={() => { if (onSetClub) setEditingClub(true); }}
              className="text-lg md:text-2xl text-white/80 mt-1 cursor-pointer hover:opacity-80 transition-opacity"
            >
              {competitor.club || 'Club / Country'}
            </p>
          )}
        </div>

        {/* Scores - Left click to add, Right click to remove */}
        <div className="flex gap-2 md:gap-4">
          <button
            onClick={(e) => handleScoreClick('khalol', e)}
            onContextMenu={(e) => handleScoreRightClick('khalol', e)}
            disabled={disabled}
            className={`score-box ${competitor.khalol > 0 ? 'active' : ''} cursor-pointer hover:scale-105 transition-transform disabled:cursor-not-allowed disabled:opacity-50`}
            title="Left click: add | Right click: remove"
          >
            <span className="text-muted-foreground text-xs md:text-sm font-medium">KHALOL</span>
            <span className="font-display text-3xl md:text-5xl font-bold text-white">{competitor.khalol}</span>
          </button>
          <button
            onClick={(e) => handleScoreClick('yonbosh', e)}
            onContextMenu={(e) => handleScoreRightClick('yonbosh', e)}
            disabled={disabled}
            className={`score-box ${competitor.yonbosh >= 2 ? 'active' : ''} cursor-pointer hover:scale-105 transition-transform disabled:cursor-not-allowed disabled:opacity-50`}
            title="Left click: add | Right click: remove"
          >
            <span className="text-muted-foreground text-xs md:text-sm font-medium">YONBOSH</span>
            <span className="font-display text-3xl md:text-5xl font-bold text-white">{competitor.yonbosh}</span>
          </button>
          <button
            onClick={(e) => handleScoreClick('chala', e)}
            onContextMenu={(e) => handleScoreRightClick('chala', e)}
            disabled={disabled}
            className="score-box cursor-pointer hover:scale-105 transition-transform disabled:cursor-not-allowed disabled:opacity-50"
            title="Left click: add | Right click: remove"
          >
            <span className="text-muted-foreground text-xs md:text-sm font-medium">CHALA</span>
            <span className="font-display text-3xl md:text-5xl font-bold text-white">{competitor.chala}</span>
          </button>
        </div>

        {/* Penalties - Left click to add, Right click to remove */}
        <div className="flex gap-2 md:gap-3">
          <button
            onClick={(e) => handlePenaltyClick('tanbek', e)}
            onContextMenu={(e) => handlePenaltyRightClick('tanbek', e)}
            disabled={disabled}
            className="penalty-box cursor-pointer hover:scale-105 transition-transform disabled:cursor-not-allowed disabled:opacity-50"
            title="Left click: add | Right click: remove"
          >
            <span className="text-white/70 text-[10px] md:text-xs font-medium">TANBEK</span>
            <span className="font-display text-xl md:text-3xl font-bold text-white">{competitor.tanbek}</span>
          </button>
          <button
            onClick={(e) => handlePenaltyClick('dakki', e)}
            onContextMenu={(e) => handlePenaltyRightClick('dakki', e)}
            disabled={disabled}
            className="penalty-box cursor-pointer hover:scale-105 transition-transform disabled:cursor-not-allowed disabled:opacity-50"
            title="Left click: add | Right click: remove"
          >
            <span className="text-white/70 text-[10px] md:text-xs font-medium">DAKKI</span>
            <span className="font-display text-xl md:text-3xl font-bold text-white">{competitor.dakki}</span>
          </button>
          <button
            onClick={(e) => handlePenaltyClick('girom', e)}
            onContextMenu={(e) => handlePenaltyRightClick('girom', e)}
            disabled={disabled}
            className={`penalty-box ${competitor.girom > 0 ? 'bg-destructive' : ''} cursor-pointer hover:scale-105 transition-transform disabled:cursor-not-allowed disabled:opacity-50`}
            title="Left click: add | Right click: remove"
          >
            <span className="text-white/70 text-[10px] md:text-xs font-medium">GIROM</span>
            <span className="font-display text-xl md:text-3xl font-bold text-white">{competitor.girom}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
