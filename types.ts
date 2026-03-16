
export type GameState = 'MENU' | 'SELECT' | 'CUSTOMIZE' | 'TRACK_SELECT' | 'RACING' | 'RESULTS' | 'COUNTDOWN';

export type PowerUpType = 'NONE' | 'BOOST' | 'SHIELD' | 'BANANA' | 'ROCKET';

export interface Character {
  id: string;
  name: string;
  color: string;
  stats: {
    speed: number;
    acceleration: number;
    handling: number;
    weight: number;
  };
  image: string;
}

export interface KartStats {
  speed: number;
  acceleration: number;
  handling: number;
  drift: number;
  weight: number;
}

export interface KartComponent {
  id: string;
  name: string;
  description: string;
  stats: Partial<KartStats>; // Stat modifiers
  modelType: string; // Used for 3D generation mapping
  cost?: number;
}

export interface KartFrame extends KartComponent {
  type: 'FRAME';
}

export interface KartWheel extends KartComponent {
  type: 'WHEEL';
}

export interface KartEngine extends KartComponent {
  type: 'ENGINE';
}

export interface KartSetup {
  frameId: string;
  wheelId: string;
  engineId: string;
  colors: {
    primary: number;
    secondary: number;
    detail: number;
  };
}

export interface TrackData {
  id: string;
  name: string;
  description: string;
  theme: 'DEFAULT' | 'CANYON' | 'CITY' | 'FOREST';
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  points: {x: number, z: number}[];
  colors: {
    sky: number;
    ground: number;
    road: number;
    wall: number;
    fog: number;
  };
}

export interface RacerState {
  id: string;
  setup: KartSetup;
  stats: KartStats; // Final calculated stats
  position: { x: number; y: number; z: number };
  rotation: number;
  speed: number;
  lap: number;
  progress: number;
  isPlayer: boolean;
  rank: number;
  currentItem: PowerUpType;
  itemRouletteTime: number; 
  boostEnergy: number; 
  isShielded: boolean;
  raceTime: number; 
  isDrifting: boolean;
  driftDir: number; 
  driftAngle: number;
  driftTime: number; 
  isHit: boolean;
  hitTimer: number;
}

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}
