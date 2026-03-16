
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Character, RacerState, PowerUpType, TrackData, KartSetup, KartStats } from '../types';
import { PHYSICS, TRACK_WIDTH, CHARACTERS, ITEM_BOX_LOCATIONS, KART_FRAMES, KART_WHEELS, KART_ENGINES } from '../constants';
import { createTrackCurve, calculateKartStats, getPhysicsFromStats } from '../utils/gameLogic';
import { createKartGroup, createDriverModel } from '../utils/modelGenerators';

interface Props {
  selectedCharacter: Character;
  selectedSetup: KartSetup;
  selectedTrack: TrackData;
  onRaceUpdate: (racers: RacerState[]) => void;
  onRaceEnd: () => void;
  isPaused: boolean;
  countdownActive: boolean;
  touchInput: Record<string, boolean>;
  analogSteer?: number; 
}

interface Projectile {
  mesh: THREE.Group;
  velocity: THREE.Vector3;
  ownerId: string;
  life: number;
}

const createOptimizedWallGeometry = (curve: THREE.CatmullRomCurve3, offset: number) => {
    const segments = 600;
    const points = curve.getSpacedPoints(segments);
    const vertices: number[] = [];
    const thickness = offset > 0 ? 2.0 : -2.0; 
    
    for(let i=0; i<points.length-1; i++) {
        const p1 = points[i]; const p2 = points[i+1];
        const t1 = curve.getTangentAt(i/segments); const n1 = new THREE.Vector3(-t1.z, 0, t1.x).normalize();
        const t2 = curve.getTangentAt((i+1)/segments); const n2 = new THREE.Vector3(-t2.z, 0, t2.x).normalize();
        const bi1 = p1.clone().add(n1.clone().multiplyScalar(offset)); const bi2 = p2.clone().add(n2.clone().multiplyScalar(offset));
        const h1 = 2.5 + Math.abs(Math.sin(i * 0.1)) * 1.5; const h2 = 2.5 + Math.abs(Math.sin((i+1) * 0.1)) * 1.5;
        const ti1 = bi1.clone().add(new THREE.Vector3(0, h1, 0)); const ti2 = bi2.clone().add(new THREE.Vector3(0, h2, 0));
        const to1 = ti1.clone().add(n1.clone().multiplyScalar(thickness)); const to2 = ti2.clone().add(n2.clone().multiplyScalar(thickness));
        if (offset > 0) vertices.push(bi1.x, bi1.y, bi1.z, bi2.x, bi2.y, bi2.z, ti1.x, ti1.y, ti1.z, bi2.x, bi2.y, bi2.z, ti2.x, ti2.y, ti2.z, ti1.x, ti1.y, ti1.z, ti1.x, ti1.y, ti1.z, ti2.x, ti2.y, ti2.z, to1.x, to1.y, to1.z, ti2.x, ti2.y, ti2.z, to2.x, to2.y, to2.z, to1.x, to1.y, to1.z);
        else vertices.push(bi1.x, bi1.y, bi1.z, ti1.x, ti1.y, ti1.z, bi2.x, bi2.y, bi2.z, bi2.x, bi2.y, bi2.z, ti1.x, ti1.y, ti1.z, ti2.x, ti2.y, ti2.z, ti1.x, ti1.y, ti1.z, to1.x, to1.y, to1.z, ti2.x, ti2.y, ti2.z, ti2.x, ti2.y, ti2.z, to1.x, to1.y, to1.z, to2.x, to2.y, to2.z);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geo.computeVertexNormals(); return geo;
};

class ParticleSystem {
  mesh: THREE.InstancedMesh; dummy = new THREE.Object3D();
  particles: { pos: THREE.Vector3; vel: THREE.Vector3; life: number; maxLife: number; scale: number; color: THREE.Color; gravity: boolean }[] = [];
  constructor(scene: THREE.Scene) {
    const geometry = new THREE.TetrahedronGeometry(0.5); const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
    this.mesh = new THREE.InstancedMesh(geometry, material, 1000); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.mesh);
  }
  spawn(pos: THREE.Vector3, vel: THREE.Vector3, color: number, scale: number, life: number, gravity: boolean = false) { if (this.particles.length < 1000) this.particles.push({ pos: pos.clone(), vel: vel.clone(), life, maxLife: life, scale, color: new THREE.Color(color), gravity }); }
  explode(pos: THREE.Vector3, color: number, count: number = 20) { for(let i=0; i<count; i++) this.spawn(pos, new THREE.Vector3((Math.random()-0.5)*15, (Math.random())*15, (Math.random()-0.5)*15), color, 0.4 + Math.random() * 0.4, 1.0, true); }
  update(dt: number, camera: THREE.Camera) {
    let count = 0;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.life -= dt; if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      if (p.gravity) p.vel.y -= 30 * dt; p.pos.add(p.vel.clone().multiplyScalar(dt));
      this.dummy.position.copy(p.pos); this.dummy.rotation.x += dt * 4; this.dummy.rotation.z += dt * 3;
      this.dummy.scale.setScalar(p.scale * (p.life / p.maxLife)); this.dummy.updateMatrix();
      this.mesh.setMatrixAt(count, this.dummy.matrix); this.mesh.setColorAt(count, p.color); count++;
    }
    this.mesh.count = count; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

class MeshRibbonTail {
  segments: THREE.Vector3[] = []; prevSegments: THREE.Vector3[] = []; segmentCount = 14; segmentLength = 0.12; mesh: THREE.Mesh; gravity = new THREE.Vector3(0, -4.0, 0); 
  constructor(scene: THREE.Scene, color: number) {
    const geometry = new THREE.PlaneGeometry(0.12, 0.1 * this.segmentCount, 1, this.segmentCount - 1); const material = new THREE.MeshPhysicalMaterial({ color, side: THREE.DoubleSide, roughness: 0.5, flatShading: true });
    this.mesh = new THREE.Mesh(geometry, material); this.mesh.frustumCulled = false; this.mesh.castShadow = true; scene.add(this.mesh);
    for (let i = 0; i < this.segmentCount; i++) { this.segments.push(new THREE.Vector3()); this.prevSegments.push(new THREE.Vector3()); }
  }
  update(anchor: THREE.Vector3, kartQuaternion: THREE.Quaternion, speed: number, dt: number) {
    if (this.segments[0].lengthSq() === 0) { const back = new THREE.Vector3(0, 0, -1).applyQuaternion(kartQuaternion); for(let i = 0; i < this.segmentCount; i++) { const p = anchor.clone().add(back.clone().multiplyScalar(i * this.segmentLength)); this.segments[i].copy(p); this.prevSegments[i].copy(p); } }
    this.segments[0].copy(anchor); const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(kartQuaternion);
    const headwind = forward.clone().multiplyScalar(-speed * 6.0 * 45); const time = Date.now() * 0.001;
    for (let i = 1; i < this.segmentCount; i++) {
        const curr = this.segments[i]; const prev = this.prevSegments[i]; const vel = curr.clone().sub(prev).multiplyScalar(0.85); const forces = this.gravity.clone();
        forces.add(headwind).add(new THREE.Vector3(Math.sin(time * 24 + i * 1.2) * 0.4, Math.cos(time * 18 + i * 0.9) * 0.2, Math.sin(time * 20 + i * 1.0) * 0.1).multiplyScalar(0.4 + (speed * 2.5)));
        const next = curr.clone().add(vel).add(forces.multiplyScalar(dt * dt)); prev.copy(curr); curr.copy(next);
    }
    for (let k = 0; k < 6; k++) { for (let i = 1; i < this.segmentCount; i++) { const p1 = this.segments[i-1]; const p2 = this.segments[i]; const delta = p2.clone().sub(p1); const dist = delta.length(); if (dist > 0.001) { const diff = (dist - this.segmentLength) / dist; const correction = delta.multiplyScalar(diff); if (i === 1) p2.sub(correction); else { p1.add(correction.clone().multiplyScalar(0.4)); p2.sub(correction.clone().multiplyScalar(0.6)); } } } }
    const posAttr = this.mesh.geometry.attributes.position; const worldUp = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < this.segmentCount; i++) { const p = this.segments[i]; let tangent; if (i < this.segmentCount - 1) tangent = this.segments[i+1].clone().sub(p).normalize(); else tangent = p.clone().sub(this.segments[i-1]).normalize(); let side = new THREE.Vector3().crossVectors(tangent, worldUp).normalize(); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.multiplyScalar(0.06); posAttr.setXYZ(i * 2, p.x - side.x, p.y - side.y, p.z - side.z); posAttr.setXYZ(i * 2 + 1, p.x + side.x, p.y + side.y, p.z + side.z); }
    posAttr.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}

const createItemBox = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(3,3,3), new THREE.MeshPhysicalMaterial({color: 0xa5f3fc, transparent: true, opacity: 0.5}))); return g; };
const createBanana = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,1), new THREE.MeshStandardMaterial({color: 0xffff00}))); return g; };
const createRocket = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.ConeGeometry(0.3,1), new THREE.MeshStandardMaterial({color: 0xff0000}))); return g; };

