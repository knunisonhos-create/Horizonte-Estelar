import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SlidersHorizontal, Eye, Compass, AlertTriangle, Zap, X, Crown, Fuel, Globe2, Cpu, ShieldAlert, Sparkles, Radar, Lock, Coins, TrendingDown } from 'lucide-react';
import type {
  GalacticRegion,
  LifeFormId,
  PlayerCampaignState,
  Rarity,
  ResourceDef,
  StarSystemSummary,
} from '../types/game';
import { RESOURCES_BY_ID } from '../data/items';
import { FACTIONS, FACTIONS_BY_ID, isFactionConservative, LIFE_FORMS, SPECIES } from '../data/lifeforms';
import { GALAXY_NEBULAE, generateSolarSystem, getSystemsInRadius, getSystemSummaryById, KNOWN_GALAXY_SYSTEMS } from '../data/universe';
import { destroyedWorldDeposits, getRenownTierName, getSystemHostileStatus } from '../data/narrative';
import { createRadialGlowTexture } from '../engine/proceduralTextures';
import { computeCrewBonuses, computeShipDerivedStats } from '../engine/combat';
import { getCrisisEffects, getEffectiveSystemSummary, getFactionCrisisIndex, getSystemDisplayOwnership } from '../engine/galacticWar';
import { conflictInflationMultiplier } from '../engine/market';
import { getPlayerFactionRank, normalizeFactionCommand } from '../engine/factionRanks';
import { soundEngine } from '../engine/audio';
import { canvasPixelRatio } from '../utils/mobileLandscape';
import { formatJumpRange, getActiveTechCategory, getCanonicalItemMeta, getLevelStyle, HUD_METRIC_COLORS, RARITY_STYLES } from '../utils/formatting';
import { MissionCornerHud } from './MissionsAndCodexPanel';
import { FactionFlag, ResourceSprite } from './SpriteArt';
import { RarityBadge, TechCategoryBadge } from './TechCategoryBadge';

const VISUAL_SCALE = 4.2; // Section 20.2: 4.2x visual spacing while real distances & fuel stay exact

interface GalacticMapViewportProps {
  campaign: PlayerCampaignState;
  currentSystem: StarSystemSummary;
  depletedDeposits?: Record<string, number>;
  onJumpToSystem: (target: StarSystemSummary, fuelCost: number) => void;
  onRemoteScanSystem?: (target: StarSystemSummary) => void;
  onSetSupremeColonizeTarget?: (systemId: string | null) => void;
  onClose: () => void;
  tutorialSync?: {
    seq: number;
    filtersOpen?: boolean;
  };
}

