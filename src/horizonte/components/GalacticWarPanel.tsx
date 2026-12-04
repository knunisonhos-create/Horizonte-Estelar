import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Flag,
  Globe2,
  Handshake,
  Lock,
  Package,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import type { PlayerCampaignState, Rank3WarAbilityChoice } from '../types/game';
import { FACTIONS, FACTIONS_BY_ID } from '../data/lifeforms';
import { HULLS_BY_ID, RESOURCES_BY_ID } from '../data/items';
import { KNOWN_GALAXY_SYSTEMS } from '../data/universe';
import { computeShipTechLevel, computeSquadronBonus } from '../engine/combat';
import {
  buildAllFactionsMilitaryPower,
  buildAllFactionsOwnedSystemCounts,
  computeSurrenderProbability,
  GALACTIC_CYCLE_DURATION_SEC,
  getEffectiveSystemSummary,
  normalizeFactionAlliances,
  warAdvanceChance,
} from '../engine/galacticWar';
import {
  canInvokeSupremeDecree,
  FACTION_RANKS,
  getAvailableFactionRivals,
  getPlayerFactionRank,
  getRank3CollectibleResources,
  getWildSystemsNearFaction,
  normalizeFactionCommand,
} from '../engine/factionRanks';
import { useCycleClock } from '../engine/cycleClock';
import { FactionCrest, FactionFlag } from './SpriteArt';
import { HUD_METRIC_COLORS } from '../utils/formatting';
import { RarityBadge } from './TechCategoryBadge';

const WarCycleCountdown: React.FC<{
  galacticCycle: number;
  fallbackElapsedSec: number;
  onAdvanceCycle: () => void;
}> = React.memo(({ galacticCycle, fallbackElapsedSec, onAdvanceCycle }) => {
  const liveClock = useCycleClock(galacticCycle, fallbackElapsedSec);
  const effectiveElapsed =
    liveClock.cycle === galacticCycle ? liveClock.elapsedSec : fallbackElapsedSec;
  const cyclePct = Math.min(
    100,
    Math.round((effectiveElapsed / GALACTIC_CYCLE_DURATION_SEC) * 100)
  );
  const remainingSec = Math.max(
    0,
    Math.ceil(GALACTIC_CYCLE_DURATION_SEC - effectiveElapsed)
  );
  const remainingMin = Math.floor(remainingSec / 60);
  const remainingRemSec = remainingSec % 60;
  const remainingLabel = `${String(remainingMin).padStart(2, '0')}:${String(remainingRemSec).padStart(2, '0')}`;

  return (
    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Clock className={`w-3.5 h-3.5 ${HUD_METRIC_COLORS.cycle.icon}`} />
          <span className="font-semibold text-white">
            Ciclo Galáctico <span className={`font-mono-tabular ${HUD_METRIC_COLORS.cycle.text}`}>#{galacticCycle}</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs ${HUD_METRIC_COLORS.cycle.text} font-mono-tabular`}>{remainingLabel}</span>
          <button
            type="button"
            onClick={onAdvanceCycle}
            className="px-3 py-1 rounded-lg bg-violet-500 hover:bg-violet-400 text-white font-semibold text-[18px] cursor-pointer"
          >
            Avançar Ciclo
          </button>
        </div>
      </div>
      <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
        <div
          className={`h-full ${HUD_METRIC_COLORS.cycle.bar} transition-all`}
          style={{ width: `${cyclePct}%` }}
        />
      </div>
    </div>
  );
});

interface GalacticWarPanelProps {
  campaign: PlayerCampaignState;
  onClose: () => void;
  onAdvanceCycle: () => void;
  onClaimSupremeCaptain?: () => void;
  onDonateWarEffort?: (resourceId: string, qty: number) => void;
  onDispatchPatrol?: (shipUid: string, targetSystemId: string) => void;
  onChooseRank3Mode?: (mode: Rank3WarAbilityChoice) => void;
  onToggleSquadronShip?: (shipUid: string) => void;
  onConfigureResourceCollection?: (shipUids: string[], resourceId: string) => void;
  onOrderOffensive?: (warId: string) => void;
  onExecutiveDiplomacy?: (action: 'ceasefire' | 'declare_war', targetFactionId: string) => void;
  onRequestWarAlliance?: (targetFactionId: string) => void;
  onCallAlliesToWar?: (targetEnemyFactionId: string) => void;
  onDemandSurrender?: (targetFactionId: string) => void;
  onOpenHegemonyDecree?: () => void;
  onSetSupremeColonize?: (systemId: string | null) => void;
  onSetSupremePriorityEnemy?: (factionId: string | null) => void;
  onActivateSupremeShield?: () => void;
  tutorialSync?: {
    seq: number;
    filterMode?: 'all' | 'mine' | 'cronicas';
  };
}

