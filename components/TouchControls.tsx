
import React from 'react';

interface Props {
  onTouchInputUpdate: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  useGyro: boolean;
}

const TouchControls: React.FC<Props> = ({ onTouchInputUpdate, useGyro }) => {
  const setInput = (key: string, active: boolean) => {
    onTouchInputUpdate(prev => ({ ...prev, [key]: active }));
  };

  const handleStart = (key: string) => (e: React.SyntheticEvent) => {
    // Only prevent default if it's cancelable and a touch event to avoid scroll/zoom
    if (e.type === 'touchstart' && (e as any).cancelable) {
       e.preventDefault();
    }
    e.stopPropagation();
    setInput(key, true);
  };

  const handleEnd = (key: string) => (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setInput(key, false);
  };

  const preventContext = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="absolute inset-0 z-[60] pointer-events-none select-none touch-none overflow-hidden">
      
      {/* --- LEFT SIDE: STEERING (Hidden if Gyro is On) --- */}
      {!useGyro && (
        <div className="absolute bottom-6 left-6 pointer-events-auto flex items-end gap-4">
          <button
            onMouseDown={handleStart('LEFT')} onMouseUp={handleEnd('LEFT')} onMouseLeave={handleEnd('LEFT')}
            onTouchStart={handleStart('LEFT')} onTouchEnd={handleEnd('LEFT')} onContextMenu={preventContext}
            className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-md border border-white/20 active:bg-white/30 transition-all flex items-center justify-center shadow-lg active:scale-95 group"
          >
             <span className="text-4xl text-white/70 group-active:text-white">◀</span>
          </button>
          
          <button
            onMouseDown={handleStart('RIGHT')} onMouseUp={handleEnd('RIGHT')} onMouseLeave={handleEnd('RIGHT')}
            onTouchStart={handleStart('RIGHT')} onTouchEnd={handleEnd('RIGHT')} onContextMenu={preventContext}
            className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-md border border-white/20 active:bg-white/30 transition-all flex items-center justify-center shadow-lg active:scale-95 group"
          >
             <span className="text-4xl text-white/70 group-active:text-white">▶</span>
          </button>
        </div>
      )}

      {/* --- RIGHT SIDE: ACTIONS (Ergonomic Arc) --- */}
      <div className="absolute bottom-6 right-6 pointer-events-auto w-72 h-72">
        
        {/* GAS (A) - Primary Action, Largest */}
        <button
          onMouseDown={handleStart('GAS')} onMouseUp={handleEnd('GAS')} onMouseLeave={handleEnd('GAS')}
          onTouchStart={handleStart('GAS')} onTouchEnd={handleEnd('GAS')} onContextMenu={preventContext}
          className="absolute bottom-0 right-0 w-28 h-28 rounded-full bg-green-500/60 backdrop-blur-sm border-2 border-green-300/50 active:bg-green-500/90 transition-all flex items-center justify-center shadow-[0_0_20px_rgba(34,197,94,0.3)] active:scale-95 group"
        >
          <span className="retro-font text-white font-bold text-3xl drop-shadow-md">A</span>
          <span className="absolute bottom-4 text-[10px] text-white/90 font-bold tracking-widest opacity-60">GAS</span>
        </button>

        {/* DRIFT (R) - Secondary, Above Gas */}
        <button
          onMouseDown={handleStart('DRIFT')} onMouseUp={handleEnd('DRIFT')} onMouseLeave={handleEnd('DRIFT')}
          onTouchStart={handleStart('DRIFT')} onTouchEnd={handleEnd('DRIFT')} onContextMenu={preventContext}
          className="absolute bottom-32 right-2 w-20 h-20 rounded-full bg-blue-500/60 backdrop-blur-sm border-2 border-blue-300/50 active:bg-blue-500/90 transition-all flex items-center justify-center shadow-[0_0_20px_rgba(59,130,246,0.3)] active:scale-95 group"
        >
          <span className="retro-font text-white font-bold text-xl drop-shadow-md">R</span>
          <span className="absolute bottom-3 text-[9px] text-white/90 font-bold tracking-widest opacity-60">DRIFT</span>
        </button>

        {/* BOOST (B) - Tertiary, Left of Gas */}
        <button
          onMouseDown={handleStart('BOOST')} onMouseUp={handleEnd('BOOST')} onMouseLeave={handleEnd('BOOST')}
          onTouchStart={handleStart('BOOST')} onTouchEnd={handleEnd('BOOST')} onContextMenu={preventContext}
          className="absolute bottom-4 right-32 w-20 h-20 rounded-full bg-red-500/60 backdrop-blur-sm border-2 border-red-300/50 active:bg-red-500/90 transition-all flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.3)] active:scale-95 group"
        >
          <span className="retro-font text-white font-bold text-xl drop-shadow-md">B</span>
          <span className="absolute bottom-3 text-[9px] text-white/90 font-bold tracking-widest opacity-60">BOOST</span>
        </button>

        {/* ITEM (Z) - Prominent in the arc center */}
        <button
          onMouseDown={handleStart('ITEM')} onMouseUp={handleEnd('ITEM')} onMouseLeave={handleEnd('ITEM')}
          onTouchStart={handleStart('ITEM')} onTouchEnd={handleEnd('ITEM')} onContextMenu={preventContext}
          className="absolute bottom-28 right-28 w-24 h-24 rounded-full bg-yellow-500/60 backdrop-blur-sm border-4 border-yellow-300 active:bg-yellow-500/90 transition-all flex items-center justify-center shadow-[0_0_25px_rgba(234,179,8,0.5)] active:scale-95 group z-50"
        >
          <span className="retro-font text-white font-bold text-sm drop-shadow-md tracking-widest">ITEM</span>
        </button>

        {/* JUMP (J) - Small secondary action, positioned for accessibility */}
        <button
          onMouseDown={handleStart('JUMP')} onMouseUp={handleEnd('JUMP')} onMouseLeave={handleEnd('JUMP')}
          onTouchStart={handleStart('JUMP')} onTouchEnd={handleEnd('JUMP')} onContextMenu={preventContext}
          className="absolute bottom-52 right-4 w-16 h-16 rounded-full bg-purple-500/60 backdrop-blur-sm border-2 border-purple-300/50 active:bg-purple-500/90 transition-all flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.3)] active:scale-95 group"
        >
          <span className="retro-font text-white font-bold text-lg drop-shadow-md">J</span>
          <span className="absolute bottom-2 text-[8px] text-white/90 font-bold tracking-widest opacity-60">HOP</span>
        </button>

      </div>

      {/* Visual Indicator for Gyro */}
      {useGyro && (
        <div className="absolute bottom-8 left-8 flex flex-col items-center gap-2 opacity-50">
          <div className="w-16 h-16 rounded-full border-2 border-dashed border-white animate-spin-slow flex items-center justify-center">
            <div className="w-1 h-1 bg-white rounded-full" />
          </div>
          <span className="text-[10px] text-white retro-font">TILT TO STEER</span>
        </div>
      )}

    </div>
  );
};

export default TouchControls;
