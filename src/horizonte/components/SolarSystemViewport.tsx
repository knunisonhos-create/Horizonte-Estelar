import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Navigation, Orbit, Radar, Sparkles } from 'lucide-react';
import type {
  ActiveEnemy,
  Mission,
  PlanetData,
  PlayerCampaignState,
  StarSystemFull,
  SystemPhenomenon,
  WeaponDamageType,
} from '../types/game';
import { FACTIONS_BY_ID, FACTION_AXIS_META, SPECIES_BY_ID } from '../data/lifeforms';
import { HULLS_BY_ID, WEAPONS_BY_ID } from '../data/items';
import { createRadialGlowTexture, getDestroyedPlanetTexture, getPlanetTexture } from '../engine/proceduralTextures';
import {
  buildShipModel3D,
  disposeObject3D,
  getRarityFromTechLevel,
  getShipVariantForHull,
  hashShipVariant,
} from '../engine/shipModels3D';
import {
  applyDamageToEnemy,
  getEnemyCombatShieldRegenPerSec,
  TECH_SYNERGY_BONUS,
} from '../engine/combat';
import { computeCharacterModifiers } from '../engine/character';
import { soundEngine } from '../engine/audio';
import { canvasPixelRatio } from '../utils/mobileLandscape';

export interface SolarSystemViewportProps {
  system: StarSystemFull;
  campaign: PlayerCampaignState;
  timeScale: number;
  paused?: boolean;
  selectedPlanetId: string | null;
  planetFocusNonce?: number;
  planetTravelNonce?: number;
  selectedPhenomenonId: string | null;
  phenomenonFocusNonce?: number;
  rightPanelOpen: boolean;
  rightPanelHalfScreen?: boolean;
  realtimeLight?: boolean;
  travelTargetPlanetId: string | null;
  travelTargetPhenomenonId: string | null;
  approachedPlanetId?: string | null;
  atPhenomenonId?: string | null;
  scanningPlanet?: { planetId: string; progress: number } | null;
  hideFloatingPlanetAction?: boolean;
  miningTargetId: string | null;
  landingPulse?: { planetId: string; nonce: number } | null;
  bombardPulse?: { planetId: string; nonce: number } | null;
  combatBlastPulse?: { nonce: number; damageAll: number; stripShieldPct: number; label?: string } | null;
  dockedPlanetId?: string | null;
  activeEnemies: ActiveEnemy[];
  isFleeing?: boolean;
  combatMissionTarget: Mission | null;
  planetaryDefenseActive?: {
    active: boolean;
    nonce: number;
    shipCount: number;
    factionId: string;
    planetId: string;
  } | null;
  defenseCombatBonusPct?: number;
  planetDefenseCooldowns?: Record<string, number>;
  squadronShips?: Array<{
    uid: string;
    hullId: string;
    factionId?: string;
    color?: string;
    weaponId?: string | null;
    techLevel: number;
    customName: string;
  }>;
  onSelectPlanet: (planetId: string) => void;
  onSelectPhenomenon: (phenId: string) => void;
  onManualMapMove?: () => void;
  onArrivedAtPlanetApproach?: (planetId: string) => void;
  onLeavePlanetApproach?: () => void;
  onStartPlanetTravel?: (planetId: string) => void;
  onStartPhenomenonTravel?: (phenId: string) => void;
  onOpenPhenomenonPanel?: (phenId: string) => void;
  onStartPlanetScan?: (planetId: string) => void;
  onEnterPlanetOrbit?: (planetId: string) => void;
  onArrivedAtPlanetOrbit: (planetId: string) => void;
  onArrivedAtPhenomenon: (phenId: string) => void;
  onShipMoveUpdate: (pos: { x: number; z: number }, orbitingPlanetId: string | null, isMoving?: boolean) => void;
  onStartMissionCombat: (mission: Mission) => void;
  onCombatTick: (updatedEnemies: ActiveEnemy[], playerDamageTaken: number, reflectedDamage: number, enemyKilledIds: string[]) => void;
  onPlanetDevastated?: (planetId: string, causeLabel: string) => void;
  onHazardCleared?: (hazardId: string) => void;
  onPlayerMessage?: (text: string) => void;
}

interface TangentPoint {
  x: number;
  z: number;
}

interface ObstacleCircle {
  x: number;
  z: number;
  radius: number;
  id?: string;
}

function rockNoise(x: number, y: number, z: number, salt: number): number {
  const s = Math.sin(x * 9.1 + salt) * Math.cos(y * 7.3 + salt * 0.37) * Math.sin(z * 8.4 + salt * 0.71);
  const fine = Math.sin((x + z) * 16.4 + salt * 1.7) * Math.cos(y * 13.2 - salt);
  return s * 0.65 + fine * 0.35;
}

const ATMOSPHERE_TINTS = [
  '#7dd3fc',
  '#67e8f9',
  '#6ee7b7',
  '#fde68a',
  '#fda4af',
  '#c4b5fd',
  '#fdba74',
  '#a5f3fc',
  '#93c5fd',
  '#f9a8d4',
];

function atmosphereTint(typeCode: string, seed: number): string {
  let h = seed >>> 0;
  for (let i = 0; i < typeCode.length; i++) h = (Math.imul(h, 33) + typeCode.charCodeAt(i)) >>> 0;
  return ATMOSPHERE_TINTS[h % ATMOSPHERE_TINTS.length];
}

/** Superfície de magma da estrela, na cor dela. Manchas grandes e borradas, deslocando-se devagar. */
function createSolarMagmaTexture(colorHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const soft = document.createElement('canvas');
  soft.width = 512;
  soft.height = 512;
  if (!ctx) return new THREE.CanvasTexture(soft);
  const base = new THREE.Color(colorHex);
  let salt = 0;
  for (let i = 0; i < colorHex.length; i++) salt += colorHex.charCodeAt(i) * 0.17;
  const cool = base.clone().multiplyScalar(0.78);
  const warm = base.clone().lerp(new THREE.Color('#fff6e8'), 0.28);
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const wave =
        Math.sin((u + salt) * Math.PI * 2) * 0.5 +
        Math.sin((v * 1.3 + salt * 0.4) * Math.PI * 2) * 0.32 +
        Math.sin((u * 0.7 + v + salt) * Math.PI * 2) * 0.22;
      const t = Math.min(1, Math.max(0, 0.5 + wave * 0.22));
      const r = mix(cool.r, warm.r, t);
      const g = mix(cool.g, warm.g, t);
      const b = mix(cool.b, warm.b, t);
      const i = (y * size + x) * 4;
      data[i] = Math.round(r * 255);
      data[i + 1] = Math.round(g * 255);
      data[i + 2] = Math.round(b * 255);
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const sctx = soft.getContext('2d');
  if (!sctx) return new THREE.CanvasTexture(canvas);
  sctx.filter = 'blur(28px)';
  sctx.drawImage(canvas, -40, -40, 592, 592);
  const tex = new THREE.CanvasTexture(soft);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

/** Borda luminosa: ozônio no planeta, coroa na estrela. */
function makeLimbGlowMaterial(colorHex: string, strength: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uStrength: { value: strength },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uStrength;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float fresnel = pow(1.0 - clamp(dot(viewDir, normalize(vNormal)), 0.0, 1.0), 2.6);
        gl_FragColor = vec4(uColor, fresnel * uStrength);
      }
    `,
  });
}

const SUNLIT_WHITE = (() => {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
})();

/** Luz do sol na face do planeta: lado virado para a estrela claro, o oposto escuro. */
function makePlanetSunlightMaterial(map: THREE.Texture, tintHex: string, sunHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uTint: { value: new THREE.Color(tintHex) },
      uSun: { value: new THREE.Color(sunHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uTint;
      uniform vec3 uSun;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vec3 albedo = texture(uMap, vUv).rgb * uTint;
        vec3 n = normalize(vNormal);
        float ndl = dot(n, normalize(-vWorld));
        float day = smoothstep(-0.04, 0.2, ndl);
        vec3 sunTint = mix(vec3(1.0), uSun, 0.42);
        vec3 lit = albedo * sunTint * 1.4;
        vec3 night = albedo * vec3(0.035, 0.04, 0.055);
        gl_FragColor = vec4(mix(night, lit, day), 1.0);
      }
    `,
  });
}

