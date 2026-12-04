import React, { useEffect, useMemo, useState } from 'react';
import {
  Rocket,
  Shield,
  Users,
  X,
  ArrowUpDown,
  Trash2,
  Sparkles,
  Crosshair,
  Fuel,
  Gauge,
  HeartPulse,
  Compass,
  Cpu,
  Flag,
  Landmark,
  Package,
  User,
  Plus,
  Award,
} from 'lucide-react';
import type { CharacterAttributeId, CrewRole, InventoryItemRecord, OwnedShip, PlayerCampaignState } from '../types/game';
import {
  CONSUMABLES_BY_ID,
  EXTRACTORS_BY_ID,
  HULLS_BY_ID,
  JUMP_DRIVES_BY_ID,
  RESOURCES_BY_ID,
  SUIT_GEAR_BY_ID,
  UTILITY_BY_ID,
} from '../data/items';
import { FACTIONS_BY_ID, LIFE_FORMS_BY_ID, SPECIES_BY_ID } from '../data/lifeforms';
import { DEFAULT_ORIGIN_BONUSES, SPECIAL_ABILITIES_BY_ID } from '../data/originPerks';
import {
  compartmentUsed,
  computeCrewBonuses,
  computeCrewEquipmentMaintenance,
  computeCrewHarmony,
  computeCrewMemberSupplyPerMin,
  computeCrewSupplyDrainPerSec,
  computeShipDerivedStats,
  computeShipTechLevel,
  crewHealthRatio,
  getCrewItemMaintenancePerCycle,
  getCrewManualExtractorIds,
  getCrewSuitIds,
  getSuitGearEffectiveStats,
  isCrewEquipableItem,
  isManualExtractor,
  TECH_SYNERGY_BONUS,
  getMaxShipExtractors,
} from '../engine/combat';
import {
  CHARACTER_ATTRIBUTE_LIST,
  CHARACTER_ATTRIBUTE_MAX,
  computeCharacterModifiers,
  normalizeCharacterProgress,
  xpRequiredForLevel,
} from '../engine/character';
import { FACTION_VAULT_FEE_PER_ITEM, factionVaultFee, factionVaultItemCount, normalizeFactionVault } from '../engine/factionVault';
import {
  EXTRACTION_CLASS_LABELS,
  formatJumpRange,
  getCanonicalItemMeta,
  HUD_METRIC_COLORS,
  RARITY_STYLES,
  SUIT_GEAR_CATEGORY_LABELS,
  TECH_CATEGORY_META,
} from '../utils/formatting';
import { CreatureCard } from './CreatureCard';
import { CrewPortraitSprite, EquipmentSprite, FactionFlag, HullSprite, ResourceSprite } from './SpriteArt';
import { RarityBadge, TechCategoryBadge } from './TechCategoryBadge';

const ROLE_INFO: Record<CrewRole, { label: string; desc: string }> = {
  piloto_navegador: { label: 'Piloto Navegador', desc: 'Reduz consumo de combustível em saltos e voos' },
  piloto_combate: { label: 'Piloto de Combate', desc: 'Aumenta capacidade máxima e recarga dos escudos' },
  engenheiro: { label: 'Engenheiro', desc: 'Restauração gradual do casco e bônus em kits de reparo' },
  negociador: { label: 'Negociador', desc: 'Melhora preços de compra e venda nos mercados' },
  explorador: { label: 'Explorador', desc: 'Melhora expedições em solo e reduz dano ambiental' },
  minerador: { label: 'Minerador', desc: 'Aumenta velocidade e rendimento de extração contínua' },
  diplomata: { label: 'Diplomata', desc: 'Aumenta reputação ganho, agiliza contato e facilita aliança' },
  mestre_tripulacao: { label: 'Mestre de Tripulação', desc: 'Reduz fortemente o consumo de suprimentos e barateia contratação' },
};

const CATEGORY_LABELS: Record<string, string> = {
  weapon: 'Arma',
  shield: 'Escudo',
  jumpDrive: 'Motor de Salto',
  extractor: 'Extrator',
  utility: 'Utilidade',
  suit: 'Traje & Solo',
};

const vaultButtonClass =
  'px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-[18px] shrink-0 cursor-pointer';

function SendToVaultButtons({ qty, onSend }: { qty: number; onSend: (amount: number) => void }) {
  return (
    <>
      <button type="button" onClick={() => onSend(1)} className={vaultButtonClass}>
        Enviar para o Cofre
      </button>
      {qty > 1 && (
        <button type="button" onClick={() => onSend(qty)} className={vaultButtonClass}>
          Enviar Tudo
        </button>
      )}
    </>
  );
}

