import React, { useMemo, useState } from 'react';
import { FlaskConical, Fuel, Heart, HeartPulse, Package, Shield, Sparkles, Utensils, X } from 'lucide-react';
import type { ConsumableDef, PlayerCampaignState, Rarity } from '../types/game';
import { CONSUMABLES_BY_ID } from '../data/items';
import { compartmentUsed, computeCrewBonuses, computeShipDerivedStats } from '../engine/combat';
import { getCanonicalItemMeta, HUD_METRIC_COLORS, RARITY_STYLES } from '../utils/formatting';
import { EquipmentSprite } from './SpriteArt';
import { RarityBadge, TechCategoryBadge } from './TechCategoryBadge';

interface ConsumablesPanelProps {
  campaign: PlayerCampaignState;
  damageItemCooldownSec?: number;
  onUseConsumable: (consumableId: string) => void;
  onClose: () => void;
}

type ConsumableFilter = 'todos' | 'combate_nave' | 'saude_tripulacao' | 'combustivel_sonda';

function matchesFilter(def: ConsumableDef, filter: ConsumableFilter): boolean {
  if (filter === 'todos') return true;
  if (filter === 'combate_nave') {
    return (
      def.kind === 'reparo' ||
      def.kind === 'escudo_desc' ||
      def.kind === 'especial_raca' ||
      Boolean(def.combatEffect)
    );
  }
  if (filter === 'saude_tripulacao') {
    return (
      def.kind === 'saude' ||
      def.kind === 'oxigenio' ||
      def.kind === 'antidoto' ||
      def.kind === 'mantimentos' ||
      Boolean(def.campaignEffect?.healthGain || def.campaignEffect?.healthPotency || def.campaignEffect?.suppliesGain)
    );
  }
  return (
    def.kind === 'combustivel' ||
    def.kind === 'sonda' ||
    Boolean(def.campaignEffect?.fuelGain)
  );
}