/** Mundo queimado: três pedaços irregulares de rocha, lava na rachadura e destroços. */
function buildShatteredPlanet(radius: number, seed: number, maxAnisotropy: number): THREE.Group {
  const unit = (n: number) => {
    const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const yaw = unit(2) * Math.PI * 2;
  const tilt = (unit(3) - 0.5) * 0.55;
  const axes = [0, 1, 2].map((i) => {
    const a = yaw + (i * Math.PI * 2) / 3;
    return new THREE.Vector3(Math.cos(a), tilt + (i - 1) * 0.22, Math.sin(a)).normalize();
  });

  const src = new THREE.IcosahedronGeometry(1, 2).toNonIndexed();
  const srcPos = src.getAttribute('position');
  const srcUv = src.getAttribute('uv');
  const buckets: number[][] = [[], [], []];
  const centroid = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  for (let i = 0; i < srcPos.count; i += 3) {
    centroid.set(0, 0, 0);
    for (let k = 0; k < 3; k++) {
      vertex.fromBufferAttribute(srcPos, i + k);
      centroid.add(vertex);
    }
    centroid.multiplyScalar(1 / 3).normalize();
    let best = 0;
    let bestDot = -Infinity;
    for (let a = 0; a < 3; a++) {
      const d = centroid.dot(axes[a]);
      if (d > bestDot) {
        bestDot = d;
        best = a;
      }
    }
    buckets[best].push(i, i + 1, i + 2);
  }

  const tex = getDestroyedPlanetTexture(seed, maxAnisotropy);
  const rockMat = new THREE.MeshBasicMaterial({
    map: tex.map,
    emissiveMap: tex.emissiveMap,
    emissive: new THREE.Color('#ff7a2a'),
    emissiveIntensity: 0.95,
    bumpMap: tex.bumpMap,
    bumpScale: radius * 0.18,
    roughness: 0.9,
    metalness: 0.05,
  } as any);

  const ruin = new THREE.Group();
  ruin.name = 'ruin';

  buckets.forEach((indices, chunkIndex) => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const axis = axes[chunkIndex];
    for (const idx of indices) {
      vertex.fromBufferAttribute(srcPos, idx);
      const n = vertex.clone().normalize();
      const lump = 0.86 + rockNoise(n.x, n.y, n.z, seed + chunkIndex * 19) * 0.22;
      const facing = Math.max(0, n.dot(axis));
      vertex.copy(n).multiplyScalar(radius * lump);
      vertex.addScaledVector(axis, radius * (0.1 + facing * 0.26));
      positions.push(vertex.x, vertex.y, vertex.z);
      if (srcUv) {
        uvs.push(srcUv.getX(idx), srcUv.getY(idx));
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    if (uvs.length > 0) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    ruin.add(new THREE.Mesh(geo, rockMat));
  });
  src.dispose();

  const coreGeo = new THREE.IcosahedronGeometry(radius * 0.58, 1);
  const corePos = coreGeo.getAttribute('position');
  for (let i = 0; i < corePos.count; i++) {
    vertex.fromBufferAttribute(corePos, i);
    const n = vertex.clone().normalize();
    const lump = 0.82 + Math.abs(rockNoise(n.x, n.y, n.z, seed + 90)) * 0.36;
    vertex.copy(n).multiplyScalar(radius * 0.58 * lump);
    corePos.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  corePos.needsUpdate = true;
  coreGeo.computeVertexNormals();
  const core = new THREE.Mesh(
    coreGeo,
    new THREE.MeshBasicMaterial({
      color: '#7f1d1d',
      emissive: new THREE.Color('#ffb020'),
      emissiveIntensity: 1.65,
      roughness: 0.38,
      metalness: 0.02,
    } as any)
  );
  core.name = 'lava-core';
  ruin.add(core);
  ruin.add(new THREE.PointLight('#ff6a1a', 1.8, radius * 7.5, 1.5));

  const debris = new THREE.Group();
  debris.name = 'debris';
  const basalt = new THREE.MeshBasicMaterial({ color: '#2a2426', roughness: 0.94, metalness: 0.08 } as any);
  const ember = new THREE.MeshBasicMaterial({
    color: '#3f241c',
    emissive: new THREE.Color('#ea580c'),
    emissiveIntensity: 0.7,
    roughness: 0.72,
  } as any);
  for (let i = 0; i < 11; i++) {
    const size = radius * (0.08 + unit(10 + i) * 0.14);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(size, 0), i % 3 === 0 ? ember : basalt);
    const ang = unit(30 + i) * Math.PI * 2;
    const elev = (unit(50 + i) - 0.5) * radius * 0.7;
    const dist = radius * (1.7 + unit(70 + i) * 0.95);
    rock.position.set(Math.cos(ang) * dist, elev, Math.sin(ang) * dist);
    const sx = 0.7 + unit(90 + i) * 0.8;
    rock.scale.set(sx, 0.35 + unit(110 + i) * 0.7, 0.65 + unit(130 + i) * 0.6);
    rock.rotation.set(unit(150 + i) * 4, unit(170 + i) * 4, unit(190 + i) * 4);
    debris.add(rock);
  }
  ruin.add(debris);
  return ruin;
}

interface CometNucleusTextures {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

interface CometVisualData {
  nucleusGroup: THREE.Group;
  tailGroup: THREE.Group;
  comaSprites: Array<{ sprite: THREE.Sprite; baseScale: number; baseOpacity: number; phase: number }>;
  lastTailAngle: number;
}

interface BlackHoleVisualData {
  root: THREE.Group;
  photonMat: THREE.ShaderMaterial;
  diskMat: THREE.ShaderMaterial;
  lensMat: THREE.ShaderMaterial;
  lensPlane: THREE.Mesh;
  jetGroup: THREE.Group | null;
  haloSprites: Array<{ sprite: THREE.Sprite; baseScale: number; baseOpacity: number; phase: number }>;
}

const cometNucleusTexCache = new Map<number, CometNucleusTextures>();
let cometIonTailTexCache: THREE.CanvasTexture | null = null;
let cometDustTailTexCache: THREE.CanvasTexture | null = null;

function getCometNucleusTextures(seed: number, maxAnisotropy: number): CometNucleusTextures {
  const variant = Math.abs(seed) % 6;
  const cached = cometNucleusTexCache.get(variant);
  if (cached) return cached;

  const unit = (n: number) => {
    const x = Math.sin((variant + 11) * 37.71 + n * 91.37) * 43758.5453;
    return x - Math.floor(x);
  };

  const w = 256;
  const h = 256;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = w;
  emCanvas.height = h;
  const eCtx = emCanvas.getContext('2d')!;

  // Dark carbonaceous regolith base
  const baseGrad = cCtx.createLinearGradient(0, 0, w, h);
  baseGrad.addColorStop(0, '#1e293b');
  baseGrad.addColorStop(0.5, '#334155');
  baseGrad.addColorStop(1, '#1f2937');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Dusty silicate & frost mottling
  for (let i = 0; i < 95; i++) {
    const x = unit(i * 3) * w;
    const y = unit(i * 3 + 1) * h;
    const r = 4 + unit(i * 3 + 2) * 18;
    const frost = unit(i * 7 + 5) > 0.62;
    cCtx.fillStyle = frost ? 'rgba(186, 230, 253, 0.24)' : 'rgba(15, 23, 42, 0.34)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const bv = frost ? 168 : 65;
    bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.28)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Impact craters & frosty bright rims
  for (let i = 0; i < 26; i++) {
    const x = unit(400 + i * 3) * w;
    const y = unit(400 + i * 3 + 1) * h;
    const r = 4 + unit(400 + i * 3 + 2) * 13;

    const craterG = cCtx.createRadialGradient(x, y, 0, x, y, r);
    craterG.addColorStop(0, 'rgba(15, 23, 42, 0.72)');
    craterG.addColorStop(0.72, 'rgba(51, 65, 85, 0.55)');
    craterG.addColorStop(0.9, 'rgba(186, 230, 253, 0.42)');
    craterG.addColorStop(1, 'rgba(186, 230, 253, 0)');
    cCtx.fillStyle = craterG;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const bumpG = bCtx.createRadialGradient(x, y, 0, x, y, r);
    bumpG.addColorStop(0, 'rgba(22, 22, 22, 0.85)');
    bumpG.addColorStop(0.75, 'rgba(68, 68, 68, 0.6)');
    bumpG.addColorStop(0.92, 'rgba(232, 232, 232, 0.78)');
    bumpG.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bCtx.fillStyle = bumpG;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Volatile ice fissures (sublimation vents)
  cCtx.lineCap = 'round';
  bCtx.lineCap = 'round';
  eCtx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    let px = unit(800 + i * 11) * w;
    let py = unit(800 + i * 11 + 1) * h;
    cCtx.strokeStyle = 'rgba(224, 242, 254, 0.62)';
    cCtx.lineWidth = 1.1 + unit(800 + i * 11 + 2) * 1.4;
    bCtx.strokeStyle = 'rgba(24, 24, 24, 0.72)';
    bCtx.lineWidth = cCtx.lineWidth + 0.8;
    eCtx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
    eCtx.lineWidth = cCtx.lineWidth;

    cCtx.beginPath();
    bCtx.beginPath();
    eCtx.beginPath();
    cCtx.moveTo(px, py);
    bCtx.moveTo(px, py);
    eCtx.moveTo(px, py);
    for (let s = 0; s < 4; s++) {
      px += (unit(900 + i * 7 + s * 2) - 0.5) * 32;
      py += (unit(900 + i * 7 + s * 2 + 1) - 0.5) * 26;
      cCtx.lineTo(px, py);
      bCtx.lineTo(px, py);
      eCtx.lineTo(px, py);
    }
    cCtx.stroke();
    bCtx.stroke();
    eCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  const entry = { map, bumpMap, emissiveMap };
  cometNucleusTexCache.set(variant, entry);
  return entry;
}

function getCometIonTailTexture(maxAnisotropy: number): THREE.CanvasTexture {
  if (cometIonTailTexCache) return cometIonTailTexCache;
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const data = img.data;

  // y = 0 at tip (far tail), y = h - 1 at base (coma near nucleus) OR mapped v=0 base -> v=1 tip
  // Using canvas row 0 = tip (v=1), row h-1 = coma base (v=0) matches Three.js UV origin cleanly.
  for (let py = 0; py < h; py++) {
    const along = 1 - py / (h - 1); // 0 = coma base, 1 = tail tip
    const baseFadeIn = Math.min(1, along / 0.045);
    const tailFadeOut = Math.pow(Math.max(0, 1 - along), 1.65);
    const axialIntensity = baseFadeIn * tailFadeOut;

    const beamSigma = 0.14 + along * 0.24;
    for (let px = 0; px < w; px++) {
      const nx = (px / (w - 1)) * 2 - 1; // -1..1
      const radialEnv = Math.exp(-(nx * nx) / (2 * beamSigma * beamSigma));
      const edgeFade = Math.max(0, 1 - Math.pow(Math.abs(nx), 3.2));
      const filament =
        0.74 +
        0.16 * Math.sin(nx * 24 + along * 5.2) +
        0.1 * Math.cos(nx * 41 - along * 9.1);
      const alpha = Math.max(0, Math.min(1, axialIntensity * radialEnv * edgeFade * filament));

      const coreHeat = Math.exp(-(nx * nx) / 0.035) * Math.max(0, 1 - along * 1.15);
      const r = Math.min(255, Math.round(70 + coreHeat * 175));
      const g = Math.min(255, Math.round(188 + coreHeat * 64));
      const b = 255;

      const idx = (py * w + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  cometIonTailTexCache = tex;
  return tex;
}

function getCometDustTailTexture(maxAnisotropy: number): THREE.CanvasTexture {
  if (cometDustTailTexCache) return cometDustTailTexCache;
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const data = img.data;

  for (let py = 0; py < h; py++) {
    const along = 1 - py / (h - 1);
    const baseFadeIn = Math.min(1, along / 0.06);
    const tailFadeOut = Math.pow(Math.max(0, 1 - along), 1.4);
    const axial = baseFadeIn * tailFadeOut;
    const sigma = 0.22 + along * 0.28;

    for (let px = 0; px < w; px++) {
      const nx = (px / (w - 1)) * 2 - 1;
      const radial = Math.exp(-(nx * nx) / (2 * sigma * sigma));
      const edgeFade = Math.max(0, 1 - Math.pow(Math.abs(nx), 2.8));
      const wisp = 0.82 + 0.18 * Math.sin(nx * 14 - along * 4.4);
      const alpha = Math.max(0, Math.min(1, axial * radial * edgeFade * wisp));

      const warmCore = Math.max(0, 1 - along * 0.9);
      const idx = (py * w + px) * 4;
      data[idx] = Math.round(188 + warmCore * 56);
      data[idx + 1] = Math.round(212 + warmCore * 38);
      data[idx + 2] = 246;
      data[idx + 3] = Math.round(alpha * 225);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  cometDustTailTexCache = tex;
  return tex;
}

function makeTailStripGeometry(
  length: number,
  baseWidth: number,
  tipWidth: number,
  curveX: number,
  segments = 14,
  startZ = 0.85
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = startZ + t * length;
    const xCenter = curveX * t * t;
    const halfW = (baseWidth + (tipWidth - baseWidth) * Math.pow(t, 0.82)) * 0.5;
    positions.push(xCenter - halfW, 0, z);
    positions.push(xCenter + halfW, 0, z);
    uvs.push(0, t);
    uvs.push(1, t);
    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildRealisticComet3D(
  seed: number,
  maxAnisotropy: number
): { root: THREE.Group; cometData: CometVisualData } {
  const unit = (n: number) => {
    const x = Math.sin(seed * 19.31 + n * 73.17) * 43758.5453;
    return x - Math.floor(x);
  };

  const root = new THREE.Group();
  const nucleusGroup = new THREE.Group();
  root.add(nucleusGroup);

  const tex = getCometNucleusTextures(seed, maxAnisotropy);
  const rockIceMat = new THREE.MeshStandardMaterial({
    map: tex.map,
    bumpMap: tex.bumpMap,
    bumpScale: 0.16,
    emissiveMap: tex.emissiveMap,
    emissive: new THREE.Color('#38bdf8'),
    emissiveIntensity: 0.65,
    roughness: 0.86,
    metalness: 0.08,
  });

  const makeIrregularLobe = (
    baseRadius: number,
    subSeed: number,
    scaleVec: [number, number, number],
    waistPinch: boolean
  ): THREE.Mesh => {
    const geo = new THREE.IcosahedronGeometry(baseRadius, 2);
    const pos = geo.getAttribute('position');
    const craters = [0, 1, 2, 3].map((ci) => {
      const th = unit(subSeed + ci * 7) * Math.PI * 2;
      const ph = Math.acos(2 * unit(subSeed + ci * 7 + 1) - 1);
      return {
        dir: new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)),
        angWidth: 0.34 + unit(subSeed + ci * 7 + 2) * 0.24,
        depth: 0.14 + unit(subSeed + ci * 7 + 3) * 0.12,
      };
    });

    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      n.copy(v).normalize();
      const coarse = rockNoise(n.x * 1.15, n.y * 1.15, n.z * 1.15, subSeed);
      const ridge = Math.abs(rockNoise(n.x * 2.4, n.y * 2.4, n.z * 2.4, subSeed + 41));
      let radScale = 0.84 + coarse * 0.22 + ridge * 0.11;
      if (waistPinch) {
        const neck = Math.exp(-(n.x * n.x) * 5.2) * (0.14 + Math.max(0, -n.y) * 0.08);
        radScale -= neck;
      }
      for (const cr of craters) {
        const dAngle = Math.acos(THREE.MathUtils.clamp(n.dot(cr.dir), -1, 1));
        if (dAngle < cr.angWidth) {
          const u = dAngle / cr.angWidth;
          const bowl = (1 - u * u) * cr.depth;
          const rim = Math.exp(-Math.pow((u - 0.86) * 7, 2)) * cr.depth * 0.28;
          radScale = radScale - bowl + rim;
        }
      }
      v.copy(n).multiplyScalar(baseRadius * radScale);
      v.set(v.x * scaleVec[0], v.y * scaleVec[1], v.z * scaleVec[2]);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, rockIceMat);
  };

  // Bilobed sculpted irregular nucleus (main body + offset secondary lobe + orbiting debris fragments)
  const mainLobe = makeIrregularLobe(0.95, seed + 3, [1.34, 0.82, 0.98], true);
  mainLobe.rotation.set(unit(1) * 0.6, unit(2) * 2.2, unit(3) * 0.5);
  nucleusGroup.add(mainLobe);

  const subLobe = makeIrregularLobe(0.62, seed + 29, [1.1, 0.9, 0.94], false);
  subLobe.position.set(0.82, 0.14, 0.22);
  subLobe.rotation.set(unit(4) * 1.4, unit(5) * 2.0, unit(6) * 0.8);
  nucleusGroup.add(subLobe);

  for (let f = 0; f < 5; f++) {
    const frag = makeIrregularLobe(0.11 + unit(120 + f) * 0.09, seed + 70 + f * 13, [1.25, 0.78, 1.05], false);
    const ang = (f / 5) * Math.PI * 2 + unit(140 + f) * 0.6;
    const dist = 1.55 + unit(150 + f) * 0.55;
    frag.position.set(Math.cos(ang) * dist, (unit(160 + f) - 0.5) * 0.75, Math.sin(ang) * dist);
    frag.rotation.set(f * 1.1, f * 0.7, f * 0.5);
    nucleusGroup.add(frag);
  }

  // Single unified rear luminous tail (points opposite orbital motion along local +Z)
  const tailGroup = new THREE.Group();
  root.add(tailGroup);

  // Coma soft luminous envelope blended seamlessly toward the rear tail
  const comaSprites: CometVisualData['comaSprites'] = [];
  const innerComa = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture('#e0f2fe'),
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  innerComa.position.set(0, 0, 0.35);
  innerComa.scale.set(4.0, 4.0, 1);
  tailGroup.add(innerComa);
  comaSprites.push({ sprite: innerComa, baseScale: 4.0, baseOpacity: 0.58, phase: 0 });

  const outerComa = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture('#38bdf8'),
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  outerComa.position.set(0, 0, 1.45);
  outerComa.scale.set(8.2, 8.2, 1);
  tailGroup.add(outerComa);
  comaSprites.push({ sprite: outerComa, baseScale: 8.2, baseOpacity: 0.3, phase: 1.7 });

  const ionTex = getCometIonTailTexture(maxAnisotropy);
  const dustTex = getCometDustTailTexture(maxAnisotropy);

  // Outer soft luminous plume anchored behind the coma
  const plumeGeo = makeTailStripGeometry(18.5, 2.0, 6.2, 0.55, 14, 0.9);
  const plumeMat = new THREE.MeshBasicMaterial({
    map: dustTex,
    color: '#bae6fd',
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let dIdx = 0; dIdx < 2; dIdx++) {
    const plume = new THREE.Mesh(plumeGeo, plumeMat);
    plume.rotation.z = dIdx === 0 ? 0.1 : Math.PI * 0.5;
    tailGroup.add(plume);
  }

  // Primary ionized light tail streaming behind the nucleus
  const ionGeo = makeTailStripGeometry(20.0, 1.5, 4.4, 0.35, 14, 0.85);
  const ionMat = new THREE.MeshBasicMaterial({
    map: ionTex,
    color: '#7dd3fc',
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let pIdx = 0; pIdx < 3; pIdx++) {
    const plane = new THREE.Mesh(ionGeo, ionMat);
    plane.rotation.z = (pIdx * Math.PI) / 3;
    tailGroup.add(plane);
  }

  // Bright core light spine emerging cleanly behind the comet head
  const spineGeo = makeTailStripGeometry(14.5, 0.72, 1.7, 0.18, 10, 0.75);
  const spineMat = new THREE.MeshBasicMaterial({
    map: ionTex,
    color: '#f0f9ff',
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let pIdx = 0; pIdx < 2; pIdx++) {
    const spine = new THREE.Mesh(spineGeo, spineMat);
    spine.rotation.z = pIdx * (Math.PI / 2);
    tailGroup.add(spine);
  }

  return {
    root,
    cometData: {
      nucleusGroup,
      tailGroup,
      comaSprites,
      lastTailAngle: 0,
    },
  };
}

function updateRealisticComet3D(
  comet: CometVisualData,
  posX: number,
  posZ: number,
  velX: number,
  velZ: number,
  rawDelta: number,
  sceneAge: number
): void {
  // Slow physical tumble of irregular bilobed nucleus
  comet.nucleusGroup.rotation.x += rawDelta * 0.22;
  comet.nucleusGroup.rotation.y += rawDelta * 0.34;
  comet.nucleusGroup.rotation.z += rawDelta * 0.13;

  // Point single luminous tail cleanly behind the comet along its rear trajectory
  const vLen = Math.hypot(velX, velZ);
  let tailDirX: number;
  let tailDirZ: number;
  if (vLen > 0.0001) {
    tailDirX = -velX / vLen;
    tailDirZ = -velZ / vLen;
  } else {
    const r = Math.hypot(posX, posZ) || 1;
    tailDirX = posX / r;
    tailDirZ = posZ / r;
  }
  const desiredTailAngle = Math.atan2(tailDirX, tailDirZ);
  comet.lastTailAngle = desiredTailAngle;
  comet.tailGroup.rotation.y = desiredTailAngle;

  // Subtle shimmering coma glow
  for (let i = 0; i < comet.comaSprites.length; i++) {
    const cs = comet.comaSprites[i];
    const pulse = 1 + Math.sin(sceneAge * 2.8 + cs.phase) * 0.07;
    cs.sprite.scale.set(cs.baseScale * pulse, cs.baseScale * pulse, 1);
    (cs.sprite.material as THREE.SpriteMaterial).opacity =
      cs.baseOpacity * (0.92 + Math.sin(sceneAge * 3.4 + cs.phase) * 0.08);
  }
}

function buildRealisticBlackHole3D(
  sys: StarSystemFull,
  maxAnisotropy: number
): BlackHoleVisualData {
  const r = sys.starRadius;
  const isSuper = Boolean(sys.isSupermassive);
  const root = new THREE.Group();

  const innerHex = isSuper ? '#fff7ed' : '#f0f9ff';
  const midHex = isSuper ? '#fb923c' : '#c084fc';
  const outerHex = isSuper ? '#9a3412' : '#5b21b6';
  const jetHex = isSuper ? '#a5f3fc' : '#c084fc';

  // 1. Pitch-black event horizon singularity shadow
  const bhCore = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.76, 48, 48),
    new THREE.MeshBasicMaterial({ color: '#000000' })
  );
  bhCore.renderOrder = 2;
  root.add(bhCore);

  // 2. Grazing-angle Fresnel photon sphere rim
  const photonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    uniforms: {
      uInnerColor: { value: new THREE.Color(innerHex) },
      uMidColor: { value: new THREE.Color(midHex) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform vec3 uInnerColor;
      uniform vec3 uMidColor;
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float ndv = abs(dot(viewDir, normalize(vNormal)));
        float rim = pow(1.0 - clamp(ndv, 0.0, 1.0), 3.1);
        float shimmer = 0.88 + 0.12 * sin(uTime * 2.2 + vWorld.x * 1.4 - vWorld.z * 1.1);
        vec3 col = mix(uMidColor, uInnerColor, smoothstep(0.35, 0.95, rim));
        gl_FragColor = vec4(col, rim * 1.1 * shimmer);
      }
    `,
  });
  const photonMesh = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 48, 48), photonMat);
  photonMesh.renderOrder = 3;
  root.add(photonMesh);

  // 3. Relativistic swirling Keplerian accretion disk
  const innerR = r * 0.95;
  const outerR = r * 3.45;
  const diskGeo = new THREE.RingGeometry(innerR, outerR, 112, 10);
  diskGeo.rotateX(-Math.PI / 2);

  const diskMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uInnerColor: { value: new THREE.Color(innerHex) },
      uMidColor: { value: new THREE.Color(midHex) },
      uOuterColor: { value: new THREE.Color(outerHex) },
      uInnerR: { value: innerR },
      uOuterR: { value: outerR },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uInnerColor;
      uniform vec3 uMidColor;
      uniform vec3 uOuterColor;
      uniform float uInnerR;
      uniform float uOuterR;
      uniform float uTime;
      varying vec3 vLocalPos;
      void main() {
        float rad = length(vLocalPos.xz);
        float t = clamp((rad - uInnerR) / max(0.001, uOuterR - uInnerR), 0.0, 1.0);
        float angle = atan(vLocalPos.z, vLocalPos.x);

        float innerFade = smoothstep(0.0, 0.085, t);
        float outerFade = pow(1.0 - t, 1.75);
        float iscoRing = exp(-pow((t - 0.075) * 11.0, 2.0)) * 0.72;

        float spin1 = angle + uTime * (1.45 / (0.24 + t)) + 4.8 * (1.0 - t);
        float spin2 = angle * 2.0 + uTime * (2.1 / (0.28 + t)) + 8.4 * (1.0 - t);
        float streaks = 0.56 + 0.24 * sin(spin1 * 3.0 + sin(t * 14.0)) + 0.2 * cos(spin2 * 2.0 - t * 18.0);
        float rings = 0.78 + 0.22 * sin(t * 25.0 - uTime * 1.3 + sin(angle * 2.0) * 0.75);
        float doppler = 0.78 + 0.3 * cos(angle + 0.6);

        vec3 plasma = mix(uOuterColor, uMidColor, smoothstep(0.0, 0.62, 1.0 - t));
        plasma = mix(plasma, uInnerColor, clamp(iscoRing * 1.15 + smoothstep(0.28, 0.0, t) * 0.65, 0.0, 1.0));

        float alpha = clamp((innerFade * outerFade * streaks * rings * doppler + iscoRing * outerFade) * 1.15, 0.0, 1.0);
        gl_FragColor = vec4(plasma, alpha);
      }
    `,
  });
  const diskTiltGroup = new THREE.Group();
  diskTiltGroup.rotation.set(0.14, 0, -0.07);
  const diskMesh = new THREE.Mesh(diskGeo, diskMat);
  diskMesh.renderOrder = 3;
  diskTiltGroup.add(diskMesh);
  root.add(diskTiltGroup);

  // 4. Camera-aligned Gravitational Lensing Einstein Arc (bends far-side disk light over/under shadow)
  const lensMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uInnerColor: { value: new THREE.Color(innerHex) },
      uMidColor: { value: new THREE.Color(midHex) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uInnerColor;
      uniform vec3 uMidColor;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float rad = length(p);
        float ang = atan(p.y, p.x);

        float ring = exp(-pow((rad - 0.56) / 0.075, 2.0));
        float outerGlow = exp(-pow((rad - 0.58) / 0.18, 2.0)) * 0.28;
        float shadowCut = smoothstep(0.42, 0.51, rad);
        float polarArc = 0.45 + 0.55 * abs(sin(ang));
        float flow = 0.8 + 0.2 * sin(ang * 4.0 - uTime * 1.6 + rad * 12.0);

        vec3 col = mix(uMidColor, uInnerColor, smoothstep(0.18, 0.88, ring));
        float alpha = clamp((ring * polarArc * flow + outerGlow) * shadowCut * 0.85, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const lensPlane = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.15, r * 3.15), lensMat);
  lensPlane.renderOrder = 1;
  root.add(lensPlane);

  // 5. Soft multi-layer atmospheric corona glow
  const haloSprites: BlackHoleVisualData['haloSprites'] = [];
  const pushHalo = (scale: number, opacity: number, color: string, phase: number) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createRadialGlowTexture(color),
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sprite.scale.set(scale, scale, 1);
    root.add(sprite);
    haloSprites.push({ sprite, baseScale: scale, baseOpacity: opacity, phase });
  };
  pushHalo(r * 4.4, 0.34, midHex, 0);
  pushHalo(r * 7.8, 0.16, outerHex, 1.9);

  // 6. Feathered relativistic polar jets (crossed gradient plumes, prominent on supermassive)
  const jetGroup = new THREE.Group();
  const ionTex = getCometIonTailTexture(maxAnisotropy);
  const jetLen = isSuper ? 26 : 11;
  const jetGeo = makeTailStripGeometry(jetLen, r * 0.26, isSuper ? 2.4 : 1.05, 0, 12, r * 0.72);
  const jetMat = new THREE.MeshBasicMaterial({
    map: ionTex,
    color: jetHex,
    transparent: true,
    opacity: isSuper ? 0.52 : 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const dirSign of [1, -1]) {
    const pole = new THREE.Group();
    pole.rotation.x = dirSign > 0 ? -Math.PI / 2 : Math.PI / 2;
    for (let pIdx = 0; pIdx < 2; pIdx++) {
      const mesh = new THREE.Mesh(jetGeo, jetMat);
      mesh.rotation.z = pIdx * (Math.PI / 2);
      pole.add(mesh);
    }
    jetGroup.add(pole);
  }
  root.add(jetGroup);

  return {
    root,
    photonMat,
    diskMat,
    lensMat,
    lensPlane,
    jetGroup,
    haloSprites,
  };
}

function updateRealisticBlackHole3D(
  bh: BlackHoleVisualData,
  rawDelta: number,
  sceneAge: number,
  camera: THREE.Camera
): void {
  bh.photonMat.uniforms.uTime.value = sceneAge;
  bh.diskMat.uniforms.uTime.value = sceneAge;
  bh.lensMat.uniforms.uTime.value = sceneAge;
  bh.lensPlane.lookAt(camera.position);

  if (bh.jetGroup) {
    bh.jetGroup.rotation.y += rawDelta * 0.28;
  }

  for (let i = 0; i < bh.haloSprites.length; i++) {
    const h = bh.haloSprites[i];
    const pulse = 1 + Math.sin(sceneAge * 1.7 + h.phase) * 0.05;
    h.sprite.scale.set(h.baseScale * pulse, h.baseScale * pulse, 1);
    (h.sprite.material as THREE.SpriteMaterial).opacity =
      h.baseOpacity * (0.9 + Math.sin(sceneAge * 2.1 + h.phase) * 0.1);
  }
}

function systemFlightLimit(sys: StarSystemFull): number {
  let edge = sys.starExclusionRadius + 36;
  for (const planet of sys.planets) {
    edge = Math.max(edge, planet.orbitRadius + planet.radius + 6);
  }
  for (const phen of sys.phenomena) {
    const placed = Math.hypot(phen.position?.x ?? 0, phen.position?.z ?? 0);
    edge = Math.max(edge, placed + 8, (phen.orbitRadius ?? 0) + 8);
  }
  return edge;
}

function clampToSystem(x: number, z: number, limit: number): { x: number; z: number } {
  const dist = Math.hypot(x, z);
  if (dist <= limit || dist < 0.001) return { x, z };
  const scale = limit / dist;
  return { x: x * scale, z: z * scale };
}

function invisiblePlanetHitMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false } as any);
}

// Compute tangent-routed path around star exclusion & planetary spheres so ships steer around obstacles
function computeSafeTrajectory(
  start: TangentPoint,
  rawEnd: TangentPoint,
  exclusionRadius: number,
  obstacles: ObstacleCircle[] = []
): TangentPoint[] {
  let endX = rawEnd.x;
  let endZ = rawEnd.z;

  if (exclusionRadius > 0.5) {
    const endDist = Math.hypot(endX, endZ);
    if (endDist < exclusionRadius + 1.6) {
      const angle = endDist > 0.001 ? Math.atan2(endZ, endX) : 0;
      endX = Math.cos(angle) * (exclusionRadius + 2.2);
      endZ = Math.sin(angle) * (exclusionRadius + 2.2);
    }
  }

  // Push destination out of any planet/solid obstacle buffer
  for (const obs of obstacles) {
    const dx = endX - obs.x;
    const dz = endZ - obs.z;
    const d = Math.hypot(dx, dz);
    if (d < obs.radius + 1.2) {
      const a = d > 0.001 ? Math.atan2(dz, dx) : 0;
      endX = obs.x + Math.cos(a) * (obs.radius + 1.4);
      endZ = obs.z + Math.sin(a) * (obs.radius + 1.4);
    }
  }

  const end: TangentPoint = { x: endX, z: endZ };
  const pts: TangentPoint[] = [];

  if (exclusionRadius > 0.5) {
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const segLenSq = dx * dx + dz * dz;
    if (segLenSq > 0.01) {
      const t = Math.max(0, Math.min(1, -(start.x * dx + start.z * dz) / segLenSq));
      const closestDist = Math.hypot(start.x + t * dx, start.z + t * dz);
      if (closestDist < exclusionRadius + 0.6) {
        const a1 = Math.atan2(start.z, start.x);
        const a2 = Math.atan2(end.z, end.x);
        let diff = a2 - a1;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const arcRadius = exclusionRadius + 2.6;
        const steps = 6;
        for (let i = 1; i < steps; i++) {
          const a = a1 + (diff * i) / steps;
          pts.push({ x: Math.cos(a) * arcRadius, z: Math.sin(a) * arcRadius });
        }
      }
    }
  }

  // Insert lateral detour point if a planet blocks the chord
  const anchor = pts.length > 0 ? pts[pts.length - 1] : start;
  const sdx = end.x - anchor.x;
  const sdz = end.z - anchor.z;
  const sLenSq = sdx * sdx + sdz * sdz;
  if (sLenSq > 0.5 && obstacles.length > 0) {
    let bestT = 2;
    let blocking: ObstacleCircle | null = null;
    for (const obs of obstacles) {
      const t = Math.max(0, Math.min(1, ((obs.x - anchor.x) * sdx + (obs.z - anchor.z) * sdz) / sLenSq));
      if (t <= 0.05 || t >= 0.95) continue;
      const cx = anchor.x + t * sdx;
      const cz = anchor.z + t * sdz;
      const dist = Math.hypot(cx - obs.x, cz - obs.z);
      if (dist < obs.radius + 1.1 && t < bestT) {
        bestT = t;
        blocking = obs;
      }
    }
    if (blocking) {
      const segLen = Math.sqrt(sLenSq);
      const ux = sdx / segLen;
      const uz = sdz / segLen;
      const px = -uz;
      const pz = ux;
      const sideSign =
        (blocking.x - anchor.x) * px + (blocking.z - anchor.z) * pz >= 0 ? -1 : 1;
      const detourDist = blocking.radius + 2.8;
      pts.push({
        x: blocking.x + px * sideSign * detourDist,
        z: blocking.z + pz * sideSign * detourDist,
      });
    }
  }

  pts.push(end);
  return pts;
}

// Smooth real-time tangential deflection around nearby planets and exclusion zone.
// Keep-out is only the solid hull. Orbit altitude (radius + ~3.8) stays reachable,
// and the destination planet is ignored so a ship can enter and leave orbit.
function steerAroundObstacles(
  posX: number,
  posZ: number,
  desiredDirX: number,
  desiredDirZ: number,
  obstacles: ObstacleCircle[],
  starExclusion: number,
  outDir: THREE.Vector3,
  ignoreId?: string | null
): void {
  let sx = desiredDirX;
  let sz = desiredDirZ;
  const lookAhead = 4.4;

  // Star avoidance
  if (starExclusion > 0.5) {
    const starDist = Math.hypot(posX, posZ);
    const starSafe = starExclusion + 2.2;
    if (starDist < starSafe + 6.5 && starDist > 0.01) {
      const nx = posX / starDist;
      const nz = posZ / starDist;
      const dot = desiredDirX * (-nx) + desiredDirZ * (-nz);
      if (dot > 0 || starDist < starSafe) {
        const w = starDist < starSafe ? 2.8 : ((starSafe + 6.5 - starDist) / 6.5) * 1.4;
        const tx = -nz;
        const tz = nx;
        const side = tx * desiredDirX + tz * desiredDirZ >= 0 ? 1 : -1;
        sx += (nx * 0.9 + tx * side * 1.1) * w;
        sz += (nz * 0.9 + tz * side * 1.1) * w;
      }
    }
  }

  // Planet & solid obstacle tangential avoidance
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (ignoreId && obs.id && obs.id === ignoreId) continue;
    const rx = obs.x - posX;
    const rz = obs.z - posZ;
    const dist = Math.hypot(rx, rz);
    const avoidRad = obs.radius + 1.05;
    if (dist >= avoidRad + lookAhead || dist <= 0.01) continue;

    const outX = (posX - obs.x) / dist;
    const outZ = (posZ - obs.z) / dist;
    const proj = rx * desiredDirX + rz * desiredDirZ;
    // Already clear and heading away: do not trap the ship in a tangent orbit.
    if (proj <= 0 && dist > avoidRad + 0.45) continue;

    const ahead = Math.max(0, Math.min(proj, lookAhead));
    const closestX = posX + desiredDirX * ahead;
    const closestZ = posZ + desiredDirZ * ahead;
    const perpDist = Math.hypot(closestX - obs.x, closestZ - obs.z);
    if (perpDist >= avoidRad && dist >= avoidRad + 0.35) continue;

    const penetration = Math.max(0, avoidRad - Math.min(dist, perpDist));
    const urgency = THREE.MathUtils.clamp(0.25 + penetration / Math.max(0.85, obs.radius * 0.4), 0.25, 1.35);
    const tangX = -outZ;
    const tangZ = outX;
    const side = tangX * desiredDirX + tangZ * desiredDirZ >= 0 ? 1 : -1;
    const outWeight = dist < avoidRad ? 1.45 : 0.22;
    sx += (tangX * side * 1.25 + outX * outWeight) * urgency;
    sz += (tangZ * side * 1.25 + outZ * outWeight) * urgency;
  }

  outDir.set(sx, 0, sz);
  if (outDir.lengthSq() > 0.0001) {
    outDir.normalize();
  } else {
    outDir.set(desiredDirX, 0, desiredDirZ);
  }
}

// 3D ship models are generated by buildShipModel3D in ../engine/shipModels3D.ts

export const SolarSystemViewport: React.FC<SolarSystemViewportProps> = (props) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const floatActionRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const resumeRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!props.paused) {
      resumeRenderRef.current?.();
    }
  }, [props.paused]);

  // Store mutable simulation state across renders without tearing down WebGL
  const simRef = useRef<{
    shipPos: THREE.Vector3;
    shipRotY: number;
    shipSpeed: number;
    waypoints: TangentPoint[];
    manualTarget: TangentPoint | null;
    orbitingPlanetId: string | null;
    stationedPlanetId: string | null;
    stationedPhenomenonId: string | null;
    travelPlanetId: string | null;
    travelPhenomenonId: string | null;
    travelMissionTarget: Mission | null;
    cameraFocusPlanetId: string | null;
    cameraFocusPhenomenonId: string | null;
    cameraFocusTimer: number;
    cameraFocusGoalRadius: number | null;
    cameraFocusDesiredPhi: number | null;
    inspectPlanetId: string | null;
    inspectPhenomenonId: string | null;
    cameraLookTarget: THREE.Vector3;
    cameraTargetSnapped: boolean;
    lastFocusNonce: number;
    lastPhenFocusNonce: number;
    playerFireCooldown: number;
    enemyFireCooldowns: Record<string, number>;
    liveEnemies: Map<string, ActiveEnemy>;
    seenEnemyIds: Set<string>;
    accPlayerDmg: number;
    accReflectedDmg: number;
    pendingKilledIds: Set<string>;
    combatDirty: boolean;
    combatSyncTimer: number;
    lastPosSyncTime: number;
    lastReportedMoving: boolean;
    systemId: string;
    simTime: number;
    orbitAngle: number;
    landingPlanetId: string | null;
    landingProgress: number;
    landingHoldTimer: number;
    lastLandingNonce: number;
    lastBombardNonce: number;
    lastCombatBlastNonce: number;
    fleeWaypoints: TangentPoint[];
    fleeIndex: number;
    prevEnemyCount: number;
  }>({
    shipPos: new THREE.Vector3(props.campaign.playerPos.x, 0, props.campaign.playerPos.z),
    shipRotY: 0,
    shipSpeed: 0,
    waypoints: [],
    manualTarget: null,
    orbitingPlanetId: props.campaign.orbitingPlanetId,
    stationedPlanetId: props.approachedPlanetId ?? null,
    stationedPhenomenonId: props.atPhenomenonId ?? null,
    travelPlanetId: props.travelTargetPlanetId,
    travelPhenomenonId: props.travelTargetPhenomenonId,
    travelMissionTarget: null,
    cameraFocusPlanetId: null,
    cameraFocusPhenomenonId: null,
    cameraFocusTimer: 0,
    cameraFocusGoalRadius: null,
    cameraFocusDesiredPhi: null,
    inspectPlanetId: null,
    inspectPhenomenonId: null,
    cameraLookTarget: new THREE.Vector3(props.campaign.playerPos.x, 0, props.campaign.playerPos.z),
    cameraTargetSnapped: true,
    lastFocusNonce: props.planetFocusNonce ?? 0,
    lastPhenFocusNonce: props.phenomenonFocusNonce ?? 0,
    playerFireCooldown: 0,
    enemyFireCooldowns: {},
    liveEnemies: new Map(),
    seenEnemyIds: new Set(),
    accPlayerDmg: 0,
    accReflectedDmg: 0,
    pendingKilledIds: new Set(),
    combatDirty: false,
    combatSyncTimer: 0,
    lastPosSyncTime: 0,
    lastReportedMoving: false,
    systemId: props.system.id,
    simTime: props.campaign.gameTimeSeconds,
    orbitAngle: 0,
    landingPlanetId: null,
    landingProgress: 0,
    landingHoldTimer: 0,
    lastLandingNonce: 0,
    lastBombardNonce: 0,
    lastCombatBlastNonce: props.combatBlastPulse?.nonce ?? 0,
    fleeWaypoints: [],
    fleeIndex: 0,
    prevEnemyCount: props.activeEnemies.length,
  });

  // Sync incoming system changes & explicit planet/phenomenon travel buttons
  useEffect(() => {
    if (simRef.current.systemId !== props.system.id) {
      simRef.current.systemId = props.system.id;
      simRef.current.shipPos.set(props.campaign.playerPos.x, 0, props.campaign.playerPos.z);
      simRef.current.shipSpeed = 0;
      simRef.current.lastReportedMoving = false;
      simRef.current.waypoints = [];
      simRef.current.manualTarget = null;
      simRef.current.orbitingPlanetId = props.campaign.orbitingPlanetId;
      simRef.current.stationedPlanetId = null;
      simRef.current.stationedPhenomenonId = null;
      simRef.current.travelPlanetId = props.travelTargetPlanetId;
      simRef.current.travelPhenomenonId = props.travelTargetPhenomenonId;
      simRef.current.travelMissionTarget = null;
      simRef.current.cameraFocusPlanetId = null;
      simRef.current.cameraFocusPhenomenonId = null;
      simRef.current.cameraFocusTimer = 0;
      simRef.current.cameraFocusGoalRadius = null;
      simRef.current.cameraFocusDesiredPhi = null;
      simRef.current.inspectPlanetId = null;
      simRef.current.inspectPhenomenonId = null;
      simRef.current.cameraLookTarget.copy(simRef.current.shipPos);
      simRef.current.cameraTargetSnapped = true;
      simRef.current.liveEnemies.clear();
      simRef.current.seenEnemyIds.clear();
      simRef.current.simTime = props.campaign.gameTimeSeconds;
    }
  }, [
    props.system.id,
    props.campaign.playerPos.x,
    props.campaign.playerPos.z,
    props.campaign.orbitingPlanetId,
    props.travelTargetPlanetId,
    props.travelTargetPhenomenonId,
    props.campaign.gameTimeSeconds,
  ]);

  useEffect(() => {
    if (props.travelTargetPlanetId) {
      simRef.current.travelPlanetId = props.travelTargetPlanetId;
      simRef.current.travelPhenomenonId = null;
      simRef.current.orbitingPlanetId = null;
      simRef.current.stationedPlanetId = null;
      simRef.current.stationedPhenomenonId = null;
      simRef.current.manualTarget = null;
      simRef.current.waypoints = [];
      simRef.current.travelMissionTarget = null;
      simRef.current.landingProgress = 0;
      simRef.current.landingHoldTimer = 0;
      simRef.current.landingPlanetId = null;
      simRef.current.inspectPlanetId = null;
      simRef.current.inspectPhenomenonId = null;
      simRef.current.cameraFocusPlanetId = null;
      simRef.current.cameraFocusPhenomenonId = null;
      simRef.current.cameraFocusTimer = 0;
      simRef.current.cameraFocusGoalRadius = null;
      simRef.current.cameraFocusDesiredPhi = null;
      simRef.current.cameraTargetSnapped = false;
    } else {
      simRef.current.travelPlanetId = null;
    }
  }, [props.travelTargetPlanetId, props.planetTravelNonce]);

  useEffect(() => {
    if (props.travelTargetPhenomenonId) {
      simRef.current.travelPhenomenonId = props.travelTargetPhenomenonId;
      simRef.current.travelPlanetId = null;
      simRef.current.orbitingPlanetId = null;
      simRef.current.stationedPlanetId = null;
      simRef.current.stationedPhenomenonId = null;
      simRef.current.manualTarget = null;
      simRef.current.travelMissionTarget = null;
      simRef.current.waypoints = [];
      simRef.current.landingProgress = 0;
      simRef.current.landingHoldTimer = 0;
      simRef.current.landingPlanetId = null;
      simRef.current.inspectPlanetId = null;
      simRef.current.inspectPhenomenonId = null;
      simRef.current.cameraFocusPlanetId = null;
      simRef.current.cameraFocusPhenomenonId = null;
      simRef.current.cameraFocusTimer = 0;
      simRef.current.cameraFocusGoalRadius = null;
      simRef.current.cameraFocusDesiredPhi = null;
      simRef.current.cameraTargetSnapped = false;
    } else {
      simRef.current.travelPhenomenonId = null;
    }
  }, [props.travelTargetPhenomenonId, props.planetTravelNonce]);

  useEffect(() => {
    if (props.campaign.orbitingPlanetId && !props.travelTargetPlanetId) {
      simRef.current.orbitingPlanetId = props.campaign.orbitingPlanetId;
      simRef.current.stationedPlanetId = null;
      simRef.current.stationedPhenomenonId = null;
    } else if (!props.campaign.orbitingPlanetId && !props.travelTargetPlanetId && simRef.current.orbitingPlanetId) {
      const oldPlanetId = simRef.current.orbitingPlanetId;
      simRef.current.orbitingPlanetId = null;
      const orbPlanet = props.system.planets.find((p) => p.id === oldPlanetId);
      if (orbPlanet) {
        const len = Math.hypot(simRef.current.shipPos.x, simRef.current.shipPos.z);
        if (len > 0.1) {
          simRef.current.shipPos.x += (simRef.current.shipPos.x / len) * 2.5;
          simRef.current.shipPos.z += (simRef.current.shipPos.z / len) * 2.5;
        }
      }
    }
  }, [props.campaign.orbitingPlanetId, props.travelTargetPlanetId, props.system.planets]);

  useEffect(() => {
    if (!props.atPhenomenonId && simRef.current.stationedPhenomenonId) {
      simRef.current.stationedPhenomenonId = null;
    }
  }, [props.atPhenomenonId]);

  useEffect(() => {
    if (props.selectedPlanetId) {
      simRef.current.inspectPlanetId = props.selectedPlanetId;
      simRef.current.cameraFocusPlanetId = props.selectedPlanetId;
      simRef.current.inspectPhenomenonId = null;
      simRef.current.cameraFocusPhenomenonId = null;
      simRef.current.cameraFocusTimer = 1.45;
      simRef.current.cameraFocusGoalRadius = null;
      simRef.current.cameraFocusDesiredPhi = null;
      simRef.current.cameraTargetSnapped = false;
      simRef.current.lastFocusNonce = props.planetFocusNonce ?? 0;
    } else {
      simRef.current.inspectPlanetId = null;
      simRef.current.cameraFocusPlanetId = null;
      if (!simRef.current.inspectPhenomenonId) {
        simRef.current.cameraFocusTimer = 0;
        simRef.current.cameraFocusGoalRadius = null;
        simRef.current.cameraFocusDesiredPhi = null;
        simRef.current.cameraTargetSnapped = false;
      }
    }
  }, [props.selectedPlanetId, props.planetFocusNonce]);

  useEffect(() => {
    if (props.selectedPhenomenonId) {
      simRef.current.inspectPhenomenonId = props.selectedPhenomenonId;
      simRef.current.cameraFocusPhenomenonId = props.selectedPhenomenonId;
      simRef.current.inspectPlanetId = null;
      simRef.current.cameraFocusPlanetId = null;
      simRef.current.cameraFocusTimer = 1.45;
      simRef.current.cameraFocusGoalRadius = null;
      simRef.current.cameraFocusDesiredPhi = null;
      simRef.current.cameraTargetSnapped = false;
      simRef.current.lastPhenFocusNonce = props.phenomenonFocusNonce ?? 0;
    } else {
      simRef.current.inspectPhenomenonId = null;
      simRef.current.cameraFocusPhenomenonId = null;
      if (!simRef.current.inspectPlanetId) {
        simRef.current.cameraFocusTimer = 0;
        simRef.current.cameraFocusGoalRadius = null;
        simRef.current.cameraFocusDesiredPhi = null;
        simRef.current.cameraTargetSnapped = false;
      }
    }
  }, [props.selectedPhenomenonId, props.phenomenonFocusNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      container.innerHTML =
        '<div class="h-full w-full flex items-center justify-center text-slate-400 text-xs p-4 text-center">Visualização 3D indisponível neste dispositivo.</div>';
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : canvasPixelRatio(width, height));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07091c');
    scene.fog = new THREE.FogExp2('#07091c', 0.00085);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.5, 1200);
    camera.position.set(simRef.current.shipPos.x, 48, simRef.current.shipPos.z + 44);

    const controls = new OrbitControls(camera, renderer.domElement);
    // Section 20.1: Camera ALWAYS centered & locked on ship, rotation + zoom only, NO pan/drag map
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 16;
    controls.maxDistance = 240;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.12;
    controls.target.copy(simRef.current.shipPos);
    const onControlsStart = () => {
      simRef.current.cameraFocusPlanetId = null;
      simRef.current.cameraFocusPhenomenonId = null;
      simRef.current.cameraFocusTimer = 0;
    };
    controls.addEventListener('start', onControlsStart);

    const flareRoot = new THREE.Group();
    camera.add(flareRoot);
    scene.add(camera);
    const flareMap = createRadialGlowTexture('#ffffff');
    const flareBodies: Array<{
      sprite: THREE.Sprite;
      along: number;
      baseX: number;
      baseY: number;
      opacity: number;
      whiteMix: number;
      hueShift: number;
    }> = [];
    const addFlare = (
      along: number,
      baseX: number,
      baseY: number,
      opacity: number,
      whiteMix: number,
      hueShift: number
    ) => {
      const mat = new THREE.SpriteMaterial({
        map: flareMap,
        color: '#ffffff',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(baseX, baseY, 1);
      sprite.renderOrder = 40;
      sprite.visible = false;
      flareRoot.add(sprite);
      flareBodies.push({ sprite, along, baseX, baseY, opacity, whiteMix, hueShift });
    };
    addFlare(0, 5.2, 5.2, 0.45, 0.42, 0);
    addFlare(0, 11, 0.35, 0.28, 0.18, 0);
    addFlare(0.35, 1.5, 1.5, 0.22, 0.08, 0.015);
    addFlare(0.72, 2.1, 2.1, 0.2, 0, 0);
    addFlare(1.15, 1.1, 1.1, 0.16, 0.05, -0.02);
    addFlare(1.55, 1.7, 1.7, 0.14, 0, 0.03);
    let starFlareColor = '#fde68a';
    let starIsBlackHole = false;
    const sunHalos: THREE.Sprite[] = [];
    const blackHoles: BlackHoleVisualData[] = [];
    let sunMagma: { mesh: THREE.Mesh; tex: THREE.CanvasTexture } | null = null;
    const litPairs: Array<{ mesh: THREE.Mesh; unlit: THREE.Material; lit: THREE.ShaderMaterial }> = [];
    let sunlitApplied = false;
    const trackSunlit = (mesh: THREE.Mesh, map: THREE.Texture, tint: string, sunHex: string) => {
      litPairs.push({ mesh, unlit: mesh.material as THREE.Material, lit: makePlanetSunlightMaterial(map, tint, sunHex) });
    };
    const forgetSunlit = (mesh: THREE.Mesh) => {
      const index = litPairs.findIndex((pair) => pair.mesh === mesh);
      if (index < 0) return;
      const pair = litPairs[index];
      litPairs.splice(index, 1);
      if (mesh.material !== pair.unlit) pair.unlit.dispose();
      if (mesh.material !== pair.lit) pair.lit.dispose();
    };
    const applySunlight = (on: boolean) => {
      if (on === sunlitApplied) return;
      sunlitApplied = on;
      for (const pair of litPairs) pair.mesh.material = on ? pair.lit : pair.unlit;
    };
    const sunNdc = new THREE.Vector3();
    const camForward = new THREE.Vector3();
    const toSunDir = new THREE.Vector3();
    const flareColor = new THREE.Color();
    const flareWhite = new THREE.Color('#ffffff');

    // Ambient + Hemisphere + Star PointLight
    const hemiLight = new THREE.HemisphereLight('#93c5fd', '#0f172a', 0.195);
    scene.add(hemiLight);
    const starLight = new THREE.PointLight(propsRef.current.system.starColor, 4.5, 500, 0.4);
    starLight.position.set(0, 0, 0);
    scene.add(starLight);

    // Deep Starfield Background — várias cores, não um véu cinza
    const starCount = isSoftwareGl ? 700 : 1600;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const skyPalette = [
      [0.82, 0.9, 1],
      [0.45, 0.72, 1],
      [1, 0.86, 0.55],
      [1, 0.55, 0.68],
      [0.72, 0.55, 1],
      [0.4, 0.95, 0.82],
      [1, 0.42, 0.32],
      [0.95, 0.95, 1],
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 360 + (i % 140) * 1.6;
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / starCount);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) * 0.6 - 30;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const tint = skyPalette[i % skyPalette.length];
      const gain = (0.55 + (i % 5) * 0.1) * 0.3;
      starCol[i * 3] = tint[0] * gain;
      starCol[i * 3 + 1] = tint[1] * gain;
      starCol[i * 3 + 2] = tint[2] * gain;
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    bgGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const bgStars = new THREE.Points(
      bgGeo,
      new THREE.PointsMaterial({
        size: 1.25,
        sizeAttenuation: true,
        vertexColors: true,
        depthWrite: false,
      })
    );
    bgStars.renderOrder = -10;
    bgStars.frustumCulled = false;
    scene.add(bgStars);

    // System-scoped object group so switching systems rebuilds cleanly
    const sysGroup = new THREE.Group();
    scene.add(sysGroup);

    const planetMeshes = new Map<
      string,
      {
        group: THREE.Group;
        sphere: THREE.Mesh;
        data: PlanetData;
        isDestroyed: boolean;
        defenseBadge: {
          sprite: THREE.Sprite;
          canvas: HTMLCanvasElement;
          ctx: CanvasRenderingContext2D;
          tex: THREE.CanvasTexture;
          lastSec: number;
        };
      }
    >();
    const phenomenonMeshes = new Map<string, { group: THREE.Group; data: SystemPhenomenon; comet?: CometVisualData }>();
    const clickableMeshes: THREE.Object3D[] = [];
    const enemyMeshes = new Map<string, THREE.Group>();
    const npcTraffic: Array<{
      mesh: THREE.Group;
      pos: THREE.Vector3;
      fromPlanetId: string;
      toPlanetId: string;
      speed: number;
      factionId: string;
      phase: 'leave' | 'cruise' | 'enter' | 'berthed';
      anim: number;
      wait: number;
      baseScale: number;
    }> = [];
    const defenseEscorts: Array<{
      mesh: THREE.Group;
      pos: THREE.Vector3;
      planetId: string;
      phase: 'leave' | 'combat' | 'return';
      anim: number;
      orbitAngle: number;
      fireCooldown: number;
      baseScale: number;
    }> = [];
    let activeDefenseNonce = -1;
    const clearDefenseEscorts = () => {
      for (const esc of defenseEscorts) {
        scene.remove(esc.mesh);
        disposeObject3D(esc.mesh);
      }
      defenseEscorts.length = 0;
    };
    const squadronMeshes = new Map<
      string,
      {
        mesh: THREE.Group;
        visualKey: string;
        pos: THREE.Vector3;
        fireCooldown: number;
        techLevel: number;
        color: string;
      }
    >();
    const clearSquadronMeshes = () => {
      squadronMeshes.forEach((sq) => {
        scene.remove(sq.mesh);
        disposeObject3D(sq.mesh);
      });
      squadronMeshes.clear();
    };
    const rogueAsteroids: Array<{
      mesh: THREE.Group;
      orbitRadius: number;
      orbitSpeed: number;
      orbitPhase: number;
      eccentricity: number;
      cooldown: number;
      id: string;
    }> = [];
    const devastatedPlanetIds = new Set<string>();
    const obstaclePool: ObstacleCircle[] = [];
    let sceneAge = 0;

    // Projectile / beam / cataclysm transient VFX pool
    const vfxList: Array<{ mesh: THREE.Object3D; age: number; maxAge: number; vel?: THREE.Vector3; growRate?: number }> = [];
    const bombardBursts: Array<{
      planetId: string;
      delay: number;
      offsetDir: THREE.Vector3;
      scale: number;
      isMedium: boolean;
      playAudio: boolean;
    }> = [];

    // Player Ship Composite 3D Group (rebuilt dynamically when active ship/faction color/rarity changes)
    const initShip =
      propsRef.current.campaign.ships.find((s) => s.uid === propsRef.current.campaign.activeShipUid) ??
      propsRef.current.campaign.ships[0];
    const initHull = initShip ? HULLS_BY_ID[initShip.hullId] : null;
    const initFac = FACTIONS_BY_ID[initShip?.factionId ?? propsRef.current.campaign.chosenFactionId];
    const initColor = initFac?.color ?? initShip?.color ?? initHull?.color ?? '#38bdf8';
    const initRarity = initHull?.rarity ?? 'comum';
    const initVariant = getShipVariantForHull(initHull?.id, initHull?.hullShape);
    let currentShipVisualKey = `${initShip?.uid ?? ''}_${initShip?.hullId ?? ''}_${initColor}_${initRarity}_${initVariant}`;
    let playerShipGroup = buildShipModel3D({
      primaryColor: initColor,
      rarity: initRarity,
      variant: initVariant,
      scale: 1.15,
    });
    playerShipGroup.position.copy(simRef.current.shipPos);
    scene.add(playerShipGroup);

    // Destination Marker & Trajectory Line
    const destMarker = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.5, 24),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.85 } as any)
    );
    destMarker.rotation.x = -Math.PI / 2;
    destMarker.visible = false;
    scene.add(destMarker);

    const trajectoryLineMat = new THREE.LineDashedMaterial({
      color: '#38bdf8',
      dashSize: 1.4,
      gapSize: 0.9,
      transparent: true,
      opacity: 0.75,
    });
    const trajectoryLine = new THREE.Line(new THREE.BufferGeometry(), trajectoryLineMat);
    trajectoryLine.visible = false;
    scene.add(trajectoryLine);

    // Selected Planet Highlight Ring
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.52, 48),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide, transparent: true, opacity: 0.9 } as any)
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.visible = false;
    scene.add(selectionRing);

    // Combat Auto-Target 3D Ring
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.6, 2.0, 32),
      new THREE.MeshBasicMaterial({ color: '#ef4444', side: THREE.DoubleSide, transparent: true, opacity: 0.95 } as any)
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.visible = false;
    scene.add(targetRing);

    // Mining Beam & Spiral Particles
    const miningBeamGeo = new THREE.CylinderGeometry(0.14, 0.35, 1, 8);
    miningBeamGeo.translate(0, 0.5, 0);
    miningBeamGeo.rotateX(Math.PI / 2);
    const miningBeam = new THREE.Mesh(
      miningBeamGeo,
      new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.85 } as any)
    );
    miningBeam.visible = false;
    scene.add(miningBeam);

    const miningImpactRing = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.9, 24),
      new THREE.MeshBasicMaterial({ color: '#67e8f9', side: THREE.DoubleSide, transparent: true, opacity: 0.9 } as any)
    );
    miningImpactRing.visible = false;
    scene.add(miningImpactRing);

    // 2s Planet Orbital Scan Cone & Sweeping Rings
    const scanBeamGeo = new THREE.CylinderGeometry(0.14, 1.0, 1, 18, 1, true);
    scanBeamGeo.translate(0, 0.5, 0);
    scanBeamGeo.rotateX(Math.PI / 2);
    const scanBeamMat = new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const scanBeam = new THREE.Mesh(scanBeamGeo, scanBeamMat);
    scanBeam.visible = false;
    scene.add(scanBeam);

    const scanRingGeo = new THREE.TorusGeometry(1, 0.045, 10, 48);
    scanRingGeo.rotateX(Math.PI / 2);
    const scanSweepRing1Mat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const scanSweepRing1 = new THREE.Mesh(scanRingGeo, scanSweepRing1Mat);
    scanSweepRing1.visible = false;
    scene.add(scanSweepRing1);

    const scanSweepRing2Mat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const scanSweepRing2 = new THREE.Mesh(scanRingGeo, scanSweepRing2Mat);
    scanSweepRing2.visible = false;
    scene.add(scanSweepRing2);

    // Combat Mission Target Ship (Section 16.6)
    let missionTargetMesh: THREE.Group | null = null;
    let missionTargetRing: THREE.Mesh | null = null;

    // Build / Rebuild Solar System 3D objects
    let currentBuiltSystemId = '';
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const rebuildSystemScene = (sys: StarSystemFull) => {
      currentBuiltSystemId = sys.id;
      while (sysGroup.children.length > 0) {
        sysGroup.remove(sysGroup.children[0]);
      }
      planetMeshes.forEach((pm) => {
        pm.defenseBadge.tex.dispose();
        (pm.defenseBadge.sprite.material as THREE.SpriteMaterial).dispose();
      });
      planetMeshes.clear();
      phenomenonMeshes.clear();
      clickableMeshes.length = 0;
      npcTraffic.length = 0;
      for (const pair of litPairs) pair.lit.dispose();
      litPairs.length = 0;
      sunlitApplied = false;
      clearDefenseEscorts();
      activeDefenseNonce = -1;
      rogueAsteroids.length = 0;
      bombardBursts.length = 0;
      devastatedPlanetIds.clear();
      sceneAge = 0;
      missionTargetMesh = null;
      missionTargetRing = null;

      starLight.color.set(sys.starColor);
      starFlareColor = sys.starColor;
      starIsBlackHole = Boolean(sys.isBlackHole);
      sunHalos.length = 0;
      for (const bh of blackHoles) {
        disposeObject3D(bh.root);
      }
      blackHoles.length = 0;
      if (sunMagma) {
        sunMagma.tex.dispose();
        (sunMagma.mesh.material as THREE.Material).dispose();
        sunMagma = null;
      }

      // 1. Star or Black Hole
      if (sys.isBlackHole) {
        const bh = buildRealisticBlackHole3D(sys, maxAniso);
        sysGroup.add(bh.root);
        blackHoles.push(bh);
      } else {
        const starMesh = new THREE.Mesh(
          new THREE.SphereGeometry(sys.starRadius, 32, 32),
          new THREE.MeshBasicMaterial({ color: sys.starColor } as any)
        );
        sysGroup.add(starMesh);

        const magmaTex = createSolarMagmaTexture(sys.starColor);
        const magmaMesh = new THREE.Mesh(
          new THREE.SphereGeometry(sys.starRadius * 1.015, 48, 48),
          new THREE.MeshBasicMaterial({
            map: magmaTex,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
        );
        sysGroup.add(magmaMesh);
        sunMagma = { mesh: magmaMesh, tex: magmaTex };

        const corona = new THREE.Mesh(
          new THREE.SphereGeometry(sys.starRadius * 1.22, 32, 32),
          makeLimbGlowMaterial(sys.starColor, 0.58)
        );
        sysGroup.add(corona);

        const pushHalo = (scale: number, opacity: number, color: string) => {
          const sprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: createRadialGlowTexture(color),
              transparent: true,
              opacity,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          sprite.scale.set(scale, scale, 1);
          sprite.userData.baseScale = scale;
          sunHalos.push(sprite);
          sysGroup.add(sprite);
        };
        pushHalo(sys.starRadius * 2.2, 0.46, sys.starColor);
        pushHalo(sys.starRadius * 4.8, 0.23, sys.starColor);
        pushHalo(sys.starRadius * 8.2, 0.08, sys.starColor);
      }

      // 2. Star Gravitational Exclusion Zone (Visible Halo + Dashed Perimeter)
      const exclHalo = new THREE.Mesh(
        new THREE.RingGeometry(sys.starExclusionRadius - 0.6, sys.starExclusionRadius, 64),
        new THREE.MeshBasicMaterial({ color: '#f97316', side: THREE.DoubleSide, transparent: true, opacity: 0.2 } as any)
      );
      exclHalo.rotation.x = -Math.PI / 2;
      sysGroup.add(exclHalo);

      const exclPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        exclPts.push(new THREE.Vector3(Math.cos(a) * sys.starExclusionRadius, 0.05, Math.sin(a) * sys.starExclusionRadius));
      }
      const exclGeo = new THREE.BufferGeometry().setFromPoints(exclPts);
      const exclLine = new THREE.Line(
        exclGeo,
        new THREE.LineDashedMaterial({ color: '#fb923c', dashSize: 1.5, gapSize: 1.2, transparent: true, opacity: 0.75 })
      );
      exclLine.computeLineDistances();
      sysGroup.add(exclLine);

      // 3. System Nebula Backdrop (only inside nebula systems)
      if (sys.inNebula && sys.nebulaColor) {
        for (let i = 0; i < 6; i++) {
          const sp = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: createRadialGlowTexture(sys.nebulaColor),
              transparent: true,
              opacity: 0.1,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          const a = (i / 6) * Math.PI * 2;
          sp.position.set(Math.cos(a) * 90, -18, Math.sin(a) * 90);
          sp.scale.set(170, 170, 1);
          sysGroup.add(sp);
        }
      } else {
        const wash = [sys.starColor, '#7c3aed', '#0ea5e9', '#f43f5e'];
        for (let i = 0; i < wash.length; i++) {
          const sp = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: createRadialGlowTexture(wash[i]),
              transparent: true,
              opacity: 0.03,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          const a = (i / wash.length) * Math.PI * 2 + 0.4;
          sp.position.set(Math.cos(a) * 110, (i % 2 === 0 ? 24 : -36), Math.sin(a) * 110);
          sp.scale.set(190, 150, 1);
          sysGroup.add(sp);
        }
      }

      // 4. Asteroid Belts
      sys.asteroidBeltRadii.forEach((beltR) => {
        const rockCount = 90;
        const inst = new THREE.InstancedMesh(
          new THREE.DodecahedronGeometry(0.42, 0),
          new THREE.MeshBasicMaterial({ color: '#78716c', roughness: 0.9, metalness: 0.2 } as any),
          rockCount
        );
        const dummy = new THREE.Object3D();
        for (let k = 0; k < rockCount; k++) {
          const a = (k / rockCount) * Math.PI * 2 + (k % 5) * 0.08;
          const rr = beltR + ((k % 7) - 3) * 0.65;
          dummy.position.set(Math.cos(a) * rr, ((k % 3) - 1) * 0.4, Math.sin(a) * rr);
          dummy.rotation.set(k * 0.5, k * 0.9, 0);
          const sc = 0.6 + (k % 4) * 0.25;
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          inst.setMatrixAt(k, dummy.matrix);
        }
        inst.computeBoundingSphere();
        sysGroup.add(inst);
      });

      // 5. Planets + Orbit Lines + Moons + Rings (supports irregular lava level -1 & eccentricity)
      const camOverrides = propsRef.current.campaign.planetOverrides;
      sys.planets.forEach((p) => {
        const effLevel = camOverrides[p.id]?.level ?? p.level;
        const isDestroyed = effLevel === -1;
        if (isDestroyed) devastatedPlanetIds.add(p.id);
        const ecc = p.eccentricity ?? 0;

        const orbitPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 96; i++) {
          const a = (i / 96) * Math.PI * 2;
          orbitPts.push(new THREE.Vector3(Math.cos(a) * p.orbitRadius, -0.05, Math.sin(a) * p.orbitRadius * (1 - ecc)));
        }
        const orbitLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(orbitPts),
          new THREE.LineBasicMaterial({
            color: isDestroyed ? '#7c2d12' : '#334155',
            transparent: true,
            opacity: isDestroyed ? 0.55 : 0.45,
          })
        );
        sysGroup.add(orbitLine);

        const pGroup = new THREE.Group();
        const sphereGeo = new THREE.SphereGeometry(p.radius, 28, 28);
        const sphereMat = isDestroyed
          ? invisiblePlanetHitMaterial()
          : new THREE.MeshBasicMaterial({
              map: getPlanetTexture(p.typeCode, p.seed, maxAniso),
            } as any);
        const sphere = new THREE.Mesh(sphereGeo, sphereMat);
        if (isDestroyed) sphere.scale.setScalar(1.25);
        else trackSunlit(sphere, (sphereMat as THREE.MeshBasicMaterial).map as THREE.Texture, '#ffffff', sys.starColor);
        sphere.userData = { clickKind: 'planet', planetId: p.id };
        pGroup.add(sphere);
        clickableMeshes.push(sphere);

        if (isDestroyed) {
          pGroup.add(buildShatteredPlanet(p.radius, p.seed, maxAniso));
        } else {
          if (effLevel >= 1) {
            const atmoColor = atmosphereTint(p.typeCode, p.seed);
            const ozone = new THREE.Mesh(
              new THREE.SphereGeometry(p.radius * 1.14, 28, 28),
              makeLimbGlowMaterial(atmoColor, 0.48)
            );
            pGroup.add(ozone);
            const atmoHalo = new THREE.Sprite(
              new THREE.SpriteMaterial({
                map: createRadialGlowTexture(atmoColor),
                transparent: true,
                opacity: 0.16,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
              })
            );
            atmoHalo.scale.set(p.radius * 3.6, p.radius * 3.6, 1);
            pGroup.add(atmoHalo);
          }
          if (p.hasRings) {
            const ring = new THREE.Mesh(
              new THREE.RingGeometry(p.radius * 1.35, p.radius * 2.1, 48),
              new THREE.MeshBasicMaterial({
                color: p.ringColor,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.52,
              } as any)
            );
            ring.rotation.x = Math.PI / 2 - 0.3;
            pGroup.add(ring);
          }

          for (let m = 0; m < p.moonsCount; m++) {
            const moon = new THREE.Mesh(
              new THREE.SphereGeometry(0.32 + m * 0.06, 12, 12),
              new THREE.MeshBasicMaterial({ color: '#cbd5e1' } as any)
            );
            trackSunlit(moon, SUNLIT_WHITE, '#cbd5e1', sys.starColor);
            const ma = (m / Math.max(1, p.moonsCount)) * Math.PI * 2;
            const mr = p.radius * 1.65 + m * 0.9;
            moon.position.set(Math.cos(ma) * mr, 0.25 * (m - 1), Math.sin(ma) * mr);
            pGroup.add(moon);
          }
        }

        const t = propsRef.current.campaign.gameTimeSeconds;
        const a = p.orbitPhase + t * p.orbitSpeed;
        pGroup.position.set(Math.cos(a) * p.orbitRadius, 0, Math.sin(a) * p.orbitRadius * (1 - ecc));

        // 60s Defense Re-send Cooldown Badge floating directly above the planet
        const badgeCanvas = document.createElement('canvas');
        badgeCanvas.width = 256;
        badgeCanvas.height = 76;
        const badgeCtx = badgeCanvas.getContext('2d')!;
        const badgeTex = new THREE.CanvasTexture(badgeCanvas);
        badgeTex.minFilter = THREE.LinearFilter;
        badgeTex.magFilter = THREE.LinearFilter;
        const badgeMat = new THREE.SpriteMaterial({
          map: badgeTex,
          transparent: true,
          depthTest: false,
          depthWrite: false,
        });
        const badgeSprite = new THREE.Sprite(badgeMat);
        badgeSprite.position.set(0, p.radius + 2.4, 0);
        badgeSprite.renderOrder = 25;
        badgeSprite.visible = false;
        pGroup.add(badgeSprite);

        sysGroup.add(pGroup);
        planetMeshes.set(p.id, {
          group: pGroup,
          sphere,
          data: p,
          isDestroyed,
          defenseBadge: {
            sprite: badgeSprite,
            canvas: badgeCanvas,
            ctx: badgeCtx,
            tex: badgeTex,
            lastSec: -1,
          },
        });
      });

      // 6. System Phenomena (Nebula pocket, Errant Comet, Meteor Field, Shipwreck, Black Hole)
      sys.phenomena.forEach((ph) => {
        if ((propsRef.current.campaign.clearedHazards ?? []).includes(ph.id)) return;
        const phGroup = new THREE.Group();
        if (ph.kind === 'cometa_errante' && ph.orbitRadius) {
          const a0 = (ph.orbitPhase ?? 0) + propsRef.current.campaign.gameTimeSeconds * (ph.orbitSpeed ?? 0.03);
          const ecc0 = ph.eccentricity ?? 0.4;
          phGroup.position.set(
            Math.cos(a0) * ph.orbitRadius,
            0,
            Math.sin(a0) * ph.orbitRadius * (1 - ecc0)
          );
        } else {
          phGroup.position.set(ph.position.x, 0, ph.position.z);
        }

        let hitProxy: THREE.Object3D;
        let cometVisual: CometVisualData | undefined;
        if (ph.kind === 'nebulosa_sistema') {
          const cloud = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: createRadialGlowTexture(sys.nebulaColor ?? '#22d3ee'),
              transparent: true,
              opacity: 0.72,
              depthWrite: false,
            })
          );
          cloud.scale.set(11, 11, 1);
          phGroup.add(cloud);
          hitProxy = new THREE.Mesh(
            new THREE.SphereGeometry(3.2, 12, 12),
            new THREE.MeshBasicMaterial({ visible: false } as any)
          );
        } else if (ph.kind === 'cometa_errante') {
          const builtComet = buildRealisticComet3D(sys.seed + ph.id.length * 41, maxAniso);
          phGroup.add(builtComet.root);
          cometVisual = builtComet.cometData;
          if (ph.orbitRadius) {
            const a0 = (ph.orbitPhase ?? 0) + propsRef.current.campaign.gameTimeSeconds * (ph.orbitSpeed ?? 0.03);
            const spd0 = ph.orbitSpeed ?? 0.03;
            const ecc0 = ph.eccentricity ?? 0.4;
            updateRealisticComet3D(
              cometVisual,
              phGroup.position.x,
              phGroup.position.z,
              -Math.sin(a0) * ph.orbitRadius * spd0,
              Math.cos(a0) * ph.orbitRadius * (1 - ecc0) * spd0,
              0,
              0
            );
          }
          hitProxy = new THREE.Mesh(
            new THREE.SphereGeometry(2.3, 12, 12),
            new THREE.MeshBasicMaterial({ visible: false } as any)
          );
        } else if (ph.kind === 'destrocos_nave') {
          const hullPart = new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 0.8, 3.2),
            new THREE.MeshBasicMaterial({ color: '#64748b', metalness: 0.7, roughness: 0.5 } as any)
          );
          hullPart.rotation.set(0.2, 0.5, 0.35);
          const beacon = new THREE.Mesh(
            new THREE.SphereGeometry(0.35, 8, 8),
            new THREE.MeshBasicMaterial({ color: '#f59e0b' } as any)
          );
          beacon.position.y = 0.9;
          phGroup.add(hullPart, beacon);
          hitProxy = hullPart;
        } else if (ph.kind === 'buraco_negro') {
          const outerR = Math.max(4.6, sys.starRadius * 3.6);
          const probeRing = new THREE.Mesh(
            new THREE.RingGeometry(outerR - 0.12, outerR, 72),
            new THREE.MeshBasicMaterial({
              color: sys.isSupermassive ? '#fbbf24' : '#c084fc',
              transparent: true,
              opacity: 0.42,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          probeRing.rotation.x = -Math.PI / 2;
          phGroup.add(probeRing);
          hitProxy = new THREE.Mesh(
            new THREE.SphereGeometry(Math.max(6.2, sys.starRadius * 3.2), 14, 14),
            new THREE.MeshBasicMaterial({ visible: false } as any)
          );
        } else {
          // Campo de Meteoros: pelo menos 14 meteoros menores em movimento
          const meteorCount = 14;
          const colors = ['#a8a29e', '#78716c', '#94a3b8', '#64748b'];
          for (let m = 0; m < meteorCount; m++) {
            const angle = (m / meteorCount) * Math.PI * 2 + (m % 3) * 0.45;
            const ringR = 0.8 + ((m * 1.37) % 4.4);
            const size = 0.36 + (m % 4) * 0.14;
            const rock = new THREE.Mesh(
              new THREE.DodecahedronGeometry(size, 0),
              new THREE.MeshBasicMaterial({
                color: colors[m % colors.length],
                roughness: 0.88,
                metalness: m % 3 === 0 ? 0.35 : 0.1,
              } as any)
            );
            rock.position.set(
              Math.cos(angle) * ringR,
              ((m % 5) - 2) * 0.32,
              Math.sin(angle) * ringR
            );
            rock.rotation.set(m * 0.6, m * 1.1, m * 0.3);
            rock.userData = { rotSpeed: 0.35 + (m % 4) * 0.22 };
            phGroup.add(rock);
          }
          hitProxy = new THREE.Mesh(
            new THREE.SphereGeometry(4.8, 12, 12),
            new THREE.MeshBasicMaterial({ visible: false } as any)
          );
        }

        hitProxy.userData = { clickKind: 'phenomenon', phenomenonId: ph.id };
        phGroup.add(hitProxy);
        clickableMeshes.push(hitProxy);
        sysGroup.add(phGroup);
        phenomenonMeshes.set(ph.id, { group: phGroup, data: ph, comet: cometVisual });
      });

      // 7. Ambient NPC Ship Traffic departing lvl 3/4/5 planets (Section 16.5) with obstacle-aware steering
      const livingWorld = (planet: PlanetData) => (camOverrides[planet.id]?.level ?? planet.level) !== -1;
      const busyPlanets = sys.planets.filter((planet) => livingWorld(planet) && (camOverrides[planet.id]?.level ?? planet.level) >= 3);
      if (busyPlanets.length > 0 && sys.planets.length >= 2) {
        const trafficCount = busyPlanets.some((planet) => (camOverrides[planet.id]?.level ?? planet.level) >= 4) ? 5 : 3;
        for (let i = 0; i < trafficCount; i++) {
          const fromP = busyPlanets[i % busyPlanets.length];
          const destinations = sys.planets.filter((candidate) => candidate.id !== fromP.id && livingWorld(candidate));
          if (destinations.length === 0) continue;
          const toP = destinations[i % destinations.length];
          const fromLevel = camOverrides[fromP.id]?.level ?? fromP.level;
          const npcFacId = fromP.factionId ?? sys.controllingFactionId;
          const facColor = (npcFacId ? FACTIONS_BY_ID[npcFacId]?.color : undefined) ?? '#94a3b8';
          const baseScale = fromLevel >= 4 ? 0.9 : 0.72;
          const npcMesh = buildShipModel3D({
            primaryColor: facColor,
            rarity: getRarityFromTechLevel(fromLevel),
            variant: (i % 2) as 0 | 1,
            scale: 1,
          });
          const startPm = planetMeshes.get(fromP.id);
          const startPos = startPm ? startPm.group.position.clone() : new THREE.Vector3(fromP.orbitRadius, 0, 0);
          const departs = i % 2 === 0;
          const standoffAngle = fromP.orbitPhase + i * 1.1;
          const spawnRadius = departs ? fromP.radius * 0.72 : fromP.radius + 8 + (i % 3) * 3;
          const spawnPos = new THREE.Vector3(
            startPos.x + Math.cos(standoffAngle) * spawnRadius,
            0,
            startPos.z + Math.sin(standoffAngle) * spawnRadius
          );
          if (!departs) {
            const destPm = planetMeshes.get(toP.id);
            if (destPm) {
              spawnPos.lerp(destPm.group.position, 0.35);
            }
          }
          npcMesh.position.copy(spawnPos);
          npcMesh.scale.setScalar(departs ? baseScale * 0.2 : baseScale);
          sysGroup.add(npcMesh);
          npcTraffic.push({
            mesh: npcMesh,
            pos: spawnPos,
            fromPlanetId: fromP.id,
            toPlanetId: toP.id,
            speed: (fromP.level >= 4 ? 11.5 : 8.5) / 5,
            factionId: fromP.factionId ?? sys.controllingFactionId ?? 'neutral',
            phase: departs ? 'leave' : 'cruise',
            anim: 0,
            wait: 0,
            baseScale,
          });
        }
      }

      // 8. Rogue Crossing Asteroids on elliptical crossing orbits (can collide with planets in-scene)
      const rogueId = `${sys.id}_rogue_0`;
      if (
        !sys.isBlackHole &&
        sys.planets.length > 0 &&
        sys.seed % 5 === 0 &&
        sys.seed % 2 !== 0 &&
        !(propsRef.current.campaign.clearedHazards ?? []).includes(rogueId)
      ) {
        const maxOrbitR = sys.planets[sys.planets.length - 1].orbitRadius;
        const astGroup = new THREE.Group();
        astGroup.userData = { clickKind: 'hazard', hazardId: rogueId };
        const coreRock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.05, 0),
          new THREE.MeshBasicMaterial({
            color: '#57534e',
            emissive: '#7c2d12',
            emissiveIntensity: 0.28,
            roughness: 0.92,
            metalness: 0.18,
          } as any)
        );
        astGroup.add(coreRock);
        const chip = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.35, 0),
          new THREE.MeshBasicMaterial({ color: '#78716c', roughness: 0.9 } as any)
        );
        chip.position.set(1.05, 0.2, -0.55);
        astGroup.add(chip);
        const targetPlanet = sys.planets[1 % sys.planets.length];
        const orbR = Math.max(sys.starExclusionRadius + 10, Math.min(maxOrbitR + 8, targetPlanet.orbitRadius * 1.12));
        const ecc = 0.46;
        const phase = targetPlanet.orbitPhase + 1.35;
        astGroup.position.set(Math.cos(phase) * orbR, 0, Math.sin(phase) * orbR * (1 - ecc));
        sysGroup.add(astGroup);
        clickableMeshes.push(astGroup);
        rogueAsteroids.push({
          mesh: astGroup,
          orbitRadius: orbR,
          orbitSpeed: 0.05,
          orbitPhase: phase,
          eccentricity: ecc,
          cooldown: 0,
          id: rogueId,
        });
      }
    };

    rebuildSystemScene(propsRef.current.system);

    // Raycasting & Pointer Click Handling (differentiating drag vs click)
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const distMoved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (distMoved > 6) return; // Dragged to rotate camera

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      if (!Number.isFinite(mouse.x) || !Number.isFinite(mouse.y)) return;

      raycaster.setFromCamera(mouse, camera);

      // Check clickable 3D objects first
      const targets = [...clickableMeshes];
      if (missionTargetMesh) targets.push(missionTargetMesh);
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.clickKind) {
          obj = obj.parent;
        }
        if (obj?.userData?.clickKind === 'planet') {
          soundEngine.playClick();
          propsRef.current.onSelectPlanet(obj.userData.planetId);
          return;
        }
        if (obj?.userData?.clickKind === 'hazard') {
          soundEngine.playClick();
          const hazardId = String(obj.userData.hazardId ?? '');
          const ship =
            propsRef.current.campaign.ships.find((s) => s.uid === propsRef.current.campaign.activeShipUid) ??
            propsRef.current.campaign.ships[0];
          const weapon = ship?.weaponId ? WEAPONS_BY_ID[ship.weaponId] : null;
          if (weapon?.canBombard && weapon.attackLevel >= 2) {
            obj.visible = false;
            propsRef.current.onHazardCleared?.(hazardId);
            propsRef.current.onPlayerMessage?.('O tiro parte o asteroide. Ele se desfaz antes de chegar a qualquer mundo.');
          } else {
            propsRef.current.onPlayerMessage?.('Esse corpo não cede a um canhão comum. É preciso uma arma de bombardeio de nível dois ou mais.');
          }
          return;
        }
        if (obj?.userData?.clickKind === 'phenomenon') {
          soundEngine.playClick();
          propsRef.current.onSelectPhenomenon(obj.userData.phenomenonId);
          return;
        }
        if (obj?.userData?.clickKind === 'mission_target' && propsRef.current.combatMissionTarget && missionTargetMesh) {
          soundEngine.playClick();
          simRef.current.travelMissionTarget = propsRef.current.combatMissionTarget;
          simRef.current.travelPlanetId = null;
          simRef.current.travelPhenomenonId = null;
          simRef.current.manualTarget = null;
          simRef.current.orbitingPlanetId = null;
          simRef.current.stationedPlanetId = null;
          simRef.current.stationedPhenomenonId = null;
          simRef.current.landingProgress = 0;
          simRef.current.landingHoldTimer = 0;
          simRef.current.landingPlanetId = null;
          simRef.current.inspectPlanetId = null;
          simRef.current.inspectPhenomenonId = null;
          simRef.current.cameraFocusPlanetId = null;
          simRef.current.cameraFocusPhenomenonId = null;
          simRef.current.cameraFocusTimer = 0;
          simRef.current.cameraTargetSnapped = false;
          propsRef.current.onManualMapMove?.();
          propsRef.current.onLeavePlanetApproach?.();
          const mPos = missionTargetMesh.position;
          const obs: ObstacleCircle[] = [];
          planetMeshes.forEach((pm) => {
            obs.push({ x: pm.group.position.x, z: pm.group.position.z, radius: pm.data.radius, id: pm.data.id });
          });
          simRef.current.waypoints = computeSafeTrajectory(
            { x: simRef.current.shipPos.x, z: simRef.current.shipPos.z },
            { x: mPos.x, z: mPos.z },
            propsRef.current.system.starExclusionRadius,
            obs
          );
          return;
        }
      }

      // Click empty space on orbital plane -> Click-to-move (Section 2.1 + Section 14 tangent routing around star & planets)
      const hitPoint = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
        if (!Number.isFinite(hitPoint.x) || !Number.isFinite(hitPoint.z)) return;
        const hitDist = Math.hypot(hitPoint.x, hitPoint.z);
        const flightLimit = systemFlightLimit(propsRef.current.system);
        if (hitDist > flightLimit) {
          const clampScale = flightLimit / hitDist;
          hitPoint.x *= clampScale;
          hitPoint.z *= clampScale;
        }
        const obs: ObstacleCircle[] = [];
        planetMeshes.forEach((pm) => {
          obs.push({ x: pm.group.position.x, z: pm.group.position.z, radius: pm.data.radius, id: pm.data.id });
        });
        const safePath = computeSafeTrajectory(
          { x: simRef.current.shipPos.x, z: simRef.current.shipPos.z },
          { x: hitPoint.x, z: hitPoint.z },
          propsRef.current.system.starExclusionRadius,
          obs
        );
        simRef.current.waypoints = safePath;
        simRef.current.manualTarget = safePath[safePath.length - 1];
        simRef.current.orbitingPlanetId = null;
        simRef.current.stationedPlanetId = null;
        simRef.current.stationedPhenomenonId = null;
        simRef.current.travelPlanetId = null;
        simRef.current.travelPhenomenonId = null;
        simRef.current.travelMissionTarget = null;
        simRef.current.landingProgress = 0;
        simRef.current.landingHoldTimer = 0;
        simRef.current.landingPlanetId = null;
        simRef.current.inspectPlanetId = null;
        simRef.current.inspectPhenomenonId = null;
        simRef.current.cameraFocusPlanetId = null;
        simRef.current.cameraFocusPhenomenonId = null;
        simRef.current.cameraFocusTimer = 0;
        simRef.current.cameraTargetSnapped = false;
        propsRef.current.onManualMapMove?.();
        propsRef.current.onLeavePlanetApproach?.();
        propsRef.current.onShipMoveUpdate(
          { x: simRef.current.shipPos.x, z: simRef.current.shipPos.z },
          null,
          true
        );
      }
    };

    let contextLost = false;
    let lastViewOffsetKey = '';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      lastViewOffsetKey = '';
      currentBuiltSystemId = '';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      if (propsRef.current.rightPanelOpen && w >= 640) {
        const shift = propsRef.current.rightPanelHalfScreen ? 0.22 : 0.16;
        camera.setViewOffset(w, h, w * shift, 0, w, h);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : canvasPixelRatio(w, h));
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Main Game Loop
    const clock = new THREE.Clock();
    const _vec = new THREE.Vector3();
    const _dir = new THREE.Vector3();
    const _steer = new THREE.Vector3();
    const _goalVec = new THREE.Vector3();
    const _focusOffset = new THREE.Vector3();
    const _focusSpherical = new THREE.Spherical();
    const _projVec = new THREE.Vector3();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 16);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 4);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 16);
          }
        };
        frameId = window.setTimeout(poll, 4);
      } catch {
        frameId = window.setTimeout(cb, 16);
      }
    };

    const spawnShotVfx = (from: THREE.Vector3, to: THREE.Vector3, type: WeaponDamageType, customColor?: string) => {
      const color =
        customColor ??
        (type === 'laser'
          ? '#38bdf8'
          : type === 'cinetica'
          ? '#fbbf24'
          : type === 'plasma'
          ? '#c084fc'
          : '#fb923c');
      if (type === 'laser') {
        const dist = from.distanceTo(to);
        const geo = new THREE.CylinderGeometry(0.08, 0.08, dist, 6);
        geo.translate(0, dist / 2, 0);
        geo.rotateX(Math.PI / 2);
        const beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 } as any));
        beam.position.copy(from);
        beam.lookAt(to);
        scene.add(beam);
        vfxList.push({ mesh: beam, age: 0, maxAge: 0.14 });
      } else {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(type === 'missil' ? 0.35 : 0.22, 8, 8),
          new THREE.MeshBasicMaterial({ color } as any)
        );
        orb.position.copy(from);
        const vel = to.clone().sub(from).normalize().multiplyScalar(type === 'missil' ? 32 : 46);
        scene.add(orb);
        vfxList.push({ mesh: orb, age: 0, maxAge: 0.55, vel });
      }
      // Impact spark
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 } as any)
      );
      spark.position.copy(to);
      scene.add(spark);
      vfxList.push({ mesh: spark, age: 0, maxAge: 0.12 });
    };

    const convertPlanetToDestroyedMesh = (pm: { group: THREE.Group; sphere: THREE.Mesh; data: PlanetData; isDestroyed: boolean }) => {
      if (pm.isDestroyed) return;
      pm.isDestroyed = true;

      // Remove old rings/moons
      for (let idx = pm.group.children.length - 1; idx >= 0; idx--) {
        const ch = pm.group.children[idx];
        if (ch !== pm.sphere) {
          if (ch instanceof THREE.Mesh) forgetSunlit(ch);
          pm.group.remove(ch);
        }
      }

      forgetSunlit(pm.sphere);

      // Swap sphere geometry + material to irregular cracked molten basalt
      pm.sphere.geometry.dispose();
      if (Array.isArray(pm.sphere.material)) {
        pm.sphere.material.forEach((m) => m.dispose());
      } else {
        pm.sphere.material.dispose();
      }
      pm.sphere.geometry = new THREE.SphereGeometry(pm.data.radius, 16, 16);
      pm.sphere.material = invisiblePlanetHitMaterial();
      pm.sphere.scale.setScalar(1.25);
      pm.group.add(buildShatteredPlanet(pm.data.radius, pm.data.seed, maxAniso));
    };

    const triggerPlanetCataclysm = (
      pm: { group: THREE.Group; sphere: THREE.Mesh; data: PlanetData; isDestroyed: boolean },
      causeLabel: string
    ) => {
      const effLv = propsRef.current.campaign.planetOverrides[pm.data.id]?.level ?? pm.data.level;
      if (pm.isDestroyed || devastatedPlanetIds.has(pm.data.id) || effLv === -1) return;
      devastatedPlanetIds.add(pm.data.id);

      const impactOrigin = pm.group.position.clone();
      const rad = pm.data.radius;

      // Expanding thermal fireball + shockwave ring + flying magma shards
      const fireball = new THREE.Mesh(
        new THREE.SphereGeometry(rad * 0.9, 16, 16),
        new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.85 } as any)
      );
      fireball.position.copy(impactOrigin);
      scene.add(fireball);
      vfxList.push({ mesh: fireball, age: 0, maxAge: 0.85, growRate: 3.6 });

      const shockRing = new THREE.Mesh(
        new THREE.RingGeometry(rad * 0.85, rad * 1.3, 36),
        new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide, transparent: true, opacity: 0.9 } as any)
      );
      shockRing.rotation.x = -Math.PI / 2;
      shockRing.position.copy(impactOrigin);
      scene.add(shockRing);
      vfxList.push({ mesh: shockRing, age: 0, maxAge: 1.05, growRate: 5.5 });

      for (let d = 0; d < 16; d++) {
        const theta = (d / 16) * Math.PI * 2;
        const elev = ((d % 5) - 2) * 0.35;
        const shard = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.28 + (d % 3) * 0.14, 0),
          new THREE.MeshBasicMaterial({ color: d % 2 === 0 ? '#f97316' : '#fef08a' } as any)
        );
        shard.position.copy(impactOrigin);
        const speed = 10 + (d % 4) * 4.5;
        scene.add(shard);
        vfxList.push({
          mesh: shard,
          age: 0,
          maxAge: 1.2,
          vel: new THREE.Vector3(Math.cos(theta) * speed, elev * speed * 0.5, Math.sin(theta) * speed),
        });
      }

      soundEngine.playExplosion();
      convertPlanetToDestroyedMesh(pm);
      propsRef.current.onPlanetDevastated?.(pm.data.id, causeLabel);
    };

    let pausedIdle = false;

    const tick = () => {
      if (disposed) return;
      if (propsRef.current.paused) {
        pausedIdle = true;
        return;
      }
      const rawDelta = Math.min(0.05, Math.max(0.001, clock.getDelta()));
      const p = propsRef.current;
      const dt = rawDelta * p.timeScale;
      const sim = simRef.current;

      if (currentBuiltSystemId !== p.system.id) {
        sim.simTime = p.campaign.gameTimeSeconds;
        rebuildSystemScene(p.system);
      }
      applySunlight(Boolean(p.realtimeLight));

      if (p.bombardPulse && p.bombardPulse.nonce !== sim.lastBombardNonce) {
        sim.lastBombardNonce = p.bombardPulse.nonce;
        const targetPm = planetMeshes.get(p.bombardPulse.planetId);
        if (targetPm) {
          const rad = Math.max(0.9, targetPm.data.radius);
          // 14 staggered small-to-medium explosions across the planet surface
          for (let i = 0; i < 14; i++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const offsetDir = new THREE.Vector3(
              Math.sin(phi) * Math.cos(theta),
              Math.abs(Math.cos(phi)) * 0.78 + 0.12,
              Math.sin(phi) * Math.sin(theta)
            ).normalize();
            const isMedium = i % 3 === 1;
            const scale = isMedium
              ? rad * (0.28 + Math.random() * 0.14)
              : rad * (0.14 + Math.random() * 0.1);
            bombardBursts.push({
              planetId: p.bombardPulse.planetId,
              delay: i * 0.12 + Math.random() * 0.06,
              offsetDir,
              scale,
              isMedium,
              playAudio: i === 0 || i % 3 === 0,
            });
          }

          // Launch 3 orbital bombardment salvo beams from player ship to planet
          for (let sIdx = 0; sIdx < 3; sIdx++) {
            const jitter = new THREE.Vector3(
              (Math.random() - 0.5) * rad * 0.65,
              (Math.random() - 0.2) * rad * 0.45,
              (Math.random() - 0.5) * rad * 0.65
            );
            const endPt = targetPm.group.position.clone().add(jitter);
            const dir = endPt.clone().sub(sim.shipPos);
            const len = Math.max(0.5, dir.length());
            const beam = new THREE.Mesh(
              new THREE.CylinderGeometry(0.11, 0.18, len, 6),
              new THREE.MeshBasicMaterial({
                color: sIdx === 1 ? '#fde047' : '#f97316',
                transparent: true,
                opacity: 0.92,
              } as any)
            );
            beam.position.copy(sim.shipPos).add(endPt).multiplyScalar(0.5);
            beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
            scene.add(beam);
            vfxList.push({ mesh: beam, age: -sIdx * 0.08, maxAge: 0.28 });
          }
        }
      }

      for (let bi = bombardBursts.length - 1; bi >= 0; bi--) {
        const b = bombardBursts[bi];
        b.delay -= rawDelta;
        if (b.delay <= 0) {
          const pm = planetMeshes.get(b.planetId);
          if (pm) {
            const localPos = b.offsetDir.clone().multiplyScalar(pm.data.radius * 1.04);
            const fireball = new THREE.Mesh(
              new THREE.SphereGeometry(b.scale, 12, 12),
              new THREE.MeshBasicMaterial({
                color: b.isMedium ? '#f97316' : '#fde047',
                transparent: true,
                opacity: 0.9,
              } as any)
            );
            fireball.position.copy(localPos);
            pm.group.add(fireball);
            vfxList.push({
              mesh: fireball,
              age: 0,
              maxAge: b.isMedium ? 0.65 : 0.45,
              growRate: b.isMedium ? 2.5 : 1.9,
            });

            const ring = new THREE.Mesh(
              new THREE.RingGeometry(b.scale * 0.45, b.scale * 0.95, 20),
              new THREE.MeshBasicMaterial({
                color: b.isMedium ? '#ef4444' : '#fb923c',
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.92,
              } as any)
            );
            ring.position.copy(localPos);
            ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.offsetDir);
            pm.group.add(ring);
            vfxList.push({
              mesh: ring,
              age: 0,
              maxAge: b.isMedium ? 0.7 : 0.5,
              growRate: b.isMedium ? 3.4 : 2.5,
            });

            if (b.playAudio) {
              soundEngine.playExplosion();
            }
          }
          bombardBursts.splice(bi, 1);
        }
      }

      // Smoothly advance orbital simulation time every frame (eliminates 250ms React interval stutter)
      sim.simTime += dt;
      const timeDiff = p.campaign.gameTimeSeconds - sim.simTime;
      if (Math.abs(timeDiff) > 15) {
        // Hard snap only on major timeline jump (warp/load)
        sim.simTime = p.campaign.gameTimeSeconds;
      } else if (Math.abs(timeDiff) > 0.25) {
        // Softly drift toward authoritative time without visual jumps
        sim.simTime += timeDiff * Math.min(1, rawDelta * 0.35);
      }

      // Self-heal NaN guards on simulation state
      if (!Number.isFinite(sim.shipPos.x) || !Number.isFinite(sim.shipPos.z)) {
        sim.shipPos.set(p.system.starExclusionRadius + 14, 0, 10);
        sim.waypoints = [];
        sim.manualTarget = null;
      }
      if (!Number.isFinite(sim.shipPos.y)) sim.shipPos.y = 0;
      if (!Number.isFinite(sim.shipSpeed)) sim.shipSpeed = 0;
      if (!Number.isFinite(sim.shipRotY)) sim.shipRotY = 0;
      if (!Number.isFinite(sim.simTime)) sim.simTime = p.campaign.gameTimeSeconds;

      // View offset only updated when drawer open state or dimensions actually change
      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || window.innerHeight;
      if (cw > 0 && ch > 0) {
        const useSplitOffset = p.rightPanelOpen && cw >= 640;
        const viewKey = `${useSplitOffset}_${Boolean(p.rightPanelHalfScreen)}_${cw}_${ch}`;
        if (viewKey !== lastViewOffsetKey) {
          lastViewOffsetKey = viewKey;
          camera.aspect = cw / ch;
          if (useSplitOffset) {
            const shift = p.rightPanelHalfScreen ? 0.22 : 0.16;
            camera.setViewOffset(cw, ch, cw * shift, 0, cw, ch);
          } else {
            camera.clearViewOffset();
          }
          camera.updateProjectionMatrix();
        }
      }



      // 1. Update Planet Orbits, Rogue Crossing Asteroids & Phenomena smoothly at full frame rate
      sceneAge += rawDelta;
      const t = sim.simTime;
      obstaclePool.length = 0;

      planetMeshes.forEach((pm) => {
        const { group, sphere, data } = pm;
        const ecc = data.eccentricity ?? 0;
        const a = data.orbitPhase + t * data.orbitSpeed;
        group.position.set(Math.cos(a) * data.orbitRadius, 0, Math.sin(a) * data.orbitRadius * (1 - ecc));
        sphere.rotation.y += rawDelta * (pm.isDestroyed ? 0.05 : 0.25);
        const ruin = pm.group.getObjectByName('ruin');
        if (ruin) {
          ruin.rotation.y += rawDelta * 0.1;
          const debris = ruin.getObjectByName('debris');
          if (debris) debris.rotation.y += rawDelta * 0.18;
        }

        // Live sync if campaign override converted a planet to -1 outside viewport
        const ovLevel = p.campaign.planetOverrides[data.id]?.level;
        if (ovLevel === -1 && !pm.isDestroyed) {
          convertPlanetToDestroyedMesh(pm);
        }

        // Update 60s planetary defense re-send countdown badge above planet
        const defCd = p.planetDefenseCooldowns?.[data.id] ?? 0;
        const badge = pm.defenseBadge;
        if (defCd > 0 && !pm.isDestroyed) {
          const sec = Math.ceil(defCd);
          badge.sprite.visible = true;
          if (sec !== badge.lastSec) {
            badge.lastSec = sec;
            const ctx2d = badge.ctx;
            const cw = badge.canvas.width;
            const ch = badge.canvas.height;
            ctx2d.clearRect(0, 0, cw, ch);

            ctx2d.fillStyle = 'rgba(24, 9, 18, 0.92)';
            ctx2d.strokeStyle = '#fb7185';
            ctx2d.lineWidth = 4;
            ctx2d.beginPath();
            ctx2d.roundRect(6, 6, cw - 12, ch - 12, 14);
            ctx2d.fill();
            ctx2d.stroke();

            ctx2d.textAlign = 'center';
            ctx2d.textBaseline = 'middle';
            ctx2d.fillStyle = '#fda4af';
            ctx2d.font = '700 18px ui-sans-serif, system-ui, sans-serif';
            ctx2d.fillText('REFORÇO EM', cw / 2, 24);

            ctx2d.fillStyle = '#fef08a';
            ctx2d.font = '800 30px ui-monospace, SFMono-Regular, monospace';
            ctx2d.fillText(`${sec}s`, cw / 2, 51);

            badge.tex.needsUpdate = true;
          }
          const camDist = camera.position.distanceTo(group.position);
          const badgeH = Math.max(2.2, Math.min(7.5, camDist * 0.055));
          const badgeW = badgeH * (256 / 76);
          badge.sprite.position.set(0, data.radius + Math.max(1.8, badgeH * 0.85), 0);
          badge.sprite.scale.set(badgeW, badgeH, 1);
        } else {
          badge.sprite.visible = false;
        }

        obstaclePool.push({
          x: group.position.x,
          z: group.position.z,
          radius: data.radius,
          id: data.id,
        });
      });

      phenomenonMeshes.forEach(({ group, data, comet }) => {
        if ((p.campaign.clearedHazards ?? []).includes(data.id)) {
          group.visible = false;
          return;
        }
        if (data.kind === 'cometa_errante' && data.orbitRadius) {
          const spd = data.orbitSpeed ?? 0.03;
          const a = (data.orbitPhase ?? 0) + t * spd;
          const ecc = data.eccentricity ?? 0.4;
          group.position.set(
            Math.cos(a) * data.orbitRadius,
            0,
            Math.sin(a) * data.orbitRadius * (1 - ecc)
          );
          group.rotation.y = 0;
          if (comet) {
            const velX = -Math.sin(a) * data.orbitRadius * spd;
            const velZ = Math.cos(a) * data.orbitRadius * (1 - ecc) * spd;
            updateRealisticComet3D(
              comet,
              group.position.x,
              group.position.z,
              velX,
              velZ,
              rawDelta,
              sceneAge
            );
          }
        } else if (data.kind === 'destrocos_nave') {
          group.rotation.y += rawDelta * 0.3;
          obstaclePool.push({ x: group.position.x, z: group.position.z, radius: 1.8 });
        } else if (data.kind === 'campo_meteoros') {
          group.rotation.y += rawDelta * 0.12;
          group.children.forEach((ch) => {
            const rs = ch.userData?.rotSpeed;
            if (typeof rs === 'number') {
              ch.rotation.x += rawDelta * rs;
              ch.rotation.y += rawDelta * rs * 0.7;
            }
          });
        }
      });

      for (const ast of rogueAsteroids) {
        if ((p.campaign.clearedHazards ?? []).includes(ast.id)) {
          ast.mesh.visible = false;
          continue;
        }
        if (ast.cooldown > 0) ast.cooldown = Math.max(0, ast.cooldown - rawDelta);
        const a = ast.orbitPhase + t * ast.orbitSpeed;
        ast.mesh.position.set(
          Math.cos(a) * ast.orbitRadius,
          0,
          Math.sin(a) * ast.orbitRadius * (1 - ast.eccentricity)
        );
        ast.mesh.rotation.x += rawDelta * 0.9;
        ast.mesh.rotation.y += rawDelta * 1.25;
      }

      // Cosmic Cataclysm Collision Detection (while player is present inside solar system scene)
      if (sceneAge > 3.5 && dt > 0) {
        const pmArray = Array.from(planetMeshes.values());
        const levelOf = (pm: { data: PlanetData }) =>
          propsRef.current.campaign.planetOverrides[pm.data.id]?.level ?? pm.data.level;

        const burstBody = (mesh: THREE.Object3D, id: string, line: string) => {
          if (!mesh.visible) return;
          if ((propsRef.current.campaign.clearedHazards ?? []).includes(id)) {
            mesh.visible = false;
            return;
          }
          mesh.visible = false;
          const burst = new THREE.Mesh(
            new THREE.SphereGeometry(1.2, 10, 10),
            new THREE.MeshBasicMaterial({ color: '#fdba74', transparent: true, opacity: 0.9 } as any)
          );
          burst.position.copy(mesh.getWorldPosition(new THREE.Vector3()));
          scene.add(burst);
          vfxList.push({ mesh: burst, age: 0, maxAge: 0.55, growRate: 4.2 });
          propsRef.current.onHazardCleared?.(id);
          if (line) propsRef.current.onPlayerMessage?.(line);
        };

        phenomenonMeshes.forEach(({ group, data }) => {
          if (data.kind !== 'cometa_errante' || !group.visible) return;
          for (const pm of pmArray) {
            if (pm.isDestroyed) continue;
            const dist = Math.hypot(group.position.x - pm.group.position.x, group.position.z - pm.group.position.z);
            const prime = levelOf(pm) === 5;
            if (prime && dist <= pm.data.radius + 7.5) {
              burstBody(group, data.id, `As defesas de ${pm.data.name} abrem fogo. O cometa se desfaz antes da crosta.`);
              break;
            }
            if (!prime && dist <= pm.data.radius + 1.7) {
              burstBody(group, data.id, '');
              triggerPlanetCataclysm(pm, 'Impacto de cometa');
              break;
            }
          }
        });

        for (const ast of rogueAsteroids) {
          if (!ast.mesh.visible) continue;
          if (ast.cooldown > 0) ast.cooldown = Math.max(0, ast.cooldown - rawDelta);
          for (const pm of pmArray) {
            if (pm.isDestroyed || ast.cooldown > 0) continue;
            const dist = Math.hypot(ast.mesh.position.x - pm.group.position.x, ast.mesh.position.z - pm.group.position.z);
            const prime = levelOf(pm) === 5;
            if (prime && dist <= pm.data.radius + 7.5) {
              burstBody(ast.mesh, ast.id, `As defesas de ${pm.data.name} interceptam o asteroide. Ele se desfaz no céu.`);
              break;
            }
            if (!prime && dist <= pm.data.radius + 1.7) {
              burstBody(ast.mesh, ast.id, '');
              triggerPlanetCataclysm(pm, 'Colisão de asteroide');
              break;
            }
          }
        }

        for (let i = 0; i < pmArray.length; i++) {
          for (let j = i + 1; j < pmArray.length; j++) {
            const pA = pmArray[i];
            const pB = pmArray[j];
            if (pA.isDestroyed && pB.isDestroyed) continue;
            const dist = Math.hypot(pA.group.position.x - pB.group.position.x, pA.group.position.z - pB.group.position.z);
            if (dist > pA.data.radius + pB.data.radius + 0.45) continue;
            const primeA = levelOf(pA) === 5;
            const primeB = levelOf(pB) === 5;
            pB.data.orbitPhase += 0.22;
            if (primeA && primeB) continue;
            if (primeA && !pB.isDestroyed) triggerPlanetCataclysm(pB, `Encontro com ${pA.data.name}`);
            else if (primeB && !pA.isDestroyed) triggerPlanetCataclysm(pA, `Encontro com ${pB.data.name}`);
            else {
              if (!pA.isDestroyed) triggerPlanetCataclysm(pA, `Colisão com ${pB.data.name}`);
              if (!pB.isDestroyed) triggerPlanetCataclysm(pB, `Colisão com ${pA.data.name}`);
            }
          }
        }
      }

      // Selection ring on planet or phenomenon
      if (p.selectedPlanetId && planetMeshes.has(p.selectedPlanetId)) {
        const pm = planetMeshes.get(p.selectedPlanetId)!;
        selectionRing.visible = true;
        selectionRing.position.copy(pm.group.position);
        const s = pm.data.radius * 1.15;
        selectionRing.scale.set(s, s, 1);
      } else if (p.selectedPhenomenonId && phenomenonMeshes.has(p.selectedPhenomenonId)) {
        const phm = phenomenonMeshes.get(p.selectedPhenomenonId)!;
        selectionRing.visible = true;
        selectionRing.position.copy(phm.group.position);
        selectionRing.scale.set(phm.data.kind === 'campo_meteoros' ? 4.2 : 2.6, phm.data.kind === 'campo_meteoros' ? 4.2 : 2.6, 1);
      } else {
        selectionRing.visible = false;
      }

      // Combat Mission Target Marker in System (Section 16.6)
      if (p.combatMissionTarget && p.combatMissionTarget.targetSystemId === p.system.id && !p.combatMissionTarget.targetEnemyDefeated && p.activeEnemies.length === 0) {
        if (missionTargetMesh && missionTargetMesh.userData?.missionId !== p.combatMissionTarget.id) {
          sysGroup.remove(missionTargetMesh);
          disposeObject3D(missionTargetMesh);
          if (missionTargetRing) sysGroup.remove(missionTargetRing);
          missionTargetMesh = null;
          missionTargetRing = null;
        }
        if (!missionTargetMesh) {
          const targetColor =
            (p.combatMissionTarget.targetFactionId
              ? FACTIONS_BY_ID[p.combatMissionTarget.targetFactionId]?.color
              : undefined) ?? '#ef4444';
          missionTargetMesh = buildShipModel3D({
            primaryColor: targetColor,
            rarity: getRarityFromTechLevel(Math.max(3, p.system.techLevel)),
            variant: hashShipVariant(p.combatMissionTarget.id),
            scale: 1.25,
          });
          missionTargetMesh.position.set(p.system.starExclusionRadius + 28, 0, -24);
          missionTargetMesh.userData = { clickKind: 'mission_target', missionId: p.combatMissionTarget.id };
          sysGroup.add(missionTargetMesh);

          missionTargetRing = new THREE.Mesh(
            new THREE.RingGeometry(2.2, 2.7, 32),
            new THREE.MeshBasicMaterial({ color: '#ef4444', side: THREE.DoubleSide, transparent: true, opacity: 0.9 } as any)
          );
          missionTargetRing.rotation.x = -Math.PI / 2;
          missionTargetRing.position.copy(missionTargetMesh.position);
          sysGroup.add(missionTargetRing);
        }
      } else if (missionTargetMesh) {
        sysGroup.remove(missionTargetMesh);
        if (missionTargetRing) sysGroup.remove(missionTargetRing);
        missionTargetMesh = null;
        missionTargetRing = null;
      }

      // 2. Authoritative Combat Enemies Sync (never let stale React props overwrite live damage!)
      if (p.activeEnemies.length === 0) {
        sim.liveEnemies.clear();
        sim.seenEnemyIds.clear();
        sim.accPlayerDmg = 0;
        sim.accReflectedDmg = 0;
        sim.pendingKilledIds.clear();
        sim.combatDirty = false;
      } else {
        const incomingIds = new Set(p.activeEnemies.map((e) => e.id));
        for (const key of Array.from(sim.liveEnemies.keys())) {
          if (!incomingIds.has(key)) {
            sim.liveEnemies.delete(key);
          }
        }
        for (const ae of p.activeEnemies) {
          if (!sim.seenEnemyIds.has(ae.id)) {
            sim.seenEnemyIds.add(ae.id);
            sim.liveEnemies.set(ae.id, { ...ae });
          }
        }
      }

      if (p.combatBlastPulse && p.combatBlastPulse.nonce !== sim.lastCombatBlastNonce) {
        sim.lastCombatBlastNonce = p.combatBlastPulse.nonce;
        const { damageAll, stripShieldPct } = p.combatBlastPulse;
        if ((damageAll > 0 || stripShieldPct > 0) && sim.liveEnemies.size > 0) {
          sim.liveEnemies.forEach((e) => {
            let sh = Math.max(0, e.shield * (1 - Math.max(0, Math.min(0.95, stripShieldPct))));
            let hl = e.hull;
            if (damageAll > 0) {
              const absorbed = Math.min(sh, damageAll);
              sh -= absorbed;
              hl -= damageAll - absorbed;
            }
            e.shield = sh;
            e.hull = hl;
            const endPos = new THREE.Vector3(e.x, 0, e.z);
            spawnShotVfx(sim.shipPos.clone(), endPos, 'plasma', '#f97316');
            const blastBurst = new THREE.Mesh(
              new THREE.SphereGeometry(0.95, 10, 10),
              new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.9 } as any)
            );
            blastBurst.position.copy(endPos);
            scene.add(blastBurst);
            vfxList.push({ mesh: blastBurst, age: 0, maxAge: 0.45, growRate: 3.4 });
          });
          sim.combatDirty = true;
          sim.combatSyncTimer = 999;
        }
      }

      enemyMeshes.forEach((mesh, id) => {
        if (!sim.liveEnemies.has(id)) {
          scene.remove(mesh);
          disposeObject3D(mesh);
          enemyMeshes.delete(id);
        }
      });

      const enemyUpdates = Array.from(sim.liveEnemies.values());
      let lowestEnemy: ActiveEnemy | null = null;
      let lowestHp = Infinity;

      for (const e of enemyUpdates) {
        let em = enemyMeshes.get(e.id);
        if (!em) {
          const facColor = FACTIONS_BY_ID[e.factionId]?.color ?? '#ef4444';
          em = buildShipModel3D({
            primaryColor: facColor,
            rarity: getRarityFromTechLevel(e.techLevel),
            variant: hashShipVariant(e.id),
            scale: 1.15,
          });
          em.position.set(e.x, 0, e.z);
          scene.add(em);
          enemyMeshes.set(e.id, em);
        }

        // Enemies pursue player relentlessly & strafe dynamically while steering around planets (Section 16.2)
        _vec.set(sim.shipPos.x - e.x, 0, sim.shipPos.z - e.z);
        const d = _vec.length();
        const enemyChaseSpeed = (14 + e.techLevel * 1.2) / 5;
        if (d > 11.5) {
          _vec.normalize();
          steerAroundObstacles(e.x, e.z, _vec.x, _vec.z, obstaclePool, p.system.starExclusionRadius, _steer);
          e.x += _steer.x * enemyChaseSpeed * dt;
          e.z += _steer.z * enemyChaseSpeed * dt;
        } else {
          e.angle += e.orbitDir * 0.42 * dt;
          const tx = sim.shipPos.x + Math.cos(e.angle) * 9.5;
          const tz = sim.shipPos.z + Math.sin(e.angle) * 9.5;
          _vec.set(tx - e.x, 0, tz - e.z);
          if (_vec.lengthSq() > 0.01) {
            _vec.normalize();
            steerAroundObstacles(e.x, e.z, _vec.x, _vec.z, obstaclePool, p.system.starExclusionRadius, _steer);
            const strafeStep = Math.min(enemyChaseSpeed * dt, Math.hypot(tx - e.x, tz - e.z));
            e.x += _steer.x * strafeStep;
            e.z += _steer.z * strafeStep;
          }
        }

        // Solid zero-collision pushout against star + all planets
        const distStar = Math.hypot(e.x, e.z);
        if (distStar < p.system.starExclusionRadius + 1.5 && distStar > 0.01) {
          const scale = (p.system.starExclusionRadius + 1.5) / distStar;
          e.x *= scale;
          e.z *= scale;
        }
        for (let oi = 0; oi < obstaclePool.length; oi++) {
          const obs = obstaclePool[oi];
          const dxo = e.x - obs.x;
          const dzo = e.z - obs.z;
          const distObs = Math.hypot(dxo, dzo);
          const minClear = obs.radius + 1.05;
          if (distObs < minClear) {
            const ang = distObs > 0.001 ? Math.atan2(dzo, dxo) : 0;
            e.x = obs.x + Math.cos(ang) * minClear;
            e.z = obs.z + Math.sin(ang) * minClear;
          }
        }

        em.position.set(e.x, 0, e.z);
        em.lookAt(sim.shipPos.x, 0, sim.shipPos.z);

        if (e.hull > 0) {
          const totalHp = e.hull + e.shield;
          if (totalHp < lowestHp) {
            lowestHp = totalHp;
            lowestEnemy = e;
          }
        }
      }

      // Break planet orbit lock only when new combat enemies launch so player can return to orbit a planet during its 60s window
      const combatJustEscalated = enemyUpdates.length > sim.prevEnemyCount;
      sim.prevEnemyCount = enemyUpdates.length;
      if (combatJustEscalated && (sim.orbitingPlanetId || sim.stationedPlanetId || sim.stationedPhenomenonId) && !sim.travelPlanetId && !sim.travelPhenomenonId) {
        sim.orbitingPlanetId = null;
        sim.stationedPhenomenonId = null;
        if (sim.stationedPlanetId) {
          sim.stationedPlanetId = null;
          p.onLeavePlanetApproach?.();
        }
      }

      // 3. Player Ship Movement (Click-to-Move / Planet Orbit / Phenomenon Travel / Combat Pursuit / Evasive Flee)
      const activeShip = p.campaign.ships.find((s) => s.uid === p.campaign.activeShipUid) ?? p.campaign.ships[0];
      const hullDef = activeShip ? HULLS_BY_ID[activeShip.hullId] : null;
      const activeFac = FACTIONS_BY_ID[activeShip?.factionId ?? p.campaign.chosenFactionId];
      const activeShipColor = activeFac?.color ?? activeShip?.color ?? hullDef?.color ?? '#38bdf8';
      const activeRarity = hullDef?.rarity ?? 'comum';
      const activeVariant = getShipVariantForHull(hullDef?.id, hullDef?.hullShape);
      const nextVisualKey = `${activeShip?.uid ?? ''}_${activeShip?.hullId ?? ''}_${activeShipColor}_${activeRarity}_${activeVariant}`;
      if (nextVisualKey !== currentShipVisualKey) {
        scene.remove(playerShipGroup);
        disposeObject3D(playerShipGroup);
        currentShipVisualKey = nextVisualKey;
        playerShipGroup = buildShipModel3D({
          primaryColor: activeShipColor,
          rarity: activeRarity,
          variant: activeVariant,
          scale: 1.15,
        });
        playerShipGroup.position.copy(sim.shipPos);
        scene.add(playerShipGroup);
      }

      const weapon = activeShip?.weaponId ? WEAPONS_BY_ID[activeShip.weaponId] : null;
      const moveSpeed = (18 + (hullDef?.speed ?? 1) * 6) / 5;

      let targetGoal: THREE.Vector3 | null = null;
      let isInCombatOrbit = false;

      if (p.isFleeing && enemyUpdates.length > 0) {
        // Active 5s evasive maneuver: break orbit & weave aggressively between planets, meteor fields & asteroid belts
        sim.orbitingPlanetId = null;
        sim.stationedPhenomenonId = null;
        if (sim.stationedPlanetId) {
          sim.stationedPlanetId = null;
          p.onLeavePlanetApproach?.();
        }
        sim.travelPlanetId = null;
        sim.travelPhenomenonId = null;
        sim.manualTarget = null;
        sim.waypoints = [];
        isInCombatOrbit = true;

        if (sim.fleeWaypoints.length === 0) {
          const anchors: TangentPoint[] = [];
          planetMeshes.forEach((pm) => {
            anchors.push({
              x: pm.group.position.x + Math.cos(pm.data.orbitPhase + 1.1) * (pm.data.radius + 5.2),
              z: pm.group.position.z + Math.sin(pm.data.orbitPhase + 1.1) * (pm.data.radius + 5.2),
            });
          });
          phenomenonMeshes.forEach((phm) => {
            if (phm.data.kind !== 'buraco_negro') {
              anchors.push({ x: phm.group.position.x + 3.5, z: phm.group.position.z - 3.5 });
            }
          });
          for (const r of p.system.asteroidBeltRadii ?? []) {
            const a = Math.atan2(sim.shipPos.z, sim.shipPos.x) + 0.85;
            anchors.push({ x: Math.cos(a) * r, z: Math.sin(a) * r });
            anchors.push({ x: Math.cos(a + 1.4) * (r + 5), z: Math.sin(a + 1.4) * (r + 5) });
          }
          if (anchors.length === 0) {
            const baseA = Math.atan2(sim.shipPos.z, sim.shipPos.x);
            for (let k = 0; k < 5; k++) {
              const rad = Math.max(p.system.starExclusionRadius + 16, 48 + (k % 2) * 28);
              anchors.push({ x: Math.cos(baseA + k * 0.9) * rad, z: Math.sin(baseA + k * 0.9) * rad });
            }
          }
          // Order anchors to zig-zag furthest away from enemies while staying safely outside star exclusion
          anchors.sort((a, b) => {
            const da = Math.hypot(a.x - sim.shipPos.x, a.z - sim.shipPos.z);
            const db = Math.hypot(b.x - sim.shipPos.x, b.z - sim.shipPos.z);
            return da - db;
          });
          sim.fleeWaypoints = anchors.slice(0, 6);
          sim.fleeIndex = 0;
        }

        const curWp = sim.fleeWaypoints[sim.fleeIndex % sim.fleeWaypoints.length];
        const slalomOffset = Math.sin(sim.simTime * 5.2) * 5.5;
        const wpAngle = Math.atan2(curWp.z - sim.shipPos.z, curWp.x - sim.shipPos.x) + Math.PI / 2;
        targetGoal = new THREE.Vector3(
          curWp.x + Math.cos(wpAngle) * slalomOffset,
          0,
          curWp.z + Math.sin(wpAngle) * slalomOffset
        );
        if (sim.shipPos.distanceTo(new THREE.Vector3(curWp.x, 0, curWp.z)) < 9.5) {
          sim.fleeIndex = (sim.fleeIndex + 1) % sim.fleeWaypoints.length;
        }
      } else {
        if (sim.fleeWaypoints.length > 0) {
          sim.fleeWaypoints = [];
          sim.fleeIndex = 0;
        }
      }

      if (targetGoal) {
        // Already steered by evasive fleeing
      } else if ((sim.waypoints.length > 0 || sim.manualTarget) && (sim.manualTarget || !lowestEnemy)) {
        if (sim.waypoints.length > 0) {
          const wp = sim.waypoints[0];
          targetGoal = _goalVec.set(wp.x, 0, wp.z);
          const wpArrivalThresh = sim.waypoints.length === 1 && sim.manualTarget ? 1.35 : 1.75;
          if (sim.shipPos.distanceTo(targetGoal) <= wpArrivalThresh) {
            sim.waypoints.shift();
            if (sim.waypoints.length === 0 && sim.manualTarget) {
              const remDist = Math.hypot(sim.shipPos.x - sim.manualTarget.x, sim.shipPos.z - sim.manualTarget.z);
              if (remDist <= 1.4) {
                sim.manualTarget = null;
                sim.shipSpeed = 0;
                targetGoal = null;
              } else {
                targetGoal = _goalVec.set(sim.manualTarget.x, 0, sim.manualTarget.z);
              }
            }
          }
        } else if (sim.manualTarget) {
          targetGoal = _goalVec.set(sim.manualTarget.x, 0, sim.manualTarget.z);
          if (sim.shipPos.distanceTo(targetGoal) <= 1.4) {
            sim.manualTarget = null;
            sim.shipSpeed = 0;
            targetGoal = null;
          }
        }
      } else if (sim.travelPlanetId && !lowestEnemy && planetMeshes.has(sim.travelPlanetId)) {
        const pm = planetMeshes.get(sim.travelPlanetId)!;
        const approachStand = pm.data.radius + 4.4;
        _dir.copy(sim.shipPos).sub(pm.group.position);
        if (_dir.lengthSq() < 0.01) _dir.set(1, 0, 0);
        _dir.normalize().multiplyScalar(approachStand);
        targetGoal = pm.group.position.clone().add(_dir);

        if (sim.shipPos.distanceTo(pm.group.position) <= approachStand + 2.2) {
          const arrivedId = sim.travelPlanetId;
          sim.travelPlanetId = null;
          sim.waypoints = [];
          sim.orbitAngle = Math.atan2(
            sim.shipPos.z - pm.group.position.z,
            sim.shipPos.x - pm.group.position.x
          );
          if (p.onArrivedAtPlanetApproach) {
            sim.stationedPlanetId = arrivedId;
            p.onArrivedAtPlanetApproach(arrivedId);
          } else {
            sim.orbitingPlanetId = arrivedId;
            sim.stationedPlanetId = null;
            p.onArrivedAtPlanetOrbit(arrivedId);
          }
        }
      } else if (sim.travelPhenomenonId && !lowestEnemy && phenomenonMeshes.has(sim.travelPhenomenonId)) {
        const phm = phenomenonMeshes.get(sim.travelPhenomenonId)!;
        const standDist =
          phm.data.kind === 'buraco_negro'
            ? p.system.starExclusionRadius + 3.5
            : phm.data.kind === 'campo_meteoros'
            ? 4.2
            : 3.2;
        const distToPh = sim.shipPos.distanceTo(phm.group.position);
        if (distToPh <= standDist + 1.6) {
          const arrivedId = sim.travelPhenomenonId;
          sim.travelPhenomenonId = null;
          sim.waypoints = [];
          sim.shipSpeed = 0;
          sim.stationedPhenomenonId = arrivedId;
          sim.orbitAngle = Math.atan2(
            sim.shipPos.z - phm.group.position.z,
            sim.shipPos.x - phm.group.position.x
          );
          p.onArrivedAtPhenomenon(arrivedId);
        } else {
          // Route safely if star exclusion or planets block straight line
          const safe = computeSafeTrajectory(
            { x: sim.shipPos.x, z: sim.shipPos.z },
            { x: phm.group.position.x, z: phm.group.position.z },
            p.system.starExclusionRadius,
            obstaclePool
          );
          if (safe.length > 1) {
            sim.waypoints = safe;
            targetGoal = new THREE.Vector3(safe[0].x, 0, safe[0].z);
          } else {
            targetGoal = new THREE.Vector3(safe[0]?.x ?? phm.group.position.x, 0, safe[0]?.z ?? phm.group.position.z);
          }
        }
      } else if (sim.orbitingPlanetId && planetMeshes.has(sim.orbitingPlanetId)) {
        // Lock & follow orbiting planet smoothly! Supports surface landing animation while remaining attached to planet
        const pm = planetMeshes.get(sim.orbitingPlanetId)!;
        if (p.landingPulse && p.landingPulse.nonce !== sim.lastLandingNonce && p.landingPulse.planetId === sim.orbitingPlanetId) {
          sim.lastLandingNonce = p.landingPulse.nonce;
          sim.landingPlanetId = p.landingPulse.planetId;
          sim.landingHoldTimer = 2.0;
          sim.orbitAngle = Math.atan2(
            sim.shipPos.z - pm.group.position.z,
            sim.shipPos.x - pm.group.position.x
          );
        }

        const isDockedHere = Boolean(p.dockedPlanetId && p.dockedPlanetId === sim.orbitingPlanetId && enemyUpdates.length === 0);
        let targetLanding = 0;
        if (isDockedHere) {
          targetLanding = 1;
          sim.landingHoldTimer = 0;
        } else if (sim.landingHoldTimer > 0 && sim.landingPlanetId === sim.orbitingPlanetId && enemyUpdates.length === 0) {
          targetLanding = 1;
          sim.landingHoldTimer = Math.max(0, sim.landingHoldTimer - rawDelta);
        }

        const dampRate = targetLanding > sim.landingProgress ? 2.6 : 2.1;
        sim.landingProgress = THREE.MathUtils.damp(sim.landingProgress, targetLanding, dampRate, rawDelta);
        if (targetLanding === 0 && sim.landingProgress < 0.004) {
          sim.landingProgress = 0;
          sim.landingPlanetId = null;
        }

        const isTransitioningLanding = Math.abs(targetLanding - sim.landingProgress) > 0.025;
        if (isTransitioningLanding) {
          sim.orbitAngle += rawDelta * 1.65;
        }

        const orbitStand = pm.data.radius + 3.8;
        const surfaceStand = Math.max(0.65, pm.data.radius * 0.96);
        const curDist = THREE.MathUtils.lerp(orbitStand, surfaceStand, sim.landingProgress);
        const yArc = sim.landingProgress > 0.005 ? Math.sin(sim.landingProgress * Math.PI) * (pm.data.radius * 0.32) : 0;

        sim.shipPos.set(
          pm.group.position.x + Math.cos(sim.orbitAngle) * curDist,
          yArc,
          pm.group.position.z + Math.sin(sim.orbitAngle) * curDist
        );
        if (sim.landingProgress > 0.02) {
          const faceX = pm.group.position.x - sim.shipPos.x;
          const faceZ = pm.group.position.z - sim.shipPos.z;
          if (faceX * faceX + faceZ * faceZ > 0.0001) {
            sim.shipRotY = Math.atan2(faceX, faceZ);
          }
        }
        sim.shipSpeed = 0;
      } else if (sim.stationedPlanetId && planetMeshes.has(sim.stationedPlanetId)) {
        // Hold station cleanly alongside arrived planet while waiting for Scan / Enter Orbit
        const pm = planetMeshes.get(sim.stationedPlanetId)!;
        const approachStand = pm.data.radius + 4.4;
        const curDist = Math.hypot(
          sim.shipPos.x - pm.group.position.x,
          sim.shipPos.z - pm.group.position.z
        );
        const holdDist = THREE.MathUtils.damp(curDist || approachStand, approachStand, 5.0, rawDelta);
        sim.shipPos.set(
          pm.group.position.x + Math.cos(sim.orbitAngle) * holdDist,
          0,
          pm.group.position.z + Math.sin(sim.orbitAngle) * holdDist
        );
        const faceX = pm.group.position.x - sim.shipPos.x;
        const faceZ = pm.group.position.z - sim.shipPos.z;
        if (faceX * faceX + faceZ * faceZ > 0.0001) {
          const desired = Math.atan2(faceX, faceZ);
          let diff = desired - sim.shipRotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          sim.shipRotY += diff * Math.min(1, 5.5 * rawDelta);
        }
        sim.shipSpeed = 0;
      } else if (sim.stationedPhenomenonId && phenomenonMeshes.has(sim.stationedPhenomenonId)) {
        // Hold station alongside arrived phenomenon (including moving comets) while waiting for Interagir
        const phm = phenomenonMeshes.get(sim.stationedPhenomenonId)!;
        const standDist =
          phm.data.kind === 'buraco_negro'
            ? p.system.starExclusionRadius + 3.5
            : phm.data.kind === 'campo_meteoros'
            ? 4.2
            : 3.2;
        if (phm.data.kind === 'cometa_errante') {
          const curDist = Math.hypot(
            sim.shipPos.x - phm.group.position.x,
            sim.shipPos.z - phm.group.position.z
          );
          const holdDist = THREE.MathUtils.damp(curDist || standDist, standDist, 5.0, rawDelta);
          sim.shipPos.set(
            phm.group.position.x + Math.cos(sim.orbitAngle) * holdDist,
            0,
            phm.group.position.z + Math.sin(sim.orbitAngle) * holdDist
          );
        }
        const faceX = phm.group.position.x - sim.shipPos.x;
        const faceZ = phm.group.position.z - sim.shipPos.z;
        if (faceX * faceX + faceZ * faceZ > 0.0001) {
          const desired = Math.atan2(faceX, faceZ);
          let diff = desired - sim.shipRotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          sim.shipRotY += diff * Math.min(1, 5.5 * rawDelta);
        }
        sim.shipSpeed = 0;
      } else if (lowestEnemy && !sim.manualTarget) {
        // Dynamic Combat Pursuit & Tactical Strafe around target (all ships stay moving & pursuing!)
        isInCombatOrbit = true;
        const engageDist = Math.max(8, (weapon?.range ?? 16) * 0.65);
        const curDist = Math.hypot(sim.shipPos.x - lowestEnemy.x, sim.shipPos.z - lowestEnemy.z);
        if (curDist > engageDist + 4) {
          // Actively pursue enemy into optimal range
          targetGoal = new THREE.Vector3(lowestEnemy.x, 0, lowestEnemy.z);
        } else {
          const orbitAngle =
            Math.atan2(sim.shipPos.z - lowestEnemy.z, sim.shipPos.x - lowestEnemy.x) + dt * 0.38;
          targetGoal = new THREE.Vector3(
            lowestEnemy.x + Math.cos(orbitAngle) * engageDist,
            0,
            lowestEnemy.z + Math.sin(orbitAngle) * engageDist
          );
        }
      }

      if (!sim.orbitingPlanetId) {
        sim.landingProgress = 0;
        sim.landingHoldTimer = 0;
        sim.landingPlanetId = null;
        sim.shipPos.y = 0;
      }

      // Check Mission Target arrival
      if (sim.travelMissionTarget && missionTargetMesh) {
        if (sim.shipPos.distanceTo(missionTargetMesh.position) <= 14) {
          const mt = sim.travelMissionTarget;
          sim.travelMissionTarget = null;
          sim.waypoints = [];
          p.onStartMissionCombat(mt);
        }
      }

      if (targetGoal && !sim.orbitingPlanetId && !sim.stationedPlanetId && !sim.stationedPhenomenonId) {
        const distToGoal = sim.shipPos.distanceTo(targetGoal);
        const fleeSpeedBoost = p.isFleeing ? 1.48 : 1;
        const desiredSpeed =
          distToGoal < 4 && sim.waypoints.length <= 1 && !isInCombatOrbit
            ? Math.max(4, distToGoal * 4)
            : moveSpeed * fleeSpeedBoost;
        sim.shipSpeed = THREE.MathUtils.damp(sim.shipSpeed, desiredSpeed, 5, rawDelta);

        _dir.copy(targetGoal).sub(sim.shipPos);
        if (_dir.lengthSq() > 0.001) {
          _dir.normalize();
          steerAroundObstacles(
            sim.shipPos.x,
            sim.shipPos.z,
            _dir.x,
            _dir.z,
            obstaclePool,
            p.system.starExclusionRadius,
            _steer,
            sim.travelPlanetId
          );
          const step = Math.min(distToGoal, sim.shipSpeed * dt);
          sim.shipPos.addScaledVector(_steer, step);

          // Ensure ship NEVER enters star gravitational exclusion zone or clips any planet
          const distFromStar = Math.hypot(sim.shipPos.x, sim.shipPos.z);
          if (distFromStar < p.system.starExclusionRadius + 1.2 && distFromStar > 0.01) {
            const push = (p.system.starExclusionRadius + 1.2) / distFromStar;
            sim.shipPos.x *= push;
            sim.shipPos.z *= push;
          }
          for (let oi = 0; oi < obstaclePool.length; oi++) {
            const obs = obstaclePool[oi];
            if (obs.id && obs.id === sim.travelPlanetId) {
              // Still enforce solid surface hull clearance so ship never enters the destination planet
              const dxo = sim.shipPos.x - obs.x;
              const dzo = sim.shipPos.z - obs.z;
              const dObs = Math.hypot(dxo, dzo);
              const hardSurface = obs.radius + 1.05;
              if (dObs < hardSurface && dObs > 0.001) {
                sim.shipPos.x = obs.x + (dxo / dObs) * hardSurface;
                sim.shipPos.z = obs.z + (dzo / dObs) * hardSurface;
              }
              continue;
            }
            const dxo = sim.shipPos.x - obs.x;
            const dzo = sim.shipPos.z - obs.z;
            const dObs = Math.hypot(dxo, dzo);
            const minClear = obs.radius + 1.05;
            if (dObs < minClear) {
              const ang = dObs > 0.001 ? Math.atan2(dzo, dxo) : 0;
              sim.shipPos.x = obs.x + Math.cos(ang) * minClear;
              sim.shipPos.z = obs.z + Math.sin(ang) * minClear;
            }
          }

          const desiredRot = Math.atan2(_steer.x, _steer.z);
          let diff = desiredRot - sim.shipRotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          sim.shipRotY += diff * Math.min(1, 8 * rawDelta);
        }

        if (sim.manualTarget) {
          const manualDist = Math.hypot(sim.shipPos.x - sim.manualTarget.x, sim.shipPos.z - sim.manualTarget.z);
          if (manualDist <= 1.4) {
            sim.manualTarget = null;
            sim.waypoints = [];
            sim.shipSpeed = 0;
          }
        }
      } else if (!sim.orbitingPlanetId && !sim.stationedPlanetId && !sim.stationedPhenomenonId) {
        sim.shipSpeed = 0;
      }

      // 2s Planet Orbital Scan Animation (ship rotates toward planet, projects scan cone & sweeping rings)
      if (p.scanningPlanet && planetMeshes.has(p.scanningPlanet.planetId)) {
        const scanPm = planetMeshes.get(p.scanningPlanet.planetId)!;
        _dir.copy(scanPm.group.position).sub(sim.shipPos);
        const distCenter = _dir.length();
        if (distCenter > 0.01) {
          const desiredScanRot = Math.atan2(_dir.x, _dir.z);
          let diff = desiredScanRot - sim.shipRotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          sim.shipRotY += diff * Math.min(1, 9 * rawDelta);

          const beamLen = Math.max(0.6, distCenter - scanPm.data.radius * 0.18);
          scanBeam.visible = true;
          scanBeam.position.copy(sim.shipPos);
          scanBeam.lookAt(scanPm.group.position);
          scanBeam.scale.set(scanPm.data.radius * 0.92, scanPm.data.radius * 0.92, beamLen);
          scanBeamMat.opacity = 0.24 + Math.sin(sceneAge * 20) * 0.1;

          const prog = THREE.MathUtils.clamp(p.scanningPlanet.progress, 0, 1);
          const yNorm = Math.cos(prog * Math.PI * 3);
          const r1 = Math.sqrt(Math.max(0.08, 1 - yNorm * yNorm)) * scanPm.data.radius * 1.14;
          scanSweepRing1.visible = true;
          scanSweepRing1.position.set(
            scanPm.group.position.x,
            scanPm.group.position.y + yNorm * scanPm.data.radius * 0.95,
            scanPm.group.position.z
          );
          scanSweepRing1.scale.set(r1, 1, r1);
          scanSweepRing1.rotation.z = Math.sin(sceneAge * 4) * 0.12;

          const yNorm2 = Math.sin(prog * Math.PI * 2.5) * 0.78;
          const r2 = Math.sqrt(Math.max(0.12, 1 - yNorm2 * yNorm2)) * scanPm.data.radius * 1.18;
          scanSweepRing2.visible = true;
          scanSweepRing2.position.set(
            scanPm.group.position.x,
            scanPm.group.position.y + yNorm2 * scanPm.data.radius * 0.95,
            scanPm.group.position.z
          );
          scanSweepRing2.scale.set(r2, 1, r2);
          scanSweepRing2.rotation.x = Math.cos(sceneAge * 3) * 0.16;
        }
      } else {
        scanBeam.visible = false;
        scanSweepRing1.visible = false;
        scanSweepRing2.visible = false;
      }

      // Point ship toward planet when mining (Section 18.3)
      if (p.miningTargetId && sim.orbitingPlanetId && planetMeshes.has(sim.orbitingPlanetId)) {
        const pm = planetMeshes.get(sim.orbitingPlanetId)!;
        const toPlanet = pm.group.position.clone().sub(sim.shipPos);
        sim.shipRotY = Math.atan2(toPlanet.x, toPlanet.z);
        const beamDist = Math.max(0.5, toPlanet.length() - pm.data.radius * 0.92);
        miningBeam.visible = true;
        miningBeam.position.copy(sim.shipPos);
        miningBeam.lookAt(pm.group.position);
        miningBeam.scale.set(1, 1, beamDist);
        miningImpactRing.visible = true;
        miningImpactRing.position.copy(sim.shipPos).addScaledVector(toPlanet.normalize(), beamDist);
        miningImpactRing.lookAt(sim.shipPos);
        const pulse = 1 + Math.sin(clock.elapsedTime * 12) * 0.25;
        miningImpactRing.scale.set(pulse, pulse, 1);
      } else {
        miningBeam.visible = false;
        miningImpactRing.visible = false;
      }

      const shipScale = THREE.MathUtils.lerp(1.0, 0.22, sim.landingProgress);
      playerShipGroup.scale.setScalar(shipScale);
      playerShipGroup.position.copy(sim.shipPos);
      playerShipGroup.rotation.y = sim.shipRotY;
      playerShipGroup.rotation.z = p.isFleeing ? Math.sin(sim.simTime * 5.8) * 0.45 : 0;

      // Update Destination Marker & Trajectory Line
      if (sim.waypoints.length > 0 || sim.manualTarget) {
        const pts: THREE.Vector3[] = [sim.shipPos.clone()];
        if (sim.waypoints.length > 0) {
          sim.waypoints.forEach((wp) => pts.push(new THREE.Vector3(wp.x, 0, wp.z)));
        } else if (sim.manualTarget) {
          pts.push(new THREE.Vector3(sim.manualTarget.x, 0, sim.manualTarget.z));
        }
        const last = pts[pts.length - 1];
        destMarker.position.set(last.x, 0.05, last.z);
        destMarker.visible = true;
        trajectoryLine.geometry.dispose();
        trajectoryLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
        trajectoryLine.computeLineDistances();
        trajectoryLine.visible = true;
      } else {
        destMarker.visible = false;
        trajectoryLine.visible = false;
      }

      // 4. Authoritative Real-Time Auto-Combat DPS for ALL Ships (Player + Enemies + Allied NPCs)
      if (enemyUpdates.length > 0) {
        sim.combatSyncTimer += rawDelta;

        // Player auto-fire weapon DPS (suspended while executing evasive flee maneuvers)
        if (lowestEnemy && !p.isFleeing) {
          targetRing.visible = true;
          targetRing.position.set(lowestEnemy.x, 0.08, lowestEnemy.z);
          targetRing.rotation.z += rawDelta * 2.2;

          sim.playerFireCooldown -= dt;
          const distToTarget = Math.hypot(lowestEnemy.x - sim.shipPos.x, lowestEnemy.z - sim.shipPos.z);
          const effRange = Math.max(18, (weapon?.range ?? 16) + 8);
          if (sim.playerFireCooldown <= 0 && distToTarget <= effRange) {
            const fireRate = Math.max(0.5, weapon?.fireRate ?? 1.2);
            const shotInterval = 1 / fireRate;
            sim.playerFireCooldown = shotInterval;
            const defenseMult = p.planetaryDefenseActive?.active ? 1 + (p.defenseCombatBonusPct ?? 0) / 100 : 1;
            const squadronBonusPct = (p.squadronShips ?? []).reduce((sum, sq) => sum + sq.techLevel, 0);
            const squadronMult = 1 + squadronBonusPct / 100;
            const activeTechCat = SPECIES_BY_ID[p.campaign.chosenSpeciesId]?.techCategory ?? 'mercantil';
            const weaponSynergyMult =
              weapon && weapon.factionStyle === activeTechCat ? 1 + TECH_SYNERGY_BONUS.weaponDpsPct : 1;
            const charDpsMult = computeCharacterModifiers(p.campaign.character).dpsMult;
            const playerAxis = FACTIONS_BY_ID[p.campaign.chosenFactionId]?.axis;
            const axisDpsMult = playerAxis ? FACTION_AXIS_META[playerAxis]?.combatDpsMult ?? 1 : 1;
            const shotDps =
              (weapon?.dps ?? 8) *
              weaponSynergyMult *
              (p.campaign.originBonuses?.combatDpsMult ?? 1) *
              axisDpsMult *
              charDpsMult *
              defenseMult *
              squadronMult;
            const dmg = shotDps * shotInterval;
            applyDamageToEnemy(lowestEnemy, dmg);
            sim.combatDirty = true;
            soundEngine.playWeapon(weapon?.damageType ?? 'laser');
            spawnShotVfx(
              sim.shipPos.clone(),
              new THREE.Vector3(lowestEnemy.x, 0, lowestEnemy.z),
              weapon?.damageType ?? 'laser',
              weapon?.color ?? '#38bdf8'
            );
          }
        } else {
          targetRing.visible = false;
        }

        // Planetary Defense Escorts (Patente 2+ button): spawn from highest-level living planet & defend player
        if (p.planetaryDefenseActive?.active && p.planetaryDefenseActive.nonce !== activeDefenseNonce) {
          activeDefenseNonce = p.planetaryDefenseActive.nonce;
          clearDefenseEscorts();

          const requestedPm = p.planetaryDefenseActive.planetId
            ? planetMeshes.get(p.planetaryDefenseActive.planetId)
            : undefined;
          let launchPm = requestedPm && !requestedPm.isDestroyed ? requestedPm : undefined;
          if (!launchPm) {
            let bestLv = -999;
            planetMeshes.forEach((pm) => {
              const lv = p.campaign.planetOverrides[pm.data.id]?.level ?? pm.data.level;
              if (!pm.isDestroyed && lv >= 0 && lv > bestLv) {
                bestLv = lv;
                launchPm = pm;
              }
            });
          }

          const defFacColor = FACTIONS_BY_ID[p.planetaryDefenseActive.factionId]?.color ?? '#38bdf8';
          const count = Math.max(1, Math.min(5, p.planetaryDefenseActive.shipCount || 1));
          const originCenter = launchPm ? launchPm.group.position.clone() : sim.shipPos.clone();
          const originRadius = launchPm ? launchPm.data.radius : 2.5;
          const launchPlanetId = launchPm ? launchPm.data.id : '';

          for (let ei = 0; ei < count; ei++) {
            const ang = (ei / count) * Math.PI * 2 + 0.4;
            const spawnPos = new THREE.Vector3(
              originCenter.x + Math.cos(ang) * originRadius * 0.72,
              0,
              originCenter.z + Math.sin(ang) * originRadius * 0.72
            );
            const escMesh = buildShipModel3D({
              primaryColor: defFacColor,
              rarity: getRarityFromTechLevel(Math.max(3, p.system.techLevel)),
              variant: (ei % 2) as 0 | 1,
              scale: 1,
            });
            const baseScale = 1.02;
            escMesh.position.copy(spawnPos);
            escMesh.scale.setScalar(0.15);
            scene.add(escMesh);
            defenseEscorts.push({
              mesh: escMesh,
              pos: spawnPos,
              planetId: launchPlanetId,
              phase: 'leave',
              anim: 0,
              orbitAngle: ang,
              fireCooldown: 0.25 + ei * 0.22,
              baseScale,
            });
          }
        }

        // NPC Traffic ships at war with player's attacker intercept, steer around planets, & fire real DPS! (Section 16.5)
        for (const npc of npcTraffic) {
          const npcFac = FACTIONS_BY_ID[npc.factionId];
          const targetEnemy = enemyUpdates.find(
            (e) =>
              e.hull > 0 &&
              npcFac &&
              (p.campaign.activeWars[npcFac.id] ?? npcFac.warsWith).includes(e.factionId)
          );
          if (targetEnemy) {
            _vec.set(targetEnemy.x - npc.pos.x, 0, targetEnemy.z - npc.pos.z);
            const nd = _vec.length();
            if (nd > 10) {
              _vec.normalize();
              steerAroundObstacles(npc.pos.x, npc.pos.z, _vec.x, _vec.z, obstaclePool, p.system.starExclusionRadius, _steer);
              npc.pos.addScaledVector(_steer, (18 / 5) * dt);
            }
            npc.mesh.position.copy(npc.pos);
            npc.mesh.lookAt(targetEnemy.x, 0, targetEnemy.z);
            if (nd <= 24 && Math.random() < dt * 1.8) {
              const allyDmg = 12 + p.system.techLevel * 4;
              applyDamageToEnemy(targetEnemy, allyDmg);
              sim.combatDirty = true;
              spawnShotVfx(
                npc.pos.clone(),
                new THREE.Vector3(targetEnemy.x, 0, targetEnemy.z),
                'laser',
                '#4ade80'
              );
            }
          }
        }

        // Enemies regenerate shield gradually (like player), shoot at player, & check kills
        const frameKilled: string[] = [];
        let anyEnemyRegened = false;
        for (const e of enemyUpdates) {
          if (e.hull <= 0) {
            frameKilled.push(e.id);
            sim.pendingKilledIds.add(e.id);
            sim.liveEnemies.delete(e.id);
            soundEngine.playExplosion();
            continue;
          }
          if (e.maxShield > 0 && e.shield < e.maxShield) {
            const regenGain = getEnemyCombatShieldRegenPerSec(e) * dt;
            if (regenGain > 0) {
              e.shield = Math.min(e.maxShield, e.shield + regenGain);
              anyEnemyRegened = true;
            }
          }
          const cd = (sim.enemyFireCooldowns[e.id] ?? 0.5) - dt;
          const dist = Math.hypot(e.x - sim.shipPos.x, e.z - sim.shipPos.z);
          if (cd <= 0 && dist <= 24) {
            sim.enemyFireCooldowns[e.id] = 1.1;
            sim.accPlayerDmg += e.dps * 1.1;
            sim.combatDirty = true;
            spawnShotVfx(new THREE.Vector3(e.x, 0, e.z), sim.shipPos.clone(), e.damageType);
          } else {
            sim.enemyFireCooldowns[e.id] = cd;
          }
        }
        if (anyEnemyRegened) {
          sim.combatDirty = true;
        }

        const syncInterval = sim.accPlayerDmg > 0 || frameKilled.length > 0 ? 0.09 : 0.22;
        if (frameKilled.length > 0 || (sim.combatDirty && sim.combatSyncTimer >= syncInterval)) {
          const survivors = Array.from(sim.liveEnemies.values()).filter((e) => e.hull > 0);
          const dmgToSend = sim.accPlayerDmg;
          const refToSend = sim.accReflectedDmg;
          const killedToSend = Array.from(sim.pendingKilledIds);
          sim.accPlayerDmg = 0;
          sim.accReflectedDmg = 0;
          sim.pendingKilledIds.clear();
          sim.combatDirty = false;
          sim.combatSyncTimer = 0;
          p.onCombatTick(survivors, dmgToSend, refToSend, killedToSend);
        }
      } else {
        targetRing.visible = false;
      }

      // Update Planetary Defense Escort ships (launch from planet -> defend & attack -> return home after combat)
      for (let ei = defenseEscorts.length - 1; ei >= 0; ei--) {
        const esc = defenseEscorts[ei];
        const homePm = esc.planetId ? planetMeshes.get(esc.planetId) : undefined;
        if (enemyUpdates.length === 0 || !p.planetaryDefenseActive?.active) {
          esc.phase = 'return';
        }

        if (esc.phase === 'leave') {
          if (homePm) {
            _vec.copy(esc.pos).sub(homePm.group.position);
            if (_vec.lengthSq() < 0.01) _vec.set(Math.cos(esc.orbitAngle), 0, Math.sin(esc.orbitAngle));
            _vec.normalize();
            esc.pos.addScaledVector(_vec, 8.5 * dt);
            esc.anim = Math.min(1, esc.anim + rawDelta * 0.9);
            esc.mesh.scale.setScalar(THREE.MathUtils.lerp(0.15, esc.baseScale, esc.anim));
            esc.mesh.lookAt(esc.pos.x + _vec.x * 5, 0, esc.pos.z + _vec.z * 5);
            if (esc.anim >= 1 && esc.pos.distanceTo(homePm.group.position) > homePm.data.radius + 4.2) {
              esc.phase = 'combat';
              esc.mesh.scale.setScalar(esc.baseScale);
            }
          } else {
            esc.phase = 'combat';
            esc.mesh.scale.setScalar(esc.baseScale);
          }
          esc.mesh.position.copy(esc.pos);
        } else if (esc.phase === 'return') {
          if (!homePm || homePm.isDestroyed) {
            scene.remove(esc.mesh);
            disposeObject3D(esc.mesh);
            defenseEscorts.splice(ei, 1);
            continue;
          }
          _vec.set(homePm.group.position.x - esc.pos.x, 0, homePm.group.position.z - esc.pos.z);
          const dHome = _vec.length();
          if (dHome <= homePm.data.radius + 1.2) {
            scene.remove(esc.mesh);
            disposeObject3D(esc.mesh);
            defenseEscorts.splice(ei, 1);
            continue;
          }
          _vec.normalize();
          steerAroundObstacles(
            esc.pos.x,
            esc.pos.z,
            _vec.x,
            _vec.z,
            obstaclePool,
            p.system.starExclusionRadius,
            _steer,
            esc.planetId
          );
          esc.pos.addScaledVector(_steer, 11.5 * dt);
          if (dHome < homePm.data.radius + 6) {
            const shrink = Math.max(0.12, (dHome - homePm.data.radius) / 6);
            esc.mesh.scale.setScalar(esc.baseScale * shrink);
          }
          esc.mesh.position.copy(esc.pos);
          esc.mesh.lookAt(homePm.group.position.x, 0, homePm.group.position.z);
        } else {
          // Combat escort & intercept
          const targetEnemy =
            enemyUpdates.find((e) => e.hull > 0 && e.id === enemyUpdates[ei % enemyUpdates.length]?.id) ??
            lowestEnemy;
          if (targetEnemy) {
            esc.orbitAngle += dt * 0.75;
            const orbitStand = 9.5;
            const goalX = targetEnemy.x + Math.cos(esc.orbitAngle) * orbitStand;
            const goalZ = targetEnemy.z + Math.sin(esc.orbitAngle) * orbitStand;
            _vec.set(goalX - esc.pos.x, 0, goalZ - esc.pos.z);
            const gd = _vec.length();
            if (gd > 0.4) {
              _vec.normalize();
              steerAroundObstacles(esc.pos.x, esc.pos.z, _vec.x, _vec.z, obstaclePool, p.system.starExclusionRadius, _steer);
              esc.pos.addScaledVector(_steer, Math.min(gd, 10.5 * dt));
            }
            esc.mesh.position.copy(esc.pos);
            esc.mesh.lookAt(targetEnemy.x, 0, targetEnemy.z);

            esc.fireCooldown -= dt;
            const distTarget = Math.hypot(targetEnemy.x - esc.pos.x, targetEnemy.z - esc.pos.z);
            if (esc.fireCooldown <= 0 && distTarget <= 26) {
              esc.fireCooldown = 0.85;
              const defFacId = p.planetaryDefenseActive?.factionId ?? '';
              const defAxis = FACTIONS_BY_ID[defFacId]?.axis;
              const defMult =
                defFacId === p.campaign.chosenFactionId && defAxis === 'Tradicionalistas' ? 1.2 : 1;
              const allyDmg = Math.round(
                (10 + Math.round((p.defenseCombatBonusPct ?? 10) * 0.45) + p.system.techLevel * 4) * defMult
              );
              applyDamageToEnemy(targetEnemy, allyDmg);
              sim.combatDirty = true;
              const defColor = FACTIONS_BY_ID[defFacId]?.color ?? '#38bdf8';
              spawnShotVfx(esc.pos.clone(), new THREE.Vector3(targetEnemy.x, 0, targetEnemy.z), 'laser', defColor);
            }
          } else {
            esc.phase = 'return';
          }
        }
      }

      // Rank 3 Linked Squadron Ships (max 3 reserve ships following player everywhere and assisting in combat)
      const desiredSquadron = (p.squadronShips ?? []).slice(0, 3);
      const desiredSqIds = new Set(desiredSquadron.map((s) => s.uid));
      squadronMeshes.forEach((entry, uid) => {
        if (!desiredSqIds.has(uid)) {
          scene.remove(entry.mesh);
          disposeObject3D(entry.mesh);
          squadronMeshes.delete(uid);
        }
      });

      const formationOffsets: Array<[number, number]> = [
        [-3.6, -3.2],
        [3.6, -3.2],
        [0, -5.2],
      ];
      const cosR = Math.cos(sim.shipRotY);
      const sinR = Math.sin(sim.shipRotY);
      const sqCombatTarget = enemyUpdates.find((e) => e.hull > 0) ?? null;

      desiredSquadron.forEach((sqDef, idx) => {
        const sHull = HULLS_BY_ID[sqDef.hullId];
        const sFac = FACTIONS_BY_ID[sqDef.factionId ?? p.campaign.chosenFactionId];
        const sColor = sqDef.color ?? sFac?.color ?? sHull?.color ?? '#38bdf8';
        const sRarity = sHull?.rarity ?? 'comum';
        const sVariant = getShipVariantForHull(sHull?.id, sHull?.hullShape);
        const visualKey = `${sqDef.uid}_${sqDef.hullId}_${sColor}_${sRarity}_${sVariant}`;

        let entry = squadronMeshes.get(sqDef.uid);
        if (!entry || entry.visualKey !== visualKey) {
          if (entry) {
            scene.remove(entry.mesh);
            disposeObject3D(entry.mesh);
          }
          const [ox, oz] = formationOffsets[idx % formationOffsets.length];
          const initPos = new THREE.Vector3(
            sim.shipPos.x + ox * cosR + oz * sinR,
            0,
            sim.shipPos.z - ox * sinR + oz * cosR
          );
          const mesh = buildShipModel3D({
            primaryColor: sColor,
            rarity: sRarity,
            variant: sVariant,
            scale: 0.92,
          });
          mesh.position.copy(initPos);
          scene.add(mesh);
          entry = {
            mesh,
            visualKey,
            pos: initPos,
            fireCooldown: 0.35 + idx * 0.25,
            techLevel: sqDef.techLevel,
            color: sColor,
          };
          squadronMeshes.set(sqDef.uid, entry);
        } else {
          entry.techLevel = sqDef.techLevel;
        }

        const [ox, oz] = formationOffsets[idx % formationOffsets.length];
        const goalX = sim.shipPos.x + ox * cosR + oz * sinR;
        const goalZ = sim.shipPos.z - ox * sinR + oz * cosR;
        _vec.set(goalX - entry.pos.x, 0, goalZ - entry.pos.z);
        const distGoal = _vec.length();
        if (distGoal > 42) {
          entry.pos.set(goalX, 0, goalZ);
        } else if (distGoal > 0.08) {
          _vec.normalize();
          const followSpeed = Math.max(moveSpeed * 1.18, distGoal * 3.4);
          entry.pos.addScaledVector(_vec, Math.min(distGoal, followSpeed * Math.max(dt, rawDelta * 0.65)));
        }
        entry.mesh.position.copy(entry.pos);

        if (sqCombatTarget && !p.isFleeing) {
          entry.mesh.lookAt(sqCombatTarget.x, 0, sqCombatTarget.z);
          entry.fireCooldown -= dt;
          const distEnemy = Math.hypot(sqCombatTarget.x - entry.pos.x, sqCombatTarget.z - entry.pos.z);
          if (entry.fireCooldown <= 0 && distEnemy <= 28) {
            entry.fireCooldown = 0.95;
            const sqWeapon = sqDef.weaponId ? WEAPONS_BY_ID[sqDef.weaponId] : null;
            const sqDmg = 6 + sqDef.techLevel * 4 + (sqWeapon ? sqWeapon.dps * 0.15 : 0);
            applyDamageToEnemy(sqCombatTarget, sqDmg);
            sim.combatDirty = true;
            spawnShotVfx(
              entry.pos.clone(),
              new THREE.Vector3(sqCombatTarget.x, 0, sqCombatTarget.z),
              sqWeapon?.damageType ?? 'laser',
              sqWeapon?.color ?? entry.color
            );
          }
        } else {
          entry.mesh.rotation.y = sim.shipRotY;
        }
      });

      // Naves de passagem: saem pequenas de um mundo, cruzam o sistema e encolhem ao entrar no destino.
      const livingDestinations = (exceptId: string) =>
        Array.from(planetMeshes.values()).filter((pm) => {
          const lv = p.campaign.planetOverrides[pm.data.id]?.level ?? pm.data.level;
          return lv >= 0 && !pm.isDestroyed && pm.data.id !== exceptId;
        });

      const dodgeOtherShips = (selfIndex: number, dir: THREE.Vector3) => {
        const self = npcTraffic[selfIndex];
        let ax = 0;
        let az = 0;
        for (let j = 0; j < npcTraffic.length; j++) {
          if (j === selfIndex) continue;
          const other = npcTraffic[j];
          if (other.phase === 'berthed' || !other.mesh.visible) continue;
          const dx = self.pos.x - other.pos.x;
          const dz = self.pos.z - other.pos.z;
          const d = Math.hypot(dx, dz);
          if (d < 8 && d > 0.05) {
            const push = (8 - d) / 8;
            ax += (dx / d) * push;
            az += (dz / d) * push;
          }
        }
        if (ax === 0 && az === 0) return;
        dir.x += ax * 1.6;
        dir.z += az * 1.6;
        const len = Math.hypot(dir.x, dir.z);
        if (len > 0.001) {
          dir.x /= len;
          dir.z /= len;
        }
      };

      for (let npcIndex = 0; npcIndex < npcTraffic.length; npcIndex++) {
        const npc = npcTraffic[npcIndex];
        if (npc.phase === 'berthed') {
          npc.wait -= dt;
          npc.mesh.visible = false;
          if (npc.wait <= 0) {
            const home = planetMeshes.get(npc.toPlanetId);
            const options = livingDestinations(npc.toPlanetId);
            const nextDest = options.length > 0 ? options[Math.floor(Math.random() * options.length)] : null;
            if (home && nextDest) {
              const ang = Math.random() * Math.PI * 2;
              npc.fromPlanetId = home.data.id;
              npc.toPlanetId = nextDest.data.id;
              npc.pos.set(
                home.group.position.x + Math.cos(ang) * home.data.radius * 0.55,
                0,
                home.group.position.z + Math.sin(ang) * home.data.radius * 0.55
              );
              npc.phase = 'leave';
              npc.anim = 0;
              npc.mesh.visible = true;
              npc.mesh.scale.setScalar(npc.baseScale * 0.12);
            } else {
              npc.wait = 4;
            }
          }
          npc.mesh.position.copy(npc.pos);
          continue;
        }

        const hasHostileToIntercept =
          enemyUpdates.length > 0 &&
          FACTIONS_BY_ID[npc.factionId] &&
          enemyUpdates.some((e) =>
            (p.campaign.activeWars[npc.factionId] ?? FACTIONS_BY_ID[npc.factionId].warsWith).includes(e.factionId)
          );

        if (!hasHostileToIntercept && npc.phase === 'leave') {
          const home = planetMeshes.get(npc.fromPlanetId);
          if (!home) {
            npc.phase = 'cruise';
          } else {
            _vec.copy(npc.pos).sub(home.group.position);
            if (_vec.lengthSq() < 0.01) _vec.set(1, 0, 0);
            _vec.normalize();
            dodgeOtherShips(npcIndex, _vec);
            npc.pos.addScaledVector(_vec, npc.speed * dt);
            npc.anim = Math.min(1, npc.anim + dt * 0.42);
            npc.mesh.scale.setScalar(THREE.MathUtils.lerp(npc.baseScale * 0.12, npc.baseScale, npc.anim));
            npc.mesh.lookAt(npc.pos.x + _vec.x * 4, 0, npc.pos.z + _vec.z * 4);
            if (npc.anim >= 1 && npc.pos.distanceTo(home.group.position) > home.data.radius + 5.2) {
              npc.phase = 'cruise';
              npc.mesh.scale.setScalar(npc.baseScale);
            }
          }
        } else if (!hasHostileToIntercept && npc.phase === 'enter') {
          const destPm = planetMeshes.get(npc.toPlanetId);
          if (!destPm || destPm.isDestroyed) {
            npc.phase = 'cruise';
          } else {
            _vec.set(destPm.group.position.x - npc.pos.x, 0, destPm.group.position.z - npc.pos.z);
            const dist = _vec.length();
            if (dist > 0.01) _vec.normalize();
            npc.pos.addScaledVector(_vec, npc.speed * 1.15 * dt);
            npc.anim = Math.min(1, npc.anim + dt * 0.5);
            npc.mesh.scale.setScalar(Math.max(0.05, THREE.MathUtils.lerp(npc.baseScale, npc.baseScale * 0.08, npc.anim)));
            npc.mesh.lookAt(destPm.group.position.x, 0, destPm.group.position.z);
            if (npc.anim >= 1 || dist < destPm.data.radius * 0.4) {
              npc.phase = 'berthed';
              npc.wait = 3.2 + Math.random() * 5;
              npc.mesh.visible = false;
            }
          }
        } else if (!hasHostileToIntercept) {
          const destPm = planetMeshes.get(npc.toPlanetId);
          const destLevel = destPm
            ? (p.campaign.planetOverrides[destPm.data.id]?.level ?? destPm.data.level)
            : -1;
          if (!destPm || destPm.isDestroyed || destLevel === -1) {
            const alt = livingDestinations(npc.fromPlanetId)[0];
            if (alt) npc.toPlanetId = alt.data.id;
            else npc.mesh.visible = false;
          } else {
            _vec.set(destPm.group.position.x - npc.pos.x, 0, destPm.group.position.z - npc.pos.z);
            const dist = _vec.length();
            if (dist <= destPm.data.radius + 6.2) {
              npc.phase = 'enter';
              npc.anim = 0;
            } else if (dist > 0.01) {
              _vec.normalize();
              steerAroundObstacles(
                npc.pos.x,
                npc.pos.z,
                _vec.x,
                _vec.z,
                obstaclePool,
                p.system.starExclusionRadius,
                _steer,
                npc.toPlanetId
              );
              dodgeOtherShips(npcIndex, _steer);
              npc.pos.addScaledVector(_steer, npc.speed * dt);
              npc.mesh.lookAt(npc.pos.x + _steer.x * 5, 0, npc.pos.z + _steer.z * 5);
              npc.mesh.scale.setScalar(npc.baseScale);
            }
          }
        }

        if (npc.phase === 'berthed') {
          npc.mesh.position.copy(npc.pos);
          continue;
        }

        const distNpcStar = Math.hypot(npc.pos.x, npc.pos.z);
        if (distNpcStar < p.system.starExclusionRadius + 1.4 && distNpcStar > 0.01) {
          const sc = (p.system.starExclusionRadius + 1.4) / distNpcStar;
          npc.pos.x *= sc;
          npc.pos.z *= sc;
        }
        for (let oi = 0; oi < obstaclePool.length; oi++) {
          const obs = obstaclePool[oi];
          const slippingIn = npc.phase === 'enter' && obs.id === npc.toPlanetId;
          const slippingOut = npc.phase === 'leave' && npc.anim < 0.92 && obs.id === npc.fromPlanetId;
          if (slippingIn || slippingOut) continue;
          const dxo = npc.pos.x - obs.x;
          const dzo = npc.pos.z - obs.z;
          const dObs = Math.hypot(dxo, dzo);
          const minClear = obs.radius + 1.05;
          if (dObs < minClear) {
            const ang = dObs > 0.001 ? Math.atan2(dzo, dxo) : 0;
            npc.pos.x = obs.x + Math.cos(ang) * minClear;
            npc.pos.z = obs.z + Math.sin(ang) * minClear;
          }
        }
        npc.mesh.position.copy(npc.pos);
      }

      // Pairwise Ship-to-Ship Zero-Collision Separation (Player <-> Enemies <-> NPCs)
      const shipRadiusMin = 2.4;
      const isPlayerLanded = Boolean(sim.orbitingPlanetId && sim.landingProgress > 0.05);
      // Enemy <-> Enemy
      for (let i = 0; i < enemyUpdates.length; i++) {
        const a = enemyUpdates[i];
        for (let j = i + 1; j < enemyUpdates.length; j++) {
          const b = enemyUpdates[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d < shipRadiusMin) {
            const push = (shipRadiusMin - d) * 0.5;
            const nx = d > 0.001 ? dx / d : 1;
            const nz = d > 0.001 ? dz / d : 0;
            a.x -= nx * push;
            a.z -= nz * push;
            b.x += nx * push;
            b.z += nz * push;
            enemyMeshes.get(a.id)?.position.set(a.x, 0, a.z);
            enemyMeshes.get(b.id)?.position.set(b.x, 0, b.z);
          }
        }
        // Player <-> Enemy
        if (!isPlayerLanded) {
          const dx = a.x - sim.shipPos.x;
          const dz = a.z - sim.shipPos.z;
          const d = Math.hypot(dx, dz);
          if (d < shipRadiusMin) {
            const push = shipRadiusMin - d;
            const nx = d > 0.001 ? dx / d : 1;
            const nz = d > 0.001 ? dz / d : 0;
            a.x += nx * push * 0.7;
            a.z += nz * push * 0.7;
            if (!sim.orbitingPlanetId) {
              sim.shipPos.x -= nx * push * 0.3;
              sim.shipPos.z -= nz * push * 0.3;
            }
            enemyMeshes.get(a.id)?.position.set(a.x, 0, a.z);
          }
        }
      }
      // NPC <-> NPC, Player, Enemies
      for (let i = 0; i < npcTraffic.length; i++) {
        const nA = npcTraffic[i];
        if (nA.phase === 'berthed') continue;
        for (let j = i + 1; j < npcTraffic.length; j++) {
          const nB = npcTraffic[j];
          if (nB.phase === 'berthed') continue;
          const dx = nB.pos.x - nA.pos.x;
          const dz = nB.pos.z - nA.pos.z;
          const d = Math.hypot(dx, dz);
          if (d < 5.2) {
            const push = (5.2 - d) * 0.35;
            const nx = d > 0.001 ? dx / d : 1;
            const nz = d > 0.001 ? dz / d : 0;
            nA.pos.x -= nx * push;
            nA.pos.z -= nz * push;
            nB.pos.x += nx * push;
            nB.pos.z += nz * push;
          }
        }
        if (!isPlayerLanded) {
          const dxp = nA.pos.x - sim.shipPos.x;
          const dzp = nA.pos.z - sim.shipPos.z;
          const dp = Math.hypot(dxp, dzp);
          if (dp < shipRadiusMin) {
            const push = shipRadiusMin - dp;
            const nx = dp > 0.001 ? dxp / dp : 1;
            const nz = dp > 0.001 ? dzp / dp : 0;
            nA.pos.x += nx * push;
            nA.pos.z += nz * push;
          }
        }
        for (let eIdx = 0; eIdx < enemyUpdates.length; eIdx++) {
          const e = enemyUpdates[eIdx];
          const dxe = nA.pos.x - e.x;
          const dze = nA.pos.z - e.z;
          const de = Math.hypot(dxe, dze);
          if (de < shipRadiusMin) {
            const push = shipRadiusMin - de;
            const nx = de > 0.001 ? dxe / de : 1;
            const nz = de > 0.001 ? dze / de : 0;
            nA.pos.x += nx * push;
            nA.pos.z += nz * push;
          }
        }
        nA.mesh.position.copy(nA.pos);
      }
      playerShipGroup.position.copy(sim.shipPos);

      // Advance VFX
      for (let i = vfxList.length - 1; i >= 0; i--) {
        const v = vfxList[i];
        v.age += rawDelta;
        if (v.age < 0) {
          v.mesh.visible = false;
          continue;
        }
        v.mesh.visible = true;
        if (v.vel) v.mesh.position.addScaledVector(v.vel, rawDelta);
        if (v.growRate) {
          const sc = 1 + (v.age / v.maxAge) * v.growRate;
          v.mesh.scale.setScalar(sc);
          const meshObj = v.mesh as THREE.Mesh;
          if (meshObj.material && !Array.isArray(meshObj.material) && 'opacity' in meshObj.material) {
            (meshObj.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - v.age / v.maxAge);
          }
        }
        if (v.age >= v.maxAge) {
          (v.mesh.parent ?? scene).remove(v.mesh);
          vfxList.splice(i, 1);
        }
      }

      // Camera smoothly tracks ship OR inspected planet so selected planets center vertically & horizontally
      if (
        !Number.isFinite(controls.target.x) ||
        !Number.isFinite(controls.target.y) ||
        !Number.isFinite(controls.target.z)
      ) {
        sim.cameraLookTarget.copy(sim.shipPos);
        controls.target.copy(sim.shipPos);
      }
      if (
        !Number.isFinite(camera.position.x) ||
        !Number.isFinite(camera.position.y) ||
        !Number.isFinite(camera.position.z)
      ) {
        camera.position.set(sim.shipPos.x, 48, sim.shipPos.z + 44);
      }
      const flightLimit = systemFlightLimit(p.system);
      const held = clampToSystem(sim.shipPos.x, sim.shipPos.z, flightLimit);
      sim.shipPos.x = held.x;
      sim.shipPos.z = held.z;
      if (sim.manualTarget) {
        const goal = clampToSystem(sim.manualTarget.x, sim.manualTarget.z, flightLimit);
        sim.manualTarget.x = goal.x;
        sim.manualTarget.z = goal.z;
      }
      for (const wp of sim.waypoints) {
        const next = clampToSystem(wp.x, wp.z, flightLimit);
        wp.x = next.x;
        wp.z = next.z;
      }

      if (p.rightPanelOpen && (sim.inspectPlanetId || sim.inspectPhenomenonId)) {
        sim.inspectPlanetId = null;
        sim.inspectPhenomenonId = null;
        sim.cameraFocusPlanetId = null;
        sim.cameraFocusPhenomenonId = null;
        sim.cameraFocusTimer = 0;
        sim.cameraTargetSnapped = false;
      }

      const inspectPm =
        sim.inspectPlanetId && !p.rightPanelOpen ? planetMeshes.get(sim.inspectPlanetId) : undefined;
      const inspectPhm =
        !inspectPm && sim.inspectPhenomenonId && !p.rightPanelOpen
          ? phenomenonMeshes.get(sim.inspectPhenomenonId)
          : undefined;
      const desiredLookTarget = inspectPm
        ? inspectPm.group.position
        : inspectPhm
        ? inspectPhm.group.position
        : sim.shipPos;
      const prevTargetX = controls.target.x;
      const prevTargetY = controls.target.y;
      const prevTargetZ = controls.target.z;
      const targetShiftDist = sim.cameraLookTarget.distanceTo(desiredLookTarget);
      if (sim.cameraTargetSnapped || targetShiftDist < 0.08) {
        sim.cameraLookTarget.copy(desiredLookTarget);
        sim.cameraTargetSnapped = true;
      } else {
        sim.cameraLookTarget.x = THREE.MathUtils.damp(sim.cameraLookTarget.x, desiredLookTarget.x, 7.5, rawDelta);
        sim.cameraLookTarget.y = THREE.MathUtils.damp(sim.cameraLookTarget.y, desiredLookTarget.y, 7.5, rawDelta);
        sim.cameraLookTarget.z = THREE.MathUtils.damp(sim.cameraLookTarget.z, desiredLookTarget.z, 7.5, rawDelta);
      }
      controls.target.copy(sim.cameraLookTarget);
      camera.position.x += sim.cameraLookTarget.x - prevTargetX;
      camera.position.y += sim.cameraLookTarget.y - prevTargetY;
      camera.position.z += sim.cameraLookTarget.z - prevTargetZ;

      const focusTargetGroup =
        sim.cameraFocusPlanetId && planetMeshes.has(sim.cameraFocusPlanetId)
          ? { group: planetMeshes.get(sim.cameraFocusPlanetId)!.group, rad: planetMeshes.get(sim.cameraFocusPlanetId)!.data.radius, isPhen: false }
          : sim.cameraFocusPhenomenonId && phenomenonMeshes.has(sim.cameraFocusPhenomenonId)
          ? {
              group: phenomenonMeshes.get(sim.cameraFocusPhenomenonId)!.group,
              rad:
                phenomenonMeshes.get(sim.cameraFocusPhenomenonId)!.data.kind === 'campo_meteoros'
                  ? 4.0
                  : phenomenonMeshes.get(sim.cameraFocusPhenomenonId)!.data.kind === 'nebulosa_sistema'
                  ? 3.8
                  : 2.5,
              isPhen: true,
            }
          : null;

      if (focusTargetGroup && sim.cameraFocusTimer > 0) {
        _focusOffset.copy(camera.position).sub(controls.target);
        _focusSpherical.setFromVector3(_focusOffset);

        if (sim.cameraFocusGoalRadius === null) {
          const minInspectDist = Math.max(36, focusTargetGroup.rad * 9.5 + 12);
          sim.cameraFocusGoalRadius = THREE.MathUtils.clamp(
            Math.max(_focusSpherical.radius * 1.1, minInspectDist),
            controls.minDistance + 6,
            72
          );
        }
        if (sim.cameraFocusDesiredPhi === null) {
          sim.cameraFocusDesiredPhi = THREE.MathUtils.clamp(
            Math.max(_focusSpherical.phi, 1.06),
            controls.minPolarAngle,
            Math.min(controls.maxPolarAngle, 1.18)
          );
        }

        const dx = focusTargetGroup.group.position.x - sim.shipPos.x;
        const dz = focusTargetGroup.group.position.z - sim.shipPos.z;
        let dTheta = 0;
        if (dx * dx + dz * dz > 0.25) {
          const targetTheta = Math.atan2(-dx, -dz);
          dTheta = targetTheta - _focusSpherical.theta;
          while (dTheta > Math.PI) dTheta -= Math.PI * 2;
          while (dTheta < -Math.PI) dTheta += Math.PI * 2;
          const stepAlpha = 1 - Math.exp(-6.2 * rawDelta);
          _focusSpherical.theta += dTheta * stepAlpha;
        }

        const desiredPhi = sim.cameraFocusDesiredPhi;
        const desiredRadius = sim.cameraFocusGoalRadius;
        _focusSpherical.phi = THREE.MathUtils.damp(_focusSpherical.phi, desiredPhi, 5.2, rawDelta);
        _focusSpherical.radius = THREE.MathUtils.damp(_focusSpherical.radius, desiredRadius, 4.8, rawDelta);
        _focusOffset.setFromSpherical(_focusSpherical);
        camera.position.copy(controls.target).add(_focusOffset);

        sim.cameraFocusTimer -= rawDelta;
        if (
          Math.abs(dTheta) < 0.012 &&
          Math.abs(desiredPhi - _focusSpherical.phi) < 0.012 &&
          Math.abs(desiredRadius - _focusSpherical.radius) < 0.25 &&
          sim.cameraTargetSnapped
        ) {
          sim.cameraFocusPlanetId = null;
          sim.cameraFocusPhenomenonId = null;
          sim.cameraFocusTimer = 0;
        }
      }

      controls.update();
      bgStars.position.copy(camera.position);

      const pulse = 1 + Math.sin(sceneAge * 1.5) * 0.045;
      for (const halo of sunHalos) {
        const base = (halo.userData.baseScale as number) || 1;
        halo.scale.set(base * pulse, base * pulse, 1);
      }
      for (const bh of blackHoles) {
        updateRealisticBlackHole3D(bh, rawDelta, sceneAge, camera);
      }
      if (sunMagma) {
        sunMagma.tex.offset.x = (sunMagma.tex.offset.x + rawDelta * 0.008) % 1;
        sunMagma.tex.offset.y = (sunMagma.tex.offset.y + rawDelta * 0.003) % 1;
        sunMagma.mesh.rotation.y += rawDelta * 0.03;
        const revealDist = camera.position.length();
        const far = 150;
        const near = 46;
        const reveal = Math.max(0, Math.min(1, (far - revealDist) / (far - near)));
        (sunMagma.mesh.material as THREE.MeshBasicMaterial).opacity = reveal;
      }
      sunNdc.set(0, 0, 0).project(camera);
      camera.getWorldDirection(camForward);
      toSunDir.set(-camera.position.x, -camera.position.y, -camera.position.z);
      const sunDist = toSunDir.length() || 1;
      toSunDir.multiplyScalar(1 / sunDist);
      const facingSun = camForward.dot(toSunDir);
      const view = camera.view;
      const biasX = view && view.enabled ? -view.fullWidth / view.width + (2 * view.offsetX) / view.width + 1 : 0;
      const biasY = view && view.enabled ? view.fullHeight / view.height - (2 * view.offsetY) / view.height - 1 : 0;
      const sunViewX = sunNdc.x + biasX;
      const sunViewY = sunNdc.y + biasY;
      const centerDist = Math.hypot(sunViewX, sunViewY);
      let flare = facingSun > 0.25 && sunNdc.z < 1 ? Math.pow(Math.max(0, 1 - centerDist / 0.4), 1.65) : 0;
      if (starIsBlackHole) flare *= 0.4;
      if (flare > 0.08) {
        raycaster.set(camera.position, toSunDir);
        const cover = raycaster.intersectObjects(clickableMeshes, false);
        if (cover.length > 0 && cover[0].distance < sunDist - 1.2) flare *= 0.12;
      }
      const viewDist = 7;
      const halfH = Math.tan((camera.fov * Math.PI) / 360) * viewDist;
      const halfW = halfH * camera.aspect;
      const sx = Math.max(-1.8, Math.min(1.8, sunViewX)) * halfW;
      const sy = Math.max(-1.8, Math.min(1.8, sunViewY)) * halfH;
      for (const bit of flareBodies) {
        const mat = bit.sprite.material as THREE.SpriteMaterial;
        bit.sprite.visible = flare > 0.03;
        mat.opacity = flare * bit.opacity;
        flareColor.set(starFlareColor).lerp(flareWhite, bit.whiteMix);
        if (bit.hueShift !== 0) flareColor.offsetHSL(bit.hueShift, 0, 0);
        mat.color.copy(flareColor);
        const k = 1 - bit.along;
        bit.sprite.position.set(sx * k, sy * k, -viewDist);
        const grow = 0.7 + flare * 0.8;
        bit.sprite.scale.set(bit.baseX * grow, bit.baseY * grow, 1);
      }

      // Sync position & movement status back to React (immediately on movement change or every 0.8s)
      const isMovingInSpace = Boolean(
        !sim.orbitingPlanetId && !sim.stationedPlanetId && !sim.stationedPhenomenonId && targetGoal && enemyUpdates.length === 0 && sim.shipSpeed > 0.15
      );
      sim.lastPosSyncTime += rawDelta;
      if (sim.lastPosSyncTime >= 0.8 || sim.lastReportedMoving !== isMovingInSpace) {
        sim.lastPosSyncTime = 0;
        sim.lastReportedMoving = isMovingInSpace;
        p.onShipMoveUpdate({ x: sim.shipPos.x, z: sim.shipPos.z }, sim.orbitingPlanetId, isMovingInSpace);
      }

      // Project floating 3D planet or phenomenon action button directly above selected target
      const floatEl = floatActionRef.current;
      if (floatEl) {
        const selId = p.selectedPlanetId;
        const selPm = selId && !p.hideFloatingPlanetAction ? planetMeshes.get(selId) : undefined;
        const selPhId = p.selectedPhenomenonId;
        const selPhm = !selPm && selPhId && !p.hideFloatingPlanetAction ? phenomenonMeshes.get(selPhId) : undefined;
        if ((selPm || selPhm) && cw > 0 && ch > 0) {
          if (selPm) {
            _projVec.set(
              selPm.group.position.x,
              selPm.group.position.y + selPm.data.radius + 1.35,
              selPm.group.position.z
            );
          } else if (selPhm) {
            const phHeightOffset =
              selPhm.data.kind === 'nebulosa_sistema'
                ? 4.0
                : selPhm.data.kind === 'campo_meteoros'
                ? 2.8
                : selPhm.data.kind === 'cometa_errante'
                ? 2.2
                : 2.3;
            _projVec.set(
              selPhm.group.position.x,
              selPhm.group.position.y + phHeightOffset,
              selPhm.group.position.z
            );
          }
          _projVec.project(camera);
          if (_projVec.z >= -1 && _projVec.z < 1) {
            const rawX = (_projVec.x * 0.5 + 0.5) * cw;
            const rawY = (-_projVec.y * 0.5 + 0.5) * ch;
            const clampedX = Math.max(92, Math.min(cw - 92, rawX));
            const clampedY = Math.max(88, Math.min(ch - 72, rawY));
            floatEl.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
            floatEl.style.opacity = '1';
            floatEl.style.pointerEvents = 'auto';
          } else {
            floatEl.style.opacity = '0';
            floatEl.style.pointerEvents = 'none';
          }
        } else {
          floatEl.style.opacity = '0';
          floatEl.style.pointerEvents = 'none';
        }
      }

      if (!contextLost) {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    resumeRenderRef.current = () => {
      if (!disposed && pausedIdle) {
        pausedIdle = false;
        clock.getDelta();
        tick();
      }
    };
    if (!propsRef.current.paused) {
      tick();
    } else {
      pausedIdle = true;
    }

    return () => {
      disposed = true;
      resumeRenderRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeObject3D(playerShipGroup);
      scanBeamGeo.dispose();
      scanBeamMat.dispose();
      scanRingGeo.dispose();
      scanSweepRing1Mat.dispose();
      scanSweepRing2Mat.dispose();
      clearDefenseEscorts();
      clearSquadronMeshes();
      for (const bh of blackHoles) {
        disposeObject3D(bh.root);
      }
      blackHoles.length = 0;
      planetMeshes.forEach((pm) => {
        pm.defenseBadge.tex.dispose();
        (pm.defenseBadge.sprite.material as THREE.SpriteMaterial).dispose();
      });
      planetMeshes.clear();
      enemyMeshes.forEach((em) => disposeObject3D(em));
      envTexture.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const selectedPlanetData = props.selectedPlanetId
    ? props.system.planets.find((pl) => pl.id === props.selectedPlanetId) ?? null
    : null;
  const selectedPhenomenonData =
    !selectedPlanetData && props.selectedPhenomenonId
      ? props.system.phenomena.find((ph) => ph.id === props.selectedPhenomenonId) ?? null
      : null;
  const isTravelTarget = Boolean(
    selectedPlanetData && props.travelTargetPlanetId === selectedPlanetData.id
  );
  const isPhenTravelTarget = Boolean(
    selectedPhenomenonData && props.travelTargetPhenomenonId === selectedPhenomenonData.id
  );
  const isAtSelectedPhenomenon = Boolean(
    selectedPhenomenonData && props.atPhenomenonId === selectedPhenomenonData.id
  );
  const isScanningThis = Boolean(
    selectedPlanetData && props.scanningPlanet?.planetId === selectedPlanetData.id
  );
  const scanPct = isScanningThis
    ? Math.min(100, Math.max(0, Math.round((props.scanningPlanet?.progress ?? 0) * 100)))
    : 0;
  const isAtSelectedPlanet = Boolean(
    selectedPlanetData &&
      (props.campaign.orbitingPlanetId === selectedPlanetData.id ||
        props.approachedPlanetId === selectedPlanetData.id)
  );
  const isSelectedPlanetScanned = Boolean(
    selectedPlanetData && props.campaign.scannedPlanetIds.includes(selectedPlanetData.id)
  );

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full cursor-crosshair" />
      {(selectedPlanetData || selectedPhenomenonData) && !props.hideFloatingPlanetAction && (
        <div
          ref={floatActionRef}
          style={{ opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
          className="absolute left-0 top-0 z-20 flex flex-col items-center transition-opacity duration-150"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
        >
          <div className={`px-2 py-0.5 mb-1 rounded bg-[#050914]/92 border text-[11px] font-semibold tracking-wide whitespace-nowrap shadow ${selectedPhenomenonData ? 'border-amber-500/75 text-amber-200' : 'border-slate-700/85 text-slate-200'}`}>
            {selectedPlanetData ? selectedPlanetData.name : selectedPhenomenonData?.name}
          </div>

          {selectedPlanetData ? (
            <>
              {isTravelTarget ? (
                <button
                  type="button"
                  disabled
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-950/95 border border-cyan-400/70 text-cyan-200 font-semibold text-[16px] flex items-center gap-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.7)] whitespace-nowrap cursor-default"
                >
                  <Navigation className="w-4 h-4 animate-spin" />
                  <span>Viajando...</span>
                </button>
              ) : isScanningThis ? (
                <button
                  type="button"
                  disabled
                  className="relative overflow-hidden px-4 py-1.5 rounded-lg bg-[#081528] border border-amber-400/80 text-amber-100 font-semibold text-[16px] flex items-center gap-2 shadow-[0_6px_22px_rgba(0,0,0,0.75)] whitespace-nowrap cursor-default min-w-[152px] justify-center"
                >
                  <span
                    className="absolute inset-y-0 left-0 bg-amber-400/30 transition-[width] duration-75"
                    style={{ width: `${scanPct}%` }}
                  />
                  <Radar className="w-4 h-4 text-amber-300 relative z-10 animate-spin" />
                  <span className="relative z-10">Escaneando...</span>
                </button>
              ) : isAtSelectedPlanet ? (
                !isSelectedPlanetScanned ? (
                  <button
                    type="button"
                    data-tutorial-id="planet-scan-btn"
                    onClick={() => props.onStartPlanetScan?.(selectedPlanetData.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[16px] flex items-center gap-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.75)] whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Radar className="w-4 h-4" />
                    <span>Escanear</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => props.onEnterPlanetOrbit?.(selectedPlanetData.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[16px] flex items-center gap-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.75)] whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Orbit className="w-4 h-4" />
                    <span>Entrar em órbita</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  data-tutorial-id="planet-travel-btn"
                  onClick={() => props.onStartPlanetTravel?.(selectedPlanetData.id)}
                  className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[16px] flex items-center gap-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.75)] whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Viajar</span>
                </button>
              )}
            </>
          ) : selectedPhenomenonData ? (
            <>
              {isPhenTravelTarget ? (
                <button
                  type="button"
                  disabled
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-950/95 border border-cyan-400/70 text-cyan-200 font-semibold text-[16px] flex items-center gap-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.7)] whitespace-nowrap cursor-default"
                >
                  <Navigation className="w-4 h-4 animate-spin" />
                  <span>Viajando...</span>
                </button>
              ) : isAtSelectedPhenomenon ? (
                <button
                  type="button"
                  onClick={() => props.onOpenPhenomenonPanel?.(selectedPhenomenonData.id)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[16px] flex items-center gap-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.75)] whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Interagir</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => props.onStartPhenomenonTravel?.(selectedPhenomenonData.id)}
                  className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[16px] flex items-center gap-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.75)] whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Viajar</span>
                </button>
              )}
            </>
          ) : null}

          <div className={`w-px h-3 ${selectedPhenomenonData ? 'bg-amber-400/80' : 'bg-cyan-400/80'}`} />
          <div className={`w-2 h-2 rotate-45 -mt-1 border border-slate-950 ${selectedPhenomenonData ? 'bg-amber-400' : 'bg-cyan-400'}`} />
        </div>
      )}
    </div>
  );
};
