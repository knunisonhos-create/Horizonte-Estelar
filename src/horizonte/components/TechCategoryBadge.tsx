import React from 'react';
import { Sparkles } from 'lucide-react';
import type { FactionTechStyle, Rarity } from '../types/game';
import { RARITY_STYLES, TECH_CATEGORY_META, type CanonicalItemMeta } from '../utils/formatting';

export const RarityBadge: React.FC<{
  rarity: Rarity;
  textSizeClass?: string;
}> = ({ rarity, textSizeClass = 'text-xs' }) => {
  const style = RARITY_STYLES[rarity] ?? RARITY_STYLES.comum;
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded border ${textSizeClass} font-semibold ${style.badge}`}
    >
      {style.label}
    </span>
  );
};

export const TechCategoryBadge: React.FC<{
  category: FactionTechStyle;
  activeCategory?: FactionTechStyle;
  bonusText?: string;
  compact?: boolean;
  textSizeClass?: string;
}> = ({ category, activeCategory, bonusText, compact = false, textSizeClass = 'text-xs' }) => {
  const meta = TECH_CATEGORY_META[category];
  if (!meta) return null;
  const isAffinity = Boolean(activeCategory && activeCategory === category);

  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${textSizeClass} font-semibold ${meta.badge} ${
        isAffinity ? 'ring-1 ring-amber-300/60 shadow-[0_0_8px_rgba(251,191,36,0.22)]' : ''
      }`}
      title={
        isAffinity
          ? `Afinidade Tecnológica Ativa (${meta.label}): ${bonusText ?? 'bônus de categoria aplicado'}`
          : `${meta.label}: ${meta.synergyHint}`
      }
    >
      {isAffinity && <Sparkles className="w-2.5 h-2.5 text-amber-300 shrink-0" />}
      <span>{compact ? meta.shortLabel : `Tec. ${meta.shortLabel}`}</span>
      {isAffinity && bonusText && (
        <span className="text-amber-200 font-mono-tabular">{bonusText}</span>
      )}
    </span>
  );
};

export const CanonicalItemSummary: React.FC<{
  meta: CanonicalItemMeta;
  activeTechCategory?: FactionTechStyle;
  bonusText?: string;
  compactTechBadge?: boolean;
  textSizeClass?: string;
  extraBadges?: React.ReactNode;
}> = ({
  meta,
  activeTechCategory,
  bonusText,
  compactTechBadge = false,
  textSizeClass = 'text-xs',
  extraBadges,
}) => {
  const rStyle = RARITY_STYLES[meta.rarity] ?? RARITY_STYLES.comum;
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className={`font-semibold ${rStyle.text}`}>{meta.name}</span>
        <RarityBadge rarity={meta.rarity} textSizeClass={textSizeClass} />
        <TechCategoryBadge
          category={meta.factionStyle}
          activeCategory={activeTechCategory}
          bonusText={bonusText}
          compact={compactTechBadge}
          textSizeClass={textSizeClass}
        />
        {extraBadges}
      </div>
      {meta.shortDescription && (
        <div className={`${textSizeClass} text-slate-300 leading-snug mt-0.5`}>
          {meta.shortDescription}
        </div>
      )}
      {meta.mechanicalEffect && (
        <div className={`${textSizeClass} text-cyan-300 font-medium leading-snug mt-0.5`}>
          [{meta.mechanicalEffect}]
        </div>
      )}
    </div>
  );
};
