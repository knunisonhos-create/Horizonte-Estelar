<<<<<<< HEAD
import type { PlanetData, PlanetHazardType, PlayerCampaignState, Rarity, StarSystemSummary } from '../types/game';
=======
import type { PlanetData, PlayerCampaignState, StarSystemSummary } from '../types/game';
>>>>>>> 9f181925684c80924e2d75a139e8fb57386fc264
import { SUIT_GEAR_BY_ID } from '../data/items';
import { FACTIONS_BY_ID, SPECIES_BY_ID } from '../data/lifeforms';
import { WILD_SYSTEM_SENTINEL } from './galacticWar';

<<<<<<< HEAD
export const THREAT_TO_HAZARD: Record<string, PlanetHazardType> = {
  'Calor extremo': 'calor',
  'Frio extremo': 'frio',
=======
export const THREAT_TO_HAZARD: Record<string, string> = {
  'Calor extremo': 'calor',
>>>>>>> 9f181925684c80924e2d75a139e8fb57386fc264
  'Frio criogênico': 'frio',
  'Radiação intensa': 'radiacao',
  'Toxicidade atmosférica': 'toxicidade',
  'Alta pressão': 'pressao',
<<<<<<< HEAD
  'Fauna predadora': 'fauna',
  'Terror sombrio': 'sombrio',
  'Guarnição local': 'guarnicao_local',
  'Guarnição militar': 'guarnicao_militar',
};

export interface ThreatProtectionDetail {
  threat: string;
  hazardType: PlanetHazardType;
  suitId: string | null;
  suitName: string | null;
  suitRarity: Rarity | null;
  suitLevel: number | null;
  reductionPct: number;
}

export interface PlanetRiskContext {
  unlicensedLocalGarrison?: boolean;
  hostileMilitaryGarrison?: boolean;
}

export interface PlanetConditionRisk {
  conditionLabel: 'Favorável' | 'Adversa' | 'Hostil' | 'Extrema';
  planetRiskLabel: 'Favorável' | 'Adversa' | 'Hostil' | 'Extrema';
  damageMult: number;
  riskBonusPct: number;
  uncoveredThreats: number;
  avgReductionPct: number;
  allThreats100Pct: boolean;
  threatDetails: ThreatProtectionDetail[];
  badgeClass: string;
}

function getSuitReductionPct(suit: { rarity: Rarity; techTier?: number; hazardReductionPct?: number }): number {
  const raw =
    suit.hazardReductionPct ??
    (suit.rarity === 'lendário'
      ? 100
      : suit.rarity === 'épico'
      ? 82
      : suit.rarity === 'raro'
      ? 65
      : suit.rarity === 'incomum'
      ? 45
      : 25);
  // Apenas itens lendários podem inibir 100% do dano
  return suit.rarity === 'lendário' ? Math.min(100, raw) : Math.min(95, raw);
}

=======
};

export interface PlanetConditionRisk {
  conditionLabel: 'Favorável' | 'Adversa' | 'Hostil' | 'Extrema';
  damageMult: number;
  riskBonusPct: number;
  uncoveredThreats: number;
  badgeClass: string;
}

