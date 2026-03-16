
import * as THREE from 'three';
import { Character, KartSetup } from '../types';
import { KART_FRAMES, KART_WHEELS, KART_ENGINES } from '../constants';

// -- MATERIALS --
const materials = {
  paint: (color: number) => new THREE.MeshPhysicalMaterial({ 
    color, 
    metalness: 0.4, 
    roughness: 0.2, 
    clearcoat: 1.0, 
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.5 
  }),
  chrome: new THREE.MeshStandardMaterial({ 
    color: 0xffffff, 
    roughness: 0.05, 
    metalness: 1.0, 
    envMapIntensity: 2.0 
  }),
  rubber: new THREE.MeshStandardMaterial({ 
    color: 0x222222, 
    roughness: 0.9, 
    metalness: 0.1,
    flatShading: false 
  }),
  rubberTread: new THREE.MeshStandardMaterial({ 
    color: 0x1a1a1a, 
    roughness: 1.0 
  }),
  glass: new THREE.MeshPhysicalMaterial({ 
    color: 0xa5f3fc, 
    transmission: 0.8, 
    opacity: 0.6, 
    transparent: true, 
    roughness: 0.1, 
    metalness: 0.1 
  }),
  glow: new THREE.MeshBasicMaterial({ color: 0x00ffff }),
  steel: new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.4, metalness: 0.8 }),
  plastic: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xffd700, roughness: 0.3, metalness: 0.9 }),
  lightWhite: new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffee, emissiveIntensity: 2.0 }),
  lightRed: new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff0000, emissiveIntensity: 3.0 }),
  carbon: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4, metalness: 0.3, bumpScale: 0.02 }),
  seat: new THREE.MeshStandardMaterial({ color: 0x202020, roughness: 0.9 }),
  // New High-Fidelity Materials
  plush: (color: string) => new THREE.MeshStandardMaterial({ 
    color: color, 
    roughness: 1.0, 
    bumpScale: 0.05 // Simulate fabric weave
  }),
  plushLight: new THREE.MeshStandardMaterial({ color: 0xffeebb, roughness: 1.0 }),
  buttonEye: new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.1, clearcoat: 1.0 }),
  ninjaPurple: new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.9, side: THREE.DoubleSide }), // Violet-600
};

// -- HELPERS --

const createSpringGeometry = (radius: number, height: number, turns: number) => {
    const points = [];
    for(let i=0; i<=turns*10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(angle)*radius, (i/(turns*10))*height, Math.sin(angle)*radius));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, turns*10, radius*0.2, 8, false);
};

