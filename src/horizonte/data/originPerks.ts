import type {
  FactionAxis,
  FactionTechStyle,
  LifeFormId,
  OriginPassiveBonuses,
  SpecialAbilityDef,
  VisualNovelChoice,
} from '../types/game';
import { FACTIONS, LIFE_FORMS_BY_ID, SPECIES_BY_ID } from './lifeforms';
import {
  CONSUMABLES_BY_ID,
  EXTRACTORS_BY_ID,
  HULLS_BY_ID,
  JUMP_DRIVES_BY_ID,
  SHIELDS_BY_ID,
  SUIT_GEAR_BY_ID,
  UTILITY_BY_ID,
  WEAPONS_BY_ID,
} from './items';

function getItemCardMeta(
  category: 'weapon' | 'shield' | 'jumpDrive' | 'extractor' | 'utility' | 'suit',
  itemId: string
): { name: string; itemType: string; description: string; effect: string } {
  if (category === 'suit') {
    const g = SUIT_GEAR_BY_ID[itemId];
    if (!g) return { name: itemId, itemType: 'Traje de Proteção · Instalado na Tripulação', description: 'Traje isolante para ambientes extremos.', effect: 'Reduz danos em mundos hostis' };
    const hazardLabel =
      g.hazardType === 'sombrio' ? 'mundos sombrios e fantasmagóricos' :
      g.hazardType === 'radiacao' ? 'mundos altamente radioativos' :
      g.hazardType === 'calor' ? 'mundos vulcânicos e de calor extremo' :
      g.hazardType === 'frio' ? 'mundos glaciais e de frio congelante' :
      g.hazardType === 'toxicidade' ? 'mundos tóxicos e corrosivos' :
      g.hazardType === 'pressao' ? 'mundos de gravidade e pressão esmagadora' :
      g.hazardType === 'fauna' ? 'mundos com fauna predadora agressiva' :
      g.hazardType === 'guarnicao_local' ? 'patrulhas e guarnições locais' :
      g.hazardType === 'guarnicao_militar' ? 'tropas de guarnições militares' : 'ambientes hostis';

    const red = g.hazardReductionPct ? `Reduz ${Math.round(g.hazardReductionPct * 100)}% de dano em ${hazardLabel}` : g.description;
    return {
      name: g.name,
      itemType: 'Traje de Proteção · Instalado na Tripulação',
      description: g.description,
      effect: red,
    };
  }
  if (category === 'utility') {
    const u = UTILITY_BY_ID[itemId];
    if (!u) return { name: itemId, itemType: 'Módulo de Utilidade · Instalado na Nave', description: 'Módulo utilitário.', effect: '+25% eficiência operacional' };
    return {
      name: u.name,
      itemType: 'Módulo de Utilidade · Instalado na Nave',
      description: u.description,
      effect: `Módulo de ${u.kind} · +${Math.round(u.bonusValue * 100)}% de eficácia sistêmica`,
    };
  }
  if (category === 'extractor') {
    const e = EXTRACTORS_BY_ID[itemId];
    if (!e) return { name: itemId, itemType: 'Módulo Extrator · Instalado na Nave', description: 'Extrator de recursos.', effect: '+30% taxa de extração' };
    return {
      name: e.name,
      itemType: 'Módulo Extrator · Instalado na Nave',
      description: e.description,
      effect: `Taxa de extração de ${e.ratePerSec}x · Rendimento otimizado`,
    };
  }
  if (category === 'shield') {
    const s = SHIELDS_BY_ID[itemId];
    if (!s) return { name: itemId, itemType: 'Módulo de Escudo · Instalado na Nave', description: 'Escudo energético defensivo.', effect: 'Capacidade de absorção de dano' };
    const reflect = s.reflectDamageRatio ? ` · Reflete ${Math.round(s.reflectDamageRatio * 100)}% de dano` : '';
    return {
      name: s.name,
      itemType: 'Módulo de Escudo · Instalado na Nave',
      description: s.description ?? 'Escudo energético para proteção do casco contra impactos e disparos.',
      effect: `Capacidade +${s.capacity} · Recarga ${s.rechargePerSec}/s${reflect}`,
    };
  }
  if (category === 'weapon') {
    const w = WEAPONS_BY_ID[itemId];
    if (!w) return { name: itemId, itemType: 'Armamento · Instalado na Nave', description: 'Arma de ataque estelar.', effect: 'Dano tático' };
    const bombard = w.canBombard ? ' · Permite Bombardeio' : '';
    return {
      name: w.name,
      itemType: 'Módulo de Armamento · Instalado na Nave',
      description: w.description ?? 'Sistema de armamento de ataque para combates espaciais e defesa tática.',
      effect: `${w.dps} DPS (${w.damageType}) · Alcance ${w.range} · Nível ${w.attackLevel}${bombard}`,
    };
  }
  if (category === 'jumpDrive') {
    const j = JUMP_DRIVES_BY_ID[itemId];
    if (!j) return { name: itemId, itemType: 'Propulsão FTL · Instalado na Nave', description: 'Motor para saltos interestelares.', effect: 'Alcance de salto' };
    return {
      name: j.name,
      itemType: 'Propulsão FTL · Instalado na Nave',
      description: j.description ?? 'Motor hiperespacial para transição entre sistemas estelares.',
      effect: `Alcance ${j.jumpRangeLy} a.l. por salto`,
    };
  }
  return { name: itemId, itemType: 'Equipamento · Instalado na Nave', description: 'Equipamento tecnológico avançado.', effect: 'Bônus operacional' };
}

function makeSuitOriginChoice(
  id: string,
  suitId: string,
  nextNodeId: string
): VisualNovelChoice {
  const item = getItemCardMeta('suit', suitId);
  return {
    id,
    label: item.name,
    categoryTag: item.itemType,
    itemDescription: item.description,
    previewEquipment: { category: 'suit', itemId: suitId },
    consequenceText: item.effect,
    effects: {
      giveEquipment: [{ category: 'suit', itemId: suitId }],
    },
    nextNodeId,
  };
}

export const DEFAULT_ORIGIN_BONUSES: OriginPassiveBonuses = {
  combatDpsMult: 1,
  hullFlatBonus: 0,
  shieldCapMult: 1,
  shieldRegenMult: 1,
  hullRegenPerSec: 0,
  fuelCostMult: 1,
  cargoFlatBonus: 0,
  minerRateMult: 1,
  tradePriceBonus: 0,
  explorerBonus: 0,
  hazardResistBonus: 0,
  renownGainMult: 1,
  warScoreMult: 1,
  cloakBonus: 0,
  supplyCostMult: 1,
  fleeBonusPct: 0,
};

