import type {
  CustomsInspectionItem,
  EncounterGearCategory,
  PendingCustomsInspection,
  PlanetData,
  PlayerCampaignState,
  StarSystemFull,
} from '../types/game';
import { FACTIONS_BY_ID } from '../data/lifeforms';
import {
  EXTRACTORS_BY_ID,
  JUMP_DRIVES_BY_ID,
  RESOURCES_BY_ID,
  SHIELDS_BY_ID,
  SUIT_GEAR_BY_ID,
  UTILITY_BY_ID,
  WEAPONS_BY_ID,
} from '../data/items';
import { computeCrewBonuses, computeShipDerivedStats } from './combat';
import { isAtWarWithPlayer } from './encounters';

function getGearMeta(category: EncounterGearCategory, itemId: string): {
  name: string;
  rarity: string;
  price: number;
  restricted: boolean;
} | null {
  const def =
    category === 'weapon'
      ? WEAPONS_BY_ID[itemId]
      : category === 'shield'
      ? SHIELDS_BY_ID[itemId]
      : category === 'jumpDrive'
      ? JUMP_DRIVES_BY_ID[itemId]
      : category === 'extractor'
      ? EXTRACTORS_BY_ID[itemId]
      : category === 'utility'
      ? UTILITY_BY_ID[itemId]
      : SUIT_GEAR_BY_ID[itemId];

  if (!def) return null;
  const factionExcl = 'factionExclusiveId' in def ? def.factionExclusiveId : undefined;
  const speciesExcl = 'speciesExclusiveId' in def ? def.speciesExclusiveId : undefined;
  const restricted =
    def.rarity === 'lendário' ||
    def.rarity === 'épico' ||
    Boolean(factionExcl || speciesExcl);
  return {
    name: def.name,
    rarity: def.rarity,
    price: def.price,
    restricted,
  };
}

/**
 * Calcula a taxa portuária orbital ao atracar em planeta de facção rival / não-aliada.
 * Facções vassalas do jogador, aliadas formais, própria facção ou Federação Galáctica são isentas.
 */
export function computeOrbitalPortTax(
  campaign: PlayerCampaignState,
  planetFactionId: string | null,
  planetLevel: number,
  planetTech: number,
  shipFactionId?: string | null
): { tax: number; exemptReason: string | null } {
  const activeShip = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const effectiveShipFac = shipFactionId ?? activeShip?.factionId ?? campaign.chosenFactionId;

  if (!planetFactionId || planetLevel < 3) {
    return { tax: 0, exemptReason: null };
  }
  if (planetFactionId === effectiveShipFac) {
    return { tax: 0, exemptReason: null };
  }
  if (campaign.galacticFederationActive) {
    return { tax: 0, exemptReason: 'Isenção da Federação Galáctica' };
  }
  if (campaign.formalAlliances.includes(planetFactionId)) {
    return { tax: 0, exemptReason: 'Isenção de Aliado Formal' };
  }
  const vassal = campaign.vassals?.[planetFactionId];
  if (vassal && (vassal.overlordFactionId === effectiveShipFac || vassal.overlordFactionId === campaign.chosenFactionId)) {
    return { tax: 0, exemptReason: `Isenção Alfandegária de Vassalo (${vassal.statute})` };
  }

  const renown = campaign.factionRenown[planetFactionId] ?? 0;
  if (renown >= 80) {
    return { tax: 0, exemptReason: 'Isenção de Oficial Reconhecido' };
  }

  const isRival = isAtWarWithPlayer(campaign, planetFactionId) || renown < 0;
  const cargoCount = campaign.cargo.reduce((acc, c) => acc + c.qty, 0);
  const baseFee = 25 + planetLevel * 12 + planetTech * 15 + Math.min(80, cargoCount * 2);
  const rivalMult = isRival ? 1.5 : 1.0;
  const renownRelief = renown > 0 ? Math.max(0.45, 1 - renown * 0.006) : 1.0;
  const tax = Math.max(15, Math.round(baseFee * rivalMult * renownRelief));
  return { tax, exemptReason: null };
}

export function computeClandestineDockingChancePct(
  campaign: PlayerCampaignState,
  planetFactionId: string | null,
  planetTech: number
): number {
  const bonuses = computeCrewBonuses(campaign);
  const ship = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const shipStats = ship ? computeShipDerivedStats(ship, bonuses) : null;
  const navegacao = campaign.character?.attributes?.navegacao ?? 0;
  const renown = planetFactionId ? campaign.factionRenown[planetFactionId] ?? 0 : 0;
  const isHostile = Boolean(
    planetFactionId && (isAtWarWithPlayer(campaign, planetFactionId) || renown <= -20)
  );
  const raw =
    58 +
    navegacao * 4 +
    (shipStats?.cloakReduction ?? 0) * 50 +
    (campaign.originBonuses?.fleeBonusPct ?? 0) * 0.5 -
    planetTech * 6 -
    (isHostile ? 12 : 0);
  return Math.max(20, Math.min(95, Math.round(raw)));
}

/**
 * Coleta itens lendários, épicos ou restritos no compartimento/depósito para inspeção alfandegária.
 */
