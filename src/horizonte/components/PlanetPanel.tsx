import React, { useEffect, useMemo, useState } from 'react';
import {
  Radar,
  Pickaxe,
  ShoppingCart,
  Wrench,
  Users,
  MessageSquare,
  Footprints,
  Flag,
  Sparkles,
  Navigation,
  AlertTriangle,
  Info,
  X,
  Thermometer,
  Droplets,
  Gauge,
  Radiation,
  ShieldCheck,
  ShieldAlert,
  Factory,
  Coins,
  Wind,
  Activity,
  Dna,
  Crosshair,
  Zap,
  CheckCircle2,
  Bomb,
  Building2,
  FileBadge,
  Compass,
  Package,
  LifeBuoy,
  Swords,
  Layers,
  ChevronDown,
  ChevronUp,
  Rocket,
  ArrowLeft,
} from 'lucide-react';
import type {
  CrewMember,
  CrewRole,
  FactionTechStyle,
  InventoryItemRecord,
  Mission,
  MissionType,
  PlanetData,
  PlayerCampaignState,
  RandomEventTriggerKey,
  Rarity,
  StarSystemFull,
  SystemPhenomenon,
} from '../types/game';
import {
  BLUEPRINTS,
  BLUEPRINTS_BY_ID,
  CONSUMABLES,
  CONSUMABLES_BY_ID,
  EXTRACTORS,
  EXTRACTORS_BY_ID,
  HULLS,
  HULLS_BY_ID,
  JUMP_DRIVES,
  JUMP_DRIVES_BY_ID,
  RESOURCES_BY_ID,
  SHIELDS,
  SHIELDS_BY_ID,
  SUIT_GEAR,
  SUIT_GEAR_BY_ID,
  UTILITY_BY_ID,
  UTILITY_MODULES,
  WEAPONS,
  WEAPONS_BY_ID,
} from '../data/items';
import {
  CREATURES_BY_ID,
  FACTIONS,
  FACTIONS_BY_ID,
  isFactionConservative,
  LIFE_FORMS_BY_ID,
  SPECIES_BY_ID,
} from '../data/lifeforms';
import { PLANET_TYPES_BY_CODE } from '../data/planets';
import {
  checkMissionReadyInLocation,
  generateMissionsForFaction,
  getEffectivePlanetTechLevel,
  getMissionColoredSummary,
  getPlanetControllingFaction,
  getPlanetCurrentLevel,
  getPlanetEffectiveTypeCode,
  getDisplayedHabitability,
  getRenownTierName,
  planetForRisk,
} from '../data/narrative';
import { MAIN_MISSION_ACTION_LABELS } from '../data/mainMissions';
import {
  compartmentUsed,
  computeCrewBonuses,
  computeCrewHarmony,
  computeCrewMemberSupplyPerMin,
  computeShipDerivedStats,
  crewHealthRatio,
  getCrewItemMaintenancePerCycle,
  getCrewManualExtractorIds,
  getCrewSuitIds,
  getEffectiveExtractorRate,
  getEffectiveRoleSkill,
  getMaxShipExtractors,
  getSuitGearEffectiveStats,
  isCrewEquipableItem,
  isManualExtractor,
  isShipExtractor,
  TECH_SYNERGY_BONUS,
} from '../engine/combat';
import {
  blueprintStockKey,
  conflictInflationMultiplier,
  consumableStockKey,
  equipmentStockKey,
  formatTablePct,
  hullStockKey,
  planetBlueprintRemainingStock,
  planetConsumableRemainingStock,
  planetEquipmentRemainingStock,
  planetHullRemainingStock,
  planetResourceMaxStock,
  quoteSale,
  resourceSupplyBand,
  tableDeltaPct,
  unitBuyPrice,
} from '../engine/market';
import { getCrisisEffects, getFactionCrisisIndex, getFactionDisplayOwnership } from '../engine/galacticWar';
import { computePlanetPopulation, computeSystemPopulation, pickSpeciesFromPopulation } from '../engine/population';
import { neededResourceIds } from '../engine/resourceNeeds';
import {
  COLONY_COST,
  evaluatePlanetConditionRisk,
  getSystemExtractionLicenseStatus,
  HEADQUARTERS_COST,
} from '../engine/planetaryActions';
import {
  EXTRACTION_CLASS_LABELS,
  formatJumpRange,
  getCanonicalItemMeta,
  getLevelStyle,
  HUD_METRIC_COLORS,
  PLANET_LEVEL_LABELS,
  RARITY_STYLES,
} from '../utils/formatting';
import { CreatureCard } from './CreatureCard';
import { RarityBadge, TechCategoryBadge } from './TechCategoryBadge';
import {
  CrewPortraitSprite,
  EquipmentSprite,
  FactionFlag,
  HullSprite,
  PhenomenonSprite,
  PlanetSprite,
  ResourceSprite,
} from './SpriteArt';
import { SeededRNG } from '../utils/rng';

const ROLE_LABELS: Record<CrewRole, { label: string; desc: string }> = {
  piloto_navegador: { label: 'Piloto Navegador', desc: 'Reduz combustível nos saltos e reduz riscos em campos de meteoros' },
  piloto_combate: { label: 'Piloto de Combate', desc: 'Aumenta escudos e ajuda a evadir fragmentos em extração espacial' },
  engenheiro: { label: 'Engenheiro', desc: 'Regenera o casco automaticamente e potencializa kits de reparo' },
  negociador: { label: 'Negociador', desc: 'Melhora margens de compra e venda em mercados galácticos' },
  explorador: { label: 'Explorador', desc: 'Aumenta sucesso em descidas, coleta de fauna e sobrevivência' },
  minerador: { label: 'Minerador', desc: 'Acelera a extração contínua em depósitos planetários em até +130%' },
  diplomata: { label: 'Diplomata', desc: 'Amplia reputação ganho, reduz recarga de contato e facilita alianças' },
  mestre_tripulacao: { label: 'Mestre de Tripulação', desc: 'Reduz consumo de suprimentos, barateia contratação e recupera aos poucos a saúde da tripulação' },
};

function formatExtractInterval(ratePerSec: number): string {
  if (ratePerSec <= 0) return 'sem extrator compatível';
  const seconds = 1 / ratePerSec;
  const shown = seconds >= 10 ? Math.round(seconds).toString() : seconds.toFixed(1).replace('.', ',');
  return `1 unidade a cada ${shown} segundos`;
}

function ExtractResourceButton({
  resourceId,
  name,
  rarity,
  description,
  techCategory,
  activeTechCategory,
  techBonusText,
  requiredExtractorLabel,
  hasExtractor,
  remaining,
  maxAmount,
  intervalLabel,
  active,
  progress,
  disabled,
  hint,
  onToggle,
}: {
  resourceId: string;
  name: string;
  rarity: Rarity;
  description: string;
  techCategory?: FactionTechStyle;
  activeTechCategory?: FactionTechStyle;
  techBonusText?: string;
  requiredExtractorLabel: string;
  hasExtractor: boolean;
  remaining: number;
  maxAmount: number;
  intervalLabel: string;
  active: boolean;
  progress: number;
  disabled: boolean;
  hint: string;
  onToggle: () => void;
}) {
  const tone = RARITY_STYLES[rarity] ?? RARITY_STYLES.comum;
  return (
    <div className={`bg-slate-900/65 border ${active ? 'border-cyan-400/70 shadow-[0_0_16px_rgba(34,211,238,0.15)]' : tone.border} rounded-xl p-2.5`}>
      <div className="flex items-start gap-2.5">
        <ResourceSprite resourceId={resourceId} size={34} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`font-semibold ${tone.text}`}>{name}</span>
            <RarityBadge rarity={rarity} />
            {techCategory && (
              <TechCategoryBadge
                category={techCategory}
                activeCategory={activeTechCategory}
                bonusText={techBonusText}
                compact
              />
            )}
            <span className="ml-auto font-mono-tabular text-cyan-200 text-xs">
              {remaining}/{maxAmount}
            </span>
          </div>
          {description && <p className="text-xs text-slate-300 mt-1">{description}</p>}
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-xs font-semibold ${
                hasExtractor
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/45 text-rose-300'
              }`}
            >
              <Pickaxe className="w-3.5 h-3.5 shrink-0" />
              Extrator: {requiredExtractorLabel}
            </span>
            <span className="text-xs text-slate-400">{intervalLabel}</span>
          </div>
        </div>
        <button
          type="button"
          disabled={disabled && !active}
          onClick={onToggle}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-[18px] font-semibold cursor-pointer ${
            active
              ? 'bg-rose-600 hover:bg-rose-500 text-white'
              : 'bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950'
          }`}
        >
          {active ? 'Parar extração' : 'Extrair'}
        </button>
      </div>
      <p className="text-sm text-slate-500 mt-1">{hint}</p>
      {active && (
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
          <div className="h-full bg-cyan-400 transition-all" style={{ width: `${Math.min(100, progress * 100)}%` }} />
        </div>
      )}
    </div>
  );
}

function PriceMark({ pct, tone }: { pct: number; tone: 'compra' | 'venda' | 'bonus' }) {
  const n = Math.round(pct);
  const text = formatTablePct(n);
  const color =
    tone === 'compra'
      ? n < 0
        ? 'text-emerald-400'
        : n > 0
          ? 'text-rose-400'
          : 'text-slate-300'
      : tone === 'venda'
        ? n > 0
          ? 'text-emerald-400'
          : n < 0
            ? 'text-rose-400'
            : 'text-slate-300'
        : n >= 0
          ? 'text-emerald-400'
          : 'text-rose-400';
  return <span className={`font-mono-tabular font-semibold ${color}`}>{text}</span>;
}

