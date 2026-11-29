import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { COLLECTIBLES, NPCS } from '../data/osascompData';
import {
  CollectibleDefinition,
  GameMode,
  NpcDefinition,
  NounPropType,
  QuizQuestion,
} from '../types/game';
import {
  CharacterRig,
  createBeachCabana,
  createCollectibleModel,
  createLighthouse,
  createNounPropModel,
  createNPCModel,
  createPalmTree,
  createPlayerCharacter,
  createSailboat,
} from './models';
import {
  createNounBlockTexture,
  createRackSlotTexture,
  createRockTexture,
  createSandTexture,
  createWoodPlankTexture,
  createWordBlockTexture,
} from './textures';

interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

interface ParticleItem {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface QuizBlockVisual {
  id: string;
  keyNumber: number;
  mesh: THREE.Mesh;
  frontMat: THREE.MeshStandardMaterial;
  targetPos: THREE.Vector3;
  baseScale: number;
  word: string;
  category: QuizQuestion['blocks'][0]['category'];
  meaningId: string;
}

export interface BeachWorldCallbacks {
  onCollect: (item: CollectibleDefinition) => void;
  onNearNpc: (npc: NpcDefinition | null) => void;
  onZoneChange: (zone: 1 | 2 | 3) => void;
  onQuizBlockClick: (blockId: string) => void;
  onQuizSlotClick: (slotIndex: number) => void;
  onContextLost: (lost: boolean) => void;
}

// Reusable module-level math helpers (Zero GC in render loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _curLookAt = new THREE.Vector3(0, 1.5, 0);
const _moveVec = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();

export class BeachWorld {
  private container: HTMLElement;
  private callbacks: BeachWorldCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // World & Actors
  private player: CharacterRig;
  private playerPos = new THREE.Vector3(0, 0, 10);
  private playerVelY = 0;
  private playerYaw = Math.PI;
  private isGrounded = true;
  private walkCycle = 0;
  private cameraYaw = 0;
  private cameraPitch = 0.38;

  // Input state
  private keys: Record<string, boolean> = {};
  private joystickInput = { x: 0, y: 0 };
  private isDraggingCamera = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private raycaster = new THREE.Raycaster();

  // Environment references
  private oceanMesh!: THREE.Mesh;
  private oceanBaseY!: Float32Array;
  private sailboats: { group: THREE.Group; baseX: number; baseZ: number; phase: number }[] = [];
  private clouds: THREE.Group[] = [];
  private lighthouseBeam!: THREE.Group;
  private colliders: CircleCollider[] = [];

  // NPCs & Collectibles
  private npcVisuals: { def: NpcDefinition; group: THREE.Group; marker: THREE.Mesh }[] = [];
  private collectibleVisuals: {
    def: CollectibleDefinition;
    group: THREE.Group;
    collected: boolean;
  }[] = [];
  private activeZone: 1 | 2 | 3 = 1;
  private currentNearNpcId: string | null = null;

  // Particles
  private particles: ParticleItem[] = [];
  private particleGeo = new THREE.SphereGeometry(0.11, 6, 6);

  // Quiz & Learn 3D Stage (situated on scenic beachfront deck at x=0, z=20)
  private mode: GameMode = 'title';
  private quizStageGroup = new THREE.Group();
  private quizBlockVisuals: QuizBlockVisual[] = [];
  private quizSlotMeshes: THREE.Mesh[] = [];
  private quizNounMesh: THREE.Mesh | null = null;
  private quizPropGroup = new THREE.Group();
  private quizTrayOrigin = new THREE.Vector3(0, 1.35, 22.8);
  private quizRackOrigin = new THREE.Vector3(0, 3.05, 21.6);
  private quizFeedbackState: 'idle' | 'correct' | 'wrong' = 'idle';
  private quizFeedbackTimer = 0;
  private hoveredMesh: THREE.Object3D | null = null;

  // Textures & Materials for cleanup
  private sandTex!: THREE.CanvasTexture;
  private woodTex!: THREE.CanvasTexture;
  private rockTex!: THREE.CanvasTexture;

  constructor(
    container: HTMLElement,
    collectedIds: string[],
    callbacks: BeachWorldCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xa5def9);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xa5def9, 0.0075);

