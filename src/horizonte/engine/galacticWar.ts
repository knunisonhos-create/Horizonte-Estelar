import type {
  FactionVassalInfo,
  GalacticWarState,
  LogEntry,
  PendingSurrenderEvent,
  PlayerCampaignState,
  StarSystemFull,
  StarSystemSummary,
  VassalStatute,
  WarHistoryEntry,
} from '../types/game';
import { FACTIONS, FACTIONS_BY_ID, isFactionConservative } from '../data/lifeforms';
import { generateSolarSystem, getSystemSummaryById, KNOWN_GALAXY_SYSTEMS } from '../data/universe';
import { applyFactionVaultFee } from './factionVault';

export const GALACTIC_CYCLE_DURATION_SEC = 180;
export const SUPREME_CAPTAIN_MIN_RENOWN = 800;
export const HIGH_COMMISSIONER_MIN_RENOWN = 450;
export const FACTION_BORDER_DISTANCE_LY = 20;

type MilitaryPlanet = {
  id: string;
  systemId: string;
  level: number;
  tech: number;
  factionId: string | null;
};

type BasePlanetMeta = {
  id: string;
  index: number;
  level: number;
};

let militarySnapshot: MilitaryPlanet[] | null = null;
let systemBasePlanetsSnapshot: Map<string, BasePlanetMeta[]> | null = null;

function ensureMilitarySnapshot(): MilitaryPlanet[] {
  if (militarySnapshot) return militarySnapshot;
  const rows: MilitaryPlanet[] = [];
  const baseBySys = new Map<string, BasePlanetMeta[]>();
  for (const sys of KNOWN_GALAXY_SYSTEMS) {
    if (sys.isBlackHole) continue;
    const full = generateSolarSystem(sys);
    const metas: BasePlanetMeta[] = [];
    for (const planet of full.planets) {
      const tech = planet.isColony ? (planet.colonyTechOverride ?? 1) : sys.techLevel;
      const factionId = planet.level >= 3 ? planet.factionId ?? sys.controllingFactionId : null;
      rows.push({
        id: planet.id,
        systemId: sys.id,
        level: planet.level,
        tech,
        factionId,
      });
      metas.push({
        id: planet.id,
        index: planet.index,
        level: planet.level,
      });
    }
    baseBySys.set(sys.id, metas);
  }
  militarySnapshot = rows;
  systemBasePlanetsSnapshot = baseBySys;
  return rows;
}

function getSystemBasePlanets(sys: StarSystemSummary): BasePlanetMeta[] {
  ensureMilitarySnapshot();
  const cached = systemBasePlanetsSnapshot?.get(sys.id);
  if (cached) return cached;
  return generateSolarSystem(sys).planets.map((p) => ({
    id: p.id,
    index: p.index,
    level: p.level,
  }));
}

type GalaxyGraph = {
  nonBhSystems: StarSystemSummary[];
  systemById: Map<string, StarSystemSummary>;
  border20ById: Map<string, string[]>;
  wild28ById: Map<string, Array<{ sys: StarSystemSummary; dist: number }>>;
  nearest24ById: Map<string, Array<{ id: string; dist: number }>>;
};

let galaxyGraphCache: GalaxyGraph | null = null;

function ensureGalaxyGraph(): GalaxyGraph {
  if (galaxyGraphCache) return galaxyGraphCache;
  const nonBhSystems = KNOWN_GALAXY_SYSTEMS.filter((s) => !s.isBlackHole);
  const systemById = new Map<string, StarSystemSummary>();
  const border20ById = new Map<string, string[]>();
  const wild28ById = new Map<string, Array<{ sys: StarSystemSummary; dist: number }>>();
  const nearest24ById = new Map<string, Array<{ id: string; dist: number }>>();

  for (const s of nonBhSystems) {
    systemById.set(s.id, s);
    border20ById.set(s.id, []);
    wild28ById.set(s.id, []);
    nearest24ById.set(s.id, []);
  }

  for (let i = 0; i < nonBhSystems.length; i++) {
    const a = nonBhSystems[i];
    const nearestA = nearest24ById.get(a.id)!;
    for (let j = i + 1; j < nonBhSystems.length; j++) {
      const b = nonBhSystems[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dz = a.z - b.z;
      const d = Math.hypot(dx, dy, dz);

      if (d <= FACTION_BORDER_DISTANCE_LY) {
        border20ById.get(a.id)!.push(b.id);
        border20ById.get(b.id)!.push(a.id);
      }
      if (d <= 28) {
        wild28ById.get(a.id)!.push({ sys: b, dist: d });
        wild28ById.get(b.id)!.push({ sys: a, dist: d });
      }
      if (nearestA.length < 24 || d < nearestA[nearestA.length - 1].dist) {
        nearestA.push({ id: b.id, dist: d });
        nearestA.sort((u, v) => u.dist - v.dist);
        if (nearestA.length > 24) nearestA.length = 24;
      }
      const nearestB = nearest24ById.get(b.id)!;
      if (nearestB.length < 24 || d < nearestB[nearestB.length - 1].dist) {
        nearestB.push({ id: a.id, dist: d });
        nearestB.sort((u, v) => u.dist - v.dist);
        if (nearestB.length > 24) nearestB.length = 24;
      }
    }
  }

  for (const list of wild28ById.values()) {
    list.sort((u, v) => u.dist - v.dist);
  }

  galaxyGraphCache = {
    nonBhSystems,
    systemById,
    border20ById,
    wild28ById,
    nearest24ById,
  };
  return galaxyGraphCache;
}

export function planetMilitaryPoints(level: number, tech: number): number {
  if (level >= 5) return 20 + tech;
  if (level === 4) return 7 + tech;
  if (level === 3) return 3 + tech;
  return 0;
}

export function factionMilitaryPower(
  factionId: string,
  campaign: Pick<PlayerCampaignState, 'systemOwnerOverrides' | 'planetOverrides'>
): number {
  let total = 0;
  for (const planet of ensureMilitarySnapshot()) {
    const ov = campaign.planetOverrides[planet.id];
    const level = ov?.level ?? planet.level;
    if (level < 3) continue;
    let fac = planet.factionId;
    const ownerOverride = campaign.systemOwnerOverrides[planet.systemId];
    if (ownerOverride === '__wild__') fac = null;
    else if (ownerOverride && level >= 3) fac = ownerOverride;
    if (ov?.factionId === '__wild__') fac = null;
    else if (ov?.factionId) fac = ov.factionId;
    if (fac !== factionId) continue;
    const tech = ov?.techLevelOverride ?? planet.tech;
    total += planetMilitaryPoints(level, tech);
  }
  return total;
}

export function buildAllFactionsMilitaryPower(
  campaign: Pick<PlayerCampaignState, 'systemOwnerOverrides' | 'planetOverrides'>
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const planet of ensureMilitarySnapshot()) {
    const ov = campaign.planetOverrides[planet.id];
    const level = ov?.level ?? planet.level;
    if (level < 3) continue;
    let fac = planet.factionId;
    const ownerOverride = campaign.systemOwnerOverrides[planet.systemId];
    if (ownerOverride === '__wild__') fac = null;
    else if (ownerOverride && level >= 3) fac = ownerOverride;
    if (ov?.factionId === '__wild__') fac = null;
    else if (ov?.factionId) fac = ov.factionId;
    if (!fac) continue;
    const tech = ov?.techLevelOverride ?? planet.tech;
    totals.set(fac, (totals.get(fac) ?? 0) + planetMilitaryPoints(level, tech));
  }
  return totals;
}

export function warAdvanceChance(powerA: number, powerB: number): number {
  const shareA = powerA + powerB > 0 ? powerA / (powerA + powerB) : 0.5;
  return 0.35 * 0.5 + 0.65 * shareA;
}

function makeWarId(aId: string, bId: string): string {
  return aId < bId ? `war_${aId}__${bId}` : `war_${bId}__${aId}`;
}

function warOrigin(war: GalacticWarState): 'nativa' | 'conjunta' {
  return war.origin === 'conjunta' ? 'conjunta' : 'nativa';
}

function allyContinueChance(allyId: string, defeatedId: string, alreadyBusy: boolean): number {
  const ally = FACTIONS_BY_ID[allyId];
  const defeated = FACTIONS_BY_ID[defeatedId];
  let chance = 0.4;
  if (ally?.axis === 'Militar') chance += 0.15;
  if (ally && defeated && ally.speciesId === defeated.speciesId) chance += 0.1;
  if (alreadyBusy) chance -= 0.2;
  return Math.max(0.08, Math.min(0.7, chance));
}

function resolveAllyStandOnDefeat(
  defeatedId: string,
  winnerId: string,
  wars: GalacticWarState[],
  alliances: Record<string, string[]>,
  ownerOverrides: Record<string, string>,
  vassals: PlayerCampaignState['vassals'],
  eliminated: Set<string>,
  randomFn: () => number
): { wars: GalacticWarState[]; notes: string[] } {
  const notes: string[] = [];
  const next = [...wars];
  const keys = new Set(next.map((w) => w.id));
  const defeatedName = FACTIONS_BY_ID[defeatedId]?.name ?? defeatedId;
  const winnerName = FACTIONS_BY_ID[winnerId]?.name ?? winnerId;
  for (const allyId of alliances[defeatedId] ?? []) {
    if (allyId === winnerId || allyId === defeatedId || eliminated.has(allyId)) continue;
    const vassal = vassals?.[allyId];
    if (vassal?.statute === 'colonia' || vassal?.statute === 'servidao') continue;
    const allyName = FACTIONS_BY_ID[allyId]?.name ?? allyId;
    const jointId = makeWarId(allyId, winnerId);
    if (keys.has(jointId)) continue;
    if (
      !areFactionsBordering(allyId, winnerId, {
        systemOwnerOverrides: ownerOverrides,
        vassals,
        galacticFederationActive: false,
      })
    ) {
      notes.push(
        `Trégua: ${allyName}, aliada de ${defeatedName}, não faz fronteira com ${winnerName} e não entrou na guerra.`
      );
      continue;
    }
    const busy = next.some((w) => w.factionAId === allyId || w.factionBId === allyId);
    if (randomFn() < allyContinueChance(allyId, defeatedId, busy)) {
      const [aId, bId] = allyId < winnerId ? [allyId, winnerId] : [winnerId, allyId];
      const msg = `Guerra conjunta: ${allyName} honrou a aliança com ${defeatedName} e continuou a guerra contra ${winnerName}.`;
      next.push({
        id: jointId,
        factionAId: aId,
        factionBId: bId,
        score: 50,
        cyclesElapsed: 0,
        capturesA: 0,
        capturesB: 0,
        origin: 'conjunta',
        supportedFactionId: defeatedId,
        lastSummary: msg,
      });
      keys.add(jointId);
      notes.push(msg);
    } else {
      notes.push(
        `Trégua: ${allyName}, aliada de ${defeatedName}, desistiu de continuar a guerra contra ${winnerName}.`
      );
    }
  }
  return { wars: next, notes };
}