export function mergeOriginBonuses(
  base: OriginPassiveBonuses,
  delta?: Partial<OriginPassiveBonuses>
): OriginPassiveBonuses {
  if (!delta) return base;
  return {
    combatDpsMult: Math.round((base.combatDpsMult + ((delta.combatDpsMult ?? 1) - 1)) * 1000) / 1000,
    hullFlatBonus: base.hullFlatBonus + (delta.hullFlatBonus ?? 0),
    shieldCapMult: Math.round((base.shieldCapMult + ((delta.shieldCapMult ?? 1) - 1)) * 1000) / 1000,
    shieldRegenMult: Math.round((base.shieldRegenMult + ((delta.shieldRegenMult ?? 1) - 1)) * 1000) / 1000,
    hullRegenPerSec: Math.round((base.hullRegenPerSec + (delta.hullRegenPerSec ?? 0)) * 100) / 100,
    fuelCostMult: Math.max(0.55, Math.round((base.fuelCostMult * (delta.fuelCostMult ?? 1)) * 1000) / 1000),
    cargoFlatBonus: base.cargoFlatBonus + (delta.cargoFlatBonus ?? 0),
    minerRateMult: Math.round((base.minerRateMult + ((delta.minerRateMult ?? 1) - 1)) * 1000) / 1000,
    tradePriceBonus: Math.min(0.4, Math.round((base.tradePriceBonus + (delta.tradePriceBonus ?? 0)) * 1000) / 1000),
    explorerBonus: base.explorerBonus + (delta.explorerBonus ?? 0),
    hazardResistBonus: base.hazardResistBonus + (delta.hazardResistBonus ?? 0),
    renownGainMult: Math.round((base.renownGainMult + ((delta.renownGainMult ?? 1) - 1)) * 1000) / 1000,
    warScoreMult: Math.round((base.warScoreMult + ((delta.warScoreMult ?? 1) - 1)) * 1000) / 1000,
    cloakBonus: Math.min(0.35, Math.round((base.cloakBonus + (delta.cloakBonus ?? 0)) * 1000) / 1000),
    supplyCostMult: Math.max(0.45, Math.round((base.supplyCostMult * (delta.supplyCostMult ?? 1)) * 1000) / 1000),
    fleeBonusPct: Math.min(45, (base.fleeBonusPct ?? 0) + (delta.fleeBonusPct ?? 0)),
  };
}

// ============================================================================
// SPECIAL ABILITIES (LifeForm, Race & Faction Exclusives)
// ============================================================================