export const GalacticWarPanel: React.FC<GalacticWarPanelProps> = React.memo(({
  campaign,
  onClose,
  onAdvanceCycle,
  onClaimSupremeCaptain,
  onDonateWarEffort,
  onDispatchPatrol,
  onChooseRank3Mode,
  onToggleSquadronShip,
  onConfigureResourceCollection,
  onOrderOffensive,
  onExecutiveDiplomacy,
  onRequestWarAlliance,
  onCallAlliesToWar,
  onDemandSurrender,
  onOpenHegemonyDecree,
  onSetSupremeColonize,
  onSetSupremePriorityEnemy,
  onActivateSupremeShield,
  tutorialSync,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'mine' | 'cronicas' | 'comando'>('all');

  useEffect(() => {
    if (tutorialSync?.filterMode) {
      setFilterMode(tutorialSync.filterMode);
    }
  }, [tutorialSync]);

  const isComandoTab = filterMode === 'comando';
  const chosenFaction = FACTIONS_BY_ID[campaign.chosenFactionId];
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
  const wildCandidates = useMemo(
    () => (isComandoTab ? getWildSystemsNearFaction(campaign) : []),
    [
      isComandoTab,
      campaign.chosenFactionId,
      campaign.systemOwnerOverrides,
      campaign.galacticFederationActive,
      campaign.galacticWars,
      campaign.factionAlliances,
    ]
  );
  const rivalFactions = useMemo(
    () => (isComandoTab ? getAvailableFactionRivals(campaign) : []),
    [isComandoTab, campaign.chosenFactionId, campaign.activeWars]
  );
  const squadronStatus = useMemo(
    () => (isComandoTab ? computeSquadronBonus(campaign) : { active: false, bonusPct: 0, ships: [] }),
    [
      isComandoTab,
      campaign.factionRenown,
      campaign.chosenFactionId,
      campaign.factionCommand,
      campaign.activeShipUid,
      campaign.ships,
    ]
  );
  const collectibleResources = useMemo(
    () => (isComandoTab ? getRank3CollectibleResources(campaign) : []),
    [
      isComandoTab,
      campaign.chosenFactionId,
      campaign.systemOwnerOverrides,
      campaign.planetOverrides,
    ]
  );

  const reserveShips = useMemo(
    () => campaign.ships.filter((s) => s.uid !== campaign.activeShipUid),
    [campaign.ships, campaign.activeShipUid]
  );

  const patrolTargetOptions = useMemo(() => {
    if (!isComandoTab) return [];
    return KNOWN_GALAXY_SYSTEMS.slice(0, 48).map((s) => getEffectiveSystemSummary(s, campaign));
  }, [
    isComandoTab,
    campaign.systemOwnerOverrides,
    campaign.galacticFederationActive,
    campaign.galacticWars,
    campaign.factionAlliances,
  ]);

  const [donateResourceId, setDonateResourceId] = useState<string>('');
  const [patrolShipUid, setPatrolShipUid] = useState<string>('');
  const [patrolSystemId, setPatrolSystemId] = useState<string>('');
  const [collectResourceId, setCollectResourceId] = useState<string>('');
  const [offensiveWarId, setOffensiveWarId] = useState<string>('');
  const [diploTargetFactionId, setDiploTargetFactionId] = useState<string>('');

  useEffect(() => {
    const savedRes = factionCmd.resourceCollection?.resourceId;
    if (savedRes && collectibleResources.some((r) => r.resource.id === savedRes)) {
      setCollectResourceId(savedRes);
    } else if (!collectResourceId || !collectibleResources.some((r) => r.resource.id === collectResourceId)) {
      setCollectResourceId(collectibleResources[0]?.resource.id ?? '');
    }
  }, [factionCmd.resourceCollection?.resourceId, collectibleResources, collectResourceId]);

  useEffect(() => {
    if (!donateResourceId || !campaign.cargo.some((c) => c.resourceId === donateResourceId)) {
      setDonateResourceId(campaign.cargo[0]?.resourceId ?? '');
    }
  }, [campaign.cargo, donateResourceId]);

  useEffect(() => {
    if (!patrolShipUid || !reserveShips.some((s) => s.uid === patrolShipUid)) {
      setPatrolShipUid(reserveShips[0]?.uid ?? '');
    }
  }, [reserveShips, patrolShipUid]);

  useEffect(() => {
    if (!patrolSystemId && patrolTargetOptions.length > 0) {
      setPatrolSystemId(patrolTargetOptions[0].id);
    }
  }, [patrolTargetOptions, patrolSystemId]);

  const chosenFactionWars = useMemo(
    () =>
      campaign.galacticWars.filter(
        (w) => w.factionAId === campaign.chosenFactionId || w.factionBId === campaign.chosenFactionId
      ),
    [campaign.galacticWars, campaign.chosenFactionId]
  );

  useEffect(() => {
    if (!offensiveWarId || !chosenFactionWars.some((w) => w.id === offensiveWarId)) {
      setOffensiveWarId(chosenFactionWars[0]?.id ?? '');
    }
  }, [chosenFactionWars, offensiveWarId]);

  useEffect(() => {
    if (!diploTargetFactionId || !rivalFactions.some((r) => r.id === diploTargetFactionId)) {
      setDiploTargetFactionId(rivalFactions[0]?.id ?? '');
    }
  }, [rivalFactions, diploTargetFactionId]);

  const [allianceTargetId, setAllianceTargetId] = useState<string>('');
  const [jointWarEnemyId, setJointWarEnemyId] = useState<string>('');

  const factionAlliancesMap = useMemo(
    () => normalizeFactionAlliances(campaign.factionAlliances),
    [campaign.factionAlliances]
  );
  const myWarAllies = useMemo(
    () => factionAlliancesMap[campaign.chosenFactionId] ?? [],
    [factionAlliancesMap, campaign.chosenFactionId]
  );
  const hegemonyCheck = useMemo(
    () =>
      isComandoTab
        ? canInvokeSupremeDecree(campaign)
        : { eligible: false, annexTargets: [], canFederate: false, reason: '' },
    [
      isComandoTab,
      campaign.chosenFactionId,
      campaign.factionRenown,
      campaign.systemOwnerOverrides,
      campaign.planetOverrides,
      campaign.factionCommand,
      campaign.galacticFederationActive,
      campaign.hegemonyEnding,
      campaign.eliminatedFactionIds,
      campaign.vassals,
      campaign.consecutiveDefeats,
      campaign.formalAlliances,
      campaign.galacticWars,
      campaign.factionAlliances,
      campaign.missions,
    ]
  );
  const warCountByFaction = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const w of campaign.galacticWars) {
      counts[w.factionAId] = (counts[w.factionAId] ?? 0) + 1;
      counts[w.factionBId] = (counts[w.factionBId] ?? 0) + 1;
    }
    return counts;
  }, [campaign.galacticWars]);

  useEffect(() => {
    const firstNonAlly = rivalFactions.find((r) => !myWarAllies.includes(r.id));
    if (!allianceTargetId || !rivalFactions.some((r) => r.id === allianceTargetId)) {
      setAllianceTargetId(firstNonAlly?.id ?? rivalFactions[0]?.id ?? '');
    }
  }, [rivalFactions, myWarAllies, allianceTargetId]);

  useEffect(() => {
    const firstEnemy = rivalFactions.find((r) => r.atWar)?.id ?? '';
    if (!jointWarEnemyId || !rivalFactions.some((r) => r.id === jointWarEnemyId && r.atWar)) {
      setJointWarEnemyId(firstEnemy);
    }
  }, [rivalFactions, jointWarEnemyId]);

  const activeShip =
    campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const pilotedFactionId = activeShip?.factionId ?? campaign.chosenFactionId;
  const pilotedFac = FACTIONS_BY_ID[pilotedFactionId];

  const military = useMemo(() => {
    const totals = buildAllFactionsMilitaryPower({
      systemOwnerOverrides: campaign.systemOwnerOverrides,
      planetOverrides: campaign.planetOverrides,
    });
    const map: Record<string, number> = {};
    for (const war of campaign.galacticWars) {
      if (map[war.factionAId] === undefined) map[war.factionAId] = totals.get(war.factionAId) ?? 0;
      if (map[war.factionBId] === undefined) map[war.factionBId] = totals.get(war.factionBId) ?? 0;
    }
    return map;
  }, [campaign.galacticWars, campaign.systemOwnerOverrides, campaign.planetOverrides]);

  const ownedCounts = useMemo(
    () => buildAllFactionsOwnedSystemCounts({ systemOwnerOverrides: campaign.systemOwnerOverrides }),
    [campaign.systemOwnerOverrides]
  );

  const sortedWars = useMemo(() => {
    const list = [...campaign.galacticWars];
    list.sort((a, b) => {
      const aMine = a.factionAId === pilotedFactionId || a.factionBId === pilotedFactionId ? 1 : 0;
      const bMine = b.factionAId === pilotedFactionId || b.factionBId === pilotedFactionId ? 1 : 0;
      if (bMine !== aMine) return bMine - aMine;
      const powerA = (military[a.factionAId] ?? 0) + (military[a.factionBId] ?? 0);
      const powerB = (military[b.factionAId] ?? 0) + (military[b.factionBId] ?? 0);
      return powerB - powerA;
    });
    return list;
  }, [campaign.galacticWars, pilotedFactionId, military]);

  const myWarsCount = useMemo(
    () =>
      sortedWars.filter(
        (w) => w.factionAId === pilotedFactionId || w.factionBId === pilotedFactionId
      ).length,
    [sortedWars, pilotedFactionId]
  );

  const visibleWars = useMemo(() => {
    if (filterMode === 'mine') {
      return sortedWars.filter(
        (w) => w.factionAId === pilotedFactionId || w.factionBId === pilotedFactionId
      );
    }
    return sortedWars;
  }, [sortedWars, pilotedFactionId, filterMode]);

  return (
    <div className="h-full flex flex-col gap-2.5 p-2.5 sm:p-3 bg-[#152036] text-slate-100 select-none overflow-hidden">
      {/* CARD 1: Fixed Non-Minimizable Hero & Cycle Telemetry Card */}
      <section className="shrink-0 bg-[#1b2944]/95 border border-slate-600/60 rounded-2xl p-3.5 space-y-2.5 shadow-lg">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-rose-400" />
              <h2 className="font-display text-2xl font-bold text-white">Guerra Galáctica</h2>
            </div>
            <p className="text-sm text-slate-400 mt-0.5">
              Guerra nativa acaba quando um lado toma dois sistemas e impõe domínio. O aliado do derrotado pode seguir em guerra conjunta ou pedir trégua.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[18px] text-slate-300 cursor-pointer shrink-0"
            title="Fechar painel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cycle Countdown Bar (isolated live subscription) */}
        <WarCycleCountdown
          galacticCycle={campaign.galacticCycle}
          fallbackElapsedSec={campaign.cycleElapsedSec}
          onAdvanceCycle={onAdvanceCycle}
        />
      </section>

      {/* CARD 2: Filter / Tab Bar Card */}
      <section className="shrink-0 bg-[#1b2944]/95 border border-slate-600/60 rounded-2xl p-2 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          data-tutorial-id="war-tab-all"
          onClick={() => setFilterMode('all')}
          className={`px-3 py-1.5 rounded-xl text-[18px] font-medium cursor-pointer transition-colors ${
            filterMode === 'all'
              ? 'bg-rose-500 text-white font-semibold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          Todas as Frentes ({campaign.galacticWars.length})
        </button>
        <button
          type="button"
          data-tutorial-id="war-tab-mine"
          onClick={() => setFilterMode('mine')}
          className={`px-3 py-1.5 rounded-xl text-[18px] font-medium cursor-pointer transition-colors ${
            filterMode === 'mine'
              ? 'bg-amber-400 text-slate-950 font-semibold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          Minha Facção ({myWarsCount})
        </button>
        <button
          type="button"
          data-tutorial-id="war-tab-cronicas"
          onClick={() => setFilterMode('cronicas')}
          className={`px-3 py-1.5 rounded-xl text-[18px] font-medium cursor-pointer transition-colors flex items-center gap-1.5 ${
            filterMode === 'cronicas'
              ? 'bg-cyan-500 text-slate-950 font-semibold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          <Flag className="w-4 h-4" />
          Crônicas ({campaign.warHistory.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('comando')}
          className={`px-3 py-1.5 rounded-xl text-[18px] font-medium cursor-pointer transition-colors flex items-center gap-1.5 ${
            filterMode === 'comando'
              ? 'bg-emerald-400 text-slate-950 font-semibold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          <Crown className="w-4 h-4" />
          Comando (Pat. {rankInfo.current.rank})
        </button>
      </section>

      {/* CARD 3: Scrollable Active Content Card */}
      <section data-tutorial-scroll="war-body" className="flex-1 min-h-0 bg-[#1b2944]/95 border border-slate-600/60 rounded-2xl p-3.5 overflow-y-auto space-y-3">
        {filterMode === 'comando' ? (
          <div className="space-y-3 text-xs">
            {/* Hero Rank Card */}
            <div
              className="rounded-xl border bg-slate-950/90 p-3.5 space-y-2.5"
              style={{ borderColor: `${chosenFaction?.color ?? '#38bdf8'}66` }}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {chosenFaction && (
                    <FactionCrest
                      factionId={chosenFaction.id}
                      color={chosenFaction.color}
                      axis={chosenFaction.axis}
                      size={42}
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                      {chosenFaction?.name ?? campaign.chosenFactionId}
                    </div>
                    <h3 className="font-display text-2xl font-bold text-white flex items-center gap-1.5 flex-wrap">
                      {rankInfo.isSupremeCaptain ? (
                        <Crown className="w-5 h-5 text-amber-400 shrink-0" />
                      ) : (
                        <Award className="w-5 h-5 text-cyan-400 shrink-0" />
                      )}
                      <span>
                        Patente {rankInfo.current.rank}: {rankInfo.current.title}
                      </span>
                    </h3>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-slate-400">Reputação na Facção</div>
                  <div className="font-mono-tabular text-base font-bold text-cyan-300">
                    {rankInfo.renown}
                    {rankInfo.next ? ` / ${rankInfo.next.minRenown}` : ' (MÁX)'}
                  </div>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all"
                  style={{ width: `${rankInfo.progressPct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-xs">
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5">
                  <div className="text-slate-400 text-xs">Renda por Ciclo</div>
                  <div className="font-mono-tabular font-bold text-amber-300 flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5" />
                    +{rankInfo.expectedCycleIncome} cr
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5">
                  <div className="text-slate-400 text-xs">Defesa Planetária</div>
                  <div className="font-mono-tabular font-bold text-cyan-300">
                    +{rankInfo.current.defenseBonusPct}% ({rankInfo.current.defenseShipCount} nave
                    {rankInfo.current.defenseShipCount === 1 ? '' : 's'})
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5">
                  <div className="text-slate-400 text-xs">Total em Tributos</div>
                  <div className="font-mono-tabular font-bold text-emerald-300">
                    {(factionCmd.totalTributeEarned ?? 0).toLocaleString('pt-BR')} cr
                  </div>
                </div>
              </div>

              {/* Supreme Captain Ascension Milestone */}
              {!rankInfo.isSupremeCaptain && (
                <div className="bg-slate-900/80 border border-amber-500/35 rounded-lg p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5 text-sm">
                    <div className="font-semibold text-amber-300 flex items-center gap-1">
                      <Crown className="w-4 h-4" />
                      Ascensão a Capitão Supremo (Patente 7)
                    </div>
                    <p className="text-sm text-slate-300">
                      Requer <strong>{FACTION_RANKS[7].minRenown}+ Reputação</strong> ({rankInfo.renown}/
                      {FACTION_RANKS[7].minRenown}) e{' '}
                      <strong>1 colônia fundada</strong> ({rankInfo.coloniesFounded}/1) ou{' '}
                      <strong>3 missões da facção concluídas</strong> ({rankInfo.missionsCompleted}/3).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!rankInfo.canClaimSupreme || !onClaimSupremeCaptain}
                    onClick={onClaimSupremeCaptain}
                    className={`px-3 py-2 rounded-lg font-bold text-[18px] shrink-0 transition-colors ${
                      rankInfo.canClaimSupreme && onClaimSupremeCaptain
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                        : 'bg-slate-950 border border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {rankInfo.canClaimSupreme ? 'Assumir Capitania Suprema' : 'Requisitos Pendentes'}
                  </button>
                </div>
              )}
            </div>

            {/* Patente 1: Esforço de Guerra */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-emerald-400" />
                  <span>Esforço de Guerra (Patente 1+)</span>
                </div>
                <span className="text-xs font-mono-tabular text-slate-400">
                  {rankInfo.current.rank >= 1 ? 'Desbloqueado' : 'Requer 20 Reputação'}
                </span>
              </div>
              {rankInfo.current.rank < 1 ? (
                <p className="text-sm text-slate-400">
                  Alcance 20 de Reputação para doar recursos do compartimento em troca de Reputação e avanço de frente.
                </p>
              ) : campaign.cargo.length === 0 ? (
                <p className="text-sm text-slate-400 italic">
                  Seu compartimento de carga está vazio. Extraia ou compre minérios para contribuir.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={donateResourceId}
                    onChange={(e) => setDonateResourceId(e.target.value)}
                    className="flex-1 min-w-[150px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 text-sm"
                  >
                    {campaign.cargo.map((c) => {
                      const def = RESOURCES_BY_ID[c.resourceId];
                      return (
                        <option key={c.resourceId} value={c.resourceId}>
                          {def?.name ?? c.resourceId} ({c.qty} un.)
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    disabled={!onDonateWarEffort || !donateResourceId}
                    onClick={() => onDonateWarEffort?.(donateResourceId, 1)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-[18px] cursor-pointer"
                  >
                    Doar 1 un.
                  </button>
                  <button
                    type="button"
                    disabled={!onDonateWarEffort || !donateResourceId}
                    onClick={() => onDonateWarEffort?.(donateResourceId, 5)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-[18px] cursor-pointer"
                  >
                    Doar 5 un.
                  </button>
                </div>
              )}
            </div>

            {/* Patente 3: Escolha Estratégica (Esquadrão de Combate ou Coleta de Recursos) */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Rocket className="w-4 h-4 text-sky-400" />
                  <span>Habilidade de Guerra — Patente 3 (Capitão de Esquadrão)</span>
                </div>
                <span className="text-xs font-mono-tabular text-slate-400">
                  {rankInfo.current.rank >= 3 ? 'Desbloqueado' : 'Requer 100 Reputação'}
                </span>
              </div>

              {factionCmd.activePatrol && (
                <div className="bg-sky-950/50 border border-sky-500/45 rounded-lg px-3 py-2 text-sm text-sky-200">
                  <strong>{factionCmd.activePatrol.shipName}</strong> está concluindo patrulha em{' '}
                  <strong>{factionCmd.activePatrol.targetSystemName}</strong> neste ciclo.
                </div>
              )}

              {rankInfo.current.rank < 3 ? (
                <p className="text-sm text-slate-400">
                  Na Patente 3 (100 Reputação), escolha entre formar um <strong>Esquadrão de até 3 naves</strong> seguindo você (+1% a +5% por nave conforme raridade) ou enviar até 3 naves em <strong>Coleta Estratégica</strong> de recursos raros/épicos/lendários nos sistemas da facção.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {/* Mode Choice Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onChooseRank3Mode?.('esquadrao')}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        factionCmd.rank3Choice === 'esquadrao'
                          ? 'bg-sky-500/20 border-sky-400 text-white'
                          : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="font-semibold text-[18px] flex items-center justify-between gap-1">
                        <span>1. Formar Esquadrão</span>
                        {factionCmd.rank3Choice === 'esquadrao' && (
                          <span className="text-xs text-sky-300 font-mono-tabular">ATIVO</span>
                        )}
                      </div>
                      <p className="text-sm text-slate-400 mt-1 leading-snug">
                        Até 3 naves acompanham você por toda a galáxia, disparam em combate e dão +1% a +5% por nave conforme raridade.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onChooseRank3Mode?.('coleta')}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        factionCmd.rank3Choice === 'coleta'
                          ? 'bg-amber-500/20 border-amber-400 text-white'
                          : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="font-semibold text-[18px] flex items-center justify-between gap-1">
                        <span>2. Coleta Estratégica</span>
                        {factionCmd.rank3Choice === 'coleta' && (
                          <span className="text-xs text-amber-300 font-mono-tabular">ATIVO</span>
                        )}
                      </div>
                      <p className="text-sm text-slate-400 mt-1 leading-snug">
                        Escolha 1 recurso raro/épico/lendário e envie 1 a 3 naves: rendimento/ciclo = planetas ÷ (3 / 2 / 1).
                      </p>
                    </button>
                  </div>

                  {reserveShips.length === 0 ? (
                    <p className="text-sm text-slate-400 italic bg-slate-900/60 border border-slate-800 rounded-lg p-2.5">
                      Compre ou fabrique pelo menos uma nave reserva no Estaleiro para vincular ao Esquadrão ou à Coleta Estratégica.
                    </p>
                  ) : factionCmd.rank3Choice === 'coleta' ? (
                    (() => {
                      const activeResId =
                        collectResourceId ||
                        factionCmd.resourceCollection?.resourceId ||
                        collectibleResources[0]?.resource.id ||
                        '';
                      const selectedResInfo = collectibleResources.find((r) => r.resource.id === activeResId);
                      const planetCount = selectedResInfo?.planetCount ?? 0;
                      const linkedUids = (factionCmd.resourceCollection?.shipUids ?? []).filter((id) =>
                        reserveShips.some((s) => s.uid === id)
                      );
                      const count = linkedUids.length;
                      const divisor = count >= 3 ? 1 : count === 2 ? 2 : 3;
                      const cycleYield = count > 0 ? Math.floor(planetCount / divisor) : 0;

                      return (
                        <div className="bg-slate-900/75 border border-amber-500/35 rounded-xl p-2.5 space-y-2">
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-amber-200 block">
                              Recurso-alvo da Facção (Raro / Épico / Lendário)
                            </label>
                            <select
                              value={activeResId}
                              onChange={(e) => {
                                const nextRes = e.target.value;
                                setCollectResourceId(nextRes);
                                onConfigureResourceCollection?.(linkedUids, nextRes);
                              }}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 text-sm"
                            >
                              {collectibleResources.map(({ resource, planetCount: pCount }) => (
                                <option key={resource.id} value={resource.id}>
                                  {resource.name} ({resource.rarity}) — {pCount} planeta{pCount === 1 ? '' : 's'} na facção
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs">
                            <span className="text-slate-300">
                              Planetas: <strong className="text-white">{planetCount}</strong> · Naves:{' '}
                              <strong className="text-amber-300">{count}/3</strong> (÷{divisor})
                            </span>
                            <span className="font-mono-tabular font-bold text-emerald-300">
                              +{cycleYield} {selectedResInfo?.resource.name ?? ''}/ciclo
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            <div className="text-xs text-slate-300 font-semibold">
                              Vincular Naves Reservas à Coleta ({count}/3)
                            </div>
                            {reserveShips.map((s) => {
                              const isSelected = linkedUids.includes(s.uid);
                              const onLegacyPatrol = factionCmd.activePatrol?.shipUid === s.uid;
                              const sHull = HULLS_BY_ID[s.hullId];
                              return (
                                <div
                                  key={s.uid}
                                  className="flex items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-lg px-2.5 py-1.5"
                                >
                                  <div className="min-w-0">
                                    <div className="font-medium text-sm text-white flex items-center gap-1.5 flex-wrap">
                                      <span className="truncate">{s.customName}</span>
                                      {sHull && <RarityBadge rarity={sHull.rarity} />}
                                    </div>
                                    <div className="text-xs text-slate-400 truncate">
                                      {sHull?.name ?? s.hullId}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={onLegacyPatrol || (!isSelected && count >= 3)}
                                    onClick={() => {
                                      const nextUids = isSelected
                                        ? linkedUids.filter((id) => id !== s.uid)
                                        : [...linkedUids, s.uid];
                                      onConfigureResourceCollection?.(nextUids, activeResId);
                                    }}
                                    className={`px-3 py-1 rounded-lg text-[18px] font-semibold shrink-0 cursor-pointer disabled:opacity-40 ${
                                      isSelected
                                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                                        : 'bg-slate-800 hover:bg-slate-700 text-slate-100'
                                    }`}
                                  >
                                    {onLegacyPatrol ? 'Em Patrulha' : isSelected ? 'Coletando ✓' : 'Enviar'}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()
                  ) : factionCmd.rank3Choice === 'esquadrao' ? (
                    <div className="bg-slate-900/75 border border-sky-500/35 rounded-xl p-2.5 space-y-2">
                      <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-300">
                          Esquadrão Ativo:{' '}
                          <strong className="text-sky-300">{squadronStatus.ships.length}/3 naves</strong>
                        </span>
                        <span className="font-mono-tabular font-bold text-emerald-300">
                          +{squadronStatus.bonusPct}% Ataque e Escudo
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {reserveShips.map((s) => {
                          const linked = (factionCmd.squadronShipUids ?? []).includes(s.uid);
                          const onLegacyPatrol = factionCmd.activePatrol?.shipUid === s.uid;
                          const sLv = computeShipTechLevel(s);
                          const sHull = HULLS_BY_ID[s.hullId];
                          return (
                            <div
                              key={s.uid}
                              className="flex items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-lg px-2.5 py-1.5"
                            >
                              <div className="min-w-0">
                                <div className="font-medium text-sm text-white flex items-center gap-1.5 flex-wrap">
                                  <span className="truncate">{s.customName}</span>
                                  {sHull && <RarityBadge rarity={sHull.rarity} />}
                                  <span className="text-xs text-sky-300 font-mono-tabular">
                                    (+{sLv}%)
                                  </span>
                                </div>
                                <div className="text-xs text-slate-400 truncate">
                                  {sHull?.name ?? s.hullId}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={onLegacyPatrol || (!linked && squadronStatus.ships.length >= 3)}
                                onClick={() => onToggleSquadronShip?.(s.uid)}
                                className={`px-3 py-1 rounded-lg text-[18px] font-semibold shrink-0 cursor-pointer disabled:opacity-40 ${
                                  linked
                                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                                    : 'bg-slate-800 hover:bg-slate-700 text-slate-100'
                                }`}
                              >
                                {onLegacyPatrol ? 'Em Patrulha' : linked ? 'Vinculada ✓' : 'Vincular'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 italic bg-slate-900/60 border border-slate-800 rounded-lg p-2.5">
                      Escolha acima entre <strong>Formar Esquadrão</strong> ou <strong>Coleta Estratégica</strong> para vincular suas naves reservas.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Patente 5: Ofensiva Coordenada */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-rose-400" />
                  <span>Ordenar Ofensiva Coordenada (Patente 5+)</span>
                </div>
                <span className="text-xs font-mono-tabular text-slate-400">
                  {rankInfo.current.rank >= 5
                    ? factionCmd.lastOffensiveCycle === campaign.galacticCycle
                      ? 'Usada neste ciclo'
                      : 'Disponível (600 cr)'
                    : 'Requer 300 Reputação'}
                </span>
              </div>
              {rankInfo.current.rank < 5 ? (
                <p className="text-sm text-slate-400">
                  Na Patente 5 (Almirante de Frota), mobilize frotas para avançar +15 pontos (+20 em Pat. 7) em uma frente ativa.
                </p>
              ) : chosenFactionWars.length === 0 ? (
                <p className="text-sm text-slate-400 italic">
                  Sua facção não possui guerras ativas no momento.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={offensiveWarId}
                    onChange={(e) => setOffensiveWarId(e.target.value)}
                    className="flex-1 min-w-[160px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 text-sm"
                  >
                    {chosenFactionWars.map((w) => {
                      const enemyId = w.factionAId === campaign.chosenFactionId ? w.factionBId : w.factionAId;
                      return (
                        <option key={w.id} value={w.id}>
                          Contra {FACTIONS_BY_ID[enemyId]?.name ?? enemyId}
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    disabled={
                      !onOrderOffensive ||
                      !offensiveWarId ||
                      factionCmd.lastOffensiveCycle === campaign.galacticCycle ||
                      campaign.credits < 600
                    }
                    onClick={() => onOrderOffensive?.(offensiveWarId)}
                    className={`px-3 py-1.5 rounded-lg font-semibold text-[18px] ${
                      factionCmd.lastOffensiveCycle !== campaign.galacticCycle && campaign.credits >= 600
                        ? 'bg-rose-500 hover:bg-rose-400 text-white cursor-pointer'
                        : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Ofensiva (-600 cr)
                  </button>
                </div>
              )}
            </div>

            {/* Patente 6: Diplomacia Executiva */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Handshake className="w-4 h-4 text-amber-400" />
                  <span>Diplomacia Executiva (Patente 6+)</span>
                </div>
                <span className="text-xs font-mono-tabular text-slate-400">
                  {rankInfo.current.rank >= 6
                    ? factionCmd.lastDiplomacyCycle === campaign.galacticCycle
                      ? 'Usada neste ciclo'
                      : 'Disponível (1x/ciclo)'
                    : 'Requer 450 Reputação'}
                </span>
              </div>
              {rankInfo.current.rank < 6 ? (
                <p className="text-sm text-slate-400">
                  Na Patente 6 (Alto Comissário), negocie Cessar-Fogo imediato ou declare Guerra Aberta contra rivais.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={diploTargetFactionId}
                    onChange={(e) => setDiploTargetFactionId(e.target.value)}
                    className="flex-1 min-w-[160px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 text-sm"
                  >
                    {rivalFactions.map((rf) => (
                      <option key={rf.id} value={rf.id}>
                        {rf.name} {rf.atWar ? '(Em Guerra)' : '(Em Paz)'}
                      </option>
                    ))}
                  </select>
                  {(() => {
                    const selRival = rivalFactions.find((r) => r.id === diploTargetFactionId);
                    const used = factionCmd.lastDiplomacyCycle === campaign.galacticCycle;
                    if (!selRival) return null;
                    return selRival.atWar ? (
                      <button
                        type="button"
                        disabled={!onExecutiveDiplomacy || used || campaign.credits < 900}
                        onClick={() => onExecutiveDiplomacy?.('ceasefire', selRival.id)}
                        className={`px-3 py-1.5 rounded-lg font-semibold text-[18px] ${
                          !used && campaign.credits >= 900
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Cessar-Fogo (-900 cr)
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!onExecutiveDiplomacy || used || campaign.credits < 750}
                        onClick={() => onExecutiveDiplomacy?.('declare_war', selRival.id)}
                        className={`px-3 py-1.5 rounded-lg font-semibold text-[18px] ${
                          !used && campaign.credits >= 750
                            ? 'bg-rose-500 hover:bg-rose-400 text-white cursor-pointer'
                            : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Declarar Guerra (-750 cr)
                      </button>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Patente 6+: Aliança de Guerra & Coalizão Conjunta (2x1, 3x1, 4x1) */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Handshake className="w-4 h-4 text-cyan-400" />
                  <span>Alianças de Guerra & Coalizão (Patente 6+)</span>
                </div>
                <span className="text-xs font-mono-tabular text-slate-400">
                  {rankInfo.current.rank >= 6 ? `${myWarAllies.length} aliado(s)` : 'Requer 450 Reputação'}
                </span>
              </div>
              {rankInfo.current.rank < 6 ? (
                <p className="text-sm text-slate-400">
                  Na Patente 6 (Alto Comissário), se possuir ao menos 300 de reputação com uma facção, firme Aliança de Guerra (-1.200 cr) e convoque aliados para guerras em coalizão (2×1, 3×1, 4×1).
                </p>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={allianceTargetId}
                      onChange={(e) => setAllianceTargetId(e.target.value)}
                      className="flex-1 min-w-[160px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 text-sm"
                    >
                      {rivalFactions
                        .filter((r) => !(campaign.eliminatedFactionIds ?? []).includes(r.id))
                        .map((r) => {
                          const rep = campaign.factionRenown[r.id] ?? 0;
                          const allied = myWarAllies.includes(r.id);
                          return (
                            <option key={r.id} value={r.id}>
                              {r.name} · Rep. {rep} {allied ? '(Aliada)' : r.atWar ? '(Em Guerra)' : ''}
                            </option>
                          );
                        })}
                    </select>
                    {(() => {
                      const rep = campaign.factionRenown[allianceTargetId] ?? 0;
                      const alreadyAllied = myWarAllies.includes(allianceTargetId);
                      const atWar = rivalFactions.find((r) => r.id === allianceTargetId)?.atWar ?? false;
                      const canReq = !alreadyAllied && !atWar && rep >= 300 && campaign.credits >= 1200;
                      return (
                        <button
                          type="button"
                          disabled={!onRequestWarAlliance || !canReq}
                          onClick={() => onRequestWarAlliance?.(allianceTargetId)}
                          className={`px-3 py-1.5 rounded-lg font-semibold text-[18px] ${
                            canReq
                              ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {alreadyAllied ? 'Aliada' : 'Aliança de Guerra (-1.200 cr)'}
                        </button>
                      );
                    })()}
                  </div>

                  {chosenFactionWars.length > 0 && myWarAllies.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/80">
                      <select
                        value={jointWarEnemyId}
                        onChange={(e) => setJointWarEnemyId(e.target.value)}
                        className="flex-1 min-w-[160px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 text-sm"
                      >
                        {rivalFactions
                          .filter((r) => r.atWar)
                          .map((r) => (
                            <option key={r.id} value={r.id}>
                              Coalizão contra {r.name}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!onCallAlliesToWar || !jointWarEnemyId || campaign.credits < 800}
                        onClick={() => onCallAlliesToWar?.(jointWarEnemyId)}
                        className={`px-3 py-1.5 rounded-lg font-semibold text-[18px] ${
                          jointWarEnemyId && campaign.credits >= 800
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Convocar Aliados (-800 cr)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Patente 6+: Vassalagem & Rendição + Hegemonia Galáctica */}
            <div className="bg-slate-950/85 border border-purple-500/35 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-purple-200 flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-purple-400" />
                  <span>Vassalagem & Hegemonia Galáctica (Patente 6+)</span>
                </div>
                {campaign.galacticFederationActive ? (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-semibold">
                    Federação Ativa
                  </span>
                ) : campaign.hegemonyEnding === 'anexacao' ? (
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-semibold">
                    Anexação Executada
                  </span>
                ) : null}
              </div>

              {(() => {
                const myVassals = Object.entries(campaign.vassals ?? {}).filter(
                  ([, info]) => info.overlordFactionId === campaign.chosenFactionId
                );
                const surrenderCandidates =
                  rankInfo.current.rank >= 6
                    ? chosenFactionWars
                        .map((w) => (w.factionAId === campaign.chosenFactionId ? w.factionBId : w.factionAId))
                        .map((enemyId) => ({
                          enemyId,
                          name: FACTIONS_BY_ID[enemyId]?.name ?? enemyId,
                          surr: computeSurrenderProbability(enemyId, campaign.chosenFactionId, campaign),
                        }))
                        .filter((row) => row.surr.eligible)
                    : [];

                return (
                  <div className="space-y-2 text-sm">
                    {myVassals.length > 0 ? (
                      <div className="space-y-1">
                        {myVassals.map(([vId, vInfo]) => (
                          <div
                            key={vId}
                            className="flex items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-2.5 py-1.5"
                          >
                            <span className="font-semibold text-white inline-flex items-center gap-2 min-w-0">
                              <FactionFlag factionId={vId} size={22} />
                              <span className="truncate">{FACTIONS_BY_ID[vId]?.name ?? vId}</span>
                            </span>
                            <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 text-xs font-semibold uppercase">
                              {vInfo.statute === 'protetorado'
                                ? 'Protetorado (10%)'
                                : vInfo.statute === 'colonia'
                                ? 'Colônia (Preços Fixos)'
                                : 'Servidão (Alto Tributo)'}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        Nenhuma facção vassala subordinada ainda. Derrote rivais em série ou enfraqueça sua economia para forçar rendições.
                      </p>
                    )}

                    {surrenderCandidates.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        {surrenderCandidates.map((cand) => (
                          <div
                            key={cand.enemyId}
                            className="flex flex-wrap items-center justify-between gap-2 bg-rose-950/30 border border-rose-500/40 rounded-lg px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-rose-200">{cand.name} à beira do colapso</div>
                              <div className="text-xs text-rose-300/80">
                                Chance de rendição {cand.surr.probabilityPct}% ({cand.surr.reason})
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!onDemandSurrender}
                              onClick={() => onDemandSurrender?.(cand.enemyId)}
                              className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-[18px] text-white font-semibold shrink-0 cursor-pointer"
                            >
                              Exigir Rendição
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                      <p className="text-sm text-slate-300 flex-1 min-w-[200px]">
                        {campaign.galacticFederationActive
                          ? 'Paz universal instaurada pela Federação Galáctica (0% inflação, livre comércio).'
                          : hegemonyCheck.eligible
                          ? 'Decreto Supremo liberado: escolha Anexação Total ou Federação Galáctica.'
                          : hegemonyCheck.reason}
                      </p>
                      {!campaign.galacticFederationActive && (
                        <button
                          type="button"
                          disabled={!hegemonyCheck.eligible || !onOpenHegemonyDecree}
                          onClick={onOpenHegemonyDecree}
                          className={`px-3 py-1.5 rounded-lg font-bold text-[18px] shrink-0 ${
                            hegemonyCheck.eligible && onOpenHegemonyDecree
                              ? 'bg-purple-500 hover:bg-purple-400 text-white cursor-pointer'
                              : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Decreto Supremo
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Patente 7: Comando Supremo */}
            <div className="bg-slate-950/85 border border-amber-500/40 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-amber-300 flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span>Diretivas do Capitão Supremo (Patente 7)</span>
                </div>
                <span className="text-xs font-mono-tabular text-amber-200">
                  {rankInfo.isSupremeCaptain ? 'Líder Ativo' : 'Bloqueado'}
                </span>
              </div>
              {!rankInfo.isSupremeCaptain ? (
                <p className="text-sm text-slate-400">
                  Ao assumir a Capitania Suprema, defina qual sistema selvagem será colonizado no próximo ciclo, marque um inimigo prioritário (+10 pts/ciclo) e ative a Frota Capitânia defensiva.
                </p>
              ) : (
                <div className="space-y-2">
                  <div className="space-y-1">
                    <label className="text-xs text-slate-400 flex items-center gap-1">
                      <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                      Alvo de Colonização da Facção (Próximo Ciclo)
                    </label>
                    <select
                      value={factionCmd.supremeColonizeSystemId ?? ''}
                      onChange={(e) => onSetSupremeColonize?.(e.target.value || null)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 text-sm"
                    >
                      <option value="">Automático (fronteira mais próxima)</option>
                      {wildCandidates.map((ws) => (
                        <option key={ws.id} value={ws.id}>
                          {ws.name} (Nv Tec {ws.techLevel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-400 flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-rose-400" />
                      Frente de Guerra Prioritária (+10 pts/ciclo)
                    </label>
                    <select
                      value={factionCmd.supremePriorityEnemyFactionId ?? ''}
                      onChange={(e) => onSetSupremePriorityEnemy?.(e.target.value || null)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 text-sm"
                    >
                      <option value="">Sem foco prioritário</option>
                      {rivalFactions
                        .filter((r) => r.atWar)
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <p className="text-sm text-slate-300 flex-1 min-w-[200px]">
                      Frota Capitânia Defensiva: impede recuo das frentes neste ciclo.
                    </p>
                    <button
                      type="button"
                      disabled={
                        !onActivateSupremeShield ||
                        factionCmd.supremeShieldCycle === campaign.galacticCycle
                      }
                      onClick={onActivateSupremeShield}
                      className={`px-3 py-1.5 rounded-lg font-semibold text-[18px] shrink-0 flex items-center gap-1.5 ${
                        factionCmd.supremeShieldCycle === campaign.galacticCycle
                          ? 'bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 cursor-default'
                          : 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {factionCmd.supremeShieldCycle === campaign.galacticCycle
                        ? 'Bloqueio Ativo'
                        : 'Ativar Frota Capitânia'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Hierarquia Completa 1..7 */}
            <div className="space-y-1.5 pt-1">
              <h3 className="font-display text-2xl font-bold text-white">
                Hierarquia de Patentes da Facção
              </h3>
              {FACTION_RANKS.filter((r) => r.rank > 0).map((r) => {
                const unlocked = rankInfo.current.rank >= r.rank;
                const isCur = rankInfo.current.rank === r.rank;
                return (
                  <div
                    key={r.rank}
                    className={`rounded-xl border px-3 py-2 space-y-1 ${
                      isCur
                        ? 'bg-cyan-950/40 border-cyan-400/70'
                        : unlocked
                          ? 'bg-slate-950/80 border-emerald-500/35'
                          : 'bg-slate-950/60 border-slate-800/80 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-sm text-white flex items-center gap-1.5">
                        {unlocked ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <span>
                          Patente {r.rank} · {r.title}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-xs text-cyan-300">
                        {r.minRenown}+ Reputação
                      </span>
                    </div>
                    <p className="text-sm text-slate-300">{r.tacticalSummary}</p>
                    <div className="text-xs text-amber-300/90">{r.economySummary}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : filterMode === 'cronicas' ? (
          <div className="space-y-2">
            <h3 className="font-display text-2xl font-bold flex items-center gap-2 text-amber-300">
              <Flag className="w-5 h-5" />
              <span>Crônicas de Fronteira & Conquistas</span>
            </h3>
            {campaign.warHistory.length === 0 ? (
              <p className="text-sm text-slate-400 italic bg-slate-950/70 border border-slate-800 rounded-xl p-4 text-center">
                Nenhuma conquista ou colonização registrada ainda.
              </p>
            ) : (
              <div className="space-y-1.5">
                {campaign.warHistory.slice(0, 30).map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2 text-sm flex items-start gap-2"
                  >
                    {entry.kind === 'colonizacao' ? (
                      <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Trophy className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-mono-tabular text-xs text-cyan-400 mr-1.5">
                        [Ciclo {entry.cycle}]
                      </span>
                      <span className="text-slate-200">{entry.text}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : visibleWars.length === 0 ? (
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-6 text-center space-y-2">
            <ShieldAlert className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-sm font-semibold text-slate-200">
              {filterMode === 'mine'
                ? 'A facção da nave pilotada está em paz no momento.'
                : 'Nenhuma frente de guerra ativa no momento.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleWars.map((war) => {
              const facA = FACTIONS_BY_ID[war.factionAId];
              const facB = FACTIONS_BY_ID[war.factionBId];
              if (!facA || !facB) return null;

              const sysCountA = ownedCounts[war.factionAId] ?? 0;
              const sysCountB = ownedCounts[war.factionBId] ?? 0;
              const involvesPlayer =
                war.factionAId === pilotedFactionId || war.factionBId === pilotedFactionId;

              const chanceA = warAdvanceChance(military[war.factionAId] ?? 0, military[war.factionBId] ?? 0);
              const chanceB = 1 - chanceA;
              const score = Math.max(0, Math.min(100, war.score));

              const advancerFac =
                typeof war.lastDelta === 'number' && war.lastDelta !== 0
                  ? war.lastDelta > 0
                    ? facA
                    : facB
                  : null;

              const leftPct = Math.max(0, Math.min(100, 100 - score));
              const rightPct = 100 - leftPct;

              return (
                <div
                  key={war.id}
                  className="bg-slate-950/85 border rounded-xl p-3 space-y-2.5"
                  style={{
                    borderColor: involvesPlayer
                      ? `${pilotedFac?.color ?? '#fbbf24'}99`
                      : 'rgb(30 41 59)',
                  }}
                >
                  {(involvesPlayer || (warCountByFaction[war.factionAId] ?? 0) > 1 || (warCountByFaction[war.factionBId] ?? 0) > 1) && (
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-xs font-semibold">
                      <div className="flex items-center gap-1.5 justify-start min-w-0 flex-wrap">
                        {war.factionBId === pilotedFactionId && (
                          <span
                            className="px-2 py-0.5 rounded border shrink-0"
                            style={{
                              color: pilotedFac?.color ?? '#fbbf24',
                              borderColor: `${pilotedFac?.color ?? '#fbbf24'}66`,
                              backgroundColor: `${pilotedFac?.color ?? '#fbbf24'}1a`,
                            }}
                          >
                            Facção da Nave
                          </span>
                        )}
                        {(warCountByFaction[war.factionBId] ?? 0) > 1 && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300 shrink-0">
                            lutando outras {(warCountByFaction[war.factionBId] ?? 0) - 1} guerras
                          </span>
                        )}
                      </div>
                      <div />
                      <div className="flex items-center gap-1.5 justify-end text-right min-w-0 flex-wrap">
                        {(warCountByFaction[war.factionAId] ?? 0) > 1 && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300 shrink-0">
                            lutando outras {(warCountByFaction[war.factionAId] ?? 0) - 1} guerras
                          </span>
                        )}
                        {war.factionAId === pilotedFactionId && (
                          <span
                            className="px-2 py-0.5 rounded border shrink-0"
                            style={{
                              color: pilotedFac?.color ?? '#fbbf24',
                              borderColor: `${pilotedFac?.color ?? '#fbbf24'}66`,
                              backgroundColor: `${pilotedFac?.color ?? '#fbbf24'}1a`,
                            }}
                          >
                            Facção da Nave
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Faction VS Header */}
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FactionCrest factionId={facB.id} color={facB.color} axis={facB.axis} size={36} />
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate" style={{ color: facB.color }}>
                          {facB.name}
                        </div>
                        <div className="text-xs text-slate-400 font-mono-tabular flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-0.5">
                            <Globe2 className="w-3 h-3 text-slate-500" />
                            {sysCountB}
                          </span>
                          <span className="text-amber-200">Poder {military[war.factionBId] ?? 0}</span>
                          <span className="inline-flex items-center gap-0.5 text-amber-300">
                            <Trophy className="w-3 h-3 text-amber-400" />
                            {war.capturesB}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-1">
                      <div className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-xs font-mono-tabular font-bold text-rose-400">
                        ×
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded border text-xs font-semibold uppercase tracking-wide ${
                          war.origin === 'conjunta'
                            ? 'text-sky-300 border-sky-500/40 bg-sky-500/10'
                            : 'text-rose-300 border-rose-500/40 bg-rose-500/10'
                        }`}
                      >
                        {war.origin === 'conjunta' ? 'Guerra conjunta' : 'Guerra nativa'}
                      </span>
                      {war.origin === 'conjunta' && war.supportedFactionId && FACTIONS_BY_ID[war.supportedFactionId] && (
                        <span className="text-xs text-slate-400 text-center max-w-[140px] leading-tight">
                          em apoio a {FACTIONS_BY_ID[war.supportedFactionId].name}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 min-w-0 text-right">
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate" style={{ color: facA.color }}>
                          {facA.name}
                        </div>
                        <div className="text-xs text-slate-400 font-mono-tabular flex flex-wrap items-center justify-end gap-1.5">
                          <span className="inline-flex items-center gap-0.5 text-amber-300">
                            {war.capturesA}
                            <Trophy className="w-3 h-3 text-amber-400" />
                          </span>
                          <span className="text-amber-200">Poder {military[war.factionAId] ?? 0}</span>
                          <span className="inline-flex items-center gap-0.5">
                            {sysCountA}
                            <Globe2 className="w-3 h-3 text-slate-500" />
                          </span>
                        </div>
                      </div>
                      <FactionCrest factionId={facA.id} color={facA.color} axis={facA.axis} size={36} />
                    </div>
                  </div>

                  {/* Frontline Tug-of-War Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular font-semibold">
                      <span style={{ color: facB.color }}>{leftPct}%</span>
                      <span style={{ color: facA.color }}>{rightPct}%</span>
                    </div>

                    <div className="relative w-full h-4 rounded-full bg-slate-900 border border-slate-700/90 overflow-hidden flex">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${leftPct}%`, backgroundColor: facB.color }}
                      />
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${rightPct}%`, backgroundColor: facA.color }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-1.5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.95)] -translate-x-1/2 transition-all duration-300"
                        style={{ left: `${leftPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono-tabular font-semibold" style={{ color: facB.color }}>
                        {Math.round(chanceB * 100)}%
                      </span>
                      <span className="text-slate-200 font-medium truncate">Chance de avanço</span>
                      <span className="font-mono-tabular font-semibold" style={{ color: facA.color }}>
                        {Math.round(chanceA * 100)}%
                      </span>
                    </div>
                  </div>

                  {advancerFac && typeof war.lastDelta === 'number' && (
                    <div className="text-xs text-slate-400 flex items-center justify-between bg-slate-900/75 border border-slate-800 rounded-lg px-2.5 py-1">
                      <span className="truncate">{war.lastSummary ?? 'Frente equilibrada'}</span>
                      <span
                        className="font-mono-tabular font-semibold shrink-0 ml-2"
                        style={{ color: advancerFac.color }}
                      >
                        +{Math.abs(war.lastDelta)}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
});

