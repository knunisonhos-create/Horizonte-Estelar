import type {
  BlueprintDef,
  ConsumableDef,
  ExtractorDef,
  HullDef,
  JumpDriveDef,
  ResourceDef,
  ShieldDef,
  SuitGearDef,
  UtilityModuleDef,
  WeaponDef,
} from '../types/game';
import { FACTIONS, SPECIES_BY_ID } from './lifeforms';

export const RESOURCES: ResourceDef[] = [
  // Broca Mineral
  { id: 'ferro', name: 'Ferro', rarity: 'comum', extractionClass: 'broca_mineral', basePrice: 12, factionStyle: 'militar', description: 'Metal estrutural básico para cascos e construções.' },
  { id: 'cobre', name: 'Cobre', rarity: 'comum', extractionClass: 'broca_mineral', basePrice: 15, factionStyle: 'mercantil', description: 'Condutor básico usado em circuitos e reparos.' },
  { id: 'silicio', name: 'Silício', rarity: 'comum', extractionClass: 'broca_mineral', basePrice: 14, factionStyle: 'silicoide', description: 'Base comum para sensores e sistemas de bordo.' },
  { id: 'pedra', name: 'Pedra', rarity: 'comum', extractionClass: 'broca_mineral', basePrice: 8, factionStyle: 'silicoide', description: 'Rocha bruta usada em obras e fundações.' },
  { id: 'enxofre', name: 'Enxofre', rarity: 'incomum', extractionClass: 'broca_mineral', basePrice: 24, factionStyle: 'radioativa', description: 'Mineral reativo usado em munições e propelentes.' },
  { id: 'quartzo', name: 'Quartzo', rarity: 'incomum', extractionClass: 'broca_mineral', basePrice: 32, factionStyle: 'silicoide', description: 'Cristal mineral empregado em sensores e lentes.' },
  { id: 'niquel', name: 'Níquel', rarity: 'incomum', extractionClass: 'broca_mineral', basePrice: 28, factionStyle: 'militar', description: 'Liga metálica resistente para reforço de blindagem.' },
  { id: 'ouro', name: 'Ouro', rarity: 'raro', extractionClass: 'broca_mineral', basePrice: 68, factionStyle: 'mercantil', description: 'Metal valioso para comércio e eletrônica fina.' },
  { id: 'platina', name: 'Platina', rarity: 'raro', extractionClass: 'broca_mineral', basePrice: 92, factionStyle: 'mercantil', description: 'Metal nobre exigido em projetos de estaleiro.' },
  { id: 'titanio', name: 'Titânio', rarity: 'raro', extractionClass: 'broca_mineral', basePrice: 75, factionStyle: 'militar', description: 'Metal leve e duro para forjar naves.' },
  { id: 'prata', name: 'Prata', rarity: 'incomum', extractionClass: 'broca_mineral', basePrice: 44, factionStyle: 'pesquisadores', description: 'Condutor reflexivo usado em emissores de laser.' },
  { id: 'vidro', name: 'Vidro Estelar', rarity: 'incomum', extractionClass: 'broca_mineral', basePrice: 36, factionStyle: 'silicoide', description: 'Material transparente reforçado para cabines e visores.' },
  { id: 'diamante', name: 'Diamante', rarity: 'épico', extractionClass: 'broca_mineral', basePrice: 185, factionStyle: 'silicoide', description: 'Cristal ultraduro usado em escudos e brocas.' },
  { id: 'carbono_cristalizado', name: 'Carbono Cristalizado', rarity: 'épico', extractionClass: 'broca_mineral', basePrice: 165, factionStyle: 'silicoide', description: 'Estrutura leve e rígida para blindagens avançadas.' },
  { id: 'metais_densos', name: 'Metais Densos', rarity: 'épico', extractionClass: 'broca_mineral', basePrice: 195, factionStyle: 'militar', description: 'Liga superpesada exigida em cascos capitais.' },
  { id: 'minerais_sombrios', name: 'Minerais Sombrios', rarity: 'raro', extractionClass: 'broca_mineral', basePrice: 110, factionStyle: 'pesquisadores', description: 'Minério escuro usado em módulos de furtividade.' },
  { id: 'minerais_leves', name: 'Minerais Leves', rarity: 'raro', extractionClass: 'broca_mineral', basePrice: 88, factionStyle: 'mercantil', description: 'Composto leve usado em propulsores e comércio.' },

  // Coletor Atmosférico
  { id: 'hidrogenio', name: 'Hidrogênio', rarity: 'comum', extractionClass: 'coletor_atmosferico', basePrice: 11, factionStyle: 'gasosa', description: 'Gás básico para combustível e projetos civis.' },
  { id: 'gas_natural', name: 'Gás Natural', rarity: 'comum', extractionClass: 'coletor_atmosferico', basePrice: 16, factionStyle: 'gasosa', description: 'Combustível gasoso comum de troca comercial.' },
  { id: 'metano', name: 'Metano', rarity: 'incomum', extractionClass: 'coletor_atmosferico', basePrice: 26, factionStyle: 'criogenica', description: 'Gás frio usado em propulsores e síntese.' },
  { id: 'helio_3', name: 'Hélio-3', rarity: 'raro', extractionClass: 'coletor_atmosferico', basePrice: 84, factionStyle: 'gasosa', description: 'Combustível limpo de alto valor para motores.' },
  { id: 'gases_exoticos', name: 'Gases Exóticos', rarity: 'raro', extractionClass: 'coletor_atmosferico', basePrice: 115, factionStyle: 'gasosa', description: 'Mistura rara usada em escudos e reatores.' },
  { id: 'eter', name: 'Éter', rarity: 'épico', extractionClass: 'coletor_atmosferico', basePrice: 210, factionStyle: 'gasosa', description: 'Gás energético raro de alto valor comercial.' },

  // Bomba Líquida
  { id: 'agua', name: 'Água', rarity: 'comum', extractionClass: 'bomba_liquida', basePrice: 10, factionStyle: 'criogenica', description: 'Recurso básico essencial para colônias e tripulação.' },
  { id: 'gelo', name: 'Gelo', rarity: 'comum', extractionClass: 'bomba_liquida', basePrice: 12, factionStyle: 'criogenica', description: 'Reserva congelada para colônias e sistemas criogênicos.' },
  { id: 'sais', name: 'Sais Minerais', rarity: 'comum', extractionClass: 'bomba_liquida', basePrice: 18, factionStyle: 'criogenica', description: 'Composto químico básico para suprimentos e indústria.' },
  { id: 'hidrocarbonetos', name: 'Hidrocarbonetos', rarity: 'incomum', extractionClass: 'bomba_liquida', basePrice: 34, factionStyle: 'mercantil', description: 'Fluido bruto refinável em combustível e plásticos.' },
  { id: 'agua_subterranea', name: 'Água Subterrânea', rarity: 'incomum', extractionClass: 'bomba_liquida', basePrice: 30, factionStyle: 'criogenica', description: 'Fonte pura valorizada por postos avançados.' },
  { id: 'magma', name: 'Magma Estabilizado', rarity: 'raro', extractionClass: 'bomba_liquida', basePrice: 98, factionStyle: 'radioativa', description: 'Fluido térmico denso usado em forjas bélicas.' },

  // Coletor Biológico
  { id: 'biomassa', name: 'Biomassa', rarity: 'comum', extractionClass: 'coletor_biologico', basePrice: 14, factionStyle: 'mercantil', description: 'Matéria orgânica básica para rações e comércio.' },
  { id: 'madeira', name: 'Madeira Densa', rarity: 'incomum', extractionClass: 'coletor_biologico', basePrice: 25, factionStyle: 'mercantil', description: 'Fibra orgânica firme para construção colonial.' },
  { id: 'turfa', name: 'Turfa', rarity: 'comum', extractionClass: 'coletor_biologico', basePrice: 17, factionStyle: 'criogenica', description: 'Combustível orgânico simples de mundos úmidos.' },
  { id: 'fungos', name: 'Fungos', rarity: 'incomum', extractionClass: 'coletor_biologico', basePrice: 38, factionStyle: 'criogenica', description: 'Cultivo medicinal usado na síntese de soros.' },
  { id: 'sementes', name: 'Sementes Exóticas', rarity: 'incomum', extractionClass: 'coletor_biologico', basePrice: 46, factionStyle: 'pesquisadores', description: 'Material agrícola raro procurado por colônias novas.' },
  { id: 'compostos_organicos', name: 'Compostos Orgânicos', rarity: 'incomum', extractionClass: 'coletor_biologico', basePrice: 42, factionStyle: 'mercantil', description: 'Insumo médico e industrial de venda estável.' },
  { id: 'biomassa_marinha', name: 'Biomassa Marinha', rarity: 'incomum', extractionClass: 'coletor_biologico', basePrice: 40, factionStyle: 'criogenica', description: 'Alimento oceânico denso usado em mantimentos.' },
  { id: 'biomassa_viva', name: 'Biomassa Viva', rarity: 'épico', extractionClass: 'coletor_biologico', basePrice: 170, factionStyle: 'pesquisadores', description: 'Tecido regenerativo valioso para pesquisa e medicina.' },
  { id: 'enzimas', name: 'Enzimas', rarity: 'raro', extractionClass: 'coletor_biologico', basePrice: 96, factionStyle: 'pesquisadores', description: 'Extrato bioativo muito procurado em mercados médicos.' },
  { id: 'couro', name: 'Couro de Megafauna', rarity: 'raro', extractionClass: 'coletor_biologico', basePrice: 90, factionStyle: 'militar', description: 'Material resistente usado em trajes e vendas.' },
  { id: 'ossos', name: 'Ossos Fósseis', rarity: 'incomum', extractionClass: 'coletor_biologico', basePrice: 48, factionStyle: 'silicoide', description: 'Restos antigos comprados por colecionadores e pesquisadores.' },
  { id: 'toxinas', name: 'Toxinas', rarity: 'raro', extractionClass: 'coletor_biologico', basePrice: 112, factionStyle: 'militar', description: 'Substância potente usada em antídotos e ogivas.' },
  { id: 'esporos', name: 'Esporos', rarity: 'raro', extractionClass: 'coletor_biologico', basePrice: 86, factionStyle: 'gasosa', description: 'Amostra fúngica rara de alto valor científico.' },
  { id: 'compostos_luminosos', name: 'Compostos Luminosos', rarity: 'raro', extractionClass: 'coletor_biologico', basePrice: 108, factionStyle: 'pesquisadores', description: 'Extrato brilhante valorizado por facções científicas.' },

  // Extrator de Energia
  { id: 'uranio', name: 'Urânio', rarity: 'raro', extractionClass: 'extrator_energia', basePrice: 104, factionStyle: 'radioativa', description: 'Minério físsil exigido em projetos de guerra.' },
  { id: 'plutonio', name: 'Plutônio', rarity: 'épico', extractionClass: 'extrator_energia', basePrice: 178, factionStyle: 'radioativa', description: 'Carga pesada exigida em armas de elite.' },
  { id: 'isotopos', name: 'Isótopos', rarity: 'raro', extractionClass: 'extrator_energia', basePrice: 116, factionStyle: 'radioativa', description: 'Elemento energético para reatores e comércio avançado.' },
  { id: 'cristais_energeticos', name: 'Cristais Energéticos', rarity: 'raro', extractionClass: 'extrator_energia', basePrice: 125, factionStyle: 'radioativa', description: 'Cristal carregado exigido em armas e escudos.' },
  { id: 'plasma', name: 'Plasma Condensado', rarity: 'épico', extractionClass: 'extrator_energia', basePrice: 205, factionStyle: 'gasosa', description: 'Carga energética concentrada para módulos avançados.' },
  { id: 'energia', name: 'Energia Pura', rarity: 'épico', extractionClass: 'extrator_energia', basePrice: 190, factionStyle: 'radioativa', description: 'Carga bruta valiosa para comércio e estaleiros.' },
  { id: 'antimateria', name: 'Antimatéria', rarity: 'lendário', extractionClass: 'extrator_energia', basePrice: 390, factionStyle: 'radioativa', description: 'Recurso extremo exigido em naves lendárias.' },
  { id: 'materia_fantasma', name: 'Matéria-Fantasma', rarity: 'épico', extractionClass: 'extrator_energia', basePrice: 245, factionStyle: 'pesquisadores', description: 'Substância rara usada em pesquisas e comércio.' },
  { id: 'materia_exotica', name: 'Matéria Exótica', rarity: 'lendário', extractionClass: 'extrator_energia', basePrice: 440, factionStyle: 'pesquisadores', description: 'Recurso raro exigido em escudos soberanos.' },
  { id: 'materia_escura', name: 'Matéria Escura', rarity: 'lendário', extractionClass: 'extrator_energia', basePrice: 480, factionStyle: 'pesquisadores', description: 'Partícula rara de altíssimo valor nos mercados.' },
  { id: 'cristal_fenda', name: 'Cristal de Fenda', rarity: 'lendário', extractionClass: 'extrator_energia', basePrice: 460, factionStyle: 'pesquisadores', description: 'Cristal raro usado em projetos de dobra.' },
  { id: 'cristais_celestiais', name: 'Cristais Celestiais', rarity: 'lendário', extractionClass: 'extrator_energia', basePrice: 430, factionStyle: 'mercantil', description: 'Gema rara exigida na forja de égides.' },
  { id: 'nucleo_estelar', name: 'Núcleo Estelar', rarity: 'lendário', extractionClass: 'extrator_energia', basePrice: 540, factionStyle: 'radioativa', description: 'Núcleo extremo usado em projetos lendários.' },
  { id: 'cristais_refletores', name: 'Cristais Refletores', rarity: 'épico', extractionClass: 'extrator_energia', basePrice: 215, factionStyle: 'pesquisadores', description: 'Cristal óptico usado em armas e espelhos.' },
  { id: 'cristais_flutuacao', name: 'Cristais de Flutuação', rarity: 'épico', extractionClass: 'extrator_energia', basePrice: 225, factionStyle: 'gasosa', description: 'Cristal raro valorizado em propulsores avançados.' },

  // Escavador Arqueológico
  { id: 'aerogel_vivo', name: 'Aerogel Vivo', rarity: 'raro', extractionClass: 'escavador_arqueologico', basePrice: 138, factionStyle: 'criogenica', description: 'Material antigo preservado para pesquisa e venda.' },
  { id: 'cronocristais', name: 'Cronocristais', rarity: 'lendário', extractionClass: 'escavador_arqueologico', basePrice: 495, factionStyle: 'pesquisadores', description: 'Relíquia temporal valiosa para troca e ciência.' },
  { id: 'reliquias', name: 'Relíquias Antigas', rarity: 'lendário', extractionClass: 'escavador_arqueologico', basePrice: 450, factionStyle: 'pesquisadores', description: 'Peça histórica antiga de alto valor comercial.' },
  { id: 'tecnologia_antiga', name: 'Tecnologia Antiga', rarity: 'lendário', extractionClass: 'escavador_arqueologico', basePrice: 510, factionStyle: 'pesquisadores', description: 'Componente ancestral cobiçado por todas as facções.' },
  { id: 'ligas_avancadas', name: 'Ligas Avançadas', rarity: 'épico', extractionClass: 'escavador_arqueologico', basePrice: 260, factionStyle: 'militar', description: 'Metal composto exigido em projetos capitais.' },
  { id: 'artefatos', name: 'Artefatos', rarity: 'lendário', extractionClass: 'escavador_arqueologico', basePrice: 520, factionStyle: 'pesquisadores', description: 'Dispositivo antigo raro de valor máximo.' },
];

