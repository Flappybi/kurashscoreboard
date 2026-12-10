import { FC } from 'react';
import { MatchState } from '@/types/kurash';
import type { LiveMatchSession } from '@/lib/scoreboardProtocol';
import { RotateCcw, Radio, Volume2, VolumeX, Wifi, WifiOff, Download, CircleOff } from 'lucide-react';
//                                                              ↑ GANTI INI ↑
interface ControlPanelProps {
  state: MatchState;
  onReset: () => void;
  contestOrderMatch?: LiveMatchSession;
  onDisconnect?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
}

export const ControlPanel: FC<ControlPanelProps> = ({
  state,
  onReset,
  contestOrderMatch,
  onDisconnect,
  soundEnabled = true,
  onToggleSound,
}) => {
  const isContestOrderMode = !!contestOrderMatch;
  const isMatchLive = contestOrderMatch?.status === 'live';
  const isMatchFinished = contestOrderMatch?.status === 'finished';

  // Function to export match data
  const handleExportData = () => {
    if (!contestOrderMatch) return;
    
    const dataStr = JSON.stringify(contestOrderMatch, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kurash-match-${contestOrderMatch.matchNumber}-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Contest Order Connection Panel */}
      {isContestOrderMode && (
        <div className="bg-gradient-to-r from-blue-900/30 to-blue-800/20 rounded-xl p-4 border border-blue-700/50">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-lg">
                <Radio className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-bold text-lg text-blue-300">Contest Order Connected</div>
                <div className="text-sm text-blue-200/70">
                  {isMatchLive ? 'Receiving LIVE updates' : 
                   isMatchFinished ? 'Match finished - Viewing results' : 
                   'Connected - Waiting for match'}
                </div>
                {contestOrderMatch.tatami && (
                  <div className="text-xs text-blue-300 mt-1">
                    Tatami {contestOrderMatch.tatami} • Match #{contestOrderMatch.matchNumber}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {onToggleSound && (
                <button
                  onClick={onToggleSound}
                  className={`p-2 rounded-lg transition-colors ${
                    soundEnabled 
                      ? 'bg-green-600 hover:bg-green-700 text-white' 
                      : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                  }`}
                  title={soundEnabled ? "Mute sounds" : "Unmute sounds"}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                </button>
              )}
              
              <button
                onClick={handleExportData}
                className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300"
                title="Export match data"
              >
                <Download className="w-4 h-4" />
              </button>
              
              {onDisconnect && (
                <button
                  onClick={onDisconnect}
                  className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 rounded-lg text-white font-medium transition-all"
                >
                  Disconnect
                </button>
              )}
            </div>
          </div>
          
          {/* Match Status Indicator */}
          <div className="mt-3 pt-3 border-t border-blue-700/30">
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${
                  isMatchLive ? 'bg-green-500 animate-pulse' :
                  isMatchFinished ? 'bg-yellow-500' :
                  'bg-blue-500'
                }`}></div>
                <span className="text-gray-300">
                  Status: <span className="font-medium">
                    {isMatchLive ? 'LIVE' : 
                     isMatchFinished ? 'FINISHED' : 
                     'PENDING'}
                  </span>
                </span>
              </div>
              
              <div className="text-gray-400">
                Updated: {contestOrderMatch.updatedAt ?
                  new Date(contestOrderMatch.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) :
                  'Just now'}
              </div>
            </div>
          </div>
        </div>
      )}

    {/* Manual Mode Indicator */}
{!isContestOrderMode && (
  <div className="bg-gradient-to-r from-gray-800 to-gray-900 rounded-xl p-4 border border-gray-700">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-gray-700 rounded-lg">
          <CircleOff className="w-5 h-5 text-gray-400" /> {/* GANTI DI SINI */}
        </div>
        <div>
          <div className="font-bold text-lg text-gray-300">Manual Mode</div>
          <div className="text-sm text-gray-400">
            Control scoreboard manually. No connection to Contest Order.
          </div>
        </div>
      </div>
      
      {onToggleSound && (
        <button
          onClick={onToggleSound}
          className={`p-2 rounded-lg transition-colors ${
            soundEnabled 
              ? 'bg-green-600 hover:bg-green-700 text-white' 
              : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
          }`}
          title={soundEnabled ? "Mute sounds" : "Unmute sounds"}
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4" />
          ) : (
            <VolumeX className="w-4 h-4" />
          )}
        </button>
      )}
    </div>
  </div>
)}
        

      {/* Control Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-4">
        {/* Reset Button */}
        <button
          onClick={onReset}
          className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
            isContestOrderMode
              ? 'bg-gray-700 hover:bg-gray-600 text-gray-300 cursor-not-allowed opacity-70'
              : 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-lg hover:shadow-red-900/30'
          }`}
          disabled={isContestOrderMode}
          title={isContestOrderMode ? "Cannot reset in Contest Order mode" : "Reset current match"}
        >
          <RotateCcw className="w-5 h-5" />
          Reset Match
          {isContestOrderMode && (
            <span className="text-xs ml-2">(Disabled in Contest Order mode)</span>
          )}
        </button>

        {/* Connection Status Button */}
        <div className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
          isContestOrderMode
            ? 'bg-gradient-to-r from-green-900/30 to-green-800/20 border border-green-700/50 text-green-300'
            : 'bg-gradient-to-r from-gray-800 to-gray-900 border border-gray-700 text-gray-400'
        }`}>
          {isContestOrderMode ? (
            <>
              <Wifi className="w-4 h-4" />
              <span>Connected to Contest Order</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4" />
              <span>Manual Mode</span>
            </>
          )}
        </div>

        {/* JAZU Warning */}
        {state.jazuActive && !state.scoreOccurred && (
          <div className="px-6 py-3 bg-gradient-to-r from-yellow-900/40 to-amber-800/30 rounded-lg border border-yellow-600/50 animate-pulse">
            <p className="text-yellow-300 font-bold text-lg">
              ⚠️ JAZU ACTIVE - Add score or penalty to continue
            </p>
          </div>
        )}

        {/* Match Info Summary */}
        <div className="px-4 py-2 bg-gray-800/50 rounded-lg border border-gray-700">
          <div className="text-sm text-gray-400">Match Duration</div>
          <div className="text-lg font-bold text-white">
            {Math.floor(state.matchDuration / 60)}:{(state.matchDuration % 60).toString().padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="text-center text-sm text-gray-500 pt-2 border-t border-gray-800">
        {isContestOrderMode ? (
          <p>
            Gunakan panel atlet untuk skor dan penalti, lalu klik timer untuk mulai atau jeda. Hasil otomatis dikirim ke management; reset laga dilakukan dari management.
          </p>
        ) : (
          <p>
            Use the competitor panels to add scores and penalties. Click timer to start/pause.
          </p>
        )}
      </div>
    </div>
  );
};
