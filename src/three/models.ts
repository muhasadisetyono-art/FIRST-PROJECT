import * as THREE from 'three';
import { NounPropType } from '../types/game';

export interface CharacterRig {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shadowPlane: THREE.Mesh;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.18)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
export function getShadowPlane(radius = 0.7): THREE.Mesh {
  if (!sharedShadowTex) {
    sharedShadowTex = createRadialShadowTexture();
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: sharedShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}

export function createPlayerCharacter(): CharacterRig {
  const group = new THREE.Group();
  const shadowPlane = getShadowPlane(0.68);
  group.add(shadowPlane);

  const body = new THREE.Group();
  group.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.72, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.78, metalness: 0.05 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85, metalness: 0.04 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82, metalness: 0.05 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.65, metalness: 0.1 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xe6c88a, roughness: 0.9, metalness: 0.0 });
  const hatBandMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6, metalness: 0.1 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.8 });

  // Legs (pivoted at hip y = 0.72)
  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.72, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.45, 12), shortsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.25, 12), skinMat);
    shin.position.y = -0.5;
    legPivot.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.3), bootMat);
    boot.position.set(0, -0.65, 0.04);
    boot.castShadow = true;
    legPivot.add(boot);

    return legPivot;
  };

  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);
  body.add(leftLeg, rightLeg);

  // Torso + Explorer Vest + Backpack
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.64, 14), shirtMat);
  torso.position.y = 1.06;
  torso.castShadow = true;
  body.add(torso);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.42), vestMat);
  vest.position.set(0, 1.07, 0.01);
  vest.castShadow = true;
  body.add(vest);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.24), bootMat);
  backpack.position.set(0, 1.08, -0.28);
  backpack.castShadow = true;
  body.add(backpack);

  const bedroll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.44, 12),
    hatBandMat
  );
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 1.34, -0.28);
  body.add(bedroll);

  // Arms
  const makeArm = (xOffset: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.3, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.22, 10), shirtMat);
    sleeve.position.y = -0.11;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.32, 10), skinMat);
    forearm.position.y = -0.34;
    forearm.castShadow = true;
    armPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), skinMat);
    hand.position.y = -0.52;
    armPivot.add(hand);

    return armPivot;
  };

  const leftArm = makeArm(-0.36);
  const rightArm = makeArm(0.36);
  body.add(leftArm, rightArm);

  // Head + Sunglasses + Straw Explorer Hat
  const head = new THREE.Group();
  head.position.set(0, 1.46, 0);
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  cranium.position.y = 0.2;
  cranium.castShadow = true;
  head.add(cranium);

  // Sunglasses visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.14), glassMat);
  visor.position.set(0, 0.22, 0.18);
  head.add(visor);

  // Hat brim (Lathe/Cylinder)
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 20), hatMat);
  brim.position.y = 0.38;
  brim.castShadow = true;
  head.add(brim);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.18, 18), hatMat);
  crown.position.y = 0.48;
  crown.castShadow = true;
  head.add(crown);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.254, 0.05, 18), hatBandMat);
  hatBand.position.y = 0.41;
  head.add(hatBand);

  return { group, body, head, leftArm, rightArm, leftLeg, rightLeg, shadowPlane };
}

export function createNPCModel(accentColorHex: string): { group: THREE.Group; marker: THREE.Mesh } {
  const group = new THREE.Group();
  group.add(getShadowPlane(0.75));

  const accentColor = new THREE.Color(accentColorHex);
  const tunicMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.72, metalness: 0.08 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8b48a, roughness: 0.7, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8, metalness: 0.02 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85, metalness: 0.05 });

  // Pedestal boots & legs
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.65, 12), pantsMat);
  legL.position.set(-0.16, 0.34, 0);
  legL.castShadow = true;
  const legR = legL.clone();
  legR.position.x = 0.16;
  group.add(legL, legR);

  // Coat / Tunic
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.75, 14), tunicMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  group.add(torso);

  // Gold Sash Belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.295, 0.1, 14), goldMat);
  belt.position.y = 0.82;
  group.add(belt);

  // Head + Beard/Glasses + Sailor/Scholar Hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  head.position.y = 1.62;
  head.castShadow = true;
  group.add(head);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 18), tunicMat);
  hatBrim.position.y = 1.82;
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.18, 16), goldMat);
  hatTop.position.y = 1.92;
  group.add(hatBrim, hatTop);

  // Arms
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.52, 10), tunicMat);
  armL.position.set(-0.34, 1.08, 0);
  armL.rotation.z = 0.18;
  const armR = armL.clone();
  armR.position.x = 0.34;
  armR.rotation.z = -0.25;
  group.add(armL, armR);

  // Compass Staff in right hand
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.65, 10), woodMat);
  staff.position.set(0.45, 0.85, 0.15);
  const staffOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), goldMat);
  staffOrb.position.set(0.45, 1.72, 0.15);
  group.add(staff, staffOrb);

  // Floating Quest Diamond Marker above head
  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.8,
    })
  );
  marker.position.set(0, 2.55, 0);
  group.add(marker);

  return { group, marker };
}