const RESOURCE_RARITY_MULT: Record<string, number> = {
  comum: 0.5,
  incomum: 1,
  raro: 1.5,
  épico: 2,
  lendário: 2,
};
for (const resource of RESOURCES) {
  const mult = RESOURCE_RARITY_MULT[resource.rarity] ?? 1;
  resource.basePrice = Math.max(1, Math.round(resource.basePrice * mult));
}

export const RESOURCES_BY_ID: Record<string, ResourceDef> = Object.fromEntries(
  RESOURCES.map((r) => [r.id, r])
);

// 32 Weapons balanced cleanly by rarity
export const WEAPONS: WeaponDef[] = [
  // Comum
  { id: 'laser_civil_mk1', name: 'Canhão Laser Civil Mk.I', damageType: 'laser', attackLevel: 1, dps: 9, range: 18, fireRate: 2.0, color: '#38bdf8', price: 320, rarity: 'comum', factionStyle: 'mercantil', description: 'Arma laser básica para defesa contra piratas.' },
  { id: 'metralhadora_balistica', name: 'Metralhadora Balística Rotativa', damageType: 'cinetica', attackLevel: 1, dps: 11, range: 16, fireRate: 5.5, color: '#fbbf24', price: 380, rarity: 'comum', factionStyle: 'militar', description: 'Canhão cinético rápido para combates de perto.' },
  { id: 'arco_ionico_leve', name: 'Lança Iônica de Patrulha', damageType: 'laser', attackLevel: 1, dps: 12, range: 19, fireRate: 1.8, color: '#60a5fa', price: 450, rarity: 'comum', factionStyle: 'pesquisadores', description: 'Emissor laser leve com bom alcance inicial.' },
  { id: 'lanca_esporos_corrosiva', name: 'Canhão Esporal Ácido', damageType: 'plasma', attackLevel: 1, dps: 13, range: 17, fireRate: 1.6, color: '#4ade80', price: 490, rarity: 'comum', factionStyle: 'criogenica', description: 'Lançador de plasma inicial contra escudos leves.' },

  // Incomum
  { id: 'projetor_plasma_vorticial', name: 'Projetor de Plasma Vorticial', damageType: 'plasma', attackLevel: 2, dps: 19, range: 19, fireRate: 1.5, color: '#c084fc', price: 1150, rarity: 'incomum', factionStyle: 'gasosa', description: 'Canhão de plasma médio contra defesas intermediárias.' },
  { id: 'bateria_misseis_termicos', name: 'Bateria de Mísseis Térmicos', damageType: 'missil', attackLevel: 2, dps: 22, range: 23, fireRate: 0.9, color: '#fb923c', price: 1320, rarity: 'incomum', factionStyle: 'militar', description: 'Lançador de mísseis guiados para longo alcance.' },
  { id: 'canhao_gauss_silicoide', name: 'Canhão Gauss de Basalto', damageType: 'cinetica', attackLevel: 2, dps: 21, range: 21, fireRate: 2.2, color: '#f59e0b', price: 1240, rarity: 'incomum', factionStyle: 'silicoide', description: 'Acelerador cinético preciso contra cascos reforçados.' },
  { id: 'feixe_criogenico_pressao', name: 'Feixe Criogênico Subzero', damageType: 'laser', attackLevel: 2, dps: 20, range: 20, fireRate: 2.4, color: '#67e8f9', price: 1280, rarity: 'incomum', factionStyle: 'criogenica', description: 'Emissor térmico contínuo para combates de escolta.' },
  { id: 'morteiro_bombardeio_orbital', name: 'Morteiro de Bombardeio Orbital', damageType: 'missil', attackLevel: 2, dps: 24, range: 22, fireRate: 0.75, color: '#f97316', price: 1580, rarity: 'incomum', factionStyle: 'militar', canBombard: true, description: 'Artilharia leve habilitada para bombardeio orbital.' },

  // Raro
  { id: 'laser_pulso_prismático', name: 'Laser de Pulso Prismático', damageType: 'laser', attackLevel: 3, dps: 33, range: 22, fireRate: 2.8, color: '#22d3ee', price: 3200, rarity: 'raro', factionStyle: 'pesquisadores', description: 'Laser rápido avançado para atravessar escudos médios.' },
  { id: 'canhao_trilho_titanio', name: 'Canhão de Trilho Titânico', damageType: 'cinetica', attackLevel: 3, dps: 36, range: 24, fireRate: 1.4, color: '#fde047', price: 3500, rarity: 'raro', factionStyle: 'silicoide', description: 'Canhão pesado de longo alcance contra blindagem.' },
  { id: 'torpedo_fusao_instavel', name: 'Lançador de Torpedos Solares', damageType: 'missil', attackLevel: 3, dps: 38, range: 25, fireRate: 0.85, color: '#f97316', price: 3750, rarity: 'raro', factionStyle: 'militar', description: 'Torpedos explosivos pesados para longo alcance tático.' },
  { id: 'descarga_isotopica', name: 'Canhão de Descarga Isotópica', damageType: 'plasma', attackLevel: 3, dps: 35, range: 20, fireRate: 1.7, color: '#84cc16', price: 3400, rarity: 'raro', factionStyle: 'radioativa', description: 'Canhão de plasma denso contra naves blindadas.' },

  // Épico
  { id: 'lanca_radiacao_cobalto', name: 'Lança de Radiação Cobalto', damageType: 'laser', attackLevel: 4, dps: 56, range: 24, fireRate: 2.5, color: '#a3e635', price: 7800, rarity: 'épico', factionStyle: 'radioativa', description: 'Feixe militar de alto impacto para guerras.' },
  { id: 'salva_misseis_enxame', name: 'Salva de Mísseis Enxame', damageType: 'missil', attackLevel: 4, dps: 62, range: 27, fireRate: 1.2, color: '#fb7185', price: 8400, rarity: 'épico', factionStyle: 'militar', description: 'Mísseis múltiplos de longo alcance para saturação.' },
  { id: 'disruptor_eterico', name: 'Disruptor Etérico de Núcleo', damageType: 'plasma', attackLevel: 4, dps: 59, range: 22, fireRate: 1.9, color: '#a855f7', price: 8100, rarity: 'épico', factionStyle: 'gasosa', description: 'Disruptor de plasma projetado para derrubar escudos.' },
  { id: 'acelerador_ferronita', name: 'Acelerador Cinético de Forja', damageType: 'cinetica', attackLevel: 4, dps: 60, range: 23, fireRate: 3.2, color: '#fbbf24', price: 8250, rarity: 'épico', factionStyle: 'silicoide', description: 'Metralhadora pesada de trilho para fogo contínuo.' },
  { id: 'canhao_cerco_planetario', name: 'Canhão de Cerco Planetário', damageType: 'cinetica', attackLevel: 4, dps: 64, range: 26, fireRate: 1.1, color: '#ef4444', price: 9400, rarity: 'épico', factionStyle: 'militar', canBombard: true, description: 'Canhão pesado para cerco e bombardeio orbital.' },

  // Lendário
  { id: 'canhao_singularidade', name: 'Canhão de Singularidade Fenda', damageType: 'plasma', attackLevel: 5, dps: 120, range: 25, fireRate: 1.6, color: '#e879f9', price: 19500, rarity: 'lendário', factionStyle: 'pesquisadores', description: 'Arma de plasma extrema contra frotas pesadas.' },
  { id: 'bateria_artilharia_celestial', name: 'Bateria Celestial Dourada', damageType: 'missil', attackLevel: 5, dps: 128, range: 29, fireRate: 1.1, color: '#facc15', price: 21000, rarity: 'lendário', factionStyle: 'mercantil', canBombard: true, description: 'Bateria extrema de mísseis e bombardeio orbital.' },
  { id: 'canhao_antimateria_imperial', name: 'Canhão de Antimatéria Imperial', damageType: 'cinetica', attackLevel: 5, dps: 132, range: 26, fireRate: 2.0, color: '#f43f5e', price: 22000, rarity: 'lendário', factionStyle: 'militar', canBombard: true, description: 'Artilharia cinética máxima apta a bombardeio orbital.' },
  { id: 'emissor_gama_pulsar', name: 'Emissor Gama de Pulsar', damageType: 'laser', attackLevel: 5, dps: 155, range: 28, fireRate: 3.5, color: '#38bdf8', price: 26000, rarity: 'lendário', factionStyle: 'radioativa', description: 'Laser supremo de cadência extrema contra capitais.' },

  // Tecnologias Bélicas Exclusivas de Raça (Padrão Incomum alinhado)
  { id: 'laser_helio_solariano', name: 'Emissor Solar de Solis', damageType: 'laser', attackLevel: 2, dps: 20, range: 22, fireRate: 2.6, color: '#38bdf8', price: 1100, rarity: 'incomum', factionStyle: 'mercantil', speciesExclusiveId: 'solarianos', description: 'Laser exclusivo Solariano para escolta de rotas.' },
  { id: 'canhao_cerco_valdris', name: 'Canhão de Brecha Valdris', damageType: 'cinetica', attackLevel: 2, dps: 23, range: 20, fireRate: 2.1, color: '#ef4444', price: 1450, rarity: 'incomum', factionStyle: 'militar', speciesExclusiveId: 'valdris', canBombard: true, description: 'Canhão cinético Valdris apto a bombardeio orbital.' },
  { id: 'lanca_penumbra_nyx', name: 'Lança Sombria de Nyx', damageType: 'plasma', attackLevel: 2, dps: 21, range: 23, fireRate: 1.8, color: '#818cf8', price: 1380, rarity: 'incomum', factionStyle: 'pesquisadores', speciesExclusiveId: 'nyxianos', description: 'Arma de plasma Nyxiana de longo alcance.' },
  { id: 'arco_pulsar_radiante', name: 'Arco Gama de Pulsar', damageType: 'laser', attackLevel: 2, dps: 24, range: 22, fireRate: 2.5, color: '#c084fc', price: 1520, rarity: 'incomum', factionStyle: 'radioativa', speciesExclusiveId: 'pulsari', description: 'Laser concentrado exclusivo da tecnologia Pulsari.' },
  { id: 'bateria_magma_drakolito', name: 'Morteiro Magmático Drakólito', damageType: 'missil', attackLevel: 2, dps: 25, range: 22, fireRate: 1.0, color: '#dc2626', price: 1650, rarity: 'incomum', factionStyle: 'militar', speciesExclusiveId: 'drakolitos', canBombard: true, description: 'Morteiro exclusivo Drakólito para combate e bombardeio.' },
  { id: 'lanca_espora_vex', name: 'Lança Esporal de Vex', damageType: 'plasma', attackLevel: 2, dps: 22, range: 20, fireRate: 2.0, color: '#84cc16', price: 1390, rarity: 'incomum', factionStyle: 'criogenica', speciesExclusiveId: 'espinhoes_vex', description: 'Projetor de plasma exclusivo para romper escudos.' },
  { id: 'enxame_agulha_krikkari', name: 'Bateria Enxame Krikkari', damageType: 'missil', attackLevel: 2, dps: 24, range: 24, fireRate: 1.4, color: '#ea580c', price: 1490, rarity: 'incomum', factionStyle: 'militar', speciesExclusiveId: 'krikkari', description: 'Bateria exclusiva de mísseis rápidos e leves.' },
  { id: 'lanca_toxina_mantis', name: 'Dardo Sombrio Mantis', damageType: 'plasma', attackLevel: 2, dps: 23, range: 23, fireRate: 2.2, color: '#a855f7', price: 1460, rarity: 'incomum', factionStyle: 'gasosa', speciesExclusiveId: 'mantis_sombra', description: 'Arma de plasma ágil exclusiva para emboscadas.' },
  { id: 'torpedo_abissal_mael', name: 'Torpedo Abissal de Mael', damageType: 'missil', attackLevel: 2, dps: 24, range: 24, fireRate: 1.1, color: '#0284c7', price: 1510, rarity: 'incomum', factionStyle: 'criogenica', speciesExclusiveId: 'nautilideos_mael', canBombard: true, description: 'Torpedo exclusivo de Mael para bombardeio orbital.' },
  { id: 'prisma_fotonico_thul', name: 'Lente Prismática de Thul', damageType: 'laser', attackLevel: 2, dps: 22, range: 25, fireRate: 2.7, color: '#22d3ee', price: 1440, rarity: 'incomum', factionStyle: 'silicoide', speciesExclusiveId: 'quartzos_thul', description: 'Laser refratado exclusivo de alcance estendido.' },
];

