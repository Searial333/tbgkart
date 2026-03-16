
import React, { useEffect, useState } from 'react';
import { RacerState, PowerUpType, TrackData } from '../types';
import { CHARACTERS } from '../constants';

interface Props {
  playerState: RacerState | null;
  racers: RacerState[];
  track: TrackData;
  showMiniMap: boolean;
  onToggleMap: () => void;
  countdownValue: number;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  useGyro: boolean;
  onToggleGyro: () => void;
  onTouchInputUpdate: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
}

const formatTime = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  const centiseconds = Math.floor((ms % 1000) / 10);
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
};

const ItemIcon: React.FC<{ type: PowerUpType }> = ({ type }) => {
  if (type === 'NONE') return <div className="opacity-20 text-3xl">?</div>;
  if (type === 'BANANA') {
    return (
      <svg viewBox="0 0 100 100" className="w-12 h-12 drop-shadow-md">
        <path d="M50 10 C30 10, 20 40, 20 60 C20 85, 40 90, 50 90 C60 90, 80 85, 80 60 C80 40, 70 10, 50 10 Z" fill="#facc15" stroke="black" strokeWidth="2" />
        <path d="M50 10 L50 90" stroke="#ca8a04" strokeWidth="2" fill="none" />
        <rect x="45" y="2" width="10" height="8" fill="#4b5563" />
      </svg>
    );
  }
  if (type === 'ROCKET') {
    return (
      <svg viewBox="0 0 100 100" className="w-12 h-12 drop-shadow-md">
        <path d="M30 30 L50 10 L70 30 L70 70 L50 90 L30 70 Z" fill="#dc2626" stroke="black" strokeWidth="2" />
        <circle cx="50" cy="50" r="15" fill="white" opacity="0.3" />
        <path d="M50 90 L40 100 L60 100 Z" fill="#f59e0b" />
      </svg>
    );
  }
  if (type === 'SHIELD') {
    return (
      <svg viewBox="0 0 100 100" className="w-12 h-12 drop-shadow-md animate-pulse">
        <circle cx="50" cy="50" r="40" fill="#3b82f6" fillOpacity="0.6" stroke="#60a5fa" strokeWidth="4" />
        <path d="M50 20 L80 30 V50 C80 70 50 90 50 90 C50 90 20 70 20 50 V30 L50 20" fill="white" fillOpacity="0.8" />
      </svg>
    );
  }
  if (type === 'BOOST') {
    return (
      <svg viewBox="0 0 100 100" className="w-12 h-12 drop-shadow-md">
        <path d="M20 50 C20 20, 80 20, 80 50" fill="#ef4444" stroke="black" strokeWidth="3" />
        <path d="M30 50 L30 80 L70 80 L70 50" fill="#fde047" stroke="black" strokeWidth="3" />
        <circle cx="50" cy="35" r="8" fill="white" />
        <circle cx="30" cy="45" r="5" fill="white" />
        <circle cx="70" cy="45" r="5" fill="white" />
      </svg>
    );
  }
  return null;
};

