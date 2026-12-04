import type {
  FactionCommandState,
  LogEntry,
  PlanetData,
  PlayerCampaignState,
  Rank3ResourceCollectionState,
  Rank3WarAbilityChoice,
  ResourceCargoRecord,
  ResourceDef,
  StarSystemFull,
  StarSystemSummary,
} from '../types/game';
import { FACTIONS, FACTIONS_BY_ID, FACTION_AXIS_META } from '../data/lifeforms';
import { HULLS_BY_ID, RESOURCES, RESOURCES_BY_ID } from '../data/items';
import { generateSolarSystem, getSystemSummaryById, KNOWN_GALAXY_SYSTEMS } from '../data/universe';
import {
  advanceGalacticCycle,
  applyWarMissionProgressToWars,
  areFactionsBordering,
  buildAllFactionsCrisisIndex,
  buildAllFactionsMilitaryPower,
  buildAllFactionsOwnedSystemCounts,
  buildGalacticWarsFromActiveMap,
  computeSurrenderProbability,
  factionMilitaryPower,
  getEffectiveSystemSummary,
  getFactionCrisisIndex,
  getFactionOwnedSystems,
  makeWarLogEntry,
  normalizeFactionAlliances,
  SUPREME_CAPTAIN_MIN_RENOWN,
  syncActiveWarsMap,
  WILD_SYSTEM_SENTINEL,
} from './galacticWar';
import {
  computeCrewBonuses,
  computeCrewEquipmentMaintenance,
  computeShipDerivedStats,
  computeShipTechLevel,
  compartmentUsed,
} from './combat';
import { normalizeFactionVault } from './factionVault';

export interface FactionRankDef {
  rank: number; // 0..7
  title: string;
  minRenown: number;
  defenseBonusPct: number;
  defenseShipCount: number;
  cycleSalary: number;
  tributePerSystem: number;
  missionCommissionPct: number;
  scanBountyCredits: number;
  killBountyPct: number;
  tacticalSummary: string;
  economySummary: string;
}

export const FACTION_RANKS: FactionRankDef[] = [
  {
    rank: 0,
    title: 'Civil / Sem Patente',
    minRenown: -9999,
    defenseBonusPct: 0,
    defenseShipCount: 0,
    cycleSalary: 0,
    tributePerSystem: 0,
    missionCommissionPct: 0,
    scanBountyCredits: 0,
    killBountyPct: 0,
    tacticalSummary: 'Sem autoridade militar na facção.',
    economySummary: 'Sem soldo ou tributo territorial.',
  },
  {
    rank: 1,
    title: 'Recruta',
    minRenown: 20,
    defenseBonusPct: 0,
    defenseShipCount: 0,
    cycleSalary: 60,
    tributePerSystem: 0,
    missionCommissionPct: 5,
    scanBountyCredits: 0,
    killBountyPct: 0,
    tacticalSummary: 'Licença automática de extração + acesso ao Esforço de Guerra.',
    economySummary: 'Soldo de 60 cr/ciclo + 5% comissão em missões da facção.',
  },
  {
    rank: 2,
    title: 'Oficial de Campo',
    minRenown: 50,
    defenseBonusPct: 10,
    defenseShipCount: 1,
    cycleSalary: 140,
    tributePerSystem: 0,
    missionCommissionPct: 10,
    scanBountyCredits: 40,
    killBountyPct: 15,
    tacticalSummary: 'Botão em combate: Chamar Defesa Planetária (+10% em Ataque, Escudo e Defesa; 1 nave aliada).',
    economySummary: 'Soldo de 140 cr/ciclo + +15% prêmio de abate no território.',
  },
  {
    rank: 3,
    title: 'Capitão de Esquadrão',
    minRenown: 100,
    defenseBonusPct: 20,
    defenseShipCount: 2,
    cycleSalary: 280,
    tributePerSystem: 0,
    missionCommissionPct: 15,
    scanBountyCredits: 65,
    killBountyPct: 25,
    tacticalSummary: 'Defesa Planetária +20% (2 naves) + Escolha Patente 3: Esquadrão (+1%×nível, até 3 naves) ou Coleta Estratégica.',
    economySummary: 'Soldo de 280 cr/ciclo + bônus de Esquadrão ou coleta de recursos raros/épicos/lendários nos sistemas da facção.',
  },
  {
    rank: 4,
    title: 'Comandante de Setor',
    minRenown: 180,
    defenseBonusPct: 30,
    defenseShipCount: 2,
    cycleSalary: 480,
    tributePerSystem: 15,
    missionCommissionPct: 22,
    scanBountyCredits: 110,
    killBountyPct: 35,
    tacticalSummary: 'Defesa Planetária +30% + Scanner do Sistema Solar no Mapa Galáctico (varredura remota e recursos dos planetas da sua facção).',
    economySummary: 'Soldo 480 cr + 15 cr/sistema + 110 cr por planeta escaneado.',
  },
  {
    rank: 5,
    title: 'Almirante de Frota',
    minRenown: 300,
    defenseBonusPct: 40,
    defenseShipCount: 3,
    cycleSalary: 780,
    tributePerSystem: 30,
    missionCommissionPct: 30,
    scanBountyCredits: 150,
    killBountyPct: 50,
    tacticalSummary: 'Defesa Planetária +40% (3 naves) + Ordenar Ofensiva na Guerra Galáctica (1x por ciclo).',
    economySummary: 'Soldo 780 cr + 30 cr/sistema + +50% recompensa de abate em território.',
  },
  {
    rank: 6,
    title: 'Alto Comissário',
    minRenown: 450,
    defenseBonusPct: 50,
    defenseShipCount: 3,
    cycleSalary: 1150,
    tributePerSystem: 50,
    missionCommissionPct: 40,
    scanBountyCredits: 200,
    killBountyPct: 65,
    tacticalSummary:
      'Defesa Planetária +50% + Diplomacia Executiva, Aliança de Guerra (Rep. 300+), Estatuto de Vassalagem e Decreto Supremo.',
    economySummary: 'Soldo 1.150 cr + 50 cr/sistema + tributo de facções vassalas.',
  },
  {
    rank: 7,
    title: 'Capitão Supremo',
    minRenown: SUPREME_CAPTAIN_MIN_RENOWN,
    defenseBonusPct: 60,
    defenseShipCount: 4,
    cycleSalary: 1650,
    tributePerSystem: 85,
    missionCommissionPct: 55,
    scanBountyCredits: 260,
    killBountyPct: 85,
    tacticalSummary: 'Defesa Planetária +60% (4 naves) + Comando Supremo (escolher colonização, frente prioritária e bloqueio defensivo).',
    economySummary: 'Soldo 1.650 cr + Tributo Pleno (85 cr/sistema + recursos estratégicos por ciclo).',
  },
];

export function emptyFactionCommand(): FactionCommandState {
  return {
    supremeCaptainFactionIds: [],
    activePatrol: null,
    rank3Choice: null,
    squadronShipUids: [],
    resourceCollection: null,
    supremeColonizeSystemId: null,
    supremePriorityEnemyFactionId: null,
    totalTributeEarned: 0,
  };
}

export function normalizeFactionCommand(raw: unknown): FactionCommandState {
  if (!raw || typeof raw !== 'object') return emptyFactionCommand();
  const obj = raw as Partial<FactionCommandState>;
  const supremeCaptainFactionIds = Array.isArray(obj.supremeCaptainFactionIds)
    ? obj.supremeCaptainFactionIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
    : [];
  const rawPatrol = obj.activePatrol;
  const activePatrol =
    rawPatrol &&
    typeof rawPatrol === 'object' &&
    typeof rawPatrol.shipUid === 'string' &&
    typeof rawPatrol.targetSystemId === 'string' &&
    typeof rawPatrol.factionId === 'string'
      ? {
          shipUid: rawPatrol.shipUid,
          shipName: typeof rawPatrol.shipName === 'string' ? rawPatrol.shipName : 'Nave de Escolta',
          targetSystemId: rawPatrol.targetSystemId,
          targetSystemName:
            typeof rawPatrol.targetSystemName === 'string' ? rawPatrol.targetSystemName : 'Setor',
          startedCycle: Number.isFinite(rawPatrol.startedCycle) ? Number(rawPatrol.startedCycle) : 1,
          factionId: rawPatrol.factionId,
        }
      : null;

  const rank3Choice: Rank3WarAbilityChoice | null =
    obj.rank3Choice === 'esquadrao' || obj.rank3Choice === 'coleta' ? obj.rank3Choice : null;
  const squadronShipUids = Array.isArray(obj.squadronShipUids)
    ? Array.from(new Set(obj.squadronShipUids.filter((id): id is string => typeof id === 'string' && id.length > 0))).slice(0, 3)
    : [];
  const rawCol = obj.resourceCollection;
  const resourceCollection: Rank3ResourceCollectionState | null =
    rawCol &&
    typeof rawCol === 'object' &&
    typeof rawCol.resourceId === 'string' &&
    rawCol.resourceId.length > 0 &&
    Array.isArray(rawCol.shipUids)
      ? {
          resourceId: rawCol.resourceId,
          shipUids: Array.from(
            new Set(rawCol.shipUids.filter((id): id is string => typeof id === 'string' && id.length > 0))
          ).slice(0, 3),
          factionId: typeof rawCol.factionId === 'string' ? rawCol.factionId : '',
        }
      : null;

  return {
    supremeCaptainFactionIds,
    lastOffensiveCycle: Number.isFinite(obj.lastOffensiveCycle) ? Number(obj.lastOffensiveCycle) : undefined,
    lastDiplomacyCycle: Number.isFinite(obj.lastDiplomacyCycle) ? Number(obj.lastDiplomacyCycle) : undefined,
    activePatrol,
    rank3Choice,
    squadronShipUids,
    resourceCollection,
    supremeColonizeSystemId:
      typeof obj.supremeColonizeSystemId === 'string' && obj.supremeColonizeSystemId
        ? obj.supremeColonizeSystemId
        : null,
    supremePriorityEnemyFactionId:
      typeof obj.supremePriorityEnemyFactionId === 'string' && obj.supremePriorityEnemyFactionId
        ? obj.supremePriorityEnemyFactionId
        : null,
    supremeShieldCycle: Number.isFinite(obj.supremeShieldCycle) ? Number(obj.supremeShieldCycle) : undefined,
    totalTributeEarned: Number.isFinite(obj.totalTributeEarned) ? Number(obj.totalTributeEarned) : 0,
  };
}

