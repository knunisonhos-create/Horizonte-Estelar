import type { ExtractionClass, FactionTechStyle, PlanetHazardType, PlayerCampaignState, Rarity, WeaponDamageType } from '../types/game';
import {
  BLUEPRINTS_BY_ID,
  CONSUMABLES_BY_ID,
  EXTRACTORS_BY_ID,
  HULLS_BY_ID,
  JUMP_DRIVES_BY_ID,
  RESOURCES_BY_ID,
  SHIELDS_BY_ID,
  SUIT_GEAR_BY_ID,
  UTILITY_BY_ID,
  WEAPONS_BY_ID,
} from '../data/items';
import { SPECIES_BY_ID } from '../data/lifeforms';

const JUMP_RANGE_SYNERGY_PCT = 0.15;

export function formatJumpRange(baseLy: number, bonusLy = 0, unit = 'a.l.'): string {
  return bonusLy > 0 ? `${baseLy} ${unit} (+${bonusLy} bônus)` : `${baseLy} ${unit}`;
}

export const TECH_CATEGORY_META: Record<
  FactionTechStyle,
  { label: string; shortLabel: string; badge: string; text: string; synergyHint: string }
> = {
  silicoide: {
    label: 'Categoria Silicoide',
    shortLabel: 'Silicoide',
    badge: 'bg-amber-500/15 border-amber-400/50 text-amber-300',
    text: 'text-amber-300',
    synergyHint: 'Engenharia mineral, blindagem pesada e perfuração',
  },
  criogenica: {
    label: 'Categoria Criogênica',
    shortLabel: 'Criogênica',
    badge: 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300',
    text: 'text-cyan-300',
    synergyHint: 'Sistemas térmicos, fluidos e suporte vital',
  },
  gasosa: {
    label: 'Categoria Gasosa',
    shortLabel: 'Gasosa',
    badge: 'bg-teal-500/15 border-teal-400/50 text-teal-300',
    text: 'text-teal-300',
    synergyHint: 'Propulsão nebular, coletores e dobra econômica',
  },
  radioativa: {
    label: 'Categoria Radioativa',
    shortLabel: 'Radioativa',
    badge: 'bg-lime-500/15 border-lime-400/50 text-lime-300',
    text: 'text-lime-300',
    synergyHint: 'Núcleos de alta energia, plasma e radiação',
  },
  militar: {
    label: 'Categoria Militar',
    shortLabel: 'Militar',
    badge: 'bg-rose-500/15 border-rose-400/50 text-rose-300',
    text: 'text-rose-300',
    synergyHint: 'Poder de fogo tático, escudos e blindagem de combate',
  },
  mercantil: {
    label: 'Categoria Mercantil',
    shortLabel: 'Mercantil',
    badge: 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300',
    text: 'text-emerald-300',
    synergyHint: 'Logística de carga, rotas e suprimentos',
  },
  pesquisadores: {
    label: 'Categoria Pesquisadores',
    shortLabel: 'Pesquisadores',
    badge: 'bg-violet-500/15 border-violet-400/50 text-violet-300',
    text: 'text-violet-300',
    synergyHint: 'Escâneres, ciência avançada e precisão orbital',
  },
};

export function getActiveTechCategory(campaign: PlayerCampaignState): FactionTechStyle {
  return SPECIES_BY_ID[campaign.chosenSpeciesId]?.techCategory ?? 'mercantil';
}

export const RARITY_STYLES: Record<
  Rarity,
  { label: string; text: string; badge: string; border: string; dot: string }
> = {
  comum: {
    label: 'Comum',
    text: 'text-slate-300',
    badge: 'bg-slate-800/90 border-slate-600/70 text-slate-200',
    border: 'border-slate-700/80',
    dot: '#94a3b8',
  },
  incomum: {
    label: 'Incomum',
    text: 'text-emerald-300',
    badge: 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300',
    border: 'border-emerald-500/40',
    dot: '#34d399',
  },
  raro: {
    label: 'Raro',
    text: 'text-sky-300',
    badge: 'bg-sky-500/15 border-sky-400/50 text-sky-300',
    border: 'border-sky-500/40',
    dot: '#38bdf8',
  },
  épico: {
    label: 'Épico',
    text: 'text-purple-300',
    badge: 'bg-purple-500/15 border-purple-400/50 text-purple-300',
    border: 'border-purple-500/40',
    dot: '#c084fc',
  },
  lendário: {
    label: 'Lendário',
    text: 'text-amber-300',
    badge: 'bg-amber-500/15 border-amber-400/60 text-amber-300',
    border: 'border-amber-400/50',
    dot: '#fbbf24',
  },
  único: {
    label: 'Único',
    text: 'text-rose-300',
    badge: 'bg-rose-500/15 border-rose-400/60 text-rose-300',
    border: 'border-rose-400/50',
    dot: '#fb7185',
  },
};