const HUD: React.FC<Props> = ({ 
  playerState, racers, track, showMiniMap, onToggleMap, countdownValue, 
  showTouchControls, onToggleTouchControls, useGyro, onToggleGyro 
}) => {
  const [rouletteIcon, setRouletteIcon] = useState<PowerUpType>('NONE');

  useEffect(() => {
    if (playerState?.itemRouletteTime && playerState.itemRouletteTime > 0) {
      const interval = setInterval(() => {
        const icons: PowerUpType[] = ['BOOST', 'SHIELD', 'BANANA', 'ROCKET'];
        setRouletteIcon(icons[Math.floor(Math.random() * icons.length)]);
      }, 80); // Slightly faster roulette
      return () => clearInterval(interval);
    } else {
      setRouletteIcon('NONE');
    }
  }, [playerState?.itemRouletteTime]);

  if (!playerState) return null;

  const points = track.points;
  const minX = Math.min(...points.map(p => p.x)) - 20;
  const maxX = Math.max(...points.map(p => p.x)) + 20;
  const minZ = Math.min(...points.map(p => p.z)) - 20;
  const maxZ = Math.max(...points.map(p => p.z)) + 20;
  const width = maxX - minX;
  const height = maxZ - minZ;
  const trackD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.z}`).join(' ') + ' Z';

  const displayItem = playerState.itemRouletteTime > 0 ? rouletteIcon : playerState.currentItem;

  return (
    <div className="absolute inset-0 pointer-events-none z-40 text-white retro-font overflow-hidden select-none touch-none">
      
      {/* Countdown Overlay */}
      {countdownValue > 0 && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[2px] z-50">
          <div className="text-9xl text-yellow-400 drop-shadow-[0_10px_10px_rgba(0,0,0,0.8)] animate-ping">
            {countdownValue === 4 ? 'READY' : countdownValue === 0 ? 'GO!' : countdownValue}
          </div>
        </div>
      )}

      {/* --- TOP LEFT GROUP (Lap, Time, Item) --- */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 transition-all duration-300">
        <div className="bg-black/40 p-3 rounded-lg border-2 border-white/20 backdrop-blur-sm min-w-[140px]">
          <div className="text-xl text-yellow-400">LAP {Math.min(3, playerState.lap)}/3</div>
          <div className="text-sm mt-1 text-gray-300">{formatTime(playerState.raceTime)}</div>
        </div>
        
        {/* Item Slot */}
        <div className={`bg-black/60 w-24 h-24 rounded-2xl border-4 ${displayItem !== 'NONE' ? 'border-yellow-400 scale-105 shadow-[0_0_15px_rgba(250,204,21,0.5)]' : 'border-purple-500'} flex items-center justify-center backdrop-blur-md overflow-hidden shadow-lg relative transition-all duration-300`}>
          <div className="absolute top-0 left-0 text-[8px] bg-purple-500 text-white px-2 py-0.5 rounded-br">ITEM</div>
          {displayItem !== 'NONE' ? (
            <div className="flex flex-col items-center justify-center w-full h-full animate-bounce-subtle">
              <ItemIcon type={displayItem} />
              {playerState.itemRouletteTime > 0 ? (
                 <div className="text-[6px] animate-pulse text-white mt-1 font-bold">STOP</div>
              ) : (
                 <div className="text-[6px] animate-pulse text-white mt-1 font-bold">USE</div>
              )}
            </div>
          ) : (
            <div className="opacity-20 text-4xl animate-pulse">?</div>
          )}
          {playerState.itemRouletteTime > 0 && <div className="absolute inset-0 bg-white/10" />}
        </div>
      </div>

      {/* --- TOP RIGHT GROUP (Rank, Status) --- */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2 transition-all duration-300">
        <div className="bg-black/40 p-3 rounded-lg border-2 border-white/20 text-right backdrop-blur-sm min-w-[120px]">
          <div className="text-4xl text-blue-400 leading-none">{playerState.rank}<span className="text-lg align-top">st</span></div>
          <div className="text-[10px] text-gray-300 tracking-wider">POSITION</div>
        </div>
        {playerState.isDrifting && (
          <div className="text-blue-300 text-xs animate-pulse bg-blue-900/60 px-2 py-1 rounded border border-blue-400/50">DRIFTING!</div>
        )}
        {playerState.isHit && (
          <div className="text-red-500 text-xs animate-bounce bg-red-900/60 px-2 py-1 rounded border border-red-500/50">CRASH!</div>
        )}
      </div>

      {/* --- MAP & TOGGLES (Relocates when Touch is Active) --- */}
      <div className={`absolute flex flex-col gap-2 transition-all duration-500 ease-in-out ${showTouchControls ? 'top-44 left-4' : 'bottom-6 left-6'}`}>
        <div className="flex gap-2 pointer-events-auto">
          <button 
            onClick={onToggleMap}
            className="bg-black/60 hover:bg-purple-600/80 px-3 py-2 rounded-lg text-[8px] border border-white/20 transition-all active:scale-90"
          >
            {showMiniMap ? 'HIDE MAP' : 'SHOW MAP'}
          </button>
          <button 
            onClick={onToggleTouchControls}
            className="bg-black/60 hover:bg-green-600/80 px-3 py-2 rounded-lg text-[8px] border border-white/20 transition-all active:scale-90"
          >
            {showTouchControls ? 'HIDE TOUCH' : 'TOUCH ON'}
          </button>
          <button 
            onClick={onToggleGyro}
            className={`px-3 py-2 rounded-lg text-[8px] border border-white/20 transition-all active:scale-90 ${useGyro ? 'bg-yellow-600/80' : 'bg-black/60 hover:bg-yellow-600/80'}`}
          >
            {useGyro ? 'GYRO ON' : 'GYRO OFF'}
          </button>
        </div>
        
        {showMiniMap && (
          <div className="bg-black/40 p-2 rounded-lg border-2 border-white/20 w-48 backdrop-blur-sm origin-bottom-left animate-in fade-in zoom-in duration-200">
            <div className="relative aspect-[1.5/1] w-full bg-gray-900/80 rounded border border-white/10 p-1">
              <svg viewBox={`${minX} ${minZ} ${width} ${height}`} className="w-full h-full transform rotate-180 scale-x-[-1]">
                <path d={trackD} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="12" strokeLinejoin="round" />
                <path d={trackD} fill="none" stroke="rgba(59, 130, 246, 0.6)" strokeWidth="4" strokeLinejoin="round" strokeDasharray="4 4" />
                {racers.map(r => {
                  const char = CHARACTERS.find(c => c.id === r.id);
                  return (
                    <g key={r.id}>
                      {r.isPlayer && <circle cx={r.position.x} cy={r.position.z} r="10" fill="rgba(255, 255, 0, 0.4)" className="animate-pulse" />}
                      <circle cx={r.position.x} cy={r.position.z} r={r.isPlayer ? "6" : "4"} fill={r.isPlayer ? "#ffff00" : char?.color || "#ffffff"} stroke="black" strokeWidth="1" />
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* --- SPEEDOMETER & BOOST (Relocates when Touch is Active) --- */}
      <div className={`absolute flex flex-col items-end gap-3 transition-all duration-500 ease-in-out ${showTouchControls ? 'top-44 right-4 items-end' : 'bottom-6 right-6 items-center'}`}>
        
        <div className="w-40 bg-black/40 p-2 rounded-lg border-2 border-orange-500/50 backdrop-blur-sm">
          <div className="flex justify-between text-[8px] mb-1">
            <span>BOOST</span>
            <span>{Math.round(playerState.boostEnergy)}%</span>
          </div>
          <div className="h-3 bg-gray-800 rounded-sm overflow-hidden relative">
            <div 
              className="h-full bg-gradient-to-r from-orange-600 via-yellow-500 to-white transition-all duration-75" 
              style={{ width: `${playerState.boostEnergy}%` }}
            />
          </div>
        </div>

        <div className="bg-black/60 p-4 rounded-full border-4 border-yellow-400/80 flex flex-col items-center justify-center w-28 h-28 shadow-2xl backdrop-blur-md">
           <div className="text-3xl font-bold tracking-tighter">{(playerState.speed * 200).toFixed(0)}</div>
           <div className="text-[8px] text-gray-400">KM/H</div>
           <div className="w-full h-1 bg-gray-700 mt-2 rounded-full overflow-hidden">
              <div 
                className="h-full bg-yellow-400 transition-all duration-75" 
                style={{ width: `${Math.min(100, (playerState.speed / 1.2) * 100)}%` }}
              />
           </div>
        </div>
      </div>
    </div>
  );
};

export default HUD;