export function findFlaggedCustomsItems(
  campaign: PlayerCampaignState,
  planetFactionId: string
): CustomsInspectionItem[] {
  const flagged: CustomsInspectionItem[] = [];

  for (const c of campaign.cargo) {
    if (c.qty <= 0) continue;
    const res = RESOURCES_BY_ID[c.resourceId];
    if (!res) continue;
    if (res.rarity === 'lendário' || res.rarity === 'épico') {
      flagged.push({
        source: 'cargo',
        resourceId: c.resourceId,
        itemId: c.resourceId,
        name: res.name,
        rarity: res.rarity,
        value: res.basePrice * c.qty,
        qty: c.qty,
      });
    }
  }

  const ship = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  if (ship) {
    for (const d of ship.depot ?? []) {
      const meta = getGearMeta(d.category, d.itemId);
      if (!meta || !meta.restricted) continue;
      // Only flag faction-exclusive if NOT belonging to the inspecting faction itself
      const rawDef =
        d.category === 'weapon'
          ? WEAPONS_BY_ID[d.itemId]
          : d.category === 'shield'
          ? SHIELDS_BY_ID[d.itemId]
          : d.category === 'jumpDrive'
          ? JUMP_DRIVES_BY_ID[d.itemId]
          : d.category === 'extractor'
          ? EXTRACTORS_BY_ID[d.itemId]
          : d.category === 'utility'
          ? UTILITY_BY_ID[d.itemId]
          : SUIT_GEAR_BY_ID[d.itemId];
      const rawFactionExcl = rawDef && 'factionExclusiveId' in rawDef ? rawDef.factionExclusiveId : undefined;
      if (rawFactionExcl === planetFactionId && meta.rarity !== 'lendário' && meta.rarity !== 'épico') {
        continue;
      }
      flagged.push({
        source: 'depot',
        uid: d.uid,
        category: d.category,
        itemId: d.itemId,
        name: meta.name,
        rarity: meta.rarity,
        value: meta.price,
      });
    }
  }

  return flagged.slice(0, 5);
}

/**
 * Avalia se a Patrulha Alfandegária intercepta a nave ao entrar em órbita de planeta de alta segurança
 * ou facção militar rival.
 */
export function evaluateCustomsInspection(
  campaign: PlayerCampaignState,
  planet: PlanetData,
  system: StarSystemFull,
  planetFactionId: string | null,
  planetLevel: number,
  planetTech: number,
  randomFn: () => number = Math.random
): PendingCustomsInspection | null {
  const activeShip = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const effectiveShipFac = activeShip?.factionId ?? campaign.chosenFactionId;
  if (!planetFactionId || planetLevel < 3 || campaign.galacticFederationActive) return null;
  if (planetFactionId === effectiveShipFac) return null;
  if (campaign.formalAlliances.includes(planetFactionId)) return null;
  if (campaign.vassals?.[planetFactionId]?.overlordFactionId === effectiveShipFac) return null;

  const fac = FACTIONS_BY_ID[planetFactionId];
  if (!fac) return null;

  const isHighSec = planetTech >= 3 || planetLevel >= 4;
  const isMilitaryRival = fac.axis === 'Militar' && ((campaign.factionRenown[planetFactionId] ?? 0) < 30 || isAtWarWithPlayer(campaign, planetFactionId));
  if (!isHighSec && !isMilitaryRival) return null;

  const flagged = findFlaggedCustomsItems(campaign, planetFactionId);
  if (flagged.length === 0) return null;

  const bonuses = computeCrewBonuses(campaign);
  const ship = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const shipStats = ship ? computeShipDerivedStats(ship, bonuses) : null;
  const cloakPenalty = Math.min(0.25, (shipStats?.cloakReduction ?? 0) * 0.4);

  const baseChance = (isMilitaryRival ? 0.55 : 0.35) + (planetTech >= 4 ? 0.15 : 0) - cloakPenalty;
  if (randomFn() >= Math.max(0.15, baseChance)) return null;

  const totalValue = flagged.reduce((sum, item) => sum + item.value, 0);
  const bribeCost = Math.max(150, Math.min(2500, Math.round(totalValue * 0.25 + planetTech * 70)));

  return {
    planetId: planet.id,
    planetName: `${planet.name} (${system.name})`,
    factionId: planetFactionId,
    factionName: fac.name,
    planetTech,
    flaggedItems: flagged,
    bribeCost,
  };
}

export function computeCustomsActionChances(
  campaign: PlayerCampaignState,
  inspection: PendingCustomsInspection
): { persuadeChancePct: number; fleeChancePct: number } {
  const bonuses = computeCrewBonuses(campaign);
  const ship = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const shipStats = ship ? computeShipDerivedStats(ship, bonuses) : null;
  const renown = campaign.factionRenown[inspection.factionId] ?? 0;
  const attrs = campaign.character?.attributes;
  const comercio = attrs?.comercio ?? 0;
  const navegacao = attrs?.navegacao ?? 0;

  const persuadeChancePct = Math.max(
    18,
    Math.min(
      92,
      Math.round(
        35 +
          comercio * 4 +
          bonuses.tradePriceBonus * 60 +
          Math.max(-20, Math.min(25, renown * 0.3)) -
          inspection.planetTech * 5
      )
    )
  );

  const fleeChancePct = Math.max(
    22,
    Math.min(
      95,
      Math.round(
        40 +
          navegacao * 4 +
          (shipStats?.cloakReduction ?? 0) * 45 +
          (campaign.originBonuses?.fleeBonusPct ?? 0) -
          inspection.planetTech * 5
      )
    )
  );

  return { persuadeChancePct, fleeChancePct };
}