const BASE_ABILITIES: SpecialAbilityDef[] = [
  // 7 LifeForm Abilities
  {
    id: 'hab_lf_humanoide_tratado',
    name: 'Pacto de Fronteira Aberta',
    scope: 'forma_vida',
    ownerName: 'Humanoides',
    kind: 'diplomacia_passiva',
    summary: 'Licença automática em mundos Humanoides · +15% Reputação',
    description: 'Protocolo social versátil que garante livre extração em sistemas Humanoides neutros e amplia reputação em missões.',
  },
  {
    id: 'hab_lf_espectroid_surto',
    name: 'Descarga de Campo Etérico',
    scope: 'forma_vida',
    ownerName: 'Espectroid',
    kind: 'combate_ativa',
    cooldownSec: 26,
    summary: 'Ativa: 38 dano + remove 35% dos escudos inimigos',
    description: 'Pulso eletromagnético direto do seu núcleo espectral que rompe escudos inimigos em combate.',
    combatAction: { damageAllEnemies: 38, stripEnemyShieldPct: 0.35, shieldRestore: 25 },
  },
  {
    id: 'hab_lf_metalocto_autorreparo',
    name: 'Solda Nanometálica',
    scope: 'forma_vida',
    ownerName: 'Metalocto',
    kind: 'combate_ativa',
    cooldownSec: 28,
    summary: 'Ativa: Restaura +48 de Casco imediatamente',
    description: 'Micro-ligas metálicas percorrem a fuselagem selando brechas críticas durante batalhas.',
    combatAction: { hullHeal: 48 },
  },
  {
    id: 'hab_lf_plantideo_fotossintese',
    name: 'Simbiose Fotossintética',
    scope: 'forma_vida',
    ownerName: 'Plantídeos',
    kind: 'passiva',
    summary: 'Passiva: Recupera +0.05/s de saúde da tripulação continuamente',
    description: 'Tecidos simbióticos convertem luz em vigor. A tripulação recupera saúde aos poucos, mesmo fora da enfermaria.',
    healthRegenPerSec: 0.05,
  },
  {
    id: 'hab_lf_grutoide_carapaca',
    name: 'Resonância Siliciosa',
    scope: 'forma_vida',
    ownerName: 'Grutoides',
    kind: 'combate_ativa',
    cooldownSec: 26,
    summary: 'Ativa: +40 Escudo & 30 dano de estilhaço',
    description: 'Cristais ressonadores criam um pico defensivo enquanto disparam fragmentos piezoelétricos.',
    combatAction: { shieldRestore: 40, damageAllEnemies: 30 },
  },
  {
    id: 'hab_lf_insectoide_enxame',
    name: 'Reflexo de Colmeia',
    scope: 'forma_vida',
    ownerName: 'Insectoides',
    kind: 'combate_ativa',
    cooldownSec: 24,
    summary: 'Ativa: Rajada coordenada (48 dano em todos os alvos)',
    description: 'Sincronia neural acelera todos os sistemas de mira para uma descarga concentrada simultânea.',
    combatAction: { damageAllEnemies: 48 },
  },
  {
    id: 'hab_lf_anfibio_pressao',
    name: 'Ecolocalização Abissal',
    scope: 'forma_vida',
    ownerName: 'Anfíbios Aqualíferos',
    kind: 'exploracao_passiva',
    summary: 'Passiva: +28 Exploração em Solo',
    description: 'Sensores hidrodinâmicos detectam perigos geológicos e fauna rara antes da aproximação.',
  },

  // 21 Species Signature Abilities (1 single balanced effect each)
  {
    id: 'hab_sp_solarianos',
    name: 'Salvo-Conduto Mercantil',
    scope: 'raca',
    ownerName: 'Solarianos',
    kind: 'diplomacia_passiva',
    summary: 'Passiva: Licença de extração automática em sistemas Mercantis e Reformistas',
    description: 'Credencial histórica Solariana que libera automaticamente sua extração mineral nos portos mercantis e reformistas.',
  },
  {
    id: 'hab_sp_valdris',
    name: 'Investida de Vanguarda',
    scope: 'raca',
    ownerName: 'Valdris',
    kind: 'combate_ativa',
    cooldownSec: 22,
    summary: 'Ativa (22s): Causa 70 de dano tático em todos os inimigos',
    description: 'Manobra ofensiva Valdris que concentra baterias num disparo coordenado contra todas as naves hostis.',
    combatAction: { damageAllEnemies: 70 },
  },
  {
    id: 'hab_sp_nyxianos',
    name: 'Manto de Penumbra',
    scope: 'raca',
    ownerName: 'Nyxianos',
    kind: 'combate_ativa',
    cooldownSec: 24,
    summary: 'Ativa (24s): Remove 55% dos escudos de todos os inimigos',
    description: 'Interferência espectral que colapsa imediatamente 55% das barreiras energéticas inimigas.',
    combatAction: { stripEnemyShieldPct: 0.55 },
  },
  {
    id: 'hab_sp_luminares',
    name: 'Coro de Ressonância',
    scope: 'raca',
    ownerName: 'Luminares de Éter',
    kind: 'combate_ativa',
    cooldownSec: 24,
    summary: 'Ativa (24s): Recarrega +90 pontos de Escudo imediatamente',
    description: 'Canto harmônico de fótons que restaura 90 pontos dos seus escudos em combate.',
    combatAction: { shieldRestore: 90 },
  },
  {
    id: 'hab_sp_pulsari',
    name: 'Pulso de Supernova',
    scope: 'raca',
    ownerName: 'Pulsari',
    kind: 'combate_ativa',
    cooldownSec: 24,
    summary: 'Ativa (24s): Causa 75 de dano gama em todos os inimigos',
    description: 'Libera plasma estelar comprimido varrendo todas as naves hostis no alcance orbital.',
    combatAction: { damageAllEnemies: 75 },
  },
  {
    id: 'hab_sp_umbrais',
    name: 'Fenda Espectral',
    scope: 'raca',
    ownerName: 'Umbrais Fotônicos',
    kind: 'combate_ativa',
    cooldownSec: 24,
    summary: 'Ativa (24s): Drena 60% dos escudos de todos os inimigos',
    description: 'Pulso de fenda fotônica que anula 60% das defesas de escudo de cada inimigo em combate.',
    combatAction: { stripEnemyShieldPct: 0.6 },
  },
  {
    id: 'hab_sp_ferronitas',
    name: 'Têmpera de Bigorna',
    scope: 'raca',
    ownerName: 'Ferronitas',
    kind: 'combate_ativa',
    cooldownSec: 25,
    summary: 'Ativa (25s): Repara +90 pontos de Casco imediatamente',
    description: 'Ativa ligas de memória térmica para selar brechas críticas em 90 pontos de casco durante a batalha.',
    combatAction: { hullHeal: 90 },
  },
  {
    id: 'hab_sp_titanios',
    name: 'Bastião de Aço Titânio',
    scope: 'raca',
    ownerName: 'Titânios de Forja',
    kind: 'combate_ativa',
    cooldownSec: 24,
    summary: 'Ativa (24s): Repara +100 pontos de Casco imediatamente',
    description: 'Sobrecarga estrutural que restaura instantaneamente 100 pontos do casco da sua nave.',
    combatAction: { hullHeal: 100 },
  },
  {
    id: 'hab_sp_cromalitas',
    name: 'Espelho Prateado Total',
    scope: 'raca',
    ownerName: 'Cromálitas',
    kind: 'combate_ativa',
    cooldownSec: 24,
    summary: 'Ativa (24s): Restaura +95 pontos de Escudo imediatamente',
    description: 'Realinha facetas espelhadas para recuperar 95 pontos de escudo no meio do combate.',
    combatAction: { shieldRestore: 95 },
  },
  {
    id: 'hab_sp_sylvaris',
    name: 'Florada Regenerativa',
    scope: 'raca',
    ownerName: 'Sylvaris',
    kind: 'passiva',
    summary: 'Passiva: Recupera +0.12/s de saúde da tripulação continuamente',
    description: 'Simbiose vegetal constante que regenera gradualmente a saúde física da tripulação após qualquer expedição.',
    healthRegenPerSec: 0.12,
  },
  {
    id: 'hab_sp_vex',
    name: 'Chuva de Esporos Ácidos',
    scope: 'raca',
    ownerName: 'Espinhões de Vex',
    kind: 'combate_ativa',
    cooldownSec: 23,
    summary: 'Ativa (23s): Causa 72 de dano corrosivo em todos os alvos',
    description: 'Projeta nuvem bio-ácida que atinge todas as embarcações hostis com 72 de dano direto.',
    combatAction: { damageAllEnemies: 72 },
  },
  {
    id: 'hab_sp_lotus',
    name: 'Serenidade do Lótus',
    scope: 'raca',
    ownerName: 'Lótus Silenciosos',
    kind: 'exploracao_passiva',
    summary: 'Passiva: Catalogação garantida de fauna em toda exploração planetária',
    description: 'A presença harmônica do lótus pacifica espécies nativas, garantindo a catalogação da fauna em cada pouso.',
  },
  {
    id: 'hab_sp_litoides',
    name: 'Ancoragem Sísmica',
    scope: 'raca',
    ownerName: 'Litóides de Basalto',
    kind: 'passiva',
    summary: 'Passiva: +22% Velocidade de Extração de recursos',
    description: 'Sintonia com campos gravitacionais planetários estabiliza extratores e acelera a coleta em 22%.',
  },
  {
    id: 'hab_sp_drakolitos',
    name: 'Sopro de Magma',
    scope: 'raca',
    ownerName: 'Drakólitos',
    kind: 'combate_ativa',
    cooldownSec: 22,
    summary: 'Ativa (22s): Causa 75 de dano térmico em todos os inimigos',
    description: 'Descarga de plasma vulcânico capaz de causar 75 de dano simultâneo às naves inimigas.',
    combatAction: { damageAllEnemies: 75 },
  },
  {
    id: 'hab_sp_thul',
    name: 'Refração de Arquivo Thul',
    scope: 'raca',
    ownerName: 'Quartzos de Thul',
    kind: 'combate_ativa',
    cooldownSec: 24,
    summary: 'Ativa (24s): Recarrega +90 pontos de Escudo imediatamente',
    description: 'Matrizes cristalinas convertem energia residual em +90 pontos imediatos de escudo.',
    combatAction: { shieldRestore: 90 },
  },
  {
    id: 'hab_sp_vespideos',
    name: 'Logística de Colmeia Dourada',
    scope: 'raca',
    ownerName: 'Vespídeos de Mel',
    kind: 'diplomacia_passiva',
    summary: 'Passiva: +10% Margem Comercial nas estações',
    description: 'Organização de enxame amplia diretamente sua margem de lucro em 10% nas negociações comerciais.',
  },
  {
    id: 'hab_sp_krikkari',
    name: 'Assalto de Enxame Krikkari',
    scope: 'raca',
    ownerName: 'Krikkari',
    kind: 'combate_ativa',
    cooldownSec: 18,
    summary: 'Ativa (18s): Causa 60 de dano veloz com recarga rápida',
    description: 'Ataque relâmpago de alta cadência contra todos os alvos, com recarga tática reduzida para 18 segundos.',
    combatAction: { damageAllEnemies: 60 },
  },
  {
    id: 'hab_sp_mantis',
    name: 'Golpe Letal de Eclipse',
    scope: 'raca',
    ownerName: 'Mantis de Sombra',
    kind: 'combate_ativa',
    cooldownSec: 23,
    summary: 'Ativa (23s): Causa 72 de dano cirúrgico em todos os inimigos',
    description: 'Intercepção silenciosa mirando exatamente os núcleos de propulsão das naves inimigas.',
    combatAction: { damageAllEnemies: 72 },
  },
  {
    id: 'hab_sp_vaelorianos',
    name: 'Fluxo Coralino',
    scope: 'raca',
    ownerName: 'Vaelorianos',
    kind: 'passiva',
    summary: 'Passiva: Recupera +0.12/s de saúde da tripulação continuamente',
    description: 'Compressores orgânicos equilibram a fisiologia da tripulação, restaurando sua saúde de forma contínua.',
    healthRegenPerSec: 0.12,
  },
  {
    id: 'hab_sp_mael',
    name: 'Salva Criogênica de Fossa',
    scope: 'raca',
    ownerName: 'Nautilídeos de Mael',
    kind: 'combate_ativa',
    cooldownSec: 23,
    summary: 'Ativa (23s): Causa 72 de dano glacial em todos os inimigos',
    description: 'Dispara ogivas de gelo comprimido causando 72 de dano direto contra toda a frota hostil.',
    combatAction: { damageAllEnemies: 72 },
  },
  {
    id: 'hab_sp_glacio',
    name: 'Estase Subglacial',
    scope: 'raca',
    ownerName: 'Abissais de Glácio',
    kind: 'combate_ativa',
    cooldownSec: 24,
    summary: 'Ativa (24s): Restaura +95 pontos de Escudo imediatamente',
    description: 'Condensa o frio profundo ao redor da nave para restaurar 95 pontos de escudo instantaneamente.',
    combatAction: { shieldRestore: 95 },
  },
];