export const WEAPONS_BY_ID: Record<string, WeaponDef> = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));

// 16 Shields balanced cleanly by rarity
export const SHIELDS: ShieldDef[] = [
  {
    id: 'escudo_defletor',
    name: 'Gerador de Escudo Defletor',
    capacity: 40,
    rechargePerSec: 3.5,
    mitigation: { laser: 0.25, cinetica: 0.2, plasma: 0.15, missil: 0.15 },
    price: 420,
    rarity: 'comum',
    factionStyle: 'mercantil',
    description: 'Escudo inicial equilibrado para proteger cascos leves.',
  },
  {
    id: 'escudo_refrator_prisma',
    name: 'Escudo Refrator Prisma',
    capacity: 65,
    rechargePerSec: 5.0,
    mitigation: { laser: 0.65, cinetica: 0.15, plasma: 0.25, missil: 0.2 },
    reflectDamageRatio: 0.12,
    price: 1350,
    rarity: 'incomum',
    factionStyle: 'pesquisadores',
    description: 'Escudo anti-laser que devolve parte do dano.',
  },
  {
    id: 'barreira_gravitacional_cinetica',
    name: 'Barreira Gravitacional Cinética',
    capacity: 75,
    rechargePerSec: 5.5,
    mitigation: { laser: 0.2, cinetica: 0.68, plasma: 0.2, missil: 0.45 },
    price: 1480,
    rarity: 'incomum',
    factionStyle: 'silicoide',
    description: 'Escudo direcionado contra disparos cinéticos e mísseis.',
  },
  {
    id: 'campo_magnetico_anti_plasma',
    name: 'Campo Magnético Anti-Plasma',
    capacity: 95,
    rechargePerSec: 6.0,
    mitigation: { laser: 0.35, cinetica: 0.25, plasma: 0.72, missil: 0.25 },
    price: 2600,
    rarity: 'raro',
    factionStyle: 'gasosa',
    description: 'Campo defensivo especializado em dissipar cargas de plasma.',
  },
  {
    id: 'placas_basalto_reforcado',
    name: 'Placas de Basalto Reforçado',
    capacity: 115,
    rechargePerSec: 4.5,
    mitigation: { laser: 0.3, cinetica: 0.58, plasma: 0.35, missil: 0.62 },
    price: 3400,
    rarity: 'raro',
    factionStyle: 'silicoide',
    description: 'Barreira pesada para conter mísseis e cinética.',
  },
  {
    id: 'manto_criogenico_dissipador',
    name: 'Manto Criogênico Dissipador',
    capacity: 105,
    rechargePerSec: 7.5,
    mitigation: { laser: 0.52, cinetica: 0.3, plasma: 0.55, missil: 0.5 },
    price: 4100,
    rarity: 'raro',
    factionStyle: 'criogenica',
    description: 'Escudo versátil de recarga rápida em combate.',
  },
  {
    id: 'bastião_espectral_espelhado',
    name: 'Bastião Espelhado Refletor',
    capacity: 140,
    rechargePerSec: 8.5,
    mitigation: { laser: 0.78, cinetica: 0.38, plasma: 0.45, missil: 0.35 },
    reflectDamageRatio: 0.22,
    price: 7400,
    rarity: 'épico',
    factionStyle: 'militar',
    description: 'Escudo militar espelhado com alta reflexão ofensiva.',
  },
  {
    id: 'casulo_bio_adaptativo',
    name: 'Casulo Bio-Adaptativo',
    capacity: 160,
    rechargePerSec: 11.0,
    mitigation: { laser: 0.48, cinetica: 0.48, plasma: 0.6, missil: 0.52 },
    price: 8900,
    rarity: 'épico',
    factionStyle: 'criogenica',
    description: 'Escudo biológico de regeneração acelerada em batalha.',
  },
  {
    id: 'matriz_rad_isotopica',
    name: 'Matriz Isotópica Blindada',
    capacity: 195,
    rechargePerSec: 12.0,
    mitigation: { laser: 0.62, cinetica: 0.6, plasma: 0.68, missil: 0.58 },
    reflectDamageRatio: 0.18,
    price: 13200,
    rarity: 'épico',
    factionStyle: 'radioativa',
    description: 'Escudo pesado equilibrado com boa reflexão automática.',
  },
  {
    id: 'egide_quantica_soberana',
    name: 'Égide Quântica Soberana',
    capacity: 320,
    rechargePerSec: 22.0,
    mitigation: { laser: 0.85, cinetica: 0.85, plasma: 0.85, missil: 0.85 },
    reflectDamageRatio: 0.25,
    price: 24500,
    rarity: 'lendário',
    factionStyle: 'militar',
    description: 'Escudo supremo com mitigação máxima e reflexão.',
  },
  // Escudos Exclusivos de Raça (Padrão Incomum alinhado)
  {
    id: 'veu_eter_luminar',
    name: 'Véu Harmônico Luminar',
    capacity: 72,
    rechargePerSec: 6.4,
    mitigation: { laser: 0.52, cinetica: 0.26, plasma: 0.62, missil: 0.32 },
    price: 1420,
    rarity: 'incomum',
    factionStyle: 'gasosa',
    speciesExclusiveId: 'luminares_eter',
    description: 'Escudo exclusivo Luminar de boa recarga anti-plasma.',
  },
  {
    id: 'barreira_umbral_fotonica',
    name: 'Manto Refrator Umbral',
    capacity: 68,
    rechargePerSec: 5.8,
    mitigation: { laser: 0.58, cinetica: 0.28, plasma: 0.48, missil: 0.36 },
    reflectDamageRatio: 0.14,
    price: 1450,
    rarity: 'incomum',
    factionStyle: 'pesquisadores',
    speciesExclusiveId: 'umbrais_fotonicos',
    description: 'Escudo exclusivo Umbral que reflete dano recebido.',
  },
  {
    id: 'espelho_cromalita',
    name: 'Égide Espelhada Cromálita',
    capacity: 76,
    rechargePerSec: 5.4,
    mitigation: { laser: 0.68, cinetica: 0.38, plasma: 0.36, missil: 0.32 },
    reflectDamageRatio: 0.16,
    price: 1620,
    rarity: 'incomum',
    factionStyle: 'silicoide',
    speciesExclusiveId: 'cromalitas',
    description: 'Escudo espelhado exclusivo contra lasers com reflexão.',
  },
  {
    id: 'casulo_vivo_sylvaris',
    name: 'Casulo Simbiótico Sylvaris',
    capacity: 74,
    rechargePerSec: 7.0,
    mitigation: { laser: 0.4, cinetica: 0.42, plasma: 0.48, missil: 0.44 },
    price: 1540,
    rarity: 'incomum',
    factionStyle: 'criogenica',
    speciesExclusiveId: 'sylvaris',
    description: 'Escudo vivo exclusivo com recarga contínua elevada.',
  },
  {
    id: 'couraca_forja_titanio',
    name: 'Escudo de Forja Titânio',
    capacity: 82,
    rechargePerSec: 5.0,
    mitigation: { laser: 0.36, cinetica: 0.64, plasma: 0.38, missil: 0.56 },
    price: 1680,
    rarity: 'incomum',
    factionStyle: 'militar',
    speciesExclusiveId: 'titanios_forja',
    description: 'Escudo pesado exclusivo contra fogo cinético e mísseis.',
  },
  {
    id: 'barreira_glacial_abissal',
    name: 'Campo Criogênico de Glácio',
    capacity: 78,
    rechargePerSec: 6.2,
    mitigation: { laser: 0.48, cinetica: 0.4, plasma: 0.54, missil: 0.52 },
    price: 1520,
    rarity: 'incomum',
    factionStyle: 'criogenica',
    speciesExclusiveId: 'abissais_glacio',
    description: 'Escudo criogênico exclusivo equilibrado para combates prolongados.',
  },
];

export const SHIELDS_BY_ID: Record<string, ShieldDef> = Object.fromEntries(SHIELDS.map((s) => [s.id, s]));

