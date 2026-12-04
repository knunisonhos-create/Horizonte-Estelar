import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  FileText,
  FlaskConical,
  Gauge,
  Globe2,
  Radio,
  RefreshCw,
  Rocket,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Swords,
} from 'lucide-react';
import type {
  ActiveEnemy,
  ActiveMainMissionSession,
  ActiveNarrativeEventSession,
  CharacterAttributeId,
  CharacterGender,
  CrewMember,
  EncounterGearCategory,
  EncounterState,
  InventoryItemRecord,
  LogEntry,
  MainMissionChoice,
  Mission,
  NarrativeEventChoice,
  OwnedShip,
  PendingCustomsInspection,
  PendingDockingChoice,
  PlanetData,
  PlayerCampaignState,
  RandomEventTriggerKey,
  Rarity,
  StarSystemFull,
  StarSystemSummary,
  SystemPhenomenon,
  VassalStatute,
  VisualNovelChoice,
  VisualNovelNode,
  WeaponDamageType,
} from './types/game';
import {
  BLUEPRINTS_BY_ID,
  CONSUMABLES_BY_ID,
  EXTRACTORS_BY_ID,
  HULLS_BY_ID,
  JUMP_DRIVES_BY_ID,
  RESOURCES_BY_ID,
  SHIELDS_BY_ID,
  SUIT_GEAR_BY_ID,
  UTILITY_BY_ID,
  WEAPONS_BY_ID,
} from './data/items';
import { CREATURES_BY_ID, FACTIONS, FACTIONS_BY_ID, SPECIES_BY_ID } from './data/lifeforms';
import {
  buildLevel2ContactDialogue,
  buildOpeningVisualNovel,
  checkMissionReadyInLocation,
  getEffectivePlanetTechLevel,
  getPlanetControllingFaction,
  getPlanetCurrentLevel,
  getPlanetEffectiveTypeCode,
  destroyedWorldDeposits,
  getSystemHostileStatus,
  planetForRisk,
} from './data/narrative';
import { DEFAULT_ORIGIN_BONUSES, mergeOriginBonuses, SPECIAL_ABILITIES_BY_ID } from './data/originPerks';
import { PLANET_TYPES_BY_CODE } from './data/planets';
import { generateSolarSystem, getSystemsInRadius, getSystemSummaryById, KNOWN_GALAXY_SYSTEMS } from './data/universe';
import {
  buildEnemyWave,
  compartmentUsed,
  computeCrewBonuses,
  computeCrewHarmony,
  computeCrewSupplyDrainPerSec,
  computeEnemyOrbitDetectionChancePct,
  computeFleeSuccessChance,
  computeShipDerivedStats,
  computeShipTechLevel,
  computeSquadronBonus,
  crewHealthRatio,
  estimateEncounterWinChance,
  getCrewItemMaintenancePerCycle,
  getCrewManualExtractorIds,
  getCrewSuitIds,
  getEffectiveExtractorRate,
  getEffectiveRoleSkill,
  getSuitGearEffectiveStats,
  isCrewEquipableItem,
  TECH_SYNERGY_BONUS,
} from './engine/combat';
import {
  blueprintStockKey,
  consumableStockKey,
  equipmentStockKey,
  hullStockKey,
  planetBlueprintRemainingStock,
  planetConsumableRemainingStock,
  planetEquipmentRemainingStock,
  planetHullRemainingStock,
  planetResourceRemainingStock,
  quoteSale,
  resourceSupplyBand,
} from './engine/market';
import {
  buildCommercialTrade,
  isAtWarWithPlayer,
  markDefeatedHuntMissions,
  planRandomEncounter,
} from './engine/encounters';
import {
  detachInstalledGear,
  equipVaultGear,
  installGearOnShip,
  normalizeFactionVault,
  sendConsumableToVault,
  sendCrewGearToVault,
  sendDepotGearToVault,
  sendInstalledGearToVault,
  sendResourceToVault,
  withdrawConsumableFromVault,
  withdrawGearFromVault,
  withdrawResourceFromVault,
  type VaultOp,
} from './engine/factionVault';
import {
  applyPlayerKillToWars,
  applyVassalageStatute,
  applyWarMissionProgressToWars,
  computeEnemyCombatTechLevel,
  computeSurrenderProbability,
  GALACTIC_CYCLE_DURATION_SEC,
  getCrisisEffects,
  getEffectiveSystemSummary,
  getFactionCrisisIndex,
  getSystemDisplayOwnership,
  WILD_SYSTEM_SENTINEL,
} from './engine/galacticWar';
import {
  advanceGalacticCycleWithCommand,
  callAlliesToJointWar,
  canInvokeSupremeDecree,
  chooseRank3WarMode,
  claimSupremeCaptaincy,
  configureResourceCollection,
  demandFactionSurrender,
  dispatchReserveShipPatrol,
  donateResourceToWarEffort,
  executeExecutiveDiplomacy,
  executeSupremeDecree,
  getHighestLivingPlanetInSystem,
  getPlayerFactionRank,
  normalizeFactionCommand,
  orderCoordinatedOffensive,
  requestWarAlliance,
  toggleSquadronShip,
} from './engine/factionRanks';
import {
  computeClandestineDockingChancePct,
  computeCustomsActionChances,
  computeOrbitalPortTax,
  evaluateCustomsInspection,
} from './engine/customsAndTaxes';
import {
  COLONY_COST,
  evaluatePlanetConditionRisk,
  getSystemExtractionLicenseStatus,
  HEADQUARTERS_COST,
} from './engine/planetaryActions';
import { soundEngine } from './engine/audio';
import {
  clearSavedCampaign,
  createStarterCampaign,
  loadSavedCampaign,
  saveCampaign,
} from './engine/save';
import { setLiveCycleClock, useCycleClock } from './engine/cycleClock';
import {
  CHARACTER_ATTRIBUTE_MAX,
  CHARACTER_ATTRIBUTES_BY_ID,
  grantCharacterXp,
  normalizeCharacterProgress,
} from './engine/character';
import {
  buildNarrativeEventSession,
  NARRATIVE_EVENTS_BY_ID,
  pickRandomNarrativeEvent,
  resolveNarrativeChoice,
} from './engine/narrativeEventsEngine';
import { TitleScreen } from './components/TitleScreen';
import { StartScreen } from './components/StartScreen';
import { TutorialOverlay } from './components/TutorialOverlay';
import {
  NarratedTutorialController,
  NarratedTutorialPromptModal,
  type TutorialUiSyncState,
} from './components/NarratedTutorial';
import { VisualNovelOverlay } from './components/VisualNovelOverlay';
import { SolarSystemViewport } from './components/SolarSystemViewport';
import { GalacticMapViewport } from './components/GalacticMapViewport';
import { PlanetPanel } from './components/PlanetPanel';
import { ShipAndCrewPanel } from './components/ShipAndCrewPanel';
import { ConsumablesPanel } from './components/ConsumablesPanel';
import { MissionsAndCodexPanel, MissionCornerHud } from './components/MissionsAndCodexPanel';
import { GalacticWarPanel } from './components/GalacticWarPanel';
import { FactionFlag } from './components/SpriteArt';
import {
  CustomsInspectionModal,
  HegemonyDecreeModal,
  OrbitalDockingModal,
  SurrenderVassalageModal,
} from './components/GalacticPoliticsModals';
import { EncounterModal } from './components/EncounterModal';
import { NarrativeEventModal } from './components/NarrativeEventModal';
import { MainMissionModal } from './components/MainMissionModal';
import {
  createMainMissionAssignment,
  getMainMissionProgress,
  getMainMissionStatus,
  interpolateMainMissionText,
  MAIN_MISSION_ACTION_LABELS,
  MAIN_MISSION_CAMPAIGNS,
  MAIN_MISSION_CAMPAIGNS_BY_KEY,
  resolveCampaignFactionPair,
  resolveMainMissionStepForFaction,
} from './data/mainMissions';
import { resolveMainMissionChoice } from './engine/mainMissionsEngine';
import { CombatPanel, type FleeState } from './components/CombatPanel';
import { HyperspaceWarpOverlay } from './components/HyperspaceWarpOverlay';
import { ErrorBoundary } from './components/ErrorBoundary';
import { getEquipmentMeta, getLevelStyle, HUD_METRIC_COLORS, RARITY_STYLES, TECH_CATEGORY_META } from './utils/formatting';
import {
  enterGameFullscreen,
  exitGameFullscreen,
  isDocumentFullscreen,
} from './utils/fullscreen';

const EXPLORATION_IMAGES = {
  fauna: '/src/assets/images/exploration_success_fauna_1795622510200.jpg',
  loot: '/src/assets/images/exploration_success_loot_1795622511830.jpg',
  contact: '/src/assets/images/exploration_success_contact_1795622512119.jpg',
  hazard: '/src/assets/images/exploration_partial_hazard_1795622512470.jpg',
  failure: '/src/assets/images/exploration_failure_tragedy_1795622511630.jpg',
} as const;

type RightDrawerMode =
  | { kind: 'none' }
  | { kind: 'planet'; planetId: string }
  | { kind: 'phenomenon'; phenomenonId: string }
  | { kind: 'ship' }
  | { kind: 'consumables' }
  | { kind: 'missions' }
  | { kind: 'codex' }
  | { kind: 'logbook' }
  | { kind: 'war' }
  | { kind: 'combat' };

interface MiningSession {
  planetId: string;
  depositId: string;
  resourceId: string;
  ratePerSec: number;
  progress: number;
  /** Pouso na superfície (mesma animação do comércio). Extração só começa depois do pouso. */
  surface?: boolean;
  warmup: number;
}

interface ToastPayload {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

const CONTEXTUAL_TIPS_STORAGE_KEY = 'horizonte_contextual_tips_v1';

function makeLog(category: LogEntry['category'], text: string, timestamp: number): LogEntry {
  return {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    category,
    text,
  };
}

function addCargoItem(
  cargo: PlayerCampaignState['cargo'],
  resourceId: string,
  qty: number,
  unitPricePaid: number,
  maxCapacity: number,
  state?: PlayerCampaignState
): { nextCargo: PlayerCampaignState['cargo']; added: number } {
  const currentTotal = cargo.reduce((s, c) => s + c.qty, 0);
  const room = state ? resourceCapacity(state, maxCapacity) : maxCapacity;
  const space = Math.max(0, room - currentTotal);
  const actualAdd = Math.min(qty, space);
  if (actualAdd <= 0) return { nextCargo: cargo, added: 0 };

  const existing = cargo.find((c) => c.resourceId === resourceId);
  if (existing) {
    const newQty = existing.qty + actualAdd;
    const weightedAvg =
      (existing.avgCostPaid * existing.qty + unitPricePaid * actualAdd) / Math.max(1, newQty);
    return {
      nextCargo: cargo.map((c) =>
        c.resourceId === resourceId ? { ...c, qty: newQty, avgCostPaid: weightedAvg } : c
      ),
      added: actualAdd,
    };
  }
  return {
    nextCargo: [...cargo, { resourceId, qty: actualAdd, avgCostPaid: unitPricePaid }],
    added: actualAdd,
  };
}

function resourceCapacity(state: PlayerCampaignState, cargoCapacity: number): number {
  const ship = state.ships.find((entry) => entry.uid === state.activeShipUid) ?? state.ships[0];
  const reserved = compartmentUsed(state, ship) - state.cargo.reduce((sum, entry) => sum + entry.qty, 0);
  return Math.max(0, cargoCapacity - reserved);
}

function removeCargoItem(
  cargo: PlayerCampaignState['cargo'],
  resourceId: string,
  qty: number
): PlayerCampaignState['cargo'] {
  return cargo
    .map((c) => (c.resourceId === resourceId ? { ...c, qty: c.qty - qty } : c))
    .filter((c) => c.qty > 0);
}

function storeInCompartment(
  ship: OwnedShip,
  category: OwnedShip['depot'][number]['category'],
  itemId: string,
  paidPrice: number
): OwnedShip {
  return {
    ...ship,
    depot: [
      ...ship.depot,
      {
        uid: `dep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        category,
        itemId,
        avgCostPaid: paidPrice,
      },
    ],
  };
}

const TopCycleHudMetric = React.memo(function TopCycleHudMetric({
  galacticCycle,
  fallbackElapsedSec,
}: {
  galacticCycle: number;
  fallbackElapsedSec: number;
}) {
  const live = useCycleClock(galacticCycle, fallbackElapsedSec);
  const cyclePct = Math.max(
    0,
    Math.min(100, (live.elapsedSec / GALACTIC_CYCLE_DURATION_SEC) * 100)
  );
  const remainingSec = Math.max(
    0,
    Math.ceil(GALACTIC_CYCLE_DURATION_SEC - live.elapsedSec)
  );
  const rMin = Math.floor(remainingSec / 60);
  const rSec = remainingSec % 60;
  const remStr = `${String(rMin).padStart(2, '0')}:${String(rSec).padStart(2, '0')}`;
  return (
    <div
      className="min-w-0 col-span-2 sm:col-span-1"
      title={`Ciclo Galáctico #${live.cycle} · Avanço: ${Math.round(cyclePct)}% (próximo em ${remStr})`}
    >
      <div className="flex items-center justify-between gap-1 text-slate-300 leading-tight whitespace-nowrap">
        <span className="text-[11px] sm:text-xs font-medium truncate">
          Ciclo #{live.cycle}
        </span>
        <span className={`shrink-0 font-mono-tabular font-bold text-xs sm:text-sm ${HUD_METRIC_COLORS.cycle.text}`}>
          {Math.round(cyclePct)}% · {remStr}
        </span>
      </div>
      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
        <div
          className={`h-full ${HUD_METRIC_COLORS.cycle.bar}`}
          style={{ width: `${cyclePct}%` }}
        />
      </div>
    </div>
  );
});

export default function App() {
  const [saveRefreshNonce, setSaveRefreshNonce] = useState(0);
  const existingSave = useMemo(() => loadSavedCampaign(), [saveRefreshNonce]);
  const [entryScreen, setEntryScreen] = useState<'title' | 'create'>('title');
  const [campaign, setCampaign] = useState<PlayerCampaignState | null>(null);
  const [drawer, setDrawer] = useState<RightDrawerMode>({ kind: 'none' });
  const [showGalacticMap, setShowGalacticMap] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showNarratedTutorialPrompt, setShowNarratedTutorialPrompt] = useState(false);
  const [narratedTutorialActive, setNarratedTutorialActive] = useState(false);
  const [tutorialSync, setTutorialSync] = useState<TutorialUiSyncState | undefined>(undefined);
  const [timeScale, setTimeScale] = useState<1 | 2 | 4>(1);
  const [realtimeLight, setRealtimeLight] = useState(false);
  const [muted, setMuted] = useState(false);
  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.muted = next;
      return next;
    });
  }, []);
  const [warpTransition, setWarpTransition] = useState<{
    targetName: string;
    shipColor: string;
    shipHullId?: string;
    shipRarity?: Rarity;
    factionColor?: string;
    factionName?: string;
  } | null>(null);
  const warpTimerRef = useRef<number | null>(null);
  const warpTransitionRef = useRef(warpTransition);
  warpTransitionRef.current = warpTransition;

  const [vnNodes, setVnNodes] = useState<VisualNovelNode[] | null>(null);
  const [vnIndex, setVnIndex] = useState(0);

  const [travelTargetPlanetId, setTravelTargetPlanetId] = useState<string | null>(null);
  const [travelTargetPhenomenonId, setTravelTargetPhenomenonId] = useState<string | null>(null);
  const [atPhenomenonId, setAtPhenomenonId] = useState<string | null>(null);
  const [focusedPlanetId, setFocusedPlanetId] = useState<string | null>(null);
  const [planetFocusNonce, setPlanetFocusNonce] = useState<number>(0);
  const [focusedPhenomenonId, setFocusedPhenomenonId] = useState<string | null>(null);
  const [phenomenonFocusNonce, setPhenomenonFocusNonce] = useState<number>(0);
  const [planetTravelNonce, setPlanetTravelNonce] = useState<number>(0);
  const [approachedPlanetId, setApproachedPlanetId] = useState<string | null>(null);
  const approachedPlanetIdRef = useRef<string | null>(null);
  approachedPlanetIdRef.current = approachedPlanetId;
  const [scanningPlanet, setScanningPlanet] = useState<{ planetId: string; progress: number } | null>(null);
  const scanRafRef = useRef<number | null>(null);
  const [mining, setMining] = useState<MiningSession | null>(null);
  const [activeEnemies, setActiveEnemies] = useState<ActiveEnemy[]>([]);
  const [planetaryDefenseBuff, setPlanetaryDefenseBuff] = useState<{
    active: boolean;
    nonce: number;
    shipCount: number;
    factionId: string;
    planetId: string;
    bonusPct: number;
    planetName: string;
    planetLevel: number;
  } | null>(null);
  const planetaryDefenseRef = useRef(planetaryDefenseBuff);
  planetaryDefenseRef.current = planetaryDefenseBuff;
  const [fleeState, setFleeState] = useState<FleeState | null>(null);
  const fleeRef = useRef<FleeState | null>(null);
  fleeRef.current = fleeState;
  const [pendingEncounter, setPendingEncounter] = useState<EncounterState | null>(null);
  const [hostileCountdown, setHostileCountdown] = useState<number | null>(null);
  const [planetDefenseCooldowns, setPlanetDefenseCooldowns] = useState<Record<string, number>>({});
  const planetDefenseCooldownsRef = useRef<Record<string, number>>({});
  planetDefenseCooldownsRef.current = planetDefenseCooldowns;
  const setPlanetDefenseTimer = useCallback((planetId: string, seconds = 60) => {
    setPlanetDefenseCooldowns((prev) => {
      const next = { ...prev, [planetId]: seconds };
      planetDefenseCooldownsRef.current = next;
      return next;
    });
  }, []);
  const clearAllPlanetDefenseTimers = useCallback(() => {
    planetDefenseCooldownsRef.current = {};
    setPlanetDefenseCooldowns({});
  }, []);
  const [bombardWeaponCooldownSec, setBombardWeaponCooldownSec] = useState(0);
  const bombardWeaponCooldownRef = useRef(0);
  bombardWeaponCooldownRef.current = bombardWeaponCooldownSec;
  const [damageItemCooldownSec, setDamageItemCooldownSec] = useState(0);
  const damageItemCooldownRef = useRef(0);
  damageItemCooldownRef.current = damageItemCooldownSec;
  const [depletedDeposits, setDepletedDeposits] = useState<Record<string, number>>({});
  const depletedDepositsRef = useRef(depletedDeposits);
  depletedDepositsRef.current = depletedDeposits;
  const [hullDestroyedModal, setHullDestroyedModal] = useState(false);
  const [pendingDocking, setPendingDocking] = useState<PendingDockingChoice | null>(null);
  const [pendingCustoms, setPendingCustoms] = useState<PendingCustomsInspection | null>(null);
  const [showHegemonyModal, setShowHegemonyModal] = useState(false);
  const customsCooldownRef = useRef<Record<string, number>>({});
  const [activeNarrativeEvent, setActiveNarrativeEvent] = useState<ActiveNarrativeEventSession | null>(null);
  const [activeMainMission, setActiveMainMission] = useState<ActiveMainMissionSession | null>(null);
  const [missionTabSync, setMissionTabSync] = useState<
    { seq: number; tab: 'principal' | 'aceitas' | 'finalizadas' } | undefined
  >(undefined);
  const [toastMsg, setToastMsg] = useState<ToastPayload | null>(null);
  const [contextualTip, setContextualTip] = useState<{ id: string; text: string } | null>(null);
  const [landingPulse, setLandingPulse] = useState<{ planetId: string; nonce: number } | null>(null);
  const [bombardPulse, setBombardPulse] = useState<{ planetId: string; nonce: number } | null>(null);
  const [combatBlastPulse, setCombatBlastPulse] = useState<{
    nonce: number;
    damageAll: number;
    stripShieldPct: number;
    label?: string;
  } | null>(null);
  const combatBlastNonceRef = useRef(0);
  const [activePlanetTab, setActivePlanetTab] = useState<string>('depositos');
  const activePlanetTabRef = useRef(activePlanetTab);
  activePlanetTabRef.current = activePlanetTab;
  const [planetsHudOpen, setPlanetsHudOpen] = useState(true);
  const [missionsHudOpen, setMissionsHudOpen] = useState(true);
  const [systemHudOpen, setSystemHudOpen] = useState(true);
  const [leftHudCollapsed, setLeftHudCollapsed] = useState(false);
  const [rightHudCollapsed, setRightHudCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => isDocumentFullscreen());

  const [cycleTransitionBanner, setCycleTransitionBanner] = useState<{
    cycle: number;
    progressPct: number;
    phase: 'loading' | 'ready';
    announcement: string | null;
  } | null>(null);
  const cycleBannerRafRef = useRef<number | null>(null);
  const cycleBannerHideTimerRef = useRef<number | null>(null);
  const pendingCycleAnnouncementRef = useRef<string | null>(null);
  const prevCycleTrackerRef = useRef<{ campaignKey: string; cycle: number } | null>(null);

  useEffect(() => {
    if (narratedTutorialActive) {
      setLeftHudCollapsed(false);
      setRightHudCollapsed(false);
    }
  }, [narratedTutorialActive]);

  useEffect(() => {
    const handleGlobalClick = () => {
      enterGameFullscreen(true);
    };
    window.addEventListener('pointerdown', handleGlobalClick, { passive: true });
    return () => {
      if (warpTimerRef.current) window.clearTimeout(warpTimerRef.current);
      if (scanRafRef.current !== null) cancelAnimationFrame(scanRafRef.current);
      if (cycleBannerRafRef.current !== null) cancelAnimationFrame(cycleBannerRafRef.current);
      if (cycleBannerHideTimerRef.current !== null) window.clearTimeout(cycleBannerHideTimerRef.current);
      window.removeEventListener('pointerdown', handleGlobalClick);
    };
  }, []);

  const activeEventPanelOpen = Boolean(
    activeNarrativeEvent ||
      activeMainMission ||
      pendingEncounter ||
      pendingDocking ||
      pendingCustoms ||
      showHegemonyModal ||
      campaign?.pendingSurrender ||
      (vnNodes && vnNodes[vnIndex] && !vnNodes[vnIndex].isOpening)
  );
  const activeEventPanelOpenRef = useRef(activeEventPanelOpen);
  activeEventPanelOpenRef.current = activeEventPanelOpen;
  const inCombatActive = activeEnemies.length > 0;
  const orbitingPlanetId = campaign?.orbitingPlanetId ?? null;
  const hasActiveCampaign = Boolean(campaign);

  useEffect(() => {
    if (!hasActiveCampaign) {
      soundEngine.setMusicMode('title');
      return;
    }
    if (activeEventPanelOpen) {
      soundEngine.setMusicMode('event');
    } else if (inCombatActive) {
      soundEngine.setMusicMode('combat');
    } else if (orbitingPlanetId) {
      soundEngine.setMusicMode('orbit');
    } else {
      soundEngine.setMusicMode('space');
    }
  }, [hasActiveCampaign, activeEventPanelOpen, inCombatActive, orbitingPlanetId]);

  useEffect(() => {
    soundEngine.setMusicDucked(narratedTutorialActive);
  }, [narratedTutorialActive]);

  const triggerLandingPulse = useCallback((planetId: string) => {
    setLandingPulse((prev) => ({ planetId, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const triggerBombardPulse = useCallback((planetId: string) => {
    setBombardPulse((prev) => ({ planetId, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(isDocumentFullscreen());
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  const toastTimerRef = useRef<number | null>(null);
  const notify = useCallback((msg: string, action?: { label: string; onAction: () => void }) => {
    setToastMsg({
      message: msg,
      actionLabel: action?.label,
      onAction: action?.onAction,
    });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), action ? 8500 : 5500);
  }, []);

  const handleCompleteMissionRef = useRef<(mission: Mission) => void>(() => {});
  const buildMissionAction = useCallback((missionId: string) => {
    return {
      label: 'Avançar Etapa',
      onAction: () => {
        const cur = campaignRef.current;
        const latest = cur?.missions.find((m) => m.id === missionId);
        if (latest && latest.status === 'aceita' && cur && checkMissionReadyInLocation(latest, cur).ready) {
          handleCompleteMissionRef.current(latest);
        } else {
          setMissionTabSync({ seq: Date.now(), tab: 'aceitas' });
          setDrawer({ kind: 'missions' });
        }
      },
    };
  }, []);

  const narratedTutorialActiveRef = useRef(narratedTutorialActive);
  narratedTutorialActiveRef.current = narratedTutorialActive;
  const drawerRef = useRef(drawer);
  drawerRef.current = drawer;

  const seenContextualTipsRef = useRef<Set<string> | null>(null);
  const tipTimerRef = useRef<number | null>(null);
  const triggerContextualTip = useCallback((tipId: string, text: string) => {
    if (narratedTutorialActiveRef.current) return;
    if (!seenContextualTipsRef.current) {
      try {
        const raw = window.localStorage.getItem(CONTEXTUAL_TIPS_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as unknown) : [];
        seenContextualTipsRef.current = new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []);
      } catch {
        seenContextualTipsRef.current = new Set();
      }
    }
    if (seenContextualTipsRef.current.has(tipId)) return;
    seenContextualTipsRef.current.add(tipId);
    try {
      window.localStorage.setItem(CONTEXTUAL_TIPS_STORAGE_KEY, JSON.stringify(Array.from(seenContextualTipsRef.current)));
    } catch {
      // ignore storage quota errors
    }
    setContextualTip({ id: tipId, text });
    if (tipTimerRef.current) window.clearTimeout(tipTimerRef.current);
    tipTimerRef.current = window.setTimeout(() => {
      setContextualTip((cur) => (cur?.id === tipId ? null : cur));
    }, 9500);
  }, []);

  // Real-time clock decoupled from React campaign state to eliminate 4x/sec global re-renders
  const liveSimTimeRef = useRef({
    campaignKey: '',
    cycle: 1,
    gameTimeSeconds: 0,
    cycleElapsedSec: 0,
    eventCooldownSec: 0,
    pendingSupplyDrain: 0,
    pendingCrewHealthDelta: 0,
  });

  const withLiveSimTime = useCallback((state: PlayerCampaignState): PlayerCampaignState => {
    const live = liveSimTimeRef.current;
    if (!live.campaignKey) return state;
    return {
      ...state,
      gameTimeSeconds: live.gameTimeSeconds,
      cycleElapsedSec: live.cycleElapsedSec,
      eventCooldownSec: live.eventCooldownSec,
    };
  }, []);

  useEffect(() => {
    if (!campaign) {
      liveSimTimeRef.current.campaignKey = '';
      return;
    }
    const key = `${campaign.playerName}::${campaign.chosenSpeciesId}::${campaign.ships[0]?.uid ?? ''}`;
    const live = liveSimTimeRef.current;
    if (live.campaignKey !== key) {
      live.campaignKey = key;
      live.cycle = campaign.galacticCycle;
      live.gameTimeSeconds = campaign.gameTimeSeconds;
      live.cycleElapsedSec = campaign.cycleElapsedSec;
      live.eventCooldownSec = campaign.eventCooldownSec ?? 0;
      live.pendingSupplyDrain = 0;
      live.pendingCrewHealthDelta = 0;
      setLiveCycleClock(campaign.galacticCycle, campaign.cycleElapsedSec, true);
    } else if (live.cycle !== campaign.galacticCycle) {
      live.cycle = campaign.galacticCycle;
      live.cycleElapsedSec = campaign.cycleElapsedSec;
      live.gameTimeSeconds = Math.max(live.gameTimeSeconds, campaign.gameTimeSeconds);
      live.pendingSupplyDrain = 0;
      live.pendingCrewHealthDelta = 0;
      setLiveCycleClock(campaign.galacticCycle, campaign.cycleElapsedSec, true);
    }
  }, [
    campaign?.playerName,
    campaign?.chosenSpeciesId,
    campaign?.ships,
    campaign?.galacticCycle,
    campaign?.gameTimeSeconds,
    campaign?.cycleElapsedSec,
    campaign?.eventCooldownSec,
  ]);

  // Auto-save throttled & deferred to idle time so JSON serialization never stutters cycle transitions
  const lastSaveAtRef = useRef(0);
  const pendingSaveHandleRef = useRef<{ kind: 'idle' | 'timeout'; id: number } | null>(null);
  useEffect(() => {
    if (!campaign) return;
    const now = Date.now();
    if (now - lastSaveAtRef.current >= 4000 && !pendingSaveHandleRef.current) {
      const flushSave = () => {
        pendingSaveHandleRef.current = null;
        lastSaveAtRef.current = Date.now();
        if (campaignRef.current) {
          saveCampaign(withLiveSimTime(campaignRef.current));
        }
      };
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof win.requestIdleCallback === 'function') {
        const id = win.requestIdleCallback(flushSave, { timeout: 700 });
        pendingSaveHandleRef.current = { kind: 'idle', id };
      } else {
        const id = window.setTimeout(flushSave, 120);
        pendingSaveHandleRef.current = { kind: 'timeout', id };
      }
    }
  }, [campaign, withLiveSimTime]);

  useEffect(() => {
    const onUnload = () => {
      if (pendingSaveHandleRef.current) {
        const win = window as Window & { cancelIdleCallback?: (id: number) => void };
        if (pendingSaveHandleRef.current.kind === 'idle' && typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(pendingSaveHandleRef.current.id);
        } else {
          window.clearTimeout(pendingSaveHandleRef.current.id);
        }
        pendingSaveHandleRef.current = null;
      }
      if (campaignRef.current) saveCampaign(withLiveSimTime(campaignRef.current));
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [withLiveSimTime]);

  useEffect(() => {
    if (campaign && !campaign.openingCompleted && !vnNodes) {
      const nodes = buildOpeningVisualNovel(
        campaign.chosenSpeciesId,
        campaign.chosenFactionId,
        campaign.playerName
      );
      setVnNodes(nodes);
      const doneSteps = campaign.chosenOriginSummary?.length ?? 0;
      setVnIndex(Math.min(Math.max(0, doneSteps), Math.max(0, nodes.length - 1)));
    }
  }, [campaign, vnNodes]);

  const currentSystemSummary = useMemo(() => {
    if (!campaign) return null;
    const raw = getSystemSummaryById(campaign.currentSystemId);
    return raw ? getEffectiveSystemSummary(raw, campaign) : null;
  }, [
    campaign?.currentSystemId,
    campaign?.systemOwnerOverrides,
    campaign?.galacticWars,
    campaign?.factionAlliances,
    campaign?.activeWars,
    campaign?.vassals,
    campaign?.galacticFederationActive,
  ]);

  const planetOverrides = campaign?.planetOverrides;
  const currentSystem = useMemo(() => {
    if (!currentSystemSummary) return null;
    const full = generateSolarSystem(currentSystemSummary);
    const overrides = planetOverrides ?? {};
    return {
      ...full,
      planets: full.planets.map((pl) => {
        const level = overrides[pl.id]?.level ?? pl.level;
        const base = level === -1 ? destroyedWorldDeposits(pl) : pl.deposits;
        if (level !== -1 && Object.keys(depletedDeposits).length === 0) return pl;
        return {
          ...pl,
          deposits: base.map((dep) => ({
            ...dep,
            remaining: depletedDeposits[dep.id] !== undefined ? depletedDeposits[dep.id] : dep.remaining,
          })),
        };
      }),
    };
  }, [currentSystemSummary, depletedDeposits, planetOverrides]);

  const hasCrewSupplies = (campaign?.supplies ?? 0) > 0;
  const bonuses = useMemo(
    () => (campaign ? computeCrewBonuses(campaign) : null),
    [
      hasCrewSupplies,
      campaign?.crewHealth,
      campaign?.healthPotency,
      campaign?.crew,
      campaign?.originBonuses,
      campaign?.character,
      campaign?.chosenSpeciesId,
      campaign?.chosenFactionId,
      campaign?.specialAbilityIds,
      campaign?.ships,
      campaign?.factionCommand,
    ]
  );

  const activeShip = useMemo(() => {
    if (!campaign) return null;
    return campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  }, [campaign?.ships, campaign?.activeShipUid]);

  const shipStats = useMemo(() => {
    if (!activeShip || !bonuses) return null;
    return computeShipDerivedStats(activeShip, bonuses);
  }, [activeShip, bonuses]);

  const squadronShips = useMemo(() => {
    if (!campaign) return [];
    return computeSquadronBonus(campaign).ships.map(({ ship, techLevel }) => ({
      uid: ship.uid,
      hullId: ship.hullId,
      factionId: ship.factionId,
      color: ship.color,
      weaponId: ship.weaponId,
      techLevel,
      customName: ship.customName,
    }));
  }, [campaign?.ships, campaign?.activeShipUid, campaign?.factionCommand, campaign?.chosenFactionId]);

  const combatMissionTarget = useMemo(() => {
    if (!campaign || !currentSystem) return null;
    return (
      campaign.missions.find(
        (m) =>
          m.status === 'aceita' &&
          (m.type === 'combate' ||
            (m.type === 'guerra' && m.warKind !== 'bombardeio') ||
            (m.type === 'evento_narrativo' && Boolean(m.targetEnemyName))) &&
          m.targetSystemId === currentSystem.id &&
          !m.targetEnemyDefeated
      ) ?? null
    );
  }, [campaign?.missions, currentSystem]);

  const prevInCombatRef = useRef(false);
  useEffect(() => {
    const inCombat = activeEnemies.length > 0;
    if (inCombat && !prevInCombatRef.current) {
      setShowGalacticMap(false);
      setDrawer({ kind: 'combat' });
      triggerContextualTip(
        'first_combat',
        'Dica: Suas armas atiram automaticamente ao alcance; use consumíveis ou Fuga no painel Combate.'
      );
    } else if (!inCombat && prevInCombatRef.current) {
      setFleeState(null);
      setPlanetaryDefenseBuff(null);
      setDrawer((d) => (d.kind === 'combat' ? { kind: 'none' } : d));
    }
    prevInCombatRef.current = inCombat;
  }, [activeEnemies.length, triggerContextualTip]);

  const playerRankInfo = useMemo(
    () => (campaign ? getPlayerFactionRank(campaign) : null),
    [
      campaign?.chosenFactionId,
      campaign?.factionRenown,
      campaign?.factionCommand,
      campaign?.planetOverrides,
      campaign?.missions,
      campaign?.systemOwnerOverrides,
      campaign?.galacticWars,
      campaign?.factionAlliances,
      campaign?.activeWars,
      campaign?.vassals,
      campaign?.galacticFederationActive,
    ]
  );

  const prevRankTrackerRef = useRef<{ campaignKey: string; factionId: string; rank: number } | null>(null);
  useEffect(() => {
    if (!campaign || !playerRankInfo) {
      prevRankTrackerRef.current = null;
      return;
    }
    const campaignKey = `${campaign.playerName}::${campaign.chosenSpeciesId}::${campaign.ships[0]?.uid ?? ''}`;
    const curRank = playerRankInfo.current.rank;
    const prev = prevRankTrackerRef.current;
    if (
      prev &&
      prev.campaignKey === campaignKey &&
      prev.factionId === campaign.chosenFactionId &&
      curRank > prev.rank
    ) {
      soundEngine.playRankUp();
    }
    prevRankTrackerRef.current = {
      campaignKey,
      factionId: campaign.chosenFactionId,
      rank: curRank,
    };
  }, [campaign, playerRankInfo]);

  const triggerCycleTransitionBanner = useCallback((nextCycle: number, announcement: string | null) => {
    if (cycleBannerRafRef.current !== null) {
      cancelAnimationFrame(cycleBannerRafRef.current);
      cycleBannerRafRef.current = null;
    }
    if (cycleBannerHideTimerRef.current !== null) {
      window.clearTimeout(cycleBannerHideTimerRef.current);
      cycleBannerHideTimerRef.current = null;
    }

    const durationMs = 2000;
    const startedAt = performance.now();
    setCycleTransitionBanner({
      cycle: nextCycle,
      progressPct: 0,
      phase: 'loading',
      announcement,
    });

    const step = (now: number) => {
      const elapsed = now - startedAt;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      if (pct < 100) {
        setCycleTransitionBanner((cur) =>
          cur && cur.cycle === nextCycle ? { ...cur, progressPct: pct, phase: 'loading' } : cur
        );
        cycleBannerRafRef.current = requestAnimationFrame(step);
      } else {
        cycleBannerRafRef.current = null;
        setCycleTransitionBanner((cur) =>
          cur && cur.cycle === nextCycle ? { ...cur, progressPct: 100, phase: 'ready' } : cur
        );
        cycleBannerHideTimerRef.current = window.setTimeout(() => {
          setCycleTransitionBanner((cur) => (cur && cur.cycle === nextCycle ? null : cur));
          cycleBannerHideTimerRef.current = null;
        }, 3200);
      }
    };
    cycleBannerRafRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    if (!campaign) {
      prevCycleTrackerRef.current = null;
      return;
    }
    const campaignKey = `${campaign.playerName}::${campaign.chosenSpeciesId}::${campaign.ships[0]?.uid ?? ''}`;
    const prev = prevCycleTrackerRef.current;
    if (
      prev &&
      prev.campaignKey === campaignKey &&
      campaign.galacticCycle > prev.cycle
    ) {
      const announcement = pendingCycleAnnouncementRef.current;
      pendingCycleAnnouncementRef.current = null;
      soundEngine.playRankUp();
      triggerCycleTransitionBanner(campaign.galacticCycle, announcement);
    }
    prevCycleTrackerRef.current = {
      campaignKey,
      cycle: campaign.galacticCycle,
    };
  }, [campaign?.galacticCycle, campaign?.playerName, campaign?.chosenSpeciesId, campaign?.ships, triggerCycleTransitionBanner]);

  const inOwnFactionTerritory = Boolean(
    campaign &&
      currentSystemSummary &&
      currentSystemSummary.controllingFactionId === campaign.chosenFactionId
  );

  const highestLivingPlanet = useMemo(
    () =>
      campaign && currentSystem
        ? getHighestLivingPlanetInSystem(currentSystem, campaign)
        : null,
    [campaign?.planetOverrides, currentSystem]
  );

  const handleTriggerPlanetaryDefense = useCallback(() => {
    if (!campaign || !currentSystem || activeEnemies.length === 0) return;
    if (!inOwnFactionTerritory) {
      notify('Defesa Planetária só pode ser chamada dentro do território da sua facção.');
      return;
    }
    const rank = getPlayerFactionRank(campaign);
    if (rank.current.rank < 2) {
      notify('Requer Patente 2 (Oficial de Campo · 50 Reputação) para chamar Defesa Planetária.');
      return;
    }
    if (!highestLivingPlanet) {
      notify('Nenhum planeta vivo disponível neste sistema para lançar reforços.');
      return;
    }
    if (planetaryDefenseRef.current?.active) {
      notify('A Defesa Planetária já está em combate ao seu lado!');
      return;
    }
    soundEngine.playAlert();
    setPlanetaryDefenseBuff((prev) => ({
      active: true,
      nonce: (prev?.nonce ?? 0) + 1,
      shipCount: rank.current.defenseShipCount,
      factionId: campaign.chosenFactionId,
      planetId: highestLivingPlanet.planet.id,
      bonusPct: rank.current.defenseBonusPct,
      planetName: highestLivingPlanet.planet.name,
      planetLevel: highestLivingPlanet.effectiveLevel,
    }));
    notify(
      `Defesa Planetária acionada! ${rank.current.defenseShipCount} nave(s) decolam de ${highestLivingPlanet.planet.name} (Nv ${highestLivingPlanet.effectiveLevel}) · +${rank.current.defenseBonusPct}% em Ataque, Escudo e Defesa!`
    );
  }, [campaign, currentSystem, activeEnemies.length, inOwnFactionTerritory, highestLivingPlanet, notify]);

  const lowCrewHealthWarning = Boolean(campaign && (campaign.crewHealth ?? 100) < 50);
  const lowSuppliesWarning = Boolean(campaign && campaign.supplies < 100); // < 50% of 200-unit baseline
  const prevLowCrewHealthRef = useRef(false);
  const prevLowSuppliesRef = useRef(false);

  useEffect(() => {
    if (!campaign) {
      prevLowCrewHealthRef.current = false;
      prevLowSuppliesRef.current = false;
      return;
    }
    if (lowCrewHealthWarning && !prevLowCrewHealthRef.current) {
      soundEngine.playAlert();
      notify(`Alerta! Saúde da tripulação caiu para ${Math.round(campaign.crewHealth ?? 100)} (abaixo de 50).`);
    }
    if (lowSuppliesWarning && !prevLowSuppliesRef.current) {
      soundEngine.playAlert();
      const pct = Math.max(0, Math.round((campaign.supplies / 200) * 100));
      notify(`Alerta! Suprimentos em ${pct}% (${Math.round(campaign.supplies)} un.) — abaixo de 50%.`);
    }
    prevLowCrewHealthRef.current = lowCrewHealthWarning;
    prevLowSuppliesRef.current = lowSuppliesWarning;
  }, [campaign, lowCrewHealthWarning, lowSuppliesWarning, notify]);

  const fleePreview = useMemo(() => {
    if (!activeShip || !bonuses) {
      return { chancePct: 35, speedFactor: 0, cloakFactor: 0, racePilotBonus: 0, threatPenalty: 0 };
    }
    return computeFleeSuccessChance(activeShip, bonuses, activeEnemies);
  }, [activeShip, bonuses, activeEnemies]);

  const handleStartFlee = useCallback(() => {
    if (!activeShip || !bonuses || activeEnemies.length === 0 || fleeRef.current?.active) return;
    const preview = computeFleeSuccessChance(activeShip, bonuses, activeEnemies);
    soundEngine.playClick();
    setTravelTargetPlanetId(null);
    setTravelTargetPhenomenonId(null);
    setFleeState({
      active: true,
      elapsedSec: 0,
      durationSec: 5,
      chancePct: preview.chancePct,
    });
    notify('Manobra de fuga iniciada! Desviando entre planetas e asteroides por 5s...');
  }, [activeShip, bonuses, activeEnemies, notify]);

  // Keep refs for real-time interval loop
  const campaignRef = useRef(campaign);
  campaignRef.current = campaign;
  const miningRef = useRef(mining);
  miningRef.current = mining;
  const enemiesRef = useRef(activeEnemies);
  enemiesRef.current = activeEnemies;
  const currentSystemRef = useRef(currentSystem);
  currentSystemRef.current = currentSystem;
  const shipStatsRef = useRef(shipStats);
  shipStatsRef.current = shipStats;
  const bonusesRef = useRef(bonuses);
  bonusesRef.current = bonuses;
  const showGalacticMapRef = useRef(showGalacticMap);
  showGalacticMapRef.current = showGalacticMap;
  const activeNarrativeEventRef = useRef(activeNarrativeEvent);
  activeNarrativeEventRef.current = activeNarrativeEvent;
  const activeMainMissionRef = useRef(activeMainMission);
  activeMainMissionRef.current = activeMainMission;
  const pendingEncounterRef = useRef(pendingEncounter);
  pendingEncounterRef.current = pendingEncounter;
  const vnNodesRef = useRef(vnNodes);
  vnNodesRef.current = vnNodes;
  const inSystemEncounterTimerRef = useRef(12);
  const shipMovingInSpaceRef = useRef(false);
  const pendingSurfaceEventPlanetRef = useRef<{
    planet: PlanetData;
    triggerKey: 'EXPLORANDO_SUPERFICIE' | 'ESCANEANDO_RUINAS';
    chancePct: number;
  } | null>(null);
  const pendingMiningAfterEventRef = useRef<MiningSession | null>(null);
  const pendingMainMissionAfterEventRef = useRef<{ storyKey: string; factionId: string } | null>(null);
  const handleOpenMainMissionRef = useRef<(storyKey: string, factionId: string) => void>(() => {});
  const autoOpenedMainMissionIdsRef = useRef<Set<string>>(new Set());

  const triggerNarrativeEvent = useCallback(
    (
      triggerKey: RandomEventTriggerKey,
      opts?: {
        planet?: PlanetData | null;
        forceChancePct?: number;
        ignoreCooldown?: boolean;
        campaignOverride?: PlayerCampaignState;
        systemOverride?: StarSystemFull;
        resumeMiningSession?: MiningSession | null;
      }
    ): boolean => {
      const cur = opts?.campaignOverride ?? campaignRef.current;
      const sys = opts?.systemOverride ?? currentSystemRef.current;
      if (
        !cur ||
        !sys ||
        activeNarrativeEventRef.current ||
        activeMainMissionRef.current ||
        pendingEncounterRef.current ||
        vnNodesRef.current ||
        warpTransitionRef.current ||
        enemiesRef.current.length > 0
      ) {
        return false;
      }
      const effectiveCooldown = Math.max(
        cur.eventCooldownSec ?? 0,
        liveSimTimeRef.current.eventCooldownSec
      );
      if (!opts?.ignoreCooldown && effectiveCooldown > 0) {
        return false;
      }
      if (opts?.forceChancePct !== undefined && Math.random() * 100 >= opts.forceChancePct) {
        return false;
      }
      const def = pickRandomNarrativeEvent(triggerKey, cur, sys, opts?.planet);
      if (!def) return false;

      const session = buildNarrativeEventSession(def, cur, sys, opts?.planet);
      pendingMiningAfterEventRef.current = opts?.resumeMiningSession ?? null;
      setMining(null);
      setActiveNarrativeEvent(session);
      if (!opts?.ignoreCooldown) {
        liveSimTimeRef.current.eventCooldownSec = 56;
        setCampaign((prev) => (prev ? { ...prev, eventCooldownSec: 56 } : prev));
      }
      soundEngine.playEvent();
      return true;
    },
    []
  );

  const handleSelectNarrativeChoice = useCallback(
    (choice: NarrativeEventChoice) => {
      if (!campaign || !activeNarrativeEvent || !currentSystem) return;
      soundEngine.playClick();
      const res = resolveNarrativeChoice(campaign, activeNarrativeEvent, choice, currentSystem);
      const eventXp =
        activeNarrativeEvent.complexity === 'complexo_missao'
          ? 45
          : activeNarrativeEvent.complexity === 'complexo'
            ? 35
            : 25;
      const xpRes = grantCharacterXp(res.nextCampaign.character, eventXp);
      const nextConsequences = [
        ...res.nextSession.appliedConsequences,
        `+${xpRes.xpAdded} XP para o personagem`,
        ...(xpRes.levelsGained > 0
          ? [`Nível ${xpRes.nextCharacter.level} alcançado! +${xpRes.pointsGained} pontos de atributo`]
          : []),
      ];

      const logCat: LogEntry['category'] =
        activeNarrativeEvent.triggerKey === 'NEGOCIANDO_NO_MERCADO'
          ? 'comercio'
          : activeNarrativeEvent.triggerKey === 'CONVERSANDO_NPC'
            ? 'diplomacia'
            : activeNarrativeEvent.category === 'Tripulação'
              ? 'tripulacao'
              : 'exploracao';

      const summaryNote = nextConsequences.join('; ');
      setCampaign({
        ...res.nextCampaign,
        character: xpRes.nextCharacter,
        logbook: [
          ...res.nextCampaign.logbook,
          makeLog(
            logCat,
            `Evento "${activeNarrativeEvent.title}": ${choice.label} — ${summaryNote}.`,
            res.nextCampaign.gameTimeSeconds
          ),
        ],
      });
      setActiveNarrativeEvent({
        ...res.nextSession,
        appliedConsequences: nextConsequences,
      });
      if (xpRes.levelsGained > 0) {
        soundEngine.playLevelUp();
        triggerContextualTip(
          'first_level_up',
          'Dica: Você subiu de nível! Abra Nave & Tripulação → Personagem para distribuir seus pontos.'
        );
      }
      if (res.jumpedSystem) {
        setTravelTargetPlanetId(null);
        setTravelTargetPhenomenonId(null);
        setApproachedPlanetId(null);
        notify(`Buraco de minhoca atravessado: nave transportada para ${res.jumpedSystem}!`);
      } else if (xpRes.levelsGained > 0) {
        notify(
          `Nível ${xpRes.nextCharacter.level} alcançado! Você ganhou pontos de atributo! Distribua em Nave & Tripulação → Personagem`
        );
      }
    },
    [campaign, activeNarrativeEvent, currentSystem, notify, triggerContextualTip]
  );

  const handleCloseNarrativeEvent = useCallback(() => {
    soundEngine.playClick();
    const closing = activeNarrativeEventRef.current;
    setActiveNarrativeEvent(null);
    const cur = campaignRef.current;
    if (cur) {
      const ship = cur.ships.find((s) => s.uid === cur.activeShipUid) ?? cur.ships[0];
      if (ship && ship.currentHull <= 0) {
        setHullDestroyedModal(true);
        pendingSurfaceEventPlanetRef.current = null;
        pendingMiningAfterEventRef.current = null;
        pendingMainMissionAfterEventRef.current = null;
        return;
      }
    }
    if (pendingMainMissionAfterEventRef.current) {
      const pendingMain = pendingMainMissionAfterEventRef.current;
      pendingMainMissionAfterEventRef.current = null;
      pendingSurfaceEventPlanetRef.current = null;
      window.setTimeout(() => {
        handleOpenMainMissionRef.current(pendingMain.storyKey, pendingMain.factionId);
      }, 180);
      return;
    }
    if (closing?.isExplorationConclusion && pendingSurfaceEventPlanetRef.current) {
      const followUp = pendingSurfaceEventPlanetRef.current;
      pendingSurfaceEventPlanetRef.current = null;
      window.setTimeout(() => {
        triggerNarrativeEvent(followUp.triggerKey, {
          planet: followUp.planet,
          forceChancePct: followUp.chancePct,
        });
      }, 220);
      return;
    }
    if (pendingMiningAfterEventRef.current) {
      const pendingMine = pendingMiningAfterEventRef.current;
      pendingMiningAfterEventRef.current = null;
      const sys = currentSystemRef.current;
      if (
        cur &&
        sys &&
        cur.orbitingPlanetId === pendingMine.planetId &&
        enemiesRef.current.length === 0
      ) {
        const planet = sys.planets.find((p) => p.id === pendingMine.planetId);
        const dep = planet?.deposits.find((d) => d.id === pendingMine.depositId);
        const remaining = dep ? (depletedDepositsRef.current[dep.id] ?? dep.remaining) : 0;
        const ship = cur.ships.find((s) => s.uid === cur.activeShipUid) ?? cur.ships[0];
        const st = ship ? computeShipDerivedStats(ship, computeCrewBonuses(cur)) : null;
        const freeCargo = ship && st ? Math.max(0, st.cargoCapacity - compartmentUsed(cur, ship)) : 0;
        if (planet && dep && remaining > 0 && freeCargo > 0) {
          triggerLandingPulse(planet.id);
          soundEngine.playMiningPulse();
          setMining({
            ...pendingMine,
            progress: 0,
            warmup: 1.6,
          });
          notify(`Extração iniciada em ${planet.name}.`);
        } else if (freeCargo <= 0) {
          notify('Compartimento de carga cheio após o evento — extração não iniciada.');
        } else if (remaining <= 0) {
          notify('Depósito esgotado — extração não iniciada.');
        }
      }
    }
  }, [notify, triggerLandingPulse, triggerNarrativeEvent]);

  const handleAdvanceNarrativeScene = useCallback(() => {
    if (!activeNarrativeEvent?.pendingNextSceneId) return;
    const nextScene = activeNarrativeEvent.followUpScenes[activeNarrativeEvent.pendingNextSceneId];
    if (!nextScene) {
      handleCloseNarrativeEvent();
      return;
    }
    soundEngine.playClick();
    setActiveNarrativeEvent((prev) =>
      prev
        ? {
            ...prev,
            currentScene: nextScene,
            phase: 'scene',
            lastChoiceLabel: undefined,
            lastConclusionText: undefined,
            appliedConsequences: [],
            pendingNextSceneId: undefined,
            spawnedMissionTitle: undefined,
          }
        : null
    );
  }, [activeNarrativeEvent, handleCloseNarrativeEvent]);

  const handleAcceptMainMission = useCallback(
    (storyKey: string, _factionId: string) => {
      const cur = campaignRef.current;
      if (!cur) return;
      const story = MAIN_MISSION_CAMPAIGNS_BY_KEY[storyKey];
      if (!story) return;
      const status = getMainMissionStatus(cur, story);
      if (!status.nextStep) {
        notify(`Campanha "${story.title}" já foi concluída!`);
        return;
      }
      if (!status.isNextUnlocked) {
        const { facAId, facBId } = resolveCampaignFactionPair(story, status.factionId);
        const stepTitle = interpolateMainMissionText(status.nextStep.title, facAId, facBId);
        notify(
          `Requer ${status.nextStep.requiredRenown} de reputação com ${
            FACTIONS_BY_ID[status.factionId]?.name ?? status.factionId
          } para desbloquear ${stepTitle}.`
        );
        return;
      }
      if (status.activeTask) {
        if (status.activeTask.mainMissionActionDone) {
          handleOpenMainMissionRef.current(storyKey, status.factionId);
        } else {
          const actionLabel =
            MAIN_MISSION_ACTION_LABELS[status.activeTask.mainMissionAction ?? 'escanear_planeta'];
          notify(
            `Missão Principal em andamento: ${actionLabel} em ${
              status.activeTask.targetPlanetName ?? status.activeTask.targetSystemName
            } (${status.activeTask.targetSystemName}).`
          );
        }
        return;
      }

      const assignment = createMainMissionAssignment(cur, story, status.nextStep, status.factionId);
      soundEngine.playScan();
      setCampaign((prev) => {
        if (!prev) return prev;
        if (
          prev.missions.some(
            (m) => m.status === 'aceita' && m.type === 'missao_principal' && m.mainMissionStoryKey === storyKey
          )
        ) {
          return prev;
        }
        return {
          ...prev,
          missions: [...prev.missions, assignment],
          logbook: [
            ...prev.logbook,
            makeLog(
              'diplomacia',
              `Missão Principal ativa (Capítulo ${status.nextStep!.step}): ${MAIN_MISSION_ACTION_LABELS[status.nextStep!.actionType]} em ${assignment.targetPlanetName ?? assignment.targetSystemName} (${assignment.targetSystemName}).`,
              prev.gameTimeSeconds
            ),
          ],
        };
      });
      notify(
        `Missão Principal ativa (Capítulo ${status.nextStep.step}): ${MAIN_MISSION_ACTION_LABELS[status.nextStep.actionType]} em ${assignment.targetPlanetName ?? assignment.targetSystemName} (${assignment.targetSystemName}).`
      );
    },
    [notify]
  );

  const openMainMissionForMission = useCallback(
    (mission: Mission, stateSnapshot?: PlayerCampaignState) => {
      const cur = stateSnapshot ?? campaignRef.current;
      if (!cur || !mission.mainMissionStoryKey) return false;
      const story = MAIN_MISSION_CAMPAIGNS_BY_KEY[mission.mainMissionStoryKey];
      if (!story) return false;
      const status = getMainMissionStatus(cur, story);
      if (!status.nextStep || !status.isNextUnlocked) return false;
      autoOpenedMainMissionIdsRef.current.add(mission.id);
      soundEngine.playScan();
      const resolvedStep = resolveMainMissionStepForFaction(story, status.nextStep, status.factionId);
      setActiveMainMission({
        storyKey: story.storyKey,
        campaignTitle: story.title,
        factionId: status.factionId,
        factionName: FACTIONS_BY_ID[status.factionId]?.name ?? status.factionId,
        accentColor: story.accentColor,
        step: resolvedStep,
        phase: 'scene',
        appliedConsequences: [],
      });
      return true;
    },
    []
  );

  const handleOpenMainMission = useCallback(
    (storyKey: string, _factionId: string) => {
      const cur = campaignRef.current;
      if (!cur) return;
      const story = MAIN_MISSION_CAMPAIGNS_BY_KEY[storyKey];
      if (!story) return;
      const status = getMainMissionStatus(cur, story);
      if (!status.nextStep) {
        notify(`Campanha "${story.title}" já foi concluída!`);
        return;
      }
      if (!status.isNextUnlocked) {
        const { facAId, facBId } = resolveCampaignFactionPair(story, status.factionId);
        const stepTitle = interpolateMainMissionText(status.nextStep.title, facAId, facBId);
        notify(
          `Requer ${status.nextStep.requiredRenown} de reputação com ${
            FACTIONS_BY_ID[status.factionId]?.name ?? status.factionId
          } para desbloquear ${stepTitle}.`
        );
        return;
      }
      if (!status.activeTask) {
        handleAcceptMainMission(storyKey, status.factionId);
        return;
      }
      const taskDone = Boolean(
        status.activeTask.mainMissionActionDone ||
          (status.activeTask.mainMissionAction === 'escanear_planeta' &&
            status.activeTask.targetPlanetId &&
            cur.scannedPlanetIds.includes(status.activeTask.targetPlanetId))
      );
      if (!taskDone) {
        const actionLabel =
          MAIN_MISSION_ACTION_LABELS[status.activeTask.mainMissionAction ?? 'escanear_planeta'];
        notify(
          `Realize a tarefa planetária para concluir: ${actionLabel} em ${
            status.activeTask.targetPlanetName ?? status.activeTask.targetSystemName
          } (${status.activeTask.targetSystemName}).`
        );
        return;
      }
      autoOpenedMainMissionIdsRef.current.add(status.activeTask.id);
      soundEngine.playScan();
      const resolvedStep = resolveMainMissionStepForFaction(story, status.nextStep, status.factionId);
      setActiveMainMission({
        storyKey: story.storyKey,
        campaignTitle: story.title,
        factionId: status.factionId,
        factionName: FACTIONS_BY_ID[status.factionId]?.name ?? status.factionId,
        accentColor: story.accentColor,
        step: resolvedStep,
        phase: 'scene',
        appliedConsequences: [],
      });
    },
    [handleAcceptMainMission, notify]
  );
  handleOpenMainMissionRef.current = handleOpenMainMission;

  const handleReviewMainMission = useCallback(
    (storyKey: string, factionId: string, stepNumber: number) => {
      const cur = campaignRef.current;
      if (!cur) return;
      const story = MAIN_MISSION_CAMPAIGNS_BY_KEY[storyKey];
      if (!story) return;
      const step = story.missions.find((m) => m.step === stepNumber);
      if (!step) return;
      const resolvedFactionId = factionId || story.factionIds[0];
      const resolvedStep = resolveMainMissionStepForFaction(story, step, resolvedFactionId);
      const progress = getMainMissionProgress(cur, storyKey);
      const savedChoiceId = progress.chosenChoiceIds?.[stepNumber];
      const savedTag = progress.chosenTags?.[stepNumber];
      const chosenChoice =
        (savedChoiceId ? resolvedStep.choices.find((c) => c.id === savedChoiceId) : undefined) ??
        (savedTag ? resolvedStep.choices.find((c) => c.tag === savedTag) : undefined) ??
        resolvedStep.choices[0];
      soundEngine.playClick();
      setActiveMainMission({
        storyKey: story.storyKey,
        campaignTitle: story.title,
        factionId: resolvedFactionId,
        factionName: FACTIONS_BY_ID[resolvedFactionId]?.name ?? resolvedFactionId,
        accentColor: story.accentColor,
        step: resolvedStep,
        phase: 'review',
        lastChoiceLabel: chosenChoice?.label,
        lastConclusionText: chosenChoice?.conclusionText,
        appliedConsequences: [],
      });
    },
    []
  );

  // Auto-accept unlocked Main Missions so they are always active for the player
  useEffect(() => {
    if (!campaign || !campaign.openingCompleted) return;
    const hasPendingUnlock = MAIN_MISSION_CAMPAIGNS.some((story) => {
      const st = getMainMissionStatus(campaign, story);
      return st.isNextUnlocked && !st.activeTask;
    });
    if (!hasPendingUnlock) return;

    setCampaign((prev) => {
      if (!prev || !prev.openingCompleted) return prev;
      let changed = false;
      let nextMissions = prev.missions;
      let nextLogbook = prev.logbook;
      for (const story of MAIN_MISSION_CAMPAIGNS) {
        const st = getMainMissionStatus({ ...prev, missions: nextMissions }, story);
        if (st.isNextUnlocked && !st.activeTask && st.nextStep) {
          const assignment = createMainMissionAssignment(prev, story, st.nextStep, st.factionId);
          nextMissions = [...nextMissions, assignment];
          nextLogbook = [
            ...nextLogbook,
            makeLog(
              'diplomacia',
              `Missão Principal ativa (Capítulo ${st.nextStep.step}): ${MAIN_MISSION_ACTION_LABELS[st.nextStep.actionType]} em ${assignment.targetPlanetName ?? assignment.targetSystemName} (${assignment.targetSystemName}).`,
              prev.gameTimeSeconds
            ),
          ];
          changed = true;
        }
      }
      if (!changed) return prev;
      return {
        ...prev,
        missions: nextMissions,
        logbook: nextLogbook,
      };
    });
  }, [campaign]);

  // Auto-mark and open MainMissionModal if target planet action is already complete (e.g. planet scanned manually before/during mission)
  useEffect(() => {
    if (!campaign) return;
    const needsScanSync = campaign.missions.some(
      (m) =>
        m.status === 'aceita' &&
        m.type === 'missao_principal' &&
        m.mainMissionAction === 'escanear_planeta' &&
        !m.mainMissionActionDone &&
        Boolean(m.targetPlanetId && campaign.scannedPlanetIds.includes(m.targetPlanetId))
    );
    if (needsScanSync) {
      setCampaign((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          missions: prev.missions.map((m) =>
            m.status === 'aceita' &&
            m.type === 'missao_principal' &&
            m.mainMissionAction === 'escanear_planeta' &&
            !m.mainMissionActionDone &&
            m.targetPlanetId &&
            prev.scannedPlanetIds.includes(m.targetPlanetId)
              ? { ...m, mainMissionActionDone: true }
              : m
          ),
        };
      });
      return;
    }

    if (
      activeMainMission ||
      activeNarrativeEvent ||
      vnNodes ||
      pendingEncounter ||
      hullDestroyedModal ||
      warpTransition ||
      activeEnemies.length > 0
    ) {
      return;
    }

    const readyToOpen = campaign.missions.find(
      (m) =>
        m.status === 'aceita' &&
        m.type === 'missao_principal' &&
        !autoOpenedMainMissionIdsRef.current.has(m.id) &&
        Boolean(
          m.mainMissionActionDone ||
            (m.mainMissionAction === 'escanear_planeta' &&
              m.targetPlanetId &&
              campaign.scannedPlanetIds.includes(m.targetPlanetId))
        )
    );
    if (readyToOpen) {
      openMainMissionForMission(readyToOpen, campaign);
    }
  }, [
    campaign,
    activeMainMission,
    activeNarrativeEvent,
    vnNodes,
    pendingEncounter,
    hullDestroyedModal,
    warpTransition,
    activeEnemies.length,
    openMainMissionForMission,
  ]);

  const handleSelectMainMissionChoice = useCallback(
    (choice: MainMissionChoice) => {
      if (!campaign || !activeMainMission) return;
      soundEngine.playClick();
      const res = resolveMainMissionChoice(campaign, activeMainMission, choice);
      const summaryNote = res.nextSession.appliedConsequences.join('; ');
      setCampaign({
        ...res.nextCampaign,
        logbook: [
          ...res.nextCampaign.logbook,
          makeLog(
            'diplomacia',
            `Missão Principal "${activeMainMission.step.title}" (${activeMainMission.campaignTitle}): ${choice.label} — ${summaryNote}.`,
            res.nextCampaign.gameTimeSeconds
          ),
        ],
      });
      setActiveMainMission(res.nextSession);
      if (res.nextSession.phase === 'conclusion') {
        soundEngine.playMissionComplete();
      }
      if (res.levelsGained > 0) {
        soundEngine.playLevelUp();
        triggerContextualTip(
          'first_level_up',
          'Dica: Você subiu de nível! Abra Nave & Tripulação → Personagem para distribuir seus pontos.'
        );
        notify(
          `Nível ${res.nextCampaign.character.level} alcançado! Você ganhou pontos de atributo! Distribua em Nave & Tripulação → Personagem`
        );
      }
    },
    [campaign, activeMainMission, notify, triggerContextualTip]
  );

  const handleCloseMainMission = useCallback(() => {
    soundEngine.playClick();
    const closing = activeMainMission;
    setActiveMainMission(null);
    if (closing?.phase === 'review') return;
    const cur = campaignRef.current;
    if (cur && closing) {
      const ship = cur.ships.find((s) => s.uid === cur.activeShipUid) ?? cur.ships[0];
      if (ship && ship.currentHull <= 0) {
        setHullDestroyedModal(true);
        return;
      }
      const story = MAIN_MISSION_CAMPAIGNS_BY_KEY[closing.storyKey];
      if (story) {
        const nextStatus = getMainMissionStatus(cur, story);
        if (nextStatus.isNextUnlocked && nextStatus.nextStep) {
          notify(`Nova Missão Principal ativa: Capítulo ${nextStatus.nextStep.step}!`);
        }
      }
    }
  }, [activeMainMission, notify]);

  const spawnRandomEncounter = useCallback(
    (
      sysSummary: StarSystemSummary,
      fullSys: StarSystemFull,
      curCampaign: PlayerCampaignState,
      pos: { x: number; z: number }
    ) => {
      if (sysSummary.isBlackHole) return;
      const ship = curCampaign.ships.find((s) => s.uid === curCampaign.activeShipUid) ?? curCampaign.ships[0];
      const bon = computeCrewBonuses(curCampaign);
      const shipDerived = computeShipDerivedStats(ship, bon);
      const effectiveSys = getEffectiveSystemSummary(sysSummary, curCampaign);
      const ownerId = effectiveSys.controllingFactionId;
      const plan = planRandomEncounter(curCampaign, effectiveSys.id, ownerId, Math.random, shipDerived.cloakReduction);
      const attackerFacId = plan.factionId;
      const isWarEncounter = plan.kind === 'guerra';
      const forced = plan.kind === 'guerra' || plan.kind === 'inimigos' || plan.kind === 'cacada';

      const techInfo = computeEnemyCombatTechLevel(attackerFacId, effectiveSys, fullSys, curCampaign);
      const enemyCount =
        plan.kind === 'cacada'
          ? plan.huntMission?.type === 'guerra'
            ? Math.max(1, (plan.huntMission.warEnemyCount ?? 1) - (plan.huntMission.warEnemiesDefeated ?? 0))
            : 1
          : (plan.kind === 'guerra' || plan.kind === 'inimigos') &&
              effectiveSys.conflictLevel >= 4 &&
              Math.random() < 0.45
            ? 2
            : 1;
      const namePrefix =
        plan.kind === 'cacada'
          ? (plan.huntMission?.targetEnemyName ?? 'Alvo da Missão')
          : plan.kind === 'guerra'
            ? 'Incursor de Guerra'
            : plan.kind === 'inimigos'
              ? 'Interceptador Hostil'
              : plan.kind === 'diplomatico'
                ? 'Nave Diplomática'
                : 'Cargueiro';
      const enemies = buildEnemyWave(attackerFacId, enemyCount, techInfo.techLevel, pos, namePrefix, {
        isElite: plan.kind === 'cacada' || (plan.kind === 'guerra' && effectiveSys.conflictLevel >= 4),
      }).map((enemy, index) => {
        if (plan.kind !== 'cacada' || !plan.huntMission) return enemy;
        return {
          ...enemy,
          name: index === 0 ? (plan.huntMission.targetEnemyName ?? enemy.name) : enemy.name,
          huntMissionId: plan.huntMission.id,
        };
      });
      const est = estimateEncounterWinChance(ship, bon, enemies);
      const fac = FACTIONS_BY_ID[attackerFacId];

      const allRes = Object.values(RESOURCES_BY_ID);
      const seedMix = effectiveSys.seed + Math.floor(curCampaign.gameTimeSeconds);
      const diplomaticRes = allRes[Math.abs(seedMix) % allRes.length];
      const deliveryPlanet =
        fullSys.planets.find((p) => getPlanetCurrentLevel(p, curCampaign) !== -1) ?? fullSys.planets[0];

      const shouldIncludeMission =
        (plan.kind === 'diplomatico' || (plan.kind === 'comercial' && Math.random() < 0.45)) &&
        Boolean(deliveryPlanet) &&
        Boolean(diplomaticRes);

      const missionOffer: Mission | undefined =
        shouldIncludeMission && deliveryPlanet && diplomaticRes
          ? {
              id: `enc_mis_${Date.now()}`,
              title: `Contrato: ${diplomaticRes.name}`,
              type: 'entrega_comercio',
              issuerFactionId: attackerFacId,
              targetSystemId: effectiveSys.id,
              targetSystemName: effectiveSys.name,
              targetSystemCoord: { x: effectiveSys.x, y: effectiveSys.y, z: effectiveSys.z },
              targetPlanetId: deliveryPlanet.id,
              targetPlanetName: deliveryPlanet.name,
              requiredResourceId: diplomaticRes.id,
              requiredResourceName: diplomaticRes.name,
              requiredQty: 4,
              rewardCredits: 420 + techInfo.techLevel * 140,
              rewardRenown: 14,
              isRivalTerritory: false,
              status: 'disponivel',
              description: `Entregar 4 unidades de ${diplomaticRes.name} em órbita de ${deliveryPlanet.name}.`,
            }
          : undefined;

      const shouldIncludeTrade =
        plan.kind === 'comercial' || (plan.kind === 'diplomatico' && Math.random() < 0.35);

      const encounterTitle =
        plan.kind === 'comercial'
          ? `Comboio Comercial · ${fac?.name ?? 'Independente'}`
          : plan.kind === 'diplomatico'
            ? `Envio Diplomático · ${fac?.name ?? 'Independente'}`
            : plan.kind === 'inimigos'
              ? `Esquadra Hostil · ${fac?.name ?? 'Desconhecida'}`
              : plan.kind === 'guerra'
                ? `Frota de Guerra · ${fac?.name ?? 'Desconhecida'}`
                : `Caçada · ${plan.huntMission?.targetEnemyName ?? fac?.name ?? 'Alvo'}`;

      soundEngine.playAlert();
      shipMovingInSpaceRef.current = false;
      setShowGalacticMap(false);
      setPendingEncounter({
        id: `enc_${Date.now()}`,
        factionId: attackerFacId,
        enemyName: encounterTitle,
        techLevel: techInfo.techLevel,
        techReason: techInfo.reason,
        kind: plan.kind,
        isWarEncounter,
        enemies,
        forcedCombat: forced,
        winChancePct: est.winChancePct,
        tacticalRating: est.tacticalRating,
        tradeOffer: shouldIncludeTrade
          ? buildCommercialTrade(
              curCampaign,
              ship,
              fullSys.planets,
              attackerFacId,
              bon.tradePriceBonus,
              seedMix,
              effectiveSys.conflictLevel
            )
          : undefined,
        missionOffer,
      });
    },
    []
  );

  // Start / Continue handlers (enter fullscreen + landscape lock on mobile synchronously inside click)
  const handleStartNewGame = (
    speciesId: string,
    factionId: string,
    playerName: string,
    playerGender: CharacterGender = 'M'
  ) => {
    enterGameFullscreen(true);
    soundEngine.playClick();
    const fresh = createStarterCampaign(speciesId, factionId, playerName, playerGender);
    setCampaign(fresh);
    setActiveEnemies([]);
    setPendingEncounter(null);
    setHostileCountdown(null);
    clearAllPlanetDefenseTimers();
    bombardWeaponCooldownRef.current = 0;
    setBombardWeaponCooldownSec(0);
    damageItemCooldownRef.current = 0;
    setDamageItemCooldownSec(0);
    setCombatBlastPulse(null);
    setHullDestroyedModal(false);
    setMining(null);
    shipMovingInSpaceRef.current = false;
    setTravelTargetPlanetId(null);
    setTravelTargetPhenomenonId(null);
    setAtPhenomenonId(null);
    setDrawer({ kind: 'none' });
    setShowNarratedTutorialPrompt(false);
    setNarratedTutorialActive(false);
    setContextualTip(null);
    setTutorialSync(undefined);
    setVnNodes(buildOpeningVisualNovel(speciesId, factionId, fresh.playerName));
    setVnIndex(0);
  };

  const handleContinueSave = () => {
    if (!existingSave) return;
    enterGameFullscreen(true);
    soundEngine.playClick();
    setCampaign(existingSave);
    setActiveEnemies([]);
    setPendingEncounter(null);
    setHostileCountdown(null);
    clearAllPlanetDefenseTimers();
    bombardWeaponCooldownRef.current = 0;
    setBombardWeaponCooldownSec(0);
    damageItemCooldownRef.current = 0;
    setDamageItemCooldownSec(0);
    setCombatBlastPulse(null);
    setHullDestroyedModal(false);
    shipMovingInSpaceRef.current = false;
    setTravelTargetPlanetId(null);
    setTravelTargetPhenomenonId(null);
    setAtPhenomenonId(null);
    setShowNarratedTutorialPrompt(false);
    setNarratedTutorialActive(false);
    setContextualTip(null);
    setTutorialSync(undefined);
    if (!existingSave.openingCompleted) {
      const nodes = buildOpeningVisualNovel(
        existingSave.chosenSpeciesId,
        existingSave.chosenFactionId,
        existingSave.playerName
      );
      setVnNodes(nodes);
      const doneSteps = existingSave.chosenOriginSummary?.length ?? 0;
      setVnIndex(Math.min(Math.max(0, doneSteps), Math.max(0, nodes.length - 1)));
    } else {
      setVnNodes(null);
    }
  };

  // Visual Novel choice application
  const handleVnChoice = (choice: VisualNovelChoice) => {
    soundEngine.playClick();
    const eff = choice.effects;
    const currentNode = vnNodes ? vnNodes[vnIndex] : null;
    const isOpeningNode = Boolean(currentNode?.isOpening);
    const isFinalOpeningStep = Boolean(isOpeningNode && !choice.nextNodeId);

    setCampaign((prev) => {
      if (!prev) return prev;
      let next: PlayerCampaignState = {
        ...prev,
        originBonuses: prev.originBonuses ?? { ...DEFAULT_ORIGIN_BONUSES },
        specialAbilityIds: [...(prev.specialAbilityIds ?? [])],
        abilityCooldowns: { ...(prev.abilityCooldowns ?? {}) },
        chosenOriginSummary: [...(prev.chosenOriginSummary ?? [])],
      };

      // 1. Apply fixed area bonus modifiers
      if (eff.bonusModifiers) {
        next.originBonuses = mergeOriginBonuses(next.originBonuses, eff.bonusModifiers);
        if (eff.bonusModifiers.hullFlatBonus) {
          next.ships = next.ships.map((s) =>
            s.uid === next.activeShipUid
              ? { ...s, currentHull: s.currentHull + eff.bonusModifiers!.hullFlatBonus! }
              : s
          );
        }
      }

      // 2. Grant special ability
      if (eff.grantAbilityId && !next.specialAbilityIds.includes(eff.grantAbilityId)) {
        next.specialAbilityIds.push(eff.grantAbilityId);
      }

      // 3. Grant race/faction blueprint
      if (eff.grantBlueprintId && !next.blueprintsOwned.includes(eff.grantBlueprintId)) {
        next.blueprintsOwned = [...next.blueprintsOwned, eff.grantBlueprintId];
      }

      // 4. Grant home species sector licenses
      if (eff.unlockHomeSectorLicenses) {
        const homeSpeciesId = next.chosenSpeciesId;
        const speciesFacIds = new Set(
          FACTIONS.filter((f) => f.speciesId === homeSpeciesId).map((f) => f.id)
        );
        const licenseIds = new Set(next.systemExtractionLicenses);
        for (const sys of KNOWN_GALAXY_SYSTEMS) {
          const effOwner = next.systemOwnerOverrides[sys.id] ?? sys.controllingFactionId;
          if (effOwner && speciesFacIds.has(effOwner)) {
            licenseIds.add(sys.id);
          }
        }
        next.systemExtractionLicenses = Array.from(licenseIds);
      }

      const getEquipmentPrice = (cat: InventoryItemRecord['category'], id: string): number => {
        if (cat === 'weapon') return WEAPONS_BY_ID[id]?.price ?? 0;
        if (cat === 'shield') return SHIELDS_BY_ID[id]?.price ?? 0;
        if (cat === 'jumpDrive') return JUMP_DRIVES_BY_ID[id]?.price ?? 0;
        if (cat === 'extractor') return EXTRACTORS_BY_ID[id]?.price ?? 0;
        if (cat === 'utility') return UTILITY_BY_ID[id]?.price ?? 0;
        return SUIT_GEAR_BY_ID[id]?.price ?? 0;
      };

      // 5. Grant race special hull (upgrade starter shuttle or add to fleet)
      if (eff.giveHullId && HULLS_BY_ID[eff.giveHullId]) {
        const newHull = HULLS_BY_ID[eff.giveHullId];
        const shipFactionId = newHull.factionExclusiveId ?? next.chosenFactionId;
        const shipColor = FACTIONS_BY_ID[shipFactionId]?.color ?? '#38bdf8';
        const curActive = next.ships.find((s) => s.uid === next.activeShipUid) ?? next.ships[0];
        const boostedMaxHull = Math.round(newHull.maxHull + (next.originBonuses.hullFlatBonus ?? 0));
        if (curActive && curActive.hullId === 'balsa_estelar_civil') {
          const maxDefense = newHull.defenseSlots;
          const maxExt = Math.min(2, newHull.extractionSlots);
          const maxUtil = newHull.utilitySlots;
          const overflowDepot: InventoryItemRecord[] = [...curActive.depot];
          const keptShields = curActive.shieldIds.slice(0, maxDefense);
          curActive.shieldIds.slice(maxDefense).forEach((id) =>
            overflowDepot.push({
              uid: `dep_swap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              category: 'shield',
              itemId: id,
              avgCostPaid: getEquipmentPrice('shield', id),
            })
          );
          const keptExtractors = curActive.extractorIds.slice(0, maxExt);
          curActive.extractorIds.slice(maxExt).forEach((id) =>
            overflowDepot.push({
              uid: `dep_swap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              category: 'extractor',
              itemId: id,
              avgCostPaid: getEquipmentPrice('extractor', id),
            })
          );
          const keptUtilities = curActive.utilityIds.slice(0, maxUtil);
          curActive.utilityIds.slice(maxUtil).forEach((id) =>
            overflowDepot.push({
              uid: `dep_swap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              category: 'utility',
              itemId: id,
              avgCostPaid: getEquipmentPrice('utility', id),
            })
          );
          next.ships = next.ships.map((s) =>
            s.uid === curActive.uid
              ? {
                  ...s,
                  hullId: newHull.id,
                  customName: newHull.name,
                  factionId: shipFactionId,
                  color: shipColor,
                  avgCostPaid: newHull.price,
                  currentHull: boostedMaxHull,
                  shieldIds: keptShields,
                  extractorIds: keptExtractors,
                  utilityIds: keptUtilities,
                  depot: overflowDepot,
                }
              : s
          );
        } else {
          const giftedShip: OwnedShip = {
            uid: `ship_origin_${Date.now()}`,
            hullId: newHull.id,
            customName: newHull.name,
            factionId: shipFactionId,
            color: shipColor,
            avgCostPaid: newHull.price,
            currentHull: boostedMaxHull,
            currentShield: 0,
            weaponId: 'laser_civil_mk1',
            shieldIds: [],
            jumpDriveId: 'motor_curto_mk1',
            extractorIds: [],
            utilityIds: [],
            suitGearIds: [],
            depot: [],
          };
          next.ships = [...next.ships, giftedShip];
          next.activeShipUid = giftedShip.uid;
        }
      }

      // 6. Grant & auto-equip exclusive technology equipment
      if (eff.giveEquipment && eff.giveEquipment.length > 0) {
        for (const eq of eff.giveEquipment) {
          const curShip = next.ships.find((s) => s.uid === next.activeShipUid) ?? next.ships[0];
          const eqPrice = getEquipmentPrice(eq.category, eq.itemId);
          const eqRecord: InventoryItemRecord = {
            uid: `orig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            category: eq.category,
            itemId: eq.itemId,
            avgCostPaid: eqPrice,
          };
          if (isCrewEquipableItem(eq.category, eq.itemId)) {
            next.crewEquipment = [
              ...(next.crewEquipment ?? []),
              {
                ...eqRecord,
                uid: `creweq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              },
            ];
          } else if (curShip) {
            const installed = installGearOnShip(curShip, eqRecord);
            if (installed.ok) {
              const updatedShip: OwnedShip = {
                ...installed.ship,
                depot: [...curShip.depot, ...installed.displaced],
              };
              next.ships = next.ships.map((s) => (s.uid === curShip.uid ? updatedShip : s));
            } else {
              const updated = storeInCompartment(curShip, eq.category, eq.itemId, eqPrice);
              next.ships = next.ships.map((s) => (s.uid === curShip.uid ? updated : s));
            }
          }
        }
      }

      const ship = next.ships.find((s) => s.uid === next.activeShipUid) ?? next.ships[0];
      const st = computeShipDerivedStats(ship, computeCrewBonuses(next));

      if (isOpeningNode) {
        next.fuel = st.fuelCapacity;
      } else {
        next.fuel = Math.min(st.fuelCapacity, next.fuel);
      }
      if (eff.creditsDelta) next.credits = Math.max(0, next.credits + eff.creditsDelta);
      if (eff.fuelDelta) next.fuel = Math.min(st.fuelCapacity, Math.max(0, next.fuel + eff.fuelDelta));
      if (eff.suppliesDelta) next.supplies = Math.max(0, next.supplies + eff.suppliesDelta);
      if (eff.priceBiasDelta) next.priceModifierBias += eff.priceBiasDelta;
      if (eff.hullDelta && eff.hullDelta > 0) {
        next.ships = next.ships.map((s) =>
          s.uid === ship.uid
            ? { ...s, currentHull: Math.max(1, Math.min(st.maxHull, s.currentHull + eff.hullDelta!)) }
            : s
        );
      }
      const narrativeCrewHit = (eff.crewHealthDelta ?? 0) + (eff.hullDelta && eff.hullDelta < 0 ? eff.hullDelta : 0);
      if (narrativeCrewHit !== 0) {
        const maxHealth = 100 + Math.max(0, next.healthPotency ?? 0);
        next.crewHealth = Math.max(0, Math.min(maxHealth, (next.crewHealth ?? 100) + narrativeCrewHit));
      }
      if (eff.renownDelta) {
        const targetFac = eff.factionId ?? next.chosenFactionId;
        next.factionRenown = {
          ...next.factionRenown,
          [targetFac]: (next.factionRenown[targetFac] ?? 0) + eff.renownDelta,
        };
      }
      if (eff.giveResourceId && eff.giveResourceQty) {
        const res = addCargoItem(next.cargo, eff.giveResourceId, eff.giveResourceQty, 0, st.cargoCapacity, next);
        next.cargo = res.nextCargo;
      }
      if (eff.giveConsumables) {
        const nextConsumables = { ...next.consumables };
        for (const [cid, qty] of Object.entries(eff.giveConsumables)) {
          nextConsumables[cid] = (nextConsumables[cid] ?? 0) + qty;
        }
        next.consumables = nextConsumables;
      }

      // Clamp currentHull to computed maxHull (in case bonuses changed cap)
      next.ships = next.ships.map((s) =>
        s.uid === ship.uid ? { ...s, currentHull: Math.min(st.maxHull, s.currentHull) } : s
      );

      // Level-2 contact planet evolution or collapse
      if (currentNode?.id.startsWith('contact_')) {
        const pId = currentNode.id.replace('contact_', '');
        const existingOv = next.planetOverrides[pId] ?? {};
        next.planetOverrides = {
          ...next.planetOverrides,
          [pId]: {
            ...existingOv,
            lastContactAt: next.gameTimeSeconds,
            level: eff.planetEvolve ? 3 : eff.planetCollapse ? 1 : existingOv.level,
            evolvedNote: eff.planetEvolve
              ? 'Evoluído para Nível 3 após cooperação pacífica'
              : eff.planetCollapse
              ? 'Colapso ecológico após extração intensiva'
              : existingOv.evolvedNote,
          },
        };
        next.missions = next.missions.map((m) => {
          if (m.status !== 'aceita') return m;
          if (
            m.type === 'contato_nivel2' &&
            (m.targetPlanetId === pId || m.targetSystemId === next.currentSystemId)
          ) {
            return { ...m, contactCompleted: true };
          }
          if (
            m.type === 'missao_principal' &&
            m.mainMissionAction === 'contato_npc' &&
            !m.mainMissionActionDone &&
            m.targetPlanetId === pId
          ) {
            return { ...m, mainMissionActionDone: true };
          }
          return m;
        });
      }

      if (isOpeningNode) {
        next.chosenOriginSummary.push({
          stage: currentNode?.stageTitle ?? 'Origem',
          label: choice.label,
          rewardTag: choice.categoryTag ?? 'Bônus',
        });
        if (isFinalOpeningStep) {
          next.openingCompleted = true;
        }
      }

      next.logbook = [...next.logbook, makeLog('diplomacia', choice.consequenceText, next.gameTimeSeconds)];
      if (isFinalOpeningStep) {
        saveCampaign(next);
      }
      return next;
    });

    if (!isOpeningNode || isFinalOpeningStep) {
      notify(isFinalOpeningStep ? `Preparação completa! ${choice.consequenceText}` : choice.consequenceText);
    }

    if (vnNodes && choice.nextNodeId) {
      const idx = vnNodes.findIndex((n) => n.id === choice.nextNodeId);
      if (idx >= 0) {
        setVnIndex(idx);
        return;
      }
    }
    if (vnNodes && vnIndex + 1 < vnNodes.length && choice.nextNodeId !== undefined) {
      setVnIndex(vnIndex + 1);
      return;
    }
    const contactPlanetId = currentNode?.id.startsWith('contact_') ? currentNode.id.replace('contact_', '') : null;
    const contactMain = contactPlanetId
      ? campaignRef.current?.missions.find(
          (m) =>
            m.status === 'aceita' &&
            m.type === 'missao_principal' &&
            m.mainMissionAction === 'contato_npc' &&
            m.targetPlanetId === contactPlanetId
        )
      : undefined;
    const readyContactMission = contactPlanetId && !contactMain
      ? campaignRef.current?.missions.find(
          (m) =>
            m.status === 'aceita' &&
            m.type === 'contato_nivel2' &&
            (m.targetPlanetId === contactPlanetId || m.targetSystemId === campaignRef.current?.currentSystemId)
        )
      : undefined;
    setVnNodes(null);
    if (isFinalOpeningStep) {
      triggerContextualTip(
        'start_orbit',
        'Dica: Clique em um planeta na lista à esquerda para viajar, escanear e iniciar contratos.'
      );
    } else if (contactMain) {
      openMainMissionForMission(contactMain);
    } else if (readyContactMission) {
      notify('Etapa concluída, clique em Avançar Etapa', buildMissionAction(readyContactMission.id));
    }
  };

  const handleTutorialSync = useCallback((sync: TutorialUiSyncState) => {
    setTutorialSync(sync);
    if (sync.galacticMapOpen !== undefined) {
      setShowGalacticMap(sync.galacticMapOpen);
    }
    if (sync.planetId) {
      setFocusedPlanetId(sync.planetId);
    }
    if (sync.drawerKind !== undefined) {
      if (sync.drawerKind === 'planet' && sync.planetId) {
        setDrawer({ kind: 'planet', planetId: sync.planetId });
      } else if (sync.drawerKind === 'ship') {
        setDrawer({ kind: 'ship' });
      } else if (sync.drawerKind === 'war') {
        setDrawer({ kind: 'war' });
      } else if (sync.drawerKind === 'codex') {
        setDrawer({ kind: 'codex' });
      } else {
        setDrawer({ kind: 'none' });
      }
    }
  }, []);

  const handleStartNarratedTutorial = useCallback(() => {
    soundEngine.playClick();
    setPlanetsHudOpen(true);
    setDrawer({ kind: 'none' });
    setShowGalacticMap(false);
    setShowTutorial(false);
    setShowNarratedTutorialPrompt(false);
    setTutorialSync(undefined);
    setNarratedTutorialActive(true);
  }, []);

  const handleFinishNarratedTutorial = useCallback(
    (completed: boolean) => {
      setNarratedTutorialActive(false);
      setShowGalacticMap(false);
      setDrawer({ kind: 'none' });
      setTutorialSync(undefined);
      notify(
        completed
          ? 'Tutorial concluído! Boa jornada em Horizonte Estelar.'
          : 'Tutorial encerrado. Você pode assisti-lo novamente em Codex → Tutorial.'
      );
    },
    [notify]
  );

  // Real-Time Simulation Loop (Supplies, Shield/Hull Regen, Mining, Hostile Orbit Countdown, Flee)
  useEffect(() => {
    const id = window.setInterval(() => {
      const c = campaignRef.current;
      const sys = currentSystemRef.current;
      const st = shipStatsRef.current;
      const bon = bonusesRef.current;
      if (
        !c ||
        !sys ||
        !st ||
        !bon ||
        hullDestroyedModal ||
        vnNodes ||
        narratedTutorialActive ||
        pendingEncounter ||
        activeNarrativeEventRef.current ||
        activeEventPanelOpenRef.current ||
        warpTransitionRef.current
      ) {
        return;
      }

      const dt = 0.25 * timeScale;
      const inOrbit = Boolean(c.orbitingPlanetId);
      const inCombat = enemiesRef.current.length > 0;

      // 0. 5-second Evasive Flee Countdown (real wall-clock 5s)
      const activeFlee = fleeRef.current;
      if (inCombat && activeFlee?.active) {
        const nextElapsed = activeFlee.elapsedSec + 0.25;
        if (nextElapsed >= activeFlee.durationSec) {
          const escaped = Math.random() * 100 < activeFlee.chancePct;
          setFleeState(null);
          if (escaped) {
            setActiveEnemies([]);
            setCombatBlastPulse(null);
            setHostileCountdown(null);
            soundEngine.playWarp();
            notify('Fuga bem-sucedida! Você escapou dos perseguidores entre planetas e asteroides.');
            setCampaign((prev) =>
              prev
                ? {
                    ...prev,
                    logbook: [
                      ...prev.logbook,
                      makeLog(
                        'combate',
                        `Manobra evasiva bem-sucedida em ${sys.name}: inimigos despistados (${activeFlee.chancePct}%).`,
                        prev.gameTimeSeconds
                      ),
                    ],
                  }
                : prev
            );
          } else {
            soundEngine.playAlert();
            notify('Fuga falhou! Os inimigos cortaram a rota — o combate continua!');
          }
        } else {
          setFleeState({ ...activeFlee, elapsedSec: nextElapsed });
        }
      } else if (!inCombat && activeFlee) {
        setFleeState(null);
      }

      // 1. Mining progress tick (Orbital Atmospheric Extraction)
      const mine = miningRef.current;
      let minedUnits = 0;
      let minedResourceId = '';
      let minedDepositId = '';
      let stopMineReason: string | null = null;
      let atmosphericRiskDamage = 0;
      let atmosphericRiskRenownPenalty = 0;
      let atmosphericRiskFactionId: string | null = null;
      let atmosphericRevealPlanetId: string | null = null;
      let surfaceCrewDamage = 0;

      if (mine) {
        if (!inOrbit || c.orbitingPlanetId !== mine.planetId) {
          stopMineReason = 'Extração interrompida ao deixar a órbita.';
        } else if (inCombat) {
          stopMineReason = 'Extração interrompida durante combate!';
        } else {
          const planet = sys.planets.find((p) => p.id === mine.planetId);
          if ((mine.warmup ?? 0) > 0) {
            setMining({ ...mine, warmup: Math.max(0, (mine.warmup ?? 0) - dt) });
          } else {
          const dep = planet?.deposits.find((d) => d.id === mine.depositId);
          const holdUsed = compartmentUsed(c, c.ships.find((s) => s.uid === c.activeShipUid) ?? c.ships[0]);
          if (!dep || dep.remaining <= 0) {
            stopMineReason = 'Reserva esgotada. A nave volta à órbita.';
          } else if (holdUsed >= st.cargoCapacity) {
            stopMineReason = 'O compartimento de carga está cheio. A extração para e a nave volta à órbita.';
          } else {
            const newProgress = mine.progress + mine.ratePerSec * dt;
            const whole = Math.floor(newProgress);
            if (whole >= 1) {
              const canTake = Math.min(whole, dep.remaining, st.cargoCapacity - holdUsed);
              minedUnits = canTake;
              minedResourceId = mine.resourceId;
              minedDepositId = mine.depositId;
              soundEngine.playMiningPulse();
              const depositLeft = (dep.remaining ?? 0) - canTake;
              const cargoAfter = holdUsed + canTake;
              if (depositLeft <= 0) {
                stopMineReason = 'Reserva esgotada. A nave volta à órbita.';
              } else if (cargoAfter >= st.cargoCapacity) {
                stopMineReason = 'O compartimento de carga está cheio. A extração para e a nave volta à órbita.';
              } else {
                setMining({ ...mine, progress: newProgress - whole, warmup: 0 });
              }

              if (planet) {
                const orbLevel = getPlanetCurrentLevel(planet, c);
                if (orbLevel === 2 && !mine.surface) {
                  if (Math.random() < 0.12) {
                    atmosphericRevealPlanetId = planet.id;
                    stopMineReason = `Extração atmosférica avistada! Civilização de ${planet.name} evoluiu para Nível 3 (baixa tecnologia).`;
                  }
                } else if (orbLevel >= 3 && !mine.surface) {
                  const lic = getSystemExtractionLicenseStatus(sys, orbLevel, c);
                  const orbFacId = getPlanetControllingFaction(planet, c) ?? sys.controllingFactionId;
                  const isHostileOrb = Boolean(
                    orbFacId && ((c.factionRenown[orbFacId] ?? 0) <= -30 || isAtWarWithPlayer(c, orbFacId))
                  );
                  if ((!lic.licensed || isHostileOrb) && Math.random() < 0.18) {
                    const cond = evaluatePlanetConditionRisk(
                      planetForRisk(planet, c),
                      getCrewSuitIds(c),
                      bon.explorerBonus,
                      bon.hazardResistBonus,
                      {
                        unlicensedLocalGarrison: Boolean(orbFacId && !lic.licensed && !isHostileOrb),
                        hostileMilitaryGarrison: isHostileOrb,
                        playerLifeFormId: SPECIES_BY_ID[c.chosenSpeciesId]?.lifeFormId,
                      }
                    );
                    atmosphericRiskDamage =
                      cond.damageMult <= 0
                        ? 0
                        : Math.max(1, Math.round((8 + orbLevel * 2) * Math.max(0.25, cond.damageMult)));
                    atmosphericRiskRenownPenalty = !lic.licensed ? -3 : 0;
                    atmosphericRiskFactionId = orbFacId;
                  }
                } else if (mine.surface && orbLevel >= 2 && Math.random() < 0.08) {
                  const lic = getSystemExtractionLicenseStatus(sys, orbLevel, c);
                  const orbFacId = getPlanetControllingFaction(planet, c) ?? sys.controllingFactionId;
                  const isHostileOrb = Boolean(
                    orbLevel >= 3 && orbFacId && ((c.factionRenown[orbFacId] ?? 0) <= -30 || isAtWarWithPlayer(c, orbFacId))
                  );
                  const cond = evaluatePlanetConditionRisk(
                    planetForRisk(planet, c),
                    getCrewSuitIds(c),
                    bon.explorerBonus,
                    bon.hazardResistBonus,
                    {
                      unlicensedLocalGarrison: orbLevel >= 3 && Boolean(orbFacId && !lic.licensed && !isHostileOrb),
                      hostileMilitaryGarrison: isHostileOrb,
                      playerLifeFormId: SPECIES_BY_ID[c.chosenSpeciesId]?.lifeFormId,
                    }
                  );
                  const envTick =
                    cond.damageMult <= 0
                      ? 0
                      : Math.max(1, Math.round((6 + orbLevel) * cond.damageMult));
                  surfaceCrewDamage = envTick + (orbLevel === 2 ? 4 : 0);
                  if (orbLevel === 2) atmosphericRevealPlanetId = planet.id;
                }
              }
            } else {
              setMining({ ...mine, progress: newProgress, warmup: 0 });
            }
          }
          }
        }
        if (stopMineReason) {
          setMining(null);
          notify(stopMineReason);
        }
      }

      // 2. Hostile Orbit Detection & Per-Planet 60s Defense Re-Scan Cooldown + 60s Bombard / 10s Damage Item Cooldowns
      if (bombardWeaponCooldownRef.current > 0) {
        const nextBombardCd = Math.max(0, bombardWeaponCooldownRef.current - 0.25);
        bombardWeaponCooldownRef.current = nextBombardCd;
        setBombardWeaponCooldownSec(nextBombardCd);
      }
      if (damageItemCooldownRef.current > 0) {
        const nextDmgItemCd = Math.max(0, damageItemCooldownRef.current - 0.25);
        damageItemCooldownRef.current = nextDmgItemCd;
        setDamageItemCooldownSec(nextDmgItemCd);
      }

      const prevDefenseCooldowns = planetDefenseCooldownsRef.current;
      let defenseCooldownsChanged = false;
      const nextDefenseCooldowns: Record<string, number> = {};
      const expiredDefensePlanetIds = new Set<string>();
      for (const [plId, sec] of Object.entries(prevDefenseCooldowns)) {
        if (sec > 0) {
          defenseCooldownsChanged = true;
          const rem = Math.max(0, sec - 0.25);
          if (rem > 0) {
            nextDefenseCooldowns[plId] = rem;
          } else {
            expiredDefensePlanetIds.add(plId);
          }
        }
      }

      let newlyStartedDefensePlanetId: string | null = null;
      if (inOrbit && c.orbitingPlanetId) {
        const orbPlanet = sys.planets.find((p) => p.id === c.orbitingPlanetId);
        const orbLevel = orbPlanet ? getPlanetCurrentLevel(orbPlanet, c) : 0;
        const orbFacId = orbPlanet ? getPlanetControllingFaction(orbPlanet, c) : null;
        const isAtWar = Boolean(orbFacId && isAtWarWithPlayer(c, orbFacId));
        const isHostile =
          orbLevel >= 3 &&
          orbFacId &&
          ((c.factionRenown[orbFacId] ?? 0) <= -30 || isAtWar);

        if (isHostile && orbFacId && orbPlanet) {
          if (expiredDefensePlanetIds.has(orbPlanet.id)) {
            // 60s window finished while player is still in enemy orbit -> new detection attempt based on tech diff + cloak
            const curShip = c.ships.find((s) => s.uid === c.activeShipUid) ?? c.ships[0];
            const shipTech = curShip ? computeShipTechLevel(curShip) : 1;
            const planetTech = getEffectivePlanetTechLevel(orbPlanet, sys, c);
            const detectionPct = computeEnemyOrbitDetectionChancePct(planetTech, shipTech, st.cloakReduction);
            if (Math.random() * 100 < detectionPct) {
              const count = orbLevel >= 4 ? 3 : 2;
              const defenseTech = computeEnemyCombatTechLevel(orbFacId, sys, sys, c).techLevel;
              const wave = buildEnemyWave(orbFacId, count, defenseTech, c.playerPos, 'Reforço Orbital');
              setActiveEnemies((prev) => [...prev, ...wave]);
              newlyStartedDefensePlanetId = orbPlanet.id;
              soundEngine.playAlert();
              notify(
                `Nova varredura de ${orbPlanet.name} detectou sua nave (${detectionPct}% de risco)! ${count} naves de nível ${defenseTech} enviadas.`
              );
            } else {
              notify(
                `Varredura de ${orbPlanet.name} após 60s não localizou sua nave (${detectionPct}% de risco).`
              );
            }
          }
        }
      }
      if (hostileCountdown !== null) {
        setHostileCountdown(null);
      }

      if (newlyStartedDefensePlanetId) {
        nextDefenseCooldowns[newlyStartedDefensePlanetId] = 60;
        defenseCooldownsChanged = true;
      }
      if (defenseCooldownsChanged) {
        planetDefenseCooldownsRef.current = nextDefenseCooldowns;
        setPlanetDefenseCooldowns(nextDefenseCooldowns);
      }

      // 3. In-system Random Encounter or Galactic Narrative Event Check (only while ship is moving in space)
      if (
        !inOrbit &&
        !inCombat &&
        shipMovingInSpaceRef.current &&
        !showGalacticMapRef.current &&
        !sys.isBlackHole
      ) {
        const conflictSpeed = 1 + (sys.conflictLevel - 1) * 0.22;
        inSystemEncounterTimerRef.current -= dt * conflictSpeed;
        if (inSystemEncounterTimerRef.current <= 0) {
          inSystemEncounterTimerRef.current = 12 + Math.random() * 10;
          if (Math.random() < 0.2 && triggerNarrativeEvent('VIAGEM_ESPACIAL', { ignoreCooldown: true })) {
            // Triggered galactic narrative event
          } else {
            spawnRandomEncounter(sys, sys, c, c.playerPos);
          }
        }
      }

      // 4. Apply state deltas (Time, Galactic Cycle, Supplies outside orbit, Regen, Mining Cargo)
      const minedMainMission =
        minedUnits > 0 && mine
          ? c.missions.find(
              (m) =>
                m.status === 'aceita' &&
                m.type === 'missao_principal' &&
                m.mainMissionAction === 'extrair' &&
                !m.mainMissionActionDone &&
                m.targetPlanetId === mine.planetId
            )
          : undefined;
      if (minedUnits > 0) {
        setDepletedDeposits((prev) => {
          const planet = sys.planets.find((p) => p.id === mine!.planetId);
          const dep = planet?.deposits.find((d) => d.id === minedDepositId);
          const cur = prev[minedDepositId] ?? dep?.remaining ?? 0;
          return { ...prev, [minedDepositId]: Math.max(0, cur - minedUnits) };
        });
        if (minedMainMission) {
          setMining(null);
          openMainMissionForMission(minedMainMission, c);
        }
      }

      if (atmosphericRiskDamage > 0) {
        soundEngine.playAlert();
        notify(`Extração sem licença interceptada! -${atmosphericRiskDamage} dano (${atmosphericRiskRenownPenalty} reputação).`);
      }
      if (surfaceCrewDamage > 0) {
        soundEngine.playAlert();
        notify(`Contato com o solo: a tripulação perde ${surfaceCrewDamage} de saúde.`);
      }

      const liveClock = liveSimTimeRef.current;
      const prevLiveGt = liveClock.gameTimeSeconds || c.gameTimeSeconds;
      const nextLiveGt = prevLiveGt + dt;
      const nextLiveCycleSec = liveClock.cycleElapsedSec + dt;
      const nextLiveEventCd = Math.max(0, liveClock.eventCooldownSec - dt);
      liveClock.gameTimeSeconds = nextLiveGt;
      liveClock.cycleElapsedSec = nextLiveCycleSec;
      liveClock.eventCooldownSec = nextLiveEventCd;

      // Update cycle HUD countdown independently (emits to React subscribers at most 1x/sec)
      setLiveCycleClock(c.galacticCycle, nextLiveCycleSec);

      // Compute incremental supply & crew-health deltas in memory; only flush to campaign React state when meaningful thresholds cross
      const supplyRate = inOrbit ? 0 : computeCrewSupplyDrainPerSec(c.crew, bon.supplyCostMult);
      if (supplyRate > 0) {
        liveClock.pendingSupplyDrain += supplyRate * dt;
      }
      const suppliesHitZero = c.supplies > 0 && c.supplies - liveClock.pendingSupplyDrain <= 0;
      const flushSupplies = liveClock.pendingSupplyDrain >= 1 || suppliesHitZero;

      const maxCrewHealth = 100 + Math.max(0, c.healthPotency ?? 0);
      const curCrewHealth = c.crewHealth ?? 100;
      const master = c.crew.find((member) => member.status === 'ativo' && member.role === 'mestre_tripulacao');
      const masterRaw = master
        ? master.skill * (c.supplies > 0 ? 1 : 0.5) * computeCrewHarmony(c).efficiencyMult
        : 0;
      let abilityRegen = 0;
      for (const abilityId of c.specialAbilityIds ?? []) {
        abilityRegen += SPECIAL_ABILITIES_BY_ID[abilityId]?.healthRegenPerSec ?? 0;
      }
      const buffCrewHealthRate = c.eventCrewBuffLabel
        ? /Fadiga/i.test(c.eventCrewBuffLabel)
          ? -0.1
          : 0.25
        : 0;
      const crewRate = masterRaw * 0.004 + abilityRegen + buffCrewHealthRate;
      if (
        surfaceCrewDamage > 0 ||
        (crewRate > 0 && curCrewHealth < maxCrewHealth) ||
        (crewRate < 0 && curCrewHealth > 0)
      ) {
        liveClock.pendingCrewHealthDelta += crewRate * dt - surfaceCrewDamage;
      } else {
        liveClock.pendingCrewHealthDelta = 0;
      }
      const projectedCrewHealth = Math.max(
        0,
        Math.min(maxCrewHealth, curCrewHealth + liveClock.pendingCrewHealthDelta)
      );
      const flushCrewHealth =
        surfaceCrewDamage > 0 ||
        Math.abs(liveClock.pendingCrewHealthDelta) >= 0.5 ||
        (curCrewHealth < maxCrewHealth && projectedCrewHealth >= maxCrewHealth) ||
        (curCrewHealth > 0 && projectedCrewHealth <= 0);

      const activeShipForCheck = c.ships.find((s) => s.uid === c.activeShipUid) ?? c.ships[0];
      const connectedExtractorsCount = activeShipForCheck?.extractorIds?.length ?? 0;
      const miningFuelBurn = mine && (mine.warmup ?? 0) <= 0 ? (0.015 + connectedExtractorsCount * 0.04) * dt : 0;
      const defBonusMult =
        inCombat && planetaryDefenseRef.current?.active
          ? 1 + (planetaryDefenseRef.current.bonusPct ?? 0) / 100
          : 1;
      const effectiveMaxShield = Math.round(st.maxShield * defBonusMult);
      const needsShieldRegen =
        Boolean(activeShipForCheck && activeShipForCheck.currentShield < effectiveMaxShield) &&
        st.shieldRegen > 0;
      const needsHullRegen =
        Boolean(!inCombat && activeShipForCheck && activeShipForCheck.currentHull < st.maxHull) &&
        bon.hullRegenPerSec > 0;

      const cosmicSeedGain =
        c.eventCosmicSeedActive && Math.floor(nextLiveGt / 10) > Math.floor(prevLiveGt / 10) ? 1 : 0;
      const clearTempBuff = Boolean(c.eventCrewBuffUntilSec && nextLiveGt >= c.eventCrewBuffUntilSec);
      const hasActiveAbilityCooldown =
        inCombat &&
        Math.floor(nextLiveGt) > Math.floor(c.gameTimeSeconds) &&
        Object.values(c.abilityCooldowns ?? {}).some((readyAt) => readyAt > prevLiveGt);
      const cycleDue = nextLiveCycleSec >= GALACTIC_CYCLE_DURATION_SEC;

      const needsCampaignStateFlush =
        cycleDue ||
        flushSupplies ||
        flushCrewHealth ||
        miningFuelBurn > 0 ||
        minedUnits > 0 ||
        needsShieldRegen ||
        needsHullRegen ||
        atmosphericRiskDamage > 0 ||
        Boolean(atmosphericRevealPlanetId) ||
        (atmosphericRiskRenownPenalty !== 0 && Boolean(atmosphericRiskFactionId)) ||
        cosmicSeedGain > 0 ||
        clearTempBuff ||
        hasActiveAbilityCooldown;

      if (!needsCampaignStateFlush) {
        return;
      }

      setCampaign((prev) => {
        if (!prev) return prev;
        const ship = prev.ships.find((s) => s.uid === prev.activeShipUid) ?? prev.ships[0];
        const shipDerived = computeShipDerivedStats(ship, computeCrewBonuses(prev));

        const drainToApply = liveSimTimeRef.current.pendingSupplyDrain;
        liveSimTimeRef.current.pendingSupplyDrain = 0;
        const nextSupplies = Math.max(0, prev.supplies - drainToApply);

        const nextFuel = Math.max(0, prev.fuel - miningFuelBurn);
        if (miningFuelBurn > 0 && nextFuel <= 0) {
          setMining(null);
          notify('Combustível esgotado devido aos extratores conectados! A extração foi interrompida.');
        }

        const prevMaxCrewHealth = 100 + Math.max(0, prev.healthPotency ?? 0);
        const healthDeltaToApply = liveSimTimeRef.current.pendingCrewHealthDelta;
        liveSimTimeRef.current.pendingCrewHealthDelta = 0;
        const nextCrewHealth = Math.max(
          0,
          Math.min(prevMaxCrewHealth, (prev.crewHealth ?? 100) + healthDeltaToApply)
        );

        const prevEffectiveMaxShield = Math.round(shipDerived.maxShield * defBonusMult);
        const shieldGain =
          ship.currentShield < prevEffectiveMaxShield
            ? shipDerived.shieldRegen * defBonusMult * (inCombat ? 0.55 : 1.0) * dt
            : 0;
        const hullGain =
          !inCombat && ship.currentHull < shipDerived.maxHull
            ? bon.hullRegenPerSec * dt
            : 0;

        let nextCargo = prev.cargo;
        if (minedUnits > 0 && minedResourceId) {
          nextCargo = addCargoItem(
            prev.cargo,
            minedResourceId,
            minedUnits,
            0,
            shipDerived.cargoCapacity,
            prev
          ).nextCargo;
        }

        let nextShield = Math.min(prevEffectiveMaxShield, ship.currentShield + shieldGain);
        let nextHull = Math.min(shipDerived.maxHull, ship.currentHull + hullGain);

        if (atmosphericRiskDamage > 0) {
          const absorb = Math.min(nextShield, atmosphericRiskDamage);
          nextShield -= absorb;
          const overflow = atmosphericRiskDamage - absorb;
          nextHull = Math.max(0, nextHull - Math.max(0, overflow - shipDerived.armor * 0.25));
          if (nextHull <= 0) {
            setHullDestroyedModal(true);
            setMining(null);
          }
        }

        const nextShips =
          shieldGain > 0 || hullGain > 0 || atmosphericRiskDamage > 0
            ? prev.ships.map((s) =>
                s.uid === ship.uid
                  ? {
                      ...s,
                      currentShield: nextShield,
                      currentHull: nextHull,
                    }
                  : s
              )
            : prev.ships;

        let nextPlanetOverrides = prev.planetOverrides;
        if (atmosphericRevealPlanetId) {
          nextPlanetOverrides = {
            ...prev.planetOverrides,
            [atmosphericRevealPlanetId]: {
              ...(prev.planetOverrides[atmosphericRevealPlanetId] ?? {}),
              level: 3,
              techLevelOverride: 1,
              evolvedNote: 'Existência revelada durante coleta atmosférica (Nível 3 Baixa Tecnologia)',
            },
          };
        }

        let nextRenown = prev.factionRenown;
        if (atmosphericRiskRenownPenalty !== 0 && atmosphericRiskFactionId) {
          nextRenown = {
            ...prev.factionRenown,
            [atmosphericRiskFactionId]: (prev.factionRenown[atmosphericRiskFactionId] ?? 0) + atmosphericRiskRenownPenalty,
          };
        }

        const nextMissionsTick =
          minedUnits > 0 && mine
            ? prev.missions.map((m) =>
                m.status === 'aceita' &&
                m.type === 'missao_principal' &&
                m.mainMissionAction === 'extrair' &&
                !m.mainMissionActionDone &&
                m.targetPlanetId === mine.planetId
                  ? { ...m, mainMissionActionDone: true }
                  : m
              )
            : prev.missions;

        const baseUpdated: PlayerCampaignState = {
          ...prev,
          gameTimeSeconds: liveSimTimeRef.current.gameTimeSeconds,
          cycleElapsedSec: liveSimTimeRef.current.cycleElapsedSec,
          supplies: nextSupplies + cosmicSeedGain,
          fuel: nextFuel,
          crewHealth: nextCrewHealth,
          cargo: nextCargo,
          ships: nextShips,
          missions: nextMissionsTick,
          planetOverrides: nextPlanetOverrides,
          factionRenown: nextRenown,
          eventCooldownSec: liveSimTimeRef.current.eventCooldownSec,
          ...(clearTempBuff ? { eventCrewBuffLabel: undefined, eventCrewBuffUntilSec: undefined } : {}),
        };

        if (baseUpdated.cycleElapsedSec >= GALACTIC_CYCLE_DURATION_SEC) {
          const cycleRes = advanceGalacticCycleWithCommand(baseUpdated);
          const announcement = cycleRes.announcements.length > 0 ? cycleRes.announcements[0] : null;
          pendingCycleAnnouncementRef.current = announcement;
          liveSimTimeRef.current.cycleElapsedSec = 0;
          liveSimTimeRef.current.pendingSupplyDrain = 0;
          liveSimTimeRef.current.pendingCrewHealthDelta = 0;
          setLiveCycleClock(cycleRes.nextCampaign.galacticCycle, 0, true);
          return cycleRes.nextCampaign;
        }

        return baseUpdated;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [timeScale, hullDestroyedModal, vnNodes, narratedTutorialActive, pendingEncounter, hostileCountdown, notify, spawnRandomEncounter, triggerNarrativeEvent]);

  // Combat Tick Handler from SolarSystemViewport (never drop throttled ticks so all DPS & war hits apply reliably)
  const handleCombatTick = useCallback(
    (
      updatedEnemies: ActiveEnemy[],
      playerDamageTaken: number,
      _reflectedDamage: number,
      enemyKilledIds: string[]
    ) => {
      const accDmg = playerDamageTaken;
      const killedSet = new Set(enemyKilledIds);

      const c = campaignRef.current;
      const sys = currentSystemRef.current;
      if (!c || !sys) return;

      const ship = c.ships.find((s) => s.uid === c.activeShipUid) ?? c.ships[0];
      const st = computeShipDerivedStats(ship, computeCrewBonuses(c));

      // Apply shield reflection back onto closest enemy if player took damage
      let finalEnemies = updatedEnemies;
      if (accDmg > 0 && st.reflectRatio > 0 && finalEnemies.length > 0) {
        const refAmt = accDmg * st.reflectRatio;
        finalEnemies = finalEnemies.map((e, idx) =>
          idx === 0 ? { ...e, hull: e.hull - refAmt } : e
        );
      }

      // Recover exact defeated enemy records (including techLevel & factionId) before updating survivors
      const preEnemies = enemiesRef.current;
      const survivorIds = new Set(finalEnemies.filter((e) => e.hull > 0).map((e) => e.id));
      const defeatedMap = new Map<string, ActiveEnemy>();
      for (const e of preEnemies) {
        if (killedSet.has(e.id) || !survivorIds.has(e.id)) {
          defeatedMap.set(e.id, e);
        }
      }
      for (const e of finalEnemies) {
        if (e.hull <= 0) {
          defeatedMap.set(e.id, e);
        }
      }
      const defeatedEnemies = Array.from(defeatedMap.values());

      // Remove defeated
      const survivors = finalEnemies.filter((e) => e.hull > 0);
      const allDeadCount = Math.max(defeatedEnemies.length, killedSet.size + finalEnemies.filter((e) => e.hull <= 0).length);

      setActiveEnemies(survivors);
      if (survivors.length === 0) {
        setCombatBlastPulse(null);
      }

      // Apply damage to player shield & armor-mitigated hull
      if (accDmg > 0 || allDeadCount > 0) {
        const primaryDmgType: WeaponDamageType = updatedEnemies[0]?.damageType ?? 'laser';
        const shieldMit = st.mitigation[primaryDmgType];
        const defBuff = planetaryDefenseRef.current;
        const defDefenseMult = defBuff?.active ? 1 / (1 + defBuff.bonusPct / 100) : 1;
        const mitigatedDmg = accDmg * (1 - shieldMit) * defDefenseMult;

        let warAnnouncement: string | null = null;
        let levelUpNote: string | null = null;
        let newlyReadyCombatMissionId: string | null = null;
        let leveledUpInCombat = false;

        if (allDeadCount > 0) {
          const missingCount = Math.max(0, allDeadCount - defeatedEnemies.length);
          const previewXp =
            defeatedEnemies.reduce((sum, enemy) => sum + 25 * Math.max(1, Math.round(enemy.techLevel)), 0) +
            missingCount * 25;
          const previewXpRes = grantCharacterXp(c.character, previewXp);
          if (previewXpRes.levelsGained > 0) {
            leveledUpInCombat = true;
            levelUpNote = `Nível ${previewXpRes.nextCharacter.level} alcançado! Você ganhou pontos de atributo! Distribua em Nave & Tripulação → Personagem`;
          }
          const previewMissions = markDefeatedHuntMissions(c.missions, defeatedEnemies, survivors.length === 0, sys.id);
          const previewState: PlayerCampaignState = { ...c, missions: previewMissions };
          const newlyReady = previewMissions.find((nm) => {
            if (nm.status !== 'aceita') return false;
            const prevM = c.missions.find((pm) => pm.id === nm.id);
            const wasReady = prevM ? checkMissionReadyInLocation(prevM, c).ready : false;
            return !wasReady && checkMissionReadyInLocation(nm, previewState).ready;
          });
          if (newlyReady) {
            newlyReadyCombatMissionId = newlyReady.id;
          }
        }

        setCampaign((prev) => {
          if (!prev) return prev;
          const curShip = prev.ships.find((s) => s.uid === prev.activeShipUid) ?? prev.ships[0];
          let sh = curShip.currentShield;
          let hl = curShip.currentHull;

          if (mitigatedDmg > 0) {
            if (sh > 0) {
              const absorbed = Math.min(sh, mitigatedDmg);
              sh -= absorbed;
              const overflow = mitigatedDmg - absorbed;
              const afterArmor = Math.max(0, overflow - st.armor * 0.25);
              hl -= afterArmor;
            } else {
              const afterArmor = Math.max(0.5, mitigatedDmg - st.armor * 0.35);
              hl -= afterArmor;
            }
          }

          let nextCredits = prev.credits;
          let nextCargo = prev.cargo;
          let nextMissions = prev.missions;
          let nextCharacter = prev.character;
          const newLogs = [...prev.logbook];

          if (allDeadCount > 0) {
            const knownLoot = defeatedEnemies.reduce(
              (sum, enemy) => sum + 50 * Math.max(1, Math.round(enemy.techLevel)),
              0
            );
            const missing = Math.max(0, allDeadCount - defeatedEnemies.length);
            const lootCr = knownLoot + missing * 50;
            const rankInfo = getPlayerFactionRank(prev);
            const inOwnSys = sys.controllingFactionId === prev.chosenFactionId;
            const bountyCr =
              inOwnSys && rankInfo.current.killBountyPct > 0
                ? Math.round(lootCr * (rankInfo.current.killBountyPct / 100))
                : 0;
            const enemyXp =
              defeatedEnemies.reduce((sum, enemy) => sum + 25 * Math.max(1, Math.round(enemy.techLevel)), 0) +
              missing * 25;
            const xpRes = grantCharacterXp(prev.character, enemyXp);
            nextCharacter = xpRes.nextCharacter;
            nextCredits += lootCr + bountyCr;
            const lootResId = sys.rareMultiplier > 1.3 ? 'ligas_avancadas' : 'titanio';
            nextCargo = addCargoItem(nextCargo, lootResId, allDeadCount * 2, 0, st.cargoCapacity, prev).nextCargo;
            newLogs.push(
              makeLog(
                'combate',
                `Inimigo abatido em ${sys.name}! Saque: +${lootCr} créditos${
                  bountyCr > 0 ? ` (+${bountyCr} prêmio de patente)` : ''
                }, +${xpRes.xpAdded} XP.`,
                prev.gameTimeSeconds
              )
            );
            nextMissions = markDefeatedHuntMissions(prev.missions, defeatedEnemies, survivors.length === 0, sys.id);
          }

          if (hl <= 0) {
            setHullDestroyedModal(true);
            setActiveEnemies([]);
          }

          let updatedState: PlayerCampaignState = {
            ...prev,
            character: nextCharacter,
            credits: nextCredits,
            cargo: nextCargo,
            missions: nextMissions,
            logbook: newLogs,
            ships: prev.ships.map((s) =>
              s.uid === curShip.uid ? { ...s, currentHull: Math.max(0, hl), currentShield: Math.max(0, sh) } : s
            ),
          };

          if (defeatedEnemies.length > 0) {
            const renown = { ...updatedState.factionRenown };
            for (const killed of defeatedEnemies) {
              if (!killed.factionId) continue;
              renown[killed.factionId] = (renown[killed.factionId] ?? 0) - 24;
              const rivals = FACTIONS_BY_ID[killed.factionId]?.warsWith ?? [];
              for (const rivalId of rivals) {
                renown[rivalId] = (renown[rivalId] ?? 0) + 10;
              }
            }
            updatedState = { ...updatedState, factionRenown: renown };
            const warRes = applyPlayerKillToWars(updatedState, defeatedEnemies);
            updatedState = warRes.nextCampaign;
            if (warRes.announcements.length > 0) {
              warAnnouncement = warRes.announcements[0];
            }

            // Rank 6+ surrender check after combat victory
            const pRank = getPlayerFactionRank(updatedState);
            if (pRank.current.rank >= 6 && !updatedState.pendingSurrender && !updatedState.galacticFederationActive) {
              for (const killed of defeatedEnemies) {
                if (!killed.factionId || killed.factionId === updatedState.chosenFactionId) continue;
                const surr = computeSurrenderProbability(
                  killed.factionId,
                  updatedState.chosenFactionId,
                  updatedState
                );
                if (surr.eligible && Math.random() * 100 < surr.probabilityPct * 0.55) {
                  updatedState = {
                    ...updatedState,
                    pendingSurrender: {
                      loserFactionId: killed.factionId,
                      winnerFactionId: updatedState.chosenFactionId,
                      probabilityPct: surr.probabilityPct,
                      reason: surr.reason,
                    },
                  };
                  warAnnouncement = `${FACTIONS_BY_ID[killed.factionId]?.name ?? killed.factionId} propôs rendição formal!`;
                  break;
                }
              }
            }
          }

          return updatedState;
        });

        if (leveledUpInCombat) {
          soundEngine.playLevelUp();
          triggerContextualTip(
            'first_level_up',
            'Dica: Você subiu de nível! Abra Nave & Tripulação → Personagem para distribuir seus pontos.'
          );
        }
        if (newlyReadyCombatMissionId) {
          notify(
            levelUpNote
              ? `Etapa concluída, clique em Avançar Etapa (${levelUpNote})`
              : 'Etapa concluída, clique em Avançar Etapa',
            buildMissionAction(newlyReadyCombatMissionId)
          );
        } else if (levelUpNote) {
          notify(levelUpNote);
        } else if (warAnnouncement) {
          notify(warAnnouncement);
        } else if (allDeadCount > 0 && survivors.length === 0) {
          notify('Ameaça neutralizada! Destroços saqueados.');
        }
      }
    },
    [notify, buildMissionAction, triggerContextualTip]
  );

  // Hyperspace Jump from Galactic Map (Section 13 & 16.4)
  const handleJumpToSystem = (rawTarget: StarSystemSummary, fuelCost: number) => {
    if (!campaign || !shipStats || !activeShip) return;
    const target = getEffectiveSystemSummary(rawTarget, campaign);
    const targetFac = target.controllingFactionId ? FACTIONS_BY_ID[target.controllingFactionId] : null;
    const shipFacColor = activeShip.factionId ? FACTIONS_BY_ID[activeShip.factionId]?.color : undefined;

    soundEngine.playWarp();
    if (warpTimerRef.current) window.clearTimeout(warpTimerRef.current);

    const activeHull = HULLS_BY_ID[activeShip.hullId];
    setWarpTransition({
      targetName: target.name,
      shipColor: shipFacColor ?? activeShip.color ?? '#38bdf8',
      shipHullId: activeShip.hullId,
      shipRarity: activeHull?.rarity ?? 'comum',
      factionColor: targetFac?.color ?? shipFacColor ?? '#38bdf8',
      factionName: targetFac?.name ?? 'Espaço Selvagem',
    });
    setShowGalacticMap(false);
    setMining(null);
    shipMovingInSpaceRef.current = false;
    setTravelTargetPlanetId(null);
    setTravelTargetPhenomenonId(null);
    setAtPhenomenonId(null);
    setFocusedPlanetId(null);
    setFocusedPhenomenonId(null);
    setApproachedPlanetId(null);
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    setScanningPlanet(null);
    setActiveEnemies([]);
    setPlanetaryDefenseBuff(null);
    setFleeState(null);
    setPendingEncounter(null);
    setHostileCountdown(null);
    clearAllPlanetDefenseTimers();
    setDrawer({ kind: 'none' });
    pendingMiningAfterEventRef.current = null;
    inSystemEncounterTimerRef.current = 8 + Math.random() * 7;

    // Reveal neighboring factions within jump/scanner range
    const nearbySystems = getSystemsInRadius(target, shipStats.hasLongScanner ? 26 : 18).map((s) =>
      getEffectiveSystemSummary(s, campaign)
    );
    const newlyScannedIds = shipStats.hasLongScanner ? nearbySystems.map((s) => s.id) : [target.id];
    const discoveredFactions = new Set<string>(campaign.knownFactionIds);
    nearbySystems.forEach((s) => {
      if (s.controllingFactionId) discoveredFactions.add(s.controllingFactionId);
    });

    const targetFull = generateSolarSystem(target);
    const entryPos = { x: target.starExclusionRadius + 14, z: 10 };
    const shipFactionId = activeShip.factionId ?? campaign.chosenFactionId;
    const ownerId = target.controllingFactionId;
    const shipWars = FACTIONS_BY_ID[shipFactionId]?.warsWith ?? [];
    const hostileEntry = Boolean(ownerId && shipWars.includes(ownerId));
    const entryRenown = hostileEntry && ownerId
      ? { ...campaign.factionRenown, [ownerId]: (campaign.factionRenown[ownerId] ?? 0) - 8 }
      : campaign.factionRenown;

    const updatedCampaign: PlayerCampaignState = {
      ...campaign,
      fuel: Math.max(0, campaign.fuel - fuelCost),
      currentSystemId: target.id,
      visitedSystemIds: campaign.visitedSystemIds.includes(target.id)
        ? campaign.visitedSystemIds
        : [...campaign.visitedSystemIds, target.id],
      scannedSystemIds: Array.from(new Set([...campaign.scannedSystemIds, ...newlyScannedIds])),
      knownFactionIds: Array.from(discoveredFactions),
      playerPos: entryPos,
      orbitingPlanetId: null,
      factionRenown: entryRenown,
      logbook: [
        ...campaign.logbook,
        makeLog('viagem', `Salto interestelar concluído para ${target.name} (${target.region}).`, campaign.gameTimeSeconds),
        ...(hostileEntry && ownerId
          ? [
              makeLog(
                'diplomacia',
                `A nave de ${FACTIONS_BY_ID[shipFactionId]?.name ?? 'sua facção'} entrou em território inimigo. Sua reputação com ${FACTIONS_BY_ID[ownerId]?.name ?? 'a facção local'} caiu.`,
                campaign.gameTimeSeconds
              ),
            ]
          : []),
      ],
    };

    setCampaign(updatedCampaign);

    // Random Encounter or Galactic Narrative Event Roll on Jump (triggered cleanly right as ship exits warp tunnel)
    const hostileRollChance = Math.max(12, target.hostileChancePct * (1 - shipStats.cloakReduction));
    const triggerChance = Math.min(88, 46 + hostileRollChance * 0.55);
    const rollJumpEvent = Math.random() * 100;
    const shouldTriggerEncounter = rollJumpEvent < triggerChance * 0.72 && !target.isBlackHole;
    const shouldTriggerNarrativeEvent =
      !shouldTriggerEncounter && !target.isBlackHole && rollJumpEvent < triggerChance;

    warpTimerRef.current = window.setTimeout(() => {
      setWarpTransition(null);
      if (shouldTriggerEncounter) {
        setShowGalacticMap(false);
        spawnRandomEncounter(target, targetFull, updatedCampaign, entryPos);
      } else if (shouldTriggerNarrativeEvent) {
        const opened = triggerNarrativeEvent('VIAGEM_ESPACIAL', {
          ignoreCooldown: true,
          campaignOverride: updatedCampaign,
          systemOverride: targetFull,
        });
        setShowGalacticMap(!opened);
      } else {
        setShowGalacticMap(true);
      }
    }, 1850);
  };

  // Planet & Phenomenon Interactions
  const handleSelectPlanet = useCallback((planetId: string) => {
    soundEngine.playClick();
    setFocusedPhenomenonId(null);
    setFocusedPlanetId(planetId);
    setPlanetFocusNonce((n) => n + 1);
    setDrawer((d) => (d.kind === 'planet' || d.kind === 'phenomenon' ? { kind: 'none' } : d));
  }, []);

  const handleSelectPhenomenon = useCallback((phenomenonId: string) => {
    soundEngine.playClick();
    setFocusedPlanetId(null);
    setFocusedPhenomenonId(phenomenonId);
    setPhenomenonFocusNonce((n) => n + 1);
    setDrawer((d) => (d.kind === 'planet' || d.kind === 'phenomenon' ? { kind: 'none' } : d));
  }, []);

  const handleOpenPhenomenonPanel = useCallback((phenomenonId: string) => {
    soundEngine.playClick();
    setFocusedPlanetId(null);
    setFocusedPhenomenonId(phenomenonId);
    setDrawer({ kind: 'phenomenon', phenomenonId });
  }, []);

  const handleTravelToPlanet = useCallback((planetId: string) => {
    soundEngine.playClick();
    const cur = campaignRef.current;
    const sys = currentSystemRef.current;
    const departedPlanet =
      cur?.orbitingPlanetId && sys
        ? sys.planets.find((p) => p.id === cur.orbitingPlanetId) ?? null
        : null;
    setMining(null);
    setTravelTargetPhenomenonId(null);
    setAtPhenomenonId(null);
    setApproachedPlanetId(null);
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    setScanningPlanet(null);
    setFocusedPhenomenonId(null);
    setFocusedPlanetId(planetId);
    setTravelTargetPlanetId(planetId);
    setPlanetTravelNonce((n) => n + 1);
    setDrawer((d) => (d.kind === 'planet' || d.kind === 'phenomenon' ? { kind: 'none' } : d));
    setCampaign((prev) => (prev ? { ...prev, orbitingPlanetId: null } : prev));
    if (departedPlanet) {
      window.setTimeout(() => {
        triggerNarrativeEvent('DECOLANDO', { planet: departedPlanet, forceChancePct: 17.5 });
      }, 220);
    }
  }, [triggerNarrativeEvent]);

  const handleManualMapMove = useCallback(() => {
    setTravelTargetPlanetId(null);
    setTravelTargetPhenomenonId(null);
    setAtPhenomenonId(null);
    setApproachedPlanetId(null);
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    setScanningPlanet(null);
  }, []);

  const handleArrivedAtPlanetApproach = useCallback((planetId: string) => {
    shipMovingInSpaceRef.current = false;
    setTravelTargetPlanetId(null);
    setTravelTargetPhenomenonId(null);
    setAtPhenomenonId(null);
    setApproachedPlanetId(planetId);
    setFocusedPhenomenonId(null);
    setFocusedPlanetId(planetId);
  }, []);

  const handleLeavePlanetApproach = useCallback(() => {
    setApproachedPlanetId(null);
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    setScanningPlanet(null);
  }, []);

  const handleArrivedAtPlanetOrbit = useCallback(
    (planetId: string) => {
      shipMovingInSpaceRef.current = false;
      setTravelTargetPlanetId(null);
      setTravelTargetPhenomenonId(null);
      setAtPhenomenonId(null);

      const cur = campaignRef.current;
      const sys = currentSystemRef.current;
      let arrivedPlanet: PlanetData | null = null;
      let arrivedLevel = 0;

      if (cur && sys) {
        const orbPlanet = sys.planets.find((p) => p.id === planetId) ?? null;
        arrivedPlanet = orbPlanet;
        if (orbPlanet) {
          arrivedLevel = getPlanetCurrentLevel(orbPlanet, cur);
          const orbFacId = getPlanetControllingFaction(orbPlanet, cur) ?? sys.controllingFactionId;
          const isAtWar = Boolean(orbFacId && isAtWarWithPlayer(cur, orbFacId));
          const isEnemyPlanet = Boolean(
            arrivedLevel >= 3 &&
              orbFacId &&
              (isAtWar || (cur.factionRenown[orbFacId] ?? 0) <= -30)
          );

          if (isEnemyPlanet && orbFacId) {
            const activeDefenseCd = planetDefenseCooldownsRef.current[planetId] ?? 0;
            if (activeDefenseCd <= 0) {
              const shipObj = cur.ships.find((s) => s.uid === cur.activeShipUid) ?? cur.ships[0];
              const bonNow = computeCrewBonuses(cur);
              const shipDerivedNow = shipObj ? computeShipDerivedStats(shipObj, bonNow) : null;
              const shipTech = shipObj ? computeShipTechLevel(shipObj) : 1;
              const planetTech = getEffectivePlanetTechLevel(orbPlanet, sys, cur);
              const detectionPct = computeEnemyOrbitDetectionChancePct(
                planetTech,
                shipTech,
                shipDerivedNow?.cloakReduction ?? 0
              );

              if (Math.random() * 100 < detectionPct) {
                const count = arrivedLevel >= 4 ? 3 : 2;
                const defenseTech = computeEnemyCombatTechLevel(orbFacId, sys, sys, cur).techLevel;
                const wave = buildEnemyWave(
                  orbFacId,
                  count,
                  defenseTech,
                  cur.playerPos,
                  'Defesa Planetária'
                );
                setCampaign((prev) => (prev ? { ...prev, orbitingPlanetId: planetId } : prev));
                setActiveEnemies((prev) => [...prev, ...wave]);
                setHostileCountdown(null);
                setPlanetDefenseTimer(planetId, 60);
                setDrawer({ kind: 'combat' });
                soundEngine.playAlert();
                notify(
                  `Sensores de ${orbPlanet.name} detectaram sua nave (${detectionPct}% de risco)! Defesa ativada (nova varredura em 60s).`
                );
                return;
              }

              notify(
                `Aproximação furtiva em ${orbPlanet.name}: sensores inimigos não detectaram sua nave (${detectionPct}% de risco).`
              );
            }
          }
        }
      }

      let foreignDockingChoice: PendingDockingChoice | null = null;
      let triggeredCustoms: PendingCustomsInspection | null = null;

      if (cur && sys && arrivedPlanet) {
        const activeShipObj = cur.ships.find((s) => s.uid === cur.activeShipUid) ?? cur.ships[0];
        const shipFactionId = activeShipObj?.factionId ?? cur.chosenFactionId;
        const orbFacId = getPlanetControllingFaction(arrivedPlanet, cur) ?? sys.controllingFactionId;
        const hasFactionPort = Boolean(
          orbFacId && (arrivedLevel >= 3 || arrivedPlanet.hasExtractorColony || arrivedPlanet.isColony)
        );
        const isForeignFactionPort = Boolean(hasFactionPort && orbFacId && orbFacId !== shipFactionId);

        if (isForeignFactionPort && orbFacId) {
          const planetTech = getEffectivePlanetTechLevel(arrivedPlanet, sys, cur);
          const taxRes = computeOrbitalPortTax(cur, orbFacId, arrivedLevel, planetTech, shipFactionId);
          const clandestineSuccessPct = computeClandestineDockingChancePct(cur, orbFacId, planetTech);
          const orbFac = FACTIONS_BY_ID[orbFacId];
          const shipFac = FACTIONS_BY_ID[shipFactionId];
          const isHostileFaction = Boolean(
            isAtWarWithPlayer(cur, orbFacId) || (cur.factionRenown[orbFacId] ?? 0) <= -30
          );
          foreignDockingChoice = {
            planetId,
            planetName: arrivedPlanet.name,
            systemName: sys.name,
            factionId: orbFacId,
            factionName: orbFac?.name ?? orbFacId,
            factionColor: orbFac?.color ?? '#38bdf8',
            shipFactionName: shipFac?.name ?? shipFactionId,
            planetLevel: arrivedLevel,
            planetTech,
            taxAmount: taxRes.tax,
            exemptReason: taxRes.exemptReason,
            clandestineSuccessPct,
            isHostileFaction,
          };
        } else {
          const planetTech = getEffectivePlanetTechLevel(arrivedPlanet, sys, cur);
          const lastInsp = customsCooldownRef.current[planetId] ?? -9999;
          if (lastInsp + 60 <= cur.gameTimeSeconds) {
            const insp = evaluateCustomsInspection(cur, arrivedPlanet, sys, orbFacId, arrivedLevel, planetTech);
            if (insp) {
              customsCooldownRef.current[planetId] = cur.gameTimeSeconds;
              triggeredCustoms = insp;
            }
          }
        }
      }

      setCampaign((prev) => {
        if (!prev) return prev;
        let completedLowLevelBombard = false;
        const nextMissions =
          arrivedLevel <= 1
            ? prev.missions.map((m) => {
                if (
                  m.status === 'aceita' &&
                  m.type === 'guerra' &&
                  m.warKind === 'bombardeio' &&
                  !m.bombardCompleted &&
                  m.targetPlanetId === planetId
                ) {
                  completedLowLevelBombard = true;
                  return { ...m, bombardCompleted: true };
                }
                return m;
              })
            : prev.missions;
        return {
          ...prev,
          orbitingPlanetId: planetId,
          ...(completedLowLevelBombard ? { missions: nextMissions } : {}),
        };
      });

      if (cur && arrivedPlanet) {
        const postOrbitMissions =
          arrivedLevel <= 1
            ? cur.missions.map((m) =>
                m.status === 'aceita' &&
                m.type === 'guerra' &&
                m.warKind === 'bombardeio' &&
                !m.bombardCompleted &&
                m.targetPlanetId === planetId
                  ? { ...m, bombardCompleted: true }
                  : m
              )
            : cur.missions;
        const postOrbitState: PlayerCampaignState = {
          ...cur,
          orbitingPlanetId: planetId,
          missions: postOrbitMissions,
        };
        const readyOrbitMission = postOrbitMissions.find((m) => {
          if (m.status !== 'aceita') return false;
          if (!checkMissionReadyInLocation(m, postOrbitState).ready) return false;
          if (m.targetPlanetId && m.targetPlanetId === planetId) return true;
          if (!m.targetPlanetId && m.targetSystemId === cur.currentSystemId) return true;
          return false;
        });
        if (readyOrbitMission) {
          notify(
            `Etapa concluída, clique em Avançar Etapa ("${readyOrbitMission.title}")`,
            buildMissionAction(readyOrbitMission.id)
          );
        } else if (!cur.scannedPlanetIds.includes(planetId)) {
          triggerContextualTip(
            'orbit_unscanned',
            'Dica: Escaneie o planeta sobre o mapa 3D para revelar depósitos, vida local e ações.'
          );
        }
      }

      if (foreignDockingChoice) {
        soundEngine.playClick();
        setPendingDocking(foreignDockingChoice);
        return;
      }

      if (triggeredCustoms) {
        soundEngine.playAlert();
        setPendingCustoms(triggeredCustoms);
      }

      // Open the Action Panel upon entering own-faction / wild orbit
      setDrawer({ kind: 'planet', planetId });
      if (arrivedPlanet && !triggeredCustoms) {
        window.setTimeout(() => {
          triggerNarrativeEvent('CHEGANDO_NO_PLANETA', { planet: arrivedPlanet, forceChancePct: 20 });
        }, 250);
      }
    },
    [notify, setPlanetDefenseTimer, triggerNarrativeEvent, buildMissionAction, triggerContextualTip]
  );

  const finishForeignDocking = (planetId: string, arrivedPlanet: PlanetData | null, checkCustoms: boolean) => {
    const cur = campaignRef.current;
    const sys = currentSystemRef.current;
    let triggeredCustoms: PendingCustomsInspection | null = null;
    if (checkCustoms && cur && sys && arrivedPlanet) {
      const arrivedLevel = getPlanetCurrentLevel(arrivedPlanet, cur);
      const orbFacId = getPlanetControllingFaction(arrivedPlanet, cur) ?? sys.controllingFactionId;
      const planetTech = getEffectivePlanetTechLevel(arrivedPlanet, sys, cur);
      const lastInsp = customsCooldownRef.current[planetId] ?? -9999;
      if (lastInsp + 60 <= cur.gameTimeSeconds) {
        const insp = evaluateCustomsInspection(cur, arrivedPlanet, sys, orbFacId, arrivedLevel, planetTech);
        if (insp) {
          customsCooldownRef.current[planetId] = cur.gameTimeSeconds;
          triggeredCustoms = insp;
        }
      }
    }

    if (triggeredCustoms) {
      soundEngine.playAlert();
      setPendingCustoms(triggeredCustoms);
    }

    setDrawer({ kind: 'planet', planetId });
    if (arrivedPlanet && !triggeredCustoms) {
      window.setTimeout(() => {
        triggerNarrativeEvent('CHEGANDO_NO_PLANETA', { planet: arrivedPlanet, forceChancePct: 20 });
      }, 250);
    }
  };

  const handleChooseDockingTax = () => {
    if (!campaign || !pendingDocking || !currentSystem) return;
    const docking = pendingDocking;
    if (docking.taxAmount > 0 && campaign.credits < docking.taxAmount) {
      notify('Créditos insuficientes para pagar o imposto de atracagem.');
      return;
    }
    soundEngine.playClick();
    const tax = Math.max(0, docking.taxAmount);
    setCampaign((prev) =>
      prev
        ? {
            ...prev,
            credits: Math.max(0, prev.credits - tax),
            logbook:
              tax > 0
                ? [
                    ...prev.logbook,
                    makeLog(
                      'comercio',
                      `Imposto de atracagem pago em ${docking.planetName} (${docking.factionName}): -${tax} créditos.`,
                      prev.gameTimeSeconds
                    ),
                  ]
                : prev.logbook,
          }
        : prev
    );
    setPendingDocking(null);
    if (tax > 0) {
      notify(`Imposto de atracagem pago em ${docking.planetName}: -${tax} créditos.`);
    } else if (docking.exemptReason) {
      notify(`${docking.exemptReason} em ${docking.planetName} (0 cr).`);
    }
    const arrivedPlanet = currentSystem.planets.find((p) => p.id === docking.planetId) ?? null;
    finishForeignDocking(docking.planetId, arrivedPlanet, true);
  };

  const handleChooseClandestinePort = () => {
    if (!campaign || !pendingDocking || !currentSystem) return;
    const docking = pendingDocking;
    const success = Math.random() * 100 < docking.clandestineSuccessPct;
    const arrivedPlanet = currentSystem.planets.find((p) => p.id === docking.planetId) ?? null;
    setPendingDocking(null);

    if (success) {
      soundEngine.playClick();
      setCampaign((prev) =>
        prev
          ? {
              ...prev,
              logbook: [
                ...prev.logbook,
                makeLog(
                  'viagem',
                  `Portos clandestinos utilizados em ${docking.planetName} (${docking.clandestineSuccessPct}%): taxas e alfândega evitadas.`,
                  prev.gameTimeSeconds
                ),
              ],
            }
          : prev
      );
      notify(`Atracagem clandestina bem-sucedida em ${docking.planetName}: 0 cr de imposto e sem alfândega!`);
      finishForeignDocking(docking.planetId, arrivedPlanet, false);
      return;
    }

    soundEngine.playAlert();
    if (docking.isHostileFaction) {
      const count = docking.planetLevel >= 4 ? 3 : 2;
      const defenseTech = computeEnemyCombatTechLevel(docking.factionId, currentSystem, currentSystem, campaign).techLevel;
      const wave = buildEnemyWave(
        docking.factionId,
        count,
        defenseTech,
        campaign.playerPos,
        'Patrulha Portuária'
      );
      setCampaign((prev) =>
        prev
          ? {
              ...prev,
              orbitingPlanetId: null,
              factionRenown: {
                ...prev.factionRenown,
                [docking.factionId]: (prev.factionRenown[docking.factionId] ?? 0) - 8,
              },
              logbook: [
                ...prev.logbook,
                makeLog(
                  'combate',
                  `Portos clandestinos descobertos em ${docking.planetName}: -8 reputação e combate com patrulha!`,
                  prev.gameTimeSeconds
                ),
              ],
            }
          : prev
      );
      setActiveEnemies((prev) => [...prev, ...wave]);
      setPlanetDefenseTimer(docking.planetId, 60);
      setDrawer({ kind: 'combat' });
      notify(`Portos clandestinos descobertos em ${docking.planetName}! -8 reputação e patrulha hostil acionada!`);
    } else {
      setCampaign((prev) =>
        prev
          ? {
              ...prev,
              factionRenown: {
                ...prev.factionRenown,
                [docking.factionId]: (prev.factionRenown[docking.factionId] ?? 0) - 8,
              },
              logbook: [
                ...prev.logbook,
                makeLog(
                  'diplomacia',
                  `Atracagem clandestina interceptada em ${docking.planetName} (${docking.factionName}): -8 reputação.`,
                  prev.gameTimeSeconds
                ),
              ],
            }
          : prev
      );
      notify(`Portos clandestinos descobertos em ${docking.planetName}! -8 reputação com ${docking.factionName}.`);
      finishForeignDocking(docking.planetId, arrivedPlanet, true);
    }
  };

  const handleCustomsBribe = () => {
    if (!campaign || !pendingCustoms) return;
    if (campaign.credits < pendingCustoms.bribeCost) {
      notify('Créditos insuficientes para pagar a propina.');
      return;
    }
    soundEngine.playClick();
    const cost = pendingCustoms.bribeCost;
    const plName = pendingCustoms.planetName;
    setCampaign((prev) =>
      prev
        ? {
            ...prev,
            credits: prev.credits - cost,
            logbook: [
              ...prev.logbook,
              makeLog('comercio', `Alfândega de ${plName} subornada (-${cost} cr). Carga preservada.`, prev.gameTimeSeconds),
            ],
          }
        : prev
    );
    setPendingCustoms(null);
    notify(`Propina paga (-${cost} cr). Inspeção encerrada.`);
  };

  const handleCustomsConfiscate = () => {
    if (!campaign || !pendingCustoms) return;
    soundEngine.playAlert();
    const flagged = pendingCustoms.flaggedItems;
    const plName = pendingCustoms.planetName;
    setCampaign((prev) => {
      if (!prev) return prev;
      let nextCargo = [...prev.cargo];
      const removedUids = new Set<string>();
      for (const item of flagged) {
        if (item.source === 'cargo' && item.resourceId) {
          nextCargo = nextCargo.filter((c) => c.resourceId !== item.resourceId);
        } else if (item.source === 'depot' && item.uid) {
          removedUids.add(item.uid);
        }
      }
      const nextShips = prev.ships.map((s) =>
        s.uid === prev.activeShipUid
          ? { ...s, depot: s.depot.filter((d) => !removedUids.has(d.uid)) }
          : s
      );
      return {
        ...prev,
        cargo: nextCargo,
        ships: nextShips,
        logbook: [
          ...prev.logbook,
          makeLog('comercio', `Alfândega de ${plName} confiscou ${flagged.length} item(ns) restrito(s).`, prev.gameTimeSeconds),
        ],
      };
    });
    setPendingCustoms(null);
    notify(`A alfândega confiscou ${flagged.length} item(ns) restrito(s).`);
  };

  const handleCustomsPersuade = () => {
    if (!campaign || !pendingCustoms) return;
    const { persuadeChancePct } = computeCustomsActionChances(campaign, pendingCustoms);
    const facId = pendingCustoms.factionId;
    const plName = pendingCustoms.planetName;
    if (Math.random() * 100 < persuadeChancePct) {
      soundEngine.playClick();
      setCampaign((prev) =>
        prev
          ? {
              ...prev,
              factionRenown: { ...prev.factionRenown, [facId]: (prev.factionRenown[facId] ?? 0) + 4 },
              logbook: [
                ...prev.logbook,
                makeLog('diplomacia', `Persuasão alfandegária bem-sucedida em ${plName} (+4 reputação).`, prev.gameTimeSeconds),
              ],
            }
          : prev
      );
      setPendingCustoms(null);
      notify(`Inspetores convencidos (${persuadeChancePct}%): passagem liberada (+4 reputação)!`);
    } else {
      setCampaign((prev) =>
        prev
          ? {
              ...prev,
              factionRenown: { ...prev.factionRenown, [facId]: (prev.factionRenown[facId] ?? 0) - 5 },
            }
          : prev
      );
      handleCustomsConfiscate();
      notify(`Persuasão falhou (${persuadeChancePct}%): itens apreendidos (-5 reputação).`);
    }
  };

  const handleCustomsFlee = () => {
    if (!campaign || !pendingCustoms || !currentSystem) return;
    const { fleeChancePct } = computeCustomsActionChances(campaign, pendingCustoms);
    const facId = pendingCustoms.factionId;
    const plName = pendingCustoms.planetName;
    if (Math.random() * 100 < fleeChancePct) {
      soundEngine.playClick();
      setCampaign((prev) =>
        prev
          ? {
              ...prev,
              orbitingPlanetId: null,
              factionRenown: { ...prev.factionRenown, [facId]: (prev.factionRenown[facId] ?? 0) - 8 },
              logbook: [
                ...prev.logbook,
                makeLog('viagem', `Fuga de emergência da inspeção alfandegária em ${plName}.`, prev.gameTimeSeconds),
              ],
            }
          : prev
      );
      setDrawer({ kind: 'none' });
      setPendingCustoms(null);
      notify(`Fuga bem-sucedida de ${plName} (${fleeChancePct}%). Carga intacta!`);
    } else {
      soundEngine.playAlert();
      const wave = buildEnemyWave(
        facId,
        2,
        Math.max(1, Math.min(5, pendingCustoms.planetTech)) as 1 | 2 | 3 | 4 | 5,
        campaign.playerPos,
        'Patrulha Alfandegária'
      );
      setCampaign((prev) =>
        prev
          ? {
              ...prev,
              orbitingPlanetId: null,
              factionRenown: { ...prev.factionRenown, [facId]: (prev.factionRenown[facId] ?? 0) - 12 },
            }
          : prev
      );
      setActiveEnemies((prev) => [...prev, ...wave]);
      setPendingCustoms(null);
      setDrawer({ kind: 'combat' });
      notify(`Fuga interceptada em ${plName}! Patrulha alfandegária abriu fogo.`);
    }
  };

  const handleTravelToPhenomenon = (phenId: string) => {
    soundEngine.playClick();
    const departedPlanet =
      campaign?.orbitingPlanetId && currentSystem
        ? currentSystem.planets.find((p) => p.id === campaign.orbitingPlanetId) ?? null
        : null;
    setMining(null);
    setTravelTargetPlanetId(null);
    setAtPhenomenonId(null);
    setApproachedPlanetId(null);
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    setScanningPlanet(null);
    setFocusedPlanetId(null);
    setFocusedPhenomenonId(phenId);
    setTravelTargetPhenomenonId(phenId);
    setPlanetTravelNonce((n) => n + 1);
    setDrawer((d) => (d.kind === 'planet' || d.kind === 'phenomenon' ? { kind: 'none' } : d));
    setCampaign((prev) => (prev ? { ...prev, orbitingPlanetId: null } : prev));
    if (departedPlanet) {
      window.setTimeout(() => {
        triggerNarrativeEvent('DECOLANDO', { planet: departedPlanet, forceChancePct: 17.5 });
      }, 220);
    }
  };

  const handleArrivedAtPhenomenon = useCallback((phenId: string) => {
    shipMovingInSpaceRef.current = false;
    setTravelTargetPhenomenonId(null);
    setAtPhenomenonId(phenId);
    setFocusedPlanetId(null);
    setFocusedPhenomenonId(phenId);
    notify('Nave posicionada junto ao fenômeno espacial.');
  }, [notify]);

  const handleScanPlanet = (planet: PlanetData, skipSound = false) => {
    const cur = campaignRef.current;
    if (!cur) return;
    if (cur.orbitingPlanetId !== planet.id && approachedPlanetIdRef.current !== planet.id) {
      notify('Aproxime-se do planeta para escaneá-lo.');
      return;
    }

    const firstScan = !cur.scannedPlanetIds.includes(planet.id);
    const rankNow = getPlayerFactionRank(cur);
    const scanBounty = firstScan ? rankNow.current.scanBountyCredits : 0;
    const completedMain = cur.missions.find(
      (m) =>
        m.status === 'aceita' &&
        m.type === 'missao_principal' &&
        m.mainMissionAction === 'escanear_planeta' &&
        !m.mainMissionActionDone &&
        m.targetPlanetId === planet.id
    );

    if (!skipSound) {
      soundEngine.playScan();
    }
    setCampaign((prev) => {
      if (!prev) return prev;
      const isNewScan = !prev.scannedPlanetIds.includes(planet.id);
      const scannedPlanets = isNewScan
        ? [...prev.scannedPlanetIds, planet.id]
        : prev.scannedPlanetIds;
      const bountyNow = isNewScan ? getPlayerFactionRank(prev).current.scanBountyCredits : 0;
      const facSet = new Set(prev.knownFactionIds);
      if (planet.factionId) facSet.add(planet.factionId);

      const nextMissions = prev.missions.map((m) => {
        if (m.status !== 'aceita') return m;
        if (m.type === 'escanear_planeta' && m.targetPlanetId === planet.id) {
          return { ...m, planetScanned: true };
        }
        if (
          m.type === 'missao_principal' &&
          m.mainMissionAction === 'escanear_planeta' &&
          !m.mainMissionActionDone &&
          m.targetPlanetId === planet.id
        ) {
          return { ...m, mainMissionActionDone: true };
        }
        return m;
      });

      return {
        ...prev,
        credits: prev.credits + bountyNow,
        scannedPlanetIds: scannedPlanets,
        knownFactionIds: Array.from(facSet),
        missions: nextMissions,
        logbook: [
          ...prev.logbook,
          makeLog(
            'exploracao',
            `Planeta ${planet.name} escaneado (${getPlanetEffectiveTypeCode(planet, prev)}, Nível ${getPlanetCurrentLevel(planet, prev)})${
              bountyNow > 0 ? ` — Prêmio de patente: +${bountyNow} cr.` : '.'
            }`,
            prev.gameTimeSeconds
          ),
        ],
      };
    });
    const readyScanMission = cur.missions.find(
      (m) => m.status === 'aceita' && m.type === 'escanear_planeta' && m.targetPlanetId === planet.id
    );
    if (readyScanMission && !completedMain) {
      notify(
        scanBounty > 0
          ? `Etapa concluída, clique em Avançar Etapa! (+${scanBounty} cr de escaneamento)`
          : 'Etapa concluída, clique em Avançar Etapa!',
        buildMissionAction(readyScanMission.id)
      );
    } else {
      notify(
        scanBounty > 0
          ? `Escaneamento de ${planet.name} concluído! +${scanBounty} créditos de recompensa orbital.`
          : `Escaneamento de ${planet.name} concluído!`
      );
    }
    if (getPlanetCurrentLevel(planet, cur) >= 3) {
      triggerContextualTip(
        'first_scan_civ',
        'Dica: Use Comercializar e Estaleiro para negociar ou Conversar para contratos e tripulação.'
      );
    }
    if (completedMain) {
      openMainMissionForMission(completedMain, cur);
    }
  };

  const handleScanPlanetRef = useRef(handleScanPlanet);
  handleScanPlanetRef.current = handleScanPlanet;

  const handleStartPlanetScan = useCallback((planetId: string) => {
    const cur = campaignRef.current;
    const sys = currentSystemRef.current;
    if (!cur || !sys) return;
    const planet = sys.planets.find((pl) => pl.id === planetId);
    if (!planet) return;
    if (approachedPlanetIdRef.current !== planetId && cur.orbitingPlanetId !== planetId) {
      notify('Viaje até o planeta para escaneá-lo.');
      return;
    }
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    soundEngine.playScan();
    const startTime = performance.now();
    const durationMs = 2000;
    setScanningPlanet({ planetId, progress: 0 });

    const stepScan = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      if (progress < 1) {
        setScanningPlanet({ planetId, progress });
        scanRafRef.current = requestAnimationFrame(stepScan);
      } else {
        scanRafRef.current = null;
        setScanningPlanet(null);
        handleScanPlanetRef.current(planet, true);
      }
    };
    scanRafRef.current = requestAnimationFrame(stepScan);
  }, [notify]);

  const handleEnterPlanetOrbit = useCallback((planetId: string) => {
    soundEngine.playClick();
    const cur = campaignRef.current;
    if (!cur) return;
    setApproachedPlanetId((prev) => (prev === planetId ? null : prev));
    if (cur.orbitingPlanetId === planetId) {
      setDrawer({ kind: 'planet', planetId });
      return;
    }
    handleArrivedAtPlanetOrbit(planetId);
  }, [handleArrivedAtPlanetOrbit]);

  const applyShipDamageState = (
    ships: OwnedShip[],
    activeUid: string,
    maxShield: number,
    armor: number,
    rawDamage: number
  ): { nextShips: OwnedShip[]; destroyed: boolean; shieldLost: number; hullLost: number } => {
    const target = ships.find((s) => s.uid === activeUid) ?? ships[0];
    if (!target || rawDamage <= 0) {
      return { nextShips: ships, destroyed: false, shieldLost: 0, hullLost: 0 };
    }
    let sh = Math.min(maxShield, target.currentShield);
    let hl = target.currentHull;
    const absorb = Math.min(sh, rawDamage);
    sh -= absorb;
    const overflow = rawDamage - absorb;
    const hullDmg = overflow > 0 ? Math.max(1, overflow - armor * 0.25) : 0;
    hl = Math.max(0, hl - hullDmg);
    return {
      nextShips: ships.map((s) =>
        s.uid === target.uid ? { ...s, currentShield: sh, currentHull: hl } : s
      ),
      destroyed: hl <= 0,
      shieldLost: Math.round(absorb),
      hullLost: Math.round(hullDmg),
    };
  };

  const handleDescendPlanet = (planet: PlanetData) => {
    if (!campaign || !bonuses || !activeShip || !shipStats || !currentSystem) return;
    if (getPlanetCurrentLevel(planet, campaign) === -1) {
      notify('Este mundo queimou. Não há chão seguro para descer.');
      return;
    }
    soundEngine.playScan();
    triggerLandingPulse(planet.id);

    const actualLevel = getPlanetCurrentLevel(planet, campaign);
    const activeExplorer = campaign.crew.find((c) => c.status === 'ativo' && c.role === 'explorador');
    const crewSuitIds = getCrewSuitIds(campaign);
    const suitStats = getSuitGearEffectiveStats(crewSuitIds, bonuses.activeTechCategory);
    const gearPower = suitStats.combatPower + suitStats.explorationBonus;
    const lic = getSystemExtractionLicenseStatus(currentSystem, actualLevel, campaign);
    const ctrlFacId = getPlanetControllingFaction(planet, campaign) ?? currentSystem.controllingFactionId;
    const isHostileOrWar = Boolean(
      actualLevel >= 3 &&
        ctrlFacId &&
        ((campaign.factionRenown[ctrlFacId] ?? 0) <= -30 || isAtWarWithPlayer(campaign, ctrlFacId))
    );
    const riskInfo = evaluatePlanetConditionRisk(
      planetForRisk(planet, campaign),
      crewSuitIds,
      bonuses.explorerBonus,
      bonuses.hazardResistBonus,
      {
        unlicensedLocalGarrison: actualLevel >= 3 && Boolean(ctrlFacId) && !lic.licensed && !isHostileOrWar,
        hostileMilitaryGarrison: isHostileOrWar,
        playerLifeFormId: SPECIES_BY_ID[campaign.chosenSpeciesId]?.lifeFormId,
      }
    );

    const explorerSkill =
      (activeExplorer ? activeExplorer.skill : 15) *
      crewHealthRatio(campaign) *
      computeCrewHarmony(campaign).efficiencyMult;
    const successScore = explorerSkill + gearPower + bonuses.explorerBonus * 0.4 - riskInfo.uncoveredThreats * 20;
    const roll = Math.random() * 100;

    // 1. Catalog creature (not on Level 5; Lotus ability guarantees fauna discovery)
    const unscannedCreatures =
      actualLevel < 5 ? planet.creatureIds.filter((id) => !campaign.scannedCreatureIds.includes(id)) : [];
    let newCreatureId: string | null = null;
    const guaranteedFauna = (campaign.specialAbilityIds ?? []).includes('hab_sp_lotus');
    if (unscannedCreatures.length > 0 && (guaranteedFauna || roll < Math.max(48, successScore))) {
      newCreatureId = unscannedCreatures[0];
    }

    // 2. Mesmos riscos de entrada em solo da extração de recursos (grau de risco do planeta, mitigação % dos trajes, nível e licença/guarnição)
    let revealedExistence = false;
    let renownPenalty = 0;

    if (actualLevel === 2) {
      revealedExistence = Math.random() < 0.72;
    } else if (actualLevel >= 3 && !lic.licensed) {
      renownPenalty = -8;
    }

    const riskGradeChance =
      riskInfo.planetRiskLabel === 'Extrema'
        ? 78
        : riskInfo.planetRiskLabel === 'Hostil'
        ? 58
        : riskInfo.planetRiskLabel === 'Adversa'
        ? 38
        : 18;
    const riskGradeBaseDmg =
      riskInfo.planetRiskLabel === 'Extrema'
        ? 24 + Math.random() * 12
        : riskInfo.planetRiskLabel === 'Hostil'
        ? 18 + Math.random() * 10
        : riskInfo.planetRiskLabel === 'Adversa'
        ? 12 + Math.random() * 8
        : 7 + Math.random() * 5;

    let envDamage = 0;
    if (riskInfo.damageMult > 0) {
      const envChancePct = Math.max(8, Math.min(95, riskGradeChance + riskInfo.riskBonusPct));
      if (Math.random() * 100 < envChancePct) {
        envDamage = Math.max(1, Math.round(riskGradeBaseDmg * riskInfo.damageMult * (bonuses.hazardDamageMult ?? 1)));
      }
    }

    const garrisonDetail = riskInfo.threatDetails.find(
      (d) => d.hazardType === 'guarnicao_militar' || d.hazardType === 'guarnicao_local'
    );
    const garrisonResidual = garrisonDetail ? 1 - garrisonDetail.reductionPct / 100 : 1;
    let enforcementDamage = 0;
    if (actualLevel === 2 && Math.random() < 0.55) {
      enforcementDamage = Math.max(1, Math.round((8 + Math.random() * 8) * (bonuses.hazardDamageMult ?? 1)));
    } else if (garrisonResidual > 0 && actualLevel >= 3 && (isHostileOrWar || !lic.licensed) && Math.random() < 0.68) {
      const baseGarrison = isHostileOrWar ? 20 + Math.random() * 14 : 14 + Math.random() * 10;
      enforcementDamage = Math.max(1, Math.round(baseGarrison * garrisonResidual * (bonuses.hazardDamageMult ?? 1)));
    }

    const rawDamage = envDamage + enforcementDamage;

    // 4. Fatal explorer failure only on severe uncovered hazards
    const fatalFailure = Boolean(activeExplorer && riskInfo.uncoveredThreats >= 2 && roll > successScore + 28);

    // 5. Loot roll + Planetary Anomaly integrated directly into exploration
    const foundCredits =
      !fatalFailure && roll < successScore + 18
        ? Math.round((actualLevel === 5 ? 160 : 90) + Math.random() * 220)
        : 0;
    const bonusRes = !fatalFailure && actualLevel < 5 ? planet.deposits.find((d) => d.remaining > 0)?.resourceId : undefined;
    const foundQty = bonusRes && roll < successScore ? 2 : 0;
    const bonusResDef = bonusRes ? RESOURCES_BY_ID[bonusRes] : undefined;
    const cargoAfterBonus =
      foundQty > 0 && bonusRes
        ? addCargoItem(campaign.cargo, bonusRes, foundQty, 0, shipStats.cargoCapacity, campaign)
        : { nextCargo: campaign.cargo, added: 0 };

    const anomalyAlreadyDone = Boolean(
      campaign.planetOverrides[planet.id]?.anomalyInvestigated || planet.anomaly?.investigated
    );
    const resolvedAnomaly = !fatalFailure && planet.anomaly && !anomalyAlreadyDone ? planet.anomaly : null;
    if (resolvedAnomaly) {
      resolvedAnomaly.investigated = true;
    }
    const anomalyCredits = resolvedAnomaly ? resolvedAnomaly.rewardCredits : 0;
    const anomalyResId = resolvedAnomaly ? resolvedAnomaly.rewardResourceId : undefined;
    const anomalyResDef = anomalyResId ? RESOURCES_BY_ID[anomalyResId] : undefined;
    const cargoAfterAnomaly =
      resolvedAnomaly && anomalyResId
        ? addCargoItem(cargoAfterBonus.nextCargo, anomalyResId, 3, 0, shipStats.cargoCapacity, campaign)
        : { nextCargo: cargoAfterBonus.nextCargo, added: 0 };

    const creature = newCreatureId ? CREATURES_BY_ID[newCreatureId] : undefined;
    const catalogPay = !fatalFailure && creature ? creature.baseValue : 0;
    const totalCreditsGained = (fatalFailure ? 0 : foundCredits) + catalogPay + anomalyCredits;

    const planetTypeLabel =
      PLANET_TYPES_BY_CODE[getPlanetEffectiveTypeCode(planet, campaign)]?.name ?? planet.typeCode;
    const explorerLead = activeExplorer ? `${activeExplorer.name} e a equipe de campo` : 'A equipe de reconhecimento';

    // Check which missions will advance right now so we can report them explicitly
    const updatedMissionsPreview = campaign.missions
      .filter((m) => m.status === 'aceita')
      .flatMap((m) => {
        if (
          newCreatureId &&
          !m.creatureScanned &&
          m.type === 'escanear_criatura' &&
          (m.targetPlanetId === planet.id || m.targetSystemId === campaign.currentSystemId)
        ) {
          return [`Objetivo de missão concluído: criatura catalogada para "${m.title}"`];
        }
        if (
          revealedExistence &&
          !m.contactCompleted &&
          m.type === 'contato_nivel2' &&
          (m.targetPlanetId === planet.id || m.targetSystemId === campaign.currentSystemId)
        ) {
          return [`Objetivo de missão concluído: primeiro contato em "${m.title}"`];
        }
        return [];
      });

    // Elaborate narrative conclusion text + explicit rewards/consequences list
    const narrativeSentences: string[] = [];
    const appliedConsequences: string[] = [];

    if (fatalFailure && activeExplorer) {
      narrativeSentences.push(
        `A descida ao solo de ${planet.name} (${planetTypeLabel}) terminou em tragédia sob ${riskInfo.conditionLabel.toLowerCase()}. Apesar das manobras de extração de emergência da nave, ${activeExplorer.name} não resistiu ao ambiente hostil durante a varredura e precisou ser declarado perdido em serviço.`
      );
      appliedConsequences.push(`Baixa fatal na tripulação: ${activeExplorer.name} (Explorador) foi perdido`);
    } else if (creature) {
      narrativeSentences.push(
        `${explorerLead} avançaram pelos quadrantes de ${planet.name} (${planetTypeLabel}) e registraram em campo um espécime vivo de "${creature.name}" (${creature.utility}). Os dados biométricos foram autenticados pelo Arquivo Biológico Galáctico.`
      );
    } else if (resolvedAnomaly) {
      narrativeSentences.push(
        `${explorerLead} seguiram uma assinatura anômala detectada em ${planet.name} (${planetTypeLabel}), localizando "${resolvedAnomaly.title}". Após decodificar os registros de campo, a equipe recuperou dados raros e cápsulas intactas antes do retorno à órbita.`
      );
    } else if (revealedExistence) {
      narrativeSentences.push(
        `Durante o reconhecimento em ${planet.name} (${planetTypeLabel}), os propulsores da nave de desembarque e os sinais dos trajes romperam o isolamento local. Habitantes pré-estelares testemunharam a expedição, acelerando o salto civilizacional do planeta.`
      );
    } else if (actualLevel === 5) {
      narrativeSentences.push(
        `${explorerLead} concluíram uma auditoria técnica e logística nos distritos urbanos de ${planet.name}, verificando manifestos portuários, módulos de suprimento e rotas comerciais da metrópole.`
      );
    } else if (cargoAfterBonus.added > 0 || foundCredits > 0) {
      narrativeSentences.push(
        `${explorerLead} percorreram cânions e ruínas superficiais de ${planet.name} (${planetTypeLabel}), recuperando amostras de valor estratégico antes de retornar à órbita.`
      );
    } else {
      narrativeSentences.push(
        `${explorerLead} varreram a superfície de ${planet.name} (${planetTypeLabel}), mapearam relevos locais e retornaram à nave sem encontrar reservas minerais soltas ou sinais de fauna inédita desta vez.`
      );
    }

    if (resolvedAnomaly && creature) {
      narrativeSentences.push(
        `No mesmo percurso, a equipe também localizou e decifrou a anomalia "${resolvedAnomaly.title}", recuperando registros antigos e carga estratégica.`
      );
    }

    if (!fatalFailure && rawDamage > 0) {
      narrativeSentences.push(
        `A exposição prolongada a ${riskInfo.conditionLabel.toLowerCase()} provocou ferimentos e desgaste térmico nos trajes da equipe durante o retorno à câmara de descompressão.`
      );
    } else if (!fatalFailure && (creature || resolvedAnomaly || cargoAfterBonus.added > 0 || foundCredits > 0 || revealedExistence)) {
      narrativeSentences.push('A cápsula de retorno acoplou sem danos físicos à tripulação.');
    }

    // Explicit rewards
    if (!fatalFailure && creature) {
      appliedConsequences.push(
        `Fauna catalogada: ${creature.name} (+${catalogPay} cr de recompensa do catálogo · ${creature.utility})`
      );
    }
    if (resolvedAnomaly) {
      appliedConsequences.push(
        `Anomalia decifrada ("${resolvedAnomaly.title}"): +${anomalyCredits} créditos`
      );
      if (anomalyResDef) {
        const anomalyRarityLabel = RARITY_STYLES[anomalyResDef.rarity].label;
        if (cargoAfterAnomaly.added > 0) {
          appliedConsequences.push(
            `Recurso da anomalia: +${cargoAfterAnomaly.added}x ${anomalyResDef.name} (${anomalyRarityLabel}) guardado no compartimento de carga`
          );
          if (cargoAfterAnomaly.added < 3) {
            appliedConsequences.push(
              `Compartimento quase cheio: ${3 - cargoAfterAnomaly.added}x ${anomalyResDef.name} da anomalia ficaram para trás`
            );
          }
        } else {
          appliedConsequences.push(
            `Compartimento de carga lotado: a anomalia continha 3x ${anomalyResDef.name} (${anomalyRarityLabel}), mas não havia espaço livre para embarcar`
          );
        }
      }
    }
    if (!fatalFailure && foundCredits > 0) {
      appliedConsequences.push(
        actualLevel === 5
          ? `Taxa e achados de inspeção urbana: +${foundCredits} créditos`
          : `Achado em campo (sucata e dados locais): +${foundCredits} créditos`
      );
    }
    if (!fatalFailure && bonusResDef) {
      const rarityLabel = RARITY_STYLES[bonusResDef.rarity].label;
      if (cargoAfterBonus.added > 0) {
        appliedConsequences.push(
          `Recurso coletado: +${cargoAfterBonus.added}x ${bonusResDef.name} (${rarityLabel}) guardado no compartimento de carga`
        );
        if (cargoAfterBonus.added < foundQty) {
          appliedConsequences.push(
            `Compartimento quase cheio: ${foundQty - cargoAfterBonus.added}x ${bonusResDef.name} ficaram na superfície`
          );
        }
      } else if (foundQty > 0) {
        appliedConsequences.push(
          `Compartimento de carga lotado: você encontrou ${foundQty}x ${bonusResDef.name} (${rarityLabel}), mas não havia espaço livre para embarcar`
        );
      }
    }
    if (revealedExistence) {
      appliedConsequences.push(
        `Desenvolvimento civilizacional: ${planet.name} evoluiu para Nível 3 (baixa tecnologia)`
      );
    }
    for (const mNote of updatedMissionsPreview) {
      appliedConsequences.push(mNote);
    }
    if (rawDamage > 0) {
      appliedConsequences.push(
        `-${rawDamage} de saúde da tripulação por exposição a ${riskInfo.conditionLabel}`
      );
    }
    if (renownPenalty !== 0) {
      appliedConsequences.push(`${renownPenalty} reputação (descida sem licença)`);
    }
    if (appliedConsequences.length === 0) {
      appliedConsequences.push('Nenhum recurso, item ou crédito extra recuperado nesta descida');
    }

    const hadAnyReward =
      !fatalFailure &&
      (Boolean(creature) ||
        Boolean(resolvedAnomaly) ||
        foundCredits > 0 ||
        cargoAfterBonus.added > 0 ||
        revealedExistence);

    let outcomeTone: NonNullable<ActiveNarrativeEventSession['outcomeTone']> = 'sucesso';
    let customImageSrc: string = EXPLORATION_IMAGES.loot;
    if (fatalFailure || (rawDamage > 0 && !hadAnyReward)) {
      outcomeTone = 'fracasso';
      customImageSrc = EXPLORATION_IMAGES.failure;
    } else if (rawDamage > 0 || !hadAnyReward) {
      outcomeTone = 'parcial';
      customImageSrc = EXPLORATION_IMAGES.hazard;
    } else if (creature) {
      outcomeTone = 'sucesso';
      customImageSrc = EXPLORATION_IMAGES.fauna;
    } else if (revealedExistence || actualLevel === 5) {
      outcomeTone = 'sucesso';
      customImageSrc = EXPLORATION_IMAGES.contact;
    } else {
      outcomeTone = 'sucesso';
      customImageSrc = EXPLORATION_IMAGES.loot;
    }

    const logSummaryParts: string[] = [];
    if (fatalFailure && activeExplorer) {
      logSummaryParts.push(`Tragédia em ${planet.name}: ${activeExplorer.name} perdido`);
    } else {
      if (creature) logSummaryParts.push(`Criatura "${creature.name}" (+${catalogPay} cr)`);
      if (resolvedAnomaly) {
        logSummaryParts.push(
          `Anomalia "${resolvedAnomaly.title}" (+${anomalyCredits} cr${
            anomalyResDef && cargoAfterAnomaly.added > 0
              ? `, +${cargoAfterAnomaly.added}x ${anomalyResDef.name}`
              : ''
          })`
        );
      }
      if (foundCredits > 0) logSummaryParts.push(`+${foundCredits} cr`);
      if (bonusResDef && cargoAfterBonus.added > 0) logSummaryParts.push(`+${cargoAfterBonus.added}x ${bonusResDef.name}`);
      if (revealedExistence) logSummaryParts.push(`${planet.name} evoluiu para Nível 3`);
      if (logSummaryParts.length === 0) logSummaryParts.push(`Exploração de ${planet.name} sem achados materiais`);
    }
    if (rawDamage > 0) logSummaryParts.push(`-${rawDamage} saúde (${riskInfo.conditionLabel})`);
    if (renownPenalty !== 0) logSummaryParts.push(`${renownPenalty} reputação (sem licença)`);

    const logMsg = `${planet.name}: ${logSummaryParts.join(' · ')}.`;

    const exploreXp = fatalFailure ? 10 : resolvedAnomaly ? 35 : 20;
    const exploreXpRes = grantCharacterXp(campaign.character, exploreXp);
    appliedConsequences.push(`+${exploreXpRes.xpAdded} XP para o personagem`);
    if (exploreXpRes.levelsGained > 0) {
      soundEngine.playLevelUp();
      triggerContextualTip(
        'first_level_up',
        'Dica: Você subiu de nível! Abra Nave & Tripulação → Personagem para distribuir seus pontos.'
      );
      appliedConsequences.push(
        `Nível ${exploreXpRes.nextCharacter.level} alcançado! Você ganhou pontos de atributo! Distribua em Nave & Tripulação → Personagem`
      );
    }

    const readyDescendMission = campaign.missions.find(
      (m) =>
        m.status === 'aceita' &&
        ((Boolean(newCreatureId) &&
          m.type === 'escanear_criatura' &&
          (m.targetPlanetId === planet.id || m.targetSystemId === campaign.currentSystemId)) ||
          (revealedExistence &&
            m.type === 'contato_nivel2' &&
            (m.targetPlanetId === planet.id || m.targetSystemId === campaign.currentSystemId)))
    );

    setCampaign((prev) => {
      if (!prev) return prev;
      let nextCrew = prev.crew;
      if (fatalFailure && activeExplorer) {
        nextCrew = prev.crew.filter((m) => m.id !== activeExplorer.id);
      }

      const nextScannedCreatures =
        newCreatureId && !prev.scannedCreatureIds.includes(newCreatureId)
          ? [...prev.scannedCreatureIds, newCreatureId]
          : prev.scannedCreatureIds;

      const ship = prev.ships.find((s) => s.uid === prev.activeShipUid) ?? prev.ships[0];
      const st = computeShipDerivedStats(ship, computeCrewBonuses(prev));
      let nextCargo =
        foundQty > 0 && bonusRes
          ? addCargoItem(prev.cargo, bonusRes, foundQty, 0, st.cargoCapacity, prev).nextCargo
          : prev.cargo;
      if (resolvedAnomaly && anomalyResId) {
        nextCargo = addCargoItem(nextCargo, anomalyResId, 3, 0, st.cargoCapacity, prev).nextCargo;
      }

      const maxCrewHealth = 100 + Math.max(0, prev.healthPotency ?? 0);
      const nextCrewHealth = Math.max(0, Math.min(maxCrewHealth, (prev.crewHealth ?? 100) - rawDamage));

      const nextMissions = prev.missions.map((m) => {
        if (m.status !== 'aceita') return m;
        if (
          newCreatureId &&
          m.type === 'escanear_criatura' &&
          (m.targetPlanetId === planet.id || m.targetSystemId === prev.currentSystemId)
        ) {
          return { ...m, creatureScanned: true };
        }
        if (
          revealedExistence &&
          m.type === 'contato_nivel2' &&
          (m.targetPlanetId === planet.id || m.targetSystemId === prev.currentSystemId)
        ) {
          return { ...m, contactCompleted: true };
        }
        if (
          m.type === 'missao_principal' &&
          m.mainMissionAction === 'expedicao' &&
          !m.mainMissionActionDone &&
          m.targetPlanetId === planet.id
        ) {
          return { ...m, mainMissionActionDone: true };
        }
        return m;
      });

      const prevOv = prev.planetOverrides[planet.id] ?? {};
      const nextPlanetOverrides = {
        ...prev.planetOverrides,
        [planet.id]: {
          ...prevOv,
          lastDescendAt: prev.gameTimeSeconds,
          ...(resolvedAnomaly ? { anomalyInvestigated: true } : {}),
          ...(revealedExistence
            ? {
                level: 3,
                techLevelOverride: 1 as const,
                evolvedNote: 'Existência revelada em solo — civilização Nível 3 (baixa tecnologia)',
              }
            : {}),
        },
      };

      const xpApplied = grantCharacterXp(prev.character, exploreXp);
      const nextRenown =
        renownPenalty !== 0 && ctrlFacId
          ? {
              ...prev.factionRenown,
              [ctrlFacId]: (prev.factionRenown[ctrlFacId] ?? 0) + renownPenalty,
            }
          : prev.factionRenown;

      return {
        ...prev,
        character: xpApplied.nextCharacter,
        credits: prev.credits + totalCreditsGained,
        crew: nextCrew,
        crewHealth: nextCrewHealth,
        cargo: nextCargo,
        scannedCreatureIds: nextScannedCreatures,
        missions: nextMissions,
        planetOverrides: nextPlanetOverrides,
        factionRenown: nextRenown,
        logbook: [
          ...prev.logbook,
          makeLog(fatalFailure ? 'tripulacao' : 'exploracao', logMsg, prev.gameTimeSeconds),
        ],
      };
    });

    const descendMainMission = campaign.missions.find(
      (m) =>
        m.status === 'aceita' &&
        m.type === 'missao_principal' &&
        m.mainMissionAction === 'expedicao' &&
        !m.mainMissionActionDone &&
        m.targetPlanetId === planet.id
    );
    if (readyDescendMission && !descendMainMission) {
      notify('Etapa concluída, clique em Avançar Etapa', buildMissionAction(readyDescendMission.id));
    }

    const controllingFactionId = getPlanetControllingFaction(planet, campaign);
    const factionObj = controllingFactionId ? FACTIONS_BY_ID[controllingFactionId] : undefined;
    const speciesObj = planet.speciesId ? SPECIES_BY_ID[planet.speciesId] : undefined;

    if (descendMainMission?.mainMissionStoryKey) {
      pendingMainMissionAfterEventRef.current = {
        storyKey: descendMainMission.mainMissionStoryKey,
        factionId: descendMainMission.issuerFactionId,
      };
      pendingSurfaceEventPlanetRef.current = null;
    } else {
      pendingSurfaceEventPlanetRef.current = fatalFailure
        ? null
        : resolvedAnomaly
          ? { planet, triggerKey: 'ESCANEANDO_RUINAS', chancePct: 37.5 }
          : { planet, triggerKey: 'EXPLORANDO_SUPERFICIE', chancePct: 27.5 };
    }
    setMining(null);
    setActiveNarrativeEvent({
      eventId: 0,
      title: 'Conclusão da exploração',
      scope: 'planetario',
      complexity: 'simples',
      triggerKey: resolvedAnomaly ? 'ESCANEANDO_RUINAS' : 'EXPLORANDO_SUPERFICIE',
      category: resolvedAnomaly ? 'Anomalias' : 'Exploração Planetária',
      visualMotif: creature
        ? 'criatura'
        : resolvedAnomaly
          ? 'anomalia'
          : revealedExistence || actualLevel === 5
            ? 'diplomacia'
            : 'ruinas',
      accentColor:
        outcomeTone === 'fracasso'
          ? '#fb7185'
          : outcomeTone === 'parcial'
            ? '#fbbf24'
            : '#34d399',
      starColor: currentSystem?.starColor ?? '#f59e0b',
      speciesName: speciesObj?.name ?? 'Bioma Nativo',
      factionName: factionObj?.name ?? 'Setor Livre',
      targetPlanetId: planet.id,
      targetPlanetName: planet.name,
      currentScene: {
        id: 'exploration_conclusion',
        narrativeText: narrativeSentences.join(' '),
        choices: [
          {
            id: 'A',
            label: 'Concluir exploração',
            hint: '',
            conclusionText: narrativeSentences.join(' '),
            effects: {},
          },
          {
            id: 'B',
            label: 'Retornar à órbita',
            hint: '',
            conclusionText: narrativeSentences.join(' '),
            effects: {},
          },
        ],
      },
      followUpScenes: {},
      phase: 'conclusion',
      lastChoiceLabel: `Descida exploratória em ${planet.name} (${planetTypeLabel})`,
      lastConclusionText: narrativeSentences.join(' '),
      appliedConsequences,
      customImageSrc,
      outcomeTone,
      isExplorationConclusion: true,
    });
  };

  const handleExtractGround = (planet: PlanetData, depositId: string) => {
    if (!campaign || !activeShip || !shipStats || !bonuses || !currentSystem) return;
    if (campaign.orbitingPlanetId !== planet.id) return;
    if (mining?.depositId === depositId && mining.planetId === planet.id) {
      setMining(null);
      notify('A extração parou. A nave volta à órbita.');
      return;
    }

    const dep = planet.deposits.find((d) => d.id === depositId);
    if (!dep || dep.remaining <= 0) {
      notify('Esse depósito já secou.');
      return;
    }
    const res = RESOURCES_BY_ID[dep.resourceId];
    if (!res) return;

    const combinedExtractorIds = [...activeShip.extractorIds, ...getCrewManualExtractorIds(campaign)];
    const shipMatchingExtractors = activeShip.extractorIds
      .map((id) => EXTRACTORS_BY_ID[id])
      .filter((ex) => ex && ex.extractionClass === res.extractionClass && ex.extractorScope === 'nave');
    if (shipMatchingExtractors.length === 0) {
      notify(`Instale um extrator de nave compatível para extrair ${res.name} (extratores manuais apenas potencializam).`);
      return;
    }

    const freeCargo = Math.max(0, shipStats.cargoCapacity - compartmentUsed(campaign, activeShip));
    if (freeCargo <= 0) {
      notify('O compartimento de carga está cheio. A nave não pousa.');
      return;
    }

    const totalRate = getEffectiveExtractorRate(
      combinedExtractorIds,
      res.extractionClass,
      bonuses.activeTechCategory,
      bonuses.minerRateMult,
      res.factionStyle
    );
    if (totalRate <= 0) {
      notify(`Capacidade de extração insuficiente para ${res.name}. Verifique os extratores da nave.`);
      return;
    }
    const actualLevel = getPlanetCurrentLevel(planet, campaign);
    const lic = getSystemExtractionLicenseStatus(currentSystem, actualLevel, campaign);
    const ctrlFacId = getPlanetControllingFaction(planet, campaign) ?? currentSystem.controllingFactionId;
    const isHostileOrWar = Boolean(
      actualLevel >= 3 &&
        ctrlFacId &&
        ((campaign.factionRenown[ctrlFacId] ?? 0) <= -30 || isAtWarWithPlayer(campaign, ctrlFacId))
    );
    const riskInfo = evaluatePlanetConditionRisk(
      planetForRisk(planet, campaign),
      getCrewSuitIds(campaign),
      bonuses.explorerBonus,
      bonuses.hazardResistBonus,
      {
        unlicensedLocalGarrison: actualLevel >= 3 && Boolean(ctrlFacId) && !lic.licensed && !isHostileOrWar,
        hostileMilitaryGarrison: isHostileOrWar,
        playerLifeFormId: SPECIES_BY_ID[campaign.chosenSpeciesId]?.lifeFormId,
      }
    );

    let revealExistence = false;
    let renownPenalty = 0;

    if (actualLevel === 2) {
      revealExistence = Math.random() < 0.72;
    } else if (actualLevel >= 3 && !lic.licensed) {
      renownPenalty = -8;
    }

    const riskGradeChance =
      riskInfo.planetRiskLabel === 'Extrema'
        ? 78
        : riskInfo.planetRiskLabel === 'Hostil'
        ? 58
        : riskInfo.planetRiskLabel === 'Adversa'
        ? 38
        : 18;
    const riskGradeBaseDmg =
      riskInfo.planetRiskLabel === 'Extrema'
        ? 24 + Math.random() * 12
        : riskInfo.planetRiskLabel === 'Hostil'
        ? 18 + Math.random() * 10
        : riskInfo.planetRiskLabel === 'Adversa'
        ? 12 + Math.random() * 8
        : 7 + Math.random() * 5;

    let envDamage = 0;
    if (riskInfo.damageMult > 0) {
      const envChancePct = Math.max(8, Math.min(95, riskGradeChance + riskInfo.riskBonusPct));
      if (Math.random() * 100 < envChancePct) {
        envDamage = Math.max(1, Math.round(riskGradeBaseDmg * riskInfo.damageMult * (bonuses.hazardDamageMult ?? 1)));
      }
    }

    const garrisonDetail = riskInfo.threatDetails.find(
      (d) => d.hazardType === 'guarnicao_militar' || d.hazardType === 'guarnicao_local'
    );
    const garrisonResidual = garrisonDetail ? 1 - garrisonDetail.reductionPct / 100 : 1;
    let enforcementDamage = 0;
    if (actualLevel === 2 && Math.random() < 0.55) {
      enforcementDamage = Math.max(1, Math.round((8 + Math.random() * 8) * (bonuses.hazardDamageMult ?? 1)));
    } else if (garrisonResidual > 0 && actualLevel >= 3 && (isHostileOrWar || !lic.licensed) && Math.random() < 0.68) {
      const baseGarrison = isHostileOrWar ? 20 + Math.random() * 14 : 14 + Math.random() * 10;
      enforcementDamage = Math.max(1, Math.round(baseGarrison * garrisonResidual * (bonuses.hazardDamageMult ?? 1)));
    }

    const rawDamage = envDamage + enforcementDamage;

    triggerLandingPulse(planet.id);
    soundEngine.playMiningPulse();
    if (rawDamage > 0) soundEngine.playAlert();

    setMining({
      planetId: planet.id,
      depositId,
      resourceId: res.id,
      ratePerSec: totalRate,
      progress: 0,
      surface: true,
      warmup: 1.6,
    });

    setCampaign((prev) => {
      if (!prev) return prev;
      const maxCrewHealth = 100 + Math.max(0, prev.healthPotency ?? 0);
      const nextCrewHealth = Math.max(0, Math.min(maxCrewHealth, (prev.crewHealth ?? 100) - rawDamage));
      const prevOv = prev.planetOverrides[planet.id] ?? {};
      const nextPlanetOverrides = revealExistence
        ? {
            ...prev.planetOverrides,
            [planet.id]: {
              ...prevOv,
              level: 3,
              techLevelOverride: 1 as const,
              evolvedNote: 'Existência revelada durante extração no solo (Nível 3 Baixa Tecnologia)',
            },
          }
        : prev.planetOverrides;

      const nextRenown =
        renownPenalty !== 0 && ctrlFacId
          ? {
              ...prev.factionRenown,
              [ctrlFacId]: (prev.factionRenown[ctrlFacId] ?? 0) + renownPenalty,
            }
          : prev.factionRenown;

      const parts = [`Pouso em ${planet.name}: extração de ${res.name} começa após a nave assentar.`];
      if (rawDamage > 0) parts.push(`-${rawDamage} de saúde da tripulação (${riskInfo.conditionLabel})`);
      if (renownPenalty !== 0) parts.push(`${renownPenalty} reputação (sem licença)`);
      if (revealExistence) parts.push('Existência revelada! Evoluiu para Nível 3');
      const msg = parts.join(' · ');
      notify(msg);

      return {
        ...prev,
        crewHealth: nextCrewHealth,
        planetOverrides: nextPlanetOverrides,
        factionRenown: nextRenown,
        logbook: [...prev.logbook, makeLog('exploracao', msg, prev.gameTimeSeconds)],
      };
    });

    window.setTimeout(() => {
      if (
        miningRef.current?.planetId === planet.id &&
        miningRef.current?.depositId === depositId
      ) {
        triggerNarrativeEvent('MINERANDO_SOLO', {
          planet,
          forceChancePct: 16.5,
          resumeMiningSession: miningRef.current,
        });
      }
    }, 300);
  };

  const handleRevealExistence = (planet: PlanetData) => {
    if (!campaign) return;
    const revealMain = campaign.missions.find(
      (m) =>
        m.status === 'aceita' &&
        m.type === 'missao_principal' &&
        m.mainMissionAction === 'contato_npc' &&
        !m.mainMissionActionDone &&
        m.targetPlanetId === planet.id
    );
    soundEngine.playScan();
    setCampaign((prev) => {
      if (!prev) return prev;
      const prevOv = prev.planetOverrides[planet.id] ?? {};
      const nextMissions = prev.missions.map((m) => {
        if (m.status !== 'aceita') return m;
        if (
          m.type === 'contato_nivel2' &&
          (m.targetPlanetId === planet.id || m.targetSystemId === prev.currentSystemId)
        ) {
          return { ...m, contactCompleted: true };
        }
        if (
          m.type === 'missao_principal' &&
          m.mainMissionAction === 'contato_npc' &&
          !m.mainMissionActionDone &&
          m.targetPlanetId === planet.id
        ) {
          return { ...m, mainMissionActionDone: true };
        }
        return m;
      });
      const msg = `Existência revelada em ${planet.name}! Civilização evoluiu para Nível 3 (baixa tecnologia).`;
      notify(msg);
      return {
        ...prev,
        missions: nextMissions,
        planetOverrides: {
          ...prev.planetOverrides,
          [planet.id]: {
            ...prevOv,
            level: 3,
            techLevelOverride: 1,
            evolvedNote: 'Evoluído para Nível 3 de baixa tecnologia após revelação',
          },
        },
        logbook: [...prev.logbook, makeLog('diplomacia', msg, prev.gameTimeSeconds)],
      };
    });
    if (revealMain) {
      openMainMissionForMission(revealMain, campaign);
    }
  };

  const handleBombardPlanet = (planet: PlanetData) => {
    if (!campaign || !activeShip || !currentSystem) return;
    const weapon = activeShip.weaponId ? WEAPONS_BY_ID[activeShip.weaponId] : null;
    if (!weapon || !weapon.canBombard) {
      notify('Requer arma de Bombardeio Orbital equipada!');
      return;
    }

    if (bombardWeaponCooldownRef.current > 0) {
      notify(`Arma de bombardeio recarregando: aguarde ${Math.ceil(bombardWeaponCooldownRef.current)}s.`);
      return;
    }

    const actualLevel = getPlanetCurrentLevel(planet, campaign);
    if (actualLevel < 2) {
      notify('Planeta já está em nível mínimo.');
      return;
    }

    // Trigger 60s bombardment weapon respawn cooldown & multi-explosion animation on planet
    bombardWeaponCooldownRef.current = 60;
    setBombardWeaponCooldownSec(60);
    triggerBombardPulse(planet.id);
    soundEngine.playAlert();

    const ctrlFacId = getPlanetControllingFaction(planet, campaign) ?? currentSystem.controllingFactionId;
    const planetTech = getEffectivePlanetTechLevel(planet, currentSystem, campaign);

    // Level 2: reduces level directly without ship defense; Level 3-5: chance to reduce + activates defense ships if not on 60s cooldown
    const reduceChance =
      actualLevel === 2
        ? 1.0
        : (actualLevel === 3 ? 0.72 : actualLevel === 4 ? 0.56 : 0.44) + weapon.attackLevel * 0.04;
    const levelReduced = Math.random() < reduceChance;
    const nextLevel = levelReduced ? Math.max(0, actualLevel - 1) : actualLevel;

    // Activate planetary defense ships on level 3+ ONLY if planet is not on its 60s cooldown
    let defenseLaunchedNow = false;
    if (actualLevel >= 3) {
      const currentDefenseCd = planetDefenseCooldownsRef.current[planet.id] ?? 0;
      if (currentDefenseCd <= 0) {
        const defFacId = ctrlFacId ?? FACTIONS[0].id;
        const shipCount = actualLevel === 5 ? 4 : actualLevel === 4 ? 3 : 2;
        const defenseTech = Math.max(planetTech, actualLevel - 1);
        const defenseWave = buildEnemyWave(
          defFacId,
          shipCount,
          defenseTech,
          campaign.playerPos,
          'Defesa Planetária',
          { isElite: actualLevel >= 5 }
        );
        setActiveEnemies((prev) => [...prev, ...defenseWave]);
        setPlanetDefenseTimer(planet.id, 60);
        defenseLaunchedNow = true;
      }
    }

    const willCollapse =
      Boolean(currentSystem.controllingFactionId) &&
      currentSystem.planets.every((pl) => {
        const lv = pl.id === planet.id ? nextLevel : campaign.planetOverrides[pl.id]?.level ?? pl.level;
        return lv <= 1;
      });
    const hasMatchingMission = campaign.missions.some(
      (m) =>
        m.status === 'aceita' &&
        m.type === 'guerra' &&
        m.warKind === 'bombardeio' &&
        !m.bombardCompleted &&
        (m.targetPlanetId ? m.targetPlanetId === planet.id : m.targetSystemId === currentSystem.id)
    );
    const mainMsg = willCollapse
      ? `Bombardeio devastador! ${currentSystem.name} perdeu todo o controle de facção e virou Espaço Selvagem!`
      : levelReduced
      ? `O bombardeio em ${planet.name} derruba a civilização para o nível ${nextLevel}.${defenseLaunchedNow ? ' A defesa local sobe.' : ''}`
      : `O bombardeio em ${planet.name} encontra os escudos continentais. A civilização segue no nível ${actualLevel}.${defenseLaunchedNow ? ' A defesa local sobe.' : ''}`;

    setCampaign((prev) => {
      if (!prev) return prev;
      const prevOv = prev.planetOverrides[planet.id] ?? {};
      const nextPlanetOverrides: PlayerCampaignState['planetOverrides'] = {
        ...prev.planetOverrides,
        [planet.id]: {
          ...prevOv,
          level: nextLevel,
          techLevelOverride: nextLevel <= 2 ? undefined : prevOv.techLevelOverride,
          evolvedNote: levelReduced
            ? `Bombardeio orbital reduziu infraestrutura para Nível ${nextLevel}`
            : prevOv.evolvedNote,
        },
      };

      const nextSystemOwners = { ...prev.systemOwnerOverrides };
      const nextWarHistory = [...prev.warHistory];
      const nextLogs = [...prev.logbook];
      const renownDelta = actualLevel >= 3 ? -35 : -15;
      const nextRenown = ctrlFacId
        ? {
            ...prev.factionRenown,
            [ctrlFacId]: (prev.factionRenown[ctrlFacId] ?? 0) + renownDelta,
          }
        : prev.factionRenown;

      // Check if ALL planets in currentSystem are now level 0 or 1 -> collapse system to Wild Space!
      const allReducedToZeroOrOne = currentSystem.planets.every((pl) => {
        const lv = pl.id === planet.id ? nextLevel : nextPlanetOverrides[pl.id]?.level ?? pl.level;
        return lv <= 1;
      });

      if (allReducedToZeroOrOne && currentSystem.controllingFactionId) {
        nextSystemOwners[currentSystem.id] = WILD_SYSTEM_SENTINEL;
        for (const pl of currentSystem.planets) {
          nextPlanetOverrides[pl.id] = {
            ...(nextPlanetOverrides[pl.id] ?? {}),
            factionId: WILD_SYSTEM_SENTINEL,
          };
        }
        const collapseMsg = `Todos os mundos de ${currentSystem.name} foram reduzidos a Nível 0–1! O sistema tornou-se Espaço Selvagem sem facção.`;
        nextWarHistory.unshift({
          id: `wh_col_${Date.now()}`,
          cycle: prev.galacticCycle,
          kind: 'batalha',
          text: collapseMsg,
        });
        nextLogs.push(makeLog('combate', collapseMsg, prev.gameTimeSeconds));
      }

      const nextMissions = prev.missions.map((m) => {
        if (
          m.status === 'aceita' &&
          m.type === 'guerra' &&
          m.warKind === 'bombardeio' &&
          !m.bombardCompleted &&
          (m.targetPlanetId ? m.targetPlanetId === planet.id : m.targetSystemId === currentSystem.id)
        ) {
          return { ...m, bombardCompleted: true };
        }
        return m;
      });

      nextLogs.push(makeLog('combate', mainMsg, prev.gameTimeSeconds));

      return {
        ...prev,
        missions: nextMissions,
        planetOverrides: nextPlanetOverrides,
        systemOwnerOverrides: nextSystemOwners,
        factionRenown: nextRenown,
        warHistory: nextWarHistory.slice(0, 60),
        logbook: nextLogs,
      };
    });

    notify(hasMatchingMission ? `${mainMsg} Missão de bombardeio cumprida!` : mainMsg);
  };

  const handleBuyExtractionLicense = () => {
    if (!campaign || !currentSystem) return;
    const maxPlanetLevel = currentSystem.planets.reduce(
      (m, p) => Math.max(m, getPlanetCurrentLevel(p, campaign)),
      0
    );
    const lic = getSystemExtractionLicenseStatus(currentSystem, Math.max(3, maxPlanetLevel), campaign);
    if (lic.licensed || !lic.canBuy || campaign.credits < lic.buyCost) return;

    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        credits: prev.credits - lic.buyCost,
        systemExtractionLicenses: prev.systemExtractionLicenses.includes(currentSystem.id)
          ? prev.systemExtractionLicenses
          : [...prev.systemExtractionLicenses, currentSystem.id],
        logbook: [
          ...prev.logbook,
          makeLog(
            'comercio',
            `Licença de extração adquirida para o sistema ${currentSystem.name} (-${lic.buyCost} cr).`,
            prev.gameTimeSeconds
          ),
        ],
      };
    });
    notify(`Licença de extração ativa em ${currentSystem.name}!`);
  };

  const handleCreateHeadquarters = (planet: PlanetData, targetFactionId: string) => {
    if (!campaign || !currentSystem) return;
    if (currentSystem.controllingFactionId) return;
    const actualLevel = getPlanetCurrentLevel(planet, campaign);
    if (actualLevel !== 3) return;

    const renown = campaign.factionRenown[targetFactionId] ?? 0;
    const isHonored = renown >= 80 || campaign.formalAlliances.includes(targetFactionId);
    if (!isHonored) {
      notify('Você precisa ser Honrado (80+ Reputação) com a facção escolhida.');
      return;
    }
    const missingRes = HEADQUARTERS_COST.resources.find(
      (r) => (campaign.cargo.find((c) => c.resourceId === r.resourceId)?.qty ?? 0) < r.qty
    );
    if (missingRes) {
      const already = (campaign.pendingHeadquarters ?? []).some((entry) => entry.planetId === planet.id);
      if (!already) {
        soundEngine.playClick();
        setCampaign((prev) => {
          if (!prev) return prev;
          const rest = (prev.pendingHeadquarters ?? []).filter((entry) => entry.planetId !== planet.id);
          return {
            ...prev,
            pendingHeadquarters: [
              ...rest,
              { planetId: planet.id, systemId: currentSystem.id, factionId: targetFactionId },
            ],
            logbook: [
              ...prev.logbook,
              makeLog(
                'diplomacia',
                `Sede iniciada em ${planet.name}. O comércio passa a marcar os recursos que ainda faltam.`,
                prev.gameTimeSeconds
              ),
            ],
          };
        });
      }
      const missingName = RESOURCES_BY_ID[missingRes.resourceId]?.name ?? 'um recurso';
      notify(
        already
          ? `A sede em ${planet.name} já está iniciada. Ainda falta ${missingName}.`
          : `Sede iniciada em ${planet.name}. O comércio marca em dourado o que ainda falta, começando por ${missingName}.`
      );
      return;
    }
    if (campaign.credits < HEADQUARTERS_COST.credits) {
      notify('Créditos insuficientes para fundar a sede.');
      return;
    }

    const fac = FACTIONS_BY_ID[targetFactionId];
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      let nextCargo = prev.cargo;
      for (const req of HEADQUARTERS_COST.resources) {
        nextCargo = removeCargoItem(nextCargo, req.resourceId, req.qty);
      }

      const prevOv = prev.planetOverrides[planet.id] ?? {};
      const msg = `A sede se ergue em ${planet.name}. ${fac?.name ?? targetFactionId} assume ${currentSystem.name}.`;
      notify(msg);

      return {
        ...prev,
        credits: prev.credits - HEADQUARTERS_COST.credits,
        cargo: nextCargo,
        pendingHeadquarters: (prev.pendingHeadquarters ?? []).filter((entry) => entry.planetId !== planet.id),
        systemOwnerOverrides: {
          ...prev.systemOwnerOverrides,
          [currentSystem.id]: targetFactionId,
        },
        planetOverrides: {
          ...prev.planetOverrides,
          [planet.id]: {
            ...prevOv,
            level: 4,
            techLevelOverride: 4,
            factionId: targetFactionId,
            evolvedNote: `Sede regional estabelecida para ${fac?.name ?? targetFactionId}`,
          },
        },
        factionRenown: {
          ...prev.factionRenown,
          [targetFactionId]: (prev.factionRenown[targetFactionId] ?? 0) + 15,
        },
        warHistory: [
          {
            id: `wh_hq_${Date.now()}`,
            cycle: prev.galacticCycle,
            kind: 'colonizacao' as const,
            text: msg,
          },
          ...prev.warHistory,
        ].slice(0, 60),
        logbook: [...prev.logbook, makeLog('diplomacia', msg, prev.gameTimeSeconds)],
      };
    });
  };

  const handleColonizePlanet = (planet: PlanetData) => {
    if (!campaign) return;
    if (campaign.credits < COLONY_COST.credits) {
      notify(`Créditos insuficientes para construir colônia (${COLONY_COST.credits.toLocaleString('pt-BR')} cr).`);
      return;
    }
    const missingRes = COLONY_COST.resources.find(
      (req) => (campaign.cargo.find((c) => c.resourceId === req.resourceId)?.qty ?? 0) < req.qty
    );
    if (missingRes) {
      const resName = RESOURCES_BY_ID[missingRes.resourceId]?.name ?? missingRes.resourceId;
      notify(`Recursos insuficientes no compartimento de carga para construir colônia (falta ${resName}).`);
      return;
    }
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      let nextCargo = prev.cargo;
      for (const req of COLONY_COST.resources) {
        nextCargo = removeCargoItem(nextCargo, req.resourceId, req.qty);
      }
      return {
        ...prev,
        credits: prev.credits - COLONY_COST.credits,
        cargo: nextCargo,
        planetOverrides: {
          ...prev.planetOverrides,
          [planet.id]: {
            ...(prev.planetOverrides[planet.id] ?? {}),
            level: 3,
            colonizedByPlayer: true,
            factionId: prev.chosenFactionId,
          },
        },
        factionRenown: {
          ...prev.factionRenown,
          [prev.chosenFactionId]: (prev.factionRenown[prev.chosenFactionId] ?? 0) + 18,
        },
        logbook: [
          ...prev.logbook,
          makeLog('exploracao', `Posto colonial fundado em ${planet.name}! Nível elevado para 3.`, prev.gameTimeSeconds),
        ],
      };
    });
    notify(`Colônia fundada em ${planet.name}! Mercado e estaleiro locais agora disponíveis.`);
  };

  const handlePlanetDevastated = (planetId: string, causeLabel: string) => {
    if (!currentSystem) return;
    const planet = currentSystem.planets.find((p) => p.id === planetId);
    if (!planet) return;

    if (mining && planet.deposits.some((d) => d.id === mining.depositId)) {
      setMining(null);
    }

    let alreadyDestroyed = false;
    setCampaign((prev) => {
      if (!prev) return prev;
      const curLv = prev.planetOverrides[planetId]?.level ?? planet.level;
      if (curLv === -1) {
        alreadyDestroyed = true;
        return prev;
      }

      const prevOv = prev.planetOverrides[planetId] ?? {};
      const nextPlanetOverrides: PlayerCampaignState['planetOverrides'] = {
        ...prev.planetOverrides,
        [planetId]: {
          ...prevOv,
          level: -1,
          typeCodeOverride: 'TX31',
          techLevelOverride: undefined,
          factionId: WILD_SYSTEM_SENTINEL,
          colonizedByPlayer: false,
          evolvedNote: `Devastado por ${causeLabel}`,
        },
      };

      const nextSystemOwners = { ...prev.systemOwnerOverrides };
      const nextWarHistory = [...prev.warHistory];
      const nextLogs = [
        ...prev.logbook,
        makeLog(
          'combate',
          `Cataclismo em ${planet.name}. ${causeLabel} deixa a crosta em brasa. O mundo queima.`,
          prev.gameTimeSeconds
        ),
      ];

      const allReducedToZeroOrOne = currentSystem.planets.every((pl) => {
        const lv = pl.id === planetId ? -1 : nextPlanetOverrides[pl.id]?.level ?? pl.level;
        return lv <= 1;
      });
      if (allReducedToZeroOrOne && currentSystem.controllingFactionId && nextSystemOwners[currentSystem.id] !== WILD_SYSTEM_SENTINEL) {
        nextSystemOwners[currentSystem.id] = WILD_SYSTEM_SENTINEL;
        for (const pl of currentSystem.planets) {
          nextPlanetOverrides[pl.id] = {
            ...(nextPlanetOverrides[pl.id] ?? {}),
            factionId: WILD_SYSTEM_SENTINEL,
          };
        }
        const collapseMsg = `Após a devastação de ${planet.name}, ${currentSystem.name} perdeu toda infraestrutura civil e tornou-se Espaço Selvagem.`;
        nextWarHistory.unshift({
          id: `wh_cat_${Date.now()}`,
          cycle: prev.galacticCycle,
          kind: 'batalha',
          text: collapseMsg,
        });
        nextLogs.push(makeLog('diplomacia', collapseMsg, prev.gameTimeSeconds));
      }

      const nextMissions = prev.missions.map((m) =>
        m.status === 'aceita' &&
        m.type === 'guerra' &&
        m.warKind === 'bombardeio' &&
        !m.bombardCompleted &&
        (m.targetPlanetId ? m.targetPlanetId === planetId : m.targetSystemId === currentSystem.id)
          ? { ...m, bombardCompleted: true }
          : m
      );

      return {
        ...prev,
        missions: nextMissions,
        planetOverrides: nextPlanetOverrides,
        systemOwnerOverrides: nextSystemOwners,
        warHistory: nextWarHistory.slice(0, 60),
        logbook: nextLogs,
      };
    });

    const completedBombardMission = campaign?.missions.find(
      (m) =>
        m.status === 'aceita' &&
        m.type === 'guerra' &&
        m.warKind === 'bombardeio' &&
        !m.bombardCompleted &&
        (m.targetPlanetId ? m.targetPlanetId === planetId : m.targetSystemId === currentSystem.id)
    );
    if (completedBombardMission) {
      notify(
        `Etapa concluída, clique em Avançar Etapa! (${causeLabel} deixa ${planet.name} em brasa)`,
        buildMissionAction(completedBombardMission.id)
      );
    } else if (!alreadyDestroyed) {
      notify(`Cataclismo. ${causeLabel} deixa ${planet.name} em brasa.`);
    }
  };

  const handleInteractPhenomenon = (phen: SystemPhenomenon) => {
    if (!campaign || !shipStats) return;
    if (atPhenomenonId !== phen.id) {
      notify('Viaje até o local do fenômeno para minerar ou interagir.');
      return;
    }
    const remaining = campaign.phenomenonCooldowns[phen.id] ?? phen.remaining;
    if (remaining <= 0) return;

    soundEngine.playMiningPulse();
    const collected = phen.kind === 'destrocos_nave' ? 1 : Math.min(8, remaining);
    const attemptQty = phen.kind === 'destrocos_nave' ? 4 : collected;
    const lootCr = phen.kind === 'destrocos_nave' ? phen.lootCredits ?? 280 : 0;
    const resDef = phen.resourceId ? RESOURCES_BY_ID[phen.resourceId] : undefined;
    const cargoAddPreview = phen.resourceId
      ? addCargoItem(campaign.cargo, phen.resourceId, attemptQty, 0, shipStats.cargoCapacity, campaign)
      : { nextCargo: campaign.cargo, added: 0 };

    // Meteor Field mining has hull damage risk mitigated by Pilot crew skill
    let meteorDamageTaken = 0;
    let meteorHitMsg = '';
    if (phen.kind === 'campo_meteoros') {
      const hasSup = campaign.supplies > 0;
      const effRatio = crewHealthRatio(campaign) * computeCrewHarmony(campaign).efficiencyMult;
      const navSkill = getEffectiveRoleSkill(campaign.crew, 'piloto_navegador', hasSup, effRatio);
      const combatSkill = getEffectiveRoleSkill(campaign.crew, 'piloto_combate', hasSup, effRatio);
      const pilotMitigationPct = Math.min(34, Math.round(navSkill * 0.28 + combatSkill * 0.18));
      const damageChancePct = Math.max(8, 42 - pilotMitigationPct);
      if (Math.random() * 100 < damageChancePct) {
        meteorDamageTaken = 14 + Math.round(Math.random() * 14);
      }
    }

    const rewardParts: string[] = [];
    if (lootCr > 0) rewardParts.push(`+${lootCr} cr`);
    if (resDef) {
      if (cargoAddPreview.added > 0) {
        rewardParts.push(`+${cargoAddPreview.added}x ${resDef.name} (${RARITY_STYLES[resDef.rarity].label})`);
      } else {
        rewardParts.push(`${resDef.name} descartado (compartimento cheio)`);
      }
    }
    const rewardSummary = rewardParts.length > 0 ? rewardParts.join(' · ') : 'dados coletados';

    setCampaign((prev) => {
      if (!prev) return prev;
      const ship = prev.ships.find((s) => s.uid === prev.activeShipUid) ?? prev.ships[0];
      const st = computeShipDerivedStats(ship, computeCrewBonuses(prev));

      let nextShips = prev.ships;
      if (meteorDamageTaken > 0) {
        const dmgRes = applyShipDamageState(prev.ships, ship.uid, st.maxShield, st.armor, meteorDamageTaken);
        nextShips = dmgRes.nextShips;
        if (dmgRes.destroyed) {
          setHullDestroyedModal(true);
        }
        meteorHitMsg = ` Impacto de fragmento! (-${dmgRes.hullLost} casco / -${dmgRes.shieldLost} escudo)`;
      }

      const nextCargo = phen.resourceId
        ? addCargoItem(prev.cargo, phen.resourceId, attemptQty, 0, st.cargoCapacity, prev).nextCargo
        : prev.cargo;
      const nextMissions =
        phen.hasSurvivors
          ? prev.missions.map((m) =>
              m.status === 'aceita' && m.type === 'resgate_escolta' && m.targetSystemId === prev.currentSystemId
                ? { ...m, rescueCompleted: true }
                : m
            )
          : prev.missions;

      return {
        ...prev,
        ships: nextShips,
        credits: prev.credits + lootCr,
        cargo: nextCargo,
        missions: nextMissions,
        phenomenonCooldowns: {
          ...prev.phenomenonCooldowns,
          [phen.id]: Math.max(0, remaining - collected),
        },
        logbook: [
          ...prev.logbook,
          makeLog(
            meteorDamageTaken > 0 ? 'combate' : 'exploracao',
            `${phen.name}: ${rewardSummary}.${meteorHitMsg}`,
            prev.gameTimeSeconds
          ),
        ],
      };
    });

    if (meteorDamageTaken > 0) {
      notify(`${phen.name}: ${rewardSummary}, mas um meteoro atingiu o casco! (-${meteorDamageTaken} dano bruto)`);
    } else {
      notify(`${phen.name}: ${rewardSummary}!`);
    }
  };

  // Economy, Equipment, Shipyard & Crew Handlers
  const handleBuyResource = (
    resourceId: string,
    qty: number,
    unitPrice: number,
    isPlanetaryMarket = false
  ) => {
    if (!campaign || !shipStats) return;
    const res = RESOURCES_BY_ID[resourceId];
    const planetId = isPlanetaryMarket ? campaign.orbitingPlanetId : null;

    let buyQty = Math.max(0, Math.floor(qty));
    if (buyQty <= 0) return;

    const orbPlBuy =
      isPlanetaryMarket && planetId && currentSystem
        ? currentSystem.planets.find((p) => p.id === planetId) ?? null
        : null;
    const ctrlFacBuy = orbPlBuy
      ? getPlanetControllingFaction(orbPlBuy, campaign) ?? currentSystem?.controllingFactionId ?? null
      : null;
    const crisisBuyFx = getCrisisEffects(ctrlFacBuy ? getFactionCrisisIndex(ctrlFacBuy, campaign) : 0);

    if (isPlanetaryMarket && planetId && currentSystem && res) {
      const purchased = campaign.planetPurchases?.[planetId]?.[resourceId] ?? 0;
      const availableStock = planetResourceRemainingStock(
        resourceId,
        res.rarity,
        planetId,
        currentSystem.planets,
        purchased,
        crisisBuyFx.productionMult
      );
      if (availableStock <= 0) {
        notify(`Estoque de ${res.name} esgotado neste planeta.`);
        return;
      }
      buyQty = Math.min(buyQty, availableStock);
    }

    const total = unitPrice * buyQty;
    if (campaign.credits < total) return;
    const curTotal = compartmentUsed(campaign, activeShip);
    if (curTotal + buyQty > shipStats.cargoCapacity) {
      notify('O compartimento de carga não tem espaço.');
      return;
    }
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      let finalQty = buyQty;
      if (isPlanetaryMarket && planetId && currentSystem && res) {
        const prevPurchased = prev.planetPurchases?.[planetId]?.[resourceId] ?? 0;
        const prevAvail = planetResourceRemainingStock(
          resourceId,
          res.rarity,
          planetId,
          currentSystem.planets,
          prevPurchased,
          crisisBuyFx.productionMult
        );
        finalQty = Math.min(finalQty, prevAvail);
      }
      if (finalQty <= 0) return prev;
      const finalTotal = unitPrice * finalQty;
      if (prev.credits < finalTotal) return prev;

      const ship = prev.ships.find((s) => s.uid === prev.activeShipUid) ?? prev.ships[0];
      const maxCargo = ship
        ? computeShipDerivedStats(ship, computeCrewBonuses(prev)).cargoCapacity
        : shipStats.cargoCapacity;
      if (compartmentUsed(prev, ship) + finalQty > maxCargo) return prev;

      const nextPurchases = isPlanetaryMarket && planetId
        ? {
            ...(prev.planetPurchases ?? {}),
            [planetId]: {
              ...(prev.planetPurchases?.[planetId] ?? {}),
              [resourceId]: (prev.planetPurchases?.[planetId]?.[resourceId] ?? 0) + finalQty,
            },
          }
        : prev.planetPurchases;

      return {
        ...prev,
        credits: prev.credits - finalTotal,
        cargo: addCargoItem(prev.cargo, resourceId, finalQty, unitPrice, maxCargo, prev).nextCargo,
        planetPurchases: nextPurchases,
      };
    });
  };

  const handleSellResource = (resourceId: string, qty: number) => {
    if (!campaign || !currentSystem) return;
    const res = RESOURCES_BY_ID[resourceId];
    if (!res || qty <= 0) return;
    const held = campaign.cargo.find((entry) => entry.resourceId === resourceId)?.qty ?? 0;
    const sellQty = Math.min(qty, held);
    if (sellQty <= 0) return;
    const planetId = campaign.orbitingPlanetId;
    const orbPl = planetId ? currentSystem.planets.find((p) => p.id === planetId) ?? null : null;
    const ctrlFacId = orbPl
      ? getPlanetControllingFaction(orbPl, campaign) ?? currentSystem.controllingFactionId
      : currentSystem.controllingFactionId;
    const isFixedColonia = Boolean(ctrlFacId && campaign.vassals?.[ctrlFacId]?.statute === 'colonia');
    const isFedActive = Boolean(campaign.galacticFederationActive);
    const effectiveConflictLevel = isFixedColonia || isFedActive ? 0 : (currentSystem.conflictLevel ?? 0);
    const crisisFx = getCrisisEffects(ctrlFacId ? getFactionCrisisIndex(ctrlFacId, campaign) : 0);
    const fedSellBonus = isFedActive ? 0.15 : 0;

    const band = resourceSupplyBand(resourceId, planetId, currentSystem.planets);
    const already = planetId ? campaign.planetSales?.[planetId]?.[resourceId] ?? 0 : 0;
    const resAffinityBonus = res.factionStyle === bonuses?.activeTechCategory ? TECH_SYNERGY_BONUS.resourceSellPct : 0;
    const tradeBonus = (bonuses?.tradePriceBonus ?? 0) + resAffinityBonus + fedSellBonus;
    const rawQuote = quoteSale(res.basePrice, band, tradeBonus, already, sellQty, Boolean(planetId), effectiveConflictLevel);
    const total = Math.max(sellQty, Math.round(rawQuote.total * crisisFx.exportMult));
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      const nextSales = { ...(prev.planetSales ?? {}) };
      if (planetId) {
        const bucket = { ...(nextSales[planetId] ?? {}) };
        bucket[resourceId] = (bucket[resourceId] ?? 0) + sellQty;
        nextSales[planetId] = bucket;
      }
      return {
        ...prev,
        credits: prev.credits + total,
        cargo: removeCargoItem(prev.cargo, resourceId, sellQty),
        planetSales: nextSales,
      };
    });
    notify(`Vendido ${sellQty} ${res.name} por ${total} créditos.`);
  };

  const handleSellEncounterResource = (resourceId: string, qty: number, unitPrice: number) => {
    if (!campaign || qty <= 0 || unitPrice <= 0) return;
    const res = RESOURCES_BY_ID[resourceId];
    if (!res) return;
    const held = campaign.cargo.find((entry) => entry.resourceId === resourceId)?.qty ?? 0;
    const sellQty = Math.min(qty, held);
    if (sellQty <= 0) return;
    const total = unitPrice * sellQty;
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      const still = prev.cargo.find((entry) => entry.resourceId === resourceId)?.qty ?? 0;
      const paidQty = Math.min(sellQty, still);
      if (paidQty <= 0) return prev;
      return {
        ...prev,
        credits: prev.credits + unitPrice * paidQty,
        cargo: removeCargoItem(prev.cargo, resourceId, paidQty),
        logbook: [
          ...prev.logbook,
          makeLog(
            'comercio',
            `Vendido ${paidQty} ${res.name} no encontro por ${unitPrice * paidQty} créditos.`,
            prev.gameTimeSeconds
          ),
        ],
      };
    });
    notify(`Vendido ${sellQty} ${res.name} por ${total} créditos.`);
  };

  const handleSellEncounterGear = (
    category: EncounterGearCategory,
    itemId: string,
    slotIndex: number,
    price: number,
    source?: 'ship' | 'crew',
    crewUid?: string
  ) => {
    if (!campaign || price <= 0) return;
    const meta = getEquipmentMeta(category, itemId);
    if (source === 'crew' || category === 'suit') {
      const list = campaign.crewEquipment ?? [];
      const targetIdx = crewUid
        ? list.findIndex((entry) => entry.uid === crewUid && entry.itemId === itemId)
        : list.findIndex((entry, idx) => idx === slotIndex && entry.itemId === itemId);
      if (targetIdx < 0) return;
      soundEngine.playClick();
      setCampaign((prev) => {
        if (!prev) return prev;
        const curList = prev.crewEquipment ?? [];
        const removeIdx = crewUid
          ? curList.findIndex((entry) => entry.uid === crewUid && entry.itemId === itemId)
          : curList.findIndex((entry, idx) => idx === slotIndex && entry.itemId === itemId);
        if (removeIdx < 0) return prev;
        return {
          ...prev,
          crewEquipment: curList.filter((_, idx) => idx !== removeIdx),
          credits: prev.credits + price,
          logbook: [
            ...prev.logbook,
            makeLog('comercio', `${meta.name} vendido no encontro por ${price} créditos.`, prev.gameTimeSeconds),
          ],
        };
      });
      notify(`${meta.name} vendido por ${price} créditos.`);
      return;
    }

    const ship = campaign.ships.find((entry) => entry.uid === campaign.activeShipUid) ?? campaign.ships[0];
    if (!ship || !detachInstalledGear(ship, category, itemId, slotIndex)) return;
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      const current = prev.ships.find((entry) => entry.uid === prev.activeShipUid) ?? prev.ships[0];
      if (!current) return prev;
      const detached = detachInstalledGear(current, category, itemId, slotIndex);
      if (!detached) return prev;
      return {
        ...prev,
        ships: prev.ships.map((entry) => (entry.uid === current.uid ? detached.ship : entry)),
        credits: prev.credits + price,
        logbook: [
          ...prev.logbook,
          makeLog('comercio', `${meta.name} vendido no encontro por ${price} créditos.`, prev.gameTimeSeconds),
        ],
      };
    });
    notify(`${meta.name} vendido por ${price} créditos.`);
  };

  const handleBuyConsumable = (consumableId: string, price: number) => {
    if (!campaign || !activeShip || !shipStats || campaign.credits < price) return;
    const def = CONSUMABLES_BY_ID[consumableId];
    if (!def) return;
    const planetId = campaign.orbitingPlanetId;
    const orbPlanet = planetId && currentSystem ? currentSystem.planets.find((p) => p.id === planetId) : null;
    const planetTech = orbPlanet && currentSystem ? getEffectivePlanetTechLevel(orbPlanet, currentSystem, campaign) : 1;
    const stockKey = consumableStockKey(consumableId);
    if (planetId) {
      const purchased = campaign.planetPurchases?.[planetId]?.[stockKey] ?? 0;
      const avail = planetConsumableRemainingStock(def.rarity ?? 'comum', planetTech, purchased);
      if (avail <= 0) {
        notify(`Estoque de ${def.name} esgotado neste planeta.`);
        return;
      }
    }
    if (compartmentUsed(campaign, activeShip) + 1 > shipStats.cargoCapacity) {
      notify('O compartimento de carga não tem espaço.');
      return;
    }
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      if (prev.credits < price) return prev;
      const curPlanetId = prev.orbitingPlanetId;
      if (curPlanetId && currentSystem) {
        const curPl = currentSystem.planets.find((p) => p.id === curPlanetId);
        const curTech = curPl ? getEffectivePlanetTechLevel(curPl, currentSystem, prev) : 1;
        const prevPurchased = prev.planetPurchases?.[curPlanetId]?.[stockKey] ?? 0;
        if (planetConsumableRemainingStock(def.rarity ?? 'comum', curTech, prevPurchased) <= 0) {
          return prev;
        }
      }
      const nextPurchases = curPlanetId
        ? {
            ...(prev.planetPurchases ?? {}),
            [curPlanetId]: {
              ...(prev.planetPurchases?.[curPlanetId] ?? {}),
              [stockKey]: (prev.planetPurchases?.[curPlanetId]?.[stockKey] ?? 0) + 1,
            },
          }
        : prev.planetPurchases;
      return {
        ...prev,
        credits: prev.credits - price,
        consumables: {
          ...prev.consumables,
          [consumableId]: (prev.consumables[consumableId] ?? 0) + 1,
        },
        planetPurchases: nextPurchases,
      };
    });
    notify(`${def.name} foi para o compartimento de carga.`);
  };

  const handleSellConsumable = (consumableId: string, qty: number, unitPrice: number) => {
    if (!campaign || qty <= 0 || unitPrice <= 0) return;
    const def = CONSUMABLES_BY_ID[consumableId];
    if (!def) return;
    const held = campaign.consumables?.[consumableId] ?? 0;
    const sellQty = Math.min(qty, held);
    if (sellQty <= 0) return;
    const total = unitPrice * sellQty;
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      const still = prev.consumables?.[consumableId] ?? 0;
      const paidQty = Math.min(sellQty, still);
      if (paidQty <= 0) return prev;
      const nextConsumables = { ...(prev.consumables ?? {}) };
      const left = still - paidQty;
      if (left <= 0) delete nextConsumables[consumableId];
      else nextConsumables[consumableId] = left;
      return {
        ...prev,
        credits: prev.credits + unitPrice * paidQty,
        consumables: nextConsumables,
        logbook: [
          ...prev.logbook,
          makeLog(
            'comercio',
            `Vendido ${paidQty}× ${def.name} por ${(unitPrice * paidQty).toLocaleString('pt-BR')} créditos.`,
            prev.gameTimeSeconds
          ),
        ],
      };
    });
    notify(`Vendido ${sellQty}× ${def.name} por ${total.toLocaleString('pt-BR')} créditos.`);
  };

  const applyInstantCombatBlast = (damageAll: number, stripShieldPct: number, actionLabel: string) => {
    if (!currentSystem || enemiesRef.current.length === 0) return;
    setCombatBlastPulse({
      nonce: ++combatBlastNonceRef.current,
      damageAll,
      stripShieldPct,
      label: actionLabel,
    });
    soundEngine.playWeapon('plasma');
  };

  const handleUseConsumable = (consumableId: string, source: 'compartimento' | 'cofre' = 'compartimento') => {
    if (!campaign || !activeShip || !shipStats || !bonuses) return;
    const vaultKits = normalizeFactionVault(campaign.factionVault).consumables;
    const count = source === 'cofre' ? (vaultKits[consumableId] ?? 0) : (campaign.consumables[consumableId] ?? 0);
    if (count <= 0) return;
    const def = CONSUMABLES_BY_ID[consumableId];
    if (!def) return;

    const hasTechAffinity = def.factionStyle === bonuses.activeTechCategory;
    const techMult = hasTechAffinity ? 1 + TECH_SYNERGY_BONUS.consumablePct : 1;
    const totalConsumableMult = techMult * (bonuses.consumableMult ?? 1);

    if (def.kind === 'combustivel' && campaign.fuel >= shipStats.fuelCapacity - 0.05) {
      notify('Tanque de combustível já está cheio.');
      return;
    }
    if (def.kind === 'reparo' && activeShip.currentHull >= shipStats.maxHull - 0.05) {
      notify('Casco da nave já está em 100%.');
      return;
    }
    if (def.kind === 'escudo_desc') {
      if (shipStats.maxShield <= 0) {
        notify('Esta nave não possui módulo de escudo equipado.');
        return;
      }
      if (activeShip.currentShield >= shipStats.maxShield - 0.05) {
        notify('Escudo já está totalmente carregado.');
        return;
      }
    }
    if (def.kind === 'sonda') {
      if (!currentSystem) return;
      const unscanned = currentSystem.planets.filter((p) => !campaign.scannedPlanetIds.includes(p.id));
      if (unscanned.length === 0) {
        notify('Todos os planetas deste sistema já estão escaneados — sonda preservada.');
        return;
      }
    }
    if (def.combatEffect?.damageAllEnemies) {
      if (damageItemCooldownRef.current > 0) {
        notify(`Itens de dano em recarga: aguarde ${Math.ceil(damageItemCooldownRef.current)}s.`);
        return;
      }
      const fx = def.combatEffect;
      const cmp = def.campaignEffect;
      const combatDmgOnly = Boolean(fx?.damageAllEnemies && !fx.hullHeal && !fx.shieldRestore && !cmp);
      if (combatDmgOnly && activeEnemies.length === 0) {
        notify(`${def.name} só pode ser disparado durante um combate ativo.`);
        return;
      }
    }
    if (
      def.kind === 'saude' ||
      def.kind === 'oxigenio' ||
      def.kind === 'antidoto' ||
      def.campaignEffect?.healthGain ||
      def.campaignEffect?.healthPotency
    ) {
      const maxNow = 100 + Math.max(0, campaign.healthPotency ?? 0);
      const gain =
        def.campaignEffect?.healthGain ??
        (def.kind === 'saude' || def.kind === 'oxigenio' || def.kind === 'antidoto' ? def.amount : 0);
      const potency = def.campaignEffect?.healthPotency ?? 0;
      if ((campaign.crewHealth ?? 100) >= maxNow - 0.05 && potency <= 0 && gain > 0) {
        notify('A saúde da tripulação já está no teto.');
        return;
      }
    }

    const probeTargets =
      def.kind === 'sonda' && currentSystem
        ? currentSystem.planets
            .filter((p) => !campaign.scannedPlanetIds.includes(p.id))
            .slice(0, hasTechAffinity ? 2 : 1)
        : [];

    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      let nextFuel = prev.fuel;
      let nextSupplies = prev.supplies;
      let nextShips = prev.ships;
      let nextCrewHealth = prev.crewHealth ?? 100;
      let nextPotency = prev.healthPotency ?? 0;
      let nextScanned = prev.scannedPlanetIds;
      let nextKnownFactions = prev.knownFactionIds;
      let nextMissions = prev.missions;
      const extraLogs: LogEntry[] = [];

      if (def.kind === 'combustivel') {
        nextFuel = Math.min(shipStats.fuelCapacity, prev.fuel + Math.round(def.amount * totalConsumableMult));
      } else if (def.kind === 'mantimentos') {
        nextSupplies = prev.supplies + Math.round(def.amount * totalConsumableMult);
      } else if (def.kind === 'reparo') {
        const heal = Math.round(def.amount * bonuses.repairKitMult * techMult);
        nextShips = prev.ships.map((s) =>
          s.uid === prev.activeShipUid
            ? { ...s, currentHull: Math.min(shipStats.maxHull, s.currentHull + heal) }
            : s
        );
      } else if (def.kind === 'escudo_desc') {
        const restore = Math.round(def.amount * totalConsumableMult);
        nextShips = prev.ships.map((s) =>
          s.uid === prev.activeShipUid
            ? { ...s, currentShield: Math.min(shipStats.maxShield, s.currentShield + restore) }
            : s
        );
      } else if (def.kind === 'sonda' && probeTargets.length > 0) {
        const scannedSet = new Set(prev.scannedPlanetIds);
        const facSet = new Set(prev.knownFactionIds);
        const targetIds = new Set(probeTargets.map((p) => p.id));
        for (const p of probeTargets) {
          scannedSet.add(p.id);
          if (p.factionId) facSet.add(p.factionId);
          extraLogs.push(
            makeLog(
              'exploracao',
              `Sonda Orbital escaneou remotamente ${p.name} (${getPlanetEffectiveTypeCode(p, prev)}, Nível ${getPlanetCurrentLevel(p, prev)}).`,
              prev.gameTimeSeconds
            )
          );
        }
        nextScanned = Array.from(scannedSet);
        nextKnownFactions = Array.from(facSet);
        nextMissions = prev.missions.map((m) => {
          if (m.status !== 'aceita' || !m.targetPlanetId || !targetIds.has(m.targetPlanetId)) return m;
          if (m.type === 'escanear_planeta') return { ...m, planetScanned: true };
          if (
            m.type === 'missao_principal' &&
            m.mainMissionAction === 'escanear_planeta' &&
            !m.mainMissionActionDone
          ) {
            return { ...m, mainMissionActionDone: true };
          }
          return m;
        });
      } else if (def.kind === 'especial_raca') {
        const fx = def.combatEffect;
        const cmp = def.campaignEffect;
        if (cmp?.fuelGain) nextFuel = Math.min(shipStats.fuelCapacity, nextFuel + Math.round(cmp.fuelGain * totalConsumableMult));
        if (cmp?.suppliesGain) nextSupplies += Math.round(cmp.suppliesGain * totalConsumableMult);
        if (fx?.hullHeal || fx?.shieldRestore) {
          const hullBoost = fx.hullHeal ? Math.round(fx.hullHeal * totalConsumableMult) : 0;
          const shieldBoost = fx.shieldRestore ? Math.round(fx.shieldRestore * totalConsumableMult) : 0;
          nextShips = prev.ships.map((s) =>
            s.uid === prev.activeShipUid
              ? {
                  ...s,
                  currentHull: Math.min(shipStats.maxHull, s.currentHull + hullBoost),
                  currentShield: Math.min(shipStats.maxShield, s.currentShield + shieldBoost),
                }
              : s
          );
        }
      }

      const rawHealthGain =
        def.campaignEffect?.healthGain ??
        (def.kind === 'saude' || def.kind === 'oxigenio' || def.kind === 'antidoto' ? def.amount : 0);
      const healthGain = rawHealthGain ? Math.round(rawHealthGain * totalConsumableMult) : 0;
      const potencyGain = def.campaignEffect?.healthPotency
        ? Math.round(def.campaignEffect.healthPotency * totalConsumableMult)
        : 0;
      if (healthGain || potencyGain) {
        nextPotency += potencyGain;
        const maxHealth = 100 + Math.max(0, nextPotency);
        nextCrewHealth = Math.max(0, Math.min(maxHealth, nextCrewHealth + healthGain));
      }

      const nextLogbook = extraLogs.length > 0 ? [...prev.logbook, ...extraLogs] : prev.logbook;

      if (source === 'cofre') {
        const vault = normalizeFactionVault(prev.factionVault);
        const left = Math.max(0, (vault.consumables[consumableId] ?? 0) - 1);
        const nextKits = { ...vault.consumables };
        if (left <= 0) delete nextKits[consumableId];
        else nextKits[consumableId] = left;
        return {
          ...prev,
          fuel: nextFuel,
          supplies: nextSupplies,
          ships: nextShips,
          crewHealth: nextCrewHealth,
          healthPotency: nextPotency,
          scannedPlanetIds: nextScanned,
          knownFactionIds: nextKnownFactions,
          missions: nextMissions,
          logbook: nextLogbook,
          factionVault: { ...vault, consumables: nextKits },
        };
      }

      return {
        ...prev,
        fuel: nextFuel,
        supplies: nextSupplies,
        ships: nextShips,
        crewHealth: nextCrewHealth,
        healthPotency: nextPotency,
        scannedPlanetIds: nextScanned,
        knownFactionIds: nextKnownFactions,
        missions: nextMissions,
        logbook: nextLogbook,
        consumables: {
          ...prev.consumables,
          [consumableId]: Math.max(0, (prev.consumables[consumableId] ?? 0) - 1),
        },
      };
    });

    if (def.kind === 'sonda' && probeTargets.length > 0) {
      const targetIdSet = new Set(probeTargets.map((p) => p.id));
      const probeMain = campaign.missions.find(
        (m) =>
          m.status === 'aceita' &&
          m.type === 'missao_principal' &&
          m.mainMissionAction === 'escanear_planeta' &&
          !m.mainMissionActionDone &&
          m.targetPlanetId &&
          targetIdSet.has(m.targetPlanetId)
      );
      if (probeMain) {
        openMainMissionForMission(probeMain, campaign);
      }
    }

    if (def.combatEffect?.damageAllEnemies) {
      damageItemCooldownRef.current = 10;
      setDamageItemCooldownSec(10);
      if (enemiesRef.current.length > 0) {
        applyInstantCombatBlast(Math.round(def.combatEffect.damageAllEnemies * totalConsumableMult), 0, def.name);
      }
    }

    if (def.kind === 'sonda' && probeTargets.length > 0) {
      const names = probeTargets.map((p) => p.name).join(' e ');
      notify(
        `${def.name} escaneou ${names}${
          hasTechAffinity
            ? ` (Afinidade ${TECH_CATEGORY_META[def.factionStyle].shortLabel} +35%: varredura dupla!)`
            : '!'
        }`
      );
    } else {
      notify(
        `${def.name} utilizado${
          hasTechAffinity
            ? ` (Afinidade ${TECH_CATEGORY_META[def.factionStyle].shortLabel} +35%)`
            : ''
        }.`
      );
    }
  };

  const handleTriggerAbility = (abilityId: string) => {
    if (!campaign || !activeShip || !shipStats) return;
    if (!(campaign.specialAbilityIds ?? []).includes(abilityId)) return;
    const ab = SPECIAL_ABILITIES_BY_ID[abilityId];
    if (!ab || ab.kind !== 'combate_ativa' || !ab.combatAction) return;

    const readyAt = campaign.abilityCooldowns?.[abilityId] ?? 0;
    const liveGt = Math.max(campaign.gameTimeSeconds, liveSimTimeRef.current.gameTimeSeconds);
    if (liveGt < readyAt) return;

    soundEngine.playClick();
    const act = ab.combatAction;
    setCampaign((prev) => {
      if (!prev) return prev;
      const curShip = prev.ships.find((s) => s.uid === prev.activeShipUid) ?? prev.ships[0];
      const st = computeShipDerivedStats(curShip, computeCrewBonuses(prev));
      const gt = Math.max(prev.gameTimeSeconds, liveSimTimeRef.current.gameTimeSeconds);
      const nextShips =
        act.hullHeal || act.shieldRestore
          ? prev.ships.map((s) =>
              s.uid === curShip.uid
                ? {
                    ...s,
                    currentHull: Math.min(st.maxHull, s.currentHull + (act.hullHeal ?? 0)),
                    currentShield: Math.min(st.maxShield, s.currentShield + (act.shieldRestore ?? 0)),
                  }
                : s
            )
          : prev.ships;

      return {
        ...prev,
        gameTimeSeconds: gt,
        ships: nextShips,
        abilityCooldowns: {
          ...(prev.abilityCooldowns ?? {}),
          [abilityId]: gt + (ab.cooldownSec ?? 24),
        },
      };
    });

    if ((act.damageAllEnemies || act.stripEnemyShieldPct) && activeEnemies.length > 0) {
      applyInstantCombatBlast(act.damageAllEnemies ?? 0, act.stripEnemyShieldPct ?? 0, ab.name);
    }
    notify(`Habilidade ativada: ${ab.name}!`);
  };

  const handleBuyEquipment = (
    category: 'weapon' | 'shield' | 'jumpDrive' | 'extractor' | 'utility' | 'suit',
    itemId: string,
    price: number
  ) => {
    if (!campaign || !activeShip || !shipStats || campaign.credits < price) return;
    const meta = getEquipmentMeta(category, itemId);
    const planetId = campaign.orbitingPlanetId;
    const stockKey = equipmentStockKey(category, itemId);
    if (planetId && currentSystem) {
      const orbPl = currentSystem.planets.find((p) => p.id === planetId);
      const plTech = orbPl ? getEffectivePlanetTechLevel(orbPl, currentSystem, campaign) : 1;
      const ctrlFacId = orbPl ? getPlanetControllingFaction(orbPl, campaign) ?? currentSystem.controllingFactionId : currentSystem.controllingFactionId;
      const ctrlFac = ctrlFacId ? FACTIONS_BY_ID[ctrlFacId] : null;
      const isMatch = Boolean(ctrlFac && meta.factionStyle === ctrlFac.techStyle);
      const purchased = campaign.planetPurchases?.[planetId]?.[stockKey] ?? 0;
      if (planetEquipmentRemainingStock(meta.rarity, plTech, isMatch, purchased) <= 0) {
        notify(`Estoque de ${meta.name} esgotado neste planeta.`);
        return;
      }
    }
    if (compartmentUsed(campaign, activeShip) + 1 > shipStats.cargoCapacity) {
      notify('O compartimento de carga não tem espaço.');
      return;
    }
    soundEngine.playClick();
    const stored = {
      uid: `dep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category,
      itemId,
      avgCostPaid: price,
    };
    setCampaign((prev) => {
      if (!prev) return prev;
      if (prev.credits < price) return prev;
      const curPlanetId = prev.orbitingPlanetId;
      if (curPlanetId && currentSystem) {
        const orbPl = currentSystem.planets.find((p) => p.id === curPlanetId);
        const plTech = orbPl ? getEffectivePlanetTechLevel(orbPl, currentSystem, prev) : 1;
        const ctrlFacId = orbPl ? getPlanetControllingFaction(orbPl, prev) ?? currentSystem.controllingFactionId : currentSystem.controllingFactionId;
        const ctrlFac = ctrlFacId ? FACTIONS_BY_ID[ctrlFacId] : null;
        const isMatch = Boolean(ctrlFac && meta.factionStyle === ctrlFac.techStyle);
        const prevPurchased = prev.planetPurchases?.[curPlanetId]?.[stockKey] ?? 0;
        if (planetEquipmentRemainingStock(meta.rarity, plTech, isMatch, prevPurchased) <= 0) {
          return prev;
        }
      }
      const nextPurchases = curPlanetId
        ? {
            ...(prev.planetPurchases ?? {}),
            [curPlanetId]: {
              ...(prev.planetPurchases?.[curPlanetId] ?? {}),
              [stockKey]: (prev.planetPurchases?.[curPlanetId]?.[stockKey] ?? 0) + 1,
            },
          }
        : prev.planetPurchases;
      return {
        ...prev,
        credits: prev.credits - price,
        ships: prev.ships.map((s) =>
          s.uid === activeShip.uid ? { ...s, depot: [...s.depot, stored] } : s
        ),
        planetPurchases: nextPurchases,
      };
    });
    notify('A peça foi para o compartimento de carga.');
  };

  const handleSellDepotGear = (depotUids: string[], unitPrice: number) => {
    if (!campaign || !activeShip || depotUids.length === 0 || unitPrice <= 0) return;
    const uidSet = new Set(depotUids);
    const matching = activeShip.depot.filter((entry) => uidSet.has(entry.uid));
    if (matching.length === 0) return;
    const sample = matching[0];
    const meta = getEquipmentMeta(sample.category, sample.itemId);
    const total = unitPrice * matching.length;
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      const ship = prev.ships.find((entry) => entry.uid === prev.activeShipUid) ?? prev.ships[0];
      if (!ship) return prev;
      const soldCount = ship.depot.filter((entry) => uidSet.has(entry.uid)).length;
      if (soldCount <= 0) return prev;
      const paid = unitPrice * soldCount;
      return {
        ...prev,
        credits: prev.credits + paid,
        ships: prev.ships.map((entry) =>
          entry.uid === ship.uid
            ? { ...entry, depot: entry.depot.filter((dep) => !uidSet.has(dep.uid)) }
            : entry
        ),
        logbook: [
          ...prev.logbook,
          makeLog(
            'comercio',
            `Vendido ${soldCount}× ${meta.name} por ${paid.toLocaleString('pt-BR')} créditos.`,
            prev.gameTimeSeconds
          ),
        ],
      };
    });
    notify(`Vendido ${matching.length > 1 ? `${matching.length}× ` : ''}${meta.name} por ${total.toLocaleString('pt-BR')} créditos.`);
  };

  const handleUnequipToCompartment = (
    category: 'weapon' | 'shield' | 'jumpDrive' | 'extractor' | 'utility' | 'suit',
    itemId: string,
    slotIndex: number
  ) => {
    if (!campaign || !activeShip || !shipStats) return;
    if (category === 'suit') return;
    if (compartmentUsed(campaign, activeShip) + 1 > shipStats.cargoCapacity) {
      notify('O compartimento de carga não tem espaço para guardar essa peça.');
      return;
    }
    const hull = HULLS_BY_ID[activeShip.hullId];
    const next = {
      ...activeShip,
      shieldIds: [...activeShip.shieldIds],
      extractorIds: [...activeShip.extractorIds],
      utilityIds: [...activeShip.utilityIds],
      suitGearIds: [...(activeShip.suitGearIds ?? [])],
      depot: [...activeShip.depot],
    };
    const priceOf = () => {
      if (category === 'weapon') return WEAPONS_BY_ID[itemId]?.price ?? 0;
      if (category === 'shield') return SHIELDS_BY_ID[itemId]?.price ?? 0;
      if (category === 'jumpDrive') return JUMP_DRIVES_BY_ID[itemId]?.price ?? 0;
      if (category === 'extractor') return EXTRACTORS_BY_ID[itemId]?.price ?? 0;
      if (category === 'utility') return UTILITY_BY_ID[itemId]?.price ?? 0;
      return SUIT_GEAR_BY_ID[itemId]?.price ?? 0;
    };
    let removed = false;
    if (category === 'weapon' && next.weaponId === itemId) {
      next.weaponId = null;
      removed = true;
    } else if (category === 'jumpDrive' && next.jumpDriveId === itemId) {
      next.jumpDriveId = '';
      removed = true;
    } else if (category === 'shield' && next.shieldIds[slotIndex] === itemId) {
      next.shieldIds.splice(slotIndex, 1);
      removed = true;
    } else if (category === 'extractor' && next.extractorIds[slotIndex] === itemId) {
      next.extractorIds.splice(slotIndex, 1);
      removed = true;
    } else if (category === 'utility' && next.utilityIds[slotIndex] === itemId) {
      next.utilityIds.splice(slotIndex, 1);
      removed = true;
    }
    if (!removed || !hull) return;
    next.depot.push({
      uid: `dep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category,
      itemId,
      avgCostPaid: priceOf(),
    });
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      const stAfter = computeShipDerivedStats(next, computeCrewBonuses(prev));
      return {
        ...prev,
        fuel: Math.min(prev.fuel, stAfter.fuelCapacity),
        ships: prev.ships.map((s) => (s.uid === activeShip.uid ? next : s)),
      };
    });
    notify('A peça voltou ao compartimento de carga.');
  };

  const handleUnequipCrewGear = (crewGearUid: string) => {
    if (!campaign || !activeShip || !shipStats) return;
    const item = (campaign.crewEquipment ?? []).find((entry) => entry.uid === crewGearUid);
    if (!item) return;
    if (compartmentUsed(campaign, activeShip) + 1 > shipStats.cargoCapacity) {
      notify('O compartimento de carga não tem espaço para guardar esse equipamento.');
      return;
    }
    const meta = getEquipmentMeta(item.category, item.itemId);
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      const currentShip = prev.ships.find((s) => s.uid === prev.activeShipUid) ?? prev.ships[0];
      const targetItem = (prev.crewEquipment ?? []).find((entry) => entry.uid === crewGearUid);
      if (!currentShip || !targetItem) return prev;
      const depotRecord = {
        uid: `dep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        category: targetItem.category,
        itemId: targetItem.itemId,
        avgCostPaid: targetItem.avgCostPaid,
      };
      return {
        ...prev,
        crewEquipment: (prev.crewEquipment ?? []).filter((entry) => entry.uid !== crewGearUid),
        ships: prev.ships.map((s) =>
          s.uid === currentShip.uid ? { ...s, depot: [...s.depot, depotRecord] } : s
        ),
      };
    });
    notify(`${meta.name} guardado no compartimento.`);
  };

  const handleEquipFromDepot = (depotUid: string) => {
    soundEngine.playClick();
    let error: string | null = null;
    let infoMsg: string | null = null;
    setCampaign((prev) => {
      if (!prev) return prev;
      const ship = prev.ships.find((entry) => entry.uid === prev.activeShipUid) ?? prev.ships[0];
      const item = ship?.depot.find((entry) => entry.uid === depotUid);
      if (!ship || !item) {
        error = 'A peça não está no compartimento.';
        return prev;
      }
      if (isCrewEquipableItem(item.category, item.itemId)) {
        const meta = getEquipmentMeta(item.category, item.itemId);
        const maint = getCrewItemMaintenancePerCycle(item.category, item.itemId);
        infoMsg = `${meta.name} equipado na tripulação (+${maint} cr/ciclo).`;
        error = null;
        return {
          ...prev,
          crewEquipment: [
            ...(prev.crewEquipment ?? []),
            {
              ...item,
              uid: `creweq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            },
          ],
          ships: prev.ships.map((entry) =>
            entry.uid === ship.uid
              ? { ...entry, depot: ship.depot.filter((piece) => piece.uid !== depotUid) }
              : entry
          ),
        };
      }
      const installed = installGearOnShip(ship, item);
      if (!installed.ok) {
        error = installed.error ?? 'Não foi possível equipar.';
        return prev;
      }
      error = null;
      const nextShip = {
        ...installed.ship,
        depot: [...ship.depot.filter((entry) => entry.uid !== depotUid), ...installed.displaced],
      };
      const stAfter = computeShipDerivedStats(nextShip, computeCrewBonuses(prev));
      return {
        ...prev,
        fuel: Math.min(prev.fuel, stAfter.fuelCapacity),
        ships: prev.ships.map((entry) => (entry.uid === ship.uid ? nextShip : entry)),
      };
    });
    if (error) notify(error);
    else if (infoMsg) notify(infoMsg);
  };

  const applyVault = (run: (state: PlayerCampaignState) => VaultOp) => {
    soundEngine.playClick();
    let message = '';
    setCampaign((prev) => {
      if (!prev) return prev;
      const res = run(prev);
      message = res.message;
      return res.ok ? res.state : prev;
    });
    if (message) notify(message);
  };

  const applyShipSwitchAndFaction = (
    prev: PlayerCampaignState,
    targetShipUid: string,
    extraShips?: OwnedShip[]
  ): { next: PlayerCampaignState; switchedFactionName?: string } => {
    const shipsList = extraShips ?? prev.ships;
    const targetShip = shipsList.find((s) => s.uid === targetShipUid);
    if (!targetShip) return { next: prev };

    const hull = HULLS_BY_ID[targetShip.hullId];
    const newFactionId = targetShip.factionId ?? hull?.factionExclusiveId ?? prev.chosenFactionId;
    const factionChanged = newFactionId !== prev.chosenFactionId;
    const knownSet = new Set(prev.knownFactionIds);
    if (newFactionId) knownSet.add(newFactionId);

    const nextRenown = { ...prev.factionRenown };
    if (factionChanged && newFactionId && (nextRenown[newFactionId] ?? 0) < 20 && (nextRenown[newFactionId] ?? 0) > -30) {
      nextRenown[newFactionId] = 25;
    }

    const facName = newFactionId ? FACTIONS_BY_ID[newFactionId]?.name : undefined;
    const nextLogs = factionChanged
      ? [
          ...prev.logbook,
          makeLog(
            'diplomacia',
            `Nave ${targetShip.customName} assumida: alinhamento transferido para ${facName ?? newFactionId}.`,
            prev.gameTimeSeconds
          ),
        ]
      : prev.logbook;

    const rawCmd = normalizeFactionCommand(prev.factionCommand);
    const cleanedSquadron = (rawCmd.squadronShipUids ?? []).filter((id) => id !== targetShipUid);
    const cleanedCollection = rawCmd.resourceCollection
      ? {
          ...rawCmd.resourceCollection,
          shipUids: rawCmd.resourceCollection.shipUids.filter((id) => id !== targetShipUid),
        }
      : null;

    const nextStateBase: PlayerCampaignState = {
      ...prev,
      ships: shipsList,
      activeShipUid: targetShipUid,
      chosenFactionId: newFactionId,
      knownFactionIds: Array.from(knownSet),
      factionRenown: nextRenown,
      factionCommand: {
        ...rawCmd,
        squadronShipUids: cleanedSquadron,
        resourceCollection: cleanedCollection && cleanedCollection.shipUids.length > 0 ? cleanedCollection : null,
      },
      logbook: nextLogs,
    };
    const stTarget = computeShipDerivedStats(targetShip, computeCrewBonuses(nextStateBase));

    return {
      next: {
        ...nextStateBase,
        fuel: Math.min(prev.fuel, stTarget.fuelCapacity),
      },
      switchedFactionName: factionChanged ? facName : undefined,
    };
  };

  const handleBuyHull = (hullId: string, price: number) => {
    if (!campaign || campaign.credits < price) return;
    const h = HULLS_BY_ID[hullId];
    if (!h) return;
    const planetId = campaign.orbitingPlanetId;
    const stockKey = hullStockKey(hullId);
    if (planetId) {
      const purchased = campaign.planetPurchases?.[planetId]?.[stockKey] ?? 0;
      if (planetHullRemainingStock(h.rarity, purchased) <= 0) {
        notify(`Estoque de ${h.name} esgotado neste estaleiro.`);
        return;
      }
    }
    soundEngine.playClick();

    const orbPlanet = campaign.orbitingPlanetId
      ? currentSystem?.planets.find((p) => p.id === campaign.orbitingPlanetId)
      : undefined;
    const localFacId =
      (orbPlanet ? getPlanetControllingFaction(orbPlanet, campaign) : null) ??
      currentSystem?.controllingFactionId;
    const shipFactionId = h.factionExclusiveId ?? localFacId ?? campaign.chosenFactionId;
    const shipColor = FACTIONS_BY_ID[shipFactionId]?.color ?? '#38bdf8';

    const newShip: OwnedShip = {
      uid: `ship_${Date.now()}`,
      hullId,
      customName: `${h.name.split(' ')[0]} #${campaign.ships.length + 1}`,
      factionId: shipFactionId,
      color: shipColor,
      avgCostPaid: price,
      currentHull: h.maxHull,
      currentShield: 0,
      weaponId: 'laser_civil_mk1',
      shieldIds: [],
      jumpDriveId: 'motor_curto_mk1',
      extractorIds: [],
      utilityIds: [],
      suitGearIds: [],
      depot: [],
    };
    const facChanged = shipFactionId !== campaign.chosenFactionId;
    setCampaign((prev) => {
      if (!prev) return prev;
      if (prev.credits < price) return prev;
      const curPlanetId = prev.orbitingPlanetId;
      if (curPlanetId) {
        const prevPurchased = prev.planetPurchases?.[curPlanetId]?.[stockKey] ?? 0;
        if (planetHullRemainingStock(h.rarity, prevPurchased) <= 0) {
          return prev;
        }
      }
      const nextPurchases = curPlanetId
        ? {
            ...(prev.planetPurchases ?? {}),
            [curPlanetId]: {
              ...(prev.planetPurchases?.[curPlanetId] ?? {}),
              [stockKey]: (prev.planetPurchases?.[curPlanetId]?.[stockKey] ?? 0) + 1,
            },
          }
        : prev.planetPurchases;
      const baseNext: PlayerCampaignState = {
        ...prev,
        credits: prev.credits - price,
        planetPurchases: nextPurchases,
        logbook: [...prev.logbook, makeLog('comercio', `Nova nave adquirida: ${h.name}.`, prev.gameTimeSeconds)],
      };
      return applyShipSwitchAndFaction(baseNext, newShip.uid, [...prev.ships, newShip]).next;
    });
    notify(
      facChanged
        ? `Nova nave ${h.name} adquirida! Facção ativa alterada para ${FACTIONS_BY_ID[shipFactionId]?.name ?? shipFactionId}.`
        : `Nova nave ${h.name} adquirida e definida como ativa!`
    );
  };

  const handleSellShip = (shipUid: string, sellPrice: number) => {
    if (!campaign || campaign.ships.length <= 1 || shipUid === campaign.activeShipUid) return;
    if (campaign.factionCommand?.activePatrol?.shipUid === shipUid) {
      notify('Esta nave está em patrulha pela facção até o fim do ciclo atual.');
      return;
    }
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      const cmd = normalizeFactionCommand(prev.factionCommand);
      const nextSquadron = (cmd.squadronShipUids ?? []).filter((id) => id !== shipUid);
      const nextCollection = cmd.resourceCollection
        ? {
            ...cmd.resourceCollection,
            shipUids: cmd.resourceCollection.shipUids.filter((id) => id !== shipUid),
          }
        : null;
      return {
        ...prev,
        credits: prev.credits + sellPrice,
        ships: prev.ships.filter((s) => s.uid !== shipUid),
        factionCommand: {
          ...cmd,
          squadronShipUids: nextSquadron,
          resourceCollection: nextCollection && nextCollection.shipUids.length > 0 ? nextCollection : null,
        },
      };
    });
    notify(`Nave vendida por ${sellPrice.toLocaleString('pt-BR')} créditos.`);
  };

  const handleBuyBlueprint = (blueprintId: string, price: number) => {
    if (!campaign || campaign.credits < price || campaign.blueprintsOwned.includes(blueprintId)) return;
    const planetId = campaign.orbitingPlanetId;
    const stockKey = blueprintStockKey(blueprintId);
    if (planetId) {
      const purchased = campaign.planetPurchases?.[planetId]?.[stockKey] ?? 0;
      if (planetBlueprintRemainingStock(purchased) <= 0) {
        notify('Este projeto já se esgotou neste planeta.');
        return;
      }
    }
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      if (prev.credits < price || prev.blueprintsOwned.includes(blueprintId)) return prev;
      const curPlanetId = prev.orbitingPlanetId;
      const nextPurchases = curPlanetId
        ? {
            ...(prev.planetPurchases ?? {}),
            [curPlanetId]: {
              ...(prev.planetPurchases?.[curPlanetId] ?? {}),
              [stockKey]: (prev.planetPurchases?.[curPlanetId]?.[stockKey] ?? 0) + 1,
            },
          }
        : prev.planetPurchases;
      return {
        ...prev,
        credits: prev.credits - price,
        blueprintsOwned: [...prev.blueprintsOwned, blueprintId],
        planetPurchases: nextPurchases,
      };
    });
    notify('Projeto adquirido para o Estaleiro!');
  };

  const handleCraftBlueprint = (blueprintId: string) => {
    if (!campaign || !activeShip) return;
    const bp = BLUEPRINTS_BY_ID[blueprintId];
    if (!bp || campaign.credits < bp.craftCredits) return;
    const hasAll = bp.requiredResources.every(
      (r) => (campaign.cargo.find((c) => c.resourceId === r.resourceId)?.qty ?? 0) >= r.qty
    );
    if (!hasAll) return;

    soundEngine.playClick();
    const orbPlanet = campaign.orbitingPlanetId
      ? currentSystem?.planets.find((p) => p.id === campaign.orbitingPlanetId)
      : undefined;
    const localFacId =
      (orbPlanet ? getPlanetControllingFaction(orbPlanet, campaign) : null) ??
      currentSystem?.controllingFactionId;

    let craftedHullFactionName: string | undefined;
    setCampaign((prev) => {
      if (!prev) return prev;
      let nextCargo = prev.cargo;
      bp.requiredResources.forEach((r) => {
        nextCargo = removeCargoItem(nextCargo, r.resourceId, r.qty);
      });

      const nextCrafted = (prev.craftedBlueprintIds ?? []).includes(blueprintId)
        ? prev.craftedBlueprintIds
        : [...(prev.craftedBlueprintIds ?? []), blueprintId];

      if (bp.targetCategory === 'hull') {
        const h = HULLS_BY_ID[bp.targetId];
        const shipFactionId =
          bp.factionExclusiveId ?? h?.factionExclusiveId ?? localFacId ?? prev.chosenFactionId;
        const shipColor = FACTIONS_BY_ID[shipFactionId]?.color ?? '#38bdf8';
        if (shipFactionId !== prev.chosenFactionId) {
          craftedHullFactionName = FACTIONS_BY_ID[shipFactionId]?.name ?? shipFactionId;
        }
        const built: OwnedShip = {
          uid: `ship_${Date.now()}`,
          hullId: bp.targetId,
          customName: `${h.name.split(' ')[0]} Forjada`,
          factionId: shipFactionId,
          color: shipColor,
          avgCostPaid: bp.craftCredits,
          currentHull: h.maxHull,
          currentShield: 0,
          weaponId: 'laser_civil_mk1',
          shieldIds: [],
          jumpDriveId: 'motor_curto_mk1',
          extractorIds: [],
          utilityIds: [],
          suitGearIds: [],
          depot: [],
        };
        const baseNext: PlayerCampaignState = {
          ...prev,
          credits: prev.credits - bp.craftCredits,
          cargo: nextCargo,
          craftedBlueprintIds: nextCrafted,
          logbook: [...prev.logbook, makeLog('comercio', `Construído casco avançado: ${h.name}.`, prev.gameTimeSeconds)],
        };
        return applyShipSwitchAndFaction(baseNext, built.uid, [...prev.ships, built]).next;
      }

      const cat = bp.targetCategory;
      const updated = storeInCompartment(activeShip, cat, bp.targetId, bp.craftCredits);
      if (!updated) return prev;
      return {
        ...prev,
        credits: prev.credits - bp.craftCredits,
        cargo: nextCargo,
        craftedBlueprintIds: nextCrafted,
        ships: prev.ships.map((s) => (s.uid === activeShip.uid ? updated : s)),
        logbook: [...prev.logbook, makeLog('comercio', `Construída peça de projeto: ${bp.name}.`, prev.gameTimeSeconds)],
      };
    });
    notify(
      craftedHullFactionName
        ? `Nave construída: ${bp.name}! Facção ativa alterada para ${craftedHullFactionName}.`
        : `Construção concluída: ${bp.name}!`
    );
  };

  const handleHireCrew = (candidate: CrewMember) => {
    if (!campaign || campaign.credits < candidate.hireCost) return;
    if ((campaign.hiredCrewCandidateIds ?? []).includes(candidate.id)) return;
    soundEngine.playClick();
    const hiredMember: CrewMember = {
      ...candidate,
      id: `crew_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
    setCampaign((prev) => {
      if (!prev || prev.credits < candidate.hireCost) return prev;
      if ((prev.hiredCrewCandidateIds ?? []).includes(candidate.id)) return prev;
      return {
        ...prev,
        credits: prev.credits - candidate.hireCost,
        crew: [...prev.crew, hiredMember],
        hiredCrewCandidateIds: [...(prev.hiredCrewCandidateIds ?? []), candidate.id],
        logbook: [
          ...prev.logbook,
          makeLog('tripulacao', `Tripulante ${candidate.name} contratado como ${candidate.role}.`, prev.gameTimeSeconds),
        ],
      };
    });
    notify(`${candidate.name} embarcou na tripulação!`);
  };

  const handleToggleCrewStatus = (crewId: string) => {
    if (!campaign || !activeShip) return;
    const hull = HULLS_BY_ID[activeShip.hullId];
    const target = campaign.crew.find((m) => m.id === crewId);
    if (!target) return;

    const activeCount = campaign.crew.filter((m) => m.status === 'ativo').length;
    const reserveCount = campaign.crew.filter((m) => m.status === 'reserva').length;

    if (target.status === 'ativo' && reserveCount >= hull.reserveQuarters) return;
    if (target.status === 'reserva' && activeCount >= hull.activeCrewPosts) return;

    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        crew: prev.crew.map((m) => {
          if (m.id === crewId) {
            return { ...m, status: target.status === 'ativo' ? 'reserva' : 'ativo' };
          }
          // If activating into an occupied role, swap existing active specialist to reserve
          if (target.status === 'reserva' && m.status === 'ativo' && m.role === target.role) {
            return { ...m, status: 'reserva' };
          }
          return m;
        }),
      };
    });
  };

  const handleDismissCrew = (crewId: string) => {
    const member = campaign?.crew.find((m) => m.id === crewId);
    if (!member) return;
    soundEngine.playClick();
    setCampaign((prev) =>
      prev
        ? {
            ...prev,
            crew: prev.crew.filter((m) => m.id !== crewId),
            logbook: [
              ...prev.logbook,
              makeLog('tripulacao', `Tripulante ${member.name} foi dispensado da nave.`, prev.gameTimeSeconds),
            ],
          }
        : prev
    );
    notify(`${member.name} foi dispensado da tripulação.`);
  };

  const handleSpendAttributePoint = (attrId: CharacterAttributeId) => {
    soundEngine.playClick();
    setCampaign((prev) => {
      if (!prev) return prev;
      const current = normalizeCharacterProgress(prev.character);
      const curVal = current.attributes[attrId] ?? 0;
      if (current.attributePoints <= 0 || curVal >= CHARACTER_ATTRIBUTE_MAX) return prev;
      const nextChar = {
        ...current,
        attributePoints: current.attributePoints - 1,
        attributes: {
          ...current.attributes,
          [attrId]: curVal + 1,
        },
      };
      return {
        ...prev,
        character: nextChar,
      };
    });
    const attrLabel = CHARACTER_ATTRIBUTES_BY_ID[attrId]?.name ?? attrId;
    notify(`Atributo aprimorado: ${attrLabel} (+1).`);
  };

  // Missions & Diplomacy
  const handleAcceptMission = (mission: Mission) => {
    if (!campaign) return;
    const acceptedCount = campaign.missions.filter(
      (m) => m.status === 'aceita' && m.type !== 'missao_principal'
    ).length;
    if (acceptedCount >= 5) return;
    soundEngine.playClick();
    setCampaign((prev) =>
      prev
        ? {
            ...prev,
            missions: [...prev.missions, { ...mission, status: 'aceita' }],
          }
        : prev
    );
    notify(`Missão aceita: ${mission.title}`);
  };

  const handleCompleteMission = (mission: Mission) => {
    if (!campaign || !bonuses) return;
    if (mission.type === 'missao_principal' && mission.mainMissionStoryKey) {
      handleOpenMainMission(mission.mainMissionStoryKey, mission.issuerFactionId);
      return;
    }
    const check = checkMissionReadyInLocation(mission, campaign);
    if (!check.ready) {
      notify(check.reason);
      return;
    }

    soundEngine.playClick();

    // Chain missions must complete ALL stages before finalizing & granting rewards
    const curChainStep = mission.chainStep ?? 1;
    const totalChainSteps = mission.chainTotal ?? 3;
    if (mission.type === 'cadeia_faccao' && curChainStep < totalChainSteps) {
      const nextStep = curChainStep + 1;
      const originSys = getSystemSummaryById(campaign.currentSystemId) ?? currentSystem;
      if (!originSys) return;
      const near = getSystemsInRadius(originSys, 38).filter(
        (s) => !s.isBlackHole && s.planetCount > 0 && s.id !== campaign.currentSystemId && s.id !== mission.targetSystemId
      );
      const fallbackNear =
        near.length > 0
          ? near
          : getSystemsInRadius(originSys, 65).filter(
              (s) => !s.isBlackHole && s.planetCount > 0 && s.id !== campaign.currentSystemId
            );
      const nextTarget =
        fallbackNear[(nextStep * 5 + Math.abs(originSys.seed ?? 0)) % Math.max(1, fallbackNear.length)] ?? originSys;
      const nextFull = generateSolarSystem(nextTarget);
      const p = nextFull.planets[0];
      const nextPlanetName = p?.name ?? nextTarget.name;
      const isFinalNextStep = nextStep >= totalChainSteps;

      setCampaign((prev) => {
        if (!prev) return prev;
        const updatedMissions = prev.missions.map((m) =>
          m.id === mission.id
            ? {
                ...m,
                title: `Operação Estratégica da Facção (${nextStep}/${totalChainSteps})`,
                targetSystemId: nextTarget.id,
                targetSystemName: nextTarget.name,
                targetSystemCoord: { x: nextTarget.x, y: nextTarget.y, z: nextTarget.z },
                targetPlanetId: p?.id,
                targetPlanetName: p?.name,
                chainStep: nextStep,
                status: 'aceita' as const,
                description: isFinalNextStep
                  ? `Operação em cadeia (Etapa final ${nextStep}/${totalChainSteps}): entrar em órbita de ${nextPlanetName} (${nextTarget.name}) para concluir a operação e receber a recompensa.`
                  : `Operação em cadeia (Etapa ${nextStep}/${totalChainSteps}): entrar em órbita de ${nextPlanetName} (${nextTarget.name}) para avançar à próxima etapa.`,
              }
            : m
        );
        return {
          ...prev,
          missions: updatedMissions,
          logbook: [
            ...prev.logbook,
            makeLog(
              'diplomacia',
              `Etapa ${curChainStep}/${totalChainSteps} de ${mission.title} concluída. Novo destino (${nextStep}/${totalChainSteps}): ${nextPlanetName} (${nextTarget.name}).`,
              prev.gameTimeSeconds
            ),
          ],
        };
      });

      soundEngine.playMissionComplete();
      notify(
        `Etapa ${curChainStep}/${totalChainSteps} concluída! Próxima etapa (${nextStep}/${totalChainSteps}): entre em órbita de ${nextPlanetName} (${nextTarget.name}).`
      );
      return;
    }

    const finalRenown = Math.round(mission.rewardRenown * bonuses.diplomatRenownMult);
    const curRankInfo = getPlayerFactionRank(campaign);
    const missionCommission =
      mission.issuerFactionId === campaign.chosenFactionId && curRankInfo.current.missionCommissionPct > 0
        ? Math.round(mission.rewardCredits * (curRankInfo.current.missionCommissionPct / 100))
        : 0;
    const totalMissionCredits = mission.rewardCredits + missionCommission;
    const missionXp = Math.max(
      35,
      Math.round(mission.rewardCredits * 0.08 + mission.rewardRenown * 2.5 + (mission.chainStep ?? 1) * 15)
    );
    const xpPreview = grantCharacterXp(campaign.character, missionXp);
    const rewardBpName =
      mission.rewardBlueprintId
        ? mission.rewardItemName ?? BLUEPRINTS_BY_ID[mission.rewardBlueprintId]?.name ?? mission.rewardBlueprintId
        : null;

    setCampaign((prev) => {
      if (!prev) return prev;
      let nextCargo = prev.cargo;
      if ((mission.type === 'entrega_comercio' || mission.type === 'coleta_raro') && mission.requiredResourceId) {
        nextCargo = removeCargoItem(nextCargo, mission.requiredResourceId, mission.requiredQty ?? 1);
      }

      const updatedMissions = prev.missions.map((m) =>
        m.id === mission.id ? { ...m, status: 'finalizada' as const } : m
      );

      const nextBlueprints =
        mission.rewardBlueprintId && !prev.blueprintsOwned.includes(mission.rewardBlueprintId)
          ? [...prev.blueprintsOwned, mission.rewardBlueprintId]
          : prev.blueprintsOwned;

      const xpApplied = grantCharacterXp(prev.character, missionXp);
      const rankNow = getPlayerFactionRank(prev);
      const commNow =
        mission.issuerFactionId === prev.chosenFactionId && rankNow.current.missionCommissionPct > 0
          ? Math.round(mission.rewardCredits * (rankNow.current.missionCommissionPct / 100))
          : 0;
      const creditPayout = mission.rewardCredits + commNow;

      let completedState: PlayerCampaignState = {
        ...prev,
        character: xpApplied.nextCharacter,
        credits: prev.credits + creditPayout,
        cargo: nextCargo,
        blueprintsOwned: nextBlueprints,
        missions: updatedMissions,
        factionRenown: {
          ...prev.factionRenown,
          [mission.issuerFactionId]: (prev.factionRenown[mission.issuerFactionId] ?? 0) + finalRenown,
        },
        logbook: [
          ...prev.logbook,
          makeLog(
            'diplomacia',
            `Missão concluída: ${mission.title} (+${mission.rewardCredits} cr${
              commNow > 0 ? ` +${commNow} cr comissão` : ''
            }, +${finalRenown} Reputação, +${xpApplied.xpAdded} XP${
              rewardBpName ? `, Projeto: ${rewardBpName}` : ''
            }).`,
            prev.gameTimeSeconds
          ),
        ],
      };

      if (mission.type === 'guerra' && mission.targetFactionId) {
        const warPts =
          mission.warKind === 'bombardeio' ? 8 : mission.warKind === 'ofensiva' ? 6 : 4;
        const warRes = applyWarMissionProgressToWars(
          completedState,
          mission.issuerFactionId,
          mission.targetFactionId,
          warPts,
          `Missão de guerra (${mission.title}) concluída: a frente avança +${warPts} pontos para ${
            FACTIONS_BY_ID[mission.issuerFactionId]?.name ?? mission.issuerFactionId
          }.`
        );
        completedState = warRes.nextCampaign;
      }

      return completedState;
    });
    soundEngine.playMissionComplete();
    if (xpPreview.levelsGained > 0) {
      soundEngine.playLevelUp();
      triggerContextualTip(
        'first_level_up',
        'Dica: Você subiu de nível! Abra Nave & Tripulação → Personagem para distribuir seus pontos.'
      );
    }
    const levelSuffix =
      xpPreview.levelsGained > 0
        ? ` Nível ${xpPreview.nextCharacter.level} alcançado! Você ganhou pontos de atributo! Distribua em Nave & Tripulação → Personagem`
        : '';
    notify(
      rewardBpName
        ? `Missão concluída! +${totalMissionCredits} créditos, +${finalRenown} Reputação, +${missionXp} XP e Projeto: ${rewardBpName}!${levelSuffix}`
        : `Missão concluída! +${totalMissionCredits} créditos, +${finalRenown} Reputação e +${missionXp} XP.${levelSuffix}`
    );

    if (
      mission.type === 'evento_narrativo' &&
      mission.eventId &&
      mission.eventFollowUpBranch &&
      currentSystem
    ) {
      const def = NARRATIVE_EVENTS_BY_ID[mission.eventId];
      if (def?.followUpScenes?.[mission.eventFollowUpBranch]) {
        const targetPl =
          currentSystem.planets.find((p) => p.id === mission.targetPlanetId) ??
          currentSystem.planets.find((p) => p.id === campaign.orbitingPlanetId) ??
          null;
        const followUpBranch = mission.eventFollowUpBranch;
        window.setTimeout(() => {
          const latest = campaignRef.current;
          const latestSys = currentSystemRef.current;
          if (!latest || !latestSys) return;
          setActiveNarrativeEvent(
            buildNarrativeEventSession(def, latest, latestSys, targetPl, followUpBranch)
          );
        }, 180);
      }
    }
  };
  handleCompleteMissionRef.current = handleCompleteMission;

  const handlePlanetTabChange = useCallback(
    (tab: string) => {
      const prevTab = activePlanetTabRef.current;
      activePlanetTabRef.current = tab;
      setActivePlanetTab(tab);
      const isMarketTab = tab === 'comercio' || tab === 'estaleiro' || tab === 'comercio_estaleiro';
      const wasMarketTab =
        prevTab === 'comercio' || prevTab === 'estaleiro' || prevTab === 'comercio_estaleiro';
      if (isMarketTab && !wasMarketTab) {
        const cur = campaignRef.current;
        const sys = currentSystemRef.current;
        const dr = drawerRef.current;
        if (!cur || !sys || narratedTutorialActiveRef.current || dr.kind !== 'planet') return;
        const pl = sys.planets.find((p) => p.id === dr.planetId);
        if (!pl || cur.orbitingPlanetId !== pl.id) return;
        if (getPlanetCurrentLevel(pl, cur) < 3) return;
        window.setTimeout(() => {
          triggerNarrativeEvent('NEGOCIANDO_NO_MERCADO', { planet: pl, forceChancePct: 22 });
        }, 220);
      }
    },
    [triggerNarrativeEvent]
  );

  const handleAbandonMission = (missionId: string) => {
    soundEngine.playClick();
    setCampaign((prev) =>
      prev ? { ...prev, missions: prev.missions.filter((m) => m.id !== missionId) } : prev
    );
  };

  const handleFormAlliance = (factionId: string) => {
    if (!campaign || !activeShip) return;
    const piloted = activeShip.factionId ?? campaign.chosenFactionId;
    const renown = campaign.factionRenown[factionId] ?? 0;
    const wars = new Set([
      ...(campaign.activeWars[piloted] ?? []),
      ...(FACTIONS_BY_ID[piloted]?.warsWith ?? []),
      ...(FACTIONS_BY_ID[factionId]?.warsWith.includes(piloted) ? [factionId] : []),
    ]);
    if (factionId === piloted || renown <= 80 || wars.has(factionId)) {
      notify('Eles recusam o pacto. É preciso reputação acima de oitenta com essa facção, e nenhuma guerra em aberto.');
      return;
    }
    soundEngine.playClick();
    const fac = FACTIONS_BY_ID[factionId];
    setCampaign((prev) =>
      prev
        ? {
            ...prev,
            formalAlliances: prev.formalAlliances.includes(factionId)
              ? prev.formalAlliances
              : [...prev.formalAlliances, factionId],
            logbook: [
              ...prev.logbook,
              makeLog('diplomacia', `Aliança Formal assinada com ${fac?.name}!`, prev.gameTimeSeconds),
            ],
          }
        : prev
    );
    notify(`Aliança Formal estabelecida com ${fac?.name}!`);
  };

  // Recovery from Hull Destruction (Section 16.2)
  const handleEscapePodRescue = () => {
    if (!campaign) return;
    soundEngine.playWarp();
    const homeFac = FACTIONS_BY_ID[campaign.chosenFactionId];
    const homeSysId = homeFac?.capitalSystemId ?? campaign.visitedSystemIds[0];
    const homeSys = getSystemSummaryById(homeSysId) ?? currentSystemSummary!;
    const homeFull = generateSolarSystem(homeSys);
    const homePlanet = homeFull.planets.find((p) => p.level === 5) ?? homeFull.planets[0];
    const fee = Math.min(campaign.credits, Math.round(campaign.credits * 0.2));

    setHullDestroyedModal(false);
    setActiveEnemies([]);
    setHostileCountdown(null);
    setFocusedPlanetId(null);
    setApproachedPlanetId(null);
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    setScanningPlanet(null);
    setCampaign((prev) => {
      if (!prev) return prev;
      const curShip = prev.ships.find((s) => s.uid === prev.activeShipUid) ?? prev.ships[0];
      const stRescue = curShip ? computeShipDerivedStats(curShip, computeCrewBonuses(prev)) : null;
      return {
        ...prev,
        credits: prev.credits - fee,
        cargo: [],
        fuel: stRescue ? Math.min(stRescue.fuelCapacity, Math.max(prev.fuel, 60)) : Math.max(prev.fuel, 60),
        currentSystemId: homeFull.id,
        orbitingPlanetId: homePlanet?.id ?? null,
        playerPos: homePlanet
          ? {
              x: Math.cos(homePlanet.orbitPhase) * homePlanet.orbitRadius,
              z: Math.sin(homePlanet.orbitPhase) * homePlanet.orbitRadius,
            }
          : { x: 24, z: 0 },
        ships: prev.ships.map((s) =>
          s.uid === prev.activeShipUid
            ? { ...s, currentHull: Math.round(HULLS_BY_ID[s.hullId].maxHull * 0.65), currentShield: 0 }
            : s
        ),
        logbook: [
          ...prev.logbook,
          makeLog(
            'combate',
            `A cápsula chega a ${homeFull.name}. O compartimento de carga ficou no naufrágio. O resgate cobra ${fee} créditos.`,
            prev.gameTimeSeconds
          ),
        ],
      };
    });
    notify(`A cápsula chega a ${homeFull.name}. O compartimento de carga se perdeu e o resgate cobrou parte dos créditos.`);
  };

  const handleResetCampaign = () => {
    clearSavedCampaign();
    setSaveRefreshNonce((n) => n + 1);
    setCampaign(null);
    setEntryScreen('title');
    setHullDestroyedModal(false);
    setActiveEnemies([]);
  };

  if (!campaign || !currentSystem || !activeShip || !shipStats) {
    if (entryScreen === 'title') {
      return (
        <TitleScreen
          existingSave={existingSave}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStartNewGame={() => setEntryScreen('create')}
          onContinueSave={handleContinueSave}
        />
      );
    }
    return (
      <StartScreen
        onStartNewGame={handleStartNewGame}
      />
    );
  }

  const isOpeningSequence =
    Boolean(vnNodes && vnNodes[vnIndex]?.isOpening) || !campaign.openingCompleted;

  if (isOpeningSequence) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#040710] text-slate-100 select-none">
        {vnNodes && vnNodes[vnIndex] && (
          <VisualNovelOverlay
            node={vnNodes[vnIndex]}
            playerGender={campaign.playerGender ?? 'M'}
            onSelectChoice={handleVnChoice}
          />
        )}
      </div>
    );
  }

  const totalCargo = activeShip ? compartmentUsed(campaign, activeShip) : 0;
  const acceptedMissions = campaign.missions.filter((m) => m.status === 'aceita');
  const systemOwnership = getSystemDisplayOwnership(currentSystem, campaign);
  const systemOwner = systemOwnership.currentFaction;

  const selectedPlanet =
    drawer.kind === 'planet'
      ? currentSystem.planets.find((p) => p.id === drawer.planetId) ?? null
      : null;
  const selectedPhenomenon =
    drawer.kind === 'phenomenon'
      ? currentSystem.phenomena.find((ph) => ph.id === drawer.phenomenonId) ?? null
      : null;

  const rightPanelOpen = drawer.kind !== 'none';
  const miningDockId =
    mining?.surface && campaign.orbitingPlanetId === mining.planetId ? mining.planetId : null;
  const dockedPlanetId =
    miningDockId ??
    (drawer.kind === 'planet' &&
    selectedPlanet &&
    campaign.orbitingPlanetId === selectedPlanet.id &&
    (activePlanetTab === 'comercio' ||
      activePlanetTab === 'estaleiro' ||
      activePlanetTab === 'comercio_estaleiro' ||
      activePlanetTab === 'conversar')
      ? selectedPlanet.id
      : null);

  const tutorialCapitalPlanetId =
    currentSystem.planets.find((p) => getPlanetCurrentLevel(p, campaign) >= 3 && campaign.scannedPlanetIds.includes(p.id))?.id ??
    currentSystem.planets.find((p) => p.id === campaign.orbitingPlanetId)?.id ??
    currentSystem.planets[0]?.id ??
    '';
  const tutorialDemoPlanetId =
    currentSystem.planets.find(
      (p) => p.id !== tutorialCapitalPlanetId && !campaign.scannedPlanetIds.includes(p.id)
    )?.id ??
    currentSystem.planets.find((p) => p.id !== tutorialCapitalPlanetId)?.id ??
    tutorialCapitalPlanetId;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#040710] text-slate-100 select-none">
      {/* 3D Solar System Viewport (Fixed Full-Screen Behind HUD Shell) */}
      <div className="fixed inset-0 z-0">
        <ErrorBoundary
          fallbackTitle="Visualização 3D do Sistema Solar"
          onReset={() => setDrawer({ kind: 'none' })}
        >
          <SolarSystemViewport
            system={currentSystem}
            campaign={campaign}
            paused={showGalacticMap || Boolean(warpTransition)}
            timeScale={
              narratedTutorialActive || activeEventPanelOpen || hullDestroyedModal || Boolean(warpTransition)
                ? 0
                : timeScale
            }
            realtimeLight={realtimeLight}
            selectedPlanetId={focusedPlanetId}
            planetFocusNonce={planetFocusNonce}
            planetTravelNonce={planetTravelNonce}
            selectedPhenomenonId={focusedPhenomenonId ?? (drawer.kind === 'phenomenon' ? drawer.phenomenonId : null)}
            phenomenonFocusNonce={phenomenonFocusNonce}
            rightPanelOpen={rightPanelOpen}
            rightPanelHalfScreen={rightPanelOpen}
            travelTargetPlanetId={travelTargetPlanetId}
            travelTargetPhenomenonId={travelTargetPhenomenonId}
            approachedPlanetId={approachedPlanetId}
            atPhenomenonId={atPhenomenonId}
            scanningPlanet={scanningPlanet}
            hideFloatingPlanetAction={
              rightPanelOpen ||
              showGalacticMap ||
              activeEventPanelOpen ||
              Boolean(warpTransition) ||
              hullDestroyedModal ||
              showTutorial
            }
            miningTargetId={mining?.depositId ?? null}
            landingPulse={landingPulse}
            bombardPulse={bombardPulse}
            combatBlastPulse={combatBlastPulse}
            dockedPlanetId={dockedPlanetId}
            activeEnemies={activeEnemies}
            isFleeing={Boolean(fleeState?.active)}
            combatMissionTarget={combatMissionTarget}
            planetaryDefenseActive={
              planetaryDefenseBuff
                ? {
                    active: planetaryDefenseBuff.active,
                    nonce: planetaryDefenseBuff.nonce,
                    shipCount: planetaryDefenseBuff.shipCount,
                    factionId: planetaryDefenseBuff.factionId,
                    planetId: planetaryDefenseBuff.planetId,
                  }
                : null
            }
            defenseCombatBonusPct={planetaryDefenseBuff?.bonusPct ?? 0}
            planetDefenseCooldowns={planetDefenseCooldowns}
            squadronShips={squadronShips}
            onSelectPlanet={handleSelectPlanet}
            onSelectPhenomenon={handleSelectPhenomenon}
            onManualMapMove={handleManualMapMove}
            onArrivedAtPlanetApproach={handleArrivedAtPlanetApproach}
            onLeavePlanetApproach={handleLeavePlanetApproach}
            onStartPlanetTravel={handleTravelToPlanet}
            onStartPhenomenonTravel={handleTravelToPhenomenon}
            onOpenPhenomenonPanel={handleOpenPhenomenonPanel}
            onStartPlanetScan={handleStartPlanetScan}
            onEnterPlanetOrbit={handleEnterPlanetOrbit}
            onArrivedAtPlanetOrbit={handleArrivedAtPlanetOrbit}
            onArrivedAtPhenomenon={handleArrivedAtPhenomenon}
            onShipMoveUpdate={(pos, orbId, isMoving) => {
              shipMovingInSpaceRef.current = Boolean(isMoving && !orbId);
              if (atPhenomenonId) {
                const ph = currentSystem.phenomena.find((item) => item.id === atPhenomenonId);
                if (!ph) {
                  setAtPhenomenonId(null);
                } else {
                  let phX = ph.position.x;
                  let phZ = ph.position.z;
                  if (ph.kind === 'cometa_errante' && ph.orbitRadius) {
                    const gt = liveSimTimeRef.current.gameTimeSeconds || campaignRef.current?.gameTimeSeconds || 0;
                    const ang = (ph.orbitPhase ?? 0) + gt * (ph.orbitSpeed ?? 0.03);
                    const ecc = ph.eccentricity ?? 0.4;
                    phX = Math.cos(ang) * ph.orbitRadius;
                    phZ = Math.sin(ang) * ph.orbitRadius * (1 - ecc);
                  }
                  const maxDist =
                    ph.kind === 'buraco_negro'
                      ? currentSystem.starExclusionRadius + 6.5
                      : ph.kind === 'cometa_errante'
                      ? 14
                      : 10.5;
                  if (Math.hypot(pos.x - phX, pos.z - phZ) > maxDist) {
                    setAtPhenomenonId(null);
                  }
                }
              }
              setCampaign((prev) => {
                if (!prev) return prev;
                if (
                  prev.playerPos.x === pos.x &&
                  prev.playerPos.z === pos.z &&
                  prev.orbitingPlanetId === orbId
                ) {
                  return prev;
                }
                return { ...prev, playerPos: pos, orbitingPlanetId: orbId };
              });
            }}
            onStartMissionCombat={(mission) => {
              const facId = mission.targetFactionId ?? currentSystem.controllingFactionId ?? FACTIONS[0].id;
              const spawnCount =
                mission.type === 'guerra'
                  ? Math.max(1, (mission.warEnemyCount ?? 1) - (mission.warEnemiesDefeated ?? 0))
                  : 1;
              const enemyTech =
                mission.type === 'guerra'
                  ? computeEnemyCombatTechLevel(facId, currentSystem, currentSystem, campaign).techLevel
                  : Math.max(2, currentSystem.techLevel);
              const wave = buildEnemyWave(
                facId,
                spawnCount,
                enemyTech,
                campaign.playerPos,
                mission.targetEnemyName ?? 'Alvo Hostil',
                { isElite: mission.type === 'combate' || mission.type === 'guerra' }
              ).map((enemy, idx) => ({
                ...enemy,
                name:
                  spawnCount === 1
                    ? (mission.targetEnemyName ?? enemy.name)
                    : `${mission.targetEnemyName ?? 'Esquadra Inimiga'} ${idx + 1}`,
                huntMissionId: mission.id,
              }));
              setActiveEnemies(wave);
              soundEngine.playAlert();
              notify(
                mission.type === 'guerra'
                  ? `Combate de guerra iniciado contra ${spawnCount} nave(s) de ${FACTIONS_BY_ID[facId]?.name ?? 'inimigo'}!`
                  : `Combate iniciado contra ${mission.targetEnemyName}!`
              );
            }}
            onCombatTick={handleCombatTick}
            onPlanetDevastated={handlePlanetDevastated}
            onHazardCleared={(hazardId) => {
              setCampaign((prev) => {
                if (!prev || (prev.clearedHazards ?? []).includes(hazardId)) return prev;
                return { ...prev, clearedHazards: [...(prev.clearedHazards ?? []), hazardId] };
              });
            }}
            onPlayerMessage={(text) => notify(text)}
          />
        </ErrorBoundary>
      </div>

      {/* TOP HUD BAR: Hidden completely during Hyperspace Warp Transition */}
      {!warpTransition && (
      <>
      {showTutorial && (
        <TutorialOverlay
          onClose={() => setShowTutorial(false)}
          onStartNarratedTutorial={handleStartNarratedTutorial}
        />
      )}
      <header className="relative z-30 w-full shrink-0 px-3 py-2 bg-[#070b15]/95 border-b border-slate-800/90">
        <div className="w-full grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 lg:gap-3 text-xs">
          {/* 1. Créditos */}
          <div className="min-w-0" title="Créditos">
            <div className="flex items-center justify-between gap-1 text-slate-300 leading-tight whitespace-nowrap">
              <span className="text-[11px] sm:text-xs font-medium truncate">Créditos</span>
              <span className={`shrink-0 font-mono-tabular font-bold text-xs sm:text-sm ${HUD_METRIC_COLORS.credits.text}`}>
                {campaign.credits.toLocaleString('pt-BR')}
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full ${HUD_METRIC_COLORS.credits.bar}`}
                style={{ width: `${Math.min(100, (campaign.credits / 10000) * 100)}%` }}
              />
            </div>
          </div>

          {/* 2. Combustível */}
          <div className="min-w-0" title="Combustível">
            <div className="flex items-center justify-between gap-1 text-slate-300 leading-tight whitespace-nowrap">
              <span className="text-[11px] sm:text-xs font-medium truncate">Combustível</span>
              <span className={`shrink-0 font-mono-tabular font-bold text-xs sm:text-sm ${HUD_METRIC_COLORS.fuel.text}`}>
                {Math.round(campaign.fuel)}/{shipStats.fuelCapacity}
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full ${HUD_METRIC_COLORS.fuel.bar}`}
                style={{ width: `${Math.min(100, (campaign.fuel / Math.max(1, shipStats.fuelCapacity)) * 100)}%` }}
              />
            </div>
          </div>

          {/* 3. Casco */}
          <div className="min-w-0" title="Integridade do casco">
            <div className="flex items-center justify-between gap-1 text-slate-300 leading-tight whitespace-nowrap">
              <span className="text-[11px] sm:text-xs font-medium truncate">Casco</span>
              <span className={`shrink-0 font-mono-tabular font-bold text-xs sm:text-sm ${HUD_METRIC_COLORS.hull.text}`}>
                {Math.round(activeShip.currentHull)}/{shipStats.maxHull}
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full ${HUD_METRIC_COLORS.hull.bar}`}
                style={{ width: `${Math.min(100, (activeShip.currentHull / Math.max(1, shipStats.maxHull)) * 100)}%` }}
              />
            </div>
          </div>

          {/* 4. Suprimentos */}
          {(() => {
            const supPct = Math.max(0, Math.min(100, (campaign.supplies / 200) * 100));
            return (
              <div className="min-w-0" title="Suprimentos da expedição">
                <div className="flex items-center justify-between gap-1 text-slate-300 leading-tight whitespace-nowrap">
                  <span className="text-[11px] sm:text-xs font-medium truncate">Suprimentos</span>
                  <span className={`shrink-0 font-mono-tabular font-bold text-xs sm:text-sm ${HUD_METRIC_COLORS.supplies.text}`}>
                    {Math.round(campaign.supplies)} ({Math.round(supPct)}%)
                  </span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full ${HUD_METRIC_COLORS.supplies.bar}`}
                    style={{ width: `${supPct}%` }}
                  />
                </div>
              </div>
            );
          })()}

          {/* 5. Saúde da tripulação */}
          {(() => {
            const maxHealth = 100 + Math.max(0, campaign.healthPotency ?? 0);
            const health = campaign.crewHealth ?? 100;
            const pct = Math.max(0, Math.min(100, (health / Math.max(1, maxHealth)) * 100));
            return (
              <div className="min-w-0" title="Saúde da tripulação">
                <div className="flex items-center justify-between gap-1 text-slate-300 leading-tight whitespace-nowrap">
                  <span className="text-[11px] sm:text-xs font-medium truncate">Saúde</span>
                  <span className={`shrink-0 font-mono-tabular font-bold text-xs sm:text-sm ${HUD_METRIC_COLORS.crewHealth.text}`}>
                    {Math.round(health)}/{maxHealth}
                  </span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full ${HUD_METRIC_COLORS.crewHealth.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })()}

          {/* 6. Compartimento */}
          <div className="min-w-0" title="Compartimento de carga">
            <div className="flex items-center justify-between gap-1 text-slate-300 leading-tight whitespace-nowrap">
              <span className="text-[11px] sm:text-xs font-medium truncate">Compartimento</span>
              <span className={`shrink-0 font-mono-tabular font-bold text-xs sm:text-sm ${HUD_METRIC_COLORS.cargo.text}`}>
                {totalCargo}/{shipStats.cargoCapacity}
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full ${HUD_METRIC_COLORS.cargo.bar}`}
                style={{ width: `${Math.min(100, (totalCargo / Math.max(1, shipStats.cargoCapacity)) * 100)}%` }}
              />
            </div>
          </div>

          {/* 7. Ciclo Galáctico (atual e avanço) */}
          <TopCycleHudMetric
            galacticCycle={campaign.galacticCycle}
            fallbackElapsedSec={campaign.cycleElapsedSec}
          />
        </div>

      </header>

      {/* MIDDLE WORKSPACE: Left Collapsible Menu + Center Alerts/Drawer + Right Action Buttons */}
      <div className="relative z-20 flex-1 min-h-0 flex items-stretch gap-3 p-3 sm:p-4 pointer-events-none overflow-hidden">
        {/* LEFT COLLAPSIBLE HUD COLUMN */}
        <div
          className={`relative z-30 h-full min-h-0 shrink-0 pointer-events-none transition-[width] duration-300 ease-out ${
            leftHudCollapsed ? 'w-10' : 'w-[272px] sm:w-[300px]'
          }`}
        >
          {/* Arrow Toggle Button: stays pinned at top-left when menu slides off */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setLeftHudCollapsed((v) => !v);
            }}
            className="pointer-events-auto absolute left-0 top-0 z-30 w-10 h-10 rounded-lg bg-[#070b15]/92 hover:border-cyan-400/80 border border-slate-700/90 text-cyan-300 flex items-center justify-center cursor-pointer shadow-lg backdrop-blur-sm transition-colors"
            title={leftHudCollapsed ? 'Expandir menu esquerdo' : 'Recolher menu esquerdo'}
            aria-label={leftHudCollapsed ? 'Expandir menu esquerdo' : 'Recolher menu esquerdo'}
          >
            {leftHudCollapsed ? (
              <ChevronRight className="w-5 h-5" />
            ) : (
              <ChevronLeft className="w-5 h-5" />
            )}
          </button>

          {/* Left Menu Body: slides left out of view when collapsed */}
          <div
            className={`w-[272px] sm:w-[300px] h-full min-h-0 flex flex-col items-start gap-2 transition-all duration-300 ease-out ${
              leftHudCollapsed
                ? '-translate-x-[calc(100%+24px)] opacity-0 pointer-events-none'
                : 'translate-x-0 opacity-100 pointer-events-auto'
            }`}
          >
            <div className="flex items-center gap-1.5 w-full shrink-0 pl-[46px]">
              <button
                type="button"
                onClick={() => setTimeScale((v) => (v === 1 ? 2 : v === 2 ? 4 : 1))}
                className="flex-1 h-10 px-2.5 rounded-lg bg-[#070b15]/90 hover:border-cyan-400/70 border border-slate-700/90 text-cyan-300 text-[18px] font-mono-tabular font-semibold flex items-center justify-center gap-1 cursor-pointer shadow-lg backdrop-blur-sm leading-tight"
                title="Velocidade de simulação"
              >
                <Gauge className="w-4 h-4 shrink-0" />
                <span>{timeScale}×</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setRealtimeLight((v) => !v);
                }}
                className={`h-10 px-3 rounded-lg border text-[18px] font-semibold flex items-center justify-center cursor-pointer shadow-lg backdrop-blur-sm shrink-0 ${
                  realtimeLight
                    ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                    : 'bg-[#070b15]/90 border-slate-700/90 text-slate-300 hover:border-amber-300/70'
                }`}
                title={realtimeLight ? 'Desativar iluminação em tempo real' : 'Ativar iluminação em tempo real'}
                aria-pressed={realtimeLight}
              >
                <Sun className="w-4 h-4 shrink-0" />
              </button>
            </div>

            {/* Priority Stack: Missões > Planetas > Sistema (Missões pushes Planetas & Sistema downward without an inner scrollbar) */}
            <div
              data-tutorial-scroll="left-hud"
              className="w-full min-h-0 flex-1 overflow-y-auto flex flex-col gap-2 pr-0.5"
            >
              <MissionCornerHud
                campaign={campaign}
                minimized={!missionsHudOpen}
                onToggleMinimize={() => setMissionsHudOpen((v) => !v)}
                onOpenMission={(m) => {
                  soundEngine.playClick();
                  setMissionTabSync({
                    seq: Date.now(),
                    tab: m.type === 'missao_principal' ? 'principal' : 'aceitas',
                  });
                  setDrawer({ kind: 'missions' });
                }}
                onOpenMainMissionPanel={() => {
                  soundEngine.playClick();
                  setMissionTabSync({ seq: Date.now(), tab: 'principal' });
                  setDrawer({ kind: 'missions' });
                }}
                onOpenMissionsPanel={() => {
                  soundEngine.playClick();
                  setDrawer((d) => (d.kind === 'missions' ? { kind: 'none' } : { kind: 'missions' }));
                }}
                onAcceptMainMission={handleAcceptMainMission}
                onOpenMainMission={handleOpenMainMission}
                className="shrink-0"
                listClassName=""
              />

              {(currentSystem.planets.length > 0 || currentSystem.phenomena.length > 0) && (
                planetsHudOpen ? (
                <div
                  data-tutorial-id="left-planets-list"
                  className="shrink-0 rounded-xl border border-slate-800/90 bg-[#090e1a]/92 shadow-lg overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 border-b border-slate-800/80 bg-cyan-500/10">
                    <div className="text-sm font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5 truncate">
                      <Globe2 className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span className="truncate">Planetas ({currentSystem.planets.length})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPlanetsHudOpen(false)}
                      className="p-1 rounded-md text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer shrink-0 text-[18px]"
                      title="Minimizar planetas do sistema"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-2 space-y-2">
                    {currentSystem.planets.length > 0 && (
                      <div className="flex flex-col gap-1">
                        {currentSystem.planets.map((p) => {
                          const isOrb = campaign.orbitingPlanetId === p.id;
                          const isSel =
                            focusedPlanetId === p.id ||
                            (drawer.kind === 'planet' && drawer.planetId === p.id);
                          const isScanned = campaign.scannedPlanetIds.includes(p.id);
                          const lv = getPlanetCurrentLevel(p, campaign);
                          const lvStyle = getLevelStyle(lv, 'planet');
                          return (
                            <button
                              key={p.id}
                              type="button"
                              data-tutorial-id={p.id === tutorialDemoPlanetId ? 'left-planet-demo' : undefined}
                              onClick={() => handleSelectPlanet(p.id)}
                              className={`text-left px-2.5 py-1.5 rounded-lg border text-[18px] leading-snug flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                                isSel
                                  ? 'bg-slate-800/95 border-cyan-400 text-white'
                                  : 'bg-slate-950/75 border-slate-800/90 text-slate-200 hover:border-slate-600'
                              }`}
                            >
                              <span className="truncate">
                                <span className="font-mono-tabular text-slate-400 mr-1">{p.index + 1}.</span>
                                {p.name}
                              </span>
                              <span className="flex items-center gap-1 shrink-0 font-mono-tabular text-xs">
                                {isOrb && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-bold">
                                    Órbita
                                  </span>
                                )}
                                {isScanned ? (
                                  <span className={`px-1.5 py-0.5 rounded border font-semibold ${lvStyle.badge}`}>
                                    {lv}
                                  </span>
                                ) : !isOrb ? (
                                  <span className="px-1.5 py-0.5 rounded border bg-slate-900 border-slate-700 text-amber-300 font-semibold">
                                    ?
                                  </span>
                                ) : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {currentSystem.phenomena.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-800/80 space-y-1">
                        <div className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>Fenômenos ({currentSystem.phenomena.length})</span>
                        </div>
                        <div className="flex flex-col gap-1">
                          {currentSystem.phenomena.map((ph) => {
                            const isSel =
                              focusedPhenomenonId === ph.id ||
                              (drawer.kind === 'phenomenon' && drawer.phenomenonId === ph.id);
                            return (
                              <button
                                key={ph.id}
                                type="button"
                                onClick={() => handleSelectPhenomenon(ph.id)}
                                className={`text-left px-2.5 py-1.5 rounded-lg border text-[18px] leading-snug flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                                  isSel
                                    ? 'bg-slate-800/95 border-amber-400 text-white'
                                    : 'bg-slate-950/75 border-slate-800/90 text-amber-200 hover:border-amber-500/60'
                                }`}
                              >
                                <span className="truncate">{ph.name}</span>
                                <span className="font-mono-tabular text-xs text-slate-400 shrink-0">
                                  T{ph.minTechTier}+
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                ) : (
                <button
                  type="button"
                  onClick={() => setPlanetsHudOpen(true)}
                  className="shrink-0 w-full px-3 py-2 rounded-lg border border-slate-700/90 bg-[#090e1a]/92 text-[18px] font-bold text-cyan-300 flex items-center justify-between gap-1.5 cursor-pointer shadow-lg leading-tight"
                  title="Mostrar planetas e fenômenos do sistema"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Globe2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="truncate">
                      Planetas ({currentSystem.planets.length})
                      {currentSystem.phenomena.length > 0 ? ` · Fen. (${currentSystem.phenomena.length})` : ''}
                    </span>
                  </span>
                  <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
                )
              )}

              {/* Informações do Sistema (Collapsible container below Missões and Planetas) */}
              {systemHudOpen ? (
                <div className="w-full shrink-0 rounded-xl border border-slate-800/90 bg-[#090e1a]/94 shadow-lg overflow-hidden">
                  <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 border-b border-slate-800/80 bg-slate-900/50">
                    <div className="text-sm font-bold text-cyan-400 uppercase tracking-wider truncate">
                      Informações do Sistema
                    </div>
                    <button
                      type="button"
                      onClick={() => setSystemHudOpen(false)}
                      className="p-1 rounded-md text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer shrink-0 text-[18px]"
                      title="Minimizar informações do sistema"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="px-3 py-2.5 flex flex-col gap-1.5">
                    <div className="text-2xl font-display font-bold text-white leading-tight">
                      {currentSystem.name}
                    </div>
                    <div
                      className="text-sm font-semibold leading-snug flex items-center gap-2 min-w-0"
                      style={{ color: systemOwnership.displayColor }}
                    >
                      {systemOwner && (
                        <FactionFlag
                          factionId={systemOwner.id}
                          color={systemOwnership.displayColor}
                          size={26}
                        />
                      )}
                      <span className="truncate">{systemOwner ? systemOwner.name : 'Espaço Selvagem'}</span>
                    </div>
                    {systemOwnership.dominatedByLabel && (
                      <div
                        className="px-2 py-0.5 rounded-md border text-xs font-semibold w-fit"
                        style={{
                          color: systemOwnership.displayColor,
                          borderColor: `${systemOwnership.displayColor}66`,
                          backgroundColor: `${systemOwnership.displayColor}1f`,
                        }}
                      >
                        {systemOwnership.dominatedByLabel}
                      </div>
                    )}
                    <div
                      className={`px-2.5 py-1 rounded-lg border text-sm font-semibold font-mono-tabular ${
                        getLevelStyle(currentSystem.conflictLevel, 'conflict').badge
                      }`}
                    >
                      Tensão nível {currentSystem.conflictLevel} de 5
                    </div>
                    <div
                      className={`px-2.5 py-1 rounded-lg border text-sm font-semibold font-mono-tabular ${
                        getLevelStyle(currentSystem.techLevel, 'tech').badge
                      }`}
                    >
                      Tecnologia nível {currentSystem.techLevel}
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSystemHudOpen(true)}
                  className="shrink-0 w-full px-3 py-2 rounded-lg border border-slate-700/90 bg-[#090e1a]/92 text-[18px] font-bold text-cyan-300 flex items-center justify-between gap-1.5 cursor-pointer shadow-lg leading-tight"
                  title="Mostrar informações do sistema"
                >
                  <span className="truncate">Sistema: {currentSystem.name}</span>
                  <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* CENTER WORKSPACE: Alerts + Centered Menu Drawer (between Left Menu and Right Buttons) */}
        <div className="sm:relative z-20 flex-1 min-w-0 h-full min-h-0 flex flex-col items-stretch justify-start pointer-events-none">
          {/* Center Alerts & Toasts */}
          <div
            className={`w-full flex flex-col items-center gap-2.5 min-w-0 pointer-events-none ${
              rightPanelOpen
                ? 'hidden sm:flex sm:absolute sm:top-0 sm:inset-x-0 sm:z-40'
                : 'flex-1 min-h-0'
            }`}
          >
            {hostileCountdown !== null && hostileCountdown > 0 && (
              <div className="pointer-events-auto px-4 py-2 rounded-lg bg-rose-950/95 border border-rose-500 text-rose-200 text-sm font-semibold flex items-center gap-2 shadow-xl">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  Órbita hostil! Patrulha de defesa decolando em{' '}
                  <span className="font-mono-tabular text-white">{Math.ceil(hostileCountdown)}s</span>
                </span>
              </div>
            )}

            {fleeState?.active && (
              <div className="pointer-events-auto px-5 py-2.5 rounded-xl bg-amber-950/95 border-2 border-amber-400/90 text-amber-100 text-sm font-semibold flex items-center gap-3 shadow-2xl">
                <span>
                  Manobra de fuga entre planetas e asteroides ·{' '}
                  <span className="font-mono-tabular text-white">
                    {Math.max(0, fleeState.durationSec - fleeState.elapsedSec).toFixed(1)}s
                  </span>{' '}
                  (Chance: {fleeState.chancePct}%)
                </span>
              </div>
            )}

            {lowCrewHealthWarning && (
              <div className="pointer-events-auto px-4 py-2 rounded-xl bg-rose-950/95 border-2 border-rose-500/90 text-rose-100 text-sm font-semibold flex items-center gap-2.5 shadow-2xl">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  Aviso: Saúde da tripulação baixa (
                  <span className="font-mono-tabular text-white">
                    {Math.round(campaign.crewHealth ?? 100)}/{100 + Math.max(0, campaign.healthPotency ?? 0)}
                  </span>
                  )! Descanse em órbita ou use suprimentos médicos.
                </span>
              </div>
            )}

            {lowSuppliesWarning && (
              <div className="pointer-events-auto px-4 py-2 rounded-xl bg-amber-950/95 border-2 border-amber-400/90 text-amber-100 text-sm font-semibold flex items-center gap-2.5 shadow-2xl">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {campaign.supplies <= 0
                    ? 'Crítico: Suprimentos esgotados (0%)! Eficiência da tripulação reduzida pela metade.'
                    : `Aviso: Suprimentos abaixo de 50% (${Math.round((campaign.supplies / 200) * 100)}% · ${Math.round(campaign.supplies)} un.). Reabasteça no comércio.`}
                </span>
              </div>
            )}

            {toastMsg && (
              <div className="pointer-events-auto max-w-xl w-full sm:w-auto px-5 py-3.5 rounded-xl bg-[#081122]/96 border-2 border-cyan-400/80 text-slate-50 text-sm font-semibold leading-snug shadow-[0_12px_40px_rgba(0,0,0,0.8)] flex items-center justify-between gap-3 flex-wrap">
                <span className="flex-1 min-w-0">{toastMsg.message}</span>
                <div className="flex items-center gap-2 shrink-0">
                  {toastMsg.actionLabel && toastMsg.onAction && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        toastMsg.onAction?.();
                        setToastMsg(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[18px] font-bold cursor-pointer shadow-sm leading-tight"
                    >
                      {toastMsg.actionLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setToastMsg(null)}
                    className="text-[18px] text-slate-300 hover:text-white shrink-0 px-2.5 py-0.5 rounded bg-slate-800/80 cursor-pointer leading-tight"
                    title="Fechar aviso"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            {!rightPanelOpen && contextualTip && !showGalacticMap && !activeEventPanelOpen && !narratedTutorialActive && (
              <div className="pointer-events-auto mt-auto max-w-lg w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#091529]/95 border border-cyan-400/60 text-cyan-100 text-sm font-medium leading-snug shadow-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{contextualTip.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setContextualTip(null);
                  }}
                  className="px-3 py-1 rounded-md bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-200 text-[18px] font-semibold cursor-pointer shrink-0 leading-tight"
                >
                  Entendi
                </button>
              </div>
            )}
          </div>

          {cycleTransitionBanner && (
            <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-[65] w-[min(92vw,540px)] px-2">
              <div
                className={`pointer-events-auto rounded-2xl border-2 px-5 py-4 shadow-[0_18px_50px_rgba(0,0,0,0.88)] ${
                  cycleTransitionBanner.phase === 'loading'
                    ? 'border-violet-400/90 bg-[#0d1226]/96'
                    : 'border-violet-300/90 bg-[#0d142a]/96'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${
                        cycleTransitionBanner.phase === 'loading'
                          ? 'bg-violet-500/20 border-violet-400/60 text-violet-300'
                          : 'bg-violet-500/25 border-violet-300/60 text-violet-200'
                      }`}
                    >
                      <RefreshCw
                        className={`w-5 h-5 ${
                          cycleTransitionBanner.phase === 'loading' ? 'animate-spin' : ''
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] uppercase tracking-[0.16em] font-bold text-violet-300">
                        {cycleTransitionBanner.phase === 'loading'
                          ? 'Transição de Ciclo Galáctico'
                          : `Ciclo Galáctico #${cycleTransitionBanner.cycle}`}
                      </div>
                      <div className="text-base font-bold text-white leading-snug">
                        {cycleTransitionBanner.phase === 'loading'
                          ? `Trocando para o Ciclo #${cycleTransitionBanner.cycle}...`
                          : `Ciclo #${cycleTransitionBanner.cycle} iniciado no sistema atual`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono-tabular text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-violet-200">
                      {Math.round(cycleTransitionBanner.progressPct)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setCycleTransitionBanner(null)}
                      className="text-sm text-slate-300 hover:text-white px-2 py-0.5 rounded bg-slate-800/80 cursor-pointer leading-tight"
                      title="Fechar aviso"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div className="mt-3 h-3 w-full rounded-full bg-slate-900 border border-slate-700/90 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${HUD_METRIC_COLORS.cycle.bar}`}
                    style={{ width: `${cycleTransitionBanner.progressPct}%` }}
                  />
                </div>

                <div className="mt-2 text-xs font-medium text-slate-200 leading-relaxed">
                  {cycleTransitionBanner.phase === 'loading'
                    ? 'O ciclo está sendo trocado: atualizando itens, comércio e contratos do sistema atual e frentes galácticas...'
                    : cycleTransitionBanner.announcement ??
                      'Comércio, itens e contratos do sistema solar atual foram renovados.'}
                </div>
              </div>
            </div>
          )}

          {/* Mobile portrait (< sm) floating toast fallback when drawer fills screen */}
          {rightPanelOpen && toastMsg && (
            <div className="game-portrait-toast pointer-events-auto fixed inset-x-3 top-20 z-50 flex items-center justify-between gap-2.5 flex-wrap rounded-xl border-2 border-cyan-400/80 bg-[#081122]/98 px-4 py-3 text-sm font-semibold leading-snug text-slate-50 shadow-2xl sm:hidden">
              <span className="flex-1 min-w-0">{toastMsg.message}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {toastMsg.actionLabel && toastMsg.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      toastMsg.onAction?.();
                      setToastMsg(null);
                    }}
                    className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[18px] font-bold cursor-pointer leading-tight"
                  >
                    {toastMsg.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setToastMsg(null)}
                  className="text-[18px] text-slate-300 hover:text-white shrink-0 px-2.5 py-0.5 rounded bg-slate-800/80 cursor-pointer leading-tight"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* CENTERED MENU DRAWER (Nave, Planetas, Fenômenos, Codex, Missões, Guerra, Combate, Consumíveis) */}
          {rightPanelOpen && (
            <div className="game-drawer w-full pointer-events-auto h-full shrink-0 shadow-2xl transition-all duration-200 sm:rounded-2xl sm:border sm:border-slate-500/70 overflow-hidden bg-[#152036]">
              <ErrorBoundary
                fallbackTitle="Erro ao carregar painel"
                onReset={() => setDrawer({ kind: 'none' })}
              >
              {(drawer.kind === 'planet' || drawer.kind === 'phenomenon') && (
                <PlanetPanel
                  system={currentSystem}
                  planet={selectedPlanet}
                  phenomenon={selectedPhenomenon}
                  campaign={campaign}
                  miningTargetId={mining?.depositId ?? null}
                  miningProgress={mining?.progress ?? 0}
                  atPhenomenon={Boolean(selectedPhenomenon && atPhenomenonId === selectedPhenomenon.id)}
                  onClose={() => {
                    setDrawer({ kind: 'none' });
                    setFocusedPlanetId(null);
                    setFocusedPhenomenonId(null);
                  }}
                  onTabChange={handlePlanetTabChange}
                  onTriggerLanding={triggerLandingPulse}
                  onTravelToPhenomenon={handleTravelToPhenomenon}
                  onToggleMining={(depositId, resourceId, ratePerSec, surface) => {
                    if (!selectedPlanet) return;
                    soundEngine.playClick();
                    if (surface) triggerLandingPulse(selectedPlanet.id);
                    setMining({
                      planetId: selectedPlanet.id,
                      depositId,
                      resourceId,
                      ratePerSec,
                      progress: 0,
                      surface,
                      warmup: surface ? 1.6 : 0,
                    });
                  }}
                  onStopMining={() => setMining(null)}
                  onExtractGround={handleExtractGround}
                  onRevealExistence={handleRevealExistence}
                  onBombardPlanet={handleBombardPlanet}
                  bombardCooldownSec={bombardWeaponCooldownSec}
                  onDestroyMovingHazard={(hazardId) => {
                    soundEngine.playExplosion();
                    setCampaign((prev) => {
                      if (!prev || (prev.clearedHazards ?? []).includes(hazardId)) return prev;
                      return { ...prev, clearedHazards: [...(prev.clearedHazards ?? []), hazardId] };
                    });
                    if (focusedPhenomenonId === hazardId) setFocusedPhenomenonId(null);
                    if (atPhenomenonId === hazardId) setAtPhenomenonId(null);
                    setDrawer({ kind: 'none' });
                    notify('O cometa se parte. O que resta dele não chega a mundo nenhum.');
                  }}
                  onBuyExtractionLicense={handleBuyExtractionLicense}
                  onCreateHeadquarters={handleCreateHeadquarters}
                  onAcceptMission={handleAcceptMission}
                  onCompleteMission={handleCompleteMission}
                  onContactCiv={(pl) => {
                    soundEngine.playClick();
                    triggerLandingPulse(pl.id);
                    setVnNodes([buildLevel2ContactDialogue(pl, campaign)]);
                    setVnIndex(0);
                  }}
                  onDescendPlanet={handleDescendPlanet}
                  onColonizePlanet={handleColonizePlanet}
                  onBuyResource={(resourceId, qty, unitPrice) => handleBuyResource(resourceId, qty, unitPrice, true)}
                  onSellResource={handleSellResource}
                  onBuyConsumable={handleBuyConsumable}
                  onSellConsumable={handleSellConsumable}
                  onBuyEquipment={handleBuyEquipment}
                  onSellDepotGear={handleSellDepotGear}
                  onBuyBlueprint={handleBuyBlueprint}
                  onCraftBlueprint={handleCraftBlueprint}
                  onBuyHull={handleBuyHull}
                  onSellShip={handleSellShip}
                  onHireCrew={handleHireCrew}
                  onInteractPhenomenon={handleInteractPhenomenon}
                  onTriggerPlanetaryEvent={(triggerKey, targetPlanet) => {
                    soundEngine.playClick();
                    const isSurfaceOp =
                      triggerKey === 'ESCANEANDO_RUINAS' ||
                      triggerKey === 'COLETANDO_AMOSTRAS' ||
                      triggerKey === 'DESCANSANDO_NO_ACAMPAMENTO';
                    if (isSurfaceOp) {
                      const prevOv = campaign.planetOverrides[targetPlanet.id] ?? {};
                      const liveGt = Math.max(campaign.gameTimeSeconds, liveSimTimeRef.current.gameTimeSeconds);
                      const waitSec = Math.ceil((prevOv.lastSurfaceOpAt ?? -9999) + 60 - liveGt);
                      if (waitSec > 0) {
                        notify(`Aguarde ${waitSec}s para realizar outra operação de superfície em ${targetPlanet.name}.`);
                        return;
                      }
                      setCampaign((prev) => {
                        if (!prev) return prev;
                        const maxH = 100 + Math.max(0, prev.healthPotency ?? 0);
                        const ov = prev.planetOverrides[targetPlanet.id] ?? {};
                        const gt = Math.max(prev.gameTimeSeconds, liveSimTimeRef.current.gameTimeSeconds);
                        return {
                          ...prev,
                          gameTimeSeconds: gt,
                          ...(triggerKey === 'DESCANSANDO_NO_ACAMPAMENTO'
                            ? { crewHealth: Math.min(maxH, (prev.crewHealth ?? 100) + 6) }
                            : {}),
                          planetOverrides: {
                            ...prev.planetOverrides,
                            [targetPlanet.id]: {
                              ...ov,
                              lastSurfaceOpAt: gt,
                            },
                          },
                        };
                      });
                    } else if (triggerKey === 'CONVERSANDO_NPC') {
                      const npcMain = campaign.missions.find(
                        (m) =>
                          m.status === 'aceita' &&
                          m.type === 'missao_principal' &&
                          m.mainMissionAction === 'contato_npc' &&
                          !m.mainMissionActionDone &&
                          m.targetPlanetId === targetPlanet.id
                      );
                      if (npcMain?.mainMissionStoryKey) {
                        setCampaign((prev) => {
                          if (!prev) return prev;
                          return {
                            ...prev,
                            missions: prev.missions.map((m) =>
                              m.id === npcMain.id ? { ...m, mainMissionActionDone: true } : m
                            ),
                          };
                        });
                        openMainMissionForMission(npcMain, campaign);
                        return;
                      }
                      const prevOv = campaign.planetOverrides[targetPlanet.id] ?? {};
                      const liveGt = Math.max(campaign.gameTimeSeconds, liveSimTimeRef.current.gameTimeSeconds);
                      const waitSec = Math.ceil((prevOv.lastNpcTalkAt ?? -9999) + 60 - liveGt);
                      if (waitSec > 0) {
                        notify(`Aguarde ${waitSec}s para conversar novamente com os habitantes de ${targetPlanet.name}.`);
                        return;
                      }
                      setCampaign((prev) => {
                        if (!prev) return prev;
                        const ov = prev.planetOverrides[targetPlanet.id] ?? {};
                        const gt = Math.max(prev.gameTimeSeconds, liveSimTimeRef.current.gameTimeSeconds);
                        return {
                          ...prev,
                          gameTimeSeconds: gt,
                          planetOverrides: {
                            ...prev.planetOverrides,
                            [targetPlanet.id]: {
                              ...ov,
                              lastNpcTalkAt: gt,
                            },
                          },
                        };
                      });
                    }
                    const fired = triggerNarrativeEvent(triggerKey, {
                      planet: targetPlanet,
                      ignoreCooldown: true,
                    });
                    if (!fired) {
                      notify('A equipe não detectou ocorrências incomuns neste momento.');
                    }
                  }}
                  tutorialSync={
                    tutorialSync
                      ? {
                          seq: tutorialSync.seq,
                          tab: tutorialSync.planetTab,
                          marketMode: tutorialSync.planetMarketMode,
                          infoCollapsed: tutorialSync.planetInfoCollapsed,
                        }
                      : undefined
                  }
                />
              )}

              {drawer.kind === 'ship' && (
                <ShipAndCrewPanel
                  campaign={campaign}
                  inOrbit={Boolean(campaign.orbitingPlanetId)}
                  damageItemCooldownSec={damageItemCooldownSec}
                  onClose={() => setDrawer({ kind: 'none' })}
                  onUseConsumable={handleUseConsumable}
                  onEquipFromDepot={handleEquipFromDepot}
                  onUnequip={handleUnequipToCompartment}
                  onUnequipCrewGear={handleUnequipCrewGear}
                  onSendResourceToVault={(resourceId, qty) => applyVault((state) => sendResourceToVault(state, resourceId, qty))}
                  onSendConsumableToVault={(consumableId, qty) =>
                    applyVault((state) => sendConsumableToVault(state, consumableId, qty))
                  }
                  onSendDepotToVault={(depotUid) => applyVault((state) => sendDepotGearToVault(state, depotUid))}
                  onSendInstalledToVault={(category, itemId, slotIndex) =>
                    applyVault((state) => sendInstalledGearToVault(state, category, itemId, slotIndex))
                  }
                  onSendCrewGearToVault={(crewGearUid) =>
                    applyVault((state) => sendCrewGearToVault(state, crewGearUid))
                  }
                  onEquipFromVault={(gearUid, shipUid) => applyVault((state) => equipVaultGear(state, gearUid, shipUid))}
                  onWithdrawResource={(resourceId, qty) =>
                    applyVault((state) => withdrawResourceFromVault(state, resourceId, qty))
                  }
                  onWithdrawConsumable={(consumableId, qty) =>
                    applyVault((state) => withdrawConsumableFromVault(state, consumableId, qty))
                  }
                  onWithdrawGear={(gearUid) => applyVault((state) => withdrawGearFromVault(state, gearUid))}
                  onUseVaultConsumable={(consumableId) => handleUseConsumable(consumableId, 'cofre')}
                  onSwitchShip={(uid) => {
                    if (campaign.factionCommand?.activePatrol?.shipUid === uid) {
                      notify('Esta nave está em patrulha pela facção até o próximo ciclo.');
                      return;
                    }
                    soundEngine.playClick();
                    let newFacName: string | undefined;
                    setCampaign((prev) => {
                      if (!prev) return prev;
                      const res = applyShipSwitchAndFaction(prev, uid);
                      newFacName = res.switchedFactionName;
                      return res.next;
                    });
                    if (newFacName) {
                      notify(`Nave comandada trocada! Sua facção ativa agora é ${newFacName}.`);
                    }
                  }}
                  onToggleCrewStatus={handleToggleCrewStatus}
                  onDismissCrew={handleDismissCrew}
                  onSpendAttributePoint={handleSpendAttributePoint}
                  tutorialSync={
                    tutorialSync
                      ? {
                          seq: tutorialSync.seq,
                          tab: tutorialSync.shipTab,
                        }
                      : undefined
                  }
                />
              )}

              {(drawer.kind === 'missions' || drawer.kind === 'codex' || drawer.kind === 'logbook') && (
                <MissionsAndCodexPanel
                  mode={drawer.kind}
                  campaign={campaign}
                  currentSystem={currentSystem}
                  onClose={() => setDrawer({ kind: 'none' })}
                  onAcceptMission={handleAcceptMission}
                  onCompleteMission={handleCompleteMission}
                  onAbandonMission={handleAbandonMission}
                  onFormAlliance={handleFormAlliance}
                  onAcceptMainMission={handleAcceptMainMission}
                  onOpenMainMission={handleOpenMainMission}
                  onReviewMainMission={handleReviewMainMission}
                  missionTabSync={missionTabSync}
                  onOpenTutorial={() => {
                    soundEngine.playClick();
                    setShowTutorial(true);
                  }}
                  muted={muted}
                  onToggleMute={handleToggleMute}
                  isFullscreen={isFullscreen}
                  onToggleFullscreen={() => {
                    if (isFullscreen) exitGameFullscreen();
                    else enterGameFullscreen(true);
                  }}
                  tutorialSync={
                    tutorialSync
                      ? {
                          seq: tutorialSync.seq,
                          codexTab: tutorialSync.codexTab,
                        }
                      : undefined
                  }
                />
              )}

              {drawer.kind === 'war' && (
                <GalacticWarPanel
                  campaign={campaign}
                  onClose={() => setDrawer({ kind: 'none' })}
                  onAdvanceCycle={() => {
                    soundEngine.playClick();
                    setCampaign((prev) => {
                      if (!prev) return prev;
                      const baseGt = Math.max(prev.gameTimeSeconds, liveSimTimeRef.current.gameTimeSeconds);
                      const res = advanceGalacticCycleWithCommand({
                        ...prev,
                        gameTimeSeconds: baseGt + GALACTIC_CYCLE_DURATION_SEC,
                      });
                      pendingCycleAnnouncementRef.current =
                        res.announcements.length > 0 ? res.announcements[0] : null;
                      liveSimTimeRef.current.cycleElapsedSec = 0;
                      liveSimTimeRef.current.pendingSupplyDrain = 0;
                      liveSimTimeRef.current.pendingCrewHealthDelta = 0;
                      liveSimTimeRef.current.gameTimeSeconds = res.nextCampaign.gameTimeSeconds;
                      setLiveCycleClock(res.nextCampaign.galacticCycle, 0, true);
                      return res.nextCampaign;
                    });
                  }}
                  onClaimSupremeCaptain={() => {
                    soundEngine.playClick();
                    const res = claimSupremeCaptaincy(campaign);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onDonateWarEffort={(resourceId, qty) => {
                    soundEngine.playClick();
                    const res = donateResourceToWarEffort(campaign, resourceId, qty);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onDispatchPatrol={(shipUid, targetSystemId) => {
                    soundEngine.playClick();
                    const res = dispatchReserveShipPatrol(campaign, shipUid, targetSystemId);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onChooseRank3Mode={(mode) => {
                    soundEngine.playClick();
                    const res = chooseRank3WarMode(campaign, mode);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onToggleSquadronShip={(shipUid) => {
                    soundEngine.playClick();
                    const res = toggleSquadronShip(campaign, shipUid);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onConfigureResourceCollection={(shipUids, resourceId) => {
                    soundEngine.playClick();
                    const res = configureResourceCollection(campaign, shipUids, resourceId);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onOrderOffensive={(warId) => {
                    soundEngine.playClick();
                    const res = orderCoordinatedOffensive(campaign, warId);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onExecutiveDiplomacy={(action, targetFactionId) => {
                    soundEngine.playClick();
                    const res = executeExecutiveDiplomacy(campaign, action, targetFactionId);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onRequestWarAlliance={(targetFactionId) => {
                    soundEngine.playClick();
                    const res = requestWarAlliance(campaign, targetFactionId);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onCallAlliesToWar={(targetEnemyFactionId) => {
                    soundEngine.playClick();
                    const res = callAlliesToJointWar(campaign, targetEnemyFactionId);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onDemandSurrender={(targetFactionId) => {
                    soundEngine.playClick();
                    const res = demandFactionSurrender(campaign, targetFactionId);
                    if (res.ok) setCampaign(res.state);
                    notify(res.message);
                  }}
                  onOpenHegemonyDecree={() => {
                    soundEngine.playClick();
                    setShowHegemonyModal(true);
                  }}
                  onSetSupremeColonize={(systemId) => {
                    soundEngine.playClick();
                    setCampaign((prev) => {
                      if (!prev) return prev;
                      const cmd = normalizeFactionCommand(prev.factionCommand);
                      return {
                        ...prev,
                        factionCommand: { ...cmd, supremeColonizeSystemId: systemId },
                      };
                    });
                    notify(
                      systemId
                        ? 'Alvo de colonização do próximo ciclo definido pelo Capitão Supremo!'
                        : 'Alvo de colonização retornado ao automático.'
                    );
                  }}
                  onSetSupremePriorityEnemy={(factionId) => {
                    soundEngine.playClick();
                    setCampaign((prev) => {
                      if (!prev) return prev;
                      const cmd = normalizeFactionCommand(prev.factionCommand);
                      return {
                        ...prev,
                        factionCommand: { ...cmd, supremePriorityEnemyFactionId: factionId },
                      };
                    });
                    notify(
                      factionId
                        ? `Frente prioritária definida contra ${FACTIONS_BY_ID[factionId]?.name ?? factionId}.`
                        : 'Frente prioritária removida.'
                    );
                  }}
                  onActivateSupremeShield={() => {
                    soundEngine.playClick();
                    setCampaign((prev) => {
                      if (!prev) return prev;
                      const cmd = normalizeFactionCommand(prev.factionCommand);
                      return {
                        ...prev,
                        factionCommand: { ...cmd, supremeShieldCycle: prev.galacticCycle },
                      };
                    });
                    notify('Frota Capitânia mobilizada! Nossas frentes não recuarão neste ciclo.');
                  }}
                  tutorialSync={
                    tutorialSync
                      ? {
                          seq: tutorialSync.seq,
                          filterMode: tutorialSync.warTab,
                        }
                      : undefined
                  }
                />
              )}

              {drawer.kind === 'combat' && activeEnemies.length > 0 && bonuses && (
                <CombatPanel
                  activeShip={activeShip}
                  maxHull={shipStats.maxHull}
                  maxShield={
                    planetaryDefenseBuff?.active
                      ? Math.round(shipStats.maxShield * (1 + planetaryDefenseBuff.bonusPct / 100))
                      : shipStats.maxShield
                  }
                  attackLevel={shipStats.attackLevel}
                  combatScore={shipStats.combatScore}
                  bonuses={bonuses}
                  activeEnemies={activeEnemies}
                  consumables={campaign.consumables}
                  specialAbilityIds={campaign.specialAbilityIds ?? []}
                  abilityCooldowns={campaign.abilityCooldowns ?? {}}
                  gameTimeSeconds={campaign.gameTimeSeconds}
                  fleeState={fleeState}
                  fleePreview={fleePreview}
                  damageItemCooldownSec={damageItemCooldownSec}
                  onUseConsumable={handleUseConsumable}
                  onTriggerAbility={handleTriggerAbility}
                  onStartFlee={handleStartFlee}
                  planetaryDefense={
                    playerRankInfo
                      ? {
                          inOwnFactionTerritory,
                          rank: playerRankInfo.current.rank,
                          rankTitle: playerRankInfo.current.title,
                          bonusPct:
                            planetaryDefenseBuff?.active
                              ? planetaryDefenseBuff.bonusPct
                              : playerRankInfo.current.defenseBonusPct,
                          shipCount:
                            planetaryDefenseBuff?.active
                              ? planetaryDefenseBuff.shipCount
                              : playerRankInfo.current.defenseShipCount,
                          launchPlanetName:
                            planetaryDefenseBuff?.active
                              ? planetaryDefenseBuff.planetName
                              : highestLivingPlanet?.planet.name ?? null,
                          launchPlanetLevel:
                            planetaryDefenseBuff?.active
                              ? planetaryDefenseBuff.planetLevel
                              : highestLivingPlanet?.effectiveLevel ?? null,
                          active: Boolean(planetaryDefenseBuff?.active),
                        }
                      : undefined
                  }
                  onActivatePlanetaryDefense={handleTriggerPlanetaryDefense}
                  onClose={() => setDrawer({ kind: 'none' })}
                />
              )}

              {drawer.kind === 'consumables' && (
                <ConsumablesPanel
                  campaign={campaign}
                  damageItemCooldownSec={damageItemCooldownSec}
                  onUseConsumable={handleUseConsumable}
                  onClose={() => setDrawer({ kind: 'none' })}
                />
              )}
            </ErrorBoundary>
          </div>
          )}
        </div>

        {/* RIGHT COLLAPSIBLE ACTION BUTTON MENU */}
        <div
          className={`max-sm:absolute max-sm:right-3 max-sm:top-3 sm:relative z-30 h-full min-h-0 shrink-0 pointer-events-none transition-[width] duration-300 ease-out ${
            rightHudCollapsed ? 'w-10' : 'w-[196px] sm:w-[244px]'
          }`}
        >
          {/* Arrow Toggle Button: stays pinned at top-right when right menu slides off */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setRightHudCollapsed((v) => !v);
            }}
            className="pointer-events-auto absolute right-0 top-0 z-30 w-10 h-10 rounded-lg bg-[#070b15]/92 hover:border-cyan-400/80 border border-slate-700/90 text-cyan-300 flex items-center justify-center cursor-pointer shadow-lg backdrop-blur-sm transition-colors"
            title={rightHudCollapsed ? 'Expandir menu direito' : 'Recolher menu direito'}
            aria-label={rightHudCollapsed ? 'Expandir menu direito' : 'Recolher menu direito'}
          >
            {rightHudCollapsed ? (
              <ChevronLeft className="w-5 h-5" />
            ) : (
              <ChevronRight className="w-5 h-5" />
            )}
          </button>

          {/* Right Menu Body: slides right out of view when collapsed */}
          <div
            className={`w-[196px] sm:w-[244px] pt-12 flex flex-col gap-2 transition-all duration-300 ease-out ${
              rightHudCollapsed
                ? 'translate-x-[calc(100%+24px)] opacity-0 pointer-events-none'
                : 'translate-x-0 opacity-100 pointer-events-auto'
            }`}
          >
          {activeEnemies.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setDrawer(drawer.kind === 'combat' ? { kind: 'none' } : { kind: 'combat' });
                }}
                className={`w-full h-12 px-3 rounded-xl border text-[18px] font-bold flex items-center gap-2 cursor-pointer shadow-lg backdrop-blur-sm ${
                  drawer.kind === 'combat'
                    ? 'bg-rose-600 border-rose-300 text-white'
                    : 'bg-rose-950/90 border-rose-500/80 text-rose-200 hover:bg-rose-900'
                }`}
                title={`Combate (${activeEnemies.length})`}
              >
                <Shield className="w-5 h-5 text-rose-200 shrink-0" />
                <span className="truncate">Combate ({activeEnemies.length})</span>
              </button>
              {inOwnFactionTerritory &&
                playerRankInfo &&
                playerRankInfo.current.rank >= 2 &&
                highestLivingPlanet &&
                !planetaryDefenseBuff?.active && (
                  <button
                    type="button"
                    onClick={handleTriggerPlanetaryDefense}
                    className="w-full h-12 px-3 rounded-xl border border-cyan-400/80 bg-cyan-950/80 hover:bg-cyan-500/35 text-cyan-200 text-[18px] font-bold flex items-center gap-2 cursor-pointer shadow-lg backdrop-blur-sm"
                    title={`Chamar Defesa Planetária de ${highestLivingPlanet.planet.name} (+${playerRankInfo.current.defenseBonusPct}% Ataque, Escudo e Defesa)`}
                  >
                    <Radio className="w-5 h-5 text-cyan-300 shrink-0" />
                    <span className="truncate">Defesa (+{playerRankInfo.current.defenseBonusPct}%)</span>
                  </button>
                )}
            </>
          )}
          <button
            type="button"
            data-tutorial-id="hud-btn-ship"
            onClick={() => {
              soundEngine.playClick();
              setDrawer(drawer.kind === 'ship' ? { kind: 'none' } : { kind: 'ship' });
            }}
            className={`w-full h-12 px-3 rounded-xl border text-[18px] font-semibold flex items-center gap-2 cursor-pointer shadow-lg backdrop-blur-sm ${
              drawer.kind === 'ship'
                ? 'bg-slate-800/95 border-cyan-400 text-white'
                : 'bg-[#070b15]/92 border-slate-700 text-slate-100 hover:border-cyan-400/70'
            }`}
            title={
              (campaign.character?.attributePoints ?? 0) > 0
                ? 'Você tem pontos de atributo disponíveis! Distribua em Nave & Tripulação → Personagem'
                : 'Nave & Tripulação'
            }
          >
            <Rocket className="w-5 h-5 text-cyan-400 shrink-0" />
            <span className="truncate">Nave</span>
            {(campaign.character?.attributePoints ?? 0) > 0 && (
              <span
                className="ml-auto px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-bold font-mono-tabular shrink-0"
                title="Pontos de atributo disponíveis! Clique para abrir Nave & Tripulação → Personagem"
              >
                +{campaign.character.attributePoints}
              </span>
            )}
          </button>
          <button
            type="button"
            data-tutorial-id="hud-btn-war"
            onClick={() => {
              soundEngine.playClick();
              setDrawer(drawer.kind === 'war' ? { kind: 'none' } : { kind: 'war' });
            }}
            className={`w-full h-12 px-3 rounded-xl border text-[18px] font-semibold flex items-center gap-2 cursor-pointer shadow-lg backdrop-blur-sm ${
              drawer.kind === 'war'
                ? 'bg-slate-800/95 border-rose-400 text-white'
                : 'bg-[#070b15]/92 border-slate-700 text-slate-100 hover:border-rose-400/70'
            }`}
            title={`Guerra Galáctica (${campaign.galacticWars.length}) — Ciclo ${campaign.galacticCycle}`}
          >
            <Swords className="w-5 h-5 text-rose-400 shrink-0" />
            <span className="truncate">Guerra ({campaign.galacticWars.length})</span>
            <span className={`ml-auto font-mono-tabular text-xs font-semibold shrink-0 ${HUD_METRIC_COLORS.cycle.text}`}>
              Ciclo {campaign.galacticCycle}
            </span>
          </button>
          <button
            type="button"
            data-tutorial-id="hud-btn-codex"
            onClick={() => {
              soundEngine.playClick();
              setDrawer(drawer.kind === 'codex' ? { kind: 'none' } : { kind: 'codex' });
            }}
            className={`w-full h-12 px-3 rounded-xl border text-[18px] font-semibold flex items-center gap-2 cursor-pointer shadow-lg backdrop-blur-sm ${
              drawer.kind === 'codex'
                ? 'bg-slate-800/95 border-cyan-400 text-white'
                : 'bg-[#070b15]/92 border-slate-700 text-slate-100 hover:border-amber-400/70'
            }`}
            title="Codex"
          >
            <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
            <span className="truncate">Codex</span>
          </button>
          <button
            type="button"
            data-tutorial-id="hud-btn-map"
            onClick={() => {
              soundEngine.playClick();
              setShowGalacticMap(true);
              triggerContextualTip(
                'galactic_map',
                'Dica: Clique em qualquer sistema dentro do alcance azul para ver distância, combustível e saltar.'
              );
            }}
            className="w-full h-12 px-3 rounded-xl border border-cyan-300/60 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[18px] font-semibold flex items-center gap-2 cursor-pointer shadow-lg"
            title="Mapa Galáctico"
          >
            <Compass className="w-5 h-5 shrink-0" />
            <span className="truncate">Mapa Galáctico</span>
          </button>
          <button
            type="button"
            data-tutorial-id="hud-btn-consumables"
            onClick={() => {
              soundEngine.playClick();
              setDrawer(drawer.kind === 'consumables' ? { kind: 'none' } : { kind: 'consumables' });
            }}
            className={`w-full h-12 px-3 rounded-xl border text-[18px] font-semibold flex items-center gap-2 cursor-pointer shadow-lg backdrop-blur-sm ${
              drawer.kind === 'consumables'
                ? 'bg-slate-800/95 border-emerald-400 text-white'
                : 'bg-[#070b15]/92 border-slate-700 text-slate-100 hover:border-emerald-400/70'
            }`}
            title="Consumíveis do compartimento de carga"
          >
            <FlaskConical className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="truncate">Consumíveis</span>
            <span className="ml-auto font-mono-tabular text-xs font-semibold text-emerald-300 shrink-0">
              {Object.values(campaign.consumables ?? {}).reduce((sum, q) => sum + (q > 0 ? q : 0), 0)}
            </span>
          </button>
          </div>
        </div>
      </div>
      </>
      )}

      {/* 3D GALACTIC MAP OVERLAY */}
      {showGalacticMap && !warpTransition && (
        <ErrorBoundary
          fallbackTitle="Erro no Mapa Galáctico 3D"
          onReset={() => setShowGalacticMap(false)}
        >
          <GalacticMapViewport
            campaign={campaign}
            currentSystem={currentSystem}
            depletedDeposits={depletedDeposits}
            onJumpToSystem={handleJumpToSystem}
            onRemoteScanSystem={(target) => {
              if (target.controllingFactionId !== campaign.chosenFactionId) {
                notify('O scanner da Patente 4 funciona apenas em sistemas da sua facção.');
                return;
              }
              soundEngine.playScan();
              setCampaign((prev) => {
                if (!prev || target.controllingFactionId !== prev.chosenFactionId) return prev;
                const nextScanned = prev.scannedSystemIds.includes(target.id)
                  ? prev.scannedSystemIds
                  : [...prev.scannedSystemIds, target.id];
                const facSet = new Set(prev.knownFactionIds);
                if (target.controllingFactionId) facSet.add(target.controllingFactionId);
                return {
                  ...prev,
                  scannedSystemIds: nextScanned,
                  knownFactionIds: Array.from(facSet),
                  logbook: [
                    ...prev.logbook,
                    makeLog(
                      'exploracao',
                      `Inteligência Orbital (Patente 4+): sistema ${target.name} mapeado remotamente.`,
                      prev.gameTimeSeconds
                    ),
                  ],
                };
              });
              notify(`Inteligência Orbital: dados de ${target.name} revelados sem gastar combustível!`);
            }}
            onSetSupremeColonizeTarget={(systemId) => {
              soundEngine.playClick();
              setCampaign((prev) => {
                if (!prev) return prev;
                const cmd = normalizeFactionCommand(prev.factionCommand);
                return {
                  ...prev,
                  factionCommand: { ...cmd, supremeColonizeSystemId: systemId },
                };
              });
              notify(
                systemId
                  ? 'Alvo de colonização definido pelo Capitão Supremo para o próximo ciclo!'
                  : 'Alvo de colonização removido.'
              );
            }}
            onClose={() => setShowGalacticMap(false)}
            tutorialSync={
              tutorialSync
                ? {
                    seq: tutorialSync.seq,
                    filtersOpen: tutorialSync.mapFiltersOpen,
                  }
                : undefined
            }
          />
          {(lowCrewHealthWarning || lowSuppliesWarning) && (
            <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-1.5 max-w-md w-[calc(100%-2rem)] pointer-events-none">
              {lowCrewHealthWarning && (
                <div className="px-3.5 py-1.5 rounded-xl bg-rose-950/95 border border-rose-500/90 text-rose-100 text-sm font-semibold flex items-center gap-2 shadow-2xl">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Saúde da tripulação crítica ({Math.round(campaign.crewHealth ?? 100)}/{100 + Math.max(0, campaign.healthPotency ?? 0)})!</span>
                </div>
              )}
              {lowSuppliesWarning && (
                <div className="px-3.5 py-1.5 rounded-xl bg-amber-950/95 border border-amber-400/90 text-amber-100 text-sm font-semibold flex items-center gap-2 shadow-2xl">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    {campaign.supplies <= 0
                      ? 'Suprimentos esgotados (0%)!'
                      : `Suprimentos baixos (${Math.round((campaign.supplies / 200) * 100)}% · ${Math.round(campaign.supplies)} un.)!`}
                  </span>
                </div>
              )}
            </div>
          )}
        </ErrorBoundary>
      )}

      {/* HYPERSPACE WARP TUNNEL ANIMATION (Full-Screen Space Tunnel, all menus hidden) */}
      {warpTransition && (
        <HyperspaceWarpOverlay
          targetSystemName={warpTransition.targetName}
          shipColor={warpTransition.shipColor}
          shipHullId={warpTransition.shipHullId}
          shipRarity={warpTransition.shipRarity}
          factionColor={warpTransition.factionColor}
          factionName={warpTransition.factionName}
        />
      )}

      {/* RANDOM ENCOUNTER MODAL */}
      {pendingEncounter && (
        <EncounterModal
          encounter={pendingEncounter}
          campaign={campaign}
          onStartCombat={() => {
            soundEngine.playAlert();
            setShowGalacticMap(false);
            if (!pendingEncounter.forcedCombat) {
              setCampaign((prev) =>
                prev
                  ? {
                      ...prev,
                      factionRenown: {
                        ...prev.factionRenown,
                        [pendingEncounter.factionId]: (prev.factionRenown[pendingEncounter.factionId] ?? 0) - 18,
                      },
                    }
                  : prev
              );
            }
            setActiveEnemies(pendingEncounter.enemies);
            setPendingEncounter(null);
          }}
          onPassPeacefully={() => {
            soundEngine.playClick();
            setPendingEncounter(null);
          }}
          onBuyResource={(resourceId, qty, totalCost) => {
            handleBuyResource(resourceId, qty, Math.round(totalCost / qty), false);
            setPendingEncounter((prev) =>
              prev && prev.tradeOffer
                ? {
                    ...prev,
                    tradeOffer: {
                      ...prev.tradeOffer,
                      resources: prev.tradeOffer.resources.map((r) =>
                        r.resourceId === resourceId ? { ...r, qty: Math.max(0, r.qty - qty) } : r
                      ),
                    },
                  }
                : prev
            );
          }}
          onSellResource={(resourceId, qty, unitPrice) => {
            handleSellEncounterResource(resourceId, qty, unitPrice);
          }}
          onSellInstalled={handleSellEncounterGear}
          onAcceptMission={() => {
            if (pendingEncounter.missionOffer) {
              handleAcceptMission(pendingEncounter.missionOffer);
              setPendingEncounter((prev) => (prev ? { ...prev, missionOffer: undefined } : prev));
            }
          }}
        />
      )}

      {/* NARRATIVE RANDOM EVENT MODAL (111 Events) */}
      {activeNarrativeEvent && (
        <NarrativeEventModal
          session={activeNarrativeEvent}
          hasNextEventBonus={Boolean(campaign.eventNextBonus)}
          onSelectChoice={handleSelectNarrativeChoice}
          onAdvanceScene={handleAdvanceNarrativeScene}
          onClose={handleCloseNarrativeEvent}
        />
      )}

      {/* MAIN MISSION CAMPAIGN MODAL ("Missão Principal", sem imagem) */}
      {activeMainMission && (
        <MainMissionModal
          session={activeMainMission}
          currentRenown={campaign.factionRenown[activeMainMission.factionId] ?? 0}
          onSelectChoice={handleSelectMainMissionChoice}
          onClose={handleCloseMainMission}
        />
      )}

      {/* VISUAL NOVEL OVERLAY (Opening & Level-2 Contact) */}
      {vnNodes && vnNodes[vnIndex] && (
        <VisualNovelOverlay
          node={vnNodes[vnIndex]}
          playerGender={campaign.playerGender ?? 'M'}
          onSelectChoice={handleVnChoice}
        />
      )}

      {/* HULL DESTROYED / ESCAPE POD MODAL (Section 16.2) */}
      {hullDestroyedModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#090e1a] border border-rose-500/60 rounded-2xl p-6 space-y-4 text-center shadow-2xl">
            <Skull className="w-12 h-12 text-rose-400 mx-auto" />
            <h2 className="font-display text-2xl font-bold text-white">Casco Destruído</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              A cápsula deixa o casco para trás. O compartimento de carga inteiro fica no naufrágio, e o resgate cobra um quinto dos créditos.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={handleEscapePodRescue}
                className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-[18px] cursor-pointer leading-snug"
              >
                Acionar Cápsula de Resgate (Retornar à Base)
              </button>
              <button
                type="button"
                onClick={handleResetCampaign}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[18px] font-medium cursor-pointer leading-snug"
              >
                Reiniciar Nova Campanha
              </button>
            </div>
          </div>
        </div>
      )}
      {/* NARRATED TUTORIAL PROMPT MODAL (shown after opening species & starter items) */}
      {showNarratedTutorialPrompt && !narratedTutorialActive && (
        <NarratedTutorialPromptModal
          onAccept={handleStartNarratedTutorial}
          onDecline={() => {
            soundEngine.playClick();
            setShowNarratedTutorialPrompt(false);
          }}
        />
      )}

      {/* AUTOMATIC AUDIO-SYNCED NARRATED TUTORIAL */}
      {narratedTutorialActive && (
        <NarratedTutorialController
          demoPlanetId={tutorialDemoPlanetId}
          capitalPlanetId={tutorialCapitalPlanetId}
          onSyncUi={handleTutorialSync}
          onFinish={handleFinishNarratedTutorial}
        />
      )}

      {/* SURRENDER & VASSALAGE MODAL */}
      {campaign.pendingSurrender && (
        <SurrenderVassalageModal
          surrender={campaign.pendingSurrender}
          onChooseStatute={(statute: VassalStatute) => {
            soundEngine.playClick();
            const res = applyVassalageStatute(
              campaign,
              campaign.pendingSurrender!.loserFactionId,
              campaign.pendingSurrender!.winnerFactionId,
              statute
            );
            setCampaign(res.nextCampaign);
            notify(res.message);
          }}
          onDecline={() => {
            soundEngine.playClick();
            setCampaign((prev) => {
              if (!prev) return prev;
              const pending = prev.pendingSurrender;
              return {
                ...prev,
                pendingSurrender: null,
                galacticWars: prev.galacticWars.map((war) => {
                  if (!pending) return war;
                  const pair =
                    (war.factionAId === pending.loserFactionId && war.factionBId === pending.winnerFactionId) ||
                    (war.factionBId === pending.loserFactionId && war.factionAId === pending.winnerFactionId);
                  return pair ? { ...war, score: 50, capturesA: 0, capturesB: 0 } : war;
                }),
              };
            });
            notify('Rendição recusada. A guerra continua.');
          }}
        />
      )}

      {/* ORBITAL DOCKING CHOICE MODAL (FOREIGN FACTION PLANET) */}
      {pendingDocking && (
        <OrbitalDockingModal
          docking={pendingDocking}
          credits={campaign.credits}
          onPayTax={handleChooseDockingTax}
          onUseClandestine={handleChooseClandestinePort}
        />
      )}

      {/* CUSTOMS INSPECTION MODAL */}
      {pendingCustoms && (() => {
        const chances = computeCustomsActionChances(campaign, pendingCustoms);
        return (
          <CustomsInspectionModal
            inspection={pendingCustoms}
            credits={campaign.credits}
            persuadeChancePct={chances.persuadeChancePct}
            fleeChancePct={chances.fleeChancePct}
            onBribe={handleCustomsBribe}
            onPersuade={handleCustomsPersuade}
            onFlee={handleCustomsFlee}
            onConfiscate={handleCustomsConfiscate}
          />
        );
      })()}

      {/* HEGEMONY SUPREME DECREE MODAL (PATENTE 6+ / 7) */}
      {showHegemonyModal && (() => {
        const check = canInvokeSupremeDecree(campaign);
        return (
          <HegemonyDecreeModal
            campaign={campaign}
            annexTargets={check.annexTargets}
            canFederate={check.canFederate}
            onExecuteAnnex={(targetFactionId) => {
              soundEngine.playClick();
              const res = executeSupremeDecree(campaign, 'anexacao', targetFactionId);
              if (res.ok) {
                setCampaign(res.state);
                setShowHegemonyModal(false);
              }
              notify(res.message);
            }}
            onExecuteFederation={() => {
              soundEngine.playClick();
              const res = executeSupremeDecree(campaign, 'federacao');
              if (res.ok) {
                setCampaign(res.state);
                setShowHegemonyModal(false);
              }
              notify(res.message);
            }}
            onClose={() => setShowHegemonyModal(false)}
          />
        );
      })()}
    </div>
  );
}