// Generate 42 distinct Faction Special Abilities (1 single balanced doctrine effect per Faction)
const FACTION_ABILITIES: SpecialAbilityDef[] = FACTIONS.map((fac) => {
  const isMil = fac.axis === 'Militar';
  const isMer = fac.axis === 'Mercantil';
  const isTrad = fac.axis === 'Tradicionalistas';

  if (isMil) {
    return {
      id: `hab_fac_${fac.id}`,
      name: `Doutrina Bélica: ${fac.name.split(' ')[0]}`,
      scope: 'faccao',
      ownerName: fac.name,
      kind: 'combate_ativa',
      cooldownSec: 24,
      summary: 'Ativa (24s): Barragem coordenada causando 75 de dano em todos os inimigos',
      description: `Protocolo militar exclusivo de ${fac.name} que dispara uma salva tática de 75 de dano contra naves hostis.`,
      combatAction: { damageAllEnemies: 75 },
    };
  }
  if (isMer) {
    return {
      id: `hab_fac_${fac.id}`,
      name: `Carta Mercantil: ${fac.name.split(' ')[0]}`,
      scope: 'faccao',
      ownerName: fac.name,
      kind: 'diplomacia_passiva',
      summary: 'Passiva: Licença automática de extração em todos os sistemas da sua espécie',
      description: `Selo econômico exclusivo de ${fac.name} que libera extração sem custo em qualquer sistema da sua espécie.`,
    };
  }
  if (isTrad) {
    return {
      id: `hab_fac_${fac.id}`,
      name: `Édito Sagrado: ${fac.name.split(' ')[0]}`,
      scope: 'faccao',
      ownerName: fac.name,
      kind: 'combate_ativa',
      cooldownSec: 24,
      summary: 'Ativa (24s): Reforço ancestral que restaura +95 pontos de Escudo',
      description: `Liturgia defensiva de ${fac.name} que eleva instantaneamente 95 pontos nos escudos da nave em combate.`,
      combatAction: { shieldRestore: 95 },
    };
  }
  return {
    id: `hab_fac_${fac.id}`,
    name: `Vanguarda Científica: ${fac.name.split(' ')[0]}`,
    scope: 'faccao',
    ownerName: fac.name,
    kind: 'exploracao_passiva',
    summary: 'Passiva: -20% Consumo de Combustível nos saltos estelares',
    description: `Calibração de dobra exclusiva de ${fac.name} que reduz em 20% o gasto de combustível em cada salto.`,
  };
});

export const SPECIAL_ABILITIES: SpecialAbilityDef[] = [...BASE_ABILITIES, ...FACTION_ABILITIES];

export const SPECIAL_ABILITIES_BY_ID: Record<string, SpecialAbilityDef> = Object.fromEntries(
  SPECIAL_ABILITIES.map((a) => [a.id, a])
);

// ============================================================================
// 1. FORMA DE VIDA: 3 Opções Exclusivas por Forma de Vida (7 x 3 = 21)
// ============================================================================

export const LIFEFORM_ORIGIN_CHOICES: Record<LifeFormId, VisualNovelChoice[]> = {
  humanoide: [
    makeSuitOriginChoice('lf_hum_rad', 'prot_radiacao_nv2', 'open_2'),
    makeSuitOriginChoice('lf_hum_frio', 'prot_frio', 'open_2'),
    makeSuitOriginChoice('lf_hum_tox', 'prot_toxicidade', 'open_2'),
  ],
  espectroid: [
    makeSuitOriginChoice('lf_esp_sombrio', 'prot_sombrio_nv2', 'open_2'),
    makeSuitOriginChoice('lf_esp_rad', 'prot_radiacao_nv2', 'open_2'),
    makeSuitOriginChoice('lf_esp_calor', 'prot_calor', 'open_2'),
  ],
  metalocto: [
    makeSuitOriginChoice('lf_met_pressao', 'prot_pressao_nv2', 'open_2'),
    makeSuitOriginChoice('lf_met_calor', 'prot_calor', 'open_2'),
    makeSuitOriginChoice('lf_met_rad', 'prot_radiacao_nv2', 'open_2'),
  ],
  plantideo: [
    makeSuitOriginChoice('lf_pla_tox', 'prot_toxicidade', 'open_2'),
    makeSuitOriginChoice('lf_pla_fauna', 'prot_fauna_nv2', 'open_2'),
    makeSuitOriginChoice('lf_pla_rad', 'prot_radiacao_nv2', 'open_2'),
  ],
  grutoide: [
    makeSuitOriginChoice('lf_gru_pressao', 'prot_pressao_nv2', 'open_2'),
    makeSuitOriginChoice('lf_gru_frio', 'prot_frio', 'open_2'),
    makeSuitOriginChoice('lf_gru_fauna', 'prot_fauna_nv2', 'open_2'),
  ],
  insectoide: [
    makeSuitOriginChoice('lf_ins_tox', 'prot_toxicidade', 'open_2'),
    makeSuitOriginChoice('lf_ins_calor', 'prot_calor', 'open_2'),
    makeSuitOriginChoice('lf_ins_fauna', 'prot_fauna_nv2', 'open_2'),
  ],
  anfibio: [
    makeSuitOriginChoice('lf_anf_frio', 'prot_frio', 'open_2'),
    makeSuitOriginChoice('lf_anf_pressao', 'prot_pressao_nv2', 'open_2'),
    makeSuitOriginChoice('lf_anf_tox', 'prot_toxicidade', 'open_2'),
  ],
};

// ============================================================================
// 2. RAÇA — ETAPA 1 & ETAPA 3 (3 opções diferentes em cada etapa por espécie)
// ============================================================================

interface SpeciesPackSpec {
  hullId: string;
  consumableId: string;
  abilityId: string;
  techCategory: 'weapon' | 'shield' | 'extractor' | 'utility' | 'suit';
  techId: string;
  techLabel: string;
  techHint: string;
  stage1BonusTitle: string;
  stage1BonusHint: string;
  stage1BonusMod: Partial<OriginPassiveBonuses>;
  stage1SecondaryMod: Partial<OriginPassiveBonuses>;
  stage3SecLabel: string;
  stage3SecHint: string;
  stage3SecEquip?: { category: 'weapon' | 'shield' | 'jumpDrive' | 'extractor' | 'utility' | 'suit'; itemId: string };
  stage3SecMod?: Partial<OriginPassiveBonuses>;
  stage3BlueprintId?: string;
}