export function createPalmTree(seed = 1): THREE.Group {
  const group = new THREE.Group();
  const leanX = Math.sin(seed * 2.3) * 0.65;
  const leanZ = Math.cos(seed * 1.7) * 0.65;
  const height = 5.4 + (seed % 3) * 0.7;

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.3, height * 0.35, leanZ * 0.3),
    new THREE.Vector3(leanX * 0.75, height * 0.72, leanZ * 0.75),
    new THREE.Vector3(leanX, height, leanZ),
  ]);

  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.24, 8, false);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x8d5b3a,
    roughness: 0.92,
    metalness: 0.02,
  });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Crown cluster at top
  const top = new THREE.Group();
  top.position.set(leanX, height, leanZ);
  group.add(top);

  // Coconuts
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x4a2c16, roughness: 0.85, metalness: 0.05 });
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), coconutMat);
    coco.position.set(Math.cos(angle) * 0.25, -0.15, Math.sin(angle) * 0.25);
    top.add(coco);
  }

  // Curved palm fronds (ExtrudeGeometry leaf shape)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.45, 0.4, 2.3, 0.05);
  leafShape.quadraticCurveTo(0.45, -0.35, 0, 0);

  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    steps: 2,
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });

  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.65,
    metalness: 0.04,
  });

  const frondCount = 7;
  for (let i = 0; i < frondCount; i++) {
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = (i / frondCount) * Math.PI * 2 + seed;
    frondPivot.rotation.z = -0.32 - (i % 2) * 0.14;

    const frond = new THREE.Mesh(leafGeo, frondMat);
    frond.rotation.x = Math.PI / 2;
    frond.castShadow = true;
    frondPivot.add(frond);
    top.add(frondPivot);
  }

  return group;
}

export function createLighthouse(): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.05 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.05 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5, metalness: 0.08 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.85 });
  const glassGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Base plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.7, 1.2, 12), stoneMat);
  base.position.y = 0.6;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Striped Tower segments
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.1, 2.4, 16), whiteMat);
  seg1.position.y = 2.4;
  seg1.castShadow = true;
  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.75, 2.2, 16), redMat);
  seg2.position.y = 4.7;
  seg2.castShadow = true;
  const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.45, 2.2, 16), whiteMat);
  seg3.position.y = 6.9;
  seg3.castShadow = true;
  group.add(seg1, seg2, seg3);

  // Balcony & Railing
  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.35, 0.35, 16), darkMetalMat);
  balcony.position.y = 8.15;
  group.add(balcony);

  // Lantern glass chamber
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.4, 12), glassGlowMat);
  lantern.position.y = 9.0;
  group.add(lantern);

  // Roof dome
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.4, 16), redMat);
  roof.position.y = 10.4;
  roof.castShadow = true;
  group.add(roof);

  // Finial spire
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.8, 8), darkMetalMat);
  spire.position.y = 11.4;
  group.add(spire);

  return group;
}