// Hulls (scaled x3 in loop below)
export const BASE_AND_SPECIES_HULLS: HullDef[] = [
  {
    id: 'balsa_estelar_civil',
    name: 'Balsa Estelar Civil',
    maxHull: 55,
    armor: 2,
    weaponSlots: 1,
    defenseSlots: 0,
    extractionSlots: 1,
    utilitySlots: 1,
    cargoCapacity: 40,
    fuelCapacity: 100,
    activeCrewPosts: 1,
    reserveQuarters: 1,
    speed: 14,
    price: 900,
    rarity: 'comum',
    factionStyle: 'mercantil',
    color: '#94a3b8',
    hullShape: 'cargueiro',
    description: 'Nave civil inicial para rotas curtas e coleta.',
  },
  {
    id: 'explorador_silvar',
    name: 'Batedor de Órbita',
    maxHull: 85,
    armor: 6,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 80,
    fuelCapacity: 150,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 17,
    price: 3600,
    rarity: 'incomum',
    factionStyle: 'pesquisadores',
    color: '#38bdf8',
    hullShape: 'interceptador',
    description: 'Nave rápida para reconhecimento, saltos e extração.',
  },
  {
    id: 'cargueiro_mercantil',
    name: 'Cargueiro Interestelar',
    maxHull: 120,
    armor: 10,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 3,
    cargoCapacity: 220,
    fuelCapacity: 210,
    activeCrewPosts: 4,
    reserveQuarters: 8,
    speed: 13,
    price: 7400,
    rarity: 'incomum',
    factionStyle: 'mercantil',
    color: '#fbbf24',
    hullShape: 'cargueiro',
    description: 'Cargueiro espaçoso focado em comércio e transporte.',
  },
  {
    id: 'corveta_patrulha',
    name: 'Corveta de Patrulha',
    maxHull: 155,
    armor: 18,
    weaponSlots: 1,
    defenseSlots: 2,
    extractionSlots: 1,
    utilitySlots: 2,
    cargoCapacity: 120,
    fuelCapacity: 200,
    activeCrewPosts: 5,
    reserveQuarters: 10,
    speed: 18,
    price: 12500,
    rarity: 'raro',
    factionStyle: 'militar',
    color: '#f87171',
    hullShape: 'corveta',
    description: 'Corveta veloz armada para patrulha e escolta.',
  },
  {
    id: 'minerador_pesado',
    name: 'Barcaça Extratora Pesada',
    maxHull: 190,
    armor: 22,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 3,
    cargoCapacity: 320,
    fuelCapacity: 260,
    activeCrewPosts: 6,
    reserveQuarters: 12,
    speed: 12,
    price: 18500,
    rarity: 'raro',
    factionStyle: 'silicoide',
    color: '#f59e0b',
    hullShape: 'cargueiro',
    description: 'Nave extratora pesada com grande porão de carga.',
  },
  {
    id: 'cruzador_guerra',
    name: 'Cruzador de Guerra',
    maxHull: 230,
    armor: 32,
    weaponSlots: 1,
    defenseSlots: 2,
    extractionSlots: 2,
    utilitySlots: 3,
    cargoCapacity: 260,
    fuelCapacity: 300,
    activeCrewPosts: 7,
    reserveQuarters: 16,
    speed: 16,
    price: 31000,
    rarity: 'épico',
    factionStyle: 'militar',
    color: '#ef4444',
    hullShape: 'cruzador',
    description: 'Cruzador blindado construído para guerras e cercos.',
  },
  {
    id: 'arca_colonial',
    name: 'Arca Mercantil Soberana',
    maxHull: 245,
    armor: 26,
    weaponSlots: 1,
    defenseSlots: 2,
    extractionSlots: 2,
    utilitySlots: 4,
    cargoCapacity: 400,
    fuelCapacity: 360,
    activeCrewPosts: 8,
    reserveQuarters: 20,
    speed: 14,
    price: 38000,
    rarity: 'épico',
    factionStyle: 'mercantil',
    color: '#facc15',
    hullShape: 'fragata',
    description: 'Arca comercial pesada para rotas de carga máxima.',
  },
  {
    id: 'fragata_dobra_metalocto',
    name: 'Fragata de Dobra Metalocto',
    maxHull: 280,
    armor: 45,
    weaponSlots: 1,
    defenseSlots: 2,
    extractionSlots: 2,
    utilitySlots: 4,
    cargoCapacity: 400,
    fuelCapacity: 420,
    activeCrewPosts: 8,
    reserveQuarters: 20,
    speed: 20,
    price: 58000,
    rarity: 'lendário',
    factionStyle: 'silicoide',
    color: '#c084fc',
    hullShape: 'fragata',
    description: 'Nave lendária superior em casco, velocidade e carga.',
  },
  // 21 NAVES EXCLUSIVAS DE RAÇA (Padrão Incomum alinhado)
  {
    id: 'nave_solarianos_corveta',
    name: 'Veleiro Mercantil de Solis',
    maxHull: 82,
    armor: 6,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 115,
    fuelCapacity: 150,
    activeCrewPosts: 3,
    reserveQuarters: 5,
    speed: 17,
    price: 4200,
    rarity: 'incomum',
    factionStyle: 'mercantil',
    speciesExclusiveId: 'solarianos',
    description: 'Nave inicial Solariana ágil para rotas comerciais.',
  },
  {
    id: 'nave_valdris_lanca',
    name: 'Lança Expedicionária Valdris',
    maxHull: 105,
    armor: 11,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 1,
    utilitySlots: 2,
    cargoCapacity: 75,
    fuelCapacity: 140,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 19,
    price: 4600,
    rarity: 'incomum',
    factionStyle: 'militar',
    speciesExclusiveId: 'valdris',
    description: 'Nave inicial Valdris rápida e reforçada para combate.',
  },
  {
    id: 'nave_nyxianos_sombra',
    name: 'Cortador Furtivo de Nyx',
    maxHull: 78,
    armor: 7,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 1,
    utilitySlots: 3,
    cargoCapacity: 85,
    fuelCapacity: 165,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 21,
    price: 4500,
    rarity: 'incomum',
    factionStyle: 'pesquisadores',
    speciesExclusiveId: 'nyxianos',
    description: 'Nave inicial Nyxiana veloz com slots utilitários extras.',
  },
  {
    id: 'nave_luminares_eter',
    name: 'Barco Solar de Éter Luminar',
    maxHull: 76,
    armor: 5,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 90,
    fuelCapacity: 190,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 19,
    price: 4400,
    rarity: 'incomum',
    factionStyle: 'gasosa',
    speciesExclusiveId: 'luminares_eter',
    description: 'Nave inicial Luminar econômica com tanque ampliado.',
  },
  {
    id: 'nave_pulsari_anel',
    name: 'Anel Tático Pulsar',
    maxHull: 92,
    armor: 8,
    weaponSlots: 1,
    defenseSlots: 2,
    extractionSlots: 1,
    utilitySlots: 2,
    cargoCapacity: 70,
    fuelCapacity: 155,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 20,
    price: 4800,
    rarity: 'incomum',
    factionStyle: 'radioativa',
    speciesExclusiveId: 'pulsari',
    description: 'Nave inicial Pulsar rápida com dois escudos.',
  },
  {
    id: 'nave_umbrais_espectro',
    name: 'Espectro Silencioso Umbral',
    maxHull: 80,
    armor: 6,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 3,
    cargoCapacity: 88,
    fuelCapacity: 185,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 20,
    price: 4700,
    rarity: 'incomum',
    factionStyle: 'pesquisadores',
    speciesExclusiveId: 'umbrais_fotonicos',
    description: 'Nave inicial Umbral versátil para exploração setorial.',
  },
  {
    id: 'nave_ferronitas_barcaca',
    name: 'Barcaça de Forja Ferronita',
    maxHull: 112,
    armor: 12,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 145,
    fuelCapacity: 150,
    activeCrewPosts: 3,
    reserveQuarters: 5,
    speed: 14,
    price: 4900,
    rarity: 'incomum',
    factionStyle: 'silicoide',
    speciesExclusiveId: 'ferronitas',
    description: 'Barcaça Ferronita resistente focada em carga e mineração.',
  },
  {
    id: 'nave_titanios_ariete',
    name: 'Ariete Blindado de Titânio',
    maxHull: 126,
    armor: 16,
    weaponSlots: 1,
    defenseSlots: 2,
    extractionSlots: 1,
    utilitySlots: 2,
    cargoCapacity: 80,
    fuelCapacity: 140,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 16,
    price: 5200,
    rarity: 'incomum',
    factionStyle: 'militar',
    speciesExclusiveId: 'titanios_forja',
    description: 'Nave de ataque blindada com dois escudos.',
  },
  {
    id: 'nave_cromalitas_sentinela',
    name: 'Sentinela Espelhada Cromálita',
    maxHull: 96,
    armor: 11,
    weaponSlots: 1,
    defenseSlots: 2,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 95,
    fuelCapacity: 155,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 17,
    price: 4850,
    rarity: 'incomum',
    factionStyle: 'silicoide',
    speciesExclusiveId: 'cromalitas',
    description: 'Nave defensiva Cromálita com suporte duplo de escudos.',
  },
  {
    id: 'nave_sylvaris_viva',
    name: 'Fragata Simbiótica Sylvaris',
    maxHull: 98,
    armor: 8,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 3,
    cargoCapacity: 110,
    fuelCapacity: 165,
    activeCrewPosts: 3,
    reserveQuarters: 5,
    speed: 16,
    price: 4600,
    rarity: 'incomum',
    factionStyle: 'criogenica',
    speciesExclusiveId: 'sylvaris',
    description: 'Fragata Sylvaris equilibrada com três módulos utilitários.',
  },
  {
    id: 'nave_vex_esporao',
    name: 'Esporão Predador de Vex',
    maxHull: 102,
    armor: 10,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 90,
    fuelCapacity: 150,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 19,
    price: 4650,
    rarity: 'incomum',
    factionStyle: 'militar',
    speciesExclusiveId: 'espinhoes_vex',
    description: 'Nave ofensiva rápida exclusiva dos guerreiros de Vex.',
  },
  {
    id: 'nave_lotus_santuario',
    name: 'Lótus Contemplativo Orbital',
    maxHull: 90,
    armor: 9,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 3,
    cargoCapacity: 105,
    fuelCapacity: 175,
    activeCrewPosts: 3,
    reserveQuarters: 5,
    speed: 16,
    price: 4550,
    rarity: 'incomum',
    factionStyle: 'criogenica',
    speciesExclusiveId: 'lotus_silenciosos',
    description: 'Nave equilibrada com boa autonomia e slots utilitários.',
  },
  {
    id: 'nave_litoides_escavador',
    name: 'Perfurador Profundo Litóide',
    maxHull: 114,
    armor: 14,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 135,
    fuelCapacity: 145,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 14,
    price: 4800,
    rarity: 'incomum',
    factionStyle: 'silicoide',
    speciesExclusiveId: 'litoides_basalto',
    description: 'Nave extratora blindada exclusiva para cargas minerais.',
  },
  {
    id: 'nave_drakolitos_drakar',
    name: 'Drakar Magmático',
    maxHull: 116,
    armor: 13,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 95,
    fuelCapacity: 150,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 18,
    price: 4950,
    rarity: 'incomum',
    factionStyle: 'radioativa',
    speciesExclusiveId: 'drakolitos',
    description: 'Nave veloz e resistente exclusiva dos Drakólitos.',
  },
  {
    id: 'nave_thul_prisma',
    name: 'Nave Prismática de Thul',
    maxHull: 86,
    armor: 9,
    weaponSlots: 1,
    defenseSlots: 2,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 95,
    fuelCapacity: 170,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 18,
    price: 4750,
    rarity: 'incomum',
    factionStyle: 'pesquisadores',
    speciesExclusiveId: 'quartzos_thul',
    description: 'Nave ágil de Thul com dois escudos.',
  },
  {
    id: 'nave_vespideos_colmeia',
    name: 'Caravela Colmeia Vespídea',
    maxHull: 88,
    armor: 7,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 3,
    cargoCapacity: 140,
    fuelCapacity: 175,
    activeCrewPosts: 4,
    reserveQuarters: 6,
    speed: 16,
    price: 4700,
    rarity: 'incomum',
    factionStyle: 'mercantil',
    speciesExclusiveId: 'vespideos_mel',
    description: 'Cargueiro ágil com quatro postos para tripulação.',
  },
  {
    id: 'nave_krikkari_cacador',
    name: 'Caçador Veloz Krikkari',
    maxHull: 88,
    armor: 8,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 1,
    utilitySlots: 2,
    cargoCapacity: 75,
    fuelCapacity: 155,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 22,
    price: 4600,
    rarity: 'incomum',
    factionStyle: 'militar',
    speciesExclusiveId: 'krikkari',
    description: 'Interceptador rápido para fuga e ataques velozes.',
  },
  {
    id: 'nave_mantis_predadora',
    name: 'Predadora Sombria Mantis',
    maxHull: 90,
    armor: 9,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 1,
    utilitySlots: 3,
    cargoCapacity: 82,
    fuelCapacity: 170,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 21,
    price: 4750,
    rarity: 'incomum',
    factionStyle: 'gasosa',
    speciesExclusiveId: 'mantis_sombra',
    description: 'Caçadora rápida com três espaços para utilitários.',
  },
  {
    id: 'nave_vaelor_hidro',
    name: 'Hidro-Corveta Vaeloriana',
    maxHull: 94,
    armor: 8,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 120,
    fuelCapacity: 175,
    activeCrewPosts: 3,
    reserveQuarters: 5,
    speed: 17,
    price: 4550,
    rarity: 'incomum',
    factionStyle: 'criogenica',
    speciesExclusiveId: 'vaelorianos',
    description: 'Corveta Vaeloriana equilibrada com bom espaço comercial.',
  },
  {
    id: 'nave_mael_nautilus',
    name: 'Nautilus Abissal de Mael',
    maxHull: 110,
    armor: 13,
    weaponSlots: 1,
    defenseSlots: 2,
    extractionSlots: 2,
    utilitySlots: 2,
    cargoCapacity: 92,
    fuelCapacity: 165,
    activeCrewPosts: 3,
    reserveQuarters: 4,
    speed: 17,
    price: 4950,
    rarity: 'incomum',
    factionStyle: 'militar',
    speciesExclusiveId: 'nautilideos_mael',
    description: 'Nave blindada de Mael com dois escudos.',
  },
  {
    id: 'nave_glacio_quebragelo',
    name: 'Quebra-Gelo de Glácio',
    maxHull: 102,
    armor: 12,
    weaponSlots: 1,
    defenseSlots: 1,
    extractionSlots: 2,
    utilitySlots: 3,
    cargoCapacity: 108,
    fuelCapacity: 180,
    activeCrewPosts: 3,
    reserveQuarters: 5,
    speed: 16,
    price: 4700,
    rarity: 'incomum',
    factionStyle: 'criogenica',
    speciesExclusiveId: 'abissais_glacio',
    description: 'Nave resistente de Glácio com módulos utilitários extras.',
  },
];