const SPECIES_PACKS: Record<string, SpeciesPackSpec> = {
  solarianos: {
    hullId: 'nave_solarianos_corveta',
    consumableId: 'con_solarianos',
    abilityId: 'hab_sp_solarianos',
    techCategory: 'weapon',
    techId: 'laser_helio_solariano',
    techLabel: 'Emissor Solar de Solis',
    techHint: 'Arma Nv 2 Exclusiva (20 DPS Laser, Alc. 22)',
    stage1BonusTitle: 'Carta de Rotas Mercantis Solis',
    stage1BonusHint: '+15% Margem Comercial',
    stage1BonusMod: { tradePriceBonus: 0.15 },
    stage1SecondaryMod: { tradePriceBonus: 0.06 },
    stage3SecLabel: 'Navegador de Longo Alcance Solis',
    stage3SecHint: 'Propulsor de Salto Setorial Mk.II (24 a.l.) · -12% Consumo de Combustível',
    stage3SecEquip: { category: 'jumpDrive', itemId: 'motor_setorial_mk2' },
    stage3SecMod: { fuelCostMult: 0.88 },
  },
  valdris: {
    hullId: 'nave_valdris_lanca',
    consumableId: 'con_valdris',
    abilityId: 'hab_sp_valdris',
    techCategory: 'weapon',
    techId: 'canhao_cerco_valdris',
    techLabel: 'Canhão de Brecha Valdris',
    techHint: 'Arma Nv 2 Exclusiva (23 DPS Cinética, Alc. 20)',
    stage1BonusTitle: 'Doutrina Marcial das Fronteiras',
    stage1BonusHint: '+20% Dano das Armas (DPS)',
    stage1BonusMod: { combatDpsMult: 1.2 },
    stage1SecondaryMod: { combatDpsMult: 1.08 },
    stage3SecLabel: 'Projeto Tático: Corveta de Patrulha',
    stage3SecHint: 'Projeto desbloqueado: Corveta de Patrulha · +25 Casco fixo',
    stage3BlueprintId: 'bp_corveta_patrulha',
    stage3SecMod: { hullFlatBonus: 25 },
  },
  nyxianos: {
    hullId: 'nave_nyxianos_sombra',
    consumableId: 'con_nyxianos',
    abilityId: 'hab_sp_nyxianos',
    techCategory: 'weapon',
    techId: 'lanca_penumbra_nyx',
    techLabel: 'Lança Sombria de Nyx',
    techHint: 'Arma Nv 2 Exclusiva (21 DPS Plasma, Alc. 23)',
    stage1BonusTitle: 'Protocolo de Vigilância Oculta',
    stage1BonusHint: '+25% Furtividade',
    stage1BonusMod: { cloakBonus: 0.25 },
    stage1SecondaryMod: { cloakBonus: 0.1 },
    stage3SecLabel: 'Módulo de Furtividade & Scanner Nyx',
    stage3SecHint: 'Módulo de Camuflagem Tática (-45% risco) · +14 Exploração em Solo',
    stage3SecEquip: { category: 'utility', itemId: 'camuflagem_tatica' },
    stage3SecMod: { explorerBonus: 14 },
  },
  luminares_eter: {
    hullId: 'nave_luminares_eter',
    consumableId: 'con_luminares',
    abilityId: 'hab_sp_luminares',
    techCategory: 'shield',
    techId: 'veu_eter_luminar',
    techLabel: 'Véu Harmônico Luminar',
    techHint: 'Escudo Exclusivo (+75 Cap., 7.2/s recarga)',
    stage1BonusTitle: 'Sinfonia Fotônica Orbital',
    stage1BonusHint: '+35% Recarga de Escudos',
    stage1BonusMod: { shieldRegenMult: 1.35 },
    stage1SecondaryMod: { shieldCapMult: 1.15 },
    stage3SecLabel: 'Coletor Atmosférico de Éter',
    stage3SecHint: 'Extrator: Aspirador Gasoso Nv 3 · +20% Velocidade de Extração',
    stage3SecEquip: { category: 'extractor', itemId: 'coletor_atmosferico_mk2' },
    stage3SecMod: { minerRateMult: 1.2 },
  },
  pulsari: {
    hullId: 'nave_pulsari_anel',
    consumableId: 'con_pulsari',
    abilityId: 'hab_sp_pulsari',
    techCategory: 'weapon',
    techId: 'arco_pulsar_radiante',
    techLabel: 'Arco Gama de Pulsar',
    techHint: 'Arma Nv 2 Exclusiva (24 DPS Laser, Alc. 22)',
    stage1BonusTitle: 'Fúria Eletromagnética Estelar',
    stage1BonusHint: '+20% Dano das Armas (DPS)',
    stage1BonusMod: { combatDpsMult: 1.2 },
    stage1SecondaryMod: { combatDpsMult: 1.1 },
    stage3SecLabel: 'Blindagem Anti-Radiação & Traje Pulsar',
    stage3SecHint: 'Blindagem Anti-Radiação · +25% Capacidade de Escudos',
    stage3SecEquip: { category: 'suit', itemId: 'prot_radiacao' },
    stage3SecMod: { shieldCapMult: 1.25 },
  },
  umbrais_fotonicos: {
    hullId: 'nave_umbrais_espectro',
    consumableId: 'con_umbrais',
    abilityId: 'hab_sp_umbrais',
    techCategory: 'shield',
    techId: 'barreira_umbral_fotonica',
    techLabel: 'Manto Refrator Umbral',
    techHint: 'Escudo Exclusivo (+70 Cap., Reflete 14% do dano)',
    stage1BonusTitle: 'Cartografia de Fendas & Nebulosas',
    stage1BonusHint: '+25% Furtividade',
    stage1BonusMod: { cloakBonus: 0.25 },
    stage1SecondaryMod: { cloakBonus: 0.1 },
    stage3SecLabel: 'Propulsor de Fenda & Scanner Profundo',
    stage3SecHint: 'Scanner Longo Alcance · +22% Velocidade de Extração',
    stage3SecEquip: { category: 'utility', itemId: 'scanner_longo_alcance' },
    stage3SecMod: { minerRateMult: 1.22 },
  },
  ferronitas: {
    hullId: 'nave_ferronitas_barcaca',
    consumableId: 'con_ferronitas',
    abilityId: 'hab_sp_ferronitas',
    techCategory: 'extractor',
    techId: 'broca_pesada_silicoide',
    techLabel: 'Perfuratriz de Forja Ferronita',
    techHint: 'Extrator Nv 3 (2.4/s Mineral)',
    stage1BonusTitle: 'Maestria Metalúrgica dos Fundidores',
    stage1BonusHint: '+30% Velocidade de Extração',
    stage1BonusMod: { minerRateMult: 1.3 },
    stage1SecondaryMod: { minerRateMult: 1.12 },
    stage3SecLabel: 'Projeto: Cargueiro Interestelar',
    stage3SecHint: 'Projeto Cargueiro Interestelar · Contêiner Gravitacional (+90 Compartimento)',
    stage3BlueprintId: 'bp_cargueiro_mercantil',
    stage3SecEquip: { category: 'utility', itemId: 'rebocador_mercantil_mk2' },
  },
  titanios_forja: {
    hullId: 'nave_titanios_ariete',
    consumableId: 'con_titanios',
    abilityId: 'hab_sp_titanios',
    techCategory: 'shield',
    techId: 'couraca_forja_titanio',
    techLabel: 'Escudo de Forja Titânio',
    techHint: 'Escudo Exclusivo (+95 Cap., 68% anti-cinética)',
    stage1BonusTitle: 'Blindagem Suprema Metalocto',
    stage1BonusHint: '+120 Pontos de Casco Máximo',
    stage1BonusMod: { hullFlatBonus: 120 },
    stage1SecondaryMod: { hullFlatBonus: 20 },
    stage3SecLabel: 'Artilharia Pesada & Morteiro Orbital',
    stage3SecHint: 'Arma: Morteiro de Bombardeio Orbital (24 DPS) · +20 Casco',
    stage3SecEquip: { category: 'weapon', itemId: 'morteiro_bombardeio_orbital' },
    stage3SecMod: { hullFlatBonus: 20 },
  },
  cromalitas: {
    hullId: 'nave_cromalitas_sentinela',
    consumableId: 'con_cromalitas',
    abilityId: 'hab_sp_cromalitas',
    techCategory: 'shield',
    techId: 'espelho_cromalita',
    techLabel: 'Égide Espelhada Cromálita',
    techHint: 'Escudo Exclusivo (+85 Cap., Reflete 22% do dano)',
    stage1BonusTitle: 'Matriz de Refração Perfeita',
    stage1BonusHint: '+30% Capacidade de Escudos',
    stage1BonusMod: { shieldCapMult: 1.3 },
    stage1SecondaryMod: { shieldCapMult: 1.15 },
    stage3SecLabel: 'Laser de Pulso Prismático Nv 3',
    stage3SecHint: 'Arma Nv 3: Laser de Pulso Prismático (33 DPS, Alc. 22)',
    stage3SecEquip: { category: 'weapon', itemId: 'laser_pulso_prismático' },
  },
  sylvaris: {
    hullId: 'nave_sylvaris_viva',
    consumableId: 'con_sylvaris',
    abilityId: 'hab_sp_sylvaris',
    techCategory: 'shield',
    techId: 'casulo_vivo_sylvaris',
    techLabel: 'Casulo Simbiótico Sylvaris',
    techHint: 'Escudo Exclusivo (+80 Cap., recarga 8.8/s)',
    stage1BonusTitle: 'Pacto dos Ecossistemas Vivos',
    stage1BonusHint: '+1.5/s Regeneração de Casco (fora de combate)',
    stage1BonusMod: { hullRegenPerSec: 1.5 },
    stage1SecondaryMod: { hullRegenPerSec: 0.6 },
    stage3SecLabel: 'Extrator Simbiótico & Escâner de Fauna',
    stage3SecHint: 'Extrator Biológico Nv 3 (1.6/s) · +18 Exploração em Solo',
    stage3SecEquip: { category: 'extractor', itemId: 'coletor_biologico_mk2' },
    stage3SecMod: { explorerBonus: 18 },
  },
  espinhoes_vex: {
    hullId: 'nave_vex_esporao',
    consumableId: 'con_vex',
    abilityId: 'hab_sp_vex',
    techCategory: 'weapon',
    techId: 'lanca_espora_vex',
    techLabel: 'Lança Esporal de Vex',
    techHint: 'Arma Nv 2 Exclusiva (22 DPS Plasma Corrosivo)',
    stage1BonusTitle: 'Frenesi Esporal de Fronteira',
    stage1BonusHint: '+20% Dano das Armas (DPS)',
    stage1BonusMod: { combatDpsMult: 1.2 },
    stage1SecondaryMod: { combatDpsMult: 1.08 },
    stage3SecLabel: 'Casulo Bio-Adaptativo & Toxinas',
    stage3SecHint: 'Filtro Antitóxico · +28 Casco fixo',
    stage3SecEquip: { category: 'suit', itemId: 'prot_toxicidade' },
    stage3SecMod: { hullFlatBonus: 28 },
  },
  lotus_silenciosos: {
    hullId: 'nave_lotus_santuario',
    consumableId: 'con_lotus',
    abilityId: 'hab_sp_lotus',
    techCategory: 'suit',
    techId: 'drone_superficie',
    techLabel: 'Drone Autônomo do Mosteiro',
    techHint: 'Drone Nv 4 de Superfície (+22 Exploração em Solo)',
    stage1BonusTitle: 'Contemplação & Sabedoria Botânica',
    stage1BonusHint: '+32 Exploração em Solo',
    stage1BonusMod: { explorerBonus: 32 },
    stage1SecondaryMod: { explorerBonus: 15 },
    stage3SecLabel: 'Escâner de Fauna & Coletor Biológico',
    stage3SecHint: 'Escâner de Fauna · -25% Consumo de Suprimentos',
    stage3SecEquip: { category: 'suit', itemId: 'escaner_fauna' },
    stage3SecMod: { supplyCostMult: 0.75 },
  },
  litoides_basalto: {
    hullId: 'nave_litoides_escavador',
    consumableId: 'con_litoides',
    abilityId: 'hab_sp_litoides',
    techCategory: 'extractor',
    techId: 'escavador_arqueologico_mk1',
    techLabel: 'Escavador de Precisão Basalto',
    techHint: 'Extrator Nv 3 Arqueológico (2.6/s)',
    stage1BonusTitle: 'Solidez Geológica Milenar',
    stage1BonusHint: '+30% Velocidade de Extração',
    stage1BonusMod: { minerRateMult: 1.3 },
    stage1SecondaryMod: { minerRateMult: 1.15 },
    stage3SecLabel: 'Placas de Basalto Reforçado',
    stage3SecHint: 'Escudo Nv 3: Placas de Basalto (+115 Cap., 62% anti-míssil)',
    stage3SecEquip: { category: 'shield', itemId: 'placas_basalto_reforcado' },
  },
  drakolitos: {
    hullId: 'nave_drakolitos_drakar',
    consumableId: 'con_drakolitos',
    abilityId: 'hab_sp_drakolitos',
    techCategory: 'weapon',
    techId: 'bateria_magma_drakolito',
    techLabel: 'Morteiro Magmático Drakólito',
    techHint: 'Arma Nv 2 Exclusiva (25 DPS Míssil, Alc. 22)',
    stage1BonusTitle: 'Fúria Tectônica de Cratera',
    stage1BonusHint: '+20% Dano das Armas (DPS)',
    stage1BonusMod: { combatDpsMult: 1.2 },
    stage1SecondaryMod: { combatDpsMult: 1.1 },
    stage3SecLabel: 'Revestimento Térmico de Magma',
    stage3SecHint: 'Traje: Proteção Térmica · +10% Dano das Armas (DPS)',
    stage3SecEquip: { category: 'suit', itemId: 'prot_calor' },
    stage3SecMod: { combatDpsMult: 1.1 },
  },
  quartzos_thul: {
    hullId: 'nave_thul_prisma',
    consumableId: 'con_thul',
    abilityId: 'hab_sp_thul',
    techCategory: 'weapon',
    techId: 'prisma_fotonico_thul',
    techLabel: 'Lente Prismática de Thul',
    techHint: 'Arma Nv 2 Exclusiva (22 DPS Laser, Alc. 25)',
    stage1BonusTitle: 'Memória Cristalina dos Arquivos',
    stage1BonusHint: '+30% Capacidade de Escudos',
    stage1BonusMod: { shieldCapMult: 1.3 },
    stage1SecondaryMod: { shieldRegenMult: 1.2 },
    stage3SecLabel: 'Escavador Arqueológico & Refrator',
    stage3SecHint: 'Escudo Refrator Prisma (+65 Cap., Reflete 12%)',
    stage3SecEquip: { category: 'shield', itemId: 'escudo_refrator_prisma' },
  },
  vespideos_mel: {
    hullId: 'nave_vespideos_colmeia',
    consumableId: 'con_vespideos',
    abilityId: 'hab_sp_vespideos',
    techCategory: 'utility',
    techId: 'rebocador_mercantil_mk2',
    techLabel: 'Contêiner de Enxame Vespídeo',
    techHint: 'Módulo Nv 3 (+90 Compartimento de Carga)',
    stage1BonusTitle: 'Logística Cooperativa da Colmeia',
    stage1BonusHint: '+80 Compartimento de Carga Permanente',
    stage1BonusMod: { cargoFlatBonus: 80 },
    stage1SecondaryMod: { tradePriceBonus: 0.06 },
    stage3SecLabel: 'Tanque Criogênico & Autonomia',
    stage3SecHint: 'Tanque Auxiliar (+100 Combustível máx.) · -20% Consumo de Combustível',
    stage3SecEquip: { category: 'utility', itemId: 'tanque_auxiliar' },
    stage3SecMod: { fuelCostMult: 0.8 },
  },
  krikkari: {
    hullId: 'nave_krikkari_cacador',
    consumableId: 'con_krikkari',
    abilityId: 'hab_sp_krikkari',
    techCategory: 'weapon',
    techId: 'enxame_agulha_krikkari',
    techLabel: 'Bateria Enxame Krikkari',
    techHint: 'Arma Nv 2 Exclusiva (24 DPS Míssil, Alc. 24)',
    stage1BonusTitle: 'Tática de Raide Rápido',
    stage1BonusHint: '+20% Dano das Armas (DPS)',
    stage1BonusMod: { combatDpsMult: 1.2 },
    stage1SecondaryMod: { combatDpsMult: 1.1 },
    stage3SecLabel: 'Propulsor de Raide Setorial',
    stage3SecHint: 'Propulsor de Salto Setorial Mk.II (24 a.l.) · +15% Furtividade',
    stage3SecEquip: { category: 'jumpDrive', itemId: 'motor_setorial_mk2' },
    stage3SecMod: { cloakBonus: 0.15 },
  },
  mantis_sombra: {
    hullId: 'nave_mantis_predadora',
    consumableId: 'con_mantis',
    abilityId: 'hab_sp_mantis',
    techCategory: 'weapon',
    techId: 'lanca_toxina_mantis',
    techLabel: 'Dardo Sombrio Mantis',
    techHint: 'Arma Nv 2 Exclusiva (23 DPS Plasma, Alc. 23)',
    stage1BonusTitle: 'Emboscada Letal nas Sombras',
    stage1BonusHint: '+25% Furtividade',
    stage1BonusMod: { cloakBonus: 0.25 },
    stage1SecondaryMod: { cloakBonus: 0.12 },
    stage3SecLabel: 'Furtividade Tática Avançada Mantis',
    stage3SecHint: 'Módulo de Camuflagem Tática · +10% Dano das Armas (DPS)',
    stage3SecEquip: { category: 'utility', itemId: 'camuflagem_tatica' },
    stage3SecMod: { combatDpsMult: 1.1 },
  },
  vaelorianos: {
    hullId: 'nave_vaelor_hidro',
    consumableId: 'con_vaelorianos',
    abilityId: 'hab_sp_vaelorianos',
    techCategory: 'extractor',
    techId: 'bomba_criogenica_mk2',
    techLabel: 'Bomba Hidrodinâmica Vaelor',
    techHint: 'Extrator Nv 3 Líquidos (2.0/s)',
    stage1BonusTitle: 'Talassocracia das Rotas Líquidas',
    stage1BonusHint: '+15% Margem Comercial',
    stage1BonusMod: { tradePriceBonus: 0.15 },
    stage1SecondaryMod: { tradePriceBonus: 0.06 },
    stage3SecLabel: 'Manto Dissipador & Pactos Marinhos',
    stage3SecHint: 'Escudo Nv 3: Manto Criogênico (+105 Cap., 7.5/s recarga)',
    stage3SecEquip: { category: 'shield', itemId: 'manto_criogenico_dissipador' },
  },
  nautilideos_mael: {
    hullId: 'nave_mael_nautilus',
    consumableId: 'con_mael',
    abilityId: 'hab_sp_mael',
    techCategory: 'weapon',
    techId: 'torpedo_abissal_mael',
    techLabel: 'Torpedo Abissal de Mael',
    techHint: 'Arma Nv 2 Exclusiva (24 DPS Míssil, Alc. 24)',
    stage1BonusTitle: 'Corsários das Fossas Geladas',
    stage1BonusHint: '+20% Dano das Armas (DPS)',
    stage1BonusMod: { combatDpsMult: 1.2 },
    stage1SecondaryMod: { combatDpsMult: 1.08 },
    stage3SecLabel: 'Exoesqueleto Abissal de Pressão',
    stage3SecHint: 'Traje: Exoesqueleto Alta Pressão · +20% Capacidade de Escudos',
    stage3SecEquip: { category: 'suit', itemId: 'prot_pressao' },
    stage3SecMod: { shieldCapMult: 1.2 },
  },
  abissais_glacio: {
    hullId: 'nave_glacio_quebragelo',
    consumableId: 'con_glacio',
    abilityId: 'hab_sp_glacio',
    techCategory: 'shield',
    techId: 'barreira_glacial_abissal',
    techLabel: 'Campo Criogênico de Glácio',
    techHint: 'Escudo Exclusivo (+82 Cap., recarga 6.8/s)',
    stage1BonusTitle: 'Clausura Criogênica Primordial',
    stage1BonusHint: '+30% Capacidade de Escudos',
    stage1BonusMod: { shieldCapMult: 1.3 },
    stage1SecondaryMod: { shieldRegenMult: 1.2 },
    stage3SecLabel: 'Sonda Abissal & Isolamento Glacial',
    stage3SecHint: 'Traje: Isolamento Criogênico · +22 Exploração em Solo',
    stage3SecEquip: { category: 'suit', itemId: 'prot_frio' },
    stage3SecMod: { explorerBonus: 22 },
  },
};