>>>>>>> 9f181925684c80924e2d75a139e8fb57386fc264
export function evaluatePlanetConditionRisk(
  planet: PlanetData,
  suitGearIds: string[],
  explorerBonus = 0,
<<<<<<< HEAD
  hazardResistBonus = 0,
  context?: PlanetRiskContext
): PlanetConditionRisk {
  const suitGear = suitGearIds.map((id) => SUIT_GEAR_BY_ID[id]).filter(Boolean);
  const activeThreats = [...planet.habitability.threats];
  if (context?.unlicensedLocalGarrison && !activeThreats.includes('Guarnição local')) {
    activeThreats.push('Guarnição local');
  }
  if (context?.hostileMilitaryGarrison && !activeThreats.includes('Guarnição militar')) {
    activeThreats.push('Guarnição militar');
  }

  const threatDetails: ThreatProtectionDetail[] = [];
  let uncoveredThreats = 0;

  for (const th of activeThreats) {
    const hz = THREAT_TO_HAZARD[th];
    if (!hz) continue;
    const matchingGear = suitGear.filter((g) => g.hazardType === hz);
    let bestSuit: (typeof matchingGear)[number] | null = null;
    let bestPct = 0;
    for (const s of matchingGear) {
      const pct = getSuitReductionPct(s);
      if (pct > bestPct) {
        bestPct = pct;
        bestSuit = s;
      }
    }
    if (bestPct === 0) {
      uncoveredThreats++;
    }
    threatDetails.push({
      threat: th === 'Frio criogênico' ? 'Frio extremo' : th,
      hazardType: hz,
      suitId: bestSuit?.id ?? null,
      suitName: bestSuit?.name ?? null,
      suitRarity: bestSuit?.rarity ?? null,
      suitLevel: bestSuit ? (bestSuit.techTier ?? null) : null,
      reductionPct: bestPct,
    });
  }

  const score = planet.habitability.score;
  let planetRiskLabel: PlanetConditionRisk['planetRiskLabel'] = 'Favorável';
  let inherentMult = 0.65;

  if (planet.level === -1) {
    planetRiskLabel = 'Extrema';
    inherentMult = 3.0;
  } else {
    let severityPoints = 0;
    if (score < 20) severityPoints += 3;
    else if (score < 45) severityPoints += 2;
    else if (score < 70) severityPoints += 1;

    if (threatDetails.length >= 3) severityPoints += 2;
    else if (threatDetails.length === 2) severityPoints += 1;
    else if (threatDetails.length === 1) severityPoints += 0.5;

    if (planet.habitability.radiationLevel >= 65) severityPoints += 0.5;
    if (planet.habitability.geologicalStability <= 45) severityPoints += 0.5;

    if (severityPoints >= 4.0) {
      planetRiskLabel = 'Extrema';
      inherentMult = 2.6;
    } else if (severityPoints >= 2.5) {
      planetRiskLabel = 'Hostil';
      inherentMult = 1.85;
    } else if (severityPoints >= 1.0) {
      planetRiskLabel = 'Adversa';
      inherentMult = 1.2;
    } else {
      planetRiskLabel = 'Favorável';
      inherentMult = 0.65;
    }
  }

  const hasThreats = threatDetails.length > 0;
  const avgReductionPct = hasThreats
    ? Math.round(threatDetails.reduce((s, d) => s + d.reductionPct, 0) / threatDetails.length)
    : 0;
  const residualRatio = hasThreats
    ? threatDetails.reduce((s, d) => s + (1 - d.reductionPct / 100), 0) / threatDetails.length
    : 1;
  const allThreats100Pct = hasThreats && threatDetails.every((d) => d.reductionPct >= 100);

  const explorerMitigation = Math.min(0.35, explorerBonus * 0.002 + hazardResistBonus);

  let damageMult: number;
  if (allThreats100Pct) {
    damageMult = 0;
  } else if (planet.level === -1 && !hasThreats) {
    damageMult = Math.max(0.5, Math.round(inherentMult * (1 - explorerMitigation) * 100) / 100);
  } else if (hasThreats) {
    damageMult = Math.max(
      0.08,
      Math.round(inherentMult * Math.max(0.08, residualRatio) * (1 - explorerMitigation) * 100) / 100
    );
  } else {
    damageMult = Math.max(0.25, Math.round(inherentMult * (1 - explorerMitigation) * 100) / 100);
  }

  const riskBonusPct = allThreats100Pct
    ? -30
    : Math.round(
        (planetRiskLabel === 'Extrema'
          ? 28
          : planetRiskLabel === 'Hostil'
          ? 16
          : planetRiskLabel === 'Adversa'
          ? 4
          : -8) +
          (hasThreats ? residualRatio * 24 - 8 : 0) -
          Math.min(18, explorerBonus * 0.12 + hazardResistBonus * 25)
      );
=======
  hazardResistBonus = 0
): PlanetConditionRisk {
  if (planet.level === -1) {
    return {
      damageMult: 3,
      riskBonusPct: 80,
      conditionLabel: 'Extrema',
      badgeClass: 'bg-rose-500/20 border-rose-500/55 text-rose-300',
      uncoveredThreats: 3,
    };
  }
  const suitGear = suitGearIds.map((id) => SUIT_GEAR_BY_ID[id]).filter(Boolean);
  let uncoveredThreats = 0;

  for (const th of planet.habitability.threats) {
    const hz = THREAT_TO_HAZARD[th];
    if (hz && !suitGear.some((g) => g.hazardType === hz)) {
      uncoveredThreats++;
    }
  }

  const score = planet.habitability.score;
  let baseMult = score >= 75 ? 1.0 : score >= 50 ? 1.25 : score >= 25 ? 1.55 : 1.9;
  if (planet.habitability.radiationLevel >= 65) baseMult += 0.15;
  if (planet.habitability.geologicalStability <= 45) baseMult += 0.2;
  baseMult += uncoveredThreats * 0.35;

  const explorerMitigation = Math.min(0.45, explorerBonus * 0.0025 + hazardResistBonus);
  const damageMult = Math.max(0.75, Math.round(baseMult * (1 - explorerMitigation) * 100) / 100);
  const riskBonusPct = Math.round(
    (score < 50 ? (50 - score) * 0.28 : 0) +
      uncoveredThreats * 9 -
      Math.min(18, explorerBonus * 0.14 + hazardResistBonus * 28)
  );
>>>>>>> 9f181925684c80924e2d75a139e8fb57386fc264

  let conditionLabel: PlanetConditionRisk['conditionLabel'] = 'Favorável';
  let badgeClass = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300';
  if (damageMult >= 2.0) {
    conditionLabel = 'Extrema';
    badgeClass = 'bg-rose-500/20 border-rose-500/55 text-rose-300';
<<<<<<< HEAD
  } else if (damageMult >= 1.35) {
    conditionLabel = 'Hostil';
    badgeClass = 'bg-orange-500/15 border-orange-500/45 text-orange-300';
  } else if (damageMult >= 0.75) {
=======
  } else if (damageMult >= 1.55) {
    conditionLabel = 'Hostil';
    badgeClass = 'bg-orange-500/15 border-orange-500/45 text-orange-300';
  } else if (damageMult >= 1.2) {
>>>>>>> 9f181925684c80924e2d75a139e8fb57386fc264
    conditionLabel = 'Adversa';
    badgeClass = 'bg-amber-500/15 border-amber-500/40 text-amber-300';
  }

  return {
    conditionLabel,
<<<<<<< HEAD
    planetRiskLabel,
    damageMult,
    riskBonusPct,
    uncoveredThreats,
    avgReductionPct,
    allThreats100Pct,
    threatDetails,
=======
    damageMult,
    riskBonusPct,
    uncoveredThreats,
>>>>>>> 9f181925684c80924e2d75a139e8fb57386fc264
    badgeClass,
  };
}