// 42 Faction Flagships tiered cleanly between Raro and Épico
const FACTION_HULLS: HullDef[] = FACTIONS.map((fac, idx) => {
  const shortTag = fac.name
    .replace(/^(Pacto|Conselho|Liga|Ordem|Congregação|Gremio|Grêmio|Frota|Comuna|Sindicato|Diretório|União|Vanguarda|Círculo|Hegemonia|Cânone|Aliança|Casa|Clã|Império|Cruzada|Sentinela|Rede|Expedição)\s+(de|da|do|dos|das)?\s*/i, '')
    .split(' ')
    .slice(0, 2)
    .join(' ');
  const isMilitary = fac.axis === 'Militar';
  const isMerchant = fac.axis === 'Mercantil';
  const isTrad = fac.axis === 'Tradicionalistas';
  const isEpic = idx % 3 === 0;
  const rarity: HullDef['rarity'] = isEpic ? 'épico' : 'raro';

  const hullShape: HullDef['hullShape'] = isMilitary
    ? idx % 2 === 0
      ? 'cruzador'
      : 'corveta'
    : isMerchant
      ? 'cargueiro'
      : isTrad
        ? 'fragata'
        : 'interceptador';
  const className = isMilitary
    ? idx % 2 === 0
      ? 'Corveta de Batalha'
      : 'Cruzador Tático'
    : isMerchant
      ? 'Nave Mercante'
      : isTrad
        ? 'Guardião Estelar'
        : 'Explorador de Fenda';

  const maxHull = isEpic
    ? isMilitary
      ? 225 + (idx % 4) * 8
      : isTrad
        ? 215 + (idx % 4) * 8
        : 205 + (idx % 4) * 8
    : isMilitary
      ? 165 + (idx % 4) * 8
      : isTrad
        ? 155 + (idx % 4) * 7
        : 145 + (idx % 4) * 7;

  const armor = isEpic
    ? isMilitary
      ? 30 + (idx % 4) * 2
      : isTrad
        ? 26 + (idx % 3) * 2
        : 24 + (idx % 3) * 2
    : isMilitary
      ? 20 + (idx % 4) * 2
      : isTrad
        ? 17 + (idx % 3) * 2
        : 15 + (idx % 3) * 2;

  const speed = isMilitary
    ? 17 + (idx % 3)
    : isMerchant
      ? 14 + (idx % 3)
      : isTrad
        ? 15 + (idx % 3)
        : 19 + (idx % 3);

  const cargoCapacity = isEpic
    ? isMerchant
      ? 340 + (idx % 4) * 15
      : isTrad
        ? 230 + (idx % 3) * 20
        : 210 + (idx % 4) * 15
    : isMerchant
      ? 250 + (idx % 4) * 20
      : isTrad
        ? 165 + (idx % 3) * 15
        : 130 + (idx % 4) * 15;

  const fuelCapacity = isEpic ? (isMerchant ? 340 : 290) : isMerchant ? 250 : 210;
  const activeCrewPosts = isEpic ? (isMilitary || isMerchant ? 7 : 6) : isMilitary || isMerchant ? 5 : 4;
  const reserveQuarters = activeCrewPosts * 2 + 2;
  const price = isEpic ? 29000 + (idx % 5) * 1800 : 12500 + (idx % 5) * 1450;

  const loreByAxis = isMilitary
    ? 'Belonave exclusiva da facção para combate direto.'
    : isMerchant
      ? 'Cargueiro exclusivo da facção para longas rotas.'
      : isTrad
        ? 'Fragata exclusiva da facção para defesa setorial.'
        : 'Batedor exclusivo da facção para setores remotos.';

  return {
    id: `nave_fac_${fac.id}`,
    name: `${className} ${shortTag}`,
    maxHull,
    armor,
    weaponSlots: 1,
    defenseSlots: 2,
    extractionSlots: 2,
    utilitySlots: isMerchant || !isMilitary ? 3 : 2,
    cargoCapacity,
    fuelCapacity,
    activeCrewPosts,
    reserveQuarters,
    speed,
    price,
    rarity,
    factionStyle: fac.techStyle,
    factionExclusiveId: fac.id,
    color: fac.color,
    hullShape,
    description: loreByAxis,
  };
});

export const HULLS: HullDef[] = [
  ...BASE_AND_SPECIES_HULLS.map((h) => {
    if (h.color && h.hullShape) return h;
    const spColor = h.speciesExclusiveId ? SPECIES_BY_ID[h.speciesExclusiveId]?.color : undefined;
    const shape: HullDef['hullShape'] =
      h.cargoCapacity >= 135
        ? 'cargueiro'
        : h.armor >= 14
          ? 'corveta'
          : h.defenseSlots >= 2
            ? 'fragata'
            : 'interceptador';
    return {
      ...h,
      color: h.color ?? spColor ?? '#38bdf8',
      hullShape: h.hullShape ?? shape,
    };
  }),
  ...FACTION_HULLS,
];

for (const hull of HULLS) {
  hull.maxHull = Math.round(hull.maxHull * 3);
  const r = hull.rarity;
  const slotLimit = r === 'lendário' || r === 'épico' || r === 'raro' ? 6 : r === 'incomum' ? 2 : 1;
  hull.extractionSlots = Math.min(6, Math.max(1, slotLimit));
}

export const HULLS_BY_ID: Record<string, HullDef> = Object.fromEntries(HULLS.map((h) => [h.id, h]));

export const JUMP_DRIVES: JumpDriveDef[] = [
  { id: 'motor_curto_mk1', name: 'Motor de Salto Civil Mk.I', jumpRangeLy: 16, fuelEfficiency: 1.0, price: 300, rarity: 'comum', factionStyle: 'mercantil', description: 'Motor inicial para saltos entre estrelas vizinhas.' },
  { id: 'motor_setorial_mk2', name: 'Propulsor de Salto Setorial Mk.II', jumpRangeLy: 24, fuelEfficiency: 0.9, price: 1400, rarity: 'incomum', factionStyle: 'gasosa', description: 'Amplia alcance de salto e economiza combustível.' },
  { id: 'motor_hiper_mk3', name: 'Núcleo Hiperespacial Mk.III', jumpRangeLy: 34, fuelEfficiency: 0.8, price: 3900, rarity: 'raro', factionStyle: 'criogenica', description: 'Motor avançado para cruzar setores com economia.' },
  { id: 'motor_fenda_mk4', name: 'Propulsor de Fenda Estelar Mk.IV', jumpRangeLy: 48, fuelEfficiency: 0.7, price: 9500, rarity: 'épico', factionStyle: 'radioativa', description: 'Salto profundo e econômico para áreas distantes.' },
  { id: 'motor_dobra_soberano', name: 'Motor de Dobra Soberano Mk.V', jumpRangeLy: 72, fuelEfficiency: 0.55, price: 22000, rarity: 'lendário', factionStyle: 'pesquisadores', description: 'Motor máximo para travessias longas e econômicas.' },
];

export const JUMP_DRIVES_BY_ID: Record<string, JumpDriveDef> = Object.fromEntries(
  JUMP_DRIVES.map((j) => [j.id, j])
);

export const EXTRACTORS: ExtractorDef[] = [
  { id: 'broca_orbital_mk1', name: 'Broca Mineral Orbital Mk.I', extractionClass: 'broca_mineral', extractorScope: 'nave', ratePerSec: 1.0, techTier: 1, price: 360, rarity: 'comum', factionStyle: 'mercantil', description: 'Habilita na nave a extração mineral básica.' },
  { id: 'broca_mineral_basica', name: 'Broca Mineral Portátil', extractionClass: 'broca_mineral', extractorScope: 'manual', ratePerSec: 0.5, techTier: 1, price: 240, rarity: 'comum', factionStyle: 'silicoide', description: 'Ferramenta da tripulação que acelera brocas instaladas.' },
  { id: 'broca_pesada_silicoide', name: 'Perfuratriz Bio-Mineral Pesada', extractionClass: 'broca_mineral', extractorScope: 'nave', ratePerSec: 2.4, techTier: 3, price: 1850, rarity: 'raro', factionStyle: 'silicoide', description: 'Broca de nave pesada para mineração rápida.' },
  { id: 'coletor_atmosferico_mk1', name: 'Coletor Atmosférico de Turbina', extractionClass: 'coletor_atmosferico', extractorScope: 'nave', ratePerSec: 1.1, techTier: 2, price: 680, rarity: 'incomum', factionStyle: 'gasosa', description: 'Habilita na nave a coleta de gases.' },
  { id: 'coletor_atmosferico_mk2', name: 'Aspirador Gasoso de Alta Pressão', extractionClass: 'coletor_atmosferico', extractorScope: 'nave', ratePerSec: 2.0, techTier: 3, price: 1600, rarity: 'raro', factionStyle: 'gasosa', description: 'Coletor de nave avançado para gases raros.' },
  { id: 'bomba_liquida_mk1', name: 'Bomba Líquida Orbital', extractionClass: 'bomba_liquida', extractorScope: 'nave', ratePerSec: 1.1, techTier: 2, price: 640, rarity: 'incomum', factionStyle: 'criogenica', description: 'Habilita na nave a sucção de líquidos.' },
  { id: 'bomba_criogenica_mk2', name: 'Sifão Criogênico Subglacial', extractionClass: 'bomba_liquida', extractorScope: 'nave', ratePerSec: 2.0, techTier: 3, price: 1550, rarity: 'raro', factionStyle: 'criogenica', description: 'Bomba de nave rápida para reservas líquidas.' },
  { id: 'coletor_biologico_nave_mk1', name: 'Módulo Coletor Biológico de Nave', extractionClass: 'coletor_biologico', extractorScope: 'nave', ratePerSec: 1.1, techTier: 2, price: 780, rarity: 'incomum', factionStyle: 'pesquisadores', description: 'Habilita na nave a coleta de biomas.' },
  { id: 'coletor_biologico_mk1', name: 'Coletor Biológico de Esporos', extractionClass: 'coletor_biologico', extractorScope: 'manual', ratePerSec: 1.0, techTier: 2, price: 720, rarity: 'incomum', factionStyle: 'pesquisadores', description: 'Ferramenta da tripulação que acelera coleta biológica.' },
  { id: 'coletor_biologico_mk2', name: 'Extrator Simbiótico Avançado', extractionClass: 'coletor_biologico', extractorScope: 'manual', ratePerSec: 2.2, techTier: 3, price: 1700, rarity: 'raro', factionStyle: 'pesquisadores', description: 'Ferramenta de equipe para acelerar extração biológica.' },
  { id: 'extrator_energia_mk1', name: 'Extrator de Energia & Antimatéria', extractionClass: 'extrator_energia', extractorScope: 'nave', ratePerSec: 3.33, techTier: 4, price: 4200, rarity: 'épico', factionStyle: 'radioativa', description: 'Habilita extração rápida de fontes energéticas raras.' },
  { id: 'escavador_arqueologico_nave_mk1', name: 'Sonda Escavadora Arqueológica', extractionClass: 'escavador_arqueologico', extractorScope: 'nave', ratePerSec: 1.8, techTier: 3, price: 2400, rarity: 'raro', factionStyle: 'pesquisadores', description: 'Habilita na nave a escavação de relíquias.' },
  { id: 'escavador_arqueologico_mk1', name: 'Escavador Arqueológico de Precisão', extractionClass: 'escavador_arqueologico', extractorScope: 'manual', ratePerSec: 2.4, techTier: 3, price: 2900, rarity: 'raro', factionStyle: 'pesquisadores', description: 'Ferramenta de equipe que acelera escavação arqueológica.' },
];

export const EXTRACTORS_BY_ID: Record<string, ExtractorDef> = Object.fromEntries(
  EXTRACTORS.map((e) => [e.id, e])
);

export const UTILITY_MODULES: UtilityModuleDef[] = [
  { id: 'rebocador_carga_mk1', name: 'Rebocador de Carga Auxiliar', kind: 'carga', bonusValue: 35, price: 450, rarity: 'comum', factionStyle: 'mercantil', description: 'Expande o espaço disponível para recursos coletados.' },
  { id: 'rebocador_mercantil_mk2', name: 'Contêiner Gravitacional Mercantil', kind: 'carga', bonusValue: 90, price: 2400, rarity: 'raro', factionStyle: 'mercantil', description: 'Grande expansão modular para o compartimento comercial.' },
  { id: 'scanner_longo_alcance', name: 'Scanner de Longo Alcance', kind: 'scanner', bonusValue: 1, price: 850, rarity: 'incomum', factionStyle: 'pesquisadores', description: 'Detecta depósitos ocultos e mapeia sistemas vizinhos.' },
  { id: 'camuflagem_tatica', name: 'Módulo de Camuflagem Tática', kind: 'camuflagem', bonusValue: 0.45, price: 2900, rarity: 'raro', factionStyle: 'pesquisadores', description: 'Oculta a nave e evita emboscadas hostis.' },
  { id: 'tanque_auxiliar', name: 'Tanque Criogênico Auxiliar', kind: 'tanque', bonusValue: 100, price: 980, rarity: 'incomum', factionStyle: 'criogenica', description: 'Aumenta a autonomia máxima de combustível.' },
  { id: 'estabilizador_dobra', name: 'Estabilizador de Dobra Econômico', kind: 'dobra', bonusValue: 0.25, price: 3600, rarity: 'épico', factionStyle: 'gasosa', description: 'Reduz o gasto de combustível em saltos.' },
];