export const SPECIES_STAGE1_CHOICES: Record<string, VisualNovelChoice[]> = Object.fromEntries(
  Object.keys(SPECIES_PACKS).map((speciesId) => {
    const sp = SPECIES_BY_ID[speciesId];
    const pack = SPECIES_PACKS[speciesId];
    const ab = SPECIAL_ABILITIES_BY_ID[pack.abilityId];
    const techItem = getItemCardMeta(pack.techCategory, pack.techId);
    const choices: VisualNovelChoice[] = [
      {
        id: `sp1_${speciesId}_tech`,
        label: techItem.name,
        categoryTag: techItem.itemType,
        itemDescription: techItem.description,
        previewEquipment: { category: pack.techCategory, itemId: pack.techId },
        consequenceText: techItem.effect,
        effects: {
          giveEquipment: [{ category: pack.techCategory, itemId: pack.techId }],
        },
        nextNodeId: 'open_3',
      },
      {
        id: `sp1_${speciesId}_bonus`,
        label: pack.stage1BonusTitle,
        categoryTag: `Linhagem da Raça`,
        consequenceText: pack.stage1BonusHint,
        effects: {
          bonusModifiers: pack.stage1BonusMod,
        },
        nextNodeId: 'open_3',
      },
      {
        id: `sp1_${speciesId}_ability`,
        label: ab.name,
        categoryTag: `Habilidade da Raça`,
        consequenceText: ab.summary,
        effects: {
          grantAbilityId: ab.id,
        },
        nextNodeId: 'open_3',
      },
    ];
    return [speciesId, choices];
  })
);