export const ConsumablesPanel: React.FC<ConsumablesPanelProps> = ({
  campaign,
  damageItemCooldownSec = 0,
  onUseConsumable,
  onClose,
}) => {
  const [filter, setFilter] = useState<ConsumableFilter>('todos');

  const bonuses = useMemo(() => computeCrewBonuses(campaign), [campaign]);
  const ship = campaign.ships.find((s) => s.uid === campaign.activeShipUid) ?? campaign.ships[0];
  const shipStats = useMemo(() => computeShipDerivedStats(ship, bonuses), [ship, bonuses]);
  const cargoTotal = useMemo(() => compartmentUsed(campaign, ship), [campaign, ship]);
  const maxHealth = 100 + Math.max(0, campaign.healthPotency ?? 0);
  const crewHealth = Math.round(campaign.crewHealth ?? 100);

  const heldEntries = useMemo(() => {
    return Object.entries(campaign.consumables ?? {})
      .filter(([id, qty]) => qty > 0 && Boolean(CONSUMABLES_BY_ID[id]))
      .map(([id, qty]) => ({ id, qty, def: CONSUMABLES_BY_ID[id]! }));
  }, [campaign.consumables]);

  const totalUnits = useMemo(
    () => heldEntries.reduce((sum, entry) => sum + entry.qty, 0),
    [heldEntries]
  );

  const filteredEntries = useMemo(
    () => heldEntries.filter((entry) => matchesFilter(entry.def, filter)),
    [heldEntries, filter]
  );

  return (
    <div className="h-full flex flex-col gap-2.5 p-2.5 sm:p-3 bg-[#152036] text-slate-100 select-none overflow-hidden">
      {/* Header & Quick Status Card */}
      <section className="shrink-0 bg-[#1b2944]/95 border border-slate-600/60 rounded-2xl p-3.5 space-y-2.5 shadow-lg">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
              <FlaskConical className="w-6 h-6 text-emerald-400 shrink-0" />
              <span className="truncate">Consumíveis do Compartimento</span>
            </h2>
            <div className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
              {heldEntries.length} {heldEntries.length === 1 ? 'tipo disponível' : 'tipos disponíveis'} · {totalUnits}{' '}
              {totalUnits === 1 ? 'unidade' : 'unidades'} no compartimento de carga
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer shrink-0 text-[18px]"
            title="Fechar painel de consumíveis"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Column Telemetry Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono-tabular">
          <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Heart className={`w-4 h-4 ${HUD_METRIC_COLORS.hull.icon} shrink-0`} />
              Casco
            </span>
            <strong className={HUD_METRIC_COLORS.hull.text}>
              {Math.round(ship.currentHull)}/{shipStats.maxHull}
            </strong>
          </div>
          <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Shield className={`w-4 h-4 ${HUD_METRIC_COLORS.shield.icon} shrink-0`} />
              Escudo
            </span>
            <strong className={HUD_METRIC_COLORS.shield.text}>
              {shipStats.maxShield > 0
                ? `${Math.round(ship.currentShield)}/${shipStats.maxShield}`
                : 'Sem módulo'}
            </strong>
          </div>
          <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Fuel className={`w-4 h-4 ${HUD_METRIC_COLORS.fuel.icon} shrink-0`} />
              Combustível
            </span>
            <strong className={HUD_METRIC_COLORS.fuel.text}>
              {Math.round(campaign.fuel)}/{shipStats.fuelCapacity}
            </strong>
          </div>
          <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Utensils className={`w-4 h-4 ${HUD_METRIC_COLORS.supplies.icon} shrink-0`} />
              Suprimentos
            </span>
            <strong className={HUD_METRIC_COLORS.supplies.text}>
              {Math.round(campaign.supplies)} un.
            </strong>
          </div>
          <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-slate-300">
              <HeartPulse className={`w-4 h-4 ${HUD_METRIC_COLORS.crewHealth.icon} shrink-0`} />
              Saúde Trip.
            </span>
            <strong className={HUD_METRIC_COLORS.crewHealth.text}>
              {crewHealth}/{maxHealth}
            </strong>
          </div>
          <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Package className={`w-4 h-4 ${HUD_METRIC_COLORS.cargo.icon} shrink-0`} />
              Compartimento
            </span>
            <strong className={HUD_METRIC_COLORS.cargo.text}>
              {cargoTotal}/{shipStats.cargoCapacity}
            </strong>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'combate_nave', label: 'Nave & Combate' },
              { id: 'saude_tripulacao', label: 'Saúde & Tripulação' },
              { id: 'combustivel_sonda', label: 'Combustível & Sonda' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1.5 rounded-lg border text-[18px] font-semibold transition-colors cursor-pointer truncate ${
                filter === f.id
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* 3-Column Consumables Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {filteredEntries.length === 0 ? (
          <div className="bg-slate-950/85 border border-dashed border-slate-800 rounded-2xl p-6 text-center space-y-1.5">
            <Sparkles className="w-7 h-7 text-slate-500 mx-auto" />
            <div className="text-lg font-semibold text-slate-300">
              {heldEntries.length === 0
                ? 'Nenhum consumível no compartimento de carga'
                : 'Nenhum consumível nesta categoria'}
            </div>
            <p className="text-sm text-slate-400">
              {heldEntries.length === 0
                ? 'Compre kits de reparo, combustível, suprimentos, sondas ou tônicos no comércio dos planetas.'
                : 'Selecione "Todos" para visualizar os demais consumíveis guardados no compartimento.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {filteredEntries.map(({ id, qty, def }) => {
              const meta = getCanonicalItemMeta('consumable', id, bonuses.activeTechCategory);
              const rStyle = RARITY_STYLES[meta.rarity] ?? RARITY_STYLES.comum;
              const isDamageItem = Boolean(def.combatEffect?.damageAllEnemies);
              const onCooldown = isDamageItem && damageItemCooldownSec > 0;
              return (
                <div
                  key={id}
                  className={`bg-slate-950/90 border rounded-xl p-3 flex flex-col justify-between gap-2.5 shadow-md ${rStyle.border}`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start gap-2.5">
                      <EquipmentSprite category="consumable" itemId={id} size={38} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <span className={`font-semibold text-sm leading-snug ${rStyle.text}`}>
                            {meta.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 font-mono-tabular text-xs font-bold shrink-0">
                            ×{qty}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap mt-1">
                          <RarityBadge rarity={meta.rarity} />
                          <TechCategoryBadge
                            category={meta.factionStyle}
                            activeCategory={bonuses.activeTechCategory}
                            bonusText="+35%"
                            compact
                          />
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-snug">{meta.shortDescription}</p>
                    {meta.mechanicalEffect && (
                      <div className="text-xs text-cyan-300 font-medium leading-snug">
                        [{meta.mechanicalEffect}]
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={onCooldown}
                    onClick={() => onUseConsumable(id)}
                    className={`w-full py-2 px-3 rounded-lg text-[18px] font-semibold transition-colors ${
                      onCooldown
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer'
                    }`}
                  >
                    {onCooldown ? `Aguarde ${Math.ceil(damageItemCooldownSec)}s` : 'Usar'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