const createWheelMesh = (setup: KartSetup, radius: number, width: number, isFront: boolean) => {
  const group = new THREE.Group();
  const wheelType = KART_WHEELS.find(w => w.id === setup.wheelId)?.modelType || 'STANDARD';
  const rimColor = setup.colors.detail;
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.6, roughness: 0.4 });

  let tireGeo;
  
  // Tire Geometry - Ensure X-Axis Alignment (Axle)
  // Positive X is "Outward" face
  
  if (wheelType === 'MONSTER') {
      tireGeo = new THREE.TorusGeometry(radius, width * 0.6, 24, 48);
      // Treads
      const treadGeo = new THREE.BoxGeometry(width * 1.3, radius * 0.15, radius * 0.3);
      const treadCount = 16;
      for(let i=0; i<treadCount; i++) {
        const t = new THREE.Mesh(treadGeo, materials.rubberTread);
        const angle = (i/treadCount) * Math.PI * 2;
        // Position on YZ circle
        t.position.set(0, Math.cos(angle)*(radius), Math.sin(angle)*(radius));
        // Rotate to match tangent, plus alternating angle
        t.rotation.x = -angle + (i%2 === 0 ? 0.2 : -0.2); 
        group.add(t);
      }
  } else if (wheelType === 'SLICK') {
      tireGeo = new THREE.CylinderGeometry(radius, radius, width, 48);
      tireGeo.rotateZ(Math.PI/2);
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.005, 0.02, 16, 64), new THREE.MeshBasicMaterial({color: 0xffff00}));
      // Rotate stripe to match YZ plane
      stripe.rotateY(Math.PI/2);
      group.add(stripe);
  } else if (wheelType === 'WOOD') {
      tireGeo = new THREE.CylinderGeometry(radius, radius, width * 0.8, 24);
      tireGeo.rotateZ(Math.PI/2);
      const band = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.05, 8, 32), materials.steel);
      band.rotateY(Math.PI/2);
      group.add(band);
  } else {
      // Standard rounded tire
      tireGeo = new THREE.TorusGeometry(radius * 0.85, width * 0.5, 16, 32);
      const groove = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.86, 0.02, 8, 32), materials.rubberTread);
      // Torus defaults to XY plane. Rotate to YZ plane.
      // tireGeo is rotated later on mesh creation for non-cylinders
      groove.rotateY(Math.PI/2);
      group.add(groove);
  }

  const finalTireMat = wheelType === 'WOOD' 
    ? new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9, map: null }) 
    : materials.rubber;

  const tireMesh = new THREE.Mesh(tireGeo, finalTireMat);
  // Torus geometries need 90 deg Y rotation to face X axis
  if (wheelType !== 'SLICK' && wheelType !== 'WOOD') tireMesh.rotateY(Math.PI/2); 
  group.add(tireMesh);

  // Rim / Hubcap (Details on Positive X side)
  if (wheelType === 'WOOD') {
      const spokeGeo = new THREE.BoxGeometry(radius*1.6, width*0.1, width*0.1);
      const spoke1 = new THREE.Mesh(spokeGeo, materials.steel);
      const spoke2 = spoke1.clone(); spoke2.rotation.x = Math.PI/2;
      group.add(spoke1, spoke2);
  } else {
      const rimGeo = new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, width * 0.6, 24);
      rimGeo.rotateZ(Math.PI/2);
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      group.add(rimMesh);
      
      // Lug nuts - Offset to +X
      const nutGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.1, 6);
      const boltCount = 5;
      for(let i=0; i<boltCount; i++) {
          const nut = new THREE.Mesh(nutGeo, materials.chrome);
          const a = (i/boltCount) * Math.PI * 2;
          nut.position.set(width * 0.35, Math.cos(a)*radius*0.3, Math.sin(a)*radius*0.3);
          nut.rotation.z = Math.PI/2;
          group.add(nut);
      }

      // Center cap
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, width * 0.7, 16), materials.chrome);
      cap.rotation.z = Math.PI/2;
      group.add(cap);
  }

  if (wheelType === 'SPIKED') {
      const spikeGeo = new THREE.ConeGeometry(0.06, 0.25, 8);
      for(let i=0; i<12; i++) {
          const s = new THREE.Mesh(spikeGeo, materials.chrome);
          const angle = (i/12) * Math.PI * 2;
          s.position.set(0, Math.cos(angle)*(radius+0.1), Math.sin(angle)*(radius+0.1));
          s.rotation.x = -angle;
          group.add(s);
      }
  }

  return group;
};