export const SPECIES_STAGE3_CHOICES: Record<string, VisualNovelChoice[]> = Object.fromEntries(
  Object.keys(SPECIES_PACKS).map((speciesId) => {
    const sp = SPECIES_BY_ID[speciesId];
    const pack = SPECIES_PACKS[speciesId];
    const hullDef = HULLS_BY_ID[pack.hullId];
    const conDef = CONSUMABLES_BY_ID[pack.consumableId];
    const choices: VisualNovelChoice[] = [
      {
        id: `sp3_${speciesId}_ship`,
        label: hullDef ? `Nave Exclusiva: ${hullDef.name}` : `Nave Especial Exclusiva da Raça`,
        categoryTag: `Nave Exclusiva ${sp.name}`,
        previewHullId: pack.hullId,
        hint: hullDef
          ? `Casco ${hullDef.maxHull} · Blindagem ${hullDef.armor} · Compartimento ${hullDef.cargoCapacity} · Escudos ${hullDef.defenseSlots} · Velocidade ${hullDef.speed}`
          : `Recebe & assume o casco exclusivo de ${sp.name}`,
        consequenceText: hullDef
          ? `${hullDef.description} Substitui a Balsa Civil mantendo seus módulos.`
          : `O estaleiro entrega sua embarcação exclusiva ${sp.name}, transferindo seus módulos para o novo casco!`,
        effects: {
          giveHullId: pack.hullId,
        },
        nextNodeId: 'open_4',
      },
      {
        id: `sp3_${speciesId}_consumable`,
        label: conDef ? `4× ${conDef.name} (${sp.name})` : `Arsenal de Consumíveis Exclusivos (${sp.name})`,
        categoryTag: `Consumível Exclusivo`,
        previewEquipment: { category: 'consumable', itemId: pack.consumableId },
        hint: conDef
          ? `4× ${conDef.name} · 2× Kit de Reparo`
          : `4× Consumível Exclusivo da raça · 2× Kit de Reparo`,
        consequenceText: conDef
          ? `Efeito do consumível exclusivo: ${conDef.description} (usável direto no painel de combate ou na nave).`
          : `Um arsenal exclusivo de consumíveis ${sp.name} é carregado para emergências de combate e viagem.`,
        effects: {
          giveConsumables: {
            [pack.consumableId]: 4,
            kit_reparo: 2,
          },
        },
        nextNodeId: 'open_4',
      },
      {
        id: `sp3_${speciesId}_spec`,
        label: pack.stage3SecLabel,
        categoryTag: `Especialização ${sp.name}`,
        previewEquipment: pack.stage3SecEquip
          ? { category: pack.stage3SecEquip.category, itemId: pack.stage3SecEquip.itemId }
          : pack.stage3BlueprintId
          ? { category: 'blueprint', itemId: pack.stage3BlueprintId }
          : undefined,
        hint: pack.stage3SecHint,
        consequenceText: `Você incorpora sistemas raros de ${sp.name}: ${pack.stage3SecLabel}.`,
        effects: {
          giveEquipment: pack.stage3SecEquip ? [pack.stage3SecEquip] : undefined,
          grantBlueprintId: pack.stage3BlueprintId,
          bonusModifiers: pack.stage3SecMod,
        },
        nextNodeId: 'open_4',
      },
    ];
    return [speciesId, choices];
  })
);

