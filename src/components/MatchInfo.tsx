import { FC, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Radio, Edit2 } from 'lucide-react';

interface MatchInfoProps {
  round: string;
  weightCategory: string;
  onSetRound?: (round: string) => void;
  onSetWeight?: (weight: string) => void;
  isLive?: boolean;
  isContestOrder?: boolean;
}

export const MatchInfo: FC<MatchInfoProps> = ({ 
  round, 
  weightCategory, 
  onSetRound, 
  onSetWeight,
  isLive = false,
  isContestOrder = false
}) => {
  const [editingRound, setEditingRound] = useState(false);
  const [editingWeight, setEditingWeight] = useState(false);

  // Jika tidak ada onSetRound/onSetWeight, berarti read-only mode (ContestOrder)
  const isEditable = onSetRound && onSetWeight;
  
  // Format round untuk display
  const displayRound = round || 'Final Round';
  const displayWeight = weightCategory || '-73 kg';

  // Render untuk ContestOrder mode (read-only)
  if (!isEditable) {
    return (
      <div className="text-center relative">
        {/* Live Indicator */}
        {isLive && (
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 rounded-full animate-pulse shadow-lg">
            <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
            <span className="text-sm font-bold tracking-wider">LIVE MATCH</span>
            <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
          </div>
        )}
        
        {/* Contest Order Indicator */}
        {isContestOrder && (
          <div className="flex items-center justify-center gap-2 mb-2 text-blue-400">
            <Radio className="w-4 h-4" />
            <span className="text-sm font-medium">Contest Order Mode</span>
          </div>
        )}
        
        {/* Match Info Display */}
        <div className="flex items-center justify-center gap-6 md:gap-12">
          <div className="text-center">
            <span className="text-gray-400 text-xs md:text-sm uppercase tracking-wider block mb-1">Round</span>
            <p className="font-display text-2xl md:text-4xl font-bold text-white">
              {displayRound}
            </p>
          </div>
          
          <div className="w-px h-12 bg-gray-700" />
          
          <div className="text-center">
            <span className="text-gray-400 text-xs md:text-sm uppercase tracking-wider block mb-1">Weight Category</span>
            <p className="font-display text-2xl md:text-4xl font-bold text-white">
              {displayWeight}
            </p>
          </div>
        </div>
        
        {/* Contest Order Info */}
        {isContestOrder && (
          <div className="mt-4 text-sm text-gray-400">
            Auto-updating from Contest Order
          </div>
        )}
      </div>
    );
  }

  // Render untuk Manual mode (editable)
  return (
    <div className="text-center relative">
      {/* Edit Mode Indicator */}
      <div className="flex items-center justify-center gap-2 mb-4 text-yellow-400">
        <Edit2 className="w-4 h-4" />
        <span className="text-sm font-medium">Manual Mode - Click to edit</span>
      </div>
      
      <div className="flex items-center justify-center gap-6 md:gap-12">
        {/* Round Section */}
        <div className="text-center">
          <span className="text-gray-400 text-xs md:text-sm uppercase tracking-wider block mb-1">Round</span>
          
          {editingRound ? (
            <div className="relative">
              <Input
                autoFocus
                value={round}
                onChange={(e) => onSetRound(e.target.value)}
                onBlur={() => setEditingRound(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setEditingRound(false);
                  }
                  if (e.key === 'Escape') {
                    setEditingRound(false);
                  }
                }}
                className="bg-gray-800 border-gray-600 text-white font-display text-2xl md:text-3xl font-bold h-auto py-2 px-4 text-center rounded-lg w-48"
                placeholder="e.g., Final"
              />
              <div className="text-xs text-gray-400 mt-1">
                Press Enter to save, Esc to cancel
              </div>
            </div>
          ) : (
            <div 
              onClick={() => setEditingRound(true)}
              className="group cursor-pointer"
            >
              <p className="font-display text-2xl md:text-4xl font-bold text-white hover:text-yellow-300 transition-colors">
                {displayRound}
              </p>
              <div className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors mt-1">
                Click to edit
              </div>
            </div>
          )}
        </div>
        
        {/* Divider */}
        <div className="w-px h-12 bg-gray-700" />
        
        {/* Weight Section */}
        <div className="text-center">
          <span className="text-gray-400 text-xs md:text-sm uppercase tracking-wider block mb-1">Weight Category</span>
          
          {editingWeight ? (
            <div className="relative">
              <Input
                autoFocus
                value={weightCategory}
                onChange={(e) => onSetWeight(e.target.value)}
                onBlur={() => setEditingWeight(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setEditingWeight(false);
                  }
                  if (e.key === 'Escape') {
                    setEditingWeight(false);
                  }
                }}
                className="bg-gray-800 border-gray-600 text-white font-display text-2xl md:text-3xl font-bold h-auto py-2 px-4 text-center rounded-lg w-48"
                placeholder="e.g., -73 kg"
              />
              <div className="text-xs text-gray-400 mt-1">
                Press Enter to save, Esc to cancel
              </div>
            </div>
          ) : (
            <div 
              onClick={() => setEditingWeight(true)}
              className="group cursor-pointer"
            >
              <p className="font-display text-2xl md:text-4xl font-bold text-white hover:text-yellow-300 transition-colors">
                {displayWeight}
              </p>
              <div className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors mt-1">
                Click to edit
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Edit Instructions */}
      {!editingRound && !editingWeight && (
        <div className="mt-4 text-sm text-gray-500">
          Click on Round or Weight Category to edit
        </div>
      )}
    </div>
  );
};