export function getRootOverlordFactionId(
  factionId: string,
  campaign?: Pick<PlayerCampaignState, 'vassals'> | null
): string {
  const vassals = campaign?.vassals;
  if (!vassals) return factionId;
  let cur = factionId;
  const visited = new Set<string>([cur]);
  while (vassals[cur]?.overlordFactionId) {
    const next = vassals[cur].overlordFactionId;
    if (!next || visited.has(next)) break;
    visited.add(next);
    cur = next;
  }
  return cur;
}

export function getFactionDisplayOwnership(
  factionId: string | null,
  campaign?: Pick<PlayerCampaignState, 'vassals'> | null
): {
  currentFactionId: string | null;
  currentFaction: (typeof FACTIONS_BY_ID)[string] | null;
  overlordFactionId: string | null;
  overlordFaction: (typeof FACTIONS_BY_ID)[string] | null;
  displayColor: string;
  dominatedByLabel: string | null;
} {
  const currentFaction = factionId ? FACTIONS_BY_ID[factionId] ?? null : null;
  const rootId = factionId ? getRootOverlordFactionId(factionId, campaign) : null;
  const overlordFactionId = rootId && factionId && rootId !== factionId ? rootId : null;
  const overlordFaction = overlordFactionId ? FACTIONS_BY_ID[overlordFactionId] ?? null : null;
  const displayColor = overlordFaction?.color ?? currentFaction?.color ?? '#94a3b8';
  const dominatedByLabel = overlordFaction ? `Dominado por ${overlordFaction.name}` : null;
  return {
    currentFactionId: factionId,
    currentFaction,
    overlordFactionId,
    overlordFaction,
    displayColor,
    dominatedByLabel,
  };
}

export function getSystemDisplayOwnership(
  sys: StarSystemSummary,
  campaign?: Pick<PlayerCampaignState, 'systemOwnerOverrides' | 'galacticFederationActive' | 'vassals'> | null
) {
  const effective = getEffectiveSystemSummary(sys, campaign);
  return getFactionDisplayOwnership(effective.controllingFactionId, campaign);
}

export function getFactionEffectiveTerritorySystems(
  factionId: string,
  campaign: Pick<PlayerCampaignState, 'systemOwnerOverrides' | 'galacticFederationActive'> & {
    vassals?: PlayerCampaignState['vassals'];
  }
): StarSystemSummary[] {
  const out: StarSystemSummary[] = [];
  for (const s of KNOWN_GALAXY_SYSTEMS) {
    if (s.isBlackHole) continue;
    const owner = tensionOwner(s, campaign.systemOwnerOverrides);
    if (!owner) continue;
    if (owner === factionId || getRootOverlordFactionId(owner, campaign) === factionId) {
      out.push(getEffectiveSystemSummary(s, campaign));
    }
  }
  return out;
}

export function areFactionsBordering(
  factionAId: string,
  factionBId: string,
  campaign: Pick<PlayerCampaignState, 'systemOwnerOverrides' | 'galacticFederationActive'> & {
    vassals?: PlayerCampaignState['vassals'];
  }
): boolean {
  const graph = ensureGalaxyGraph();
  const sysAIds: string[] = [];
  const sysBSet = new Set<string>();

  for (const s of graph.nonBhSystems) {
    const rawOwner = tensionOwner(s, campaign.systemOwnerOverrides);
    if (!rawOwner) continue;
    const root = rawOwner === factionAId || rawOwner === factionBId ? rawOwner : getRootOverlordFactionId(rawOwner, campaign);
    if (rawOwner === factionAId || root === factionAId) sysAIds.push(s.id);
    if (rawOwner === factionBId || root === factionBId) sysBSet.add(s.id);
  }

  if (sysAIds.length === 0 || sysBSet.size === 0) return false;
  for (const sAId of sysAIds) {
    const neighbors = graph.border20ById.get(sAId);
    if (!neighbors) continue;
    for (const nId of neighbors) {
      if (sysBSet.has(nId)) return true;
    }
  }
  return false;
}

type TensionCampaign = Pick<PlayerCampaignState, 'systemOwnerOverrides' | 'galacticFederationActive'> & {
  galacticWars?: GalacticWarState[];
  factionAlliances?: Record<string, string[]>;
};

type TensionReading = { level: 1 | 2 | 3 | 4; chancePct: number; dist: number };

let tensionCache: { key: string; byId: Map<string, TensionReading> } | null = null;
let tensionRefCache: {
  fed: boolean;
  wars?: GalacticWarState[];
  owners?: Record<string, string>;
  allies?: Record<string, string[]>;
  byId: Map<string, TensionReading>;
} | null = null;

function tensionOwner(sys: StarSystemSummary, overrides?: Record<string, string>): string | null {
  const ov = overrides?.[sys.id];
  if (ov === WILD_SYSTEM_SENTINEL) return null;
  if (ov) return ov;
  return sys.controllingFactionId;
}

function liveFactionsAtWar(a: string, b: string, campaign: TensionCampaign): boolean {
  if (campaign.galacticWars) {
    return campaign.galacticWars.some(
      (w) => (w.factionAId === a && w.factionBId === b) || (w.factionBId === a && w.factionAId === b)
    );
  }
  return Boolean(FACTIONS_BY_ID[a]?.warsWith.includes(b) || FACTIONS_BY_ID[b]?.warsWith.includes(a));
}

function liveFactionsAllied(
  a: string,
  b: string,
  campaign: TensionCampaign,
  preNormalizedAlliances?: Record<string, string[]> | null
): boolean {
  if (preNormalizedAlliances) {
    return (preNormalizedAlliances[a] ?? []).includes(b);
  }
  if (campaign.factionAlliances) {
    const map = normalizeFactionAlliances(campaign.factionAlliances);
    return (map[a] ?? []).includes(b);
  }
  return Boolean(FACTIONS_BY_ID[a]?.alliedWith.includes(b) || FACTIONS_BY_ID[b]?.alliedWith.includes(a));
}

function tensionFromNeighbor(
  ownerId: string | null,
  neighborId: string | null,
  campaign: TensionCampaign,
  neighborAtWar: boolean,
  preNormalizedAlliances?: Record<string, string[]> | null
): { level: 1 | 2 | 3 | 4; chancePct: number } {
  if (!neighborId) return { level: 2, chancePct: 22 };
  if (ownerId && liveFactionsAllied(ownerId, neighborId, campaign, preNormalizedAlliances)) return { level: 1, chancePct: 8 };
  if (ownerId && liveFactionsAtWar(ownerId, neighborId, campaign)) return { level: 4, chancePct: 70 };
  if (neighborAtWar) return { level: 3, chancePct: 45 };
  return { level: 2, chancePct: 22 };
}

function tensionCacheKey(campaign: TensionCampaign): string {
  const wars = (campaign.galacticWars ?? [])
    .map((w) => w.id)
    .sort()
    .join(',');
  const owners = Object.entries(campaign.systemOwnerOverrides ?? {})
    .map(([id, fac]) => `${id}:${fac}`)
    .sort()
    .join(',');
  const allies = campaign.factionAlliances
    ? Object.entries(campaign.factionAlliances)
        .map(([id, list]) => `${id}:${[...list].sort().join('+')}`)
        .sort()
        .join(',')
    : 'static';
  return `${campaign.galacticFederationActive ? 1 : 0}|${wars}|${owners}|${allies}`;
}

function buildTensionCache(campaign: TensionCampaign): Map<string, TensionReading> {
  const fed = Boolean(campaign.galacticFederationActive);
  if (
    tensionRefCache &&
    tensionRefCache.fed === fed &&
    tensionRefCache.wars === campaign.galacticWars &&
    tensionRefCache.owners === campaign.systemOwnerOverrides &&
    tensionRefCache.allies === campaign.factionAlliances
  ) {
    return tensionRefCache.byId;
  }

  const key = tensionCacheKey(campaign);
  if (tensionCache?.key === key) {
    tensionRefCache = {
      fed,
      wars: campaign.galacticWars,
      owners: campaign.systemOwnerOverrides,
      allies: campaign.factionAlliances,
      byId: tensionCache.byId,
    };
    return tensionCache.byId;
  }

  const preNormalizedAlliances = campaign.factionAlliances
    ? normalizeFactionAlliances(campaign.factionAlliances)
    : null;

  const graph = ensureGalaxyGraph();
  const ownerById = new Map<string, string | null>();
  for (const s of graph.nonBhSystems) {
    ownerById.set(s.id, tensionOwner(s, campaign.systemOwnerOverrides));
  }

  const atWar = new Set<string>();
  if (campaign.galacticWars) {
    for (const w of campaign.galacticWars) {
      atWar.add(w.factionAId);
      atWar.add(w.factionBId);
    }
  } else {
    for (const fac of FACTIONS) {
      if (fac.warsWith.length > 0) atWar.add(fac.id);
    }
  }

  const byId = new Map<string, TensionReading>();
  for (const sys of graph.nonBhSystems) {
    const ownerId = ownerById.get(sys.id) ?? null;
    let nearestDist = 999;
    let nearestFaction: string | null = null;

    const nearList = graph.nearest24ById.get(sys.id);
    if (nearList) {
      for (const n of nearList) {
        const otherFac = ownerById.get(n.id) ?? null;
        if (!otherFac || otherFac === ownerId) continue;
        nearestDist = n.dist;
        nearestFaction = otherFac;
        break;
      }
    }

    if (!nearestFaction) {
      for (const other of graph.nonBhSystems) {
        if (other.id === sys.id) continue;
        const otherFac = ownerById.get(other.id) ?? null;
        if (!otherFac || otherFac === ownerId) continue;
        const d = Math.hypot(sys.x - other.x, sys.y - other.y, sys.z - other.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearestFaction = otherFac;
        }
      }
    }

    const band = tensionFromNeighbor(
      ownerId,
      nearestFaction,
      campaign,
      nearestFaction ? atWar.has(nearestFaction) : false,
      preNormalizedAlliances
    );
    byId.set(sys.id, {
      level: band.level,
      chancePct: band.chancePct,
      dist: Math.round(nearestDist * 10) / 10,
    });
  }
  tensionCache = { key, byId };
  tensionRefCache = {
    fed,
    wars: campaign.galacticWars,
    owners: campaign.systemOwnerOverrides,
    allies: campaign.factionAlliances,
    byId,
  };
  return byId;
}