// ============================================================================
// 3. FACÇÃO — ETAPA 4: 3 Opções Exclusivas para CADA UMA das 42 Facções
// ============================================================================

const STYLE_GIFT_MAP: Record<
  FactionTechStyle,
  { category: 'weapon' | 'shield' | 'extractor' | 'utility' | 'suit'; itemId: string; label: string; desc: string }
> = {
  militar: {
    category: 'weapon',
    itemId: 'bateria_misseis_termicos',
    label: 'Bateria de Mísseis Térmicos',
    desc: 'Arma Nv 2 (22 DPS Míssil, Alcance 23)',
  },
  mercantil: {
    category: 'utility',
    itemId: 'rebocador_mercantil_mk2',
    label: 'Contêiner Gravitacional Mercantil',
    desc: 'Módulo Nv 3 (+90 Carga permanente no compartimento de carga)',
  },
  pesquisadores: {
    category: 'shield',
    itemId: 'escudo_refrator_prisma',
    label: 'Escudo Refrator Prisma',
    desc: 'Escudo Nv 2 (+65 Cap., 65% anti-laser, 12% reflexão)',
  },
  silicoide: {
    category: 'shield',
    itemId: 'barreira_gravitacional_cinetica',
    label: 'Barreira Gravitacional Cinética',
    desc: 'Escudo Nv 2 (+75 Cap., 68% anti-cinética, 45% anti-míssil)',
  },
  gasosa: {
    category: 'weapon',
    itemId: 'projetor_plasma_vorticial',
    label: 'Projetor de Plasma Vorticial',
    desc: 'Arma Nv 2 (19 DPS Plasma contra escudos)',
  },
  criogenica: {
    category: 'weapon',
    itemId: 'feixe_criogenico_pressao',
    label: 'Feixe Criogênico Subzero',
    desc: 'Arma Nv 2 (20 DPS Laser Criogênico)',
  },
  radioativa: {
    category: 'suit',
    itemId: 'prot_radiacao',
    label: 'Blindagem Anti-Radiação',
    desc: 'Traje de Proteção Nv 3 (-65% dano por radiação intensa)',
  },
};

const AXIS_BONUS_SPEC: Record<
  FactionAxis,
  {
    doctrineTitle: string;
    perkTitle: string;
    perkHint: string;
    perkMod: Partial<OriginPassiveBonuses>;
  }
> = {
  Militar: {
    doctrineTitle: 'Comissão de Ataque & Fronteira',
    perkTitle: 'Supremacia Marcial de Ataque',
    perkHint: '+22% Dano das Armas (DPS)',
    perkMod: { combatDpsMult: 1.22 },
  },
  Mercantil: {
    doctrineTitle: 'Consórcio de Rotas Comerciais',
    perkTitle: 'Privilégio Aduaneiro Mercantil',
    perkHint: '+15% Margem Comercial',
    perkMod: { tradePriceBonus: 0.15 },
  },
  Tradicionalistas: {
    doctrineTitle: 'Guarda Sagrada de Defesa',
    perkTitle: 'Selo Ancestral de Blindagem',
    perkHint: '+28% Capacidade de Escudos',
    perkMod: { shieldCapMult: 1.28 },
  },
  Reformistas: {
    doctrineTitle: 'Conselho de Inovação & Pesquisa',
    perkTitle: 'Subsídio Tecnológico de Extração',
    perkHint: '+28% Velocidade de Extração',
    perkMod: { minerRateMult: 1.28 },
  },
};

export const FACTION_ORIGIN_CHOICES: Record<string, VisualNovelChoice[]> = Object.fromEntries(
  FACTIONS.map((fac) => {
    const ab = SPECIAL_ABILITIES_BY_ID[`hab_fac_${fac.id}`];
    const techGift = STYLE_GIFT_MAP[fac.techStyle];
    const axisSpec = AXIS_BONUS_SPEC[fac.axis];

    const techItem = getItemCardMeta(techGift.category, techGift.itemId);
    const choices: VisualNovelChoice[] = [
      {
        id: `fac_opt1_${fac.id}`,
        label: ab.name,
        categoryTag: `Doutrina ${fac.name}`,
        consequenceText: ab.summary,
        effects: {
          grantAbilityId: ab.id,
        },
        nextNodeId: 'open_4',
      },
      {
        id: `fac_opt2_${fac.id}`,
        label: techItem.name,
        categoryTag: techItem.itemType,
        itemDescription: techItem.description,
        previewEquipment: { category: techGift.category, itemId: techGift.itemId },
        consequenceText: techItem.effect,
        effects: {
          giveEquipment: [{ category: techGift.category, itemId: techGift.itemId }],
        },
        nextNodeId: 'open_4',
      },
      {
        id: `fac_opt3_${fac.id}`,
        label: axisSpec.perkTitle,
        categoryTag: `Privilégio Político`,
        consequenceText: axisSpec.perkHint,
        effects: {
          bonusModifiers: axisSpec.perkMod,
        },
        nextNodeId: 'open_4',
      },
    ];
    return [fac.id, choices];
  })
);