export const GalacticMapViewport: React.FC<GalacticMapViewportProps> = React.memo(({
  campaign,
  currentSystem,
  depletedDeposits,
  onJumpToSystem,
  onRemoteScanSystem,
  onSetSupremeColonizeTarget,
  onClose,
  tutorialSync,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedSystem, setSelectedSystem] = useState<StarSystemSummary>(currentSystem);
  const [showJumpSphere, setShowJumpSphere] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [missionsHudOpen, setMissionsHudOpen] = useState(true);

  useEffect(() => {
    if (tutorialSync?.filtersOpen !== undefined) {
      setFiltersOpen(tutorialSync.filtersOpen);
    }
  }, [tutorialSync]);

  // Filters (Section 20.2)
  const [factionFilter, setFactionFilter] = useState<string>('all');
  const [lifeFormFilter, setLifeFormFilter] = useState<string>('all');
  const [regionFilter, setRegionFilter] = useState<GalacticRegion | 'all'>('all');
  const [conflictFilter, setConflictFilter] = useState<'all' | 'alto' | 'medio' | 'baixo'>('all');
  const [techFilter, setTechFilter] = useState<'all' | 'alta' | 'media' | 'baixa'>('all');
  const [onlyMission, setOnlyMission] = useState(false);
  const [onlyRoute, setOnlyRoute] = useState(false);
  const [onlyInRange, setOnlyInRange] = useState(false);
  const [onlyActiveWars, setOnlyActiveWars] = useState(false);
  const [showFactionAreas, setShowFactionAreas] = useState(true);

  const activeFilterCount = useMemo(() => {
    let c = 0;
    if (factionFilter !== 'all') c++;
    if (lifeFormFilter !== 'all') c++;
    if (regionFilter !== 'all') c++;
    if (conflictFilter !== 'all') c++;
    if (techFilter !== 'all') c++;
    if (onlyMission) c++;
    if (onlyRoute) c++;
    if (onlyInRange) c++;
    if (onlyActiveWars) c++;
    if (!showFactionAreas) c++;
    return c;
  }, [factionFilter, lifeFormFilter, regionFilter, conflictFilter, techFilter, onlyMission, onlyRoute, onlyInRange, onlyActiveWars, showFactionAreas]);

  const bonuses = useMemo(
    () => computeCrewBonuses(campaign),
    [
      campaign.crew,
      campaign.crewEquipment,
      campaign.originBonuses,
      campaign.specialAbilityIds,
      campaign.character,
      campaign.chosenSpeciesId,
      campaign.chosenFactionId,
      campaign.eventAiAwakened,
    ]
  );
  const activeShip = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const shipStats = useMemo(() => computeShipDerivedStats(activeShip, bonuses), [activeShip, bonuses]);

  // Full 500-system known galaxy + nearby outer procedural wild systems, with live territory overrides applied
  const visibleSystems = useMemo(() => {
    const map = new Map<string, StarSystemSummary>();
    KNOWN_GALAXY_SYSTEMS.forEach((s) => map.set(s.id, getEffectiveSystemSummary(s, campaign)));
    getSystemsInRadius(currentSystem, 72).forEach((s) => {
      if (!map.has(s.id)) {
        map.set(s.id, getEffectiveSystemSummary(s, campaign));
      }
    });
    return Array.from(map.values());
  }, [currentSystem, campaign.systemOwnerOverrides, campaign.galacticWars, campaign.factionAlliances, campaign.vassals, campaign.galacticFederationActive]);

  const effectiveSelectedSystem = useMemo(
    () => getEffectiveSystemSummary(selectedSystem, campaign),
    [selectedSystem, campaign.systemOwnerOverrides, campaign.galacticWars, campaign.factionAlliances, campaign.vassals, campaign.galacticFederationActive]
  );

  const missionSystemIds = useMemo(
    () =>
      new Set(
        campaign.missions
          .filter((m) => m.status === 'aceita')
          .map((m) => m.targetSystemId)
      ),
    [campaign.missions]
  );

  const warringFactionIds = useMemo(() => {
    const set = new Set<string>();
    for (const war of campaign.galacticWars) {
      set.add(war.factionAId);
      set.add(war.factionBId);
    }
    return set;
  }, [campaign.galacticWars]);

  const passesFilter = (sys: StarSystemSummary): boolean => {
    if (factionFilter === 'selvagem' && sys.controllingFactionId !== null) return false;
    if (factionFilter !== 'all' && factionFilter !== 'selvagem') {
      const ownership = getSystemDisplayOwnership(sys, campaign);
      if (sys.controllingFactionId !== factionFilter && ownership.overlordFactionId !== factionFilter) {
        return false;
      }
    }
    if (lifeFormFilter !== 'all') {
      const fac = sys.controllingFactionId ? FACTIONS_BY_ID[sys.controllingFactionId] : null;
      if (!fac) return false;
      if (lifeFormFilter.startsWith('lf_')) {
        if (fac.lifeFormId !== (lifeFormFilter.slice(3) as LifeFormId)) return false;
      } else if (fac.speciesId !== lifeFormFilter) {
        return false;
      }
    }
    if (regionFilter !== 'all' && sys.region !== regionFilter) return false;
    if (conflictFilter === 'alto' && sys.conflictLevel < 4) return false;
    if (conflictFilter === 'medio' && sys.conflictLevel !== 3) return false;
    if (conflictFilter === 'baixo' && sys.conflictLevel > 2) return false;
    if (techFilter === 'alta' && sys.techLevel < 4) return false;
    if (techFilter === 'media' && sys.techLevel !== 3) return false;
    if (techFilter === 'baixa' && sys.techLevel > 2) return false;
    if (onlyMission && !missionSystemIds.has(sys.id)) return false;
    if (onlyRoute && !campaign.visitedSystemIds.includes(sys.id)) return false;
    if (onlyActiveWars && (!sys.controllingFactionId || !warringFactionIds.has(sys.controllingFactionId))) {
      return false;
    }
    const dist = Math.hypot(sys.x - currentSystem.x, sys.y - currentSystem.y, sys.z - currentSystem.z);
    if (onlyInRange && dist > shipStats.jumpRangeLy) return false;
    return true;
  };

  const filterKey = `${factionFilter}_${lifeFormFilter}_${regionFilter}_${conflictFilter}_${techFilter}_${onlyMission}_${onlyRoute}_${onlyInRange}_${onlyActiveWars}`;

  // Keep latest state in ref for Three.js loop
  const stateRef = useRef({
    selectedSystem: effectiveSelectedSystem,
    showJumpSphere,
    showFactionAreas,
    onlyRoute,
    onlyActiveWars,
    visibleSystems,
    passesFilter,
    currentSystem,
    campaign,
    shipStats,
    missionSystemIds,
    filterKey,
  });
  stateRef.current = {
    selectedSystem: effectiveSelectedSystem,
    showJumpSphere,
    showFactionAreas,
    onlyRoute,
    onlyActiveWars,
    visibleSystems,
    passesFilter,
    currentSystem,
    campaign,
    shipStats,
    missionSystemIds,
    filterKey,
  };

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

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
    } catch {
      container.innerHTML =
        '<div class="h-full w-full flex items-center justify-center text-slate-400 text-xs p-4 text-center">Mapa galáctico 3D indisponível neste dispositivo.</div>';
      return;
    }
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : canvasPixelRatio(w, h));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#03060d');

    const camera = new THREE.PerspectiveCamera(50, w / h, 1, 3500);
    camera.position.set(0, 165, 195);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 28;
    controls.maxDistance = 950;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight('#ffffff', 0.9));

    const mapGroup = new THREE.Group();
    scene.add(mapGroup);

    const starClickableInstTargets: Array<{ mesh: THREE.InstancedMesh; systems: StarSystemSummary[] }> = [];
    const domainGroup = new THREE.Group();
    const routeGroup = new THREE.Group();
    const jumpGroup = new THREE.Group();
    const selectionRingsGroup = new THREE.Group();
    const warArrowsGroup = new THREE.Group();
    const selectedPulseMeshes: THREE.Mesh[] = [];

    const starGeo = new THREE.SphereGeometry(1, 12, 12);
    const sphereDomainGeo = new THREE.SphereGeometry(1, 18, 14);
    const currentRingGeo = new THREE.RingGeometry(3.0, 3.6, 24);
    const selectInnerGeo = new THREE.RingGeometry(3.25, 4.15, 32);
    const selectOuterGeo = new THREE.RingGeometry(4.4, 5.2, 32);
    const selectHaloGeo = new THREE.RingGeometry(3.8, 4.35, 32);
    const capitalRingGeo = new THREE.RingGeometry(4.0, 4.85, 28);
    const wildRingGeo = new THREE.RingGeometry(2.2, 2.55, 16);
    const missionRingGeo = new THREE.RingGeometry(5.1, 5.8, 24);
    const warShaftGeo = new THREE.CylinderGeometry(1.45, 1.45, 1, 14);
    const warConeGeo = new THREE.ConeGeometry(3.7, 1, 14);

    const starOpaqueMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const starOutRangeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.72 });
    const starDimMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.08 });
    const domainInstMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    });
    const currentRingMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', side: THREE.DoubleSide });
    const selectInnerMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    const selectOuterMat = new THREE.MeshBasicMaterial({
      color: '#f472b6',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    const selectHaloMat = new THREE.MeshBasicMaterial({
      color: '#f472b6',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    });
    const capitalRingMat = new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide });
    const wildRingMat = new THREE.MeshBasicMaterial({
      color: '#e7d3a1',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const missionRingMat = new THREE.MeshBasicMaterial({ color: '#4ade80', side: THREE.DoubleSide });
    const warRedMat = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.92 });
    const warBlueMat = new THREE.MeshBasicMaterial({ color: '#3b82f6', transparent: true, opacity: 0.92 });

    const nebulaEntries = GALAXY_NEBULAE.map((neb) => {
      const tex = createRadialGlowTexture(neb.color);
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const s = neb.radius * VISUAL_SCALE * 1.9;
      sp.scale.set(s, s, 1);
      mapGroup.add(sp);
      return { neb, sp, mat, tex };
    });

    mapGroup.add(domainGroup, routeGroup, jumpGroup, selectionRingsGroup, warArrowsGroup);

    const tmpMatrix = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpScale = new THREE.Vector3();
    const tmpColor = new THREE.Color();

    const disposeGroupChildren = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        grp.remove(child);
        const obj = child as THREE.Mesh | THREE.Line;
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      }
    };

    const rebuildMapObjects = () => {
      selectedPulseMeshes.length = 0;
      const st = stateRef.current;
      while (domainGroup.children.length > 0) domainGroup.remove(domainGroup.children[0]);
      while (selectionRingsGroup.children.length > 0) selectionRingsGroup.remove(selectionRingsGroup.children[0]);
      while (warArrowsGroup.children.length > 0) warArrowsGroup.remove(warArrowsGroup.children[0]);
      disposeGroupChildren(routeGroup);
      disposeGroupChildren(jumpGroup);
      for (const target of starClickableInstTargets) {
        mapGroup.remove(target.mesh);
      }
      starClickableInstTargets.length = 0;
      for (let idx = mapGroup.children.length - 1; idx >= 0; idx--) {
        const ch = mapGroup.children[idx];
        if (ch instanceof THREE.InstancedMesh) {
          mapGroup.remove(ch);
        }
      }

      const cx = st.currentSystem.x;
      const cy = st.currentSystem.y;
      const cz = st.currentSystem.z;

      for (const entry of nebulaEntries) {
        entry.sp.position.set(
          (entry.neb.x - cx) * VISUAL_SCALE,
          (entry.neb.y - cy) * VISUAL_SCALE,
          (entry.neb.z - cz) * VISUAL_SCALE
        );
      }

      // Jump Range Sphere & Equatorial Blue Circle (Section 20.2)
      if (st.showJumpSphere) {
        const jr = st.shipStats.jumpRangeLy * VISUAL_SCALE;
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(jr, 32, 24),
          new THREE.MeshBasicMaterial({
            color: '#0ea5e9',
            transparent: true,
            opacity: 0.05,
            depthWrite: false,
            wireframe: false,
          })
        );
        const ringPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          ringPts.push(new THREE.Vector3(Math.cos(a) * jr, 0, Math.sin(a) * jr));
        }
        const eqCircle = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(ringPts),
          new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72 })
        );
        jumpGroup.add(sphere, eqCircle);
      }

      // Chronological Route Dashed Line (Section 20.2)
      const routePts: THREE.Vector3[] = [];
      st.campaign.visitedSystemIds.forEach((id) => {
        const sum = getSystemSummaryById(id);
        if (!sum) return;
        routePts.push(
          new THREE.Vector3((sum.x - cx) * VISUAL_SCALE, (sum.y - cy) * VISUAL_SCALE, (sum.z - cz) * VISUAL_SCALE)
        );
      });
      if (routePts.length >= 2) {
        const rGeo = new THREE.BufferGeometry().setFromPoints(routePts);
        const rLine = new THREE.Line(
          rGeo,
          new THREE.LineDashedMaterial({ color: '#fbbf24', dashSize: 2.5, gapSize: 1.5, transparent: true, opacity: 0.85 })
        );
        rLine.computeLineDistances();
        routeGroup.add(rLine);
      }

      type StarInstanceEntry = {
        sys: StarSystemSummary;
        px: number;
        py: number;
        pz: number;
        radius: number;
        color: string;
      };
      const opaqueStars: StarInstanceEntry[] = [];
      const outRangeStars: StarInstanceEntry[] = [];
      const dimStars: StarInstanceEntry[] = [];
      const domainEntries: Array<{ px: number; py: number; pz: number; scale: number; color: string }> = [];

      st.visibleSystems.forEach((sys) => {
        const px = (sys.x - cx) * VISUAL_SCALE;
        const py = (sys.y - cy) * VISUAL_SCALE;
        const pz = (sys.z - cz) * VISUAL_SCALE;

        const dist = Math.hypot(sys.x - cx, sys.y - cy, sys.z - cz);
        const inRange = dist <= st.shipStats.jumpRangeLy;
        const pass = st.passesFilter(sys);
        const isCurrent = sys.id === st.currentSystem.id;
        const isSelected = sys.id === st.selectedSystem.id;
        const hasMission = st.missionSystemIds.has(sys.id);
        const ownership = getSystemDisplayOwnership(sys, st.campaign);
        const fac = ownership.currentFaction;

        const displayColor = inRange || isCurrent ? sys.starColor : '#64748b';
        const finalColor = sys.isBlackHole ? '#a855f7' : displayColor;
        const radius = sys.isCapital ? 2.6 : sys.isBlackHole ? 2.4 : 1.55;

        if (!pass) {
          dimStars.push({ sys, px, py, pz, radius, color: finalColor });
        } else if (inRange || isCurrent) {
          opaqueStars.push({ sys, px, py, pz, radius, color: finalColor });
        } else {
          outRangeStars.push({ sys, px, py, pz, radius, color: finalColor });
        }

        if (st.showFactionAreas && fac && pass) {
          domainEntries.push({
            px,
            py,
            pz,
            scale: sys.isCapital ? 10.5 : 8.2,
            color: ownership.displayColor,
          });
        }

        if (isCurrent) {
          const ring = new THREE.Mesh(currentRingGeo, currentRingMat);
          ring.position.set(px, py, pz);
          ring.rotation.x = -Math.PI / 2;
          selectionRingsGroup.add(ring);
        }
        if (isSelected) {
          const innerSelect = new THREE.Mesh(selectInnerGeo, selectInnerMat);
          innerSelect.position.set(px, py, pz);
          innerSelect.rotation.x = -Math.PI / 2;
          selectionRingsGroup.add(innerSelect);

          const outerPulse = new THREE.Mesh(selectOuterGeo, selectOuterMat);
          outerPulse.position.set(px, py, pz);
          outerPulse.rotation.x = -Math.PI / 2;
          selectionRingsGroup.add(outerPulse);
          selectedPulseMeshes.push(outerPulse);

          const verticalHalo = new THREE.Mesh(selectHaloGeo, selectHaloMat);
          verticalHalo.position.set(px, py, pz);
          selectionRingsGroup.add(verticalHalo);
          selectedPulseMeshes.push(verticalHalo);
        }
        if (sys.isCapital && pass) {
          const ring = new THREE.Mesh(capitalRingGeo, capitalRingMat);
          ring.position.set(px, py, pz);
          ring.rotation.x = -Math.PI / 2;
          selectionRingsGroup.add(ring);
        }
        if (sys.id.startsWith('sys_wild_') && pass && !isCurrent) {
          const wildRing = new THREE.Mesh(wildRingGeo, wildRingMat);
          wildRing.position.set(px, py, pz);
          wildRing.rotation.x = -Math.PI / 2;
          selectionRingsGroup.add(wildRing);
        }
        if (hasMission && pass) {
          const ring = new THREE.Mesh(missionRingGeo, missionRingMat);
          ring.position.set(px, py, pz);
          ring.rotation.x = -Math.PI / 2;
          selectionRingsGroup.add(ring);
        }
      });

      const populateStarsInstanced = (
        entries: StarInstanceEntry[],
        mat: THREE.MeshBasicMaterial,
        clickable: boolean
      ) => {
        if (entries.length === 0) return;
        const inst = new THREE.InstancedMesh(starGeo, mat, entries.length);
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          tmpPos.set(e.px, e.py, e.pz);
          tmpScale.setScalar(e.radius);
          tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
          inst.setMatrixAt(i, tmpMatrix);
          tmpColor.set(e.color);
          inst.setColorAt(i, tmpColor);
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingSphere();
        mapGroup.add(inst);
        if (clickable) {
          starClickableInstTargets.push({ mesh: inst, systems: entries.map((e) => e.sys) });
        }
      };

      populateStarsInstanced(opaqueStars, starOpaqueMat, true);
      populateStarsInstanced(outRangeStars, starOutRangeMat, true);
      populateStarsInstanced(dimStars, starDimMat, false);

      if (domainEntries.length > 0) {
        const domInst = new THREE.InstancedMesh(sphereDomainGeo, domainInstMat, domainEntries.length);
        for (let i = 0; i < domainEntries.length; i++) {
          const d = domainEntries[i];
          tmpPos.set(d.px, d.py, d.pz);
          tmpScale.setScalar(d.scale);
          tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
          domInst.setMatrixAt(i, tmpMatrix);
          tmpColor.set(d.color);
          domInst.setColorAt(i, tmpColor);
        }
        domInst.instanceMatrix.needsUpdate = true;
        if (domInst.instanceColor) domInst.instanceColor.needsUpdate = true;
        domInst.computeBoundingSphere();
        domainGroup.add(domInst);
      }

      if (st.onlyActiveWars && st.campaign.galacticWars.length > 0) {
        const upAxis = new THREE.Vector3(0, 1, 0);
        const primeByFaction = new Map<string, StarSystemSummary>();
        for (const s of st.visibleSystems) {
          if (s.isCapital && s.controllingFactionId) {
            primeByFaction.set(s.controllingFactionId, s);
          }
        }
        const findPrime = (facId: string): StarSystemSummary | undefined => {
          const direct = primeByFaction.get(facId);
          if (direct) return direct;
          const capId = FACTIONS_BY_ID[facId]?.capitalSystemId;
          if (capId) {
            const capSys = getSystemSummaryById(capId);
            if (capSys) return capSys;
          }
          return st.visibleSystems.find((s) => s.controllingFactionId === facId);
        };

        for (const war of st.campaign.galacticWars) {
          const primeA = findPrime(war.factionAId);
          const primeB = findPrime(war.factionBId);
          if (!primeA || !primeB || primeA.id === primeB.id) continue;

          const startVec = new THREE.Vector3(
            (primeA.x - cx) * VISUAL_SCALE,
            (primeA.y - cy) * VISUAL_SCALE,
            (primeA.z - cz) * VISUAL_SCALE
          );
          const endVec = new THREE.Vector3(
            (primeB.x - cx) * VISUAL_SCALE,
            (primeB.y - cy) * VISUAL_SCALE,
            (primeB.z - cz) * VISUAL_SCALE
          );
          const delta = endVec.clone().sub(startVec);
          const totalLen = delta.length();
          if (totalLen < 4) continue;

          const dir = delta.clone().normalize();
          const trim = Math.min(5.2, totalLen * 0.16);
          const pA = startVec.clone().addScaledVector(dir, trim);
          const pB = endVec.clone().addScaledVector(dir, -trim);
          const span = pA.distanceTo(pB);
          if (span <= 2) continue;

          const headLen = Math.min(8.2, span * 0.28);
          const shaftLen = Math.max(0.5, span - headLen * 2);
          const mat = war.origin === 'conjunta' ? warBlueMat : warRedMat;

          const quatForward = new THREE.Quaternion().setFromUnitVectors(upAxis, dir);
          const quatReverse = new THREE.Quaternion().setFromUnitVectors(upAxis, dir.clone().negate());

          const shaft = new THREE.Mesh(warShaftGeo, mat);
          shaft.position.copy(pA).add(pB).multiplyScalar(0.5);
          shaft.quaternion.copy(quatForward);
          shaft.scale.set(1, shaftLen, 1);

          const headB = new THREE.Mesh(warConeGeo, mat);
          headB.position.copy(pB).addScaledVector(dir, -headLen * 0.5);
          headB.quaternion.copy(quatForward);
          headB.scale.set(1, headLen, 1);

          const headA = new THREE.Mesh(warConeGeo, mat);
          headA.position.copy(pA).addScaledVector(dir, headLen * 0.5);
          headA.quaternion.copy(quatReverse);
          headA.scale.set(1, headLen, 1);

          warArrowsGroup.add(shaft, headA, headB);
        }
      }
    };

    rebuildMapObjects();

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      if (!Number.isFinite(mouse.x) || !Number.isFinite(mouse.y)) return;
      raycaster.setFromCamera(mouse, camera);
      const clickableMeshes = starClickableInstTargets.map((t) => t.mesh);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hit = hits[0];
        const target = starClickableInstTargets.find((t) => t.mesh === hit.object);
        const sys =
          target && hit.instanceId !== undefined ? target.systems[hit.instanceId] : undefined;
        if (sys) {
          soundEngine.playClick();
          setSelectedSystem(sys);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const nw = Math.max(1, container.clientWidth || window.innerWidth);
      const nh = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : canvasPixelRatio(nw, nh));
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let prevSelectedId = '';
    let prevCurrentId = '';
    let prevShowJump: boolean | null = null;
    let prevShowAreas: boolean | null = null;
    let prevFed: boolean | null = null;
    let prevOwnersRef: Record<string, string> | undefined;
    let prevVassalsRef: PlayerCampaignState['vassals'] | undefined;
    let prevWarsRef: PlayerCampaignState['galacticWars'] | undefined;
    let prevVisitedLen = -1;
    let prevMissionSetRef: Set<string> | undefined;
    let prevJumpRange = -1;
    let prevFilterKey = '';
    let prevVisibleSystemsRef: StarSystemSummary[] | undefined;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 32);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          try {
            const s = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (s === gl.UNSIGNALED) frameId = window.setTimeout(poll, 8);
            else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 32);
            }
          } catch {
            frameId = window.setTimeout(cb, 32);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } catch {
        frameId = window.setTimeout(cb, 32);
      }
    };

    const tick = () => {
      if (disposed) return;
      if (contextLost) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      const st = stateRef.current;
      const fed = Boolean(st.campaign.galacticFederationActive);
      const visitedLen = st.campaign.visitedSystemIds.length;
      if (
        st.selectedSystem.id !== prevSelectedId ||
        st.currentSystem.id !== prevCurrentId ||
        st.showJumpSphere !== prevShowJump ||
        st.showFactionAreas !== prevShowAreas ||
        fed !== prevFed ||
        st.campaign.systemOwnerOverrides !== prevOwnersRef ||
        st.campaign.vassals !== prevVassalsRef ||
        st.campaign.galacticWars !== prevWarsRef ||
        visitedLen !== prevVisitedLen ||
        st.missionSystemIds !== prevMissionSetRef ||
        st.shipStats.jumpRangeLy !== prevJumpRange ||
        st.filterKey !== prevFilterKey ||
        st.visibleSystems !== prevVisibleSystemsRef
      ) {
        prevSelectedId = st.selectedSystem.id;
        prevCurrentId = st.currentSystem.id;
        prevShowJump = st.showJumpSphere;
        prevShowAreas = st.showFactionAreas;
        prevFed = fed;
        prevOwnersRef = st.campaign.systemOwnerOverrides;
        prevVassalsRef = st.campaign.vassals;
        prevWarsRef = st.campaign.galacticWars;
        prevVisitedLen = visitedLen;
        prevMissionSetRef = st.missionSystemIds;
        prevJumpRange = st.shipStats.jumpRangeLy;
        prevFilterKey = st.filterKey;
        prevVisibleSystemsRef = st.visibleSystems;
        rebuildMapObjects();
      }
      if (
        !Number.isFinite(controls.target.x) ||
        !Number.isFinite(controls.target.y) ||
        !Number.isFinite(controls.target.z)
      ) {
        controls.target.set(0, 0, 0);
      }
      if (
        !Number.isFinite(camera.position.x) ||
        !Number.isFinite(camera.position.y) ||
        !Number.isFinite(camera.position.z)
      ) {
        camera.position.set(0, 165, 195);
      }
      const pulseScale = 1 + 0.14 * Math.sin(performance.now() * 0.005);
      for (const m of selectedPulseMeshes) {
        m.scale.setScalar(pulseScale);
      }
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      while (warArrowsGroup.children.length > 0) warArrowsGroup.remove(warArrowsGroup.children[0]);
      disposeGroupChildren(routeGroup);
      disposeGroupChildren(jumpGroup);
      starGeo.dispose();
      sphereDomainGeo.dispose();
      currentRingGeo.dispose();
      selectInnerGeo.dispose();
      selectOuterGeo.dispose();
      selectHaloGeo.dispose();
      capitalRingGeo.dispose();
      wildRingGeo.dispose();
      missionRingGeo.dispose();
      warShaftGeo.dispose();
      warConeGeo.dispose();
      starOpaqueMat.dispose();
      starOutRangeMat.dispose();
      starDimMat.dispose();
      domainInstMat.dispose();
      currentRingMat.dispose();
      selectInnerMat.dispose();
      selectOuterMat.dispose();
      selectHaloMat.dispose();
      capitalRingMat.dispose();
      wildRingMat.dispose();
      missionRingMat.dispose();
      warRedMat.dispose();
      warBlueMat.dispose();
      for (const entry of nebulaEntries) {
        entry.mat.dispose();
        entry.tex.dispose();
      }
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const selDist = Math.hypot(
    effectiveSelectedSystem.x - currentSystem.x,
    effectiveSelectedSystem.y - currentSystem.y,
    effectiveSelectedSystem.z - currentSystem.z
  );
  const fuelCost = Math.max(2, Math.round(selDist * 2.1 * shipStats.fuelEfficiency));
  const canJump =
    effectiveSelectedSystem.id !== currentSystem.id &&
    selDist <= shipStats.jumpRangeLy &&
    campaign.fuel >= fuelCost;

  const selVisited = campaign.visitedSystemIds.includes(effectiveSelectedSystem.id);
  const selScanned = campaign.scannedSystemIds.includes(effectiveSelectedSystem.id);
  const selOwnership = useMemo(
    () => getSystemDisplayOwnership(effectiveSelectedSystem, campaign),
    [effectiveSelectedSystem, campaign.vassals]
  );
  const selOwner = selOwnership.currentFaction;
  const selCrisis = useMemo(
    () => (selOwner ? getFactionCrisisIndex(selOwner.id, campaign) : 0),
    [
      selOwner?.id,
      campaign.systemOwnerOverrides,
      campaign.galacticFederationActive,
      campaign.galacticWars,
      campaign.factionAlliances,
    ]
  );
  const activeTechCategory = useMemo(
    () => getActiveTechCategory(campaign),
    [campaign.ships, campaign.activeShipUid, campaign.chosenSpeciesId, campaign.chosenFactionId]
  );
  const selHostile = getSystemHostileStatus(effectiveSelectedSystem, campaign);
  const selRenown = selOwner ? campaign.factionRenown[selOwner.id] ?? 0 : 0;
  const selTier = selOwner
    ? getRenownTierName(selRenown, campaign.formalAlliances.includes(selOwner.id))
    : 'Neutro';
  const showFullDetails = selVisited || selScanned || shipStats.hasLongScanner;
  const rankInfo = useMemo(
    () => getPlayerFactionRank(campaign),
    [
      campaign.chosenFactionId,
      campaign.factionRenown,
      campaign.systemOwnerOverrides,
      campaign.factionCommand,
      campaign.galacticFederationActive,
      campaign.planetOverrides,
      campaign.missions,
    ]
  );
  const factionCmd = useMemo(() => normalizeFactionCommand(campaign.factionCommand), [campaign.factionCommand]);
  const isPlayerFactionSystem = Boolean(
    effectiveSelectedSystem.controllingFactionId &&
      effectiveSelectedSystem.controllingFactionId === campaign.chosenFactionId
  );
  const canRemoteScan =
    rankInfo.current.rank >= 4 &&
    isPlayerFactionSystem &&
    Boolean(onRemoteScanSystem) &&
    effectiveSelectedSystem.id !== currentSystem.id &&
    !selVisited &&
    !selScanned;
  const isWildNonBh = !effectiveSelectedSystem.isBlackHole && effectiveSelectedSystem.controllingFactionId === null;
  const isSupremeColonizeTarget = factionCmd.supremeColonizeSystemId === effectiveSelectedSystem.id;

  const selectedSystemResources = useMemo(() => {
    if (rankInfo.current.rank < 4 || !isPlayerFactionSystem || effectiveSelectedSystem.isBlackHole) {
      return [];
    }
    const full = generateSolarSystem(effectiveSelectedSystem);
    const byRes = new Map<string, { resource: ResourceDef; totalQty: number; planetIds: Set<string> }>();
    for (const pl of full.planets) {
      const lv = campaign.planetOverrides?.[pl.id]?.level ?? pl.level;
      const deps = lv === -1 ? destroyedWorldDeposits(pl) : pl.deposits;
      for (const dep of deps) {
        const remaining = depletedDeposits?.[dep.id] !== undefined ? depletedDeposits[dep.id] : dep.remaining;
        if (remaining <= 0) continue;
        const res = RESOURCES_BY_ID[dep.resourceId];
        if (!res) continue;
        let entry = byRes.get(res.id);
        if (!entry) {
          entry = { resource: res, totalQty: 0, planetIds: new Set<string>() };
          byRes.set(res.id, entry);
        }
        entry.totalQty += remaining;
        entry.planetIds.add(pl.id);
      }
    }
    const rarityOrder: Record<Rarity, number> = {
      único: 0,
      lendário: 1,
      épico: 2,
      raro: 3,
      incomum: 4,
      comum: 5,
    };
    return Array.from(byRes.values())
      .map((item) => ({
        resource: item.resource,
        totalQty: Math.round(item.totalQty),
        planetCount: item.planetIds.size,
      }))
      .sort((a, b) => {
        const ra = rarityOrder[a.resource.rarity] ?? 9;
        const rb = rarityOrder[b.resource.rarity] ?? 9;
        if (ra !== rb) return ra - rb;
        if (b.totalQty !== a.totalQty) return b.totalQty - a.totalQty;
        return a.resource.name.localeCompare(b.resource.name, 'pt-BR');
      });
  }, [
    rankInfo.current.rank,
    isPlayerFactionSystem,
    effectiveSelectedSystem,
    campaign.planetOverrides,
    depletedDeposits,
  ]);

  return (
    <div className="fixed inset-0 z-[45] bg-[#03060d]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top-Left Selected System Card & Missions Directly Below */}
      <div className="fixed top-4 left-4 z-50 w-[min(24rem,calc(100%-7.5rem))] sm:w-96 max-h-[calc(var(--fit-h)-4.75rem)] flex flex-col gap-2.5 pointer-events-none">
        <div
          data-tutorial-id="map-system-card"
          className="pointer-events-auto shrink-0 max-h-[calc(var(--fit-h)*0.62)] flex flex-col bg-[#090e1a]/95 border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden"
        >
        <div className="shrink-0 flex items-start justify-between gap-2 px-4 pt-4 pb-2.5 bg-[#090e1a]/98 border-b border-slate-800/80">
          <div className="min-w-0">
            <div className="text-xs text-cyan-400 font-medium flex items-center gap-1.5 flex-wrap">
              <span>{effectiveSelectedSystem.id === currentSystem.id ? 'Sistema Atual' : `Distância: ${selDist.toFixed(1)} a.l.`}</span>
              {effectiveSelectedSystem.isCapital && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-amber-400/50 bg-amber-500/15 text-amber-300 text-xs font-semibold">
                  <Crown className="w-3 h-3" /> Sede (Nv 5)
                </span>
              )}
            </div>
            <h2 className="font-display text-2xl font-bold text-white leading-tight mt-0.5">
              {effectiveSelectedSystem.name}
            </h2>
            <p className="text-sm text-slate-400">
              {effectiveSelectedSystem.starType} · {effectiveSelectedSystem.region}
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playClick();
              onClose();
            }}
            className="relative z-20 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[18px] text-slate-200 hover:text-white cursor-pointer shrink-0"
            title="Voltar ao sistema solar"
            aria-label="Fechar mapa galáctico"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 pt-2.5 space-y-3">
        <div className="text-xs space-y-1.5">
          <div className="flex justify-between items-center gap-2">
            <span className="text-slate-400">Controle</span>
            <span className="font-medium text-right inline-flex items-center justify-end gap-2 min-w-0" style={{ color: selOwnership.displayColor }}>
              {selOwner && <FactionFlag factionId={selOwner.id} color={selOwnership.displayColor} size={24} />}
              <span className="truncate">{selOwner ? selOwner.name : 'Espaço Selvagem'}</span>
            </span>
          </div>
          {selOwnership.dominatedByLabel && (
            <div className="flex justify-end">
              <span
                className="px-1.5 py-0.5 rounded border text-xs font-semibold"
                style={{
                  color: selOwnership.displayColor,
                  borderColor: `${selOwnership.displayColor}66`,
                  backgroundColor: `${selOwnership.displayColor}1f`,
                }}
              >
                {selOwnership.dominatedByLabel}
              </span>
            </div>
          )}

          {selOwner ? (
            <div className="flex justify-between items-center gap-2">
              <span className="text-slate-400">Política Civil</span>
              <span
                className={`px-1.5 py-0.5 rounded border text-xs font-semibold ${
                  isFactionConservative(selOwner)
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                }`}
              >
                {selOwner.axis} · {isFactionConservative(selOwner) ? 'Preserva Nv 2' : 'Sem Nv 2'}
              </span>
            </div>
          ) : (
            !effectiveSelectedSystem.isBlackHole && (
              <div className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded px-2.5 py-1.5">
                Zona fora de facções: alta incidência de civilizações Nível 2 e raros.
              </div>
            )
          )}

          {selOwner && (
            <div className="flex justify-between items-center gap-2">
              <span className="text-slate-400">Relação</span>
              <span className={`font-semibold ${selHostile ? 'text-rose-300' : selRenown === 0 ? 'text-slate-200' : selRenown > 0 ? 'text-emerald-300' : 'text-amber-300'}`}>
                {selHostile && selRenown >= 0 ? 'Em guerra' : selTier}
                {selRenown !== 0 ? ` (${selRenown})` : ''}
              </span>
            </div>
          )}

          {selHostile && (
            <div className="flex items-center gap-1.5 text-sm text-rose-400 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{selRenown < 0 ? 'Reputação hostil' : 'Território em guerra com a sua nave'}</span>
            </div>
          )}

          {showFullDetails ? (
            <>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-slate-400" /> Tensão do setor
                </span>
                <span className={`px-1.5 py-0.5 rounded border text-xs font-semibold font-mono-tabular ${getLevelStyle(effectiveSelectedSystem.conflictLevel, 'conflict').badge}`}>
                  Nível {effectiveSelectedSystem.conflictLevel}/5
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-amber-400" /> Preço de Mercado
                </span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  {conflictInflationMultiplier(effectiveSelectedSystem.conflictLevel).toFixed(2)}× (
                  {effectiveSelectedSystem.conflictLevel === 0
                    ? 'Normal'
                    : `+${Math.round((conflictInflationMultiplier(effectiveSelectedSystem.conflictLevel) - 1) * 100)}%`}
                  )
                </span>
              </div>
              {selOwner && (() => {
                const crisis = selCrisis;
                const crisisFx = getCrisisEffects(crisis);
                const isMed = crisis >= 2.0;
                return (
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 flex items-center gap-1">
                      <TrendingDown className="w-3.5 h-3.5 text-cyan-400" /> Crise de {selOwner.name}
                    </span>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        crisisFx.highCrisis ? 'text-rose-400' : isMed ? 'text-amber-300' : 'text-emerald-400'
                      }`}
                    >
                      {crisis.toFixed(1)}/5 ({crisisFx.highCrisis ? 'Crise Alta' : isMed ? 'Crise Média' : 'Estável'})
                    </span>
                  </div>
                );
              })()}
              {selOwner && (
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-slate-400" /> Imposto de Órbita
                  </span>
                  <span className="font-mono-tabular text-slate-300 text-right">
                    {selOwner.id === (campaign.ships.find((s) => s.uid === campaign.activeShipUid)?.factionId ?? campaign.chosenFactionId) ||
                    campaign.formalAlliances.includes(selOwner.id) ||
                    campaign.galacticFederationActive ||
                    (campaign.factionRenown[selOwner.id] ?? 0) >= 80
                      ? 'Isento (Aliado / Oficial)'
                      : campaign.vassals?.[selOwner.id]?.overlordFactionId ===
                          (campaign.ships.find((s) => s.uid === campaign.activeShipUid)?.factionId ?? campaign.chosenFactionId) ||
                        campaign.vassals?.[selOwner.id]?.overlordFactionId === campaign.chosenFactionId
                      ? 'Isento (Vassalo Tributário)'
                      : 'Taxa Portuária Orbital (Nv 3+)'}
                  </span>
                </div>
              )}
              {selOwner && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Fronteira de guerra da facção local</span>
                  <span className="font-mono-tabular text-slate-200 shrink-0">
                    {effectiveSelectedSystem.nearestHostileDistLy.toFixed(1)} a.l.
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-slate-400" /> Tecnologia
                </span>
                <span className={`px-1.5 py-0.5 rounded border text-xs font-semibold font-mono-tabular ${getLevelStyle(effectiveSelectedSystem.techLevel, 'tech').badge}`}>
                  Nível {effectiveSelectedSystem.techLevel}/5
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> Multiplicador Raros
                </span>
                <span className="font-mono-tabular text-emerald-300 font-semibold">
                  {effectiveSelectedSystem.rareMultiplier.toFixed(2)}×
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 flex items-center gap-1">
                  <Globe2 className="w-3.5 h-3.5 text-cyan-400" /> Planetas
                </span>
                <span className="font-mono-tabular text-slate-200">{effectiveSelectedSystem.planetCount}</span>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400 italic py-1">
              Dados completos ocultos até visitar ou escanear este sistema.
            </p>
          )}

          {effectiveSelectedSystem.id !== currentSystem.id && (
            <div className="flex justify-between items-center pt-1 border-t border-slate-800/80 text-xs">
              <span className="text-slate-400 flex items-center gap-1">
                <Fuel className={`w-3.5 h-3.5 ${HUD_METRIC_COLORS.fuel.icon}`} /> Combustível pós-salto
              </span>
              <span className={`font-mono-tabular font-semibold ${campaign.fuel >= fuelCost ? HUD_METRIC_COLORS.fuel.text : 'text-rose-400'}`}>
                {Math.round(campaign.fuel)} → {Math.max(0, Math.round(campaign.fuel - fuelCost))} un.
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 pt-1 border-t border-slate-800">
          {effectiveSelectedSystem.id !== currentSystem.id && (
            <button
              type="button"
              disabled={!canJump}
              onClick={() => onJumpToSystem(effectiveSelectedSystem, fuelCost)}
              className={`w-full py-2 px-3 rounded-lg text-[18px] leading-snug font-semibold flex items-center justify-center gap-2 transition-colors ${
                canJump
                  ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>
                {selDist > shipStats.jumpRangeLy
                  ? `Fora do Alcance (Máx ${formatJumpRange(shipStats.baseJumpRangeLy, shipStats.jumpRangeBonusLy)})`
                  : campaign.fuel < fuelCost
                  ? `Combustível Insuficiente · ${effectiveSelectedSystem.name} (${fuelCost} comb.)`
                  : `Saltar para ${effectiveSelectedSystem.name} · ${Math.round(selDist)} a.l. · ${fuelCost} combustível`}
              </span>
            </button>
          )}
          {canRemoteScan && (
            <button
              type="button"
              onClick={() => onRemoteScanSystem?.(effectiveSelectedSystem)}
              className="w-full py-1.5 px-3 rounded-lg text-[18px] leading-snug font-semibold flex items-center justify-center gap-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/60 text-indigo-200 cursor-pointer"
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span>Escanear Sistema da Facção (Patente 4+)</span>
            </button>
          )}
          {rankInfo.current.rank >= 4 &&
            !isPlayerFactionSystem &&
            effectiveSelectedSystem.id !== currentSystem.id &&
            !selVisited &&
            !selScanned && (
              <div className="w-full py-1.5 px-2.5 rounded-lg text-sm flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 text-slate-400">
                <Lock className="w-4 h-4 shrink-0 text-slate-500" />
                <span>Scanner de Patente 4 funciona apenas em sistemas da sua facção.</span>
              </div>
            )}
          {rankInfo.isSupremeCaptain && isWildNonBh && onSetSupremeColonizeTarget && (
            <button
              type="button"
              onClick={() =>
                onSetSupremeColonizeTarget(isSupremeColonizeTarget ? null : effectiveSelectedSystem.id)
              }
              className={`w-full py-1.5 px-3 rounded-lg text-[18px] leading-snug font-semibold flex items-center justify-center gap-1.5 border cursor-pointer ${
                isSupremeColonizeTarget
                  ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
              }`}
            >
              <Crown className="w-4 h-4 shrink-0" />
              <span>
                {isSupremeColonizeTarget
                  ? 'Alvo de Colonização Definido (Cancelar)'
                  : 'Definir Alvo de Colonização (Cap. Supremo)'}
              </span>
            </button>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowJumpSphere((v) => !v)}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-[18px] font-medium border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                showJumpSphere
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>Visão do salto</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="py-1.5 px-3 rounded-lg text-[18px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              Sistema
            </button>
          </div>
        </div>
        </div>
        </div>

        {/* Missões logo abaixo do menu de informação dos sistemas */}
        <div className="pointer-events-auto w-full min-h-0 flex flex-col">
          <MissionCornerHud
            campaign={campaign}
            minimized={!missionsHudOpen}
            highlightedSystemId={effectiveSelectedSystem.id}
            listClassName="max-h-[calc(var(--fit-h)*0.26)]"
            onToggleMinimize={() => setMissionsHudOpen((v) => !v)}
            onOpenMission={(mission) => {
              const target = getSystemSummaryById(mission.targetSystemId);
              if (target) {
                soundEngine.playClick();
                setSelectedSystem(target);
              }
            }}
          />
        </div>
      </div>

      {/* Collapsible Vertical Filter Bar on the Right (Section 20.2) */}
      <div className="fixed top-4 right-4 z-40 flex flex-col items-end gap-2">
        <button
          type="button"
          data-tutorial-id="map-btn-filters"
          onClick={() => setFiltersOpen((v) => !v)}
          className="px-3.5 py-2 rounded-lg bg-[#090e1a]/95 border border-slate-700/80 text-[18px] font-semibold text-slate-100 flex items-center gap-2 hover:border-cyan-400/60 cursor-pointer shadow-lg"
        >
          <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
          <span>Filtros ({activeFilterCount})</span>
        </button>

        {filtersOpen && (
          <div
            data-tutorial-id="map-filters-panel"
            data-tutorial-scroll="map-filters-body"
            className={`w-72 ${
              rankInfo.current.rank >= 4
                ? 'max-h-[calc(var(--fit-h)*0.44)]'
                : 'max-h-[calc(var(--fit-h)*0.82)]'
            } overflow-y-auto bg-[#090e1a]/95 border border-slate-700/80 rounded-xl p-3 space-y-3 text-xs shadow-2xl`}
          >
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Facção</label>
              <select
                value={factionFilter}
                onChange={(e) => setFactionFilter(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1.5 text-sm text-slate-200"
              >
                <option value="all">Todas as facções</option>
                <option value="selvagem">Espaço Selvagem</option>
                {FACTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">Raça / Forma de vida</label>
              <select
                value={lifeFormFilter}
                onChange={(e) => setLifeFormFilter(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1.5 text-sm text-slate-200"
              >
                <option value="all">Todas</option>
                <optgroup label="7 Formas de Vida">
                  {LIFE_FORMS.map((lf) => (
                    <option key={lf.id} value={`lf_${lf.id}`}>
                      {lf.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="21 Espécies">
                  {SPECIES.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">Região galáctica</label>
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value as GalacticRegion | 'all')}
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1.5 text-sm text-slate-200"
              >
                <option value="all">Todas as regiões</option>
                <option value="Núcleo galáctico">Núcleo galáctico</option>
                <option value="Braços galácticos">Braços galácticos</option>
                <option value="Regiões nebulosas">Regiões nebulosas</option>
                <option value="Regiões periféricas">Regiões periféricas</option>
                <option value="Zonas anômalas">Zonas anômalas</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Tensão do setor</label>
                <select
                  value={conflictFilter}
                  onChange={(e) => setConflictFilter(e.target.value as 'all' | 'alto' | 'medio' | 'baixo')}
                  className="w-full bg-slate-900 border border-slate-700 rounded-md px-1.5 py-1 text-sm text-slate-200"
                >
                  <option value="all">Todos</option>
                  <option value="alto">Alto (4-5)</option>
                  <option value="medio">Médio (3)</option>
                  <option value="baixo">Baixo (1-2)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Tecnologia</label>
                <select
                  value={techFilter}
                  onChange={(e) => setTechFilter(e.target.value as 'all' | 'alta' | 'media' | 'baixa')}
                  className="w-full bg-slate-900 border border-slate-700 rounded-md px-1.5 py-1 text-sm text-slate-200"
                >
                  <option value="all">Todas</option>
                  <option value="alta">Alta (4-5)</option>
                  <option value="media">Média (3)</option>
                  <option value="baixa">Baixa (1-2)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-slate-800 text-sm">
              <label data-tutorial-id="map-filter-only-mission" className="flex items-center gap-2 cursor-pointer text-slate-200">
                <input
                  type="checkbox"
                  checked={onlyMission}
                  onChange={(e) => setOnlyMission(e.target.checked)}
                  className="accent-emerald-400"
                />
                <span>Missão ativa (anel verde)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                <input
                  type="checkbox"
                  checked={onlyRoute}
                  onChange={(e) => setOnlyRoute(e.target.checked)}
                  className="accent-amber-400"
                />
                <span>Rota visitada (tracejado)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                <input
                  type="checkbox"
                  checked={onlyInRange}
                  onChange={(e) => setOnlyInRange(e.target.checked)}
                  className="accent-sky-400"
                />
                <span>No alcance do salto</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                <input
                  type="checkbox"
                  checked={onlyActiveWars}
                  onChange={(e) => setOnlyActiveWars(e.target.checked)}
                  className="accent-rose-400"
                />
                <span>Guerras ativas ({campaign.galacticWars.length})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                <input
                  type="checkbox"
                  checked={showFactionAreas}
                  onChange={(e) => setShowFactionAreas(e.target.checked)}
                  className="accent-purple-400"
                />
                <span>Áreas de facção</span>
              </label>
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFactionFilter('all');
                  setLifeFormFilter('all');
                  setRegionFilter('all');
                  setConflictFilter('all');
                  setTechFilter('all');
                  setOnlyMission(false);
                  setOnlyRoute(false);
                  setOnlyInRange(false);
                  setOnlyActiveWars(false);
                  setShowFactionAreas(true);
                }}
                className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[18px] text-slate-300 font-medium cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom-Right Rank 4 Solar System Resource Scanner */}
      {rankInfo.current.rank >= 4 && (
        <div className="fixed bottom-4 right-4 z-40 w-[min(24rem,calc(100%-2rem))] sm:w-96 bg-[#090e1a]/95 border border-cyan-500/40 rounded-xl p-3 shadow-2xl space-y-2">
          <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                <Radar className="w-3.5 h-3.5 shrink-0" />
                <span>Recursos do Sistema (Patente 4)</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-white truncate mt-0.5">
                {effectiveSelectedSystem.name}
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded border border-slate-700 bg-slate-900 text-xs font-mono-tabular text-slate-300 shrink-0">
              {effectiveSelectedSystem.planetCount} planeta{effectiveSelectedSystem.planetCount === 1 ? '' : 's'}
            </span>
          </div>

          {!isPlayerFactionSystem ? (
            <div className="flex items-start gap-2 text-sm text-slate-400 bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
              <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                O scanner da Patente 4 opera exclusivamente nos sistemas pertencentes à{' '}
                <strong className="text-slate-200">
                  {FACTIONS_BY_ID[campaign.chosenFactionId]?.name ?? 'sua facção'}
                </strong>
                .
              </span>
            </div>
          ) : effectiveSelectedSystem.isBlackHole ? (
            <p className="text-sm text-slate-400 italic py-1">
              Singularidade sem planetas mineráveis.
            </p>
          ) : selectedSystemResources.length === 0 ? (
            <p className="text-sm text-slate-400 italic py-1">
              Nenhum depósito mineral restante detectado nos planetas deste sistema.
            </p>
          ) : (
            <div className="max-h-[min(15.5rem,calc(var(--fit-h)*0.36))] overflow-y-auto space-y-1.5 pr-0.5">
              {selectedSystemResources.map((row) => {
                const meta = getCanonicalItemMeta('resource', row.resource.id, activeTechCategory);
                const rStyle = RARITY_STYLES[meta.rarity] ?? RARITY_STYLES.comum;
                return (
                  <div
                    key={row.resource.id}
                    className={`bg-slate-900/85 border rounded-lg px-2 py-1.5 flex items-start justify-between gap-2 ${rStyle.border}`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <ResourceSprite resourceId={row.resource.id} size={28} />
                      <div className="min-w-0 space-y-0.5">
                        <div className={`text-sm font-semibold truncate ${rStyle.text}`}>
                          {meta.name}
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          <RarityBadge rarity={meta.rarity} />
                          <TechCategoryBadge category={meta.factionStyle} activeCategory={activeTechCategory} compact />
                        </div>
                        <div className="text-xs text-slate-300 leading-snug">
                          {meta.shortDescription}
                        </div>
                        <div className="text-xs text-slate-400">
                          Em {row.planetCount} planeta{row.planetCount === 1 ? '' : 's'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-tabular text-xs font-bold text-white">
                        {row.totalQty.toLocaleString('pt-BR')} un.
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Bottom Legend */}
      <div
        className={`fixed bottom-4 left-4 z-40 ${
          rankInfo.current.rank >= 4
            ? 'hidden md:flex right-[25.5rem] max-w-[740px]'
            : 'right-4 max-w-[760px] flex'
        } bg-[#090e1a]/90 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 flex-wrap items-center gap-x-4 gap-y-1`}
      >
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full border-2 border-yellow-400 inline-block" /> Sistema Prime (Sede)</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full border-2 border-cyan-400 inline-block" /> Sistema Atual</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full border-2 border-pink-400 ring-1 ring-white/80 inline-block" /> Selecionado</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full border-2 border-emerald-400 inline-block" /> Missão Ativa</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full border-2 border-[#e7d3a1] inline-block" /> Selvagem (anel externo)</span>
        {onlyActiveWars && (
          <>
            <span className="flex items-center gap-1.5"><span className="w-4 h-1.5 rounded-full bg-red-500 inline-block" /> ↔ Guerra Nativa (Prime ↔ Prime)</span>
            <span className="flex items-center gap-1.5"><span className="w-4 h-1.5 rounded-full bg-blue-500 inline-block" /> ↔ Guerra Conjunta (Prime ↔ Prime)</span>
          </>
        )}
        <span className="flex items-center gap-1.5"><Eye className="w-3.5 h-3.5 text-cyan-400" /> {KNOWN_GALAXY_SYSTEMS.length} sistemas · +{KNOWN_GALAXY_SYSTEMS.filter((s) => s.id.startsWith('sys_wild_')).length} selvagens</span>
      </div>
    </div>
  );
});
