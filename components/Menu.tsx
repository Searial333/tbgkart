
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Character, GameState, RacerState, TrackData, KartSetup, KartFrame, KartWheel, KartEngine } from '../types';
import { CHARACTERS, TRACKS, KART_FRAMES, KART_WHEELS, KART_ENGINES, COLOR_PALETTE } from '../constants';
import { calculateKartStats } from '../utils/gameLogic';
import { createKartGroup } from '../utils/modelGenerators';

interface Props {
  state: GameState;
  onStart: () => void;
  onSelect: (char: Character) => void;
  onUpdateSetup: (setup: KartSetup) => void;
  onSelectTrack: (track: TrackData) => void;
  selectedChar: Character | null;
  currentSetup: KartSetup;
  playerRacer?: RacerState | null;
  inputs: Record<string, boolean>; 
}

const formatTime = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  const centiseconds = Math.floor((ms % 1000) / 10);
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
};

const StatBar: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div className="flex flex-col gap-1 w-full">
    <div className="flex justify-between text-[10px] retro-font text-white/70 uppercase">
      <span>{label}</span>
      <span>{value}/10</span>
    </div>
    <div className="h-2 bg-gray-800 rounded-full overflow-hidden border border-white/10">
      <div 
        className={`h-full transition-all duration-300 ${color}`} 
        style={{ width: `${(value / 15) * 100}%` }} 
      />
    </div>
  </div>
);

// -- 3D KART PREVIEW COMPONENT --
const KartPreview: React.FC<{ char: Character; setup: KartSetup }> = ({ char, setup }) => {
    const mountRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!mountRef.current) return;
        
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x111111); // Dark background for garage
        
        // Lighting
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8);
        scene.add(hemiLight);
        const dirLight = new THREE.DirectionalLight(0xffffff, 2.0);
        dirLight.position.set(5, 10, 7);
        scene.add(dirLight);
        const spotLight = new THREE.SpotLight(0xffa500, 5); // Spotlight effect
        spotLight.position.set(-5, 5, 5);
        scene.add(spotLight);

        const camera = new THREE.PerspectiveCamera(45, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 100);
        camera.position.set(4, 2.5, 4);
        camera.lookAt(0, 0.5, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        mountRef.current.appendChild(renderer.domElement);

        // Generate Kart
        const kart = createKartGroup(char, setup);
        scene.add(kart);

        // Floor reflection hint
        const grid = new THREE.GridHelper(10, 10, 0x444444, 0x222222);
        grid.position.y = -0.01;
        scene.add(grid);

        let frameId: number;
        const animate = () => {
            frameId = requestAnimationFrame(animate);
            if (kart) {
                kart.rotation.y += 0.005; // Slow spin
            }
            renderer.render(scene, camera);
        };
        animate();

        const handleResize = () => {
            if (!mountRef.current) return;
            camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
        };
        window.addEventListener('resize', handleResize);

        return () => {
            cancelAnimationFrame(frameId);
            window.removeEventListener('resize', handleResize);
            if (mountRef.current) mountRef.current.removeChild(renderer.domElement);
            renderer.dispose();
        };
    }, [char, setup]);

    return <div ref={mountRef} className="w-full h-full" />;
};


