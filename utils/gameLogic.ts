
import * as THREE from 'three';
import { KartSetup, KartStats, Character } from '../types';
import { KART_FRAMES, KART_WHEELS, KART_ENGINES, PHYSICS } from '../constants';

export const createTrackCurve = (points: {x: number, z: number}[]) => {
  const vectors = points.map(p => new THREE.Vector3(p.x, 0, p.z));
  return new THREE.CatmullRomCurve3(vectors, true);
};

export const getPointOnTrack = (t: number, curve: THREE.CatmullRomCurve3) => {
  const normalizedT = ((t % 1) + 1) % 1;
  return curve.getPointAt(normalizedT);
};

export const getTangentOnTrack = (t: number, curve: THREE.CatmullRomCurve3) => {
  const normalizedT = ((t % 1) + 1) % 1;
  return curve.getTangentAt(normalizedT);
};

export const isPointOnTrack = (pos: THREE.Vector3, curve: THREE.CatmullRomCurve3, width: number) => {
  let minDist = Infinity;
  let bestT = 0;
  const samples = 100;
  for(let i=0; i<=samples; i++) {
    const t = i/samples;
    const p = curve.getPointAt(t);
    const d = p.distanceTo(pos);
    if(d < minDist) {
      minDist = d;
      bestT = t;
    }
  }
  return { onTrack: minDist < width, t: bestT, distance: minDist };
};

const STORAGE_KEY = 'plushiekart_customizations_v2';

export const loadKartSetup = (): KartSetup | null => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    console.error("Failed to load setup", e);
    return null;
  }
};

export const saveKartSetup = (setup: KartSetup) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(setup));
  } catch (e) {
    console.error("Failed to save setup", e);
  }
};

export const calculateKartStats = (char: Character, setup: KartSetup): KartStats => {
  const frame = KART_FRAMES.find(f => f.id === setup.frameId) || KART_FRAMES[0];
  const wheels = KART_WHEELS.find(w => w.id === setup.wheelId) || KART_WHEELS[0];
  const engine = KART_ENGINES.find(e => e.id === setup.engineId) || KART_ENGINES[0];

  // Base Stats (0-10 scale)
  const baseSpeed = char.stats.speed;
  const baseAccel = char.stats.acceleration;
  const baseHandle = char.stats.handling;
  const baseWeight = char.stats.weight;
  const baseDrift = 2; // Base drift for everyone

  // Calculate sum (Components stats are 1-5 scale usually)
  // We normalize them so that a total stat of 10 is "Max"
  
  const totalSpeed = baseSpeed + (frame.stats.speed || 0) + (wheels.stats.speed || 0) + (engine.stats.speed || 0);
  const totalAccel = baseAccel + (frame.stats.acceleration || 0) + (wheels.stats.acceleration || 0) + (engine.stats.acceleration || 0);
  const totalHandle = baseHandle + (frame.stats.handling || 0) + (wheels.stats.handling || 0) + (engine.stats.handling || 0);
  const totalWeight = baseWeight + (frame.stats.weight || 0) + (wheels.stats.weight || 0) + (engine.stats.weight || 0);
  const totalDrift = baseDrift + (frame.stats.drift || 0) + (wheels.stats.drift || 0) + (engine.stats.drift || 0);

  return {
    speed: Math.max(1, Math.min(10, totalSpeed)),
    acceleration: Math.max(1, Math.min(10, totalAccel)),
    handling: Math.max(1, Math.min(10, totalHandle)),
    weight: Math.max(1, Math.min(10, totalWeight)),
    drift: Math.max(1, Math.min(10, totalDrift)),
  };
};

export const getPhysicsFromStats = (stats: KartStats) => {
  return {
    maxSpeed: PHYSICS.MAX_SPEED * (0.6 + (stats.speed / 10) * 0.8), // Range 0.6x to 1.4x
    accel: PHYSICS.ACCEL * (0.8 + (stats.acceleration / 10) * 0.4),
    steerSpeed: PHYSICS.STEER_SPEED * (0.8 + (stats.handling / 10) * 0.4),
    driftBonus: 1.0 + (stats.drift / 10) * 0.5,
    weight: stats.weight
  };
};