// -- MAIN GENERATOR --
export const createKartGroup = (char: Character, setup: KartSetup) => {
  const root = new THREE.Group();
  
  // 1. CHASSIS GROUP
  const chassis = new THREE.Group();
  chassis.name = "chassis";
  root.add(chassis);

  const frameType = KART_FRAMES.find(f => f.id === setup.frameId)?.modelType || 'ROADSTER';
  const mainPaint = materials.paint(setup.colors.primary);
  const secPaint = materials.paint(setup.colors.secondary);
  const seatMat = materials.seat;

  // -- DRIVER SEAT CONTAINER --
  const driverSeat = new THREE.Group();
  driverSeat.name = "driver_seat";
  chassis.add(driverSeat);

  // -- STEERING COLUMN CONTAINER --
  const swGroup = new THREE.Group();
  swGroup.name = "steering_column";
  chassis.add(swGroup);

  // FRAME GENERATION
  if (frameType === 'BUGGY') {
      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 2.6), materials.plastic);
      floor.position.y = 0.35;
      chassis.add(floor);

      const cagePath = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.55, 0.3, 1.1), new THREE.Vector3(-0.55, 1.4, 0.3), new THREE.Vector3(-0.55, 1.4, -0.5), new THREE.Vector3(-0.55, 0.8, -1.2),
          new THREE.Vector3(0.55, 0.8, -1.2), new THREE.Vector3(0.55, 1.4, -0.5), new THREE.Vector3(0.55, 1.4, 0.3), new THREE.Vector3(0.55, 0.3, 1.1)
      ]);
      const cage = new THREE.Mesh(new THREE.TubeGeometry(cagePath, 32, 0.05, 8, false), secPaint);
      chassis.add(cage);

      const seatBottom = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.15, 0.7), seatMat);
      seatBottom.position.set(0, 0.45, 0.2);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.15), seatMat);
      seatBack.position.set(0, 0.8, 0.6);
      seatBack.rotation.x = -0.2;
      chassis.add(seatBottom, seatBack);

      const engineMount = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.2, 0.6), materials.steel);
      engineMount.position.set(0, 0.4, 1.2);
      chassis.add(engineMount);

      const springGeo = createSpringGeometry(0.1, 0.6, 5);
      const springMesh = new THREE.Mesh(springGeo, materials.steel);
      [-0.45, 0.45].forEach(x => {
          [-1.1, 1.1].forEach(z => {
              const s = springMesh.clone();
              s.position.set(x, 0.3, z);
              chassis.add(s);
          });
      });

      driverSeat.position.set(0, 0.5, 0.2); 
      swGroup.position.set(0, 0.9, -0.4);
      swGroup.rotation.x = -0.3;

  } else if (frameType === 'SPEEDER') {
      const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 3.8, 12), mainPaint);
      fuselage.rotation.x = Math.PI/2;
      fuselage.position.set(0, 0.45, 0);
      
      const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.4, 1.0), materials.plastic);
      cockpit.position.set(0, 0.6, 0.1);
      
      const lPod = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 1.8), secPaint);
      lPod.position.set(-0.75, 0.5, 0.3);
      const rPod = lPod.clone();
      rPod.position.set(0.75, 0.5, 0.3);

      const ventGeo = new THREE.BoxGeometry(0.4, 0.3, 0.1);
      const vent = new THREE.Mesh(ventGeo, materials.glow);
      vent.position.set(-0.75, 0.5, 1.21);
      const ventR = vent.clone(); ventR.position.set(0.75, 0.5, 1.21);
      chassis.add(vent, ventR);
      
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.6), mainPaint);
      wing.position.set(0, 1.0, 1.6);
      const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.4), materials.carbon);
      strutL.position.set(0.6, 0.7, 1.6); strutL.rotation.z = -0.2;
      const strutR = strutL.clone(); strutR.position.set(-0.6, 0.7, 1.6); strutR.rotation.z = 0.2;

      chassis.add(fuselage, cockpit, lPod, rPod, wing, strutL, strutR);

      driverSeat.position.set(0, 0.6, 0.1);
      swGroup.position.set(0, 0.85, -0.4);
      swGroup.rotation.x = -0.2;

  } else if (frameType === 'HEAVY') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 3.4), mainPaint);
      base.position.y = 0.6; 
      
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 1.5), secPaint);
      cab.position.set(0, 1.2, 0.5);
      
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.6), seatMat);
      seat.position.set(0, 0.95, 0.6);
      
      const grill = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 0.2), materials.steel);
      grill.position.set(0, 0.7, -1.7);
      for(let i=0; i<6; i++) {
        const r = new THREE.Mesh(new THREE.SphereGeometry(0.05), materials.chrome);
        r.position.set(-0.8 + i*0.32, 0.9, -1.6); chassis.add(r);
      }
      
      chassis.add(base, cab, seat, grill);

      driverSeat.position.set(0, 1.0, 0.6);
      swGroup.position.set(0, 1.3, 0.1);
      swGroup.rotation.x = -0.2;

  } else if (frameType === 'HOVER') {
      const diskLower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.8, 0.5, 16), mainPaint);
      diskLower.position.y = 0.4;
      const diskUpper = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.4, 0.3, 16), secPaint);
      diskUpper.position.y = 0.8;
      
      const cockpit = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.5, 0.5, 16), materials.plastic);
      cockpit.position.y = 0.8;
      
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.05, 8, 32), materials.glow);
      ring.rotation.x = Math.PI/2; ring.position.y = 0.65;
      
      chassis.add(diskLower, diskUpper, cockpit, ring);
      
      driverSeat.position.set(0, 0.8, 0);
      swGroup.position.set(0, 1.1, -0.5);
      swGroup.rotation.x = -0.4;

  } else {
      // ROADSTER
      const bodyBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 3.2), mainPaint);
      bodyBase.position.y = 0.4;
      
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 1.4), mainPaint);
      sideL.position.set(-0.525, 0.8, 0.1);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 1.4), mainPaint);
      sideR.position.set(0.525, 0.8, 0.1);
      
      const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 1.0), mainPaint);
      rearDeck.position.set(0, 0.8, 1.2);
      
      const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 32, 1, false, 0, Math.PI), mainPaint);
      nose.rotation.z = Math.PI/2; nose.rotation.y = Math.PI/2; 
      nose.position.set(0, 0.5, -1.6);

      const stripeGeo = new THREE.BoxGeometry(0.25, 0.02, 1.4);
      const stripe = new THREE.Mesh(stripeGeo, secPaint);
      stripe.position.set(0, 1.21, -1.6);
      nose.add(stripe);
      
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.8), seatMat);
      seat.position.set(0, 0.6, 0.2); 
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.15), seatMat);
      seatBack.position.set(0, 0.9, 0.65);
      seatBack.rotation.x = -0.15;
      
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 0.1), materials.glass);
      windshield.position.set(0, 0.95, -0.5);
      windshield.rotation.x = -0.3;

      chassis.add(bodyBase, sideL, sideR, rearDeck, nose, seat, seatBack, windshield);
      
      driverSeat.position.set(0, 0.6, 0.2);
      swGroup.position.set(0, 0.9, -0.3);
      swGroup.rotation.x = -0.3;
  }

  // Steering Wheel
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 12), materials.plastic);
  sw.name = "steering_wheel";
  swGroup.add(sw);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6), materials.steel);
  col.rotation.x = Math.PI/2; col.position.z = 0.3;
  swGroup.add(col);

  // -- LIGHTS --
  if (frameType !== 'HOVER') {
    const headlightGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 16);
    const hlL = new THREE.Mesh(headlightGeo, materials.lightWhite);
    hlL.rotation.x = Math.PI/2; hlL.position.set(-0.5, 0.6, -1.6);
    const hlR = hlL.clone(); hlR.position.set(0.5, 0.6, -1.6);
    
    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.1), materials.lightRed);
    tlL.position.set(-0.6, 0.6, 1.6);
    const tlR = tlL.clone(); tlR.position.set(0.6, 0.6, 1.6);
    
    chassis.add(hlL, hlR, tlL, tlR);
  }

  // -- ENGINE --
  const engineType = KART_ENGINES.find(e => e.id === setup.engineId)?.modelType || 'STANDARD';
  const engineGroup = new THREE.Group();
  engineGroup.position.set(0, 0.6, 1.4);
  chassis.add(engineGroup);

  const exhaustShake = new THREE.Group();
  exhaustShake.name = "exhaust_shake";
  engineGroup.add(exhaustShake);

  if (engineType === 'TURBO_EXHAUST') {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.35, 0.8), materials.steel);
      pipe.rotation.x = Math.PI/2; pipe.position.set(0.4, 0.2, 0.4);
      const pipe2 = pipe.clone(); pipe2.position.set(-0.4, 0.2, 0.4);
      exhaustShake.add(pipe, pipe2);
  } else if (engineType === 'MUSCLE') {
      const blower = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.8), materials.chrome);
      blower.position.y = 0.4;
      const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 12, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({color: 0xaa0000}));
      intake.rotation.z = Math.PI/2; intake.position.y = 0.7;
      engineGroup.add(blower, intake);
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.0), materials.chrome);
      sp.rotation.z = Math.PI/2; sp.position.set(0, -0.2, 0.2);
      exhaustShake.add(sp);
  } else if (engineType === 'ELECTRIC') {
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.8, 16), new THREE.MeshStandardMaterial({color: 0x222222}));
      coil.rotation.z = Math.PI/2;
      const rings = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 16), materials.glow);
      rings.rotation.y = Math.PI/2;
      engineGroup.add(coil, rings);
  } else {
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.6), materials.steel);
      exhaust.rotation.x = Math.PI/2; exhaust.position.set(0.5, 0, 0.5);
      const e2 = exhaust.clone(); e2.position.set(-0.5, 0, 0.5);
      exhaustShake.add(exhaust, e2);
      
      const fanGeo = new THREE.BoxGeometry(0.05, 0.6, 0.1);
      const fan = new THREE.Mesh(fanGeo, materials.plastic);
      const fan2 = fan.clone(); fan2.rotation.z = Math.PI/2;
      const fanGroup = new THREE.Group();
      fanGroup.name = "engine_fan";
      fanGroup.add(fan, fan2);
      fanGroup.position.set(0, 0.3, -0.45);
      engineGroup.add(fanGroup);
  }

  // 2. WHEELS
  if (frameType === 'HOVER') {
     [-0.8, 0.8].forEach(x => { [-1, 1].forEach(z => {
         const t = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.1, 0.4), materials.steel);
         t.position.set(x, 0.2, z); chassis.add(t);
         const g = new THREE.Mesh(new THREE.SphereGeometry(0.15), materials.glow);
         g.position.set(0, -0.2, 0); t.add(g);
     })});
     return root;
  }

  let fZ = -1.2, rZ = 1.2, wX = 1.1; 
  if (frameType === 'BUGGY') { fZ = -1.3; rZ = 1.3; wX = 1.3; }
  if (frameType === 'SPEEDER') { fZ = -1.5; rZ = 1.4; wX = 0.9; }
  if (frameType === 'HEAVY') { fZ = -1.4; rZ = 1.4; wX = 1.5; }

  const wheelData = KART_WHEELS.find(w => w.id === setup.wheelId);
  const wheelType = wheelData?.modelType || 'STANDARD';
  const wheelScale = wheelType === 'MONSTER' ? 1.4 : (wheelType === 'ROLLER' ? 0.6 : 1.0);
  const wheelY = wheelScale * 0.45; 
  const wheelW = wheelScale * 0.4;

  const positions = [
    { name: 'wheel_0', x: -wX, z: fZ, isFront: true }, 
    { name: 'wheel_1', x: wX, z: fZ, isFront: true },  
    { name: 'wheel_2', x: -wX, z: rZ, isFront: false },
    { name: 'wheel_3', x: wX, z: rZ, isFront: false }, 
  ];

  positions.forEach(pos => {
      const armStart = new THREE.Vector3(pos.x > 0 ? 0.4 : -0.4, 0.3, pos.z);
      const armEnd = new THREE.Vector3(pos.x, wheelY, pos.z);
      const armLen = armStart.distanceTo(armEnd);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, armLen), materials.steel);
      arm.position.copy(armStart.clone().lerp(armEnd, 0.5));
      arm.lookAt(armEnd);
      arm.rotateX(Math.PI/2);
      chassis.add(arm);

      const knuckle = new THREE.Group();
      knuckle.name = pos.name; 
      knuckle.position.set(pos.x, wheelY, pos.z);

      const axle = new THREE.Group();
      axle.name = "axle"; 
      knuckle.add(axle);

      const mesh = createWheelMesh(setup, 0.5 * wheelScale, wheelW, pos.isFront);
      
      // FLIP LEFT WHEELS to face outwards
      if (pos.x < 0) {
        mesh.rotation.y = Math.PI; 
      }
      // Right wheels are already facing +X (Outwards) by default creation

      axle.add(mesh);
      root.add(knuckle);
  });

  return root;
};

