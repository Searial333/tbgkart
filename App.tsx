
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GameState, Character, RacerState, TrackData, KartSetup } from './types';
import { TRACKS, CHARACTERS, KART_FRAMES, KART_WHEELS, KART_ENGINES } from './constants';
import { loadKartSetup, saveKartSetup } from './utils/gameLogic';
import GameCanvas from './components/GameCanvas';
import Menu from './components/Menu';
import HUD from './components/HUD';
import TouchControls from './components/TouchControls';

const DEFAULT_SETUP: KartSetup = {
  frameId: KART_FRAMES[0].id,
  wheelId: KART_WHEELS[0].id,
  engineId: KART_ENGINES[0].id,
  colors: { primary: 0xf59e0b, secondary: 0xffffff, detail: 0x333333 }
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [currentSetup, setCurrentSetup] = useState<KartSetup>(DEFAULT_SETUP);
  const [selectedTrack, setSelectedTrack] = useState<TrackData>(TRACKS[0]);
  const [racers, setRacers] = useState<RacerState[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [showTouchControls, setShowTouchControls] = useState(false);
  const [useGyro, setUseGyro] = useState(false);
  const [analogSteer, setAnalogSteer] = useState(0);
  const [countdown, setCountdown] = useState(-1);
  const countdownIntervalRef = useRef<number | null>(null);
  const [touchInput, setTouchInput] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const loaded = loadKartSetup();
    if (loaded) setCurrentSetup(loaded);
  }, []);

  const startCountdown = useCallback(() => {
    setCountdown(3);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    countdownIntervalRef.current = window.setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const handleStart = useCallback(() => {
    if (gameState === 'MENU') {
      setGameState('SELECT');
    } else if (gameState === 'SELECT' && selectedCharacter) {
      setGameState('CUSTOMIZE');
    } else if (gameState === 'CUSTOMIZE') {
      setGameState('TRACK_SELECT');
    } else if (gameState === 'TRACK_SELECT') {
      setGameState('RACING');
      startCountdown();
    } else if (gameState === 'RESULTS') {
      setGameState('MENU');
    }
  }, [gameState, selectedCharacter, startCountdown]);

  const handleSelectCharacter = useCallback((char: Character) => {
    setSelectedCharacter(char);
    // Auto-update setup color to match character if it's default
    setCurrentSetup(prev => ({
        ...prev,
        colors: { ...prev.colors, primary: parseInt(char.color.replace('#','0x')) }
    }));
    setGameState('CUSTOMIZE');
  }, []);

  const handleUpdateSetup = useCallback((setup: KartSetup) => {
    setCurrentSetup(setup);
    saveKartSetup(setup);
  }, []);

  const handleSelectTrack = useCallback((track: TrackData) => {
    setSelectedTrack(track);
    setGameState('RACING');
    startCountdown();
  }, [startCountdown]);

  const handleRaceUpdate = useCallback((newRacers: RacerState[]) => {
    setRacers(newRacers);
  }, []);

  // Gyro and Touch logic remains the same
  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (!useGyro) return;
      const gamma = event.gamma || 0;
      const clamp = 30;
      let val = Math.max(-clamp, Math.min(clamp, gamma));
      const normalized = val / clamp;
      if (Math.abs(normalized) < 0.1) setAnalogSteer(0);
      else setAnalogSteer(normalized);
    };
    if (useGyro) window.addEventListener('deviceorientation', handleOrientation);
    else { window.removeEventListener('deviceorientation', handleOrientation); setAnalogSteer(0); }
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [useGyro]);

  const toggleGyro = useCallback(async () => {
    if (!useGyro) {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        try {
          const response = await (DeviceOrientationEvent as any).requestPermission();
          if (response === 'granted') setUseGyro(true);
          else alert('Gyroscope permission denied');
        } catch (e) { console.error(e); }
      } else setUseGyro(true);
    } else setUseGyro(false);
  }, [useGyro]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') setShowMiniMap(prev => !prev);
      if (e.code === 'KeyT') setShowTouchControls(prev => !prev);
    };
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) setShowTouchControls(true);
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const playerRacer = racers.find(r => r.isPlayer) || null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none touch-none">
      
      {gameState === 'RACING' && selectedCharacter && (
        <GameCanvas 
          selectedCharacter={selectedCharacter}
          selectedSetup={currentSetup}
          selectedTrack={selectedTrack}
          onRaceUpdate={handleRaceUpdate}
          onRaceEnd={() => setGameState('RESULTS')}
          isPaused={isPaused}
          countdownActive={countdown > 0}
          touchInput={touchInput}
          analogSteer={analogSteer}
        />
      )}

      {gameState === 'RACING' && (
        <HUD 
          playerState={playerRacer} 
          racers={racers} 
          track={selectedTrack}
          showMiniMap={showMiniMap} 
          onToggleMap={() => setShowMiniMap(!showMiniMap)}
          countdownValue={countdown}
          showTouchControls={showTouchControls}
          onToggleTouchControls={() => setShowTouchControls(!showTouchControls)}
          useGyro={useGyro}
          onToggleGyro={toggleGyro}
          onTouchInputUpdate={setTouchInput} 
        />
      )}

      <Menu 
        state={gameState} 
        onStart={handleStart} 
        onSelect={handleSelectCharacter}
        onUpdateSetup={handleUpdateSetup}
        onSelectTrack={handleSelectTrack}
        selectedChar={selectedCharacter}
        currentSetup={currentSetup}
        playerRacer={playerRacer}
        inputs={touchInput}
      />

      {showTouchControls && (
        <TouchControls onTouchInputUpdate={setTouchInput} useGyro={useGyro} />
      )}

      {gameState === 'RACING' && (
        <button 
          onClick={() => setIsPaused(p => !p)}
          className="absolute top-4 left-1/2 -translate-x-1/2 px-6 py-3 bg-black/50 text-white rounded-xl retro-font text-[10px] z-50 hover:bg-black/80 pointer-events-auto border-2 border-white/20 active:scale-95"
        >
          {isPaused ? 'RESUME' : 'PAUSE'}
        </button>
      )}
    </div>
  );
};

export default App;