export interface PlayerFactionRankInfo {
  factionId: string;
  renown: number;
  current: FactionRankDef;
  next: FactionRankDef | null;
  progressPct: number;
  ownedSystemsCount: number;
  expectedCycleIncome: number;
  milestoneMet: boolean;
  coloniesFounded: number;
  missionsCompleted: number;
  isSupremeCaptain: boolean;
  canClaimSupreme: boolean;
}

export function getAscensionMilestoneStatus(
  campaign: PlayerCampaignState,
  factionId: string
): { met: boolean; coloniesFounded: number; missionsCompleted: number } {
  const coloniesFounded = Object.values(campaign.planetOverrides ?? {}).filter(
    (ov) => ov?.colonizedByPlayer && (!ov.factionId || ov.factionId === factionId)
  ).length;
  const missionsCompleted = (campaign.missions ?? []).filter(
    (m) => m.status === 'finalizada' && m.issuerFactionId === factionId
  ).length;
  return {
    met: coloniesFounded >= 1 || missionsCompleted >= 3,
    coloniesFounded,
    missionsCompleted,
  };
}

export function getPlayerFactionRank(
  campaign: PlayerCampaignState,
  factionId: string = campaign.chosenFactionId
): PlayerFactionRankInfo {
  const renown = campaign.factionRenown[factionId] ?? 0;
  const cmd = normalizeFactionCommand(campaign.factionCommand);
  const claimedSupreme = cmd.supremeCaptainFactionIds.includes(factionId) && renown >= FACTION_RANKS[7].minRenown;
  const milestone = getAscensionMilestoneStatus(campaign, factionId);

  let current = FACTION_RANKS[0];
  for (const r of FACTION_RANKS) {
    if (r.rank === 7) {
      if (claimedSupreme) current = r;
    } else if (renown >= r.minRenown) {
      current = r;
    }
  }

  const next = FACTION_RANKS.find((r) => r.rank === current.rank + 1) ?? null;
  let progressPct = 100;
  if (next) {
    const floor = current.rank === 0 ? 0 : current.minRenown;
    const span = Math.max(1, next.minRenown - floor);
    progressPct = Math.max(0, Math.min(100, Math.round(((renown - floor) / span) * 100)));
  }

  const ownedSystemsCount = getFactionOwnedSystems(factionId, campaign).length;
  const expectedCycleIncome = current.cycleSalary + current.tributePerSystem * ownedSystemsCount;
  const canClaimSupreme = !claimedSupreme && renown >= FACTION_RANKS[7].minRenown && milestone.met;
  const facAxis = FACTIONS_BY_ID[factionId]?.axis;
  const orbitalAxisBonus =
    factionId === campaign.chosenFactionId && facAxis
      ? FACTION_AXIS_META[facAxis]?.orbitalDefenseBonusPct ?? 0
      : 0;
  const effectiveCurrent =
    orbitalAxisBonus > 0
      ? { ...current, defenseBonusPct: current.defenseBonusPct + orbitalAxisBonus }
      : current;

  return {
    factionId,
    renown,
    current: effectiveCurrent,
    next,
    progressPct,
    ownedSystemsCount,
    expectedCycleIncome,
    milestoneMet: milestone.met,
    coloniesFounded: milestone.coloniesFounded,
    missionsCompleted: milestone.missionsCompleted,
    isSupremeCaptain: effectiveCurrent.rank === 7,
    canClaimSupreme,
  };
}