function tensionForSystem(sys: StarSystemSummary, ownerId: string | null, campaign: TensionCampaign): TensionReading {
  const cached = buildTensionCache(campaign).get(sys.id);
  if (cached) return cached;
  let nearestDist = 999;
  let nearestFaction: string | null = null;
  for (const other of KNOWN_GALAXY_SYSTEMS) {
    if (other.isBlackHole || other.id === sys.id) continue;
    const fac = tensionOwner(other, campaign.systemOwnerOverrides);
    if (!fac || fac === ownerId) continue;
    const d = Math.hypot(sys.x - other.x, sys.y - other.y, sys.z - other.z);
    if (d < nearestDist) {
      nearestDist = d;
      nearestFaction = fac;
    }
  }
  const atWar = nearestFaction
    ? campaign.galacticWars
      ? campaign.galacticWars.some((w) => w.factionAId === nearestFaction || w.factionBId === nearestFaction)
      : (FACTIONS_BY_ID[nearestFaction]?.warsWith.length ?? 0) > 0
    : false;
  const band = tensionFromNeighbor(ownerId, nearestFaction, campaign, atWar);
  return { level: band.level, chancePct: band.chancePct, dist: Math.round(nearestDist * 10) / 10 };
}

function kinshipWarChance(factionAId: string, factionBId: string, kind: 'ally' | 'third' | 'peace'): number {
  const a = FACTIONS_BY_ID[factionAId];
  const b = FACTIONS_BY_ID[factionBId];
  if (!a || !b) return 0;
  const kinship = a.speciesId === b.speciesId ? 0.4 : a.lifeFormId === b.lifeFormId ? 1 : 1.55;
  const base = kind === 'ally' ? 0.02 : kind === 'third' ? 0.11 : 0.05;
  return base * kinship;
}

export function buildInitialGalacticWars(): GalacticWarState[] {
  const seen = new Set<string>();
  const wars: GalacticWarState[] = [];

  for (const fac of FACTIONS) {
    for (const oppId of fac.warsWith) {
      if (fac.id === oppId || !FACTIONS_BY_ID[oppId]) continue;
      if (!areFactionsBordering(fac.id, oppId, { systemOwnerOverrides: {}, galacticFederationActive: false })) {
        continue;
      }
      const [aId, bId] = fac.id < oppId ? [fac.id, oppId] : [oppId, fac.id];
      const key = `${aId}__${bId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      wars.push({
        id: makeWarId(aId, bId),
        factionAId: aId,
        factionBId: bId,
        score: 50,
        cyclesElapsed: 0,
        capturesA: 0,
        capturesB: 0,
        origin: 'nativa',
      });
    }
  }
  return wars;
}

export function buildGalacticWarsFromActiveMap(
  activeWars: Record<string, string[]>,
  ownerOverrides: Record<string, string> = {},
  vassals: PlayerCampaignState['vassals'] = {}
): GalacticWarState[] {
  const seen = new Set<string>();
  const wars: GalacticWarState[] = [];
  const hasAnyEntry = Object.values(activeWars).some((list) => Array.isArray(list) && list.length > 0);
  for (const [facId, opponents] of Object.entries(activeWars)) {
    if (!FACTIONS_BY_ID[facId] || !Array.isArray(opponents)) continue;
    for (const oppId of opponents) {
      if (facId === oppId || !FACTIONS_BY_ID[oppId]) continue;
      if (!areFactionsBordering(facId, oppId, { systemOwnerOverrides: ownerOverrides, vassals, galacticFederationActive: false })) {
        continue;
      }
      const [aId, bId] = facId < oppId ? [facId, oppId] : [oppId, facId];
      const key = `${aId}__${bId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      wars.push({
        id: makeWarId(aId, bId),
        factionAId: aId,
        factionBId: bId,
        score: 50,
        cyclesElapsed: 0,
        capturesA: 0,
        capturesB: 0,
        origin: 'nativa',
      });
    }
  }
  if (wars.length > 0 || hasAnyEntry) return wars;
  return buildInitialGalacticWars();
}

export function syncActiveWarsMap(wars: GalacticWarState[]): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const f of FACTIONS) {
    map[f.id] = [];
  }
  for (const w of wars) {
    if (!map[w.factionAId]) map[w.factionAId] = [];
    if (!map[w.factionBId]) map[w.factionBId] = [];
    if (!map[w.factionAId].includes(w.factionBId)) map[w.factionAId].push(w.factionBId);
    if (!map[w.factionBId].includes(w.factionAId)) map[w.factionBId].push(w.factionAId);
  }
  return map;
}

export function buildInitialFactionAlliances(): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const f of FACTIONS) {
    map[f.id] = [];
  }
  for (const f of FACTIONS) {
    for (const allyId of f.alliedWith) {
      if (allyId === f.id || !FACTIONS_BY_ID[allyId]) continue;
      if (!map[f.id].includes(allyId)) map[f.id].push(allyId);
      if (!map[allyId].includes(f.id)) map[allyId].push(f.id);
    }
  }
  return map;
}

export function normalizeFactionAlliances(raw: unknown): Record<string, string[]> {
  const base = buildInitialFactionAlliances();
  if (!raw || typeof raw !== 'object') return base;
  const map: Record<string, string[]> = {};
  for (const f of FACTIONS) {
    map[f.id] = [];
  }
  for (const [facId, allies] of Object.entries(raw as Record<string, unknown>)) {
    if (!FACTIONS_BY_ID[facId] || !Array.isArray(allies)) continue;
    for (const allyId of allies) {
      if (typeof allyId !== 'string' || allyId === facId || !FACTIONS_BY_ID[allyId]) continue;
      if (!map[facId].includes(allyId)) map[facId].push(allyId);
      if (!map[allyId].includes(facId)) map[allyId].push(facId);
    }
  }
  return Object.values(map).some((list) => list.length > 0) ? map : base;
}

export const WILD_SYSTEM_SENTINEL = '__wild__';

export function getEffectiveSystemSummary(
  sys: StarSystemSummary,
  campaign?: TensionCampaign | null
): StarSystemSummary {
  const applyFederation = (s: StarSystemSummary): StarSystemSummary =>
    campaign?.galacticFederationActive
      ? {
          ...s,
          conflictLevel: 0,
          hostileChancePct: 0,
        }
      : s;

  const withTension = (s: StarSystemSummary): StarSystemSummary => {
    if (!campaign || s.isBlackHole || campaign.galacticFederationActive) return applyFederation(s);
    const reading = tensionForSystem(s, s.controllingFactionId, campaign);
    return applyFederation({
      ...s,
      conflictLevel: reading.level,
      hostileChancePct: reading.chancePct,
      nearestHostileDistLy: reading.dist,
    });
  };

  if (!campaign || !campaign.systemOwnerOverrides) return withTension(sys);
  const overrideOwner = campaign.systemOwnerOverrides[sys.id];
  if (!overrideOwner || overrideOwner === sys.controllingFactionId) {
    return withTension(sys);
  }
  if (overrideOwner === WILD_SYSTEM_SENTINEL) {
    return withTension({
      ...sys,
      controllingFactionId: null,
      isWildSpace: true,
      isCapital: false,
      techLevel: 1,
      rareMultiplier: Math.max(1.25, sys.rareMultiplier),
    });
  }
  const fac = FACTIONS_BY_ID[overrideOwner];
  if (!fac) return withTension(sys);

  const distFromNewCap = Math.hypot(
    sys.x - fac.capitalCoord.x,
    sys.y - fac.capitalCoord.y,
    sys.z - fac.capitalCoord.z
  );
  const newTechLevel: 1 | 2 | 3 | 4 | 5 = sys.isCapital
    ? 5
    : distFromNewCap <= 14
    ? 4
    : distFromNewCap <= 22
    ? 3
    : 2;

  return withTension({
    ...sys,
    controllingFactionId: overrideOwner,
    isWildSpace: false,
    techLevel: Math.max(sys.techLevel, newTechLevel) as 1 | 2 | 3 | 4 | 5,
    rareMultiplier: sys.isWildSpace ? Math.max(0.85, Math.round(sys.rareMultiplier * 0.72 * 100) / 100) : sys.rareMultiplier,
  });
}

export function getFactionOwnedSystems(
  factionId: string,
  campaign: Pick<PlayerCampaignState, 'systemOwnerOverrides' | 'galacticFederationActive'> & {
    galacticWars?: GalacticWarState[];
    factionAlliances?: Record<string, string[]>;
  }
): StarSystemSummary[] {
  const out: StarSystemSummary[] = [];
  for (const s of KNOWN_GALAXY_SYSTEMS) {
    if (s.isBlackHole) continue;
    if (tensionOwner(s, campaign.systemOwnerOverrides) !== factionId) continue;
    out.push(getEffectiveSystemSummary(s, campaign));
  }
  return out;
}

export function buildAllFactionsOwnedSystemCounts(
  campaign: Pick<PlayerCampaignState, 'systemOwnerOverrides'>
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const s of KNOWN_GALAXY_SYSTEMS) {
    if (s.isBlackHole) continue;
    const owner = tensionOwner(s, campaign.systemOwnerOverrides);
    if (owner) counts[owner] = (counts[owner] ?? 0) + 1;
  }
  return counts;
}

/**
 * Regra de combate em encontros aleatórios derivados de guerras:
 * 1) Se o combate ocorrer DENTRO de um sistema solar do atacante, as tecnologias de combate
 *    das naves inimigas são iguais ao nível mais alto entre os planetas daquele sistema.
 * 2) Se o combate ocorrer em um sistema solar que NÃO é do atacante, o nível de tecnologia
 *    varia de acordo com o nível de conflito (conflictLevel 1..5) do sistema solar atual.
 */