export const UTILITY_BY_ID: Record<string, UtilityModuleDef> = Object.fromEntries(
  UTILITY_MODULES.map((u) => [u.id, u])
);

export const SUIT_GEAR: SuitGearDef[] = [
  { id: 'lanterna_tatica', name: 'Lanterna Espectral de Caverna', category: 'ferramenta', hazardType: 'sombrio', techTier: 1, hazardReductionPct: 20, explorationBonus: 6, combatPower: 3, price: 180, rarity: 'comum', factionStyle: 'mercantil', description: 'Ferramenta básica que protege contra terror sombrio.' },
  { id: 'mochila_jato', name: 'Mochila a Jato Orbital', category: 'ferramenta', hazardType: 'fauna', techTier: 2, hazardReductionPct: 35, explorationBonus: 12, combatPower: 8, price: 620, rarity: 'incomum', factionStyle: 'gasosa', description: 'Auxilia saltos em solo contra fauna agressiva.' },
  { id: 'cortador_plasma', name: 'Cortador de Plasma Portátil', category: 'ferramenta', hazardType: 'fauna', techTier: 2, hazardReductionPct: 35, explorationBonus: 10, combatPower: 18, price: 840, rarity: 'incomum', factionStyle: 'silicoide', description: 'Ferramenta ofensiva forte para defesa em expedições.' },
  { id: 'escaner_fauna', name: 'Escâner de Fauna & Amostras', category: 'ferramenta', hazardType: 'fauna', techTier: 2, hazardReductionPct: 35, explorationBonus: 18, combatPower: 5, price: 950, rarity: 'incomum', factionStyle: 'pesquisadores', description: 'Aumenta sucesso em explorações e detecta predadores.' },

  // Proteção: Calor Extremo
  { id: 'prot_calor_nv1', name: 'Traje Térmico Básico', category: 'protecao', hazardType: 'calor', techTier: 1, hazardReductionPct: 25, explorationBonus: 6, combatPower: 4, price: 240, rarity: 'comum', factionStyle: 'mercantil', description: 'Traje inicial que reduz dano por calor.' },
  { id: 'prot_calor', name: 'Revestimento Térmico Silicoide', category: 'protecao', hazardType: 'calor', techTier: 2, hazardReductionPct: 45, explorationBonus: 12, combatPower: 9, price: 780, rarity: 'incomum', factionStyle: 'silicoide', description: 'Proteção média para expedições em mundos quentes.' },
  { id: 'prot_calor_nv3', name: 'Armadura Refractária Blindada', category: 'protecao', hazardType: 'calor', techTier: 3, hazardReductionPct: 65, explorationBonus: 16, combatPower: 14, price: 1450, rarity: 'raro', factionStyle: 'militar', description: 'Armadura reforçada contra calor extremo e combate.' },
  { id: 'prot_calor_nv4', name: 'Malha Plasmática Dissipadora', category: 'protecao', hazardType: 'calor', techTier: 4, hazardReductionPct: 82, explorationBonus: 20, combatPower: 18, price: 3100, rarity: 'épico', factionStyle: 'radioativa', description: 'Alta proteção contra calor intenso na superfície.' },
  { id: 'prot_calor_nv5', name: 'Exo-Manto Solar Absoluto', category: 'protecao', hazardType: 'calor', techTier: 5, hazardReductionPct: 100, explorationBonus: 26, combatPower: 24, price: 6600, rarity: 'lendário', factionStyle: 'silicoide', description: 'Traje lendário com imunidade total ao calor.' },

  // Proteção: Frio Extremo
  { id: 'prot_frio_nv1', name: 'Traje Isolante Básico', category: 'protecao', hazardType: 'frio', techTier: 1, hazardReductionPct: 25, explorationBonus: 6, combatPower: 4, price: 240, rarity: 'comum', factionStyle: 'mercantil', description: 'Traje inicial que reduz dano por frio.' },
  { id: 'prot_frio', name: 'Resfriador / Isolamento Criogênico', category: 'protecao', hazardType: 'frio', techTier: 2, hazardReductionPct: 45, explorationBonus: 12, combatPower: 9, price: 780, rarity: 'incomum', factionStyle: 'criogenica', description: 'Isolamento médio para operar em mundos gelados.' },
  { id: 'prot_frio_nv3', name: 'Traje Termorregulador Quântico', category: 'protecao', hazardType: 'frio', techTier: 3, hazardReductionPct: 65, explorationBonus: 16, combatPower: 13, price: 1450, rarity: 'raro', factionStyle: 'pesquisadores', description: 'Traje avançado contra frio intenso e exploração.' },
  { id: 'prot_frio_nv4', name: 'Câmara Portátil Zero-Absoluto', category: 'protecao', hazardType: 'frio', techTier: 4, hazardReductionPct: 82, explorationBonus: 20, combatPower: 17, price: 3100, rarity: 'épico', factionStyle: 'criogenica', description: 'Alta proteção para expedições em frio severo.' },
  { id: 'prot_frio_nv5', name: 'Armadura Térmica Estelar Perpétua', category: 'protecao', hazardType: 'frio', techTier: 5, hazardReductionPct: 100, explorationBonus: 26, combatPower: 22, price: 6600, rarity: 'lendário', factionStyle: 'criogenica', description: 'Traje lendário com imunidade total ao frio.' },

  // Proteção: Radiação Intensa
  { id: 'prot_radiacao_nv1', name: 'Avental de Chumbo Tático', category: 'protecao', hazardType: 'radiacao', techTier: 1, hazardReductionPct: 25, explorationBonus: 5, combatPower: 5, price: 250, rarity: 'comum', factionStyle: 'militar', description: 'Proteção inicial básica contra zonas radioativas.' },
  { id: 'prot_radiacao_nv2', name: 'Traje Dosimétrico Avançado', category: 'protecao', hazardType: 'radiacao', techTier: 2, hazardReductionPct: 45, explorationBonus: 12, combatPower: 8, price: 820, rarity: 'incomum', factionStyle: 'pesquisadores', description: 'Traje médio para reduzir exposição à radiação.' },
  { id: 'prot_radiacao', name: 'Blindagem Anti-Radiação', category: 'protecao', hazardType: 'radiacao', techTier: 3, hazardReductionPct: 65, explorationBonus: 16, combatPower: 14, price: 1480, rarity: 'raro', factionStyle: 'radioativa', description: 'Blindagem avançada contra radiação e danos em solo.' },
  { id: 'prot_radiacao_nv4', name: 'Escudo Isótopo Ionizante', category: 'protecao', hazardType: 'radiacao', techTier: 4, hazardReductionPct: 82, explorationBonus: 21, combatPower: 18, price: 3200, rarity: 'épico', factionStyle: 'radioativa', description: 'Defesa épica contra radiação solar e nuclear.' },
  { id: 'prot_radiacao_nv5', name: 'Traje de Contenção Gama Absoluto', category: 'protecao', hazardType: 'radiacao', techTier: 5, hazardReductionPct: 100, explorationBonus: 26, combatPower: 24, price: 6800, rarity: 'lendário', factionStyle: 'pesquisadores', description: 'Traje lendário com imunidade total à radiação.' },

  // Proteção: Toxicidade Atmosférica
  { id: 'prot_toxicidade_nv1', name: 'Máscara de Filtro Simples', category: 'protecao', hazardType: 'toxicidade', techTier: 1, hazardReductionPct: 25, explorationBonus: 6, combatPower: 3, price: 220, rarity: 'comum', factionStyle: 'mercantil', description: 'Filtro básico para reduzir dano por toxicidade.' },
  { id: 'prot_toxicidade', name: 'Respirador & Filtro Antitóxico', category: 'protecao', hazardType: 'toxicidade', techTier: 2, hazardReductionPct: 45, explorationBonus: 12, combatPower: 8, price: 740, rarity: 'incomum', factionStyle: 'gasosa', description: 'Respirador médio contra atmosferas tóxicas e esporos.' },
  { id: 'prot_toxicidade_nv3', name: 'Traje Bio-Selado de Purga', category: 'protecao', hazardType: 'toxicidade', techTier: 3, hazardReductionPct: 65, explorationBonus: 16, combatPower: 12, price: 1420, rarity: 'raro', factionStyle: 'pesquisadores', description: 'Traje selado contra gases ácidos e venenos.' },
  { id: 'prot_toxicidade_nv4', name: 'Exo-Sistema de Síntese Pura', category: 'protecao', hazardType: 'toxicidade', techTier: 4, hazardReductionPct: 82, explorationBonus: 20, combatPower: 16, price: 3050, rarity: 'épico', factionStyle: 'gasosa', description: 'Traje épico de ar puro em atmosferas letais.' },
  { id: 'prot_toxicidade_nv5', name: 'Armadura Hermética Imune', category: 'protecao', hazardType: 'toxicidade', techTier: 5, hazardReductionPct: 100, explorationBonus: 26, combatPower: 22, price: 6500, rarity: 'lendário', factionStyle: 'gasosa', description: 'Traje lendário com imunidade total à toxicidade.' },

  // Proteção: Alta Pressão
  { id: 'prot_pressao_nv1', name: 'Traje Hidrostático Reforçado', category: 'protecao', hazardType: 'pressao', techTier: 1, hazardReductionPct: 25, explorationBonus: 5, combatPower: 6, price: 250, rarity: 'comum', factionStyle: 'militar', description: 'Traje inicial que atenua danos por pressão.' },
  { id: 'prot_pressao_nv2', name: 'Armação Pressurizada de Campo', category: 'protecao', hazardType: 'pressao', techTier: 2, hazardReductionPct: 45, explorationBonus: 11, combatPower: 10, price: 820, rarity: 'incomum', factionStyle: 'mercantil', description: 'Suporte médio para exploração sob alta gravidade.' },
  { id: 'prot_pressao', name: 'Exoesqueleto de Alta Pressão', category: 'protecao', hazardType: 'pressao', techTier: 3, hazardReductionPct: 65, explorationBonus: 16, combatPower: 16, price: 1520, rarity: 'raro', factionStyle: 'silicoide', description: 'Armação avançada para mundos densos e profundos.' },
  { id: 'prot_pressao_nv4', name: 'Blindagem Abissal Titânica', category: 'protecao', hazardType: 'pressao', techTier: 4, hazardReductionPct: 82, explorationBonus: 20, combatPower: 22, price: 3250, rarity: 'épico', factionStyle: 'militar', description: 'Exoesqueleto pesado contra pressão extrema e combate.' },
  { id: 'prot_pressao_nv5', name: 'Exoesqueleto Gravitacional Supremo', category: 'protecao', hazardType: 'pressao', techTier: 5, hazardReductionPct: 100, explorationBonus: 26, combatPower: 28, price: 6900, rarity: 'lendário', factionStyle: 'silicoide', description: 'Exoesqueleto lendário imune à pressão extrema.' },

  // Proteção: Fauna Predadora
  { id: 'prot_fauna_nv1', name: 'Traje Repelente de Fauna', category: 'protecao', hazardType: 'fauna', techTier: 1, hazardReductionPct: 25, explorationBonus: 7, combatPower: 6, price: 240, rarity: 'comum', factionStyle: 'mercantil', description: 'Proteção inicial leve contra ataques de fauna.' },
  { id: 'prot_fauna_nv2', name: 'Armadura Bio-Repelente de Campo', category: 'protecao', hazardType: 'fauna', techTier: 2, hazardReductionPct: 45, explorationBonus: 12, combatPower: 11, price: 800, rarity: 'incomum', factionStyle: 'pesquisadores', description: 'Armadura média para conter predadores na superfície.' },
  { id: 'prot_fauna_nv3', name: 'Traje Blindado Anti-Predador', category: 'protecao', hazardType: 'fauna', techTier: 3, hazardReductionPct: 65, explorationBonus: 15, combatPower: 18, price: 1480, rarity: 'raro', factionStyle: 'militar', description: 'Traje tático reforçado contra feras perigosas.' },
  { id: 'prot_fauna_nv4', name: 'Exoesqueleto Predatório Reforçado', category: 'protecao', hazardType: 'fauna', techTier: 4, hazardReductionPct: 82, explorationBonus: 20, combatPower: 24, price: 3150, rarity: 'épico', factionStyle: 'silicoide', description: 'Alta proteção e combate contra fauna letal.' },
  { id: 'prot_fauna_nv5', name: 'Armadura Apex Invulnerável', category: 'protecao', hazardType: 'fauna', techTier: 5, hazardReductionPct: 100, explorationBonus: 26, combatPower: 30, price: 6700, rarity: 'lendário', factionStyle: 'militar', description: 'Armadura lendária com imunidade total à fauna.' },

  // Proteção: Terror Sombrio
  { id: 'prot_sombrio_nv1', name: 'Visor Espectral Básico', category: 'protecao', hazardType: 'sombrio', techTier: 1, hazardReductionPct: 25, explorationBonus: 7, combatPower: 4, price: 250, rarity: 'comum', factionStyle: 'mercantil', description: 'Visor inicial que reduz riscos em trevas.' },
  { id: 'prot_sombrio_nv2', name: 'Traje Estabilizador Neural', category: 'protecao', hazardType: 'sombrio', techTier: 2, hazardReductionPct: 45, explorationBonus: 13, combatPower: 8, price: 830, rarity: 'incomum', factionStyle: 'pesquisadores', description: 'Estabilizador médio contra terror em mundos sombrios.' },
  { id: 'prot_sombrio_nv3', name: 'Manto de Ressonância Astral', category: 'protecao', hazardType: 'sombrio', techTier: 3, hazardReductionPct: 65, explorationBonus: 17, combatPower: 14, price: 1520, rarity: 'raro', factionStyle: 'radioativa', description: 'Manto avançado contra anomalias e terror sombrio.' },
  { id: 'prot_sombrio_nv4', name: 'Armadura de Véu Dimensional', category: 'protecao', hazardType: 'sombrio', techTier: 4, hazardReductionPct: 82, explorationBonus: 22, combatPower: 18, price: 3250, rarity: 'épico', factionStyle: 'gasosa', description: 'Blindagem épica para zonas sombrias de risco.' },
  { id: 'prot_sombrio_nv5', name: 'Égide Psíquica Absoluta', category: 'protecao', hazardType: 'sombrio', techTier: 5, hazardReductionPct: 100, explorationBonus: 28, combatPower: 24, price: 6850, rarity: 'lendário', factionStyle: 'pesquisadores', description: 'Égide lendária imune ao terror sombrio.' },

  // Proteção: Guarnição Local
  { id: 'prot_guarnicao_local_nv1', name: 'Traje Camuflado Civil', category: 'protecao', hazardType: 'guarnicao_local', techTier: 1, hazardReductionPct: 25, explorationBonus: 6, combatPower: 5, price: 240, rarity: 'comum', factionStyle: 'mercantil', description: 'Disfarce básico para explorar áreas sem licença.' },
  { id: 'prot_guarnicao_local_nv2', name: 'Gerador de Credenciais & Disfarce', category: 'protecao', hazardType: 'guarnicao_local', techTier: 2, hazardReductionPct: 45, explorationBonus: 12, combatPower: 7, price: 820, rarity: 'incomum', factionStyle: 'gasosa', description: 'Disfarce médio contra patrulhas de guarnição local.' },
  { id: 'prot_guarnicao_local_nv3', name: 'Traje Furtivo de Infiltração', category: 'protecao', hazardType: 'guarnicao_local', techTier: 3, hazardReductionPct: 65, explorationBonus: 18, combatPower: 13, price: 1500, rarity: 'raro', factionStyle: 'pesquisadores', description: 'Traje furtivo avançado para iludir guarnições locais.' },
  { id: 'prot_guarnicao_local_nv4', name: 'Módulo Camaleão Diplomático', category: 'protecao', hazardType: 'guarnicao_local', techTier: 4, hazardReductionPct: 82, explorationBonus: 22, combatPower: 16, price: 3200, rarity: 'épico', factionStyle: 'mercantil', description: 'Camuflagem épica para missões em territórios restritos.' },
  { id: 'prot_guarnicao_local_nv5', name: 'Manto Fantasma Indetectável', category: 'protecao', hazardType: 'guarnicao_local', techTier: 5, hazardReductionPct: 100, explorationBonus: 28, combatPower: 22, price: 6750, rarity: 'lendário', factionStyle: 'pesquisadores', description: 'Traje lendário totalmente invisível às guarnições locais.' },

  // Proteção: Guarnição Militar
  { id: 'prot_guarnicao_militar_nv1', name: 'Colete Tático de Assalto', category: 'protecao', hazardType: 'guarnicao_militar', techTier: 1, hazardReductionPct: 25, explorationBonus: 4, combatPower: 10, price: 260, rarity: 'comum', factionStyle: 'militar', description: 'Colete inicial contra guarnições em planetas rivais.' },
  { id: 'prot_guarnicao_militar_nv2', name: 'Armadura Balística de Infantaria', category: 'protecao', hazardType: 'guarnicao_militar', techTier: 2, hazardReductionPct: 45, explorationBonus: 8, combatPower: 16, price: 860, rarity: 'incomum', factionStyle: 'militar', description: 'Armadura média para invasões contra tropas inimigas.' },
  { id: 'prot_guarnicao_militar_nv3', name: 'Exoesqueleto Tático Blindado', category: 'protecao', hazardType: 'guarnicao_militar', techTier: 3, hazardReductionPct: 65, explorationBonus: 12, combatPower: 24, price: 1580, rarity: 'raro', factionStyle: 'silicoide', description: 'Blindagem avançada de ataque contra tropas rivais.' },
  { id: 'prot_guarnicao_militar_nv4', name: 'Armadura de Cerco com Defletor', category: 'protecao', hazardType: 'guarnicao_militar', techTier: 4, hazardReductionPct: 82, explorationBonus: 16, combatPower: 32, price: 3350, rarity: 'épico', factionStyle: 'radioativa', description: 'Armadura pesada para enfrentar exércitos planetários.' },
  { id: 'prot_guarnicao_militar_nv5', name: 'Titã de Guerra Pessoal Absoluto', category: 'protecao', hazardType: 'guarnicao_militar', techTier: 5, hazardReductionPct: 100, explorationBonus: 22, combatPower: 40, price: 7000, rarity: 'lendário', factionStyle: 'militar', description: 'Armadura lendária imune a guarnições militares rivais.' },

  // Tanques, Veículos e Drones
  { id: 'tanque_suporte_vital', name: 'Tanque Pressurizado de Oxigênio', category: 'tanque', hazardType: 'toxicidade', techTier: 2, hazardReductionPct: 40, explorationBonus: 15, combatPower: 6, price: 690, rarity: 'incomum', factionStyle: 'criogenica', description: 'Reserva de ar para resistir a toxicidade.' },
  { id: 'veiculo_batedor', name: 'Buggy Batedor Todo-Terreno', category: 'veiculo', hazardType: 'fauna', techTier: 2, hazardReductionPct: 40, explorationBonus: 20, combatPower: 16, price: 1650, rarity: 'incomum', factionStyle: 'mercantil', description: 'Veículo leve para acelerar exploração e fuga.' },
  { id: 'drone_superficie', name: 'Drone Autônomo de Reconhecimento', category: 'drone', hazardType: 'guarnicao_local', techTier: 3, hazardReductionPct: 65, explorationBonus: 22, combatPower: 22, price: 2400, rarity: 'raro', factionStyle: 'pesquisadores', description: 'Drone tático para batedoria e evasão local.' },
  { id: 'rover_exploracao', name: 'Veículo Rover Blindado', category: 'veiculo', hazardType: 'guarnicao_militar', techTier: 4, hazardReductionPct: 75, explorationBonus: 30, combatPower: 34, price: 4800, rarity: 'épico', factionStyle: 'militar', description: 'Veículo blindado para exploração em solo hostil.' },
  { id: 'tanque_exploracao', name: 'Tanque Blindado de Expedição', category: 'tanque', hazardType: 'guarnicao_militar', techTier: 4, hazardReductionPct: 80, explorationBonus: 26, combatPower: 42, price: 5200, rarity: 'épico', factionStyle: 'militar', description: 'Tanque pesado para assaltos contra tropas rivais.' },
];

