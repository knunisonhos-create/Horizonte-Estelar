import type {
  ActiveMainMissionSession,
  MainMissionChoice,
  PlayerCampaignState,
} from '../types/game';
import { FACTIONS_BY_ID } from '../data/lifeforms';
import { CONSUMABLES_BY_ID, RESOURCES_BY_ID } from '../data/items';
import {
  getMainMissionProgress,
  interpolateMainMissionText,
  MAIN_MISSION_CAMPAIGNS_BY_KEY,
  resolveCampaignFactionPair,
} from '../data/mainMissions';
import { grantCharacterXp } from './character';
import { compartmentUsed, computeCrewBonuses, computeShipDerivedStats } from './combat';
import { getEquipmentMeta } from '../utils/formatting';

export function resolveMainMissionChoice(
  campaign: PlayerCampaignState,
  session: ActiveMainMissionSession,
  choice: MainMissionChoice
): {
  nextCampaign: PlayerCampaignState;
  nextSession: ActiveMainMissionSession;
  levelsGained: number;
  pointsGained: number;
} {
  const next: PlayerCampaignState = {
    ...campaign,
    factionRenown: { ...campaign.factionRenown },
    consumables: { ...campaign.consumables },
    cargo: [...campaign.cargo],
    ships: campaign.ships.map((s) => ({ ...s, depot: [...s.depot] })),
    mainMissionProgress: { ...(campaign.mainMissionProgress ?? {}) },
  };

  const story = MAIN_MISSION_CAMPAIGNS_BY_KEY[session.storyKey];
  const { facAId, facBId } = story
    ? resolveCampaignFactionPair(story, session.factionId)
    : { facAId: session.factionId, facBId: session.factionId };

  const eff = choice.effects;
  const summaries: string[] = [];
  const activeShip = next.ships.find((s) => s.uid === next.activeShipUid) ?? next.ships[0];
  const bonuses = computeCrewBonuses(next);
  const derived = activeShip ? computeShipDerivedStats(activeShip, bonuses) : null;

  if (eff.creditsDelta) {
    next.credits = Math.max(0, Math.round(next.credits + eff.creditsDelta));
    summaries.push(`${eff.creditsDelta > 0 ? '+' : ''}${eff.creditsDelta} créditos`);
  }

  if (eff.fuelDelta) {
    const maxFuel = derived ? derived.fuelCapacity : 200;
    next.fuel = Math.max(0, Math.min(maxFuel, Math.round(next.fuel + eff.fuelDelta)));
    summaries.push(`${eff.fuelDelta > 0 ? '+' : ''}${eff.fuelDelta} combustível`);
  }

  if (eff.suppliesDelta) {
    next.supplies = Math.max(0, Math.min(200, Math.round(next.supplies + eff.suppliesDelta)));
    summaries.push(`${eff.suppliesDelta > 0 ? '+' : ''}${eff.suppliesDelta} mantimentos`);
  }

  if (eff.hullDelta && activeShip && derived) {
    const updatedHull = Math.max(0, Math.min(derived.maxHull, Math.round(activeShip.currentHull + eff.hullDelta)));
    next.ships = next.ships.map((s) => (s.uid === activeShip.uid ? { ...s, currentHull: updatedHull } : s));
    summaries.push(`${eff.hullDelta > 0 ? '+' : ''}${eff.hullDelta} pontos de casco`);
  }

  if (eff.crewHealthDelta) {
    const maxHealth = 100 + Math.max(0, next.healthPotency ?? 0);
    next.crewHealth = Math.max(1, Math.min(maxHealth, Math.round((next.crewHealth ?? 100) + eff.crewHealthDelta)));
    summaries.push(`${eff.crewHealthDelta > 0 ? '+' : ''}${eff.crewHealthDelta} saúde da tripulação`);
  }

  if (eff.renownDelta) {
    const cur = next.factionRenown[session.factionId] ?? 0;
    next.factionRenown[session.factionId] = Math.max(-100, cur + eff.renownDelta);
    summaries.push(
      `${eff.renownDelta > 0 ? '+' : ''}${eff.renownDelta} reputação com ${session.factionName}`
    );
  }

  if (eff.secondaryFactionId && eff.secondaryRenownDelta) {
    const resolvedSecId =
      eff.secondaryFactionId === 'fac_B'
        ? facBId
        : eff.secondaryFactionId === 'fac_A'
        ? facAId
        : eff.secondaryFactionId;
    if (resolvedSecId && resolvedSecId !== session.factionId) {
      const secFac = FACTIONS_BY_ID[resolvedSecId];
      const curSec = next.factionRenown[resolvedSecId] ?? 0;
      next.factionRenown[resolvedSecId] = Math.max(-100, curSec + eff.secondaryRenownDelta);
      summaries.push(
        `${eff.secondaryRenownDelta > 0 ? '+' : ''}${eff.secondaryRenownDelta} reputação com ${secFac?.name ?? resolvedSecId}`
      );
    }
  }

  if (eff.resourceId && eff.resourceQty && activeShip && derived) {
    const used = compartmentUsed(next, activeShip);
    const space = Math.max(0, derived.cargoCapacity - used);
    const actual = Math.min(eff.resourceQty, space);
    const resName = RESOURCES_BY_ID[eff.resourceId]?.name ?? eff.resourceId;
    if (actual > 0) {
      const existing = next.cargo.find((c) => c.resourceId === eff.resourceId);
      next.cargo = existing
        ? next.cargo.map((c) => (c.resourceId === eff.resourceId ? { ...c, qty: c.qty + actual } : c))
        : [...next.cargo, { resourceId: eff.resourceId, qty: actual, avgCostPaid: 0 }];
      summaries.push(`+${actual}x ${resName} no compartimento`);
    } else {
      summaries.push(`Sem espaço no compartimento para ${resName}`);
    }
  }

  if (eff.consumableId && eff.consumableQty) {
    next.consumables[eff.consumableId] =
      (next.consumables[eff.consumableId] ?? 0) + eff.consumableQty;
    const conName = CONSUMABLES_BY_ID[eff.consumableId]?.name ?? eff.consumableId;
    summaries.push(`+${eff.consumableQty}x ${conName}`);
  }

  if (eff.giveEquipment && activeShip) {
    const meta = getEquipmentMeta(eff.giveEquipment.category, eff.giveEquipment.itemId);
    if (activeShip.depot.length < 30) {
      const newRec = {
        uid: `mm_${session.storyKey}_${session.step.step}_${Date.now().toString(36)}`,
        category: eff.giveEquipment.category,
        itemId: eff.giveEquipment.itemId,
        avgCostPaid: 0,
      };
      next.ships = next.ships.map((s) =>
        s.uid === activeShip.uid ? { ...s, depot: [...s.depot, newRec] } : s
      );
      summaries.push(`Equipamento recebido: ${meta.name} (depósito da nave)`);
    } else {
      summaries.push(`Depósito da nave lotado — ${meta.name} não pôde ser guardado`);
    }
  }

  const xpAmount = eff.xpBonus ?? 50 + session.step.step * 10;
  const xpRes = grantCharacterXp(next.character, xpAmount);
  next.character = xpRes.nextCharacter;
  summaries.push(`+${xpRes.xpAdded} XP para o personagem`);
  if (xpRes.levelsGained > 0) {
    summaries.push(`Nível ${xpRes.nextCharacter.level} alcançado! +${xpRes.pointsGained} pontos de atributo`);
  }

  const prevProgress = getMainMissionProgress(next, session.storyKey);
  const nextCompleted = prevProgress.completedSteps.includes(session.step.step)
    ? prevProgress.completedSteps
    : [...prevProgress.completedSteps, session.step.step].sort((a, b) => a - b);
  next.mainMissionProgress![session.storyKey] = {
    completedSteps: nextCompleted,
    chosenTags: {
      ...prevProgress.chosenTags,
      ...(choice.tag ? { [session.step.step]: choice.tag } : {}),
    },
    chosenChoiceIds: {
      ...(prevProgress.chosenChoiceIds ?? {}),
      [session.step.step]: choice.id,
    },
    finaleEnding: session.step.isFinale
      ? choice.tag ?? choice.id
      : prevProgress.finaleEnding,
  };

  next.missions = next.missions.map((m) =>
    m.status === 'aceita' &&
    m.type === 'missao_principal' &&
    m.mainMissionStoryKey === session.storyKey &&
    m.mainMissionStep === session.step.step
      ? { ...m, mainMissionActionDone: true, status: 'finalizada' as const }
      : m
  );

  const resolvedChoiceLabel = interpolateMainMissionText(choice.label, facAId, facBId);
  const resolvedConclusionText = interpolateMainMissionText(choice.conclusionText, facAId, facBId);

  return {
    nextCampaign: next,
    nextSession: {
      ...session,
      phase: 'conclusion',
      lastChoiceLabel: resolvedChoiceLabel,
      lastConclusionText: resolvedConclusionText,
      appliedConsequences: summaries,
    },
    levelsGained: xpRes.levelsGained,
    pointsGained: xpRes.pointsGained,
  };
}