export function createBeachCabana(woodTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.85,
    metalness: 0.04,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.72, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8, metalness: 0.02 });

  // Deck platform
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.3, 3.6), woodMat);
  deck.position.y = 0.25;
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  // 4 corner posts
  const postPositions: [number, number][] = [
    [-1.8, -1.5],
    [1.8, -1.5],
    [-1.8, 1.5],
    [1.8, 1.5],
  ];
  postPositions.forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.7, 10), woodMat);
    post.position.set(px, 1.6, pz);
    post.castShadow = true;
    group.add(post);
  });

  // Pitched pyramid roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.55, 4), roofMat);
  roof.position.y = 3.65;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  // Awning trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.2, 3.9), trimMat);
  trim.position.y = 2.9;
  group.add(trim);

  // Leaning decorative surfboard
  const surfMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.35, metalness: 0.15 });
  const surf = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.6, 6, 12), surfMat);
  surf.scale.set(1, 1, 0.22);
  surf.position.set(2.3, 1.05, 0.4);
  surf.rotation.z = 0.24;
  surf.castShadow = true;
  group.add(surf);

  return group;
}

export function createSailboat(): THREE.Group {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5, metalness: 0.1 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85, metalness: 0.04 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    roughness: 0.75,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // Extruded boat hull shape
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.2, 0);
  hullShape.quadraticCurveTo(0, -1.1, 2.4, 0);
  hullShape.quadraticCurveTo(0, 1.1, -2.2, 0);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    steps: 1,
    depth: 0.7,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  hullGeo.rotateX(Math.PI / 2);

  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.65;
  hull.castShadow = true;
  group.add(hull);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.45), trimMat);
  stripe.position.y = 0.68;
  group.add(stripe);

  // Mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), woodMat);
  mast.position.set(0.1, 2.6, 0);
  group.add(mast);

  // Boom
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8), woodMat);
  boom.rotation.z = Math.PI / 2;
  boom.position.set(-0.9, 1.35, 0);
  group.add(boom);

  // Main sail
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(-2.0, 0);
  sailShape.lineTo(0, 3.3);
  sailShape.closePath();

  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sailMat);
  sail.position.set(0.08, 1.4, 0.02);
  sail.castShadow = true;
  group.add(sail);

  // Red Pennant Flag
  const flag = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.55, 4),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.7 })
  );
  flag.rotation.z = Math.PI / 2;
  flag.position.set(-0.25, 4.65, 0);
  group.add(flag);

  return group;
}

export function createCollectibleModel(type: 'pearl' | 'shell' | 'bottle'): THREE.Group {
  const group = new THREE.Group();

  if (type === 'pearl') {
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.45, metalness: 0.15 });
    const pearlMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
    });

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.28, 0.14, 12), shellMat);
    lower.position.y = 0.55;
    lower.rotation.x = 0.2;

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.28, 0.12, 12), shellMat);
    upper.position.set(0, 0.9, -0.22);
    upper.rotation.x = -0.75;

    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), pearlMat);
    pearl.position.set(0, 0.74, 0.04);

    group.add(lower, upper, pearl);
  } else if (type === 'shell') {
    const goldShellMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.7,
    });
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.4, metalness: 0.2 });

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 9), goldShellMat);
    body.position.y = 0.75;
    body.rotation.z = Math.PI * 0.25;

    const spiral1 = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.06, 8, 16), ringMat);
    spiral1.position.y = 0.72;
    spiral1.rotation.x = Math.PI / 3;

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0284c7, emissiveIntensity: 0.5 })
    );
    gem.position.y = 1.15;

    group.add(body, spiral1, gem);
  } else {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.75,
      roughness: 0.12,
      metalness: 0.15,
    });
    const scrollMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
    const corkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });

    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.65, 14), glassMat);
    bottle.position.y = 0.72;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.25, 12), glassMat);
    neck.position.y = 1.14;
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.14, 10), corkMat);
    cork.position.y = 1.3;
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10), scrollMat);
    scroll.position.y = 0.72;

    group.add(scroll, bottle, neck, cork);
  }

  // Halo ring beneath collectible
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.62, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);

  return group;
}