export function getLevelStyle(
  level: number,
  kind: 'planet' | 'tech' | 'attack' | 'conflict' = 'planet'
): { badge: string; text: string } {
  if (kind === 'conflict') {
    if (level <= 1) return { badge: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300', text: 'text-emerald-300' };
    if (level === 2) return { badge: 'bg-lime-500/15 border-lime-500/40 text-lime-300', text: 'text-lime-300' };
    if (level === 3) return { badge: 'bg-amber-500/15 border-amber-500/40 text-amber-300', text: 'text-amber-300' };
    if (level === 4) return { badge: 'bg-orange-500/15 border-orange-500/40 text-orange-300', text: 'text-orange-300' };
    return { badge: 'bg-rose-500/20 border-rose-500/60 text-rose-300', text: 'text-rose-300' };
  }

  if (level < 0) return { badge: 'bg-red-950/90 border-orange-500/75 text-orange-300', text: 'text-orange-300' };
  if (level === 0) return { badge: 'bg-slate-800/80 border-slate-700 text-slate-400', text: 'text-slate-400' };
  if (level === 1) return { badge: 'bg-teal-500/15 border-teal-500/40 text-teal-300', text: 'text-teal-300' };
  if (level === 2) return { badge: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300', text: 'text-emerald-300' };
  if (level === 3) return { badge: 'bg-sky-500/15 border-sky-500/40 text-sky-300', text: 'text-sky-300' };
  if (level === 4) return { badge: 'bg-purple-500/15 border-purple-500/40 text-purple-300', text: 'text-purple-300' };
  return { badge: 'bg-amber-500/20 border-amber-400/60 text-amber-300', text: 'text-amber-300' };
}

export const PLANET_LEVEL_LABELS: Record<number, string> = {
  [-1]: 'Planeta Destruído',
  0: 'Estéril',
  1: 'Vida Primitiva',
  2: 'Pré-Estelar',
  3: 'Regional',
  4: 'Avançado',
  5: 'Sede Imperial',
};

export const DAMAGE_TYPE_LABELS: Record<WeaponDamageType, string> = {
  laser: 'Laser',
  cinetica: 'Cinética',
  plasma: 'Plasma',
  missil: 'Míssil',
};

export const EXTRACTION_CLASS_LABELS: Record<ExtractionClass, string> = {
  broca_mineral: 'Broca Mineral',
  coletor_atmosferico: 'Coletor Atmosférico',
  bomba_liquida: 'Bomba Líquida',
  coletor_biologico: 'Coletor Biológico',
  extrator_energia: 'Extrator de Energia',
  escavador_arqueologico: 'Escavador Arqueológico',
};

export const SUIT_GEAR_CATEGORY_LABELS: Record<'protecao' | 'ferramenta' | 'drone' | 'veiculo' | 'tanque', string> = {
  protecao: 'Traje de Proteção',
  ferramenta: 'Ferramenta de Campo',
  drone: 'Drone de Reconhecimento',
  veiculo: 'Carro de Exploração',
  tanque: 'Tanque de Expedição',
};

const HAZARD_LABELS: Record<PlanetHazardType, string> = {
  calor: 'Calor extremo',
  frio: 'Frio extremo',
  radiacao: 'Radiação intensa',
  toxicidade: 'Toxicidade',
  pressao: 'Alta pressão',
  fauna: 'Fauna predadora',
  sombrio: 'Terror sombrio',
  guarnicao_local: 'Guarnição local',
  guarnicao_militar: 'Guarnição militar',
};

export type CanonicalItemCategory =
  | 'resource'
  | 'consumable'
  | 'weapon'
  | 'shield'
  | 'jumpDrive'
  | 'extractor'
  | 'utility'
  | 'suit'
  | 'hull'
  | 'blueprint';

export interface CanonicalItemMeta {
  id: string;
  category: CanonicalItemCategory;
  categoryLabel: string;
  name: string;
  rarity: Rarity;
  factionStyle: FactionTechStyle;
  shortDescription: string;
  mechanicalEffect: string | null;
  price: number;
}

export function getCanonicalItemMeta(
  category: CanonicalItemCategory,
  id: string,
  activeTechCategory?: FactionTechStyle
): CanonicalItemMeta {
  if (category === 'resource') {
    const r = RESOURCES_BY_ID[id];
    if (!r) {
      return {
        id,
        category,
        categoryLabel: 'Recurso',
        name: id,
        rarity: 'comum',
        factionStyle: 'mercantil',
        shortDescription: '',
        mechanicalEffect: null,
        price: 0,
      };
    }
    return {
      id: r.id,
      category,
      categoryLabel: 'Recurso',
      name: r.name,
      rarity: r.rarity,
      factionStyle: r.factionStyle,
      shortDescription: r.description,
      mechanicalEffect: null,
      price: r.basePrice,
    };
  }

  if (category === 'consumable') {
    const c = CONSUMABLES_BY_ID[id];
    if (!c) {
      return {
        id,
        category,
        categoryLabel: 'Consumível',
        name: id,
        rarity: 'comum',
        factionStyle: 'mercantil',
        shortDescription: '',
        mechanicalEffect: null,
        price: 0,
      };
    }
    const parts: string[] = [];
    if (c.kind === 'combustivel') parts.push(`+${c.amount} Combustível`);
    else if (c.kind === 'reparo') parts.push(`+${c.amount} Casco`);
    else if (c.kind === 'escudo_desc') parts.push(`+${c.amount} Escudo em combate`);
    else if (c.kind === 'sonda') parts.push('Escaneia 1 planeta à distância');
    else if (c.kind === 'mantimentos') parts.push(`+${c.amount} Suprimentos`);
    else if (c.kind === 'oxigenio' || c.kind === 'antidoto' || c.kind === 'saude') {
      const hg = c.campaignEffect?.healthGain ?? c.amount;
      if (hg > 0) parts.push(`+${hg} Saúde da tripulação`);
      if (c.campaignEffect?.healthPotency) {
        parts.push(`+${c.campaignEffect.healthPotency} Saúde Máxima`);
      }
    } else if (c.kind === 'especial_raca') {
      if (c.combatEffect?.damageAllEnemies) parts.push(`${c.combatEffect.damageAllEnemies} Dano em área (combate)`);
      if (c.combatEffect?.hullHeal) parts.push(`+${c.combatEffect.hullHeal} Casco (combate)`);
      if (c.combatEffect?.shieldRestore) parts.push(`+${c.combatEffect.shieldRestore} Escudo (combate)`);
      if (c.campaignEffect?.fuelGain) parts.push(`+${c.campaignEffect.fuelGain} Combustível`);
      if (c.campaignEffect?.suppliesGain) parts.push(`+${c.campaignEffect.suppliesGain} Suprimentos`);
      if (c.campaignEffect?.healthGain) parts.push(`+${c.campaignEffect.healthGain} Saúde`);
      if (c.campaignEffect?.healthPotency) parts.push(`+${c.campaignEffect.healthPotency} Saúde Máxima`);
    }
    return {
      id: c.id,
      category,
      categoryLabel: 'Consumível',
      name: c.name,
      rarity: c.rarity ?? 'comum',
      factionStyle: c.factionStyle,
      shortDescription: c.description,
      mechanicalEffect: parts.length > 0 ? parts.join(' · ') : null,
      price: c.price,
    };
  }

  if (category === 'weapon') {
    const w = WEAPONS_BY_ID[id];
    if (!w) {
      return {
        id,
        category,
        categoryLabel: 'Arma',
        name: id,
        rarity: 'comum',
        factionStyle: 'militar',
        shortDescription: '',
        mechanicalEffect: null,
        price: 0,
      };
    }
    return {
      id: w.id,
      category,
      categoryLabel: 'Arma',
      name: w.name,
      rarity: w.rarity,
      factionStyle: w.factionStyle,
      shortDescription: w.description,
      mechanicalEffect: `${DAMAGE_TYPE_LABELS[w.damageType]} · ${w.dps} DPS · Alcance ${w.range} · ${w.fireRate}/s${w.canBombard ? ' · Bombardeio Orbital' : ''}`,
      price: w.price,
    };
  }

  if (category === 'shield') {
    const s = SHIELDS_BY_ID[id];
    if (!s) {
      return {
        id,
        category,
        categoryLabel: 'Escudo',
        name: id,
        rarity: 'comum',
        factionStyle: 'militar',
        shortDescription: '',
        mechanicalEffect: null,
        price: 0,
      };
    }
    const refl = s.reflectDamageRatio ? ` · Reflete ${Math.round(s.reflectDamageRatio * 100)}%` : '';
    return {
      id: s.id,
      category,
      categoryLabel: 'Escudo',
      name: s.name,
      rarity: s.rarity,
      factionStyle: s.factionStyle,
      shortDescription: s.description,
      mechanicalEffect: `+${s.capacity} Escudo · ${s.rechargePerSec}/s recarga · Mit. L ${Math.round(s.mitigation.laser * 100)}% / C ${Math.round(s.mitigation.cinetica * 100)}% / P ${Math.round(s.mitigation.plasma * 100)}% / M ${Math.round(s.mitigation.missil * 100)}%${refl}`,
      price: s.price,
    };
  }

  if (category === 'jumpDrive') {
    const j = JUMP_DRIVES_BY_ID[id];
    if (!j) {
      return {
        id,
        category,
        categoryLabel: 'Motor de Salto',
        name: id,
        rarity: 'comum',
        factionStyle: 'gasosa',
        shortDescription: '',
        mechanicalEffect: null,
        price: 0,
      };
    }
    const bonusLy =
      activeTechCategory && j.factionStyle === activeTechCategory
        ? Math.max(0, Math.round(j.jumpRangeLy * (1 + JUMP_RANGE_SYNERGY_PCT)) - j.jumpRangeLy)
        : 0;
    const fuelSavingPct = Math.round((1 - j.fuelEfficiency) * 100);
    const fuelLabel =
      fuelSavingPct === 0
        ? 'Consumo padrão'
        : fuelSavingPct > 0
          ? `-${fuelSavingPct}% Combustível nos saltos`
          : `+${Math.abs(fuelSavingPct)}% Combustível nos saltos`;
    return {
      id: j.id,
      category,
      categoryLabel: 'Motor de Salto',
      name: j.name,
      rarity: j.rarity,
      factionStyle: j.factionStyle,
      shortDescription: j.description,
      mechanicalEffect: `Salto ${formatJumpRange(j.jumpRangeLy, bonusLy)} · ${fuelLabel}`,
      price: j.price,
    };
  }

  if (category === 'extractor') {
    const e = EXTRACTORS_BY_ID[id];
    if (!e) {
      return {
        id,
        category,
        categoryLabel: 'Extrator',
        name: id,
        rarity: 'comum',
        factionStyle: 'silicoide',
        shortDescription: '',
        mechanicalEffect: null,
        price: 0,
      };
    }
    const scopeLabel =
      e.extractorScope === 'nave'
        ? 'Nave (habilita extração)'
        : 'Equipe (amplia extração)';
    return {
      id: e.id,
      category,
      categoryLabel: e.extractorScope === 'nave' ? 'Extrator de Nave' : 'Extrator de Equipe',
      name: e.name,
      rarity: e.rarity,
      factionStyle: e.factionStyle,
      shortDescription: e.description,
      mechanicalEffect: `${scopeLabel} · ${EXTRACTION_CLASS_LABELS[e.extractionClass]} · ${e.ratePerSec.toFixed(1)} un./s`,
      price: e.price,
    };
  }

  if (category === 'utility') {
    const u = UTILITY_BY_ID[id];
    if (!u) {
      return {
        id,
        category,
        categoryLabel: 'Módulo Utilitário',
        name: id,
        rarity: 'comum',
        factionStyle: 'mercantil',
        shortDescription: '',
        mechanicalEffect: null,
        price: 0,
      };
    }
    let effectText = '';
    if (u.kind === 'carga') effectText = `+${u.bonusValue} Capacidade de Carga`;
    else if (u.kind === 'tanque') effectText = `+${u.bonusValue} Combustível Máximo`;
    else if (u.kind === 'scanner') effectText = 'Revela depósitos ocultos e sistemas vizinhos';
    else if (u.kind === 'camuflagem') effectText = `-${Math.round(u.bonusValue * 100)}% chance de encontros hostis`;
    else if (u.kind === 'dobra') effectText = `-${Math.round(u.bonusValue * 100)}% consumo de combustível nos saltos`;
    return {
      id: u.id,
      category,
      categoryLabel: 'Módulo Utilitário',
      name: u.name,
      rarity: u.rarity,
      factionStyle: u.factionStyle,
      shortDescription: u.description,
      mechanicalEffect: effectText || null,
      price: u.price,
    };
  }

  if (category === 'suit') {
    const g = SUIT_GEAR_BY_ID[id];
    if (!g) {
      return {
        id,
        category,
        categoryLabel: 'Equipamento de Equipe',
        name: id,
        rarity: 'comum',
        factionStyle: 'pesquisadores',
        shortDescription: '',
        mechanicalEffect: null,
        price: 0,
      };
    }
    const protLine = g.hazardType
      ? `Inibe ${g.hazardReductionPct ?? 25}% (${HAZARD_LABELS[g.hazardType]}) · `
      : '';
    return {
      id: g.id,
      category,
      categoryLabel: SUIT_GEAR_CATEGORY_LABELS[g.category] ?? 'Equipamento de Equipe',
      name: g.name,
      rarity: g.rarity,
      factionStyle: g.factionStyle,
      shortDescription: g.description,
      mechanicalEffect: `${protLine}Exploração +${g.explorationBonus} · Combate +${g.combatPower}`,
      price: g.price,
    };
  }

  if (category === 'hull') {
    const h = HULLS_BY_ID[id];
    if (!h) {
      return {
        id,
        category,
        categoryLabel: 'Nave',
        name: id,
        rarity: 'comum',
        factionStyle: 'mercantil',
        shortDescription: '',
        mechanicalEffect: null,
        price: 0,
      };
    }
    const maxExtractors =
      h.rarity === 'comum' ? 1 : h.rarity === 'incomum' ? 2 : Math.max(6, h.extractionSlots);
    return {
      id: h.id,
      category,
      categoryLabel: 'Nave',
      name: h.name,
      rarity: h.rarity,
      factionStyle: h.factionStyle,
      shortDescription: h.description,
      mechanicalEffect: `Casco ${h.maxHull} · Blindagem ${h.armor} · Carga ${h.cargoCapacity} · Comb. ${h.fuelCapacity} · Vel. ${h.speed} · Escudos ${h.defenseSlots} · Extr. ${maxExtractors} · Util. ${h.utilitySlots} · Trip. ${h.activeCrewPosts}+${h.reserveQuarters}`,
      price: h.price,
    };
  }

  const bp = BLUEPRINTS_BY_ID[id];
  if (!bp) {
    return {
      id,
      category,
      categoryLabel: 'Projeto',
      name: id,
      rarity: 'comum',
      factionStyle: 'pesquisadores',
      shortDescription: '',
      mechanicalEffect: null,
      price: 0,
    };
  }
  const targetMeta = getCanonicalItemMeta(bp.targetCategory, bp.targetId, activeTechCategory);
  return {
    id: bp.id,
    category,
    categoryLabel: 'Projeto',
    name: bp.name,
    rarity: bp.rarity ?? targetMeta.rarity,
    factionStyle: bp.factionStyle,
    shortDescription: bp.description,
    mechanicalEffect: `Forja ${targetMeta.name} (${bp.craftCredits.toLocaleString('pt-BR')} cr)${targetMeta.mechanicalEffect ? ` · ${targetMeta.mechanicalEffect}` : ''}`,
    price: bp.price,
  };
}

export function getEquipmentMeta(
  category: 'weapon' | 'shield' | 'jumpDrive' | 'extractor' | 'utility' | 'suit' | 'hull' | 'blueprint',
  id: string,
  activeTechCategory?: FactionTechStyle
): { name: string; rarity: Rarity; factionStyle: FactionTechStyle; description: string; statsLine: string } {
  const meta = getCanonicalItemMeta(category, id, activeTechCategory);
  return {
    name: meta.name,
    rarity: meta.rarity,
    factionStyle: meta.factionStyle,
    description: meta.shortDescription,
    statsLine: meta.mechanicalEffect ?? '',
  };
}

/**
 * Paleta canônica fixa para as 7 barras principais do HUD superior (e escudo),
 * garantindo que cada métrica tenha sempre a mesma cor em qualquer tela do jogo.
 */
export const HUD_METRIC_COLORS = {
  credits: {
    bar: 'bg-amber-400',
    text: 'text-amber-300',
    icon: 'text-amber-400',
  },
  fuel: {
    bar: 'bg-orange-400',
    text: 'text-orange-300',
    icon: 'text-orange-400',
  },
  hull: {
    bar: 'bg-emerald-400',
    text: 'text-emerald-300',
    icon: 'text-emerald-400',
  },
  supplies: {
    bar: 'bg-lime-400',
    text: 'text-lime-300',
    icon: 'text-lime-400',
  },
  crewHealth: {
    bar: 'bg-rose-400',
    text: 'text-rose-300',
    icon: 'text-rose-400',
  },
  cargo: {
    bar: 'bg-sky-400',
    text: 'text-sky-300',
    icon: 'text-sky-400',
  },
  cycle: {
    bar: 'bg-violet-400',
    text: 'text-violet-300',
    icon: 'text-violet-400',
  },
  shield: {
    bar: 'bg-cyan-400',
    text: 'text-cyan-300',
    icon: 'text-cyan-400',
  },
} as const;

