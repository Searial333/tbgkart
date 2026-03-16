
import { Character, TrackData, KartFrame, KartWheel, KartEngine } from './types';

export const CHARACTERS: Character[] = [
  {
    id: 'teddy_ninja',
    name: 'Teddy Bear Guy',
    color: '#f59e0b',
    stats: { speed: 3, acceleration: 3, handling: 4, weight: 2 },
    image: 'https://picsum.photos/seed/teddy/200/200',
  },
  {
    id: 'sand_serpent',
    name: 'Dune Raider',
    color: '#92400e',
    stats: { speed: 2, acceleration: 4, handling: 2, weight: 4 },
    image: 'https://picsum.photos/seed/sand/200/200',
  },
  {
    id: 'steel_talon',
    name: 'Cyber Racer',
    color: '#374151',
    stats: { speed: 5, acceleration: 2, handling: 3, weight: 3 },
    image: 'https://picsum.photos/seed/steel/200/200',
  },
  {
    id: 'ice_shard',
    name: 'Frost Bite',
    color: '#a5f3fc',
    stats: { speed: 4, acceleration: 3, handling: 5, weight: 1 },
    image: 'https://picsum.photos/seed/ice/200/200',
  },
  {
    id: 'ninja_bear',
    name: 'Dark Ninja',
    color: '#312e81',
    stats: { speed: 4, acceleration: 4, handling: 4, weight: 2 },
    image: 'https://picsum.photos/seed/ninja/200/200',
  },
  {
    id: 'honey_bear',
    name: 'Honey Bear',
    color: '#fbbf24',
    stats: { speed: 2, acceleration: 5, handling: 3, weight: 3 },
    image: 'https://picsum.photos/seed/honey/200/200',
  },
];

export const KART_FRAMES: KartFrame[] = [
  {
    id: 'roadster_mk1',
    name: 'Standard Kart',
    type: 'FRAME',
    description: 'Balanced performance for all conditions.',
    stats: { speed: 2, acceleration: 2, handling: 3, drift: 2, weight: 2 },
    modelType: 'ROADSTER'
  },
  {
    id: 'dune_buggy',
    name: 'Pipe Frame',
    type: 'FRAME',
    description: 'Lightweight pipe frame with great acceleration.',
    stats: { speed: 1, acceleration: 4, handling: 4, drift: 3, weight: 1 },
    modelType: 'BUGGY'
  },
  {
    id: 'cyber_wedge',
    name: 'Aero Speeder',
    type: 'FRAME',
    description: 'Designed for top speed on straightaways.',
    stats: { speed: 5, acceleration: 1, handling: 2, drift: 2, weight: 3 },
    modelType: 'SPEEDER'
  },
  {
    id: 'titan_tank',
    name: 'Heavy Hauler',
    type: 'FRAME',
    description: 'Heavy chassis that can push others around.',
    stats: { speed: 4, acceleration: 1, handling: 1, drift: 4, weight: 5 },
    modelType: 'HEAVY' 
  },
  {
    id: 'hover_pod',
    name: 'Hover Pod',
    type: 'FRAME',
    description: 'Futuristic floating chassis with smooth handling.',
    stats: { speed: 3, acceleration: 3, handling: 5, drift: 5, weight: 1 },
    modelType: 'HOVER' 
  },
  {
    id: 'v_wing',
    name: 'V-Wing',
    type: 'FRAME',
    description: 'Aerodynamic wings provide stability at high speeds.',
    stats: { speed: 5, acceleration: 2, handling: 3, drift: 1, weight: 2 },
    modelType: 'WING' 
  }
];

export const KART_WHEELS: KartWheel[] = [
  {
    id: 'standard_tires',
    name: 'Standard',
    type: 'WHEEL',
    description: 'Reliable grip on most surfaces.',
    stats: { speed: 2, acceleration: 2, handling: 2, drift: 2, weight: 2 },
    modelType: 'STANDARD'
  },
  {
    id: 'slick_tires',
    name: 'Slick',
    type: 'WHEEL',
    description: 'High speed on tarmac, poor off-road.',
    stats: { speed: 4, acceleration: 2, handling: 3, drift: 1, weight: 2 },
    modelType: 'SLICK'
  },
  {
    id: 'monster_tires',
    name: 'Monster',
    type: 'WHEEL',
    description: 'Huge tires for off-road dominance.',
    stats: { speed: 1, acceleration: 1, handling: 2, drift: 4, weight: 4 },
    modelType: 'MONSTER'
  },
  {
    id: 'roller_tires',
    name: 'Roller',
    type: 'WHEEL',
    description: 'Tiny wheels for maximum acceleration.',
    stats: { speed: 1, acceleration: 5, handling: 4, drift: 3, weight: 1 },
    modelType: 'ROLLER'
  },
  {
    id: 'wooden_wheels',
    name: 'Wooden Wagon',
    type: 'WHEEL',
    description: 'Classic look, very lightweight but bumpy.',
    stats: { speed: 2, acceleration: 4, handling: 1, drift: 3, weight: 1 },
    modelType: 'WOOD'
  },
  {
    id: 'spiked_tires',
    name: 'Ice Spikes',
    type: 'WHEEL',
    description: 'Metal spikes for ultimate traction.',
    stats: { speed: 2, acceleration: 1, handling: 5, drift: 1, weight: 4 },
    modelType: 'SPIKED'
  }
];