    this.camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 320);
    this.camera.position.set(0, 7, 22);

    // Mandatory Studio/Sky Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    pmremGenerator.dispose();

    this.setupLighting();
    this.buildTerrainAndOcean();
    this.buildIslandProps();
    this.buildQuizStage();

    // Player Character
    this.player = createPlayerCharacter();
    this.playerPos.set(0, this.groundHeightAt(0, 10), 10);
    this.player.group.position.copy(this.playerPos);
    this.scene.add(this.player.group);

    // NPCs
    NPCS.forEach((npc) => {
      const { group, marker } = createNPCModel(npc.accentColor);
      const [nx, nz] = npc.position;
      const ny = this.groundHeightAt(nx, nz);
      group.position.set(nx, ny, nz);
      group.rotation.y = npc.rotationY;
      this.scene.add(group);
      this.npcVisuals.push({ def: npc, group, marker });
      this.colliders.push({ x: nx, z: nz, r: 0.7 });
    });

    // Collectibles
    COLLECTIBLES.forEach((col) => {
      const isCollected = collectedIds.includes(col.id);
      const group = createCollectibleModel(col.type);
      const [cx, cz] = col.position;
      const cy = this.groundHeightAt(cx, cz);
      group.position.set(cx, cy, cz);
      group.visible = !isCollected;
      this.scene.add(group);
      this.collectibleVisuals.push({ def: col, group, collected: isCollected });
    });

    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.tick();
  }

  public groundHeightAt(x: number, z: number): number {
    // Wooden pier plateau on East side (x: 6..22, z: -7..-1)
    if (x >= 5.5 && x <= 22.5 && z >= -7.2 && z <= -0.8) {
      return 0.9;
    }
    // Elevated headland for Lighthouse in North (z < -16)
    const distFromCenter = Math.hypot(x * 0.85, z * 0.75);
    let h = Math.max(-2.2, 2.4 - distFromCenter * 0.085);

    // Gentle dunes & coastal hills
    h += Math.sin(x * 0.12) * Math.cos(z * 0.11) * 0.45;
    // Lighthouse promontory hill around (2, -26)
    const distLighthouse = Math.hypot(x - 2, z + 26);
    if (distLighthouse < 14) {
      h += Math.cos((distLighthouse / 14) * (Math.PI / 2)) * 2.1;
    }
    // Quiz beachfront plaza flat area around (0, 14..23)
    const distQuiz = Math.hypot(x, z - 18);
    if (distQuiz < 8) {
      const blend = 1 - distQuiz / 8;
      h = THREE.MathUtils.lerp(h, 0.85, blend);
    }
    return h;
  }

  private setupLighting() {
    // Cool sky / warm sand fill
    const hemiLight = new THREE.HemisphereLight(0xbbeeff, 0xe8cfa1, 0.9);
    hemiLight.position.set(0, 50, 0);
    this.scene.add(hemiLight);

    // Warm Golden Sun Key Light (1 shadow caster)
    const sunLight = new THREE.DirectionalLight(0xfff1d0, 1.85);
    sunLight.position.set(28, 38, 22);
    sunLight.castShadow = !this.isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 110;
    const d = 38;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.025;
    this.scene.add(sunLight);

    // Cool turquoise ocean rim backlight
    const rimLight = new THREE.DirectionalLight(0x67e8f9, 0.55);
    rimLight.position.set(-24, 14, -26);
    this.scene.add(rimLight);
  }

  private buildTerrainAndOcean() {
    this.sandTex = createSandTexture(this.maxAnisotropy);
    this.woodTex = createWoodPlankTexture(this.maxAnisotropy);
    this.rockTex = createRockTexture(this.maxAnisotropy);

    // Sculpted Island Terrain extending far under ocean
    const terrainGeo = new THREE.PlaneGeometry(180, 180, 96, 96);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const vy = this.groundHeightAt(vx, vz);
      posAttr.setY(i, vy);

      // Blend vertex color from wet sand -> golden sand -> grassy dune
      if (vy < 0.15) {
        _tempColor.setHex(0xd4b483);
      } else if (vy < 1.8) {
        _tempColor.setHex(0xf3dfb6);
      } else {
        _tempColor.setHex(0x84cc76);
      }
      colors[i * 3] = _tempColor.r;
      colors[i * 3 + 1] = _tempColor.g;
      colors[i * 3 + 2] = _tempColor.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: this.sandTex,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Animated Turquoise Ocean Surface
    const oceanGeo = new THREE.PlaneGeometry(340, 340, 64, 64);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanPos = oceanGeo.attributes.position;
    this.oceanBaseY = new Float32Array(oceanPos.count);
    for (let i = 0; i < oceanPos.count; i++) {
      this.oceanBaseY[i] = 0;
    }

    const oceanMat = new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.84,
    });

    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.y = -0.15;
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);

    // Wooden Pier over the eastern cove (x: 6..22, z: -7..-1)
    const pierGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({
      map: this.woodTex,
      roughness: 0.85,
      metalness: 0.05,
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(17, 0.28, 6.2), woodMat);
    deck.position.set(14, 0.76, -4);
    deck.receiveShadow = true;
    deck.castShadow = true;
    pierGroup.add(deck);

    // Pier pilings
    for (let px = 7; px <= 21; px += 3.5) {
      for (const pz of [-6.8, -1.2]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 2.5, 10), woodMat);
        piling.position.set(px, 0.1, pz);
        piling.castShadow = true;
        pierGroup.add(piling);
      }
    }
    this.scene.add(pierGroup);
  }

  private buildIslandProps() {
    // Palm Trees (placed organically around beach zones with collision)
    const palmCoords: [number, number][] = [
      [-13, 11],
      [-17, 5],
      [-16, -4],
      [-14, -14],
      [-8, -16],
      [9, 10],
      [14, 7],
      [11, -12],
      [14, -19],
      [-5, -24],
      [8, -28],
    ];
    palmCoords.forEach(([x, z], idx) => {
      const palm = createPalmTree(idx + 1);
      palm.position.set(x, this.groundHeightAt(x, z), z);
      this.scene.add(palm);
      this.colliders.push({ x, z, r: 0.65 });
    });

    // Lighthouse at North Headland (x=2, z=-28)
    const lighthouse = createLighthouse();
    lighthouse.position.set(2, this.groundHeightAt(2, -28), -28);
    this.scene.add(lighthouse);
    this.colliders.push({ x: 2, z: -28, r: 2.5 });

    // Rotating Lighthouse Beam
    this.lighthouseBeam = new THREE.Group();
    this.lighthouseBeam.position.set(2, this.groundHeightAt(2, -28) + 9.0, -28);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beamCone = new THREE.Mesh(new THREE.ConeGeometry(3.2, 22, 16, 1, true), beamMat);
    beamCone.rotation.z = Math.PI / 2;
    beamCone.position.x = 11;
    this.lighthouseBeam.add(beamCone);
    this.scene.add(this.lighthouseBeam);

    // Beach Cabanas
    const cabana1 = createBeachCabana(this.woodTex);
    cabana1.position.set(-13, this.groundHeightAt(-13, 6), 6);
    cabana1.rotation.y = 0.55;
    this.scene.add(cabana1);
    this.colliders.push({ x: -13, z: 6, r: 2.4 });

    const cabana2 = createBeachCabana(this.woodTex);
    cabana2.position.set(11, this.groundHeightAt(11, -16), -16);
    cabana2.rotation.y = -0.6;
    this.scene.add(cabana2);
    this.colliders.push({ x: 11, z: -16, r: 2.4 });

    // Natural Coral Rock Outcrops (InstancedMesh for >20 rocks!)
    const rockGeo = new THREE.DodecahedronGeometry(1, 1);
    const rockMat = new THREE.MeshStandardMaterial({
      map: this.rockTex,
      roughness: 0.9,
      metalness: 0.04,
    });
    const rockPositions: [number, number, number][] = [
      [-20, -10, 2.2],
      [-22, -16, 2.8],
      [-18, -22, 2.4],
      [-12, -30, 3.0],
      [12, -32, 2.7],
      [18, -24, 2.3],
      [20, -15, 1.9],
      [-19, 12, 1.8],
      [17, 11, 1.7],
      [-23, 2, 2.4],
      [-7, 18, 1.3],
      [7, 18, 1.3],
      [-11, -10, 1.0],
      [9, 4, 0.9],
      [-4, -14, 1.1],
      [6, -20, 1.2],
      [-15, -27, 2.1],
      [15, -28, 2.0],
      [-25, -5, 2.6],
      [25, 4, 2.2],
      [0, -35, 3.4],
      [-8, -34, 2.9],
    ];
    const rocksInstanced = new THREE.InstancedMesh(rockGeo, rockMat, rockPositions.length);
    rocksInstanced.castShadow = !this.isSoftwareGl;
    rocksInstanced.receiveShadow = true;

    rockPositions.forEach(([rx, rz, scale], i) => {
      const ry = this.groundHeightAt(rx, rz);
      _dummy.position.set(rx, ry + scale * 0.25, rz);
      _dummy.rotation.set(i * 0.7, i * 1.1, i * 0.4);
      _dummy.scale.set(scale * 1.15, scale * 0.72, scale);
      _dummy.updateMatrix();
      rocksInstanced.setMatrixAt(i, _dummy.matrix);

      const tint = 0.85 + (i % 4) * 0.07;
      _tempColor.setRGB(tint, tint * 0.96, tint * 0.9);
      rocksInstanced.setColorAt(i, _tempColor);

      if (Math.hypot(rx, rz) < 34) {
        this.colliders.push({ x: rx, z: rz, r: scale * 0.9 });
      }
    });
    rocksInstanced.instanceMatrix.needsUpdate = true;
    if (rocksInstanced.instanceColor) rocksInstanced.instanceColor.needsUpdate = true;
    rocksInstanced.computeBoundingSphere();
    this.scene.add(rocksInstanced);

    // Sailboats gliding offshore
    const boatCoords: [number, number, number][] = [
      [34, 12, 0],
      [38, -22, 2.1],
      [-34, 26, 4.2],
    ];
    boatCoords.forEach(([bx, bz, phase]) => {
      const boat = createSailboat();
      boat.position.set(bx, -0.1, bz);
      boat.rotation.y = phase * 0.6;
      this.scene.add(boat);
      this.sailboats.push({ group: boat, baseX: bx, baseZ: bz, phase });
    });

    // Stylized Puffy Clouds high in the sky
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
    });
    for (let c = 0; c < 7; c++) {
      const cloud = new THREE.Group();
      const puffs = 3 + (c % 2);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(2.2 + (p % 2) * 0.8, 12, 10),
          cloudMat
        );
        puff.position.set((p - 1) * 2.1, (p % 2) * 0.5, (p % 3) * 0.4);
        puff.scale.set(1.3, 0.75, 1.0);
        cloud.add(puff);
      }
      cloud.position.set(-55 + c * 20, 26 + (c % 3) * 4, -45 - (c % 2) * 18);
      this.scene.add(cloud);
      this.clouds.push(cloud);
    }
  }

  private buildQuizStage() {
    this.quizStageGroup.position.set(0, 0, 0);
    this.scene.add(this.quizStageGroup);

    const woodMat = new THREE.MeshStandardMaterial({
      map: this.woodTex,
      roughness: 0.82,
      metalness: 0.06,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.rockTex,
      roughness: 0.88,
      metalness: 0.05,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.85,
    });

    // Wooden Beachfront Quiz Deck Platform at (0, 0.85, 21)
    const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.4, 6.4), woodMat);
    stageDeck.position.set(0, 0.75, 21.8);
    stageDeck.receiveShadow = true;
    this.quizStageGroup.add(stageDeck);

    // Answer Rack Backboard Beam
    const rackBeam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.3, 1.0), woodMat);
    rackBeam.position.set(0, 2.38, 21.6);
    rackBeam.castShadow = true;
    this.quizStageGroup.add(rackBeam);

    // Two carved pillars holding the Answer Rack
    for (const px of [-5.5, 5.5]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.2, 12), woodMat);
      pillar.position.set(px, 1.85, 21.6);
      pillar.castShadow = true;
      this.quizStageGroup.add(pillar);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), goldMat);
      cap.position.set(px, 3.0, 21.6);
      this.quizStageGroup.add(cap);
    }

    // 5 Answer Rack Slot Indicator Plates
    for (let i = 0; i < 5; i++) {
      const slotTex = createRackSlotTexture(i + 1, this.maxAnisotropy);
      const slotMat = new THREE.MeshStandardMaterial({
        map: slotTex,
        roughness: 0.5,
        metalness: 0.1,
      });
      const slotMesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.92, 0.12), slotMat);
      slotMesh.position.set(-4.3 + i * 1.72, 3.05, 21.48);
      slotMesh.userData = { quizSlotIndex: i };
      slotMesh.layers.enable(1);
      this.quizStageGroup.add(slotMesh);
      this.quizSlotMeshes.push(slotMesh);
    }

    // Pedestal on the right side for the 3D Noun Illustration Prop
    const propPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.9, 16), stoneMat);
    propPedestal.position.set(4.5, 1.38, 23.4);
    propPedestal.castShadow = true;
    propPedestal.receiveShadow = true;
    this.quizStageGroup.add(propPedestal);

    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.06, 8, 24), goldMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.set(4.5, 1.83, 23.4);
    this.quizStageGroup.add(trimRing);

    this.quizPropGroup.position.set(4.5, 1.85, 23.4);
    this.quizStageGroup.add(this.quizPropGroup);
  }

  public setQuizQuestion(
    question: QuizQuestion,
    placedBlockIds: string[],
    showHint: boolean,
    feedbackState: 'idle' | 'correct' | 'wrong'
  ) {
    this.quizFeedbackState = feedbackState;
    if (feedbackState !== 'idle') {
      this.quizFeedbackTimer = 0;
    }

    // Clear old blocks & noun block
    this.quizBlockVisuals.forEach((b) => {
      b.mesh.geometry.dispose();
      b.frontMat.map?.dispose();
      b.frontMat.dispose();
      this.quizStageGroup.remove(b.mesh);
    });
    this.quizBlockVisuals = [];

    if (this.quizNounMesh) {
      this.quizNounMesh.geometry.dispose();
      this.quizStageGroup.remove(this.quizNounMesh);
      this.quizNounMesh = null;
    }

    // Update 3D Noun Illustration Prop
    this.setShowcaseProp(question.propType);

    // Build Fixed Noun Block at the end of the rack (right after the placed adjectives)
    const nounCount = question.blocks.length;
    const nounX = -4.3 + nounCount * 1.72;
    const nounTex = createNounBlockTexture(
      question.noun,
      question.nounMeaning,
      this.maxAnisotropy
    );
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.25 });
    const nounFrontMat = new THREE.MeshStandardMaterial({ map: nounTex, roughness: 0.35, metalness: 0.1 });
    this.quizNounMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.54, 0.96, 0.26),
      [sideMat, sideMat, sideMat, sideMat, nounFrontMat, sideMat]
    );
    this.quizNounMesh.position.set(nounX, 3.05, 21.65);
    this.quizNounMesh.castShadow = true;
    this.quizStageGroup.add(this.quizNounMesh);

    // Adjust slot visibility to match question block count
    this.quizSlotMeshes.forEach((slotMesh, idx) => {
      slotMesh.visible = idx < nounCount;
    });

    // Build 3D Interactive Word Blocks
    const total = question.blocks.length;
    const traySpacing = 1.78;
    const trayStartX = -((total - 1) * traySpacing) / 2 - 0.65;

    const blockWoodMat = new THREE.MeshStandardMaterial({
      color: 0xb47b44,
      roughness: 0.72,
      metalness: 0.08,
    });

    question.blocks.forEach((blk, idx) => {
      const placedIndex = placedBlockIds.indexOf(blk.id);
      const isPlaced = placedIndex !== -1;

      let blockVisualState: 'idle' | 'selected' | 'correct' | 'wrong' = isPlaced ? 'selected' : 'idle';
      if (feedbackState === 'correct') {
        blockVisualState = 'correct';
      } else if (feedbackState === 'wrong' && isPlaced) {
        const expectedId = question.correctOrderIds[placedIndex];
        blockVisualState = expectedId === blk.id ? 'correct' : 'wrong';
      }

      const frontTex = createWordBlockTexture({
        word: blk.word,
        keyNumber: idx + 1,
        category: blk.category,
        meaningId: blk.meaningId,
        showHint,
        state: blockVisualState,
        maxAnisotropy: this.maxAnisotropy,
      });

      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        roughness: 0.38,
        metalness: 0.05,
      });

      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.94, 0.26),
        [blockWoodMat, blockWoodMat, blockWoodMat, blockWoodMat, frontMat, blockWoodMat]
      );
      mesh.castShadow = true;
      mesh.layers.enable(1);
      mesh.userData = { quizBlockId: blk.id };

      const targetPos = isPlaced
        ? new THREE.Vector3(-4.3 + placedIndex * 1.72, 3.05, 21.66)
        : new THREE.Vector3(trayStartX + idx * traySpacing, 1.55, 23.4);

      mesh.position.copy(targetPos);
      if (!isPlaced) {
        mesh.rotation.x = -0.28;
      }

      this.quizStageGroup.add(mesh);
      this.quizBlockVisuals.push({
        id: blk.id,
        keyNumber: idx + 1,
        mesh,
        frontMat,
        targetPos,
        baseScale: 1,
        word: blk.word,
        category: blk.category,
        meaningId: blk.meaningId,
      });
    });

    if (feedbackState === 'correct') {
      this.spawnBurst(new THREE.Vector3(0, 3.2, 21.8), 0xfbbf24, 24);
    }
  }

  public updateQuizArrangement(
    question: QuizQuestion,
    placedBlockIds: string[],
    showHint: boolean,
    feedbackState: 'idle' | 'correct' | 'wrong'
  ) {
    this.quizFeedbackState = feedbackState;
    if (feedbackState !== 'idle') {
      this.quizFeedbackTimer = 0;
    }

    const total = question.blocks.length;
    const traySpacing = 1.78;
    const trayStartX = -((total - 1) * traySpacing) / 2 - 0.65;

    this.quizBlockVisuals.forEach((bv, idx) => {
      const placedIndex = placedBlockIds.indexOf(bv.id);
      const isPlaced = placedIndex !== -1;

      if (isPlaced) {
        bv.targetPos.set(-4.3 + placedIndex * 1.72, 3.05, 21.66);
      } else {
        bv.targetPos.set(trayStartX + idx * traySpacing, 1.55, 23.4);
      }

      let state: 'idle' | 'selected' | 'correct' | 'wrong' = isPlaced ? 'selected' : 'idle';
      if (feedbackState === 'correct') {
        state = 'correct';
      } else if (feedbackState === 'wrong' && isPlaced) {
        const expectedId = question.correctOrderIds[placedIndex];
        state = expectedId === bv.id ? 'correct' : 'wrong';
      }

      const newTex = createWordBlockTexture({
        word: bv.word,
        keyNumber: bv.keyNumber,
        category: bv.category,
        meaningId: bv.meaningId,
        showHint,
        state,
        maxAnisotropy: this.maxAnisotropy,
      });
      bv.frontMat.map?.dispose();
      bv.frontMat.map = newTex;
      bv.frontMat.needsUpdate = true;
    });

    if (feedbackState === 'correct') {
      this.spawnBurst(new THREE.Vector3(0, 3.2, 21.8), 0x10b981, 26);
    }
  }

  public setShowcaseProp(propType: NounPropType) {
    while (this.quizPropGroup.children.length > 0) {
      this.quizPropGroup.remove(this.quizPropGroup.children[0]);
    }
    const model = createNounPropModel(propType);
    this.quizPropGroup.add(model);
  }

  public setMode(mode: GameMode) {
    this.mode = mode;
    if (mode === 'explore') {
      // Ensure player is on safe ground
      this.playerPos.y = this.groundHeightAt(this.playerPos.x, this.playerPos.z);
    }
  }

  public setJoystickInput(x: number, y: number) {
    this.joystickInput.x = x;
    this.joystickInput.y = y;
  }

  public triggerJump() {
    if (this.mode === 'explore' && this.isGrounded) {
      this.playerVelY = 7.6;
      this.isGrounded = false;
    }
  }

  public teleportToZone(zone: 1 | 2 | 3) {
    if (zone === 1) {
      this.playerPos.set(-4, this.groundHeightAt(-4, 10), 10);
      this.cameraYaw = 0;
    } else if (zone === 2) {
      this.playerPos.set(9, this.groundHeightAt(9, -4), -4);
      this.cameraYaw = -0.6;
    } else {
      this.playerPos.set(2, this.groundHeightAt(2, -20), -20);
      this.cameraYaw = 0;
    }
    this.player.group.position.copy(this.playerPos);
  }

  public syncCollectedIds(collectedIds: string[]) {
    this.collectibleVisuals.forEach((cv) => {
      const done = collectedIds.includes(cv.def.id);
      cv.collected = done;
      cv.group.visible = !done;
    });
  }

  private spawnBurst(origin: THREE.Vector3, colorHex: number, count = 16) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(origin);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 4.5;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 3.2 + Math.random() * 4.2,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.45,
      });
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (e.code === 'Space' && this.mode === 'explore') {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      this.triggerJump();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastPointerPos = { x: e.clientX, y: e.clientY };
    if (this.mode === 'explore') {
      this.isDraggingCamera = true;
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.isDraggingCamera && this.mode === 'explore') {
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      this.cameraYaw -= dx * 0.006;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.004, 0.16, 0.85);
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      return;
    }

    if (this.mode === 'quiz') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.layers.set(1);
      this.raycaster.setFromCamera(_rayMouse, this.camera);
      const targets = [
        ...this.quizBlockVisuals.map((b) => b.mesh),
        ...this.quizSlotMeshes.filter((s) => s.visible),
      ];
      const hits = this.raycaster.intersectObjects(targets, false);
      this.hoveredMesh = hits.length > 0 ? hits[0].object : null;
      this.renderer.domElement.style.cursor = this.hoveredMesh ? 'pointer' : 'default';
    } else {
      this.renderer.domElement.style.cursor = this.isDraggingCamera ? 'grabbing' : 'default';
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    this.isDraggingCamera = false;

    const moveDist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (moveDist < 8 && this.mode === 'quiz') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.layers.set(1);
      this.raycaster.setFromCamera(_rayMouse, this.camera);
      const targets = [
        ...this.quizBlockVisuals.map((b) => b.mesh),
        ...this.quizSlotMeshes.filter((s) => s.visible),
      ];
      const hits = this.raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        if (hitObj.userData.quizBlockId) {
          this.callbacks.onQuizBlockClick(hitObj.userData.quizBlockId as string);
        } else if (typeof hitObj.userData.quizSlotIndex === 'number') {
          this.callbacks.onQuizSlotClick(hitObj.userData.quizSlotIndex as number);
        }
      }
    }
  };

  private updatePlayer(dt: number) {
    // Camera orbit via Q/E
    if (this.keys['KeyQ']) this.cameraYaw += dt * 1.8;
    if (this.keys['KeyE']) this.cameraYaw -= dt * 1.8;

    let inputX = this.joystickInput.x;
    let inputZ = this.joystickInput.y;

    if (this.keys['KeyW'] || this.keys['ArrowUp']) inputZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inputZ += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inputX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inputX += 1;

    const isMoving = Math.abs(inputX) > 0.05 || Math.abs(inputZ) > 0.05;
    const sprinting = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
    const speed = sprinting ? 10.2 : 6.8;

    if (isMoving) {
      // Rotate movement vector relative to cameraYaw
      const sin = Math.sin(this.cameraYaw);
      const cos = Math.cos(this.cameraYaw);
      _moveVec.set(
        inputX * cos + inputZ * sin,
        0,
        -inputX * sin + inputZ * cos
      );
      if (_moveVec.lengthSq() > 1) _moveVec.normalize();

      const nextX = this.playerPos.x + _moveVec.x * speed * dt;
      const nextZ = this.playerPos.z + _moveVec.z * speed * dt;

      // Resolve Circle Colliders (sliding collision)
      let resolvedX = nextX;
      let resolvedZ = nextZ;
      const playerRadius = 0.55;

      for (let i = 0; i < this.colliders.length; i++) {
        const c = this.colliders[i];
        const dx = resolvedX - c.x;
        const dz = resolvedZ - c.z;
        const dist = Math.hypot(dx, dz);
        const minDist = playerRadius + c.r;
        if (dist < minDist && dist > 0.0001) {
          const push = (minDist - dist) / dist;
          resolvedX += dx * push;
          resolvedZ += dz * push;
        }
      }

      // Natural coastline boundary (prevent walking into deep ocean or off cliffs)
      const nextGround = this.groundHeightAt(resolvedX, resolvedZ);
      if (nextGround > -0.45 && Math.abs(resolvedX) < 30 && resolvedZ > -32 && resolvedZ < 24) {
        this.playerPos.x = resolvedX;
        this.playerPos.z = resolvedZ;
      }

      // Smoothly turn character toward movement direction
      const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 12);

      this.walkCycle += dt * (sprinting ? 13 : 9);
    } else {
      this.walkCycle = THREE.MathUtils.damp(this.walkCycle, 0, 8, dt);
    }

    // Gravity & Grounding
    const groundY = this.groundHeightAt(this.playerPos.x, this.playerPos.z);
    if (!this.isGrounded || this.playerPos.y > groundY + 0.02) {
      this.playerVelY -= 20 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= groundY) {
        this.playerPos.y = groundY;
        this.playerVelY = 0;
        this.isGrounded = true;
      }
    } else {
      this.playerPos.y = groundY;
    }

    // Apply transforms & limb articulation
    this.player.group.position.copy(this.playerPos);
    this.player.group.rotation.y = this.playerYaw;

    const swing = isMoving ? Math.sin(this.walkCycle) * 0.65 : 0;
    this.player.leftLeg.rotation.x = swing;
    this.player.rightLeg.rotation.x = -swing;
    this.player.leftArm.rotation.x = -swing * 0.8;
    this.player.rightArm.rotation.x = swing * 0.8;
    this.player.body.position.y = isMoving ? Math.abs(Math.sin(this.walkCycle)) * 0.08 : Math.sin(this.clock.elapsedTime * 2.4) * 0.02;

    // Zone Detection
    let zone: 1 | 2 | 3 = 1;
    if (this.playerPos.z < -15) zone = 3;
    else if (this.playerPos.x > 4 || this.playerPos.z < -1) zone = 2;
    if (zone !== this.activeZone) {
      this.activeZone = zone;
      this.callbacks.onZoneChange(zone);
    }

    // Collectible pickup check
    for (let i = 0; i < this.collectibleVisuals.length; i++) {
      const cv = this.collectibleVisuals[i];
      if (cv.collected) continue;
      const dist = Math.hypot(
        this.playerPos.x - cv.group.position.x,
        this.playerPos.z - cv.group.position.z
      );
      if (dist < 1.85) {
        cv.collected = true;
        cv.group.visible = false;
        this.spawnBurst(cv.group.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xfde047, 18);
        this.callbacks.onCollect(cv.def);
      }
    }

    // NPC proximity check
    let nearestNpc: NpcDefinition | null = null;
    let bestDist = 3.8;
    for (let i = 0; i < this.npcVisuals.length; i++) {
      const nv = this.npcVisuals[i];
      const dist = Math.hypot(
        this.playerPos.x - nv.group.position.x,
        this.playerPos.z - nv.group.position.z
      );
      if (dist < bestDist) {
        bestDist = dist;
        nearestNpc = nv.def;
      }
    }
    const nearId = nearestNpc ? nearestNpc.id : null;
    if (nearId !== this.currentNearNpcId) {
      this.currentNearNpcId = nearId;
      this.callbacks.onNearNpc(nearestNpc);
    }
  }

  private updateCamera(dt: number, elapsed: number) {
    if (this.mode === 'title') {
      const angle = elapsed * 0.14;
      _camTargetPos.set(Math.sin(angle) * 24, 10.5, Math.cos(angle) * 24 - 4);
      _camTargetLook.set(0, 2.5, -4);
    } else if (this.mode === 'quiz') {
      // Frame the 3D Word Block Answer Rack & Tray & Noun Prop cleanly
      const aspect = this.camera.aspect;
      const zDist = aspect < 1.0 ? 31.8 : 28.8;
      _camTargetPos.set(0.3, 3.6, zDist);
      _camTargetLook.set(0.3, 2.25, 22.0);
    } else if (this.mode === 'learn') {
      // Close-up framing of the 3D Noun Illustration Pedestal with ocean view
      _camTargetPos.set(6.5, 3.2, 26.8);
      _camTargetLook.set(4.5, 2.35, 23.4);
    } else {
      // Third-person chase camera with smooth damping
      const camDist = 8.4;
      const horizDist = Math.cos(this.cameraPitch) * camDist;
      const vertDist = Math.sin(this.cameraPitch) * camDist + 1.8;

      _camTargetPos.set(
        this.playerPos.x + Math.sin(this.cameraYaw) * horizDist,
        Math.max(1.2, this.playerPos.y + vertDist),
        this.playerPos.z + Math.cos(this.cameraYaw) * horizDist
      );
      _camTargetLook.set(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);
    }

    const lambda = this.mode === 'explore' ? 8.5 : 5.5;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, lambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, lambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, lambda, dt);

    _curLookAt.x = THREE.MathUtils.damp(_curLookAt.x, _camTargetLook.x, lambda, dt);
    _curLookAt.y = THREE.MathUtils.damp(_curLookAt.y, _camTargetLook.y, lambda, dt);
    _curLookAt.z = THREE.MathUtils.damp(_curLookAt.z, _camTargetLook.z, lambda, dt);
    this.camera.lookAt(_curLookAt);
  }

  private updateEnvironment(dt: number, elapsed: number) {
    // Ocean wave vertex animation
    const oceanPos = this.oceanMesh.geometry.attributes.position;
    for (let i = 0; i < oceanPos.count; i++) {
      const vx = oceanPos.getX(i);
      const vz = oceanPos.getZ(i);
      const wave =
        Math.sin(vx * 0.14 + elapsed * 1.6) * 0.16 +
        Math.cos(vz * 0.12 + elapsed * 1.3) * 0.14;
      oceanPos.setY(i, wave);
    }
    oceanPos.needsUpdate = true;

    // Bobbing sailboats
    for (let i = 0; i < this.sailboats.length; i++) {
      const sb = this.sailboats[i];
      sb.group.position.y = -0.15 + Math.sin(elapsed * 1.4 + sb.phase) * 0.18;
      sb.group.rotation.z = Math.sin(elapsed * 1.1 + sb.phase) * 0.06;
      sb.group.position.x = sb.baseX + Math.sin(elapsed * 0.15 + sb.phase) * 2.5;
    }

    // Drifting clouds
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.position.x += dt * 0.65;
      if (c.position.x > 75) c.position.x = -75;
    }

    // Lighthouse beam sweep
    this.lighthouseBeam.rotation.y = elapsed * 0.45;

    // NPC markers spin & bob
    for (let i = 0; i < this.npcVisuals.length; i++) {
      const nv = this.npcVisuals[i];
      nv.marker.rotation.y = elapsed * 2.0;
      nv.marker.position.y = 2.55 + Math.sin(elapsed * 2.6 + i) * 0.14;
    }

    // Collectibles spin & float
    for (let i = 0; i < this.collectibleVisuals.length; i++) {
      const cv = this.collectibleVisuals[i];
      if (!cv.collected) {
        cv.group.rotation.y = elapsed * 1.6 + i;
      }
    }

    // Quiz blocks smooth damping & feedback wave/shake
    if (this.quizFeedbackState !== 'idle') {
      this.quizFeedbackTimer += dt;
    }
    for (let i = 0; i < this.quizBlockVisuals.length; i++) {
      const bv = this.quizBlockVisuals[i];
      let tx = bv.targetPos.x;
      let ty = bv.targetPos.y;
      const tz = bv.targetPos.z;

      if (this.quizFeedbackState === 'correct') {
        ty += Math.abs(Math.sin(this.quizFeedbackTimer * 7 + i * 0.7)) * 0.28;
      } else if (this.quizFeedbackState === 'wrong' && this.quizFeedbackTimer < 0.7) {
        tx += Math.sin(this.quizFeedbackTimer * 36) * 0.14;
      }

      bv.mesh.position.x = THREE.MathUtils.damp(bv.mesh.position.x, tx, 12, dt);
      bv.mesh.position.y = THREE.MathUtils.damp(bv.mesh.position.y, ty, 12, dt);
      bv.mesh.position.z = THREE.MathUtils.damp(bv.mesh.position.z, tz, 12, dt);

      const targetRotX = bv.targetPos.y > 2.2 ? 0 : -0.26;
      bv.mesh.rotation.x = THREE.MathUtils.damp(bv.mesh.rotation.x, targetRotX, 12, dt);

      const isHovered = this.hoveredMesh === bv.mesh;
      const targetScale = isHovered ? 1.07 : 1.0;
      const nextScale = THREE.MathUtils.damp(bv.mesh.scale.x, targetScale, 14, dt);
      bv.mesh.scale.setScalar(nextScale);
    }

    // Spin showcase 3D Noun prop gently
    this.quizPropGroup.rotation.y = elapsed * 0.75;

    // Update burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 9.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const s = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(s);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.08);
    const elapsed = this.clock.elapsedTime;

    if (this.mode === 'explore') {
      this.updatePlayer(dt);
    }
    this.updateEnvironment(dt, elapsed);
    this.updateCamera(dt, elapsed);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.sandTex?.dispose();
    this.woodTex?.dispose();
    this.rockTex?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
