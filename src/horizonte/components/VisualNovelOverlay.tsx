import React from 'react';
import { Cpu, Shield, Sparkles } from 'lucide-react';
import type { CharacterGender, VisualNovelChoice, VisualNovelNode } from '../types/game';
import { SPECIES_BY_ID } from '../data/lifeforms';
import { CreatureCard } from './CreatureCard';
import { EquipmentSprite, HullSprite } from './SpriteArt';

import { getCanonicalItemMeta } from '../utils/formatting';
import { RarityBadge, TechCategoryBadge } from './TechCategoryBadge';

interface VisualNovelOverlayProps {
  node: VisualNovelNode;
  playerGender?: CharacterGender;
  onSelectChoice: (choice: VisualNovelChoice) => void;
}

const OPENING_STEPS = [
  '1. Biologia',
  '2. Raça',
  '3. Facção',
  '4. Partida',
];

export const VisualNovelOverlay: React.FC<VisualNovelOverlayProps> = ({
  node,
  playerGender = 'M',
  onSelectChoice,
}) => {
  const sp = SPECIES_BY_ID[node.speciesId];

  if (node.isOpening) {
    const currentStep = node.stepIndex ?? 1;
    const totalSteps = node.totalSteps ?? 4;
    const accent = node.accentColor ?? sp?.color ?? '#38bdf8';

    return (
      <div className="fixed inset-0 z-50 bg-[#050811]/98 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto pointer-events-auto">
        <div
          className="flex w-full max-w-[min(1320px,calc(var(--fit-w)*0.96))] max-h-[calc(var(--fit-h)*0.95)] flex-col justify-start gap-3.5 overflow-y-auto rounded-2xl border bg-[#090e1a] p-4 shadow-2xl sm:p-5 md:p-6"
          style={{ borderColor: `${accent}55` }}
        >
          {/* Top Progress Bar */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 pb-3 border-b border-slate-800/90">
            <div className="space-y-0.5">
              <div className="text-xs uppercase tracking-widest font-semibold font-mono-tabular" style={{ color: accent }}>
                Etapa {currentStep} de {totalSteps} · {node.stageTitle ?? 'Origem Galáctica'}
              </div>
              <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                {node.stageFocusName ?? node.speakerName}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-tabular">
              {OPENING_STEPS.map((label, idx) => {
                const stepNum = idx + 1;
                const isDone = stepNum < currentStep;
                const isCurrent = stepNum === currentStep;
                return (
                  <React.Fragment key={label}>
                    {idx > 0 && <span className="text-slate-700 select-none">·</span>}
                    <span
                      className={
                        isCurrent
                          ? 'font-bold text-white underline underline-offset-4'
                          : isDone
                          ? 'text-emerald-400 font-medium'
                          : 'text-slate-500'
                      }
                      style={isCurrent ? { textDecorationColor: accent } : undefined}
                    >
                      {label}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Middle Narrative + Compact Portrait */}
          <div className="flex flex-col md:flex-row gap-4 items-center py-0.5">
            <div className="flex items-center gap-3 shrink-0">
              <CreatureCard
                cardId={node.cardId}
                kind={node.cardKind}
                name={node.speakerName}
                lifeFormId={sp?.lifeFormId ?? 'humanoide'}
                gender={playerGender}
                description={node.speakerTitle}
                sizeClass="w-20 h-20 sm:w-24 sm:h-24"
                allowAiGeneration={true}
              />
            </div>

            <div className="flex-1 space-y-1 text-center md:text-left">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {node.speakerName} · {node.lifeFormName}
              </div>
              <p className="text-[18px] text-slate-100 leading-snug max-w-4xl">
                {node.text}
              </p>
            </div>
          </div>

          {/* 3 Exclusive Option Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-stretch pt-3 border-t border-slate-800/90">
            {node.choices.map((choice) => {
              const hasBonus = Boolean(choice.effects.bonusModifiers);
              const hasAbility = Boolean(choice.effects.grantAbilityId);
              const canonicalItem = choice.previewHullId
                ? getCanonicalItemMeta('hull', choice.previewHullId, sp?.techCategory)
                : choice.previewEquipment
                  ? getCanonicalItemMeta(choice.previewEquipment.category, choice.previewEquipment.itemId, sp?.techCategory)
                  : null;
              const effectText = canonicalItem
                ? canonicalItem.mechanicalEffect
                  ? `[${canonicalItem.mechanicalEffect}]`
                  : null
                : choice.consequenceText;

              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onSelectChoice(choice)}
                  className="group text-left p-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800/95 border-2 border-slate-700/80 hover:border-orange-400 focus-visible:outline-none focus-visible:border-orange-400 transition-all cursor-pointer flex flex-col justify-between gap-3 shadow-lg hover:shadow-orange-950/35 hover:-translate-y-0.5 active:scale-[0.99]"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-12 h-12 shrink-0 rounded-xl border border-slate-700/80 bg-slate-950 flex items-center justify-center shadow-inner mt-0.5"
                      style={{ borderColor: `${accent}66` }}
                    >
                      {choice.previewHullId ? (
                        <HullSprite hullId={choice.previewHullId} size={44} />
                      ) : choice.previewEquipment ? (
                        <EquipmentSprite
                          category={choice.previewEquipment.category}
                          itemId={choice.previewEquipment.itemId}
                          size={44}
                        />
                      ) : hasAbility ? (
                        <Sparkles className="w-6 h-6" style={{ color: accent }} />
                      ) : hasBonus ? (
                        <Shield className="w-6 h-6" style={{ color: accent }} />
                      ) : (
                        <Cpu className="w-6 h-6" style={{ color: accent }} />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <h3 className="text-xl sm:text-2xl font-display font-bold text-white group-hover:text-orange-200 transition-colors leading-snug">
                        {canonicalItem ? canonicalItem.name : choice.label}
                      </h3>
                      {canonicalItem ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <RarityBadge rarity={canonicalItem.rarity} />
                          <TechCategoryBadge
                            category={canonicalItem.factionStyle}
                            activeCategory={sp?.techCategory}
                            compact
                          />
                        </div>
                      ) : (
                        choice.categoryTag && (
                          <div className="text-xs font-mono-tabular text-slate-400">
                            {choice.categoryTag}
                          </div>
                        )
                      )}
                      {(canonicalItem?.shortDescription || choice.itemDescription) && (
                        <p className="text-xs text-slate-300 leading-snug pt-0.5">
                          {canonicalItem ? canonicalItem.shortDescription : choice.itemDescription}
                        </p>
                      )}
                    </div>
                  </div>

                  {effectText && (
                    <div className="rounded-xl border border-orange-500/60 bg-orange-950/30 p-3 shadow-inner mt-auto group-hover:border-orange-400 transition-colors">
                      <p className="text-sm font-medium text-orange-300 leading-relaxed">
                        {effectText}
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Standard compact mid-game dialogue bar (e.g. Level-2 first contact)
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-4 md:p-6 pointer-events-auto">
      <div className="max-w-5xl mx-auto bg-[#070b15]/96 border border-cyan-500/40 rounded-2xl p-4 md:p-5 shadow-2xl flex flex-col md:flex-row gap-4 items-stretch">
        <div className="flex md:flex-col items-center gap-3 shrink-0">
          <CreatureCard
            cardId={node.cardId}
            kind={node.cardKind}
            name={node.speakerName}
            lifeFormId={sp?.lifeFormId ?? 'humanoide'}
            description={node.speakerTitle}
            sizeClass="w-24 h-24 md:w-32 md:h-32"
            allowAiGeneration={true}
          />
          <div className="md:text-center">
            <div className="text-sm font-bold text-white">{node.speakerName}</div>
            <div className="text-xs text-cyan-400">{node.lifeFormName}</div>
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs text-slate-400 mb-1">{node.speakerTitle}</div>
            <p className="text-sm text-slate-100 leading-relaxed">{node.text}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-slate-800/80">
            {node.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => onSelectChoice(choice)}
                className="text-left p-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 transition-colors cursor-pointer flex flex-col justify-between gap-1.5"
              >
                <span className="text-[18px] font-semibold text-white leading-snug">{choice.label}</span>
                {choice.hint && (
                  <span className="text-sm text-amber-300 font-medium">{choice.hint}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