function MarketRow({
  icon,
  name,
  nameClass,
  rarity,
  techCategory,
  activeTechCategory,
  techBonusText,
  qty,
  pct,
  tone,
  detail,
  effect,
  extraLine,
  action,
  borderClass = 'border-slate-800',
  needed = false,
  footerRight,
}: {
  icon: React.ReactNode;
  name: string;
  nameClass?: string;
  rarity: Rarity;
  techCategory?: FactionTechStyle;
  activeTechCategory?: FactionTechStyle;
  techBonusText?: string;
  qty: number;
  pct: number;
  tone: 'compra' | 'venda';
  detail: React.ReactNode;
  effect?: string | null;
  extraLine?: React.ReactNode;
  action: React.ReactNode;
  borderClass?: string;
  needed?: boolean;
  footerRight?: React.ReactNode;
}) {
  return (
    <div className={`bg-slate-900/65 border ${borderClass} rounded-xl p-2.5`}>
      <div className="flex items-start gap-2.5">
        <div className="shrink-0 pt-0.5">{icon}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`font-semibold text-sm ${nameClass ?? 'text-white'}`}>{name}</span>
            <RarityBadge rarity={rarity} />
            {techCategory && (
              <TechCategoryBadge
                category={techCategory}
                activeCategory={activeTechCategory}
                bonusText={techBonusText}
                compact
              />
            )}
            <span className="ml-auto inline-flex flex-wrap items-center justify-end gap-2">
              <span className="font-mono-tabular text-xs text-cyan-200">({qty})</span>
              <PriceMark pct={pct} tone={tone} />
              {action}
            </span>
          </div>
          <div className="text-sm text-slate-300 leading-snug mt-1">{detail}</div>
          {effect && (
            <div className="text-xs text-cyan-300 font-medium leading-snug mt-0.5">
              [{effect}]
            </div>
          )}
          {extraLine && (
            <div className="text-xs text-slate-400 leading-snug mt-0.5">{extraLine}</div>
          )}
          {(needed || footerRight) && (
            <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
              <div>
                {needed ? <span className="font-semibold text-amber-300">você precisa disso</span> : null}
              </div>
              {footerRight ? <div className="ml-auto text-right">{footerRight}</div> : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TradeSectionContainer({
  title,
  icon,
  count,
  isOpen,
  onToggle,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  count: number;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/75">
        <button
          type="button"
          onClick={onToggle}
          className="flex-1 min-w-0 flex items-center gap-2 text-left text-[18px] cursor-pointer"
        >
          {icon}
          <span className="font-semibold text-[18px] text-slate-200 truncate">{title}</span>
          <span className="text-xs font-mono-tabular text-slate-400 shrink-0">({count})</span>
        </button>
        <button
          type="button"
          onClick={onToggle}
          className={`px-2.5 py-1 rounded-lg border text-[18px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
            isOpen
              ? 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200'
              : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-cyan-300'
          }`}
        >
          <span>{isOpen ? 'Fechar' : 'Abrir'}</span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>
      {isOpen && (
        <div className="p-2.5 space-y-1.5 border-t border-slate-800/80">
          {children}
        </div>
      )}
    </div>
  );
}

const MISSION_TYPE_ICON: Record<MissionType, React.ReactNode> = {
  entrega_comercio: <Package className="w-3.5 h-3.5 text-cyan-400 shrink-0" />,
  coleta_raro: <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
  escanear_planeta: <Radar className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
  escanear_criatura: <Dna className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
  contato_nivel2: <MessageSquare className="w-3.5 h-3.5 text-indigo-400 shrink-0" />,
  resgate_escolta: <LifeBuoy className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
  combate: <Swords className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
  guerra: <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
  cadeia_faccao: <Compass className="w-3.5 h-3.5 text-purple-400 shrink-0" />,
  evento_narrativo: <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />,
  missao_principal: <Flag className="w-3.5 h-3.5 text-cyan-400 shrink-0" />,
};

const PlanetBackdropArt: React.FC<{
  typeCode: string;
  palette: [string, string, string];
  atmosphereColor: string;
  hasRings: boolean;
  starColor: string;
  isDestroyed?: boolean;
}> = ({ typeCode, palette, atmosphereColor, hasRings, starColor, isDestroyed = false }) => {
  const gradId = `bg-${typeCode}-${isDestroyed ? 'dead' : 'ok'}`;
  const orbId = `orb-${typeCode}-${isDestroyed ? 'dead' : 'ok'}`;
  return (
    <svg
      viewBox="0 0 600 130"
      preserveAspectRatio="none"
      className={`absolute inset-0 w-full h-full pointer-events-none ${isDestroyed ? 'opacity-60' : 'opacity-40'}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isDestroyed ? '#130709' : '#050914'} />
          <stop offset="55%" stopColor={isDestroyed ? '#45120a' : palette[1]} stopOpacity="0.55" />
          <stop offset="100%" stopColor={isDestroyed ? '#ea580c' : atmosphereColor} stopOpacity="0.38" />
        </linearGradient>
        <radialGradient id={orbId} cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor={isDestroyed ? '#3f2e2b' : palette[2]} stopOpacity="0.9" />
          <stop offset="55%" stopColor={isDestroyed ? '#241a1c' : palette[0]} stopOpacity="0.75" />
          <stop offset="100%" stopColor={isDestroyed ? '#130c0e' : palette[1]} stopOpacity="0.95" />
        </radialGradient>
      </defs>
      <rect width="600" height="130" fill={`url(#${gradId})`} />
      {/* Star flare on top left */}
      <circle cx="48" cy="22" r="32" fill={isDestroyed ? '#f97316' : starColor} opacity="0.2" />
      <circle cx="48" cy="22" r="8" fill={isDestroyed ? '#fde047' : starColor} opacity="0.38" />
      {/* Horizon terrain silhouette */}
      <path
        d={
          isDestroyed
            ? 'M0 116 L70 92 L120 110 L195 82 L255 108 L335 88 L410 105 L490 80 L550 102 L600 88 L600 130 L0 130 Z'
            : 'M0 112 Q95 88 185 104 T370 96 T520 106 L600 94 L600 130 L0 130 Z'
        }
        fill={isDestroyed ? '#1c1213' : palette[1]}
        opacity="0.7"
      />
      {/* Stylized planetary horizon sphere on right */}
      <circle cx="515" cy="72" r="56" fill={`url(#${orbId})`} opacity="0.78" />
      <circle
        cx="515"
        cy="72"
        r="59"
        fill="none"
        stroke={isDestroyed ? '#f97316' : atmosphereColor}
        strokeWidth="2.5"
        opacity="0.52"
      />
      {isDestroyed && (
        <g strokeLinecap="round" fill="none">
          <path d="M472 52 L494 64 L506 54 L528 70 L548 60" stroke="#f97316" strokeWidth="2.5" opacity="0.95" />
          <path d="M482 88 L504 75 L519 86 L544 74" stroke="#fde047" strokeWidth="1.8" opacity="0.9" />
          <path d="M510 34 L516 56 L534 98" stroke="#ef4444" strokeWidth="2" opacity="0.85" />
          <path d="M90 120 L132 104 L175 118 L230 98" stroke="#f97316" strokeWidth="1.8" opacity="0.7" />
        </g>
      )}
      {hasRings && !isDestroyed && (
        <ellipse
          cx="515"
          cy="72"
          rx="96"
          ry="17"
          transform="rotate(-14 515 72)"
          fill="none"
          stroke={palette[2]}
          strokeWidth="4"
          opacity="0.42"
        />
      )}
      {/* Starfield sparkles */}
      <circle cx="140" cy="24" r="1.2" fill="#e2e8f0" opacity="0.7" />
      <circle cx="245" cy="18" r="1" fill="#e2e8f0" opacity="0.5" />
      <circle cx="330" cy="36" r="1.4" fill={isDestroyed ? '#fb923c' : '#bae6fd'} opacity="0.6" />
      <circle cx="410" cy="19" r="1" fill="#e2e8f0" opacity="0.55" />
    </svg>
  );
};

type PlanetCardTab =
  | 'depositos'
  | 'descida'
  | 'atmosfera'
  | 'solo'
  | 'comercio'
  | 'estaleiro'
  | 'comercio_estaleiro'
  | 'conversar'
  | 'sede'
  | 'bombardear';

interface PlanetPanelProps {
  system: StarSystemFull;
  planet: PlanetData | null;
  phenomenon: SystemPhenomenon | null;
  campaign: PlayerCampaignState;
  miningTargetId: string | null;
  miningProgress: number;
  atPhenomenon: boolean;
  onClose: () => void;
  onTravelToPhenomenon: (phenId: string) => void;
  onToggleMining: (depositId: string, resourceId: string, ratePerSec: number, surface: boolean) => void;
  onStopMining: () => void;
  onExtractGround: (planet: PlanetData, depositId: string) => void;
  onRevealExistence: (planet: PlanetData) => void;
  onBombardPlanet: (planet: PlanetData) => void;
  bombardCooldownSec?: number;
  onBuyExtractionLicense: () => void;
  onCreateHeadquarters: (planet: PlanetData, targetFactionId: string) => void;
  onAcceptMission: (mission: Mission) => void;
  onCompleteMission: (mission: Mission) => void;
  onContactCiv: (planet: PlanetData) => void;
  onDescendPlanet: (planet: PlanetData) => void;
  onColonizePlanet: (planet: PlanetData) => void;
  onBuyResource: (resourceId: string, qty: number, unitPrice: number) => void;
  onSellResource: (resourceId: string, qty: number) => void;
  onBuyConsumable: (consumableId: string, price: number) => void;
  onSellConsumable: (consumableId: string, qty: number, unitPrice: number) => void;
  onBuyEquipment: (
    category: 'weapon' | 'shield' | 'jumpDrive' | 'extractor' | 'utility' | 'suit',
    itemId: string,
    price: number
  ) => void;
  onSellDepotGear: (depotUids: string[], unitPrice: number) => void;
  onBuyBlueprint: (blueprintId: string, price: number) => void;
  onCraftBlueprint: (blueprintId: string) => void;
  onBuyHull: (hullId: string, price: number) => void;
  onSellShip: (shipUid: string, sellPrice: number) => void;
  onHireCrew: (candidate: CrewMember) => void;
  onInteractPhenomenon: (phen: SystemPhenomenon) => void;
  onDestroyMovingHazard?: (hazardId: string) => void;
  onTabChange?: (tab: PlanetCardTab) => void;
  onTriggerLanding?: (planetId: string) => void;
  onTriggerPlanetaryEvent?: (triggerKey: RandomEventTriggerKey, planet: PlanetData) => void;
  tutorialSync?: {
    seq: number;
    tab?: PlanetCardTab;
    marketMode?: 'comercio' | 'estaleiro';
    infoCollapsed?: boolean;
  };
}

export const PlanetPanel: React.FC<PlanetPanelProps> = ({
  system,
  planet,
  phenomenon,
  campaign,
  miningTargetId,
  miningProgress,
  atPhenomenon,
  onClose,
  onTravelToPhenomenon,
  onToggleMining,
  onStopMining,
  onExtractGround,
  onRevealExistence,
  onBombardPlanet,
  bombardCooldownSec = 0,
  onBuyExtractionLicense,
  onCreateHeadquarters,
  onAcceptMission,
  onCompleteMission,
  onContactCiv,
  onDescendPlanet,
  onColonizePlanet,
  onBuyResource,
  onSellResource,
  onBuyConsumable,
  onSellConsumable,
  onBuyEquipment,
  onSellDepotGear,
  onBuyBlueprint,
  onCraftBlueprint,
  onBuyHull,
  onSellShip,
  onHireCrew,
  onInteractPhenomenon,
  onDestroyMovingHazard,
  onTabChange,
  onTriggerLanding,
  onTriggerPlanetaryEvent,
  tutorialSync,
}) => {
  const [cardTab, setCardTab] = useState<PlanetCardTab>('depositos');
  const [activeAction, setActiveAction] = useState<PlanetCardTab | null>(null);
  const [infoCollapsed, setInfoCollapsed] = useState(false);
  const [marketMode, setMarketMode] = useState<'comercio' | 'estaleiro'>('comercio');
  const [tradeMode, setTradeMode] = useState<'comprar' | 'vender'>('comprar');
  const [selectedHqFactionId, setSelectedHqFactionId] = useState<string>('');
  const [coverFailed, setCoverFailed] = useState(false);
  const [confirmUnlicensedDescent, setConfirmUnlicensedDescent] = useState(false);
  const [openTradeSections, setOpenTradeSections] = useState<Record<string, boolean>>({});

  const toggleTradeSection = (key: string) => {
    setOpenTradeSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isOrbitingCurrent = Boolean(planet && campaign.orbitingPlanetId === planet.id);

  useEffect(() => {
    setCardTab('depositos');
    setActiveAction(null);
    onTabChange?.('depositos');
    setMarketMode('comercio');
    setTradeMode('comprar');
    setCoverFailed(false);
    setConfirmUnlicensedDescent(false);
    setInfoCollapsed(false);
    setOpenTradeSections({});
  }, [planet?.id, isOrbitingCurrent, onTabChange]);

  useEffect(() => {
    setOpenTradeSections({});
  }, [tradeMode, marketMode, cardTab, activeAction]);

  useEffect(() => {
    if (!tutorialSync) return;
    const normalizedTab: PlanetCardTab | undefined =
      tutorialSync.tab === 'comercio_estaleiro'
        ? tutorialSync.marketMode === 'estaleiro'
          ? 'estaleiro'
          : 'comercio'
        : tutorialSync.tab;
    if (normalizedTab !== undefined) {
      setCardTab(normalizedTab);
      onTabChange?.(normalizedTab);
    }
    if (tutorialSync.marketMode !== undefined) {
      setMarketMode(tutorialSync.marketMode);
      setTradeMode('comprar');
    }
    if (tutorialSync.infoCollapsed !== undefined) {
      setInfoCollapsed(tutorialSync.infoCollapsed);
      if (tutorialSync.infoCollapsed && normalizedTab) {
        setActiveAction(normalizedTab);
      } else if (!tutorialSync.infoCollapsed) {
        setActiveAction(null);
      }
    }
  }, [tutorialSync, onTabChange]);

  const bonuses = useMemo(() => computeCrewBonuses(campaign), [campaign]);
  const activeShip = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const shipStats = useMemo(() => computeShipDerivedStats(activeShip, bonuses), [activeShip, bonuses]);
  const hullDef = HULLS_BY_ID[activeShip.hullId] ?? HULLS[0];

  const actualLevel = planet ? getPlanetCurrentLevel(planet, campaign) : 0;
  const effectiveTypeCode = planet ? getPlanetEffectiveTypeCode(planet, campaign) : 'TX01';
  const ctrlFacId = planet ? getPlanetControllingFaction(planet, campaign) : null;
  const ctrlOwnership = ctrlFacId ? getFactionDisplayOwnership(ctrlFacId, campaign) : null;
  const ctrlFac = ctrlOwnership?.currentFaction ?? (ctrlFacId ? FACTIONS_BY_ID[ctrlFacId] : null);
  const effectiveSystemOwnerId =
    campaign.systemOwnerOverrides[system.id] === '__wild__'
      ? null
      : campaign.systemOwnerOverrides[system.id] ?? system.controllingFactionId;

  const planetPopulation = useMemo(() => {
    if (!planet) return [];
    return computePlanetPopulation({
      level: actualLevel,
      typeCode: effectiveTypeCode,
      controllingFactionId: ctrlFacId ?? effectiveSystemOwnerId ?? null,
      lifeFormId: planet.lifeFormId,
      speciesId: planet.speciesId,
      hasExtractorColony: planet.hasExtractorColony,
    });
  }, [
    planet,
    actualLevel,
    effectiveTypeCode,
    ctrlFacId,
    effectiveSystemOwnerId,
  ]);

  const systemMarketCycle = campaign.systemMarketCycles?.[system.id] ?? 1;
  const localFactionIdForMissions = ctrlFac?.id ?? campaign.chosenFactionId;
  const localAvailableMissions = useMemo(() => {
    if (!planet || actualLevel < 3) return [];
    const generated = generateMissionsForFaction(localFactionIdForMissions, system, campaign, 4);
    const activeIds = new Set(campaign.missions.map((m) => m.id));
    return generated.filter((m) => !activeIds.has(m.id));
  }, [
    planet,
    actualLevel,
    localFactionIdForMissions,
    system,
    systemMarketCycle,
    campaign.missions,
    campaign.activeWars,
    campaign.blueprintsOwned,
    campaign.systemOwnerOverrides,
    campaign.planetOverrides,
    campaign.galacticFederationActive,
  ]);

  const crewCandidates = useMemo(() => {
    if (!planet || planetPopulation.length === 0 || actualLevel < 3) return [];
    const rng = new SeededRNG(planet.seed + 7919);
    const roles: CrewRole[] = [
      'piloto_navegador',
      'piloto_combate',
      'engenheiro',
      'negociador',
      'explorador',
      'minerador',
      'diplomata',
      'mestre_tripulacao',
    ];
    const tierSpecs: Array<{
      rarity: Rarity;
      minSkill: number;
      maxSkill: number;
      minCost: number;
      maxCost: number;
      minPlanetLevel: 3 | 4 | 5;
    }> = [
      { rarity: 'comum', minSkill: 1, maxSkill: 20, minCost: 100, maxCost: 500, minPlanetLevel: 3 },
      { rarity: 'incomum', minSkill: 20, maxSkill: 40, minCost: 500, maxCost: 1000, minPlanetLevel: 3 },
      { rarity: 'raro', minSkill: 40, maxSkill: 60, minCost: 1000, maxCost: 2000, minPlanetLevel: 3 },
      { rarity: 'épico', minSkill: 60, maxSkill: 80, minCost: 2000, maxCost: 3000, minPlanetLevel: 4 },
      { rarity: 'lendário', minSkill: 80, maxSkill: 100, minCost: 3000, maxCost: 5000, minPlanetLevel: 5 },
    ];
    const firstNames = ['Vael', 'Toren', 'Kira', 'Soren', 'Nyx', 'Dax', 'Mira', 'Zel', 'Orin', 'Luma'];
    const fallbackSpId = ctrlFac?.speciesId ?? planet.speciesId ?? campaign.chosenSpeciesId;
    const list: CrewMember[] = [];

    for (const tier of tierSpecs) {
      for (let slot = 0; slot < 2; slot++) {
        const role = rng.pick(roles);
        const spId = pickSpeciesFromPopulation(planetPopulation, rng, fallbackSpId);
        const skill = rng.int(tier.minSkill, tier.maxSkill);
        const skillNorm = (skill - tier.minSkill) / Math.max(1, tier.maxSkill - tier.minSkill);
        const jitter = rng.range(-0.08, 0.08);
        const costNorm = Math.max(0, Math.min(1, skillNorm + jitter));
        const rawCost = tier.minCost + costNorm * (tier.maxCost - tier.minCost);
        const hireCost = Math.max(
          tier.minCost,
          Math.min(tier.maxCost, Math.round(rawCost / 5) * 5)
        );
        const name = `${rng.pick(firstNames)}-${rng.int(10, 99)}`;
        if (actualLevel >= tier.minPlanetLevel) {
          list.push({
            id: `cand_${planet.id}_${tier.rarity}_${slot}`,
            name,
            speciesId: spId,
            role,
            skill,
            rarity: tier.rarity,
            hireCost,
            status: 'ativo',
          });
        }
      }
    }

    const hiredSet = new Set(campaign.hiredCrewCandidateIds ?? []);
    const crewIdSet = new Set(campaign.crew.map((c) => c.id));
    return list.filter((cand) => !hiredSet.has(cand.id) && !crewIdSet.has(cand.id));
  }, [
    planet,
    planetPopulation,
    actualLevel,
    ctrlFac?.speciesId,
    campaign.chosenSpeciesId,
    campaign.hiredCrewCandidateIds,
    campaign.crew,
  ]);

  // Phenomenon inspection view (requires traveling to location; meteor fields have pilot-mitigated hull risk)
  if (phenomenon && !planet) {
    const remaining = campaign.phenomenonCooldowns[phenomenon.id] ?? phenomenon.remaining;
    const res = phenomenon.resourceId ? RESOURCES_BY_ID[phenomenon.resourceId] : null;
    const shipMaxTech = activeShip.extractorIds.reduce(
      (m, id) => Math.max(m, EXTRACTORS_BY_ID[id]?.techTier ?? 1),
      1
    );
    const techBlocked = shipMaxTech < phenomenon.minTechTier;
    const reqLevelStyle = getLevelStyle(phenomenon.minTechTier, 'tech');
    const minTierLabel =
      phenomenon.minTechTier >= 4
        ? 'Épico+'
        : phenomenon.minTechTier === 3
        ? 'Raro+'
        : phenomenon.minTechTier === 2
        ? 'Incomum+'
        : 'Comum+';
    const resMeta = res ? getCanonicalItemMeta('resource', res.id, bonuses.activeTechCategory) : null;
    const cargoFree = Math.max(0, shipStats.cargoCapacity - compartmentUsed(campaign, activeShip));

    const hasSup = campaign.supplies > 0;
    const effRatio = crewHealthRatio(campaign) * computeCrewHarmony(campaign).efficiencyMult;
    const navSkill = getEffectiveRoleSkill(campaign.crew, 'piloto_navegador', hasSup, effRatio);
    const combatPilotSkill = getEffectiveRoleSkill(campaign.crew, 'piloto_combate', hasSup, effRatio);
    const pilotMitigationPct = Math.min(34, Math.round(navSkill * 0.28 + combatPilotSkill * 0.18));
    const meteorRiskPct = Math.max(8, 42 - pilotMitigationPct);

    return (
      <div className="h-full flex flex-col bg-[#152036] text-slate-100 p-3 gap-2.5 overflow-hidden">
        {/* Card 1: Identidade & Telemetria do Fenômeno */}
        <div className="shrink-0 bg-[#1b2944]/95 border border-slate-600/60 rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <PhenomenonSprite kind={phenomenon.kind} size={50} />
              <div className="min-w-0">
                <div className="text-xs text-amber-400 font-medium flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Singularidade & Fenômeno Espacial
                </div>
                <h2 className="font-display text-2xl font-bold text-white leading-tight">{phenomenon.name}</h2>
                <p className="text-sm text-slate-400 mt-0.5">{phenomenon.description}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[18px] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!atPhenomenon ? (
              <button
                type="button"
                onClick={() => onTravelToPhenomenon(phenomenon.id)}
                className="flex-1 py-2 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-[18px] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-4 h-4" />
                Viajar até o Local
              </button>
            ) : (
              <div className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-sm font-semibold flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Nave posicionada no local
              </div>
            )}
            <span className={`px-2 py-1 rounded border text-xs font-semibold ${reqLevelStyle.badge}`}>
              Extrator de nave {minTierLabel}
            </span>
          </div>
          {phenomenon.kind === 'cometa_errante' && (
            <button
              type="button"
              disabled={!atPhenomenon || !(WEAPONS_BY_ID[activeShip.weaponId ?? '']?.canBombard && (WEAPONS_BY_ID[activeShip.weaponId ?? '']?.attackLevel ?? 0) >= 2)}
              onClick={() => onDestroyMovingHazard?.(phenomenon.id)}
              className="w-full py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[18px] font-semibold cursor-pointer"
            >
              {WEAPONS_BY_ID[activeShip.weaponId ?? '']?.canBombard && (WEAPONS_BY_ID[activeShip.weaponId ?? '']?.attackLevel ?? 0) >= 2
                ? 'Bombardear o cometa'
                : 'Bombardear o cometa exige arma Incomum+ com bombardeio'}
            </button>
          )}
        </div>

        {/* Card 2 & 3: Recompensa, Risco de Meteoros & Ação */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-3 text-sm">
          {resMeta ? (
            <div className="flex items-center gap-2.5 bg-slate-900/70 border border-slate-800 rounded-lg p-2.5">
              <ResourceSprite resourceId={resMeta.id} size={38} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`font-semibold text-sm ${RARITY_STYLES[resMeta.rarity].text}`}>{resMeta.name}</span>
                  <RarityBadge rarity={resMeta.rarity} />
                  <TechCategoryBadge
                    category={resMeta.factionStyle}
                    activeCategory={bonuses.activeTechCategory}
                    compact
                  />
                  <span className="text-xs font-mono-tabular text-amber-300">~{resMeta.price} cr/un.</span>
                </div>
                <p className="text-sm text-slate-300 mt-0.5">{resMeta.shortDescription}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-cyan-300 font-semibold bg-slate-900/70 border border-slate-800 rounded-lg p-2.5">
              Saque de materiais, créditos e possível resgate de sobreviventes
            </p>
          )}

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center justify-between bg-slate-900/60 rounded-lg px-2.5 py-2">
              <span className="text-slate-400">Reserva</span>
              <span className="font-mono-tabular font-semibold text-white">{remaining} unidades</span>
            </div>
            <div className="flex items-center justify-between bg-slate-900/60 rounded-lg px-2.5 py-2">
              <span className="text-slate-400">Compartimento</span>
              <span className={`font-mono-tabular font-semibold ${HUD_METRIC_COLORS.cargo.text}`}>{cargoFree} unidades</span>
            </div>
          </div>

          {phenomenon.kind === 'campo_meteoros' && (
            <div className="bg-amber-950/25 border border-amber-500/40 rounded-lg p-2.5 space-y-1">
              <div className="font-semibold text-amber-300 text-sm flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Risco de Impacto de Meteoros
                </span>
                <span className="font-mono-tabular text-white text-xs">{meteorRiskPct}% chance de dano</span>
              </div>
              <p className="text-sm text-slate-300">
                Base 42% reduzido em <strong className="text-emerald-300">-{pilotMitigationPct}%</strong> pela perícia dos Pilotos da tripulação
                (Navegador {Math.round(navSkill)} / Combate {Math.round(combatPilotSkill)}).
              </p>
            </div>
          )}

          {phenomenon.hasSurvivors && (
            <p className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-2 flex items-center gap-1.5">
              <Users className="w-4 h-4 shrink-0" />
              Sinal de sobreviventes detectado! Saquear pode concluir missões de resgate.
            </p>
          )}

          <button
            type="button"
            disabled={!atPhenomenon || remaining <= 0 || techBlocked}
            onClick={() => onInteractPhenomenon(phenomenon)}
            className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[18px] font-semibold cursor-pointer flex items-center justify-center gap-2"
          >
            <Pickaxe className="w-5 h-5" />
            {!atPhenomenon
              ? 'Viaje até o local para minerar ou escanear'
              : remaining <= 0
              ? 'Fenômeno Esgotado'
              : techBlocked
              ? `Requer Extrator ${minTierLabel}`
              : phenomenon.kind === 'destrocos_nave'
              ? 'Saquear Destroços & Resgatar Sobreviventes'
              : phenomenon.kind === 'buraco_negro'
              ? 'Estudar Horizonte & Coletar Energia Exótica'
              : phenomenon.kind === 'campo_meteoros'
              ? `Minerar Campo de Meteoros (${meteorRiskPct}% risco)`
              : `Coletar ${res?.name ?? 'Recursos'}`}
          </button>
        </div>
      </div>
    );
  }

  if (!planet) return null;

  const isScanned = campaign.scannedPlanetIds.includes(planet.id);
  const inOrbit = campaign.orbitingPlanetId === planet.id;
  const habit = getDisplayedHabitability(planet, campaign);
  const riskPlanet = planetForRisk(planet, campaign);
  const pt = PLANET_TYPES_BY_CODE[effectiveTypeCode] ?? PLANET_TYPES_BY_CODE['TX01'];
  const extractorFac = planet.extractorColonyFactionId ? FACTIONS_BY_ID[planet.extractorColonyFactionId] : ctrlFac;
  const planetTech = getEffectivePlanetTechLevel(planet, system, campaign);
  const renown = ctrlFac ? campaign.factionRenown[ctrlFac.id] ?? 0 : 0;
  const isConservativeFac = ctrlFac ? isFactionConservative(ctrlFac) : false;

  const ptRarityStyle = RARITY_STYLES[pt.rarity] ?? RARITY_STYLES.comum;
  const planetLvStyle = getLevelStyle(actualLevel, 'planet');
  const techLvStyle = getLevelStyle(planetTech, 'tech');

  const isCapitalDiscount = actualLevel === 5;
  const renownDiscount = Math.max(-0.15, Math.min(0.22, renown * 0.002));
  const isFixedColonia = Boolean(ctrlFacId && campaign.vassals?.[ctrlFacId]?.statute === 'colonia');
  const isFedActive = Boolean(campaign.galacticFederationActive);
  const effectiveConflictLevel = isFixedColonia || isFedActive ? 0 : (system.conflictLevel ?? 0);
  const conflictInf = conflictInflationMultiplier(effectiveConflictLevel);
  const factionCrisisIdx = ctrlFacId ? getFactionCrisisIndex(ctrlFacId, campaign) : 0;
  const factionCrisisFx = getCrisisEffects(factionCrisisIdx);
  const fedBuyMult = isFedActive ? 0.85 : 1.0;
  const fedSellBonus = isFedActive ? 0.15 : 0;

  const priceMult = Math.max(
    0.35,
    (isCapitalDiscount ? 0.88 : 1.0) *
      (1 - renownDiscount - bonuses.tradePriceBonus + campaign.priceModifierBias)
  );
  const marketBuyMult = Math.max(0.3, priceMult * conflictInf * fedBuyMult);

  const overrides = campaign.planetOverrides[planet.id] ?? {};
  const descendCooldownSec = Math.max(24, 60 * (1 - Math.min(0.6, bonuses.explorerBonus * 0.006)));
  const descendWait = Math.max(
    0,
    Math.ceil((overrides.lastDescendAt ?? -9999) + descendCooldownSec - campaign.gameTimeSeconds)
  );
  const surfaceOpWait = Math.max(
    0,
    Math.ceil((overrides.lastSurfaceOpAt ?? -9999) + 60 - campaign.gameTimeSeconds)
  );
  const npcTalkWait = Math.max(
    0,
    Math.ceil((overrides.lastNpcTalkAt ?? -9999) + 60 - campaign.gameTimeSeconds)
  );

  const crewSuitIds = getCrewSuitIds(campaign);
  const suitExplorationBonus = getSuitGearEffectiveStats(crewSuitIds, bonuses.activeTechCategory).explorationBonus;
  const equippedWeapon = activeShip.weaponId ? WEAPONS_BY_ID[activeShip.weaponId] : null;
  const equippedJumpDrive = JUMP_DRIVES_BY_ID[activeShip.jumpDriveId];
  const primaryShield = activeShip.shieldIds[0] ? SHIELDS_BY_ID[activeShip.shieldIds[0]] : null;

  const licenseStatus = getSystemExtractionLicenseStatus(system, actualLevel, campaign);
  const isHostileOrWar = Boolean(
    actualLevel >= 3 &&
      ctrlFacId &&
      ((campaign.factionRenown[ctrlFacId] ?? 0) <= -30 ||
        (campaign.activeWars[campaign.chosenFactionId] ?? []).includes(ctrlFacId))
  );
  const riskInfo = evaluatePlanetConditionRisk(
    riskPlanet,
    crewSuitIds,
    bonuses.explorerBonus,
    bonuses.hazardResistBonus,
    {
      unlicensedLocalGarrison: Boolean(actualLevel >= 3 && ctrlFacId && !licenseStatus.licensed && !isHostileOrWar),
      hostileMilitaryGarrison: isHostileOrWar,
      playerLifeFormId: SPECIES_BY_ID[campaign.chosenSpeciesId]?.lifeFormId,
    }
  );

  const visibleDeposits = planet.deposits.filter((d) => !d.hiddenUntilHighScan || shipStats.hasLongScanner);
  const atmoDeposits = visibleDeposits.filter((d) => RESOURCES_BY_ID[d.resourceId]?.extractionClass === 'coletor_atmosferico');
  const groundDeposits = visibleDeposits.filter((d) => RESOURCES_BY_ID[d.resourceId]?.extractionClass !== 'coletor_atmosferico');

  const honoredFactions = FACTIONS.filter(
    (f) => (campaign.factionRenown[f.id] ?? 0) >= 80 || campaign.formalAlliances.includes(f.id)
  );
  const canCreateHqHere = actualLevel === 3 && !system.controllingFactionId;
  const chosenHqFactionId =
    honoredFactions.find((f) => f.id === selectedHqFactionId)?.id ?? honoredFactions[0]?.id ?? '';
  const hasHqResources = HEADQUARTERS_COST.resources.every(
    (req) => (campaign.cargo.find((c) => c.resourceId === req.resourceId)?.qty ?? 0) >= req.qty
  );
  const hasColonyResources = COLONY_COST.resources.every(
    (req) => (campaign.cargo.find((c) => c.resourceId === req.resourceId)?.qty ?? 0) >= req.qty
  );
  const hqPending = (campaign.pendingHeadquarters ?? []).some((entry) => entry.planetId === planet.id);
  const neededResources = neededResourceIds(campaign);

  const localReadyMissions = campaign.missions.filter(
    (m) => m.status === 'aceita' && checkMissionReadyInLocation(m, campaign).ready
  );
  const localMainMissions = campaign.missions.filter(
    (m) => m.status === 'aceita' && m.type === 'missao_principal' && m.targetPlanetId === planet.id
  );

  const rarityMaxRank =
    planetTech >= 5 ? 5 : planetTech === 4 ? 4 : planetTech === 3 ? 3 : planetTech === 2 ? 2 : 1;
  const rarityRank = (r: string) =>
    r === 'lendário' ? 5 : r === 'épico' ? 4 : r === 'raro' ? 3 : r === 'incomum' ? 2 : 1;
  const isFactionMatch = (style?: string) => Boolean(ctrlFac && style === ctrlFac.techStyle);

  const isOriginAccessible = (item: { speciesExclusiveId?: string; factionExclusiveId?: string }) => {
    if (item.speciesExclusiveId && item.speciesExclusiveId !== campaign.chosenSpeciesId) return false;
    if (item.factionExclusiveId && item.factionExclusiveId !== campaign.chosenFactionId && item.factionExclusiveId !== ctrlFac?.id) return false;
    return true;
  };

  const isShipyardBlueprintAccessible = (bp: (typeof BLUEPRINTS)[number]) => {
    if (campaign.blueprintsOwned.includes(bp.id)) return true;
    if (bp.speciesExclusiveId && bp.speciesExclusiveId !== campaign.chosenSpeciesId) return false;
    if (bp.factionExclusiveId) {
      return bp.factionExclusiveId === ctrlFac?.id || bp.factionExclusiveId === campaign.chosenFactionId;
    }
    return true;
  };

  const isShipyardHullAccessible = (h: (typeof HULLS)[number]) => {
    if (h.speciesExclusiveId && h.speciesExclusiveId !== campaign.chosenSpeciesId) return false;
    if (h.factionExclusiveId) {
      return h.factionExclusiveId === ctrlFac?.id || h.factionExclusiveId === campaign.chosenFactionId;
    }
    return true;
  };

  const maxCatalogPerCategory =
    actualLevel >= 5 ? 10 : actualLevel === 4 ? 6 : actualLevel === 3 ? 3 : 0;

  const pickPlanetCatalogItems = <T,>(
    items: T[],
    categoryKey: string,
    priorityScore?: (item: T) => number
  ): T[] => {
    if (maxCatalogPerCategory <= 0 || items.length <= maxCatalogPerCategory) return items;
    const rng = new SeededRNG(`catalog:${planet.id}:${categoryKey}:c${systemMarketCycle}`);
    return items
      .map((item) => ({
        item,
        priority: priorityScore ? priorityScore(item) : 0,
        tie: rng.next(),
      }))
      .sort((a, b) => (b.priority !== a.priority ? b.priority - a.priority : a.tie - b.tie))
      .slice(0, maxCatalogPerCategory)
      .map((entry) => entry.item);
  };

  const marketWeapons = pickPlanetCatalogItems(
    WEAPONS.filter(
      (w) =>
        isOriginAccessible(w) &&
        (rarityRank(w.rarity) <= rarityMaxRank || (isFactionMatch(w.factionStyle) && rarityRank(w.rarity) <= rarityMaxRank + 1))
    ),
    'weapon',
    (w) => (isFactionMatch(w.factionStyle) ? 1 : 0)
  );
  const marketShields = pickPlanetCatalogItems(
    SHIELDS.filter(
      (s) =>
        isOriginAccessible(s) &&
        (rarityRank(s.rarity) <= rarityMaxRank || (isFactionMatch(s.factionStyle) && rarityRank(s.rarity) <= rarityMaxRank + 1))
    ),
    'shield',
    (s) => (isFactionMatch(s.factionStyle) ? 1 : 0)
  );
  const marketExtractors = EXTRACTORS.filter((e) => isOriginAccessible(e) && rarityRank(e.rarity) <= rarityMaxRank + 1);
  const marketShipExtractors = pickPlanetCatalogItems(
    marketExtractors.filter((e) => e.extractorScope === 'nave'),
    'extractor_ship',
    (e) => (isFactionMatch(e.factionStyle) ? 1 : 0)
  );
  const marketManualExtractors = pickPlanetCatalogItems(
    marketExtractors.filter((e) => e.extractorScope === 'manual'),
    'extractor_manual',
    (e) => (isFactionMatch(e.factionStyle) ? 1 : 0)
  );
  const marketUtilities = pickPlanetCatalogItems(
    UTILITY_MODULES.filter((u) => isOriginAccessible(u) && rarityRank(u.rarity) <= rarityMaxRank + 1),
    'utility',
    (u) => (isFactionMatch(u.factionStyle) ? 1 : 0)
  );
  const marketDrives = pickPlanetCatalogItems(
    JUMP_DRIVES.filter((j) => rarityRank(j.rarity) <= rarityMaxRank),
    'jumpDrive',
    (j) => (isFactionMatch(j.factionStyle) ? 1 : 0)
  );
  const systemTechStyles = new Set<FactionTechStyle>();
  if (ctrlFac?.techStyle) systemTechStyles.add(ctrlFac.techStyle);
  if (effectiveSystemOwnerId && FACTIONS_BY_ID[effectiveSystemOwnerId]?.techStyle) {
    systemTechStyles.add(FACTIONS_BY_ID[effectiveSystemOwnerId].techStyle);
  }
  if (planet.speciesId && SPECIES_BY_ID[planet.speciesId]?.techCategory) {
    systemTechStyles.add(SPECIES_BY_ID[planet.speciesId].techCategory);
  }
  for (const popEntry of planetPopulation) {
    const sp = SPECIES_BY_ID[popEntry.speciesId];
    if (sp) systemTechStyles.add(sp.techCategory);
  }
  const sysPop = computeSystemPopulation(system, campaign);
  for (const popEntry of sysPop) {
    const sp = SPECIES_BY_ID[popEntry.speciesId];
    if (sp) systemTechStyles.add(sp.techCategory);
  }
  const localHazardTypes = new Set(
    riskInfo.threatDetails.map((d) => d.hazardType)
  );
  const marketSuit = pickPlanetCatalogItems(
    SUIT_GEAR.filter((g) => {
      if (!isOriginAccessible(g)) return false;
      if (g.category !== 'protecao') {
        return rarityRank(g.rarity) <= rarityMaxRank + 1;
      }
      const suitTier = g.techTier ?? rarityRank(g.rarity);
      // Planetas nível 3+ com perigo ambiental sempre vendem traje daquele perigo no nível tecnológico igual ao do planeta
      if (actualLevel >= 3 && g.hazardType && localHazardTypes.has(g.hazardType) && suitTier === planetTech) {
        return true;
      }
      // Trajes de proteção variam conforme a tecnologia das raças presentes no sistema solar e o nível tecnológico local
      return systemTechStyles.has(g.factionStyle) && suitTier <= planetTech;
    }),
    'suit',
    (g) => {
      const suitTier = g.techTier ?? rarityRank(g.rarity);
      if (g.category === 'protecao' && g.hazardType && localHazardTypes.has(g.hazardType) && suitTier === planetTech) {
        return 3;
      }
      if (g.hazardType && localHazardTypes.has(g.hazardType)) return 2;
      if (isFactionMatch(g.factionStyle)) return 1;
      return 0;
    }
  );

  const cargoFree = Math.max(0, shipStats.cargoCapacity - compartmentUsed(campaign, activeShip));

  const promisingBioNames =
    pt.allowedLifeForms.length > 0
      ? pt.allowedLifeForms.map((lf) => LIFE_FORMS_BY_ID[lf]?.name ?? lf).join(', ')
      : 'Terreno geologicamente estéril (raramente abriga vida complexa)';

  const activeBioName = planet.lifeFormId ? LIFE_FORMS_BY_ID[planet.lifeFormId]?.name : null;

  // Determine valid Card 2 tabs for current planet state
  const cardButtons: Array<{
    id: PlanetCardTab;
    label: string;
    icon: React.ReactNode;
    accent: string;
    visible: boolean;
  }> = [
    {
      id: 'depositos',
      label: 'Depósitos & Fauna',
      icon: <Layers className="w-5 h-5" />,
      accent: 'border-cyan-500/45 text-cyan-200 bg-cyan-500/15',
      visible: isScanned,
    },
    {
      id: 'descida',
      label: 'Expedição',
      icon: <Footprints className="w-5 h-5" />,
      accent: 'border-emerald-500/45 text-emerald-200 bg-emerald-500/15',
      visible: isScanned && !pt.noSurface,
    },
    {
      id: 'atmosfera',
      label: 'Extrair recursos da atmosfera',
      icon: <Wind className="w-5 h-5" />,
      accent: 'border-sky-500/45 text-sky-200 bg-sky-500/15',
      visible: isScanned,
    },
    {
      id: 'solo',
      label: 'Extrair recursos do solo',
      icon: <Pickaxe className="w-5 h-5" />,
      accent: 'border-amber-500/45 text-amber-200 bg-amber-500/15',
      visible: isScanned && !pt.noSurface,
    },
    {
      id: 'comercio',
      label: 'Comércio',
      icon: <ShoppingCart className="w-5 h-5" />,
      accent: 'border-indigo-500/45 text-indigo-200 bg-indigo-500/15',
      visible: isScanned && actualLevel >= 3,
    },
    {
      id: 'estaleiro',
      label: 'Estaleiro',
      icon: <Wrench className="w-5 h-5" />,
      accent: 'border-amber-500/45 text-amber-200 bg-amber-500/15',
      visible: isScanned && actualLevel >= 3,
    },
    {
      id: 'conversar',
      label: actualLevel === 2 ? 'Contato Nível 2' : 'Conversar',
      icon: <MessageSquare className="w-5 h-5" />,
      accent: 'border-teal-500/45 text-teal-200 bg-teal-500/15',
      visible: isScanned && actualLevel >= 2,
    },
    {
      id: 'sede',
      label: 'Criar Sede',
      icon: <Building2 className="w-5 h-5" />,
      accent: 'border-purple-500/45 text-purple-200 bg-purple-500/15',
      visible: isScanned && canCreateHqHere,
    },
    {
      id: 'bombardear',
      label: 'Bombardear planeta',
      icon: <Bomb className="w-5 h-5" />,
      accent: 'border-rose-500/45 text-rose-200 bg-rose-500/15',
      visible: isScanned && actualLevel >= 2,
    },
  ];

  const visibleCardButtons = cardButtons.filter((b) => b.visible);
  const currentTabValid = visibleCardButtons.some((b) => b.id === (activeAction ?? cardTab));
  const effectiveTab: PlanetCardTab = activeAction ?? (currentTabValid ? cardTab : 'depositos');
  const showMainTwoCards = activeAction === null;

  return (
    <div className="h-full flex flex-col bg-[#152036] text-slate-100 p-3 gap-3 overflow-hidden">
      {showMainTwoCards ? (
        <>
          {/* ========================================================================
              CARD 1 (Principal - Topo): Todas as informações do planeta (fontes 16px / 18px)
          ======================================================================== */}
          <section
            data-tutorial-id="planet-info-card"
            className={`flex-1 min-h-0 flex flex-col relative overflow-hidden rounded-xl border ${
              actualLevel === -1 ? 'border-orange-500/60' : 'border-slate-600/60'
            } bg-[#1b2944] shadow-lg`}
          >
            <div className="relative flex-1 min-h-0 overflow-y-auto">
              <div className="relative min-h-full flex flex-col justify-between">
                <img
                  src={`/planet-covers/${effectiveTypeCode}.jpg`}
                  alt=""
                  className={`absolute inset-0 h-full w-full object-cover ${coverFailed ? 'hidden' : ''}`}
                  onLoad={() => setCoverFailed(false)}
                  onError={() => setCoverFailed(true)}
                />
                {coverFailed && (
                  <PlanetBackdropArt
                    typeCode={pt.code}
                    palette={pt.palette}
                    atmosphereColor={pt.atmosphereColor}
                    hasRings={actualLevel !== -1 && planet.hasRings}
                    starColor={system.starColor}
                    isDestroyed={actualLevel === -1}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-[#050811]/92 via-[#050811]/75 to-[#050811]/45" />

                <div className="relative z-10 p-3.5 space-y-3">
                  {/* Top Identity Row */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3 min-w-0">
                      <PlanetSprite
                        typeCode={effectiveTypeCode}
                        level={isScanned ? actualLevel : 0}
                        hasExtractorColony={isScanned && actualLevel >= 1 && Boolean(planet.hasExtractorColony)}
                        hasRings={actualLevel !== -1 && planet.hasRings}
                        size={56}
                      />
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded border text-[16px] font-semibold ${ptRarityStyle.badge}`}>
                            {pt.name} · {ptRarityStyle.label}
                          </span>
                          {isScanned ? (
                            <>
                              <span
                                data-tutorial-id="planet-level-badge"
                                className={`px-2 py-0.5 rounded border text-[16px] font-semibold font-mono-tabular ${planetLvStyle.badge}`}
                              >
                                Planeta nível {actualLevel} · {PLANET_LEVEL_LABELS[actualLevel] ?? ''}
                              </span>
                              <span className={`px-2 py-0.5 rounded border text-[16px] font-semibold font-mono-tabular ${techLvStyle.badge}`}>
                                Tecnologia nível {planetTech}
                              </span>
                            </>
                          ) : (
                            <span className="px-2 py-0.5 rounded border border-amber-500/40 bg-amber-500/15 text-amber-300 text-[16px] font-semibold">
                              Não Escaneado (Use Escanear no mapa 3D)
                            </span>
                          )}
                          {isScanned && planet.hasExtractorColony && (
                            <span className="px-2 py-0.5 rounded border border-amber-500/50 bg-amber-500/15 text-amber-300 text-[16px] font-semibold inline-flex items-center gap-1.5">
                              <Factory className="w-4 h-4" />
                              Colônia Extratora
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                          <h2 className="font-display text-2xl font-bold text-white leading-tight truncate">{planet.name}</h2>
                          <span
                            className="text-[18px] font-semibold inline-flex items-center gap-2 min-w-0"
                            style={{ color: ctrlOwnership?.displayColor ?? ctrlFac?.color ?? '#cbd5e1' }}
                          >
                            {ctrlFac && (
                              <FactionFlag
                                factionId={ctrlFac.id}
                                color={ctrlOwnership?.displayColor ?? ctrlFac.color}
                                size={26}
                              />
                            )}
                            <span>
                              {ctrlFac
                                ? `${ctrlFac.name} (${SPECIES_BY_ID[ctrlFac.speciesId]?.name}) · ${
                                    isConservativeFac ? 'Conservadora' : 'Integradora'
                                  }`
                                : 'Espaço Selvagem (Sem Facção)'}
                            </span>
                          </span>
                          {ctrlOwnership?.dominatedByLabel && (
                            <span
                              className="px-2 py-0.5 rounded border text-[16px] font-semibold"
                              style={{
                                color: ctrlOwnership.displayColor,
                                borderColor: `${ctrlOwnership.displayColor}66`,
                                backgroundColor: `${ctrlOwnership.displayColor}1f`,
                              }}
                            >
                              {ctrlOwnership.dominatedByLabel}
                            </span>
                          )}
                          {ctrlFac && (
                            <TechCategoryBadge
                              category={ctrlFac.techStyle}
                              activeCategory={bonuses.activeTechCategory}
                              compact
                              textSizeClass="text-[16px]"
                            />
                          )}
                          {ctrlFac && (
                            <span className="text-[16px] text-slate-200">
                              Sua reputação:{' '}
                              <strong className={`text-[18px] ${renown > 80 ? 'text-emerald-300' : renown < 0 ? 'text-rose-300' : 'text-cyan-200'}`}>
                                {renown}
                              </strong>{' '}
                              <span className="text-[16px] text-slate-300">
                                ({getRenownTierName(renown, campaign.formalAlliances.includes(ctrlFac.id))})
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onClose}
                      className="p-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[18px] cursor-pointer shrink-0"
                      title="Fechar painel"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Telemetries, Habitability, Promising Lifeforms & Planet Risks */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    {/* Telemetrias 6 células */}
                    <div className="sm:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2 bg-slate-950/80 border border-slate-800/90 rounded-lg p-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <Thermometer className="w-4 h-4 text-orange-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[16px] text-slate-400 leading-tight">Temp.</div>
                          <div className="text-[18px] font-semibold font-mono-tabular text-white truncate">{habit.temperatureC}°C</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <Gauge className="w-4 h-4 text-indigo-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[16px] text-slate-400 leading-tight">Gravidade</div>
                          <div className="text-[18px] font-semibold font-mono-tabular text-white">{habit.gravityG}g</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <Wind className="w-4 h-4 text-cyan-300 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[16px] text-slate-400 leading-tight">Atmosfera</div>
                          <div className="text-[18px] font-semibold text-white truncate" title={habit.atmosphere}>
                            {habit.atmosphere}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <Droplets className="w-4 h-4 text-sky-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[16px] text-slate-400 leading-tight">Água</div>
                          <div className="text-[18px] font-semibold text-white capitalize truncate">{habit.water}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <Radiation className="w-4 h-4 text-lime-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[16px] text-slate-400 leading-tight">Radiação</div>
                          <div className="text-[18px] font-semibold font-mono-tabular text-white">{habit.radiationLevel}%</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[16px] text-slate-400 leading-tight">Geologia</div>
                          <div className="text-[18px] font-semibold font-mono-tabular text-white">{habit.geologicalStability}%</div>
                        </div>
                      </div>
                    </div>

                    {/* Habitabilidade, Biologia Promissora & Riscos */}
                    <div className="sm:col-span-5 bg-slate-950/80 border border-slate-800/90 rounded-lg p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[16px] text-slate-300 font-semibold">Habitabilidade</span>
                        <span
                          className={`font-mono-tabular font-bold px-2 py-0.5 rounded border text-[18px] ${
                            habit.score >= 70
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : habit.score >= 40
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                          }`}
                        >
                          Índice {habit.score}/100
                        </span>
                      </div>

                      <div className="text-[16px] text-slate-200 leading-snug" title={promisingBioNames}>
                        <span className="text-emerald-300 font-semibold text-[16px]">Biologia:</span>{' '}
                        {actualLevel === -1
                          ? 'A vida se apagou com o mundo.'
                          : isScanned
                          ? activeBioName
                            ? `${activeBioName} (Promissor: ${promisingBioNames})`
                            : `Terreno promissor a: ${promisingBioNames}`
                          : `Terreno promissor a: ${promisingBioNames}`}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className={`px-2 py-0.5 rounded border text-[16px] font-semibold ${riskInfo.badgeClass}`}>
                          Grau {riskInfo.planetRiskLabel} · {riskInfo.damageMult === 0 ? '0× dano (100% inibido)' : `${riskInfo.damageMult}× dano`}
                        </span>
                        {riskInfo.threatDetails.length === 0 ? (
                          <span className="px-2 py-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 text-[16px]">
                            Sem ameaças extremas
                          </span>
                        ) : (
                          riskInfo.threatDetails.map((td) => {
                            const is100 = td.reductionPct >= 100;
                            const hasPartial = td.reductionPct > 0 && td.reductionPct < 100;
                            return (
                              <span
                                key={td.threat}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[16px] font-medium ${
                                  is100
                                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                    : hasPartial
                                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                                    : 'bg-rose-500/15 border-rose-500/45 text-rose-300'
                                }`}
                              >
                                {is100 ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
                                {td.threat} ({td.reductionPct > 0 ? `-${td.reductionPct}%` : '0%'})
                              </span>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  {!isScanned && (
                    <div className="bg-slate-950/80 border border-slate-800/90 rounded-lg p-2.5 space-y-2">
                      <p className="text-[16px] text-slate-200 leading-snug">
                        {pt.textureDesc} —{' '}
                        {pt.noSurface
                          ? 'Gigante sem crosta sólida (extração atmosférica/orbital).'
                          : 'Mundo com superfície explorável para expedições e escaneamento.'}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="bg-slate-900/75 rounded-lg p-2 flex justify-between items-center gap-2">
                          <span className="text-[16px] text-slate-400">Órbita</span>
                          <span className="text-[18px] font-semibold font-mono-tabular text-white">{planet.orbitRadius.toFixed(0)} MKm</span>
                        </div>
                        <div className="bg-slate-900/75 rounded-lg p-2 flex justify-between items-center gap-2">
                          <span className="text-[16px] text-slate-400">Satélites</span>
                          <span className="text-[18px] font-semibold text-white">{planet.moonsCount} luas</span>
                        </div>
                        <div className="bg-slate-900/75 rounded-lg p-2 flex justify-between items-center gap-2">
                          <span className="text-[16px] text-slate-400">Anéis</span>
                          <span className="text-[18px] font-semibold text-white">{planet.hasRings ? 'Sim' : 'Não'}</span>
                        </div>
                        <div className="bg-slate-900/75 rounded-lg p-2 flex justify-between items-center gap-2">
                          <span className="text-[16px] text-slate-400">Raridade</span>
                          <span className="text-[18px] font-semibold font-mono-tabular text-emerald-300">{system.rareMultiplier.toFixed(2)}×</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {localMainMissions.map((mm) => {
                    const mmDone = Boolean(
                      mm.mainMissionActionDone ||
                        (mm.mainMissionAction === 'escanear_planeta' &&
                          mm.targetPlanetId &&
                          campaign.scannedPlanetIds.includes(mm.targetPlanetId))
                    );
                    const actionLabel =
                      MAIN_MISSION_ACTION_LABELS[mm.mainMissionAction ?? 'escanear_planeta'];
                    return (
                      <div
                        key={mm.id}
                        className={`rounded-xl border px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
                          mmDone
                            ? 'border-emerald-400/65 bg-emerald-950/50 text-emerald-100'
                            : 'border-cyan-400/60 bg-cyan-950/45 text-cyan-100'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-[16px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                            <Flag className="w-4 h-4 shrink-0" />
                            <span className="truncate">
                              Missão Principal · {mmDone ? mm.title : `Capítulo ${mm.mainMissionStep ?? ''}`}
                            </span>
                          </div>
                          <p className="text-[16px] text-slate-100 leading-snug">
                            {mmDone
                              ? 'Tarefa planetária concluída! Conclua esta etapa da campanha.'
                              : `Tarefa: ${actionLabel}`}
                          </p>
                        </div>
                        {mmDone && (
                          <button
                            type="button"
                            onClick={() => onCompleteMission(mm)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[18px] shrink-0 cursor-pointer"
                          >
                            Concluir Missão Principal
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {isScanned && planetPopulation.length > 0 && (
                  <div className="relative z-10 border-t border-slate-700/80 bg-[#080f1e]/95 px-3.5 py-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-2">
                    <span className="inline-flex items-center gap-1.5 text-[16px] font-semibold uppercase tracking-wider text-cyan-300 shrink-0">
                      <Users className="w-4 h-4 text-cyan-400" />
                      Raças Habitantes
                    </span>
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      {planetPopulation.slice(0, 6).map((entry) => {
                        const sp = SPECIES_BY_ID[entry.speciesId];
                        return (
                          <span
                            key={entry.speciesId}
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-900/95 border border-slate-700/80 text-[16px] font-mono-tabular"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: sp?.color ?? '#38bdf8' }}
                            />
                            <span className="text-slate-100 font-medium">{sp?.name ?? entry.speciesId}</span>
                            <span className="text-cyan-300 font-semibold text-[18px]">{entry.pct}%</span>
                          </span>
                        );
                      })}
                      {planetPopulation.length > 6 && (
                        <span className="text-[16px] text-slate-300 font-mono-tabular">
                          +{planetPopulation.slice(6).reduce((s, e) => s + e.pct, 0)}% outras ({planetPopulation.length - 6})
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ========================================================================
              CARD 2 (Baixo - Cinza Claro): Todos os botões de ação disponíveis no planeta
          ======================================================================== */}
          <section
            data-tutorial-id="planet-actions-card"
            className="shrink-0 bg-slate-200 border border-slate-300 text-slate-900 rounded-xl p-3.5 shadow-lg"
          >
            {!isScanned ? (
              <p className="text-[16px] font-medium text-amber-950 bg-amber-100 border border-amber-300 rounded-lg flex items-center gap-2 px-3 py-2.5">
                <Radar className="w-5 h-5 shrink-0 text-amber-700" />
                <span>
                  Planeta ainda não escaneado. Use o botão <strong>Escanear</strong> sobre o planeta no mapa 3D para liberar as ações planetárias.
                </span>
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {visibleCardButtons.map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    data-tutorial-id={`planet-tab-${btn.id}`}
                    onClick={() => {
                      setCardTab(btn.id);
                      setActiveAction(btn.id);
                      setOpenTradeSections({});
                      onTabChange?.(btn.id);
                      if (inOrbit && (btn.id === 'comercio' || btn.id === 'estaleiro' || btn.id === 'conversar')) {
                        onTriggerLanding?.(planet.id);
                      }
                    }}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-500 text-slate-900 font-semibold text-[18px] flex items-center gap-2.5 text-left cursor-pointer shadow-xs transition-colors"
                  >
                    <span className="p-1.5 rounded-lg bg-slate-900 text-cyan-300 shrink-0 inline-flex items-center justify-center">
                      {btn.icon}
                    </span>
                    <span className="truncate">{btn.label}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          {/* ========================================================================
              SEGUNDA TELA (Cobre ambos os cards): Apenas o botão "Voltar" e o menu da ação
          ======================================================================== */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveAction(null);
                setOpenTradeSections({});
                onTabChange?.('depositos');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-semibold text-[18px] cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              Voltar
            </button>
          </div>

          <section
            data-tutorial-id="planet-body-area"
            data-tutorial-scroll="planet-body"
            className="flex-1 min-h-0 overflow-y-auto bg-[#1b2944]/95 border border-slate-600/60 rounded-xl p-3.5 space-y-3.5 text-sm"
          >
            {!isScanned ? (
              <div className="space-y-3 text-slate-300">
                <h3 className="font-semibold text-2xl text-white flex items-center gap-2">
                  <Radar className="w-5 h-5 text-amber-400" />
                  Leitura Orbital Preliminar
                </h3>
                <p className="text-sm text-amber-300 leading-relaxed">
                  Aproxime-se do planeta e utilize o botão Escanear no mapa 3D para liberar os dados completos.
                </p>
              </div>
        ) : effectiveTab === 'depositos' ? (
          <div className="space-y-3.5">
            {planet.hasExtractorColony && actualLevel !== -1 && (
              <div className="bg-amber-950/25 border border-amber-500/45 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-semibold text-xl text-amber-300 flex items-center gap-2">
                    <Factory className="w-5 h-5 text-amber-400" />
                    Colônia Extratora de Recursos
                  </h3>
                  <span className="px-2 py-0.5 rounded border border-amber-500/40 bg-amber-500/15 text-amber-200 text-xs font-semibold">
                    Operação Industrial
                  </span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Mundo de Nível 1 sem habitação civil.{' '}
                  <strong style={{ color: extractorFac?.color ?? '#fbbf24' }}>
                    {extractorFac?.name ?? 'Facção Regente'}
                  </strong>{' '}
                  opera plataformas automatizadas de extração mineral neste planeta.
                </p>
              </div>
            )}

            {actualLevel === -1 && (
              <div className="bg-red-950/35 border border-orange-500/55 rounded-xl p-3.5 space-y-1.5">
                <h3 className="font-semibold text-xl text-orange-300 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-400" />
                  Mundo destruído · habitabilidade 0
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  A crosta virou vidro e brasa. Cidade, água e descida se foram. Nas fendas ainda correm magma e enxofre.
                </p>
              </div>
            )}

            {/* Colonizar */}
            {actualLevel !== -1 && (actualLevel === 0 || actualLevel === 1) && !overrides.colonizedByPlayer && (
              <div className="bg-amber-950/20 border border-amber-500/40 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-semibold text-lg text-amber-200 flex items-center gap-2">
                    <Flag className="w-4 h-4 text-amber-300 shrink-0" />
                    Construir Colônia ({COLONY_COST.credits.toLocaleString('pt-BR')} cr)
                  </h3>
                  <span className="text-xs text-amber-300/90">Eleva civilização ao nível 3</span>
                </div>
                <p className="text-sm text-slate-300">
                  Desbloqueia comércio, estaleiro e contratos diplomáticos neste planeta.
                </p>

                <div className="flex flex-wrap gap-1.5 text-xs">
                  <span
                    className={`px-2 py-0.5 rounded border font-mono-tabular ${
                      campaign.credits >= COLONY_COST.credits
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    Créditos: {campaign.credits.toLocaleString('pt-BR')}/{COLONY_COST.credits.toLocaleString('pt-BR')}
                  </span>
                  {COLONY_COST.resources.map((req) => {
                    const have = campaign.cargo.find((c) => c.resourceId === req.resourceId)?.qty ?? 0;
                    return (
                      <span
                        key={req.resourceId}
                        className={`px-2 py-0.5 rounded border font-mono-tabular ${
                          have >= req.qty
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                        }`}
                      >
                        {RESOURCES_BY_ID[req.resourceId]?.name}: {have}/{req.qty}
                      </span>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!inOrbit || campaign.credits < COLONY_COST.credits || !hasColonyResources}
                  onClick={() => onColonizePlanet(planet)}
                  className="w-full py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Flag className="w-4 h-4" />
                  {!inOrbit
                    ? 'Entre em órbita para colonizar'
                    : campaign.credits < COLONY_COST.credits || !hasColonyResources
                    ? 'Faltam créditos ou recursos no compartimento'
                    : `Construir Colônia (${COLONY_COST.credits.toLocaleString('pt-BR')} cr)`}
                </button>
              </div>
            )}

            {/* Depósitos Detectados */}
            <div className="bg-slate-900/55 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                <h3 className="font-semibold text-lg text-cyan-200 flex items-center gap-2">
                  <Radar className="w-4 h-4 text-cyan-400 shrink-0" />
                  Depósitos Minerais & Atmosféricos
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700 text-xs font-mono-tabular text-slate-300">
                  {visibleDeposits.length} {visibleDeposits.length === 1 ? 'depósito' : 'depósitos'}
                </span>
              </div>

              {actualLevel === -1 && (
                <p className="bg-orange-950/40 border border-orange-500/50 rounded-xl p-2.5 text-sm text-orange-100">
                  A cinza ainda guarda magma e enxofre. O resto deste mundo queimou.
                </p>
              )}
              {actualLevel === 5 && (
                <p className="bg-amber-950/25 border border-amber-500/40 rounded-xl p-2.5 text-sm text-amber-200 flex items-start gap-2">
                  <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Sede Imperial (Nível 5):</strong> Todos os recursos superficiais já foram exauridos. Mundos Nível 1 com Colônia Extratora no sistema preservam reservas.
                  </span>
                </p>
              )}

              {visibleDeposits.length === 0 ? (
                <p className="text-sm text-slate-400">Nenhum depósito mineral ou atmosférico detectado.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {visibleDeposits.map((dep) => {
                    if (dep.hiddenUntilHighScan && !shipStats.hasLongScanner) {
                      return (
                        <div
                          key={dep.id}
                          className="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800 text-slate-500 text-xs flex justify-between items-center"
                        >
                          <span className="flex items-center gap-1.5">
                            <Radar className="w-3.5 h-3.5" /> Veio Profundo Oculto
                          </span>
                          <span className="text-xs">Scanner Longo Alc.</span>
                        </div>
                      );
                    }
                    const res = RESOURCES_BY_ID[dep.resourceId];
                    if (!res) return null;
                    const resMeta = getCanonicalItemMeta('resource', res.id, bonuses.activeTechCategory);
                    const rStyle = RARITY_STYLES[resMeta.rarity];
                    const pctLeft = dep.maxAmount > 0 ? Math.round((dep.remaining / dep.maxAmount) * 100) : 0;
                    return (
                      <div
                        key={dep.id}
                        className={`p-2.5 rounded-xl border bg-slate-900/75 ${rStyle.border} flex items-start gap-2.5`}
                      >
                        <ResourceSprite resourceId={resMeta.id} size={34} />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className={`font-semibold text-sm ${rStyle.text}`}>{resMeta.name}</span>
                            <RarityBadge rarity={resMeta.rarity} />
                            <TechCategoryBadge
                              category={resMeta.factionStyle}
                              activeCategory={bonuses.activeTechCategory}
                              bonusText="+15% ext."
                              compact
                            />
                          </div>
                          <p className="text-xs text-slate-300 leading-snug">{resMeta.shortDescription}</p>
                          <div className="text-xs text-slate-400">
                            {EXTRACTION_CLASS_LABELS[res.extractionClass]} ·{' '}
                            <strong className={`font-mono-tabular ${dep.remaining > 0 ? 'text-white' : 'text-rose-400'}`}>
                              {dep.remaining}/{dep.maxAmount} ({pctLeft}%)
                            </strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Fauna Planetária */}
            {(actualLevel === -1 || actualLevel === 5 || planet.creatureIds.length > 0) && (
              <div className="bg-slate-900/55 border border-slate-800 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                  <h3 className="font-semibold text-lg text-emerald-200 flex items-center gap-2">
                    <Dna className="w-4 h-4 text-emerald-400 shrink-0" />
                    {actualLevel === -1
                      ? 'Fauna Extinta'
                      : actualLevel === 5
                      ? 'Fauna Planetária'
                      : 'Fauna Detectada'}
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700 text-xs font-mono-tabular text-slate-300">
                    {actualLevel === -1 || actualLevel === 5 ? 0 : planet.creatureIds.length}
                  </span>
                </div>

                {actualLevel === -1 ? (
                  <p className="text-sm text-slate-400">Nenhum rastro de animal restou na cinza.</p>
                ) : actualLevel === 5 ? (
                  <p className="text-sm text-slate-400">
                    Mundos de Nível 5 possuem toda a biodiversidade nativa já catalogada nos arquivos galácticos.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {planet.creatureIds.map((cid) => {
                      const cr = CREATURES_BY_ID[cid];
                      if (!cr) return null;
                      const cataloged = campaign.scannedCreatureIds.includes(cid);
                      return (
                        <div
                          key={cid}
                          className="flex items-center gap-3 bg-slate-900/75 border border-slate-800 rounded-xl p-2.5"
                        >
                          <CreatureCard
                            cardId={cr.id}
                            kind="creature"
                            name={cr.name}
                            lifeFormId={cr.lifeFormId}
                            description={cr.description}
                            sizeClass="w-14 h-14"
                            allowAiGeneration={cataloged}
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-sm text-white truncate">
                                {cataloged ? cr.name : 'Espécime Não Catalogado'}
                              </span>
                              {cataloged && (
                                <span className="text-xs text-emerald-400 flex items-center gap-0.5 shrink-0">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Catalogado
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-cyan-300 capitalize">
                              {cr.ecologicalRole} · Porte {cr.size} · Perigo {cr.danger} · Valor {cr.baseValue} cr
                            </div>
                            <p className="text-sm text-slate-400 line-clamp-2">
                              {cataloged
                                ? `${cr.description} (Utilidade: ${cr.utility})`
                                : 'Use "Expedição" para escanear e catalogar esta espécie.'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : effectiveTab === 'descida' ? (
          (() => {
            const groundBadge =
              actualLevel <= 1
                ? { label: 'Com risco · Pouso na superfície', cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300' }
                : actualLevel === 2
                ? { label: 'Alto risco: revelar & dano', cls: 'border-rose-500/45 bg-rose-500/15 text-rose-300' }
                : licenseStatus.licensed
                ? { label: 'Risco baixo com licença', cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' }
                : { label: 'Alto risco de dano (sem licença)', cls: 'border-rose-500/45 bg-rose-500/15 text-rose-300' };

            return (
              <div className="space-y-3.5">
                <div className="bg-slate-900/85 border border-emerald-500/35 rounded-xl p-3.5 flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-semibold text-emerald-200 flex items-center gap-2 text-2xl">
                    <Footprints className="w-5 h-5 text-emerald-400" />
                    Expedição
                  </h3>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded border border-emerald-500/35 bg-emerald-950/35 text-emerald-200 text-xs font-semibold">
                      Exploração em Solo: +{Math.round(bonuses.explorerBonus + suitExplorationBonus)}
                    </span>
                    <span className={`px-2 py-0.5 rounded border text-xs font-semibold ${groundBadge.cls}`}>
                      {groundBadge.label}
                    </span>
                    <span className={`px-2 py-0.5 rounded border text-xs font-semibold ${riskInfo.badgeClass}`}>
                      {riskInfo.damageMult === 0 ? '0× dano (100% inibido)' : `${riskInfo.damageMult}× dano`}
                    </span>
                  </div>
                </div>

                {/* Riscos & Proteção de Trajes */}
                <div className="bg-slate-900/55 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                    <h4 className="font-semibold text-base text-amber-200 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      Riscos ({riskInfo.planetRiskLabel}) & Redução de Trajes
                    </h4>
                    <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700 text-xs font-mono-tabular text-slate-300">
                      {riskInfo.threatDetails.length} {riskInfo.threatDetails.length === 1 ? 'ameaça' : 'ameaças'}
                    </span>
                  </div>

                  {riskInfo.threatDetails.length === 0 ? (
                    <p className="text-sm text-emerald-300">Nenhum perigo detectado.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {riskInfo.threatDetails.map((td) => {
                        const is100 = td.reductionPct >= 100;
                        const hasPartial = td.reductionPct > 0 && td.reductionPct < 100;
                        const iconEl =
                          td.hazardType === 'calor' ? (
                            <Thermometer className="w-3.5 h-3.5 shrink-0 text-orange-400" />
                          ) : td.hazardType === 'frio' ? (
                            <Droplets className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                          ) : td.hazardType === 'radiacao' ? (
                            <Radiation className="w-3.5 h-3.5 shrink-0 text-lime-400" />
                          ) : td.hazardType === 'toxicidade' ? (
                            <Wind className="w-3.5 h-3.5 shrink-0 text-purple-400" />
                          ) : td.hazardType === 'pressao' ? (
                            <Gauge className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
                          ) : td.hazardType === 'fauna' ? (
                            <Dna className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                          ) : td.hazardType === 'sombrio' ? (
                            <Sparkles className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
                          ) : td.hazardType === 'guarnicao_militar' ? (
                            <Swords className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                          ) : (
                            <FileBadge className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                          );
                        return (
                          <div
                            key={td.threat}
                            className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-1.5 min-w-0 ${
                              is100
                                ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                                : hasPartial
                                ? 'bg-amber-950/30 border-amber-500/45 text-amber-200'
                                : 'bg-rose-950/30 border-rose-500/50 text-rose-200'
                            }`}
                          >
                            <span className="font-medium flex items-center gap-1 min-w-0 truncate">
                              {iconEl}
                              <span className="truncate">{td.threat}</span>
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-semibold font-mono-tabular shrink-0 ${
                                is100
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : hasPartial
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-rose-500/20 text-rose-300'
                              }`}
                            >
                              {is100
                                ? '-100% ✓'
                                : hasPartial
                                ? `-${td.reductionPct}%${td.suitRarity ? ` · ${RARITY_STYLES[td.suitRarity].label}` : ''}`
                                : '0% ⚠️'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {actualLevel >= 3 && system.controllingFactionId && !licenseStatus.licensed && licenseStatus.canBuy && (
                    <div className="border-t border-slate-800/80 pt-2.5 flex items-center justify-between gap-2 text-sm text-amber-200 flex-wrap">
                      <span className="opacity-90">{licenseStatus.reason}</span>
                      <button
                        type="button"
                        disabled={campaign.credits < licenseStatus.buyCost}
                        onClick={onBuyExtractionLicense}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                      >
                        Comprar Licença ({licenseStatus.buyCost} cr)
                      </button>
                    </div>
                  )}
                </div>

                {/* Descida Exploratória em Solo */}
                <div className="bg-slate-900/55 border border-emerald-500/30 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold text-base text-emerald-200 flex items-center gap-2">
                      <Footprints className="w-4 h-4 text-emerald-400 shrink-0" />
                      Descida Exploratória em Solo
                    </h4>
                  </div>

                  {planet.anomaly && !planet.anomaly.investigated && !overrides.anomalyInvestigated && (
                    <div className="bg-purple-950/35 border border-purple-500/40 rounded-xl p-2.5 text-sm text-purple-200 flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                      <p>
                        <span className="font-semibold text-purple-100">Anomalia detectada em solo: {planet.anomaly.title}.</span>{' '}
                        A equipe investigará essa assinatura automaticamente ao descer para explorar este planeta.
                      </p>
                    </div>
                  )}

                  {confirmUnlicensedDescent && inOrbit && descendWait <= 0 ? (
                    <div className="bg-amber-950/50 border border-amber-400/70 rounded-xl p-3 space-y-2.5 text-sm">
                      <div className="flex items-start gap-2 text-amber-200 leading-snug">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <p>
                          Sem licença, a descida pode causar dano à saúde e perda de reputação com a facção local. Deseja continuar?
                        </p>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmUnlicensedDescent(false)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[18px] font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmUnlicensedDescent(false);
                            onDescendPlanet(planet);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[18px] font-semibold cursor-pointer"
                        >
                          Continuar Descida
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!inOrbit || descendWait > 0}
                      onClick={() => {
                        const needsLicenseWarning = Boolean(
                          actualLevel >= 3 && (ctrlFacId ?? effectiveSystemOwnerId) && !licenseStatus.licensed
                        );
                        if (needsLicenseWarning) {
                          setConfirmUnlicensedDescent(true);
                          return;
                        }
                        onDescendPlanet(planet);
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Footprints className="w-5 h-5" />
                      {!inOrbit
                        ? 'Entre em órbita para iniciar expedição em solo'
                        : descendWait > 0
                        ? `Aguarde ${descendWait}s para nova expedição`
                        : 'Iniciar Descida Exploratória em Solo'}
                    </button>
                  )}
                </div>

                {/* Operações de Superfície */}
                {onTriggerPlanetaryEvent && !pt.noSurface && actualLevel !== -1 && (
                  <div className="bg-slate-900/55 border border-slate-800 rounded-xl p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80 flex-wrap">
                      <h4 className="font-semibold text-base text-sky-200 flex items-center gap-2">
                        <Radar className="w-4 h-4 text-sky-400 shrink-0" />
                        Operações de Superfície
                      </h4>
                      <span
                        className={`text-xs font-mono-tabular px-2 py-0.5 rounded border ${
                          surfaceOpWait > 0
                            ? 'border-amber-500/45 bg-amber-950/40 text-amber-300'
                            : 'border-slate-700 bg-slate-900/80 text-slate-400'
                        }`}
                      >
                        {surfaceOpWait > 0
                          ? `Aguarde ${surfaceOpWait}s neste planeta`
                          : '1 operação / 60s por planeta'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        disabled={!inOrbit || surfaceOpWait > 0}
                        onClick={() => {
                          onTriggerLanding?.(planet.id);
                          onTriggerPlanetaryEvent('ESCANEANDO_RUINAS', planet);
                        }}
                        className="px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-500/40 disabled:opacity-45 text-left cursor-pointer flex flex-col justify-between gap-1.5"
                      >
                        <div className="text-[18px] font-semibold text-sky-300 flex items-center gap-1.5 leading-snug">
                          <Radar className="w-4 h-4 shrink-0" />
                          {surfaceOpWait > 0 ? `Aguarde ${surfaceOpWait}s` : 'Escanear Ruínas e Sinais Antigos'}
                        </div>
                        <div className="text-sm text-slate-400">
                          Varredura arqueológica no terreno
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={!inOrbit || surfaceOpWait > 0}
                        onClick={() => {
                          onTriggerLanding?.(planet.id);
                          onTriggerPlanetaryEvent('COLETANDO_AMOSTRAS', planet);
                        }}
                        className="px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 disabled:opacity-45 text-left cursor-pointer flex flex-col justify-between gap-1.5"
                      >
                        <div className="text-[18px] font-semibold text-emerald-300 flex items-center gap-1.5 leading-snug">
                          <Dna className="w-4 h-4 shrink-0" />
                          {surfaceOpWait > 0 ? `Aguarde ${surfaceOpWait}s` : 'Coletar Amostras Biológicas'}
                        </div>
                        <div className="text-sm text-slate-400">
                          Estudo de flora, fungos e micro-organismos
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={!inOrbit || surfaceOpWait > 0}
                        onClick={() => {
                          onTriggerLanding?.(planet.id);
                          onTriggerPlanetaryEvent('DESCANSANDO_NO_ACAMPAMENTO', planet);
                        }}
                        className="px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/40 disabled:opacity-45 text-left cursor-pointer flex flex-col justify-between gap-1.5"
                      >
                        <div className="text-[18px] font-semibold text-amber-300 flex items-center gap-1.5 leading-snug">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          {surfaceOpWait > 0 ? `Aguarde ${surfaceOpWait}s` : 'Montar Acampamento e Descansar'}
                        </div>
                        <div className="text-sm text-slate-400">
                          Descanso em solo firme e recuperação
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()
        ) : effectiveTab === 'atmosfera' ? (
          (() => {
            const atmoExtractors = activeShip.extractorIds
              .map((id) => EXTRACTORS_BY_ID[id])
              .filter((ex) => ex && ex.extractionClass === 'coletor_atmosferico');

            const riskBadge =
              actualLevel <= 1
                ? { label: 'Sem risco', cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' }
                : actualLevel === 2
                ? { label: 'Baixo risco: revelar existência', cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300' }
                : licenseStatus.licensed
                ? { label: 'Sem risco com licença', cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' }
                : { label: 'Baixo risco de dano (sem licença)', cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300' };

            return (
              <div className="space-y-3.5">
                <div className="bg-slate-900/85 border border-sky-500/35 rounded-xl p-3.5 flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-semibold text-sky-200 flex items-center gap-2 text-2xl">
                    <Wind className="w-5 h-5 text-sky-400" />
                    Extrair recursos da atmosfera
                  </h3>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`px-2 py-0.5 rounded border text-xs font-semibold ${riskBadge.cls}`}>
                      {riskBadge.label}
                    </span>
                    <span className={`px-2 py-0.5 rounded border text-xs font-semibold ${riskInfo.badgeClass}`}>
                      {riskInfo.damageMult === 0 ? '0× dano (100% inibido)' : `${riskInfo.damageMult}× dano`}
                    </span>
                  </div>
                </div>

                {/* Riscos & Proteção de Trajes */}
                <div className="bg-slate-900/55 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                    <h4 className="font-semibold text-base text-amber-200 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      Riscos ({riskInfo.planetRiskLabel}) & Redução de Trajes
                    </h4>
                    <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700 text-xs font-mono-tabular text-slate-300">
                      {riskInfo.threatDetails.length} {riskInfo.threatDetails.length === 1 ? 'ameaça' : 'ameaças'}
                    </span>
                  </div>

                  {riskInfo.threatDetails.length === 0 ? (
                    <p className="text-sm text-emerald-300">Nenhum perigo detectado.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {riskInfo.threatDetails.map((td) => {
                        const is100 = td.reductionPct >= 100;
                        const hasPartial = td.reductionPct > 0 && td.reductionPct < 100;
                        const iconEl =
                          td.hazardType === 'calor' ? (
                            <Thermometer className="w-3.5 h-3.5 shrink-0 text-orange-400" />
                          ) : td.hazardType === 'frio' ? (
                            <Droplets className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                          ) : td.hazardType === 'radiacao' ? (
                            <Radiation className="w-3.5 h-3.5 shrink-0 text-lime-400" />
                          ) : td.hazardType === 'toxicidade' ? (
                            <Wind className="w-3.5 h-3.5 shrink-0 text-purple-400" />
                          ) : td.hazardType === 'pressao' ? (
                            <Gauge className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
                          ) : td.hazardType === 'fauna' ? (
                            <Dna className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                          ) : td.hazardType === 'sombrio' ? (
                            <Sparkles className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
                          ) : td.hazardType === 'guarnicao_militar' ? (
                            <Swords className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                          ) : (
                            <FileBadge className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                          );
                        return (
                          <div
                            key={td.threat}
                            className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-1.5 min-w-0 ${
                              is100
                                ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                                : hasPartial
                                ? 'bg-amber-950/30 border-amber-500/45 text-amber-200'
                                : 'bg-rose-950/30 border-rose-500/50 text-rose-200'
                            }`}
                          >
                            <span className="font-medium flex items-center gap-1 min-w-0 truncate">
                              {iconEl}
                              <span className="truncate">{td.threat}</span>
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-semibold font-mono-tabular shrink-0 ${
                                is100
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : hasPartial
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-rose-500/20 text-rose-300'
                              }`}
                            >
                              {is100
                                ? '-100% ✓'
                                : hasPartial
                                ? `-${td.reductionPct}%${td.suitRarity ? ` · ${RARITY_STYLES[td.suitRarity].label}` : ''}`
                                : '0% ⚠️'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {actualLevel >= 3 && system.controllingFactionId && !licenseStatus.licensed && licenseStatus.canBuy && (
                    <div className="border-t border-slate-800/80 pt-2.5 flex items-center justify-between gap-2 text-sm text-amber-200 flex-wrap">
                      <span className="opacity-90">{licenseStatus.reason}</span>
                      <button
                        type="button"
                        disabled={campaign.credits < licenseStatus.buyCost}
                        onClick={onBuyExtractionLicense}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                      >
                        Comprar Licença ({licenseStatus.buyCost} cr)
                      </button>
                    </div>
                  )}
                </div>

                {/* Depósitos Atmosféricos */}
                <div className="bg-slate-900/55 border border-slate-800 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                    <h4 className="font-semibold text-base text-sky-200 flex items-center gap-2">
                      <Wind className="w-4 h-4 text-sky-400 shrink-0" />
                      Depósitos Atmosféricos
                    </h4>
                    <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700 text-xs font-mono-tabular text-slate-300">
                      {atmoDeposits.length} {atmoDeposits.length === 1 ? 'depósito' : 'depósitos'}
                    </span>
                  </div>

                  {atmoDeposits.length === 0 ? (
                    <p className="text-sm text-slate-400 bg-slate-900/60 border border-slate-800 rounded-lg p-2.5">
                      Atmosfera sem gases coletáveis.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
                      {atmoDeposits.map((d) => {
                        const r = RESOURCES_BY_ID[d.resourceId];
                        if (!r) return null;
                        const atmoRate = getEffectiveExtractorRate(
                          activeShip.extractorIds,
                          'coletor_atmosferico',
                          bonuses.activeTechCategory,
                          bonuses.minerRateMult,
                          r.factionStyle
                        );
                        const active = miningTargetId === d.id;
                        const noTool = atmoExtractors.length === 0;
                        const empty = d.remaining <= 0;
                        const resMeta = getCanonicalItemMeta('resource', r.id, bonuses.activeTechCategory);
                        return (
                          <ExtractResourceButton
                            key={d.id}
                            resourceId={resMeta.id}
                            name={resMeta.name}
                            rarity={resMeta.rarity}
                            description={resMeta.shortDescription}
                            techCategory={resMeta.factionStyle}
                            activeTechCategory={bonuses.activeTechCategory}
                            techBonusText="+15% ext."
                            requiredExtractorLabel={EXTRACTION_CLASS_LABELS[r.extractionClass]}
                            hasExtractor={!noTool}
                            remaining={d.remaining}
                            maxAmount={d.maxAmount}
                            intervalLabel={noTool ? 'Instale o extrator na nave' : formatExtractInterval(atmoRate)}
                            active={active}
                            progress={miningProgress}
                            disabled={!inOrbit || empty || noTool}
                            hint={
                              !inOrbit
                                ? 'Entre em órbita para começar'
                                : empty
                                ? 'Reserva esgotada'
                                : noTool
                                ? `Sem ${EXTRACTION_CLASS_LABELS[r.extractionClass]} instalado na nave`
                                : pt.noSurface
                                ? 'Gigante sem solo: a coleta fica em órbita'
                                : 'A coleta começa em seguida'
                            }
                            onToggle={() => {
                              if (!inOrbit || empty || noTool) return;
                              if (active) onStopMining();
                              else onToggleMining(d.id, r.id, atmoRate, !pt.noSurface);
                            }}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })()
        ) : effectiveTab === 'solo' ? (
          (() => {
            const groundBadge =
              actualLevel <= 1
                ? { label: 'Com risco · Pouso na superfície', cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300' }
                : actualLevel === 2
                ? { label: 'Alto risco: revelar & dano', cls: 'border-rose-500/45 bg-rose-500/15 text-rose-300' }
                : licenseStatus.licensed
                ? { label: 'Risco baixo com licença', cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' }
                : { label: 'Alto risco de dano (sem licença)', cls: 'border-rose-500/45 bg-rose-500/15 text-rose-300' };

            return (
              <div className="space-y-3.5">
                <div className="bg-slate-900/85 border border-amber-500/35 rounded-xl p-3.5 flex items-center justify-between gap-2 flex-wrap">
                  <div className="font-semibold text-amber-200 flex items-center gap-2 text-2xl">
                    <Pickaxe className="w-5 h-5 text-amber-400" />
                    Extrair recursos do solo
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`px-2 py-0.5 rounded border text-xs font-semibold ${groundBadge.cls}`}>
                      {groundBadge.label}
                    </span>
                    <span className={`px-2 py-0.5 rounded border text-xs font-semibold ${riskInfo.badgeClass}`}>
                      {riskInfo.damageMult === 0 ? '0× dano (100% inibido)' : `${riskInfo.damageMult}× dano`}
                    </span>
                  </div>
                </div>

                {/* Riscos & Proteção de Trajes */}
                <div className="bg-slate-900/55 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                    <h4 className="font-semibold text-base text-amber-200 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      Riscos ({riskInfo.planetRiskLabel}) & Redução de Trajes
                    </h4>
                    <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700 text-xs font-mono-tabular text-slate-300">
                      {riskInfo.threatDetails.length} {riskInfo.threatDetails.length === 1 ? 'ameaça' : 'ameaças'}
                    </span>
                  </div>

                  {riskInfo.threatDetails.length === 0 ? (
                    <div className="text-sm text-emerald-300">Nenhum perigo detectado.</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {riskInfo.threatDetails.map((td) => {
                        const is100 = td.reductionPct >= 100;
                        const hasPartial = td.reductionPct > 0 && td.reductionPct < 100;
                        const iconEl =
                          td.hazardType === 'calor' ? (
                            <Thermometer className="w-3.5 h-3.5 shrink-0 text-orange-400" />
                          ) : td.hazardType === 'frio' ? (
                            <Droplets className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                          ) : td.hazardType === 'radiacao' ? (
                            <Radiation className="w-3.5 h-3.5 shrink-0 text-lime-400" />
                          ) : td.hazardType === 'toxicidade' ? (
                            <Wind className="w-3.5 h-3.5 shrink-0 text-purple-400" />
                          ) : td.hazardType === 'pressao' ? (
                            <Gauge className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
                          ) : td.hazardType === 'fauna' ? (
                            <Dna className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                          ) : td.hazardType === 'sombrio' ? (
                            <Sparkles className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
                          ) : td.hazardType === 'guarnicao_militar' ? (
                            <Swords className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                          ) : (
                            <FileBadge className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                          );
                        return (
                          <div
                            key={td.threat}
                            className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-1.5 min-w-0 ${
                              is100
                                ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                                : hasPartial
                                ? 'bg-amber-950/30 border-amber-500/45 text-amber-200'
                                : 'bg-rose-950/30 border-rose-500/50 text-rose-200'
                            }`}
                          >
                            <span className="font-medium flex items-center gap-1 min-w-0 truncate">
                              {iconEl}
                              <span className="truncate">{td.threat}</span>
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-semibold font-mono-tabular shrink-0 ${
                                is100
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : hasPartial
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-rose-500/20 text-rose-300'
                              }`}
                            >
                              {is100
                                ? '-100% ✓'
                                : hasPartial
                                ? `-${td.reductionPct}%${td.suitRarity ? ` · ${RARITY_STYLES[td.suitRarity].label}` : ''}`
                                : '0% ⚠️'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {actualLevel >= 3 && system.controllingFactionId && !licenseStatus.licensed && licenseStatus.canBuy && (
                    <div className="border-t border-slate-800/80 pt-2.5 flex items-center justify-between gap-2 text-sm text-amber-200 flex-wrap">
                      <span className="opacity-90">{licenseStatus.reason}</span>
                      <button
                        type="button"
                        disabled={campaign.credits < licenseStatus.buyCost}
                        onClick={onBuyExtractionLicense}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                      >
                        Comprar Licença ({licenseStatus.buyCost} cr)
                      </button>
                    </div>
                  )}
                </div>

                {/* Depósitos de Solo */}
                <div className="bg-slate-900/55 border border-slate-800 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                    <h4 className="font-semibold text-base text-amber-200 flex items-center gap-2">
                      <Pickaxe className="w-4 h-4 text-amber-400 shrink-0" />
                      Depósitos de Solo
                    </h4>
                    <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700 text-xs font-mono-tabular text-slate-300">
                      {groundDeposits.length} {groundDeposits.length === 1 ? 'depósito' : 'depósitos'}
                    </span>
                  </div>

                  {groundDeposits.length === 0 ? (
                    <div className="text-sm text-slate-400 bg-slate-900/60 border border-slate-800 rounded-lg p-2.5">
                      Nenhum depósito de solo neste mundo.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
                      {groundDeposits.map((d) => {
                        const r = RESOURCES_BY_ID[d.resourceId];
                        if (!r) return null;
                        const combinedGroundExtractors = [
                          ...activeShip.extractorIds,
                          ...getCrewManualExtractorIds(campaign),
                        ];
                        const shipTools = activeShip.extractorIds
                          .map((id) => EXTRACTORS_BY_ID[id])
                          .filter((ex) => ex && ex.extractionClass === r.extractionClass && ex.extractorScope === 'nave');
                        const manualTools = getCrewManualExtractorIds(campaign)
                          .map((id) => EXTRACTORS_BY_ID[id])
                          .filter((ex) => ex && ex.extractionClass === r.extractionClass);
                        const rate = getEffectiveExtractorRate(
                          combinedGroundExtractors,
                          r.extractionClass,
                          bonuses.activeTechCategory,
                          bonuses.minerRateMult,
                          r.factionStyle
                        );
                        const active = miningTargetId === d.id;
                        const empty = d.remaining <= 0;
                        const noTool = shipTools.length === 0 || rate <= 0;
                        const reqLabel = EXTRACTION_CLASS_LABELS[r.extractionClass];
                        const resMeta = getCanonicalItemMeta('resource', r.id, bonuses.activeTechCategory);
                        return (
                          <ExtractResourceButton
                            key={d.id}
                            resourceId={resMeta.id}
                            name={resMeta.name}
                            rarity={resMeta.rarity}
                            description={resMeta.shortDescription}
                            techCategory={resMeta.factionStyle}
                            activeTechCategory={bonuses.activeTechCategory}
                            techBonusText="+15% ext."
                            requiredExtractorLabel={reqLabel}
                            hasExtractor={!noTool}
                            remaining={d.remaining}
                            maxAmount={d.maxAmount}
                            intervalLabel={
                              noTool
                                ? manualTools.length > 0
                                  ? `Instale ${reqLabel} na nave (manual apenas potencializa)`
                                  : `Instale ${reqLabel} na nave`
                                : formatExtractInterval(rate)
                            }
                            active={active}
                            progress={miningProgress}
                            disabled={!inOrbit || empty || noTool}
                            hint={
                              !inOrbit
                                ? 'Entre em órbita para pousar'
                                : empty
                                ? 'Depósito esgotado'
                                : noTool
                                ? `Extratores manuais não extraem sozinhos — equipe ${reqLabel} na nave`
                                : 'Mina pronta no solo firme'
                            }
                            onToggle={() => {
                              if (!inOrbit) return;
                              onExtractGround(planet, d.id);
                            }}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })()
        ) : effectiveTab === 'sede' && canCreateHqHere ? (
          <div className="space-y-3">
            <div className="bg-purple-950/30 border border-purple-500/45 rounded-xl p-3 space-y-1.5">
              <div className="font-semibold text-purple-200 flex items-center gap-1.5 text-2xl">
                <Building2 className="w-5 h-5 text-purple-400" />
                Criar Sede (Evolui planeta para Nível 4)
              </div>
              <p className="text-sm text-slate-300">
                Este planeta Nível 3 está em sistema sem facção regente. Escolha uma facção em que você possui grau{' '}
                <strong>Honrado (80+ Reputação ou Aliança Formal)</strong> para reivindicar todo este sistema solar.
              </p>
            </div>

            {honoredFactions.length === 0 ? (
              <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/40 text-rose-300 text-sm">
                Você ainda não atingiu grau <strong>Honrado</strong> (80+ Reputação ou Aliança Formal) com nenhuma facção.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-slate-300 font-semibold">Facção Honrada para Posse:</label>
                  <div className="flex items-center gap-2">
                    {chosenHqFactionId && <FactionFlag factionId={chosenHqFactionId} size={32} />}
                    <select
                      value={chosenHqFactionId}
                      onChange={(e) => setSelectedHqFactionId(e.target.value)}
                      className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-white"
                    >
                      {honoredFactions.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} (Reputação: {campaign.factionRenown[f.id] ?? 0} ·{' '}
                          {getRenownTierName(campaign.factionRenown[f.id] ?? 0, campaign.formalAlliances.includes(f.id))})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs">
                  <span
                    className={`px-2 py-1 rounded border font-mono-tabular ${
                      campaign.credits >= HEADQUARTERS_COST.credits
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    Créditos: {campaign.credits.toLocaleString('pt-BR')}/{HEADQUARTERS_COST.credits.toLocaleString('pt-BR')}
                  </span>
                  {HEADQUARTERS_COST.resources.map((req) => {
                    const have = campaign.cargo.find((c) => c.resourceId === req.resourceId)?.qty ?? 0;
                    return (
                      <span
                        key={req.resourceId}
                        className={`px-2 py-1 rounded border font-mono-tabular ${
                          have >= req.qty
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                        }`}
                      >
                        {RESOURCES_BY_ID[req.resourceId]?.name}: {have}/{req.qty}
                      </span>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!inOrbit || !chosenHqFactionId}
                  onClick={() => onCreateHeadquarters(planet, chosenHqFactionId)}
                  className="w-full py-2.5 px-4 rounded-xl bg-purple-500 hover:bg-purple-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] cursor-pointer"
                >
                  {!inOrbit
                    ? 'Entre em órbita para construir a sede'
                    : !hasHqResources
                      ? hqPending
                        ? 'A sede já foi iniciada. Faltam os recursos.'
                        : 'Iniciar a sede e marcar os recursos'
                      : `Confirmar a sede em ${planet.name}`}
                </button>
              </div>
            )}
          </div>
        ) : effectiveTab === 'bombardear' && actualLevel >= 2 ? (
          <div className="space-y-3">
            <div className="bg-rose-950/35 border border-rose-500/45 rounded-xl p-3 space-y-1.5">
              <div className="font-semibold text-rose-200 flex items-center gap-1.5 text-2xl">
                <Bomb className="w-5 h-5 text-rose-400" />
                Bombardear Planeta (Nível {actualLevel})
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                O fogo orbital pode derrubar a civilização deste mundo. As defesas locais sobem assim que o primeiro tiro cai.
              </p>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-2.5 text-xs flex items-center justify-between">
              <span className="text-slate-400">Arma Equipada</span>
              <span className={equippedWeapon?.canBombard ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                {equippedWeapon?.name ?? 'Nenhuma'}{' '}
                {equippedWeapon?.canBombard ? '(Apta a Bombardeio)' : '(Não bombardeia planetas)'}
              </span>
            </div>

            {bombardCooldownSec > 0 && (
              <div className="bg-amber-950/35 border border-amber-500/45 rounded-lg p-2.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-amber-200 font-semibold">
                  <span>Recarga da Arma de Bombardeio</span>
                  <span className="font-mono-tabular">{Math.ceil(bombardCooldownSec)}s / 60s</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, ((60 - bombardCooldownSec) / 60) * 100))}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={!inOrbit || !equippedWeapon?.canBombard || bombardCooldownSec > 0}
              onClick={() => onBombardPlanet(planet)}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-[18px] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Bomb className="w-4 h-4" />
              {!inOrbit
                ? 'Entre em órbita para bombardear'
                : !equippedWeapon?.canBombard
                ? 'Equipe uma arma de Bombardeio Orbital'
                : bombardCooldownSec > 0
                ? `Recarregando bombardeio (${Math.ceil(bombardCooldownSec)}s)`
                : `Executar Bombardeio Orbital em ${planet.name}`}
            </button>
          </div>
        ) : effectiveTab === 'comercio' && actualLevel >= 3 ? (
          <div className="space-y-3">
            {/* Switcher Comprar / Vender */}
            <div className="grid grid-cols-2 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                data-tutorial-id="planet-buy-tab"
                onClick={() => setTradeMode('comprar')}
                className={`py-1.5 px-3 rounded-lg text-[18px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  tradeMode === 'comprar'
                    ? 'bg-cyan-500/25 border border-cyan-400/60 text-cyan-200'
                    : 'text-slate-300 hover:text-white border border-transparent'
                }`}
              >
                <ShoppingCart className="w-4 h-4" />
                Comprar
              </button>
              <button
                type="button"
                data-tutorial-id="planet-sell-tab"
                onClick={() => setTradeMode('vender')}
                className={`py-1.5 px-3 rounded-lg text-[18px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  tradeMode === 'vender'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white border border-transparent'
                }`}
              >
                <Coins className="w-4 h-4" />
                Vender
              </button>
            </div>

            {!inOrbit ? (
              <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/40 text-amber-200 text-sm">
                Entre em órbita de {planet.name} para comprar ou vender mercadorias, equipamentos, naves e projetos.
              </div>
            ) : tradeMode === 'vender' ? (
              (() => {
                const sellResources = campaign.cargo
                  .map((c) => ({ cargo: c, res: RESOURCES_BY_ID[c.resourceId] }))
                  .filter((entry): entry is { cargo: typeof entry.cargo; res: NonNullable<typeof entry.res> } =>
                    Boolean(entry.res && entry.cargo.qty > 0)
                  );
                const heldConsumables = Object.entries(campaign.consumables ?? {}).filter(
                  ([id, qty]) => qty > 0 && Boolean(CONSUMABLES_BY_ID[id])
                );
                const getEquipTablePrice = (cat: InventoryItemRecord['category'], itemId: string): number => {
                  if (cat === 'weapon') return WEAPONS_BY_ID[itemId]?.price ?? 0;
                  if (cat === 'shield') return SHIELDS_BY_ID[itemId]?.price ?? 0;
                  if (cat === 'jumpDrive') return JUMP_DRIVES_BY_ID[itemId]?.price ?? 0;
                  if (cat === 'extractor') return EXTRACTORS_BY_ID[itemId]?.price ?? 0;
                  if (cat === 'utility') return UTILITY_BY_ID[itemId]?.price ?? 0;
                  return SUIT_GEAR_BY_ID[itemId]?.price ?? 0;
                };
                const sellGroupsByCategory = (
                  cat: InventoryItemRecord['category'],
                  itemFilter?: (itemId: string) => boolean
                ) => {
                  const groupsMap = new Map<string, { category: InventoryItemRecord['category']; itemId: string; uids: string[] }>();
                  for (const dep of activeShip.depot) {
                    if (dep.category !== cat) continue;
                    if (itemFilter && !itemFilter(dep.itemId)) continue;
                    const existing = groupsMap.get(dep.itemId);
                    if (existing) existing.uids.push(dep.uid);
                    else groupsMap.set(dep.itemId, { category: dep.category, itemId: dep.itemId, uids: [dep.uid] });
                  }
                  return Array.from(groupsMap.values());
                };
                const spareShips = campaign.ships.filter((s) => s.uid !== campaign.activeShipUid);

                const sellEquipCategories: Array<{
                  key: string;
                  label: string;
                  cat: InventoryItemRecord['category'];
                  filter?: (itemId: string) => boolean;
                  icon: React.ReactNode;
                  emptyText: string;
                }> = [
                  {
                    key: 'sell_weapon',
                    label: 'Armas',
                    cat: 'weapon',
                    icon: <Crosshair className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
                    emptyText: 'Nenhuma arma no compartimento de carga.',
                  },
                  {
                    key: 'sell_shield',
                    label: 'Escudos',
                    cat: 'shield',
                    icon: <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
                    emptyText: 'Nenhum escudo no compartimento de carga.',
                  },
                  {
                    key: 'sell_extractor_ship',
                    label: `Extratores de Nave (máx. ${getMaxShipExtractors(HULLS_BY_ID[activeShip.hullId])}/nave)`,
                    cat: 'extractor',
                    filter: isShipExtractor,
                    icon: <Pickaxe className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
                    emptyText: 'Nenhum extrator de nave no compartimento de carga.',
                  },
                  {
                    key: 'sell_extractor_manual',
                    label: 'Extratores Manuais (Tripulação)',
                    cat: 'extractor',
                    filter: isManualExtractor,
                    icon: <Pickaxe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
                    emptyText: 'Nenhum extrator manual no compartimento de carga.',
                  },
                  {
                    key: 'sell_jumpDrive',
                    label: 'Motores',
                    cat: 'jumpDrive',
                    icon: <Navigation className="w-3.5 h-3.5 text-indigo-400 shrink-0" />,
                    emptyText: 'Nenhum motor de salto no compartimento de carga.',
                  },
                  {
                    key: 'sell_utility',
                    label: 'Utilidades',
                    cat: 'utility',
                    icon: <Wrench className="w-3.5 h-3.5 text-cyan-400 shrink-0" />,
                    emptyText: 'Nenhum módulo de utilidade no compartimento de carga.',
                  },
                  {
                    key: 'sell_suit',
                    label: 'Equipamentos da Tripulação (Trajes, Veículos & Tanques)',
                    cat: 'suit',
                    icon: <Footprints className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
                    emptyText: 'Nenhum traje, veículo ou tanque no compartimento.',
                  },
                ];

                return (
                  <div className="space-y-2.5">
                    <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-slate-300">
                          Venda itens do seu compartimento de carga ou naves sobressalentes da frota.
                        </span>
                        {isFedActive ? (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-semibold">
                            Federação Galáctica (+15% venda · 0% conflito)
                          </span>
                        ) : isFixedColonia ? (
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/15 border border-purple-400/40 text-purple-200 text-xs font-semibold">
                            Colônia Vassala (Preços fixos 1.00×)
                          </span>
                        ) : effectiveConflictLevel > 0 ? (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-semibold">
                            Conflito Nv {effectiveConflictLevel} ({conflictInf.toFixed(2)}×)
                          </span>
                        ) : null}
                        {factionCrisisFx.highCrisis && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-400/40 text-rose-300 text-xs font-semibold">
                            Crise {factionCrisisIdx.toFixed(1)}: -20% lucro de exportação
                          </span>
                        )}
                      </div>
                      <span className="font-mono-tabular text-xs text-slate-300">
                        Compartimento livre: <strong className={HUD_METRIC_COLORS.cargo.text}>{cargoFree} unidades</strong>
                      </span>
                    </div>

                    {/* 1. Recursos */}
                    <TradeSectionContainer
                      title="Recursos"
                      icon={<Coins className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      count={sellResources.length}
                      isOpen={Boolean(openTradeSections['sell_recursos'])}
                      onToggle={() => toggleTradeSection('sell_recursos')}
                    >
                      {sellResources.length === 0 ? (
                        <div className="text-slate-500 italic text-sm">Nenhum recurso no compartimento de carga.</div>
                      ) : (
                        sellResources.map(({ cargo: c, res }) => {
                          const resMeta = getCanonicalItemMeta('resource', res.id, bonuses.activeTechCategory);
                          const rStyle = RARITY_STYLES[resMeta.rarity];
                          const band = resourceSupplyBand(res.id, planet.id, system.planets);
                          const already = campaign.planetSales?.[planet.id]?.[res.id] ?? 0;
                          const resSellBonus =
                            res.factionStyle === bonuses.activeTechCategory ? TECH_SYNERGY_BONUS.resourceSellPct : 0;
                          const rawQuote = quoteSale(
                            res.basePrice,
                            band,
                            bonuses.tradePriceBonus + resSellBonus + fedSellBonus,
                            already,
                            c.qty,
                            true,
                            effectiveConflictLevel
                          );
                          const unitOut = Math.max(1, Math.round(rawQuote.nextUnit * factionCrisisFx.exportMult));
                          const totalOut = Math.max(c.qty, Math.round(rawQuote.total * factionCrisisFx.exportMult));
                          const pct = tableDeltaPct(unitOut, res.basePrice);
                          return (
                            <MarketRow
                              key={c.resourceId}
                              icon={<ResourceSprite resourceId={resMeta.id} size={34} />}
                              name={resMeta.name}
                              nameClass={rStyle.text}
                              rarity={resMeta.rarity}
                              techCategory={resMeta.factionStyle}
                              activeTechCategory={bonuses.activeTechCategory}
                              techBonusText="+15% venda"
                              qty={c.qty}
                              pct={pct}
                              tone="venda"
                              borderClass={rStyle.border}
                              needed={neededResources.has(res.id)}
                              detail={resMeta.shortDescription}
                              effect={resMeta.mechanicalEffect}
                              action={
                                <span className="inline-flex gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onSellResource(c.resourceId, 1)}
                                    className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-[18px] cursor-pointer"
                                  >
                                    {unitOut} créditos
                                  </button>
                                  {c.qty > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => onSellResource(c.resourceId, c.qty)}
                                      className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-[18px] cursor-pointer"
                                    >
                                      Tudo {totalOut} créditos
                                    </button>
                                  )}
                                </span>
                              }
                            />
                          );
                        })
                      )}
                    </TradeSectionContainer>

                    {/* 2. Consumíveis */}
                    <TradeSectionContainer
                      title="Consumíveis"
                      icon={<Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      count={heldConsumables.length}
                      isOpen={Boolean(openTradeSections['sell_suprimentos'])}
                      onToggle={() => toggleTradeSection('sell_suprimentos')}
                    >
                      {heldConsumables.length === 0 ? (
                        <div className="text-slate-500 italic text-sm">Nenhum consumível no compartimento.</div>
                      ) : (
                        heldConsumables.map(([id, qty]) => {
                          const con = CONSUMABLES_BY_ID[id];
                          if (!con) return null;
                          const conMeta = getCanonicalItemMeta('consumable', con.id, bonuses.activeTechCategory);
                          const rStyle = RARITY_STYLES[conMeta.rarity];
                          const table = con.id === 'mantimentos' ? 1 : con.price;
                          const buyRef = Math.max(1, Math.round(table * marketBuyMult));
                          const rawSell = Math.max(
                            1,
                            Math.round(table * 0.65 * (1 + bonuses.tradePriceBonus + fedSellBonus) * conflictInf * factionCrisisFx.exportMult)
                          );
                          const unitSell = table <= 1 ? 1 : Math.max(1, Math.min(buyRef > 1 ? buyRef - 1 : 1, rawSell));
                          const pct = tableDeltaPct(unitSell, table);
                          const totalSell = unitSell * qty;
                          return (
                            <MarketRow
                              key={id}
                              icon={<EquipmentSprite category="consumable" itemId={conMeta.id} size={32} />}
                              name={conMeta.name}
                              nameClass={rStyle.text}
                              rarity={conMeta.rarity}
                              techCategory={conMeta.factionStyle}
                              activeTechCategory={bonuses.activeTechCategory}
                              techBonusText="+35% efeito"
                              qty={qty}
                              pct={pct}
                              tone="venda"
                              borderClass={rStyle.border}
                              detail={conMeta.shortDescription}
                              effect={conMeta.mechanicalEffect}
                              action={
                                <span className="inline-flex gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onSellConsumable(con.id, 1, unitSell)}
                                    className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-[18px] cursor-pointer"
                                  >
                                    {unitSell} créditos
                                  </button>
                                  {qty > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => onSellConsumable(con.id, qty, unitSell)}
                                      className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-[18px] cursor-pointer"
                                    >
                                      Tudo {totalSell.toLocaleString('pt-BR')} créditos
                                    </button>
                                  )}
                                </span>
                              }
                            />
                          );
                        })
                      )}
                    </TradeSectionContainer>

                    {/* 3..8 Armas, Escudos, Extratores, Motores, Utilidades, Trajes e Superfície */}
                    {sellEquipCategories.map((catDef) => {
                      const groups = sellGroupsByCategory(catDef.cat, catDef.filter);
                      const totalCount = groups.reduce((acc, g) => acc + g.uids.length, 0);
                      return (
                        <TradeSectionContainer
                          key={catDef.key}
                          title={catDef.label}
                          icon={catDef.icon}
                          count={totalCount}
                          isOpen={Boolean(openTradeSections[catDef.key])}
                          onToggle={() => toggleTradeSection(catDef.key)}
                        >
                          {groups.length === 0 ? (
                            <div className="text-slate-500 italic text-sm">{catDef.emptyText}</div>
                          ) : (
                            groups.map((grp) => {
                              const meta = getCanonicalItemMeta(grp.category, grp.itemId, bonuses.activeTechCategory);
                              const rStyle = RARITY_STYLES[meta.rarity];
                              const tablePrice = getEquipTablePrice(grp.category, grp.itemId);
                              const styleDiscount = isFactionMatch(meta.factionStyle) ? 0.85 : 1.0;
                              const buyRef = Math.max(50, Math.round(tablePrice * styleDiscount * marketBuyMult));
                              const rawSell = Math.max(
                                25,
                                Math.round(tablePrice * 0.68 * (1 + bonuses.tradePriceBonus + fedSellBonus) * conflictInf * factionCrisisFx.exportMult)
                              );
                              const unitSell = Math.max(1, Math.min(buyRef > 1 ? buyRef - 1 : 1, rawSell));
                              const pct = tableDeltaPct(unitSell, tablePrice);
                              const count = grp.uids.length;
                              const totalSell = unitSell * count;
                              return (
                                <MarketRow
                                  key={`${grp.category}:${grp.itemId}`}
                                  icon={<EquipmentSprite category={grp.category} itemId={grp.itemId} size={34} />}
                                  name={meta.name}
                                  nameClass={rStyle.text}
                                  rarity={meta.rarity}
                                  techCategory={meta.factionStyle}
                                  activeTechCategory={bonuses.activeTechCategory}
                                  qty={count}
                                  pct={pct}
                                  tone="venda"
                                  borderClass={rStyle.border}
                                  detail={meta.shortDescription}
                                  effect={meta.mechanicalEffect}
                                  action={
                                    <span className="inline-flex gap-1">
                                      <button
                                        type="button"
                                        onClick={() => onSellDepotGear([grp.uids[0]], unitSell)}
                                        className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-[18px] cursor-pointer"
                                      >
                                        {unitSell.toLocaleString('pt-BR')} créditos
                                      </button>
                                      {count > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => onSellDepotGear(grp.uids, unitSell)}
                                          className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-[18px] cursor-pointer"
                                        >
                                          Tudo {totalSell.toLocaleString('pt-BR')} créditos
                                        </button>
                                      )}
                                    </span>
                                  }
                                />
                              );
                            })
                          )}
                        </TradeSectionContainer>
                      );
                    })}

                    {/* Naves Sobressalentes */}
                    <TradeSectionContainer
                      title="Naves Sobressalentes"
                      icon={<Rocket className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                      count={spareShips.length}
                      isOpen={Boolean(openTradeSections['sell_ships'])}
                      onToggle={() => toggleTradeSection('sell_ships')}
                    >
                      {spareShips.length === 0 ? (
                        <div className="text-slate-500 italic text-sm">
                          Você possui apenas 1 nave (sua nave ativa não pode ser vendida).
                        </div>
                      ) : (
                        spareShips.map((s) => {
                          const hd = HULLS_BY_ID[s.hullId] ?? HULLS[0];
                          if (!hd) return null;
                          const hullMeta = getCanonicalItemMeta('hull', hd.id, bonuses.activeTechCategory);
                          const rStyle = RARITY_STYLES[hullMeta.rarity];
                          const hullBuyRef = Math.round(hd.price * marketBuyMult);
                          const rawSell = Math.round(
                            hd.price * 0.72 * (1 + bonuses.tradePriceBonus + fedSellBonus) * conflictInf * factionCrisisFx.exportMult
                          );
                          const sellVal = Math.max(
                            100,
                            Math.min(hullBuyRef > 100 ? hullBuyRef - 1 : hullBuyRef, rawSell)
                          );
                          const pct = tableDeltaPct(sellVal, hd.price);
                          return (
                            <div
                              key={s.uid}
                              className={`flex items-start justify-between bg-slate-900/70 border ${rStyle.border} rounded-xl p-2.5 gap-2.5`}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <HullSprite hullId={s.hullId} size={36} />
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className={`font-semibold text-sm ${rStyle.text}`}>
                                      {s.customName} ({hullMeta.name})
                                    </span>
                                    <RarityBadge rarity={hullMeta.rarity} />
                                    <TechCategoryBadge
                                      category={hullMeta.factionStyle}
                                      activeCategory={bonuses.activeTechCategory}
                                      compact
                                    />
                                    <PriceMark pct={pct} tone="venda" />
                                  </div>
                                  <div className="text-sm text-slate-300 leading-snug">{hullMeta.shortDescription}</div>
                                  {hullMeta.mechanicalEffect && (
                                    <div className="text-xs text-cyan-300 font-medium leading-snug">
                                      [{hullMeta.mechanicalEffect}]
                                    </div>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onSellShip(s.uid, sellVal)}
                                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[18px] shrink-0 cursor-pointer"
                              >
                                Vender ({sellVal.toLocaleString('pt-BR')} créditos)
                              </button>
                            </div>
                          );
                        })
                      )}
                    </TradeSectionContainer>
                  </div>
                );
              })()
            ) : (() => {
                const allResourceRows: Array<{ id: string; band: 'local' | 'sistema' }> = [];
                const seenRes = new Set<string>();
                for (const deposit of planet.deposits) {
                  if (deposit.remaining <= 0 || seenRes.has(deposit.resourceId)) continue;
                  seenRes.add(deposit.resourceId);
                  allResourceRows.push({ id: deposit.resourceId, band: 'local' });
                }
                for (const other of system.planets) {
                  if (other.id === planet.id) continue;
                  for (const deposit of other.deposits) {
                    if (deposit.remaining <= 0 || seenRes.has(deposit.resourceId)) continue;
                    seenRes.add(deposit.resourceId);
                    allResourceRows.push({ id: deposit.resourceId, band: 'sistema' });
                  }
                }
                const resourceRows = pickPlanetCatalogItems(
                  allResourceRows,
                  'resource',
                  (row) => (row.band === 'local' ? 1 : 0)
                );
                const accessibleConsumables = pickPlanetCatalogItems(
                  CONSUMABLES.filter((con) => isOriginAccessible(con)),
                  'consumable',
                  (con) => {
                    if (con.id === 'mantimentos') return 3;
                    if (con.factionExclusiveId === ctrlFac?.id) return 2;
                    if (
                      con.id === 'combustivel_salto' ||
                      con.id === 'kit_reparo' ||
                      con.id === 'sonda_orbital' ||
                      con.id === 'oxigenio' ||
                      con.id === 'antidoto' ||
                      con.id === 'escudo_descartavel'
                    ) {
                      return 1;
                    }
                    return 0;
                  }
                );
                const buyEquipGroups = [
                  {
                    key: 'buy_weapon',
                    label: 'Armas',
                    cat: 'weapon' as const,
                    items: marketWeapons,
                    icon: <Crosshair className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
                  },
                  {
                    key: 'buy_shield',
                    label: 'Escudos',
                    cat: 'shield' as const,
                    items: marketShields,
                    icon: <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
                  },
                  {
                    key: 'buy_extractor_ship',
                    label: 'Extratores de Nave',
                    cat: 'extractor' as const,
                    items: marketShipExtractors,
                    icon: <Pickaxe className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
                  },
                  {
                    key: 'buy_extractor_manual',
                    label: 'Extratores Manuais (Tripulação)',
                    cat: 'extractor' as const,
                    items: marketManualExtractors,
                    icon: <Pickaxe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
                  },
                  {
                    key: 'buy_jumpDrive',
                    label: 'Motores',
                    cat: 'jumpDrive' as const,
                    items: marketDrives,
                    icon: <Navigation className="w-3.5 h-3.5 text-indigo-400 shrink-0" />,
                  },
                  {
                    key: 'buy_utility',
                    label: 'Utilidades',
                    cat: 'utility' as const,
                    items: marketUtilities,
                    icon: <Wrench className="w-3.5 h-3.5 text-cyan-400 shrink-0" />,
                  },
                  {
                    key: 'buy_suit',
                    label: 'Equipamentos da Tripulação (Trajes, Veículos & Tanques)',
                    cat: 'suit' as const,
                    items: marketSuit,
                    icon: <Footprints className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
                  },
                ];

                return (
                  <div className="space-y-2.5">
                    <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-slate-300">
                          Cada porcentagem compara o preço com o valor de tabela.
                        </span>
                        {isFedActive ? (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-semibold">
                            Federação Galáctica (-15% compra · 0% conflito)
                          </span>
                        ) : isFixedColonia ? (
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/15 border border-purple-400/40 text-purple-200 text-xs font-semibold">
                            Colônia Vassala (Preços fixos 1.00×)
                          </span>
                        ) : effectiveConflictLevel > 0 ? (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-semibold">
                            Inflação Conflito Nv {effectiveConflictLevel}: {conflictInf.toFixed(2)}×
                          </span>
                        ) : null}
                        {factionCrisisFx.highCrisis && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-400/40 text-rose-300 text-xs font-semibold">
                            Crise {factionCrisisIdx.toFixed(1)}: -30% produção local
                          </span>
                        )}
                      </div>
                      <span className="font-mono-tabular text-xs text-slate-300">
                        Compartimento livre: <strong className={HUD_METRIC_COLORS.cargo.text}>{cargoFree} unidades</strong>
                      </span>
                    </div>

                    {/* 1. Recursos */}
                    <TradeSectionContainer
                      title="Recursos"
                      icon={<ShoppingCart className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                      count={resourceRows.length}
                      isOpen={Boolean(openTradeSections['buy_recursos'])}
                      onToggle={() => toggleTradeSection('buy_recursos')}
                    >
                      {resourceRows.length === 0 ? (
                        <div className="text-slate-500 italic text-sm">Este mundo não oferece recursos.</div>
                      ) : (
                        resourceRows.map((row) => {
                          const res = RESOURCES_BY_ID[row.id];
                          if (!res) return null;
                          const resMeta = getCanonicalItemMeta('resource', res.id, bonuses.activeTechCategory);
                          const rStyle = RARITY_STYLES[resMeta.rarity];
                          const maxStock = Math.max(
                            1,
                            Math.floor(planetResourceMaxStock(res.rarity, row.band) * factionCrisisFx.productionMult)
                          );
                          const alreadyPurchased = campaign.planetPurchases?.[planet.id]?.[res.id] ?? 0;
                          const remainingStock = Math.max(0, maxStock - alreadyPurchased);
                          const ownedInCargo = campaign.cargo.find((c) => c.resourceId === res.id)?.qty ?? 0;
                          const resBuyMult =
                            res.factionStyle === bonuses.activeTechCategory ? TECH_SYNERGY_BONUS.resourceBuyMult : 1;
                          const unitBuy = unitBuyPrice(
                            res.basePrice,
                            row.band,
                            priceMult * resBuyMult * fedBuyMult,
                            effectiveConflictLevel
                          );
                          const pct = tableDeltaPct(unitBuy, res.basePrice);
                          return (
                            <MarketRow
                              key={row.id}
                              icon={<ResourceSprite resourceId={resMeta.id} size={34} />}
                              name={resMeta.name}
                              nameClass={rStyle.text}
                              rarity={resMeta.rarity}
                              techCategory={resMeta.factionStyle}
                              activeTechCategory={bonuses.activeTechCategory}
                              techBonusText="-10% compra"
                              qty={ownedInCargo}
                              pct={pct}
                              tone="compra"
                              borderClass={rStyle.border}
                              needed={neededResources.has(res.id)}
                              footerRight={
                                <span
                                  className={`font-mono-tabular ${
                                    remainingStock > 0 ? 'text-slate-400' : 'text-rose-400'
                                  }`}
                                >
                                  Estoque disponível ({remainingStock})
                                </span>
                              }
                              detail={resMeta.shortDescription}
                              effect={resMeta.mechanicalEffect}
                              action={
                                <button
                                  type="button"
                                  disabled={remainingStock <= 0 || campaign.credits < unitBuy || cargoFree <= 0}
                                  onClick={() => onBuyResource(res.id, 1, unitBuy)}
                                  className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                                >
                                  {remainingStock <= 0 ? 'Esgotado' : `${unitBuy} créditos`}
                                </button>
                              }
                            />
                          );
                        })
                      )}
                    </TradeSectionContainer>

                    {/* 2. Consumíveis */}
                    <TradeSectionContainer
                      title="Consumíveis"
                      icon={<Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      count={accessibleConsumables.length}
                      isOpen={Boolean(openTradeSections['buy_suprimentos'])}
                      onToggle={() => toggleTradeSection('buy_suprimentos')}
                    >
                      {accessibleConsumables.map((con) => {
                        const conMeta = getCanonicalItemMeta('consumable', con.id, bonuses.activeTechCategory);
                        const rStyle = RARITY_STYLES[conMeta.rarity];
                        const table = con.id === 'mantimentos' ? 1 : con.price;
                        const p = Math.max(1, Math.round(table * marketBuyMult));
                        const owned = campaign.consumables[con.id] ?? 0;
                        const pct = tableDeltaPct(p, table);
                        const stockKey = consumableStockKey(con.id);
                        const purchased = campaign.planetPurchases?.[planet.id]?.[stockKey] ?? 0;
                        const remainingStock = planetConsumableRemainingStock(
                          conMeta.rarity,
                          planetTech,
                          purchased
                        );
                        return (
                          <MarketRow
                            key={con.id}
                            icon={<EquipmentSprite category="consumable" itemId={conMeta.id} size={32} />}
                            name={conMeta.name}
                            nameClass={rStyle.text}
                            rarity={conMeta.rarity}
                            techCategory={conMeta.factionStyle}
                            activeTechCategory={bonuses.activeTechCategory}
                            techBonusText="+35% efeito"
                            qty={owned}
                            pct={pct}
                            tone="compra"
                            borderClass={rStyle.border}
                            footerRight={
                              <span
                                className={`font-mono-tabular ${
                                  remainingStock > 0 ? 'text-slate-400' : 'text-rose-400'
                                }`}
                              >
                                Estoque disponível ({remainingStock})
                              </span>
                            }
                            detail={conMeta.shortDescription}
                            effect={conMeta.mechanicalEffect}
                            action={
                              <button
                                type="button"
                                disabled={remainingStock <= 0 || campaign.credits < p}
                                onClick={() => onBuyConsumable(con.id, p)}
                                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                              >
                                {remainingStock <= 0 ? 'Esgotado' : `${p} créditos`}
                              </button>
                            }
                          />
                        );
                      })}
                    </TradeSectionContainer>

                    {/* 3..8 Armas, Escudos, Extratores, Motores, Utilidades, Trajes e Superfície */}
                    {buyEquipGroups.map((grp) => (
                      <TradeSectionContainer
                        key={grp.key}
                        title={grp.label}
                        icon={grp.icon}
                        count={grp.items.length}
                        isOpen={Boolean(openTradeSections[grp.key])}
                        onToggle={() => toggleTradeSection(grp.key)}
                      >
                        {grp.items.length === 0 ? (
                          <div className="text-slate-500 italic text-sm">
                            Nenhum item desta categoria disponível neste planeta.
                          </div>
                        ) : (
                          grp.items.map((item) => {
                            const meta = getCanonicalItemMeta(grp.cat, item.id, bonuses.activeTechCategory);
                            const rStyle = RARITY_STYLES[meta.rarity];
                            const styleDiscount = isFactionMatch((item as { factionStyle?: string }).factionStyle)
                              ? 0.85
                              : 1.0;
                            const finalP = Math.max(50, Math.round(item.price * styleDiscount * marketBuyMult));

                            const depotOwned = activeShip.depot.filter(
                              (d) => d.category === grp.cat && d.itemId === item.id
                            ).length;
                            const installedOwned =
                              grp.cat === 'weapon'
                                ? activeShip.weaponId === item.id
                                  ? 1
                                  : 0
                                : grp.cat === 'jumpDrive'
                                ? activeShip.jumpDriveId === item.id
                                  ? 1
                                  : 0
                                : grp.cat === 'shield'
                                ? activeShip.shieldIds.filter((id) => id === item.id).length
                                : grp.cat === 'extractor'
                                ? isManualExtractor(item.id)
                                  ? (campaign.crewEquipment ?? []).filter(
                                      (eq) => eq.category === 'extractor' && eq.itemId === item.id
                                    ).length
                                  : activeShip.extractorIds.filter((id) => id === item.id).length
                                : grp.cat === 'utility'
                                ? activeShip.utilityIds.filter((id) => id === item.id).length
                                : (campaign.crewEquipment ?? []).filter(
                                    (eq) => eq.category === 'suit' && eq.itemId === item.id
                                  ).length;
                            const ownedEquipCount = installedOwned + depotOwned;
                            const crewMaintCost = isCrewEquipableItem(grp.cat, item.id)
                              ? getCrewItemMaintenancePerCycle(grp.cat, item.id)
                              : 0;

                            let deltaHint: string | null = null;
                            if (grp.cat === 'weapon' && equippedWeapon) {
                              const w = WEAPONS_BY_ID[item.id];
                              if (w) {
                                const diff = w.dps - equippedWeapon.dps;
                                deltaHint = diff === 0 ? 'Igual à arma atual' : `${diff > 0 ? '+' : ''}${diff} DPS vs atual`;
                              }
                            } else if (grp.cat === 'shield' && primaryShield) {
                              const s = SHIELDS_BY_ID[item.id];
                              if (s) {
                                const diff = s.capacity - primaryShield.capacity;
                                deltaHint =
                                  diff === 0 ? 'Mesma cap. do escudo 1' : `${diff > 0 ? '+' : ''}${diff} Escudo vs atual`;
                              }
                            } else if (grp.cat === 'jumpDrive' && equippedJumpDrive) {
                              const j = JUMP_DRIVES_BY_ID[item.id];
                              if (j) {
                                const jEff =
                                  j.factionStyle === bonuses.activeTechCategory
                                    ? Math.round(j.jumpRangeLy * (1 + TECH_SYNERGY_BONUS.jumpRangePct))
                                    : j.jumpRangeLy;
                                const curEff =
                                  equippedJumpDrive.factionStyle === bonuses.activeTechCategory
                                    ? Math.round(equippedJumpDrive.jumpRangeLy * (1 + TECH_SYNERGY_BONUS.jumpRangePct))
                                    : equippedJumpDrive.jumpRangeLy;
                                const diff = jEff - curEff;
                                deltaHint =
                                  diff === 0
                                    ? `Igual ao alcance atual (${formatJumpRange(j.jumpRangeLy, jEff - j.jumpRangeLy)})`
                                    : `${diff > 0 ? '+' : ''}${diff} a.l. vs atual`;
                              }
                            }

                            const equipBonusText =
                              grp.cat === 'weapon'
                                ? '+18% DPS'
                                : grp.cat === 'shield'
                                ? '+18% Esc.'
                                : grp.cat === 'extractor'
                                ? '+25% Ext.'
                                : grp.cat === 'jumpDrive'
                                ? '+15% Alc.'
                                : grp.cat === 'utility'
                                ? '+20%'
                                : '+25%';

                            const equipStockKey = equipmentStockKey(grp.cat, item.id);
                            const equipPurchased = campaign.planetPurchases?.[planet.id]?.[equipStockKey] ?? 0;
                            const remainingEquipStock = planetEquipmentRemainingStock(
                              meta.rarity,
                              planetTech,
                              isFactionMatch((item as { factionStyle?: string }).factionStyle),
                              equipPurchased
                            );

                            return (
                              <MarketRow
                                key={item.id}
                                icon={<EquipmentSprite category={grp.cat} itemId={item.id} size={34} />}
                                name={meta.name}
                                nameClass={rStyle.text}
                                rarity={meta.rarity}
                                techCategory={meta.factionStyle}
                                activeTechCategory={bonuses.activeTechCategory}
                                techBonusText={equipBonusText}
                                qty={ownedEquipCount}
                                pct={tableDeltaPct(finalP, item.price)}
                                tone="compra"
                                borderClass={rStyle.border}
                                footerRight={
                                  <span
                                    className={`font-mono-tabular ${
                                      remainingEquipStock > 0 ? 'text-slate-400' : 'text-rose-400'
                                    }`}
                                  >
                                    Estoque disponível ({remainingEquipStock})
                                  </span>
                                }
                                detail={meta.shortDescription}
                                effect={meta.mechanicalEffect}
                                extraLine={
                                  crewMaintCost > 0 || deltaHint ? (
                                    <>
                                      {crewMaintCost > 0 && (
                                        <span className="font-mono-tabular text-amber-300">Manut.: {crewMaintCost} cr/ciclo</span>
                                      )}
                                      {crewMaintCost > 0 && deltaHint ? ' · ' : ''}
                                      {deltaHint ?? ''}
                                    </>
                                  ) : undefined
                                }
                                action={
                                  <button
                                    type="button"
                                    disabled={remainingEquipStock <= 0 || campaign.credits < finalP}
                                    onClick={() => onBuyEquipment(grp.cat, item.id, finalP)}
                                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                                  >
                                    {remainingEquipStock <= 0 ? 'Esgotado' : `${finalP.toLocaleString('pt-BR')} créditos`}
                                  </button>
                                }
                              />
                            );
                          })
                        )}
                      </TradeSectionContainer>
                    ))}
                  </div>
                );
              })()}
          </div>
        ) : effectiveTab === 'estaleiro' && actualLevel >= 3 ? (
          <div className="space-y-3" data-tutorial-id="planet-shipyard-view">
            {!inOrbit ? (
              <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/40 text-amber-200 text-sm">
                Entre em órbita de {planet.name} para acessar o estaleiro, construir projetos ou comprar e vender naves.
              </div>
            ) : (
              (() => {
                const accessibleBps = BLUEPRINTS.filter(
                  (bp) =>
                    isShipyardBlueprintAccessible(bp) &&
                    (campaign.blueprintsOwned.includes(bp.id) || planetTech >= bp.minPlanetLevel)
                );
                const ownedBps = accessibleBps.filter((bp) => campaign.blueprintsOwned.includes(bp.id));
                const forSaleBps = pickPlanetCatalogItems(
                  accessibleBps.filter((bp) => !campaign.blueprintsOwned.includes(bp.id)),
                  'blueprint',
                  (bp) => (bp.factionExclusiveId === ctrlFac?.id ? 2 : isFactionMatch(bp.factionStyle) ? 1 : 0)
                );
                const shipyardBlueprints = [...ownedBps, ...forSaleBps].sort((a, b) => {
                  const aOwned = campaign.blueprintsOwned.includes(a.id) ? 1 : 0;
                  const bOwned = campaign.blueprintsOwned.includes(b.id) ? 1 : 0;
                  if (bOwned !== aOwned) return bOwned - aOwned;
                  const aLocal = a.factionExclusiveId === ctrlFac?.id ? 1 : 0;
                  const bLocal = b.factionExclusiveId === ctrlFac?.id ? 1 : 0;
                  return bLocal - aLocal;
                });

                const shipyardHulls = pickPlanetCatalogItems(
                  HULLS.filter(
                    (h) =>
                      isShipyardHullAccessible(h) &&
                      (h.factionExclusiveId === ctrlFac?.id || rarityRank(h.rarity) <= rarityMaxRank + 1)
                  ),
                  'hull',
                  (h) => (h.factionExclusiveId === ctrlFac?.id ? 2 : isFactionMatch(h.factionStyle) ? 1 : 0)
                ).sort((a, b) => {
                  const aLocal = a.factionExclusiveId === ctrlFac?.id ? 1 : 0;
                  const bLocal = b.factionExclusiveId === ctrlFac?.id ? 1 : 0;
                  return bLocal - aLocal;
                });

                const spareShips = campaign.ships.filter((s) => s.uid !== campaign.activeShipUid);

                return (
                  <div className="space-y-3">
                    <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-2.5">
                      <div className="font-semibold text-2xl text-white flex items-center gap-2">
                        <Wrench className="w-5 h-5 text-amber-400" />
                        Estaleiro & Produção
                      </div>
                      <p className="text-sm text-slate-400 mt-1">
                        Compre projetos para fabricar usando seus minérios coletados com custo reduzido, compre cascos completos ou venda naves sobressalentes.
                      </p>
                    </div>

                    {/* Projetos */}
                    <TradeSectionContainer
                      title="Plantas & Produção"
                      icon={<Wrench className="w-4 h-4 text-amber-400 shrink-0" />}
                      count={shipyardBlueprints.length}
                      isOpen={Boolean(openTradeSections['shipyard_blueprints'])}
                      onToggle={() => toggleTradeSection('shipyard_blueprints')}
                    >
                      {shipyardBlueprints.length === 0 ? (
                        <div className="text-slate-500 italic text-sm">
                          Nenhuma planta ou projeto disponível neste estaleiro.
                        </div>
                      ) : (
                        shipyardBlueprints.map((bp) => {
                          const owned = campaign.blueprintsOwned.includes(bp.id);
                          const bpPurchased = campaign.planetPurchases?.[planet.id]?.[blueprintStockKey(bp.id)] ?? 0;
                          const bpStock = owned ? 0 : planetBlueprintRemainingStock(bpPurchased);
                          const buyPrice = Math.round(bp.price * marketBuyMult);
                          const hasAllResources = bp.requiredResources.every(
                            (req) => (campaign.cargo.find((c) => c.resourceId === req.resourceId)?.qty ?? 0) >= req.qty
                          );
                          const bpMeta = getCanonicalItemMeta('blueprint', bp.id, bonuses.activeTechCategory);
                          const rStyle = RARITY_STYLES[bpMeta.rarity];
                          return (
                            <div
                              key={bp.id}
                              className={`bg-slate-900/70 border ${rStyle.border} rounded-xl p-2.5 space-y-2`}
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <EquipmentSprite
                                    category={owned ? bp.targetCategory : 'blueprint'}
                                    itemId={owned ? bp.targetId : bp.id}
                                    size={36}
                                  />
                                  <div className="space-y-0.5 min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className={`font-semibold text-sm ${rStyle.text}`}>{bpMeta.name}</span>
                                      <RarityBadge rarity={bpMeta.rarity} />
                                      <TechCategoryBadge
                                        category={bpMeta.factionStyle}
                                        activeCategory={bonuses.activeTechCategory}
                                        compact
                                      />
                                    </div>
                                    <div className="text-sm text-slate-300 leading-snug">{bpMeta.shortDescription}</div>
                                    {bpMeta.mechanicalEffect && (
                                      <div className="text-xs text-cyan-300 font-medium leading-snug">
                                        [{bpMeta.mechanicalEffect}]
                                      </div>
                                    )}
                                    {!owned && (
                                      <div className={`text-xs font-mono-tabular ${bpStock > 0 ? 'text-slate-400' : 'text-rose-400'}`}>
                                        Estoque disponível ({bpStock})
                                      </div>
                                    )}
                                  </div>
                                </div>
                                {!owned ? (
                                  <button
                                    type="button"
                                    disabled={bpStock <= 0 || campaign.credits < buyPrice}
                                    onClick={() => onBuyBlueprint(bp.id, buyPrice)}
                                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                                  >
                                    {bpStock <= 0 ? 'Esgotado' : `Projeto ${buyPrice.toLocaleString('pt-BR')} cr`}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!hasAllResources || campaign.credits < bp.craftCredits}
                                    onClick={() => onCraftBlueprint(bp.id)}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                                  >
                                    Construir ({bp.craftCredits.toLocaleString('pt-BR')} cr)
                                  </button>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800/70">
                                {bp.requiredResources.map((r) => {
                                  const have = campaign.cargo.find((c) => c.resourceId === r.resourceId)?.qty ?? 0;
                                  const ok = have >= r.qty;
                                  return (
                                    <div
                                      key={r.resourceId}
                                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-xs ${
                                        ok
                                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 font-semibold'
                                          : 'bg-slate-900 border-slate-800 text-slate-400'
                                      }`}
                                    >
                                      <ResourceSprite resourceId={r.resourceId} size={16} />
                                      <span>
                                        {RESOURCES_BY_ID[r.resourceId]?.name}: {have}/{r.qty}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </TradeSectionContainer>

                    {/* Comprar Casco Completo */}
                    <TradeSectionContainer
                      title="Comprar Casco Completo"
                      icon={<Rocket className="w-4 h-4 text-cyan-400 shrink-0" />}
                      count={shipyardHulls.length}
                      isOpen={Boolean(openTradeSections['shipyard_hulls'])}
                      onToggle={() => toggleTradeSection('shipyard_hulls')}
                    >
                      {shipyardHulls.length === 0 ? (
                        <div className="text-slate-500 italic text-sm">
                          Nenhuma nave completa à venda neste estaleiro.
                        </div>
                      ) : (
                        shipyardHulls.map((h) => {
                          const hullMeta = getCanonicalItemMeta('hull', h.id, bonuses.activeTechCategory);
                          const hullPrice = Math.round(h.price * marketBuyMult);
                          const rStyle = RARITY_STYLES[hullMeta.rarity];
                          const hullFac = h.factionExclusiveId ? FACTIONS_BY_ID[h.factionExclusiveId] : undefined;
                          const switchesFaction = Boolean(hullFac && hullFac.id !== campaign.chosenFactionId);
                          const hStockKey = hullStockKey(h.id);
                          const hPurchased = campaign.planetPurchases?.[planet.id]?.[hStockKey] ?? 0;
                          const remainingHullStock = planetHullRemainingStock(h.rarity, hPurchased);
                          return (
                            <div
                              key={h.id}
                              className={`bg-slate-900/70 border ${rStyle.border} rounded-xl p-2.5 flex items-start justify-between gap-2.5`}
                              style={hullFac ? { borderColor: `${hullFac.color}88` } : undefined}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <HullSprite hullId={h.id} size={40} colorOverride={h.color} />
                                <div className="space-y-0.5 min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className={`font-semibold text-sm ${rStyle.text}`}>{hullMeta.name}</span>
                                    <RarityBadge rarity={hullMeta.rarity} />
                                    <TechCategoryBadge
                                      category={hullMeta.factionStyle}
                                      activeCategory={bonuses.activeTechCategory}
                                      bonusText="+10% Casco"
                                      compact
                                    />
                                    <span className="font-mono-tabular text-xs text-cyan-200">(1)</span>
                                    <PriceMark pct={tableDeltaPct(hullPrice, h.price)} tone="compra" />
                                    {hullFac && (
                                      <span
                                        className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded border text-xs font-semibold"
                                        style={{
                                          color: hullFac.color,
                                          borderColor: `${hullFac.color}66`,
                                          backgroundColor: `${hullFac.color}1a`,
                                        }}
                                      >
                                        <FactionFlag factionId={hullFac.id} size={18} showEmblemBadge={false} />
                                        {hullFac.name}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-sm text-slate-300 leading-snug">{hullMeta.shortDescription}</div>
                                  {hullMeta.mechanicalEffect && (
                                    <div className="text-xs text-cyan-300 font-medium leading-snug">
                                      [{hullMeta.mechanicalEffect}]
                                    </div>
                                  )}
                                  <div className={`text-xs font-mono-tabular ${remainingHullStock > 0 ? 'text-slate-400' : 'text-rose-400'}`}>
                                    Estoque disponível ({remainingHullStock})
                                  </div>
                                  {switchesFaction && hullFac && (
                                    <div className="text-xs font-semibold" style={{ color: hullFac.color }}>
                                      Comprar & pilotar esta nave muda sua facção ativa para {hullFac.name}.
                                    </div>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={remainingHullStock <= 0 || campaign.credits < hullPrice}
                                onClick={() => onBuyHull(h.id, hullPrice)}
                                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                              >
                                {remainingHullStock <= 0 ? 'Esgotado' : `${hullPrice.toLocaleString('pt-BR')} créditos`}
                              </button>
                            </div>
                          );
                        })
                      )}
                    </TradeSectionContainer>

                    {/* Vender Naves Sobressalentes */}
                    <TradeSectionContainer
                      title="Vender Naves Sobressalentes"
                      icon={<Coins className="w-4 h-4 text-rose-400 shrink-0" />}
                      count={spareShips.length}
                      isOpen={Boolean(openTradeSections['shipyard_sell_ships'])}
                      onToggle={() => toggleTradeSection('shipyard_sell_ships')}
                    >
                      {spareShips.length === 0 ? (
                        <div className="text-slate-500 italic text-sm">
                          Você possui apenas 1 nave (sua nave ativa não pode ser vendida).
                        </div>
                      ) : (
                        spareShips.map((s) => {
                          const hd = HULLS_BY_ID[s.hullId] ?? HULLS[0];
                          if (!hd) return null;
                          const hullMeta = getCanonicalItemMeta('hull', hd.id, bonuses.activeTechCategory);
                          const rStyle = RARITY_STYLES[hullMeta.rarity];
                          const hullBuyRef = Math.round(hd.price * marketBuyMult);
                          const rawSell = Math.round(
                            hd.price * 0.72 * (1 + bonuses.tradePriceBonus + fedSellBonus) * conflictInf * factionCrisisFx.exportMult
                          );
                          const sellVal = Math.max(
                            100,
                            Math.min(hullBuyRef > 100 ? hullBuyRef - 1 : hullBuyRef, rawSell)
                          );
                          const pct = tableDeltaPct(sellVal, hd.price);
                          return (
                            <div
                              key={s.uid}
                              className={`flex items-start justify-between bg-slate-900/70 border ${rStyle.border} rounded-xl p-2.5 gap-2.5`}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <HullSprite hullId={s.hullId} size={36} />
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className={`font-semibold text-sm ${rStyle.text}`}>
                                      {s.customName} ({hullMeta.name})
                                    </span>
                                    <RarityBadge rarity={hullMeta.rarity} />
                                    <TechCategoryBadge
                                      category={hullMeta.factionStyle}
                                      activeCategory={bonuses.activeTechCategory}
                                      compact
                                    />
                                    <PriceMark pct={pct} tone="venda" />
                                  </div>
                                  <div className="text-sm text-slate-300 leading-snug">{hullMeta.shortDescription}</div>
                                  {hullMeta.mechanicalEffect && (
                                    <div className="text-xs text-cyan-300 font-medium leading-snug">
                                      [{hullMeta.mechanicalEffect}]
                                    </div>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onSellShip(s.uid, sellVal)}
                                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[18px] shrink-0 cursor-pointer"
                              >
                                Vender ({sellVal.toLocaleString('pt-BR')} créditos)
                              </button>
                            </div>
                          );
                        })
                      )}
                    </TradeSectionContainer>
                  </div>
                );
              })()
            )}
          </div>
        ) : effectiveTab === 'conversar' && actualLevel === 2 ? (
          <div className="space-y-3">
            <div className="bg-indigo-950/30 border border-indigo-500/45 rounded-xl p-3 space-y-1.5">
              <div className="font-semibold text-indigo-200 flex items-center gap-1.5 text-2xl">
                <Sparkles className="w-5 h-5 text-indigo-300" />
                Civilização Primitiva (Nível 2)
              </div>
              <p className="text-sm text-slate-300">
                Você pode revelar formalmente sua existência para elevar esta civilização para <strong>Nível 3 de baixa tecnologia</strong>, ou iniciar um primeiro contato diplomático em órbita.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!inOrbit}
                onClick={() => onRevealExistence(planet)}
                className="p-3 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/50 disabled:opacity-45 text-left cursor-pointer"
              >
                <div className="font-semibold text-[18px] text-indigo-200 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-300" />
                  Revelar existência
                </div>
                <div className="text-sm text-slate-300 mt-1">
                  A civilização sobe ao nível 3, ainda de tecnologia baixa.
                </div>
              </button>

              <button
                type="button"
                disabled={!inOrbit}
                onClick={() => {
                  onTriggerLanding?.(planet.id);
                  onContactCiv(planet);
                }}
                className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 disabled:opacity-45 text-left cursor-pointer"
              >
                <div className="font-semibold text-[18px] text-slate-200 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-cyan-400" />
                  Contato Diplomático
                </div>
                <div className="text-sm text-slate-400 mt-1">
                  Diálogo de primeiro contato ou troca cultural em órbita
                </div>
              </button>
            </div>
          </div>
        ) : (
          /* Conversar (Nível 3–5): Contatos, Missões & Contratar Tripulação */
          <div className="space-y-3">
            {!inOrbit ? (
              <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/40 text-amber-200 text-sm">
                Entre em órbita de {planet.name} para conversar, aceitar missões e contratar tripulação.
              </div>
            ) : (
              <>
                <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-2xl text-white flex items-center gap-1.5 flex-wrap">
                        <MessageSquare className="w-5 h-5 text-indigo-400" />
                        <span>Contato & Diplomacia · {ctrlFac?.name ?? 'Posto Independente'}</span>
                        {(campaign.activeWars[localFactionIdForMissions] ?? []).length > 0 && (
                          <span className="px-1.5 py-0.5 rounded border border-rose-500/50 bg-rose-500/15 text-rose-300 text-xs font-semibold">
                            Em Guerra · Contratos Militares
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-400 mt-0.5">
                        Converse com habitantes locais ou abra as categorias abaixo para missões e recrutamento.
                      </p>
                    </div>
                    {onTriggerPlanetaryEvent && (
                      <button
                        type="button"
                        disabled={npcTalkWait > 0}
                        onClick={() => onTriggerPlanetaryEvent('CONVERSANDO_NPC', planet)}
                        className="px-3 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/50 text-teal-200 font-semibold text-[18px] flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <MessageSquare className="w-4 h-4" />
                        {npcTalkWait > 0 ? `Aguarde ${npcTalkWait}s` : 'Conversar com Habitantes Locais'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Missões Disponíveis */}
                <TradeSectionContainer
                  title="Missões Disponíveis"
                  icon={<Flag className="w-4 h-4 text-cyan-400 shrink-0" />}
                  count={localReadyMissions.length + localAvailableMissions.length}
                  isOpen={Boolean(openTradeSections['conv_missoes'])}
                  onToggle={() => toggleTradeSection('conv_missoes')}
                >
                  {localReadyMissions.length === 0 && localAvailableMissions.length === 0 ? (
                    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-3 text-center text-sm text-slate-400 italic">
                      Nenhuma missão disponível neste planeta no momento.
                    </div>
                  ) : (
                    <>
                      {localReadyMissions.map((m) => (
                        <div
                          key={m.id}
                          className="bg-emerald-950/30 border border-emerald-500/50 rounded-xl p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-semibold text-sm text-emerald-200 flex items-center gap-1.5">
                              {MISSION_TYPE_ICON[m.type]}
                              <span className="truncate">{m.title}</span>
                            </div>
                            <div className="text-xs text-slate-300">
                              {m.type === 'missao_principal' || m.type === 'evento_narrativo'
                                ? 'Desfecho e recompensas revelados ao concluir'
                                : `${getMissionColoredSummary(m).map((t) => t.text).join('')} · +${m.rewardCredits} cr`}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onCompleteMission(m)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                          >
                            {m.type === 'cadeia_faccao' && (m.chainStep ?? 1) < (m.chainTotal ?? 3)
                              ? `Avançar Etapa (${m.chainStep ?? 1}/${m.chainTotal ?? 3})`
                              : 'Concluir'}
                          </button>
                        </div>
                      ))}

                      {localAvailableMissions.map((m) => {
                        const fac = FACTIONS_BY_ID[m.issuerFactionId];
                        const isWar = m.type === 'guerra';
                        const warLabel =
                          m.warKind === 'bombardeio'
                            ? 'Guerra · Bombardeio'
                            : m.warKind === 'defensiva'
                            ? 'Guerra · Defensiva'
                            : 'Guerra · Ofensiva';
                        return (
                          <div
                            key={m.id}
                            className={`rounded-xl p-2.5 flex items-start justify-between gap-2.5 border ${
                              isWar
                                ? 'bg-rose-950/25 border-rose-500/45'
                                : 'bg-slate-900/65 border-slate-800'
                            }`}
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {MISSION_TYPE_ICON[m.type]}
                                <span className="font-semibold text-sm text-white">{m.title}</span>
                                {isWar && (
                                  <span className="px-1.5 py-0.5 rounded border border-rose-400/50 bg-rose-500/20 text-rose-200 text-xs font-semibold">
                                    {warLabel}
                                  </span>
                                )}
                                {m.isRivalTerritory && (
                                  <span className="px-1.5 py-0.5 rounded border border-amber-400/60 bg-amber-500/20 text-amber-200 text-xs font-semibold inline-flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3 text-amber-300 shrink-0" />
                                    Território Rival
                                  </span>
                                )}
                                <span className="text-xs font-medium" style={{ color: fac?.color ?? '#94a3b8' }}>
                                  {fac?.name}
                                </span>
                              </div>
                              <p className="text-sm text-slate-300 leading-snug">{m.description}</p>
                              {m.isRivalTerritory && (
                                <div className="rounded-lg border border-amber-500/45 bg-amber-950/40 px-2.5 py-1.5 text-sm text-amber-200 flex items-center gap-1.5">
                                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                                  <span>
                                    Aviso: Missão em território rival — risco elevado de interceptação, patrulhas e perda de reputação.
                                  </span>
                                </div>
                              )}
                              {m.rewardBlueprintId && (
                                <div className="text-xs text-purple-300 font-semibold">
                                  Projeto incluído: {BLUEPRINTS_BY_ID[m.rewardBlueprintId]?.name ?? m.rewardItemName}
                                </div>
                              )}
                              <div className="text-xs text-amber-300 font-mono-tabular">
                                Recompensa: +{m.rewardCredits} cr · +{m.rewardRenown} Reputação
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onAcceptMission(m)}
                              className={`px-3 py-1.5 rounded-lg font-semibold text-[18px] shrink-0 cursor-pointer ${
                                isWar
                                  ? 'bg-rose-500 hover:bg-rose-400 text-slate-950'
                                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                              }`}
                            >
                              Aceitar
                            </button>
                          </div>
                        );
                      })}
                    </>
                  )}
                </TradeSectionContainer>

                {/* Contratar Tripulação */}
                <TradeSectionContainer
                  title={`Contratar Tripulação (Planeta Nível ${actualLevel})`}
                  icon={<Users className="w-4 h-4 text-emerald-400 shrink-0" />}
                  count={crewCandidates.length}
                  isOpen={Boolean(openTradeSections['conv_tripulacao'])}
                  onToggle={() => toggleTradeSection('conv_tripulacao')}
                >
                  <div className="text-sm text-slate-400 leading-relaxed pb-1">
                    Ativos: <strong className="text-white">{campaign.crew.filter((c) => c.status === 'ativo').length}/{hullDef.activeCrewPosts}</strong> ·
                    Reserva: <strong className="text-white">{campaign.crew.filter((c) => c.status === 'reserva').length}/{hullDef.reserveQuarters}</strong> ·
                    Cada membro na reserva dá <strong className="text-emerald-400">+5%</strong> ao especialista ativo da função. Candidatos fixos deste porto (não reiniciam no ciclo).
                  </div>

                  {crewCandidates.length === 0 ? (
                    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-3 text-center text-sm text-slate-400 italic">
                      Todos os candidatos disponíveis neste porto já foram contratados. Os tripulantes não são renovados por ciclo; procure outros tipos em outros planetas.
                    </div>
                  ) : (
                    crewCandidates.map((cand) => {
                      const activeInRole = campaign.crew.some((c) => c.status === 'ativo' && c.role === cand.role);
                      const activeCount = campaign.crew.filter((c) => c.status === 'ativo').length;
                      const reserveCount = campaign.crew.filter((c) => c.status === 'reserva').length;
                      const canTakeActive = !activeInRole && activeCount < hullDef.activeCrewPosts;
                      const canTakeReserve = reserveCount < hullDef.reserveQuarters;
                      const canHire = (canTakeActive || canTakeReserve) && campaign.credits >= cand.hireCost;
                      const candRarity: Rarity =
                        cand.rarity ??
                        (cand.skill >= 80
                          ? 'lendário'
                          : cand.skill >= 60
                          ? 'épico'
                          : cand.skill >= 40
                          ? 'raro'
                          : cand.skill >= 20
                          ? 'incomum'
                          : 'comum');
                      const skillTier =
                        candRarity === 'lendário'
                          ? 5
                          : candRarity === 'épico'
                          ? 4
                          : candRarity === 'raro'
                          ? 3
                          : candRarity === 'incomum'
                          ? 2
                          : 1;
                      const candSpecies = SPECIES_BY_ID[cand.speciesId];
                      const candLifeForm = candSpecies ? LIFE_FORMS_BY_ID[candSpecies.lifeFormId] : undefined;

                      return (
                        <div
                          key={cand.id}
                          className="bg-slate-900/65 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <CrewPortraitSprite speciesId={cand.speciesId} role={cand.role} size={38} />
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-sm text-white">{cand.name}</span>
                                <RarityBadge rarity={candRarity} />
                                <span className="text-xs text-cyan-300 font-medium">{ROLE_LABELS[cand.role].label}</span>
                                <span className={`px-1.5 py-0.5 rounded border text-xs font-mono-tabular ${getLevelStyle(skillTier, 'tech').badge}`}>
                                  Perícia {cand.skill}
                                </span>
                              </div>
                              <div className="text-sm text-slate-300">{ROLE_LABELS[cand.role].desc}</div>
                              <div className="text-xs text-slate-400 font-mono-tabular flex flex-wrap gap-x-2">
                                <span>
                                  Espécie: {candSpecies?.name}
                                  {candLifeForm ? ` (${candLifeForm.name})` : ''}
                                </span>
                                <span>· Consumo: {Number(computeCrewMemberSupplyPerMin(cand, bonuses.supplyCostMult).toFixed(1))} sup./min</span>
                                <span>· {canTakeActive ? 'Posto Ativo' : canTakeReserve ? 'Reserva (+5%)' : 'Sem vaga'}</span>
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canHire}
                            onClick={() =>
                              onHireCrew({
                                ...cand,
                                status: canTakeActive ? 'ativo' : 'reserva',
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer"
                          >
                            {!canTakeActive && !canTakeReserve ? 'Sem vaga' : `Contratar (${cand.hireCost} cr)`}
                          </button>
                        </div>
                      );
                    })
                  )}
                </TradeSectionContainer>
              </>
            )}
          </div>
        )}
          </section>
        </>
      )}
    </div>
  );
};