export function createNounPropModel(propType: NounPropType): THREE.Group {
  const group = new THREE.Group();

  switch (propType) {
    case 'seashell': {
      const m1 = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.42, metalness: 0.1 });
      const m2 = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55, metalness: 0.05 });
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), m1);
      base.scale.set(1.2, 0.55, 1.0);
      base.position.y = 0.35;
      const ridge1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.18, 0.9, 10), m2);
      ridge1.rotation.x = Math.PI / 2;
      ridge1.position.set(0, 0.45, 0.1);
      const ridge2 = ridge1.clone();
      ridge2.rotation.y = 0.35;
      ridge2.position.x = 0.25;
      const ridge3 = ridge1.clone();
      ridge3.rotation.y = -0.35;
      ridge3.position.x = -0.25;
      group.add(base, ridge1, ridge2, ridge3);
      break;
    }
    case 'boat': {
      const boat = createSailboat();
      boat.scale.setScalar(0.46);
      group.add(boat);
      break;
    }
    case 'lantern': {
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.85 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.15,
      });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.18, 8), goldMat);
      base.position.y = 0.09;
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.72, 8), glowMat);
      glass.position.y = 0.54;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.36, 8), goldMat);
      cap.position.y = 1.08;
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16, Math.PI), goldMat);
      handle.position.y = 1.25;
      group.add(base, glass, cap, handle);
      break;
    }
    case 'surfboard': {
      const boardMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.28, metalness: 0.15 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4, metalness: 0.1 });
      const finMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.3 });
      const board = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.5, 8, 14), boardMat);
      board.scale.set(1, 1, 0.18);
      board.position.y = 1.05;
      board.rotation.z = -0.2;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.14), stripeMat);
      stripe.position.y = 1.05;
      stripe.rotation.z = -0.2;
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), finMat);
      fin.position.set(0.1, 0.55, -0.15);
      fin.rotation.x = -Math.PI / 2;
      group.add(board, stripe, fin);
      break;
    }
    case 'chest': {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82, metalness: 0.08 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 0.78), woodMat);
      box.position.y = 0.33;
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.39, 0.39, 1.15, 14, 1, false, 0, Math.PI),
        woodMat
      );
      lid.rotation.z = Math.PI / 2;
      lid.rotation.y = Math.PI / 2;
      lid.position.y = 0.65;
      const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.82), goldMat);
      band1.position.set(-0.36, 0.35, 0);
      const band2 = band1.clone();
      band2.position.x = 0.36;
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.12), goldMat);
      lock.position.set(0, 0.58, 0.42);
      group.add(box, lid, band1, band2, lock);
      break;
    }
    case 'hat': {
      const strawMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.88, metalness: 0.02 });
      const ribbonMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.55, metalness: 0.05 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.08, 24), strawMat);
      brim.position.y = 0.28;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.38, 20), strawMat);
      crown.position.y = 0.48;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.465, 0.47, 0.09, 20), ribbonMat);
      band.position.y = 0.35;
      group.add(brim, crown, band);
      break;
    }
    case 'cup': {
      const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.08 });
      const drinkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.15, metalness: 0.1 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.72, 18), ceramicMat);
      body.position.y = 0.38;
      const drink = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 18), drinkMat);
      drink.position.y = 0.71;
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 16, Math.PI), ceramicMat);
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(0.42, 0.4, 0);
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.45, 0.08, 20), ceramicMat);
      saucer.position.y = 0.04;
      group.add(saucer, body, drink, handle);
      break;
    }
    case 'guitar': {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45, metalness: 0.1 });
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.6, metalness: 0.1 });
      const lowerBout = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 18), woodMat);
      lowerBout.rotation.x = Math.PI / 2;
      lowerBout.position.y = 0.5;
      const upperBout = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 18), woodMat);
      upperBout.rotation.x = Math.PI / 2;
      upperBout.position.y = 0.95;
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 16), darkWoodMat);
      hole.rotation.x = Math.PI / 2;
      hole.position.y = 0.75;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.08), darkWoodMat);
      neck.position.y = 1.48;
      group.add(lowerBout, upperBout, hole, neck);
      break;
    }
    case 'umbrella': {
      const bambooMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78, metalness: 0.04 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6, metalness: 0.05 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 10), bambooMat);
      pole.position.y = 0.75;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.45, 10), blueMat);
      canopy.position.y = 1.42;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), bambooMat);
      finial.position.y = 1.68;
      group.add(pole, canopy, finial);
      break;
    }
    case 'pearl':
    default: {
      const pearlMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 1,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.25,
      });
      const cushionMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 });
      const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.24, 16), cushionMat);
      cushion.position.y = 0.12;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), pearlMat);
      pearl.position.y = 0.62;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.26;
      group.add(cushion, ring, pearl);
      break;
    }
  }

  return group;
}