export const KART_ENGINES: KartEngine[] = [
  {
    id: 'engine_100cc',
    name: '100cc Standard',
    type: 'ENGINE',
    description: 'A standard reliable engine.',
    stats: { speed: 2, acceleration: 2, handling: 2, drift: 2, weight: 2 },
    modelType: 'STANDARD_EXHAUST'
  },
  {
    id: 'engine_turbo',
    name: 'Turbo Charged',
    type: 'ENGINE',
    description: 'Sacrifices control for raw speed.',
    stats: { speed: 5, acceleration: 1, handling: 1, drift: 3, weight: 3 },
    modelType: 'TURBO_EXHAUST'
  },
  {
    id: 'engine_accel',
    name: 'Launch Motor',
    type: 'ENGINE',
    description: 'Quick off the line recovery.',
    stats: { speed: 1, acceleration: 5, handling: 3, drift: 2, weight: 1 },
    modelType: 'ACCEL_EXHAUST'
  },
  {
    id: 'engine_electric',
    name: 'Ion Drive',
    type: 'ENGINE',
    description: 'Silent running with instant torque.',
    stats: { speed: 3, acceleration: 5, handling: 3, drift: 2, weight: 4 },
    modelType: 'ELECTRIC'
  },
  {
    id: 'engine_v8',
    name: 'Big Block V8',
    type: 'ENGINE',
    description: 'Massive horsepower, massive weight.',
    stats: { speed: 5, acceleration: 2, handling: 1, drift: 5, weight: 5 },
    modelType: 'MUSCLE'
  }
];

export const TRACK_WIDTH = 14;

export const TRACKS: TrackData[] = [
  {
    id: 'sunny_plains',
    name: 'Sunny Plains',
    description: 'A classic loop through grassy hills.',
    theme: 'DEFAULT',
    difficulty: 'EASY',
    colors: { sky: 0x87ceeb, ground: 0x4ade80, road: 0x333333, wall: 0xef4444, fog: 0x87ceeb },
    points: [
      { x: 0, z: 0 }, { x: 60, z: 30 }, { x: 120, z: 0 }, { x: 140, z: -60 },
      { x: 120, z: -120 }, { x: 60, z: -140 }, { x: -60, z: -140 }, { x: -120, z: -120 },
      { x: -140, z: -60 }, { x: -120, z: 0 }, { x: -60, z: 30 },
    ]
  },
  {
    id: 'dust_devil',
    name: 'Dust Devil Canyon',
    description: 'Rugged desert terrain with winding paths.',
    theme: 'CANYON',
    difficulty: 'MEDIUM',
    colors: { sky: 0xffd700, ground: 0xd97706, road: 0x78350f, wall: 0x92400e, fog: 0xfde047 },
    points: [
       { x: 0, z: 0 }, { x: 80, z: 40 }, { x: 160, z: 0 }, { x: 180, z: -80 },
       { x: 100, z: -100 }, { x: 0, z: -50 }, { x: -100, z: -100 }, { x: -180, z: -50 },
       { x: -150, z: 50 }, { x: -80, z: 20 },
    ]
  },
  {
    id: 'steel_city',
    name: 'Steel City Circuit',
    description: 'High speed industrial track with tight turns.',
    theme: 'CITY',
    difficulty: 'HARD',
    colors: { sky: 0x111827, ground: 0x1f2937, road: 0x000000, wall: 0x3b82f6, fog: 0x111827 },
    points: [
      { x: 0, z: 0 }, { x: 200, z: 0 }, { x: 200, z: -50 }, { x: 50, z: -50 },
      { x: 50, z: -150 }, { x: 200, z: -150 }, { x: 200, z: -250 }, { x: -200, z: -250 },
      { x: -200, z: -100 }, { x: -50, z: -100 }, { x: -50, z: 0 },
    ]
  },
  {
    id: 'frostfang',
    name: 'Frostfang Forest',
    description: 'Slippery ice roads through a frozen forest.',
    theme: 'FOREST',
    difficulty: 'MEDIUM',
    colors: { sky: 0xe0f2fe, ground: 0xf0f9ff, road: 0xbae6fd, wall: 0xa5f3fc, fog: 0xcffafe },
    points: [
      { x: 0, z: 0 }, { x: 50, z: 80 }, { x: 150, z: 50 }, { x: 100, z: -50 },
      { x: 180, z: -150 }, { x: 0, z: -200 }, { x: -180, z: -150 }, { x: -100, z: -50 },
      { x: -150, z: 50 }, { x: -50, z: 80 },
    ]
  }
];

export const PHYSICS = {
  GRAVITY: -9.8,
  FRICTION: 0.98,
  STEER_SPEED: 0.028, 
  MAX_SPEED: 0.75, // Base max speed
  ACCEL: 0.018, // Base accel
  BOOST_FORCE: 0.035,
  BOOST_MAX_SPEED: 1.2,
  BOOST_DEPLETION_RATE: 0.8,
  BOOST_REGEN_RATE: 0.15,
  DRIFT_STEER_MULTIPLIER: 1.4,
  DRIFT_FRICTION_OFF: 0.995,
  DRIFT_MAX_ANGLE: 0.55,
  HIT_STUN_DURATION: 1500, 
};

export const ITEM_BOX_LOCATIONS = [
  0.1, 0.25, 0.45, 0.65, 0.85
];

export const COLOR_PALETTE = [
  0xef4444, // Red
  0xf97316, // Orange
  0xf59e0b, // Amber
  0x84cc16, // Lime
  0x22c55e, // Green
  0x06b6d4, // Cyan
  0x3b82f6, // Blue
  0x6366f1, // Indigo
  0xa855f7, // Purple
  0xd946ef, // Fuchsia
  0xf43f5e, // Rose
  0x1f2937, // Gray
  0xffffff, // White
  0x000000, // Black
  0x78350f, // Brown
];