const GameCanvas: React.FC<Props> = ({ selectedCharacter, selectedSetup, selectedTrack, onRaceUpdate, onRaceEnd, isPaused, countdownActive, touchInput, analogSteer = 0 }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const touchInputRef = useRef(touchInput);
  const analogSteerRef = useRef(analogSteer);

  useEffect(() => { touchInputRef.current = touchInput; }, [touchInput]);
  useEffect(() => { analogSteerRef.current = analogSteer; }, [analogSteer]);

  const gameRef = useRef<{
    scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer;
    racers: Map<string, THREE.Group>; ribbonTails: Map<string, MeshRibbonTail[]>;
    itemBoxes: THREE.Group[]; bananas: THREE.Group[]; rockets: Projectile[];
    curve: THREE.CatmullRomCurve3; keys: Record<string, boolean>; racerStates: RacerState[];
    particles: ParticleSystem;
    racerPhysics: Map<string, { hopY: number; hopVel: number; turnVel: number; laneOffset: number; stats: ReturnType<typeof getPhysicsFromStats> }>;
    startTime: number; raceEnded: boolean; prevItemPressed: boolean; prevJumpPressed: boolean;
  } | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(selectedTrack.colors.sky); scene.fog = new THREE.Fog(selectedTrack.colors.fog, 100, 500);
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 6000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true }); renderer.setSize(window.innerWidth, window.innerHeight); renderer.shadowMap.enabled = true;
    mountRef.current.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 0.7));
    const mainSun = new THREE.DirectionalLight(0xffffff, 2.5); mainSun.position.set(300, 500, 200); mainSun.castShadow = true; mainSun.shadow.mapSize.set(2048, 2048); scene.add(mainSun);

    const curve = createTrackCurve(selectedTrack.points);
    const roadMat = new THREE.MeshStandardMaterial({ color: selectedTrack.colors.road, roughness: 0.8 });
    const road = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, TRACK_WIDTH, 12, true), roadMat); road.scale.set(1, 0.01, 1); road.receiveShadow = true; scene.add(road);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshStandardMaterial({ color: selectedTrack.colors.ground })); ground.rotation.x = -Math.PI/2; ground.position.y = -1; scene.add(ground);
    scene.add(new THREE.Mesh(createOptimizedWallGeometry(curve, TRACK_WIDTH+2), new THREE.MeshStandardMaterial({color: selectedTrack.colors.wall})));
    scene.add(new THREE.Mesh(createOptimizedWallGeometry(curve, -(TRACK_WIDTH+2)), new THREE.MeshStandardMaterial({color: selectedTrack.colors.wall})));


    const racersMap = new Map<string, THREE.Group>();
    const ribbonTailsMap = new Map<string, MeshRibbonTail[]>();
    const racerStates: RacerState[] = [];
    const racerPhysics = new Map<string, { hopY: number; hopVel: number; turnVel: number; laneOffset: number; stats: ReturnType<typeof getPhysicsFromStats> }>();

    const createRacer = (char: Character, isPlayer: boolean) => {
      // For NPCs, randomize setup slightly for variety
      const setup = isPlayer ? selectedSetup : {
          frameId: KART_FRAMES[Math.floor(Math.random()*KART_FRAMES.length)].id,
          wheelId: KART_WHEELS[Math.floor(Math.random()*KART_WHEELS.length)].id,
          engineId: KART_ENGINES[Math.floor(Math.random()*KART_ENGINES.length)].id,
          colors: { primary: parseInt(char.color.replace('#','0x')), secondary: 0xffffff, detail: 0x333333 }
      };

      const calculatedStats = calculateKartStats(char, setup);
      const physicsParams = getPhysicsFromStats(calculatedStats);

      // USE NEW GENERATOR
      const g = createKartGroup(char, setup);
      
      const driver = createDriverModel(char);
      g.getObjectByName("driver_seat")?.add(driver);

      const shield = new THREE.Mesh(new THREE.SphereGeometry(2.5), new THREE.MeshPhysicalMaterial({color: 0x3b82f6, transparent: true, opacity: 0.3})); shield.visible = false; shield.name = 'shield_vfx'; g.add(shield);
      if (char.id === 'teddy_ninja') ribbonTailsMap.set(char.id, [new MeshRibbonTail(scene, 0x6d28a9), new MeshRibbonTail(scene, 0x6d28a9)]);
      
      const startT = isPlayer ? 0 : (racerStates.length + 1) * 0.025;
      const startPos = curve.getPointAt(startT); g.position.copy(startPos); g.lookAt(startPos.clone().add(curve.getTangentAt(startT)));
      scene.add(g);
      racersMap.set(char.id, g);
      racerStates.push({ 
        id: char.id, setup, stats: calculatedStats, position: { ...g.position }, rotation: g.rotation.y, speed: 0, lap: 1, progress: startT, isPlayer, rank: 1,
        currentItem: 'NONE', itemRouletteTime: 0, boostEnergy: 100, isShielded: false, raceTime: 0, isDrifting: false, driftDir: 0, driftAngle: 0, driftTime: 0, isHit: false, hitTimer: 0
      });
      racerPhysics.set(char.id, { hopY: 0, hopVel: 0, turnVel: 0, laneOffset: (Math.random() - 0.5) * (TRACK_WIDTH * 0.5), stats: physicsParams });
    };

    createRacer(selectedCharacter, true);
    CHARACTERS.filter(c => c.id !== selectedCharacter.id).forEach(c => createRacer(c, false));

    const itemBoxes: THREE.Group[] = []; ITEM_BOX_LOCATIONS.forEach(p => { const b = createItemBox(); b.position.copy(curve.getPointAt(p)).add(new THREE.Vector3(0,5,0)); scene.add(b); itemBoxes.push(b); });
    const particles = new ParticleSystem(scene);

    gameRef.current = {
      scene, camera, renderer, racers: racersMap, ribbonTails: ribbonTailsMap, itemBoxes, bananas: [], rockets: [], curve, keys: {}, racerStates, particles, racerPhysics, startTime: Date.now(), raceEnded: false, prevItemPressed: false, prevJumpPressed: false
    };
    
    // Input Handling
    const handleKeyDown = (e: KeyboardEvent) => { if(gameRef.current) gameRef.current.keys[e.code] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { if(gameRef.current) gameRef.current.keys[e.code] = false; };
    window.addEventListener('keydown', handleKeyDown); window.addEventListener('keyup', handleKeyUp);

    let frameId: number, lastTime = Date.now();
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (isPaused || !gameRef.current) { lastTime = Date.now(); return; }
      const dt = Math.min((Date.now() - lastTime) / 1000, 0.05); lastTime = Date.now();

      const { camera, racers, racerStates, scene, ribbonTails, particles, racerPhysics, bananas, rockets, itemBoxes } = gameRef.current;
      const gp = navigator.getGamepads()[0];
      // Reuse existing input logic
      const activeInputs = {
        up: gameRef.current.keys['ArrowUp'] || gameRef.current.keys['KeyW'] || gp?.buttons?.[7]?.pressed || touchInputRef.current['UP'] || touchInputRef.current['GAS'],
        down: gameRef.current.keys['ArrowDown'] || gameRef.current.keys['KeyS'] || gp?.buttons?.[6]?.pressed || touchInputRef.current['DOWN'],
        left: gameRef.current.keys['ArrowLeft'] || gameRef.current.keys['KeyA'] || (gp?.axes[0]??0) < -0.3 || touchInputRef.current['LEFT'],
        right: gameRef.current.keys['ArrowRight'] || gameRef.current.keys['KeyD'] || (gp?.axes[0]??0) > 0.3 || touchInputRef.current['RIGHT'],
        boost: gameRef.current.keys['Space'] || gp?.buttons?.[0]?.pressed || touchInputRef.current['BOOST'],
        drift: gameRef.current.keys['ShiftLeft'] || touchInputRef.current['DRIFT']
      };

      const pState = racerStates.find(s => s.isPlayer)!;
      const pKart = racers.get(pState.id)!;
      const pPhys = racerPhysics.get(pState.id)!;
      
      // Update Physics using calculated stats
      if (!countdownActive) {
          const maxSpeed = pPhys.stats.maxSpeed;
          const accel = pPhys.stats.accel;
          
          if (!pState.isHit) {
            if (activeInputs.up) pState.speed += accel; else pState.speed *= 0.98;
            pState.speed = Math.max(-0.2, Math.min(pState.speed, maxSpeed * (activeInputs.boost ? 1.5 : 1.0)));
            
            // Steering
            let steer = 0;
            if (analogSteerRef.current && Math.abs(analogSteerRef.current)>0.1) steer = analogSteerRef.current;
            else steer = (activeInputs.left ? 1 : 0) + (activeInputs.right ? -1 : 0);
            
            // Drift logic
            if (activeInputs.drift && pState.speed > 0.3) {
                 if(!pState.isDrifting) { pState.isDrifting = true; pState.driftDir = steer || (pState.driftAngle > 0 ? 1 : -1); pPhys.hopVel = 8; }
            } else { pState.isDrifting = false; pState.driftDir = 0; pState.driftAngle *= 0.9; }

            const steerSpeed = pPhys.stats.steerSpeed * (pState.isDrifting ? 1.5 : 1.0);
            pKart.rotation.y += steer * steerSpeed;
            
            // Move
            const dir = new THREE.Vector3(0,0,1).applyQuaternion(pKart.quaternion);
            if(pState.isDrifting) dir.applyAxisAngle(new THREE.Vector3(0,1,0), pState.driftAngle);
            pKart.position.add(dir.multiplyScalar(pState.speed * dt * 60));
            
            // Track Constrain (Simplified)
            let minDist = Infinity, bestT = 0;
            for(let i=0; i<50; i++) {
                const t = (pState.progress + (i-25)*0.005 + 1) % 1;
                const d = curve.getPointAt(t).distanceTo(pKart.position);
                if(d < minDist) { minDist = d; bestT = t; }
            }
            if(minDist > TRACK_WIDTH) { pState.speed *= 0.95; const push = curve.getPointAt(bestT).sub(pKart.position).normalize(); pKart.position.add(push.multiplyScalar(0.5)); }
            const prevP = pState.progress; pState.progress = bestT;
            if (prevP > 0.9 && pState.progress < 0.1) { pState.lap++; if (pState.lap > 3) { gameRef.current.raceEnded = true; onRaceEnd(); } }
          }
      }
      
      // Update visuals
      racerStates.forEach(rs => {
         const k = racers.get(rs.id)!; const phys = racerPhysics.get(rs.id)!;
         phys.hopY += phys.hopVel * dt; phys.hopVel -= 25.0 * dt; if (phys.hopY < 0) { phys.hopY = 0; phys.hopVel = 0; }
         k.position.y = phys.hopY + Math.sin(Date.now() * 0.005) * 0.05;

         // -- ANIMATIONS --

         // 1. Wheel Spinning
         ['wheel_0', 'wheel_1', 'wheel_2', 'wheel_3'].forEach(name => {
             const knuckle = k.getObjectByName(name);
             if (knuckle) {
                 const axle = knuckle.getObjectByName('axle');
                 if (axle) axle.rotation.x -= rs.speed * 1.5; // Negative rotation for forward movement along -Z
             }
         });
         
         // 2. Steering
         const steerTarget = (rs.isDrifting ? -rs.driftDir : (rs.id === pState.id && analogSteerRef.current ? -analogSteerRef.current : 0)) * 0.6;
         ['wheel_0', 'wheel_1'].forEach(name => {
             const knuckle = k.getObjectByName(name);
             if (knuckle) knuckle.rotation.y = THREE.MathUtils.lerp(knuckle.rotation.y, steerTarget, 0.2);
         });
         const sw = k.getObjectByName("steering_wheel");
         if(sw) sw.rotation.z = THREE.MathUtils.lerp(sw.rotation.z, -steerTarget * 2, 0.2);

         // 3. Driver Head Tracking & Mask Physics
         const head = k.getObjectByName("head");
         if(head) {
             head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, steerTarget * 0.8, 0.1);
             
             // Animated Mask Tails for Teddy Ninja
             const tail1 = head.getObjectByName("mask_tail_1");
             const tail2 = head.getObjectByName("mask_tail_2");
             
             if(tail1 && tail2) {
                 const wind = rs.speed * 3.0;
                 // Base X rotation makes them hang down-back. Wind pushes them further back (positive rotation).
                 tail1.rotation.x = 0.5 + Math.sin(Date.now() * 0.02) * 0.2 * wind + (wind * 0.5); 
                 tail1.rotation.z = 0.2 + Math.cos(Date.now() * 0.015) * 0.1 * wind;
                 
                 tail2.rotation.x = 0.6 + Math.sin(Date.now() * 0.02 + 1) * 0.2 * wind + (wind * 0.4);
                 tail2.rotation.z = -0.2 + Math.cos(Date.now() * 0.02) * 0.1 * wind;
             }
         }

         // 4. Chassis Suspension/Roll/Rumble
         const chassis = k.getObjectByName('chassis');
         if (chassis) {
             const targetRoll = (rs.isDrifting ? -rs.driftDir : 0) * 0.15;
             chassis.rotation.z = THREE.MathUtils.lerp(chassis.rotation.z, targetRoll, 0.1);
             const targetPitch = rs.speed * 0.05;
             chassis.rotation.x = THREE.MathUtils.lerp(chassis.rotation.x, -targetPitch, 0.1);
             if(rs.speed > 0) chassis.position.y = (Math.random() - 0.5) * 0.02 * rs.speed;
         }

         // 5. Engine Fan Spinning
         const fan = k.getObjectByName("engine_fan");
         if(fan) fan.rotation.z += 0.2 + (rs.speed * 0.5);

         // 6. Exhaust Vibration
         const exhaust = k.getObjectByName("exhaust_shake");
         if(exhaust) {
             exhaust.position.x = (Math.random() - 0.5) * 0.05 * (rs.speed + 0.2);
             exhaust.position.y = (Math.random() - 0.5) * 0.05 * (rs.speed + 0.2);
         }

         const tails = ribbonTails.get(rs.id);
         if (tails) {
             const knot = k.position.clone().add(new THREE.Vector3(0, 2.2, -0.9).applyQuaternion(k.quaternion));
             tails[0].update(knot.clone().add(new THREE.Vector3(-0.02, 0, 0.05).applyQuaternion(k.quaternion)), k.quaternion, rs.speed, dt);
             tails[1].update(knot.clone().add(new THREE.Vector3(0.02, 0, 0.05).applyQuaternion(k.quaternion)), k.quaternion, rs.speed, dt);
         }
         rs.position = { ...k.position };
      });
      
      camera.position.lerp(pKart.position.clone().add(new THREE.Vector3(0, 8.5, -16).applyQuaternion(pKart.quaternion)), 0.1);
      camera.lookAt(pKart.position.clone().add(new THREE.Vector3(0, 3, 10)));
      renderer.render(scene, camera);
      onRaceUpdate([...racerStates]);
    };
    animate();
    const handleResize = () => { camera.aspect = window.innerWidth/window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); };
    window.addEventListener('resize', handleResize);
    return () => { cancelAnimationFrame(frameId); window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); window.removeEventListener('resize', handleResize); if (mountRef.current) mountRef.current.removeChild(renderer.domElement); };
  }, [selectedCharacter, selectedSetup, selectedTrack, isPaused, countdownActive]);
  
  return <div ref={mountRef} className="w-full h-full" />;
};
export default GameCanvas;