export function computeEnemyCombatTechLevel(
  attackerFactionId: string,
  systemSummary: StarSystemSummary,
  fullSystem: StarSystemFull,
  campaign: Pick<PlayerCampaignState, 'planetOverrides' | 'systemOwnerOverrides' | 'factionRenown' | 'chosenFactionId'>,
  randomFn: () => number = Math.random
): { techLevel: 1 | 2 | 3 | 4 | 5; reason: string; isHomeSystem: boolean } {
  const effectiveSys = getEffectiveSystemSummary(systemSummary, campaign);
  const isHomeSystem = effectiveSys.controllingFactionId === attackerFactionId;

  if (isHomeSystem) {
    let highestPlanetLevel = 1;
    for (const p of fullSystem.planets) {
      const lv = campaign.planetOverrides[p.id]?.level ?? p.level;
      if (lv > highestPlanetLevel) {
        highestPlanetLevel = lv;
      }
    }
    const clamped = Math.max(1, Math.min(5, highestPlanetLevel)) as 1 | 2 | 3 | 4 | 5;
    return {
      techLevel: clamped,
      isHomeSystem: true,
      reason: `Sistema do atacante · Maior planeta Nv ${clamped}`,
    };
  }

  // Advanced 5-Factor Scaling Formula requested by player:
  // 1. Reputação com a facção inimiga (30%): se negativa (mínimo -100), quanto mais negativa, maior a força.
  const enemyRenown = campaign.factionRenown?.[attackerFactionId] ?? 0;
  const enemyRepNorm = Math.max(0, Math.min(1, -enemyRenown / 100)); // 0 at >=0 renown, 1 at -100 renown

  // 2. Renome com a facção aliada / patronizadora (30%): máximo 1000 -> quanto maior, mais conhecido e renomado.
  const allyFacId = campaign.chosenFactionId ?? attackerFactionId;
  const allyRenown = campaign.factionRenown?.[allyFacId] ?? 0;
  const allyRenownNorm = Math.max(0, Math.min(1, allyRenown / 1000)); // 0 at 0 renown, 1 at 1000 renown

  // 3. Variação da distância do sistema prime do inimigo (10%): mais perto da capital = mais forte.
  const fac = FACTIONS_BY_ID[attackerFactionId];
  const distFromCapital = fac
    ? Math.hypot(fullSystem.x - fac.capitalCoord.x, fullSystem.y - fac.capitalCoord.y, fullSystem.z - fac.capitalCoord.z)
    : 20;
  const distNorm = Math.max(0, Math.min(1, 1 - distFromCapital / 35));

  // 4. Poderio militar do inimigo (10%): baseado no número de sistemas controlados ou eixo militar.
  const ownedSystemsCount = getFactionOwnedSystems(attackerFactionId, campaign).length;
  const militaryPowerNorm = Math.max(0.1, Math.min(1, ownedSystemsCount / 12));

  // 5. Nível de conflito do setor (20%): conflictLevel 1..5.
  const conflict = Math.max(1, Math.min(5, effectiveSys.conflictLevel));
  const conflictNorm = conflict / 5;

  // Composite weighted score (0 .. 1)
  const compositeScore =
    0.3 * enemyRepNorm +
    0.3 * allyRenownNorm +
    0.1 * distNorm +
    0.1 * militaryPowerNorm +
    0.2 * conflictNorm;

  // Map score to tech level 1..5 with slight random variance
  const roll = randomFn();
  const baseTech = Math.max(1, Math.min(5, Math.round(1 + compositeScore * 4))) as 1 | 2 | 3 | 4 | 5;
  const offset = roll < 0.25 && baseTech > 1 ? -1 : roll > 0.8 && baseTech < 5 ? 1 : 0;
  const techLevel = Math.max(1, Math.min(5, baseTech + offset)) as 1 | 2 | 3 | 4 | 5;

  return {
    techLevel,
    isHomeSystem: false,
    reason: `Escalonamento Tático (Rep. Inimigo ${enemyRenown}, Rep. Aliado ${allyRenown}, Conflito ${conflict}/5)`,
  };
}

export function getWarPointsForShipLevel(techLevel: number): number {
  const lv = Math.max(1, Math.min(5, Math.round(techLevel)));
  if (lv === 1) return 4;
  if (lv === 2) return 7;
  if (lv === 3) return 10;
  if (lv === 4) return 14;
  return 18;
}