// -- HIGH FIDELITY DRIVER GENERATOR --
export const createDriverModel = (char: Character) => {
  const group = new THREE.Group();
  group.scale.setScalar(0.65); 

  if (char.id === 'teddy_ninja') {
      const fur = materials.plush(char.color);
      const lightFur = materials.plushLight;
      const eyeMat = materials.buttonEye;
      const maskMat = materials.ninjaPurple;

      const headGroup = new THREE.Group();
      headGroup.name = "head";
      headGroup.position.y = 0.55;

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 32), fur);
      headGroup.add(head);

      // Purple Ninja Mask (Donatello Style)
      // Wrapped around head at eye level
      const maskGeo = new THREE.CylinderGeometry(0.61, 0.61, 0.18, 32, 1, true);
      const mask = new THREE.Mesh(maskGeo, maskMat);
      mask.position.y = 0.1; 
      headGroup.add(mask);

      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 24), lightFur);
      snout.scale.z = 0.8;
      snout.position.set(0, -0.12, 0.5);
      headGroup.add(snout);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08), eyeMat);
      nose.scale.set(1.2, 0.8, 1);
      nose.position.set(0, -0.02, 0.72);
      headGroup.add(nose);

      // Eyes ON TOP of mask
      [-0.2, 0.2].forEach(x => {
          const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16), eyeMat);
          eye.rotation.x = Math.PI/2;
          eye.position.set(x, 0.1, 0.61); 
          const hole = new THREE.Mesh(new THREE.CircleGeometry(0.015, 6), new THREE.MeshBasicMaterial({color: 0x333333}));
          hole.position.z = 0.021;
          eye.add(hole);
          headGroup.add(eye);
      });

      [-0.45, 0.45].forEach(x => {
          const earGroup = new THREE.Group();
          earGroup.position.set(x, 0.45, 0);
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 24), fur);
          const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), lightFur);
          innerEar.position.z = 0.15;
          earGroup.add(ear, innerEar);
          headGroup.add(earGroup);
      });
      
      // Knot at back of head - Position on the mask band
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.12), maskMat);
      knot.position.set(0, 0.1, -0.62); 
      headGroup.add(knot);

      // Trailing Ties (Ribbons) - Anchored at the knot
      const tailGroup = new THREE.Group();
      tailGroup.position.set(0, 0.1, -0.62); // Pivot at knot center
      
      // Tail 1 (Left side)
      const tail1Geo = new THREE.BoxGeometry(0.12, 0.9, 0.02);
      tail1Geo.translate(0, -0.45, 0); // Pivot at top
      const tail1 = new THREE.Mesh(tail1Geo, maskMat);
      tail1.position.set(-0.05, 0, 0); 
      tail1.rotation.set(0.4, 0, 0.3);
      tail1.name = "mask_tail_1"; 
      tailGroup.add(tail1);
      
      // Tail 2 (Right side)
      const tail2Geo = new THREE.BoxGeometry(0.12, 0.7, 0.02);
      tail2Geo.translate(0, -0.35, 0); // Pivot at top
      const tail2 = new THREE.Mesh(tail2Geo, maskMat);
      tail2.position.set(0.05, 0, 0);
      tail2.rotation.set(0.5, 0, -0.3); 
      tail2.name = "mask_tail_2"; 
      tailGroup.add(tail2);
      
      headGroup.add(tailGroup);

      group.add(headGroup);

      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.6, 4, 16), fur);
      body.position.y = -0.2;
      
      const tummy = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), lightFur);
      tummy.scale.set(1, 1.2, 0.5);
      tummy.position.set(0, -0.2, 0.35);
      
      group.add(body, tummy);

      const armGeo = new THREE.CapsuleGeometry(0.14, 0.6, 4, 16);
      [[-0.55, 0.05], [0.55, 0.05]].forEach(([x, y]) => { 
          const shoulder = new THREE.Group(); 
          shoulder.position.set(x, 0.3, 0); 
          const arm = new THREE.Mesh(armGeo, fur); 
          arm.position.set(0, -0.3, 0); 
          
          const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.1), lightFur);
          pawPad.position.set(0, -0.3, 0.08);
          arm.add(pawPad);
          
          shoulder.add(arm); 
          shoulder.rotation.z = x > 0 ? -0.4 : 0.4; 
          shoulder.rotation.x = -1.2; 
          group.add(shoulder); 
      });

      return group;
  }

  const furMat = new THREE.MeshStandardMaterial({ color: char.color, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.5 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  
  const headGroup = new THREE.Group(); 
  headGroup.name = "head"; 
  headGroup.position.y = 0.5; 
  
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 32), furMat); 
  headGroup.add(head);
  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.15, 4, 12), skinMat); 
  muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, -0.15, 0.45); headGroup.add(muzzle);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), eyeMat); 
  nose.position.set(0, -0.05, 0.65); headGroup.add(nose);
  
  [[-0.45, 0.45], [0.45, 0.45]].forEach(([x, y]) => { 
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), furMat); 
      ear.position.set(x, y, 0); headGroup.add(ear); 
  });
  
  [[-0.2, 0.15], [0.2, 0.15]].forEach(([x, y]) => { 
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), eyeMat); 
      eye.position.set(x, y, 0.45); headGroup.add(eye); 
  });

  group.add(headGroup);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.7, 4, 16), furMat); 
  body.position.y = -0.15; group.add(body);
  
  const armGeo = new THREE.CapsuleGeometry(0.13, 0.6, 4, 16);
  [[-0.5, 0.05], [0.5, 0.05]].forEach(([x, y]) => { 
      const shoulder = new THREE.Group(); 
      shoulder.position.set(x * 0.8, 0.3, 0); 
      const arm = new THREE.Mesh(armGeo, furMat); 
      arm.position.set(0, -0.3, 0); 
      shoulder.add(arm); 
      shoulder.rotation.z = x > 0 ? -0.4 : 0.4; 
      shoulder.rotation.x = -1.2; 
      group.add(shoulder); 
  });

  return group;
};