function makeRankLog(
  category: LogEntry['category'],
  text: string,
  timestamp: number
): LogEntry {
  return {
    id: `log_rank_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
    category,
    text,
  };
}

export function claimSupremeCaptaincy(campaign: PlayerCampaignState): {
  ok: boolean;
  state: PlayerCampaignState;
  message: string;
} {
  const info = getPlayerFactionRank(campaign);
  if (info.isSupremeCaptain) {
    return { ok: false, state: campaign, message: 'Você já ocupa o posto de Capitão Supremo.' };
  }
  if (info.renown < FACTION_RANKS[7].minRenown) {
    return {
      ok: false,
      state: campaign,
      message: `São necessários ${FACTION_RANKS[7].minRenown} pontos de Reputação na facção.`,
    };
  }
  if (!info.milestoneMet) {
    return {
      ok: false,
      state: campaign,
      message: 'Cumpra o marco de ascensão: funde 1 colônia ou conclua 3 missões pela facção.',
    };
  }

  const cmd = normalizeFactionCommand(campaign.factionCommand);
  const facName = FACTIONS_BY_ID[info.factionId]?.name ?? info.factionId;
  const nextCmd: FactionCommandState = {
    ...cmd,
    supremeCaptainFactionIds: Array.from(new Set([...cmd.supremeCaptainFactionIds, info.factionId])),
  };
  const msg = `Ascensão Histórica! Você foi nomeado Capitão Supremo de ${facName}!`;

  return {
    ok: true,
    message: msg,
    state: {
      ...campaign,
      factionCommand: nextCmd,
      warHistory: [
        makeWarLogEntry(campaign.galacticCycle, 'batalha', msg),
        ...campaign.warHistory,
      ].slice(0, 60),
      logbook: [...campaign.logbook, makeRankLog('diplomacia', msg, campaign.gameTimeSeconds)],
    },
  };
}

export function donateResourceToWarEffort(
  campaign: PlayerCampaignState,
  resourceId: string,
  qty: number
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const rankInfo = getPlayerFactionRank(campaign);
  if (rankInfo.current.rank < 1) {
    return {
      ok: false,
      state: campaign,
      message: 'Alcance Patente 1 (Recruta · 20 Reputação) para contribuir ao Esforço de Guerra.',
    };
  }
  const row = campaign.cargo.find((c) => c.resourceId === resourceId);
  const resDef = RESOURCES_BY_ID[resourceId];
  const amount = Math.min(row?.qty ?? 0, Math.max(1, Math.floor(qty)));
  if (!row || !resDef || amount <= 0) {
    return { ok: false, state: campaign, message: 'Recurso indisponível no compartimento.' };
  }

  const rarityValue =
    resDef.rarity === 'lendário'
      ? 14
      : resDef.rarity === 'épico'
        ? 10
        : resDef.rarity === 'raro'
          ? 7
          : resDef.rarity === 'incomum'
            ? 4
            : 2;
  const renownGain = Math.max(2, Math.round(amount * rarityValue * 0.65));
  const nextCargo = campaign.cargo
    .map((c) => (c.resourceId === resourceId ? { ...c, qty: c.qty - amount } : c))
    .filter((c) => c.qty > 0);

  const facId = campaign.chosenFactionId;
  const facName = FACTIONS_BY_ID[facId]?.name ?? facId;
  let nextState: PlayerCampaignState = {
    ...campaign,
    cargo: nextCargo,
    factionRenown: {
      ...campaign.factionRenown,
      [facId]: (campaign.factionRenown[facId] ?? 0) + renownGain,
    },
    logbook: [
      ...campaign.logbook,
      makeRankLog(
        'diplomacia',
        `Esforço de Guerra (${facName}): doados ${amount}× ${resDef.name} (+${renownGain} Reputação).`,
        campaign.gameTimeSeconds
      ),
    ],
  };

  // Small boost to one active war of chosen faction if donating strategic cargo
  const myWar = nextState.galacticWars.find(
    (w) => w.factionAId === facId || w.factionBId === facId
  );
  if (myWar) {
    const enemyId = myWar.factionAId === facId ? myWar.factionBId : myWar.factionAId;
    const pts = Math.max(1, Math.min(6, Math.round((amount * rarityValue) / 14)));
    nextState = applyWarMissionProgressToWars(
      nextState,
      facId,
      enemyId,
      pts,
      `Suprimentos entregues ao Esforço de Guerra de ${facName} (+${pts} na frente).`
    ).nextCampaign;
  }

  return {
    ok: true,
    state: nextState,
    message: `Doados ${amount}× ${resDef.name} para ${facName}: +${renownGain} Reputação!`,
  };
}

export function dispatchReserveShipPatrol(
  campaign: PlayerCampaignState,
  shipUid: string,
  targetSystemId: string
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const rankInfo = getPlayerFactionRank(campaign);
  if (rankInfo.current.rank < 3) {
    return {
      ok: false,
      state: campaign,
      message: 'Requer Patente 3 (Capitão de Esquadrão · 100 Reputação) para despachar frota secundária.',
    };
  }
  const cmd = normalizeFactionCommand(campaign.factionCommand);
  if (cmd.activePatrol) {
    return {
      ok: false,
      state: campaign,
      message: `A nave ${cmd.activePatrol.shipName} já está em patrulha até o fim deste ciclo.`,
    };
  }
  if (shipUid === campaign.activeShipUid) {
    return { ok: false, state: campaign, message: 'Escolha uma nave reserva, não a nave que você pilota.' };
  }
  const ship = campaign.ships.find((s) => s.uid === shipUid);
  if (!ship) {
    return { ok: false, state: campaign, message: 'Nave reserva não encontrada na frota.' };
  }
  const rawSys = getSystemSummaryById(targetSystemId);
  if (!rawSys) {
    return { ok: false, state: campaign, message: 'Sistema de patrulha inválido.' };
  }
  const sys = getEffectiveSystemSummary(rawSys, campaign);
  const facId = campaign.chosenFactionId;

  const nextCmd: FactionCommandState = {
    ...cmd,
    activePatrol: {
      shipUid: ship.uid,
      shipName: ship.customName,
      targetSystemId: sys.id,
      targetSystemName: sys.name,
      startedCycle: campaign.galacticCycle,
      factionId: facId,
    },
  };

  return {
    ok: true,
    message: `${ship.customName} despachada em patrulha para ${sys.name}. Retornará no próximo ciclo!`,
    state: {
      ...campaign,
      factionCommand: nextCmd,
      logbook: [
        ...campaign.logbook,
        makeRankLog(
          'viagem',
          `Frota Secundária: ${ship.customName} enviada em patrulha tática para ${sys.name}.`,
          campaign.gameTimeSeconds
        ),
      ],
    },
  };
}

const STRATEGIC_RARITIES = new Set<ResourceDef['rarity']>(['raro', 'épico', 'lendário']);
const RARITY_SORT_ORDER: Record<ResourceDef['rarity'], number> = {
  lendário: 0,
  épico: 1,
  raro: 2,
  incomum: 3,
  comum: 4,
};

export function getRank3CollectibleResources(
  campaign: PlayerCampaignState,
  factionId: string = campaign.chosenFactionId
): Array<{ resource: ResourceDef; planetCount: number }> {
  const ownedSystems = getFactionOwnedSystems(factionId, campaign);
  const planetSets = new Map<string, Set<string>>();

  for (const sysSummary of ownedSystems) {
    const full = generateSolarSystem(sysSummary);
    for (const planet of full.planets) {
      const lv = campaign.planetOverrides?.[planet.id]?.level ?? planet.level;
      if (lv < 0) continue;
      for (const dep of planet.deposits) {
        const res = RESOURCES_BY_ID[dep.resourceId];
        if (!res || !STRATEGIC_RARITIES.has(res.rarity)) continue;
        let set = planetSets.get(res.id);
        if (!set) {
          set = new Set<string>();
          planetSets.set(res.id, set);
        }
        set.add(planet.id);
      }
    }
  }

  return RESOURCES.filter((r) => STRATEGIC_RARITIES.has(r.rarity))
    .map((resource) => ({
      resource,
      planetCount: planetSets.get(resource.id)?.size ?? 0,
    }))
    .sort((a, b) => {
      if ((b.planetCount > 0 ? 1 : 0) !== (a.planetCount > 0 ? 1 : 0)) {
        return (b.planetCount > 0 ? 1 : 0) - (a.planetCount > 0 ? 1 : 0);
      }
      if (b.planetCount !== a.planetCount) return b.planetCount - a.planetCount;
      const ra = RARITY_SORT_ORDER[a.resource.rarity] ?? 9;
      const rb = RARITY_SORT_ORDER[b.resource.rarity] ?? 9;
      if (ra !== rb) return ra - rb;
      return a.resource.name.localeCompare(b.resource.name, 'pt-BR');
    });
}

export function chooseRank3WarMode(
  campaign: PlayerCampaignState,
  mode: Rank3WarAbilityChoice
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const rankInfo = getPlayerFactionRank(campaign);
  if (rankInfo.current.rank < 3) {
    return {
      ok: false,
      state: campaign,
      message: 'Requer Patente 3 (Capitão de Esquadrão · 100 Reputação).',
    };
  }
  const cmd = normalizeFactionCommand(campaign.factionCommand);
  const nextCmd: FactionCommandState = {
    ...cmd,
    rank3Choice: mode,
  };
  const label =
    mode === 'esquadrao'
      ? 'Modo de Patente 3 definido para Esquadrão de Escolta (até 3 naves seguindo você).'
      : 'Modo de Patente 3 definido para Coleta Estratégica de Recursos nos sistemas da facção.';
  return {
    ok: true,
    message: label,
    state: {
      ...campaign,
      factionCommand: nextCmd,
    },
  };
}

export function toggleSquadronShip(
  campaign: PlayerCampaignState,
  shipUid: string
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const rankInfo = getPlayerFactionRank(campaign);
  if (rankInfo.current.rank < 3) {
    return {
      ok: false,
      state: campaign,
      message: 'Requer Patente 3 (Capitão de Esquadrão · 100 Reputação).',
    };
  }
  if (shipUid === campaign.activeShipUid) {
    return { ok: false, state: campaign, message: 'A nave que você pilota já lidera o esquadrão.' };
  }
  const ship = campaign.ships.find((s) => s.uid === shipUid);
  if (!ship) {
    return { ok: false, state: campaign, message: 'Nave reserva não encontrada.' };
  }
  const cmd = normalizeFactionCommand(campaign.factionCommand);
  if (cmd.activePatrol?.shipUid === shipUid) {
    return { ok: false, state: campaign, message: 'Esta nave está finalizando uma patrulha neste ciclo.' };
  }

  const currentList = (cmd.squadronShipUids ?? []).filter(
    (id) => id !== campaign.activeShipUid && campaign.ships.some((s) => s.uid === id)
  );
  const exists = currentList.includes(shipUid);
  let nextList: string[];
  if (exists) {
    nextList = currentList.filter((id) => id !== shipUid);
  } else {
    if (currentList.length >= 3) {
      return {
        ok: false,
        state: campaign,
        message: 'O Esquadrão comporta no máximo 3 naves vinculadas.',
      };
    }
    nextList = [...currentList, shipUid];
  }

  const nextCollection = cmd.resourceCollection
    ? {
        ...cmd.resourceCollection,
        shipUids: cmd.resourceCollection.shipUids.filter((id) => !nextList.includes(id)),
      }
    : null;

  const shipLv = computeShipTechLevel(ship);
  const hullName = HULLS_BY_ID[ship.hullId]?.name ?? ship.hullId;
  return {
    ok: true,
    message: exists
      ? `${ship.customName} removida do Esquadrão.`
      : `${ship.customName} (${hullName}) vinculada ao Esquadrão: +${shipLv}% em Ataque e Escudo!`,
    state: {
      ...campaign,
      factionCommand: {
        ...cmd,
        rank3Choice: 'esquadrao',
        squadronShipUids: nextList,
        resourceCollection: nextCollection && nextCollection.shipUids.length > 0 ? nextCollection : null,
      },
    },
  };
}

export function configureResourceCollection(
  campaign: PlayerCampaignState,
  shipUids: string[],
  resourceId: string
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const rankInfo = getPlayerFactionRank(campaign);
  if (rankInfo.current.rank < 3) {
    return {
      ok: false,
      state: campaign,
      message: 'Requer Patente 3 (Capitão de Esquadrão · 100 Reputação).',
    };
  }
  const resDef = RESOURCES_BY_ID[resourceId];
  if (!resDef || !STRATEGIC_RARITIES.has(resDef.rarity)) {
    return {
      ok: false,
      state: campaign,
      message: 'Escolha 1 recurso raro, épico ou lendário para a coleta da facção.',
    };
  }
  const cmd = normalizeFactionCommand(campaign.factionCommand);
  const validUids = Array.from(
    new Set(
      shipUids.filter(
        (id) =>
          id !== campaign.activeShipUid &&
          id !== cmd.activePatrol?.shipUid &&
          campaign.ships.some((s) => s.uid === id)
      )
    )
  ).slice(0, 3);

  const nextSquadron = (cmd.squadronShipUids ?? []).filter((id) => !validUids.includes(id));
  const nextCollection: Rank3ResourceCollectionState | null =
    validUids.length > 0
      ? {
          resourceId,
          shipUids: validUids,
          factionId: campaign.chosenFactionId,
        }
      : {
          resourceId,
          shipUids: [],
          factionId: campaign.chosenFactionId,
        };

  const divisor = validUids.length >= 3 ? 1 : validUids.length === 2 ? 2 : 3;
  const planetCount =
    getRank3CollectibleResources(campaign, campaign.chosenFactionId).find((r) => r.resource.id === resourceId)
      ?.planetCount ?? 0;
  const estYield = validUids.length > 0 ? Math.floor(planetCount / divisor) : 0;

  return {
    ok: true,
    message:
      validUids.length > 0
        ? `Coleta Estratégica configurada: ${validUids.length} nave(s) buscando ${resDef.name} (${estYield} un./ciclo).`
        : `Alvo de coleta alterado para ${resDef.name}. Vincule 1 a 3 naves reservas para iniciar a coleta.`,
    state: {
      ...campaign,
      factionCommand: {
        ...cmd,
        rank3Choice: 'coleta',
        squadronShipUids: nextSquadron,
        resourceCollection: nextCollection,
      },
    },
  };
}

export function orderCoordinatedOffensive(
  campaign: PlayerCampaignState,
  warId: string
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const rankInfo = getPlayerFactionRank(campaign);
  if (rankInfo.current.rank < 5) {
    return {
      ok: false,
      state: campaign,
      message: 'Requer Patente 5 (Almirante de Frota · 300 Reputação).',
    };
  }
  const cmd = normalizeFactionCommand(campaign.factionCommand);
  if (cmd.lastOffensiveCycle === campaign.galacticCycle) {
    return {
      ok: false,
      state: campaign,
      message: 'Você já ordenou uma Ofensiva Coordenada neste ciclo galáctico.',
    };
  }
  const facId = campaign.chosenFactionId;
  const war = campaign.galacticWars.find(
    (w) => w.id === warId && (w.factionAId === facId || w.factionBId === facId)
  );
  if (!war) {
    return { ok: false, state: campaign, message: 'Frente de guerra não encontrada.' };
  }
  const cost = 600;
  if (campaign.credits < cost) {
    return { ok: false, state: campaign, message: `São necessários ${cost} créditos para mobilizar a ofensiva.` };
  }

  const enemyId = war.factionAId === facId ? war.factionBId : war.factionAId;
  const facName = FACTIONS_BY_ID[facId]?.name ?? facId;
  const enemyName = FACTIONS_BY_ID[enemyId]?.name ?? enemyId;
  const pushPts = rankInfo.current.rank >= 7 ? 20 : 15;

  const afterWar = applyWarMissionProgressToWars(
    {
      ...campaign,
      credits: campaign.credits - cost,
      factionCommand: { ...cmd, lastOffensiveCycle: campaign.galacticCycle },
    },
    facId,
    enemyId,
    pushPts,
    `Almirantado: ${facName} lançou ofensiva coordenada contra ${enemyName} (+${pushPts} pts)!`
  );

  return {
    ok: true,
    state: afterWar.nextCampaign,
    message: `Ofensiva Coordenada executada contra ${enemyName}: +${pushPts} pontos na frente!`,
  };
}

export function executeExecutiveDiplomacy(
  campaign: PlayerCampaignState,
  action: 'ceasefire' | 'declare_war',
  targetFactionId: string
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const rankInfo = getPlayerFactionRank(campaign);
  if (rankInfo.current.rank < 6) {
    return {
      ok: false,
      state: campaign,
      message: 'Requer Patente 6 (Alto Comissário · 450 Reputação).',
    };
  }
  const cmd = normalizeFactionCommand(campaign.factionCommand);
  if (cmd.lastDiplomacyCycle === campaign.galacticCycle) {
    return {
      ok: false,
      state: campaign,
      message: 'A Diplomacia Executiva já foi usada neste ciclo galáctico.',
    };
  }
  const facId = campaign.chosenFactionId;
  if (!targetFactionId || targetFactionId === facId) {
    return { ok: false, state: campaign, message: 'Selecione outra facção válida.' };
  }
  const myName = FACTIONS_BY_ID[facId]?.name ?? facId;
  const targetName = FACTIONS_BY_ID[targetFactionId]?.name ?? targetFactionId;

  if (action === 'ceasefire') {
    const war = campaign.galacticWars.find(
      (w) =>
        (w.factionAId === facId && w.factionBId === targetFactionId) ||
        (w.factionBId === facId && w.factionAId === targetFactionId)
    );
    if (!war) {
      return { ok: false, state: campaign, message: 'Não há guerra ativa contra essa facção.' };
    }
    const cost = 900;
    if (campaign.credits < cost) {
      return { ok: false, state: campaign, message: `Tratado de cessar-fogo custa ${cost} créditos.` };
    }
    const nextWars = campaign.galacticWars.filter((w) => w.id !== war.id);
    const msg = `Diplomacia Executiva: ${myName} e ${targetName} assinaram Cessar-Fogo imediato!`;
    return {
      ok: true,
      message: msg,
      state: {
        ...campaign,
        credits: campaign.credits - cost,
        galacticWars: nextWars,
        activeWars: syncActiveWarsMap(nextWars),
        factionCommand: {
          ...cmd,
          lastDiplomacyCycle: campaign.galacticCycle,
          supremePriorityEnemyFactionId:
            cmd.supremePriorityEnemyFactionId === targetFactionId ? null : cmd.supremePriorityEnemyFactionId,
        },
        warHistory: [makeWarLogEntry(campaign.galacticCycle, 'batalha', msg), ...campaign.warHistory].slice(0, 60),
        logbook: [...campaign.logbook, makeRankLog('diplomacia', msg, campaign.gameTimeSeconds)],
      },
    };
  }

  // declare_war
  const alreadyAtWar = campaign.galacticWars.some(
    (w) =>
      (w.factionAId === facId && w.factionBId === targetFactionId) ||
      (w.factionBId === facId && w.factionAId === targetFactionId)
  );
  if (alreadyAtWar) {
    return { ok: false, state: campaign, message: 'Já existe guerra ativa com essa facção.' };
  }
  if (!areFactionsBordering(facId, targetFactionId, campaign)) {
    return {
      ok: false,
      state: campaign,
      message: `Sem fronteira direta (até 20 a.l.) entre ${myName} e ${targetName} para iniciar guerra.`,
    };
  }
  const cost = 750;
  if (campaign.credits < cost) {
    return { ok: false, state: campaign, message: `Declaração oficial de guerra custa ${cost} créditos.` };
  }
  const newActiveMap = { ...campaign.activeWars };
  newActiveMap[facId] = Array.from(new Set([...(newActiveMap[facId] ?? []), targetFactionId]));
  newActiveMap[targetFactionId] = Array.from(new Set([...(newActiveMap[targetFactionId] ?? []), facId]));
  const rebuilt = buildGalacticWarsFromActiveMap(newActiveMap, campaign.systemOwnerOverrides, campaign.vassals);
  const existingMap = new Map(campaign.galacticWars.map((w) => [w.id, w]));
  const mergedWars = rebuilt.map((w) => existingMap.get(w.id) ?? w);
  const msg = `Diplomacia Executiva: ${myName} declarou Guerra Aberta contra ${targetName}!`;

  return {
    ok: true,
    message: msg,
    state: {
      ...campaign,
      credits: campaign.credits - cost,
      galacticWars: mergedWars,
      activeWars: syncActiveWarsMap(mergedWars),
      factionRenown: {
        ...campaign.factionRenown,
        [targetFactionId]: Math.min(campaign.factionRenown[targetFactionId] ?? 0, -30),
      },
      factionCommand: {
        ...cmd,
        lastDiplomacyCycle: campaign.galacticCycle,
      },
      warHistory: [makeWarLogEntry(campaign.galacticCycle, 'batalha', msg), ...campaign.warHistory].slice(0, 60),
      logbook: [...campaign.logbook, makeRankLog('diplomacia', msg, campaign.gameTimeSeconds)],
    },
  };
}

export function getWildSystemsNearFaction(
  campaign: PlayerCampaignState,
  factionId: string = campaign.chosenFactionId
): StarSystemSummary[] {
  const overrides = campaign.systemOwnerOverrides;
  const owned: StarSystemSummary[] = [];
  const wild: StarSystemSummary[] = [];
  for (const s of KNOWN_GALAXY_SYSTEMS) {
    if (s.isBlackHole) continue;
    const ov = overrides?.[s.id];
    const owner = ov === WILD_SYSTEM_SENTINEL ? null : ov || s.controllingFactionId;
    if (owner === factionId) owned.push(s);
    else if (owner === null) wild.push(s);
  }
  if (owned.length === 0) return [];
  const candidates: Array<{ sys: StarSystemSummary; dist: number }> = [];
  for (const w of wild) {
    let minD = 999;
    for (const o of owned) {
      const d = Math.hypot(w.x - o.x, w.y - o.y, w.z - o.z);
      if (d < minD) minD = d;
    }
    if (minD <= 36) {
      candidates.push({ sys: w, dist: minD });
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates.slice(0, 12).map((c) => getEffectiveSystemSummary(c.sys, campaign));
}

function addCargoStack(
  cargo: ResourceCargoRecord[],
  resourceId: string,
  qty: number,
  freeSpace: number
): { nextCargo: ResourceCargoRecord[]; added: number } {
  const toAdd = Math.min(qty, Math.max(0, freeSpace));
  if (toAdd <= 0) return { nextCargo: cargo, added: 0 };
  const idx = cargo.findIndex((c) => c.resourceId === resourceId);
  if (idx >= 0) {
    return {
      added: toAdd,
      nextCargo: cargo.map((c, i) => (i === idx ? { ...c, qty: c.qty + toAdd } : c)),
    };
  }
  return {
    added: toAdd,
    nextCargo: [...cargo, { resourceId, qty: toAdd, avgCostPaid: 0 }],
  };
}

export function resolveCycleRankEconomyAndPatrol(
  campaign: PlayerCampaignState,
  nextCycle: number,
  randomFn: () => number = Math.random
): { state: PlayerCampaignState; announcements: string[] } {
  const rankInfo = getPlayerFactionRank(campaign);
  const cmd = normalizeFactionCommand(campaign.factionCommand);
  const announcements: string[] = [];
  let nextCredits = campaign.credits;
  let nextCargo = [...campaign.cargo];
  const nextLogs = [...campaign.logbook];
  let totalTribute = cmd.totalTributeEarned ?? 0;

  // 1. Salary & Territorial Tribute (zero discounts, pure income)
  const salary = rankInfo.current.cycleSalary;
  const tribute = rankInfo.current.tributePerSystem * rankInfo.ownedSystemsCount;
  const totalPayout = salary + tribute;
  if (totalPayout > 0) {
    nextCredits += totalPayout;
    totalTribute += totalPayout;
    const facName = FACTIONS_BY_ID[rankInfo.factionId]?.name ?? rankInfo.factionId;
    const text =
      tribute > 0
        ? `Ciclo ${nextCycle}: ${rankInfo.current.title} de ${facName} recebeu +${salary} cr (soldo) e +${tribute} cr (tributo de ${rankInfo.ownedSystemsCount} sistemas).`
        : `Ciclo ${nextCycle}: ${rankInfo.current.title} de ${facName} recebeu +${salary} cr de soldo militar.`;
    nextLogs.push(makeRankLog('comercio', text, campaign.gameTimeSeconds));
    announcements.push(text);
  }

  // Supreme Captain strategic resource tribute from faction capital
  const activeShip = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const bonuses = computeCrewBonuses(campaign);
  const shipStats = activeShip ? computeShipDerivedStats(activeShip, bonuses) : null;
  let freeSpace =
    activeShip && shipStats ? Math.max(0, shipStats.cargoCapacity - compartmentUsed(campaign, activeShip)) : 0;

  if (rankInfo.isSupremeCaptain && rankInfo.ownedSystemsCount > 0) {
    const capLoot = ['ligas_avancadas', 'platina', 'titanio'][Math.floor(randomFn() * 3)];
    const added = addCargoStack(nextCargo, capLoot, 2, freeSpace);
    nextCargo = added.nextCargo;
    freeSpace -= added.added;
    if (added.added > 0) {
      const resName = RESOURCES_BY_ID[capLoot]?.name ?? capLoot;
      const msg = `Ciclo ${nextCycle}: Tributo da Capitania Suprema entregou +${added.added}× ${resName} ao compartimento.`;
      nextLogs.push(makeRankLog('comercio', msg, campaign.gameTimeSeconds));
    }
  }

  // 2. Resolve Secondary Fleet Patrol (Rank 3+)
  let nextPatrol = cmd.activePatrol;
  let nextRenown = { ...campaign.factionRenown };
  let updatedState: PlayerCampaignState = {
    ...campaign,
    credits: nextCredits,
    cargo: nextCargo,
    factionRenown: nextRenown,
    logbook: nextLogs,
    factionCommand: {
      ...cmd,
      totalTributeEarned: totalTribute,
      activePatrol: null,
    },
  };

  if (nextPatrol) {
    const ship = campaign.ships.find((s) => s.uid === nextPatrol!.shipUid);
    const hull = ship ? HULLS_BY_ID[ship.hullId] : undefined;
    const shipPowerBonus = hull ? Math.round(hull.maxHull * 0.4 + hull.cargoCapacity * 3) : 120;
    const patrolCredits = 240 + Math.round(shipPowerBonus * 0.55) + rankInfo.current.rank * 45;
    const patrolRenown = 6 + Math.floor(rankInfo.current.rank / 2);
    const patrolResPool = ['titanio', 'ouro', 'platina', 'ligas_avancadas', 'cristais_energeticos'];
    const pickedRes = patrolResPool[Math.floor(randomFn() * patrolResPool.length)];
    const curFree =
      activeShip && shipStats
        ? Math.max(0, shipStats.cargoCapacity - compartmentUsed(updatedState, activeShip))
        : 0;
    const resAdd = addCargoStack(updatedState.cargo, pickedRes, 2, curFree);
    const resName = RESOURCES_BY_ID[pickedRes]?.name ?? pickedRes;

    updatedState = {
      ...updatedState,
      credits: updatedState.credits + patrolCredits,
      cargo: resAdd.nextCargo,
      factionRenown: {
        ...updatedState.factionRenown,
        [nextPatrol.factionId]: (updatedState.factionRenown[nextPatrol.factionId] ?? 0) + patrolRenown,
      },
    };

    const patrolMsg = `Patrulha de ${nextPatrol.shipName} em ${nextPatrol.targetSystemName} concluída: +${patrolCredits} cr, +${patrolRenown} Reputação${
      resAdd.added > 0 ? `, +${resAdd.added}× ${resName}` : ''
    }.`;
    updatedState = {
      ...updatedState,
      logbook: [...updatedState.logbook, makeRankLog('viagem', patrolMsg, campaign.gameTimeSeconds)],
    };
    announcements.push(patrolMsg);

    // If patrol target is at war with player's faction, also push war score slightly
    const targetRaw = getSystemSummaryById(nextPatrol.targetSystemId);
    const targetEff = targetRaw ? getEffectiveSystemSummary(targetRaw, updatedState) : null;
    if (
      targetEff?.controllingFactionId &&
      targetEff.controllingFactionId !== nextPatrol.factionId &&
      (updatedState.activeWars[nextPatrol.factionId] ?? []).includes(targetEff.controllingFactionId)
    ) {
      updatedState = applyWarMissionProgressToWars(
        updatedState,
        nextPatrol.factionId,
        targetEff.controllingFactionId,
        4,
        `Patrulha de ${nextPatrol.shipName} pressionou a frente em ${nextPatrol.targetSystemName} (+4 pts).`
      ).nextCampaign;
    }
    nextPatrol = null;
  }

  // 3. Resolve Rank 3 Strategic Resource Collection
  if (
    rankInfo.current.rank >= 3 &&
    cmd.rank3Choice === 'coleta' &&
    cmd.resourceCollection &&
    cmd.resourceCollection.shipUids.length > 0
  ) {
    const col = cmd.resourceCollection;
    const activeUids = col.shipUids.filter(
      (uid) => uid !== updatedState.activeShipUid && updatedState.ships.some((s) => s.uid === uid)
    ).slice(0, 3);
    const resDef = RESOURCES_BY_ID[col.resourceId];
    if (activeUids.length > 0 && resDef) {
      const targetFactionId = rankInfo.factionId;
      const planetCount =
        getRank3CollectibleResources(updatedState, targetFactionId).find((r) => r.resource.id === resDef.id)
          ?.planetCount ?? 0;
      const divisor = activeUids.length >= 3 ? 1 : activeUids.length === 2 ? 2 : 3;
      const yieldQty = Math.floor(planetCount / divisor);

      if (yieldQty > 0) {
        const curFree =
          activeShip && shipStats
            ? Math.max(0, shipStats.cargoCapacity - compartmentUsed(updatedState, activeShip))
            : 0;
        const cargoRes = addCargoStack(updatedState.cargo, resDef.id, yieldQty, curFree);
        const overflowQty = yieldQty - cargoRes.added;
        let nextVault = normalizeFactionVault(updatedState.factionVault);
        if (overflowQty > 0) {
          const vIdx = nextVault.resources.findIndex((r) => r.resourceId === resDef.id);
          nextVault = {
            ...nextVault,
            resources:
              vIdx >= 0
                ? nextVault.resources.map((r, i) => (i === vIdx ? { ...r, qty: r.qty + overflowQty } : r))
                : [...nextVault.resources, { resourceId: resDef.id, qty: overflowQty, avgCostPaid: 0 }],
          };
        }
        const colMsg =
          overflowQty > 0
            ? `Ciclo ${nextCycle}: Frota de Coleta (${activeUids.length} nave${activeUids.length > 1 ? 's' : ''}) extraiu ${yieldQty}× ${resDef.name} (${cargoRes.added} na carga, ${overflowQty} no Cofre da Facção).`
            : `Ciclo ${nextCycle}: Frota de Coleta (${activeUids.length} nave${activeUids.length > 1 ? 's' : ''}) entregou +${cargoRes.added}× ${resDef.name} ao compartimento.`;
        updatedState = {
          ...updatedState,
          cargo: cargoRes.nextCargo,
          factionVault: nextVault,
          logbook: [...updatedState.logbook, makeRankLog('comercio', colMsg, campaign.gameTimeSeconds)],
        };
        announcements.push(colMsg);
      } else {
        const zeroMsg = `Ciclo ${nextCycle}: Frota de Coleta (${activeUids.length} nave${activeUids.length > 1 ? 's' : ''}) não atingiu cota mínima de ${resDef.name} (${planetCount} planeta(s) ÷ ${divisor} = 0).`;
        updatedState = {
          ...updatedState,
          logbook: [...updatedState.logbook, makeRankLog('comercio', zeroMsg, campaign.gameTimeSeconds)],
        };
      }
    }
  }

  // 4. Per-cycle Crew Equipment Maintenance Cost
  const crewMaint = computeCrewEquipmentMaintenance(updatedState);
  if (crewMaint.totalCost > 0) {
    const balance = Number.isFinite(updatedState.credits) ? updatedState.credits : 0;
    const paid = Math.min(Math.max(0, balance), crewMaint.totalCost);
    const noun = crewMaint.itemCount === 1 ? 'equipamento' : 'equipamentos';
    const maintMsg =
      paid >= crewMaint.totalCost
        ? `Ciclo ${nextCycle}: manutenção de ${crewMaint.itemCount} ${noun} da tripulação custou -${paid} cr.`
        : paid > 0
          ? `Ciclo ${nextCycle}: manutenção da tripulação cobrou ${paid} de ${crewMaint.totalCost} cr (${crewMaint.itemCount} ${noun}).`
          : `Ciclo ${nextCycle}: sem créditos para a manutenção de ${crewMaint.totalCost} cr da tripulação (${crewMaint.itemCount} ${noun}).`;
    updatedState = {
      ...updatedState,
      credits: balance - paid,
      logbook: [...updatedState.logbook, makeRankLog('comercio', maintMsg, campaign.gameTimeSeconds)],
    };
    announcements.push(maintMsg);
  }

  // 4.5. Vassal Tributes & Subjugation Revolt Risk
  const vassalEntries = Object.entries(updatedState.vassals ?? {});
  if (vassalEntries.length > 0 && !updatedState.galacticFederationActive) {
    let nextVassals = { ...(updatedState.vassals ?? {}) };
    let nextWars = [...updatedState.galacticWars];
    let vassalCredits = 0;
    let vassalVault = normalizeFactionVault(updatedState.factionVault);

    for (const [vassalId, info] of vassalEntries) {
      if ((updatedState.eliminatedFactionIds ?? []).includes(vassalId)) {
        delete nextVassals[vassalId];
        continue;
      }
      const vassalSystems = getFactionOwnedSystems(vassalId, updatedState).length;
      const vassalPower = factionMilitaryPower(vassalId, updatedState);
      const overlordPower = factionMilitaryPower(info.overlordFactionId, updatedState);
      const overlordCrisis = getFactionCrisisIndex(info.overlordFactionId, updatedState);
      const vassalFacName = FACTIONS_BY_ID[vassalId]?.name ?? vassalId;
      const overlordFacName = FACTIONS_BY_ID[info.overlordFactionId]?.name ?? info.overlordFactionId;

      // Revolt check for Servidão if overlord weakens or suffers high economic crisis (> 3.0)
      if (info.statute === 'servidao' && (overlordCrisis > 3.0 || overlordPower < vassalPower * 1.6)) {
        const revoltChance = overlordCrisis > 3.0 ? 0.35 : 0.25;
        if (randomFn() < revoltChance) {
          delete nextVassals[vassalId];
          const [aId, bId] = vassalId < info.overlordFactionId ? [vassalId, info.overlordFactionId] : [info.overlordFactionId, vassalId];
          const wid = `war_${aId}__${bId}`;
          if (!nextWars.some((w) => w.id === wid)) {
            nextWars.push({
              id: wid,
              factionAId: aId,
              factionBId: bId,
              score: 50,
              cyclesElapsed: 0,
              capturesA: 0,
              capturesB: 0,
              origin: 'nativa',
              lastSummary: `${vassalFacName} rebelou-se contra a servidão imposta por ${overlordFacName}!`,
            });
          }
          const revMsg = `Revolta de Vassalo! ${vassalFacName} rompeu a Servidão e declarou guerra contra ${overlordFacName}!`;
          announcements.push(revMsg);
          updatedState = {
            ...updatedState,
            warHistory: [makeWarLogEntry(nextCycle, 'batalha', revMsg), ...updatedState.warHistory].slice(0, 60),
            logbook: [...updatedState.logbook, makeRankLog('diplomacia', revMsg, campaign.gameTimeSeconds)],
          };
          continue;
        }
      }

      // Collect tribute if player's faction is the overlord (and player holds officer status)
      if (info.overlordFactionId === rankInfo.factionId && rankInfo.current.rank >= 1) {
        if (info.statute === 'protetorado') {
          const tax = Math.max(40, Math.round(vassalSystems * 45 + vassalPower * 1.5));
          vassalCredits += tax;
          totalTribute += tax;
          const msg = `Ciclo ${nextCycle}: Protetorado ${vassalFacName} pagou +${tax} cr de tributo (10%).`;
          updatedState = {
            ...updatedState,
            logbook: [...updatedState.logbook, makeRankLog('comercio', msg, campaign.gameTimeSeconds)],
          };
          announcements.push(msg);
        } else if (info.statute === 'colonia') {
          const tax = Math.max(30, Math.round(vassalSystems * 35));
          vassalCredits += tax;
          totalTribute += tax;
          const resPool = ['titanio', 'platina', 'ligas_avancadas', 'cristais_energeticos'];
          const pickedRes = resPool[Math.floor(randomFn() * resPool.length)];
          const bonusQty = 2 + Math.min(4, vassalSystems);
          const curFree =
            activeShip && shipStats
              ? Math.max(0, shipStats.cargoCapacity - compartmentUsed(updatedState, activeShip))
              : 0;
          const cargoAdd = addCargoStack(updatedState.cargo, pickedRes, bonusQty, curFree);
          const overflow = bonusQty - cargoAdd.added;
          if (overflow > 0) {
            const vIdx = vassalVault.resources.findIndex((r) => r.resourceId === pickedRes);
            vassalVault = {
              ...vassalVault,
              resources:
                vIdx >= 0
                  ? vassalVault.resources.map((r, i) => (i === vIdx ? { ...r, qty: r.qty + overflow } : r))
                  : [...vassalVault.resources, { resourceId: pickedRes, qty: overflow, avgCostPaid: 0 }],
            };
          }
          const resName = RESOURCES_BY_ID[pickedRes]?.name ?? pickedRes;
          const msg = `Ciclo ${nextCycle}: Colônia ${vassalFacName} enviou +${tax} cr e ${bonusQty}× ${resName} (preços fixos).`;
          updatedState = {
            ...updatedState,
            cargo: cargoAdd.nextCargo,
            logbook: [...updatedState.logbook, makeRankLog('comercio', msg, campaign.gameTimeSeconds)],
          };
          announcements.push(msg);
        } else {
          const tax = Math.max(90, Math.round(vassalSystems * 85 + vassalPower * 3));
          vassalCredits += tax;
          totalTribute += tax;
          const resPool = ['ligas_avancadas', 'cristais_energeticos', 'platina', 'nucleo_quantico'];
          const pickedRes = resPool[Math.floor(randomFn() * resPool.length)];
          const bonusQty = 3;
          const curFree =
            activeShip && shipStats
              ? Math.max(0, shipStats.cargoCapacity - compartmentUsed(updatedState, activeShip))
              : 0;
          const cargoAdd = addCargoStack(updatedState.cargo, pickedRes, bonusQty, curFree);
          const overflow = bonusQty - cargoAdd.added;
          if (overflow > 0) {
            const vIdx = vassalVault.resources.findIndex((r) => r.resourceId === pickedRes);
            vassalVault = {
              ...vassalVault,
              resources:
                vIdx >= 0
                  ? vassalVault.resources.map((r, i) => (i === vIdx ? { ...r, qty: r.qty + overflow } : r))
                  : [...vassalVault.resources, { resourceId: pickedRes, qty: overflow, avgCostPaid: 0 }],
            };
          }
          const resName = RESOURCES_BY_ID[pickedRes]?.name ?? pickedRes;
          const msg = `Ciclo ${nextCycle}: Servidão de ${vassalFacName} rendeu +${tax} cr e ${bonusQty}× ${resName}.`;
          updatedState = {
            ...updatedState,
            cargo: cargoAdd.nextCargo,
            logbook: [...updatedState.logbook, makeRankLog('comercio', msg, campaign.gameTimeSeconds)],
          };
          announcements.push(msg);
        }
      }
    }

    updatedState = {
      ...updatedState,
      credits: updatedState.credits + vassalCredits,
      factionVault: vassalVault,
      vassals: nextVassals,
      galacticWars: nextWars,
      activeWars: syncActiveWarsMap(nextWars),
      factionCommand: {
        ...normalizeFactionCommand(updatedState.factionCommand),
        totalTributeEarned: totalTribute,
      },
    };
  }

  return {
    state: updatedState,
    announcements,
  };
}

export function getAvailableFactionRivals(campaign: PlayerCampaignState): Array<{
  id: string;
  name: string;
  color: string;
  atWar: boolean;
}> {
  const myId = campaign.chosenFactionId;
  const activeWithMy = new Set(campaign.activeWars[myId] ?? []);
  return FACTIONS.filter((f) => f.id !== myId).map((f) => ({
    id: f.id,
    name: f.name,
    color: f.color,
    atWar: activeWithMy.has(f.id),
  }));
}

export function getHighestLivingPlanetInSystem(
  system: StarSystemFull,
  campaign: PlayerCampaignState
): { planet: PlanetData; effectiveLevel: number } | null {
  let best: { planet: PlanetData; effectiveLevel: number } | null = null;
  for (const p of system.planets) {
    const lv = campaign.planetOverrides?.[p.id]?.level ?? p.level;
    if (lv < 0) continue;
    if (
      !best ||
      lv > best.effectiveLevel ||
      (lv === best.effectiveLevel && p.radius > best.planet.radius)
    ) {
      best = { planet: p, effectiveLevel: lv };
    }
  }
  return best;
}

export function advanceGalacticCycleWithCommand(
  campaign: PlayerCampaignState,
  randomFn: () => number = Math.random
): { nextCampaign: PlayerCampaignState; announcements: string[] } {
  const warRes = advanceGalacticCycle(campaign, randomFn);
  const rankRes = resolveCycleRankEconomyAndPatrol(
    warRes.nextCampaign,
    warRes.nextCampaign.galacticCycle,
    randomFn
  );

  // Refresh market stock, items, and contracts ONLY for the player's current solar system.
  // All other solar systems remain untouched.
  const curSysId = rankRes.state.currentSystemId;
  const planetPrefix = `${curSysId}_p`;
  const prevPurchases = rankRes.state.planetPurchases;
  let nextPurchases = prevPurchases;
  if (prevPurchases) {
    let changed = false;
    for (const key of Object.keys(prevPurchases)) {
      if (key.startsWith(planetPrefix)) {
        changed = true;
        break;
      }
    }
    if (changed) {
      nextPurchases = {};
      for (const [k, v] of Object.entries(prevPurchases)) {
        if (!k.startsWith(planetPrefix)) nextPurchases[k] = v;
      }
    }
  }

  const prevSales = rankRes.state.planetSales;
  let nextSales = prevSales;
  if (prevSales) {
    let changed = false;
    for (const key of Object.keys(prevSales)) {
      if (key.startsWith(planetPrefix)) {
        changed = true;
        break;
      }
    }
    if (changed) {
      nextSales = {};
      for (const [k, v] of Object.entries(prevSales)) {
        if (!k.startsWith(planetPrefix)) nextSales[k] = v;
      }
    }
  }

  const nextLogbook =
    rankRes.state.logbook.length > 200
      ? rankRes.state.logbook.slice(-200)
      : rankRes.state.logbook;

  const finalState: PlayerCampaignState = {
    ...rankRes.state,
    planetPurchases: nextPurchases,
    planetSales: nextSales,
    logbook: nextLogbook,
    systemMarketCycles: {
      ...(rankRes.state.systemMarketCycles ?? {}),
      [curSysId]: rankRes.state.galacticCycle,
    },
  };

  return {
    nextCampaign: finalState,
    announcements: [...rankRes.announcements, ...warRes.announcements],
  };
}

export function requestWarAlliance(
  campaign: PlayerCampaignState,
  targetFactionId: string
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const rankInfo = getPlayerFactionRank(campaign);
  if (rankInfo.current.rank < 6) {
    return {
      ok: false,
      state: campaign,
      message: 'Requer Patente 6 (Alto Comissário · 450 Reputação) para firmar Aliança de Guerra.',
    };
  }
  const myId = campaign.chosenFactionId;
  if (!targetFactionId || targetFactionId === myId || !FACTIONS_BY_ID[targetFactionId]) {
    return { ok: false, state: campaign, message: 'Facção inválida para aliança.' };
  }
  if ((campaign.eliminatedFactionIds ?? []).includes(targetFactionId)) {
    return { ok: false, state: campaign, message: 'Esta facção já foi anexada.' };
  }
  if (campaign.vassals?.[targetFactionId] && campaign.vassals[targetFactionId].overlordFactionId !== myId) {
    return { ok: false, state: campaign, message: 'Esta facção já é vassala de outro império.' };
  }
  const rep = campaign.factionRenown[targetFactionId] ?? 0;
  if (rep < 300) {
    return {
      ok: false,
      state: campaign,
      message: `Requer ao menos 300 de reputação com ${FACTIONS_BY_ID[targetFactionId].name} (atual: ${rep}).`,
    };
  }
  const atWar = campaign.galacticWars.some(
    (w) =>
      (w.factionAId === myId && w.factionBId === targetFactionId) ||
      (w.factionBId === myId && w.factionAId === targetFactionId)
  );
  if (atWar) {
    return { ok: false, state: campaign, message: 'Não é possível firmar aliança de guerra estando em guerra com ela.' };
  }
  const alliances = normalizeFactionAlliances(campaign.factionAlliances);
  if ((alliances[myId] ?? []).includes(targetFactionId)) {
    return { ok: false, state: campaign, message: 'Esta facção já faz parte da sua Aliança de Guerra.' };
  }
  const cost = 1200;
  if (campaign.credits < cost) {
    return { ok: false, state: campaign, message: `Pacto de Aliança de Guerra custa ${cost} créditos.` };
  }

  const nextAlliances = {
    ...alliances,
    [myId]: Array.from(new Set([...(alliances[myId] ?? []), targetFactionId])),
    [targetFactionId]: Array.from(new Set([...(alliances[targetFactionId] ?? []), myId])),
  };
  const nextFormal = Array.from(new Set([...(campaign.formalAlliances ?? []), targetFactionId]));
  const myName = FACTIONS_BY_ID[myId]?.name ?? myId;
  const targetName = FACTIONS_BY_ID[targetFactionId]?.name ?? targetFactionId;
  const msg = `Aliança de Guerra firmada! ${myName} e ${targetName} agora combatem em coalizão.`;

  return {
    ok: true,
    message: msg,
    state: {
      ...campaign,
      credits: campaign.credits - cost,
      factionAlliances: nextAlliances,
      formalAlliances: nextFormal,
      warHistory: [makeWarLogEntry(campaign.galacticCycle, 'batalha', msg), ...campaign.warHistory].slice(0, 60),
      logbook: [...campaign.logbook, makeRankLog('diplomacia', msg, campaign.gameTimeSeconds)],
    },
  };
}

export function callAlliesToJointWar(
  campaign: PlayerCampaignState,
  targetEnemyFactionId: string
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const rankInfo = getPlayerFactionRank(campaign);
  if (rankInfo.current.rank < 6) {
    return {
      ok: false,
      state: campaign,
      message: 'Requer Patente 6 (Alto Comissário · 450 Reputação) para convocar aliados à guerra.',
    };
  }
  const myId = campaign.chosenFactionId;
  const isAtWarWithEnemy = campaign.galacticWars.some(
    (w) =>
      (w.factionAId === myId && w.factionBId === targetEnemyFactionId) ||
      (w.factionBId === myId && w.factionAId === targetEnemyFactionId)
  );
  if (!isAtWarWithEnemy) {
    return { ok: false, state: campaign, message: 'Sua facção não está em guerra com esse alvo.' };
  }

  const alliances = normalizeFactionAlliances(campaign.factionAlliances);
  const myAllies = new Set<string>(alliances[myId] ?? []);
  for (const [vId, vInfo] of Object.entries(campaign.vassals ?? {})) {
    if (vInfo.overlordFactionId === myId && vInfo.statute === 'protetorado') {
      myAllies.add(vId);
    }
  }

  const existingKeys = new Set(campaign.galacticWars.map((w) => w.id));
  const eliminated = new Set(campaign.eliminatedFactionIds ?? []);
  const eligibleAllies = Array.from(myAllies).filter((allyId) => {
    if (allyId === myId || allyId === targetEnemyFactionId || eliminated.has(allyId)) return false;
    const vassal = campaign.vassals?.[allyId];
    if (vassal && vassal.statute !== 'protetorado') return false;
    if (!areFactionsBordering(allyId, targetEnemyFactionId, campaign)) return false;
    const [aId, bId] = allyId < targetEnemyFactionId ? [allyId, targetEnemyFactionId] : [targetEnemyFactionId, allyId];
    return !existingKeys.has(`war_${aId}__${bId}`);
  });

  if (eligibleAllies.length === 0) {
    return {
      ok: false,
      state: campaign,
      message: 'Nenhum aliado disponível (ou todos os aliados já combatem este inimigo).',
    };
  }

  const cost = 800;
  if (campaign.credits < cost) {
    return { ok: false, state: campaign, message: `Convocação de coalizão custa ${cost} créditos.` };
  }

  const enemyName = FACTIONS_BY_ID[targetEnemyFactionId]?.name ?? targetEnemyFactionId;
  const nextWars = [...campaign.galacticWars];
  const joinedNames: string[] = [];

  for (const allyId of eligibleAllies) {
    const [aId, bId] = allyId < targetEnemyFactionId ? [allyId, targetEnemyFactionId] : [targetEnemyFactionId, allyId];
    const allyName = FACTIONS_BY_ID[allyId]?.name ?? allyId;
    joinedNames.push(allyName);
    nextWars.push({
      id: `war_${aId}__${bId}`,
      factionAId: aId,
      factionBId: bId,
      score: 50,
      cyclesElapsed: 0,
      capturesA: 0,
      capturesB: 0,
      origin: 'conjunta',
      supportedFactionId: myId,
      lastSummary: `Coalizão de Guerra: ${allyName} juntou-se contra ${enemyName}!`,
    });
  }

  const coalitionCount =
    1 +
    nextWars.filter(
      (w) =>
        (w.factionAId === targetEnemyFactionId || w.factionBId === targetEnemyFactionId) &&
        w.factionAId !== myId &&
        w.factionBId !== myId
    ).length;
  const msg = `Guerra em Coalizão (${coalitionCount}×1)! ${joinedNames.join(', ')} declararam guerra conjunta contra ${enemyName}!`;

  return {
    ok: true,
    message: msg,
    state: {
      ...campaign,
      credits: campaign.credits - cost,
      galacticWars: nextWars,
      activeWars: syncActiveWarsMap(nextWars),
      warHistory: [makeWarLogEntry(campaign.galacticCycle, 'batalha', msg), ...campaign.warHistory].slice(0, 60),
      logbook: [...campaign.logbook, makeRankLog('diplomacia', msg, campaign.gameTimeSeconds)],
    },
  };
}

export function demandFactionSurrender(
  campaign: PlayerCampaignState,
  targetFactionId: string
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const rankInfo = getPlayerFactionRank(campaign);
  if (rankInfo.current.rank < 6) {
    return {
      ok: false,
      state: campaign,
      message: 'Requer Patente 6 (Alto Comissário · 450 Reputação) para exigir rendição.',
    };
  }
  const myId = campaign.chosenFactionId;
  const surr = computeSurrenderProbability(targetFactionId, myId, campaign);
  if (!surr.eligible) {
    return { ok: false, state: campaign, message: surr.reason };
  }
  const targetName = FACTIONS_BY_ID[targetFactionId]?.name ?? targetFactionId;
  const msg = `Ultimato aceito: ${targetName} apresentou proposta de rendição (${surr.probabilityPct}% · ${surr.reason}).`;
  return {
    ok: true,
    message: msg,
    state: {
      ...campaign,
      pendingSurrender: {
        loserFactionId: targetFactionId,
        winnerFactionId: myId,
        probabilityPct: surr.probabilityPct,
        reason: surr.reason,
      },
    },
  };
}

export function canInvokeSupremeDecree(campaign: PlayerCampaignState): {
  eligible: boolean;
  annexTargets: Array<{ id: string; name: string; systemsCount: number; isVassal: boolean }>;
  canFederate: boolean;
  reason: string;
} {
  const rankInfo = getPlayerFactionRank(campaign);
  if (campaign.galacticFederationActive || campaign.hegemonyEnding === 'federacao') {
    return {
      eligible: false,
      annexTargets: [],
      canFederate: false,
      reason: 'A Federação Galáctica já foi proclamada nesta galáxia.',
    };
  }
  if (rankInfo.current.rank < 6) {
    return {
      eligible: false,
      annexTargets: [],
      canFederate: false,
      reason: 'Requer Patente 6 (Alto Comissário · 450 Reputação) ou Patente 7 (Capitão Supremo).',
    };
  }

  const myId = campaign.chosenFactionId;
  const eliminated = new Set(campaign.eliminatedFactionIds ?? []);
  const activeRivals = FACTIONS.filter((f) => f.id !== myId && !eliminated.has(f.id));
  const ownedCounts = buildAllFactionsOwnedSystemCounts(campaign);
  const allPowers = buildAllFactionsMilitaryPower(campaign);
  const allCrisis = buildAllFactionsCrisisIndex(campaign);
  const winnerPower = allPowers.get(myId) ?? 0;

  const annexTargets = activeRivals
    .map((f) => {
      const systemsCount = ownedCounts[f.id] ?? 0;
      const isVassal = campaign.vassals?.[f.id]?.overlordFactionId === myId;
      let surrEligible = false;
      if (!isVassal && winnerPower > 0) {
        const loserPower = allPowers.get(f.id) ?? 0;
        const defeats = campaign.consecutiveDefeats?.[f.id] ?? 0;
        const crisisIdx = allCrisis[f.id] ?? 0;
        const powerRatio = loserPower / Math.max(1, winnerPower);
        surrEligible =
          systemsCount <= 1 ||
          defeats >= 3 ||
          (powerRatio < 0.75 && (defeats >= 2 || crisisIdx > 3.0 || systemsCount <= 3));
      }
      const losingOrWeak = isVassal || surrEligible || systemsCount <= 2;
      return { id: f.id, name: f.name, systemsCount, isVassal, losingOrWeak };
    })
    .filter((row) => row.losingOrWeak)
    .map(({ id, name, systemsCount, isVassal }) => ({ id, name, systemsCount, isVassal }));

  const hasSubjugatedSuperpower = annexTargets.length > 0;
  const independentActiveCount = activeRivals.filter(
    (f) => campaign.vassals?.[f.id]?.overlordFactionId !== myId && !campaign.formalAlliances.includes(f.id)
  ).length;
  const canFederate = rankInfo.current.rank >= 6 && (hasSubjugatedSuperpower || independentActiveCount <= 2 || rankInfo.isSupremeCaptain);

  if (annexTargets.length === 0 && !canFederate) {
    return {
      eligible: false,
      annexTargets: [],
      canFederate: false,
      reason: 'Subjugue ou enfraqueça ao menos uma superpotência rival (ou assuma Patente 7) para emitir o Decreto Supremo.',
    };
  }

  return {
    eligible: true,
    annexTargets,
    canFederate,
    reason: 'Decreto Supremo pronto para promulgação.',
  };
}

export function executeSupremeDecree(
  campaign: PlayerCampaignState,
  mode: 'anexacao' | 'federacao',
  targetFactionId?: string
): { ok: boolean; state: PlayerCampaignState; message: string } {
  const check = canInvokeSupremeDecree(campaign);
  if (!check.eligible) {
    return { ok: false, state: campaign, message: check.reason };
  }

  const myId = campaign.chosenFactionId;
  const myName = FACTIONS_BY_ID[myId]?.name ?? myId;

  if (mode === 'federacao') {
    const nextWars: typeof campaign.galacticWars = [];
    const msg = `Decreto Supremo (Paz / Coexistência): ${myName} unificou a galáxia na Federação Galáctica! Conflitos encerrados e livre comércio universal ativo.`;
    return {
      ok: true,
      message: msg,
      state: {
        ...campaign,
        galacticFederationActive: true,
        hegemonyEnding: 'federacao',
        galacticWars: nextWars,
        activeWars: syncActiveWarsMap(nextWars),
        pendingSurrender: null,
        vassals: {},
        warHistory: [makeWarLogEntry(campaign.galacticCycle, 'colonizacao', msg), ...campaign.warHistory].slice(0, 60),
        logbook: [...campaign.logbook, makeRankLog('diplomacia', msg, campaign.gameTimeSeconds)],
      },
    };
  }

  // Anexacao / Dominio Total
  const targetId = targetFactionId && check.annexTargets.some((t) => t.id === targetFactionId)
    ? targetFactionId
    : check.annexTargets[0]?.id;
  if (!targetId) {
    return {
      ok: false,
      state: campaign,
      message: 'Nenhuma facção subjugada ou enfraquecida elegível para anexação no momento.',
    };
  }

  const targetFac = FACTIONS_BY_ID[targetId];
  const targetSystems = getFactionOwnedSystems(targetId, campaign);
  const nextOwnerOverrides = { ...campaign.systemOwnerOverrides };
  const nextPlanetOverrides = { ...campaign.planetOverrides };

  for (const sys of targetSystems) {
    nextOwnerOverrides[sys.id] = myId;
    const full = generateSolarSystem(getEffectiveSystemSummary(sys, { systemOwnerOverrides: nextOwnerOverrides }));
    for (const p of full.planets) {
      const existing = nextPlanetOverrides[p.id] ?? {};
      const lv = existing.level ?? p.level;
      if (lv >= 3) {
        nextPlanetOverrides[p.id] = {
          ...existing,
          factionId: myId,
          evolvedNote: `Anexado por Decreto Supremo (${myName})`,
        };
      }
    }
  }

  const nextVassals = { ...(campaign.vassals ?? {}) };
  delete nextVassals[targetId];
  const nextWars = campaign.galacticWars.filter((w) => w.factionAId !== targetId && w.factionBId !== targetId);
  const nextEliminated = Array.from(new Set([...(campaign.eliminatedFactionIds ?? []), targetId]));
  const msg = `Decreto Supremo (Domínio Total): ${myName} anexou ${targetFac?.name ?? targetId}, absorvendo ${targetSystems.length} sistema(s) e mundos Prime!`;

  return {
    ok: true,
    message: msg,
    state: {
      ...campaign,
      hegemonyEnding: 'anexacao',
      systemOwnerOverrides: nextOwnerOverrides,
      planetOverrides: nextPlanetOverrides,
      vassals: nextVassals,
      eliminatedFactionIds: nextEliminated,
      galacticWars: nextWars,
      activeWars: syncActiveWarsMap(nextWars),
      pendingSurrender:
        campaign.pendingSurrender?.loserFactionId === targetId ? null : campaign.pendingSurrender,
      warHistory: [makeWarLogEntry(campaign.galacticCycle, 'captura', msg), ...campaign.warHistory].slice(0, 60),
      logbook: [...campaign.logbook, makeRankLog('diplomacia', msg, campaign.gameTimeSeconds)],
    },
  };
}