export function getSystemExtractionLicenseStatus(
  system: StarSystemSummary,
  planetLevel: number,
  campaign: PlayerCampaignState
): { licensed: boolean; reason: string; buyCost: number; canBuy: boolean } {
  const ownerId =
    campaign.systemOwnerOverrides[system.id] === WILD_SYSTEM_SENTINEL
      ? null
      : campaign.systemOwnerOverrides[system.id] ?? system.controllingFactionId;

  const buyCost = 320 + system.techLevel * 110;

  if (!ownerId || planetLevel < 3) {
    return {
      licensed: true,
      reason: ownerId ? 'Mundo sem controle burocrático ativo' : 'Espaço Selvagem (livre de licença)',
      buyCost,
      canBuy: false,
    };
  }

  if (ownerId === campaign.chosenFactionId) {
    return {
      licensed: true,
      reason: 'Cidadão da facção regente',
      buyCost,
      canBuy: false,
    };
  }

  if (campaign.formalAlliances.includes(ownerId)) {
    return {
      licensed: true,
      reason: 'Aliança Formal garante extração livre',
      buyCost,
      canBuy: false,
    };
  }

  const renown = campaign.factionRenown[ownerId] ?? 0;
  if (renown >= 20) {
    return {
      licensed: true,
      reason: 'Reputação Aliado+ concede licença automática',
      buyCost,
      canBuy: false,
    };
  }

  if (campaign.systemExtractionLicenses.includes(system.id)) {
    return {
      licensed: true,
      reason: 'Licença local adquirida',
      buyCost,
      canBuy: false,
    };
  }

  const isHostile =
    renown <= -30 || (campaign.activeWars[campaign.chosenFactionId] ?? []).includes(ownerId);

  const abilities = campaign.specialAbilityIds ?? [];
  const ownerFac = FACTIONS_BY_ID[ownerId];
  const ownerSpecies = ownerFac ? SPECIES_BY_ID[ownerFac.speciesId] : null;
  if (!isHostile && ownerFac) {
    if (abilities.includes('hab_lf_humanoide_tratado') && ownerSpecies?.lifeFormId === 'humanoide') {
      return {
        licensed: true,
        reason: 'Pacto de Fronteira Aberta (Humanoides) concede extração livre',
        buyCost,
        canBuy: false,
      };
    }
    if (
      abilities.includes('hab_sp_solarianos') &&
      (ownerFac.axis === 'Mercantil' || ownerFac.axis === 'Reformistas')
    ) {
      return {
        licensed: true,
        reason: 'Salvo-Conduto Mercantil Solariano ativo neste porto',
        buyCost,
        canBuy: false,
      };
    }
    const chosenFac = FACTIONS_BY_ID[campaign.chosenFactionId];
    if (
      chosenFac &&
      abilities.includes(`hab_fac_${chosenFac.id}`) &&
      chosenFac.axis === 'Mercantil' &&
      ownerFac.speciesId === chosenFac.speciesId
    ) {
      return {
        licensed: true,
        reason: `Carta Mercantil de ${chosenFac.name} valida extração`,
        buyCost,
        canBuy: false,
      };
    }
  }

  return {
    licensed: false,
    reason: isHostile
      ? 'Facção hostil/em guerra recusa emitir licença'
      : 'Sem licença de extração neste sistema solar',
    buyCost,
    canBuy: !isHostile,
  };
}

export const COLONY_COST = {
  credits: 1000,
  resources: [
    { resourceId: 'ferro', qty: 10 },
    { resourceId: 'silicio', qty: 6 },
    { resourceId: 'agua', qty: 8 },
  ],
};

export const HEADQUARTERS_COST = {
  credits: 3500,
  resources: [
    { resourceId: 'ferro', qty: 15 },
    { resourceId: 'titanio', qty: 10 },
    { resourceId: 'silicio', qty: 8 },
  ],
};