export const SUIT_GEAR_BY_ID: Record<string, SuitGearDef> = Object.fromEntries(
  SUIT_GEAR.map((g) => [g.id, g])
);

function stretchPrices<T extends { price: number }>(items: T[], floor: number, ceiling: number) {
  if (items.length === 0) return;
  let lo = Infinity;
  let hi = -Infinity;
  for (const item of items) {
    if (item.price < lo) lo = item.price;
    if (item.price > hi) hi = item.price;
  }
  const span = hi - lo || 1;
  for (const item of items) {
    const t = (item.price - lo) / span;
    item.price = Math.round(floor + t * (ceiling - floor));
  }
}

stretchPrices(WEAPONS, 500, 30000);
stretchPrices(SHIELDS, 500, 30000);
stretchPrices(HULLS, 4500, 100000);
stretchPrices(JUMP_DRIVES, 150, 50000);
stretchPrices(EXTRACTORS, 100, 5000);
stretchPrices(UTILITY_MODULES, 200, 4000);
stretchPrices(SUIT_GEAR, 120, 7500);

export const CONSUMABLES: ConsumableDef[] = [
  { id: 'combustivel_salto', name: 'Célula de Combustível de Salto', kind: 'combustivel', amount: 45, price: 45, rarity: 'comum', factionStyle: 'gasosa', description: 'Célula portátil para reabastecer tanques em viagem.' },
  { id: 'kit_reparo', name: 'Kit de Reparo de Casco', kind: 'reparo', amount: 35, price: 65, rarity: 'comum', factionStyle: 'silicoide', description: 'Kit emergencial para reparar danos no casco.' },
  { id: 'oxigenio', name: 'Cilindro de Oxigênio & Suporte', kind: 'oxigenio', amount: 14, price: 35, rarity: 'comum', factionStyle: 'criogenica', description: 'Suporte respiratório para recuperar tripulantes feridos.' },
  { id: 'escudo_descartavel', name: 'Capacitor de Escudo Descartável', kind: 'escudo_desc', amount: 60, price: 85, rarity: 'incomum', factionStyle: 'militar', description: 'Bateria de uso rápido para recarregar escudos.' },
  { id: 'sonda_orbital', name: 'Sonda Orbital Autônoma', kind: 'sonda', amount: 1, price: 55, rarity: 'incomum', factionStyle: 'pesquisadores', description: 'Sonda descartável para escanear planetas sem risco.' },
  { id: 'antidoto', name: 'Antídoto Xenobiológico', kind: 'antidoto', amount: 18, price: 50, rarity: 'comum', factionStyle: 'radioativa', description: 'Soro médico rápido para curar a tripulação.' },
  { id: 'mantimentos', name: 'Ração de Suprimentos (50 un.)', kind: 'mantimentos', amount: 50, price: 1, rarity: 'comum', factionStyle: 'mercantil', description: 'Provisões básicas para manter a tripulação ativa.' },

  // 21 CONSUMÍVEIS EXCLUSIVOS DE CADA RAÇA
  { id: 'con_solarianos', name: 'Ampola de Rota Solariana', kind: 'especial_raca', amount: 40, price: 95, rarity: 'raro', factionStyle: 'mercantil', speciesExclusiveId: 'solarianos', combatEffect: { hullHeal: 25, shieldRestore: 35 }, campaignEffect: { fuelGain: 35, suppliesGain: 40 }, description: 'Ampola exclusiva para viagem e reparo tático.' },
  { id: 'con_valdris', name: 'Cartucho de Adrenalina Valdris', kind: 'especial_raca', amount: 50, price: 110, rarity: 'raro', factionStyle: 'militar', speciesExclusiveId: 'valdris', combatEffect: { hullHeal: 40, damageAllEnemies: 45 }, description: 'Cartucho tático para ataque e reparo imediato.' },
  { id: 'con_nyxianos', name: 'Véu Químico de Nyx', kind: 'especial_raca', amount: 60, price: 105, rarity: 'raro', factionStyle: 'pesquisadores', speciesExclusiveId: 'nyxianos', combatEffect: { shieldRestore: 65, damageAllEnemies: 25 }, campaignEffect: { fuelGain: 20 }, description: 'Carga furtiva para escudo, dano e combustível.' },
  { id: 'con_luminares', name: 'Condensador de Éter Puro', kind: 'especial_raca', amount: 70, price: 110, rarity: 'raro', factionStyle: 'gasosa', speciesExclusiveId: 'luminares_eter', combatEffect: { shieldRestore: 80 }, campaignEffect: { fuelGain: 50 }, description: 'Condensador exclusivo para recarregar escudo e tanque.' },
  { id: 'con_pulsari', name: 'Cápsula de Coroa Pulsar', kind: 'especial_raca', amount: 65, price: 115, rarity: 'raro', factionStyle: 'radioativa', speciesExclusiveId: 'pulsari', combatEffect: { damageAllEnemies: 65, shieldRestore: 30 }, description: 'Cápsula explosiva que atinge todos os inimigos.' },
  { id: 'con_umbrais', name: 'Sifão de Matéria Umbral', kind: 'especial_raca', amount: 55, price: 110, rarity: 'raro', factionStyle: 'pesquisadores', speciesExclusiveId: 'umbrais_fotonicos', combatEffect: { damageAllEnemies: 40, shieldRestore: 55 }, description: 'Sifão de combate para ataque e defesa.' },
  { id: 'con_ferronitas', name: 'Liga Líquida Autorreparadora', kind: 'especial_raca', amount: 75, price: 105, rarity: 'raro', factionStyle: 'silicoide', speciesExclusiveId: 'ferronitas', combatEffect: { hullHeal: 75 }, description: 'Liga fluida exclusiva para reparo pesado rápido.' },
  { id: 'con_titanios', name: 'Blindagem Reativa Titânio', kind: 'especial_raca', amount: 80, price: 120, rarity: 'raro', factionStyle: 'militar', speciesExclusiveId: 'titanios_forja', combatEffect: { hullHeal: 55, shieldRestore: 55 }, description: 'Reforço descartável para casco e escudos juntos.' },
  { id: 'con_cromalitas', name: 'Pulso Refrator Cromálita', kind: 'especial_raca', amount: 70, price: 115, rarity: 'raro', factionStyle: 'silicoide', speciesExclusiveId: 'cromalitas', combatEffect: { shieldRestore: 75, damageAllEnemies: 30 }, description: 'Descarga defensiva que restaura escudo e contra-ataca.' },
  { id: 'con_sylvaris', name: 'Seiva Regenerativa Viva', kind: 'especial_raca', amount: 65, price: 100, rarity: 'raro', factionStyle: 'criogenica', speciesExclusiveId: 'sylvaris', combatEffect: { hullHeal: 65 }, campaignEffect: { suppliesGain: 80 }, description: 'Seiva exclusiva para regenerar casco e suprimentos.' },
  { id: 'con_vex', name: 'Bomba Esporal Corrosiva', kind: 'especial_raca', amount: 60, price: 110, rarity: 'raro', factionStyle: 'militar', speciesExclusiveId: 'espinhoes_vex', combatEffect: { damageAllEnemies: 60, hullHeal: 25 }, description: 'Bomba ácida de área com reparo auxiliar.' },
  { id: 'con_lotus', name: 'Incenso Simbiótico de Lótus', kind: 'especial_raca', amount: 55, price: 100, rarity: 'raro', factionStyle: 'criogenica', speciesExclusiveId: 'lotus_silenciosos', combatEffect: { hullHeal: 45, shieldRestore: 45 }, campaignEffect: { suppliesGain: 60 }, description: 'Incenso tático para sustentar casco e provisões.' },
  { id: 'con_litoides', name: 'Cimento Basáltico Rápido', kind: 'especial_raca', amount: 70, price: 105, rarity: 'raro', factionStyle: 'silicoide', speciesExclusiveId: 'litoides_basalto', combatEffect: { hullHeal: 70 }, campaignEffect: { fuelGain: 25 }, description: 'Composto selante rápido para casco e combustível.' },
  { id: 'con_drakolitos', name: 'Carga Magmática Instável', kind: 'especial_raca', amount: 70, price: 118, rarity: 'raro', factionStyle: 'radioativa', speciesExclusiveId: 'drakolitos', combatEffect: { damageAllEnemies: 70 }, description: 'Carga térmica pesada contra frotas inteiras.' },
  { id: 'con_thul', name: 'Matriz Ressonadora de Quartzo', kind: 'especial_raca', amount: 70, price: 112, rarity: 'raro', factionStyle: 'pesquisadores', speciesExclusiveId: 'quartzos_thul', combatEffect: { shieldRestore: 70, hullHeal: 30 }, description: 'Matriz cristalina para reforço rápido de defesa.' },
  { id: 'con_vespideos', name: 'Geleia Real Energética', kind: 'especial_raca', amount: 60, price: 95, rarity: 'raro', factionStyle: 'mercantil', speciesExclusiveId: 'vespideos_mel', combatEffect: { hullHeal: 40 }, campaignEffect: { fuelGain: 45, suppliesGain: 90 }, description: 'Ração nobre que repõe suprimentos e combustível.' },
  { id: 'con_krikkari', name: 'Salva de Micro-Ferrões', kind: 'especial_raca', amount: 65, price: 112, rarity: 'raro', factionStyle: 'militar', speciesExclusiveId: 'krikkari', combatEffect: { damageAllEnemies: 62 }, campaignEffect: { fuelGain: 20 }, description: 'Salva tática de dano em área.' },
  { id: 'con_mantis', name: 'Toxina Neural de Emboscada', kind: 'especial_raca', amount: 65, price: 115, rarity: 'raro', factionStyle: 'gasosa', speciesExclusiveId: 'mantis_sombra', combatEffect: { damageAllEnemies: 58, shieldRestore: 35 }, description: 'Carga ofensiva para ataque e recomposição defensiva.' },
  { id: 'con_vaelorianos', name: 'Fluido Hidropressurizado Vaelor', kind: 'especial_raca', amount: 65, price: 100, rarity: 'raro', factionStyle: 'criogenica', speciesExclusiveId: 'vaelorianos', combatEffect: { hullHeal: 45, shieldRestore: 45 }, campaignEffect: { suppliesGain: 75 }, description: 'Fluido versátil para reparo e provisões.' },
  { id: 'con_mael', name: 'Torpedo Criogênico Descartável', kind: 'especial_raca', amount: 68, price: 118, rarity: 'raro', factionStyle: 'militar', speciesExclusiveId: 'nautilideos_mael', combatEffect: { damageAllEnemies: 66, hullHeal: 25 }, description: 'Torpedo único de alto impacto contra inimigos.' },
  { id: 'con_glacio', name: 'Núcleo Subzero de Glácio', kind: 'especial_raca', amount: 75, price: 112, rarity: 'raro', factionStyle: 'criogenica', speciesExclusiveId: 'abissais_glacio', combatEffect: { shieldRestore: 75, hullHeal: 35 }, campaignEffect: { healthGain: 18 }, description: 'Núcleo completo para defesa e saúde médica.' },
];