function getSkillBadge(skill: number): { label: string; badge: string } {
  if (skill >= 88) return { label: `Elite · ${skill}`, badge: 'bg-amber-500/15 border-amber-400/60 text-amber-300' };
  if (skill >= 72) return { label: `Veterano · ${skill}`, badge: 'bg-purple-500/15 border-purple-400/50 text-purple-300' };
  if (skill >= 55) return { label: `Perito · ${skill}`, badge: 'bg-sky-500/15 border-sky-400/50 text-sky-300' };
  if (skill >= 35) return { label: `Experiente · ${skill}`, badge: 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300' };
  return { label: `Aprendiz · ${skill}`, badge: 'bg-slate-800 border-slate-600 text-slate-300' };
}

interface ShipAndCrewPanelProps {
  campaign: PlayerCampaignState;
  inOrbit: boolean;
  damageItemCooldownSec?: number;
  onClose: () => void;
  onUseConsumable: (consumableId: string) => void;
  onEquipFromDepot: (depotUid: string) => void;
  onUnequip: (
    category: 'weapon' | 'shield' | 'jumpDrive' | 'extractor' | 'utility' | 'suit',
    itemId: string,
    slotIndex: number
  ) => void;
  onUnequipCrewGear: (crewGearUid: string) => void;
  onSwitchShip: (shipUid: string) => void;
  onToggleCrewStatus: (crewId: string) => void;
  onDismissCrew: (crewId: string) => void;
  onSendResourceToVault: (resourceId: string, qty: number) => void;
  onSendConsumableToVault: (consumableId: string, qty: number) => void;
  onSendDepotToVault: (depotUid: string) => void;
  onSendInstalledToVault: (
    category: InventoryItemRecord['category'],
    itemId: string,
    slotIndex: number
  ) => void;
  onSendCrewGearToVault: (crewGearUid: string) => void;
  onEquipFromVault: (gearUid: string, shipUid: string) => void;
  onWithdrawResource: (resourceId: string, qty: number) => void;
  onWithdrawConsumable: (consumableId: string, qty: number) => void;
  onWithdrawGear: (gearUid: string) => void;
  onUseVaultConsumable: (consumableId: string) => void;
  onSpendAttributePoint: (attrId: CharacterAttributeId) => void;
  tutorialSync?: {
    seq: number;
    tab?: 'nave' | 'personagem' | 'tripulacao' | 'compartimento' | 'frota' | 'cofre';
  };
}

export const ShipAndCrewPanel: React.FC<ShipAndCrewPanelProps> = ({
  campaign,
  inOrbit: _inOrbit,
  damageItemCooldownSec = 0,
  onClose,
  onUseConsumable,
  onEquipFromDepot,
  onUnequip,
  onUnequipCrewGear,
  onSwitchShip,
  onToggleCrewStatus,
  onDismissCrew,
  onSendResourceToVault,
  onSendConsumableToVault,
  onSendDepotToVault,
  onSendInstalledToVault,
  onSendCrewGearToVault,
  onEquipFromVault,
  onWithdrawResource,
  onWithdrawConsumable,
  onWithdrawGear,
  onUseVaultConsumable,
  onSpendAttributePoint,
  tutorialSync,
}) => {
  const [tab, setTab] = useState<'nave' | 'personagem' | 'tripulacao' | 'compartimento' | 'frota' | 'cofre'>('nave');
  const [equipShipUid, setEquipShipUid] = useState(campaign.activeShipUid);

  useEffect(() => {
    if (tutorialSync?.tab) {
      setTab(tutorialSync.tab);
    }
  }, [tutorialSync]);

  const bonuses = useMemo(() => computeCrewBonuses(campaign), [campaign]);
  const character = useMemo(() => normalizeCharacterProgress(campaign.character), [campaign.character]);
  const charMods = useMemo(() => computeCharacterModifiers(character), [character]);
  const playerSpecies = SPECIES_BY_ID[campaign.chosenSpeciesId];
  const playerLifeForm = playerSpecies ? LIFE_FORMS_BY_ID[playerSpecies.lifeFormId] : undefined;
  const originFaction = FACTIONS_BY_ID[campaign.chosenFactionId];
  const xpForNext = xpRequiredForLevel(character.level);
  const xpPct = Math.min(100, Math.round((character.xp / Math.max(1, xpForNext)) * 100));
  const ship = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const stats = useMemo(() => computeShipDerivedStats(ship, bonuses), [ship, bonuses]);
  const hull = HULLS_BY_ID[ship.hullId];
  const jumpDrive = ship.jumpDriveId ? JUMP_DRIVES_BY_ID[ship.jumpDriveId] : undefined;
  const hullStyle = RARITY_STYLES[hull.rarity] ?? RARITY_STYLES.comum;
  const hullMeta = getCanonicalItemMeta('hull', hull.id, bonuses.activeTechCategory);
  const weaponMeta = ship.weaponId
    ? getCanonicalItemMeta('weapon', ship.weaponId, bonuses.activeTechCategory)
    : null;
  const shipFac = FACTIONS_BY_ID[ship.factionId ?? campaign.chosenFactionId];
  const shipColor = ship.color ?? shipFac?.color ?? hull.color ?? '#38bdf8';

  const activeCrew = campaign.crew.filter((c) => c.status === 'ativo');
  const reserveCrew = campaign.crew.filter((c) => c.status === 'reserva');
  const supplyDrainPerSec = computeCrewSupplyDrainPerSec(campaign.crew, bonuses.supplyCostMult);
  const cargoTotal = compartmentUsed(campaign, ship);

  const crewEquipment = campaign.crewEquipment ?? [];
  const crewMaint = computeCrewEquipmentMaintenance(campaign);
  const crewSuitIds = getCrewSuitIds(campaign);
  const crewManualExtractorIds = getCrewManualExtractorIds(campaign);
  const suitGearEquipped = crewSuitIds.map((id) => SUIT_GEAR_BY_ID[id]).filter(Boolean);
  const suitEffectiveStats = getSuitGearEffectiveStats(crewSuitIds, bonuses.activeTechCategory);
  const suitExplorationBonus = suitEffectiveStats.explorationBonus;
  const suitCombatPower = suitEffectiveStats.combatPower;
  const suitHazardProtections = new Set(suitGearEquipped.map((g) => g.hazardType).filter(Boolean)).size;
  const depotCrewEquipable = ship.depot.filter((item) => isCrewEquipableItem(item.category, item.itemId));
  const maxShipExtractors = getMaxShipExtractors(hull);

  const utilitiesEquipped = ship.utilityIds.map((id) => UTILITY_BY_ID[id]).filter(Boolean);
  const utilityCargoBonus = utilitiesEquipped
    .filter((u) => u.kind === 'carga')
    .reduce(
      (s, u) =>
        s + Math.round(u.bonusValue * (u.factionStyle === bonuses.activeTechCategory ? 1 + TECH_SYNERGY_BONUS.utilityPct : 1)),
      0
    );
  const utilityFuelBonus = utilitiesEquipped
    .filter((u) => u.kind === 'tanque')
    .reduce(
      (s, u) =>
        s + Math.round(u.bonusValue * (u.factionStyle === bonuses.activeTechCategory ? 1 + TECH_SYNERGY_BONUS.utilityPct : 1)),
      0
    );

  const harmony = useMemo(() => computeCrewHarmony(campaign), [campaign]);
  const maxCrewHealth = 100 + Math.max(0, campaign.healthPotency ?? 0);
  const currentCrewHealth = Math.round(campaign.crewHealth ?? 100);
  const healthRatio = crewHealthRatio(campaign);
  const crewEfficiencyPct = Math.round(
    (campaign.supplies > 0 ? 1 : 0.5) * healthRatio * harmony.efficiencyMult * 100
  );
  const activeMaster = activeCrew.find((m) => m.role === 'mestre_tripulacao');
  const masterRawSkill = activeMaster
    ? activeMaster.skill * (campaign.supplies > 0 ? 1 : 0.5) * harmony.efficiencyMult
    : 0;
  const abilityHealthRegen = (campaign.specialAbilityIds ?? []).reduce(
    (sum, id) => sum + (SPECIAL_ABILITIES_BY_ID[id]?.healthRegenPerSec ?? 0),
    0
  );
  const buffCrewHealthRate = campaign.eventCrewBuffLabel
    ? /Fadiga/i.test(campaign.eventCrewBuffLabel)
      ? -0.1
      : 0.25
    : 0;
  const crewHealthRegenPerSec = masterRawSkill * 0.004 + abilityHealthRegen + buffCrewHealthRate;
  const fuelEconomyPct = Math.round((1 - stats.fuelEfficiency) * 100);

  const fuelPerLy = (2.1 * stats.fuelEfficiency).toFixed(2);
  const maxReachableLy = Math.floor(campaign.fuel / Math.max(0.2, 2.1 * stats.fuelEfficiency));

  const equipmentSlots = useMemo(() => {
    type EquipCategory = 'weapon' | 'shield' | 'jumpDrive' | 'extractor' | 'utility' | 'suit';
    const slots: Array<{
      key: string;
      slotLabel: string;
      category: EquipCategory;
      itemId: string | null;
      slotIndex: number;
      emptyHint: string;
    }> = [];

    slots.push({
      key: 'jd_0',
      slotLabel: 'Motor de Salto',
      category: 'jumpDrive',
      itemId: ship.jumpDriveId || null,
      slotIndex: 0,
      emptyHint: 'Sem motor de salto. A nave não deixa o sistema até equipar um.',
    });

    const wSlots = Math.max(1, hull.weaponSlots);
    for (let i = 0; i < wSlots; i++) {
      slots.push({
        key: `wpn_${i}`,
        slotLabel: wSlots > 1 ? `Armamento ${i + 1}/${wSlots}` : 'Armamento',
        category: 'weapon',
        itemId: i === 0 ? ship.weaponId || null : null,
        slotIndex: i,
        emptyHint: 'Encaixe de arma vazio. Equipe uma arma pelo compartimento.',
      });
    }

    for (let i = 0; i < hull.defenseSlots; i++) {
      slots.push({
        key: `sh_${i}`,
        slotLabel: `Escudo ${i + 1}/${hull.defenseSlots}`,
        category: 'shield',
        itemId: ship.shieldIds[i] ?? null,
        slotIndex: i,
        emptyHint: 'Encaixe de escudo vazio. Equipe um escudo pelo compartimento.',
      });
    }

    for (let i = 0; i < maxShipExtractors; i++) {
      slots.push({
        key: `ex_${i}`,
        slotLabel: `Extrator de Nave ${i + 1}/${maxShipExtractors}`,
        category: 'extractor',
        itemId: ship.extractorIds[i] ?? null,
        slotIndex: i,
        emptyHint: `Encaixe de extrator de nave vazio (máx. ${maxShipExtractors} por nave).`,
      });
    }

    for (let i = 0; i < hull.utilitySlots; i++) {
      slots.push({
        key: `ut_${i}`,
        slotLabel: `Utilidade ${i + 1}/${hull.utilitySlots}`,
        category: 'utility',
        itemId: ship.utilityIds[i] ?? null,
        slotIndex: i,
        emptyHint: 'Encaixe de utilidade vazio. Equipe um módulo pelo compartimento.',
      });
    }

    return slots;
  }, [ship, hull, maxShipExtractors]);

  const activeConsumables = Object.entries(campaign.consumables).filter(([, qty]) => qty > 0);
  const vault = useMemo(() => normalizeFactionVault(campaign.factionVault), [campaign.factionVault]);
  const vaultCount = factionVaultItemCount(vault);
  const vaultCycleFee = factionVaultFee(vault);
  const vaultFaction = FACTIONS_BY_ID[campaign.chosenFactionId];
  const cargoFree = Math.max(0, stats.cargoCapacity - cargoTotal);
  const equipShip = campaign.ships.find((entry) => entry.uid === equipShipUid) ?? ship;

  return (
    <div className="h-full flex flex-col gap-2.5 p-2.5 sm:p-3 bg-[#152036] text-slate-100 select-none overflow-hidden">
      {/* CARD 1: Non-minimizable Hero Card */}
      <section
        className="shrink-0 bg-[#1b2944]/95 border rounded-2xl p-3.5 shadow-lg"
        style={{ borderColor: `${shipColor}66` }}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-3 min-w-0">
            <HullSprite hullId={ship.hullId} size={48} colorOverride={shipColor} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-display text-2xl font-bold text-white truncate">
                  {ship.customName}
                </h2>
                <span className={`text-sm font-semibold ${hullStyle.text}`}>({hullMeta.name})</span>
                <RarityBadge rarity={hullMeta.rarity} />
                <TechCategoryBadge
                  category={hullMeta.factionStyle}
                  activeCategory={stats.techSynergy.activeTechCategory}
                  bonusText="+10% Casco · +15% Vel."
                />
                {shipFac && (
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    style={{ color: shipColor }}
                  >
                    <FactionFlag factionId={shipFac.id} color={shipColor} size={22} />
                    {shipFac.name}
                  </span>
                )}
              </div>
              {hull.factionStyle !== stats.techSynergy.activeTechCategory && (
                <div className="text-xs text-slate-400 mt-1">
                  Tipo da Raça:{' '}
                  <strong className={TECH_CATEGORY_META[stats.techSynergy.activeTechCategory].text}>
                    {TECH_CATEGORY_META[stats.techSynergy.activeTechCategory].shortLabel}
                  </strong>
                </div>
              )}
              <p className="text-sm text-slate-300 mt-1 leading-snug">{hullMeta.shortDescription}</p>
              {hullMeta.mechanicalEffect && (
                <div className="text-xs text-cyan-300 font-medium leading-snug mt-0.5">
                  [{hullMeta.mechanicalEffect}]
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[18px] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* CARD 2: Action Tabs Card */}
      <section className="shrink-0 bg-[#1b2944]/95 border border-slate-600/60 rounded-2xl p-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          data-tutorial-id="ship-tab-nave"
          onClick={() => setTab('nave')}
          className={`flex-1 min-w-[110px] py-1.5 px-2.5 rounded-xl text-[18px] font-medium cursor-pointer transition-colors ${
            tab === 'nave'
              ? 'bg-cyan-500 text-slate-950 font-semibold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          Nave
        </button>
        <button
          type="button"
          data-tutorial-id="ship-tab-personagem"
          onClick={() => setTab('personagem')}
          title={
            character.attributePoints > 0
              ? `Você tem ${character.attributePoints} ponto(s) de atributo disponível(is) para distribuir em Personagem`
              : 'Ficha e atributos do personagem'
          }
          className={`flex-1 min-w-[140px] py-1.5 px-2.5 rounded-xl text-[18px] font-medium cursor-pointer transition-colors inline-flex items-center justify-center gap-1 ${
            tab === 'personagem'
              ? 'bg-cyan-500 text-slate-950 font-semibold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          <User className="w-4 h-4 shrink-0" />
          <span>Personagem</span>
          {character.attributePoints > 0 && (
            <span
              className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-bold font-mono-tabular"
              title="Pontos de atributo disponíveis para distribuir abaixo"
            >
              +{character.attributePoints}
            </span>
          )}
        </button>
        <button
          type="button"
          data-tutorial-id="ship-tab-tripulacao"
          onClick={() => setTab('tripulacao')}
          className={`flex-1 min-w-[140px] py-1.5 px-2.5 rounded-xl text-[18px] font-medium cursor-pointer transition-colors ${
            tab === 'tripulacao'
              ? 'bg-cyan-500 text-slate-950 font-semibold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          Tripulação ({campaign.crew.length})
        </button>
        <button
          type="button"
          data-tutorial-id="ship-tab-compartimento"
          onClick={() => setTab('compartimento')}
          className={`flex-1 min-w-[180px] py-1.5 px-2.5 rounded-xl text-[18px] font-medium cursor-pointer transition-colors ${
            tab === 'compartimento'
              ? 'bg-cyan-500 text-slate-950 font-semibold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          Compartimento ({cargoTotal}/{stats.cargoCapacity})
        </button>
        <button
          type="button"
          data-tutorial-id="ship-tab-frota"
          onClick={() => setTab('frota')}
          className={`flex-1 min-w-[110px] py-1.5 px-2.5 rounded-xl text-[18px] font-medium cursor-pointer transition-colors ${
            tab === 'frota'
              ? 'bg-cyan-500 text-slate-950 font-semibold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          Frota ({campaign.ships.length})
        </button>
        <button
          type="button"
          data-tutorial-id="ship-tab-cofre"
          onClick={() => setTab('cofre')}
          className={`flex-1 min-w-[120px] py-1.5 px-2.5 rounded-xl text-[18px] font-medium cursor-pointer transition-colors inline-flex items-center justify-center gap-1 ${
            tab === 'cofre'
              ? 'bg-amber-400 text-slate-950 font-semibold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          <Landmark className="w-4 h-4 shrink-0" />
          Cofre ({vaultCount})
        </button>
      </section>

      {/* CARD 3: Scrollable Active Content Card */}
      <section data-tutorial-scroll="ship-body" className="flex-1 min-h-0 bg-[#1b2944]/95 border border-slate-600/60 rounded-2xl p-3.5 overflow-y-auto space-y-4 text-sm">
        {tab === 'nave' && (
          <>
            {/* Combat Score & Core Engineering Specs */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-semibold text-2xl text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-cyan-400" />
                  Engenharia & Combate
                </h3>
                <div className="flex items-center gap-1.5">
                  {weaponMeta ? (
                    <RarityBadge rarity={weaponMeta.rarity} />
                  ) : (
                    <span className="px-2 py-0.5 rounded border border-slate-700 bg-slate-900 text-xs text-slate-400 font-semibold">
                      Sem Arma
                    </span>
                  )}
                  <span className="font-mono-tabular text-sm font-bold text-amber-300">
                    {stats.combatScore} pts
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-300 pt-1">
                {/* 1. Poder de Fogo & DPS Total */}
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-rose-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">Poder de Fogo & DPS Total</div>
                    <strong className="text-sm text-rose-300 font-mono-tabular">
                      {stats.dps} DPS{weaponMeta ? ` · ${weaponMeta.name}` : ''}
                    </strong>
                  </div>
                </div>

                {/* 2. Velocidade & Furtividade */}
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">Velocidade & Furtividade</div>
                    <strong className="text-sm text-white font-mono-tabular">
                      {stats.speed} u/s · -{Math.round(stats.cloakReduction * 100)}% risco
                    </strong>
                  </div>
                </div>

                {/* 3. Casco & Blindagem */}
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center gap-2">
                  <HeartPulse className={`w-4 h-4 ${HUD_METRIC_COLORS.hull.icon} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">Casco & Blindagem</div>
                    <div className="text-sm">
                      <strong className={`${HUD_METRIC_COLORS.hull.text} font-mono-tabular`}>
                        {Math.round(ship.currentHull)}/{stats.maxHull}
                      </strong>{' '}
                      <span className="text-slate-400 text-xs">
                        (+{bonuses.hullRegenPerSec.toFixed(1)}/s fora de combate · Blind. {stats.armor})
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4. Escudos */}
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center gap-2">
                  <Shield className={`w-4 h-4 ${HUD_METRIC_COLORS.shield.icon} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">Escudos & Recarga</div>
                    <div className="text-sm">
                      <strong className={`${HUD_METRIC_COLORS.shield.text} font-mono-tabular`}>
                        {Math.round(ship.currentShield)}/{stats.maxShield}
                      </strong>{' '}
                      <span className="text-slate-400 text-xs">({stats.shieldRegen.toFixed(1)}/s)</span>
                    </div>
                  </div>
                </div>

                {/* 5. Distância de Salto */}
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-sky-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">
                      Distância de Salto {jumpDrive ? `(${jumpDrive.name})` : ''}
                    </div>
                    <strong className="text-sm text-sky-300 font-mono-tabular">
                      {formatJumpRange(stats.baseJumpRangeLy, stats.jumpRangeBonusLy)}
                    </strong>
                  </div>
                </div>

                {/* 6. Economia */}
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center gap-2">
                  <Fuel className={`w-4 h-4 ${HUD_METRIC_COLORS.fuel.icon} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">Economia & Autonomia</div>
                    <strong className={`text-sm ${HUD_METRIC_COLORS.fuel.text} font-mono-tabular`}>
                      {Math.round(campaign.fuel)}/{stats.fuelCapacity} ({fuelPerLy}/a.l. · ~{maxReachableLy} a.l.)
                    </strong>
                  </div>
                </div>

                {/* 7. Compartimento */}
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center gap-2">
                  <Package className={`w-4 h-4 ${HUD_METRIC_COLORS.cargo.icon} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">Compartimento</div>
                    <strong className={`text-sm ${HUD_METRIC_COLORS.cargo.text} font-mono-tabular`}>
                      {cargoTotal}/{stats.cargoCapacity} ({cargoFree} livre)
                    </strong>
                  </div>
                </div>

                {/* 8. Tripulação */}
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">Tripulação</div>
                    <strong className="text-sm text-emerald-200 font-mono-tabular">
                      {activeCrew.length}/{hull.activeCrewPosts} ativos · {reserveCrew.length}/{hull.reserveQuarters} reserva
                    </strong>
                  </div>
                </div>
              </div>

              {/* Mitigações de escudo no mesmo lugar, com fonte azul neon */}
              <div className="pt-2.5 border-t border-slate-800 text-xs">
                <div className="text-cyan-300/90 font-medium mb-1.5">
                  Mitigação dos Escudos contra dano recebido (teto 85%):
                </div>
                <div className="grid grid-cols-4 gap-1.5 font-mono-tabular text-center">
                  <div className="bg-cyan-950/30 rounded-lg p-1.5 border border-cyan-500/40 text-[#38bdf8] font-bold drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]">
                    Laser {Math.round(stats.mitigation.laser * 100)}%
                  </div>
                  <div className="bg-cyan-950/30 rounded-lg p-1.5 border border-cyan-500/40 text-[#38bdf8] font-bold drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]">
                    Cinética {Math.round(stats.mitigation.cinetica * 100)}%
                  </div>
                  <div className="bg-cyan-950/30 rounded-lg p-1.5 border border-cyan-500/40 text-[#38bdf8] font-bold drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]">
                    Plasma {Math.round(stats.mitigation.plasma * 100)}%
                  </div>
                  <div className="bg-cyan-950/30 rounded-lg p-1.5 border border-cyan-500/40 text-[#38bdf8] font-bold drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]">
                    Míssil {Math.round(stats.mitigation.missil * 100)}%
                  </div>
                </div>
              </div>
            </div>

            {/* Equipamentos: todos os slots sempre desenhados (mesmo vazios) em 2 colunas com botões embaixo */}
            <div className="space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-1.5">
                <h3 className="font-semibold text-2xl text-slate-200 flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-cyan-400" />
                  Equipamentos da Nave
                </h3>
                <span className="text-xs text-slate-400">
                  Arma {ship.weaponId ? 1 : 0}/{hull.weaponSlots} · Escudo {ship.shieldIds.length}/{hull.defenseSlots} · Extrator Nave {ship.extractorIds.length}/{maxShipExtractors} · Utilidade {ship.utilityIds.length}/{hull.utilitySlots}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {equipmentSlots.map((slot) => {
                  if (!slot.itemId) {
                    return (
                      <div
                        key={slot.key}
                        className="bg-slate-950/55 border border-dashed border-slate-800 rounded-xl p-2.5 flex flex-col justify-between gap-2"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs uppercase tracking-wide text-slate-400 font-semibold">
                              {slot.slotLabel}
                            </span>
                            <span className="px-1.5 py-0.5 rounded border border-slate-800 bg-slate-900 text-slate-500 text-xs font-semibold">
                              Vazio
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-lg border border-dashed border-slate-800 bg-slate-900/50 flex items-center justify-center text-slate-600 shrink-0">
                              <Cpu className="w-4 h-4" />
                            </div>
                            <p className="text-sm text-slate-500 leading-snug">
                              {slot.emptyHint}
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800/60 flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => setTab('compartimento')}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-[18px] font-semibold cursor-pointer"
                          >
                            Equipar do Compartimento
                          </button>
                        </div>
                      </div>
                    );
                  }

                  const itemId = slot.itemId;
                  const meta = getCanonicalItemMeta(slot.category, itemId, bonuses.activeTechCategory);
                  const rStyle = RARITY_STYLES[meta.rarity] ?? RARITY_STYLES.comum;
                  const slotBonusText =
                    slot.category === 'weapon'
                      ? '+18% DPS'
                      : slot.category === 'shield'
                      ? '+18% Esc.'
                      : slot.category === 'jumpDrive'
                      ? '+15% Alc.'
                      : slot.category === 'extractor'
                      ? '+25% Ext.'
                      : slot.category === 'suit'
                      ? '+25%'
                      : '+20%';
                  return (
                    <div
                      key={slot.key}
                      className={`bg-slate-950/90 border rounded-xl p-2.5 flex flex-col justify-between gap-2 ${rStyle.border}`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span className="text-xs uppercase tracking-wide text-slate-400 font-semibold truncate">
                            {slot.slotLabel}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <RarityBadge rarity={meta.rarity} />
                            <TechCategoryBadge
                              category={meta.factionStyle}
                              activeCategory={bonuses.activeTechCategory}
                              bonusText={slotBonusText}
                              compact
                            />
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <EquipmentSprite category={slot.category} itemId={itemId} size={36} />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className={`font-semibold text-sm leading-snug ${rStyle.text}`}>
                              {meta.name}
                            </div>
                            {meta.shortDescription && (
                              <p className="text-xs text-slate-300 leading-snug">{meta.shortDescription}</p>
                            )}
                            {meta.mechanicalEffect && (
                              <div className="text-xs text-cyan-300 font-medium leading-snug">
                                [{meta.mechanicalEffect}]
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-end gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onUnequip(slot.category, itemId, slot.slotIndex)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-[18px] font-semibold cursor-pointer"
                        >
                          Guardar
                        </button>
                        <button
                          type="button"
                          onClick={() => onSendInstalledToVault(slot.category, itemId, slot.slotIndex)}
                          className={vaultButtonClass}
                        >
                          Enviar para o Cofre
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Owned Fleet Switcher */}
            {campaign.ships.length > 1 && (
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <h3 className="font-semibold text-2xl text-slate-200 flex items-center gap-2">
                  <Rocket className="w-5 h-5 text-cyan-400" />
                  Frota Própria ({campaign.ships.length})
                </h3>
                {campaign.ships.map((s: OwnedShip) => {
                  const sHull = HULLS_BY_ID[s.hullId];
                  const sHullMeta = getCanonicalItemMeta('hull', s.hullId, bonuses.activeTechCategory);
                  const sFac = FACTIONS_BY_ID[s.factionId ?? campaign.chosenFactionId];
                  const sColor = s.color ?? sFac?.color ?? sHull?.color ?? '#38bdf8';
                  const sStyle = sHull ? RARITY_STYLES[sHull.rarity] : RARITY_STYLES.comum;
                  return (
                    <div
                      key={s.uid}
                      className={`flex items-start justify-between gap-2.5 bg-slate-950/90 border rounded-xl p-2.5 ${sStyle.border}`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <HullSprite hullId={s.hullId} size={36} colorOverride={sColor} />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-white text-sm">{s.customName}</span>
                            <span className={`text-xs font-semibold ${sStyle.text}`}>({sHullMeta.name})</span>
                            <RarityBadge rarity={sHullMeta.rarity} />
                            <TechCategoryBadge
                              category={sHullMeta.factionStyle}
                              activeCategory={bonuses.activeTechCategory}
                              compact
                            />
                            {sFac && (
                              <span className="text-xs font-semibold" style={{ color: sColor }}>
                                {sFac.name}
                              </span>
                            )}
                          </div>
                          {sHullMeta.shortDescription && (
                            <div className="text-xs text-slate-300 leading-snug">{sHullMeta.shortDescription}</div>
                          )}
                          {sHullMeta.mechanicalEffect && (
                            <div className="text-xs text-cyan-300 font-medium leading-snug">
                              [{sHullMeta.mechanicalEffect}]
                            </div>
                          )}
                        </div>
                      </div>
                      {s.uid === campaign.activeShipUid ? (
                        <span className="text-emerald-400 font-semibold text-xs shrink-0">Ativa</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSwitchShip(s.uid)}
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[18px] font-semibold shrink-0 cursor-pointer"
                        >
                          Assumir
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Por último: Origem, Bônus Fixos & Habilidades */}
            {((campaign.specialAbilityIds?.length ?? 0) > 0 || (campaign.chosenOriginSummary?.length ?? 0) > 0) && (
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-2xl text-amber-300 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    Origem, Bônus Fixos & Habilidades
                  </h3>
                </div>

                {(() => {
                  const ob = campaign.originBonuses ?? DEFAULT_ORIGIN_BONUSES;
                  const activeMods: string[] = [];
                  if (ob.combatDpsMult > 1) activeMods.push(`Dano (DPS) +${Math.round((ob.combatDpsMult - 1) * 100)}%`);
                  if (ob.hullFlatBonus > 0) activeMods.push(`Casco +${ob.hullFlatBonus}`);
                  if (ob.shieldCapMult > 1) activeMods.push(`Escudo +${Math.round((ob.shieldCapMult - 1) * 100)}%`);
                  if (ob.hullRegenPerSec > 0) activeMods.push(`Regen. de Casco +${ob.hullRegenPerSec.toFixed(1)}/s`);
                  if (ob.cargoFlatBonus > 0) activeMods.push(`Compartimento +${ob.cargoFlatBonus}`);
                  if (ob.fuelCostMult < 1) activeMods.push(`Consumo de Combustível -${Math.round((1 - ob.fuelCostMult) * 100)}%`);
                  if (ob.minerRateMult > 1) activeMods.push(`Velocidade de Extração +${Math.round((ob.minerRateMult - 1) * 100)}%`);
                  if (ob.tradePriceBonus > 0) activeMods.push(`Margem Comercial +${Math.round(ob.tradePriceBonus * 100)}%`);
                  if (ob.explorerBonus > 0) activeMods.push(`Exploração em Solo +${ob.explorerBonus}`);
                  if (ob.hazardResistBonus > 0) activeMods.push(`Resist. Ambiental +${Math.round(ob.hazardResistBonus * 100)}%`);
                  if (ob.renownGainMult > 1) activeMods.push(`Reputação +${Math.round((ob.renownGainMult - 1) * 100)}%`);
                  if (ob.warScoreMult > 1) activeMods.push(`Guerra Galáctica +${Math.round((ob.warScoreMult - 1) * 100)}%`);
                  if (ob.cloakBonus > 0) activeMods.push(`Furtividade +${Math.round(ob.cloakBonus * 100)}%`);
                  if (ob.supplyCostMult < 1) activeMods.push(`Consumo de Suprimentos -${Math.round((1 - ob.supplyCostMult) * 100)}%`);
                  if ((ob.fleeBonusPct ?? 0) > 0) activeMods.push(`Chance de Fuga +${ob.fleeBonusPct}%`);

                  return activeMods.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-xs font-mono-tabular text-cyan-200">
                      {activeMods.map((txt) => (
                        <div key={txt} className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1">
                          {txt}
                        </div>
                      ))}
                    </div>
                  ) : null;
                })()}

                {(campaign.specialAbilityIds?.length ?? 0) > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                    {campaign.specialAbilityIds.map((abId) => {
                      const ab = SPECIAL_ABILITIES_BY_ID[abId];
                      if (!ab) return null;
                      return (
                        <div key={abId} className="bg-slate-900/80 border border-slate-800 rounded-lg p-2 space-y-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-semibold text-white text-sm">{ab.name}</span>
                            <span className="text-xs font-mono-tabular text-amber-300 shrink-0">
                              {ab.kind === 'combate_ativa' ? `Ativa (${ab.cooldownSec ?? 24}s)` : 'Passiva'} · {ab.ownerName}
                            </span>
                          </div>
                          <p className="text-sm text-cyan-300">{ab.summary}</p>
                          <p className="text-sm text-slate-400">{ab.description}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {(campaign.chosenOriginSummary?.length ?? 0) > 0 && (
                  <div className="pt-1 border-t border-slate-800/80 space-y-1 text-xs text-slate-400">
                    {campaign.chosenOriginSummary.map((entry, idx) => (
                      <div key={`${entry.stage}_${idx}`} className="flex items-center justify-between gap-2">
                        <span className="truncate text-slate-300">
                          {entry.stage}: <strong className="text-white">{entry.label}</strong>
                        </span>
                        <span className="text-cyan-400 shrink-0">{entry.rewardTag}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {tab === 'personagem' && (
          <div className="space-y-3.5">
            {/* Ficha Principal do Personagem */}
            <div className="bg-slate-950/90 border border-cyan-500/35 rounded-xl p-3.5 space-y-3">
              <div className="flex items-start gap-3">
                {playerSpecies && (
                  <CreatureCard
                    cardId={`species_${playerSpecies.id}`}
                    kind="species"
                    name={playerSpecies.name}
                    lifeFormId={playerSpecies.lifeFormId}
                    gender={campaign.playerGender ?? 'M'}
                    description={playerSpecies.description}
                    sizeClass="w-20 h-20"
                    allowAiGeneration={false}
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="min-w-0">
                      <h3 className="font-display text-2xl font-bold text-white truncate">
                        {campaign.playerName}
                      </h3>
                      <div className="text-xs text-slate-300 flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-cyan-300">{playerSpecies?.name ?? campaign.chosenSpeciesId}</span>
                        <span className="text-slate-400">· {campaign.playerGender === 'F' ? 'Feminino' : 'Masculino'}</span>
                        {playerLifeForm && <span className="text-slate-500">· {playerLifeForm.name}</span>}
                        {originFaction && (
                          <span className="text-slate-400 inline-flex items-center gap-1.5">
                            · Origem:
                            <FactionFlag factionId={originFaction.id} size={20} showEmblemBadge={false} />
                            <strong style={{ color: originFaction.color }}>{originFaction.name}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 font-display font-bold text-xs font-mono-tabular">
                        Nível {character.level}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-slate-400">Tipo Tecnológico da Raça:</span>
                    <TechCategoryBadge category={bonuses.activeTechCategory} />
                  </div>
                  <p className="text-sm text-slate-400 leading-snug">
                    {TECH_CATEGORY_META[bonuses.activeTechCategory].synergyHint}. Naves, equipamentos, consumíveis e recursos desse mesmo tipo recebem bônus automáticos de afinidade tecnológica.
                  </p>
                </div>
              </div>

              {/* Barra de XP & Pontos Disponíveis */}
              <div className="pt-2.5 border-t border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-300 font-medium">
                    Experiência (missões, inimigos destruídos e eventos)
                  </span>
                  <span className="font-mono-tabular font-semibold text-cyan-300">
                    {character.xp} / {xpForNext} XP ({xpPct}%)
                  </span>
                </div>
                <div className="h-2 bg-slate-900 border border-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                  <span className="text-xs text-slate-400">
                    Cada nível concede <strong className="text-white">+2 pontos</strong> de atributo.
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-lg border font-mono-tabular font-bold text-xs ${
                      character.attributePoints > 0
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    Pontos para distribuir: {character.attributePoints}
                  </span>
                </div>
              </div>
            </div>

            {/* Distribuição de Atributos */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-semibold text-2xl text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  Atributos do Comandante
                </h3>
                <span className="text-xs text-slate-400">Máximo {CHARACTER_ATTRIBUTE_MAX} pts por atributo</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {CHARACTER_ATTRIBUTE_LIST.map((attr) => {
                  const pts = character.attributes[attr.id] ?? 0;
                  const canUpgrade = character.attributePoints > 0 && pts < CHARACTER_ATTRIBUTE_MAX;
                  const fillPct = Math.round((pts / CHARACTER_ATTRIBUTE_MAX) * 100);
                  return (
                    <div
                      key={attr.id}
                      className="bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white text-sm">{attr.name}</span>
                          <span className="font-mono-tabular text-xs font-bold text-cyan-300">
                            {pts}/{CHARACTER_ATTRIBUTE_MAX}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-emerald-300 font-mono-tabular">
                          {pts > 0 ? attr.formatActiveBonus(pts) : `Sem pontos (${attr.shortBonus})`}
                        </div>
                        <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-400 transition-all duration-200"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                        <p className="text-sm text-slate-400 leading-snug">{attr.description}</p>
                      </div>

                      <div className="pt-1.5 border-t border-slate-800/70 flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500 font-mono-tabular">{attr.shortBonus}</span>
                        <button
                          type="button"
                          disabled={!canUpgrade}
                          onClick={() => onSpendAttributePoint(attr.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-[18px] inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                          Melhorar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Resumo Percentual de Bônus Ativos */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
              <h3 className="font-semibold text-2xl text-slate-200 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-cyan-400" />
                Impacto Total do Personagem & Afinidade Tecnológica
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs font-mono-tabular">
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1.5 text-rose-300">
                  Dano (DPS): +{Number(((charMods.dpsMult - 1) * 100).toFixed(1))}% · Fuga: +{Number(charMods.fleeBonusPct.toFixed(1))}%
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1.5 text-emerald-300">
                  Casco/Esc.: +{Math.round((charMods.hullMult - 1) * 100)}% · +{charMods.hullRegenBonus.toFixed(2)}/s
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1.5 text-sky-300">
                  Vel. +{Math.round((charMods.speedMult - 1) * 100)}% · Comb. -{Number(((1 - charMods.fuelMult) * 100).toFixed(1))}%
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1.5 text-amber-300">
                  Margem Com. +{Number((charMods.tradeBonusPct * 100).toFixed(1))}% · Rep. +{Math.round((charMods.renownMult - 1) * 100)}%
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1.5 text-cyan-300">
                  Extração +{Math.round((charMods.minerRateMult - 1) * 100)}% · Compart. +{charMods.cargoFlatBonus}
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1.5 text-purple-300">
                  Expl. Solo +{Math.round((charMods.explorerPowerMult - 1) * 100)}% · Cons. +{Math.round((charMods.consumableMult - 1) * 100)}%
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'tripulacao' && (
          <>
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-2xl text-white flex items-center gap-2">
                  <Users className={`w-5 h-5 ${HUD_METRIC_COLORS.supplies.icon}`} />
                  Suprimentos & Eficiência
                </h3>
                <span className={`font-mono-tabular font-bold text-sm ${HUD_METRIC_COLORS.supplies.text}`}>
                  {Math.round(campaign.supplies)} un.
                </span>
              </div>
              <div className={`text-xs ${HUD_METRIC_COLORS.supplies.text} font-mono-tabular`}>
                Consumo: -{supplyDrainPerSec === 0 ? '0' : supplyDrainPerSec.toFixed(2)}/s
              </div>
              <div className="pt-2 border-t border-slate-800 space-y-0.5 font-mono-tabular">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    Harmonia da Tripulação{' '}
                    <span className="text-xs font-normal text-slate-400">
                      ({harmony.distinctLifeForms === 1 ? '1 forma de vida' : `${harmony.distinctLifeForms} formas de vida`})
                    </span>
                  </span>
                  <span
                    className={`font-bold ${
                      harmony.harmonyPct > 50
                        ? 'text-emerald-400'
                        : harmony.harmonyPct === 50
                          ? 'text-slate-200'
                          : 'text-rose-400'
                    }`}
                  >
                    {harmony.harmonyPct}%
                  </span>
                </div>
                <div
                  className={`text-xs font-semibold ${
                    harmony.efficiencyBonusPct > 0
                      ? 'text-emerald-400'
                      : harmony.efficiencyBonusPct === 0
                        ? 'text-slate-300'
                        : 'text-rose-400'
                  }`}
                >
                  Bônus de Eficiência:{' '}
                  {harmony.efficiencyBonusPct > 0
                    ? `+${harmony.efficiencyBonusPct}`
                    : harmony.efficiencyBonusPct}
                  %
                </div>
              </div>
              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <div className="text-xs uppercase tracking-wider text-cyan-300 font-semibold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Bônus Ativos Totais
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-3 gap-y-1 text-xs text-slate-300 font-mono-tabular">
                  <div>
                    Saúde da Tripulação:{' '}
                    <span className={HUD_METRIC_COLORS.crewHealth.text}>
                      {currentCrewHealth}/{maxCrewHealth}
                    </span>
                  </div>
                  <div>
                    Regen. Saúde: {crewHealthRegenPerSec >= 0 ? '+' : ''}
                    {crewHealthRegenPerSec.toFixed(2)}/s
                  </div>
                  <div>Eficiência Tripulação: {crewEfficiencyPct}%</div>
                  <div>Consumo de Suprimentos: -{Math.round((1 - bonuses.supplyCostMult) * 100)}%</div>
                  <div>Combate em Solo: +{suitCombatPower}</div>
                  <div>Exploração em Solo: +{Math.round(bonuses.explorerBonus + suitExplorationBonus)}</div>
                  {(bonuses.hazardResistBonus > 0 || suitHazardProtections > 0) && (
                    <div>
                      Resist. Ambiental: +{Math.round(bonuses.hazardResistBonus * 100)}%
                      {suitHazardProtections > 0 ? ` (${suitHazardProtections} prot.)` : ''}
                    </div>
                  )}
                  <div>Chance de Fuga: +{Math.round(bonuses.fleeBonusPct ?? 0)}%</div>
                  <div>Dano das Armas (DPS): +{Math.round((bonuses.combatDpsMult - 1) * 100)}%</div>
                  {bonuses.warScoreMult > 1 && (
                    <div>Guerra Galáctica: +{Math.round((bonuses.warScoreMult - 1) * 100)}%</div>
                  )}
                  <div>Casco Extra: +{Math.round(bonuses.hullFlatBonus ?? 0)}</div>
                  <div>Regen. de Casco (fora de combate): +{bonuses.hullRegenPerSec.toFixed(1)}/s</div>
                  <div>Escudos: +{Math.round((bonuses.shieldCapMult - 1) * 100)}%</div>
                  <div>Recarga de Escudo: +{Math.round((bonuses.shieldRegenMult - 1) * 100)}%</div>
                  <div>Eficiência de Kits de Reparo: +{Math.round((bonuses.repairKitMult - 1) * 100)}%</div>
                  <div>Furtividade: +{Math.round(stats.cloakReduction * 100)}%</div>
                  <div>
                    Consumo de Combustível:{' '}
                    {fuelEconomyPct >= 0 ? `-${fuelEconomyPct}` : `+${Math.abs(fuelEconomyPct)}`}%
                  </div>
                  <div>Tanque Extra: +{Math.round(utilityFuelBonus)}</div>
                  <div>Compartimento Extra: +{Math.round(utilityCargoBonus + (bonuses.cargoFlatBonus ?? 0))}</div>
                  <div>Velocidade de Extração: +{Math.round((bonuses.minerRateMult - 1) * 100)}%</div>
                  <div>Margem Comercial: +{Math.round(bonuses.tradePriceBonus * 100)}%</div>
                  <div>Ganho de Reputação: +{Math.round((bonuses.diplomatRenownMult - 1) * 100)}%</div>
                </div>
              </div>
            </div>

            {/* Crew Equipment: Suits, Vehicles, Tanks, Tools, Manual Extractors */}
            <div className="bg-slate-950/90 border border-emerald-500/35 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-semibold text-2xl text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-emerald-400" />
                  Equipamentos da Tripulação ({crewEquipment.length})
                </h3>
                <span className="px-2 py-0.5 rounded border border-amber-500/45 bg-amber-500/15 text-amber-300 text-xs font-mono-tabular font-semibold">
                  Manutenção: {crewMaint.totalCost} cr/ciclo
                </span>
              </div>
              <p className="text-sm text-slate-400 leading-snug">
                Trajes, carros de exploração, tanques, drones e ferramentas manuais ficam com a tripulação — você pode equipar quantos quiser ao mesmo tempo (inclusive repetidos), pagando manutenção em créditos por ciclo.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs font-mono-tabular">
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1.5 text-slate-300">
                  Exploração <strong className="text-emerald-300">+{suitExplorationBonus}</strong>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1.5 text-slate-300">
                  Combate solo <strong className="text-rose-300">+{suitCombatPower}</strong>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1.5 text-slate-300">
                  Proteções <strong className="text-cyan-300">{suitHazardProtections}/9</strong>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-2 py-1.5 text-slate-300">
                  Extr. Manuais <strong className="text-amber-300">{crewManualExtractorIds.length}</strong>
                </div>
              </div>

              {crewEquipment.length === 0 ? (
                <p className="text-sm text-slate-500 italic bg-slate-900/45 border border-dashed border-slate-800 rounded-lg p-2.5">
                  Nenhum equipamento na tripulação. Equipe trajes, veículos, tanques ou ferramentas manuais do compartimento ou do cofre.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  {crewEquipment.map((item) => {
                    const meta = getCanonicalItemMeta(item.category, item.itemId, bonuses.activeTechCategory);
                    const rStyle = RARITY_STYLES[meta.rarity] ?? RARITY_STYLES.comum;
                    const maint = getCrewItemMaintenancePerCycle(item.category, item.itemId);
                    return (
                      <div
                        key={item.uid}
                        className={`bg-slate-900/80 border rounded-xl p-2.5 flex items-start gap-2.5 ${rStyle.border}`}
                      >
                        <EquipmentSprite category={item.category} itemId={item.itemId} size={36} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className={`font-semibold text-sm ${rStyle.text}`}>{meta.name}</span>
                                <RarityBadge rarity={meta.rarity} />
                                <TechCategoryBadge
                                  category={meta.factionStyle}
                                  activeCategory={bonuses.activeTechCategory}
                                  bonusText="+25%"
                                  compact
                                />
                              </div>
                              <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap mt-0.5">
                                <span>{meta.categoryLabel}</span>
                                <span className="text-amber-300 font-mono-tabular font-semibold">-{maint} cr/ciclo</span>
                              </div>
                            </div>
                          </div>
                          {meta.shortDescription && (
                            <p className="text-sm text-slate-300 leading-snug">{meta.shortDescription}</p>
                          )}
                          {meta.mechanicalEffect && (
                            <div className="text-xs text-cyan-300 font-medium leading-snug">
                              [{meta.mechanicalEffect}]
                            </div>
                          )}
                          <div className="pt-1 flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              disabled={cargoFree <= 0}
                              onClick={() => onUnequipCrewGear(item.uid)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-[18px] font-semibold cursor-pointer"
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => onSendCrewGearToVault(item.uid)}
                              className={vaultButtonClass}
                            >
                              Enviar para o Cofre
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {depotCrewEquipable.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <div className="text-xs uppercase tracking-wider text-cyan-300 font-semibold">
                    No Compartimento ({depotCrewEquipable.length} prontos para equipar)
                  </div>
                  <div className="space-y-1.5">
                    {depotCrewEquipable.map((item) => {
                      const meta = getCanonicalItemMeta(item.category, item.itemId, bonuses.activeTechCategory);
                      const maint = getCrewItemMaintenancePerCycle(item.category, item.itemId);
                      const rStyle = RARITY_STYLES[meta.rarity] ?? RARITY_STYLES.comum;
                      return (
                        <div
                          key={item.uid}
                          className={`bg-slate-900/55 border ${rStyle.border} rounded-lg px-2.5 py-2 flex items-start justify-between gap-2`}
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <EquipmentSprite category={item.category} itemId={item.itemId} size={32} />
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className={`text-sm font-semibold ${rStyle.text}`}>{meta.name}</span>
                                <RarityBadge rarity={meta.rarity} />
                                <TechCategoryBadge
                                  category={meta.factionStyle}
                                  activeCategory={bonuses.activeTechCategory}
                                  compact
                                />
                              </div>
                              {meta.shortDescription && (
                                <div className="text-xs text-slate-300 leading-snug">{meta.shortDescription}</div>
                              )}
                              {meta.mechanicalEffect && (
                                <div className="text-xs text-cyan-300 font-medium leading-snug">
                                  [{meta.mechanicalEffect}]
                                </div>
                              )}
                              <div className="text-xs text-amber-300 font-mono-tabular">+{maint} cr/ciclo</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onEquipFromDepot(item.uid)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[18px] font-semibold shrink-0 cursor-pointer"
                          >
                            Equipar
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 8 Active Stations */}
            <div className="space-y-2">
              <h3 className="font-semibold text-2xl text-slate-200">
                Postos Ativos ({activeCrew.length}/{hull.activeCrewPosts})
              </h3>
              {(Object.keys(ROLE_INFO) as CrewRole[]).map((role) => {
                const roleActives = activeCrew.filter((c) => c.role === role);
                const reservesForRole = reserveCrew.filter((c) => c.role === role);
                const bonusPct = reservesForRole.length * 5;
                if (roleActives.length === 0) {
                  return (
                    <div
                      key={role}
                      className="bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 flex items-start gap-2.5"
                    >
                      <div className="w-[38px] h-[38px] rounded-lg border border-dashed border-slate-800 bg-slate-900/50 flex items-center justify-center text-slate-600 shrink-0">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-semibold text-cyan-300 text-sm">{ROLE_INFO[role].label}</span>
                          <span className="text-xs text-slate-500">Posto Vago</span>
                        </div>
                        <p className="text-sm text-slate-400">{ROLE_INFO[role].desc}</p>
                      </div>
                    </div>
                  );
                }

                return roleActives.map((member, mIdx) => {
                  const skillMeta = getSkillBadge(member.skill);
                  const spDef = SPECIES_BY_ID[member.speciesId];
                  const spName = spDef?.name;
                  const lfName = spDef ? LIFE_FORMS_BY_ID[spDef.lifeFormId]?.name : undefined;
                  return (
                    <div
                      key={member.id}
                      className="bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 flex items-start gap-2.5"
                    >
                      <CrewPortraitSprite speciesId={member.speciesId} role={member.role} size={38} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-semibold text-cyan-300 text-sm">
                            {ROLE_INFO[role].label}
                            {mIdx > 0 ? ' (Extra)' : ''}
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-white font-semibold text-sm">{member.name}</span>
                            <span className={`px-1.5 py-0.5 rounded border text-xs font-semibold font-mono-tabular ${skillMeta.badge}`}>
                              {skillMeta.label}
                            </span>
                            {bonusPct > 0 && mIdx === 0 && (
                              <span className="text-emerald-300 text-xs font-mono-tabular">(+{bonusPct}%)</span>
                            )}
                          </div>
                        </div>
                        <div className="text-sm text-slate-400 flex items-center justify-between gap-2">
                          <span>
                            {ROLE_INFO[role].desc}
                            {spName &&
                              ` · ${spName}${lfName ? ` (${lfName})` : ''} (${Number(
                                computeCrewMemberSupplyPerMin(
                                  member,
                                  bonuses.supplyCostMult,
                                  activeCrew.findIndex((c) => c.id === member.id) >= 3
                                ).toFixed(1)
                              )} sup./min)`}
                          </span>
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={reserveCrew.length >= hull.reserveQuarters}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onToggleCrewStatus(member.id);
                              }}
                              className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[18px] cursor-pointer"
                              title={
                                reserveCrew.length >= hull.reserveQuarters
                                  ? 'Quartos reserva lotados'
                                  : 'Mover para Reserva'
                              }
                            >
                              <ArrowUpDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Dispensar ${member.name}`}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onDismissCrew(member.id);
                              }}
                              className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 text-[18px] cursor-pointer"
                              title={`Dispensar ${member.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                });
              })}
            </div>

            {/* Reserve Quarters (+5% bonus per matching specialist) */}
            <div className="space-y-2">
              <h3 className="font-semibold text-2xl text-slate-200">
                Quartos Reserva ({reserveCrew.length}/{hull.reserveQuarters}) · +5% potência ao ativo da mesma função
              </h3>
              {reserveCrew.length === 0 ? (
                <p className="text-sm text-slate-500 italic">Nenhum tripulante na reserva.</p>
              ) : (
                reserveCrew.map((m) => {
                  const skillMeta = getSkillBadge(m.skill);
                  const roleFull = activeCrew.length >= hull.activeCrewPosts;
                  const spDef = SPECIES_BY_ID[m.speciesId];
                  const lfName = spDef ? LIFE_FORMS_BY_ID[spDef.lifeFormId]?.name : undefined;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2.5 bg-slate-950/90 border border-slate-800 rounded-xl p-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CrewPortraitSprite speciesId={m.speciesId} role={m.role} size={36} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-white text-sm">{m.name}</span>
                            <span className={`px-1.5 py-0.5 rounded border text-xs font-semibold font-mono-tabular ${skillMeta.badge}`}>
                              {skillMeta.label}
                            </span>
                          </div>
                          <div className="text-xs text-cyan-300">{ROLE_INFO[m.role].label}</div>
                          <p className="text-sm text-slate-400">
                            {ROLE_INFO[m.role].desc}
                            {spDef ? ` · ${spDef.name}${lfName ? ` (${lfName})` : ''}` : ''} ·{' '}
                            {Number(computeCrewMemberSupplyPerMin(m, bonuses.supplyCostMult).toFixed(1))} sup./min (reserva)
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0 items-center">
                        <button
                          type="button"
                          disabled={roleFull}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onToggleCrewStatus(m.id);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[18px] font-semibold cursor-pointer"
                          title={roleFull ? 'Postos ativos da nave estão cheios' : 'Promover para posto ativo'}
                        >
                          {roleFull ? 'Postos Cheios' : 'Ativar'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Dispensar ${m.name}`}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onDismissCrew(m.id);
                          }}
                          className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 text-[18px] cursor-pointer"
                          title={`Dispensar ${m.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {tab === 'compartimento' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-2xl text-slate-200">Consumíveis</h3>
              {activeConsumables.length === 0 ? (
                <p className="text-sm text-slate-500 italic">Nenhum consumível no compartimento.</p>
              ) : (
                activeConsumables.map(([id, qty]) => {
                  const def = CONSUMABLES_BY_ID[id];
                  if (!def) return null;
                  const conMeta = getCanonicalItemMeta('consumable', id, bonuses.activeTechCategory);
                  const rStyle = RARITY_STYLES[conMeta.rarity] ?? RARITY_STYLES.comum;
                  return (
                    <div key={id} className={`bg-slate-900/65 border ${rStyle.border} rounded-xl p-2.5`}>
                      <div className="flex items-start gap-2.5">
                        <EquipmentSprite category="consumable" itemId={id} size={32} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className={`font-semibold text-sm ${rStyle.text}`}>{conMeta.name}</span>
                            <RarityBadge rarity={conMeta.rarity} />
                            <TechCategoryBadge
                              category={conMeta.factionStyle}
                              activeCategory={bonuses.activeTechCategory}
                              bonusText="+35%"
                              compact
                            />
                            <span className="ml-auto inline-flex items-center gap-2 flex-wrap justify-end">
                              <span className="font-mono-tabular text-sm text-cyan-200">({qty})</span>
                              <button
                                type="button"
                                disabled={Boolean(def.combatEffect?.damageAllEnemies) && damageItemCooldownSec > 0}
                                onClick={() => onUseConsumable(id)}
                                className={`px-2.5 py-1.5 rounded-lg text-[18px] font-semibold shrink-0 ${
                                  Boolean(def.combatEffect?.damageAllEnemies) && damageItemCooldownSec > 0
                                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer'
                                }`}
                              >
                                {Boolean(def.combatEffect?.damageAllEnemies) && damageItemCooldownSec > 0
                                  ? `${Math.ceil(damageItemCooldownSec)}s`
                                  : 'Usar'}
                              </button>
                              <SendToVaultButtons qty={qty} onSend={(amount) => onSendConsumableToVault(id, amount)} />
                            </span>
                          </div>
                          <p className="text-sm text-slate-300 leading-snug mt-1">{conMeta.shortDescription}</p>
                          {conMeta.mechanicalEffect && (
                            <div className="text-xs text-cyan-300 font-medium leading-snug mt-0.5">
                              [{conMeta.mechanicalEffect}]
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-2xl text-slate-200">Peças</h3>
              {ship.depot.length === 0 ? (
                <p className="text-sm text-slate-500 italic">Nenhuma peça guardada. O que você compra chega aqui, e só entra na nave quando você equipa.</p>
              ) : (
                ship.depot.map((item) => {
                  const meta = getCanonicalItemMeta(item.category, item.itemId, bonuses.activeTechCategory);
                  const rStyle = RARITY_STYLES[meta.rarity] ?? RARITY_STYLES.comum;
                  const slotBonusText =
                    item.category === 'weapon'
                      ? '+18% DPS'
                      : item.category === 'shield'
                      ? '+18% Esc.'
                      : item.category === 'jumpDrive'
                      ? '+15% Alc.'
                      : item.category === 'extractor'
                      ? '+25% Ext.'
                      : item.category === 'suit'
                      ? '+25%'
                      : '+20%';
                  const crewEquipable = isCrewEquipableItem(item.category, item.itemId);
                  const maintCost = crewEquipable ? getCrewItemMaintenancePerCycle(item.category, item.itemId) : 0;
                  return (
                    <div key={item.uid} className={`bg-slate-950/90 border rounded-xl p-2.5 flex items-start gap-2.5 ${rStyle.border}`}>
                      <EquipmentSprite category={item.category} itemId={item.itemId} size={36} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`font-semibold text-sm ${rStyle.text}`}>{meta.name}</span>
                              <RarityBadge rarity={meta.rarity} />
                              <TechCategoryBadge
                                category={meta.factionStyle}
                                activeCategory={bonuses.activeTechCategory}
                                bonusText={slotBonusText}
                                compact
                              />
                            </div>
                            <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap mt-0.5">
                              <span>{meta.categoryLabel}</span>
                              {crewEquipable && (
                                <span className="text-amber-300 font-mono-tabular">+{maintCost} cr/ciclo</span>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5 shrink-0 justify-end">
                            <button
                              type="button"
                              onClick={() => onEquipFromDepot(item.uid)}
                              className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[18px] font-semibold shrink-0 cursor-pointer"
                            >
                              {crewEquipable ? 'Equipar na Tripulação' : 'Equipar na Nave'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onSendDepotToVault(item.uid)}
                              className={vaultButtonClass}
                            >
                              Enviar para o Cofre
                            </button>
                          </div>
                        </div>
                        {meta.shortDescription && <p className="text-sm text-slate-300 leading-snug">{meta.shortDescription}</p>}
                        {meta.mechanicalEffect && (
                          <div className="text-xs text-cyan-300 font-medium leading-snug">
                            [{meta.mechanicalEffect}]
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-2xl text-slate-200">Recursos</h3>
              {campaign.cargo.length === 0 ? (
                <p className="text-sm text-slate-500 italic">Nenhum recurso guardado.</p>
              ) : (
                campaign.cargo.map((c) => {
                  const res = RESOURCES_BY_ID[c.resourceId];
                  if (!res || c.qty <= 0) return null;
                  const resMeta = getCanonicalItemMeta('resource', res.id, bonuses.activeTechCategory);
                  const rStyle = RARITY_STYLES[resMeta.rarity] ?? RARITY_STYLES.comum;
                  return (
                    <div key={c.resourceId} className={`bg-slate-950/90 border rounded-xl p-2.5 flex items-start gap-2.5 ${rStyle.border}`}>
                      <ResourceSprite resourceId={resMeta.id} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                            <span className={`font-semibold text-sm truncate ${rStyle.text}`}>{resMeta.name}</span>
                            <RarityBadge rarity={resMeta.rarity} />
                            <TechCategoryBadge
                              category={resMeta.factionStyle}
                              activeCategory={bonuses.activeTechCategory}
                              bonusText="+15% venda"
                              compact
                            />
                          </div>
                          <span className="font-mono-tabular text-sm text-white shrink-0">{c.qty} unidades</span>
                        </div>
                        <p className="text-sm text-slate-300 mt-0.5">{resMeta.shortDescription}</p>
                        <div className="flex flex-wrap gap-1.5 justify-end pt-1">
                          <SendToVaultButtons qty={c.qty} onSend={(amount) => onSendResourceToVault(c.resourceId, amount)} />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tab === 'frota' && (
          <div className="space-y-2.5">
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 text-sm text-slate-300 space-y-1">
              <h3 className="font-semibold text-2xl text-white flex items-center gap-2">
                <Flag className="w-5 h-5 text-amber-400" />
                Frota Própria & Alinhamento de Facção
              </h3>
              <p className="text-sm text-slate-400">
                Cada nave pertence a uma facção e possui sua própria cor tática. Ao assumir o comando de uma nave de outra facção, sua facção ativa e pintura na galáxia mudam automaticamente para a facção da nave pilotada.
              </p>
            </div>

            {campaign.ships.map((s: OwnedShip) => {
              const sHull = HULLS_BY_ID[s.hullId];
              const sHullMeta = getCanonicalItemMeta('hull', s.hullId, bonuses.activeTechCategory);
              const sStyle = RARITY_STYLES[sHullMeta.rarity] ?? RARITY_STYLES.comum;
              const sFac = FACTIONS_BY_ID[s.factionId ?? campaign.chosenFactionId];
              const sColor = s.color ?? sFac?.color ?? sHull?.color ?? '#38bdf8';
              const isActive = s.uid === campaign.activeShipUid;
              const sLevel = computeShipTechLevel(s);
              const inSquadron =
                campaign.factionCommand?.rank3Choice === 'esquadrao' &&
                (campaign.factionCommand?.squadronShipUids ?? []).includes(s.uid);
              const inCollection =
                campaign.factionCommand?.rank3Choice === 'coleta' &&
                (campaign.factionCommand?.resourceCollection?.shipUids ?? []).includes(s.uid);
              return (
                <div
                  key={s.uid}
                  className="bg-slate-950/90 border rounded-xl p-3 space-y-2"
                  style={{ borderColor: isActive ? sColor : `${sColor}55` }}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <HullSprite hullId={s.hullId} size={42} colorOverride={sColor} />
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-white text-sm">{s.customName}</span>
                          <span className={`text-xs font-semibold ${sStyle.text}`}>({sHullMeta.name})</span>
                          <RarityBadge rarity={sHullMeta.rarity} />
                          <TechCategoryBadge
                            category={sHullMeta.factionStyle}
                            activeCategory={bonuses.activeTechCategory}
                            bonusText="+10% Casco"
                            compact
                          />
                          {isActive && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-xs font-semibold">
                              Pilotando Agora
                            </span>
                          )}
                          {inSquadron && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-500/50 text-sky-300 text-xs font-semibold">
                              Esquadrão (+{sLevel}%)
                            </span>
                          )}
                          {inCollection && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-semibold">
                              Coleta Estratégica
                            </span>
                          )}
                        </div>
                        {sFac && (
                          <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: sColor }}>
                            <FactionFlag factionId={sFac.id} color={sColor} size={22} />
                            <span>
                              Facção: {sFac.name} ({sFac.axis})
                            </span>
                          </div>
                        )}
                        {sHullMeta.shortDescription && (
                          <div className="text-sm text-slate-300 leading-snug">{sHullMeta.shortDescription}</div>
                        )}
                        {sHullMeta.mechanicalEffect && (
                          <div className="text-xs text-cyan-300 font-medium leading-snug">
                            [{sHullMeta.mechanicalEffect}]
                          </div>
                        )}
                      </div>
                    </div>

                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => onSwitchShip(s.uid)}
                        className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[18px] font-semibold shrink-0 cursor-pointer"
                      >
                        Assumir Nave
                      </button>
                    )}
                  </div>
                  {sHull && (
                    <div className="text-xs font-mono-tabular text-slate-300 pt-1 border-t border-slate-800/80">
                      Integridade atual: <strong className="text-white">{Math.round(s.currentHull)}/{sHull.maxHull}</strong>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'cofre' && (
          <div className="space-y-3">
            <div className="bg-slate-950/90 border border-amber-500/40 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-2xl text-white flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-amber-400" />
                  Cofre da Facção
                </h3>
                {vaultFaction && (
                  <span className="text-xs font-semibold" style={{ color: vaultFaction.color }}>
                    {vaultFaction.name}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-300 leading-snug">
                A facção guarda peças, recursos e consumíveis sem limite de quantidade. Cada item custa {FACTION_VAULT_FEE_PER_ITEM} créditos por ciclo galáctico, descontados do seu saldo quando o ciclo vira.
              </p>
              <p className="text-sm text-amber-200 font-mono-tabular">
                {vaultCount === 1 ? '1 item' : `${vaultCount} itens`} no cofre · {vaultCycleFee} créditos por ciclo
              </p>
              <p className="text-sm text-slate-400 leading-snug">
                Equipar instala a peça na nave escolhida. Se o encaixe já estiver ocupado, a peça que sair volta para o cofre.
              </p>
            </div>

            {campaign.ships.length > 1 && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-300">Nave que recebe a peça</span>
                <select
                  value={equipShip.uid}
                  onChange={(event) => setEquipShipUid(event.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-sm text-slate-100"
                >
                  {campaign.ships.map((entry) => (
                    <option key={entry.uid} value={entry.uid}>
                      {entry.customName}
                      {entry.uid === campaign.activeShipUid ? ' · pilotando agora' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="space-y-1.5">
              <h3 className="font-semibold text-2xl text-slate-200">Peças</h3>
              {vault.gear.length === 0 ? (
                <p className="text-sm text-slate-500 italic">Nenhuma peça no cofre.</p>
              ) : (
                vault.gear.map((item) => {
                  const meta = getCanonicalItemMeta(item.category, item.itemId, bonuses.activeTechCategory);
                  const rStyle = RARITY_STYLES[meta.rarity] ?? RARITY_STYLES.comum;
                  const crewEquipable = isCrewEquipableItem(item.category, item.itemId);
                  const crewMaintCost = crewEquipable ? getCrewItemMaintenancePerCycle(item.category, item.itemId) : 0;
                  return (
                    <div key={item.uid} className={`bg-slate-950/90 border rounded-xl p-2.5 flex items-start gap-2.5 ${rStyle.border}`}>
                      <EquipmentSprite category={item.category} itemId={item.itemId} size={36} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`font-semibold text-sm ${rStyle.text}`}>{meta.name}</span>
                              <RarityBadge rarity={meta.rarity} />
                              <TechCategoryBadge
                                category={meta.factionStyle}
                                activeCategory={bonuses.activeTechCategory}
                                compact
                              />
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              {meta.categoryLabel} · {FACTION_VAULT_FEE_PER_ITEM} créditos por ciclo (cofre)
                              {crewEquipable && (
                                <span className="text-amber-300"> · +{crewMaintCost} cr/ciclo se equipar</span>
                              )}
                            </div>
                          </div>
                        </div>
                        {meta.shortDescription && <p className="text-sm text-slate-300 leading-snug">{meta.shortDescription}</p>}
                        {meta.mechanicalEffect && (
                          <div className="text-xs text-cyan-300 font-medium leading-snug">
                            [{meta.mechanicalEffect}]
                          </div>
                        )}
                        <div className="flex flex-wrap gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => onEquipFromVault(item.uid, equipShip.uid)}
                            className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[18px] font-semibold cursor-pointer"
                          >
                            {crewEquipable
                              ? 'Equipar na Tripulação'
                              : `Equipar${campaign.ships.length > 1 ? ` em ${equipShip.customName}` : ''}`}
                          </button>
                          <button
                            type="button"
                            disabled={cargoFree <= 0}
                            onClick={() => onWithdrawGear(item.uid)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-[18px] font-semibold cursor-pointer"
                          >
                            Retirar para o Compartimento
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-2xl text-slate-200">Recursos</h3>
              {vault.resources.length === 0 ? (
                <p className="text-sm text-slate-500 italic">Nenhum recurso no cofre.</p>
              ) : (
                vault.resources.map((row) => {
                  const res = RESOURCES_BY_ID[row.resourceId];
                  if (!res) return null;
                  const resMeta = getCanonicalItemMeta('resource', res.id, bonuses.activeTechCategory);
                  const rStyle = RARITY_STYLES[resMeta.rarity] ?? RARITY_STYLES.comum;
                  return (
                    <div key={row.resourceId} className={`bg-slate-950/90 border rounded-xl p-2.5 flex items-start gap-2.5 ${rStyle.border}`}>
                      <ResourceSprite resourceId={resMeta.id} size={36} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                            <span className={`font-semibold text-sm truncate ${rStyle.text}`}>{resMeta.name}</span>
                            <RarityBadge rarity={resMeta.rarity} />
                            <TechCategoryBadge
                              category={resMeta.factionStyle}
                              activeCategory={bonuses.activeTechCategory}
                              compact
                            />
                          </div>
                          <span className="font-mono-tabular text-sm text-white shrink-0">{row.qty} unidades</span>
                        </div>
                        <p className="text-sm text-slate-300">
                          {resMeta.shortDescription} · {row.qty * FACTION_VAULT_FEE_PER_ITEM} créditos por ciclo
                        </p>
                        <div className="flex flex-wrap gap-1.5 justify-end">
                          <button
                            type="button"
                            disabled={cargoFree <= 0}
                            onClick={() => onWithdrawResource(row.resourceId, 1)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-[18px] font-semibold cursor-pointer"
                          >
                            Retirar
                          </button>
                          {row.qty > 1 && (
                            <button
                              type="button"
                              disabled={cargoFree <= 0}
                              onClick={() => onWithdrawResource(row.resourceId, row.qty)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-[18px] font-semibold cursor-pointer"
                            >
                              Retirar Tudo
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-2xl text-slate-200">Consumíveis</h3>
              {Object.entries(vault.consumables).filter(([, qty]) => qty > 0).length === 0 ? (
                <p className="text-sm text-slate-500 italic">Nenhum consumível no cofre.</p>
              ) : (
                Object.entries(vault.consumables)
                  .filter(([, qty]) => qty > 0)
                  .map(([id, qty]) => {
                    const def = CONSUMABLES_BY_ID[id];
                    if (!def) return null;
                    const conMeta = getCanonicalItemMeta('consumable', id, bonuses.activeTechCategory);
                    const rStyle = RARITY_STYLES[conMeta.rarity] ?? RARITY_STYLES.comum;
                    return (
                      <div key={id} className={`bg-slate-900/65 border ${rStyle.border} rounded-xl p-2.5`}>
                        <div className="flex items-start gap-2.5">
                          <EquipmentSprite category="consumable" itemId={id} size={32} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className={`font-semibold text-sm ${rStyle.text}`}>{conMeta.name}</span>
                              <RarityBadge rarity={conMeta.rarity} />
                              <TechCategoryBadge
                                category={conMeta.factionStyle}
                                activeCategory={bonuses.activeTechCategory}
                                bonusText="+35%"
                                compact
                              />
                              <span className="font-mono-tabular text-sm text-cyan-200">({qty})</span>
                            </div>
                            <p className="text-sm text-slate-300 leading-snug mt-1">{conMeta.shortDescription}</p>
                            {conMeta.mechanicalEffect && (
                              <div className="text-xs text-cyan-300 font-medium leading-snug mt-0.5">
                                [{conMeta.mechanicalEffect}]
                              </div>
                            )}
                            <div className="text-xs text-amber-200/90 mt-1">
                              {qty * FACTION_VAULT_FEE_PER_ITEM} créditos por ciclo
                            </div>
                            <div className="flex flex-wrap gap-1.5 justify-end mt-1.5">
                              <button
                                type="button"
                                disabled={Boolean(def.combatEffect?.damageAllEnemies) && damageItemCooldownSec > 0}
                                onClick={() => onUseVaultConsumable(id)}
                                className={`px-2.5 py-1.5 rounded-lg text-[18px] font-semibold ${
                                  Boolean(def.combatEffect?.damageAllEnemies) && damageItemCooldownSec > 0
                                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer'
                                }`}
                              >
                                {Boolean(def.combatEffect?.damageAllEnemies) && damageItemCooldownSec > 0
                                  ? `${Math.ceil(damageItemCooldownSec)}s`
                                  : 'Usar'}
                              </button>
                              <button
                                type="button"
                                disabled={cargoFree <= 0}
                                onClick={() => onWithdrawConsumable(id, 1)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-[18px] font-semibold cursor-pointer"
                              >
                                Retirar
                              </button>
                              {qty > 1 && (
                                <button
                                  type="button"
                                  disabled={cargoFree <= 0}
                                  onClick={() => onWithdrawConsumable(id, qty)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-[18px] font-semibold cursor-pointer"
                                >
                                  Retirar Tudo
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