const Menu: React.FC<Props> = ({ state, onStart, onSelect, onUpdateSetup, onSelectTrack, selectedChar, currentSetup, playerRacer, inputs }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const lastInputRef = useRef<number>(0);
  const [garageTab, setGarageTab] = useState<'BODY' | 'WHEELS' | 'ENGINE' | 'PAINT'>('BODY');
  const [paintSection, setPaintSection] = useState<'primary' | 'secondary' | 'detail'>('primary');

  // Input Handling
  useEffect(() => {
    const now = Date.now();
    if (now - lastInputRef.current < 200) return; 

    if (state === 'SELECT' || state === 'TRACK_SELECT') {
      let items: any[] = state === 'SELECT' ? CHARACTERS : TRACKS;
      const cols = window.innerWidth >= 1024 ? (state === 'SELECT' ? 4 : 2) : 2;
      
      if (inputs['RIGHT']) { setSelectedIndex(prev => (prev + 1) % items.length); lastInputRef.current = now; }
      else if (inputs['LEFT']) { setSelectedIndex(prev => (prev - 1 + items.length) % items.length); lastInputRef.current = now; }
      else if (inputs['DOWN']) { setSelectedIndex(prev => Math.min(prev + cols, items.length - 1)); lastInputRef.current = now; }
      else if (inputs['UP']) { setSelectedIndex(prev => Math.max(prev - cols, 0)); lastInputRef.current = now; }
      else if (inputs['GAS'] || inputs['Enter']) { 
        if (state === 'SELECT') onSelect(CHARACTERS[selectedIndex]);
        else onSelectTrack(TRACKS[selectedIndex]);
        lastInputRef.current = now;
      }
    } else if (state === 'MENU' || state === 'RESULTS') {
      if (inputs['GAS'] || inputs['Enter'] || inputs['Space']) { onStart(); lastInputRef.current = now; }
    }
  }, [inputs, state, onSelect, onSelectTrack, onStart, selectedIndex]);

  useEffect(() => { setSelectedIndex(0); }, [state]);

  // Derived Stats for UI
  const currentStats = selectedChar ? calculateKartStats(selectedChar, currentSetup) : { speed: 0, acceleration: 0, handling: 0, weight: 0, drift: 0 };

  if (state === 'MENU') {
    return (
      <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-white z-50 p-4 backdrop-blur-sm">
        <h1 className="text-5xl md:text-8xl font-bold mb-12 retro-font text-yellow-400 drop-shadow-[0_15px_15px_rgba(0,0,0,1)] text-center leading-tight">
          PLUSHIE<br/><span className="text-purple-500">KART 64</span>
        </h1>
        <button onClick={onStart} className="px-20 py-10 bg-purple-600 hover:bg-purple-500 rounded-3xl text-3xl font-bold retro-font transition-all transform hover:scale-110 active:scale-90 shadow-[0_20px_0_rgba(107,33,168,1)] border-4 border-white pointer-events-auto animate-pulse">
          START GAME
        </button>
      </div>
    );
  }

  if (state === 'SELECT') {
    return (
      <div className="absolute inset-0 bg-gradient-to-b from-purple-900 to-black flex flex-col items-center justify-center text-white z-50 p-4 md:p-8 overflow-y-auto">
        <h2 className="text-3xl md:text-5xl mb-12 retro-font text-yellow-400 text-center drop-shadow-md">CHOOSE YOUR RACER</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-10 w-full max-w-7xl">
          {CHARACTERS.map((char, index) => {
            const isFocused = index === selectedIndex;
            return (
              <button key={char.id} onClick={() => onSelect(char)} className={`group relative p-6 md:p-8 border-4 transition-all rounded-[2rem] pointer-events-auto ${isFocused ? 'border-white scale-105 bg-white/10 shadow-[0_0_30px_rgba(255,255,255,0.3)]' : 'border-white/10 hover:border-white/40 bg-black/60 opacity-60'}`}>
                {isFocused && <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-yellow-400 font-bold retro-font animate-bounce z-20">▼ P1</div>}
                <div className="aspect-square w-full mb-6 overflow-hidden rounded-2xl bg-gray-900 flex items-center justify-center shadow-inner relative">
                   <div className="w-24 h-24 md:w-32 md:h-32 rounded-full shadow-[0_0_30px_rgba(255,255,255,0.2)] transition-transform group-hover:scale-110" style={{backgroundColor: char.color, border: '8px solid white', boxShadow: `inset 0 0 20px rgba(0,0,0,0.3), 0 0 40px ${char.color}66`}} />
                </div>
                <p className="retro-font text-sm md:text-lg mb-4 text-center">{char.name}</p>
                <div className="space-y-1 text-[10px] opacity-80 retro-font text-center">
                   <div>SPD: {char.stats.speed}</div>
                   <div>ACC: {char.stats.acceleration}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (state === 'CUSTOMIZE' && selectedChar) {
    return (
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black flex flex-col items-center justify-center text-white z-50 p-4 overflow-hidden">
        
        {/* Header */}
        <div className="w-full max-w-7xl flex justify-between items-center mb-4">
          <h2 className="text-3xl md:text-5xl retro-font text-orange-400 drop-shadow-md italic transform -skew-x-12">GARAGE</h2>
          <div className="flex gap-4">
             {['BODY', 'WHEELS', 'ENGINE', 'PAINT'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setGarageTab(tab as any)}
                  className={`px-6 py-2 rounded-t-xl font-bold retro-font border-b-4 transition-all pointer-events-auto ${garageTab === tab ? 'bg-orange-600 border-orange-800 text-white transform -translate-y-1' : 'bg-gray-800 border-gray-900 text-gray-400 hover:bg-gray-700'}`}
                >
                   {tab}
                </button>
             ))}
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-6 w-full max-w-7xl h-[60vh] md:h-[70vh]">
          
          {/* LEFT: Selection List */}
          <div className="flex flex-col w-full md:w-1/3 bg-black/40 rounded-xl border-2 border-white/10 backdrop-blur-md overflow-hidden">
             <div className="p-4 bg-white/5 border-b border-white/10 retro-font text-xs text-gray-300">
               SELECT {garageTab}
             </div>
             <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {garageTab === 'BODY' && KART_FRAMES.map(f => (
                   <button key={f.id} onClick={() => onUpdateSetup({...currentSetup, frameId: f.id})} className={`w-full p-4 rounded-lg text-left transition-all pointer-events-auto border-2 ${currentSetup.frameId === f.id ? 'bg-orange-600/20 border-orange-500' : 'bg-black/20 border-transparent hover:bg-white/5'}`}>
                      <div className="retro-font text-sm font-bold text-white">{f.name}</div>
                      <div className="text-[10px] text-gray-400 mt-1">{f.description}</div>
                   </button>
                ))}
                {garageTab === 'WHEELS' && KART_WHEELS.map(w => (
                   <button key={w.id} onClick={() => onUpdateSetup({...currentSetup, wheelId: w.id})} className={`w-full p-4 rounded-lg text-left transition-all pointer-events-auto border-2 ${currentSetup.wheelId === w.id ? 'bg-orange-600/20 border-orange-500' : 'bg-black/20 border-transparent hover:bg-white/5'}`}>
                      <div className="retro-font text-sm font-bold text-white">{w.name}</div>
                      <div className="text-[10px] text-gray-400 mt-1">{w.description}</div>
                   </button>
                ))}
                {garageTab === 'ENGINE' && KART_ENGINES.map(e => (
                   <button key={e.id} onClick={() => onUpdateSetup({...currentSetup, engineId: e.id})} className={`w-full p-4 rounded-lg text-left transition-all pointer-events-auto border-2 ${currentSetup.engineId === e.id ? 'bg-orange-600/20 border-orange-500' : 'bg-black/20 border-transparent hover:bg-white/5'}`}>
                      <div className="retro-font text-sm font-bold text-white">{e.name}</div>
                      <div className="text-[10px] text-gray-400 mt-1">{e.description}</div>
                   </button>
                ))}
                {garageTab === 'PAINT' && (
                  <div className="p-2">
                     <div className="flex gap-2 mb-4">
                        {['primary', 'secondary', 'detail'].map(section => (
                           <button key={section} onClick={() => setPaintSection(section as any)} className={`flex-1 py-2 text-[10px] uppercase retro-font rounded pointer-events-auto ${paintSection === section ? 'bg-white text-black' : 'bg-black/50 text-gray-400'}`}>
                              {section}
                           </button>
                        ))}
                     </div>
                     <div className="grid grid-cols-4 gap-3">
                        {COLOR_PALETTE.map(color => (
                           <button key={color} onClick={() => onUpdateSetup({...currentSetup, colors: { ...currentSetup.colors, [paintSection]: color }})} className={`aspect-square rounded-full border-2 pointer-events-auto ${currentSetup.colors[paintSection] === color ? 'border-white scale-110' : 'border-transparent'}`} style={{backgroundColor: `#${color.toString(16).padStart(6,'0')}`}} />
                        ))}
                     </div>
                  </div>
                )}
             </div>
          </div>

          {/* RIGHT: Stats & Preview */}
          <div className="flex flex-col w-full md:w-2/3 gap-4">
             {/* Stats Display */}
             <div className="bg-black/60 rounded-xl p-6 border-2 border-white/10 backdrop-blur-md">
                <h3 className="retro-font text-sm text-gray-400 mb-4 border-b border-white/10 pb-2">PERFORMANCE STATS</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                   <StatBar label="Speed" value={currentStats.speed} color="bg-blue-500" />
                   <StatBar label="Acceleration" value={currentStats.acceleration} color="bg-green-500" />
                   <StatBar label="Handling" value={currentStats.handling} color="bg-yellow-500" />
                   <StatBar label="Drift" value={currentStats.drift} color="bg-purple-500" />
                   <StatBar label="Weight" value={currentStats.weight} color="bg-red-500" />
                </div>
             </div>

             <div className="flex-1 bg-gradient-to-br from-gray-800 to-black rounded-xl border-4 border-white/5 relative overflow-hidden group shadow-inner">
                 {/* LIVE 3D PREVIEW */}
                 <KartPreview char={selectedChar} setup={currentSetup} />
                 
                 <div className="absolute bottom-4 right-4 text-xs retro-font text-white/30">3D PREVIEW ACTIVE</div>
             </div>
             
             <button onClick={onStart} className="w-full py-6 bg-green-600 hover:bg-green-500 rounded-xl text-2xl font-bold retro-font transition-all transform hover:scale-[1.02] active:scale-[0.98] border-2 border-white pointer-events-auto shadow-lg">
                READY TO RACE
             </button>
          </div>
        </div>
      </div>
    );
  }

  if (state === 'TRACK_SELECT') {
    return (
      <div className="absolute inset-0 bg-gradient-to-b from-blue-900 to-black flex flex-col items-center justify-center text-white z-50 p-4 md:p-8 overflow-y-auto">
        <h2 className="text-3xl md:text-5xl mb-12 retro-font text-cyan-400 text-center drop-shadow-md">SELECT TRACK</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-7xl">
          {TRACKS.map((track, index) => {
            const isFocused = index === selectedIndex;
            return (
              <button
                key={track.id}
                onClick={() => onSelectTrack(track)}
                className={`group relative p-6 border-4 transition-all rounded-[2rem] pointer-events-auto h-full flex flex-col ${
                   isFocused 
                      ? 'border-yellow-400 scale-105 bg-white/10 shadow-[0_0_30px_rgba(250,204,21,0.3)]'
                      : 'border-white/10 hover:border-white/40 bg-black/60 opacity-60'
                }`}
              >
                {isFocused && <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-yellow-400 font-bold retro-font animate-bounce z-20">▼</div>}
                <div className="w-full h-32 mb-4 rounded-xl overflow-hidden relative" style={{backgroundColor: '#' + track.colors.sky.toString(16)}}>
                    <div className="absolute inset-0 opacity-50" style={{backgroundColor: '#' + track.colors.ground.toString(16), transform: 'translateY(50%)'}}></div>
                </div>
                <h3 className="retro-font text-lg md:text-xl mb-2 text-center text-white">{track.name}</h3>
                <p className="retro-font text-xs text-gray-300 text-center mb-4 flex-grow">{track.description}</p>
                <div className="retro-font text-[10px] bg-black/40 px-3 py-1 rounded-full self-center">
                   {track.difficulty}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (state === 'RESULTS' && playerRacer) {
    return (
      <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center text-white z-50 p-8">
        <h2 className="text-6xl mb-12 retro-font text-yellow-400 animate-bounce tracking-widest">FINISH LINE!</h2>
        <div className="bg-white/5 p-12 rounded-[3rem] border-8 border-purple-600 max-w-lg w-full text-center shadow-[0_30px_60px_rgba(0,0,0,0.8)] backdrop-blur-xl">
          <div className="text-5xl mb-6 retro-font text-blue-400"># {playerRacer.rank}</div>
          <div className="text-3xl mb-16 retro-font text-white/50">{formatTime(playerRacer.raceTime)}</div>
          
          <button onClick={onStart} className="w-full py-8 bg-purple-600 hover:bg-purple-500 rounded-3xl text-2xl font-bold retro-font transition-all transform hover:scale-105 active:scale-90 shadow-[0_15px_0_rgba(107,33,168,1)] border-4 border-white pointer-events-auto">
            MENU
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default Menu;