export function makeWarLogEntry(cycle: number, kind: WarHistoryEntry['kind'], text: string): WarHistoryEntry {
  return {
    id: `wh_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    cycle,
    kind,
    text,
  };
}

function makeCampaignLog(category: LogEntry['category'], text: string, timestamp: number): LogEntry {
  return {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    category,
    text,
  };
}

function colonizeSystemForFaction(
  rawSystem: StarSystemSummary,
  factionId: string,
  ownerOverrides: Record<string, string>,
  planetOverrides: PlayerCampaignState['planetOverrides']
): {
  nextOwnerOverrides: Record<string, string>;
  nextPlanetOverrides: PlayerCampaignState['planetOverrides'];
} {
  const nextOwnerOverrides = { ...ownerOverrides, [rawSystem.id]: factionId };
  const basePlanets = getSystemBasePlanets(rawSystem);
  const nextPlanetOverrides = { ...planetOverrides };
  const conservative = isFactionConservative(factionId);
  const fac = FACTIONS_BY_ID[factionId];

  for (const p of basePlanets) {
    const existing = nextPlanetOverrides[p.id] ?? {};
    const curLevel = existing.level ?? p.level;
    let targetLevel = curLevel;
    let note = existing.evolvedNote;

    if (curLevel === 2 && !conservative) {
      targetLevel = 3;
      note = `Colonizado por ${fac?.name ?? 'facção'}`;
    } else if (curLevel === 1) {
      note = `Colônia Extratora de ${fac?.name ?? 'facção'}`;
    } else if (curLevel === 0 && p.index === 0) {
      targetLevel = 1;
      note = `Posto avançado de ${fac?.name ?? 'facção'}`;
    }

    nextPlanetOverrides[p.id] = {
      ...existing,
      level: targetLevel,
      factionId,
      evolvedNote: note,
    };
  }

  return { nextOwnerOverrides, nextPlanetOverrides };
}

function pickSystemToCapture(
  loserId: string,
  winnerId: string,
  ownerOverrides: Record<string, string>
): StarSystemSummary | null {
  const loserSystems = getFactionOwnedSystems(loserId, { systemOwnerOverrides: ownerOverrides });
  if (loserSystems.length === 0) return null;

  const winnerFac = FACTIONS_BY_ID[winnerId];
  const nonCapitals = loserSystems.filter((s) => !s.isCapital);
  const pool = nonCapitals.length > 0 ? nonCapitals : loserSystems;

  if (!winnerFac) return pool[0];
  return [...pool].sort((a, b) => {
    const da = Math.hypot(a.x - winnerFac.capitalCoord.x, a.y - winnerFac.capitalCoord.y, a.z - winnerFac.capitalCoord.z);
    const db = Math.hypot(b.x - winnerFac.capitalCoord.x, b.y - winnerFac.capitalCoord.y, b.z - winnerFac.capitalCoord.z);
    return da - db;
  })[0];
}

function applyScoreAndResolveCapture(
  war: GalacticWarState,
  newRawScore: number,
  cycle: number,
  gameTimeSeconds: number,
  ownerOverrides: Record<string, string>,
  planetOverrides: PlayerCampaignState['planetOverrides'],
  warHistory: WarHistoryEntry[],
  logbook: LogEntry[],
  announcements: string[],
  reasonSummary: string
): {
  updatedWar: GalacticWarState | null;
  ownerOverrides: Record<string, string>;
  planetOverrides: PlayerCampaignState['planetOverrides'];
  warHistory: WarHistoryEntry[];
  logbook: LogEntry[];
  capturedEvent?: { winnerId: string; loserId: string; systemName: string };
  capitulated?: { winnerId: string; loserId: string };
} {
  const clamped = Math.max(0, Math.min(100, Math.round(newRawScore)));
  const facA = FACTIONS_BY_ID[war.factionAId];
  const facB = FACTIONS_BY_ID[war.factionBId];

  if (clamped < 100 && clamped > 0) {
    return {
      updatedWar: {
        ...war,
        score: clamped,
        lastSummary: reasonSummary,
      },
      ownerOverrides,
      planetOverrides,
      warHistory,
      logbook,
    };
  }

  const winnerId = clamped >= 100 ? war.factionAId : war.factionBId;
  const loserId = clamped >= 100 ? war.factionBId : war.factionAId;
  const winnerFac = clamped >= 100 ? facA : facB;
  const loserFac = clamped >= 100 ? facB : facA;

  const captured = pickSystemToCapture(loserId, winnerId, ownerOverrides);
  let nextOwners = ownerOverrides;
  let nextPlanets = planetOverrides;
  const nextHistory = [...warHistory];
  const nextLogs = [...logbook];

  if (captured) {
    const baseRaw = getSystemSummaryById(captured.id) ?? captured;
    const res = colonizeSystemForFaction(baseRaw, winnerId, nextOwners, nextPlanets);
    nextOwners = res.nextOwnerOverrides;
    nextPlanets = res.nextPlanetOverrides;

    const msg = `${winnerFac?.name ?? winnerId} venceu a batalha (${clamped}/100) e tomou o sistema ${captured.name} de ${loserFac?.name ?? loserId}!`;
    nextHistory.unshift(makeWarLogEntry(cycle, 'captura', msg));
    nextLogs.push(makeCampaignLog('combate', msg, gameTimeSeconds));
    announcements.push(msg);
  } else {
    const msg = `${winnerFac?.name ?? winnerId} alcançou supremacia total sobre ${loserFac?.name ?? loserId}!`;
    nextHistory.unshift(makeWarLogEntry(cycle, 'captura', msg));
    nextLogs.push(makeCampaignLog('combate', msg, gameTimeSeconds));
    announcements.push(msg);
  }

  const remainingLoserSystems = getFactionOwnedSystems(loserId, { systemOwnerOverrides: nextOwners });
  if (remainingLoserSystems.length === 0) {
    const endMsg = `${loserFac?.name ?? loserId} perdeu todos os seus sistemas e capitulou perante ${winnerFac?.name ?? winnerId}.`;
    nextHistory.unshift(makeWarLogEntry(cycle, 'captura', endMsg));
    announcements.push(endMsg);
    return {
      updatedWar: null,
      ownerOverrides: nextOwners,
      planetOverrides: nextPlanets,
      warHistory: nextHistory.slice(0, 60),
      logbook: nextLogs,
      capturedEvent: captured ? { winnerId, loserId, systemName: captured.name } : undefined,
      capitulated: { winnerId, loserId },
    };
  }

  return {
    updatedWar: {
      ...war,
      score: 50,
      capturesA: war.capturesA + (winnerId === war.factionAId ? 1 : 0),
      capturesB: war.capturesB + (winnerId === war.factionBId ? 1 : 0),
      lastSummary: captured ? `${winnerFac?.name} capturou ${captured.name}! Frente reiniciada em 50.` : reasonSummary,
    },
    ownerOverrides: nextOwners,
    planetOverrides: nextPlanets,
    warHistory: nextHistory.slice(0, 60),
    logbook: nextLogs,
    capturedEvent: captured ? { winnerId, loserId, systemName: captured.name } : undefined,
  };
}

/**
 * Sempre que o jogador derrota uma ou mais naves de uma facção,
 * move a barrinha de guerra contra a facção derrotada de acordo com o nível das naves.
 */
export function applyPlayerKillToWars(
  campaign: PlayerCampaignState,
  defeatedEnemies: Array<{ factionId: string; techLevel: number }>
): { nextCampaign: PlayerCampaignState; announcements: string[] } {
  if (defeatedEnemies.length === 0 || campaign.galacticWars.length === 0) {
    return { nextCampaign: campaign, announcements: [] };
  }

  let wars = campaign.galacticWars.map((w) => ({ ...w }));
  let ownerOverrides = { ...campaign.systemOwnerOverrides };
  let planetOverrides = { ...campaign.planetOverrides };
  let warHistory = [...campaign.warHistory];
  let logbook = [...campaign.logbook];
  const announcements: string[] = [];

  for (const enemy of defeatedEnemies) {
    const pts = 3;
    const enemyFac = FACTIONS_BY_ID[enemy.factionId];
    const nextWars: GalacticWarState[] = [];

    for (const w of wars) {
      if (w.factionAId !== enemy.factionId && w.factionBId !== enemy.factionId) {
        nextWars.push(w);
        continue;
      }

      // Move AGAINST defeated faction:
      // If defeated is A -> score goes DOWN toward 0 (favoring B).
      // If defeated is B -> score goes UP toward 100 (favoring A).
      const delta = enemy.factionId === w.factionAId ? -pts : pts;
      const summary = `Nave de ${enemyFac?.name ?? 'facção inimiga'} abatida: a frente recua 3 pontos contra ela.`;

      const res = applyScoreAndResolveCapture(
        { ...w, lastDelta: delta },
        w.score + delta,
        campaign.galacticCycle,
        campaign.gameTimeSeconds,
        ownerOverrides,
        planetOverrides,
        warHistory,
        logbook,
        announcements,
        summary
      );
      ownerOverrides = res.ownerOverrides;
      planetOverrides = res.planetOverrides;
      warHistory = res.warHistory;
      logbook = res.logbook;

      if (res.updatedWar) {
        nextWars.push(res.updatedWar);
      }
      announcements.push(summary);
    }

    wars = nextWars;
  }

  return {
    nextCampaign: {
      ...campaign,
      galacticWars: wars,
      activeWars: syncActiveWarsMap(wars),
      systemOwnerOverrides: ownerOverrides,
      planetOverrides,
      warHistory,
      logbook,
    },
    announcements,
  };
}

export function applyWarMissionProgressToWars(
  campaign: PlayerCampaignState,
  issuerFactionId: string,
  targetFactionId: string,
  points: number,
  summaryText: string
): { nextCampaign: PlayerCampaignState; announcements: string[] } {
  if (!issuerFactionId || !targetFactionId || points <= 0 || campaign.galacticWars.length === 0) {
    return { nextCampaign: campaign, announcements: [] };
  }

  let ownerOverrides = { ...campaign.systemOwnerOverrides };
  let planetOverrides = { ...campaign.planetOverrides };
  let warHistory = [...campaign.warHistory];
  let logbook = [...campaign.logbook];
  const announcements: string[] = [];
  const nextWars: GalacticWarState[] = [];
  let touched = false;

  for (const w of campaign.galacticWars) {
    const matchesPair =
      (w.factionAId === issuerFactionId && w.factionBId === targetFactionId) ||
      (w.factionBId === issuerFactionId && w.factionAId === targetFactionId);
    if (!matchesPair) {
      nextWars.push(w);
      continue;
    }

    touched = true;
    const delta = issuerFactionId === w.factionAId ? points : -points;
    const res = applyScoreAndResolveCapture(
      { ...w, lastDelta: delta },
      w.score + delta,
      campaign.galacticCycle,
      campaign.gameTimeSeconds,
      ownerOverrides,
      planetOverrides,
      warHistory,
      logbook,
      announcements,
      summaryText
    );
    ownerOverrides = res.ownerOverrides;
    planetOverrides = res.planetOverrides;
    warHistory = res.warHistory;
    logbook = res.logbook;
    if (res.updatedWar) {
      nextWars.push(res.updatedWar);
    }
    announcements.push(summaryText);
  }

  if (!touched) {
    return { nextCampaign: campaign, announcements: [] };
  }

  return {
    nextCampaign: {
      ...campaign,
      galacticWars: nextWars,
      activeWars: syncActiveWarsMap(nextWars),
      systemOwnerOverrides: ownerOverrides,
      planetOverrides,
      warHistory,
      logbook,
    },
    announcements,
  };
}

export function getFactionCrisisIndex(
  factionId: string,
  campaign: TensionCampaign
): number {
  if (campaign.galacticFederationActive) return 0.0;
  const tensionMap = buildTensionCache(campaign);
  let sumConflict = 0;
  let count = 0;
  for (const sys of KNOWN_GALAXY_SYSTEMS) {
    if (sys.isBlackHole) continue;
    if (tensionOwner(sys, campaign.systemOwnerOverrides) !== factionId) continue;
    sumConflict += tensionMap.get(sys.id)?.level ?? sys.conflictLevel ?? 1;
    count++;
  }
  if (count === 0) return 0.0;
  return Math.round((sumConflict / count) * 10) / 10;
}

export function buildAllFactionsCrisisIndex(
  campaign: TensionCampaign
): Record<string, number> {
  const out: Record<string, number> = {};
  if (campaign.galacticFederationActive) {
    for (const f of FACTIONS) out[f.id] = 0.0;
    return out;
  }
  const tensionMap = buildTensionCache(campaign);
  const sums = new Map<string, { total: number; count: number }>();
  for (const sys of KNOWN_GALAXY_SYSTEMS) {
    if (sys.isBlackHole) continue;
    const owner = tensionOwner(sys, campaign.systemOwnerOverrides);
    if (!owner) continue;
    const conflict = tensionMap.get(sys.id)?.level ?? sys.conflictLevel ?? 1;
    const cur = sums.get(owner);
    if (cur) {
      cur.total += conflict;
      cur.count += 1;
    } else {
      sums.set(owner, { total: conflict, count: 1 });
    }
  }
  for (const f of FACTIONS) {
    const entry = sums.get(f.id);
    out[f.id] = entry && entry.count > 0 ? Math.round((entry.total / entry.count) * 10) / 10 : 0.0;
  }
  return out;
}

export function getCrisisEffects(crisisIndex: number): {
  highCrisis: boolean;
  exportMult: number;
  productionMult: number;
  militaryMult: number;
} {
  const highCrisis = crisisIndex > 3.0;
  return {
    highCrisis,
    exportMult: highCrisis ? 0.8 : 1.0,
    productionMult: highCrisis ? 0.7 : 1.0,
    militaryMult: highCrisis ? 0.85 : 1.0,
  };
}

export function computeSurrenderProbability(
  loserId: string,
  winnerId: string,
  campaign: Pick<
    PlayerCampaignState,
    'systemOwnerOverrides' | 'planetOverrides' | 'consecutiveDefeats' | 'vassals' | 'eliminatedFactionIds' | 'galacticFederationActive'
  >
): { eligible: boolean; probabilityPct: number; reason: string } {
  if (
    loserId === winnerId ||
    campaign.vassals?.[loserId] ||
    (campaign.eliminatedFactionIds ?? []).includes(loserId) ||
    campaign.galacticFederationActive
  ) {
    return { eligible: false, probabilityPct: 0, reason: 'Facção já subjugada ou pacificada.' };
  }

  const loserPower = factionMilitaryPower(loserId, campaign);
  const winnerPower = factionMilitaryPower(winnerId, campaign);
  if (winnerPower <= 0) {
    return { eligible: false, probabilityPct: 0, reason: 'Vencedor sem poderio militar.' };
  }

  const ownedSystems = getFactionOwnedSystems(loserId, campaign).length;
  const defeats = campaign.consecutiveDefeats?.[loserId] ?? 0;
  const crisisIndex = getFactionCrisisIndex(loserId, campaign);
  const powerRatio = loserPower / Math.max(1, winnerPower);

  const eligible =
    ownedSystems <= 1 ||
    defeats >= 3 ||
    (powerRatio < 0.75 && (defeats >= 2 || crisisIndex > 3.0 || ownedSystems <= 3));

  if (!eligible) {
    return {
      eligible: false,
      probabilityPct: 0,
      reason: `Poderio de ${FACTIONS_BY_ID[loserId]?.name ?? loserId} ainda sustenta a guerra.`,
    };
  }

  const powerTerm = (1 - Math.min(1, powerRatio)) * 45;
  const crisisTerm = crisisIndex > 3.0 ? 25 : crisisIndex >= 2.5 ? 10 : 0;
  const defeatTerm = Math.min(30, defeats * 10);
  const territoryTerm = ownedSystems <= 1 ? 25 : ownedSystems === 2 ? 12 : 0;
  const prob = Math.max(10, Math.min(95, Math.round(powerTerm + crisisTerm + defeatTerm + territoryTerm)));

  const reasons: string[] = [];
  if (defeats >= 2) reasons.push(`${defeats} derrotas seguidas`);
  if (crisisIndex > 3.0) reasons.push(`crise econômica (${crisisIndex.toFixed(1)})`);
  if (powerRatio < 0.5) reasons.push(`poderio em colapso (${loserPower} vs ${winnerPower})`);
  if (ownedSystems <= 2) reasons.push(`${ownedSystems} sistema(s) restante(s)`);

  return {
    eligible: true,
    probabilityPct: prob,
    reason: reasons.join(' · ') || 'Colapso militar',
  };
}

export function applyVassalageStatute(
  campaign: PlayerCampaignState,
  loserFactionId: string,
  winnerFactionId: string,
  statute: VassalStatute
): { nextCampaign: PlayerCampaignState; message: string } {
  const loserFac = FACTIONS_BY_ID[loserFactionId];
  const winnerFac = FACTIONS_BY_ID[winnerFactionId];
  const statuteLabel =
    statute === 'protetorado'
      ? 'Protetorado Autônomo (10% imposto/ciclo)'
      : statute === 'colonia'
        ? 'Colônia de Domínio (recursos diretos e preços fixos)'
        : 'Submissão Total / Servidão (alto tributo, risco de revolta)';

  const nextVassals: Record<string, FactionVassalInfo> = {
    ...(campaign.vassals ?? {}),
    [loserFactionId]: {
      overlordFactionId: winnerFactionId,
      statute,
      sinceCycle: campaign.galacticCycle,
    },
  };

  // End wars between loser & winner; for colonia/servidao end independent wars
  let nextWars = campaign.galacticWars.filter((w) => {
    const involvesPair =
      (w.factionAId === loserFactionId && w.factionBId === winnerFactionId) ||
      (w.factionBId === loserFactionId && w.factionAId === winnerFactionId);
    if (involvesPair) return false;
    if ((statute === 'colonia' || statute === 'servidao') && (w.factionAId === loserFactionId || w.factionBId === loserFactionId)) {
      return false;
    }
    return true;
  });

  // Protetorado keeps its armies and joins overlord's bordering active wars against third parties
  if (statute === 'protetorado') {
    const existingKeys = new Set(nextWars.map((w) => w.id));
    for (const w of nextWars) {
      if (w.factionAId === winnerFactionId || w.factionBId === winnerFactionId) {
        const enemyId = w.factionAId === winnerFactionId ? w.factionBId : w.factionAId;
        if (enemyId === loserFactionId) continue;
        if (
          !areFactionsBordering(loserFactionId, enemyId, {
            systemOwnerOverrides: campaign.systemOwnerOverrides,
            vassals: nextVassals,
            galacticFederationActive: campaign.galacticFederationActive,
          })
        ) {
          continue;
        }
        const wid = makeWarId(loserFactionId, enemyId);
        if (!existingKeys.has(wid)) {
          existingKeys.add(wid);
          const [aId, bId] = loserFactionId < enemyId ? [loserFactionId, enemyId] : [enemyId, loserFactionId];
          nextWars.push({
            id: wid,
            factionAId: aId,
            factionBId: bId,
            score: 50,
            cyclesElapsed: 0,
            capturesA: 0,
            capturesB: 0,
            origin: 'conjunta',
            supportedFactionId: winnerFactionId,
            lastSummary: `${loserFac?.name ?? loserFactionId} entrou na guerra ao lado do suserano ${winnerFac?.name ?? winnerFactionId}.`,
          });
        }
      }
    }
  }

  const msg = `${loserFac?.name ?? loserFactionId} rendeu-se a ${winnerFac?.name ?? winnerFactionId} sob o estatuto de ${statuteLabel}!`;

  return {
    message: msg,
    nextCampaign: {
      ...campaign,
      vassals: nextVassals,
      galacticWars: nextWars,
      activeWars: syncActiveWarsMap(nextWars),
      pendingSurrender: null,
      consecutiveDefeats: {
        ...(campaign.consecutiveDefeats ?? {}),
        [loserFactionId]: 0,
      },
      warHistory: [makeWarLogEntry(campaign.galacticCycle, 'captura', msg), ...campaign.warHistory].slice(0, 60),
      logbook: [...campaign.logbook, makeCampaignLog('diplomacia', msg, campaign.gameTimeSeconds)],
    },
  };
}

function chooseAiVassalStatute(winnerFactionId: string): VassalStatute {
  const axis = FACTIONS_BY_ID[winnerFactionId]?.axis;
  if (axis === 'Militar') return 'servidao';
  if (axis === 'Tradicionalistas') return 'colonia';
  return 'protetorado';
}

/**
 * Passagem de ciclo galáctico:
 * - Aplica Crise Econômica (> 3.0 reduz poder e vulnerabiliza a rendições).
 * - Guerra nativa termina em domínio quando um lado toma o segundo sistema.
 * - O aliado do derrotado rola uma vez: continua em guerra conjunta ou pede trégua.
 * - Se chegar a 100 (A) ou 0 (B), captura 1 sistema. Na segunda captura, a guerra se encerra.
 */
export function advanceGalacticCycle(
  campaign: PlayerCampaignState,
  randomFn: () => number = Math.random
): { nextCampaign: PlayerCampaignState; announcements: string[] } {
  const nextCycle = campaign.galacticCycle + 1;
  let ownerOverrides = { ...campaign.systemOwnerOverrides };
  let planetOverrides = { ...campaign.planetOverrides };
  let warHistory = [...campaign.warHistory];
  let logbook = [...campaign.logbook];
  const announcements: string[] = [];
  let nextConsecutiveDefeats = { ...(campaign.consecutiveDefeats ?? {}) };
  let nextVassals: Record<string, FactionVassalInfo> = { ...(campaign.vassals ?? {}) };
  let nextAlliances = normalizeFactionAlliances(campaign.factionAlliances);
  const eliminatedSet = new Set(campaign.eliminatedFactionIds ?? []);
  let pendingSurrender: PendingSurrenderEvent | null = campaign.pendingSurrender ?? null;

  let nextCrew = [...campaign.crew];
  let nextHealth = campaign.crewHealth ?? 100;
  if (nextHealth < 30 && nextCrew.length > 0) {
    const ranked = [...nextCrew].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'reserva' ? -1 : 1;
      return a.skill - b.skill;
    });
    const fallen = ranked[0];
    nextCrew = nextCrew.filter((member) => member.id !== fallen.id);
    const deathMsg = `Ciclo ${nextCycle}: a saúde da tripulação caiu abaixo de 30%. ${fallen.name} não sobreviveu.`;
    logbook.push(makeCampaignLog('tripulacao', deathMsg, campaign.gameTimeSeconds));
    announcements.push(deathMsg);
  }

  let nextWars: GalacticWarState[] = [];

  const cmd = campaign.factionCommand;
  const myFacId = campaign.chosenFactionId;
  const playerRenownInHome = campaign.factionRenown[myFacId] ?? 0;
  const isRank6Plus = playerRenownInHome >= HIGH_COMMISSIONER_MIN_RENOWN;
  const isSupreme = Boolean(
    cmd?.supremeCaptainFactionIds?.includes(myFacId) &&
      playerRenownInHome >= SUPREME_CAPTAIN_MIN_RENOWN
  );
  const shieldActive = isSupreme && cmd?.supremeShieldCycle === campaign.galacticCycle;
  const priorityEnemy = isSupreme ? cmd?.supremePriorityEnemyFactionId : null;
  let nextColonizeTarget = isSupreme ? cmd?.supremeColonizeSystemId ?? null : null;

  const graph = ensureGalaxyGraph();

  if (!campaign.galacticFederationActive) {
    const lastCaptureWinnerByLoser: Record<string, string> = {};
    const defeats: Array<{ winnerId: string; loserId: string; origin: 'nativa' | 'conjunta' }> = [];

    // Single-pass precomputed maps for the cycle war loop
    const powerByFaction = buildAllFactionsMilitaryPower({
      systemOwnerOverrides: ownerOverrides,
      planetOverrides,
    });
    const tensionAtCycleStart = buildTensionCache({
      systemOwnerOverrides: ownerOverrides,
      galacticWars: campaign.galacticWars,
      factionAlliances: nextAlliances,
      galacticFederationActive: false,
    });
    const crisisByFaction = new Map<string, number>();
    const ownedCountByFaction = new Map<string, number>();
    const conflictAcc = new Map<string, { sum: number; count: number }>();
    for (const s of graph.nonBhSystems) {
      const facId = tensionOwner(s, ownerOverrides);
      if (!facId) continue;
      ownedCountByFaction.set(facId, (ownedCountByFaction.get(facId) ?? 0) + 1);
      const reading = tensionAtCycleStart.get(s.id);
      const prevAcc = conflictAcc.get(facId);
      const lvl = reading?.level ?? s.conflictLevel ?? 1;
      if (prevAcc) {
        prevAcc.sum += lvl;
        prevAcc.count += 1;
      } else {
        conflictAcc.set(facId, { sum: lvl, count: 1 });
      }
    }
    for (const [facId, acc] of conflictAcc.entries()) {
      crisisByFaction.set(facId, acc.count > 0 ? Math.round((acc.sum / acc.count) * 10) / 10 : 0);
    }

    for (const war of campaign.galacticWars) {
      if (eliminatedSet.has(war.factionAId) || eliminatedSet.has(war.factionBId)) continue;
      if (
        nextVassals[war.factionAId]?.statute === 'colonia' ||
        nextVassals[war.factionAId]?.statute === 'servidao' ||
        nextVassals[war.factionBId]?.statute === 'colonia' ||
        nextVassals[war.factionBId]?.statute === 'servidao'
      ) {
        continue;
      }
      if (
        !areFactionsBordering(war.factionAId, war.factionBId, {
          systemOwnerOverrides: ownerOverrides,
          vassals: nextVassals,
          galacticFederationActive: false,
        })
      ) {
        const fA = FACTIONS_BY_ID[war.factionAId];
        const fB = FACTIONS_BY_ID[war.factionBId];
        const msg = `Fronteiras distantes: cessar-fogo assinado entre ${fA?.name ?? war.factionAId} e ${fB?.name ?? war.factionBId}.`;
        warHistory.unshift(makeWarLogEntry(nextCycle, 'batalha', msg));
        announcements.push(msg);
        continue;
      }

      const facA = FACTIONS_BY_ID[war.factionAId];
      const facB = FACTIONS_BY_ID[war.factionBId];
      if (!facA || !facB) continue;

      const rawPowerA = powerByFaction.get(war.factionAId) ?? 0;
      const rawPowerB = powerByFaction.get(war.factionBId) ?? 0;
      const crisisA = crisisByFaction.get(war.factionAId) ?? 0;
      const crisisB = crisisByFaction.get(war.factionBId) ?? 0;
      const powerA = Math.round(rawPowerA * getCrisisEffects(crisisA).militaryMult);
      const powerB = Math.round(rawPowerB * getCrisisEffects(crisisB).militaryMult);

      const chanceA = warAdvanceChance(powerA, powerB);
      const aAdvances = randomFn() < chanceA;
      const magnitude = 12 + Math.floor(randomFn() * 13); // 12..24 pts
      let delta = aAdvances ? magnitude : -magnitude;

      const currentCycles = (war.cyclesElapsed ?? 0) + 1;
      if (currentCycles >= 4) {
        const powerAdvantage = powerA >= powerB ? 25 : -25;
        delta += powerAdvantage;
      }

      // Defesa Orbital Tradicionalista reduz em 20% o avanço inimigo contra a facção do jogador
      if (
        (war.factionAId === myFacId || war.factionBId === myFacId) &&
        FACTIONS_BY_ID[myFacId]?.axis === 'Tradicionalistas'
      ) {
        const myIsA = war.factionAId === myFacId;
        if ((myIsA && delta < 0) || (!myIsA && delta > 0)) {
          delta = Math.round(delta * 0.8);
        }
      }

      // Diretiva de Capitão Supremo: foco ofensivo e bloqueio defensivo
      if (isSupreme && (war.factionAId === myFacId || war.factionBId === myFacId)) {
        const myIsA = war.factionAId === myFacId;
        const enemyId = myIsA ? war.factionBId : war.factionAId;
        if (priorityEnemy && enemyId === priorityEnemy) {
          delta += myIsA ? 10 : -10;
        }
        if (shieldActive) {
          if (myIsA && delta < 0) delta = 0;
          if (!myIsA && delta > 0) delta = 0;
        }
      }

      const advancerName = delta >= 0 ? facA?.name : facB?.name;
      const summary =
        delta === 0
          ? `Ciclo ${nextCycle}: Frota Capitânia bloqueou o avanço inimigo!`
          : `Ciclo ${nextCycle}: ${advancerName ?? 'Frente'} avançou decisivamente (${delta > 0 ? `+${delta}` : delta})`;

      const res = applyScoreAndResolveCapture(
        {
          ...war,
          cyclesElapsed: currentCycles >= 4 ? 0 : currentCycles,
          lastDelta: delta,
        },
        war.score + delta,
        nextCycle,
        campaign.gameTimeSeconds,
        ownerOverrides,
        planetOverrides,
        warHistory,
        logbook,
        announcements,
        summary
      );

      ownerOverrides = res.ownerOverrides;
      planetOverrides = res.planetOverrides;
      warHistory = res.warHistory;
      logbook = res.logbook;

      if (res.capturedEvent) {
        const { winnerId, loserId } = res.capturedEvent;
        nextConsecutiveDefeats[loserId] = (nextConsecutiveDefeats[loserId] ?? 0) + 1;
        nextConsecutiveDefeats[winnerId] = 0;
        lastCaptureWinnerByLoser[loserId] = winnerId;
        powerByFaction.set(winnerId, factionMilitaryPower(winnerId, { systemOwnerOverrides: ownerOverrides, planetOverrides }));
        powerByFaction.set(loserId, factionMilitaryPower(loserId, { systemOwnerOverrides: ownerOverrides, planetOverrides }));
        ownedCountByFaction.set(winnerId, (ownedCountByFaction.get(winnerId) ?? 0) + 1);
        ownedCountByFaction.set(loserId, Math.max(0, (ownedCountByFaction.get(loserId) ?? 1) - 1));
      }

      if (res.capitulated) {
        eliminatedSet.add(res.capitulated.loserId);
        defeats.push({
          winnerId: res.capitulated.winnerId,
          loserId: res.capitulated.loserId,
          origin: warOrigin(war),
        });
      }

      if (res.updatedWar && !eliminatedSet.has(res.updatedWar.factionAId) && !eliminatedSet.has(res.updatedWar.factionBId)) {
        const updated = res.updatedWar;
        if (res.capturedEvent) {
          const winnerCaps =
            res.capturedEvent.winnerId === updated.factionAId ? updated.capturesA : updated.capturesB;
          if (winnerCaps >= 2) {
            defeats.push({
              winnerId: res.capturedEvent.winnerId,
              loserId: res.capturedEvent.loserId,
              origin: warOrigin(war),
            });
          }
        }
        nextWars.push(updated);
      }
    }

    // Remove wars involving factions eliminated mid-cycle
    nextWars = nextWars.filter(
      (w) => !eliminatedSet.has(w.factionAId) && !eliminatedSet.has(w.factionBId)
    );

    const settledDefeats = new Set<string>();
    for (const defeat of defeats) {
      if (
        pendingSurrender?.loserFactionId === defeat.loserId &&
        pendingSurrender.winnerFactionId === defeat.winnerId
      ) {
        continue;
      }
      if (settledDefeats.has(defeat.loserId)) continue;
      settledDefeats.add(defeat.loserId);
      const winnerName = FACTIONS_BY_ID[defeat.winnerId]?.name ?? defeat.winnerId;
      const loserName = FACTIONS_BY_ID[defeat.loserId]?.name ?? defeat.loserId;
      const native = defeat.origin === 'nativa';
      const label = native ? 'nativa' : 'conjunta';
      if (!eliminatedSet.has(defeat.loserId) && !nextVassals[defeat.loserId]) {
        if (defeat.winnerId === myFacId && isRank6Plus) {
          if (!pendingSurrender) {
            pendingSurrender = {
              loserFactionId: defeat.loserId,
              winnerFactionId: defeat.winnerId,
              probabilityPct: 100,
              reason: 'Domínio militar: dois sistemas tomados nesta guerra.',
            };
            const msg = `Evento de Rendição: ${loserName} foi dominada por ${winnerName} na guerra ${label}. Escolha o estatuto.`;
            announcements.push(msg);
            logbook.push(makeCampaignLog('diplomacia', msg, campaign.gameTimeSeconds));
          }
        } else {
          const msg = `Domínio: ${winnerName} venceu a guerra ${label} e submeteu ${loserName}.`;
          announcements.push(msg);
          warHistory.unshift(makeWarLogEntry(nextCycle, 'captura', msg));
          logbook.push(makeCampaignLog('diplomacia', msg, campaign.gameTimeSeconds));
          const statute = chooseAiVassalStatute(defeat.winnerId);
          const vassalRes = applyVassalageStatute(
            {
              ...campaign,
              galacticCycle: nextCycle,
              galacticWars: nextWars,
              vassals: nextVassals,
              systemOwnerOverrides: ownerOverrides,
              planetOverrides,
              eliminatedFactionIds: Array.from(eliminatedSet),
              consecutiveDefeats: nextConsecutiveDefeats,
              warHistory,
              logbook,
              factionAlliances: nextAlliances,
            },
            defeat.loserId,
            defeat.winnerId,
            statute
          );
          nextVassals = vassalRes.nextCampaign.vassals ?? nextVassals;
          nextWars = vassalRes.nextCampaign.galacticWars;
          nextConsecutiveDefeats = vassalRes.nextCampaign.consecutiveDefeats ?? nextConsecutiveDefeats;
          warHistory = vassalRes.nextCampaign.warHistory;
          logbook = vassalRes.nextCampaign.logbook;
          announcements.push(vassalRes.message);
        }
      }
      if (native) {
        const stand = resolveAllyStandOnDefeat(
          defeat.loserId,
          defeat.winnerId,
          nextWars,
          nextAlliances,
          ownerOverrides,
          nextVassals,
          eliminatedSet,
          randomFn
        );
        nextWars = stand.wars;
        for (const note of stand.notes) {
          announcements.push(note);
          warHistory.unshift(makeWarLogEntry(nextCycle, 'batalha', note));
          logbook.push(makeCampaignLog('diplomacia', note, campaign.gameTimeSeconds));
        }
      }
    }

    // Surrender Evaluation after battles
    const surrenderCandidateSet = new Set<string>();
    for (const [facId, count] of Object.entries(nextConsecutiveDefeats)) {
      if (count >= 2) surrenderCandidateSet.add(facId);
    }
    for (const w of nextWars) {
      if ((ownedCountByFaction.get(w.factionAId) ?? 0) <= 2) {
        surrenderCandidateSet.add(w.factionAId);
      }
      if ((ownedCountByFaction.get(w.factionBId) ?? 0) <= 2) {
        surrenderCandidateSet.add(w.factionBId);
      }
    }

    for (const loserId of surrenderCandidateSet) {
      if (settledDefeats.has(loserId) || nextVassals[loserId] || eliminatedSet.has(loserId)) continue;
      if (pendingSurrender?.loserFactionId === loserId) continue;
      const warsAgainstLoser = nextWars.filter((w) => w.factionAId === loserId || w.factionBId === loserId);
      if (warsAgainstLoser.length === 0) continue;

      // Prefer the faction that last captured a system from loser; otherwise pick strongest opponent
      const preferredWinner = lastCaptureWinnerByLoser[loserId];
      const opponentIds = warsAgainstLoser.map((w) => (w.factionAId === loserId ? w.factionBId : w.factionAId));
      opponentIds.sort((a, b) => (powerByFaction.get(b) ?? 0) - (powerByFaction.get(a) ?? 0));
      const winnerId =
        preferredWinner && opponentIds.includes(preferredWinner) ? preferredWinner : opponentIds[0];

      const surr = computeSurrenderProbability(loserId, winnerId, {
        systemOwnerOverrides: ownerOverrides,
        planetOverrides,
        consecutiveDefeats: nextConsecutiveDefeats,
        vassals: nextVassals,
        eliminatedFactionIds: Array.from(eliminatedSet),
        galacticFederationActive: false,
      });

      if (surr.eligible && randomFn() * 100 < surr.probabilityPct) {
        if (winnerId === myFacId && isRank6Plus && !pendingSurrender) {
          pendingSurrender = {
            loserFactionId: loserId,
            winnerFactionId: winnerId,
            probabilityPct: surr.probabilityPct,
            reason: surr.reason,
          };
          const msg = `Evento de Rendição: ${FACTIONS_BY_ID[loserId]?.name ?? loserId} propôs rendição a ${FACTIONS_BY_ID[winnerId]?.name ?? winnerId}!`;
          announcements.push(msg);
          logbook.push(makeCampaignLog('diplomacia', msg, campaign.gameTimeSeconds));
        } else {
          const statute = chooseAiVassalStatute(winnerId);
          const vassalRes = applyVassalageStatute(
            {
              ...campaign,
              galacticCycle: nextCycle,
              galacticWars: nextWars,
              vassals: nextVassals,
              systemOwnerOverrides: ownerOverrides,
              planetOverrides,
              eliminatedFactionIds: Array.from(eliminatedSet),
              consecutiveDefeats: nextConsecutiveDefeats,
              warHistory,
              logbook,
            },
            loserId,
            winnerId,
            statute
          );
          nextVassals = vassalRes.nextCampaign.vassals ?? nextVassals;
          nextWars = vassalRes.nextCampaign.galacticWars;
          nextConsecutiveDefeats = vassalRes.nextCampaign.consecutiveDefeats ?? nextConsecutiveDefeats;
          warHistory = vassalRes.nextCampaign.warHistory;
          logbook = vassalRes.nextCampaign.logbook;
          announcements.push(vassalRes.message);
          const nativePair = warsAgainstLoser.some(
            (w) =>
              warOrigin(w) === 'nativa' &&
              ((w.factionAId === loserId && w.factionBId === winnerId) ||
                (w.factionBId === loserId && w.factionAId === winnerId))
          );
          if (nativePair) {
            const stand = resolveAllyStandOnDefeat(
              loserId,
              winnerId,
              nextWars,
              nextAlliances,
              ownerOverrides,
              nextVassals,
              eliminatedSet,
              randomFn
            );
            nextWars = stand.wars;
            for (const note of stand.notes) {
              announcements.push(note);
              warHistory.unshift(makeWarLogEntry(nextCycle, 'batalha', note));
              logbook.push(makeCampaignLog('diplomacia', note, campaign.gameTimeSeconds));
            }
          }
        }
      }
    }

    // Strip any wars involving eliminated factions or non-autonomous vassals after surrenders
    nextWars = nextWars.filter((w) => {
      if (eliminatedSet.has(w.factionAId) || eliminatedSet.has(w.factionBId)) return false;
      if (nextVassals[w.factionAId]?.statute === 'colonia' || nextVassals[w.factionAId]?.statute === 'servidao') {
        return false;
      }
      if (nextVassals[w.factionBId]?.statute === 'colonia' || nextVassals[w.factionBId]?.statute === 'servidao') {
        return false;
      }
      return true;
    });

    const activeWarKeys = new Set(nextWars.map((w) => w.id));

    // Autonomous hidden AI alliance formation between compatible non-warring factions
    if (randomFn() < 0.25) {
      const candidates = FACTIONS.filter(
        (f) => !eliminatedSet.has(f.id) && !nextVassals[f.id]
      );
      if (candidates.length >= 2) {
        const f1 = candidates[Math.floor(randomFn() * candidates.length)];
        const f2 = candidates.find(
          (c) =>
            c.id !== f1.id &&
            c.axis === f1.axis &&
            !(nextAlliances[f1.id] ?? []).includes(c.id) &&
            !activeWarKeys.has(makeWarId(f1.id, c.id))
        );
        if (f2) {
          nextAlliances = {
            ...nextAlliances,
            [f1.id]: [...(nextAlliances[f1.id] ?? []), f2.id],
            [f2.id]: [...(nextAlliances[f2.id] ?? []), f1.id],
          };
        }
      }
    }

    // Mesmo sem guerra nenhuma, uma fronteira vizinha pode abrir uma frente nova neste ciclo.
    const rootBySysId = new Map<string, string>();
    const rawOwnerBySysId = new Map<string, string>();
    for (const sys of graph.nonBhSystems) {
      const facId = tensionOwner(sys, ownerOverrides);
      if (!facId) continue;
      rawOwnerBySysId.set(sys.id, facId);
      rootBySysId.set(sys.id, getRootOverlordFactionId(facId, { vassals: nextVassals }));
    }
    const borderPairSet = new Set<string>();
    for (const [sysId, rawA] of rawOwnerBySysId.entries()) {
      const rootA = rootBySysId.get(sysId) ?? rawA;
      const neighbors = graph.border20ById.get(sysId);
      if (!neighbors) continue;
      for (const nId of neighbors) {
        const rawB = rawOwnerBySysId.get(nId);
        if (!rawB) continue;
        const rootB = rootBySysId.get(nId) ?? rawB;
        const setA = rawA === rootA ? [rawA] : [rawA, rootA];
        const setB = rawB === rootB ? [rawB] : [rawB, rootB];
        for (const a of setA) {
          for (const b of setB) {
            if (a !== b) {
              borderPairSet.add(a < b ? `${a}__${b}` : `${b}__${a}`);
            }
          }
        }
      }
    }
    const sharesBorder = (a: string, b: string) =>
      borderPairSet.has(a < b ? `${a}__${b}` : `${b}__${a}`);
    const busyFactions = new Set<string>();
    for (const w of nextWars) {
      busyFactions.add(w.factionAId);
      busyFactions.add(w.factionBId);
    }

    const sparkCandidates: Array<{ a: string; b: string; chance: number }> = [];
    for (let i = 0; i < FACTIONS.length; i++) {
      const fa = FACTIONS[i];
      if (eliminatedSet.has(fa.id)) continue;
      const vassalA = nextVassals[fa.id];
      if (vassalA?.statute === 'colonia' || vassalA?.statute === 'servidao') continue;
      const aBusy = busyFactions.has(fa.id);
      const aAllies = new Set(nextAlliances[fa.id] ?? []);
      for (let j = i + 1; j < FACTIONS.length; j++) {
        const fb = FACTIONS[j];
        if (eliminatedSet.has(fb.id) || fa.id === fb.id) continue;
        const vassalB = nextVassals[fb.id];
        if (vassalB?.statute === 'colonia' || vassalB?.statute === 'servidao') continue;
        if (vassalA?.overlordFactionId === fb.id || vassalB?.overlordFactionId === fa.id) continue;
        const pairKey = fa.id < fb.id ? `${fa.id}__${fb.id}` : `${fb.id}__${fa.id}`;
        if (activeWarKeys.has(`war_${pairKey}`) || nextWars.some((w) => w.id === `war_${pairKey}`)) {
          continue;
        }
        if (!sharesBorder(fa.id, fb.id)) continue;
        const allied = aAllies.has(fb.id);
        const bBusy = busyFactions.has(fb.id);
        const kind = allied ? 'ally' : aBusy || bBusy ? 'third' : 'peace';
        sparkCandidates.push({ a: fa.id, b: fb.id, chance: kinshipWarChance(fa.id, fb.id, kind) });
      }
    }
    if (sparkCandidates.length > 0) {
      const pick = sparkCandidates[Math.floor(randomFn() * sparkCandidates.length)];
      if (randomFn() < pick.chance) {
        const [aId, bId] = pick.a < pick.b ? [pick.a, pick.b] : [pick.b, pick.a];
        const nameA = FACTIONS_BY_ID[aId]?.name ?? aId;
        const nameB = FACTIONS_BY_ID[bId]?.name ?? bId;
        const sparkMsg = `Ciclo ${nextCycle}: a tensão na fronteira rompeu a paz. ${nameA} e ${nameB} entraram em guerra.`;
        nextWars.push({
          id: makeWarId(aId, bId),
          factionAId: aId,
          factionBId: bId,
          score: 50,
          cyclesElapsed: 0,
          capturesA: 0,
          capturesB: 0,
          origin: 'nativa',
          lastSummary: sparkMsg,
        });
        warHistory.unshift(makeWarLogEntry(nextCycle, 'batalha', sparkMsg));
        logbook.push(makeCampaignLog('diplomacia', sparkMsg, campaign.gameTimeSeconds));
        announcements.push(sparkMsg);
      }
    }
  }

  // Wild Space Expansion: Supreme Captain directive OR pick 1 faction neighboring an unclaimed Wild Space system
  if (!campaign.galacticFederationActive) {
    const ownerAtExpansion = new Map<string, string | null>();
    const wildSystems: StarSystemSummary[] = [];
    for (const s of graph.nonBhSystems) {
      const facId = tensionOwner(s, ownerOverrides);
      ownerAtExpansion.set(s.id, facId);
      if (facId === null) wildSystems.push(s);
    }

    if (wildSystems.length > 0) {
      const directedTarget = nextColonizeTarget
        ? wildSystems.find((w) => w.id === nextColonizeTarget)
        : undefined;

      if (directedTarget && getFactionOwnedSystems(myFacId, { systemOwnerOverrides: ownerOverrides }).length > 0) {
        const rawWild = getSystemSummaryById(directedTarget.id) ?? directedTarget;
        const col = colonizeSystemForFaction(rawWild, myFacId, ownerOverrides, planetOverrides);
        ownerOverrides = col.nextOwnerOverrides;
        planetOverrides = col.nextPlanetOverrides;
        nextColonizeTarget = null;
        const fac = FACTIONS_BY_ID[myFacId];
        const msg = `Ciclo ${nextCycle}: Sob diretiva do Capitão Supremo, ${fac?.name ?? myFacId} colonizou ${rawWild.name}!`;
        warHistory.unshift(makeWarLogEntry(nextCycle, 'colonizacao', msg));
        warHistory = warHistory.slice(0, 60);
        logbook.push(makeCampaignLog('diplomacia', msg, campaign.gameTimeSeconds));
        announcements.push(msg);
      } else {
        const bestWildForFaction = new Map<string, { wildSys: StarSystemSummary; dist: number }>();
        for (const w of wildSystems) {
          const nearList = graph.wild28ById.get(w.id);
          if (!nearList) continue;
          for (const n of nearList) {
            const facId = ownerAtExpansion.get(n.sys.id);
            if (!facId || eliminatedSet.has(facId) || nextVassals[facId]?.statute === 'servidao') continue;
            const prevBest = bestWildForFaction.get(facId);
            if (!prevBest || n.dist < prevBest.dist) {
              bestWildForFaction.set(facId, { wildSys: w, dist: n.dist });
            }
          }
        }
        const candidateExpansions = Array.from(bestWildForFaction.entries()).map(([factionId, row]) => ({
          factionId,
          wildSys: row.wildSys,
          dist: row.dist,
        }));

        if (candidateExpansions.length > 0) {
          const picked = candidateExpansions[Math.floor(randomFn() * candidateExpansions.length)];
          const rawWild = getSystemSummaryById(picked.wildSys.id) ?? picked.wildSys;
          const col = colonizeSystemForFaction(rawWild, picked.factionId, ownerOverrides, planetOverrides);
          ownerOverrides = col.nextOwnerOverrides;
          planetOverrides = col.nextPlanetOverrides;

          const fac = FACTIONS_BY_ID[picked.factionId];
          const msg = `Ciclo ${nextCycle}: ${fac?.name ?? picked.factionId} conquistou e colonizou o sistema selvagem ${rawWild.name}!`;
          warHistory.unshift(makeWarLogEntry(nextCycle, 'colonizacao', msg));
          warHistory = warHistory.slice(0, 60);
          logbook.push(makeCampaignLog('diplomacia', msg, campaign.gameTimeSeconds));
          announcements.push(msg);
        }
      }
    }
  }

  const drafted: PlayerCampaignState = {
    ...campaign,
    galacticCycle: nextCycle,
    cycleElapsedSec: 0,
    galacticWars: nextWars,
    activeWars: syncActiveWarsMap(nextWars),
    factionAlliances: nextAlliances,
    vassals: nextVassals,
    eliminatedFactionIds: Array.from(eliminatedSet),
    consecutiveDefeats: nextConsecutiveDefeats,
    pendingSurrender,
    crew: nextCrew,
    crewHealth: nextHealth,
    systemOwnerOverrides: ownerOverrides,
    planetOverrides,
    warHistory: warHistory.slice(0, 60),
    logbook: logbook.length > 200 ? logbook.slice(-200) : logbook,
    ...(cmd
      ? {
          factionCommand: {
            ...cmd,
            supremeColonizeSystemId: nextColonizeTarget,
          },
        }
      : {}),
  };
  const charged = applyFactionVaultFee(drafted, nextCycle);
  if (charged.announcement) announcements.push(charged.announcement);

  return {
    nextCampaign: charged.state,
    announcements,
  };
}