const FACTION_HEALTH_KITS: ConsumableDef[] = FACTIONS.map((fac, index) => {
  const potent = index % 5 === 0;
  const stem = fac.name.split(' ').slice(-1)[0] ?? fac.name;
  return {
    id: `saude_${fac.id}`,
    name: potent ? `Tônico de Vigília ${stem}` : `Soro de Campanha ${stem}`,
    kind: 'saude',
    amount: potent ? 16 : 26,
    price: potent ? 160 : 90,
    rarity: potent ? 'raro' : 'incomum',
    factionStyle: fac.techStyle,
    factionExclusiveId: fac.id,
    campaignEffect: potent
      ? { healthGain: 16, healthPotency: 8 }
      : { healthGain: 26 },
    description: potent
      ? 'Tônico exclusivo para cura e saúde máxima.'
      : 'Soro exclusivo para curar tripulantes feridos.',
  };
});

CONSUMABLES.push(...FACTION_HEALTH_KITS);

export const CONSUMABLES_BY_ID: Record<string, ConsumableDef> = Object.fromEntries(
  CONSUMABLES.map((c) => [c.id, c])
);

// Ship & Part Blueprints craftable at shipyards
export const BLUEPRINTS: BlueprintDef[] = [
  {
    id: 'bp_explorador_silvar',
    targetCategory: 'hull',
    targetId: 'explorador_silvar',
    name: 'Projeto: Batedor de Órbita',
    price: 750,
    craftCredits: 1400,
    requiredResources: [
      { resourceId: 'ferro', qty: 18 },
      { resourceId: 'silicio', qty: 12 },
      { resourceId: 'cobre', qty: 10 },
    ],
    minPlanetLevel: 3,
    rarity: 'incomum',
    factionStyle: 'pesquisadores',
    description: 'Projeto de estaleiro para montar esta nave.',
  },
  {
    id: 'bp_cargueiro_mercantil',
    targetCategory: 'hull',
    targetId: 'cargueiro_mercantil',
    name: 'Projeto: Cargueiro Interestelar',
    price: 1400,
    craftCredits: 2800,
    requiredResources: [
      { resourceId: 'ferro', qty: 30 },
      { resourceId: 'titanio', qty: 12 },
      { resourceId: 'hidrogenio', qty: 15 },
    ],
    minPlanetLevel: 3,
    rarity: 'incomum',
    factionStyle: 'mercantil',
    description: 'Projeto de estaleiro para montar este cargueiro.',
  },
  {
    id: 'bp_corveta_patrulha',
    targetCategory: 'hull',
    targetId: 'corveta_patrulha',
    name: 'Projeto: Corveta de Patrulha',
    price: 2200,
    craftCredits: 4600,
    requiredResources: [
      { resourceId: 'titanio', qty: 20 },
      { resourceId: 'platina', qty: 10 },
      { resourceId: 'cristais_energeticos', qty: 8 },
    ],
    minPlanetLevel: 3,
    rarity: 'raro',
    factionStyle: 'militar',
    description: 'Projeto de estaleiro para montar esta corveta.',
  },
  {
    id: 'bp_cruzador_guerra',
    targetCategory: 'hull',
    targetId: 'cruzador_guerra',
    name: 'Projeto: Cruzador de Guerra',
    price: 4800,
    craftCredits: 11000,
    requiredResources: [
      { resourceId: 'titanio', qty: 36 },
      { resourceId: 'platina', qty: 18 },
      { resourceId: 'uranio', qty: 14 },
      { resourceId: 'ligas_avancadas', qty: 8 },
    ],
    minPlanetLevel: 4,
    rarity: 'épico',
    factionStyle: 'militar',
    description: 'Projeto avançado para forjar este cruzador.',
  },
  {
    id: 'bp_fragata_metalocto',
    targetCategory: 'hull',
    targetId: 'fragata_dobra_metalocto',
    name: 'Projeto: Fragata de Dobra Metalocto',
    price: 9500,
    craftCredits: 22000,
    requiredResources: [
      { resourceId: 'metais_densos', qty: 24 },
      { resourceId: 'ligas_avancadas', qty: 18 },
      { resourceId: 'antimateria', qty: 10 },
      { resourceId: 'nucleo_estelar', qty: 4 },
    ],
    minPlanetLevel: 4,
    rarity: 'lendário',
    factionStyle: 'silicoide',
    description: 'Projeto supremo para forjar esta fragata lendária.',
  },
  {
    id: 'bp_emissor_gama_pulsar',
    targetCategory: 'weapon',
    targetId: 'emissor_gama_pulsar',
    name: 'Projeto: Emissor Gama de Pulsar',
    price: 4200,
    craftCredits: 9500,
    requiredResources: [
      { resourceId: 'cristais_energeticos', qty: 18 },
      { resourceId: 'plutonio', qty: 10 },
      { resourceId: 'nucleo_estelar', qty: 3 },
    ],
    minPlanetLevel: 4,
    rarity: 'lendário',
    factionStyle: 'radioativa',
    description: 'Projeto bélico para forjar esta arma lendária.',
  },
  {
    id: 'bp_egide_quantica',
    targetCategory: 'shield',
    targetId: 'egide_quantica_soberana',
    name: 'Projeto: Égide Quântica Soberana',
    price: 4000,
    craftCredits: 9000,
    requiredResources: [
      { resourceId: 'diamante', qty: 12 },
      { resourceId: 'materia_exotica', qty: 8 },
      { resourceId: 'cristais_celestiais', qty: 6 },
    ],
    minPlanetLevel: 4,
    rarity: 'lendário',
    factionStyle: 'militar',
    description: 'Projeto defensivo para forjar este escudo lendário.',
  },
  ...FACTION_HULLS.map((fh, idx): BlueprintDef => {
    const fac = FACTIONS[idx];
    return {
      id: `bp_fac_${fac.id}`,
      targetCategory: 'hull',
      targetId: fh.id,
      name: `Projeto: ${fh.name}`,
      price: Math.round(fh.price * 0.24),
      craftCredits: Math.round(fh.price * 0.42),
      requiredResources: [
        { resourceId: 'titanio', qty: 16 + (idx % 4) * 3 },
        { resourceId: 'platina', qty: 8 + (idx % 3) * 2 },
        { resourceId: fac.axis === 'Militar' ? 'uranio' : 'cristais_energeticos', qty: 6 + (idx % 3) * 2 },
      ],
      minPlanetLevel: 3,
      rarity: fh.rarity,
      factionStyle: fac.techStyle,
      factionExclusiveId: fac.id,
      description: 'Projeto exclusivo de estaleiro da facção.',
    };
  }),
];

export const BLUEPRINTS_BY_ID: Record<string, BlueprintDef> = Object.fromEntries(
  BLUEPRINTS.map((b) => [b.id, b])
);

for (const blueprint of BLUEPRINTS) {
  const targetPrice =
    blueprint.targetCategory === 'hull'
      ? HULLS_BY_ID[blueprint.targetId]?.price
      : blueprint.targetCategory === 'weapon'
        ? WEAPONS_BY_ID[blueprint.targetId]?.price
        : blueprint.targetCategory === 'shield'
          ? SHIELDS_BY_ID[blueprint.targetId]?.price
          : undefined;
  if (!targetPrice) continue;
  blueprint.price = Math.max(1, Math.round(targetPrice * 0.24));
  blueprint.craftCredits = Math.max(1, Math.round(targetPrice * 0.42));
}
