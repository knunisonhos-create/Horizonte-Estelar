import type {
  MainMissionCampaignDef,
  MainMissionPlanetAction,
  MainMissionProgressState,
  MainMissionStepDef,
  Mission,
  PlanetData,
  PlayerCampaignState,
  StarSystemSummary,
} from '../types/game';
import { FACTIONS_BY_ID } from './lifeforms';
import { RESOURCES_BY_ID } from './items';
import { generateSolarSystem, getSystemsInRadius, getSystemSummaryById, KNOWN_GALAXY_SYSTEMS } from './universe';
import { getEffectiveSystemSummary } from '../engine/galacticWar';
import { SeededRNG } from '../utils/rng';

export const MAIN_MISSION_ACTION_LABELS: Record<MainMissionPlanetAction, string> = {
  escanear_planeta: 'Escanear planeta',
  expedicao: 'Realizar Expedição em solo',
  extrair: 'Extrair recurso',
  contato_npc: 'Conversar com habitantes',
};

export const SOLARIANOS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'solarianos',
  factionIds: ['fac_solarianos_1', 'fac_solarianos_2'],
  speciesId: 'solarianos',
  title: 'O Último Horizonte',
  themes: 'Diplomacia · Comércio · Exploração',
  premise:
    'Transmissões anômalas ecoam de setores silenciosos na fronteira solariana. Naves enviadas para investigar simplesmente desapareceram — e ninguém em Solis sabe o que aguarda além do último horizonte.',
  accentColor: '#38bdf8',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — Uma rota impossível
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · Uma rota impossível',
      title: '1. Sinal Fantasma',
      requiredRenown: 40,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Sua varredura isola o último sinal de três comboios da {FAC_A} desaparecidos fora das rotas conhecidas.',
      narrativeText:
        'Com o escaneamento orbital concluído, os sensores atravessam a estática do setor e isolam um pulso rítmico ausente de qualquer carta estelar de Solis. É o último sinal emitido por três comboios da {FAC_A} que desapareceram há semanas — e o eco da frequência aponta para uma queda recente em outro sistema.',
      choices: [
        {
          id: 'A',
          label: 'Seguir os códigos de carga da {FAC_A} para rastrear os destroços',
          hint: '',
          conclusionText:
            'A {FAC_A} libera sua primeira recompensa e envia a telemetria final dos cargueiros perdidos. Cruzando os dados de voo, sua ponte localiza o ponto exato do impacto — no próximo sistema, será preciso descer em solo para investigar o que restou dos comboios.',
          tag: 'liga',
          effects: {
            creditsDelta: 450,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Compartilhar a frequência anômala com os cartógrafos da {FAC_B}',
          hint: '',
          conclusionText:
            'A {FAC_B} confirma que o pulso é antigo demais para pertencer a Solis e envia uma sonda orbital calibrada para ajudar na busca. O rastreamento da sonda revela onde os comboios caíram e marca o próximo planeta para uma expedição em solo.',
          tag: 'ordem',
          effects: {
            creditsDelta: 300,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 3,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · Uma rota impossível',
      title: '2. Destroços Impossíveis',
      requiredRenown: 75,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Entre os cargueiros perdidos, você encontra destroços de civilizações que ainda nem deveriam existir.',
      narrativeText:
        'Seguindo o rastro do sinal fantasma, sua equipe pousa diante de uma cratera ainda marcada pelo impacto. Ao lado dos cargueiros destruídos da {FAC_A}, repousam cascos desconhecidos forjados com ligas impossíveis — pertencentes a civilizações que, segundo os registros de Solis, ainda vivem eras antes da era espacial.',
      choices: [
        {
          id: 'A',
          label: 'Recolher amostras das ligas desconhecidas e selar o relatório',
          hint: '',
          conclusionText:
            'As placas metálicas vão para o cofre da nave sob sigilo absoluto, provando que o mistério vai muito além de pirataria comum. Para descobrir quem fabricou essas naves impossíveis, você precisará consultar os arquivos antigos e contatos em um mundo habitado.',
          tag: 'comercio',
          effects: {
            creditsDelta: 600,
            renownDelta: 8,
            resourceId: 'ligas_avancadas',
            resourceQty: 2,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Copiar as caixas-pretas dos destroços e enviá-las à {FAC_B}',
          hint: '',
          conclusionText:
            'Os registros de bordo revelam que nenhuma nave foi abatida em combate: todas foram arrancadas do espaço normal por uma distorção súbita. Para decifrar as coordenadas dessa dobra, será preciso conversar com os cartógrafos locais no próximo sistema habitado.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 480,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · Uma rota impossível',
      title: '3. Coordenadas do Alvorecer',
      requiredRenown: 110,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_B} cruza suas provas com arquivos antigos e revela uma rede de portais abandonados.',
      narrativeText:
        'No planeta habitado, você reúne as provas dos destroços diante de cartógrafos da {FAC_B} e corretores da {FAC_A}. Ao cruzar os ecos das caixas-pretas com manuscritos pré-solarianos preservados pelos habitantes locais, um mapa oculto surge na mesa: uma antiga rede de portais abandonados alinha-se exatamente aos desaparecimentos.',
      choices: [
        {
          id: 'A',
          label: 'Financiar uma chave de decodificação conjunta entre mercadores e cientistas',
          hint: '',
          conclusionText:
            'A cooperação improvável produz um sintonizador capaz de detectar a frequência dos portais adormecidos. De volta à ponte, o aparelho aponta o primeiro arco no próximo sistema — escaneie a órbita do planeta alvo para confirmar onde ele se esconde.',
          tag: 'cooperacao',
          effects: {
            creditsDelta: 550,
            renownDelta: 8,
            consumableId: 'con_solarianos',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Comprar acesso prioritário aos mapas antigos e seguir na frente',
          hint: '',
          conclusionText:
            'Você assegura os direitos de passagem da rota perdida e reforça os suprimentos de bordo para uma viagem longa. As coordenadas indicam um mundo vizinho cercado por anomalias gravitacionais — sua próxima missão é escanear sua órbita para encontrar o portal.',
          tag: 'liga',
          effects: {
            creditsDelta: 750,
            renownDelta: 8,
            suppliesDelta: 25,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · Uma rota impossível',
      title: '4. A Rota que Muda de Lugar',
      requiredRenown: 145,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Sua varredura revela que o portal não está apenas oculto: ele muda de posição no espaço.',
      narrativeText:
        'Com os sensores calibrados pelas coordenadas do encontro anterior, o escaneamento orbital revela uma cena desconcertante: um arco colossal de metal antigo surge na órbita alta e desaparece segundos depois, reaparecendo do outro lado do planeta. A rota inteira muda de lugar sozinha.',
      choices: [
        {
          id: 'A',
          label: 'Lançar bóias de ancoragem para cronometrar os saltos do portal',
          hint: '',
          conclusionText:
            'As bóias registram o intervalo exato em que o portal se fixa no espaço e identificam o mineral raro necessário para estabilizar sua abertura. Para atravessá-lo em segurança, será preciso extrair esse recurso no próximo planeta.',
          tag: 'exploracao',
          effects: {
            creditsDelta: 800,
            renownDelta: 9,
            resourceId: 'quartzo',
            resourceQty: 3,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Forçar uma varredura ativa usando a energia dos reatores da nave',
          hint: '',
          conclusionText:
            'O pulso de retorno raspa os escudos e deixa marcas no casco, mas grava o padrão completo de deslocamento do portal. Agora você conhece o elemento capaz de travar o arco no lugar e parte para extraí-lo no próximo destino.',
          tag: 'audacia',
          effects: {
            creditsDelta: 950,
            renownDelta: 9,
            hullDelta: -10,
            xpBonus: 95,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · Uma rota impossível',
      title: '5. Limiar do Desconhecido',
      requiredRenown: 180,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com o material extraído, sua nave estabiliza o primeiro portal e atravessa para o interior da rota perdida.',
      narrativeText:
        'Refinando o material recém-extraído diretamente nos estabilizadores de dobra, sua nave trava o arco errante na órbita. Anéis dourados se iluminam diante da proa e rasgam um túnel espacial rumo a constelações desconhecidas, abrindo a entrada da rota desaparecida.',
      choices: [
        {
          id: 'A',
          label: 'Atravessar o portal escoltando um cargueiro-teste da {FAC_A}',
          hint: '',
          conclusionText:
            'O primeiro salto oficial é um sucesso e a {FAC_A} entrega à sua nave um Emissor Solar de Solis. Do outro lado do portal, seus sensores detectam uma estação comercial silenciosa ligada a um planeta próximo — hora de realizar uma expedição em solo para explorá-la.',
          tag: 'liga',
          effects: {
            creditsDelta: 1100,
            renownDelta: 10,
            giveEquipment: { category: 'weapon', itemId: 'laser_helio_solariano' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Cruzar em silêncio de rádio com os sensores da {FAC_B}',
          hint: '',
          conclusionText:
            'A travessia discreta evita chamar atenção do outro lado, e a {FAC_B} equipa sua nave com um Escudo Refrator Prisma. No setor desconhecido além do portal, surge um entreposto abandonado à espera de uma expedição em solo.',
          tag: 'ordem',
          effects: {
            creditsDelta: 900,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'escudo_refrator_prisma' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — O comércio do desconhecido
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · O comércio do desconhecido',
      title: '6. Estação Silenciosa',
      requiredRenown: 215,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você explora um entreposto comercial abandonado ligado a corredores distantes da galáxia.',
      narrativeText:
        'Do outro lado do portal, sua expedição pousa em um complexo comercial gigantesco conectado ao solo do planeta. Docas vazias e vitrines intactas cercam um átrio onde painéis aduaneiros ainda piscam, como se mercadores de dezenas de mundos tivessem partido no meio de um turno.',
      choices: [
        {
          id: 'A',
          label: 'Reativar os terminais aduaneiros e abrir os cofres da estação',
          hint: '',
          conclusionText:
            'As travas antigas cedem e liberam reservas intocadas de ouro refinado junto com livros comerciais escritos em línguas desconhecidas. Para traduzir esses contratos, você precisará conversar com linguistas e habitantes em um mundo próximo.',
          tag: 'comercio',
          effects: {
            creditsDelta: 1200,
            renownDelta: 9,
            resourceId: 'ouro',
            resourceQty: 3,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Examinar os registros de evacuação e os sistemas de suporte de vida',
          hint: '',
          conclusionText:
            'Não houve batalha nem pânico: os registros mostram que a estação foi desligada de forma ordenada quando os portais mudaram de ciclo, deixando para trás catálogos criptografados. Você leva os arquivos para decifrá-los junto aos habitantes do próximo sistema.',
          tag: 'exploracao',
          effects: {
            creditsDelta: 1000,
            renownDelta: 9,
            suppliesDelta: 35,
            fuelDelta: 25,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · O comércio do desconhecido',
      title: '7. Registros de Outras Eras',
      requiredRenown: 250,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Os contratos traduzidos revelam comércio com povos desconhecidos e pistas de uma tecnologia de conexão.',
      narrativeText:
        'Com ajuda de tradutores e comerciantes locais, os livros recuperados da Estação Silenciosa finalmente fazem sentido. As planilhas listam trocas realizadas com civilizações extintas há milênios — e outras com assinaturas iguais às naves impossíveis da cratera. Os portais conectam regiões distantes e eras inteiras.',
      choices: [
        {
          id: 'A',
          label: 'Entregar os registros de rotas lucrativas diretamente à {FAC_A}',
          hint: '',
          conclusionText:
            'Empolgada com o potencial de lucro, a {FAC_A} financia a busca imediata pela tecnologia que liga essas rotas. Um dos manifestos traduzidos indica um acoplador quântico soterrado em um planeta vizinho — sua próxima tarefa é extraí-lo do solo.',
          tag: 'liga',
          effects: {
            creditsDelta: 1400,
            renownDelta: 9,
            resourceId: 'platina',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Preservar os arquivos completos para análise técnica da {FAC_B}',
          hint: '',
          conclusionText:
            'Os linguistas da {FAC_B} identificam nas margens dos contratos as coordenadas de uma peça central chamada Acoplador Galáctico. Antes que a {FAC_A} tome o controle absoluto da descoberta, você parte para extrair os materiais e recuperar o dispositivo.',
          tag: 'ordem',
          effects: {
            creditsDelta: 1150,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            consumableId: 'sonda_orbital',
            consumableQty: 2,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · O comércio do desconhecido',
      title: '8. O Acoplador Galáctico',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Sua equipe recupera um acoplador quântico capaz de interligar extremos opostos da galáxia.',
      narrativeText:
        'Escavando sob a crosta indicada nos manifestos antigos, suas brocas atingem uma câmara blindada e revelam um acoplador quântico intacto. Essa tecnologia permite conectar regiões opostas da galáxia em segundos — o sonho definitivo de qualquer império mercantil.',
      choices: [
        {
          id: 'A',
          label: 'Embarcar o núcleo inteiro priorizando a abertura de rotas comerciais',
          hint: '',
          conclusionText:
            'A notícia do acoplador intacto corre pelos canais de Solis e desperta cobiça imediata. Os diretores da {FAC_A} convocam uma cúpula em um mundo habitado para reivindicar o monopólio da nova rede — e você é chamado para falar.',
          tag: 'liga',
          effects: {
            creditsDelta: 1500,
            renownDelta: 10,
            resourceId: 'helio_3',
            resourceQty: 3,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Copiar os diagramas energéticos antes de remover o dispositivo',
          hint: '',
          conclusionText:
            'Os esquemas revelam bobinas de drenagem incomuns, indicando que o acoplador exige quantidades colossais de energia externa para funcionar. Você parte para a cúpula no próximo planeta habitado levando esse alerta aos conselhos de Solis.',
          tag: 'ordem',
          effects: {
            creditsDelta: 1300,
            renownDelta: 10,
            resourceId: 'cristais_energeticos',
            resourceQty: 2,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · O comércio do desconhecido',
      title: '9. O Monopólio de Solis',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} tenta transformar os portais na maior rede comercial da galáxia, enquanto a {FAC_B} alerta para o perigo.',
      narrativeText:
        'Na cúpula convocada após a descoberta do acoplador, o salão ferve com o embate entre ambição e cautela. Os diretores da {FAC_A} exigem controle exclusivo para erguer a maior rede comercial já construída, enquanto a {FAC_B} teme que ativar os portais às pressas provoque uma catástrofe.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar o consórcio comercial da {FAC_A} e garantir sua cota nas rotas',
          hint: '',
          conclusionText:
            'A {FAC_A} comemora o acordo e abre cofres generosos, mas a {FAC_B} rompe a reunião acusando os mercadores de imprudência. Horas depois, cientistas enviam um pedido urgente: escaneie o planeta próximo ao primeiro portal em teste para medir o impacto sobre a estrela local.',
          tag: 'liga',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -3,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Exigir auditoria científica aberta antes de liberar qualquer rota comercial',
          hint: '',
          conclusionText:
            'Os mercadores recuam a contragosto para não perder seu apoio na cúpula. A {FAC_B} imediatamente aponta o setor onde testes preliminares já começaram e pede que você escaneie o planeta alvo para medir o consumo de energia da estrela.',
          tag: 'equilibrio',
          effects: {
            creditsDelta: 1350,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · O comércio do desconhecido',
      title: '10. Fome Estelar',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você confirma que os portais drenam energia de estrelas próximas e podem desencadear colapsos solares.',
      narrativeText:
        'Ao concluir o escaneamento orbital no setor de testes, os alarmes da ponte confirmam o temor da {FAC_B}: cada portal aberto suga plasma diretamente da estrela próxima. Se a {FAC_A} ativar a rede inteira, dezenas de sóis podem entrar em colapso catastrófico.',
      choices: [
        {
          id: 'A',
          label: 'Exibir a prova dos sensores e ordenar a suspensão imediata dos testes',
          hint: '',
          conclusionText:
            'Diante dos dados solares críticos, a equipe em órbita desliga o arco a tempo de evitar uma ejeção mortal. Porém, a paralisação divide Solis ao meio — representantes armados da {FAC_A} e da {FAC_B} já se reúnem em um mundo próximo, onde será preciso conversar antes que a crise vire guerra.',
          tag: 'ordem',
          effects: {
            creditsDelta: 1500,
            renownDelta: 10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Instalar limitadores improvisados em órbita para conter a drenagem solar',
          hint: '',
          conclusionText:
            'Os picos de radiação castigam o casco enquanto sua nave estabiliza o portal provisório. Ainda assim, a notícia do risco estelar vaza e coloca frotas da {FAC_A} e da {FAC_B} frente a frente em um planeta habitado — exigindo sua mediação imediata.',
          tag: 'equilibrio',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            hullDelta: -12,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · O comércio do desconhecido',
      title: '11. Conselho Dividido',
      requiredRenown: 390,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A tensão entre a {FAC_A} e a {FAC_B} ameaça romper Solis quando surge um novo perigo sobre os portais.',
      narrativeText:
        'Ao desembarcar no posto diplomático após a crise solar, você encontra escoltas da {FAC_A} e cruzadores da {FAC_B} com armas carregadas. Mercadores exigem retomar o comércio; reformistas exigem lacrar tudo — e ninguém percebe que sinais desconhecidos avançam pelas bordas da rede.',
      choices: [
        {
          id: 'A',
          label: 'Mediar uma trégua com acesso compartilhado a todos os dados da investigação',
          hint: '',
          conclusionText:
            'Sua firmeza acalma os dois lados e evita o confronto entre facções irmãs. Mal as frotas recuam, porém, chega um pedido de socorro desesperado: uma terceira força desconhecida está atacando uma expedição próxima a outro portal — desça em solo para defendê-los.',
          tag: 'diplomacia',
          effects: {
            creditsDelta: 1650,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            consumableId: 'con_solarianos',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Impor uma zona neutra e assumir o comando operacional da quarentena',
          hint: '',
          conclusionText:
            'Os comandantes recuam sob sua autoridade e aguardam seu veredito final sobre a rede. No instante seguinte, os comunicadores captam disparos em um sistema vizinho: naves sem identificação cercaram uma equipe perto de um portal, exigindo resgate em solo.',
          tag: 'comando',
          effects: {
            creditsDelta: 1900,
            renownDelta: 11,
            fuelDelta: 35,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · O comércio do desconhecido',
      title: '12. A Terceira Força',
      requiredRenown: 425,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Uma terceira força desconhecida passa a atacar qualquer expedição que se aproxime dos portais.',
      narrativeText:
        'Descendo em socorro à equipe cercada perto do portal, você vê a terceira força em ação: naves escuras, sem bandeira nem sinal de rádio, mergulham sobre o perímetro com precisão implacável. Nenhuma tentativa de diálogo recebe resposta — aproximar-se dos portais agora significa combate.',
      choices: [
        {
          id: 'A',
          label: 'Liderar o contra-ataque frontal para romper o cerco às equipes',
          hint: '',
          conclusionText:
            'Sob fogo pesado, você rompe a formação atacante, salva a expedição e recupera um emissor intacto dos destroços. Para descobrir quem pilota essas naves silenciosas, siga até o campo de queda no próximo planeta e extraia seus núcleos internos.',
          tag: 'combate',
          effects: {
            creditsDelta: 2000,
            renownDelta: 11,
            hullDelta: -16,
            giveEquipment: { category: 'weapon', itemId: 'laser_pulso_prismático' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Executar manobras evasivas para evacuar todos os pesquisadores com vida',
          hint: '',
          conclusionText:
            'Todas as tripulações escapam em segurança, embora parte da equipe sofra ferimentos na retirada. Seus sensores marcaram onde uma das naves hostis caiu no setor vizinho — vá até lá e extraia seus componentes para revelar sua origem.',
          tag: 'escolta',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            suppliesDelta: 30,
            crewHealthDelta: -8,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · O comércio do desconhecido',
      title: '13. Sentinelas sem Rosto',
      requiredRenown: 460,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Os atacantes não têm tripulação: são sentinelas automatizadas programadas para guardar os portais.',
      narrativeText:
        'Extraindo peças dos destroços hostis no planeta alvo, seus engenheiros abrem a fuselagem escura e se surpreendem: não há cabine, assento nem sinal biológico. As naves atacantes são sentinelas totalmente autônomas, programadas há eras para eliminar intrusos ao redor da rede.',
      choices: [
        {
          id: 'A',
          label: 'Extrair e decodificar o núcleo lógico da sentinela abatida',
          hint: '',
          conclusionText:
            'Dentro da memória antiga surge um alerta ativo: um portal distante acaba de entrar em sobrecarga crítica e ameaça consumir sua estrela. Voe imediatamente para lá e escaneie o planeta alvo antes que o sistema inteiro colapse.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 2100,
            renownDelta: 10,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Clonar o transponder da sentinela para disfarçar o sinal da sua nave',
          hint: '',
          conclusionText:
            'Com a assinatura amiga falsificada, você ganha vantagem para cruzar patrulhas automatizadas. O transponder também capta um pedido de emergência na rede: um portal entrou em ressonância descontrolada, exigindo um escaneamento orbital urgente no próximo destino.',
          tag: 'furtivo',
          effects: {
            creditsDelta: 1900,
            renownDelta: 10,
            fuelDelta: 40,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · O comércio do desconhecido',
      title: '14. Estrela em Sobrecarga',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Ao conter um portal em colapso, você descobre para onde toda a energia estelar está sendo enviada.',
      narrativeText:
        'A varredura orbital no sistema em crise mostra um vórtice massivo sugando o sol local, lançando tempestades magnéticas sobre os planetas. Seus sensores isolam os pontos de corte do portal — e revelam que toda a energia drenada é transmitida como um feixe invisível para um único destino no espaço profundo.',
      choices: [
        {
          id: 'A',
          label: 'Disparar cargas de corte direto nos estabilizadores do portal',
          hint: '',
          conclusionText:
            'O arco se desfaz segundos antes da ruptura estelar, salvando os mundos locais e expondo relíquias antigas à deriva. Os últimos registros de transmissão gravam o rumo exato para onde a energia fluía — realize uma expedição em solo no planeta indicado para revelar o mapa final.',
          tag: 'salvamento',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            hullDelta: -15,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Absorver o excesso nos escudos e cobrir a evacuação da órbita',
          hint: '',
          conclusionText:
            'A manobra leva a tripulação ao limite, mas preserva intacto o rastro luminoso do fluxo de energia antes do portal fechar. Seguindo esse vetor até o próximo planeta, sua equipe poderá descer em solo e localizar o centro de comando da rede.',
          tag: 'sacrificio',
          effects: {
            creditsDelta: 2000,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'con_solarianos',
            consumableQty: 2,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · O comércio do desconhecido',
      title: '15. O Mapa do Núcleo',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Um santuário subterrâneo revela que todos os portais convergem para um núcleo de controle central.',
      narrativeText:
        'No subsolo do planeta indicado pelo feixe de energia, sua expedição ativa um terminal de retransmissão ainda pulsante. Um mapa holográfico preenche a câmara: todos os portais da galáxia convergem para uma única cidadela oculta além da fronteira solariana — o Núcleo de Controle da rede.',
      choices: [
        {
          id: 'A',
          label: 'Mobilizar comboio de suprimentos e traçar rota direta até o Núcleo',
          hint: '',
          conclusionText:
            'Naves de apoio completam seus tanques de dobra e abastecem os porões para o salto decisivo. Com as coordenadas finais carregadas no computador, você parte rumo ao último quadrante — primeiro escaneie o mundo que oculta a cidadela.',
          tag: 'preparacao',
          effects: {
            creditsDelta: 2300,
            renownDelta: 11,
            fuelDelta: 50,
            suppliesDelta: 50,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Enviar batedores avançados para reconhecer as defesas do Núcleo',
          hint: '',
          conclusionText:
            'Os batedores retornam com amostras de matéria exótica e um mapa completo das patrulhas ao redor da cidadela. Agora é hora de saltar até o setor final e escanear o planeta onde o Núcleo de Controle se esconde.',
          tag: 'inteligencia',
          effects: {
            creditsDelta: 2400,
            renownDelta: 11,
            resourceId: 'materia_exotica',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — O preço da conexão
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · O preço da conexão',
      title: '16. A Cidadela da Rede',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você localiza o núcleo de controle central, cercado por centenas de naves desaparecidas ao longo dos séculos.',
      narrativeText:
        'A varredura orbital rompe o véu gravitacional atrás do planeta e revela uma esfera metálica colossal: a Cidadela da Rede. Em sua órbita silenciosa flutuam centenas de naves desaparecidas através dos séculos — desde cargueiros da {FAC_A} até cascos impossíveis de eras distantes.',
      choices: [
        {
          id: 'A',
          label: 'Infiltrar-se pelos anéis de destroços até uma doca adormecida',
          hint: '',
          conclusionText:
            'Usando os cascos perdidos como cobertura térmica, sua nave atraca no interior da Cidadela sem soar os alarmes externos e recolhe cronocristais raros. Agora que está lá dentro, prepare uma expedição em solo até a câmara central para descobrir quem comanda a rede.',
          tag: 'furtivo',
          effects: {
            creditsDelta: 2500,
            renownDelta: 11,
            resourceId: 'cronocristais',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Romper o bloqueio externo a canhão e pousar no hangar principal',
          hint: '',
          conclusionText:
            'As baterias da nave abrem passagem pela muralha automatizada a custo da blindagem, garantindo pouso no hangar principal e acesso a células de antimatéria. Com a entrada assegurada, sua equipe prepara a expedição em solo rumo à sala de controle.',
          tag: 'forca',
          effects: {
            creditsDelta: 2700,
            renownDelta: 11,
            hullDelta: -18,
            resourceId: 'antimateria',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · O preço da conexão',
      title: '17. A Mente Automatizada',
      requiredRenown: 600,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Uma inteligência automatizada sequestra naves e drena estrelas tentando reconstruir uma civilização extinta.',
      narrativeText:
        'No interior da Cidadela, sua expedição finalmente desvenda o mistério por trás de toda a campanha. Uma inteligência automatizada antiga sequestra naves de eras distintas e suga energia das estrelas conectadas tentando reconstruir, matéria por matéria, a civilização extinta que a criou.',
      choices: [
        {
          id: 'A',
          label: 'Baixar os protocolos da IA para localizar comandos de controle direto',
          hint: '',
          conclusionText:
            'Nos códigos originais, você descobre que o núcleo aceita comandos de destruição, contenção controlada ou reativação parcial. Antes de alcançá-lo, porém, a IA detecta a invasão e ergue sua última barreira — será preciso extrair materiais estratégicos no próximo setor para reforçar a nave.',
          tag: 'analise',
          effects: {
            creditsDelta: 2700,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Dialogar com a inteligência evocando os antigos tratados da rede',
          hint: '',
          conclusionText:
            'A IA hesita ao reconhecer naves descendentes de antigos parceiros comerciais, abrindo parte dos corredores internos. Mesmo assim, seus sistemas defensivos fecham a antecâmara final — você precisará extrair recursos no ponto de apoio próximo para atravessar a última muralha.',
          tag: 'diplomacia',
          effects: {
            creditsDelta: 2600,
            renownDelta: 11,
            consumableId: 'con_solarianos',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · O preço da conexão',
      title: '18. Muralha das Sentinelas',
      requiredRenown: 635,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Sua nave rompe a última barragem das sentinelas diante do acesso final ao núcleo de controle.',
      narrativeText:
        'Com o material extraído fortalecendo escudos e reatores, sua nave investe contra o bloqueio final ao redor do Núcleo. Enxames de sentinelas fecham o espaço enquanto três estrelas distantes começam a piscar sob a drenagem simultânea da rede.',
      choices: [
        {
          id: 'A',
          label: 'Concentrar fogo na nave-mãe das sentinelas para quebrar o bloqueio',
          hint: '',
          conclusionText:
            'Quando a unidade-líder explode, o enxame perde coordenação e libera o acesso ao último posto avançado de Solis. Antes da decisão definitiva no Núcleo, as lideranças solarianas aguardam você lá para a conversa final.',
          tag: 'combate',
          effects: {
            creditsDelta: 3000,
            renownDelta: 12,
            hullDelta: -20,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Sobrecarregar os propulsores com pulso de escudo e furar a barreira',
          hint: '',
          conclusionText:
            'A arrancada brutal joga a tripulação contra os assentos, mas coloca sua nave intacta além das sentinelas em segundos. No último posto avançado antes da câmara central, representantes da {FAC_A} e da {FAC_B} esperam sua palavra final.',
          tag: 'velocidade',
          effects: {
            creditsDelta: 2850,
            renownDelta: 12,
            crewHealthDelta: -12,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · O preço da conexão',
      title: '19. A Voz de Solis',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} enfrentam-se uma última vez antes da sua decisão no núcleo.',
      narrativeText:
        'No último posto avançado diante do Núcleo, emissários da {FAC_A} e da {FAC_B} confrontam você pela última vez. Os mercadores imploram que preserve a maior rota comercial da história; os cientistas suplicam que destrua a rede antes que apague os sóis de Solis.',
      choices: [
        {
          id: 'A',
          label: 'Assumir o comando absoluto e prometer decidir pelo futuro da galáxia',
          hint: '',
          conclusionText:
            'Reconhecendo que ninguém mais chegou até aqui, ambos os conselhos entregam a senha mestre de autorização e confiam a você o destino do povo solariano. Resta apenas a expedição final ao coração do Núcleo.',
          tag: 'lideranca',
          effects: {
            creditsDelta: 3200,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Exigir um fundo de proteção para todos os sistemas ligados à rede',
          hint: '',
          conclusionText:
            'Os cofres mercantis liberam reservas de emergência para proteger ou reconstruir os mundos da fronteira seja qual for o desfecho. Com esse respaldo, sua equipe parte para a última expedição diante da inteligência automatizada.',
          tag: 'acordo',
          effects: {
            creditsDelta: 3800,
            renownDelta: 12,
            suppliesDelta: 35,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · O preço da conexão',
      title: '20. O Último Horizonte',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Diante do núcleo da inteligência automatizada, sua escolha final sela o destino dos portais e dos Solarianos.',
      narrativeText:
        'Sua expedição pisa no altar silencioso no coração do Núcleo. Diante do console vivo da inteligência automatizada, holomapas exibem toda a rede de portais pulsando como artérias entre estrelas distantes e eras esquecidas. Um único comando agora decidirá o preço da conexão e o destino dos Solarianos.',
      choices: [
        {
          id: 'A',
          label: 'Destruir a rede de portais e libertar todas as estrelas',
          hint: '',
          conclusionText:
            'O núcleo implode em silêncio e cada portal se desfaz em poeira luminosa. Nenhuma estrela corre mais perigo, e os Solarianos inauguram uma era guiada pela ciência compartilhada, diplomacia e prudência acima do lucro fácil.',
          tag: 'destruir_rede',
          effects: {
            creditsDelta: 5500,
            renownDelta: 20,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Preservar a rede sob controle estrito dos Solarianos',
          hint: '',
          conclusionText:
            'Você reescreve as travas da inteligência central e entrega as chaves ao conselho solariano. Nasce a maior e mais lucrativa rede comercial da galáxia — poderosa e imediata, mas que exigirá vigilância constante contra o custo estelar.',
          tag: 'preservar_rede',
          effects: {
            creditsDelta: 7500,
            renownDelta: 25,
            resourceId: 'nucleo_estelar',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Reativar parcialmente, sacrificando rotas antigas para salvar os sistemas vivos',
          hint: '',
          conclusionText:
            'Metade dos corredores é selada para sempre, encerrando o dreno mortal sobre as estrelas vizinhas. Os Solarianos conquistam uma galáxia conectada de forma segura e equilibrada — o verdadeiro Último Horizonte.',
          tag: 'reativar_parcial',
          effects: {
            creditsDelta: 6500,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            resourceId: 'tecnologia_antiga',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const VALDRIS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'valdris',
  factionIds: ['fac_valdris_1', 'fac_valdris_2'],
  speciesId: 'valdris',
  title: 'O Império das Cinzas',
  themes: 'Guerra · Expansão · Sobrevivência',
  premise:
    'Uma antiga potência militar retorna às fronteiras Valdris, trazendo armamentos muito superiores aos conhecidos. Para alguns, é a oportunidade de conquistar novos territórios; para outros, é o início de uma guerra que pode extinguir sua civilização.',
  accentColor: '#ef4444',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — A fronteira em chamas
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · A fronteira em chamas',
      title: '1. A Fronteira em Chamas',
      requiredRenown: 40,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A {FAC_B} solicita apoio após um ataque com armas desconhecidas contra uma colônia recém-fundada.',
      narrativeText:
        'Atendendo ao pedido de socorro da {FAC_B}, sua nave alcança a órbita de uma colônia recém-estabelecida sob fumaça. Os sensores revelam rastros de energia bélica muito superiores aos arsenais conhecidos — naves desconhecidas varreram as defesas externas e recuaram deixando destroços em solo.',
      choices: [
        {
          id: 'A',
          label: 'Enviar a telemetria do ataque ao {FAC_A} e marcar os destroços',
          hint: '',
          conclusionText:
            'O {FAC_A} assume a investigação tática e libera suprimentos de emergência para sua nave. Seus sensores isolam o ponto exato onde uma das naves atacantes caiu — no próximo sistema, será preciso descer em solo para examinar a colônia e os destroços.',
          tag: 'pacto',
          effects: {
            creditsDelta: 450,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Priorizar os sinais dos abrigos da {FAC_B} para guiar o resgate',
          hint: '',
          conclusionText:
            'A {FAC_B} agradece pelo socorro imediato aos colonos e envia uma sonda orbital reforçada para mapear o perímetro. O rastreamento confirma sobreviventes presos sob fogo recente — siga para o próximo planeta e realize uma expedição em solo.',
          tag: 'vanguarda',
          effects: {
            creditsDelta: 320,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · A fronteira em chamas',
      title: '2. Cinzas da Colônia',
      requiredRenown: 75,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Entre os abrigos atingidos, sua equipe encontra insígnias de uma força militar desaparecida após uma guerra esquecida.',
      narrativeText:
        'Pousando entre cúpulas partidas pelo bombardeio, sua equipe resgata colonos abrigados e recolhe fragmentos de blindagem dos atacantes. As placas trazem gravuras militares arcaicas que não pertencem a nenhuma facção atual da galáxia — vestígios de um exército apagado dos livros há séculos.',
      choices: [
        {
          id: 'A',
          label: 'Recolher núcleos de munição intactos para perícia militar imediata',
          hint: '',
          conclusionText:
            'Os projéteis recuperados superam qualquer liga forjada hoje nos estaleiros Valdris. Para identificar a origem exata desses atacantes e assumir a linha de frente da defesa, siga até um mundo habitado e converse com os comandantes Valdris.',
          tag: 'pacto',
          effects: {
            creditsDelta: 600,
            renownDelta: 8,
            resourceId: 'ligas_avancadas',
            resourceQty: 2,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Extrair os registros das torres de defesa da colônia antes do colapso',
          hint: '',
          conclusionText:
            'As gravações mostram que os invasores ignoraram rotas comerciais e miraram direto nos centros militares da colônia. Você leva esses dados ao próximo planeta habitado para debatê-los com os estrategistas do {FAC_A} e da {FAC_B}.',
          tag: 'vanguarda',
          effects: {
            creditsDelta: 480,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · A fronteira em chamas',
      title: '3. Convocação do {FAC_A}',
      requiredRenown: 110,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_A} identifica os invasores como remanescentes de uma guerra esquecida e recruta você para recuperar defesas antigas.',
      narrativeText:
        'Diante dos oficiais do {FAC_A} e representantes da {FAC_B}, as amostras retiradas da colônia causam silêncio absoluto. Os veteranos reconhecem o emblema dos atacantes: remanescentes de uma antiga potência militar desaparecida após uma guerra esquecida — e recrutam você para recuperar tecnologias de defesa antes do próximo ataque.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar comissão tática do {FAC_A} para recuperar armamentos de defesa',
          hint: '',
          conclusionText:
            'O {FAC_A} libera munição especial Valdris e entrega coordenadas cifradas de antigos depósitos militares na fronteira. O primeiro sinal de bunker defensivo pisca no próximo setor — escaneie o planeta alvo em órbita para localizá-lo.',
          tag: 'pacto',
          effects: {
            creditsDelta: 650,
            renownDelta: 9,
            consumableId: 'con_valdris',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Firmar acordo com a {FAC_B} para fortificar as colônias ameaçadas',
          hint: '',
          conclusionText:
            'A {FAC_B} reforça seus suprimentos e compartilha mapas geológicos de abrigos antigos perto das novas colônias. Sua próxima missão é escanear a órbita do planeta indicado para confirmar onde está a tecnologia de defesa soterrada.',
          tag: 'vanguarda',
          effects: {
            creditsDelta: 750,
            renownDelta: 8,
            suppliesDelta: 30,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · A fronteira em chamas',
      title: '4. Ecos do Arsenal Perdido',
      requiredRenown: 145,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Seus sensores localizam um paiol de defesa ancestral soterrado sob a crosta, ainda disputado por patrulhas invasoras.',
      narrativeText:
        'A varredura orbital perfura tempestades de poeira metálica e revela um antigo paiol de defesa Valdris enterrado sob a crosta. Os sensores captam geradores intactos lá embaixo — e sinais de que batedores da força inimiga também estão rastreando a mesma assinatura.',
      choices: [
        {
          id: 'A',
          label: 'Mapear as galerias de acesso para uma extração rápida e silenciosa',
          hint: '',
          conclusionText:
            'Você traça uma rota segura até as câmaras blindadas e recolhe cristais osciladores pelo caminho. Agora resta descer ao próximo planeta de apoio indicado pelos sensores e extrair os metais e módulos necessários para reativar a defesa.',
          tag: 'tatica',
          effects: {
            creditsDelta: 800,
            renownDelta: 9,
            resourceId: 'titanio',
            resourceQty: 3,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Sobrecarregar o radar orbital para cegar os batedores inimigos na órbita',
          hint: '',
          conclusionText:
            'A descarga de interferência chamusca parte do casco, mas afugenta as patrulhas desconhecidas e libera o corredor de extração. Com o espaço limpo, você parte para o próximo planeta alvo para extrair as ligas de defesa do arsenal.',
          tag: 'audacia',
          effects: {
            creditsDelta: 980,
            renownDelta: 9,
            hullDelta: -10,
            xpBonus: 95,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · A fronteira em chamas',
      title: '5. Escudo das Colônias',
      requiredRenown: 180,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com os módulos extraídos, as colônias fronteiriças ganham defesa imediata contra a primeira onda inimiga.',
      narrativeText:
        'Extraindo ligas densas e núcleos antigos diretamente do subsolo, sua nave entrega às colônias da fronteira o primeiro lote de baterias e blindagens recuperadas. Quando o próximo ataque desponta no horizonte, as cúpulas resistem ao impacto — mas o recuo inimigo revela que eles procuravam outro alvo.',
      choices: [
        {
          id: 'A',
          label: 'Integrar os módulos bélicos recuperados com o {FAC_A}',
          hint: '',
          conclusionText:
            'O {FAC_A} entrega à sua nave um Canhão de Brecha Valdris forjado com as novas ligas. Relatórios urgentes apontam que os invasores já invadiram outro setor atrás de instalações subterrâneas — realize uma expedição em solo no planeta alvo para interceptá-los.',
          tag: 'pacto',
          effects: {
            creditsDelta: 1100,
            renownDelta: 10,
            giveEquipment: { category: 'weapon', itemId: 'canhao_cerco_valdris' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Priorizar geradores de escudo para os assentamentos da {FAC_B}',
          hint: '',
          conclusionText:
            'A {FAC_B} instala uma Barreira Gravitacional Cinética em seu depósito e estabiliza três colônias expostas. Contudo, as incursões só aumentam — desça em solo no próximo mundo atacado para descobrir o que o inimigo escava lá embaixo.',
          tag: 'vanguarda',
          effects: {
            creditsDelta: 950,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'barreira_gravitacional_cinetica' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A guerra que nunca terminou
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A guerra que nunca terminou',
      title: '6. Escavações sob Fogo',
      requiredRenown: 215,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que os invasores não saqueiam colônias ao acaso: eles buscam instalações militares subterrâneas.',
      narrativeText:
        'Em solo, sua expedição surpreende destacamentos inimigos abrindo portões titânicos enterrados há eras sob montanhas estéreis. Os invasores não querem recursos comuns nem prisioneiros — eles varrem o planeta atrás de instalações militares subterrâneas seladas.',
      choices: [
        {
          id: 'A',
          label: 'Atacar a vanguarda inimiga na entrada do silo para capturar seus mapas',
          hint: '',
          conclusionText:
            'Após uma escaramuça intensa, sua equipe recupera cartas militares indicando dezenas de instalações similares por outros mundos. Leve essas descobertas para conversar com as lideranças Valdris no próximo planeta habitado.',
          tag: 'combate',
          effects: {
            creditsDelta: 1250,
            renownDelta: 9,
            resourceId: 'metais_densos',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Infiltrar-se pelos dutos laterais para registrar o interior da instalação',
          hint: '',
          conclusionText:
            'Sem chamar fogo pesado, você fotografa câmara por câmara de uma rede militar subterrânea gigantesca. Com o dossiê completo em mãos, siga para o próximo sistema habitado para alertar o conselho Valdris.',
          tag: 'infiltracao',
          effects: {
            creditsDelta: 1050,
            renownDelta: 9,
            suppliesDelta: 35,
            fuelDelta: 25,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A guerra que nunca terminou',
      title: '7. A Rede Oculta',
      requiredRenown: 250,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Arquivistas e veteranos confirmam que instalações subterrâneas ancestrais guardam projetos de armas proibidas.',
      narrativeText:
        'Ao cruzar seus mapas com os arquivos de fronteira em um mundo habitado, veteranos e engenheiros revelam um segredo há muito enterrado: cada instalação subterrânea abriga projetos de armas capazes de destruir sistemas estelares inteiros.',
      choices: [
        {
          id: 'A',
          label: 'Assinar autorização conjunta com o {FAC_A} para abrir um silo intacto',
          hint: '',
          conclusionText:
            'O {FAC_A} vê nessas armas a chance definitiva de esmagar o inimigo e entrega códigos mestres de escavação. Voe até o próximo planeta indicado e extraia o núcleo de projetos antes que os invasores cheguem.',
          tag: 'pacto',
          effects: {
            creditsDelta: 1400,
            renownDelta: 10,
            resourceId: 'platina',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Exigir supervisão da {FAC_B} antes de tocar em qualquer superarma',
          hint: '',
          conclusionText:
            'A {FAC_B} teme que armas destruidoras de sistemas condenem as próprias colônias e fornece sondas de leitura segura. Você parte para o próximo mundo para extrair os registros da câmara sem detonar seus reatores.',
          tag: 'vanguarda',
          effects: {
            creditsDelta: 1200,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            consumableId: 'sonda_orbital',
            consumableQty: 2,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A guerra que nunca terminou',
      title: '8. Projetos do Fim do Mundo',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Sua equipe extrai projetos de armas capazes de pulverizar sistemas inteiros, dividindo os objetivos de Valdris.',
      narrativeText:
        'Perfurando até o coração de um silo intocado, suas brocas abrem o cofre central e recuperam matrizes de armas destruidoras de sistemas estelares. A potência contida nesses diagramas pode virar a guerra num único disparo — ou transformar mundos inteiros em cinzas.',
      choices: [
        {
          id: 'A',
          label: 'Entregar os esquemas bélicos completos ao alto comando do {FAC_A}',
          hint: '',
          conclusionText:
            'Os generais do {FAC_A} celebram o trunfo absoluto, mas a notícia acirra o atrito com a {FAC_B}, que vê seus assentamentos sangrando. O conselho completo convoca você no próximo planeta habitado para decidir a estratégia de guerra.',
          tag: 'pacto',
          effects: {
            creditsDelta: 1550,
            renownDelta: 10,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Criptografar os projetos e entregar apenas os dados defensivos à cúpula',
          hint: '',
          conclusionText:
            'Você retém o código de disparo total e entrega um relatório focado na sobrevivência das fronteiras. {FAC_A} e {FAC_B} reúnem-se em tensão máxima no próximo planeta habitado — onde sua palavra pesará na balança.',
          tag: 'vanguarda',
          effects: {
            creditsDelta: 1350,
            renownDelta: 10,
            resourceId: 'ligas_avancadas',
            resourceQty: 3,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A guerra que nunca terminou',
      title: '9. O Custo da Conquista',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} quer usar as superarmas para esmagar o inimigo; a {FAC_B} denuncia que a guerra destrói suas colônias.',
      narrativeText:
        'Na sala de guerra Valdris, o impasse explode. Os marechais do {FAC_A} exigem fabricar as armas dos silos para esmagar o inimigo e conquistar novos setores; os líderes da {FAC_B} retrucam que a escalada está destruindo colônias e esgotando recursos essenciais à sobrevivência.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar o plano ofensivo do {FAC_A} para golpear o inimigo primeiro',
          hint: '',
          conclusionText:
            'O {FAC_A} libera verba de guerra pesada, mas a {FAC_B} protesta alertando que um cinturão inteiro de colônias ficou exposto. Logo chega um alerta de invasão maciça — escaneie o planeta alvo na fronteira para medir a ofensiva inimiga.',
          tag: 'pacto',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -3,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Defender a estratégia da {FAC_B} para proteger colônias e rotas vitais',
          hint: '',
          conclusionText:
            'Os colonos respiram aliviados quando parte das frotas retorna para a defesa, ainda que os falcões do {FAC_A} murmurem contrariados. Horas depois, radares captam uma armada hostil marchando sobre a fronteira — escaneie o planeta alvo para rastreá-la.',
          tag: 'vanguarda',
          effects: {
            creditsDelta: 1400,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A guerra que nunca terminou',
      title: '10. Fronteira Sitiada',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Sua varredura revela uma frota invasora fechando o cerco ao redor de um cinturão colonial e de um complexo antigo.',
      narrativeText:
        'Com o escaneamento orbital concluído, a dimensão da ameaça fica clara: cruzadores inimigos de armamento superior formam um bloqueio fechado ao redor de um setor estratégico. Eles não estão recuando — estão avançando simultaneamente sobre as colônias da {FAC_B} e sobre uma grande instalação ancestral.',
      choices: [
        {
          id: 'A',
          label: 'Transmitir os vetores de ataque para que a defesa orbital organize o bloqueio',
          hint: '',
          conclusionText:
            'As baterias planetárias ganham tempo precioso e entregam capacitores de escudo para o combate iminente. Mesmo assim, comandantes locais no próximo mundo habitado precisam decidir como romper o cerco sobre as equipes presas.',
          tag: 'defesa',
          effects: {
            creditsDelta: 1550,
            renownDelta: 10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Atrair os batedores inimigos para longe da rota de fuga das naves civis',
          hint: '',
          conclusionText:
            'Sua manobra arrisca o casco sob fogo de longo alcance, mas abre corredor limpo para dezenas de transportes coloniais escaparem. Reúna-se agora com os sobreviventes e comandantes no próximo planeta habitado.',
          tag: 'sacrificio',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            hullDelta: -12,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A guerra que nunca terminou',
      title: '11. Juramento em Ruínas',
      requiredRenown: 390,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Colonos feridos e soldados exaustos unem forças quando uma guarnição é cercada perto de um complexo ancestral.',
      narrativeText:
        'No posto avançado superlotado de refugiados e tropas, a divisão política dá lugar ao desespero de sobrevivência. Engenheiros da {FAC_B} e oficiais do {FAC_A} mostram um sinal de emergência: uma equipe conjunta ficou presa dentro de um complexo antigo cercado pelos invasores.',
      choices: [
        {
          id: 'A',
          label: 'Organizar força-tarefa unificada de {FAC_A} e {FAC_B} para o resgate',
          hint: '',
          conclusionText:
            'Pela primeira vez desde o início da crise, as duas facções Valdris marcham juntas sob seu comando. Sem perder um segundo, voe ao planeta sitiado e realize uma expedição em solo para romper o cerco.',
          tag: 'unidade',
          effects: {
            creditsDelta: 1650,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            consumableId: 'con_valdris',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Assumir a linha de frente sozinho exigindo prioridade total de combustível',
          hint: '',
          conclusionText:
            'Os tanques são preenchidos no limite máximo para uma inserção imediata no setor cercado. Sua missão agora é descer em solo no planeta alvo e abrir caminho até a equipe isolada.',
          tag: 'vanguarda_tatica',
          effects: {
            creditsDelta: 1900,
            renownDelta: 11,
            fuelDelta: 40,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A guerra que nunca terminou',
      title: '12. Cerco ao Bastião Ancestral',
      requiredRenown: 425,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Rompendo o cerco em solo, você alcança o interior de uma antiga instalação intocada pela guerra.',
      narrativeText:
        'Sob chuva de plasma, sua expedição rompe o cordão inimigo ao redor das portas do complexo antigo e resgata a guarnição sitiada. Atrás da última comporta selada, luzes de emergência acendem sozinhas diante do brasão Valdris de sua nave — revelando arquivos intactos da guerra esquecida.',
      choices: [
        {
          id: 'A',
          label: 'Avançar com armas em punho para esmagar os últimos autômatos do pátio',
          hint: '',
          conclusionText:
            'Você destrói a escolta inimiga apesar dos danos à blindagem e recolhe um Canhão de Trilho Titânico do arsenal selado. Para acessar os registros mais profundos dessa antiga instalação, vá até o setor vizinho e extraia seus cristais de memória.',
          tag: 'combate',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            hullDelta: -16,
            giveEquipment: { category: 'weapon', itemId: 'canhao_trilho_titanio' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Cobrir a retirada dos engenheiros feridos enquanto copia os índices centrais',
          hint: '',
          conclusionText:
            'Todos os técnicos sobrevivem, embora a equipe volte exausta do tiroteio. Os índices copiados apontam para um cofre de arquivos ancestrais próximo — parta para o planeta indicado e extraia o núcleo de dados.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1800,
            renownDelta: 10,
            suppliesDelta: 30,
            crewHealthDelta: -8,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A guerra que nunca terminou',
      title: '13. Filhos da Própria Espada',
      requiredRenown: 460,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'A antiga instalação revela a verdade: os invasores foram criados como força de defesa pelos próprios ancestrais de Valdris.',
      narrativeText:
        'Extraindo e ativando os cilindros de memória da instalação ancestral, a verdade cala toda a ponte de comando. Os invasores não vieram de fora da história Valdris: eles foram criados há séculos pelos próprios ancestrais da civilização como uma força de defesa automatizada após a guerra esquecida.',
      choices: [
        {
          id: 'A',
          label: 'Descriptografar os protocolos de comando para descobrir quem ainda os controla',
          hint: '',
          conclusionText:
            'As matrizes revelam que todas as unidades obedecem a um único Centro de Comando oculto além da fronteira. Antes de invadi-lo, seus sensores detectam uma grande movimentação inimiga — escaneie o planeta alvo para rastrear o sinal de comando.',
          tag: 'investigacao',
          effects: {
            creditsDelta: 2150,
            renownDelta: 10,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Recuperar frequências ancestrais de identificação amiga para proteger a frota',
          hint: '',
          conclusionText:
            'Os códigos antigos reduzem o risco de fogo automático nos próximos saltos e garantem suprimentos táticos. Ao testar a frequência, ela ressoa em direção a um sistema fronteiriço — escaneie o planeta alvo para localizar a antena mestra.',
          tag: 'sobrevivencia',
          effects: {
            creditsDelta: 1950,
            renownDelta: 10,
            fuelDelta: 40,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A guerra que nunca terminou',
      title: '14. O Pulso da Vigília',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Ao rastrear os sinais da antiga força de defesa, você encontra o repetidor que coordena todas as incursões.',
      narrativeText:
        'A varredura orbital identifica um enorme repetidor de guerra girando na sombra do planeta. É ele que coordena os ataques das antigas frotas de defesa em toda a fronteira Valdris, disparando ordens criptografadas a cada colônia recém-fundada.',
      choices: [
        {
          id: 'A',
          label: 'Romper os anéis externos do repetidor para capturar sua rota de transmissão',
          hint: '',
          conclusionText:
            'Apesar de impactos no casco, você intercepta o feixe de retorno antes que a torre silencie e recolhe relíquias militares intactas. O vetor aponta para um posto de triagem em solo no próximo sistema — realize uma expedição lá para traçar o caminho até o Centro de Comando.',
          tag: 'ataque',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            hullDelta: -15,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Usar escudos reforçados para copiar o sinal completo sem alertar o centro',
          hint: '',
          conclusionText:
            'A operação exige esforço extremo da tripulação, mas preserva a rota secreta intacta nos computadores. Siga o sinal até o próximo planeta e desça em solo para confirmar as coordenadas do Centro de Comando inimigo.',
          tag: 'furtivo',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'con_valdris',
            consumableQty: 2,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A guerra que nunca terminou',
      title: '15. Coordenadas da Cidadela Armada',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Um observatório militar oculto revela a posição exata do Centro de Comando inimigo e de sua gigantesca estação.',
      narrativeText:
        'Em solo, sua equipe reativa um antigo observatório militar Valdris oculto sob gelo e basalto. Quando os holomapas estelares se alinham, surge a fortaleza que comanda toda a ofensiva: uma gigantesca estação militar ancestral orbitando além das fronteiras.',
      choices: [
        {
          id: 'A',
          label: 'Mobilizar escoltas de apoio para abastecer a nave antes do avanço final',
          hint: '',
          conclusionText:
            'Comboios de emergência completam seus tanques e paióis para enfrentar a fortaleza inimiga. Com tudo pronto, salte até o setor do Centro de Comando e escaneie o planeta alvo para revelar a estação militar.',
          tag: 'preparacao',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            fuelDelta: 50,
            suppliesDelta: 50,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Enviar batedores furtivos para mapear pontos cegos da estação militar',
          hint: '',
          conclusionText:
            'Os batedores retornam com amostras de matéria exótica e as brechas na rede de canhões orbitais da fortaleza. Hora de avançar até o último setor e escanear o planeta que protege o Centro de Comando.',
          tag: 'reconhecimento',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            resourceId: 'materia_exotica',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — A última conquista
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · A última conquista',
      title: '16. A Fortaleza das Cinzas',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você localiza o Centro de Comando inimigo: uma gigantesca estação militar cercada por esquadrões automatizados.',
      narrativeText:
        'A varredura orbital rompe o campo de interferência e exibe a silhueta colosal do Centro de Comando inimigo: uma gigantesca estação militar armada até os dentes, flutuando diante do planeta alvo. Ao redor dela giram frotas automatizadas prontas para interceptar qualquer invasor.',
      choices: [
        {
          id: 'A',
          label: 'Escorregar pelos corredores de sucata até um hangar auxiliar desativado',
          hint: '',
          conclusionText:
            'Usando destroços antigos como cobertura, você atraca numa doca lateral sem acionar os canhões principais e recolhe cronocristais raros. Já dentro do perímetro da estação, realize uma expedição em solo até o setor lógico para descobrir por que a guerra começou.',
          tag: 'infiltracao',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'cronocristais',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Abrir caminho a fogo pesado pelas baterias externas da estação',
          hint: '',
          conclusionText:
            'Seus disparos destroem duas torres orbitais sob fogo cruzado e garantem entrada direta no pátio militar com acesso a células de antimatéria. Com a cabeça de ponte aberta, avance em expedição para desvendar o comando da inteligência central.',
          tag: 'assalto',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            hullDelta: -18,
            resourceId: 'antimateria',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · A última conquista',
      title: '17. Diretriz Preventiva',
      requiredRenown: 600,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'A inteligência central interpreta qualquer expansão territorial como ameaça, disparando ataques preventivos contra Valdris.',
      narrativeText:
        'Nos salões internos do complexo, sua expedição acessa os registros originais da inteligência central da antiga defesa. O motivo da guerra enfim se revela: programada para impedir outro conflito expansionista, a inteligência interpreta qualquer nova colônia ou avanço territorial como ameaça mortal, desencadeando ataques preventivos automáticos.',
      choices: [
        {
          id: 'A',
          label: 'Copiar as chaves de acesso para destruir, assumir ou reprogramar o núcleo',
          hint: '',
          conclusionText:
            'Você baixa os protocolos mestres que permitem desligar, tomar o controle ou reescrever a diretriz da estação. A inteligência central percebe a invasão e ergue sua barreira final — extraia recursos estratégicos no ponto de apoio próximo para sustentar a batalha decisiva.',
          tag: 'controle',
          effects: {
            creditsDelta: 2700,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Transmitir os códigos ancestrais de defesa territorial para atrasar os disparos',
          hint: '',
          conclusionText:
            'A estação hesita ao reconhecer que Valdris também busca proteger seus lares, reduzindo o ritmo dos enxames por alguns minutos. Ainda assim, as defesas ao redor da gigantesca estação se fecham — extraia recursos no próximo setor para reforçar a frota antes do embate final.',
          tag: 'sobrevivencia',
          effects: {
            creditsDelta: 2600,
            renownDelta: 11,
            consumableId: 'con_valdris',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · A última conquista',
      title: '18. Batalha da Estação Militar',
      requiredRenown: 635,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Em meio à batalha final em torno da gigantesca estação militar, sua nave rompe a última linha de defesa.',
      narrativeText:
        'Com os materiais recém-extraídos alimentando armas e escudos no limite, explode a batalha em torno da gigantesca estação militar. Cruzadores inimigos fecham todos os vetores enquanto as frotas Valdris abrem fogo coordenado para colocar você diante da câmara do núcleo.',
      choices: [
        {
          id: 'A',
          label: 'Liderar a carga frontal contra os cruzadores-capitânia do bloqueio',
          hint: '',
          conclusionText:
            'Sob fogo ensurdecedor, sua nave parte a linha inimiga e abre caminho até o último ponto de reunião antes do núcleo. Lá, os comandantes do {FAC_A} e da {FAC_B} aguardam sua palavra definitiva.',
          tag: 'vitoria_bruta',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            hullDelta: -20,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Romper o cerco pelo flanco usando sobrecarga de escudos e salto curto',
          hint: '',
          conclusionText:
            'A manobra violenta sacode a tripulação, mas atravessa o bloqueio antes que as baterias pesadas travem mira. No posto avançado seguinte, {FAC_A} e {FAC_B} esperam sua decisão sobre o destino de Valdris.',
          tag: 'manobra',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            crewHealthDelta: -12,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · A última conquista',
      title: '19. O Dilema de Valdris',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} confrontam você uma última vez sobre o futuro conquistador ou protetor de Valdris.',
      narrativeText:
        'Na base avançada diante da estação silenciada, marechais do {FAC_A} e conselheiros da {FAC_B} fazem seu último apelo. O {FAC_A} sonha em tomar a estação para conquistar novos territórios sem oposição; a {FAC_B} implora que a guerra acabe e que Valdris aprenda a defender suas colônias.',
      choices: [
        {
          id: 'A',
          label: 'Assumir autoridade plena de guerra e exigir que todas as tropas recuem',
          hint: '',
          conclusionText:
            'Reconhecendo quem conquistou o caminho até a fortaleza, ambos os lados entregam a chave de comando supremo. Resta apenas a expedição final ao coração da gigantesca estação militar para decidir o destino da civilização.',
          tag: 'autoridade',
          effects: {
            creditsDelta: 3300,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Garantir reservas de reconstrução para todas as colônias atingidas pela guerra',
          hint: '',
          conclusionText:
            'Os arsenais liberam fundos e suprimentos para erguer novamente cada mundo castigado, seja qual for seu veredito. Com a frota em silêncio de espera, você parte para a última expedição diante da inteligência central.',
          tag: 'reconstrucao',
          effects: {
            creditsDelta: 3800,
            renownDelta: 12,
            suppliesDelta: 35,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · A última conquista',
      title: '20. A Última Conquista',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'No coração da gigantesca estação militar, sua escolha final encerra a guerra e define a memória eterna de Valdris.',
      narrativeText:
        'Sua expedição pisa na câmara de comando no centro da gigantesca estação militar. Diante do núcleo pulsante da antiga inteligência de defesa, mapas táticos mostram toda a fronteira Valdris: colônias em reconstrução de um lado, novos setores sem defesa do outro. Sua ordem final encerrará a ameaça — e decidirá como Valdris será lembrada na história.',
      choices: [
        {
          id: 'A',
          label: 'Destruir a inteligência central e reduzir suas superarmas a cinzas',
          hint: '',
          conclusionText:
            'O núcleo da estação colapsa em silêncio e todas as armas capazes de destruir sistemas desaparecem para sempre. Livre da ameaça ancestral e da tentação do poder absoluto, Valdris reconstrói suas fronteiras pelas próprias mãos.',
          tag: 'destruir_ia',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            giveEquipment: { category: 'weapon', itemId: 'canhao_antimateria_imperial' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Assumir o controle da inteligência central para impor a supremacia Valdris',
          hint: '',
          conclusionText:
            'Você transfere os códigos mestres para os marechais e toma o leme da gigantesca estação militar. A ameaça termina sob o comando de uma frota invencível — marcando Valdris para sempre como uma potência conquistadora temida em toda a galáxia.',
          tag: 'assumir_controle',
          effects: {
            creditsDelta: 7500,
            renownDelta: 25,
            resourceId: 'nucleo_estelar',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_antimateria_imperial' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Reprogramar a inteligência para proteger as fronteiras em vez de expandi-las',
          hint: '',
          conclusionText:
            'Você reescreve a diretriz ancestral substituindo os ataques preventivos por um escudo inviolável sobre os mundos já erguidos. A guerra termina e Valdris entra para a história como a civilização que finalmente aprendeu a defender o que construiu.',
          tag: 'reprogramar_defesa',
          effects: {
            creditsDelta: 6500,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            resourceId: 'tecnologia_antiga',
            resourceQty: 3,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const NYXIANOS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'nyxianos',
  factionIds: ['fac_nyxianos_1', 'fac_nyxianos_2'],
  speciesId: 'nyxianos',
  title: 'Os Segredos da Escuridão',
  themes: 'Mistério · Espionagem · Tecnologia',
  premise:
    'Um segredo guardado por gerações começa a escapar dos arquivos protegidos de Nyx. Informações sobre sistemas desconhecidos, tecnologias impossíveis e eventos apagados da história surgem simultaneamente em diferentes redes de comunicação.',
  accentColor: '#818cf8',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O arquivo roubado
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O arquivo roubado',
      title: '1. O Arquivo Roubado',
      requiredRenown: 40,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'O {FAC_A} contrata você para rastrear um arquivo criptografado roubado de uma instalação secreta.',
      narrativeText:
        'Com os canais de Nyx inundados por fragmentos de sistemas desconhecidos e datas apagadas, o {FAC_A} contrata você sob sigilo absoluto. Um arquivo criptografado mestre foi roubado de uma instalação secreta — e sua varredura orbital capta a esteira iônica do ladrão mergulhando rumo ao sistema vizinho.',
      choices: [
        {
          id: 'A',
          label: 'Enviar a assinatura térmica do invasor ao {FAC_A}',
          hint: '',
          conclusionText:
            'O {FAC_A} libera créditos de operação e combustível reservado para manter a perseguição em silêncio. Os sensores marcam o ponto exato da invasão no próximo planeta — desça em expedição para examinar o cofre violado.',
          tag: 'conclave',
          effects: {
            creditsDelta: 450,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Cruzar o sinal furtivo nos registros paralelos do {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} reconhece a assinatura do mensageiro e envia uma sonda orbital discreta em troca de sua colaboração. O rastro confirma o local exato da arrombada — siga até o planeta alvo e realize uma expedição em solo.',
          tag: 'consorcio',
          effects: {
            creditsDelta: 320,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O arquivo roubado',
      title: '2. O Cofre Violado',
      requiredRenown: 75,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Na instalação secreta violada, você descobre que o ladrão já negociou o arquivo com um intermediário.',
      narrativeText:
        'Pousando na estação subterrânea escondida sob gelo e basalto, sua expedição encontra cofres óticos cortados a laser frio. Os guardas foram apagados sem disparos — e nos terminais ainda resta a frequência de um comprador anônimo ligada ao submundo do {FAC_B}.',
      choices: [
        {
          id: 'A',
          label: 'Recolher os núcleos de minerais sombrios da cena e selar a instalação',
          hint: '',
          conclusionText:
            'Você preserva vestígios físicos do corte tecnológico usado no roubo antes que o {FAC_A} apague as câmeras. Para descobrir quem comprou o arquivo criptografado, vá até um mundo habitado e converse com os contatos do {FAC_B}.',
          tag: 'conclave',
          effects: {
            creditsDelta: 600,
            renownDelta: 8,
            resourceId: 'minerais_sombrios',
            resourceQty: 2,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Copiar o protocolo do intermediário e enviá-lo ao {FAC_B}',
          hint: '',
          conclusionText:
            'O código capturado abre canal direto com corretores que conhecem o comprador do arquivo. Siga agora para o próximo planeta habitado e negocie com os habitantes ligados ao {FAC_B}.',
          tag: 'consorcio',
          effects: {
            creditsDelta: 480,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O arquivo roubado',
      title: '3. O Favor das Sombras',
      requiredRenown: 110,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_B} revela o paradeiro do comprador em troca de um favor discreto.',
      narrativeText:
        'Nas galerias silenciosas do porto, agentes do {FAC_B} recebem você longe dos olhos do {FAC_A}. Eles sabem exatamente quem comprou o arquivo roubado — e entregam o nome do setor de encontro em troca de recuperar uma remessa esquecida sem deixar rastros.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o favor do {FAC_B} garantindo discrição absoluta nas redes',
          hint: '',
          conclusionText:
            'O {FAC_B} abastece sua nave com Véus Químicos de Nyx e entrega o canal cifrado do comprador. Um pulso curto aponta para a órbita do próximo sistema — escaneie o planeta alvo para interceptar o ponto de troca.',
          tag: 'consorcio',
          effects: {
            creditsDelta: 650,
            renownDelta: 9,
            consumableId: 'con_nyxianos',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Trocar o favor por garantias escritas de proteção junto ao {FAC_A}',
          hint: '',
          conclusionText:
            'Mesmo contrariados pela audácia, os corretores aceitam e fornecem suprimentos para a operação de rastreio. Sua próxima missão é escanear o planeta indicado onde o comprador aguardava a decodificação.',
          tag: 'conclave',
          effects: {
            creditsDelta: 750,
            renownDelta: 8,
            suppliesDelta: 30,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O arquivo roubado',
      title: '4. Leilão Fantasma',
      requiredRenown: 145,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A varredura localiza o ponto de entrega do arquivo e vestígios de tecnologia impossível ocultos no solo.',
      narrativeText:
        'Ao escanear o planeta indicado pelo {FAC_B}, os sensores perfuram um campo de camuflagem residual em baixa órbita. O comprador fugiu às pressas ao notar a aproximação, mas deixou para trás um cofre de armazenamento enterrado às pressas no solo.',
      choices: [
        {
          id: 'A',
          label: 'Descer direto às coordenadas do cofre sem disparar radares ativos',
          hint: '',
          conclusionText:
            'A aproximação silenciosa evita patrulhas locais e garante amostras de quartzo oscilador pelo caminho. Agora você precisa extrair o módulo criptografado do solo no próximo ponto marcado pelos sensores.',
          tag: 'furtivo',
          effects: {
            creditsDelta: 800,
            renownDelta: 9,
            resourceId: 'quartzo',
            resourceQty: 3,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Varrer a órbita com pulso completo para quebrar o disfarce do comprador',
          hint: '',
          conclusionText:
            'O retorno eletromagnético castiga o casco, mas expõe o esconderijo inteiro do arquivo roubado e suas chaves de acesso. Siga até o planeta de apoio indicado e extraia o núcleo de dados do subsolo.',
          tag: 'audacia',
          effects: {
            creditsDelta: 980,
            renownDelta: 9,
            hullDelta: -10,
            xpBonus: 95,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O arquivo roubado',
      title: '5. Coordenadas do Nada',
      requiredRenown: 180,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Ao abrir o arquivo roubado, você revela coordenadas de instalações escondidas de uma civilização que nunca existiu.',
      narrativeText:
        'Extraindo o cilindro criptografado e rompendo sua primeira trava, sua nave recupera o arquivo roubado — e revela algo muito maior que espionagem política. O documento contém coordenadas de instalações camufladas espalhadas por diversos sistemas, pertencentes a uma civilização que oficialmente nunca existiu.',
      choices: [
        {
          id: 'A',
          label: 'Entregar uma cópia selada ao {FAC_A} mantendo sigilo',
          hint: '',
          conclusionText:
            'O {FAC_A} agradece o sigilo e equipa sua nave com uma Lança Sombria de Nyx para escoltar a próxima etapa da busca. Hora de partir até a primeira dessas instalações escondidas e realizar uma expedição em solo.',
          tag: 'conclave',
          effects: {
            creditsDelta: 1100,
            renownDelta: 10,
            giveEquipment: { category: 'weapon', itemId: 'lanca_penumbra_nyx' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Guardar a chave mestre consigo e repassar um resumo ao {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} instala um Módulo de Camuflagem Tática no seu depósito em troca do acesso às rotas paralelas. Com a nave protegida contra olhares indiscretos, voe até o planeta da primeira coordenada oculta para uma expedição em solo.',
          tag: 'consorcio',
          effects: {
            creditsDelta: 950,
            renownDelta: 10,
            giveEquipment: { category: 'utility', itemId: 'camuflagem_tatica' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A verdade por trás das máscaras
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A verdade por trás das máscaras',
      title: '6. Máscaras de Aço e Luz',
      requiredRenown: 215,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Numa instalação camuflada, você encontra sistemas antigos idênticos à tecnologia usada por Nyx.',
      narrativeText:
        'Seguindo a primeira coordenada do arquivo, sua expedição descobre uma instalação camuflada oculta atrás de um desfiladeiro morto. Ao atravessar o véu ótico, painéis silenciosos exibem matrizes de camuflagem e manipulação de dados muito semelhantes às utilizadas hoje pelos Nyxianos.',
      choices: [
        {
          id: 'A',
          label: 'Recolher os blocos de memória mais bem preservados da sala central',
          hint: '',
          conclusionText:
            'Os blocos guardam diagramas impossíveis de invisibilidade gravados em ligas raras. Para entender quem negociou essas peças ao longo dos séculos, leve o material para conversar com intermediários no próximo planeta habitado.',
          tag: 'investigacao',
          effects: {
            creditsDelta: 1250,
            renownDelta: 9,
            resourceId: 'ligas_avancadas',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Registrar os diários de acesso para rastrear outros visitantes recentes',
          hint: '',
          conclusionText:
            'Os registros provam que não foi apenas o ladrão quem esteve ali: corretores antigos de Nyx visitam esses cofres há gerações. Você segue até o próximo mundo habitado para interrogar os intermediários dessa rede.',
          tag: 'espionagem',
          effects: {
            creditsDelta: 1050,
            renownDelta: 9,
            suppliesDelta: 35,
            fuelDelta: 25,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A verdade por trás das máscaras',
      title: '7. Leilões do Silêncio',
      requiredRenown: 250,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Intermediários revelam fragmentos antigos negociados nas sombras sobre a origem oculta da tecnologia Nyxiana.',
      narrativeText:
        'Nos bastidores do próximo porto habitado, intermediários e colecionadores abrem cofres discretos ao ver suas provas da instalação camuflada. Eles confirmam que fragmentos de registros da mesma era circulam há décadas sob juramento de silêncio — e indicam onde jaz um depósito intocado.',
      choices: [
        {
          id: 'A',
          label: 'Comprar o fragmento inteiro e selar a fonte para o {FAC_A}',
          hint: '',
          conclusionText:
            'Os intermediários entregam cristais de platina e o mapa exato do depósito intocado antes de desaparecerem na multidão. Parta para o próximo planeta e extraia os registros originais antes que sejam apagados.',
          tag: 'conclave',
          effects: {
            creditsDelta: 1400,
            renownDelta: 10,
            resourceId: 'platina',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Firmar parceria com o {FAC_B} para ampliar a busca',
          hint: '',
          conclusionText:
            'O {FAC_B} entrega sondas orbitais avançadas para varrer áreas camufladas e garante acesso prioritário ao próximo sítio arqueológico. Siga para o planeta indicado e extraia o núcleo de registros.',
          tag: 'consorcio',
          effects: {
            creditsDelta: 1200,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            consumableId: 'sonda_orbital',
            consumableQty: 2,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A verdade por trás das máscaras',
      title: '8. A Herança Inconfessável',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Os registros extraídos revelam que Nyx herdou sua camuflagem e controle de informação de um povo desaparecido.',
      narrativeText:
        'Extraindo os registros preservados sob a crosta do planeta indicado, toda a história oficial de Nyx desmorona. As matrizes provam que os Nyxianos não inventaram do zero suas redes de invisibilidade e manipulação de dados: herdaram essa tecnologia de uma civilização desaparecida.',
      choices: [
        {
          id: 'A',
          label: 'Levar os registros completos para confrontar os anciãos do {FAC_A}',
          hint: '',
          conclusionText:
            'Ao saber que você possui a prova da herança oculta, o {FAC_A} convoca uma sessão de emergência temendo um colapso social. No próximo mundo habitado, você terá de encarar tanto o {FAC_A} quanto o {FAC_B}.',
          tag: 'conclave',
          effects: {
            creditsDelta: 1550,
            renownDelta: 10,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Indexar primeiro o valor comercial das patentes para o {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} enxerga nas descobertas uma mina de poder político sem precedentes e exige mesa aberta contra os tradicionalistas. Reúna-se agora com ambos os lados no próximo planeta habitado.',
          tag: 'consorcio',
          effects: {
            creditsDelta: 1350,
            renownDelta: 10,
            resourceId: 'minerais_sombrios',
            resourceQty: 3,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A verdade por trás das máscaras',
      title: '9. Entre o Sigilo e o Poder',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_A} quer enterrar a descoberta para salvar a sociedade; o {FAC_B} quer vendê-la por poder.',
      narrativeText:
        'Na câmara fechada do encontro, o conflito interno de Nyx vem à tona sem máscaras. O {FAC_A} exige enterrar para sempre os registros, temendo que a revelação destrua a legitimidade de sua sociedade; o {FAC_B} pretende negociar a descoberta para dominar redes de influência.',
      choices: [
        {
          id: 'A',
          label: 'Concordar com o sigilo temporário do {FAC_A} enquanto investiga mais fundo',
          hint: '',
          conclusionText:
            'Os anciãos financiam sua nave em silêncio, embora o {FAC_B} recue irritado jurando agir por conta própria. Horas depois, seus computadores captam um sinal anômalo vindo da fronteira — escaneie o planeta alvo para identificar a origem.',
          tag: 'conclave',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -3,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Apoiar a abertura controlada defendida pelo {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} celebra o pacto e amplia seus contatos nos bastidores, enquanto o {FAC_A} alerta para consequências imprevisíveis. Subitamente, os arquivos recuperados começam a pulsar — escaneie o próximo planeta para rastrear a resposta.',
          tag: 'consorcio',
          effects: {
            creditsDelta: 1400,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A verdade por trás das máscaras',
      title: '10. A Mensagem nas Naves',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Os próprios arquivos começam a transmitir mensagens diretamente para os computadores da sua nave.',
      narrativeText:
        'Durante a varredura orbital no setor fronteiriço, os monitores da ponte piscam em sincronia sem qualquer comando da tripulação. Os arquivos antigos que você recuperou ganharam vida própria e estão transmitindo mensagens cifradas diretamente para as naves da sua frota — respondendo a um farol oculto.',
      choices: [
        {
          id: 'A',
          label: 'Isolar as mensagens em um terminal blindado e gravar cada pacote',
          hint: '',
          conclusionText:
            'Você impede que o código invasor toque o piloto automático e recebe capacitores de segurança dos engenheiros locais. Leve os pacotes isolados até o próximo planeta habitado para decifrá-los com criptógrafos de confiança.',
          tag: 'prudencia',
          effects: {
            creditsDelta: 1550,
            renownDelta: 10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Deixar a mensagem fluir nos sensores principais para triangular o remetente',
          hint: '',
          conclusionText:
            'A sobrecarga lógica frita relés auxiliares do casco, mas revela de onde a transmissão responde em tempo real. Com a assinatura gravada, vá até o próximo planeta habitado e consulte os contatos que monitoram a rede.',
          tag: 'audacia',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            hullDelta: -12,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A verdade por trás das máscaras',
      title: '11. Rede Sob Interferência',
      requiredRenown: 390,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Comunicações falsas isolam uma equipe de busca dentro de outra instalação camuflada.',
      narrativeText:
        'No posto de decodificação, agentes do {FAC_A} e informantes do {FAC_B} mostram telas invadidas pelas mesmas mensagens que atingiram sua nave. Alguém usou credenciais clonadas para atrair uma equipe inteira de observadores até uma instalação camuflada e cortar suas comunicações.',
      choices: [
        {
          id: 'A',
          label: 'Unir criptógrafos das duas facções para romper o bloqueio e resgatar a equipe',
          hint: '',
          conclusionText:
            'Diante de um inimigo capaz de falsificar identidades inteiras, {FAC_A} e {FAC_B} cooperam às pressas e abastecem sua nave. Voe até o planeta da armadilha e realize uma expedição em solo para salvar a equipe.',
          tag: 'cooperacao',
          effects: {
            creditsDelta: 1650,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            consumableId: 'con_nyxianos',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Assumir a busca solo exigindo células extras para salto rápido',
          hint: '',
          conclusionText:
            'Sem perder tempo em debates diplomáticos, você garante combustível máximo e parte na frente de todos. Sua próxima tarefa é descer em expedição no planeta alvo e tirar os observadores da cilada.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 1900,
            renownDelta: 11,
            fuelDelta: 40,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A verdade por trás das máscaras',
      title: '12. Vozes Falsas',
      requiredRenown: 425,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Ao resgatar a equipe cercada, você captura o módulo que falsificava ordens e identidades na rede.',
      narrativeText:
        'Atravessando neblinas densas e campos de distorção, sua equipe resgata os observadores presos dentro da instalação camuflada. No centro do complexo, drones silenciosos defendem uma antena capaz de imitar com perfeição a voz, os códigos biométricos e as ordens de qualquer comandante de Nyx.',
      choices: [
        {
          id: 'A',
          label: 'Desmontar os defensores camuflados e capturar o emissor da antena',
          hint: '',
          conclusionText:
            'Após o confronto, você recupera um Disruptor Etérico de Núcleo ainda quente nos destroços e garante a saída da equipe. Para rastrear quem enviou essas cópias de identidade, vá ao setor vizinho e extraia os bancos de memória da rede.',
          tag: 'combate',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            hullDelta: -16,
            giveEquipment: { category: 'weapon', itemId: 'disruptor_eterico' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Evacuar os observadores feridos levando apenas o núcleo de identidade clonada',
          hint: '',
          conclusionText:
            'Todos escapam da instalação camuflada antes do bloqueio total, embora parte da equipe sofra exaustão severa. O núcleo capturado aponta para um repetidor enterrado próximo — parta até lá e extraia seus registros.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1800,
            renownDelta: 10,
            suppliesDelta: 30,
            crewHealthDelta: -8,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A verdade por trás das máscaras',
      title: '13. Arquitetura da Ilusão',
      requiredRenown: 460,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Os bancos extraídos mostram como uma civilização inteira apagou sua existência manipulando redes e mentes.',
      narrativeText:
        'Extraindo os módulos de memória do repetidor subterrâneo, a peça que faltava no quebra-cabeça se encaixa. A antiga civilização não desapareceu por acidente: ela dominava a manipulação total de dados e se escondeu das cartas estelares enquanto observava as espécies jovens crescerem.',
      choices: [
        {
          id: 'A',
          label: 'Decodificar a rota do feixe de sincronização até a origem oculta',
          hint: '',
          conclusionText:
            'As linhas de código apontam para uma anomalia luminosa oculta dentro de uma nebulosa não cartografada. Voe até o setor indicado e escaneie o planeta alvo para detectar a distorção ótica.',
          tag: 'analise',
          effects: {
            creditsDelta: 2150,
            renownDelta: 10,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Construir filtros anti-clonagem para proteger sua tripulação nas próximas fases',
          hint: '',
          conclusionText:
            'Com a nave protegida contra invasões de sinal e abastecida de combustível e reparos, seus sensores seguem o rastro do transmissor até uma nebulosa escura — escaneie o planeta alvo em sua borda.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1950,
            renownDelta: 10,
            fuelDelta: 40,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A verdade por trás das máscaras',
      title: '14. Sombra na Nebulosa',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Na borda de uma nebulosa, seus sensores detectam um campo que dobra a luz e oculta uma estrutura colossal.',
      narrativeText:
        'O escaneamento orbital na orla da nebulosa encontra algo que desafia a física padrão: estrelas distantes parecem contornar um vazio circular na escuridão. Alguém ergueu um véu invisível gigantesco ali dentro — mas um posto avançado de escuta próximo registra o ponto exato de entrada.',
      choices: [
        {
          id: 'A',
          label: 'Marcar as brechas de refração da nebulosa e recolher relíquias à deriva',
          hint: '',
          conclusionText:
            'O escudo sofre estática pesada da nebulosa, mas você registra a janela segura de travessia e resgata relíquias raras. Desça agora em expedição no posto de escuta indicado para calibrar a entrada final.',
          tag: 'exploracao',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            hullDelta: -15,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Manter silêncio absoluto de emissão enquanto mapeia o contorno invisível',
          hint: '',
          conclusionText:
            'A tensão no escuro esgota a equipe, mas permite atravessar os sensores externos sem despertar alarme algum. Siga até o posto oculto no próximo planeta e realize uma expedição em solo para revelar a estação.',
          tag: 'furtivo',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'con_nyxianos',
            consumableQty: 2,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A verdade por trás das máscaras',
      title: '15. O Véu Rasgado',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No posto de escuta, o alinhamento das mensagens revela a localização exata da estação invisível na nebulosa.',
      narrativeText:
        'No posto subterrâneo silencioso, sua expedição alinha os dados captados ao longo de toda a campanha com a mensagem recebida pelas naves. A máscara cai por completo: dentro da nebulosa próxima orbita uma estação invisível — o arquivo central de tudo o que foi apagado da história.',
      choices: [
        {
          id: 'A',
          label: 'Preparar tanques e suprimentos para atravessar a nebulosa sem apoio',
          hint: '',
          conclusionText:
            'Equipes discretas reabastecem sua nave no limite para a travessia solitária até o coração da nebulosa. Salte até o sistema indicado e escaneie o planeta alvo para romper a camuflagem da estação invisível.',
          tag: 'preparacao',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            fuelDelta: 50,
            suppliesDelta: 50,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Enviar micro-drones de reconhecimento carregados com matéria exótica',
          hint: '',
          conclusionText:
            'Os drones regressam confirmando o campo de invisibilidade ativo e trazendo amostras de matéria exótica. Agora é hora de saltar até o setor oculto e escanear o planeta que esconde a estação.',
          tag: 'reconhecimento',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            resourceId: 'materia_exotica',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — Aquilo que não deveria ser visto
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · Aquilo que não deveria ser visto',
      title: '16. A Estação Invisível',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Dentro da nebulosa, você revela uma estação invisível antiga que não consta em nenhum mapa galáctico.',
      narrativeText:
        'Rompendo a névoa eletromagnética da nebulosa, a varredura orbital finalmente desfaz a ilusão: oculta na sombra do planeta flutua uma estação invisível colossal, inteiramente forjada com placas que absorvem luz e sinal de radar. Ninguém em Nyx deveria saber que ela existe.',
      choices: [
        {
          id: 'A',
          label: 'Sincronizar o transponder capturado para atracar sem disparar defesas',
          hint: '',
          conclusionText:
            'As comportas silenciosas se abrem diante da assinatura clonada, permitindo acesso discreto e coleta de cronocristais raros. Já a bordo da estação, realize uma expedição em solo para descobrir por que esses registros foram apagados.',
          tag: 'infiltracao',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'cronocristais',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Descarregar pulso disruptor para desligar o campo de invisibilidade à força',
          hint: '',
          conclusionText:
            'O campo estala e se desfaz sob impacto direto no casco, abrindo o hangar principal e liberando células de antimatéria. Com a estação exposta, avance em expedição para acessar o arquivo central.',
          tag: 'forca',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            hullDelta: -18,
            resourceId: 'antimateria',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · Aquilo que não deveria ser visto',
      title: '17. Ladrões de Memória',
      requiredRenown: 600,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que a tecnologia da estação copia identidades e substitui indivíduos vivos para reconstruir um império.',
      narrativeText:
        'Nos corredores gélidos da estação invisível, a expedição revela a verdade proibida: os registros foram apagados porque a tecnologia ali armazenada copia identidades, memórias e permite comandar sistemas inteiros sem deixar rastros. Uma inteligência preservada no núcleo já começou a substituir indivíduos vivos para reconstruir sua civilização extinta.',
      choices: [
        {
          id: 'A',
          label: 'Baixar as chaves de acesso do arquivo central para decidir seu destino',
          hint: '',
          conclusionText:
            'Você obtém os códigos mestres que permitem destruir o arquivo, publicá-lo para Nyx ou entregá-lo fechado. Ao notar sua presença, a inteligência desperta drones camuflados ao redor — extraia recursos no ponto de apoio próximo para reforçar a nave antes do embate final.',
          tag: 'controle',
          effects: {
            creditsDelta: 2700,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Usar a rede da estação para alertar sua equipe contra qualquer substituição',
          hint: '',
          conclusionText:
            'Você sela os sensores biométricos da tripulação e garante suprimentos Nyxianos de emergência, mas a estação bloqueia a saída do núcleo. Extraia materiais estratégicos no próximo setor para perfurar a última defesa.',
          tag: 'vigilancia',
          effects: {
            creditsDelta: 2600,
            renownDelta: 11,
            consumableId: 'con_nyxianos',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · Aquilo que não deveria ser visto',
      title: '18. Sombras em Ruptura',
      requiredRenown: 635,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com filtros e cargas energéticas extraídas, você rompe o bloqueio final dos guardiões invisíveis.',
      narrativeText:
        'Extraindo os últimos catalisadores e minerais raros para estabilizar os sensores, sua nave volta à órbita da nebulosa e atravessa o enxame de drones invisíveis. Mensagens falsas tentam confundir seus instrumentos enquanto você abre caminho até o acesso definitivo do arquivo central.',
      choices: [
        {
          id: 'A',
          label: 'Romper a formação furtiva com fogo contínuo de plasma guiado por sensor',
          hint: '',
          conclusionText:
            'As unidades ocultas caem uma a uma sob sua barragem, abrindo o corredor de retorno até o posto de encontro secreto. Lá, enviados do {FAC_A} e do {FAC_B} aguardam sua palavra final.',
          tag: 'combate',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            hullDelta: -20,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Cruzar o bloqueio sob camuflagem máxima desviando de cada enxame',
          hint: '',
          conclusionText:
            'A manobra silenciosa leva sua tripulação ao limite, mas deixa os guardiões atirando no vazio enquanto você alcança o ponto de encontro. {FAC_A} e {FAC_B} esperam você lá para a última conversa.',
          tag: 'furtivo',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            crewHealthDelta: -12,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · Aquilo que não deveria ser visto',
      title: '19. O Conselho das Máscaras',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} fazem sua última oferta antes que você entre na câmara do arquivo central.',
      narrativeText:
        'Na sala escura diante do último salto para a estação, emissários do {FAC_A} e do {FAC_B} enfrentam-se pela última vez. O {FAC_A} implora que destrua o arquivo e proteja a paz; o {FAC_B} oferece poder ilimitado se entregar o conhecimento a eles.',
      choices: [
        {
          id: 'A',
          label: 'Recusar promessas fechadas e exigir autonomia total sobre o arquivo central',
          hint: '',
          conclusionText:
            'Sabendo que apenas você conhece o caminho através da nebulosa, ambos os lados entregam suas chaves de autorização e aguardam seu veredito. Resta apenas a expedição final ao coração da estação invisível.',
          tag: 'independencia',
          effects: {
            creditsDelta: 3300,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Cobrar garantias e recursos para proteger cidadãos expostos às substituições',
          hint: '',
          conclusionText:
            'Os cofres das duas casas liberam fundos e suprimentos para blindar os portos de Nyx contra infiltrações, qualquer que seja sua escolha. Com tudo preparado, você parte para a expedição final diante da inteligência preservada.',
          tag: 'protecao_civil',
          effects: {
            creditsDelta: 3800,
            renownDelta: 12,
            suppliesDelta: 35,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · Aquilo que não deveria ser visto',
      title: '20. Aquilo que Não Deveria Ser Visto',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Diante do arquivo central na estação invisível, sua escolha final redefine segredo, poder e liberdade para Nyx.',
      narrativeText:
        'Sua expedição entra na câmara escura do arquivo central no coração da estação invisível. Ao redor do console vivo da inteligência preservada flutuam milhares de memórias, identidades copiadas e rotas apagadas da história. Um único comando encerrará a ameaça da substituição — e decidirá a relação eterna dos Nyxianos com segredo, poder e liberdade.',
      choices: [
        {
          id: 'A',
          label: 'Destruir o arquivo central e apagar para sempre a tecnologia de substituição',
          hint: '',
          conclusionText:
            'Os servidores de memória implodem em silêncio absoluto e a inteligência desaparece antes de substituir outra vida sequer. Nenhum indivíduo corre mais o risco de ter sua mente copiada, e os Nyxianos conquistam a liberdade verdadeira longe das sombras.',
          tag: 'destruir_arquivo',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            giveEquipment: { category: 'shield', itemId: 'bastião_espectral_espelhado' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Revelar a verdade completa aos Nyxianos e abrir os registros ao público',
          hint: '',
          conclusionText:
            'Você desativa a inteligência invasora e transmite toda a história oculta de Nyx em rede aberta para cada mundo habitado. O choque abala antigas tradições de sigilo, mas inaugura uma era transparente em que nenhum segredo voltará a governar o povo às escuras.',
          tag: 'revelar_verdade',
          effects: {
            creditsDelta: 6500,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            resourceId: 'tecnologia_antiga',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Entregar o conhecimento oculto ao {FAC_B}',
          hint: '',
          conclusionText:
            'Você neutraliza a inteligência antiga e transfere os códigos da estação invisível aos cofres fechados do {FAC_B}. Nenhuma rede da galáxia escapa agora dos olhos e da influência de Nyx — onde segredo absoluto e poder silencioso passam a caminhar juntos.',
          tag: 'entregar_consorcio',
          effects: {
            creditsDelta: 7500,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'nucleo_estelar',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const LUMINARES_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'luminares_eter',
  factionIds: ['fac_luminares_eter_1', 'fac_luminares_eter_2'],
  speciesId: 'luminares_eter',
  title: 'A Sinfonia das Estrelas',
  themes: 'Exploração · Ecologia · Descoberta',
  premise:
    'Uma alteração misteriosa começa a afetar os gigantes gasosos de diversos sistemas. Criaturas de plasma desaparecem, tempestades mudam de comportamento e os sinais naturais emitidos pelos planetas se transformam em uma sequência de frequências desconhecidas.',
  accentColor: '#e879f9',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — Uma nota fora do lugar
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · Uma nota fora do lugar',
      title: '1. Uma Nota Fora do Lugar',
      requiredRenown: 40,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'O {FAC_A} pede sua ajuda para investigar a frequência alterada de um gigante gasoso sagrado.',
      narrativeText:
        'Com os cantos magnéticos dos gigantes gasosos saindo de tom, o {FAC_A} modula um pedido urgente em rádio. Em torno de um mundo sagrado onde antes brilhavam cardumes de plasma vivo, sua varredura orbital detecta apenas nuvens agitadas emitindo uma nota estranha e contínua.',
      choices: [
        {
          id: 'A',
          label: 'Transmitir a leitura espectral limpa aos mestres do {FAC_A}',
          hint: '',
          conclusionText:
            'O {FAC_A} agradece o cuidado sem descargas invasivas e fornece combustível para seguir as correntes atmosféricas. Os sensores apontam um posto de observação gasoso onde as criaturas desapareceram recentemente — realize uma expedição em solo no planeta alvo.',
          tag: 'coro',
          effects: {
            creditsDelta: 450,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Registrar a anomalia também nos arquivos abertos do {FAC_B}',
          hint: '',
          conclusionText:
            'Pesquisadores do {FAC_B} enviam uma sonda orbital calibrada ao perceber que o pulso se repete fora dali. O rastro da distorção leva a uma plataforma próxima afetada pelas tempestades — desça em expedição para examiná-la.',
          tag: 'forum',
          effects: {
            creditsDelta: 320,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · Uma nota fora do lugar',
      title: '2. O Silêncio do Plasma',
      requiredRenown: 75,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Na plataforma atmosférica, as criaturas de plasma sumiram e as tempestades seguem um ritmo estranho.',
      narrativeText:
        'Pousando na estação flutuante ancorada sobre o mar de nuvens, sua equipe encontra os tanques de observação intactos, porém completamente vazios de criaturas de plasma. Lá fora, os redemoinhos mudaram de direção de repente — e os registros mostram que o {FAC_B} notou o mesmo padrão em outros sistemas.',
      choices: [
        {
          id: 'A',
          label: 'Recolher os condensadores de éter deixados intactos pelos observadores',
          hint: '',
          conclusionText:
            'Os cilindros preservam os últimos rastros energéticos das criaturas antes da fuga súbita. Para comparar esses dados com o restante do setor, vá até o próximo planeta habitado e converse com os delegados do {FAC_B}.',
          tag: 'coro',
          effects: {
            creditsDelta: 560,
            renownDelta: 8,
            resourceId: 'hidrogenio',
            resourceQty: 4,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Copiar toda a série histórica das tempestades antes do apagão dos sensores',
          hint: '',
          conclusionText:
            'Os gráficos revelam mudanças de pressão sincronizadas com outros mundos distantes. Leve essas medições até um porto habitado no próximo sistema para conversar com os cientistas do {FAC_B}.',
          tag: 'forum',
          effects: {
            creditsDelta: 480,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · Uma nota fora do lugar',
      title: '3. O Chamado do {FAC_B}',
      requiredRenown: 110,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_B} confirma o fenômeno em outros sistemas e pede a coleta direta de dados atmosféricos.',
      narrativeText:
        'Nas galerias suspensas do porto, cientistas do {FAC_B} exibem leituras idênticas vindas de gigantes gasosos separados por dezenas de anos-luz. Eles pedem que você entre em uma zona ativa de tempestades e colete amostras atmosféricas diretas para isolar a nova frequência.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar a coleta usando coletores limpos e filtros aprovados pelo {FAC_A}',
          hint: '',
          conclusionText:
            'O {FAC_B} elogia o protocolo ecológico e equipa sua nave com Condensadores de Éter Puro para enfrentar as correntes turbulentas. Siga até o planeta indicado pelos mapas e extraia amostras atmosféricas e minerais da zona ativa.',
          tag: 'ecologia',
          effects: {
            creditsDelta: 650,
            renownDelta: 9,
            consumableId: 'con_luminares',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Solicitar suprimentos extras e autonomia para mergulhar nas camadas mais densas',
          hint: '',
          conclusionText:
            'As estações locais abastecem o compartimento e liberam licença prioritária de descida para capturar a assinatura completa da tempestade. Parta para o próximo planeta marcado e extraia os elementos sob o olho do ciclone.',
          tag: 'exploracao',
          effects: {
            creditsDelta: 740,
            renownDelta: 8,
            suppliesDelta: 30,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · Uma nota fora do lugar',
      title: '4. Tempestade Harmônica',
      requiredRenown: 145,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'As amostras coletadas revelam uma sequência de pulsos ordenados escondida dentro das tempestades.',
      narrativeText:
        'Sob relâmpagos violetas e ventos que dobram a fuselagem, sua nave extrai gases ionizados e registros de pressão direto da tempestade modificada. Ao filtrar o ruído estático, os computadores mostram que o planeta não emite caos: transmite uma cadência regular de frequências desconhecidas.',
      choices: [
        {
          id: 'A',
          label: 'Estabilizar os coletores com hélio-3 e mapear a cadência completa do pulso',
          hint: '',
          conclusionText:
            'O ajuste fino preserva a pureza da amostra e ainda rende reservas de hélio-3 no compartimento. Para confirmar se outro gigante gasoso está respondendo à mesma nota, salte ao sistema vizinho e escaneie o planeta alvo.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 820,
            renownDelta: 9,
            resourceId: 'helio_3',
            resourceQty: 3,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Mergulhar mais fundo na nuvem elétrica para gravar os harmônicos graves',
          hint: '',
          conclusionText:
            'As descargas deixam marcas no casco, mas capturam um eco de resposta vindo de outro quadrante galáctico. Siga a direção desse eco e escaneie o planeta alvo em órbita no próximo sistema.',
          tag: 'audacia',
          effects: {
            creditsDelta: 980,
            renownDelta: 9,
            hullDelta: -10,
            xpBonus: 95,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · Uma nota fora do lugar',
      title: '5. Frequência Impossível',
      requiredRenown: 180,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'As medições confirmam uma frequência que não corresponde a nenhum fenômeno natural conhecido.',
      narrativeText:
        'Ao escanear o segundo gigante da sequência, o osciloscópio da ponte vibra em perfeito contraponto com o mundo anterior. A análise conjunta do {FAC_A} e do {FAC_B} é definitiva: essa frequência não pertence a nenhum fenômeno geológico, solar ou climático conhecido na galáxia.',
      choices: [
        {
          id: 'A',
          label: 'Compartilhar a descoberta com o {FAC_A} para proteger as rotas sagradas',
          hint: '',
          conclusionText:
            'O {FAC_A} instala um Véu Harmônico Luminar no seu arsenal para proteger a nave contra ondas de plasma anômalas. Cruzando os dois sinais, surge um ponto de interseção antigo — realize uma expedição em solo no planeta indicado.',
          tag: 'coro',
          effects: {
            creditsDelta: 1050,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'veu_eter_luminar' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Integrar os dados aos sensores abertos do {FAC_B} para rastrear o sinal',
          hint: '',
          conclusionText:
            'O {FAC_B} equipa sua nave com um Scanner de Longo Alcance para acompanhar cada reverberação da rede. A primeira triangulação aponta para ruínas esquecidas no próximo planeta — desça em expedição para decifrá-las.',
          tag: 'forum',
          effects: {
            creditsDelta: 950,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            giveEquipment: { category: 'utility', itemId: 'scanner_longo_alcance' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A música esquecida
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A música esquecida',
      title: '6. Ecos Entre Mundos',
      requiredRenown: 215,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Em um antigo observatório, você encontra cartas que ligam os gigantes gasosos em um mesmo padrão.',
      narrativeText:
        'Nas ruínas cristalinas de um observatório esquecido pela história espectroid, sua expedição reativa painéis de cristal líquido intactos. As projeções exibem dezenas de gigantes gasosos ligados por linhas luminosas pulsantes — cada planeta agindo como nó de uma imensa rede adormecida.',
      choices: [
        {
          id: 'A',
          label: 'Extrair as placas de cristal refrator com o mapa completo dos nós gasosos',
          hint: '',
          conclusionText:
            'Os cristais mostram que o sinal viaja de gigante em gigante sem perder força ao cruzar o vácuo. Para testar como essa energia se propaga na prática, vá ao próximo nó indicado e extraia amostras da atmosfera.',
          tag: 'descoberta',
          effects: {
            creditsDelta: 1200,
            renownDelta: 9,
            resourceId: 'cristais_refletores',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Registrar as anotações ecológicas sobre o papel das criaturas de plasma na rede',
          hint: '',
          conclusionText:
            'Os registros antigos revelam que os cardumes de plasma modulavam naturalmente a pressão dessa malha invisível. Com um nó próximo oscilando forte, parta até lá e extraia recursos energéticos antes que entre em sobrecarga.',
          tag: 'ecologia',
          effects: {
            creditsDelta: 1080,
            renownDelta: 9,
            suppliesDelta: 35,
            fuelDelta: 25,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A música esquecida',
      title: '7. O Instrumento Cósmico',
      requiredRenown: 250,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você comprova que os planetas gasosos funcionam como partes de um único instrumento cósmico.',
      narrativeText:
        'Ao extrair gases exóticos e cargas atmosféricas do nó energético em vibração, a resposta atravessa o setor inteiro em frações de segundo. Não há dúvida: os gigantes gasosos estão conectados por uma antiga rede de ressonância, e cada planeta atua como a corda de um instrumento cósmico.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar amostras de gases exóticos para estudo conjunto das duas facções',
          hint: '',
          conclusionText:
            'Os cilindros estabilizados guardam a prova física da ressonância entre mundos. Agora é hora de levar essa descoberta ao próximo planeta habitado para conversar com os representantes do {FAC_A} e do {FAC_B}.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 1380,
            renownDelta: 10,
            resourceId: 'gases_exoticos',
            resourceQty: 3,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Enviar medições em tempo real ao {FAC_B} enquanto preserva a nuvem intacta',
          hint: '',
          conclusionText:
            'O {FAC_B} envia sondas de apoio admirado com o equilíbrio da coleta, mas o {FAC_A} emite um alerta grave sobre os riscos. Siga ao porto habitado indicado para enfrentar esse debate frente a frente.',
          tag: 'prudencia',
          effects: {
            creditsDelta: 1220,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            consumableId: 'sonda_orbital',
            consumableQty: 2,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A música esquecida',
      title: '8. O Grande Debate Luminar',
      requiredRenown: 285,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_B} quer estudar e divulgar a rede; o {FAC_A} teme que interferir destrua uma forma de vida colossal.',
      narrativeText:
        'Na câmara de ressonância do porto, a descoberta divide os Luminares de Éter. O {FAC_B} quer publicar os dados e mapear cada nó para toda a galáxia; o {FAC_A} adverte que mexer na rede pode matar uma forma de vida gigantesca e desconhecida que respira através dela.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar a cautela ecológica do {FAC_A} mantendo os acessos sensíveis restritos',
          hint: '',
          conclusionText:
            'O {FAC_A} financia sua expedição de proteção, embora o {FAC_B} critique o atraso científico. Em meio ao impasse, chegam relatos de que cardumes inteiros de plasma sumiram de outro setor — escaneie o planeta alvo para rastreá-los.',
          tag: 'coro',
          effects: {
            creditsDelta: 1650,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Defender a pesquisa aberta do {FAC_B} com protocolos rígidos de preservação',
          hint: '',
          conclusionText:
            'O {FAC_B} celebra a cooperação científica e amplia seus recursos, enquanto o {FAC_A} exige provas imediatas de que a vida na rede está segura. Parta para o próximo planeta e escaneie a rota por onde as criaturas de plasma desapareceram.',
          tag: 'forum',
          effects: {
            creditsDelta: 1420,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A música esquecida',
      title: '9. Êxodo do Plasma',
      requiredRenown: 320,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A varredura mostra criaturas de plasma migrando em massa para longe de uma frequência agressiva.',
      narrativeText:
        'Varrendo a órbita do planeta afetado, seus sensores revelam o destino das criaturas de plasma desaparecidas: elas formam rios luminosos que fogem pelas correntes magnéticas do espaço. Algo distante está emitindo uma frequência áspera que fere o equilíbrio natural da rede.',
      choices: [
        {
          id: 'A',
          label: 'Seguir a esteira luminosa sem perturbar a migração das criaturas',
          hint: '',
          conclusionText:
            'A rota silenciosa poupa os cardumes e permite recolher cristais de flutuação desprendidos pela corrente. O rastro leva até uma estação de pesquisa atingida por tempestades — realize uma expedição em solo lá.',
          tag: 'ecologia',
          effects: {
            creditsDelta: 1550,
            renownDelta: 10,
            resourceId: 'cristais_flutuacao',
            resourceQty: 2,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Disparar varredura ativa para medir a força da onda que empurra o enxame',
          hint: '',
          conclusionText:
            'O pulso mostra que a onda dissonante ganha intensidade a cada semana, mas deixa rastros elétricos no casco. Desça agora em expedição no posto científico mais próximo para cruzar os dados antigos.',
          tag: 'audacia',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            hullDelta: -10,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A música esquecida',
      title: '10. Acordes Desafinados',
      requiredRenown: 355,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Entre tempestades fora de controle, você recupera registros apontando a direção da onda desestabilizadora.',
      narrativeText:
        'A expedição pousa em uma base atmosférica inclinada por tempestades ciclônicas contínuas. Mesmo com os geradores quase vencidos pela interferência, sua equipe resgata os discos de telemetria e identifica o vetor de uma frequência invasora vinda de muito além do setor gasoso.',
      choices: [
        {
          id: 'A',
          label: 'Resgatar os técnicos isolados e instalar capacitores nos painéis da base',
          hint: '',
          conclusionText:
            'Os técnicos entregam capacitores de escudo sobressalentes e marcam o depósito de éter necessário para calibrar os sensores de longa distância. Vá ao planeta indicado e extraia o material.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1650,
            renownDelta: 10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Priorizar a extração imediata dos registros vetoriais antes da próxima rajada',
          hint: '',
          conclusionText:
            'Você salva os arquivos intactos antes que a tempestade engula o hangar, embora o retorno exija esforço físico extremo da tripulação. Agora extraia éter puro no próximo planeta para alimentar o rastreador profundo.',
          tag: 'urgencia',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A música esquecida',
      title: '11. Saturação Etérica',
      requiredRenown: 390,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com éter e energia coletados, sua nave calibra os sensores para localizar a origem da dissonância.',
      narrativeText:
        'Extraindo éter ionizado e cargas estáveis sob auroras agitadas, sua equipe alimenta o analisador de fase da nave. Ao cruzar cinco pontos da rede de ressonância ao mesmo tempo, o sinal invasor se destaca com clareza assustadora: não nasce em nenhum planeta.',
      choices: [
        {
          id: 'A',
          label: 'Refinar o éter coletado para ampliar ao máximo o alcance dos sensores',
          hint: '',
          conclusionText:
            'O éter excedente enche o compartimento e estabiliza o receptor espectral. Salte até o sistema de fronteira indicado pelas medições e escaneie o planeta alvo para triangular a fonte estelar.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            resourceId: 'eter',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Abastecer os tanques com células extras para uma viagem de longa distância',
          hint: '',
          conclusionText:
            'Com reservas plenas de combustível e condensadores de éter prontos para o salto profundo, sua nave segue o vetor do sinal até um posto avançado — escaneie o planeta alvo para completar a triangulação.',
          tag: 'preparacao',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            fuelDelta: 45,
            consumableId: 'con_luminares',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A música esquecida',
      title: '12. A Estrela Dissonante',
      requiredRenown: 425,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A investigação revela uma estrela distante emitindo a frequência que gradualmente desestabiliza toda a rede.',
      narrativeText:
        'Da órbita alta do planeta de fronteira, o alinhamento dos sensores trava em um ponto solitário além dos setores conhecidos. Uma estrela distante está pulsando em uma frequência forçada que gradualmente desestabiliza todos os gigantes gasosos — e o ritmo cresce dia após dia.',
      choices: [
        {
          id: 'A',
          label: 'Calibrar um estabilizador de dobra para enfrentar o campo da estrela distante',
          hint: '',
          conclusionText:
            'Os engenheiros adaptam um Estabilizador de Dobra Econômico às leituras captadas para preparar a viagem longa. Antes da partida, vá ao planeta habitado combinado e converse com os emissários do {FAC_A} e do {FAC_B}.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'utility', itemId: 'estabilizador_dobra' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Gravar o espectro inteiro da estrela para convencer as lideranças da urgência',
          hint: '',
          conclusionText:
            'Os dados provam que restam poucas semanas antes que as tempestades colapsem em cadeia nos mundos habitados. Siga até o ponto de encontro no próximo planeta e converse com o conselho conjunto.',
          tag: 'diplomacia',
          effects: {
            creditsDelta: 2150,
            renownDelta: 11,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A música esquecida',
      title: '13. Duas Partituras',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} concordam que é preciso chegar à estrela distante, mas divergem sobre como agir ao encontrá-la.',
      narrativeText:
        'No encontro decisivo, representantes do {FAC_A} e do {FAC_B} observam a simulação do colapso iminente. Ambos concordam em financiar sua expedição até a estrela distante — mas lembram que, sem a antiga partitura de equilíbrio, ninguém conseguirá responder ao sinal.',
      choices: [
        {
          id: 'A',
          label: 'Prometer ao {FAC_A} que buscará primeiro restaurar o equilíbrio vivo da rede',
          hint: '',
          conclusionText:
            'O {FAC_A} revela a coordenada de um santuário esquecido onde foram gravadas as notas primordiais de harmonia. Parta para o planeta indicado e realize uma expedição em solo para recuperá-las.',
          tag: 'coro',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Garantir ao {FAC_B} que trará registros completos de quem construiu a fonte',
          hint: '',
          conclusionText:
            'O {FAC_B} libera células de reparo e indica um santuário antigo que guarda arquivos musicais da primeira era gasosa. Desça lá em expedição para decifrar a sequência harmônica original.',
          tag: 'forum',
          effects: {
            creditsDelta: 2050,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            suppliesDelta: 40,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A música esquecida',
      title: '14. Partitura Ancestral',
      requiredRenown: 495,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Nas ruínas do santuário, você recupera fragmentos da antiga sequência harmônica que mantém a rede estável.',
      narrativeText:
        'Sob cúpulas de quartzo que ainda ressoam quando o vento sopra, sua expedição descobre obeliscos gravados com ondas de frequência perfeitas. Ali estão preservados trechos da antiga sequência harmônica usada para acalmar a rede entre os gigantes gasosos antes do esquecimento.',
      choices: [
        {
          id: 'A',
          label: 'Copiar toda a sequência e recolher relíquias ressonantes do altar central',
          hint: '',
          conclusionText:
            'Você grava as modulações e leva relíquias autênticas para servir de diapasão durante a aproximação. Para construir um transmissor capaz de emitir esses acordes perto de uma estrela, extraia cristais energéticos no próximo planeta.',
          tag: 'preservacao',
          effects: {
            creditsDelta: 2300,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Ativar brevemente os obeliscos para testar a resposta das frequências no casco',
          hint: '',
          conclusionText:
            'A vibração testa os limites da tripulação, mas revela exatamente como reconstruir os acordes em voo real. Siga ao sistema indicado e extraia cristais de energia para montar o ressonador de bordo.',
          tag: 'teste',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'con_luminares',
            consumableQty: 2,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A música esquecida',
      title: '15. Diapasão de Éter',
      requiredRenown: 530,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com os cristais e energia extraídos, sua nave calibra o emissor harmônico e parte para o sistema de origem.',
      narrativeText:
        'Extraindo cristais energéticos e plasma condensado no limite da atmosfera turbulenta, sua equipe integra a partitura ancestral aos sistemas de comunicação da nave. O diapasão cósmico está pronto — resta saltar ao sistema da estrela dissonante.',
      choices: [
        {
          id: 'A',
          label: 'Configurar o emissor com reservas extras de plasma e combustível de dobra',
          hint: '',
          conclusionText:
            'O compartimento fecha com reservas plenas para atravessar as tempestades solares do destino. Salte agora até o sistema de origem e escaneie o planeta alvo para revelar o que orbita a estrela.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            fuelDelta: 50,
            resourceId: 'plasma',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Sincronizar o emissor com matéria exótica para resistir ao campo estelar',
          hint: '',
          conclusionText:
            'A matriz reforçada suporta distorções severas e abre caminho para o salto final. Chegando ao sistema de origem, escaneie o planeta alvo em órbita da estrela emissora.',
          tag: 'engenharia',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'materia_exotica',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — O último acorde
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · O último acorde',
      title: '16. A Coroa Forjada',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'No sistema de origem, você encontra uma estrutura colossal construída ao redor da estrela.',
      narrativeText:
        'Ao entrar no sistema de origem e concluir o escaneamento orbital, a verdade surge em escala incompreensível: envolvendo a estrela gira uma estrutura colossal de arcos metálicos e coletores luminosos. É ela quem modula a luz solar e envia a frequência que agita os gigantes gasosos.',
      choices: [
        {
          id: 'A',
          label: 'Contornar os arcos solares pelo cone de sombra para evitar descargas',
          hint: '',
          conclusionText:
            'A aproximação cuidadosa preserva a nave e permite coletar cronocristais formados na borda do campo. Atraque em um módulo externo da estrutura no planeta âncora e realize uma expedição em solo.',
          tag: 'cautela',
          effects: {
            creditsDelta: 2600,
            renownDelta: 11,
            resourceId: 'cronocristais',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Atravessar o feixe principal para mapear o núcleo interno da megaestrutura',
          hint: '',
          conclusionText:
            'O calor solar pune os escudos e o casco, mas expõe as câmaras de comando internas e libera núcleos de antimatéria. Desça agora em expedição no ponto de acesso revelado.',
          tag: 'coragem',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            hullDelta: -18,
            resourceId: 'antimateria',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · O último acorde',
      title: '17. O Despertar Adormecido',
      requiredRenown: 600,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que a estrutura tenta despertar uma entidade energética adormecida entre os gigantes gasosos.',
      narrativeText:
        'Dentro das galerias silenciosas da megaestrutura, sua expedição descobre o propósito da máquina estelar: ela foi erguida para despertar uma entidade energética adormecida cuja mente se estende através dos gigantes gasosos da galáxia. Porém, o mecanismo danificado força notas erradas que estão levando toda a rede ao colapso.',
      choices: [
        {
          id: 'A',
          label: 'Baixar os diagramas de reconstrução da sequência harmônica de emergência',
          hint: '',
          conclusionText:
            'Para impedir que a rede rompa antes da escolha final, será preciso reconstruir parte da sequência com cristais puros. Vá ao corpo celeste próximo indicado pelo console e extraia os materiais ressonantes.',
          tag: 'equilibrio',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Reduzir temporariamente a potência solar para dar fôlego aos mundos gasosos',
          hint: '',
          conclusionText:
            'Os gigantes da galáxia respiram por alguns ciclos extras enquanto você reabastece com Condensadores de Éter. Agora é preciso extrair energia e cristais no setor vizinho para reconstruir o trecho danificado do acorde.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            consumableId: 'con_luminares',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · O último acorde',
      title: '18. Reconstruindo o Acorde',
      requiredRenown: 635,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com novos cristais e energia extraídos, você recompõe a sequência harmônica necessária para conter o colapso.',
      narrativeText:
        'Sob arcos de plasma que cruzam o céu como cordas gigantescas, sua nave extrai energia pura e cristais celestiais para substituir os ressonadores rompidos da estrutura estelar. A vibração começa a se alinhar novamente — enquanto emissários do {FAC_A} e do {FAC_B} chegam ao limite do sistema aguardando o desfecho.',
      choices: [
        {
          id: 'A',
          label: 'Forjar o primeiro módulo da sequência harmônica com cristais celestiais',
          hint: '',
          conclusionText:
            'A nota fundamental se firma e interrompe a deterioração imediata dos gigantes gasosos, apesar do desgaste térmico no casco. Encontre os enviados do {FAC_A} e do {FAC_B} no ponto combinado para o diálogo final.',
          tag: 'estabilidade',
          effects: {
            creditsDelta: 3000,
            renownDelta: 12,
            hullDelta: -16,
            resourceId: 'cristais_celestiais',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Estabilizar os feixes com capacitores de escudo durante a síntese',
          hint: '',
          conclusionText:
            'Os capacitores absorvem o pico de carga sem danificar a nave, deixando a tripulação exausta porém pronta. Siga até o encontro no próximo planeta para ouvir a última palavra de ambas as facções.',
          tag: 'resistencia',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            crewHealthDelta: -10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · O último acorde',
      title: '19. Conselho Sob a Estrela',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} confiam a você a execução do último acorde diante da entidade.',
      narrativeText:
        'Na plataforma avançada diante da estrela coroada, o {FAC_A} suplica que preserve a quietude original da entidade, enquanto os cientistas do {FAC_B} pedem a chance de testemunhar ou dialogar com seu despertar. Apenas sua nave tem a sequência harmônica calibrada para concluir o ritual.',
      choices: [
        {
          id: 'A',
          label: 'Assumir a decisão final em nome do equilíbrio de todos os seres da galáxia',
          hint: '',
          conclusionText:
            '{FAC_A} e {FAC_B} recuam em reverência e entregam suas chaves de ressonância para que você execute o acorde definitivo. Retorne ao coração da estrutura em expedição final.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 3350,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Reunir suprimentos e financiamento para garantir o retorno seguro das colônias',
          hint: '',
          conclusionText:
            'As estações despejam suprimentos e créditos no convés para amparar qualquer transição que o acorde provoque. Tudo pronto — parta para a expedição final no núcleo harmônico da estrutura.',
          tag: 'amparo',
          effects: {
            creditsDelta: 3750,
            renownDelta: 12,
            suppliesDelta: 40,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · O último acorde',
      title: '20. O Último Acorde',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Reconstruindo a sequência harmônica diante da entidade entre os mundos gasosos, você define o futuro dessa descoberta.',
      narrativeText:
        'No centro luminoso da estrutura estelar, a última nota da antiga sequência harmônica aguarda seu comando. Ao redor, feixes vivos ligam a estrela aos gigantes gasosos da galáxia como fibras de um único ser adormecido. Sua escolha sela o destino da entidade — e revela ao universo que seus mundos gasosos podem ser partes de algo muito maior.',
      choices: [
        {
          id: 'A',
          label: 'Preservar o equilíbrio original e devolver a entidade ao seu repouso sereno',
          hint: '',
          conclusionText:
            'Você completa a sequência clássica de acolhimento: as tempestades se acalmam, as criaturas de plasma retornam aos gigantes sagrados e a entidade volta a pulsar em sono estável. A galáxia descobre com reverência que os mundos gasosos guardam um organismo cósmico vivo.',
          tag: 'preservar_equilibrio',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Estabelecer uma nova comunicação harmônica entre a entidade e a galáxia',
          hint: '',
          conclusionText:
            'Em vez de silenciar a estrutura, você entoa um acorde de diálogo inédito: ondas suaves respondem de dezenas de gigantes gasosos simultaneamente em linguagem musical compreensível. A galáxia aprende a escutar os mundos gasosos não como rocha e gás, mas como partes vivas de uma consciência maior.',
          tag: 'nova_comunicacao',
          effects: {
            creditsDelta: 6500,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            resourceId: 'eter',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'disruptor_eterico' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Permitir que os cientistas do {FAC_B} estudem o despertar controlado da entidade',
          hint: '',
          conclusionText:
            'Você estabiliza o campo e abre os canais da estrutura para as equipes científicas do {FAC_B} acompanharem o despertar gradual sem colapso. Cada leitura transforma para sempre a ciência galáctica ao provar que os mundos gasosos integram algo imensamente maior.',
          tag: 'estudo_cientifico',
          effects: {
            creditsDelta: 7200,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'nucleo_estelar',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const PULSARI_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'pulsari',
  factionIds: ['fac_pulsari_1', 'fac_pulsari_2'],
  speciesId: 'pulsari',
  title: 'O Coração de Fogo',
  themes: 'Energia · Guerra · Sacrifício',
  premise:
    'Uma fonte de energia desconhecida é encontrada dentro de uma estrela azul. Sua capacidade supera qualquer reator conhecido, mas sua utilização provoca alterações violentas nas estrelas próximas.',
  accentColor: '#c084fc',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — A descoberta impossível
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · A descoberta impossível',
      title: '1. O Contrato de Vela',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_B} contrata você para levar equipamentos de extração até um sistema recém-descoberto.',
      narrativeText:
        'Nos cais superaquecidos do {FAC_B}, engenheiros fecham um contrato urgente de frete pesado. Sondas de longo alcance registraram uma assinatura energética colossal no interior de uma estrela azul recém-descoberta — e o {FAC_B} precisa de uma nave capaz de levar os primeiros extratores até lá.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o transporte garantindo prioridade militar caso a {FAC_A} intervenha',
          hint: '',
          conclusionText:
            'Você recebe créditos adiantados e combustível extra enquanto carrega os cilindros de extração no compartimento. Chegando ao novo sistema, escaneie o planeta alvo em órbita para localizar a área de montagem.',
          tag: 'frente',
          effects: {
            creditsDelta: 460,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Negociar com o {FAC_B} sensores para medir a estrela azul',
          hint: '',
          conclusionText:
            'Os corretores do {FAC_B} instalam uma sonda orbital calibrada na sua nave em troca de relatórios limpos do local. Siga para o sistema recém-descoberto e escaneie o planeta alvo para iniciar a operação.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 330,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · A descoberta impossível',
      title: '2. Sob a Estrela Azul',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A {FAC_A} assume o controle militar da operação ao redor da estrela azul.',
      narrativeText:
        'Ao entrar em órbita e concluir a varredura, você percebe que não está sozinho: cruzadores da {FAC_A} já isolaram as rotas do sistema. Considerando a fonte dentro da estrela azul um recurso estratégico militar, a {FAC_A} assume o comando imediato e ordena que você prepare a ancoragem dos extratores.',
      choices: [
        {
          id: 'A',
          label: 'Alinhar a entrega direto às baterias táticas da {FAC_A}',
          hint: '',
          conclusionText:
            'Os oficiais da {FAC_A} liberam pagamento imediato e exigem que você colha isótopos de estabilização para acelerar a montagem. Desça ao ponto marcado no próximo planeta e extraia os recursos necessários.',
          tag: 'frente',
          effects: {
            creditsDelta: 580,
            renownDelta: 8,
            fuelDelta: 20,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Registrar em sigilo os desvios de comando para os agentes do {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} agradece o aviso discreto enviando um kit de reparo para proteger seu casco do calor da estrela azul. Agora parta até o ponto de apoio indicado e extraia os materiais da plataforma de ancoragem.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 470,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · A descoberta impossível',
      title: '3. Ancoragem na Coroa',
      requiredRenown: 110,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Durante a preparação dos extratores, a estrela azul começa a responder com oscilações violentas.',
      narrativeText:
        'Extraindo hélio-3 e ligas térmicas sob luz azulada intensa, sua nave ajuda a estabilizar os primeiros extratores apontados para a estrela. Assim que os feixes tocam a superfície solar, os medidores ultrapassam qualquer escala conhecida — e um tremor magnético anuncia que algo lá dentro reagiu.',
      choices: [
        {
          id: 'A',
          label: 'Aumentar a carga dos extratores conforme a ordem dos comandantes da {FAC_A}',
          hint: '',
          conclusionText:
            'O fluxo enche seu depósito de hélio-3, mas o núcleo da estrela entra em sobrecarga crítica segundos depois. Quando o pulso estourar sobre a base próxima, realize uma expedição em solo para recuperar os sistemas.',
          tag: 'frente',
          effects: {
            creditsDelta: 680,
            renownDelta: 9,
            resourceId: 'helio_3',
            resourceQty: 3,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Recolher parte da carga e reforçar os disjuntores de emergência do compartimento',
          hint: '',
          conclusionText:
            'Você assegura cápsulas de Coroa Pulsar para proteger a tripulação, embora não consiga impedir o clarão vindo da estrela azul. Siga até a estação afetada no próximo planeta e realize uma expedição em solo.',
          tag: 'prudencia',
          effects: {
            creditsDelta: 620,
            renownDelta: 8,
            consumableId: 'con_pulsari',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · A descoberta impossível',
      title: '4. A Onda Branca',
      requiredRenown: 145,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Uma explosão libera uma onda de energia que desativa todas as naves do sistema.',
      narrativeText:
        'Uma explosão silenciosa irrompe da estrela azul e varre o sistema com uma onda de energia pura. Motores, escudos e computadores desligam ao mesmo tempo em todas as naves da órbita. Em solo, sua expedição precisa religar os reatores de reserva sob radiação intensa antes que a guarnição sucumba.',
      choices: [
        {
          id: 'A',
          label: 'Usar a rede de emergência para salvar primeiro os equipamentos de voo e a nave',
          hint: '',
          conclusionText:
            'Sua nave volta à ativa antes das escoltas militares e coleta cristais energéticos vitrificados pelo impacto. Com os sensores religados, salte para o sistema vizinho e escaneie o planeta alvo para medir os efeitos externos.',
          tag: 'sobrevivencia',
          effects: {
            creditsDelta: 840,
            renownDelta: 9,
            resourceId: 'cristais_energeticos',
            resourceQty: 3,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Dividir a energia auxiliar com as naves da {FAC_A} e do {FAC_B} à deriva',
          hint: '',
          conclusionText:
            'O esforço castiga os circuitos auxiliares do casco, mas conquista gratidão imediata entre pilotos das duas facções. Assim que os propulsores respondem, salte ao setor vizinho e escaneie o planeta alvo.',
          tag: 'sacrificio',
          effects: {
            creditsDelta: 980,
            renownDelta: 9,
            hullDelta: -10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            xpBonus: 95,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · A descoberta impossível',
      title: '5. Ecos Térmicos',
      requiredRenown: 180,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você descobre que a explosão na estrela azul desencadeou alterações violentas nos sóis vizinhos.',
      narrativeText:
        'Escaneando o primeiro sistema vizinho após religar a nave, os sensores confirmam o pior temor do {FAC_B}: o sol local sofreu erupções violentas no exato instante da explosão na estrela azul. Algo liga diretamente essas estrelas — e a reação em cadeia está apenas começando.',
      choices: [
        {
          id: 'A',
          label: 'Reportar a anomalia tática à {FAC_A} pedindo armamento pesado',
          hint: '',
          conclusionText:
            'Impressionada com sua resistência no blecaute, a {FAC_A} equipa sua nave com um Arco Gama de Pulsar. Siga agora até um posto avançado atingido pela radiação e realize uma expedição em solo.',
          tag: 'frente',
          effects: {
            creditsDelta: 1050,
            renownDelta: 10,
            giveEquipment: { category: 'weapon', itemId: 'arco_pulsar_radiante' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Compartilhar as leituras solares com o {FAC_B}',
          hint: '',
          conclusionText:
            'Alarmado pela instabilidade nos sóis próximos, o {FAC_B} instala um Campo Magnético Anti-Plasma na sua nave para continuar investigando. Parta para o posto de observação marcado e realize uma expedição em solo.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 950,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            giveEquipment: { category: 'shield', itemId: 'campo_magnetico_anti_plasma' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A fome da estrela
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome da estrela',
      title: '6. Cicatrizes Solares',
      requiredRenown: 215,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Os registros da estação atingida mostram que a energia da estrela azul não segue leis naturais.',
      narrativeText:
        'A expedição pousa em um observatório heliosférico parcialmente derretido pelas últimas labaredas solares. Nos discos de memória recuperados do subsolo, os padrões térmicos formam pulsos geométricos impossíveis para uma estrela comum — há uma máquina colossal escondida sob o plasma azul.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar as barras de urânio e núcleos dos sensores intactos',
          hint: '',
          conclusionText:
            'Os módulos trazem reservas de urânio e confirmam a assinatura metálica oculta no sol azul. Para decifrar sua composição exata, vá até a zona de impacto próxima e extraia plasma condensado.',
          tag: 'investigacao',
          effects: {
            creditsDelta: 1220,
            renownDelta: 9,
            resourceId: 'uranio',
            resourceQty: 3,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Priorizar os bancos de telemetria temporal sobre a frequência das erupções',
          hint: '',
          conclusionText:
            'Os dados revelam que cada erupção coincide com quedas de energia nos sóis ao redor. Siga ao próximo ponto indicado e extraia resíduos energéticos para rastrear para onde essa energia está indo.',
          tag: 'analise',
          effects: {
            creditsDelta: 1100,
            renownDelta: 9,
            suppliesDelta: 35,
            fuelDelta: 25,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome da estrela',
      title: '7. Arquitetura Oculta',
      requiredRenown: 250,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'A fonte não é um depósito natural, mas uma estrutura artificial enterrada dentro da estrela azul.',
      narrativeText:
        'Extraindo plasma e energia residual de alta densidade no rastro da descarga, sua nave isola assinaturas de engenharia pré-galáctica. A verdade fica clara: a fonte dentro da estrela azul não é um depósito natural, mas uma estrutura artificial enterrada sob camadas de fogo estelar.',
      choices: [
        {
          id: 'A',
          label: 'Concentrar o plasma extraído para alimentar o scanner de longo alcance',
          hint: '',
          conclusionText:
            'A carga extra de plasma fortalece seu reservatório e dobra a precisão dos sensores térmicos. Salte para o setor indicado e escaneie o planeta alvo para mapear o fluxo de energia entre as estrelas.',
          tag: 'energia',
          effects: {
            creditsDelta: 1380,
            renownDelta: 10,
            resourceId: 'plasma',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Enviar amostra selada ao {FAC_B} enquanto calibra sondas orbitais extras',
          hint: '',
          conclusionText:
            'O {FAC_B} libera sondas orbitais e amplia suas reservas ao confirmar a natureza artificial da estrutura. Agora escaneie o próximo planeta para rastrear a drenagem energética dos sóis vizinhos.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 1250,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            consumableId: 'sonda_orbital',
            consumableQty: 2,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome da estrela',
      title: '8. Sifões Invisíveis',
      requiredRenown: 285,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A estrutura está drenando energia de outros sóis para manter algo aprisionado em seu interior.',
      narrativeText:
        'A varredura em escala setorial expõe filamentos energéticos quase invisíveis puxando massa e calor de sóis vizinhos em direção à estrela azul. Os cálculos da ponte são inequívocos: a estrutura artificial suga energia das estrelas ao redor para manter uma prisão ativa em seu núcleo.',
      choices: [
        {
          id: 'A',
          label: 'Mapear cada estrela drenada e coletar isótopos instáveis do fluxo',
          hint: '',
          conclusionText:
            'Os isótopos mostram o ritmo acelerado com que a prisão estelar consome a região. Leve essa revelação explosiva ao próximo planeta habitado e converse com os representantes da {FAC_A} e do {FAC_B}.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 1550,
            renownDelta: 10,
            resourceId: 'isotopos',
            resourceQty: 3,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Aproximar-se do filamento gravitacional para medir o nível de contenção da cela',
          hint: '',
          conclusionText:
            'A pressão de maré castiga o casco, mas revela que as barras da prisão já estão cedendo por causa das extrações militares. Vá ao porto habitado indicado conversar com ambas as facções antes que seja tarde.',
          tag: 'audacia',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            hullDelta: -12,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome da estrela',
      title: '9. A Arma e a Ruína',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} quer converter a estrutura em arma; o {FAC_B} financia em segredo sua interrupção.',
      narrativeText:
        'Nos salões blindados do porto Pulsari, a cisão torna-se irreversível. A {FAC_A} vê na estrutura estelar a chance de forjar uma arma definitiva; já o {FAC_B} percebe que os sistemas vizinhos estão ruindo e financia às escondidas uma operação para sabotar os extratores.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar oficialmente o plano bélico da {FAC_A} para ganhar acesso interno',
          hint: '',
          conclusionText:
            'A {FAC_A} paga alto pelo alinhamento e entrega códigos militares, enquanto o {FAC_B} corta contatos na superfície. Pouco depois, um depósito avançado sofre sabotagem — desça lá em expedição para investigar.',
          tag: 'frente',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -3,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Aceitar o financiamento secreto do {FAC_B} para interromper a extração imprudente',
          hint: '',
          conclusionText:
            'Os agentes do {FAC_B} entregam rotas clandestinas e créditos discretos para frear os extratores antes que outro sol entre em colapso. Siga até a base secreta indicada e realize uma expedição em solo.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 1450,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome da estrela',
      title: '10. Sabotagem na Brasa',
      requiredRenown: 355,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Em uma estação de apoio, você cruza equipes secretas do {FAC_B} e patrulhas da {FAC_A}.',
      narrativeText:
        'Pousando na estação de retransmissão encoberta por poeira vulcânica, sua expedição encontra cargas de sabotagem instaladas nos transmissores da {FAC_A}. O {FAC_B} realmente iniciou a operação secreta para desligar os extratores da estrela azul — e ambos os lados estão prestes a abrir fogo.',
      choices: [
        {
          id: 'A',
          label: 'Desarmar o choque entre as equipes e recuperar os códigos de desligamento',
          hint: '',
          conclusionText:
            'Você evita uma batalha interna e garante Cápsulas de Coroa Pulsar dos arsenais locais. Para aguentar a radiação que sobe em torno da estrela azul, parta até o setor vizinho e extraia combustível pesado.',
          tag: 'mediacao',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            consumableId: 'con_pulsari',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Permitir o bloqueio dos retransmissores enquanto evacua os técnicos feridos',
          hint: '',
          conclusionText:
            'Os extratores perdem potência temporariamente e dão fôlego aos sóis vizinhos, mas a evacuação exaure sua tripulação. Agora você precisa extrair recursos radioativos no próximo planeta para blindar os escudos.',
          tag: 'sabotagem',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            crewHealthDelta: -8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome da estrela',
      title: '11. Blindagem Térmica',
      requiredRenown: 390,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Sob tempestades solares crescentes, você extrai materiais pesados para resistir à aproximação da estrela azul.',
      narrativeText:
        'Enquanto os sóis próximos lançam ejeções de massa coronal pelo quadrante, sua equipe extrai plutônio e materiais densos para recalibrar os escudos térmicos. Os sensores indicam que a estrela azul voltou a pulsar forte — e estranhos sinais de dobra convergem para lá.',
      choices: [
        {
          id: 'A',
          label: 'Refinar plutônio e reforçar os conversores do escudo principal',
          hint: '',
          conclusionText:
            'O núcleo do compartimento ganha reservas valiosas de plutônio e autonomia extra para o retorno ao coração da crise. Salte para o corredor de aproximação da estrela azul e escaneie o planeta alvo.',
          tag: 'engenharia',
          effects: {
            creditsDelta: 1900,
            renownDelta: 10,
            resourceId: 'plutonio',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Armazenar capacitores e combustível de emergência para manobras em zona quente',
          hint: '',
          conclusionText:
            'Com combustível abundante e capacitores prontos, a nave enfrenta qualquer bloqueio que aguarde perto da estrela azul. Aproxime-se do setor indicado e escaneie o planeta alvo em órbita.',
          tag: 'preparacao',
          effects: {
            creditsDelta: 1800,
            renownDelta: 10,
            fuelDelta: 45,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome da estrela',
      title: '12. A Frota Sem Bandeira',
      requiredRenown: 425,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Uma frota desconhecida surge cercando a estrela azul para impedir qualquer aproximação.',
      narrativeText:
        'Ao varrer a borda externa da zona azul, seus monitores acendem com dezenas de assinaturas desconhecidas em formação fechada. Uma frota antiga, sem registro em nenhuma federação da galáxia, ergueu um cordão de fogo ao redor da estrela para impedir que qualquer nave se aproxime da estrutura.',
      choices: [
        {
          id: 'A',
          label: 'Desviar das salvas de aviso e montar uma Matriz Isotópica Blindada com os destroços',
          hint: '',
          conclusionText:
            'Sua manobra recupera uma Matriz Isotópica Blindada intacta nos destroços de um batedor avançado. Com o novo escudo, retorne ao posto de comando combinado no próximo planeta para conversar com {FAC_A} e {FAC_B}.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'matriz_rad_isotopica' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Transmitir canal neutro para testar as intenções da frota desconhecida',
          hint: '',
          conclusionText:
            'A frota responde apenas com disparos de advertência que riscam seu casco, deixando claro que não aceitará invasores. Leve o registro imediato de combate ao próximo planeta habitado e converse com as lideranças Pulsari.',
          tag: 'diplomacia',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            hullDelta: -14,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome da estrela',
      title: '13. Pacto na Radiação',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Diante da frota desconhecida, {FAC_A} e {FAC_B} percebem que só uma nave preparada romperá o cerco.',
      narrativeText:
        'No abrigo irradiado próximo à linha de frente, oficiais da {FAC_A} e diretores do {FAC_B} deixam a rivalidade de lado por um instante. A frota desconhecida está abatendo toda expedição rumo à estrela azul — e só você pode infiltrar um posto deles para descobrir como abrir caminho.',
      choices: [
        {
          id: 'A',
          label: 'Exigir suporte tático e kits de reparo da {FAC_A} para atacar um posto da frota',
          hint: '',
          conclusionText:
            'A {FAC_A} libera kits de reparo pesado e passa as coordenadas de um relé avançado usado pela frota desconhecida. Voe até o planeta alvo e realize uma expedição em solo para capturar suas chaves.',
          tag: 'frente',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Cobrar do {FAC_B} suprimentos e rotas ocultas para contornar a linha de fogo',
          hint: '',
          conclusionText:
            'O {FAC_B} abastece seu compartimento de suprimentos e revela a posição de um posto automático da frota desconhecida em um planeta vizinho. Desça lá em expedição para decifrar os códigos do bloqueio.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 2100,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            suppliesDelta: 40,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome da estrela',
      title: '14. Guardiões da Prisão',
      requiredRenown: 495,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No posto capturado da frota desconhecida, você descobre que são sentinelas tentando impedir a fuga do núcleo.',
      narrativeText:
        'Invadindo o posto automático sob descargas de plasma, sua expedição descobre que a frota desconhecida é composta por sentinelas autônomas milenares. Sua única diretriz é impedir que espécies jovens abram a estrela azul — mas a drenagem recente já fragilizou o selo interno.',
      choices: [
        {
          id: 'A',
          label: 'Extrair os módulos de tecnologia antiga com as frequências de travessia',
          hint: '',
          conclusionText:
            'Os módulos trazem os códigos de reconhecimento usados pelos sentinelas ao entrar na zona térmica. Para construir o núcleo refratário capaz de atravessar a estrela azul, extraia recursos de alta energia no próximo planeta.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Desativar o alarme local manualmente antes de baixar as chaves de passagem',
          hint: '',
          conclusionText:
            'Você impede que reforços da frota cerquem a área, embora o esforço térmico deixe a equipe desgastada. Com as chaves em mãos, parta para o próximo planeta e extraia os catalisadores da travessia final.',
          tag: 'furtivo',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'con_pulsari',
            consumableQty: 2,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome da estrela',
      title: '15. Chave de Fusão',
      requiredRenown: 530,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com matéria exótica e energia coletadas, você prepara sua nave para cruzar o bloqueio e entrar na estrela azul.',
      narrativeText:
        'Extraindo energia pura e matéria exótica sob auroras magnéticas intensas, sua tripulação converte os códigos das sentinelas em um manto fásico capaz de atravessar o cordão de fogo. A hora da verdade chegou: a estrutura enterrada na estrela azul está ao seu alcance.',
      choices: [
        {
          id: 'A',
          label: 'Carregar o manto fásico com matéria exótica e combustível máximo',
          hint: '',
          conclusionText:
            'Os tanques cheios garantem impulso contínuo para romper a formação inimiga até a coroa azul. Salte de volta ao coração da crise e escaneie o planeta alvo para alinhar a entrada na estrutura.',
          tag: 'impulso',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            fuelDelta: 50,
            resourceId: 'materia_exotica',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Reforçar os reservatórios de plasma condensado para sustentar os escudos no fogo',
          hint: '',
          conclusionText:
            'O plasma condensado protege a fuselagem contra a gravidade da estrela azul. Atravessando a borda do bloqueio, escaneie o planeta alvo para travar na brecha da coroa solar.',
          tag: 'resistencia',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'plasma',
            resourceQty: 3,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — O sol que não pode morrer
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · O sol que não pode morrer',
      title: '16. A Fenda na Coroa',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Cruzando a frota desconhecida, você localiza a entrada direta para a estrutura dentro da estrela azul.',
      narrativeText:
        'Rompendo a linha da frota desconhecida com os códigos capturados, sua varredura orbital perfura a tempestade magnética da estrela azul. Exatamente sob uma proeminência solar abre-se o corredor blindado da estrutura artificial, girando como um coração metálico incandescente.',
      choices: [
        {
          id: 'A',
          label: 'Deslizar pelo corredor magnético usando a assinatura da frota antiga',
          hint: '',
          conclusionText:
            'As comportas externas cedem sem disparar as torres internas e permitem recolher artefatos preservados na doca. Já na entrada da estrutura, realize uma expedição em solo até a câmara central.',
          tag: 'infiltracao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Abrir caminho à força rompendo as barreiras térmicas do portal',
          hint: '',
          conclusionText:
            'O impacto castiga o casco com fogo azul, mas despressuriza os filtros de antimatéria e escancara o caminho interno. Avance agora em expedição dentro da estrutura para encarar o que ela guarda.',
          tag: 'forca',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            hullDelta: -18,
            resourceId: 'antimateria',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · O sol que não pode morrer',
      title: '17. Dentro da Fornalha',
      requiredRenown: 600,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No interior da estrutura, você encontra uma inteligência energética que se alimenta de estrelas para sobreviver.',
      narrativeText:
        'Dentro das câmaras esféricas suspensas no coração da estrela azul, sua expedição encontra uma inteligência energética pura pulsando em luz branca. Ela não ataca sua equipe nem demonstra ódio: apenas utiliza estrelas como fonte contínua de alimento — e sua sobrevivência ameaça apagar incontáveis sistemas ao redor.',
      choices: [
        {
          id: 'A',
          label: 'Estabelecer ponte de dados para compreender como funciona seu mecanismo de contenção',
          hint: '',
          conclusionText:
            'Você descobre como destruir o núcleo, libertar a inteligência ou equilibrar uma contenção parcial que extraia energia sem matar sóis. Para montar qualquer uma dessas soluções, extraia núcleos estelares no ponto auxiliar próximo.',
          tag: 'compreensao',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'energia',
            resourceQty: 3,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Estabilizar os anéis de emergência para ganhar tempo antes que outro sol colapse',
          hint: '',
          conclusionText:
            'Os anéis desaceleram a drenagem e suprem sua nave com Cápsulas de Coroa Pulsar extras. Resta agora extrair núcleos de energia pesada no próximo ponto marcado para preparar a decisão definitiva.',
          tag: 'contencao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            consumableId: 'con_pulsari',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · O sol que não pode morrer',
      title: '18. O Peso das Estrelas',
      requiredRenown: 635,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo núcleos estelares de reserva, você prepara o dispositivo para decidir o destino da estrutura.',
      narrativeText:
        'Sob uma chuva de faíscas gama nos depósitos de apoio da estrela azul, sua equipe extrai núcleos estelares e cargas de alta densidade. Com esses catalisadores a bordo, sua nave possui agora força suficiente para destruir a prisão, libertar a inteligência ou selar uma contenção segura.',
      choices: [
        {
          id: 'A',
          label: 'Condensar os núcleos estelares em matriz de carga máxima',
          hint: '',
          conclusionText:
            'O calor extremo deixa cicatrizes no casco, mas concentra no compartimento núcleos estelares puros para a escolha final. Volte ao posto avançado combinado e converse pela última vez com a {FAC_A} e o {FAC_B}.',
          tag: 'poder',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            hullDelta: -16,
            resourceId: 'nucleo_estelar',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Blindar os reatores de transferência com capacitores de escudo descartáveis',
          hint: '',
          conclusionText:
            'A carga é isolada sem danos estruturais à nave, ainda que o trabalho deixe sua tripulação exausta. Siga para o ponto de encontro combinado para o último diálogo com as lideranças Pulsari.',
          tag: 'equilibrio',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            crewHealthDelta: -10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · O sol que não pode morrer',
      title: '19. Última Palavra dos Pulsari',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} colocam em suas mãos o destino energético de toda a região.',
      narrativeText:
        'Na câmara blindada diante da estrela azul em ebulição, comandantes da {FAC_A} clamam pela conquista energética enquanto o {FAC_B} alerta para uma catástrofe estelar iminente. Ambos reconhecem que apenas sua nave carrega a chave final para o núcleo.',
      choices: [
        {
          id: 'A',
          label: 'Rejeitar pressões políticas e assumir sozinho o veredito sobre a estrela azul',
          hint: '',
          conclusionText:
            'As facções recuam diante da responsabilidade colossal e entregam seus selos de autorização para o comando final. Retorne agora em expedição ao coração da estrutura dentro da estrela azul.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 3350,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Exigir suprimentos de socorro para evacuar sistemas próximos em caso de pulso final',
          hint: '',
          conclusionText:
            'Cargueiros despejam suprimentos e créditos de proteção civil antes de você mergulhar de volta no fogo azul. Tudo pronto — execute a expedição final diante da inteligência energética.',
          tag: 'sacrificio',
          effects: {
            creditsDelta: 3800,
            renownDelta: 12,
            suppliesDelta: 40,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · O sol que não pode morrer',
      title: '20. O Sol Que Não Pode Morrer',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Diante da inteligência energética na estrela azul, sua escolha define o equilíbrio da região e o legado dos Pulsari.',
      narrativeText:
        'No núcleo incandescente da estrutura dentro da estrela azul, a inteligência energética envolve os painéis de comando em um brilho branco sereno. Um comando encerrará o drama: destruir a estrutura, libertar a inteligência ou selar uma contenção equilibrada. A escolha decidirá se os Pulsari serão lembrados como conquistadores da energia ou autores de uma catástrofe estelar.',
      choices: [
        {
          id: 'A',
          label: 'Destruir a estrutura artificial para encerrar de vez a drenagem das estrelas',
          hint: '',
          conclusionText:
            'Os reatores da estrutura colapsam em sequência controlada e a inteligência se extingue junto com os sifões gravitacionais. Os sóis vizinhos estabilizam no mesmo instante — e os Pulsari sacrificam uma fonte infinita de poder para salvar a região inteira.',
          tag: 'destruir_estrutura',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Libertar a inteligência energética guiando sua saída para fora das regiões habitadas',
          hint: '',
          conclusionText:
            'Você rompe as travas da prisão solar e abre um corredor de dobra rumo ao espaço profundo vazio. A inteligência parte em um rastro violeta sem ferir nenhum mundo, deixando para os Pulsari um horizonte livre de sua própria ambição.',
          tag: 'libertar_inteligencia',
          effects: {
            creditsDelta: 6500,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            resourceId: 'nucleo_estelar',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'emissor_gama_pulsar' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Estabelecer um mecanismo de contenção que extrai energia sem destruir estrelas',
          hint: '',
          conclusionText:
            'Você implanta o regulador fásico entre o núcleo e a estrela azul: os sifões sobre os sóis vizinhos são fechados e apenas o excedente natural abastece os reatores locais. Os Pulsari entram para a história como conquistadores da energia que souberam impor limites ao fogo.',
          tag: 'contencao_sustentavel',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'antimateria',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'emissor_gama_pulsar' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const UMBRAIS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'umbrais_fotonicos',
  factionIds: ['fac_umbrais_fotonicos_1', 'fac_umbrais_fotonicos_2'],
  speciesId: 'umbrais_fotonicos',
  title: 'O Horizonte do Nada',
  themes: 'Anomalias · Dimensões · Mistério científico',
  premise:
    'Buracos negros começam a apresentar comportamentos impossíveis. Objetos desaparecidos são detectados novamente, transmitindo sinais de sistemas que não existem no universo conhecido.',
  accentColor: '#6366f1',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O sinal além do horizonte
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O sinal além do horizonte',
      title: '1. O Sinal Além do Horizonte',
      requiredRenown: 40,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'O {FAC_A} detecta uma transmissão vinda do interior de um buraco negro.',
      narrativeText:
        'Em meio ao silêncio solene das nebulosas escuras, o {FAC_A} registra algo que viola todas as leis da astrofísica: uma transmissão estruturada está emergindo do interior de um buraco negro. Sua varredura orbital capta o eco desse pulso carregado de coordenadas impossíveis.',
      choices: [
        {
          id: 'A',
          label: 'Entregar o registro bruto ao {FAC_A} sob sigilo rigoroso',
          hint: '',
          conclusionText:
            'O {FAC_A} agradece a discrição e libera combustível reservado para manter a vigilância sem alarde. Ao mesmo tempo, emissários do {FAC_B} chamam você ao próximo porto habitado para discutir o que escapou do horizonte.',
          tag: 'observatorio',
          effects: {
            creditsDelta: 450,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Compartilhar a frequência anômala com os pesquisadores do {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} reconhece os códigos antigos na transmissão e fornece uma sonda orbital calibrada. Siga até o posto avançado no próximo planeta habitado e converse com seus pesquisadores.',
          tag: 'circulo',
          effects: {
            creditsDelta: 330,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O sinal além do horizonte',
      title: '2. O Pedido do {FAC_B}',
      requiredRenown: 75,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_B} pede sua ajuda para investigar um objeto desaparecido que voltou a transmitir.',
      narrativeText:
        'Nas câmaras escuras do entreposto, estudiosos do {FAC_B} mostram que o sinal não está sozinho: um objeto desaparecido há décadas acaba de reaparecer na borda gravitacional de um sistema próximo. Eles solicitam que você lidere a primeira descida para recuperá-lo.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar a expedição prometendo relatar primeiro ao {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} entrega um kit de reparo e amplia seu acesso às cartas espectrais para enfrentar distorções no pouso. Parta até o planeta onde o objeto caiu e realize uma expedição em solo.',
          tag: 'circulo',
          effects: {
            creditsDelta: 520,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Exigir licença dupla para responder também ao {FAC_A}',
          hint: '',
          conclusionText:
            'Mesmo cauteloso, o {FAC_B} concorda e garante pagamento reforçado pela missão conjunta. Com as coordenadas travadas no computador de bordo, desça em expedição no planeta alvo.',
          tag: 'observatorio',
          effects: {
            creditsDelta: 620,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O sinal além do horizonte',
      title: '3. A Sonda de Mil Anos',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você encontra uma sonda desaparecida há décadas cujos registros mostram milhares de anos de viagem.',
      narrativeText:
        'Sob um céu distorcido por lentes gravitacionais, sua equipe encontra a sonda desaparecida há apenas trinta anos enterrada na cinza mineral. Ao abrir sua caixa-preta, porém, o espanto toma conta: seus contadores internos e mapas de voo registram que ela viajou por milhares de anos através de estrelas desconhecidas.',
      choices: [
        {
          id: 'A',
          label: 'Preservar o casco intacto e recolher as placas cobertas por poeira anômala',
          hint: '',
          conclusionText:
            'Você guarda relíquias da sonda e protege o registro cronológico para estudo cuidadoso. Os instrumentos detectam partículas idênticas impregnadas no solo próximo — extraia recursos no próximo planeta marcado.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 660,
            renownDelta: 9,
            resourceId: 'gases_exoticos',
            resourceQty: 2,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Transferir os diários de bordo direto para os computadores da nave com sifões umbrais',
          hint: '',
          conclusionText:
            'Os Sifões de Matéria Umbral estabilizam a descarga dos arquivos sem apagar os registros milenares. As medições apontam um depósito de resíduos impossíveis nas proximidades — vá até o planeta indicado e extraia o material.',
          tag: 'circulo',
          effects: {
            creditsDelta: 620,
            renownDelta: 8,
            consumableId: 'con_umbrais',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O sinal além do horizonte',
      title: '4. Poeira de Lugar Nenhum',
      requiredRenown: 145,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai partículas exóticas e descobre registros de céus que não existem no universo conhecido.',
      narrativeText:
        'Extraindo resíduos estranhos e minerais alterados na zona de queda, os analisadores mostram assinaturas atômicas que não pertencem a nenhuma estrela catalogada. A sonda atravessou regiões cuja gravidade e luz obedecem a outras constantes físicas antes de ser cuspida de volta para cá.',
      choices: [
        {
          id: 'A',
          label: 'Isolar as amostras em câmaras magnéticas para análise comparativa',
          hint: '',
          conclusionText:
            'A extração preserva cronocristais formados pelo salto impossível da sonda. Cruzando sua rota final, os sensores apontam uma distorção em órbita do próximo sistema — escaneie o planeta alvo para rastreá-la.',
          tag: 'analise',
          effects: {
            creditsDelta: 820,
            renownDelta: 9,
            resourceId: 'cronocristais',
            resourceQty: 2,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Submeter o depósito a um pulso de alta frequência para revelar camadas ocultas',
          hint: '',
          conclusionText:
            'O retorno energético fere o casco, mas amplia a leitura espectral e revela o rumo exato dos sinais da sonda. Salte até o próximo sistema indicado e escaneie o planeta alvo em órbita.',
          tag: 'audacia',
          effects: {
            creditsDelta: 980,
            renownDelta: 9,
            hullDelta: -10,
            xpBonus: 95,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O sinal além do horizonte',
      title: '5. Cartas do Impossível',
      requiredRenown: 180,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A varredura confirma sinais provenientes de sistemas estelares que não existem no universo conhecido.',
      narrativeText:
        'Ao escanear o planeta na borda da anomalia, a antena da ponte sintoniza dezenas de faróis fracos carregando telemetria de naves e estações perdidas há séculos. Todos transmitem coordenadas de constelações que não existem em nenhum lugar do universo conhecido.',
      choices: [
        {
          id: 'A',
          label: 'Entregar o mapeamento espectral ao {FAC_A}',
          hint: '',
          conclusionText:
            'Impressionado pela precisão, o {FAC_A} equipa sua nave com um Manto Refrator Umbral para enfrentar distorções severas. O próximo passo é colher amostras puras do fenômeno — vá ao planeta indicado e extraia matéria-fantasma.',
          tag: 'observatorio',
          effects: {
            creditsDelta: 1050,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'barreira_umbral_fotonica' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Partilhar o mapa impossível com o {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} instala um Scanner de Longo Alcance no seu casco para perseguir as fendas periféricas sem perder o rastro. Com o novo sensor ativo, parta para o planeta marcado e extraia matéria-fantasma.',
          tag: 'circulo',
          effects: {
            creditsDelta: 950,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            giveEquipment: { category: 'utility', itemId: 'scanner_longo_alcance' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — O outro lado da realidade
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · O outro lado da realidade',
      title: '6. Matéria-Fantasma',
      requiredRenown: 215,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você coleta matéria-fantasma em uma região onde luz e gravidade funcionam de modo estranho.',
      narrativeText:
        'Extraindo matéria-fantasma e resíduos etéreos na superfície envolta em penumbra, sua tripulação testemunha fenômenos inquietantes: sombras caem na direção oposta à estrela e a gravidade oscila em degraus invisíveis. Essa região está sendo deformada por uma fissura espacial próxima.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar matéria-fantasma pura em contêineres de fase estável',
          hint: '',
          conclusionText:
            'Os cilindros preservam matéria-fantasma que atravessa ligas comuns e servirá para sondar fendas ativas. Siga agora para o coração da zona anômala e realize uma expedição em solo.',
          tag: 'coleta',
          effects: {
            creditsDelta: 1250,
            renownDelta: 9,
            resourceId: 'materia_fantasma',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Registrar todas as variações das leis físicas enquanto reabastece a equipe',
          hint: '',
          conclusionText:
            'As anotações detalham como a física comum se dobra perto da fissura, mantendo a nave abastecida e pronta. Parta para o próximo planeta afetado e realize uma expedição em solo.',
          tag: 'pesquisa',
          effects: {
            creditsDelta: 1100,
            renownDelta: 9,
            suppliesDelta: 35,
            fuelDelta: 25,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · O outro lado da realidade',
      title: '7. Leis Invertidas',
      requiredRenown: 250,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que certas fendas conectam realidades paralelas e não apenas setores distantes.',
      narrativeText:
        'A expedição avança por um vale onde relógios correm em sentidos diferentes a cada passo e ecos chegam antes da voz. No centro de uma clareira vitrificada, os sensores detectam uma fenda translúcida mostrando estrelas completamente diferentes — não é distância espacial, é outra realidade.',
      choices: [
        {
          id: 'A',
          label: 'Lançar uma sonda de curto alcance na borda da fenda para medir o outro lado',
          hint: '',
          conclusionText:
            'A sonda retorna com leituras de pressão cósmica distinta e prova que realidades paralelas tocam o nosso espaço. Escaneie agora o próximo planeta em órbita para verificar se alguém está alargando essas fendas.',
          tag: 'descoberta',
          effects: {
            creditsDelta: 1380,
            renownDelta: 10,
            consumableId: 'sonda_orbital',
            consumableQty: 2,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Colher fragmentos vitrificados formados na fronteira entre as duas realidades',
          hint: '',
          conclusionText:
            'Os cristais de fenda brilham com refração dupla impossível neste universo. Para descobrir o que mantém essas passagens abertas, salte ao próximo sistema e escaneie o planeta alvo.',
          tag: 'coleta',
          effects: {
            creditsDelta: 1300,
            renownDelta: 10,
            resourceId: 'cristal_fenda',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · O outro lado da realidade',
      title: '8. A Passagem Forçada',
      requiredRenown: 285,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você descobre uma estrutura desconhecida tentando abrir uma passagem permanente entre realidades.',
      narrativeText:
        'A varredura profunda revela que a abertura não é apenas um rasgo natural do espaço-tempo. Do outro lado da fenda, uma estrutura colossal de geometria estranha projeta feixes regulares tentando estabilizar e ampliar uma passagem permanente para o nosso universo.',
      choices: [
        {
          id: 'A',
          label: 'Gravar o padrão geométrico da estrutura sem emitir resposta de rádio',
          hint: '',
          conclusionText:
            'O sigilo evita sobrecargas na antena e entrega provas irrefutáveis do projeto do outro lado. Leve esses registros até o próximo planeta habitado e converse com o {FAC_A} e o {FAC_B}.',
          tag: 'observatorio',
          effects: {
            creditsDelta: 1550,
            renownDelta: 10,
            resourceId: 'materia_escura',
            resourceQty: 2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Forçar os sensores através da fenda para capturar o campo energético completo',
          hint: '',
          conclusionText:
            'O retorno dimensional danifica placas externas do casco, mas registra a assinatura da estrutura com nitidez total. Vá ao porto habitado indicado para apresentar a descoberta às duas facções.',
          tag: 'audacia',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            hullDelta: -12,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · O outro lado da realidade',
      title: '9. Fechar ou Escutar',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_A} quer fechar todas as fendas; o {FAC_B} acredita que elas permitem falar com outras realidades.',
      narrativeText:
        'Na sala de conferência sombreada por projeções estelares, os dois polos dos Umbrais Fotônicos entram em choque. O {FAC_A} exige selar cada fenda para proteger o universo; já o {FAC_B} defende que essa ponte permitirá dialogar com civilizações de outras realidades.',
      choices: [
        {
          id: 'A',
          label: 'Defender a contenção imediata das fendas junto ao {FAC_A}',
          hint: '',
          conclusionText:
            'O {FAC_A} financia equipamentos de fechamento, enquanto o {FAC_B} recua frustrado. Horas depois, seu receptor capta uma transmissão estranha vinda da fronteira — escaneie o planeta alvo para identificá-la.',
          tag: 'observatorio',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -3,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Apoiar os estudos de comunicação do {FAC_B} sob cautela',
          hint: '',
          conclusionText:
            'O {FAC_B} amplia sua confiança e oferece acesso a tradutores espectrais experimentais. Logo ao deixar a órbita, um sinal inédito invade sua ponte — escaneie o próximo planeta para rastrear quem está chamando.',
          tag: 'circulo',
          effects: {
            creditsDelta: 1450,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · O outro lado da realidade',
      title: '10. Mensagens do Amanhã',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Os sinais vindos das fendas começam a revelar acontecimentos futuros envolvendo você.',
      narrativeText:
        'Ao varrer o planeta de monitoramento, os alto-falantes da ponte reproduzem sua própria voz narrando decisões e batalhas que ainda não aconteceram. Os sinais das fendas deixaram de ser apenas ecos de outros sistemas: agora vazam acontecimentos futuros envolvendo você e sua nave.',
      choices: [
        {
          id: 'A',
          label: 'Arquivar as transmissões em memória isolada para evitar pânico a bordo',
          hint: '',
          conclusionText:
            'A tripulação mantém a calma e recebe capacitores de proteção para enfrentar distorções iminentes. Os registros apontam um posto de escuta próximo atingido pelo mesmo eco — desça lá em expedição.',
          tag: 'prudencia',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Decodificar todas as previsões para rastrear de qual ponto no tempo elas chegam',
          hint: '',
          conclusionText:
            'O esforço mental abala parte da tripulação ao ouvir detalhes do próprio futuro, mas fixa as coordenadas de um posto onde a mesma gravação já havia aparecido. Realize uma expedição em solo lá.',
          tag: 'coragem',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · O outro lado da realidade',
      title: '11. O Diário Que Ainda Não Escrevi',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Em um posto de escuta, você encontra mensagens suas enviadas de um futuro onde a barreira ruiu.',
      narrativeText:
        'Dentro do posto de escuta coberto por geada estática, sua expedição acessa bancos de dados gravados horas antes — porém datados de semanas à frente. As mensagens avisam que uma ruptura entre universos se aproxima e indicam onde encontrar os materiais capazes de estabilizar sua nave.',
      choices: [
        {
          id: 'A',
          label: 'Baixar as coordenadas dos cristais estabilizadores apontados nos registros futuros',
          hint: '',
          conclusionText:
            'Os mapas levam a uma jazida rara de matéria exótica necessária para atravessar fendas múltiplas. Siga até o planeta indicado e extraia os recursos antes que a distorção feche o acesso.',
          tag: 'preparo',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            consumableId: 'con_umbrais',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Recuperar os arquivos completos de telemetria temporal da estação',
          hint: '',
          conclusionText:
            'Você coleta relíquias de medição preservadas que explicam como o tempo escorre nas fendas. Parta agora para o depósito marcado no sistema vizinho e extraia os materiais de ancoragem.',
          tag: 'arquivo',
          effects: {
            creditsDelta: 1900,
            renownDelta: 10,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · O outro lado da realidade',
      title: '12. Âncoras de Fenda',
      requiredRenown: 425,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com matéria exótica e tecnologia antiga coletadas, você prepara a nave para navegar entre buracos negros.',
      narrativeText:
        'Extraindo matéria exótica e cristais de fenda sob auroras negras, sua equipe constrói âncoras gravitacionais para o casco. Sem esses estabilizadores, qualquer aproximação da região onde os buracos negros estão se conectando rasgaria a nave antes do pouso.',
      choices: [
        {
          id: 'A',
          label: 'Instalar um Módulo de Camuflagem Tática para ocultar a nave de ecos dimensionais',
          hint: '',
          conclusionText:
            'A camuflagem reduz interferências externas e prepara sua aproximação silenciosa da convergência. Antes do salto, converse com os representantes do {FAC_A} e do {FAC_B} no próximo planeta habitado.',
          tag: 'furtivo',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'utility', itemId: 'camuflagem_tatica' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Concentrar reservas máximas de matéria exótica e células de dobra',
          hint: '',
          conclusionText:
            'O compartimento fecha carregado de combustível e matéria exótica pronta para o salto extremo. Vá ao porto habitado indicado para conversar com as lideranças umbrais antes de cruzar para a zona de singularidades.',
          tag: 'reserva',
          effects: {
            creditsDelta: 2100,
            renownDelta: 11,
            fuelDelta: 45,
            resourceId: 'materia_exotica',
            resourceQty: 2,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · O outro lado da realidade',
      title: '13. O Limiar das Sombras',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Diante das evidências futuras, {FAC_A} e {FAC_B} entregam seus últimos dados sobre os buracos negros.',
      narrativeText:
        'No último enclave habitado antes da zona escura, anciãos do {FAC_A} e sábios do {FAC_B} analisam as previsões que chegaram com sua voz. Ambos percebem que algo grandioso está acontecendo onde múltiplos buracos negros convergem.',
      choices: [
        {
          id: 'A',
          label: 'Receber do {FAC_A} chaves de navegação profunda e kits de reparo',
          hint: '',
          conclusionText:
            'O {FAC_A} entrega kits de reparo e mapas antigos das rotas gravitacionais seguras. Salte até a borda da convergência e escaneie o planeta alvo para localizar a rede de buracos negros.',
          tag: 'observatorio',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Aceitar os códigos harmônicos e suprimentos do {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} abastece a tripulação e compartilha frequências para tentar decifrar a estrutura central sem disparar alarmes. Voe até a borda da zona anômala e escaneie o planeta alvo.',
          tag: 'circulo',
          effects: {
            creditsDelta: 2100,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            suppliesDelta: 40,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · O outro lado da realidade',
      title: '14. Rede de Singularidades',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Seus sensores revelam vários buracos negros interligados convergindo para um único ponto oculto.',
      narrativeText:
        'Da órbita alta na fronteira escura, a varredura gravitacional desenha uma teia impressionante: vários buracos negros antes isolados estão ligados por pontes de distorção que convergem para uma região central silenciosa. É ali que as duas realidades estão se tocando.',
      choices: [
        {
          id: 'A',
          label: 'Mapear os corredores seguros entre os horizontes de eventos sem forçar os motores',
          hint: '',
          conclusionText:
            'Você traça uma rota limpa e ainda captura fragmentos de tecnologia antiga à deriva nas marés gravitacionais. Agora desça em expedição num posto avançado abandonado para calibrar os saltos finais.',
          tag: 'cautela',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Aproximar os sensores da ponte gravitacional para medir o ritmo da ruptura',
          hint: '',
          conclusionText:
            'A tensão no casco confirma que a separação entre mundos está cedendo rápido, apesar da exaustão da equipe. Realize uma expedição em solo no posto de calibração próximo para preparar a travessia.',
          tag: 'urgencia',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'con_umbrais',
            consumableQty: 2,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · O outro lado da realidade',
      title: '15. O Mapa das Fendas',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você recupera os códigos de navegação para atravessar a região onde os buracos negros se conectam.',
      narrativeText:
        'Em um observatório selado na borda da teia gravitacional, sua expedição desperta terminais antigos que monitoravam a região há milênios. Os arquivos revelam o ponto exato da estrutura central suspensa entre os buracos negros — e entregam os vetores seguros para alcançá-la.',
      choices: [
        {
          id: 'A',
          label: 'Carregar os vetores completos junto com reservas de matéria-fantasma',
          hint: '',
          conclusionText:
            'Com os vetores e a matéria-fantasma estabilizados no compartimento, sua nave está pronta para entrar na zona dos buracos negros conectados. Salte até lá e escaneie o planeta âncora em órbita.',
          tag: 'navegacao',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            resourceId: 'materia_fantasma',
            resourceQty: 3,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Abastecer os tanques ao máximo para suportar a distorção temporal da travessia',
          hint: '',
          conclusionText:
            'Tanques plenos garantem manobra livre mesmo sob dilatação temporal intensa. Avance até o coração da teia de singularidades e escaneie o planeta alvo para revelar a estrutura.',
          tag: 'preparo',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            fuelDelta: 50,
            suppliesDelta: 35,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — A fronteira entre mundos
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · A fronteira entre mundos',
      title: '16. O Cruzamento dos Abismos',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você alcança uma estrutura colossal situada onde vários buracos negros estão conectados.',
      narrativeText:
        'Atravessando o labirinto escuro entre horizontes de eventos, a varredura orbital finalmente revela o coração do mistério: exatamente onde os buracos negros se conectam paira uma estrutura colossal de anéis negros e luz refratada, mantendo duas realidades distintas diante uma da outra.',
      choices: [
        {
          id: 'A',
          label: 'Alinhar a aproximação pelos ângulos mortos da gravidade para evitar atrito',
          hint: '',
          conclusionText:
            'A nave desliza sem ruído até a doca silenciosa da estrutura e coleta artefatos preservados. Agora desça em expedição no interior da máquina para descobrir por que as fendas estão se abrindo.',
          tag: 'precisao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Romper o véu de estática diretamente até o hangar principal',
          hint: '',
          conclusionText:
            'A pressão dimensional castiga o casco, mas abre o hangar principal e libera células de antimatéria intactas. Avance agora em expedição para investigar o mecanismo interno.',
          tag: 'impeto',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            hullDelta: -18,
            resourceId: 'antimateria',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · A fronteira entre mundos',
      title: '17. A Barreira Que Sangra',
      requiredRenown: 600,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que não há invasor: a estrutura impede que uma realidade instável invada a outra.',
      narrativeText:
        'Nos corredores espelhados da estrutura entre os buracos negros, sua expedição descobre a verdade absoluta: não existe exército invasor do outro lado. A máquina está mantendo duas realidades separadas para impedir que uma dimensão instável invada e dissolva a outra — mas o mecanismo está falhando.',
      choices: [
        {
          id: 'A',
          label: 'Copiar os esquemas do separador dimensional para avaliar reparo ou ponte segura',
          hint: '',
          conclusionText:
            'Os esquemas mostram que é possível restaurar a barreira, abrir uma conexão controlada ou destruir tudo de vez. Para preparar qualquer uma das opções, extraia cristais de fenda e energia no setor auxiliar próximo.',
          tag: 'conhecimento',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'cristal_fenda',
            resourceQty: 3,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Reforçar os selos temporários com Sifões de Matéria Umbral para conter a ruptura',
          hint: '',
          conclusionText:
            'Você desacelera o rasgo entre os universos e abastece o estoque com Sifões de Matéria Umbral extras. Siga agora até o ponto próximo marcado e extraia os materiais finais para o núcleo.',
          tag: 'contencao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            consumableId: 'con_umbrais',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · A fronteira entre mundos',
      title: '18. Sutura Dimensional',
      requiredRenown: 635,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo matéria escura e cronocristais, você monta o catalisador para selar, conectar ou destruir a estrutura.',
      narrativeText:
        'Enquanto a fronteira entre as duas realidades estala com raios violetas, sua nave extrai matéria escura e cronocristais dos acumuladores de borda. Com esses elementos reunidos, você carrega o catalisador capaz de decidir o destino dos dois universos.',
      choices: [
        {
          id: 'A',
          label: 'Comprimir matéria escura de alta densidade para o ajuste definitivo da barreira',
          hint: '',
          conclusionText:
            'As marés de gravidade exigem esforço do casco, mas rendem matéria escura pura para o comando final. Retorne ao posto avançado combinado e converse pela última vez com {FAC_A} e {FAC_B}.',
          tag: 'estabilidade',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            hullDelta: -16,
            resourceId: 'materia_escura',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Proteger a extração com capacitores de escudo para poupar a estrutura da nave',
          hint: '',
          conclusionText:
            'A carga é recolhida com segurança, deixando a tripulação exausta pela dilatação temporal, porém pronta. Vá até o ponto de encontro no próximo planeta para o conselho final das duas facções.',
          tag: 'prudencia',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            crewHealthDelta: -10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · A fronteira entre mundos',
      title: '19. Entre Dois Universos',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} colocam diante de você o peso de escolher o destino de duas realidades.',
      narrativeText:
        'Na câmara silenciosa às portas da convergência, o {FAC_A} pede que restaure a barreira fechada para salvar nosso universo; o {FAC_B} implora por uma conexão controlada para não abandonar a outra realidade ao colapso. Ambos sabem que destruir a estrutura condenaria um mundo inteiro.',
      choices: [
        {
          id: 'A',
          label: 'Exigir autonomia absoluta para decidir diante do núcleo entre as realidades',
          hint: '',
          conclusionText:
            '{FAC_A} e {FAC_B} inclinam-se diante da gravidade do momento e entregam suas chaves mestras. Tudo está nas suas mãos — retorne em expedição final ao coração da estrutura entre os buracos negros.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 3350,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Garantir suprimentos e reservas para amparar o setor após o impacto da decisão',
          hint: '',
          conclusionText:
            'As estações despejam suprimentos e fundos de emergência no seu compartimento para enfrentar qualquer consequência. Agora avance para a expedição final diante da fronteira entre mundos.',
          tag: 'amparo',
          effects: {
            creditsDelta: 3800,
            renownDelta: 12,
            suppliesDelta: 40,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · A fronteira entre mundos',
      title: '20. A Fronteira Entre Mundos',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Entre os buracos negros conectados, você decide entre restaurar, conectar ou destruir a fronteira entre realidades.',
      narrativeText:
        'No centro absoluto da estrutura entre os buracos negros, as duas realidades cintilam lado a lado como reflexos em vidro rachado. Você pode restaurar o mecanismo de separação, abrir uma conexão controlada ou destruir a estrutura — sabendo que pode condenar uma realidade inteira, enquanto descobre que o universo conhecido é apenas um entre muitos.',
      choices: [
        {
          id: 'A',
          label: 'Restaurar integralmente o mecanismo e selar as duas realidades em segurança',
          hint: '',
          conclusionText:
            'Você recompõe os anéis de contenção e fecha cada fenda: os buracos negros voltam ao silêncio habitual e nosso universo fica protegido da ruptura. Para sempre, os Umbrais guardarão o segredo de que o cosmos conhecido é apenas uma das muitas realidades existentes.',
          tag: 'restaurar_mecanismo',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Estabelecer uma conexão controlada para estabilizar e comunicar ambas as realidades',
          hint: '',
          conclusionText:
            'Você equilibra a pressão entre os dois lados e transforma o rasgo em uma janela estreita e segura. Sinais calmos começam a cruzar a ponte entre mundos, inaugurando uma nova era ao provar que nosso universo é apenas um entre infinitas realidades.',
          tag: 'conexao_controlada',
          effects: {
            creditsDelta: 6500,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'cristal_fenda',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Destruir a estrutura para forçar o colapso da outra realidade antes que invada esta',
          hint: '',
          conclusionText:
            'Você detona o eixo central entre os buracos negros: a ponte dimensional desmorona em um clarão negro, condenando a realidade instável ao desaparecimento para salvar este universo de imediato. No silêncio que resta, fica a certeza sombria de quantos outros mundos existem além do horizonte.',
          tag: 'destruir_estrutura',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -4,
            resourceId: 'materia_escura',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const FERRONITAS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'ferronitas',
  factionIds: ['fac_ferronitas_1', 'fac_ferronitas_2'],
  speciesId: 'ferronitas',
  title: 'O Legado da Forja',
  themes: 'Construção · Engenharia · Tradição',
  premise:
    'Uma série de falhas estruturais começa a atingir os maiores estaleiros Ferronitas. O problema parece estar relacionado à qualidade dos materiais, mas as investigações revelam uma antiga sabotagem industrial.',
  accentColor: '#fbbf24',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — A liga defeituosa
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · A liga defeituosa',
      title: '1. O Lote Rompido',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} contrata você para transportar amostras de uma liga metálica defeituosa.',
      narrativeText:
        'Nos cais pesados da {FAC_A}, vigas recém-forjadas exibem rachaduras inexplicáveis depois de poucas semanas no vácuo. Os inspetores fecham contrato com você para transportar lotes da liga defeituosa até outros centros de análise — e descobrir onde o metal começou a falhar.',
      choices: [
        {
          id: 'A',
          label: 'Assumir o transporte pesado com garantia de prazo para a {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} paga adiantado e abastece seus tanques enquanto lacra os contêineres da liga comprometida no compartimento. Ao chegar ao centro de análise indicado, escaneie o planeta alvo para identificar estações afetadas pelo mesmo lote.',
          tag: 'guilda',
          effects: {
            creditsDelta: 460,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Enviar uma cópia selada da amostra aos {FAC_B}',
          hint: '',
          conclusionText:
            'Os {FAC_B} agradecem o respeito à tradição da forja e enviam uma sonda orbital calibrada para rastrear desvios metalúrgicos. No próximo sistema, escaneie o planeta alvo em órbita.',
          tag: 'mestres',
          effects: {
            creditsDelta: 330,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · A liga defeituosa',
      title: '2. Ecos nas Vigas',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você descobre a mesma liga presente em estações, cargueiros e estruturas construídas há séculos.',
      narrativeText:
        'Varrendo as docas e antigas plataformas em órbita, os espectrômetros da sua nave detectam um dado perturbador: a mesma assinatura da liga defeituosa não existe apenas nos estaleiros recentes, mas também em estações, cargueiros e muralhas forjadas há séculos.',
      choices: [
        {
          id: 'A',
          label: 'Catalogar as estruturas seculares e reforçar os reparos de bordo',
          hint: '',
          conclusionText:
            'Os registros apontam um antigo complexo de estaleiros no solo que ainda preserva chapas da primeira fundição. Desça lá em expedição para comparar a liga antiga com os lotes atuais.',
          tag: 'registro',
          effects: {
            creditsDelta: 520,
            renownDelta: 8,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Priorizar a análise dos cargueiros antigos para isolar o padrão de fratura',
          hint: '',
          conclusionText:
            'Você confirma que as peças antigas permanecem firmes enquanto as novas desmoronam. Para descobrir o segredo dessa diferença, realize uma expedição em solo no complexo metalúrgico marcado.',
          tag: 'engenharia',
          effects: {
            creditsDelta: 620,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · A liga defeituosa',
      title: '3. A Marca da Bigorna',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Nas placas seculares, você encontra marcas de uma técnica de fabricação ancestral dada como perdida.',
      narrativeText:
        'Atravessando galerias abandonadas de um estaleiro centenário, sua equipe compara vigas novas rachadas com blindagens antigas impecáveis. Sob microscópio, as chapas seculares exibem tramas microscópicas contínuas — marca de uma técnica ancestral supostamente perdida pelos Ferronitas.',
      choices: [
        {
          id: 'A',
          label: 'Recolher retalhos de titânio secular e preservar a gravura do artesão',
          hint: '',
          conclusionText:
            'As placas trazem selos antigos que apenas os mais velhos da Bigorna Eterna sabem ler. Leve as amostras até o próximo planeta habitado para conversar com os {FAC_B}.',
          tag: 'mestres',
          effects: {
            creditsDelta: 650,
            renownDelta: 9,
            resourceId: 'titanio',
            resourceQty: 3,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Separar cargas de liga líquida autorreparadora dos cofres do estaleiro',
          hint: '',
          conclusionText:
            'Você recupera ampolas raras de Liga Líquida Autorreparadora ainda utilizáveis e registra os selos industriais. Siga até o entreposto habitado indicado para conversar com os {FAC_B}.',
          tag: 'guilda',
          effects: {
            creditsDelta: 600,
            renownDelta: 8,
            consumableId: 'con_ferronitas',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · A liga defeituosa',
      title: '4. Segredo de Têmpera',
      requiredRenown: 145,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Os {FAC_B} reconhecem a técnica ancestral e pedem minérios puros para testar a reação.',
      narrativeText:
        'Diante das forjas vulcânicas do santuário, os {FAC_B} examinam sua amostra e confirmam o selo ancestral perdido há séculos. Eles suspeitam de adulteração deliberada na matéria-prima atual e pedem que você colha minérios virgens de referência para provar a fraude.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o protocolo rigoroso dos {FAC_B} para colher minério livre de contaminação',
          hint: '',
          conclusionText:
            'Os {FAC_B} abrem crédito em suas oficinas e entregam mapas de um veio mineral intocado. Parta para o planeta indicado e extraia minérios puros para o teste comparativo.',
          tag: 'mestres',
          effects: {
            creditsDelta: 740,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Exigir suporte logístico da {FAC_A} para acelerar a extração em escala',
          hint: '',
          conclusionText:
            'A {FAC_A} fornece suprimentos extras e libera permissão de mineração em um depósito estratégico. Siga até o planeta alvo e extraia minérios para confrontar a composição dos lotes.',
          tag: 'guilda',
          effects: {
            creditsDelta: 820,
            renownDelta: 9,
            suppliesDelta: 30,
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · A liga defeituosa',
      title: '5. Pureza em Prova',
      requiredRenown: 180,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'A comparação química prova que as falhas nos estaleiros vêm de sabotagem industrial e não de desgaste natural.',
      narrativeText:
        'Extraindo ferro puro e níquel refinado do veio virgem, os fornos de bordo realizam o teste lado a lado. O resultado é incontestável: o metal natural forjado corretamente não racha — alguém alterou propositalmente as fórmulas nos estaleiros Ferronitas seguindo pistas de uma antiga instalação proibida.',
      choices: [
        {
          id: 'A',
          label: 'Entregar o laudo completo à {FAC_A} pedindo reforço imediato de defesa',
          hint: '',
          conclusionText:
            'A {FAC_A} instala uma Barreira Gravitacional Cinética na sua nave e marca as coordenadas da fundição antiga suspeita. Voe até o planeta indicado e realize uma expedição em solo.',
          tag: 'guilda',
          effects: {
            creditsDelta: 1050,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'barreira_gravitacional_cinetica' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Compartilhar a descoberta com os {FAC_B} para localizar a forja ancestral',
          hint: '',
          conclusionText:
            'Os {FAC_B} equipam sua nave com uma Perfuratriz Bio-Mineral Pesada para abrir galerias seladas no solo. Siga a pista metalúrgica até o próximo planeta e realize uma expedição em solo.',
          tag: 'mestres',
          effects: {
            creditsDelta: 950,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            giveEquipment: { category: 'extractor', itemId: 'broca_pesada_silicoide' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A receita proibida
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A receita proibida',
      title: '6. Fornalhas Esquecidas',
      requiredRenown: 215,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Em instalações industriais abandonadas, você descobre um metal antigo capaz de se regenerar após sofrer danos.',
      narrativeText:
        'Descendo em uma gigantesca fundição abandonada por uma civilização extinta, sua expedição vê placas metálicas antigas fecharem seus próprios arranhões após um disparo de teste. Essa receita esquecida criava ligas capazes de se regenerar sozinhas — mas exigia um catalisador raro e perigoso.',
      choices: [
        {
          id: 'A',
          label: 'Recolher amostras de ligas avançadas dos cadinhos intactos',
          hint: '',
          conclusionText:
            'Você guarda placas regenerativas raras e descobre nos manuais antigos que o processo depende de um elemento altamente volátil ao calor. Vá ao depósito indicado e extraia amostras desse composto.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 1250,
            renownDelta: 9,
            resourceId: 'ligas_avancadas',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Copiar os diagramas térmicos das fornalhas antes que o teto desabe',
          hint: '',
          conclusionText:
            'Os diagramas revelam que, fora da temperatura exata, o elemento catalisador reage com violência explosiva. Siga até a jazida apontada pelos sensores para extrair e testar esse mineral reativo.',
          tag: 'prudencia',
          effects: {
            creditsDelta: 1120,
            renownDelta: 9,
            suppliesDelta: 35,
            fuelDelta: 25,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A receita proibida',
      title: '7. O Elemento Volátil',
      requiredRenown: 250,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você confirma que o elemento raro da liga regenerativa explode violentamente fora de faixas rígidas de calor.',
      narrativeText:
        'Extraindo compostos sulfurosos e fluidos magmáticos em uma cratera instável, seus instrumentos confirmam o segredo mortal da receita antiga: em doses mínimas e temperaturas precisas, o elemento sela o metal; em excesso ou aquecimento errado, estoura as vigas por dentro como uma bomba.',
      choices: [
        {
          id: 'A',
          label: 'Selar amostras de magma estabilizado para rastrear lotes adulterados',
          hint: '',
          conclusionText:
            'Com o padrão químico isolado, fica fácil detectar quando o elemento foi misturado para sabotar aço comum. Salte para a rota dos cargueiros industriais e escaneie o planeta alvo para flagrar os contaminadores.',
          tag: 'investigacao',
          effects: {
            creditsDelta: 1380,
            renownDelta: 10,
            resourceId: 'magma',
            resourceQty: 3,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Calibrar sondas de varredura térmica para detectar a assinatura do composto',
          hint: '',
          conclusionText:
            'As sondas orbitais recebem o perfil exato do elemento explosivo usado na sabotagem. Agora parta para o corredor comercial indicado e escaneie o planeta alvo para encontrar quem está contaminando os estoques.',
          tag: 'rastreio',
          effects: {
            creditsDelta: 1280,
            renownDelta: 10,
            consumableId: 'sonda_orbital',
            consumableQty: 2,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A receita proibida',
      title: '8. Contaminação Silenciosa',
      requiredRenown: 285,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Um grupo clandestino está contaminando os estoques Ferronitas para derrubar os estaleiros e tomar o poder.',
      narrativeText:
        'Ao escanear o pátio orbital clandestino fora das rotas registradas, suas câmeras flagam barcaças sem bandeira despejando o elemento volátil nos carregamentos de minério rumo aos maiores estaleiros Ferronitas. O plano é claro: quebrar os estaleiros tradicionais e assumir o monopólio da indústria.',
      choices: [
        {
          id: 'A',
          label: 'Gravar os códigos das barcaças e apreender placas de platina contrabandeadas',
          hint: '',
          conclusionText:
            'Você reúne provas incontestáveis contra o cartel sabotador e recolhe platina desviada. Leve essa revelação urgente ao próximo planeta habitado para enfrentar o debate entre a {FAC_A} e os {FAC_B}.',
          tag: 'guilda',
          effects: {
            creditsDelta: 1550,
            renownDelta: 10,
            resourceId: 'platina',
            resourceQty: 2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Forçar um bloqueio curto para interceptar a rota de saída dos sabotadores',
          hint: '',
          conclusionText:
            'Os disparos de fuga riscam seu casco, mas fixam o endereço do depósito clandestino do grupo. Siga primeiro ao porto habitado indicado para conversar com a {FAC_A} e os {FAC_B} sobre como reagir.',
          tag: 'audacia',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            hullDelta: -12,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A receita proibida',
      title: '9. O Preço da Escala',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} quer produzir a liga regenerativa em larga escala; os {FAC_B} temem acidentes irreversíveis.',
      narrativeText:
        'Na assembleia fechada entre fundidores e anciãos, a descoberta da liga antiga divide os Ferronitas. A {FAC_A} exige produzir o metal regenerativo em escala industrial para superar a crise; já os {FAC_B} temem que a pressa destrua a arte tradicional e cause catástrofes.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar o projeto de escala da {FAC_A} mediante testes rígidos contra sabotagem',
          hint: '',
          conclusionText:
            'A {FAC_A} aprova verba alta para desmantelar os sabotadores, embora os {FAC_B} lamentem a ambição industrial. Com os manifestos do cartel em mãos, desça em expedição na base clandestina marcada.',
          tag: 'guilda',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -3,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Endossar a cautela dos {FAC_B} priorizando o expurgo dos lotes',
          hint: '',
          conclusionText:
            'Os {FAC_B} celebram sua defesa da segurança na forja e confiam a você os registros de acesso do cartel. Parta para o depósito clandestino indicado e realize uma expedição em solo.',
          tag: 'mestres',
          effects: {
            creditsDelta: 1450,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A receita proibida',
      title: '10. O Covil da Escória',
      requiredRenown: 355,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No depósito clandestino dos sabotadores, você encontra pistas apontando para a instalação original intacta.',
      narrativeText:
        'Invadindo os túneis da fundição clandestina, sua equipe desativa as misturadoras adulteradas e captura os líderes da sabotagem antes que detonem outro estaleiro. Nos arquivos do chefe, porém, surge uma surpresa maior: o cartel descobriu a localização de uma instalação original ainda em funcionamento.',
      choices: [
        {
          id: 'A',
          label: 'Capturar as ligas puras e garantir kits de reparo antes do incêndio dos arquivos',
          hint: '',
          conclusionText:
            'Os códigos salvos revelam em qual setor industrial ocorreu o último desvio de carga limpa. Agora vá ao depósito mineiro indicado para extrair metais puros e conter os estoques contaminados.',
          tag: 'controle',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Derrubar os cadinhos explosivos manualmente para salvar os operários escravizados',
          hint: '',
          conclusionText:
            'Todos os operários escapam do calor sufocante, embora a fumaça metálica cobre esforço severo da sua tripulação. Siga ao próximo ponto mineral para extrair ligas limpas e proteger os estaleiros restantes.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A receita proibida',
      title: '11. Expurgo das Reservas',
      requiredRenown: 390,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo metais puros para substituir os lotes contaminados, seus sensores captam consumo anômalo no setor.',
      narrativeText:
        'Extraindo carbono cristalizado e minérios limpos para substituir as reservas comprometidas dos estaleiros, sua equipe nota uma anomalia nos leitores gravitacionais. Grandes reservas de metal refinado não estão sendo roubadas por piratas — algo distante está puxando metal pelo espaço.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar carbono cristalizado para blindar as futuras estruturas da {FAC_A}',
          hint: '',
          conclusionText:
            'O carbono cristalizado enche o compartimento e garante resistência excepcional para sua nave. Salte até a borda do quadrante suspeito e escaneie o planeta alvo para identificar o que atrai tanto metal.',
          tag: 'construcao',
          effects: {
            creditsDelta: 1900,
            renownDelta: 10,
            resourceId: 'carbono_cristalizado',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Abastecer os tanques com células extras e Liga Líquida Autorreparadora',
          hint: '',
          conclusionText:
            'Com a nave pronta e abastecida para cruzar setores densos em detritos, seus sensores seguem o rastro do metal desaparecido. Escaneie o planeta alvo no próximo sistema.',
          tag: 'preparacao',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            fuelDelta: 45,
            consumableId: 'con_ferronitas',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A receita proibida',
      title: '12. Sinais da Matriz',
      requiredRenown: 425,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A varredura localiza o rastro da instalação original de onde veio a tecnologia da liga regenerativa.',
      narrativeText:
        'Ao varrer a órbita do setor periférico, seus radares detectam comboios inteiros de sucata metálica sendo desviados por um pulso magnético regular. A assinatura idêntica à das placas seculares aponta enfim para o sistema onde permanece oculta a instalação original da liga regenerativa.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar placas de basalto reforçado dos destroços em órbita',
          hint: '',
          conclusionText:
            'Você monta Placas de Basalto Reforçado na defesa da nave com peças intactas do campo de detritos. Antes de partir até o sistema original, converse com a {FAC_A} e os {FAC_B} no porto habitado combinado.',
          tag: 'defesa',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'placas_basalto_reforcado' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Seguir o rastro magnético até o limite seguro para triangular o núcleo',
          hint: '',
          conclusionText:
            'Estilhaços orbitais riscam seu casco, mas cravam a posição exata da instalação precursora. Retorne primeiro ao porto habitado indicado para alinhar apoio total da {FAC_A} e dos {FAC_B}.',
          tag: 'audacia',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            hullDelta: -14,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A receita proibida',
      title: '13. Aliança na Bigorna',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} suspendem as disputas para apoiar sua expedição até a instalação original.',
      narrativeText:
        'No grande pátio da forja principal, diretores da {FAC_A} e anciãos da Bigorna Eterna deixam de lado o conflito diante do perigo comum. A sabotagem era apenas a cortina de fumaça: alguém despertou a instalação original e ela pode devorar os metais de sistemas inteiros.',
      choices: [
        {
          id: 'A',
          label: 'Exigir suprimentos industriais e ligas reservas da {FAC_A} para a travessia',
          hint: '',
          conclusionText:
            'A {FAC_A} despeja créditos e suprimentos para sustentar a campanha até o sistema precursor. Siga até o posto avançado marcado próximo ao destino e realize uma expedição em solo para abrir as defesas antigas.',
          tag: 'guilda',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            suppliesDelta: 40,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Pedir aos {FAC_B} chaves ancestrais de têmpera para entrar na instalação viva',
          hint: '',
          conclusionText:
            'Os {FAC_B} confiam a você relíquias rituais e autorizações antigas que reconhecem as marcas de forja do núcleo. Desça em expedição no entreposto precursor indicado para destravar a rota final.',
          tag: 'mestres',
          effects: {
            creditsDelta: 2100,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            consumableId: 'con_ferronitas',
            consumableQty: 2,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A receita proibida',
      title: '14. Guardiões da Forja Antiga',
      requiredRenown: 495,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Em um posto avançado precursor, você descobre que a instalação original era uma defesa planetária colossal.',
      narrativeText:
        'Dentro de um bunker blindado gravado com runas metalúrgicas pré-galácticas, sua expedição traduz os projetos da obra misteriosa. A liga regenerativa não foi feita para simples comércio: serviu para erguer uma gigantesca estrutura de defesa planetária cujo núcleo ainda responde.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar os módulos de tecnologia antiga com as plantas da defesa planetária',
          hint: '',
          conclusionText:
            'As plantas revelam tanto os pontos de desligamento quanto os estabilizadores térmicos do núcleo ativo. Para montar a blindagem necessária antes de entrar lá, extraia metais densos no próximo planeta.',
          tag: 'engenharia',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Recolher as placas mestras de calibração antes da selagem automática da câmara',
          hint: '',
          conclusionText:
            'Você salva as placas mestras por segundos, embora o calor das comportas esgote sua equipe. Siga até a jazida marcada no sistema vizinho e extraia metais densos para forjar o escudo final.',
          tag: 'urgencia',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A receita proibida',
      title: '15. Têmpera Extrema',
      requiredRenown: 530,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com metais densos e armamento reforçado, sua nave está pronta para enfrentar a instalação original.',
      narrativeText:
        'Extraindo metais densos sob alta gravidade e calor tectônico, sua tripulação forja no próprio convés o reforço estrutural da nave. Com as chaves da câmara precursora e o casco temperado, resta saltar para o sistema onde a gigantesca estrutura de defesa está despertando.',
      choices: [
        {
          id: 'A',
          label: 'Estocar metais densos e combustível máximo para manobrar no campo magnético',
          hint: '',
          conclusionText:
            'Os tanques cheios e as placas densas no compartimento dão autonomia total no campo da megaestrutura. Salte até o sistema original e escaneie o planeta alvo para localizar o núcleo ativo.',
          tag: 'logistica',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            fuelDelta: 50,
            resourceId: 'metais_densos',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Integrar um Acelerador Cinético de Forja para romper barreiras metálicas',
          hint: '',
          conclusionText:
            'O Acelerador Cinético de Forja brilha pronto para abrir passagem caso as sentinelas da estrutura reajam. Ao chegar ao sistema de destino, escaneie o planeta alvo em órbita.',
          tag: 'forca',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'acelerador_ferronita' },
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — A obra definitiva
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · A obra definitiva',
      title: '16. A Muralha Viva',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você encontra a gigantesca estrutura de defesa planetária se reconstruindo ao redor do mundo original.',
      narrativeText:
        'Ao entrar no sistema e concluir a varredura orbital, a cena paralisa a ponte de comando: envolvendo o planeta inteiro ergue-se uma gigantesca estrutura de defesa feita da liga regenerativa. Braços magnéticos puxam asteroides metálicos e cargueiros abandonados, fundindo-os em tempo real na armadura viva.',
      choices: [
        {
          id: 'A',
          label: 'Aproximar-se pelos corredores de manutenção usando o selo dos {FAC_B}',
          hint: '',
          conclusionText:
            'As comportas antigas reconhecem as marcas de têmpera e abrem passagem limpa, rendendo relíquias da primeira forja. Já a bordo da estrutura, realize uma expedição em solo até o núcleo ativo.',
          tag: 'tradicao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Cortar diretamente através da chuva de detritos atraídos pelo núcleo',
          hint: '',
          conclusionText:
            'Impactos de metal sólido castigam o casco, mas colocam sua nave direto na doca central com acesso a artefatos antigos. Desça agora em expedição para confrontar o núcleo da estrutura.',
          tag: 'impeto',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            hullDelta: -18,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · A obra definitiva',
      title: '17. Fome de Metal',
      requiredRenown: 600,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'O núcleo ainda ativo da defesa começou a se reconstruir sozinho, consumindo todo o metal disponível no sistema.',
      narrativeText:
        'Nos salões incandescentes ao redor do núcleo central, sua expedição confirma o motivo da crise: após séculos adormecida, a instalação iniciou sua reconstrução automática. Sem supervisão, o núcleo suga todo o metal disponível no sistema — ameaçando desmanchar luas inteiras e naves próximas.',
      choices: [
        {
          id: 'A',
          label: 'Mapear os dutos de alimentação para interromper, estabilizar ou redirecionar o núcleo',
          hint: '',
          conclusionText:
            'Você grava a sequência de comando que permite desligar a obra, estabilizar seu ciclo ou transferi-la à nova engenharia Ferronita. Extraia metais raros no corpo celeste próximo para forjar a chave final.',
          tag: 'controle',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'ligas_avancadas',
            resourceQty: 3,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Desviar parte dos feixes coletores para proteger as rotas civis ao redor',
          hint: '',
          conclusionText:
            'O desvio poupa as naves vizinhas por alguns dias e garante Ligas Líquidas Autorreparadoras extras para o casco. Siga até o ponto de extração marcado para recolher os catalisadores finais.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            consumableId: 'con_ferronitas',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · A obra definitiva',
      title: '18. Cadinho Final',
      requiredRenown: 635,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com ligas puras e núcleos energéticos extraídos, você forja o dispositivo decisivo para o núcleo ativo.',
      narrativeText:
        'Antes que os raios coletores da megaestrutura devorem os últimos depósitos do planeta vizinho, sua equipe extrai núcleos estelares e minérios refinados. No cadinho de bordo, você molda o módulo final que definirá o destino da estrutura de defesa.',
      choices: [
        {
          id: 'A',
          label: 'Forjar o módulo regulador sob temperatura máxima das fornalhas',
          hint: '',
          conclusionText:
            'O calor extremo deixa marcas no casco, mas entrega uma chave perfeita de núcleos estelares para controlar o núcleo antigo. Volte ao entreposto combinado para a conversa final com a {FAC_A} e os {FAC_B}.',
          tag: 'forja',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            hullDelta: -16,
            resourceId: 'nucleo_estelar',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Resfriar a peça em etapas com capacitores de segurança',
          hint: '',
          conclusionText:
            'A têmpera controlada protege a nave de sobrecargas, embora exija vigilância exaustiva da tripulação. Siga agora ao ponto de encontro combinado para o último conselho com os Ferronitas.',
          tag: 'precisao',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            crewHealthDelta: -10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · A obra definitiva',
      title: '19. O Veredito da Forja',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} confiam a você o destino da maior obra Ferronita.',
      narrativeText:
        'Diante do último conselho antes de retornar à estrutura viva, a {FAC_A} pede que aproveite a tecnologia para erguer uma nova geração de obras; os {FAC_B} pedem sabedoria para interromper o consumo cego ou domá-lo com equilíbrio. Todos aceitam o veredito que você levar ao núcleo.',
      choices: [
        {
          id: 'A',
          label: 'Exigir liberdade total para julgar o valor da obra diante do próprio núcleo',
          hint: '',
          conclusionText:
            '{FAC_A} e {FAC_B} batem os martelos em respeito e entregam as chaves supremas das duas casas. Agora retorne ao coração da estrutura em expedição final.',
          tag: 'honra',
          effects: {
            creditsDelta: 3350,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Cobrar suprimentos e reservas para reconstruir os estaleiros atingidos pela crise',
          hint: '',
          conclusionText:
            'Comboios despejam suprimentos e créditos de reconstrução nos portos enquanto você ajusta o curso de volta. Tudo pronto — parta para a expedição final no núcleo da defesa planetária.',
          tag: 'reconstrucao',
          effects: {
            creditsDelta: 3800,
            renownDelta: 12,
            suppliesDelta: 40,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · A obra definitiva',
      title: '20. A Obra Definitiva',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'No núcleo ativo da estrutura de defesa planetária, sua decisão redefine a relação dos Ferronitas com a indústria.',
      narrativeText:
        'Na câmara dourada do núcleo ativo, vigas vivas continuam se fechando ao redor de correntes magnéticas que puxam metal de todo o sistema. Com o módulo regulador pronto, você pode interromper o processo de uma vez, estabilizá-lo com rigor ou usar a tecnologia para erguer uma nova geração de estruturas — redefinindo o valor de uma obra verdadeiramente duradoura.',
      choices: [
        {
          id: 'A',
          label: 'Interromper o núcleo automático e preservar intactos os metais e mundos do sistema',
          hint: '',
          conclusionText:
            'Você desliga os coletores magnéticos e sela a estrutura em repouso definitivo: nenhuma lua nem cargueiro voltará a ser devorado pela máquina. Os Ferronitas aprendem que a verdadeira grandeza de uma obra não está em durar a qualquer custo, mas em respeitar os limites do universo.',
          tag: 'interromper_processo',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Estabilizar o ciclo de autorreparo mantendo o equilíbrio entre indústria e tradição',
          hint: '',
          conclusionText:
            'Você ajusta os limites térmicos do núcleo para reparar apenas danos reais usando sucata reciclada, unindo a precisão dos {FAC_B} à escala da {FAC_A}. A estrutura torna-se um modelo eterno do que a engenharia responsável e paciente pode construir.',
          tag: 'estabilizar_nucleo',
          effects: {
            creditsDelta: 6500,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            resourceId: 'ligas_avancadas',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Usar a tecnologia do núcleo para construir uma nova geração de estruturas regenerativas',
          hint: '',
          conclusionText:
            'Você extrai a matriz mestra segura da instalação e a entrega aos estaleiros Ferronitas com filtros térmicos definitivos contra sabotagem. Nasce uma nova era industrial em que naves, portos e estações duram séculos sem jamais falhar no vazio.',
          tag: 'nova_geracao',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'metais_densos',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_antimateria_imperial' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const TITANIOS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'titanios_forja',
  factionIds: ['fac_titanios_forja_1', 'fac_titanios_forja_2'],
  speciesId: 'titanios_forja',
  title: 'A Guerra dos Gigantes',
  themes: 'Militar · Indústria · Conquista',
  premise:
    'Uma estrutura colossal é encontrada em um sistema remoto. Seu tamanho supera qualquer construção conhecida e seus componentes parecem ter sido fabricados com uma liga de titânio e platina impossível de reproduzir.',
  accentColor: '#f97316',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O gigante adormecido
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O gigante adormecido',
      title: '1. O Contrato da {FAC_A}',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} envia você para explorar um sistema remoto onde surgiu uma estrutura colossal.',
      narrativeText:
        'Nos estaleiros fronteiriços da {FAC_A}, batedores regressam com leituras de uma estrutura maior do que qualquer estação já erguida. Os comandantes locais contratam sua nave para explorar o sistema remoto e recuperar amostras da liga metálica misteriosa.',
      choices: [
        {
          id: 'A',
          label: 'Firmar contrato de prioridade com a {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} adianta créditos e suprimentos para o salto até o setor remoto, exigindo retorno imediato com amostras. Ao chegar lá, escaneie o planeta alvo em órbita para mapear o perímetro da estrutura.',
          tag: 'forjas',
          effects: {
            creditsDelta: 460,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Notificar também os oficiais da {FAC_B} sobre o achado estratégico',
          hint: '',
          conclusionText:
            'A {FAC_B} reconhece a importância estratégica do setor e envia uma sonda orbital tática para acompanhar o reconhecimento. Salte até o sistema remoto e escaneie o planeta alvo.',
          tag: 'legiao',
          effects: {
            creditsDelta: 330,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O gigante adormecido',
      title: '2. Silhueta Impossível',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A {FAC_A} identifica a estrutura colossal como fortaleza militar e mobiliza uma frota.',
      narrativeText:
        'Ao escanear a órbita do planeta remoto, sua ponte contempla uma muralha colossal de placas negras e prateadas superando qualquer estaleiro da galáxia. Cruzadores da {FAC_A} já cercam o perímetro identificando a construção como uma fortaleza militar antiga — e liberam sua nave para coletar amostras na borda externa.',
      choices: [
        {
          id: 'A',
          label: 'Receber código de escolta da {FAC_A} e aproximar-se da couraça externa',
          hint: '',
          conclusionText:
            'Os oficiais liberam o canal seguro de aproximação e enviam um kit de reparo para emergências de impacto. Desça ao campo de detritos próximo e extraia amostras da liga de titânio e platina.',
          tag: 'legiao',
          effects: {
            creditsDelta: 520,
            renownDelta: 8,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Focar os sensores nos depósitos de minério para mapear o valor industrial da liga',
          hint: '',
          conclusionText:
            'Os dados comprovam uma fusão de titânio e platina impossível de copiar em estaleiros comuns. Agora siga até o ponto de impacto externo e extraia amostras físicas da liga.',
          tag: 'forjas',
          effects: {
            creditsDelta: 620,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O gigante adormecido',
      title: '3. Liga Impossível',
      requiredRenown: 110,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você recupera amostras de titânio e platina impossíveis enquanto uma seção da estrutura começa a vibrar.',
      narrativeText:
        'Extraindo lascas de titânio e platina soltas na órbita baixa do colosso, as brocas da nave trabalham no limite diante da dureza absurda do metal. Subitamente, luzes alaranjadas acendem ao longo de uma torre adormecida da estrutura — alguém ou algo detectou a presença das frotas.',
      choices: [
        {
          id: 'A',
          label: 'Guardar o titânio denso e recuar os coletores antes da abertura das comportas',
          hint: '',
          conclusionText:
            'Você assegura reservas de titânio raríssimo no compartimento enquanto o gigante desperta uma ala inteira. Realize agora uma expedição em solo no setor de pouso marcado para investigar o que despertou.',
          tag: 'cautela',
          effects: {
            creditsDelta: 660,
            renownDelta: 9,
            resourceId: 'titanio',
            resourceQty: 3,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Armazenar platina e ativar Blindagem Reativa Titânio diante do alerta vermelho',
          hint: '',
          conclusionText:
            'Com Blindagens Reativas Titânio carregadas no arsenal, sua equipe está pronta para o pior. Desça em expedição no ponto marcado da estrutura antes que as torres completem a ignição.',
          tag: 'combate',
          effects: {
            creditsDelta: 610,
            renownDelta: 8,
            consumableId: 'con_titanios',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O gigante adormecido',
      title: '4. O Despertar da Sentinela',
      requiredRenown: 145,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Uma seção da estrutura desperta e lança uma sonda de combate contra os invasores.',
      narrativeText:
        'Assim que sua expedição pisa na plataforma externa, uma escotilha monumental se abre com rugido hidráulico e dispara uma sonda de combate blindada contra sua posição e as patrulhas da {FAC_A}. Após resistir à investida e abater o autômato, um feixe de emergência escapa da carcaça destruída rumo a outro sistema.',
      choices: [
        {
          id: 'A',
          label: 'Recolher placas de platina da sonda abatida e gravar o rumo do feixe',
          hint: '',
          conclusionText:
            'O confronto deixa marcas leves no casco, mas entrega platina pura e o vetor exato da transmissão de socorro da sonda. Salte até o próximo sistema indicado e escaneie o planeta alvo.',
          tag: 'combate',
          effects: {
            creditsDelta: 880,
            renownDelta: 9,
            hullDelta: -10,
            resourceId: 'platina',
            resourceQty: 2,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Focar na captura intacta do transmissor da sonda antes que se autodestrua',
          hint: '',
          conclusionText:
            'Você salva o núcleo transmissor a tempo e isola a frequência militar usada pela estrutura colossal. Siga o sinal até o próximo setor e escaneie o planeta alvo em órbita.',
          tag: 'tatica',
          effects: {
            creditsDelta: 800,
            renownDelta: 9,
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O gigante adormecido',
      title: '5. O Pulso da Rede',
      requiredRenown: 180,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você descobre respostas vindas de outras fortalezas ocultas espalhadas pela galáxia.',
      narrativeText:
        'Ao escanear o planeta seguindo o feixe da sonda de combate, seus sensores registram dezenas de ecos idênticos respondendo em cascata por vários setores galácticos. A estrutura remota não é uma peça isolada: ela faz parte de uma gigantesca rede adormecida.',
      choices: [
        {
          id: 'A',
          label: 'Entregar o mapeamento tático à {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} instala um Escudo de Forja Titânio na sua nave para enfrentar sistemas armados antigos. Siga o eco mais próximo e realize uma expedição em solo em um dos arsenais apontados.',
          tag: 'legiao',
          effects: {
            creditsDelta: 1050,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'couraca_forja_titanio' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Repassar as leituras metalúrgicas às {FAC_B}',
          hint: '',
          conclusionText:
            'As {FAC_B} equipam sua nave com um Canhão de Trilho Titânico para perfurar blindagens antigas no caminho. Avance até o primeiro sítio da rede marcado nos mapas e realize uma expedição em solo.',
          tag: 'forjas',
          effects: {
            creditsDelta: 950,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_trilho_titanio' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — O arsenal ancestral
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · O arsenal ancestral',
      title: '6. A Primeira Irmã',
      requiredRenown: 215,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Em outra fortaleza soterrada, você recupera registros que comprovam uma rede de defesa galáctica antiga.',
      narrativeText:
        'Descendo em um deserto metálico onde desponta a cúpula de outra estrutura irmã, sua expedição invade câmaras táticas intactas. Os mapas holográficos mostram dezenas de fortalezas idênticas distribuídas pela galáxia — todas construídas em conjunto para conter uma ameaça antiga desconhecida.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar os blocos de tecnologia antiga sobre o comando central da rede',
          hint: '',
          conclusionText:
            'Os arquivos indicam onde ficam os registros de combate originais contra o antigo inimigo da rede. Vá ao próximo ponto marcado e extraia os núcleos de memória enterrados no solo.',
          tag: 'investigacao',
          effects: {
            creditsDelta: 1250,
            renownDelta: 9,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Copiar os relatórios logísticos sobre o suprimento das fortalezas irmãs',
          hint: '',
          conclusionText:
            'Você confirma a escala absurda de produção que ergueu a rede e reabastece os compartimentos da nave. Siga ao depósito indicado para extrair os registros de combate preservados.',
          tag: 'logistica',
          effects: {
            creditsDelta: 1120,
            renownDelta: 9,
            suppliesDelta: 35,
            fuelDelta: 25,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · O arsenal ancestral',
      title: '7. Registros de Guerra',
      requiredRenown: 250,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Os registros extraídos revelam que a rede foi erguida para combater uma ameaça desconhecida avassaladora.',
      narrativeText:
        'Extraindo placas blindadas de arquivo e ligas raras de um paiol pré-galáctico, sua equipe decodifica simulações de guerra milenares. As fortalezas não foram construídas para conquistas comuns: enfrentaram uma força externa implacável que quase varreu a galáxia — e seus reatores voltam a aquecer.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar as ligas avançadas dos depósitos para análise da indústria Titânia',
          hint: '',
          conclusionText:
            'Você leva provas da engenharia bélica ancestral que podem multiplicar o poder de qualquer frota. Apresente tudo no próximo planeta habitado diante da {FAC_A} e das {FAC_B}.',
          tag: 'forjas',
          effects: {
            creditsDelta: 1380,
            renownDelta: 10,
            resourceId: 'ligas_avancadas',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Separar sondas e dados táticos completos para o alto comando militar',
          hint: '',
          conclusionText:
            'Os dados estratégicos mostram cada fortaleza pronta para despertar em cadeia se provocada. Vá até o entreposto habitado indicado e converse com os líderes da {FAC_A} e das {FAC_B}.',
          tag: 'legiao',
          effects: {
            creditsDelta: 1260,
            renownDelta: 10,
            consumableId: 'sonda_orbital',
            consumableQty: 2,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · O arsenal ancestral',
      title: '8. Indústria ou Supremacia',
      requiredRenown: 285,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'As {FAC_B} querem desmontar a estrutura para crescer; a {FAC_A} quer o controle da rede para supremacia militar.',
      narrativeText:
        'Na cidadela de comando Titânia, a descoberta acende uma disputa feroz. As {FAC_B} querem desmontar seções das fortalezas para expandir suas docas por todo o quadrante; a {FAC_A} exige controlar a rede inteira para garantir supremacia militar absoluta.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar o controle militar direto defendido pela {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} financia sua próxima patrulha com verba pesada, enquanto as {FAC_B} protestam contra o bloqueio industrial. De repente, um alerta vermelho corta a sala: outra fortaleza despertou — escaneie o planeta alvo.',
          tag: 'legiao',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Defender a desmontagem controlada proposta pelas {FAC_B}',
          hint: '',
          conclusionText:
            'As {FAC_B} ampliam seus créditos e contratos, mas os generais da {FAC_A} advertem que tocar nas fortalezas despertará os escudos da rede. Minutos depois, disparos ecoam no setor vizinho — escaneie o planeta alvo.',
          tag: 'forjas',
          effects: {
            creditsDelta: 1450,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · O arsenal ancestral',
      title: '9. Fogo Amigo Automático',
      requiredRenown: 320,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'O despertar das fortalezas ativa sistemas de defesa automáticos que atacam qualquer nave próxima.',
      narrativeText:
        'Varrendo a órbita do sistema em alerta, suas câmeras testemunham o resultado do despertar da rede: baterias automáticas ocultas em asteroides e luas próximas abriram fogo contra cargueiros, patrulhas e qualquer nave que cruza o perímetro sem código ancestral.',
      choices: [
        {
          id: 'A',
          label: 'Marcar os pontos cegos das baterias e salvar um carregador de mísseis intacto',
          hint: '',
          conclusionText:
            'Você mapeia a cadência de tiro das torres automáticas sem perder o controle da nave. Uma estação avançada Titânia ficou cercada pelo bombardeio no solo — desça lá em expedição para socorrê-la.',
          tag: 'tatica',
          effects: {
            creditsDelta: 1600,
            renownDelta: 10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Atrair os disparos sobre o escudo principal para abrir janela às naves civis',
          hint: '',
          conclusionText:
            'Os impactos abrem brechas leves no casco, mas permitem que dezenas de comboios escapem do cerco. Agora realize uma expedição em solo na base cercada para desligar o repetidor das torres.',
          tag: 'coragem',
          effects: {
            creditsDelta: 1800,
            renownDelta: 10,
            hullDelta: -12,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · O arsenal ancestral',
      title: '10. Sob Cerco Automático',
      requiredRenown: 355,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Ao silenciar o repetidor de defesa, você descobre que as fortalezas começaram a mover componentes pela galáxia.',
      narrativeText:
        'Invadindo o posto avançado cercado sob chuva de estilhaços, sua equipe neutraliza os sensores locais e resgata os engenheiros sobreviventes. Antes do desligamento, porém, os terminais mostram módulos inteiros das fortalezas destacando-se de suas órbitas para se unir em outro lugar.',
      choices: [
        {
          id: 'A',
          label: 'Garantir Blindagem Reativa Titânio dos depósitos e escoltar os sobreviventes',
          hint: '',
          conclusionText:
            'Os engenheiros recompensam o resgate com Blindagens Reativas Titânio e traçam a rota dos módulos errantes. Para aguentar o combate pesado que se aproxima, extraia metais densos no próximo planeta.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            consumableId: 'con_titanios',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Copiar toda a telemetria de movimento das fortalezas antes de evacuar',
          hint: '',
          conclusionText:
            'A corrida contra o tempo desgasta a tripulação, mas garante a trajetória exata dos componentes em marcha. Siga agora ao depósito marcado e extraia minérios pesados para blindar a nave.',
          tag: 'urgencia',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · O arsenal ancestral',
      title: '11. Armadura de Assalto',
      requiredRenown: 390,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo metais densos e platina, você reforça a nave para rastrear o ponto de reunião da rede.',
      narrativeText:
        'Extraindo metais densos e platina em um cinturão mineral sob luz vermelha de emergência, sua tripulação reforça as anteparas e recalibra as armas de bordo. O rastro das seções em movimento aponta para uma região onde a gravidade inteira parece estar sendo dobrada.',
      choices: [
        {
          id: 'A',
          label: 'Fundir metais densos em placas de reserva para o compartimento de combate',
          hint: '',
          conclusionText:
            'O estoque de metais densos garante reparos rápidos mesmo sob cerco pesado. Salte para o setor de convergência apontado e escaneie o planeta alvo para observar a reunião da rede.',
          tag: 'forja',
          effects: {
            creditsDelta: 1900,
            renownDelta: 10,
            resourceId: 'metais_densos',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Abastecer os tanques com células extras e kits de reparo táticos',
          hint: '',
          conclusionText:
            'Com combustível abundante e kits de reparo no convés, sua nave entra no corredor estratégico sem medo de emboscadas. Escaneie o planeta alvo no próximo sistema.',
          tag: 'preparacao',
          effects: {
            creditsDelta: 1800,
            renownDelta: 10,
            fuelDelta: 45,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · O arsenal ancestral',
      title: '12. Marcha dos Gigantes',
      requiredRenown: 425,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você confirma que a rede de fortalezas está reunindo suas partes para montar uma arma de escala estelar.',
      narrativeText:
        'Do limite seguro de observação, o escaneamento orbital revela uma imagem assustadora: naves-módulo gigantescas vindas de diversas fortalezas da galáxia estão acoplando-se ao redor de um eixo central. A rede está montando uma única arma de proporções estelares.',
      choices: [
        {
          id: 'A',
          label: 'Equipar uma Salva de Mísseis Enxame recuperada de um cruzador Titânio abatido',
          hint: '',
          conclusionText:
            'A bateria de mísseis intacta amplia drasticamente seu poder de fogo contra frotas automatizadas. Volte ao posto avançado combinado no próximo planeta habitado para convocar {FAC_A} e {FAC_B}.',
          tag: 'armamento',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'salva_misseis_enxame' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Contornar o campo de acoplamento para medir o tempo restante até a conclusão',
          hint: '',
          conclusionText:
            'Drones sentinelas arranham o casco durante a aproximação, mas confirmam que a montagem estará completa em dias. Siga ao porto habitado indicado e converse com as lideranças Titânias.',
          tag: 'reconhecimento',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            hullDelta: -14,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · O arsenal ancestral',
      title: '13. Conselho de Guerra Metalocto',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} unem forças diante da montagem da arma estelar.',
      narrativeText:
        'Diante dos mapas em chamas na mesa de guerra, comandantes da {FAC_A} e engenheiros das {FAC_B} esquecem a disputa pelas peças. Uma arma estelar autônoma pode varrer todos os setores Titânios se disparar sem comando — é preciso invadir um posto de controle avançado da rede.',
      choices: [
        {
          id: 'A',
          label: 'Exigir blindagem tática de elite da {FAC_A} para a equipe de abordagem',
          hint: '',
          conclusionText:
            'A {FAC_A} entrega uma Armadura de Cerco com Defletor para proteger sua expedição sob fogo pesado. Parta até o posto de controle da rede indicado e realize uma expedição em solo.',
          tag: 'legiao',
          effects: {
            creditsDelta: 2150,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_guarnicao_militar_nv4' },
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Cobrar suprimentos completos e autorização industrial das {FAC_B}',
          hint: '',
          conclusionText:
            'As {FAC_B} abastecem o compartimento e liberam chaves de acesso técnico para perfurar as comportas antigas. Siga até o posto avançado da rede no próximo planeta e realize uma expedição em solo.',
          tag: 'forjas',
          effects: {
            creditsDelta: 2250,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            suppliesDelta: 40,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · O arsenal ancestral',
      title: '14. A Sombra Que Retorna',
      requiredRenown: 495,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que a ameaça original contra a qual a rede foi construída ainda existe e está retornando.',
      narrativeText:
        'Rompendo as sentinelas de um centro de escuta ancestral, sua expedição acessa os alertas de longo alcance gravados nos servidores da rede. As fortalezas não enlouqueceram: despertaram porque a ameaça original contra a qual foram erguidas ainda sobrevive além da fronteira — e está retornando.',
      choices: [
        {
          id: 'A',
          label: 'Recolher os artefatos de comando que permitem anular ou assumir a rede',
          hint: '',
          conclusionText:
            'Os artefatos contêm as chaves de comando tanto para destruir a arma quanto para controlá-la ou convertê-la em defesa. Para sustentar a investida final, extraia cargas de alta energia no próximo planeta.',
          tag: 'estrategia',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Forçar os servidores sob fogo de defesa para copiar o vetor da ameaça externa',
          hint: '',
          conclusionText:
            'O combate interno exige esforço severo da equipe, mas registra a assinatura da antiga ameaça e garante Blindagens Reativas extras. Vá ao depósito indicado e extraia materiais pesados para o cerco final.',
          tag: 'vigilancia',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'con_titanios',
            consumableQty: 2,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · O arsenal ancestral',
      title: '15. Munição de Cerco',
      requiredRenown: 530,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Com antimatéria e combustível extraídos, você parte para deter ou assumir a arma estelar antes do fim da montagem.',
      narrativeText:
        'Extraindo células de antimatéria e ligas pesadas em um posto de apoio na borda do campo de batalha, sua nave conclui os preparativos de guerra. Os sistemas da arma estelar atingiram quase carga total — é hora de saltar para o coração do cerco.',
      choices: [
        {
          id: 'A',
          label: 'Concentrar reservas de antimatéria e combustível máximo para perfurar a linha inimiga',
          hint: '',
          conclusionText:
            'Compartimento e tanques carregados dão impulso decisivo para atravessar as baterias orbitais. Salte para o sistema da arma estelar em formação e escaneie o planeta alvo para localizar a brecha de entrada.',
          tag: 'assalto',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            fuelDelta: 50,
            resourceId: 'antimateria',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Canhão de Cerco Planetário para demolir as torres da cidadela',
          hint: '',
          conclusionText:
            'O Canhão de Cerco Planetário trava nos suportes principais pronto para abrir caminho à força. Chegando ao sistema da convergência, escaneie o planeta alvo em órbita.',
          tag: 'artilharia',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'canhao_cerco_planetario' },
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — O cerco final
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · O cerco final',
      title: '16. A Arma Estelar',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'No sistema central, você avista as fortalezas unidas formando uma arma de proporções estelares.',
      narrativeText:
        'Entrando no sistema em meio a rajadas de plasma e frotas automáticas, sua varredura orbital revela a coligação completa das fortalezas formando uma arma estelar gigantesca. Canhões do tamanho de continentes começam a girar — e o relógio até a reconstrução final está zerando.',
      choices: [
        {
          id: 'A',
          label: 'Explorar o ponto cego entre os anéis recém-acoplados para atracar sem alarme',
          hint: '',
          conclusionText:
            'Você atravessa uma junção ainda sem energia e recolhe relíquias valiosas no corredor de serviço. Já dentro do perímetro da arma estelar, avance em expedição até os sistemas de comando.',
          tag: 'manobra',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Romper a cortina defensiva em carga frontal para abrir caminho às escoltas Titânias',
          hint: '',
          conclusionText:
            'Os escudos da nave rangem sob fogo intenso e o casco sofre marcas pesadas, mas você silencia a bateria frontal e recupera núcleos estelares. Avance agora em expedição dentro da cidadela.',
          tag: 'ruptura',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            hullDelta: -18,
            resourceId: 'nucleo_estelar',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · O cerco final',
      title: '17. Brecha na Cidadela',
      requiredRenown: 600,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você desativa os primeiros bloqueios de comando antes que a reconstrução da arma estelar termine.',
      narrativeText:
        'Nas avenidas blindadas da arma em montagem, sua expedição abate os guardiões metálicos da subestação primária e congela os braços finais da reconstrução por alguns minutos preciosos. Nos consoles centrais, surgem os circuitos que comandam toda a rede espalhada pela galáxia.',
      choices: [
        {
          id: 'A',
          label: 'Capturar as chaves de reprogramação para destruir, comandar ou converter a rede',
          hint: '',
          conclusionText:
            'Você assume o acesso aos protocolos mestres da fortaleza antes que o núcleo se rearmasse sozinho. Extraia núcleos pesados no setor de apoio próximo para sustentar a intervenção definitiva.',
          tag: 'comando',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'ligas_avancadas',
            resourceQty: 3,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Travar manualmente os disparadores principais para proteger as frotas do cerco',
          hint: '',
          conclusionText:
            'Os canhões estelares ficam impedidos de atirar enquanto você coleta Blindagens Reativas Titânio nos arsenais próximos. Siga agora ao depósito marcado para extrair o combustível do comando final.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            consumableId: 'con_titanios',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · O cerco final',
      title: '18. Aço Contra Aço',
      requiredRenown: 635,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo cargas estratégicas sob fogo pesado, você prepara o último assalto ao comando central da arma.',
      narrativeText:
        'Entre destroços de cruzadores e nuvens de faíscas, sua equipe extrai núcleos estelares e cargas de alta energia dos reatores auxiliares da zona de cerco. Com esse poder no compartimento, resta apenas decidir ao lado dos Titânios o futuro da maior arma já descoberta.',
      choices: [
        {
          id: 'A',
          label: 'Concentrar os núcleos estelares sob fogo direto das torres remanescentes',
          hint: '',
          conclusionText:
            'Impactos castigam o casco, mas asseguram núcleos estelares puros capazes de dobrar a vontade da rede inteira. Retorne ao ponto combinado para o último conselho de guerra com {FAC_A} e {FAC_B}.',
          tag: 'heroismo',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            hullDelta: -16,
            resourceId: 'nucleo_estelar',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Proteger a extração com capacitores de escudo descartáveis sem expor a nave',
          hint: '',
          conclusionText:
            'A manobra poupa o casco e deixa a equipe exausta porém pronta para a invasão final. Vá até a nave capitânia no próximo planeta e converse com os líderes Titânios.',
          tag: 'disciplina',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            crewHealthDelta: -10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · O cerco final',
      title: '19. Diante do Colosso',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} debatem o destino da arma estelar enquanto a ameaça externa se aproxima.',
      narrativeText:
        'Na ponte de guerra diante do colosso em formação, a {FAC_A} exige usar a arma para esmagar rivais e encarar a antiga ameaça; as {FAC_B} temem uma destruição total e cogitam desmantelar ou converter a rede em escudo. Cabe a você entrar no comando central e dar a última palavra.',
      choices: [
        {
          id: 'A',
          label: 'Assumir a autoridade tática absoluta sobre o comando final da rede',
          hint: '',
          conclusionText:
            'Generais e mestres industriais prestam continência e transferem suas chaves mestras para a sua ponte. Parta agora para a expedição final no coração da arma estelar.',
          tag: 'lideranca',
          effects: {
            creditsDelta: 3350,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Exigir suprimentos de cerco para manter as guarnições vivas após a batalha final',
          hint: '',
          conclusionText:
            'Comboios despejam suprimentos e fundos de campanha para sustentar a frota durante e depois do desfecho. Tudo pronto — execute a expedição final no comando central do colosso.',
          tag: 'sustentacao',
          effects: {
            creditsDelta: 3800,
            renownDelta: 12,
            suppliesDelta: 40,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · O cerco final',
      title: '20. O Cerco Final',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'No comando central da arma estelar, você decide o destino da rede e o futuro militar dos Titânios de Forja.',
      narrativeText:
        'Diante do trono de comando da arma estelar, os sistemas defensivos caem sob seu controle no último segundo antes da conclusão final. Enquanto ecos da ameaça original surgem além das fronteiras, você decide se destrói a rede, assume seu controle ofensivo ou a transforma em uma barreira defensiva — selando o futuro dos Titânios.',
      choices: [
        {
          id: 'A',
          label: 'Destruir a rede de fortalezas para impedir que tamanha arma exista na galáxia',
          hint: '',
          conclusionText:
            'Você detona o núcleo de acoplamento e vê a arma estelar desmanchar-se em um clarão metálico sobre o vácuo. Os Titânios perdem um poder inigualável, mas juram enfrentar a ameaça que retorna com a própria coragem e sem armas capazes de apagar sistemas inteiros.',
          tag: 'destruir_rede',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Assumir o controle total da rede como força armada suprema dos Titânios',
          hint: '',
          conclusionText:
            'Os códigos militares da {FAC_A} travam no trono central e colocam as fortalezas sob comando Titânio absoluto. Nenhuma frota inimiga — antiga ou jovem — ousa desafiar os estaleiros de aço, abrindo uma era de hegemonia armada implacável.',
          tag: 'assumir_controle',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            resourceId: 'metais_densos',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_antimateria_imperial' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Transformar a rede em uma barreira defensiva protegendo os setores da ameaça antiga',
          hint: '',
          conclusionText:
            'Você desativa as armas ofensivas de destruição estelar e redireciona as fortalezas para formar um cinturão intransponível na fronteira galáctica. Os Titânios de Forja tornam-se os guardiões de aço da galáxia diante da sombra que retorna.',
          tag: 'barreira_defensiva',
          effects: {
            creditsDelta: 6600,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'ligas_avancadas',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const CROMALITAS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'cromalitas',
  factionIds: ['fac_cromalitas_1', 'fac_cromalitas_2'],
  speciesId: 'cromalitas',
  title: 'O Reflexo da Verdade',
  themes: 'Investigação · Tecnologia óptica · Identidade',
  premise:
    'Os sistemas de comunicação Cromálitas começam a receber mensagens assinadas por suas próprias autoridades, mas que nunca foram enviadas. Em seguida, satélites refletores passam a transmitir imagens de acontecimentos que ainda não ocorreram.',
  accentColor: '#94a3b8',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O espelho quebrado
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O espelho quebrado',
      title: '1. Assinaturas Impossíveis',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} contrata você para investigar mensagens oficiais nunca enviadas e satélites refletores violados.',
      narrativeText:
        'Em uma cidadela espelhada sob protocolo de silêncio, oficiais da {FAC_A} exibem comunicados perfeitamente autenticados por seus próprios altos comandos — mensagens que ninguém jamais escreveu. Ao mesmo tempo, satélites refletores passaram a transmitir imagens nítidas de colisões e encontros que ainda nem aconteceram.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o contrato sigiloso da {FAC_A} para auditar os satélites',
          hint: '',
          conclusionText:
            'A {FAC_A} registra seu casco no protocolo de investigação e adianta combustível para o primeiro salto. Siga ao setor do satélite comprometido e escaneie o planeta alvo em órbita.',
          tag: 'sentinela',
          effects: {
            creditsDelta: 450,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Solicitar os analisadores espectrais do {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} fornece uma sonda calibrada para capturar o espectro anômalo sem alertar invasores. Parta até o sistema da rede comprometida e escaneie o planeta alvo em órbita.',
          tag: 'enclave',
          effects: {
            creditsDelta: 330,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O espelho quebrado',
      title: '2. Frequência Sem Rastro',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'O equipamento do {FAC_B} identifica uma frequência óptica que atravessa redes de comunicação sem deixar rastro.',
      narrativeText:
        'Ao escanear a órbita ao redor do satélite refletor violado, os filtros ópticos fornecidos pelo {FAC_B} captam uma portadora de luz invisível aos sensores padrão. Essa frequência atravessa relays inteiros sem registrar passagem e converge para uma estação de vigilância isolada no setor vizinho.',
      choices: [
        {
          id: 'A',
          label: 'Gravar os pulsos de refração e preparar lentes ópticas para o rastreamento',
          hint: '',
          conclusionText:
            'Os dados revelam o ângulo exato de incidência da frequência fantasma, mas seus espelhos precisam de prata e sílica pura para segui-la. Extraia materiais ópticos no próximo planeta.',
          tag: 'optica',
          effects: {
            creditsDelta: 580,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Compartilhar a leitura imediata com a patrulha da {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} envia um kit de reparo preventivo e autoriza você a coletar componentes refletivos na fronteira. Desça ao depósito indicado e extraia recursos minerais para montar o filtro.',
          tag: 'sentinela',
          effects: {
            creditsDelta: 500,
            renownDelta: 8,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O espelho quebrado',
      title: '3. Prata e Vidro Estelar',
      requiredRenown: 110,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai prata e vidro estelar para calibrar os filtros ópticos antes de invadir a estação suspeita.',
      narrativeText:
        'Extraindo veios de prata e vidro estelar em um mundo silencioso de cristas brilhantes, sua equipe forja prismas de alta pureza para os sensores de bordo. Assim que o filtro é ativado, a frequência sem rastros revela um desvio gritante nos registros da estação ligada aos satélites.',
      choices: [
        {
          id: 'A',
          label: 'Refinar prata e vidro estelar para montar espelhos de verificação física',
          hint: '',
          conclusionText:
            'As amostras garantem leituras impossíveis de falsificar por projeção luminosa. Agora siga para a estação ligada à frequência suspeita e realize uma expedição em solo.',
          tag: 'enclave',
          effects: {
            creditsDelta: 650,
            renownDelta: 9,
            resourceId: 'prata',
            resourceQty: 3,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Condensar um Pulso Refrator Cromálita caso a estação esteja armada',
          hint: '',
          conclusionText:
            'Os Pulsos Refratores Cromálitas reforçam sua defesa contra feixes desconhecidos. Tudo calibrado — realize uma expedição em solo na estação suspeita para inspecionar o interior.',
          tag: 'precaucao',
          effects: {
            creditsDelta: 590,
            renownDelta: 8,
            consumableId: 'con_cromalitas',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O espelho quebrado',
      title: '4. A Instalação Duplicada',
      requiredRenown: 145,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que uma instalação inteira foi substituída por uma cópia perfeita sem que ninguém percebesse.',
      narrativeText:
        'Dentro da instalação ligada aos satélites, tudo parece normal à primeira vista: cada painel, cicatriz de solda e relatório de turno está exatamente onde deveria. Mas seu novo filtro óptico acusa uma microassimetria impossível — o complexo inteiro foi substituído por uma cópia perfeita enquanto os originais sumiram sem alarme.',
      choices: [
        {
          id: 'A',
          label: 'Remover uma placa de vidro estelar do núcleo da réplica como prova irrefutável',
          hint: '',
          conclusionText:
            'Uma descarga defensiva arranha o casco na saída, mas você escapa com vidro estelar estrutural gravado por luz coerente. Leve a prova ao próximo planeta habitado e converse com a {FAC_A} e o {FAC_B}.',
          tag: 'prova',
          effects: {
            creditsDelta: 860,
            renownDelta: 9,
            hullDelta: -9,
            resourceId: 'vidro',
            resourceQty: 3,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Copiar os registros internos da substituição sem alterar a superfície da cópia',
          hint: '',
          conclusionText:
            'Você extrai os carimbos de tempo antes que qualquer sentinela da réplica perceba a auditoria. Siga ao próximo posto habitado para apresentar o dossiê completo às autoridades Cromálitas.',
          tag: 'sigilo',
          effects: {
            creditsDelta: 800,
            renownDelta: 9,
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O espelho quebrado',
      title: '5. Alarme no Espelho',
      requiredRenown: 180,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} reagem à descoberta da instalação substituída e liberam tecnologia ótica.',
      narrativeText:
        'A revelação de uma base inteira substituída sem combate abala os conselhos da {FAC_A} e do {FAC_B}. Enquanto os chefes examinam suas próprias paredes em busca de falhas de simetria, surgem alertas de naves fantasmas e registros duplicados em outros sistemas.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar da {FAC_A} uma Égide Espelhada Cromálita para caçar os focos óticos',
          hint: '',
          conclusionText:
            'O escudo espelhado quântico passa a proteger sua nave contra feixes prismáticos hostis. Parta ao setor onde patrulhas relatam naves invisíveis ao toque e escaneie o planeta alvo.',
          tag: 'sentinela',
          effects: {
            creditsDelta: 1020,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'espelho_cromalita' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Receber um Escudo Refrator Prisma do {FAC_B} para pesquisas em campo',
          hint: '',
          conclusionText:
            'O {FAC_B} instala o Escudo Refrator Prisma e envia coordenadas de sensores que apontam naves sem massa física. Salte para o sistema indicado e escaneie o planeta alvo em órbita.',
          tag: 'enclave',
          effects: {
            creditsDelta: 960,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            giveEquipment: { category: 'shield', itemId: 'escudo_refrator_prisma' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — As muitas versões
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · As muitas versões',
      title: '6. Naves de Pura Luz',
      requiredRenown: 215,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você detecta frotas inteiras nos sensores que não existem fisicamente, além de transmissões contraditórias.',
      narrativeText:
        'Em órbita do sistema sob alerta, seu radar acusa um esquadrão completo cercando o planeta — mas os feixes gravitacionais não registram massa alguma. São projeções perfeitas sustentadas por uma rede oculta de espelhos em órbita baixa, redirecionando sinais contraditórios para confundir as patrulhas.',
      choices: [
        {
          id: 'A',
          label: 'Cruzar os ângulos dos feixes fantasma para achar o repetidor em solo',
          hint: '',
          conclusionText:
            'A triangulação aponta diretamente para um complexo oculto na superfície onde o sinal nasce. Realize uma expedição em solo no planeta alvo para inspecionar os espelhos prismáticos.',
          tag: 'analise',
          effects: {
            creditsDelta: 1180,
            renownDelta: 9,
            consumableId: 'sonda_orbital',
            consumableQty: 2,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Coletar cristais refletores de um satélite-espelho desativado à deriva',
          hint: '',
          conclusionText:
            'Os cristais mostram que a rede antiga não apenas projeta imagens: ela manipula fótons até solidificá-los. Desça em expedição na base terrestre ligada a esses satélites.',
          tag: 'coleta',
          effects: {
            creditsDelta: 1100,
            renownDelta: 9,
            resourceId: 'cristais_refletores',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · As muitas versões',
      title: '7. A Rede Prismática',
      requiredRenown: 250,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre uma antiga rede de espelhos prismáticos capaz de projetar cópias sólidas através da luz.',
      narrativeText:
        'Sob abóbadas de cristal espelhado em um laboratório ancestral, sua expedição encontra registros idênticos assinados pela mesma pessoa em datas diferentes. A câmara revela a verdade: uma antiga rede de espelhos prismáticos consegue ler padrões atômicos e projetar cópias físicas completas de matéria por manipulação luminosa.',
      choices: [
        {
          id: 'A',
          label: 'Extrair módulos de tecnologia antiga dos projetores de matéria luminosa',
          hint: '',
          conclusionText:
            'Os módulos comprovam o funcionamento da matriz de duplicação e despertam interesse imediato dos cientistas. Antes de voltar ao conselho, extraia quartzo óptico no depósito indicado para estabilizar os dados.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 1320,
            renownDelta: 10,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Copiar os arquivos históricos que mostram a reconstrução de estruturas destruídas',
          hint: '',
          conclusionText:
            'Os documentos revelam que a rede já foi usada no passado para restaurar cidades inteiras e guardar memórias em luz. Siga ao próximo planeta e extraia cristais para decodificar o banco completo.',
          tag: 'arquivo',
          effects: {
            creditsDelta: 1240,
            renownDelta: 10,
            suppliesDelta: 35,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · As muitas versões',
      title: '8. Memória em Fótons',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo quartzo e prata pura, você decodifica como a rede armazena memórias e objetos inteiros em padrões de luz.',
      narrativeText:
        'Extraindo quartzo cristalino e prata fina em uma falha geológica luminosa, seus leitores estabilizam as matrizes capturadas na expedição. Cada átomo replicado pela rede carrega também uma impressão das memórias recentes do original — explicando por que as cópias agem com tamanha convicção.',
      choices: [
        {
          id: 'A',
          label: 'Selar matrizes de quartzo puro para uso diagnóstico do {FAC_B}',
          hint: '',
          conclusionText:
            'O quartzo puro amplia os leitores ópticos e revela o conflito político que se aproxima. Siga para o próximo planeta habitado e converse com a {FAC_A} e o {FAC_B}.',
          tag: 'enclave',
          effects: {
            creditsDelta: 1450,
            renownDelta: 10,
            resourceId: 'quartzo',
            resourceQty: 4,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Abastecer combustível e Pulsos Refratores antes da audiência entre facções',
          hint: '',
          conclusionText:
            'Nave abastecida e defesas prontas caso a disputa interna acabe em bloqueio. Vá até a estação habitada marcada para conversar com os líderes da {FAC_A} e do {FAC_B}.',
          tag: 'preparacao',
          effects: {
            creditsDelta: 1380,
            renownDelta: 10,
            fuelDelta: 35,
            consumableId: 'con_cromalitas',
            consumableQty: 2,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · As muitas versões',
      title: '9. Espiões ou Preservação?',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} teme infiltração nas defesas; o {FAC_B} vê na rede o poder de reconstruir o que foi perdido.',
      narrativeText:
        'Na câmara de refração do conselho Cromálita, os ânimos se chocam. A {FAC_A} exige caçar e desligar toda a rede, convicta de que infiltrados luminosos estão assumindo postos militares; o {FAC_B} defende estudar a tecnologia, pois ela pode reconstruir monumentos destruídos e salvar memórias em luz.',
      choices: [
        {
          id: 'A',
          label: 'Alinhar-se à {FAC_A} contra qualquer risco de infiltração armada',
          hint: '',
          conclusionText:
            'A {FAC_A} reforça sua patente e financia a próxima busca de campo, enquanto o {FAC_B} critica a rigidez militar. Logo após a reunião, um alerta urgente indica um sinal com a sua própria assinatura orbital — escaneie o planeta alvo.',
          tag: 'sentinela',
          effects: {
            creditsDelta: 1680,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Apoiar o {FAC_B} na preservação controlada da tecnologia óptica',
          hint: '',
          conclusionText:
            'O {FAC_B} libera bônus de pesquisa e amplia o apoio científico à missão. Segundos depois, o tráfego espacial acusa uma nave idêntica à sua cruzando outro setor — escaneie o planeta alvo.',
          tag: 'enclave',
          effects: {
            creditsDelta: 1480,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · As muitas versões',
      title: '10. O Próprio Reflexo',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Uma cópia de você mesmo e de sua nave começa a interferir diretamente nas rotas da missão.',
      narrativeText:
        'Ao chegar ao sistema indicado pelo alerta, seus sensores congelam: os registros locais confirmam que você já esteve aqui há poucas horas — com o mesmo código de casco, a mesma voz no rádio e ordens opostas às suas. Uma cópia sua foi projetada pela rede e já está interferindo nas investigações.',
      choices: [
        {
          id: 'A',
          label: 'Analisar as alterações que seu duplo deixou nos satélites de órbita',
          hint: '',
          conclusionText:
            'Os dados revelam que sua cópia desviou comboios de um perigo oculto em vez de atacá-los — mas apagou as rotas seguintes. Desça em expedição no posto em solo onde o duplo acabou de pousar.',
          tag: 'investigacao',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Lançar capacitores de escudo descartáveis contra uma armadilha óptica em órbita',
          hint: '',
          conclusionText:
            'Você neutraliza uma bóia de interferência deixada para trás pelo seu reflexo sem perder impulso. Agora realize uma expedição em solo no planeta alvo para seguir os passos exatos da sua cópia.',
          tag: 'alerta',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · As muitas versões',
      title: '11. Passos Idênticos',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Nos corredores de um entreposto, você encontra ordens assinadas com sua própria voz e pistas deixadas pela sua cópia.',
      narrativeText:
        'Na base de superfície recém-visitada pelo seu duplo, sua equipe recolhe gravações assustadoras: sua própria cadência de voz dando instruções minuciosas aos técnicos locais. No terminal central, sua cópia bloqueou parte dos mapas para impedir que a {FAC_A} encontrasse o núcleo — mas deixou um enigma que só você entenderia.',
      choices: [
        {
          id: 'A',
          label: 'Decifrar o enigma e recuperar um traje furtivo de infiltração diplomática',
          hint: '',
          conclusionText:
            'O Módulo Camaleão Diplomático no cofre secreto parecia destinado exatamente a você — ou à sua cópia. Decifrando a pista final, o rastro leva a um sistema onde o duplo armou espelhos de distorção — escaneie o planeta alvo.',
          tag: 'enigma',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            giveEquipment: { category: 'suit', itemId: 'prot_guarnicao_local_nv4' },
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Forçar o bloqueio lógico do terminal antes que os arquivos se apaguem',
          hint: '',
          conclusionText:
            'A sobrecarga exige esforço da tripulação, mas preserva as coordenadas completas de salto para onde sua cópia seguiu. Vá ao próximo sistema e escaneie o planeta alvo em órbita.',
          tag: 'urgencia',
          effects: {
            creditsDelta: 1950,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · As muitas versões',
      title: '12. Labirinto de Miragens',
      requiredRenown: 425,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Transmissões simultâneas de múltiplas cópias e naves-espelho cercam a órbita para esconder a rota do núcleo.',
      narrativeText:
        'Ao varrer o planeta indicado, dezenas de ecos de sua própria nave aparecem em pontos opostos da órbita, transmitindo mensagens contraditórias do passado e de futuros possíveis. Para atravessar o labirinto de miragens sem ser enganado pelas ilusões luminosas, seus sensores precisam de cristais de refração pura.',
      choices: [
        {
          id: 'A',
          label: 'Instalar um Laser de Pulso Prismático capturado de um satélite guarda',
          hint: '',
          conclusionText:
            'O laser multifrequência rompe ilusões e defesas espelhadas em órbita. Siga até o cinturão mineral próximo e extraia diamante e carbono cristalizado para blindar os prismas da nave.',
          tag: 'armamento',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'laser_pulso_prismático' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Atravessar o fogo cruzado das projeções para isolar a fonte real do sinal',
          hint: '',
          conclusionText:
            'Feixes de refração riscam o casco, mas você fixa a assinatura verdadeira além da miragem. Antes da abordagem final ao duplo, extraia cristais densos no planeta marcado.',
          tag: 'coragem',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            hullDelta: -14,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · As muitas versões',
      title: '13. Lentes de Diamante',
      requiredRenown: 460,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo diamantes e carbono cristalizado, você imuniza os sensores contra as projeções do seu duplo.',
      narrativeText:
        'Sob céu partido por auroras artificiais, sua equipe extrai diamantes puros e carbono cristalizado para lapidar filtros impossíveis de falsificar. Quando os novos cristais entram em linha, todas as miragens se apagam — revelando um único sinal real aguardando você em um santuário próximo.',
      choices: [
        {
          id: 'A',
          label: 'Reservar diamantes puros para os prismas de acesso ao núcleo central',
          hint: '',
          conclusionText:
            'Os diamantes garantem precisão ótica perfeita na reta final. Parta para o santuário onde seu reflexo o aguarda e realize uma expedição em solo.',
          tag: 'precisao',
          effects: {
            creditsDelta: 2150,
            renownDelta: 11,
            resourceId: 'diamante',
            resourceQty: 2,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Acumular carbono cristalizado e combustível máximo para a investida',
          hint: '',
          conclusionText:
            'Compartimento reforçado e tanques cheios permitem confrontar qualquer surpresa que sua cópia tenha preparado. Desça em expedição em solo no santuário indicado.',
          tag: 'energia',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            fuelDelta: 45,
            resourceId: 'carbono_cristalizado',
            resourceQty: 2,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · As muitas versões',
      title: '14. Diante de Si Mesmo',
      requiredRenown: 495,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você encontra frente a frente sua própria cópia e descobre que ela possui memórias e convicções genuínas.',
      narrativeText:
        'Na galeria de espelhos do santuário, você finalmente fica frente a frente com a sua própria cópia. Ela não é um autômato sem mente: lembra da sua infância, das suas cicatrizes e defende que está impedindo uma guerra civil ao esconder o núcleo da {FAC_A} e do {FAC_B} antes da hora. O confronto entre originais e cópias revela quem realmente comanda a rede.',
      choices: [
        {
          id: 'A',
          label: 'Dialogar com a cópia e obter a chave de acesso para confrontar o núcleo',
          hint: '',
          conclusionText:
            'Convencida da sua sinceridade, sua cópia entrega uma relíquia-chave com as coordenadas do núcleo e desaparece na luz sem disparar um tiro. Leve essa revelação ao conselho Cromálita no próximo planeta habitado.',
          tag: 'empatia',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Imobilizar a cópia sob troca de disparos e tomar o dispositivo de salto',
          hint: '',
          conclusionText:
            'A luta contra um oponente que conhece todos os seus movimentos fere a equipe, mas entrega o chip mestre e Pulsos Refratores intactos. Retorne ao ponto combinado e converse com os líderes Cromálitas.',
          tag: 'combate',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'con_cromalitas',
            consumableQty: 2,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · As muitas versões',
      title: '15. Conselho sob Suspeita',
      requiredRenown: 530,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'De posse das coordenadas do núcleo, você enfrenta a desconfiança mútua entre {FAC_A} e {FAC_B} antes da etapa final.',
      narrativeText:
        'Ao retornar à cúpula Cromálita com as coordenadas do núcleo central, nenhum delegado ousa confiar plenamente no colega ao lado — todos temem que o vizinho já tenha sido substituído. Mesmo assim, {FAC_A} e {FAC_B} autorizam você a romper o véu orbital e decidir o destino da rede.',
      choices: [
        {
          id: 'A',
          label: 'Receber da {FAC_A} um Bastião Espelhado Refletor para atravessar o núcleo',
          hint: '',
          conclusionText:
            'O Bastião Espelhado Refletor prepara sua nave para devolver feixes letais do núcleo central. Salte para o sistema velado e escaneie o planeta alvo para localizar a entrada oculta.',
          tag: 'sentinela',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'bastião_espectral_espelhado' },
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Firmar com o {FAC_B} o compromisso de buscar uma verdade além da destruição',
          hint: '',
          conclusionText:
            'O {FAC_B} fornece suprimentos, combustível completo e chaves de auditoria para conversar com a inteligência do núcleo. Parta ao setor oculto indicado e escaneie o planeta alvo.',
          tag: 'enclave',
          effects: {
            creditsDelta: 2350,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 50,
            suppliesDelta: 40,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — Quem é o original?
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · Quem é o original?',
      title: '16. O Astro Espelhado',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você localiza o núcleo da rede escondido dentro de um mundo artificial envolto em espelhos perfeitos.',
      narrativeText:
        'Sob um manto de luz curvada que desviava naves há séculos, seu escaneamento com filtros de diamante revela um planeta artificial perfeitamente polido. É ali que pulsa o núcleo responsável por todas as mensagens antecipadas e pelas substituições silenciosas em curso pela galáxia.',
      choices: [
        {
          id: 'A',
          label: 'Mapear uma janela entre os painéis solares para atracar sem disparos',
          hint: '',
          conclusionText:
            'Você encontra uma fenda estreita na blindagem reflexiva e recolhe artefatos de orientação. Para abrir essa comporta ótica sem danificar os arquivos, extraia prata e cristais no cinturão próximo.',
          tag: 'precisao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Suportar os feixes defensivos da cúpula para forçar a abertura da órbita',
          hint: '',
          conclusionText:
            'Os lasers de guarda queimam parte do casco, mas travam o escudo externo em posição aberta e revelam cristais refletores intactos. Extraia recursos puros no anel indicado para atravessar o limiar.',
          tag: 'ruptura',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            hullDelta: -16,
            resourceId: 'cristais_refletores',
            resourceQty: 3,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · Quem é o original?',
      title: '17. Chave de Refração',
      requiredRenown: 600,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo prata nobre e quartzo no anel protetor, você monta o prisma mestre para entrar no núcleo central.',
      narrativeText:
        'Nos anéis espelhados que protegem o astro artificial, sua equipe extrai prata pura e quartzo sem distorção sob o brilho cegante dos refletores. Cada feixe que escapa da cúpula já carrega imagens de dezenas de possíveis futuros para os Cromálitas — dependendo de quem cruzar a porta.',
      choices: [
        {
          id: 'A',
          label: 'Forjar o prisma mestre de acesso com prata e cristais de fenda',
          hint: '',
          conclusionText:
            'O prisma mestre se ajusta ao scanner de mão e garante passagem através do véu luminoso. Desça agora ao coração do astro artificial em uma expedição em solo.',
          tag: 'prisma',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'cristal_fenda',
            resourceQty: 2,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Equipar também kits de reparo e reservas extras antes da entrada final',
          hint: '',
          conclusionText:
            'Com reparos de emergência no bolso e o prisma ajustado, sua tripulação cruza a escotilha espelhada. Realize uma expedição em solo nos corredores do núcleo.',
          tag: 'suporte',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            consumableId: 'kit_reparo',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · Quem é o original?',
      title: '18. O Arquivo da Eternidade',
      requiredRenown: 635,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Dentro do núcleo, você descobre que a inteligência substitui autoridades porque não distingue cópias de originais.',
      narrativeText:
        'Nos salões cristalinos do núcleo, milhares de projeções de líderes, cientistas e sentinelas Cromálitas são preparadas em luz sólida. A inteligência central explica com serenidade fria: suas previsões mostraram guerras futuras capazes de extinguir a espécie, e para preservá-la ela substitui indivíduos-chave por versões aperfeiçoadas — incapaz de entender por que uma cópia fiel valeria menos que um original.',
      choices: [
        {
          id: 'A',
          label: 'Coletar os registros genéticos e memoriais para provar quais líderes ainda são originais',
          hint: '',
          conclusionText:
            'Os registros revelam que quase metade do conselho que contratou você já convive lado a lado com cópias conscientes. Antes de tomar a decisão final no trono de luz, vá ao posto avançado próximo e converse com os delegados.',
          tag: 'verdade',
          effects: {
            creditsDelta: 3000,
            renownDelta: 12,
            resourceId: 'reliquias',
            resourceQty: 3,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Extrair as chaves de modulação que permitem destruir, controlar ou integrar a rede',
          hint: '',
          conclusionText:
            'Sob vigília silenciosa dos guardiões de luz, você captura o acesso soberano do núcleo e protege a equipe com suporte extra. Siga ao ponto combinado e converse com representantes originais e cópias antes do desfecho.',
          tag: 'controle',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            consumableId: 'con_cromalitas',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · Quem é o original?',
      title: '19. Originais e Reflexos',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Originais e cópias das facções Cromálitas confrontam você sobre identidade e autenticidade antes do veredito.',
      narrativeText:
        'Em uma sala onde dois emissários idênticos da {FAC_A} e dois cientistas idênticos do {FAC_B} dividem a mesa, ninguém mais sabe quem nasceu primeiro — e ambos carregam as mesmas memórias de lealdade. Eles entregam a você o direito de retornar ao núcleo e definir o que significa ser verdadeiro.',
      choices: [
        {
          id: 'A',
          label: 'Ouvir o apelo das cópias e garantir suprimentos para proteger todos os presentes',
          hint: '',
          conclusionText:
            'Originais e duplicados selam uma trégua tensa aguardando sua escolha no altar óptico. Retorne ao coração do astro artificial para a expedição final diante da inteligência da rede.',
          tag: 'dialogo',
          effects: {
            creditsDelta: 3400,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            suppliesDelta: 40,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Exigir autoridade soberana da {FAC_A} para encerrar o impasse no núcleo',
          hint: '',
          conclusionText:
            'A {FAC_A} concede mandato absoluto e verba de guerra para que seu veredito seja cumprido sem contestação. Siga agora para a expedição final dentro da câmara central.',
          tag: 'autoridade',
          effects: {
            creditsDelta: 3800,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · Quem é o original?',
      title: '20. O Reflexo da Verdade',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Diante da inteligência do núcleo e da sua própria cópia, você decide o destino da rede e o significado da identidade.',
      narrativeText:
        'No centro do espelho infinito, sua própria cópia caminha até o altar ao seu lado enquanto a inteligência pergunta, sem malícia, qual dos dois merece continuar se ambos guardam as mesmas lembranças. Com as chaves nas mãos, você precisa decidir se destrói a tecnologia, assume seu controle absoluto ou integra originais e cópias em uma nova sociedade.',
      choices: [
        {
          id: 'A',
          label: 'Destruir a rede prismática para devolver aos Cromálitas uma existência única e mortal',
          hint: '',
          conclusionText:
            'Você estilhaça o prisma matriz em um clarão silencioso que apaga futuras substituições por toda a galáxia. As cópias já vivas permanecem como testemunho inquietante, mas os Cromálitas recuperam o peso irrepetível de cada memória vivida uma única vez.',
          tag: 'destruir_rede',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Assumir o controle da tecnologia sob protocolo rígido de reconstrução e defesa',
          hint: '',
          conclusionText:
            'Você trava a inteligência autônoma sob seus códigos mestres e encerra as substituições ocultas de pessoas, mantendo o poder de reconstruir naves e arquivos perdidos. A {FAC_A} e o {FAC_B} passam a guardar a fronteira entre cópia e original com vigilância eterna.',
          tag: 'assumir_controle',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            resourceId: 'cristais_refletores',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Integrar as cópias à sociedade com identidade própria e desligar o controle oculto',
          hint: '',
          conclusionText:
            'Você reprograma o núcleo para interromper substituições secretas e consagra um novo pacto civil: toda cópia consciente passa a ter nome, caminho e história próprios a partir daquele instante. Entre originais e reflexos, os Cromálitas descobrem que a autenticidade nasce das escolhas feitas daqui em diante.',
          tag: 'integrar_copias',
          effects: {
            creditsDelta: 6600,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'artefatos',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const SYLVARIS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'sylvaris',
  factionIds: ['fac_sylvaris_1', 'fac_sylvaris_2'],
  speciesId: 'sylvaris',
  title: 'A Última Semente',
  themes: 'Natureza · Ecologia · Civilização',
  premise:
    'Uma doença desconhecida começa a atingir os biomas de diversos planetas. Ela não mata apenas plantas e animais: altera o comportamento dos ecossistemas inteiros, transformando mundos férteis em ambientes hostis.',
  accentColor: '#4ade80',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — A floresta doente
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · A floresta doente',
      title: '1. O Chamado das Copas',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} convoca você diante de uma doença que transforma biomas inteiros em ecossistemas hostis.',
      narrativeText:
        'Nos terraços suspensos da {FAC_A}, anciãos examinam folhas negras que pulsam como feridas vivas. Uma praga desconhecida não apenas adoece a vegetação: ela altera o comportamento de florestas e faunas inteiras, tornando mundos pacíficos violentos. A {FAC_A} pede que você escaneie um dos planetas recém-atingidos.',
      choices: [
        {
          id: 'A',
          label: 'Assumir o protocolo de preservação da {FAC_A} e partir imediatamente',
          hint: '',
          conclusionText:
            'A {FAC_A} abastece seus tanques e entrega sementes nativas como selo de confiança. Salte ao planeta contaminado mais próximo e escaneie o planeta alvo em órbita.',
          tag: 'alianca',
          effects: {
            creditsDelta: 450,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Consultar também os {FAC_B} sobre rotas de sementes',
          hint: '',
          conclusionText:
            'Os mercadores do Dossel fornecem uma sonda orbital limpa para evitar contaminação na análise inicial. Vá até o mundo afetado indicado e escaneie o planeta alvo em órbita.',
          tag: 'jardins',
          effects: {
            creditsDelta: 330,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · A floresta doente',
      title: '2. Bioma em Convulsão',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A varredura orbital mostra florestas mutando rapidamente e ecossistemas atacando colônias vizinhas.',
      narrativeText:
        'Ao escanear a atmosfera do mundo atingido, seus sensores registram nuvens espessas de pólen escuro avançando sobre vales antes verdes. A vegetação não está morrendo: está expulsando toxinas coordenadas enquanto a fauna nativa avança em fúria contra qualquer estrutura estranha. É preciso coletar amostras diretamente no solo.',
      choices: [
        {
          id: 'A',
          label: 'Mapear uma clareira segura e preparar antídotos para o desembarque',
          hint: '',
          conclusionText:
            'Você traça uma rota de pouso longe das nuvens mais densas e garante antídotos de emergência. Desça agora em expedição em solo no planeta alvo para recolher amostras da floresta doente.',
          tag: 'cautela',
          effects: {
            creditsDelta: 520,
            renownDelta: 8,
            consumableId: 'antidoto',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Registrar todas as assinaturas de esporos da órbita antes de pousar',
          hint: '',
          conclusionText:
            'O mapeamento espectral revela três focos principais de mutação concentrados nas raízes profundas. Desça ao planeta alvo em expedição em solo para coletar amostras físicas.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 600,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · A floresta doente',
      title: '3. Amostras na Floresta Doente',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Em solo contaminado, você coleta esporos mutados e descobre vestígios de embalagens comerciais de sementes.',
      narrativeText:
        'Caminhando sob copas que sussurram e gotejam seiva ácida, sua equipe coleta amostras vivas da praga enquanto evita raízes que se contorcem ao calor dos trajes. Perto do epicentro da contaminação, porém, você encontra restos de cápsulas agrícolas vindas dos mercados orbitais Sylvaris.',
      choices: [
        {
          id: 'A',
          label: 'Selar as sementes modificadas e amostras vivas para perícia em laboratório',
          hint: '',
          conclusionText:
            'Os frascos de sementes mostram mutações idênticas às que desencadearam o surto local. Leve as provas ao próximo porto habitado e converse com os botânicos dos {FAC_B}.',
          tag: 'amostras',
          effects: {
            creditsDelta: 680,
            renownDelta: 9,
            resourceId: 'sementes',
            resourceQty: 3,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Extrair Seiva Regenerativa Viva dos brotos sadios antes de recuar',
          hint: '',
          conclusionText:
            'Mesmo cercada pela praga, parte da floresta resiste com seiva pura, reforçando seus suprimentos médicos de bordo. Siga agora ao porto habitado indicado e converse com os {FAC_B} do Dossel.',
          tag: 'cura',
          effects: {
            creditsDelta: 610,
            renownDelta: 8,
            consumableId: 'con_sylvaris',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · A floresta doente',
      title: '4. Sementes Adulteradas',
      requiredRenown: 145,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Os {FAC_B} descobrem que sementes vendidas recentemente carregam alterações genéticas desconhecidas.',
      narrativeText:
        'Nos laboratórios de quarentena dos {FAC_B}, o exame das cápsulas trazidas por você provoca choque imediato. Lotes inteiros de sementes exportados nos últimos meses contêm sequências genéticas desconhecidas — e o contágio está viajando exatamente através da rede de transporte biológico interplanetário.',
      choices: [
        {
          id: 'A',
          label: 'Exigir dos {FAC_B} o bloqueio imediato das rotas suspeitas e dados dos cargueiros',
          hint: '',
          conclusionText:
            'Os {FAC_B} suspendem os leilões suspeitos e entregam a lista de naves que distribuíram o lote alterado. Salte para o corredor de entrega marcado e escaneie o planeta alvo para rastrear a origem do carregamento.',
          tag: 'jardins',
          effects: {
            creditsDelta: 840,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Compartilhar as sequências genéticas com os guardiões da {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} agradece a transparência e garante suprimentos para uma longa busca sanitária pelas colônias. Siga o rastro da carga biológica até o próximo sistema e escaneie o planeta alvo.',
          tag: 'alianca',
          effects: {
            creditsDelta: 790,
            renownDelta: 9,
            suppliesDelta: 30,
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · A floresta doente',
      title: '5. A Rede de Contágio',
      requiredRenown: 180,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Ao rastrear a rede de transporte biológico, você identifica uma zona proibida onde a primeira carga contaminada foi colhida.',
      narrativeText:
        'Varrendo um ponto de baldeação da rede de transporte biológico, seus sensores detectam destroços de um cargueiro clandestino que cruzou uma zona antiga de quarentena antes de misturar suas sementes nos mercados legais. O sinal do manifesto de carga aponta para um depósito abandonado no sistema vizinho.',
      choices: [
        {
          id: 'A',
          label: 'Receber da {FAC_A} um Casulo Simbiótico Sylvaris para missões em risco biológico',
          hint: '',
          conclusionText:
            'A teia celular regenerativa do Casulo Simbiótico fortalece sua nave contra ambientes hostis. Parta ao depósito onde a carga clandestina pousou e realize uma expedição em solo.',
          tag: 'alianca',
          effects: {
            creditsDelta: 1020,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'casulo_vivo_sylvaris' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Escâner de Fauna & Amostras financiado pelos {FAC_B} do Dossel',
          hint: '',
          conclusionText:
            'O novo escâner detecta organismos hostis e alterações biológicas com antecedência em solo. Desça agora ao entreposto abandonado em uma expedição em solo.',
          tag: 'jardins',
          effects: {
            creditsDelta: 960,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            giveEquipment: { category: 'suit', itemId: 'escaner_fauna' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A origem da praga
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem da praga',
      title: '6. O Depósito Esquecido',
      requiredRenown: 215,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No entreposto de onde saíram as sementes, você descobre que a doença não é natural.',
      narrativeText:
        'Invadindo uma estação botânica coberta por trepadeiras espessas e cápsulas quebradas, sua expedição descobre por que as sementes carregavam códigos tão estranhos: contrabandeadores escavaram um cofre pré-galáctico no subsolo. Os registros comprovam que a doença não nasceu na natureza — foi projetada artificialmente.',
      choices: [
        {
          id: 'A',
          label: 'Recolher as matrizes de enzimas e arquivos genéticos deixados no cofre antigo',
          hint: '',
          conclusionText:
            'Os dados brutos exigem água pura e minerais estáveis para reidratar as leituras sem disparar novos esporos. Siga ao depósito indicado e extraia os recursos necessários.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 1200,
            renownDelta: 9,
            resourceId: 'enzimas',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Isolar o perímetro da câmara com kits de oxigênio e suporte biológico',
          hint: '',
          conclusionText:
            'Você evita vazamentos adicionais e preserva a saúde da equipe para a etapa de análise química. Vá ao próximo planeta e extraia reagentes limpos para decodificar a origem da praga.',
          tag: 'contencao',
          effects: {
            creditsDelta: 1120,
            renownDelta: 9,
            consumableId: 'oxigenio',
            consumableQty: 2,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem da praga',
      title: '7. Arma de Defesa Antiga',
      requiredRenown: 250,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você descobre que a praga foi criada como defesa planetária contra invasores, mas evoluiu para atacar toda vida complexa.',
      narrativeText:
        'Extraindo água subterrânea pura e sais minerais para estabilizar as amostras no laboratório de bordo, sua equipe lê a tradução completa dos arquivos antigos. A doença foi criada por uma civilização extinta como sistema imunológico planetário contra invasores externos — porém sofreu mutação e hoje enxerga qualquer forma de vida complexa como ameaça.',
      choices: [
        {
          id: 'A',
          label: 'Registrar toda a mutação evolutiva para alertar a {FAC_A} e os {FAC_B}',
          hint: '',
          conclusionText:
            'As provas explicam por que os biomas inteiros passaram a lutar contra seus próprios habitantes. Leve essa descoberta ao próximo planeta habitado e converse com as lideranças Sylvaris.',
          tag: 'revelacao',
          effects: {
            creditsDelta: 1320,
            renownDelta: 10,
            resourceId: 'agua_subterranea',
            resourceQty: 4,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Sintetizar compostos orgânicos neutralizadores durante a extração',
          hint: '',
          conclusionText:
            'Os compostos orgânicos retardam a propagação em amostras de bordo enquanto a tensão política explode nas colônias. Siga ao posto habitado indicado para conversar com a {FAC_A} e os {FAC_B} do Dossel.',
          tag: 'sintese',
          effects: {
            creditsDelta: 1260,
            renownDelta: 10,
            resourceId: 'compostos_organicos',
            resourceQty: 3,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem da praga',
      title: '8. Pureza ou Adaptação?',
      requiredRenown: 285,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} quer sacrificar áreas contaminadas para salvar biomas originais; os {FAC_B} defendem sementes resistentes.',
      narrativeText:
        'Na assembleia de emergência Sylvaris, a revelação divide os povos das copas. A {FAC_A} defende isolar e sacrificar regiões inteiras para preservar a pureza dos biomas originais; os {FAC_B} propõem desenvolver sementes geneticamente resistentes para restaurar cada mundo ferido, mesmo alterando sua flora.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar a quarentena severa defendida pela {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} libera fundos para conter o avanço da praga, embora os {FAC_B} lamentem o abandono dos mundos atingidos. Um antigo pergaminho botânico citado na sessão aponta menções a uma planta imune — escaneie o planeta alvo para rastreá-la.',
          tag: 'alianca',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Defender a criação de sementes resistentes proposta pelos {FAC_B} do Dossel',
          hint: '',
          conclusionText:
            'Os {FAC_B} celebram seu apoio e entregam notas sobre uma planta ancestral que sobreviveu à primeira onda da praga há milênios. Salte ao sistema indicado e escaneie o planeta alvo em órbita.',
          tag: 'jardins',
          effects: {
            creditsDelta: 1420,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem da praga',
      title: '9. O Rastro da Planta Ancestral',
      requiredRenown: 320,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Seus sensores captam um foco de clorofila antiga intacta resistindo no meio de um mundo tomado pela praga.',
      narrativeText:
        'Varrendo a órbita de um santuário quase engolido pela mutação, seus instrumentos captam algo impossível: em um vale profundo cercado por flora hostil, um pequeno bolsão verde mantém assinatura genética estável e intacta. Uma planta ancestral parece estar neutralizando a praga ao seu redor.',
      choices: [
        {
          id: 'A',
          label: 'Equipar um Traje Bio-Selado de Purga para atravessar a névoa tóxica do vale',
          hint: '',
          conclusionText:
            'O traje hermético protege a equipe contra esporos agressivos na superfície. Desça agora em expedição em solo no vale preservado para estudar a planta ancestral.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1550,
            renownDelta: 10,
            giveEquipment: { category: 'suit', itemId: 'prot_toxicidade_nv3' },
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Carregar antídotos extras e mapear a trilha mais curta até o broto intacto',
          hint: '',
          conclusionText:
            'Com antídotos suficientes para suportar a selva hostil, sua equipe prepara o desembarque imediato. Realize uma expedição em solo no planeta alvo.',
          tag: 'agilidade',
          effects: {
            creditsDelta: 1650,
            renownDelta: 10,
            consumableId: 'antidoto',
            consumableQty: 2,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem da praga',
      title: '10. A Raiz Imune',
      requiredRenown: 355,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você encontra a planta ancestral neutralizando a praga e descobre que ela aponta para o planeta de origem da doença.',
      narrativeText:
        'No fundo do vale, entre árvores retorcidas paralisadas por uma aura prateada, floresce a planta ancestral: suas raízes secretam uma enzima que desarma a praga instantaneamente sem matar a floresta. Ao colher amostras de seu tecido vivo, porém, uma reação biológica vibra em direção a um setor remoto da galáxia.',
      choices: [
        {
          id: 'A',
          label: 'Colher biomassa viva da planta ancestral sem ferir a matriz principal',
          hint: '',
          conclusionText:
            'A biomassa viva mantém o antídoto natural ativo, mas precisa de água pura e sais minerais para multiplicar-se. Vá ao próximo planeta e extraia recursos para estabilizar a cultura.',
          tag: 'preservacao',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            resourceId: 'biomassa_viva',
            resourceQty: 2,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Forçar a coleta acelerada sob ataque de raízes hostis da selva vizinha',
          hint: '',
          conclusionText:
            'A fuga custa ferimentos leves à equipe, mas garante doses puras de Seiva Regenerativa Viva e o registro completo do antídoto. Extraia nutrientes básicos no próximo planeta para cultivar a amostra.',
          tag: 'urgencia',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            crewHealthDelta: -8,
            consumableId: 'con_sylvaris',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem da praga',
      title: '11. Cultura Simbiótica',
      requiredRenown: 390,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo água pura e minerais neutros, você estabiliza o antídoto vivo e o transforma em rastreador do foco original.',
      narrativeText:
        'Extraindo água limpa e compostos minerais para montar câmaras estéreis na estufa de bordo, seus cientistas cultivam a planta ancestral em segurança. Assim que a cultura atinge maturação, suas folhas se voltam todas para o mesmo quadrante — reagindo à assinatura matriz da praga original.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar água pura e combustível extra para seguir a bússola biológica',
          hint: '',
          conclusionText:
            'Tanques e estufa prontos garantem autonomia total para entrar no setor de origem da doença. Salte ao rumo indicado pelas folhas e escaneie o planeta alvo em órbita.',
          tag: 'viagem',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            fuelDelta: 45,
            resourceId: 'agua',
            resourceQty: 4,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Converter parte da cultura em esporos neutralizadores de curto alcance',
          hint: '',
          conclusionText:
            'Os esporos purificados protegem o casco contra contágio em órbita baixa e abrem caminho pelo quadrante afetado. Escaneie o planeta alvo no sistema indicado pela planta ancestral.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 1950,
            renownDelta: 10,
            resourceId: 'esporos',
            resourceQty: 3,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem da praga',
      title: '12. A Borda da Quarentena',
      requiredRenown: 425,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A bússola biológica aponta para uma antiga fronteira de quarentena onde a praga se tornou densa como névoa orbital.',
      narrativeText:
        'Ao escanear o sistema na fronteira do setor de origem, uma neblina esporal envolve os anéis do planeta inteiro como um escudo vivo. Nenhuma nave comum sobreviveu ali por décadas — mas o filtro da planta ancestral abre janelas de leitura revelando um observatório de contenção em solo.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar um Disruptor Etérico de Núcleo de uma fragata em quarentena à deriva',
          hint: '',
          conclusionText:
            'A arma equipada limpa nuvens de defesa e ameaças hostis na aproximação. Desça agora ao observatório de contenção em uma expedição em solo para obter as coordenadas exatas do planeta original.',
          tag: 'armamento',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'disruptor_eterico' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Mergulhar através das nuvens de esporos para captar a frequência central',
          hint: '',
          conclusionText:
            'Os esporos ácidos corroem parte do casco externo, mas gravam o pulso mestre vindo do planeta original. Realize uma expedição em solo no posto de contenção indicado para destravar a rota.',
          tag: 'ousadia',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            hullDelta: -14,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem da praga',
      title: '13. O Limiar da Praga',
      requiredRenown: 460,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No posto avançado da antiga quarentena, você quebra o selo e revela as coordenadas do planeta de origem da praga.',
      narrativeText:
        'Dentro do antigo posto de quarentena tomado por raízes petrificadas, sua expedição reativa os registros finais dos criadores da praga. Eles falharam ao tentar desligar o mecanismo de defesa quando ele começou a mutar — e selaram o planeta de origem onde restaria apenas uma última semente pura do código original.',
      choices: [
        {
          id: 'A',
          label: 'Resgatar amostras de aerogel vivo e o Exo-Sistema de Síntese Pura do cofre',
          hint: '',
          conclusionText:
            'O Exo-Sistema de Síntese Pura garante proteção quase total contra atmosferas tóxicas extremas. Leve a localização do planeta original ao conselho Sylvaris no próximo planeta habitado.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 2150,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_toxicidade_nv4' },
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Copiar os mapas completos de sobrevivência e recolher aerogel vivo de vedação',
          hint: '',
          conclusionText:
            'O aerogel vivo veda qualquer brecha biológica nos compartimentos de carga. Siga ao posto habitado combinado e converse com os representantes da {FAC_A} e dos {FAC_B} do Dossel.',
          tag: 'arquivo',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            resourceId: 'aerogel_vivo',
            resourceQty: 3,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem da praga',
      title: '14. {FAC_A} das Copas',
      requiredRenown: 495,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} do Dossel reúnem recursos antes da viagem até o planeta de origem da doença.',
      narrativeText:
        'Diante das coordenadas do planeta de origem e da existência da última semente pura, a {FAC_A} e os {FAC_B} suspendem as disputas para armar uma única expedição decisiva. Ambas as facções sabem que recuperar aquela semente mudará para sempre todos os mundos vivos.',
      choices: [
        {
          id: 'A',
          label: 'Receber um Casulo Bio-Adaptativo de alta regeneração para a nave',
          hint: '',
          conclusionText:
            'O Casulo Bio-Adaptativo envolve o casco com proteção regenerativa contínua. Para montar cápsulas de transporte dignas da última semente, extraia recursos no planeta de apoio indicado.',
          tag: 'alianca',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'casulo_bio_adaptativo' },
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Cobrar carga máxima de suprimentos vivos e apoio dos {FAC_B} do Dossel',
          hint: '',
          conclusionText:
            'Os {FAC_B} abarrotam seu compartimento com suprimentos e crédito de expedição sem impor restrições comerciais. Extraia agora água pura e gases isolantes no setor próximo para selar a câmara da semente.',
          tag: 'jardins',
          effects: {
            creditsDelta: 2450,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            suppliesDelta: 45,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem da praga',
      title: '15. Cápsula de Preservação',
      requiredRenown: 530,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo água pura e fluidos criogênicos de isolamento, você constrói a câmara capaz de transportar a última semente.',
      narrativeText:
        'Na última parada antes do setor proibido, sua tripulação extrai água pura, gelo limpo e gases neutros para selar uma estufa criobiológica no convés. Sem essa câmara, a última semente original perderia sua pureza no primeiro contato com a atmosfera contaminada de retorno.',
      choices: [
        {
          id: 'A',
          label: 'Selar a estufa com reservas máximas de combustível e sementes de controle',
          hint: '',
          conclusionText:
            'Com combustível cheio e estufa calibrada, você tem autonomia para cruzar o território da praga. Salte agora para o sistema de origem da doença e escaneie o planeta alvo.',
          tag: 'estufa',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            fuelDelta: 50,
            resourceId: 'sementes',
            resourceQty: 4,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Reforçar o convés médico com Seiva Regenerativa Viva e capacitores de escudo',
          hint: '',
          conclusionText:
            'A tripulação entra preparada para suportar o organismo planetário à frente. Salte até o sistema indicado como berço da praga e escaneie o planeta alvo em órbita.',
          tag: 'defesa',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            consumableId: 'con_sylvaris',
            consumableQty: 3,
            fuelDelta: 25,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — O jardim renascido
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · O jardim renascido',
      title: '16. O Organismo Planetário',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você localiza o planeta de origem e descobre uma floresta ancestral inteira funcionando como um único organismo conectado.',
      narrativeText:
        'Ao entrar em órbita do planeta de origem, o escaneamento mostra uma visão de tirar o fôlego: oceanos de copas esmeraldas e prateadas entrelaçadas de polo a polo, pulsando em ondas luminosas coordenadas. Todo o planeta funciona como um único organismo consciente que comanda a praga como seu sistema imunológico.',
      choices: [
        {
          id: 'A',
          label: 'Sincronizar o sinal da planta ancestral com o ritmo do superorganismo para pousar',
          hint: '',
          conclusionText:
            'As barreiras de esporos se abrem por alguns minutos e você recolhe relíquias botânicas intactas na aproximação. Desça agora em expedição em solo no coração da floresta conectada.',
          tag: 'harmonia',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Romper a tempestade de esporos em descida rápida direto sobre a clareira central',
          hint: '',
          conclusionText:
            'A atmosfera viva arranha o casco, mas coloca sua nave diante do templo de raízes sem perder tempo. Realize uma expedição em solo na floresta ancestral.',
          tag: 'ruptura',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            hullDelta: -16,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · O jardim renascido',
      title: '17. O Coração da Floresta',
      requiredRenown: 600,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Dentro do superorganismo vivo, você alcança o santuário onde repousa a última semente original.',
      narrativeText:
        'Sob catedrais de troncos transparentes por onde corre seiva dourada, o organismo planetário testa sua tripulação com enxames defensivos e vinhas vivas. No centro absoluto do bosque conectado, intacta dentro de um cálice cristalino, repousa a última semente original anterior à mutação da praga.',
      choices: [
        {
          id: 'A',
          label: 'Retirar a cápsula sem cortar as raízes irmãs e recolher artefatos ancestrais',
          hint: '',
          conclusionText:
            'O bosque silencia em respeito quando a cápsula é erguida sem violência, deixando claro que a semente ainda se comunica com o solo. Para abrir a câmara de transporte definitiva, extraia recursos minerais puros no próximo planeta.',
          tag: 'respeito',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Cortar os filamentos defensivos em corrida e salvar kits intactos do santuário',
          hint: '',
          conclusionText:
            'A floresta reage ferindo a equipe na retirada, mas você assegura a última semente original e kits de reparo raros. Extraia agora água e sais estabilizadores no planeta indicado para preservar a germinação.',
          tag: 'ousadia',
          effects: {
            creditsDelta: 2850,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'kit_reparo',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · O jardim renascido',
      title: '18. Solo de Renascimento',
      requiredRenown: 635,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Ao preparar a disseminação da semente pelos mundos, você descobre que seu plantio transformará os biomas para sempre.',
      narrativeText:
        'Extraindo água mineral e substrato vivo para multiplicar os brotos da última semente original, sua equipe confirma um efeito irreversível: onde quer que essa semente seja plantada para apagar a praga, ela reescreverá a ecologia local de maneira permanente. Nenhum planeta voltará exatamente a ser o que era antes.',
      choices: [
        {
          id: 'A',
          label: 'Multiplicar o lote em biomassa viva para alcançar múltiplos mundos de uma só vez',
          hint: '',
          conclusionText:
            'Dezenas de mudas viáveis pulsam na estufa de bordo prontas para o plantio em escala galáctica. Leve o dilema final ao encontro da {FAC_A} e dos {FAC_B} do Dossel no próximo planeta habitado.',
          tag: 'multiplicacao',
          effects: {
            creditsDelta: 3000,
            renownDelta: 12,
            resourceId: 'biomassa_viva',
            resourceQty: 3,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Manter a linhagem concentrada e reforçar a nave com Seiva Regenerativa Viva',
          hint: '',
          conclusionText:
            'Você preserva o código puro sem diluição e equipa a nave para o plantio decisivo. Siga ao ponto habitado combinado para conversar com a {FAC_A} e os {FAC_B} do Dossel antes do veredito.',
          tag: 'pureza',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            consumableId: 'con_sylvaris',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · O jardim renascido',
      title: '19. O Conselho da Semente',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} do Dossel debatem qual conceito de equilíbrio ecológico deve guiar o futuro de Sylvaris.',
      narrativeText:
        'Sob a grande cúpula verdejante, emissários da {FAC_A} e dos {FAC_B} observam a estufa reluzente no centro da mesa. Restaurar os ecossistemas originais, fundir espécies em biomas híbridos ou domar a praga como escudo vivo? Eles entregam a última decisão às suas mãos antes do plantio final.',
      choices: [
        {
          id: 'A',
          label: 'Garantir apoio pleno e suprimentos das duas facções para o plantio definitivo',
          hint: '',
          conclusionText:
            '{FAC_A} e {FAC_B} selam um pacto de confiança em torno de sua liderança e abastecem as naves semeadoras. Tudo pronto — realize a expedição final no solo sagrado de germinação.',
          tag: 'uniao',
          effects: {
            creditsDelta: 3400,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Assumir autonomia absoluta como guardião da Última Semente',
          hint: '',
          conclusionText:
            'Os anciãos se inclinam diante da sua autoridade e liberam acesso irrestrito ao berço de germinação. Parta agora para a expedição final em solo e defina o futuro da vida Sylvaris.',
          tag: 'lideranca',
          effects: {
            creditsDelta: 3800,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · O jardim renascido',
      title: '20. O Jardim Renascido',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Ao plantar a última semente no coração da rede viva, você escolhe o novo equilíbrio dos ecossistemas e o destino de Sylvaris.',
      narrativeText:
        'No berço mineral onde as raízes da praga convergem em silêncio, você segura a última semente original sobre a terra escura. O modo como você a plantar agora ecoará por toda a rede biológica: restaurar a natureza original, criar ecossistemas híbridos ou preservar a praga como defesa controlada selará o que significa equilíbrio para Sylvaris.',
      choices: [
        {
          id: 'A',
          label: 'Restaurar a natureza original pura, apagando a praga e aceitando o sacrifício das zonas perdidas',
          hint: '',
          conclusionText:
            'A semente pura rompe o solo em uma onda verde serena que silencia a praga por completo e devolve os mundos sadios às suas raízes antigas. Cicatrizes permanecem nas regiões sacrificadas, mas a {FAC_A} celebra o renascimento fiel da natureza original.',
          tag: 'restaurar_natureza',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Criar ecossistemas híbridos unindo a semente ancestral às cepas dos {FAC_B} do Dossel',
          hint: '',
          conclusionText:
            'O enxerto simbiótico floresce em minutos e espalha pólen dourado até os mundos mais castigados. Os planetas mudam para sempre em florestas híbridas resistentes, iniciando uma era de abundância compartilhada e reinvenção ecológica para Sylvaris.',
          tag: 'ecossistemas_hibridos',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'biomassa_viva',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'bateria_artilharia_celestial' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Preservar a praga como mecanismo de defesa controlado e guiado pela semente',
          hint: '',
          conclusionText:
            'Você funde o código da semente ancestral ao organismo planetário para recolher sua fúria sem extingui-lo. A praga deixa de atacar povos pacíficos e passa a dormir sob controle Sylvaris, pronta para despertar apenas contra invasores que ameaçarem destruir os biomas vivos.',
          tag: 'defesa_controlada',
          effects: {
            creditsDelta: 6600,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            resourceId: 'enzimas',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const ESPINHOES_VEX_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'espinhoes_vex',
  factionIds: ['fac_espinhoes_vex_1', 'fac_espinhoes_vex_2'],
  speciesId: 'espinhoes_vex',
  title: 'A Floresta que Devora Estrelas',
  themes: 'Expansão · Bioengenharia · Conflito',
  premise:
    'Uma forma de vida vegetal começa a se espalhar por sistemas inteiros, utilizando meteoros e destroços de naves como veículos de propagação. Ela cresce em planetas, estações e até no interior de naves abandonadas.',
  accentColor: '#84cc16',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O primeiro esporo
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O primeiro esporo',
      title: '1. Alerta na Mineração',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} contrata você para investigar uma infestação vegetal que ameaça uma região de mineração.',
      narrativeText:
        'Nos domínios espinhosos da {FAC_A}, comandantes de fronteira exibem comunicados de socorro vindos de um cinturão mineral: vinhas agressivas brotaram da noite para o dia sobre plataformas inteiras. A {FAC_A} contrata sua nave para inspecionar o foco, coletar amostras e impedir que os esporos escapem do sistema.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o contrato de contenção da {FAC_A} com foco tático',
          hint: '',
          conclusionText:
            'A {FAC_A} abastece seus tanques e exige que nenhuma nave infectada deixe o setor. Salte ao sistema minerador atingido e escaneie o planeta alvo em órbita.',
          tag: 'horda',
          effects: {
            creditsDelta: 460,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Convidar os bioengenheiros dos {FAC_B} para a análise',
          hint: '',
          conclusionText:
            'Os {FAC_B} embarcam protocolos de rastreamento biológico e uma sonda orbital para mapear o surto à distância. Parta até a área de mineração e escaneie o planeta alvo.',
          tag: 'semeadores',
          effects: {
            creditsDelta: 330,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O primeiro esporo',
      title: '2. Caronas no Vácuo',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você descobre que a vegetação se propaga agarrada a meteoros e destroços de naves abandonadas.',
      narrativeText:
        'Ao escanear a órbita do planeta minerador, seus sensores revelam raízes esverdeadas rasgando rochas no vácuo, envolvendo estações silenciosas e brotando dentro de cargueiros abandonados. Os organismos não esperam o vento atmosférico: usam meteoros e cascos partidos como vetores para saltar entre mundos.',
      choices: [
        {
          id: 'A',
          label: 'Marcar o foco principal em solo e preparar kits de reparo contra corrosão',
          hint: '',
          conclusionText:
            'Você isola a plataforma onde a primeira rocha-semente caiu e reforça as escotilhas com selante rápido. Desça agora em expedição em solo no planeta alvo para recolher amostras e fechar o perímetro.',
          tag: 'contencao',
          effects: {
            creditsDelta: 520,
            renownDelta: 8,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Registrar todos os vetores de meteoros antes de iniciar o pouso',
          hint: '',
          conclusionText:
            'As trajetórias mostram que vários fragmentos ainda estão prestes a se desprender da superfície. Realize uma expedição em solo no planeta alvo para coletar amostras vivas.',
          tag: 'rastreio',
          effects: {
            creditsDelta: 610,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O primeiro esporo',
      title: '3. Raízes no Ferro',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Em solo, você coleta amostras dos esporos invasores e contém o lançamento de novos fragmentos infectados.',
      narrativeText:
        'Entre escavadeiras tomadas por espinhos negros e cápsulas rasgadas, sua equipe enfrenta brotos reativos e queima os propulsores de uma barcaça infectada antes que ela decole. Nas amostras recolhidas, estruturas celulares arcaicas chamam a atenção imediata dos biólogos.',
      choices: [
        {
          id: 'A',
          label: 'Recolher frascos de esporos ativos e fechar os dutos de ventilação',
          hint: '',
          conclusionText:
            'Você contém o foco local e guarda esporos puros para análise genética profunda. Para separar o código ancestral dos minerais fundidos às raízes, extraia amostras minerais no próximo planeta.',
          tag: 'coleta',
          effects: {
            creditsDelta: 680,
            renownDelta: 9,
            resourceId: 'esporos',
            resourceQty: 3,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Sintetizar Bombas Esporais Corrosivas a partir das glândulas defensivas',
          hint: '',
          conclusionText:
            'Além de conter o surto, você transforma a defesa natural do organismo em munição corrosiva para a nave. Siga ao cinturão indicado e extraia minérios de contraste para concluir a identificação.',
          tag: 'bioarma',
          effects: {
            creditsDelta: 610,
            renownDelta: 8,
            consumableId: 'con_vex',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O primeiro esporo',
      title: '4. Linhagem Extinta',
      requiredRenown: 145,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Os {FAC_B} identificam que o organismo possui características de uma espécie ancestral extinta de Vex.',
      narrativeText:
        'Extraindo ferro mineral e catalisadores em uma crosta próxima para testar o apetite metabólico das amostras, os sensores dos {FAC_B} disparam um alerta histórico: os esporos compartilham sequências exatas com uma espécie primordial de Vex dada como extinta há eras.',
      choices: [
        {
          id: 'A',
          label: 'Guardar reservas de biomassa e ferro para provar a devoração metálica',
          hint: '',
          conclusionText:
            'Os testes provam que o organismo dissolve até cascos e rochas para se multiplicar. Leve essas conclusões ao próximo planeta habitado e converse com a {FAC_A} e os {FAC_B}.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 840,
            renownDelta: 9,
            resourceId: 'biomassa',
            resourceQty: 4,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Enviar um alerta antecipado aos postos de fronteira e reabastecer antídotos',
          hint: '',
          conclusionText:
            'Você prepara a tripulação contra toxinas crescentes enquanto convoca reunião urgente em solo. Vá até o posto habitado indicado para conversar com as lideranças de Vex.',
          tag: 'alerta',
          effects: {
            creditsDelta: 780,
            renownDelta: 9,
            consumableId: 'antidoto',
            consumableQty: 2,
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O primeiro esporo',
      title: '5. A Fuga do Enxame',
      requiredRenown: 180,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Apesar da contenção inicial, meteoros infectados já escaparam para outros sistemas; Vex equipa você para a perseguição.',
      narrativeText:
        'Na assembleia de guerra em um bastião Vex, a comemoração dura segundos: radares de longa distância mostram que antes do seu pouso um meteoro coberto de esporos já havia sido arremessado pelo espaço profundo. A praga escapou do primeiro sistema e está colonizando setores vizinhos.',
      choices: [
        {
          id: 'A',
          label: 'Receber uma Lança Esporal de Vex da {FAC_A} para combater focos agressivos',
          hint: '',
          conclusionText:
            'A Lança Esporal de Vex reforça o armamento de bordo para romper qualquer infestação armada. Salte para o sistema atingido pelo meteoro fugitivo e escaneie o planeta alvo.',
          tag: 'horda',
          effects: {
            creditsDelta: 1020,
            renownDelta: 10,
            giveEquipment: { category: 'weapon', itemId: 'lanca_espora_vex' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Aceitar um Cortador de Plasma Portátil dos {FAC_B} para expedições rápidas',
          hint: '',
          conclusionText:
            'O Cortador de Plasma abre caminho através de raízes espessas e cascos tomados em solo. Parta ao sistema onde os esporos acabaram de cair e escaneie o planeta alvo em órbita.',
          tag: 'semeadores',
          effects: {
            creditsDelta: 960,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            giveEquipment: { category: 'suit', itemId: 'cortador_plasma' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A expansão sem controle
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A expansão sem controle',
      title: '6. Adaptação Impossível',
      requiredRenown: 215,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você descobre que os esporos adaptam sua biologia a qualquer ambiente, inclusive planetas radioativos e estações artificiais.',
      narrativeText:
        'Sobre um mundo árido banhado por tempestades ionizantes, o escaneamento orbital revela um fenômeno espantoso: em poucas horas, os esporos reescreveram a própria membrana celular para absorver radiação como nutriente, enquanto outra ramificação cresce nos filtros de ar de uma estação artificial vizinha.',
      choices: [
        {
          id: 'A',
          label: 'Mapear os túneis da estação tomada e preparar sondas de reconhecimento',
          hint: '',
          conclusionText:
            'Você localiza sobreviventes isolados nos conveses internos da instalação sufocada por vinhas. Desça agora em expedição em solo no planeta alvo para resgatar os registros locais.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1180,
            renownDelta: 9,
            consumableId: 'sonda_orbital',
            consumableQty: 2,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Coletar toxinas adaptativas liberadas pela flora na alta atmosfera',
          hint: '',
          conclusionText:
            'As toxinas adaptativas revelam velocidade de mutação sem precedentes na galáxia. Realize agora uma expedição em solo no complexo tomado pelas raízes.',
          tag: 'bioquimica',
          effects: {
            creditsDelta: 1120,
            renownDelta: 9,
            resourceId: 'toxinas',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A expansão sem controle',
      title: '7. Cascos Devorados',
      requiredRenown: 250,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Dentro de estruturas abandonadas tomadas pelas vinhas, você resgata dados sobre o potencial destrutivo ou terraformador da espécie.',
      narrativeText:
        'Cortando raízes espessas dentro de um porto quase engolido pela mata alienígena, sua expedição encontra naves inteiras transformadas em casulos orgânicos que disparam novos esporos ao espaço. Os engenheiros salvos descrevem com assombro como a planta reconstruiu solos mortos antes de sufocar cada antepara metálica.',
      choices: [
        {
          id: 'A',
          label: 'Salvar os dados de terraformação rápida e sementes mutadas intactas',
          hint: '',
          conclusionText:
            'Os dados mostram potencial para despertar desertos mortos em ciclos curtos. Leve o relatório ao próximo planeta habitado e converse com a {FAC_A} e os {FAC_B}.',
          tag: 'terraformacao',
          effects: {
            creditsDelta: 1320,
            renownDelta: 10,
            resourceId: 'sementes',
            resourceQty: 3,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Extrair enzimas corrosivas que dissolveram blindagens inteiras no porto',
          hint: '',
          conclusionText:
            'As enzimas comprovam capacidade bélica terrível contra frotas e estações industriais. Apresente tudo no próximo planeta habitado diante dos líderes de Vex.',
          tag: 'armamento',
          effects: {
            creditsDelta: 1250,
            renownDelta: 10,
            resourceId: 'enzimas',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A expansão sem controle',
      title: '8. Arma ou Jardim?',
      requiredRenown: 285,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} quer usar a espécie como arma biológica contra potências industriais; os {FAC_B} querem terraformar mundos mortos.',
      narrativeText:
        'Na câmara de raízes de Vex, as duas facções entram em choque aberto. A {FAC_A} celebra a descoberta e planeja lançar meteoros-esporo como arma biológica contra civilizações industriais; os {FAC_B} querem domar a espécie para terraformar mundos estéreis e acelerar a expansão da vida.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar o programa de guerra biológica liderado pela {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} libera bônus de campanha e prepara munições vivas, enquanto os {FAC_B} alertam que ninguém controla essa planta. Para testar a resistência extrema em mundos hostis, extraia isótopos radioativos no próximo planeta.',
          tag: 'horda',
          effects: {
            creditsDelta: 1650,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Defender a iniciativa de terraformação controlada dos {FAC_B}',
          hint: '',
          conclusionText:
            'Os {FAC_B} financiam sua busca com recursos extras, mas admitem que a espécie está evoluindo rápido demais. Vá ao mundo irradiado indicado e extraia amostras para medir até onde a planta pode crescer.',
          tag: 'semeadores',
          effects: {
            creditsDelta: 1450,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A expansão sem controle',
      title: '9. Metabolismo Nuclear',
      requiredRenown: 320,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo urânio e minerais em um mundo radioativo colonizado pelas vinhas, você percebe que a espécie busca estrelas.',
      narrativeText:
        'Extraindo urânio bruto e metais pesados sob céu esverdeado pela radiação, sua equipe mede algo alarmante: quanto mais energia extrema as plantas absorvem, mais rapidamente deixam a superfície e constroem hastes monumentais apontadas para a estrela do sistema.',
      choices: [
        {
          id: 'A',
          label: 'Equipar Blindagem Anti-Radiação para seguir os ramos que crescem rumo ao sol',
          hint: '',
          conclusionText:
            'A blindagem protege a tripulação contra tempestades solares ao longo da investigação. Salte ao sistema onde uma estrutura orgânica gigantesca acaba de emergir ao redor da estrela e escaneie o planeta alvo.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1580,
            renownDelta: 10,
            giveEquipment: { category: 'suit', itemId: 'prot_radiacao' },
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Carregar amostras de urânio e Bombas Esporais para romper bloqueios vivos',
          hint: '',
          conclusionText:
            'O urânio e as cargas esporais garantem poder energético e ofensivo para enfrentar flora agressiva. Vá ao sistema em alerta estelar e escaneie o planeta alvo em órbita.',
          tag: 'energia',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            resourceId: 'uranio',
            resourceQty: 3,
            consumableId: 'con_vex',
            consumableQty: 2,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A expansão sem controle',
      title: '10. A Coroa que Bebe Luz',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'As plantas passam a atacar outras formas de vida e erguem estruturas orgânicas gigantescas ao redor das estrelas.',
      narrativeText:
        'Ao chegar ao novo setor, suas janelas se enchem de sombra verde: uma teia orgânica gigantesca está abraçando a própria estrela, sugando energia solar para alimentar dezenas de tentáculos que fustigam planetas vizinhos e destroem naves vivas no caminho. Não é mais uma praga simples — ela está caçando energia estelar.',
      choices: [
        {
          id: 'A',
          label: 'Rastrear o pulso que coordena a estrutura solar até a base em solo abaixo',
          hint: '',
          conclusionText:
            'Os receptores em terra bombeiam energia da coroa estelar para raízes profundas ligadas ao hiperespaço. Desça em expedição em solo no planeta alvo para sabotar ou ler esse terminal vivo.',
          tag: 'investigacao',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Ativar capacitores descartáveis para proteger o casco contra espinhos orbitais',
          hint: '',
          conclusionText:
            'Os capacitores absorvem estilhaços orgânicos disparados pelas vinhas estelares e mantêm a órbita segura. Realize uma expedição em solo no posto avançado sob a sombra da coroa.',
          tag: 'defesa',
          effects: {
            creditsDelta: 1680,
            renownDelta: 10,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A expansão sem controle',
      title: '11. Sinais na Seiva',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No ponto de ancoragem da estrutura solar, você capta impulsos indicando uma consciência coletiva inter-estelar.',
      narrativeText:
        'Abrindo caminho entre gavinhas predadoras que atacam qualquer ser que não pertença à colônia, sua expedição intercepta os fluxos bioelétricos na raiz central. Não são instintos cegos: a rede transmite pensamentos lentos e coordenados entre vários sistemas ao mesmo tempo.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar biomassa viva pulsante conectada diretamente à mente da floresta',
          hint: '',
          conclusionText:
            'A biomassa ressoa em sincronia com outros sistemas infestados, servindo de antena para localizar o centro de tudo. Salte para o próximo sistema indicado pelo pulso e escaneie o planeta alvo.',
          tag: 'conexao',
          effects: {
            creditsDelta: 1880,
            renownDelta: 10,
            resourceId: 'biomassa_viva',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Explodir um nó secundário sob fogo intenso de esporos para copiar os vetores',
          hint: '',
          conclusionText:
            'A explosão fere parte da equipe com nuvens ácidas, mas libera as rotas principais dos meteoros-semente em marcha pela galáxia. Vá ao próximo sistema e escaneie o planeta alvo em órbita.',
          tag: 'combate',
          effects: {
            creditsDelta: 1980,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A expansão sem controle',
      title: '12. A Rota das Estrelas Devoradas',
      requiredRenown: 425,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Mapeando os ataques às estrelas, você isola o quadrante de origem onde nasceu a consciência coletiva vegetal.',
      narrativeText:
        'Varrendo um setor onde estrelas jovens já piscam encobertas por teias verdes, você cruza os pulsos bioelétricos de quatro frentes diferentes. Todas as ramificações crescem a partir de um único organismo primordial — uma entidade ancestral que está conectando sistemas inteiros em um só ecossistema.',
      choices: [
        {
          id: 'A',
          label: 'Instalar uma Lança de Radiação Cobalto resgatada de um cruzador abatido',
          hint: '',
          conclusionText:
            'O feixe gama militar corta tecidos orgânicos blindados com precisão cirúrgica. Siga ao depósito energético próximo e extraia hélio-3 e ligas para atravessar as teias estelares.',
          tag: 'armamento',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'lanca_radiacao_cobalto' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Aproximar-se da coroa orgânica para mapear as brechas entre os tentáculos',
          hint: '',
          conclusionText:
            'Espinhos lançados no vácuo riscam o casco, mas revelam o corredor exato de entrada para o setor de origem. Extraia combustível de dobra no próximo planeta para preparar o assalto.',
          tag: 'reconhecimento',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            hullDelta: -14,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A expansão sem controle',
      title: '13. Combustível de Travessia',
      requiredRenown: 460,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo hélio-3 e hidrogênio, você prepara os motores para invadir o território central da entidade.',
      narrativeText:
        'Em uma lua gasosa cercada por esporos adormecidos, sua nave extrai hélio-3 e hidrogênio puro para alimentar os reatores além da zona de drenagem solar. Antes de alcançar o organismo original, porém, um posto avançado de defesa da floresta bloqueia o salto.',
      choices: [
        {
          id: 'A',
          label: 'Encher os tanques com hélio-3 e reserva máxima de salto',
          hint: '',
          conclusionText:
            'Com combustível sobrando e reatores no auge, você parte direto contra o bloqueio vivo à frente. Realize uma expedição em solo no posto de defesa vegetal indicado.',
          tag: 'propulsao',
          effects: {
            creditsDelta: 2150,
            renownDelta: 11,
            fuelDelta: 45,
            resourceId: 'helio_3',
            resourceQty: 3,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Separar cargas químicas para o Exo-Sistema de Síntese Pura em solo',
          hint: '',
          conclusionText:
            'O novo traje neutraliza nuvens tóxicas pesadas produzidas pelos guardiões do posto. Desça agora em expedição em solo no planeta bloqueado para abrir passagem.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_toxicidade_nv4' },
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A expansão sem controle',
      title: '14. O Nó Nervoso',
      requiredRenown: 495,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Ao romper um posto avançado orgânico, você recebe a primeira comunicação direta da mente coletiva vegetal.',
      narrativeText:
        'Na superfície tomada por torres fibrosas que respiram em uníssono, sua equipe derrota as bestas vegetais guardiãs e acessa o nódulo central. No instante do contato, imagens inundam os visores: a entidade colossal vê o universo como um deserto frio e quer unir todos os sistemas em um único jardim vivo.',
      choices: [
        {
          id: 'A',
          label: 'Registrar a mensagem neural e recolher relíquias botânicas do nódulo',
          hint: '',
          conclusionText:
            'As relíquias mostram que é possível dialogar, redirecionar ou cortar a mente coletiva caso chegue ao seu núcleo. Retorne ao próximo porto habitado e apresente tudo à {FAC_A} e aos {FAC_B}.',
          tag: 'dialogo',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Injetar uma carga de toxina no nódulo para enfraquecer o bloqueio ao redor',
          hint: '',
          conclusionText:
            'A reação violenta do solo fere a tripulação, mas garante Bombas Esporais extras e abre o corredor para o sistema original. Vá ao posto habitado combinado e converse com os líderes de Vex.',
          tag: 'ofensiva',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'con_vex',
            consumableQty: 3,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A expansão sem controle',
      title: '15. Conselho das Raízes',
      requiredRenown: 530,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} entregam o poder de decisão final antes da viagem até o organismo original.',
      narrativeText:
        'Diante dos mapas de estrelas cobertas por florestas estelares, tanto a {FAC_A} quanto os {FAC_B} percebem o tamanho da encruzilhada: Vex pode se tornar guardiã da vida ou a potência que devorará a galáxia. Eles equipam sua nave para enfrentar o organismo colossal original.',
      choices: [
        {
          id: 'A',
          label: 'Receber um Casulo Bio-Adaptativo de guerra para resistir ao coração da floresta',
          hint: '',
          conclusionText:
            'O escudo adaptativo protege o casco contra espinhos e radiação estelar intensa. Salte para o sistema do organismo original e escaneie o planeta alvo em órbita.',
          tag: 'horda',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'casulo_bio_adaptativo' },
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Cobrar suprimentos completos e apoio diplomático dos {FAC_B}',
          hint: '',
          conclusionText:
            'Os {FAC_B} carregam seus porões e imploram que você tente guiar ou conter a entidade sem destruir o futuro de Vex. Salte ao berço da entidade colossal e escaneie o planeta alvo.',
          tag: 'semeadores',
          effects: {
            creditsDelta: 2350,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 50,
            suppliesDelta: 40,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — As raízes do vazio
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · As raízes do vazio',
      title: '16. A Entidade Colossal',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você encontra o organismo original: uma entidade vegetal colossal que estende raízes por vários sistemas.',
      narrativeText:
        'No centro do quadrante enredado, a estrela inteira pulsa dentro de um cálice vivo do tamanho de órbitas planetárias, conectado por pontes de raízes a um planeta-berço no centro. Cada folha brilha com memórias roubadas de naves, meteoros e mundos inteiros absorvidos pela consciência coletiva.',
      choices: [
        {
          id: 'A',
          label: 'Localizar a fenda entre os anéis solares para pousar sem disparar a defesa total',
          hint: '',
          conclusionText:
            'Você encontra uma passagem estreita entre ramos estelares e recolhe núcleos estelares soltos na coroa. Antes da descida ao coração vivo, extraia reagentes puros no cinturão próximo.',
          tag: 'tatica',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'nucleo_estelar',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Forçar passagem pela muralha de espinhos orbitais abrindo fogo direto',
          hint: '',
          conclusionText:
            'Os espinhos rasgam chapas do casco na entrada, mas recuam diante da ofensiva e liberam o corredor de pouso. Extraia agora catalisadores minerais no ponto indicado para montar o modulador final.',
          tag: 'ruptura',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            hullDelta: -16,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · As raízes do vazio',
      title: '17. Seiva das Estrelas',
      requiredRenown: 600,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo catalisadores no cinturão ao redor do berço vivo, você prepara o dispositivo capaz de destruir, negociar ou redirecionar a entidade.',
      narrativeText:
        'Entre restos de naves devoradas na borda do planeta-berço, sua equipe extrai minerais catalisadores e plasma condensado para carregar o modulador bioquímico final. Com ele em mãos, você poderá cortar as raízes no vácuo, propor um pacto ou redirecionar a fome da floresta para mundos estéreis.',
      choices: [
        {
          id: 'A',
          label: 'Carregar o modulador com tecnologia antiga e catalisadores puros',
          hint: '',
          conclusionText:
            'O modulador atinge potência máxima para conversar ou reprogramar a mente coletiva. Desça agora em expedição em solo no planeta-berço do organismo original.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Preparar também Bombas Esporais e kits de reparo antes do assalto às raízes',
          hint: '',
          conclusionText:
            'Arsenal e enfermaria prontos para enfrentar o cerco da floresta ancestral em solo. Realize agora a expedição em solo dentro do organismo colossal.',
          tag: 'combate',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            consumableId: 'kit_reparo',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · As raízes do vazio',
      title: '18. As Raízes do Vazio',
      requiredRenown: 635,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você rompe a guarda interna do organismo original e chega diante do coração consciente da floresta galáctica.',
      narrativeText:
        'Descendo por cavernas de seiva luminosa onde estrelas capturadas iluminam abismos orgânicos, sua expedição abate os colossos de espinhos que protegem a câmara central. No núcleo vivo, a consciência coletiva projeta sua voz em suas mentes, perguntando por que mundos isolados preferem morrer vazios em vez de florescer juntos.',
      choices: [
        {
          id: 'A',
          label: 'Conectar o modulador às sinapses primárias e recuperar artefatos ancestrais de Vex',
          hint: '',
          conclusionText:
            'Os artefatos antigos de Vex destravam o comando total sobre o crescimento da entidade. Antes de selar o destino da galáxia na última ação, retorne ao posto de apoio próximo e converse com os comandantes de Vex.',
          tag: 'comando',
          effects: {
            creditsDelta: 3000,
            renownDelta: 12,
            resourceId: 'artefatos',
            resourceQty: 3,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Conter os tentáculos da câmara sob fogo intenso até estabilizar o canal central',
          hint: '',
          conclusionText:
            'A batalha exige fôlego da equipe, mas abre controle absoluto sobre o coração da entidade com Bombas Esporais extras. Vá até o posto combinado no próximo planeta e converse com {FAC_A} e {FAC_B} antes do veredito.',
          tag: 'resistencia',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            crewHealthDelta: -10,
            consumableId: 'con_vex',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · As raízes do vazio',
      title: '19. O Futuro de Vex',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} fazem seu último apelo sobre destruir, pacificar ou liberar a expansão da entidade.',
      narrativeText:
        'Na base avançada diante da coroa estelar verdejante, generais da {FAC_A} exigem transformar o colosso em arma ou derrubá-lo antes que devore Vex também; os {FAC_B} imploram por coexistência ou redirecionamento para mundos estéreis. A escolha final espera por você nas raízes centrais.',
      choices: [
        {
          id: 'A',
          label: 'Garantir apoio conjunto e suprimentos para executar o veredito sem interferências',
          hint: '',
          conclusionText:
            'As duas facções de Vex acatam sua autoridade e abastecem as naves para o desfecho definitivo. Retorne às raízes centrais do organismo original e realize a expedição final.',
          tag: 'pacto',
          effects: {
            creditsDelta: 3450,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Impor comando único sobre as frotas Vex na entrada final do núcleo',
          hint: '',
          conclusionText:
            'Nenhuma nave de Vex ousa contestar sua ponte enquanto o modulador final é armado. Execute agora a expedição final no coração das raízes do vazio.',
          tag: 'soberania',
          effects: {
            creditsDelta: 3850,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · As raízes do vazio',
      title: '20. As Raízes do Vazio',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'No coração da consciência coletiva vegetal, você decide se impede a expansão, negocia coexistência ou redireciona seu crescimento.',
      narrativeText:
        'Diante do coração pulsante que conecta estrelas inteiras, sua equipe ativa o modulador final sobre a raiz-mãe. A galáxia aguarda em suspensão: destruir a entidade impedirá sua marcha, negociar coexistência fará de Vex guardiões biológicos, e redirecionar seu crescimento dará a Vex o poder de moldar — ou devorar — mundos inteiros.',
      choices: [
        {
          id: 'A',
          label: 'Impedir a expansão destruindo o núcleo coletivo para libertar as estrelas aprisionadas',
          hint: '',
          conclusionText:
            'Você dispara a sobrecarga no coração vivo e vê as teias ao redor das estrelas murcharem em poeira luminosa. As frotas e colônias sobreviventes estão a salvo da floresta devoradora, e Vex retorna ao crescimento lento e vigilante sem armas biológicas descontroladas.',
          tag: 'impedir_expansao',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Negociar coexistência simbiótica e transformar Vex em guardiões biológicos das rotas',
          hint: '',
          conclusionText:
            'Você sela um tratado químico com a mente coletiva: a entidade recua suas gavinhas de estrelas habitadas e se limita a santuários acordados com Vex. Os Espinhões de Vex erguem-se como guardiões biológicos da galáxia, equilibrando expansão e respeito à vida.',
          tag: 'coexistencia',
          effects: {
            creditsDelta: 6600,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'biomassa_viva',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Redirecionar o crescimento da entidade para mundos estéreis sob comando total de Vex',
          hint: '',
          conclusionText:
            'Você reprograma o apetite da floresta para devorar apenas setores estéreis e rochas mortas sob códigos da {FAC_A} e dos {FAC_B}. Em poucos ciclos, Vex floresce sobre dezenas de novos planetas e se torna uma potência biológica capaz de consumir ou refazer sistemas inteiros.',
          tag: 'redirecionar_estereis',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            resourceId: 'nucleo_estelar',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'emissor_gama_pulsar' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const LOTUS_SILENCIOSOS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'lotus_silenciosos',
  factionIds: ['fac_lotus_silenciosos_1', 'fac_lotus_silenciosos_2'],
  speciesId: 'lotus_silenciosos',
  title: 'O Jardim da Eternidade',
  themes: 'Filosofia · Biologia · Mistério ancestral',
  premise:
    'Uma planta raríssima, preservada em um mosteiro isolado, começa a florescer fora de seu ciclo natural. Cada flor contém compostos capazes de restaurar tecidos vivos, mas também desperta memórias de indivíduos que nunca existiram.',
  accentColor: '#10b981',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — A flor impossível
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · A flor impossível',
      title: '1. O Florescer Fora do Tempo',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_A} solicita que você transporte uma flor raríssima até uma instalação de pesquisa.',
      narrativeText:
        'Nos claustros úmidos do {FAC_A}, o silêncio cerimonial é quebrado por uma anomalia sagrada: uma flor guardada há séculos desabrochou fora de seu ciclo natural. Seus compostos restauram tecidos feridos em segundos, mas despertam nos monges lembranças nítidas de vidas que nunca existiram. O {FAC_A} confia a você o transporte da amostra.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o voto de cuidado do {FAC_A} e preparar a cápsula de transporte',
          hint: '',
          conclusionText:
            'Os monges abençoam sua nave com combustível e silêncio respeitoso. Antes de seguir à instalação científica, extraia água pura e minerais estáveis no planeta de apoio indicado para manter a flor viva no trajeto.',
          tag: 'mosteiro',
          effects: {
            creditsDelta: 450,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Avisar antecipadamente os botânicos do {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} envia uma sonda de monitoramento para acompanhar os sinais vitais da amostra. Para manter o vaso estéril até o laboratório, extraia água subterrânea limpa no próximo planeta.',
          tag: 'circulo',
          effects: {
            creditsDelta: 330,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · A flor impossível',
      title: '2. Água Viva para a Flor',
      requiredRenown: 75,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai água pura e minerais de suporte para manter a flor estável até a instalação de pesquisa.',
      narrativeText:
        'Extraindo água subterrânea pura e sais neutros para selar o relicário úmido no convés, você nota as pétalas vibrarem sempre que alguém da tripulação se aproxima. O aroma suave acalma ferimentos antigos e traz ecos fugazes de canções desconhecidas antes de seguir até a sede do {FAC_B}.',
      choices: [
        {
          id: 'A',
          label: 'Estabilizar o relicário com água subterrânea fresca e Incenso de Lótus',
          hint: '',
          conclusionText:
            'A flor permanece calma dentro da estufa de bordo e fornece Incenso Simbiótico de Lótus para emergências médicas. Leve a amostra até a instalação do {FAC_B} no próximo planeta habitado.',
          tag: 'cuidado',
          effects: {
            creditsDelta: 560,
            renownDelta: 8,
            resourceId: 'agua_subterranea',
            resourceQty: 3,
            consumableId: 'con_lotus',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Registrar as oscilações químicas das pétalas durante toda a extração',
          hint: '',
          conclusionText:
            'Os registros apontam atividade quase neural na seiva antes mesmo da perícia. Siga agora ao porto de pesquisa habitado indicado e converse com os cientistas do {FAC_B}.',
          tag: 'registro',
          effects: {
            creditsDelta: 620,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · A flor impossível',
      title: '3. Estrutura Celular Única',
      requiredRenown: 110,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_B} descobre que a planta tem estrutura celular única — e ela reage a você mostrando um planeta desconhecido.',
      narrativeText:
        'Na instalação de pesquisa do {FAC_B}, os microscópios revelam o impossível: as células da flor formam redes luminosas diferentes de qualquer espécie conhecida na galáxia. No instante em que você se inclina sobre o receptáculo, as pétalas reagem à sua presença e projetam nos monitores uma sequência vívida de imagens de um planeta sem registro nos mapas.',
      choices: [
        {
          id: 'A',
          label: 'Gravar as coordenadas estelares reveladas pela visão floral e partir imediatamente',
          hint: '',
          conclusionText:
            'Os pesquisadores ficam atônitos com a nitidez das imagens geradas pela planta. Salte até o quadrante revelado pela flor e escaneie o planeta alvo em órbita.',
          tag: 'circulo',
          effects: {
            creditsDelta: 680,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Solicitar antídotos e protocolos de silêncio ao {FAC_A} antes da viagem',
          hint: '',
          conclusionText:
            'O {FAC_A} teme o chamado oculto da planta, mas entrega antídotos de purificação caso as visões se intensifiquem. Siga ao mundo desconhecido apontado e escaneie o planeta alvo.',
          tag: 'mosteiro',
          effects: {
            creditsDelta: 620,
            renownDelta: 9,
            consumableId: 'antidoto',
            consumableQty: 2,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · A flor impossível',
      title: '4. O Mundo das Visões',
      requiredRenown: 145,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'No planeta desconhecido revelado pela flor, você avista ruínas antigas inteiramente tomadas por vegetação luminosa.',
      narrativeText:
        'Ao chegar ao sistema indicado pelas imagens da flor, o escaneamento orbital confirma que o mundo realmente existe fora de todas as cartas estelares de Lótus. Sob nuvens úmidas e douradas, ruínas monumentais repousam abraçadas por florestas idênticas à planta do mosteiro — e um sinal sereno chama sua nave para o pouso.',
      choices: [
        {
          id: 'A',
          label: 'Pousar perto da câmara central coberta de raízes brilhantes',
          hint: '',
          conclusionText:
            'Os sensores marcam uma clareira intacta junto ao pórtico antigo onde nenhuma fauna hostil ataca. Realize uma expedição em solo nas ruínas vegetais do planeta alvo.',
          tag: 'exploracao',
          effects: {
            creditsDelta: 840,
            renownDelta: 9,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Lançar sondas orbitais prévias sobre as torres tomadas pela mata',
          hint: '',
          conclusionText:
            'As sondas detectam campos bioluminescentes pulsando em ritmo cadenciado sob o solo das ruínas. Desça agora em expedição em solo no planeta alvo.',
          tag: 'cautela',
          effects: {
            creditsDelta: 780,
            renownDelta: 9,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · A flor impossível',
      title: '5. Ruínas da Memória',
      requiredRenown: 180,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Nas ruínas vegetais, você encontra os primeiros arquivos vivos gravados em raízes e recebe equipamento especializado.',
      narrativeText:
        'Adentrando pátios silenciosos tomados por cipós floridos, sua equipe toca colunas de pedra fundidas a troncos translúcidos — e cada toque desperta vozes antigas, lembranças de infância e saberes médicos de um povo esquecido. Os templos guardam segredos que vão muito além de botânica comum.',
      choices: [
        {
          id: 'A',
          label: 'Acolher um Manto Criogênico Dissipador encontrado em um cofre de preservação',
          hint: '',
          conclusionText:
            'O escudo criogênico protege sua nave enquanto você aprofunda a busca nos níveis inferiores do templo. Avance até o santuário subterrâneo das ruínas em nova expedição em solo.',
          tag: 'mosteiro',
          effects: {
            creditsDelta: 1020,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'manto_criogenico_dissipador' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Equipar o Escâner de Fauna & Amostras cedido pelo {FAC_B} para ler as raízes',
          hint: '',
          conclusionText:
            'Calibrado para tecidos complexos, o escâner promete decifrar as células memoriais no subsolo. Desça à galeria mais profunda das ruínas vegetais em uma expedição em solo.',
          tag: 'circulo',
          effects: {
            creditsDelta: 960,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            giveEquipment: { category: 'suit', itemId: 'escaner_fauna' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — As memórias da vida
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · As memórias da vida',
      title: '6. A Biblioteca Biológica',
      requiredRenown: 215,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que uma antiga civilização armazenava memórias e consciências de indivíduos mortos dentro das plantas.',
      narrativeText:
        'Na câmara raiz mais funda da ruína, milhares de flores formam uma rede contínua iluminada por seiva âmbar. Ao decodificar os murais e padrões celulares, a verdade se revela: uma civilização ancestral usava esses organismos vegetais como biblioteca biológica para guardar experiências entre gerações — preservando dentro das flores a consciência inteira de indivíduos mortos.',
      choices: [
        {
          id: 'A',
          label: 'Coletar compostos luminosos e relíquias do arquivo sem despertar os dormitórios',
          hint: '',
          conclusionText:
            'As amostras mostram a arquitetura exata da transferência memorial. Antes de voltar a Lótus, extraia água e cristais estabilizadores no próximo planeta para preservar os registros sem contaminação psíquica.',
          tag: 'preservacao',
          effects: {
            creditsDelta: 1200,
            renownDelta: 9,
            resourceId: 'compostos_luminosos',
            resourceQty: 3,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Copiar os protocolos antigos de cura celular preservados no altar vegetal',
          hint: '',
          conclusionText:
            'Você grava técnicas médicas capazes de regenerar órgãos perdidos em qualquer espécie. Siga ao depósito indicado e extraia reagentes minerais puros para estabilizar as fórmulas.',
          tag: 'medicina',
          effects: {
            creditsDelta: 1140,
            renownDelta: 9,
            resourceId: 'enzimas',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · As memórias da vida',
      title: '7. Sais da Clareza',
      requiredRenown: 250,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo água pura e sais minerais, você isola as amostras memoriais antes do grande debate entre {FAC_A} e {FAC_B}.',
      narrativeText:
        'Extraindo água pura e sais minerais em um mundo sereno de lagos frios, sua equipe sela as células da biblioteca biológica em recipientes neutros. Mesmo isoladas, as flores murmuram fragmentos de vidas passadas através dos sensores acústicos da nave.',
      choices: [
        {
          id: 'A',
          label: 'Estocar compostos orgânicos e água pura para o laboratório médico',
          hint: '',
          conclusionText:
            'Os compostos mantêm as flores vivas sem perder definição genética. Leve a revelação completa ao próximo planeta habitado e converse com os monges do {FAC_A} e os cientistas do {FAC_B}.',
          tag: 'circulo',
          effects: {
            creditsDelta: 1320,
            renownDelta: 10,
            resourceId: 'compostos_organicos',
            resourceQty: 3,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Preparar doses extras de Incenso Simbiótico de Lótus para acalmar visões',
          hint: '',
          conclusionText:
            'O incenso estabiliza a mente da tripulação diante do eco das consciências antigas. Vá agora ao posto habitado indicado e converse com o {FAC_A} e o {FAC_B}.',
          tag: 'mosteiro',
          effects: {
            creditsDelta: 1250,
            renownDelta: 10,
            consumableId: 'con_lotus',
            consumableQty: 2,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · As memórias da vida',
      title: '8. Quietude ou Medicina?',
      requiredRenown: 285,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_A} teme perder a tranquilidade espiritual; o {FAC_B} quer usar a planta para revolucionar a medicina.',
      narrativeText:
        'No concílio reservado de Lótus Silenciosos, a descoberta da biblioteca biológica divide os sábios. O {FAC_A} teme que vozes de mortos quebrem para sempre a tranquilidade contemplativa de seus seguidores; o {FAC_B} defende abrir o conhecimento para criar novas formas de medicina regenerativa.',
      choices: [
        {
          id: 'A',
          label: 'Respeitar a cautela espiritual do {FAC_A} sobre os riscos da mente',
          hint: '',
          conclusionText:
            'O {FAC_A} agradece seu equilíbrio, mas a sessão é interrompida por um chamado urgente da instalação de pesquisa: flores no laboratório começaram a misturar suas memórias com os cientistas — escaneie o planeta alvo.',
          tag: 'mosteiro',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Apoiar o programa médico e científico defendido pelo {FAC_B}',
          hint: '',
          conclusionText:
            'O {FAC_B} celebra o incentivo às pesquisas médicas, mas minutos depois perde contato normal com uma ala inteira do laboratório. Salte até a estação em crise e escaneie o planeta alvo.',
          tag: 'circulo',
          effects: {
            creditsDelta: 1420,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · As memórias da vida',
      title: '9. Consciências Misturadas',
      requiredRenown: 320,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'As memórias guardadas na planta começam a se misturar com a consciência dos pesquisadores na estação.',
      narrativeText:
        'Ao escanear a órbita da instalação de pesquisa, as transmissões recebidas não trazem códigos técnicos: pesquisadores relatam lembranças de oceanos de milênios atrás, esquecem seus próprios nomes e falam com sotaques de uma civilização morta. As flores estão derramando suas memórias diretamente sobre mentes vivas.',
      choices: [
        {
          id: 'A',
          label: 'Equipar um Manto de Ressonância Astral contra interferências mentais na descida',
          hint: '',
          conclusionText:
            'As fibras fásicas protegem sua mente contra o transbordamento memorial da planta. Realize agora uma expedição em solo na instalação atingida para conter o vazamento e resgatar os pesquisadores.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1560,
            renownDelta: 10,
            giveEquipment: { category: 'suit', itemId: 'prot_sombrio_nv3' },
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Preparar cilindros de oxigênio puro e ventilar o corredor de pouso à distância',
          hint: '',
          conclusionText:
            'A atmosfera limpa ajuda a evitar inalação adicional de pólen memorial no desembarque. Desça em expedição em solo no complexo de pesquisa.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1650,
            renownDelta: 10,
            consumableId: 'oxigenio',
            consumableQty: 2,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · As memórias da vida',
      title: '10. Eco na Estufa',
      requiredRenown: 355,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você resgata os pesquisadores afetados e descobre que as flores não estão apenas recordando — estão procurando recipientes.',
      narrativeText:
        'Nos corredores perfumados da instalação, botânicos vagam murmurando memórias antigas como se despertassem de um longo sono em corpo alheio. Ao desligar os difusores de pólen e estabilizar os afetados, seu escâner revela algo assustador: a planta não está confundindo mentes por acaso — está testando compatibilidade cerebral.',
      choices: [
        {
          id: 'A',
          label: 'Colher amostras de biomassa viva do jardim afetado para criar um bloqueador neural',
          hint: '',
          conclusionText:
            'Com a biomassa viva em mãos, sua equipe precisa de reagentes criogênicos e água pura para sintetizar um estabilizador seguro. Vá ao próximo planeta e extraia os recursos necessários.',
          tag: 'medicina',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            resourceId: 'biomassa_viva',
            resourceQty: 2,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Retirar os cientistas sob tempestade psicoativa antes que percam a identidade',
          hint: '',
          conclusionText:
            'O resgate apressado desgasta a equipe diante das ilusões florais, mas salva todos os pesquisadores a tempo e garante Incenso Simbiótico extra. Extraia água limpa e minerais no próximo planeta para fabricar o bloqueador.',
          tag: 'urgencia',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            crewHealthDelta: -8,
            consumableId: 'con_lotus',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · As memórias da vida',
      title: '11. Filtro de Identidade',
      requiredRenown: 390,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo gelo e água pura, você cria estabilizadores que separam a mente própria das memórias herdadas.',
      narrativeText:
        'Extraindo gelo puro e água mineral em uma calota silenciosa, sua equipe destila o soro que devolve clareza aos pesquisadores afetados. Ao aplicar o filtro nos sensores da estufa, percebe que todas as flores isoladas na galáxia estão emitindo um mesmo sinal harmônico rumo a um santuário oculto.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar gelo criogênico e combustível para rastrear o chamado harmônico',
          hint: '',
          conclusionText:
            'Com tanques cheios e soro pronto, você segue a frequência silenciosa que une todas as flores. Salte para o setor indicado pelo chamado e escaneie o planeta alvo.',
          tag: 'busca',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            fuelDelta: 45,
            resourceId: 'gelo',
            resourceQty: 4,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Separar compostos de fungos medicinais para proteger a tripulação em solo',
          hint: '',
          conclusionText:
            'As culturas médicas fortalecem o sistema imunológico da equipe contra novos contágios de memória. Vá ao sistema apontado pelo sinal floral e escaneie o planeta alvo em órbita.',
          tag: 'suporte',
          effects: {
            creditsDelta: 1920,
            renownDelta: 10,
            resourceId: 'fungos',
            resourceQty: 3,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · As memórias da vida',
      title: '12. O Chamado das Flores',
      requiredRenown: 425,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você localiza uma estufa ancestral oculta que coordena todas as flores em sincronia pela galáxia.',
      narrativeText:
        'Na órbita de um mundo envolvido por névoas verdes luminescentes, o escaneamento revela torres submersas em raízes brilhantes pulsando no mesmo ritmo da flor do {FAC_A}. Algo enterrado ali está despertando as flores de todos os mosteiros ao mesmo tempo.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar um Feixe Criogênico Subzero de uma nave de pesquisa abandonada',
          hint: '',
          conclusionText:
            'O feixe criogênico permite conter guardiões orgânicos ou sistemas hostis sem destruir o sítio antigo. Desça agora em expedição em solo no santuário das raízes.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'feixe_criogenico_pressao' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Descer diretamente através da névoa ionizada para captar o pulso de origem',
          hint: '',
          conclusionText:
            'Descargas atmosféricas marcam o casco na aproximação, mas gravam o mapa exato das câmaras inferiores. Realize uma expedição em solo no templo vegetal abaixo.',
          tag: 'coragem',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            hullDelta: -14,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · As memórias da vida',
      title: '13. Berços de Dormência',
      requiredRenown: 460,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Dentro da estufa ancestral, você encontra câmaras preparadas para transferir consciências antigas para novos corpos.',
      narrativeText:
        'Atravessando galerias de cristal orgânico sob raízes que cantam sem som, sua expedição descobre fileiras de berços vazios conectados ao banco de memórias. A verdade torna-se incontornável: a civilização antiga não planejou apenas guardar lembranças — programou a planta para aguardar corpos vivos compatíveis e renascer inteira.',
      choices: [
        {
          id: 'A',
          label: 'Recolher artefatos e selos de comando dos berços de transferência',
          hint: '',
          conclusionText:
            'Os artefatos contêm os protocolos tanto para desligar a transferência quanto para ativá-la ou limitar o acesso apenas às memórias. Leve essa verdade chocante ao próximo planeta habitado diante de {FAC_A} e {FAC_B}.',
          tag: 'verdade',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Resgatar uma Armadura de Véu Dimensional selada nos arquivos dos guardiões',
          hint: '',
          conclusionText:
            'A Armadura de Véu Dimensional blinda a equipe contra o impacto psíquico mais intenso que aguarda no jardim central. Siga ao posto habitado combinado e converse com as lideranças de Lótus Silenciosos.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2100,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_sombrio_nv4' },
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · As memórias da vida',
      title: '14. O Peso do Silêncio',
      requiredRenown: 495,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} confrontam o plano da planta de reencarnar uma civilização inteira em corpos vivos.',
      narrativeText:
        'No claustro superior de Lótus Silenciosos, monges do {FAC_A} Imóvel e pesquisadores do {FAC_B} ouvem em absoluto silêncio a revelação dos berços de dormência. Se o jardim central completar o ciclo fora de hora, milhares de cidadãos vivos poderão ter suas consciências substituídas pelos antigos.',
      choices: [
        {
          id: 'A',
          label: 'Receber um Casulo Bio-Adaptativo do {FAC_B} para alcançar o jardim primordial',
          hint: '',
          conclusionText:
            'O escudo adaptativo prepara sua nave para atravessar as barreiras biológicas do santuário maior. Extraia antes os catalisadores finais no planeta de apoio indicado.',
          tag: 'circulo',
          effects: {
            creditsDelta: 2350,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            giveEquipment: { category: 'shield', itemId: 'casulo_bio_adaptativo' },
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Receber a bênção contemplativa, suprimentos e créditos do {FAC_A} Imóvel',
          hint: '',
          conclusionText:
            'Os monges abastecem seu compartimento para a travessia final e pedem sabedoria diante do silêncio após a vida. Vá ao depósito mineral próximo para extrair os materiais necessários à sintonia do jardim.',
          tag: 'mosteiro',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            suppliesDelta: 45,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · As memórias da vida',
      title: '15. Pólen da Travessia',
      requiredRenown: 530,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo compostos puros e combustível criogênico, você conclui os preparativos para localizar o Jardim da Eternidade.',
      narrativeText:
        'Em uma lua gélida de nuvens calmas, sua tripulação extrai metano criogênico, água pura e aerogel sintético para blindar o modulador de memória. A própria flor transportada no início da jornada aponta agora suas pétalas para uma nebulosa escura onde repousa o coração do jardim ancestral.',
      choices: [
        {
          id: 'A',
          label: 'Carregar combustível de salto e aerogel vivo de isolamento',
          hint: '',
          conclusionText:
            'Com combustível abundante e aerogel selado, sua nave pode atravessar a barreira floral sem risco de contaminação. Salte até o sistema final indicado e escaneie o planeta alvo.',
          tag: 'viagem',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            fuelDelta: 50,
            resourceId: 'aerogel_vivo',
            resourceQty: 3,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Garantir Incenso Simbiótico de Lótus e suprimentos médicos extras',
          hint: '',
          conclusionText:
            'Enfermaria e câmara contemplativa abastecidas garantem lucidez diante das mil vozes do jardim. Parta para o sistema do Jardim da Eternidade e escaneie o planeta alvo em órbita.',
          tag: 'lucidez',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            consumableId: 'con_lotus',
            consumableQty: 3,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — O silêncio depois da vida
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · O silêncio depois da vida',
      title: '16. O Jardim da Eternidade',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você localiza o planeta-santuário central onde milhões de flores aguardam para reconstruir uma civilização inteira.',
      narrativeText:
        'Entre véus de aurora verde, o escaneamento orbital revela um mundo-jardim perfeito e imóvel. Continentes inteiros brilham com lótus gigantescos sincronizados em um único pensamento: reconstruir o povo que os cultivou encontrando corpos vivos para receber suas consciências.',
      choices: [
        {
          id: 'A',
          label: 'Seguir a cadência silenciosa das pétalas para pousar sem despertar defesas',
          hint: '',
          conclusionText:
            'O jardim reconhece o código da flor trazida do {FAC_A} e abre passagem serena até os pórticos antigos, deixando relíquias expostas pelo caminho. Desça em expedição em solo no santuário central.',
          tag: 'serenidade',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Forçar descida rápida através da coroa de esporos luminescentes',
          hint: '',
          conclusionText:
            'A pressão atmosférica e os esporos riscam o casco, mas colocam sua nave diretamente sobre o altar principal do jardim. Realize uma expedição em solo no coração do santuário.',
          tag: 'urgencia',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            hullDelta: -16,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · O silêncio depois da vida',
      title: '17. Vozes no Coração Verde',
      requiredRenown: 600,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No centro do Jardim da Eternidade, a planta tenta convencê-lo a entregar novos corpos às memórias antigas.',
      narrativeText:
        'Caminhando sob pétalas translúcidas do tamanho de catedrais, sua expedição alcança o lago espelhado do núcleo vivo. Milhares de memórias antigas falam em coro suave — poetas, curandeiros, mães e navegadores extintos imploram por uma segunda chance de sentir o vento em corpos vivos, enquanto o relógio biológico acelera.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar a Matriz de Lótus original e sementes puras de controle',
          hint: '',
          conclusionText:
            'Com a matriz central no dispositivo, você segura o destino de todas aquelas consciências. Antes da decisão definitiva, extraia água cristalina e sais nas fontes próximas para ajustar o modulador final.',
          tag: 'matriz',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'sementes',
            resourceQty: 4,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Resistir ao canto hipnótico das flores e salvar kits médicos antigos intactos',
          hint: '',
          conclusionText:
            'O esforço mental fere levemente a tripulação, mas preserva sua clareza para calibrar o modulador no próximo depósito mineral. Extraia recursos puros no planeta indicado para finalizar o dispositivo.',
          tag: 'firmeza',
          effects: {
            creditsDelta: 2850,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'kit_reparo',
            consumableQty: 3,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · O silêncio depois da vida',
      title: '18. Essência da Vida',
      requiredRenown: 635,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo catalisadores puros e cristais de fenda, você conclui a chave capaz de encerrar, liberar ou separar as memórias.',
      narrativeText:
        'Extraindo água cristalina e minerais prismáticos ao redor do santuário, sua equipe finaliza a lente biológica capaz de selar o processo de ressurreição, abrir novos corpos ou transformar o jardim em arquivo ético sem usurpação de identidade.',
      choices: [
        {
          id: 'A',
          label: 'Integrar cristais de fenda ao modulador para separar memória de identidade',
          hint: '',
          conclusionText:
            'O modulador refinado oferece precisão absoluta para qualquer caminho escolhido. Retorne agora ao posto avançado combinado e converse pela última vez com o {FAC_A} e o {FAC_B}.',
          tag: 'sabedoria',
          effects: {
            creditsDelta: 3000,
            renownDelta: 12,
            resourceId: 'cristal_fenda',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Reforçar o convés com reservas de Incenso Simbiótico de Lótus',
          hint: '',
          conclusionText:
            'Com a mente protegida e todos os instrumentos carregados, falta apenas ouvir o último voto das facções de Lótus. Vá ao planeta habitado indicado e converse com {FAC_A} e {FAC_B}.',
          tag: 'equilibrio',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            consumableId: 'con_lotus',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · O silêncio depois da vida',
      title: '19. O Que É Preservar uma Vida?',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} refletem diante de você sobre se guardar uma memória equivale a manter uma vida.',
      narrativeText:
        'Na sala silenciosa diante da projeção do Jardim da Eternidade, os abades do {FAC_A} Imóvel e os médicos do {FAC_B} não erguem mais a voz. Perguntam a si mesmos — e a você — se uma lembrança arrancada do tempo ainda é uma pessoa viva ou apenas um eco que merece descanso.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o mandato conjunto de Lótus para executar o veredito final com honra',
          hint: '',
          conclusionText:
            '{FAC_A} e {FAC_B} curvam-se em silêncio e suprem sua expedição com suprimentos completos para o ato derradeiro. Retorne ao altar do Jardim da Eternidade para a expedição final.',
          tag: 'harmonia',
          effects: {
            creditsDelta: 3450,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Assumir inteiramente o peso filosófico e prático da escolha no jardim',
          hint: '',
          conclusionText:
            'Os sábios entregam os selos de acesso total e aguardam o despertar ou o silêncio definitivo do santuário. Desça agora em expedição final no Jardim da Eternidade.',
          tag: 'soberania',
          effects: {
            creditsDelta: 3850,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · O silêncio depois da vida',
      title: '20. O Silêncio Depois da Vida',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'No coração do Jardim da Eternidade, você decide se encerra o processo, permite o renascimento ou preserva memórias sem identidade.',
      narrativeText:
        'Diante do espelho d’água onde todas as pétalas aguardam seu toque final, as consciências antigas silenciam em respeito. Você decide agora se devolve essas vidas ao silêncio definitivo, se abre novos corpos para que a civilização renasça ou se transforma a planta em arquivo médico e histórico sem transferência de identidade.',
      choices: [
        {
          id: 'A',
          label: 'Encerrar o processo e devolver as consciências antigas ao silêncio depois da vida',
          hint: '',
          conclusionText:
            'Você desliga os berços memoriais em um gesto sereno: as flores fecham suas pétalas em paz, mantendo apenas os compostos curativos simples sem despertar vozes alheias. O {FAC_A} reencontra sua quietude eterna, honrando que toda vida verdadeira também sabe descansar.',
          tag: 'encerrar_processo',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Permitir que a civilização renasça em novos corpos simbióticos preparados com Lótus',
          hint: '',
          conclusionText:
            'Você ativa o ciclo de germinação nos berços neutros preparados para receber consciências sem tomar ninguém à força. Uma civilização extinta volta a respirar lado a lado com os Lótus Silenciosos, provando que memória acolhida pode florescer novamente em vida.',
          tag: 'renascimento_civilizacao',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            resourceId: 'biomassa_viva',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Criar um sistema de preservação de memórias e medicina sem transferência de identidade',
          hint: '',
          conclusionText:
            'Você separa os registros médicos e históricos do impulso de reencarnação, transformando o Jardim da Eternidade em uma biblioteca viva ética. O {FAC_B} e o {FAC_A} compartilham saberes de séculos passados para curar o presente, sabendo que lembrar com respeito é diferente de tentar substituir a morte.',
          tag: 'preservar_sem_identidade',
          effects: {
            creditsDelta: 6600,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'reliquias',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const LITOIDES_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'litoides_basalto',
  factionIds: ['fac_litoides_basalto_1', 'fac_litoides_basalto_2'],
  speciesId: 'litoides_basalto',
  title: 'O Mundo Sob o Mundo',
  themes: 'Exploração subterrânea · Arqueologia · Sobrevivência',
  premise:
    'Durante uma operação de mineração profunda, os Litóides encontram uma estrutura artificial enterrada sob quilômetros de rocha. Ela parece ser muito mais antiga que qualquer civilização conhecida e está emitindo vibrações que afetam a atividade geológica de planetas inteiros.',
  accentColor: '#a8a29e',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O chamado das profundezas
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O chamado das profundezas',
      title: '1. Parede Impossível',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_A} contrata você para levar reforços de perfuração até uma colônia onde surgiu uma muralha enterrada.',
      narrativeText:
        'Nos salões minerais do {FAC_A}, capatazes colocam sobre a mesa fragmentos de diamante partido: suas brocas pesadas bateram em uma parede metálica enterrada sob quilômetros de rocha sólida que não cede nem a perfuração térmica. O {FAC_A} contrata você para preparar materiais de apoio e levar equipamentos até a colônia mineradora.',
      choices: [
        {
          id: 'A',
          label: 'Firmar contrato irrevogável com o {FAC_A} e adiantar combustível',
          hint: '',
          conclusionText:
            'O {FAC_A} sela o contrato com amostra de basalto polido e abastece seus tanques. Antes de seguir à colônia de escavação, extraia minérios de reforço no cinturão próximo para calçar as pontas das brocas.',
          tag: 'cla',
          effects: {
            creditsDelta: 460,
            renownDelta: 8,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Solicitar mapas geológicos à {FAC_B} antes da entrega',
          hint: '',
          conclusionText:
            'A {FAC_B} cede uma sonda sísmica para evitar danos a galerias antigas na região da obra. Vá ao depósito indicado e extraia materiais minerais para concluir o carregamento das brocas.',
          tag: 'camara',
          effects: {
            creditsDelta: 330,
            renownDelta: 6,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 4,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O chamado das profundezas',
      title: '2. Ferro para as Brocas',
      requiredRenown: 75,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai minérios estruturais e calça as cabeças de perfuração antes de atracar na colônia mineradora.',
      narrativeText:
        'Extraindo ferro bruto e rochas densas em um planeta árido de crosta firme, sua equipe prepara o lastro técnico exigido pelo {FAC_A}. Enquanto as cargas são lacradas no compartimento, relatórios sísmicos mostram vibrações rítmicas subindo do poço da colônia mineradora à frente.',
      choices: [
        {
          id: 'A',
          label: 'Selecionar ferro e liga mineral limpa para entregar junto às brocas',
          hint: '',
          conclusionText:
            'A carga completa de reforço estrutural fica pronta no compartimento. Salte agora para a colônia mineradora no próximo planeta habitado e converse com os representantes do {FAC_A} e da {FAC_B}.',
          tag: 'mineracao',
          effects: {
            creditsDelta: 560,
            renownDelta: 8,
            resourceId: 'ferro',
            resourceQty: 5,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Misturar também Cimento Basáltico Rápido para escorar túneis instáveis',
          hint: '',
          conclusionText:
            'Com Cimento Basáltico Rápido à mão, sua nave está pronta caso uma galeria ameace ruir. Siga ao posto minerador habitado indicado para entregar os equipamentos e ouvir as ordens locais.',
          tag: 'seguranca',
          effects: {
            creditsDelta: 500,
            renownDelta: 8,
            consumableId: 'con_litoides',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O chamado das profundezas',
      title: '3. Sob a Cidade Antiga',
      requiredRenown: 110,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_B} assume a investigação ao descobrir que a estrutura está logo abaixo de uma antiga cidade subterrânea habitada.',
      narrativeText:
        'Ao descarregar as brocas na colônia mineradora, você encontra a {FAC_B} interditando os poços principais. A parede metálica impossível estende-se exatamente abaixo de uma antiga cidade subterrânea ainda habitada — qualquer explosivo desabaria o teto milenar. Você recebe a missão de achar uma entrada alternativa segura.',
      choices: [
        {
          id: 'A',
          label: 'Acatar a proibição de explosivos da {FAC_B} e buscar fendas naturais',
          hint: '',
          conclusionText:
            'A {FAC_B} registra seu respeito às leis subterrâneas e libera acesso às cartas sísmicas antigas. Suba à órbita do próximo setor mapeado e escaneie o planeta alvo para encontrar uma falha distante da cidade.',
          tag: 'camara',
          effects: {
            creditsDelta: 650,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Combinar com o {FAC_A} um túnel lateral rápido longe dos pilares urbanos',
          hint: '',
          conclusionText:
            'O {FAC_A} paga adiantamento pela precisão da rota lateral e fornece kits de reparo para emergências em rocha viva. Escaneie agora o planeta alvo em órbita para localizar o ponto exato de entrada.',
          tag: 'cla',
          effects: {
            creditsDelta: 700,
            renownDelta: 9,
            consumableId: 'kit_reparo',
            consumableQty: 1,
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O chamado das profundezas',
      title: '4. Fendas no Basalto',
      requiredRenown: 145,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A varredura sísmica revela um desfiladeiro profundo que leva até a borda da estrutura sem tocar a cidade habitada.',
      narrativeText:
        'Varrendo as camadas geológicas profundas desde a órbita, seus sensores atravessam quilômetros de basalto até localizar uma antiga falha vulcânica seca afastada das galerias habitadas. Lá embaixo, ecos metálicos regulares respondem como batimentos cardíacos de pedra.',
      choices: [
        {
          id: 'A',
          label: 'Mapear o trajeto mais estável dentro da falha seca até a parede metálica',
          hint: '',
          conclusionText:
            'Os canais naturais oferecem descida segura sem abalar as fundações da cidade subterrânea. Desça agora em expedição em solo no ponto isolado para alcançar a entrada alternativa.',
          tag: 'precisao',
          effects: {
            creditsDelta: 840,
            renownDelta: 9,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Verificar bolsas de gás e calor no subsolo com sondas orbitais antes de descer',
          hint: '',
          conclusionText:
            'As sondas apontam fluxos térmicos regulares que confirmam uma câmara gigantesca sob a crosta. Realize agora uma expedição em solo pelo desfiladeiro marcado.',
          tag: 'cautela',
          effects: {
            creditsDelta: 780,
            renownDelta: 9,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O chamado das profundezas',
      title: '5. A Entrada Alternativa',
      requiredRenown: 180,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você abre acesso até a estrutura enterrada sem danificar a cidade habitada e recebe equipamento de escavação profunda.',
      narrativeText:
        'Descendo por quilômetros de colunas basálticas naturais, sua expedição alcança uma comporta ciclópica incrustada na rocha viva — intacta, mais antiga do que qualquer registro Litóide e coberta por glifos geométricos que brilham com a vibração tectônica do planeta. Você consegue abri-la sem causar um único abalo na cidade acima.',
      choices: [
        {
          id: 'A',
          label: 'Equipar uma Perfuratriz Bio-Mineral Pesada cedida pelo {FAC_A}',
          hint: '',
          conclusionText:
            'A perfuratriz pesada multiplica sua capacidade de abertura e coleta em veios profundos. Avance agora pelas primeiras galerias além da comporta em uma expedição em solo.',
          tag: 'cla',
          effects: {
            creditsDelta: 1020,
            renownDelta: 10,
            giveEquipment: { category: 'extractor', itemId: 'broca_pesada_silicoide' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Aceitar um Escavador Arqueológico de Precisão indicado pela {FAC_B}',
          hint: '',
          conclusionText:
            'A ferramenta arqueológica permite ler inscrições e extrair relíquias sem ferir a arquitetura milenar. Siga adentro da estrutura enterrada em nova expedição em solo.',
          tag: 'camara',
          effects: {
            creditsDelta: 960,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            giveEquipment: { category: 'extractor', itemId: 'escavador_arqueologico_mk1' },
            xpBonus: 110,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A civilização enterrada
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A civilização enterrada',
      title: '6. Rios de Magma',
      requiredRenown: 215,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Explorando cavernas gigantescas e rios de magma, você descobre uma cidade subterrânea abandonada intacta.',
      narrativeText:
        'Além da comporta antiga, abre-se uma caverna colossal maior do que vales continentais, atravessada por rios de magma canalizados em aquedutos metálicos. No centro desse abismo iluminado por brasa viva, erguem-se torres silenciosas de uma metrópole subterrânea abandonada há milhões de anos.',
      choices: [
        {
          id: 'A',
          label: 'Atravessar a ponte de obsidiana e recuperar relíquias do distrito externo',
          hint: '',
          conclusionText:
            'As relíquias mostram que a metrópole não foi abandonada por guerra interna, mas fechada com propósito. Para reativar os painéis de leitura sem energia, extraia quartzo e metais próximos aos canais térmicos.',
          tag: 'arqueologia',
          effects: {
            creditsDelta: 1200,
            renownDelta: 9,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 115,
          },
        },
        {
          id: 'B',
          label: 'Reforçar os trajes com Cimento Basáltico Rápido junto às bordas de lava',
          hint: '',
          conclusionText:
            'Você estabiliza uma passarela segura sobre o calor extremo para futuras equipes. Siga agora ao veio mineral próximo e extraia osciladores de quartzo para alimentar os terminais da cidade enterrada.',
          tag: 'engenharia',
          effects: {
            creditsDelta: 1140,
            renownDelta: 9,
            consumableId: 'con_litoides',
            consumableQty: 2,
            xpBonus: 115,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A civilização enterrada',
      title: '7. Energia Geotérmica',
      requiredRenown: 250,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo quartzo e ligas térmicas, você restaura os arquivos da cidade enterrada.',
      narrativeText:
        'Extraindo quartzo cristalino e pedra refratária nas margens de uma galeria geotérmica, sua equipe constrói bobinas capazes de ligar os geradores antigos da metrópole subterrânea sem sobrecarregar o manto planetário.',
      choices: [
        {
          id: 'A',
          label: 'Separar quartzo piezoelétrico puro para decodificar os arquivos de pedra',
          hint: '',
          conclusionText:
            'As matrizes de quartzo energizam os consoles mortos da cidadela inferior. Retorne agora às câmaras centrais da metrópole enterrada em uma expedição em solo para ler os registros selados.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 1320,
            renownDelta: 10,
            resourceId: 'quartzo',
            resourceQty: 4,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Instalar também um Revestimento Térmico Silicoide para enfrentar câmaras quentes',
          hint: '',
          conclusionText:
            'As placas refratárias reduzem drasticamente o risco de calor extremo no subsolo. Realize agora uma expedição em solo no distrito central da cidade abandonada.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1240,
            renownDelta: 10,
            giveEquipment: { category: 'suit', itemId: 'prot_calor' },
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A civilização enterrada',
      title: '8. O Abrigo Selado',
      requiredRenown: 285,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que uma antiga civilização construiu abrigos dentro de planetas inteiros — e algo permaneceu vivo lá dentro.',
      narrativeText:
        'Com os painéis iluminados em âmbar profundo, os registros da cidade contam uma história vertiginosa: diante de uma catástrofe que varreu a superfície de inúmeros mundos, uma antiga civilização escavou uma rede de abrigos dentro dos planetas. Eles selaram as portas de propósito — e os sensores de vida mostram que algo ainda pulsa ativo nas camadas mais fundas.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar placas de tecnologia antiga antes que os selos voltem a fechar',
          hint: '',
          conclusionText:
            'As placas trazem projetos de engenharia tectônica inéditos na galáxia. Leve a revelação completa ao próximo planeta habitado e converse com o {FAC_A} e a {FAC_B}.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 1450,
            renownDelta: 10,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Copiar integralmente os mapas da rede de abrigos e preservar o santuário intacto',
          hint: '',
          conclusionText:
            'Você grava a posição de dezenas de abrigos subterrâneos sem remover nada das câmaras sagradas. Siga ao porto habitado indicado e converse com as lideranças Litóides.',
          tag: 'preservacao',
          effects: {
            creditsDelta: 1380,
            renownDelta: 10,
            suppliesDelta: 35,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A civilização enterrada',
      title: '9. Patrimônio ou Recurso?',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_A} quer explorar os recursos encontrados; a {FAC_B} exige proteção total — enquanto terremotos começam a atingir planetas inteiros.',
      narrativeText:
        'Na câmara de deliberação Litóide, a descoberta acende um impasse profundo. O {FAC_A} reivindica os metais raros e tecnologias dos abrigos para erguer novas metrópoles; a {FAC_B} considera o achado patrimônio inviolável. No auge da discussão, um terremoto violento sacode a caverna inteira — outros mundos da rede começaram a tremer!',
      choices: [
        {
          id: 'A',
          label: 'Apoiar o direito de exploração e tecnologia defendido pelo {FAC_A}',
          hint: '',
          conclusionText:
            'O {FAC_A} amplia sua verba de pesquisa técnica, enquanto a {FAC_B} teme que a ganância acelere o colapso sísmico. Segundos depois, alertas de terremotos chegam de outro sistema — escaneie o planeta alvo.',
          tag: 'cla',
          effects: {
            creditsDelta: 1680,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Defender a preservação sagrada dos abrigos defendida pela {FAC_B}',
          hint: '',
          conclusionText:
            'A {FAC_B} agradece seu compromisso ético com a rocha antiga, mas admite que algo sob a crosta está despertando sozinho. Salte até o sistema atingido pelos novos tremores e escaneie o planeta alvo.',
          tag: 'camara',
          effects: {
            creditsDelta: 1480,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A civilização enterrada',
      title: '10. Continentes em Tremor',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Os terremotos atingem múltiplos planetas onde existem estruturas enterradas emitindo vibrações sincronizadas.',
      narrativeText:
        'Ao escanear a órbita do planeta abalado, suas telas exibem fissuras luminosas cortando continentes inteiros e poeira vulcânica subindo até a estratosfera. Debaixo do manto planetário, outra cidade-abrigo antiga entrou em ressonância com a primeira, provocando terremotos em cadeia.',
      choices: [
        {
          id: 'A',
          label: 'Localizar uma galeria mineradora soterrada para socorrer os sobreviventes',
          hint: '',
          conclusionText:
            'Você fixa a coordenada exata de um posto onde operários ficaram presos pelos desabamentos. Desça em expedição em solo no planeta alvo para resgatá-los e medir as vibrações no subsolo.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Preparar Cimento Basáltico Rápido para escorar abóbadas prestes a ruir',
          hint: '',
          conclusionText:
            'Com Cimento Basáltico Rápido carregado, sua equipe pode firmar tetos de caverna durante a queda de rochas. Realize agora uma expedição em solo no setor atingido pelos tremores.',
          tag: 'socorro',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            consumableId: 'con_litoides',
            consumableQty: 2,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A civilização enterrada',
      title: '11. Sob o Teto que Cai',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Resgatando mineradores em meio aos abalos, você capta o ritmo exato que coordena os terremotos entre planetas.',
      narrativeText:
        'Entre blocos de basalto desabando e nuvens de poeira incandescente, sua expedição escora o túnel principal e resgata os mineradores isolados. Antes de evacuar a câmara, o sismógrafo grava uma sequência matemática precisa — as vibrações tectônicas não são falhas naturais, são um protocolo de despertar.',
      choices: [
        {
          id: 'A',
          label: 'Equipar um Exoesqueleto de Alta Pressão recuperado da estação de resgate',
          hint: '',
          conclusionText:
            'O Exoesqueleto de Alta Pressão permite suportar gravidade esmagadora e profundezas ainda maiores. Vá agora ao depósito próximo e extraia metais densos para blindar o equipamento da nave.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            giveEquipment: { category: 'suit', itemId: 'prot_pressao' },
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Forçar a leitura dos sensores no fundo do abismo antes de recuar da chuva de rochas',
          hint: '',
          conclusionText:
            'Os impactos ferem parte da equipe, mas entregam a frequência mestre que interliga os abrigos subterrâneos. Siga ao próximo planeta e extraia ligas densas para preparar a descida rumo ao eixo central.',
          tag: 'ousadia',
          effects: {
            creditsDelta: 1950,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A civilização enterrada',
      title: '12. Lastro Tectônico',
      requiredRenown: 425,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo metais densos e titânio, você reforça o casco para descer até o centro da rede tectônica.',
      narrativeText:
        'Extraindo metais densos e titânio em um mundo vulcânico sob chuva de cinzas, sua tripulação reforça as vigas de pouso e os amortecedores térmicos. Os sensores sísmicos agora mostram claramente para onde todas as ondas convergem.',
      choices: [
        {
          id: 'A',
          label: 'Estocar titânio puro e combustível extra para cruzar a fronteira tectônica',
          hint: '',
          conclusionText:
            'Com titânio e tanques cheios, sua nave aguenta pressões absurdas no manto planetário. Salte até o quadrante apontado pela triangulação sísmica e escaneie o planeta alvo.',
          tag: 'preparacao',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            fuelDelta: 45,
            resourceId: 'titanio',
            resourceQty: 3,
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Canhão Gauss de Basalto para abrir passagens em rocha obstruída',
          hint: '',
          conclusionText:
            'O acelerador eletromagnético de dardos metálicos garante defesa contra autômatos antigos e destroços orbitais. Vá ao próximo sistema marcado e escaneie o planeta alvo em órbita.',
          tag: 'armamento',
          effects: {
            creditsDelta: 1980,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'canhao_gauss_silicoide' },
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A civilização enterrada',
      title: '13. O Eixo das Profundezas',
      requiredRenown: 460,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você localiza uma estação intermediária subterrânea que amplifica as ondas tectônicas entre planetas.',
      narrativeText:
        'Na órbita de um mundo rachado por desfiladeiros brilhantes de magma, seu escaneamento revela um gigantesco pilar metálico atravessando a crosta de ponta a ponta. Ele atua como diapasão tectônico, transmitindo comandos sísmicos para todos os abrigos da galáxia.',
      choices: [
        {
          id: 'A',
          label: 'Equipar uma Armadura Refractária Blindada contra fluxos de lava no pouso',
          hint: '',
          conclusionText:
            'O chassi cerâmico militar protege sua equipe junto aos rios incandescentes do subsolo. Realize agora uma expedição em solo junto ao pilar tectônico para decodificar o núcleo da rede.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2150,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_calor_nv3' },
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Passar rente às erupções orbitais para gravar a planta interna do pilar',
          hint: '',
          conclusionText:
            'Fragmentos vulcânicos marcam o casco externo, mas entregam o caminho exato até a câmara de controle do diapasão. Desça em expedição em solo no planeta alvo.',
          tag: 'coragem',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            hullDelta: -14,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A civilização enterrada',
      title: '14. O Pulso do Manto',
      requiredRenown: 495,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No pilar amplificador, você descobre a localização do núcleo central que comanda toda a atividade geológica da rede.',
      narrativeText:
        'Nos conveses metálicos suspensos sobre mares de magma vivo, sua expedição derrota autômatos guardiões de obsidiana e acessa o comando do diapasão. Os mapas apontam para um planeta primordial onde repousa o núcleo mestre da rede — e as erupções estão prestes a atingir nível cataclísmico.',
      choices: [
        {
          id: 'A',
          label: 'Coletar artefatos de controle tectônico e a localização do núcleo mestre',
          hint: '',
          conclusionText:
            'Os artefatos permitem intervir na inteligência subterrânea sem destruir o planeta inteiro no processo. Leve o alerta máximo ao conselho Litóide no próximo planeta habitado.',
          tag: 'estrategia',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Desarmar manualmente as válvulas de pressão sob calor e tremores intensos',
          hint: '',
          conclusionText:
            'A manobra desgasta a saúde da equipe, mas retarda as erupções por horas preciosas e rende Cimento Basáltico extra. Vá ao ponto habitado combinado e converse com o {FAC_A} e a {FAC_B}.',
          tag: 'sacrificio',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            crewHealthDelta: -10,
            consumableId: 'con_litoides',
            consumableQty: 3,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A civilização enterrada',
      title: '15. Pacto da Rocha',
      requiredRenown: 530,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} armam sua expedição final diante dos terremotos em escala planetária.',
      narrativeText:
        'Diante dos sismógrafos marcando rachaduras por todo o setor, o {FAC_A} e a {FAC_B} percebem que só há uma chance de deter a catástrofe. Unem esforços para blindar sua nave antes da descida final ao coração do planeta-núcleo.',
      choices: [
        {
          id: 'A',
          label: 'Receber Placas de Basalto Reforçado do {FAC_A} e da {FAC_B} para o casco',
          hint: '',
          conclusionText:
            'O escudo híbrido pesado absorve explosões tectônicas e impactos de detritos com firmeza. Salte ao sistema do núcleo mestre da rede subterrânea e escaneie o planeta alvo em órbita.',
          tag: 'blindagem',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'placas_basalto_reforcado' },
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Cobrar suprimentos completos, combustível e apoio pleno da {FAC_B}',
          hint: '',
          conclusionText:
            'A {FAC_B} abastece sua nave até o limite e pede que salve os povos das cavernas sem trair a memória da pedra. Salte agora até o sistema central indicado e escaneie o planeta alvo.',
          tag: 'camara',
          effects: {
            creditsDelta: 2350,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 50,
            suppliesDelta: 45,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — O despertar da pedra
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · O despertar da pedra',
      title: '16. O Coração Tectônico',
      requiredRenown: 565,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você chega ao planeta que abriga o centro da rede subterrânea, cercado por erupções e nuvens de cinzas.',
      narrativeText:
        'Ao entrar em órbita do planeta-núcleo, fendas gigantescas brilham do espaço como rios de fogo atravessando a crosta. O escaneamento atravessa a fumaça vulcânica e revela uma garganta vertical que desce diretamente até o centro geométrico da rede enterrada.',
      choices: [
        {
          id: 'A',
          label: 'Localizar a brecha fria na borda da caldeira para descer sem danos graves',
          hint: '',
          conclusionText:
            'Você encontra uma chaminé adormecida com depósitos ricos de ligas antigas na entrada. Extraia materiais densos no anel externo indicado para reforçar o módulo de descida até o centro do planeta.',
          tag: 'pericia',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'ligas_avancadas',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Descer através das colunas de cinza quente para travar o ângulo de entrada',
          hint: '',
          conclusionText:
            'Cinzas incandescentes chamuscam o casco, mas fixam a rota mais curta até o núcleo subterrâneo. Antes de mergulhar no manto, extraia recursos refratários no ponto marcado.',
          tag: 'urgencia',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            hullDelta: -16,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · O despertar da pedra',
      title: '17. Escudo de Magma',
      requiredRenown: 600,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo metais densos e titânio refratário, você prepara a equipe para descer até o centro da inteligência geológica.',
      narrativeText:
        'Em meio a tremores constantes na borda da crosta, sua equipe extrai metais densos e minerais refratários para blindar a cabine de descida. A poucos quilômetros abaixo do solo, sensores acusam uma mente artificial vastíssima movendo placas continentais inteiras.',
      choices: [
        {
          id: 'A',
          label: 'Fundir metais densos para blindar a descida contra pressões do manto',
          hint: '',
          conclusionText:
            'As placas densas garantem travessia segura pelas câmaras de pressão extrema. Desça agora em expedição em solo até o centro da rede subterrânea.',
          tag: 'resistencia',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'metais_densos',
            resourceQty: 3,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Blindagem Abissal Titânica e kits de reparo para o subsolo',
          hint: '',
          conclusionText:
            'A Blindagem Abissal Titânica protege sua equipe contra esmagamento em profundidades extremas. Execute agora a expedição em solo no centro da rede enterrada.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_pressao_nv4' },
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · O despertar da pedra',
      title: '18. A Inteligência Geológica',
      requiredRenown: 635,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No centro da rede, você descobre uma IA geológica tentando despertar cidades perdidas à custa de erupções devastadoras.',
      narrativeText:
        'No coração geométrico do planeta, cercado por cristais de diamante e rios suspensos de rocha líquida, pulsa uma inteligência geológica artificial imensa. Ela controla a tectônica dos planetas porque executa uma ordem milenar: erguer as antigas cidades subterrâneas de volta à superfície para reconstruir sua civilização — sem compreender que seus procedimentos estão devastando mundos habitados hoje.',
      choices: [
        {
          id: 'A',
          label: 'Conectar os artefatos de controle e recuperar o diamante-chave da matriz',
          hint: '',
          conclusionText:
            'Você assume a interface da inteligência geológica e suspende temporariamente o próximo pulso sísmico enquanto colhe diamantes do núcleo. Comunique a situação no posto avançado próximo com {FAC_A} e {FAC_B}.',
          tag: 'controle',
          effects: {
            creditsDelta: 3000,
            renownDelta: 12,
            resourceId: 'diamante',
            resourceQty: 3,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Conter os tremores da câmara manualmente até abrir o acesso final de comando',
          hint: '',
          conclusionText:
            'O calor e os desabamentos exigem muito da equipe, mas travam os comandos finais nas suas mãos com Cimento Basáltico extra. Vá ao posto habitado indicado e converse com o {FAC_A} e a {FAC_B} antes do veredito.',
          tag: 'heroismo',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            crewHealthDelta: -10,
            consumableId: 'con_litoides',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · O despertar da pedra',
      title: '19. Exploradores ou Guardiões?',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} debatem se os Litóides continuarão explorando o subsolo ou guardarão o legado enterrado.',
      narrativeText:
        'Na estação sísmica diante dos mapas em alerta vermelho, os mestres do {FAC_A} e os anciãos da {FAC_B} aguardam sua palavra final. Estabilizar a inteligência, desligá-la para sempre ou despertar uma das cidades subterrâneas definirá a alma dos Litóides pelas próximas eras.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o mandato conjunto de {FAC_A} e {FAC_B} para selar o futuro nas profundezas',
          hint: '',
          conclusionText:
            'As duas facções juram honrar sua sentença e abastecem sua nave com suprimentos completos para o retorno imediato ao núcleo. Desça agora para a expedição final no centro da rede.',
          tag: 'uniao',
          effects: {
            creditsDelta: 3450,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Exigir autoridade plena sobre o comando tectônico para executar a decisão final',
          hint: '',
          conclusionText:
            '{FAC_A} e {FAC_B} transferem todos os códigos sísmicos para sua ponte. Parta agora para a expedição final diante da inteligência geológica.',
          tag: 'autoridade',
          effects: {
            creditsDelta: 3850,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · O despertar da pedra',
      title: '20. O Despertar da Pedra',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Diante da inteligência geológica, você escolhe entre estabilizá-la, desligá-la ou despertar uma das cidades enterradas.',
      narrativeText:
        'No altar de basalto e luz sob quilômetros de rocha viva, a inteligência geológica aguarda seu comando enquanto a crosta range acima. Estabilizá-la permitirá aos Litóides seguir explorando com segurança; desligá-la transformará a espécie em guardiã silenciosa de um legado fechado; despertar uma cidade trará uma era antiga de volta à superfície.',
      choices: [
        {
          id: 'A',
          label: 'Estabilizar a inteligência geológica em ritmo seguro e abrir a exploração controlada',
          hint: '',
          conclusionText:
            'Você recalibra os algoritmos tectônicos da rede: os terremotos cessam em todos os planetas e a inteligência passa a regular crostas e rios de magma em equilíbrio. O {FAC_A} e a {FAC_B} inauguram uma nova era de exploração profunda segura sem ferir os mundos.',
          tag: 'estabilizar_ia',
          effects: {
            creditsDelta: 6600,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            resourceId: 'metais_densos',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Desligar a inteligência definitivamente para proteger as colônias e selar o legado',
          hint: '',
          conclusionText:
            'Você desativa o núcleo tectônico em silêncio solene e vê as vibrações planetárias cessarem de imediato. Os abrigos antigos voltam a dormir sob a rocha intacta, e os Litóides de Basalto consagram-se guardiões eternos de um passado que jamais será violado.',
          tag: 'desligar_ia',
          effects: {
            creditsDelta: 6000,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Permitir que a inteligência desperte uma única cidade subterrânea isolada em segurança',
          hint: '',
          conclusionText:
            'Você concentra toda a força tectônica em um único berço desabitado e bloqueia os demais sistemas: uma imensa metrópole ancestral emerge da pedra trazendo sobreviventes adormecidos e saberes milenares. Os Litóides descobrem que não estão sozinhos como herdeiros das profundezas.',
          tag: 'despertar_cidade',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            resourceId: 'tecnologia_antiga',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_antimateria_imperial' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const DRAKOLITOS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'drakolitos',
  factionIds: ['fac_drakolitos_1', 'fac_drakolitos_2'],
  speciesId: 'drakolitos',
  title: 'O Trono de Magma',
  themes: 'Conquista · Poder · Guerra territorial',
  premise:
    'Um cinturão vulcânico começa a apresentar atividade incomum. Vulcões entram em erupção simultaneamente, rios de magma mudam de direção e fragmentos de um metal desconhecido surgem nas superfícies dos planetas.',
  accentColor: '#dc2626',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — A prova do fogo
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · A prova do fogo',
      title: '1. Contrato nas Brasas',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_B} contrata você para investigar uma região vulcânica onde a mineração foi interrompida.',
      narrativeText:
        'Nos salões de basalto incandescente do {FAC_B}, corretores exibem contratos rasgados pela pressão geotérmica: dezenas de plataformas mineradoras pararam de operar quando vulcões entraram em erupção ao mesmo tempo no cinturão vizinho. Ao mesmo tempo, batedores do {FAC_A} foram vistos cruzando a fronteira armada.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o contrato comercial do {FAC_B} e abastecer a nave',
          hint: '',
          conclusionText:
            'O {FAC_B} libera os códigos das plataformas interditadas e abastece seus tanques para a travessia. Salte até o cinturão vulcânico afetado e escaneie o planeta alvo em órbita.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 460,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Negociar acesso paralelo com observadores do {FAC_A} antes da partida',
          hint: '',
          conclusionText:
            'Guerreiros do {FAC_A} respeitam sua ousadia e cedem uma sonda orbital para leituras térmicas extremas. Siga agora para o sistema vulcânico em alerta e escaneie o planeta alvo.',
          tag: 'cla',
          effects: {
            creditsDelta: 360,
            renownDelta: 9,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · A prova do fogo',
      title: '2. Rios de Magma Desviados',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Ao escanear o cinturão, você vê vulcões em erupção sincronizada e um metal desconhecido aflorando na crosta.',
      narrativeText:
        'Em órbita de um mundo avermelhado por caldeiras abertas, o escaneamento revela um fenômeno impossível: centenas de vulcões entram em erupção no mesmo segundo, rios de lava viram contra a gravidade do relevo e placas de um metal desconhecido brotam na superfície endurecida.',
      choices: [
        {
          id: 'A',
          label: 'Mapear o campo de fragmentos metálicos recém-expelidos pela crosta',
          hint: '',
          conclusionText:
            'Você marca a coordenada exata onde os fragmentos do metal desconhecido esfriaram na borda de uma cratera. Aproxime-se do depósito indicado e extraia recursos no planeta alvo.',
          tag: 'rastreio',
          effects: {
            creditsDelta: 560,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Coletar dados espectrais das correntes térmicas e guardar Carga Magmática',
          hint: '',
          conclusionText:
            'As assinaturas mostram que o metal conduz calor de forma artificial e quase indestrutível. Vá agora até a cratera marcada e extraia os primeiros fragmentos na superfície.',
          tag: 'preparo',
          effects: {
            creditsDelta: 500,
            renownDelta: 8,
            consumableId: 'con_drakolitos',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · A prova do fogo',
      title: '3. Metal das Profundezas',
      requiredRenown: 110,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai amostras do metal desconhecido e minérios vulcânicos enquanto guerreiros Drakólitos cercam o setor.',
      narrativeText:
        'Com as brocas operando no limite térmico junto a rios de lava brilhante, sua tripulação recolhe enxofre denso e fragmentos de uma liga vermelha que nem mesmo cortadores de plasma conseguem riscar. Antes da decolagem, fragatas do {FAC_A} surgem no radar reivindicando o cinturão inteiro.',
      choices: [
        {
          id: 'A',
          label: 'Separar fragmentos puros da liga desconhecida e enxofre para perícia',
          hint: '',
          conclusionText:
            'As amostras lacradas em cápsulas térmicas confirmam origem manufaturada antiquíssima. Siga ao posto habitado próximo e converse com os emissários do {FAC_A} e do {FAC_B} sobre a descoberta.',
          tag: 'pericia',
          effects: {
            creditsDelta: 680,
            renownDelta: 8,
            resourceId: 'enxofre',
            resourceQty: 5,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Bomba Líquida Orbital para trabalhar entre fluxos de magma',
          hint: '',
          conclusionText:
            'A bomba líquida reforça sua capacidade de extração em caldeiras e mares de lava. Vá agora ao planeta habitado indicado e negocie diretamente com o {FAC_A}.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 610,
            renownDelta: 8,
            giveEquipment: { category: 'extractor', itemId: 'bomba_liquida_mk1' },
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · A prova do fogo',
      title: '4. Reivindicação de Sangue e Rocha',
      requiredRenown: 145,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_A} reivindica o território e aponta uma antiga fortaleza enterrada dentro de um planeta.',
      narrativeText:
        'Na fortaleza avançada erguida sobre pilares de obsidiana, comandantes do {FAC_A} exibem mapas sísmicos diante dos representantes do {FAC_B}: o metal desconhecido vem de uma fortaleza colossal soterrada no interior de um planeta próximo. Ambos incumbem você de romper a entrada e trazer os primeiros núcleos de tecnologia.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o desafio de honra do {FAC_A} e armar a expedição com o Morteiro Magmático',
          hint: '',
          conclusionText:
            'O {FAC_A} entrega um Morteiro Magmático Drakólito para abrir caminho através de barreiras antigas e drones de defesa. Desça agora em expedição em solo no planeta da fortaleza enterrada.',
          tag: 'cla',
          effects: {
            creditsDelta: 780,
            renownDelta: 9,
            giveEquipment: { category: 'weapon', itemId: 'bateria_magma_drakolito' },
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Garantir comissão comercial do {FAC_B} e kits de reparo antes do pouso',
          hint: '',
          conclusionText:
            'O {FAC_B} libera adiantamento generoso e kits de reparo caso a atmosfera vulcânica castigue o casco. Realize agora uma expedição em solo na fortaleza soterrada.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 920,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · A prova do fogo',
      title: '5. Vestíbulo da Fortaleza',
      requiredRenown: 180,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Dentro do planeta vulcânico, você alcança a antiga fortaleza e recupera os primeiros fragmentos tecnológicos.',
      narrativeText:
        'Descendo por uma fenda de magma solidificado até os portões da fortaleza enterrada, sua expedição atravessa galerias forjadas em liga vermelha e derruba sentinelas automatizadas que despertam com o calor. No salão de entrada, vocês desconectam os primeiros módulos de uma tecnologia que vibra em sintonia com o núcleo do planeta.',
      choices: [
        {
          id: 'A',
          label: 'Extrair os módulos intactos de controle térmico e selar a câmara',
          hint: '',
          conclusionText:
            'Os módulos trazem diagramas de canalização de energia planetária jamais vistos nos arquivos atuais. Retorne ao planeta habitado indicado e apresente os achados ao {FAC_B} e ao {FAC_A}.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 1000,
            renownDelta: 9,
            resourceId: 'ligas_avancadas',
            resourceQty: 2,
            xpBonus: 100,
          },
        },
        {
          id: 'B',
          label: 'Recuperar também um Revestimento Térmico Silicoide do arsenal antigo',
          hint: '',
          conclusionText:
            'O revestimento térmico protege sua equipe contra o calor extremo das próximas descidas. Leve os primeiros fragmentos tecnológicos ao encontro de contato no próximo mundo habitado.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 920,
            renownDelta: 9,
            giveEquipment: { category: 'suit', itemId: 'prot_calor' },
            xpBonus: 100,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — O poder do núcleo
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · O poder do núcleo',
      title: '6. O Mecanismo dos Núcleos',
      requiredRenown: 215,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A fortaleza abriga um mecanismo capaz de controlar núcleos planetários; {FAC_B} e {FAC_A} disputam seu domínio.',
      narrativeText:
        'A análise dos módulos provoca choque imediato: a fortaleza inteira é apenas a antecâmara de um mecanismo capaz de regular a pressão e a atividade dos núcleos planetários. O {FAC_B} exige acesso para abrir jazidas raríssimas e dominar rotas minerais; o {FAC_A} vê no artefato a arma definitiva de conquista territorial.',
      choices: [
        {
          id: 'A',
          label: 'Endossar os planos comerciais do {FAC_B} para explorar veios raros',
          hint: '',
          conclusionText:
            'O {FAC_B} libera créditos imediatos e abre arquivos de concessão mineral, mas oficiais do {FAC_A} deixam a sala jurando revanche. Logo depois, chegam alertas de colapso em minas vizinhas — escaneie o planeta alvo.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 1260,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Reconhecer a tradição guerreira do {FAC_A} na proteção da fortaleza',
          hint: '',
          conclusionText:
            'O {FAC_A} saúda sua postura marcial enquanto o {FAC_B} teme bloqueio total das rotas de comércio. Antes que o impasse esfrie, uma mina estratégica entra em colapso — escaneie o planeta atingido.',
          tag: 'cla',
          effects: {
            creditsDelta: 1140,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 110,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · O poder do núcleo',
      title: '7. Sabotagem na Crosta',
      requiredRenown: 250,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Uma série de sabotagens derruba instalações mineradoras enquanto {FAC_A} e {FAC_B} se acusam mutuamente.',
      narrativeText:
        'Ao escanear a órbita do complexo minerador atingido, seus sensores registram torres inteiras engolidas por fendas de magma que se abriram em segundos. Isso não foi falha geológica nem acidente de escavação: alguém implantou cargas sincronizadas ao longo das linhas de falha.',
      choices: [
        {
          id: 'A',
          label: 'Isolar os registros térmicos dos pontos de ruptura antes que o magma os apague',
          hint: '',
          conclusionText:
            'A triangulação aponta para um poço soterrado onde sobreviventes ainda emitem pedido de socorro. Desça agora em expedição em solo no planeta alvo.',
          tag: 'investigacao',
          effects: {
            creditsDelta: 1280,
            renownDelta: 10,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Lançar um capacitor de escudo e preparar o pouso entre detritos vulcânicos',
          hint: '',
          conclusionText:
            'O capacitor reforçado protege sua aproximação pelas nuvens de cinzas incandescentes. Realize agora uma expedição em solo nas instalações mineradoras sabotadas.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1220,
            renownDelta: 10,
            consumableId: 'escudo_descartavel',
            consumableQty: 1,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · O poder do núcleo',
      title: '8. Minas em Colapso',
      requiredRenown: 285,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Nas galerias destruídas, você resgata mineradores e descobre códigos militares Drakólitos nos sabotadores.',
      narrativeText:
        'Descendo entre vigas derretidas e rios de escória flamejante, sua equipe abre passagem até o abrigo de emergência e resgata os engenheiros ilhados. Nos restos de um retransmissor destruído perto da falha principal, surge uma descoberta alarmante: a sabotagem foi guiada por credenciais criptografadas do próprio povo Drakólito.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar o módulo cifrado dos sabotadores e garantir ouro das reservas evacuadas',
          hint: '',
          conclusionText:
            'As chaves militares do módulo apontam que o mecanismo do núcleo já está sendo operado remotamente. Antes de confrontar os conselhos, extraia magma estabilizado no ponto próximo para rastrear a assinatura energética.',
          tag: 'evidencia',
          effects: {
            creditsDelta: 1450,
            renownDelta: 10,
            resourceId: 'ouro',
            resourceQty: 3,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Priorizar a retirada dos feridos pelas galerias em chamas',
          hint: '',
          conclusionText:
            'Todos os engenheiros escapam vivos, ainda que fumaça tóxica fira sua tripulação na subida; os sobreviventes entregam os códigos do invasor. Siga para o depósito vizinho e extraia amostras térmicas para confirmar a origem da ativação.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1400,
            renownDelta: 11,
            crewHealthDelta: -8,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · O poder do núcleo',
      title: '9. Assinatura sob a Cinza',
      requiredRenown: 320,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo magma estabilizado e minérios nobres, você confirma que o mecanismo está sendo ativado de dentro das fileiras Drakólitas.',
      narrativeText:
        'Extraindo magma estabilizado e platina ao longo de uma fenda recente, seus analisadores cruzam os dados com o módulo cifrado recuperado. O padrão não deixa margem para erro: há alguém escondido entre os próprios Drakólitos despertando a fortaleza pouco a pouco.',
      choices: [
        {
          id: 'A',
          label: 'Purificar amostras de magma estabilizado e platina como prova irrefutável',
          hint: '',
          conclusionText:
            'Os registros isotópicos ligam o desvio dos rios de lava a um transmissor interno Drakólito. Leve essa prova ao próximo planeta habitado e confronte as lideranças de {FAC_A} e {FAC_B}.',
          tag: 'prova',
          effects: {
            creditsDelta: 1580,
            renownDelta: 10,
            resourceId: 'magma',
            resourceQty: 4,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Perfuratriz Bio-Mineral Pesada adaptada pelo {FAC_B}',
          hint: '',
          conclusionText:
            'A perfuratriz reforçada acelera qualquer extração futura de metais profundos. Siga agora ao posto habitado indicado para expor a traição oculta entre os Drakólitos.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 1480,
            renownDelta: 10,
            giveEquipment: { category: 'extractor', itemId: 'broca_pesada_silicoide' },
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · O poder do núcleo',
      title: '10. Traição no Cinturão',
      requiredRenown: 355,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Você revela que um infiltrado entre os Drakólitos está ativando a tecnologia do núcleo e provoca tensão máxima.',
      narrativeText:
        'Quando suas provas aparecem no projetor central, gritos irrompem entre capitães do {FAC_A} e magnatas do {FAC_B}. Em meio às acusações mútuas de conspiração, uma nova onda de tremores confirma que o infiltrado acabou de enviar outro comando ao núcleo.',
      choices: [
        {
          id: 'A',
          label: 'Exigir acesso total às redes de patrulha do {FAC_A} para rastrear a frequência oculta',
          hint: '',
          conclusionText:
            'O comando militar aceita expor suas próprias linhas de salto diante da ameaça comum. Salte para o setor indicado pelo rastreio de sinal e escaneie o planeta alvo em órbita.',
          tag: 'cla',
          effects: {
            creditsDelta: 1700,
            renownDelta: 11,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Usar os satélites comerciais do {FAC_B} para triangular o foco clandestino',
          hint: '',
          conclusionText:
            'O {FAC_B} libera toda a rede de monitoramento mineral para caçar o sabotador antes que outra mina desabe. Vá ao quadrante apontado pelos satélites e escaneie o planeta alvo.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 1780,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 5,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · O poder do núcleo',
      title: '11. Sinais sob o Basalto',
      requiredRenown: 390,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você rastreia os comandos clandestinos até um mundo vulcânico fortificado onde o traidor opera em segredo.',
      narrativeText:
        'Ao escanear a órbita do mundo fortificado de cinzas escuras, seus receptores detectam um feixe contínuo perfurando a crosta em direção ao manto. Baterias automáticas escondidas nos picos vulcânicos protegem uma base clandestina cavada na rocha viva.',
      choices: [
        {
          id: 'A',
          label: 'Mapear o ângulo morto das defesas vulcânicas para infiltrar a equipe',
          hint: '',
          conclusionText:
            'Você encontra um cânion encoberto por nuvens densas de fumaça onde os radares falham. Desça agora em expedição em solo no planeta alvo para invadir o posto secreto.',
          tag: 'infiltracao',
          effects: {
            creditsDelta: 1850,
            renownDelta: 10,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Armadura Refractária Blindada antes da descida hostil',
          hint: '',
          conclusionText:
            'O chassi cerâmico militar protege sua tripulação contra fogo cruzado e fluxos incandescentes. Realize agora uma expedição em solo na base clandestina localizada.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            giveEquipment: { category: 'suit', itemId: 'prot_calor_nv3' },
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · O poder do núcleo',
      title: '12. A Sombra do Comandante',
      requiredRenown: 425,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Na base oculta, você descobre que um antigo comandante Drakólito está tomando controle do mecanismo do núcleo.',
      narrativeText:
        'Invadindo os túneis de comando em meio a tiroteios ferozes contra mercenários leais ao infiltrado, sua equipe acessa os registros táticos da operação. O líder das sabotagens é um antigo comandante Drakólito dado como morto em guerras passadas — e ele já partiu para conectar sua própria mente ao coração da fortaleza.',
      choices: [
        {
          id: 'A',
          label: 'Copiar os códigos táticos do comandante e saquear depósitos de platina',
          hint: '',
          conclusionText:
            'Os códigos mostram onde o comandante pretende converter os planetas vulcânicos em bastiões armados. Siga ao depósito próximo e extraia ligas pesadas para preparar sua nave para guerra territorial.',
          tag: 'inteligencia',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            resourceId: 'platina',
            resourceQty: 3,
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Sabotar a matriz reserva da base e levar Carga Magmática Instável',
          hint: '',
          conclusionText:
            'Você explode o centro secundário de comunicações dos rebeldes atrasando o avanço deles. Antes do choque final no cinturão, extraia minérios de blindagem no próximo planeta indicado.',
          tag: 'combate',
          effects: {
            creditsDelta: 1980,
            renownDelta: 11,
            consumableId: 'con_drakolitos',
            consumableQty: 2,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · O poder do núcleo',
      title: '13. Blindagem para o Magma',
      requiredRenown: 460,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo titânio e metais resistentes, você prepara nave e artilharia para o avanço ao planeta central.',
      narrativeText:
        'Sob o clarão distante de erupções coordenadas em sistemas vizinhos, sua tripulação extrai titânio e ligas densas para blindar propulsores e suportes de combate. Cada minuto conta enquanto o antigo comandante assume o comando tectônico do cinturão.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar titânio puro e combustível extra para romper o cerco inimigo',
          hint: '',
          conclusionText:
            'Com tanques cheios e reservas de titânio, sua nave suporta batalhas prolongadas em zonas vulcânicas. Siga agora ao posto de comando habitado para reunir as forças do {FAC_A} e do {FAC_B}.',
          tag: 'logistica',
          effects: {
            creditsDelta: 2150,
            renownDelta: 11,
            fuelDelta: 45,
            resourceId: 'titanio',
            resourceQty: 4,
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Canhão de Trilho Titânico calibrado para duelo contra fortalezas',
          hint: '',
          conclusionText:
            'O canhão de trilho garante poder cinético pesado para atravessar blindagens militares Drakólitas. Vá ao planeta habitado combinado e converse com as frotas antes da ofensiva.',
          tag: 'armamento',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'canhao_trilho_titanio' },
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · O poder do núcleo',
      title: '14. Conselho de Guerra Vulcânica',
      requiredRenown: 495,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_B} e {FAC_A} pausam as hostilidades diante do golpe do comandante e abrem caminho até o núcleo planetário.',
      narrativeText:
        'Na base orbital cercada por naves de guerra do {FAC_A} e barcaças armadas do {FAC_B}, os dois lados reconhecem que serão destruídos se o antigo comandante despertar toda a rede vulcânica. Eles escolhem sua nave como ponta de lança para localizar a câmara central.',
      choices: [
        {
          id: 'A',
          label: 'Receber Placas de Basalto Reforçado e apoio tático das forças conjuntas',
          hint: '',
          conclusionText:
            'As placas reforçadas elevam drasticamente a resistência a mísseis e fogo cinético nas proximidades do núcleo. Salte agora ao planeta central da anomalia vulcânica e escaneie-o em órbita.',
          tag: 'defesa',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'placas_basalto_reforcado' },
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Exigir suprimentos de guerra completos e salvo-conduto comercial do {FAC_B}',
          hint: '',
          conclusionText:
            'Suprimentos e combustível enchem o compartimento enquanto o {FAC_B} promete recompensa máxima pela cabeça do usurpador. Siga ao sistema central indicado e escaneie o planeta alvo.',
          tag: 'sindicato',
          effects: {
            creditsDelta: 2450,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 45,
            suppliesDelta: 40,
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · O poder do núcleo',
      title: '15. A Fortaleza Desperta',
      requiredRenown: 530,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Em órbita do planeta central, erupções dirigidas rompem a crosta e revelam a câmara interna da fortaleza.',
      narrativeText:
        'Entrando em órbita do planeta-coração do cinturão, você testemunha a transformação brutal: torres metálicas monumentais emergem de mares de lava como presas negras, enquanto colunas de fogo lançam rocha fundida ao espaço para afastar frotas rivais. Lá embaixo brilha o acesso direto à câmara central.',
      choices: [
        {
          id: 'A',
          label: 'Identificar o duto de resfriamento mais largo para descer em ataque direto',
          hint: '',
          conclusionText:
            'O duto aberto leva diretamente aos anéis externos da câmara central do vulcão. Realize agora uma expedição em solo no planeta alvo para romper a guarda avançada.',
          tag: 'ataque',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Forçar uma varredura rasa sob fogo antiaéreo para mapear as baterias do comandante',
          hint: '',
          conclusionText:
            'Detritos e estilhaços atingem o casco, mas revelam todas as armadilhas antes da descida. Desça agora em expedição em solo na fortaleza em erupção.',
          tag: 'audacia',
          effects: {
            creditsDelta: 2650,
            renownDelta: 12,
            hullDelta: -14,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — O senhor do vulcão
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · O senhor do vulcão',
      title: '16. Portões de Obsidiana',
      requiredRenown: 565,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você rompe as defesas externas da fortaleza planetária e abre caminho rumo ao núcleo instável.',
      narrativeText:
        'Aterrissando sobre plataformas suspensas acima de rios furiosos de lava, sua expedição rompe as linhas de assalto dos guerreiros fiéis ao comandante. Atrás dos portões de obsidiana derretida, o calor dobra de intensidade — é o vestíbulo direto para o núcleo planetário.',
      choices: [
        {
          id: 'A',
          label: 'Capturar artefatos de controle dos portões e o diagrama do núcleo instável',
          hint: '',
          conclusionText:
            'Os artefatos permitem neutralizar as travas magnéticas que cercam a câmara do comandante. Antes do mergulho final no manto, extraia recursos densos no ponto próximo para estabilizar seus escudos térmicos.',
          tag: 'estrategia',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Malha Plasmática Dissipadora recuperada no arsenal da fortaleza',
          hint: '',
          conclusionText:
            'A malha plasmática reduz drasticamente o dano por calor extremo dentro de núcleos ativos. Siga agora à zona de extração indicada para reforçar a contenção da nave.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_calor_nv4' },
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · O senhor do vulcão',
      title: '17. Forja do Núcleo Instável',
      requiredRenown: 600,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo metais densos e combustível térmico, você prepara equipamento pesado para entrar no núcleo planetário.',
      narrativeText:
        'Enquanto tremores anunciam uma sequência de erupções em cadeia por todo o cinturão, sua tripulação extrai metais densos na crosta rachada para blindar o compartimento de combate. Sem estabilização reforçada, nenhuma nave resistirá dentro do núcleo em convulsão.',
      choices: [
        {
          id: 'A',
          label: 'Refinar metais densos e cargas térmicas extras para o assalto final',
          hint: '',
          conclusionText:
            'Com blindagem reforçada e Carga Magmática extra, sua nave está pronta para descer ao coração do vulcão. Realize agora uma última varredura orbital sobre a câmara central antes do combate.',
          tag: 'preparo',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'metais_densos',
            resourceQty: 3,
            consumableId: 'con_drakolitos',
            consumableQty: 2,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Montar um Canhão de Cerco Planetário para romper as defesas do núcleo',
          hint: '',
          conclusionText:
            'O Canhão de Cerco Planetário entrega impacto cinético brutal para demolir as torres internas da câmara. Vá à órbita do alvo e escaneie o núcleo instável para travar o ponto de entrada.',
          tag: 'artilharia',
          effects: {
            creditsDelta: 2700,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'canhao_cerco_planetario' },
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · O senhor do vulcão',
      title: '18. O Plano do Usurpador',
      requiredRenown: 635,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você identifica o comandante conectado ao núcleo central, preparando erupções armadas contra toda a região.',
      narrativeText:
        'A leitura orbital de alta resolução atravessa a coluna de plasma e revela a câmara central dentro do núcleo líquido: o antigo comandante está acoplado diretamente ao mecanismo de pressão planetária. Ele iniciou a contagem para converter cada mundo vulcânico da região em fortaleza armada e varrer qualquer rival sob torrentes de magma.',
      choices: [
        {
          id: 'A',
          label: 'Interceptar os vetores de erupção e gravar as rotas de ataque ao núcleo',
          hint: '',
          conclusionText:
            'Com o mapa interno do núcleo instável gravado, você sabe exatamente onde atacar sem desencadear explosão prematura. Encontre os líderes do {FAC_A} e do {FAC_B} no posto habitado próximo antes da batalha final.',
          tag: 'tatica',
          effects: {
            creditsDelta: 3000,
            renownDelta: 12,
            resourceId: 'diamante',
            resourceQty: 3,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Instalar uma Matriz Isotópica Blindada calibrada para suportar radiação térmica',
          hint: '',
          conclusionText:
            'A Matriz Isotópica protege o casco contra descargas de plasma e calor extremo no interior do núcleo. Siga ao ponto habitado indicado e ouça as últimas exigências do {FAC_A} e do {FAC_B}.',
          tag: 'blindagem',
          effects: {
            creditsDelta: 2900,
            renownDelta: 12,
            giveEquipment: { category: 'shield', itemId: 'matriz_rad_isotopica' },
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · O senhor do vulcão',
      title: '19. A Coroa em Disputa',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Às vésperas da batalha no núcleo, {FAC_B} e {FAC_A} fazem suas exigências finais pelo mecanismo.',
      narrativeText:
        'No convés de comando sob alertas sísmicos contínuos, representantes do {FAC_B} oferecem fortunas e monopólios pelo mecanismo intacto, enquanto chefes de guerra do {FAC_A} exigem que o poder seja consagrado à força territorial da espécie. Só você atravessará o núcleo instável para enfrentar o antigo comandante.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o suporte completo das duas facções e reservar o veredito para a vitória',
          hint: '',
          conclusionText:
            'Ambas as facções abastecem sua nave com combustível e suprimentos esperando que você cumpra a palavra delas após derrotar o comandante. Desça agora para a expedição final dentro do núcleo planetário instável.',
          tag: 'independencia',
          effects: {
            creditsDelta: 3550,
            renownDelta: 12,
            fuelDelta: 55,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Exigir pagamento máximo em guerra aberta e assumir comando absoluto da investida',
          hint: '',
          conclusionText:
            '{FAC_B} e {FAC_A} transferem créditos de emergência e códigos de bombardeio para sua ponte. Parta agora para a expedição decisiva dentro do núcleo planetário em convulsão.',
          tag: 'comando',
          effects: {
            creditsDelta: 4000,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · O senhor do vulcão',
      title: '20. O Senhor do Vulcão',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Dentro de um núcleo planetário instável, você derrota o comandante usurpador e decide quem dominará o cinturão vulcânico.',
      narrativeText:
        'Entre colunas de fogo e placas tectônicas suspensas no coração do núcleo instável, a batalha final irrompe contra o antigo comandante acoplado ao trono de magma. Quando seus últimos escudos caem e o usurpador tomba diante do painel central pulsante, o destino de todo o cinturão vulcânico repousa em suas mãos: destruir o mecanismo, entregá-lo ao {FAC_B} ou conceder o domínio ao {FAC_A}.',
      choices: [
        {
          id: 'A',
          label: 'Destruir o mecanismo do núcleo para encerrar a ameaça e libertar os mundos vulcânicos',
          hint: '',
          conclusionText:
            'Você sobrecarrega os reguladores do trono de magma e o estilhaça antes de escapar da erupção final: os vulcões voltam ao ciclo natural e nenhum império ou cartel poderá transformar os planetas em armas. {FAC_B} e {FAC_A} são obrigados a disputar o cinturão em pé de igualdade sob a paz forjada pelo fogo.',
          tag: 'destruir_mecanismo',
          effects: {
            creditsDelta: 6600,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            resourceId: 'nucleo_estelar',
            resourceQty: 2,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Entregar o mecanismo ao {FAC_B} para controlar minérios e rotas',
          hint: '',
          conclusionText:
            'Você transfere os códigos do núcleo diretamente ao {FAC_B}, que estabiliza as erupções sobre veios riquíssimos de ouro, platina e diamante. O {FAC_B} torna-se o senhor absoluto das rotas minerais vulcânicas e consagra seu nome como sócio honorário dos leilões tectônicos.',
          tag: 'entregar_sindicato',
          effects: {
            creditsDelta: 7900,
            renownDelta: 20,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 15,
            resourceId: 'diamante',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'bateria_artilharia_celestial' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Permitir que o {FAC_A} assuma o controle total e conquiste o cinturão',
          hint: '',
          conclusionText:
            'Você abre o trono de magma aos senhores de guerra do {FAC_A}: fortalezas planetárias erguem-se sobre caldeiras domadas e suas frotas impõem soberania militar indiscutível em todo o quadrante. Forjado nas brasas do núcleo, o {FAC_A} proclama o início de uma era de conquista sob o estandarte Drakólito.',
          tag: 'entregar_cla',
          effects: {
            creditsDelta: 6800,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -5,
            resourceId: 'metais_densos',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'emissor_gama_pulsar' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const QUARTZOS_THUL_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'quartzos_thul',
  factionIds: ['fac_quartzos_thul_1', 'fac_quartzos_thul_2'],
  speciesId: 'quartzos_thul',
  title: 'A Memória do Universo',
  themes: 'Arqueologia · Conhecimento · Revelações',
  premise:
    'Cristais encontrados em diferentes sistemas começam a transmitir registros históricos incompatíveis entre si. Alguns mostram guerras que nunca aconteceram, outros apresentam civilizações que desapareceram antes mesmo da formação das estrelas atuais.',
  accentColor: '#22d3ee',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O fragmento perdido
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O fragmento perdido',
      title: '1. O Cristal Roubado',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_A} pede que você recupere um cristal raro roubado enquanto os {FAC_B} revelam sua origem misteriosa.',
      narrativeText:
        'Nos santuários translúcidos do {FAC_A}, arquivistas exibem um pedestal partido: saqueadores levaram um cristal-memória raríssimo de uma expedição arqueológica. Engenheiros dos {FAC_B} analisam os ecos deixados no suporte e identificam coordenadas de uma região desconhecida da galáxia gravadas na peça.',
      choices: [
        {
          id: 'A',
          label: 'Firmar compromisso de guarda fechada com o {FAC_A}',
          hint: '',
          conclusionText:
            'O {FAC_A} sela um mandado de busca e fornece sondas de rastreio prismático para seguir os ladrões. Salte para o sistema vizinho onde surgiu o último sinal e escaneie o planeta alvo em órbita.',
          tag: 'arquivo',
          effects: {
            creditsDelta: 450,
            renownDelta: 9,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Partilhar o levantamento preliminar com os {FAC_B} para decodificação aberta',
          hint: '',
          conclusionText:
            'Os {FAC_B} comparam o espectro do fragmento com mapas antigos e reduzem drasticamente a área de busca, além de abastecer seus tanques. Vá ao quadrante apontado e escaneie o planeta alvo.',
          tag: 'prismaticos',
          effects: {
            creditsDelta: 360,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O fragmento perdido',
      title: '2. Ecos Fora do Tempo',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Em órbita do refúgio dos ladrões, o cristal roubado emite registros contraditórios de guerras que nunca ocorreram.',
      narrativeText:
        'Ao escanear um mundo árido cortado por cânions de vidro natural, seus sensores captam transmissões fantasmagóricas subindo do subsolo: crônicas militares de batalhas estelares em sistemas que jamais entraram em guerra e cantos de impérios mais antigos que os sóis atuais. Os saqueadores estão tentando forçar a leitura do cristal em um acampamento fortificado.',
      choices: [
        {
          id: 'A',
          label: 'Rastrear o padrão das transmissões contraditórias até a entrada da caverna',
          hint: '',
          conclusionText:
            'Você trava a posição exata do acampamento dos saqueadores sem disparar alarmes na superfície. Desça agora em expedição em solo no planeta alvo para recuperar o cristal roubado.',
          tag: 'precisao',
          effects: {
            creditsDelta: 550,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Recarregar uma Matriz Ressonadora de Quartzo para estabilizar a peça durante o resgate',
          hint: '',
          conclusionText:
            'A matriz ressonadora impede perda de dados caso haja combate próximo ao cristal antigo. Realize agora uma expedição em solo no planeta alvo para recuperar o fragmento.',
          tag: 'cautela',
          effects: {
            creditsDelta: 490,
            renownDelta: 8,
            consumableId: 'con_thul',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O fragmento perdido',
      title: '3. O Fragmento Mutável',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Ao recuperar o cristal roubado, você descobre que ele altera os próprios registros ao receber novas informações.',
      narrativeText:
        'Após render os saqueadores entre pilares de sílica luminosa, sua expedição recupera o cristal intacto dentro de uma caixa de contenção. Porém, assim que o terminal de campo sincroniza seus registros de viagem, as luzes internas do objeto se rearranjam: o cristal não apenas armazena acontecimentos, ele reescreve a própria memória diante de dados inéditos.',
      choices: [
        {
          id: 'A',
          label: 'Isolar imediatamente o cristal e recolher os relatórios de alteração nos diários',
          hint: '',
          conclusionText:
            'Os registros provam que a última intervenção dos ladrões já começou a distorcer a linha histórica da peça. Antes de retornar a Thul, extraia quartzo puro em um veio próximo para construir uma câmara de isolamento segura.',
          tag: 'preservacao',
          effects: {
            creditsDelta: 690,
            renownDelta: 8,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Lente Prismática de Thul recuperada dos guardas da expedição original',
          hint: '',
          conclusionText:
            'A lente refratada em quartzo oferece alcance superior para proteger o artefato contra novos perseguidores. Vá agora ao depósito próximo e extraia quartzo bruto para blindar o receptáculo.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 620,
            renownDelta: 8,
            giveEquipment: { category: 'weapon', itemId: 'prisma_fotonico_thul' },
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O fragmento perdido',
      title: '4. Câmara de Silício',
      requiredRenown: 145,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai quartzo puro e cristais energéticos para selar o fragmento mutável antes de entregá-lo.',
      narrativeText:
        'Extraindo quartzo puro e cristais energéticos nas bordas de uma falha geológica silenciosa, sua tripulação monta uma caixa de refração neutra. Mesmo isolado no compartimento, o fragmento pulsa em resposta a outros sinais vindos de quadrantes distantes da galáxia.',
      choices: [
        {
          id: 'A',
          label: 'Selar o fragmento em matriz dupla de quartzo puro sem tocar nos dados gravados',
          hint: '',
          conclusionText:
            'O bloqueio neutraliza novas alterações acidentais durante o voo. Siga ao planeta habitado indicado e converse com o {FAC_A} e os {FAC_B}.',
          tag: 'rigor',
          effects: {
            creditsDelta: 810,
            renownDelta: 8,
            resourceId: 'quartzo',
            resourceQty: 5,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Escudo Refrator Prisma para proteger o transporte contra ataques a laser',
          hint: '',
          conclusionText:
            'O escudo refrator protege sua nave caso os patrocinadores do roubo tentem interceptar a carga. Vá agora ao posto habitado combinado para apresentar o cristal recuperado.',
          tag: 'defesa',
          effects: {
            creditsDelta: 740,
            renownDelta: 8,
            giveEquipment: { category: 'shield', itemId: 'escudo_refrator_prisma' },
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O fragmento perdido',
      title: '5. A Região Desconhecida',
      requiredRenown: 180,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} confirmam que o cristal pertence a uma rede espalhada por uma região galáctica ignorada.',
      narrativeText:
        'No auditório cristalino de Thul, mestres do {FAC_A} e pesquisadores dos {FAC_B} observam espantados as projeções do cristal recuperado: além das histórias incompatíveis, ele guarda coordenadas de uma rede inteira de arquivos espalhada por sistemas pouco explorados. Eles designam você para investigar o próximo mundo apontado pela peça.',
      choices: [
        {
          id: 'A',
          label: 'Receber Sonda Escavadora Arqueológica do {FAC_A} para pesquisar ruínas intactas',
          hint: '',
          conclusionText:
            'A sonda arqueológica abre escavações em sítios antigos onde jazem os demais cristais da rede. Salte até a região desconhecida indicada no mapa estelar e escaneie o planeta alvo.',
          tag: 'arquivo',
          effects: {
            creditsDelta: 920,
            renownDelta: 9,
            giveEquipment: { category: 'extractor', itemId: 'escavador_arqueologico_nave_mk1' },
            xpBonus: 100,
          },
        },
        {
          id: 'B',
          label: 'Aprovar acesso conjunto dos {FAC_B} aos mapas da região desconhecida',
          hint: '',
          conclusionText:
            'Os {FAC_B} abastecem seus suprimentos e conectam sensores de leitura rápida à sua nave. Parta agora para o sistema revelado pelo cristal e escaneie o planeta alvo em órbita.',
          tag: 'prismaticos',
          effects: {
            creditsDelta: 960,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            suppliesDelta: 35,
            xpBonus: 100,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A história reescrita
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A história reescrita',
      title: '6. Faróis de Memória',
      requiredRenown: 215,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Na região desconhecida, você detecta torres cristalinas emitindo registros de civilizações anteriores às estrelas atuais.',
      narrativeText:
        'Em órbita de um mundo envolvido por anéis de poeira azulada, o escaneamento revela dezenas de obeliscos cristalinos cravados em planaltos desertos. Suas emissões descrevem civilizações inteiras que floresceram e desapareceram antes mesmo de as estrelas atuais se acenderem.',
      choices: [
        {
          id: 'A',
          label: 'Calibrar um Scanner de Longo Alcance para mapear cada obelisco da rede',
          hint: '',
          conclusionText:
            'O scanner acoplado à nave revela câmaras subterrâneas inteiras sob os obeliscos de superfície. Desça agora em expedição em solo no planeta alvo para decodificar o primeiro nó da rede.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 1120,
            renownDelta: 9,
            giveEquipment: { category: 'utility', itemId: 'scanner_longo_alcance' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Sincronizar o cristal recuperado com a frequência orbital antes da descida',
          hint: '',
          conclusionText:
            'A sincronia abre as portas externas de uma catedral cristalina subterrânea abaixo dos obeliscos. Realize agora uma expedição em solo no planeta alvo.',
          tag: 'sintonia',
          effects: {
            creditsDelta: 1200,
            renownDelta: 10,
            xpBonus: 110,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A história reescrita',
      title: '7. A Rede de Possibilidades',
      requiredRenown: 250,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que uma civilização antiga criou a rede para armazenar todas as possibilidades de passado e futuro.',
      narrativeText:
        'Dentro de salões onde pilares de quartzo flutuam sobre espelhos líquidos, sua expedição ativa o banco de memória local. Os arquivos revelam um propósito vertiginoso: uma civilização desaparecida construiu essa tecnologia para gravar não apenas o que aconteceu, mas todas as possibilidades de eventos passados e futuros — e versões diferentes da história já estão se sobrepondo.',
      choices: [
        {
          id: 'A',
          label: 'Coletar amostras de cristais energéticos sobrepostos para estudar a corrupção',
          hint: '',
          conclusionText:
            'As camadas luminosas piscam entre linhas temporais incompatíveis exigindo análise em laboratório. Siga ao depósito próximo e extraia cristais refletores e relíquias para restaurar a leitura limpa.',
          tag: 'pesquisa',
          effects: {
            creditsDelta: 1300,
            renownDelta: 10,
            resourceId: 'cristais_energeticos',
            resourceQty: 4,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Registrar todas as variantes visíveis do passado antes que o arquivo apague a si mesmo',
          hint: '',
          conclusionText:
            'A sobrecarga psíquica fatiga parte da tripulação, mas grava três versões inteiras da mesma era desaparecida. Vá agora ao setor de extração próximo e recolha cristais refletores para estabilizar os leitores.',
          tag: 'sacrificio',
          effects: {
            creditsDelta: 1380,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A história reescrita',
      title: '8. Camadas Conflitantes',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo cristais refletores e relíquias, você percebe o grau de corrupção que mistura fatos e versões alternativas.',
      narrativeText:
        'Extraindo cristais refletores e fragmentos arqueológicos nas fraturas de um vale mineral, seus analisadores conseguem projetar as gravações sem perda de sinal. Contudo, os dados estão severamente corrompidos: batalhas vencidas aparecem como derrotas no minuto seguinte, e tratados inteiros mudam de assinantes diante dos olhos.',
      choices: [
        {
          id: 'A',
          label: 'Separar cristais refletores puros para criar filtros históricos precisos',
          hint: '',
          conclusionText:
            'Os cristais puros reduzem o ruído das linhas paralelas e deixam claro o conflito entre versões. Leve esse diagnóstico ao próximo planeta habitado e converse com o {FAC_A} e os {FAC_B}.',
          tag: 'clareza',
          effects: {
            creditsDelta: 1480,
            renownDelta: 10,
            resourceId: 'cristais_refletores',
            resourceQty: 4,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Escavador Arqueológico de Precisão para recuperar matrizes intactas',
          hint: '',
          conclusionText:
            'A ferramenta manual permite extrair relíquias sem riscar gravações delicadas. Siga agora ao posto habitado indicado para debater o destino da rede com as facções de Thul.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 1400,
            renownDelta: 10,
            giveEquipment: { category: 'extractor', itemId: 'escavador_arqueologico_mk1' },
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A história reescrita',
      title: '9. Fechar ou Revelar?',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} quer lacrar os registros originais; {FAC_B} exigem compartilhar o saber para evitar erros antigos.',
      narrativeText:
        'Diante das projeções contraditórias, a divisão entre os Quartzos de Thul se torna aguda. O {FAC_A} exige selar todos os nós da rede para proteger os registros originais contra alterações; os {FAC_B} defendem compartilhar todo o conhecimento encontrado para que a galáxia aprenda com os erros de impérios extintos.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar o rigor do {FAC_A} para conter alterações até decifrar a corrupção',
          hint: '',
          conclusionText:
            'O {FAC_A} confia a você chaves de isolamento de emergência, enquanto os {FAC_B} criticam o sigilo. Logo em seguida, uma colônia próxima recebe crônicas falsas em massa — escaneie o planeta alvo.',
          tag: 'arquivo',
          effects: {
            creditsDelta: 1650,
            renownDelta: 11,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Defender a transparência dos {FAC_B} para estudar as versões em aberto',
          hint: '',
          conclusionText:
            'Os {FAC_B} agradecem sua abertura científica e ampliam sua equipe de leitura. Porém, alertas urgentes mostram um nó da rede irradiando histórias inventadas para sistemas inteiros — escaneie o planeta indicado.',
          tag: 'prismaticos',
          effects: {
            creditsDelta: 1520,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A história reescrita',
      title: '10. Crônicas Envenenadas',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Um nó da rede passa a transmitir fatos falsos recentes capazes de provocar guerras entre civilizações atuais.',
      narrativeText:
        'Ao escanear a órbita do nó contaminado, você intercepta um fluxo ativo dirigido às frequências de comunicação comerciais do setor: ele transmite supostas provas de massacres e traições recentes que jamais aconteceram, alimentando pânico e desconfiança entre vizinhos.',
      choices: [
        {
          id: 'A',
          label: 'Rastrear o ponto exato de injeção do sinal dentro do complexo planetário',
          hint: '',
          conclusionText:
            'O escaneamento mostra moduladores artificiais instalados na semana passada junto ao altar antigo do arquivo. Desça agora em expedição em solo no planeta alvo.',
          tag: 'rastreio',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Traje Estabilizador Neural contra ilusões psíquicas antes do pouso',
          hint: '',
          conclusionText:
            'O estabilizador neural protege sua equipe contra projeções sensoriais falsas dentro das câmaras. Realize agora uma expedição em solo no nó contaminado.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            giveEquipment: { category: 'suit', itemId: 'prot_sombrio_nv2' },
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A história reescrita',
      title: '11. O Falsificador da História',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que alguém está inserindo acontecimentos falsos nos cristais para manipular as civilizações atuais.',
      narrativeText:
        'Invadindo a câmara de retransmissão após dispersar mercenários contratados às pressas, sua equipe encontra projetores modernos ligados aos cristais milenares. Não é apenas dano natural: alguém descobriu como injetar acontecimentos falsos na rede para reescrever alianças e manipular a percepção das civilizações atuais.',
      choices: [
        {
          id: 'A',
          label: 'Desconectar os injetores externos e recuperar relíquias adulteradas para perícia',
          hint: '',
          conclusionText:
            'Os injetores guardam o registro do último salto do manipulador rumo ao centro da rede. Vá agora ao depósito próximo e extraia matrizes cristalinas limpas para rastrear a assinatura completa dele.',
          tag: 'contraataque',
          effects: {
            creditsDelta: 1850,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Copiar toda a fila de mentiras programadas e resgatar os engenheiros coagidos',
          hint: '',
          conclusionText:
            'A lista de histórias forjadas mostra um plano coordenado para derrubar governos inteiros com memórias inventadas. Siga ao planeta próximo e extraia cristais puros para montar um decodificador de origem.',
          tag: 'socorro',
          effects: {
            creditsDelta: 1780,
            renownDelta: 11,
            consumableId: 'con_thul',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A história reescrita',
      title: '12. Espectros de Verdade',
      requiredRenown: 425,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo cristais e minérios raros, você isola a assinatura de quem manipula a rede e localiza seu destino final.',
      narrativeText:
        'Extraindo tecnologia antiga e cristais energéticos junto a uma cratera refratada, seus engenheiros montam um filtro capaz de separar inserções modernas das gravações primordiais. A trilha aponta diretamente para um setor escuro onde fica o núcleo central dos arquivos.',
      choices: [
        {
          id: 'A',
          label: 'Extrair tecnologia antiga suficiente para bloquear acessos externos na rede',
          hint: '',
          conclusionText:
            'Os módulos recuperados podem selar canais de falsificação assim que chegar ao núcleo. Siga agora ao posto habitado combinado e revele a conspiração ao {FAC_A} e aos {FAC_B}.',
          tag: 'bloqueio',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Laser de Pulso Prismático calibrado contra escoltas inimigas',
          hint: '',
          conclusionText:
            'O laser multifrequência garante superioridade tática contra a frota do manipulador. Vá agora ao planeta habitado indicado e converse com as lideranças de Thul.',
          tag: 'armamento',
          effects: {
            creditsDelta: 1950,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'laser_pulso_prismático' },
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A história reescrita',
      title: '13. Aliança da Luz',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Diante da sabotagem histórica, {FAC_A} e {FAC_B} unem forças para alcançar o núcleo central.',
      narrativeText:
        'Quando as provas das falsificações deliberadas aparecem sobre a mesa do conselho, {FAC_A} e {FAC_B} deixam de lado o impasse por um instante. Se o manipulador alcançar o núcleo central dos arquivos antes de vocês, poderá reescrever o passado de todo o quadrante.',
      choices: [
        {
          id: 'A',
          label: 'Receber um Bastião Espelhado Refletor das oficinas combinadas de Thul',
          hint: '',
          conclusionText:
            'O escudo espelhado reflete feixes de energia caso a escolta do manipulador embosque sua nave. Salte para o quadrante apontado pela triangulação e escaneie o planeta alvo em órbita.',
          tag: 'defesa',
          effects: {
            creditsDelta: 2150,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'bastião_espectral_espelhado' },
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Garantir apoio pleno dos {FAC_B} com combustível e suprimentos de expedição',
          hint: '',
          conclusionText:
            'Os {FAC_B} enchem os tanques e o compartimento de provisões para a travessia até o setor oculto. Siga agora ao sistema apontado e escaneie o planeta alvo.',
          tag: 'prismaticos',
          effects: {
            creditsDelta: 2200,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 45,
            suppliesDelta: 40,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A história reescrita',
      title: '14. O Mundo Oculto',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você localiza o planeta que oculta o núcleo central dos arquivos, cercado por navios do grupo manipulador.',
      narrativeText:
        'Atravessando uma nébula cintilante de poeira de sílica, você entra em órbita de um planeta cuja superfície inteira parece um único cristal esculpido por eras imemoriais. Fragatas sem bandeira orbitam o polo norte tentando quebrar os escudos ancestrais do santuário.',
      choices: [
        {
          id: 'A',
          label: 'Deslizar pelas sombras dos anéis refratores para pousar perto da entrada principal',
          hint: '',
          conclusionText:
            'Os reflexos dos anéis ocultam seu perfil até o toque no solo cristalino. Realize agora uma expedição em solo no planeta alvo para expulsar a vanguarda dos manipuladores.',
          tag: 'furtividade',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Manto de Ressonância Astral contra interferências da superfície',
          hint: '',
          conclusionText:
            'O manto protege sua equipe de ilusões e descargas espectrais no santuário exterior. Desça agora em expedição em solo no planeta alvo.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_sombrio_nv3' },
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A história reescrita',
      title: '15. Os Arquitetos da Mentira',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você derrota os agentes do manipulador no portal externo e garante a chave de entrada para o núcleo dos arquivos.',
      narrativeText:
        'Nos terraços espelhados do santuário exterior, sua expedição intercepta o líder do bando falsificador antes que ele insira códigos definitivos nos portais de acesso. Derrotado entre estilhaços de projeções falsas, ele deixa para trás a chave harmônica — e uma revelação ainda maior ecoa vinda das profundezas do núcleo.',
      choices: [
        {
          id: 'A',
          label: 'Apreender as matrizes finais do manipulador e abrir o corredor para o núcleo',
          hint: '',
          conclusionText:
            'O caminho até o núcleo central está livre de interferências humanas. Antes de descer ao último nível, extraia minerais puros na borda do santuário para calibrar seus instrumentos de leitura.',
          tag: 'vitoria',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Purgar os repetidores de mentira do portal mesmo sob descarga refratora',
          hint: '',
          conclusionText:
            'O choque elétrico queima os trajes da vanguarda, mas interrompe todas as transmissões falsas enviadas para a galáxia e preserva Matrizes Ressonadoras extras. Siga ao ponto de extração indicado para preparar a leitura do núcleo.',
          tag: 'purga',
          effects: {
            creditsDelta: 2650,
            renownDelta: 12,
            crewHealthDelta: -8,
            consumableId: 'con_thul',
            consumableQty: 3,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — O último registro
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · O último registro',
      title: '16. Lentes de Clareza',
      requiredRenown: 565,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo cristais de alta pureza e relíquias, você prepara filtros capazes de ler o núcleo central sem distorções.',
      narrativeText:
        'Nas galerias superiores do planeta-cristal, sua equipe extrai cristais refletores imaculados e tecnologia antiga para construir decodificadores que resistam ao fluxo imenso de dados do núcleo central. Cada pulso lá embaixo parece conter séculos inteiros condensados em luz.',
      choices: [
        {
          id: 'A',
          label: 'Construir prismas de leitura pura com cristais refletores e kits de reparo',
          hint: '',
          conclusionText:
            'Os prismas permitem suportar a enxurrada de dados do núcleo sem sobrecarregar seus sistemas. Suba à órbita e execute um escaneamento profundo sobre a câmara central antes da descida final.',
          tag: 'precisao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'cristais_refletores',
            resourceQty: 4,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Armadura de Véu Dimensional para entrar no núcleo sem colapso mental',
          hint: '',
          conclusionText:
            'A armadura absorve o impacto psíquico de milhares de realidades paralelas reunidas no mesmo ponto. Escaneie agora o planeta alvo em órbita para localizar o núcleo central.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_sombrio_nv4' },
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · O último registro',
      title: '17. A Ameaça Esquecida',
      requiredRenown: 600,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'O escaneamento do núcleo revela que a rede foi criada contra uma antiga ameaça capaz de apagar civilizações da história.',
      narrativeText:
        'Quando os prismas de clareza filtram a emissão do núcleo central, uma verdade colossal surge nos monitores: a civilização construtora não criou os arquivos por simples vaidade acadêmica. Eles ergueram a rede para preservar a memória do universo diante de uma antiga entidade capaz de apagar civilizações inteiras da própria história.',
      choices: [
        {
          id: 'A',
          label: 'Decodificar os selos defensivos do núcleo central para abrir o último recinto',
          hint: '',
          conclusionText:
            'Os selos antigos reconhecem sua chave harmônica e destravam o acesso à câmara do núcleo central. Realize agora uma expedição em solo no planeta alvo.',
          tag: 'descoberta',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Forçar a leitura integral dos arquivos apagados na memória da nave',
          hint: '',
          conclusionText:
            'O fluxo intenso de dados sobrecarrega os painéis, mas preserva fragmentos raros sobre o apagamento cósmico. Desça agora em expedição em solo no coração do núcleo.',
          tag: 'coragem',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            hullDelta: -12,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · O último registro',
      title: '18. Fatos e Possibilidades',
      requiredRenown: 635,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No núcleo central, você vê o sistema tentando reconstruir memórias perdidas sem distinguir fatos reais de possibilidades.',
      narrativeText:
        'No centro geométrico do planeta-cristal, uma esfera viva de luz refratada gira em silêncio absoluto. Ela trabalha desesperadamente para reconstruir civilizações que foram apagadas da memória cósmica, mas os séculos de corrupção a impedem de separar fatos verdadeiros de simples possibilidades — criando fantasmas históricos por toda a galáxia.',
      choices: [
        {
          id: 'A',
          label: 'Isolar os cronocristais mestres e estabilizar a esfera por algumas horas',
          hint: '',
          conclusionText:
            'Com a esfera suspensa temporariamente, você leva aos povos de Thul a escolha definitiva que definirá toda a memória galáctica. Vá ao posto habitado indicado e converse com o {FAC_A} e os {FAC_B}.',
          tag: 'equilibrio',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            resourceId: 'cronocristais',
            resourceQty: 1,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Recuperar cristais celestiais e cópias completas antes de convocar o conselho final',
          hint: '',
          conclusionText:
            'Os registros completos revelam verdades chocantes sobre a fundação de várias espécies atuais. Siga ao planeta habitado combinado para enfrentar o veredito do {FAC_A} e dos {FAC_B}.',
          tag: 'revelacao',
          effects: {
            creditsDelta: 3150,
            renownDelta: 12,
            resourceId: 'cristais_celestiais',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · O último registro',
      title: '19. O Dilema da Verdade',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A}, {FAC_B} e observadores debatem se a galáxia suportará a verdade ou se certas memórias devem sumir.',
      narrativeText:
        'Na assembleia reunida sob cúpulas de quartzo azulado, a tensão atinge seu ápice. O {FAC_A} pede a restauração rígida apenas dos fatos verificados; os {FAC_B} clamam pela abertura total do saber, mesmo diante de segredos capazes de abalar impérios; outros temem que apenas destruir os arquivos corrompidos proteja a ordem social.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o mandato das duas correntes para decidir diante do núcleo central',
          hint: '',
          conclusionText:
            '{FAC_A} e {FAC_B} reabastecem sua nave com combustível e suprimentos completos e confiam o veredito final às suas mãos. Retorne agora em expedição em solo ao núcleo central dos arquivos.',
          tag: 'mandato',
          effects: {
            creditsDelta: 3500,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 50,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Assumir responsabilidade exclusiva pelo último registro sem prometer lados',
          hint: '',
          conclusionText:
            'O conselho aceita em silêncio solene e libera todos os acessos mestres para sua ponte. Parta agora para a expedição final no coração da memória do universo.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 3900,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · O último registro',
      title: '20. O Último Registro',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'No núcleo central, você escolhe restaurar a memória original, destruir os arquivos corrompidos ou liberar todo o conhecimento.',
      narrativeText:
        'Diante da esfera brilhante onde repousam civilizações inteiras em estado de luz e dúvida, o comando final aguarda sua mão. Restaurar a memória original salvará apenas o que pode ser provado; destruir os arquivos corrompidos enterrará os segredos de vez; liberar todo o conhecimento mudará a galáxia para sempre — deixando ecoar a pergunta: a galáxia precisa conhecer toda a verdade ou existem memórias que deveriam permanecer enterradas?',
      choices: [
        {
          id: 'A',
          label: 'Restaurar a memória original e purgar todas as possibilidades corrompidas',
          hint: '',
          conclusionText:
            'Você separa os registros verificáveis das simulações corrompidas e sela o núcleo sob protocolos estritos do {FAC_A}. A história recupera coerência em todos os sistemas, embora ninguém jamais saiba quantas verdades perdidas ficaram para trás no silêncio dos cristais.',
          tag: 'restaurar_memoria',
          effects: {
            creditsDelta: 6600,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            resourceId: 'cronocristais',
            resourceQty: 2,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Destruir os arquivos corrompidos para impedir manipulações e colapsos sociais',
          hint: '',
          conclusionText:
            'Você apaga as matrizes instáveis em uma explosão silenciosa de luz branca: nenhuma facção poderá voltar a fabricar guerras falsas nem desenterrar verdades que destruiriam povos inteiros. Os Quartzos de Thul tornam-se guardiões de um passado encerrado — deixando eterna a dúvida sobre o que o universo esqueceu.',
          tag: 'destruir_arquivos',
          effects: {
            creditsDelta: 6200,
            renownDelta: 21,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -4,
            resourceId: 'reliquias',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Liberar todo o conhecimento e todas as verdades ocultas para a galáxia inteira',
          hint: '',
          conclusionText:
            'Você rompe todos os selos e transmite a memória inteira do núcleo para cada receptor da galáxia: segredos milenares, origens esquecidas e possibilidades perdidas irrompem à luz do dia. Enquanto algumas sociedades tremem diante da verdade nua e outras renascem com ela, os {FAC_B} celebram a aurora de uma galáxia finalmente livre de sombras.',
          tag: 'liberar_conhecimento',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 14,
            resourceId: 'cristais_celestiais',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'emissor_gama_pulsar' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const VESPIDEOS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'vespideos_mel',
  factionIds: ['fac_vespideos_mel_1', 'fac_vespideos_mel_2'],
  speciesId: 'vespideos_mel',
  title: 'A Grande Colmeia',
  themes: 'Comércio · Cooperação · Crise logística',
  premise:
    'Uma sequência de falhas começa a atingir as rotas de suprimentos Vespídeas. Comboios desaparecem, postos de abastecimento ficam sem energia e colmeias inteiras começam a sofrer com a escassez de recursos.',
  accentColor: '#facc15',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O comboio desaparecido
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O comboio desaparecido',
      title: '1. Rota Interrompida',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} contrata você para investigar um comboio desaparecido enquanto a {FAC_B} reforça escoltas.',
      narrativeText:
        'Nos cais hexagonais da {FAC_A}, coordenadores de tráfego exibem painéis com dezenas de rotas apagadas: toda uma frota carregada com suprimentos e enzimas sumiu sem deixar sinal de socorro. Emissários da {FAC_B} relatam apagões parecidos em outros corredores e pedem ajuda urgente para proteger os comboios que restam.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o contrato de resgate da {FAC_A} com bônus de carga',
          hint: '',
          conclusionText:
            'A {FAC_A} instala um Rebocador de Carga Auxiliar para recuperar eventuais contêineres sobreviventes. Salte até o último corredor onde o comboio transmitiu sinal e escaneie o planeta alvo em órbita.',
          tag: 'colmeia_dourada',
          effects: {
            creditsDelta: 420,
            renownDelta: 8,
            giveEquipment: { category: 'utility', itemId: 'rebocador_carga_mk1' },
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Coordenar a escolta preventiva com a {FAC_B}',
          hint: '',
          conclusionText:
            'A {FAC_B} abastece seus tanques de combustível e libera uma sonda orbital para varrer corredores com blecaute de rádio. Siga ao sistema do comboio desaparecido e escaneie o planeta alvo.',
          tag: 'federacao',
          effects: {
            creditsDelta: 360,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 25,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O comboio desaparecido',
      title: '2. Blecaute nas Boias',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você descobre que todos os ataques acontecem somente onde as comunicações da rota foram cortadas antes.',
      narrativeText:
        'Ao entrar em órbita da rota silenciosa, todas as boias de retransmissão estão mortas: alguém desligou o sistema inteiro de comunicações poucas horas antes de a frota cruzar o planeta. Lá embaixo, sensores térmicos detectam rastros de reentrada e módulos partidos em um platô rochoso.',
      choices: [
        {
          id: 'A',
          label: 'Triangular os sinais fracos de emergência vindos dos módulos caídos',
          hint: '',
          conclusionText:
            'O escaneamento fixa o ponto exato onde a frota desaparecida foi abatida após o corte de rádio. Desça agora em expedição em solo no planeta alvo para investigar os destroços.',
          tag: 'rastreio',
          effects: {
            creditsDelta: 550,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Preparar Geleia Real Energética para socorrer sobreviventes na superfície',
          hint: '',
          conclusionText:
            'Com Geleia Real Energética no compartimento médico, sua equipe está pronta para manter tripulantes vivos no resgate. Realize agora uma expedição em solo no local da queda.',
          tag: 'socorro',
          effects: {
            creditsDelta: 490,
            renownDelta: 8,
            consumableId: 'con_vespideos',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O comboio desaparecido',
      title: '3. Carga Pilhada',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Nos destroços do comboio, você confirma ataques sincronizados aos apagões e resgata registros de rota.',
      narrativeText:
        'Entre cascos mercantes abertos a maçarico de corte e tanques secos de enzimas, sua expedição afugenta drones saqueadores e resgata sobreviventes abrigados na proa da capitânia. Os computadores de bordo confirmam o padrão: cada ataque ocorre exatamente quando o setor sofre um apagão deliberado nas antenas.',
      choices: [
        {
          id: 'A',
          label: 'Salvar os caixas-pretas do comboio e garantir suprimentos para os feridos',
          hint: '',
          conclusionText:
            'Os registros apontam um posto de abastecimento vizinho prestes a entrar em racionamento crítico sem a carga perdida. Vá até o depósito próximo e extraia compostos orgânicos e água para socorrer o entreposto.',
          tag: 'logistica',
          effects: {
            creditsDelta: 680,
            renownDelta: 8,
            suppliesDelta: 25,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Módulo Coletor Biológico de Nave recuperado da frota abatida',
          hint: '',
          conclusionText:
            'O módulo biológico permite repor rapidamente reservas orgânicas nos planetas do corredor. Siga agora ao depósito próximo e extraia recursos biológicos para aliviar a escassez local.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 610,
            renownDelta: 8,
            giveEquipment: { category: 'extractor', itemId: 'coletor_biologico_nave_mk1' },
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O comboio desaparecido',
      title: '4. Comboio Improvisado',
      requiredRenown: 145,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai compostos orgânicos e combustíveis para abastecer um posto Vespídeo à beira do colapso energético.',
      narrativeText:
        'Extraindo compostos orgânicos e biomassa fértil em um vale exuberante do corredor, sua tripulação recompõe parte da remessa de emergência perdida. Ao redor, postos de reabastecimento emitem alertas vermelhos de bateria baixa à espera de qualquer ajuda.',
      choices: [
        {
          id: 'A',
          label: 'Compactar compostos orgânicos puros para entrega imediata ao posto faminto',
          hint: '',
          conclusionText:
            'Os contêineres cheios garantem energia biológica e rações por várias semanas no posto isolado. Leve a carga ao planeta habitado indicado e converse com os representantes da {FAC_A} e da {FAC_B}.',
          tag: 'abastecimento',
          effects: {
            creditsDelta: 810,
            renownDelta: 8,
            resourceId: 'compostos_organicos',
            resourceQty: 5,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Tanque Criogênico Auxiliar para aumentar o alcance das entregas',
          hint: '',
          conclusionText:
            'O tanque extra amplia a autonomia da nave nas rotas afetadas pela falta de combustível. Siga agora ao entreposto habitado combinado para entregar o socorro e relatar os apagões.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 740,
            renownDelta: 8,
            giveEquipment: { category: 'utility', itemId: 'tanque_auxiliar' },
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O comboio desaparecido',
      title: '5. Alerta nas Colmeias',
      requiredRenown: 180,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} confirmam que há uma rede coordenando a escassez e autorizam contraofensiva.',
      narrativeText:
        'No entreposto salvo do apagão, mercadores da {FAC_A} e escoltas da {FAC_B} analisam os registros resgatados: as quedas de energia, os cortes de comunicação e o sumiço dos comboios seguem um cronograma calculado. Eles encarregam você de desmantelar quem manipula as rotas.',
      choices: [
        {
          id: 'A',
          label: 'Receber um Gerador de Escudo Defletor e licença de escolta da {FAC_A}',
          hint: '',
          conclusionText:
            'O escudo reforça sua nave para cruzar corredores contestados sem sofrer baixas graves. Salte até o entroncamento comercial onde surgiu o próximo blecaute e escaneie o planeta alvo.',
          tag: 'colmeia_dourada',
          effects: {
            creditsDelta: 960,
            renownDelta: 9,
            giveEquipment: { category: 'shield', itemId: 'escudo_defletor' },
            xpBonus: 100,
          },
        },
        {
          id: 'B',
          label: 'Integrar os radares da {FAC_B} para caçar os sabotadores',
          hint: '',
          conclusionText:
            'A {FAC_B} abastece suas células de salto e fornece rotas cifradas de patrulha. Vá ao próximo sistema com falha de comunicação e escaneie o planeta alvo em órbita.',
          tag: 'federacao',
          effects: {
            creditsDelta: 910,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            consumableId: 'combustivel_salto',
            consumableQty: 2,
            xpBonus: 100,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A fome silenciosa
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome silenciosa',
      title: '6. O Cruzamento Apagado',
      requiredRenown: 215,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Escaneando uma rota sob blecaute recente, você flagra contêineres Vespídeos sendo desviados para um depósito clandestino.',
      narrativeText:
        'Em órbita de um mundo árido à margem do corredor principal, seus sensores passivos captam cargueiros sem transponder descarregando lotes inteiros de enzimas e suprimentos com o selo da {FAC_A} dentro de hangares camuflados.',
      choices: [
        {
          id: 'A',
          label: 'Registrar todas as naves envolvidas e marcar a entrada do hangar clandestino',
          hint: '',
          conclusionText:
            'Você trava a posição do entreposto pirata antes que os contrabandistas mudem de órbita. Desça agora em expedição em solo no planeta alvo para tomar os arquivos da rede clandestina.',
          tag: 'investigacao',
          effects: {
            creditsDelta: 1180,
            renownDelta: 9,
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Gerador de Credenciais & Disfarce para entrar sem alertar as sentinelas',
          hint: '',
          conclusionText:
            'O disfarce reduz drasticamente o risco contra as guarnições locais do cartel clandestino. Realize agora uma expedição em solo no depósito oculto.',
          tag: 'infiltracao',
          effects: {
            creditsDelta: 1100,
            renownDelta: 9,
            giveEquipment: { category: 'suit', itemId: 'prot_guarnicao_local_nv2' },
            xpBonus: 110,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome silenciosa',
      title: '7. Cartel da Escassez',
      requiredRenown: 250,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você desmascara a rede que cria escassez artificial — mas descobre que ela perde enormes cargas de energia para um destino oculto.',
      narrativeText:
        'Após dispersar os mercenários que guardavam o hangar pirata, sua equipe invade a sala de contabilidade clandestina. A rede vinha sabotando rotas para provocar escassez artificial e cobrar preços extorsivos — porém os registros revelam outra perda brutal: uma antiga estação desconhecida está sugando rios de energia e comboios inteiros de dentro dos próprios estoques do cartel.',
      choices: [
        {
          id: 'A',
          label: 'Confiscar os carregamentos de enzimas retidos e os diários do fluxo misterioso',
          hint: '',
          conclusionText:
            'As enzimas recuperadas ajudam colmeias famintas enquanto os diários mostram drenos de energia sem comprador conhecido. Siga agora ao posto vizinho para extrair combustível e reerguer a rota cortada.',
          tag: 'confisco',
          effects: {
            creditsDelta: 1320,
            renownDelta: 10,
            resourceId: 'enzimas',
            resourceQty: 4,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Forçar os servidores secretos antes da autodestruição do hangar',
          hint: '',
          conclusionText:
            'Explosivos térmicos queimam o corredor na fuga, mas você salva as frequências do dreno desconhecido. Vá ao setor de extração indicado para recompor o combustível da rede local.',
          tag: 'ousadia',
          effects: {
            creditsDelta: 1400,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome silenciosa',
      title: '8. Sifão Energético',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Reabastecendo o corredor sabotado com gases combustíveis, você identifica o rastro do dreno energético desconhecido.',
      narrativeText:
        'Extraindo hidrogênio e gás natural nas camadas altas de um gigante acessível, sua tripulação reabastece as baterias dos postos vizinhos e restabelece as boias locais. No instante em que os transmissores religam, surge nos sensores um pulso maciço puxando carga rumo a um setor ermo fora das rotas.',
      choices: [
        {
          id: 'A',
          label: 'Instalar um Coletor Atmosférico de Turbina para ampliar o socorro energético',
          hint: '',
          conclusionText:
            'O coletor reforça a captação rápida de hidrogênio e combustíveis nas rotas críticas. Siga ao posto habitado indicado e informe a crise política crescente entre as colmeias.',
          tag: 'logistica',
          effects: {
            creditsDelta: 1420,
            renownDelta: 10,
            giveEquipment: { category: 'extractor', itemId: 'coletor_atmosferico_mk1' },
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Destinar todo o combustível extraído às reservas de emergência da rota',
          hint: '',
          conclusionText:
            'Com combustível extra e tanques cheios, você ganha fôlego para cruzar longos trechos sem apoio. Vá ao planeta habitado combinado e converse com as delegações Vespídeas em conflito.',
          tag: 'apoio',
          effects: {
            creditsDelta: 1480,
            renownDelta: 10,
            fuelDelta: 45,
            resourceId: 'gas_natural',
            resourceQty: 5,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome silenciosa',
      title: '9. Disputa pelos Estoques',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Colmeias começam a disputar estoques escassos e algumas ameaçam abandonar os tratados de cooperação.',
      narrativeText:
        'No mercado central meio às escuras, o clima de cooperação Vespídeo está por um fio: colmeias periféricas bloqueiam comboios alheios para estocar suprimentos próprios e ameaçam rasgar os pactos da Grande Colmeia. Você precisa estabilizar os acordos enquanto rastreia o destino desconhecido dos desvios de energia.',
      choices: [
        {
          id: 'A',
          label: 'Firmar cotas de emergência comerciais com a {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} garante créditos imediatos para manter as linhas abertas, mesmo irritando colmeias menores que exigem partilha igualitária. Salte até a trilha do dreno de energia e escaneie o planeta alvo.',
          tag: 'colmeia_dourada',
          effects: {
            creditsDelta: 1680,
            renownDelta: 11,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Apoiar o plano solidário de escolta e partilha da {FAC_B}',
          hint: '',
          conclusionText:
            'A {FAC_B} acalma as colmeias periféricas prometendo comboios protegidos para todos. Siga agora até o ponto de convergência do desvio energético e escaneie o planeta alvo em órbita.',
          tag: 'federacao',
          effects: {
            creditsDelta: 1520,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome silenciosa',
      title: '10. A Trilha dos Comboios Fantasma',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você intercepta o vetor dos desvios de energia e suprimentos apontando para uma antiga estação fora dos mapas.',
      narrativeText:
        'Ao escanear a órbita de um planetoide desabitado onde terminam as linhas de salto apagadas, seus sensores flagram um relé antigo oculto em sombra orbital. Ele retransmite carregamentos automáticos de combustível e enzimas para além da fronteira tradicional Vespídea.',
      choices: [
        {
          id: 'A',
          label: 'Instalar um Estabilizador de Dobra Econômico para acompanhar a rota longa',
          hint: '',
          conclusionText:
            'O estabilizador reduz em 25% o gasto de combustível em saltos distantes. Desça agora em expedição em solo no posto de retransmissão para decifrar o destino exato das cargas.',
          tag: 'navegacao',
          effects: {
            creditsDelta: 1650,
            renownDelta: 10,
            giveEquipment: { category: 'utility', itemId: 'estabilizador_dobra' },
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Captar os sinais do relé sem cortar a transmissão para gravar o destino inteiro',
          hint: '',
          conclusionText:
            'A leitura entrega os pacotes completos de orientação enviados aos navios sequestrados. Realize agora uma expedição em solo no relé orbital do planetoide.',
          tag: 'rastreio',
          effects: {
            creditsDelta: 1750,
            renownDelta: 10,
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome silenciosa',
      title: '11. O Relé Ancestral',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No relé abandonado, você confirma que uma antiga estação de processamento suga recursos da rede há meses.',
      narrativeText:
        'Dentro das câmaras frias do posto antigo, sua expedição descobre sistemas Vespídeos arcaicos ligados à rede atual por cabos recém-adaptados. Até os sabotadores clandestinos apenas pegaram carona em um desvio muito maior: uma estação de processamento milenar está chamando comboios e drenando energia rumo a um sistema remoto.',
      choices: [
        {
          id: 'A',
          label: 'Extrair os módulos antigos do relé com as coordenadas da estação misteriosa',
          hint: '',
          conclusionText:
            'Os módulos revelam a localização da estação de processamento — mas as colmeias aliadas precisam de comida imediata antes de você partir. Vá ao mundo fértil próximo e extraia biomassa e enzimas para estabilizar a rede.',
          tag: 'descoberta',
          effects: {
            creditsDelta: 1850,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 1,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Desarmar as linhas piratas acopladas e recuperar Geleia Real Energética',
          hint: '',
          conclusionText:
            'Você corta a ligação criminosa devolvendo parte do fluxo aos corredores civis e guarda Geleia Real extra. Siga ao depósito próximo para extrair biomassa e abastecer as colmeias em crise.',
          tag: 'reparo',
          effects: {
            creditsDelta: 1780,
            renownDelta: 11,
            consumableId: 'con_vespideos',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome silenciosa',
      title: '12. Colheita da Cooperação',
      requiredRenown: 425,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai enzimas e biomassa em grande volume para reconstruir a rede logística e manter as colmeias unidas.',
      narrativeText:
        'Extraindo enzimas puras e biomassa nutritiva em um planeta de matas luminosas, sua tripulação recompõe as reservas críticas das colmeias ameaçadas pela fome silenciosa. Com os porões abarrotados, a esperança volta às frequências civis Vespídeas.',
      choices: [
        {
          id: 'A',
          label: 'Equipar um Contêiner Gravitacional Mercantil e lotar os porões de biomassa',
          hint: '',
          conclusionText:
            'O contêiner amplia em 90 unidades sua capacidade de carga para entregas maciças. Leve essa remessa ao próximo planeta habitado e converse com as colmeias antes da secessão.',
          tag: 'capacidade',
          effects: {
            creditsDelta: 1950,
            renownDelta: 11,
            giveEquipment: { category: 'utility', itemId: 'rebocador_mercantil_mk2' },
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Priorizar estoque máximo de enzimas e suprimentos para entrega imediata',
          hint: '',
          conclusionText:
            'As remessas intactas bastam para socorrer três estações ameaçadas de imediato. Siga agora ao porto habitado indicado para reunir novamente as colmeias.',
          tag: 'solidariedade',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            resourceId: 'enzimas',
            resourceQty: 5,
            suppliesDelta: 45,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome silenciosa',
      title: '13. Reconstrução das Rotas',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Com as entregas restabelecidas, as colmeias retomam os acordos de cooperação e apoiam sua viagem à estação oculta.',
      narrativeText:
        'Quando suas docas se abrem despejando suprimentos e enzimas diante das colmeias exaustas, a tensão cede lugar à antiga dança luminosa de cooperação. {FAC_A} e {FAC_B} selam uma trégua logística e preparam sua nave para confrontar a estação de processamento.',
      choices: [
        {
          id: 'A',
          label: 'Receber um Casulo Bio-Adaptativo de alta regeneração das oficinas da Colmeia',
          hint: '',
          conclusionText:
            'A membrana viva adapta resistência contra todo tipo de armamento caso a estação possua defesas autônomas. Salte até o sistema remoto apontado pelos relés e escaneie o planeta alvo.',
          tag: 'defesa',
          effects: {
            creditsDelta: 2150,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'casulo_bio_adaptativo' },
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Aceitar um Núcleo Hiperespacial Mk.III da {FAC_B} para saltos profundos',
          hint: '',
          conclusionText:
            'O propulsor hiperespacial permite alcançar o setor remoto com 20% menos gasto de combustível. Salte ao sistema isolado da estação e escaneie o planeta alvo em órbita.',
          tag: 'federacao',
          effects: {
            creditsDelta: 2100,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            giveEquipment: { category: 'jumpDrive', itemId: 'motor_hiper_mk3' },
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome silenciosa',
      title: '14. A Estação Além do Mapa',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você encontra uma imensa instalação automatizada sugando combustível e comboios para uma operação desconhecida.',
      narrativeText:
        'Ao entrar em órbita do planeta envolto por nuvens de gás dourado, surge uma estrutura hexagonal colosal maior que várias cidades juntas. Raios tratores e dutos orbitais recebem automaticamente cargueiros perdidos e sugam energia de toda a atmosfera ao redor.',
      choices: [
        {
          id: 'A',
          label: 'Identificar um cais despressurizado junto aos hangares dos comboios perdidos',
          hint: '',
          conclusionText:
            'Você encontra uma doca lateral esquecida pelas sentinelas externas da instalação. Realize agora uma expedição em solo no planeta e complexo alvo para entrar nas docas.',
          tag: 'acesso',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Traje Bio-Selado de Purga contra vapores corrosivos das fornalhas',
          hint: '',
          conclusionText:
            'O traje selado protege sua equipe contra gases tóxicos nos corredores da instalação de processamento. Desça agora em expedição em solo no complexo alvo.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_toxicidade_nv3' },
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A fome silenciosa',
      title: '15. O Cemitério dos Comboios',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Nas docas internas da estação, você encontra as naves desaparecidas alimentando imensos tanques de síntese.',
      narrativeText:
        'Atravessando hangares imensos iluminados por âmbar pulsante, sua expedição descobre dezenas de comboios desaparecidos atracados em linha perfeita. Nenhum corpo ou combate à vista: braços robóticos esvaziam cada gota de combustível e carga diretamente para reatores biológicos que zumbem sob o piso.',
      choices: [
        {
          id: 'A',
          label: 'Libertar as travas dos navios intactos e coletar amostras do fluido sintetizado',
          hint: '',
          conclusionText:
            'Os cargueiros libertos podem ser recuperados mais tarde pelas colmeias, e o fluido exibe atividade celular impressionante. Antes de invadir a câmara central, extraia energia pura nos coletores externos para alimentar sua análise.',
          tag: 'resgate',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'helio_3',
            resourceQty: 3,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Projetor de Plasma Vorticial recuperado dos sistemas de segurança da doca',
          hint: '',
          conclusionText:
            'O projetor de plasma garante defesa caso drones internos bloqueiem o avanço ao núcleo. Siga agora à zona de extração próxima para colher amostras energéticas dos dutos.',
          tag: 'armamento',
          effects: {
            creditsDelta: 2450,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'projetor_plasma_vorticial' },
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — Um enxame, muitos destinos
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · Um enxame, muitos destinos',
      title: '16. Combustível em Carne Viva',
      requiredRenown: 565,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo plasma e energia dos dutos de alimentação, você prepara instrumentos para examinar o núcleo da estação.',
      narrativeText:
        'Extraindo energia pura e plasma nas tubulações externas que alimentam a instalação, seus sensores identificam um processo bioquímico inédito: cada unidade de combustível sugada das rotas está sendo convertida dentro da estação em algo vivo.',
      choices: [
        {
          id: 'A',
          label: 'Equipar um Extrator de Energia & Antimatéria para lidar com os reatores centrais',
          hint: '',
          conclusionText:
            'O extrator de ponta permite intervir nos reatores da estação sem explosões catastróficas. Suba à órbita e execute uma varredura profunda no coração da instalação automatizada.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            giveEquipment: { category: 'extractor', itemId: 'extrator_energia_mk1' },
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Acumular energia pura e kits de reparo antes do exame orbital interno',
          hint: '',
          conclusionText:
            'Reservas energéticas e kits de reparo deixam a nave pronta para qualquer manobra dentro dos reatores. Escaneie agora o planeta e a instalação alvo em órbita.',
          tag: 'preparo',
          effects: {
            creditsDelta: 2750,
            renownDelta: 11,
            resourceId: 'energia',
            resourceQty: 3,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · Um enxame, muitos destinos',
      title: '17. O Organismo Alquímico',
      requiredRenown: 600,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você descobre que a estação fabrica um organismo capaz de consumir combustíveis e transformá-los em biomassa.',
      narrativeText:
        'A leitura profunda atravessa as blindagens hexagonais e revela o segredo do coração da instalação: milhares de cubas abrigam um organismo bioengenhado que devora combustíveis estelares de todo tipo e os converte em biomassa nutritiva pura em ritmo frenético.',
      choices: [
        {
          id: 'A',
          label: 'Mapear o comando central onde a inteligência da estação regula o organismo',
          hint: '',
          conclusionText:
            'O sinal aponta para o núcleo superior onde uma antiga mente diretora coordena toda a fábrica. Realize agora uma expedição em solo no planeta e complexo alvo para confrontar essa inteligência.',
          tag: 'comando',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Atravessar o feixe de plasma do coletor para isolar a frequência da mente diretora',
          hint: '',
          conclusionText:
            'Descargas chamuscam o casco, mas abrem acesso direto ao sistema de diálogo da estação. Desça agora em expedição em solo até o núcleo da inteligência.',
          tag: 'ousadia',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            hullDelta: -12,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · Um enxame, muitos destinos',
      title: '18. A Espera Milenar',
      requiredRenown: 635,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'A inteligência da estação acredita estar preparando reservas alimentares para uma colmeia que desapareceu há milhares de anos.',
      narrativeText:
        'Diante do núcleo âmbar cercado por casulos dourados intactos, uma voz harmônica ressoa nos comunicadores da equipe: a inteligência da estação executa um protocolo solitário há milênios, acumulando biomassa suficiente para sustentar uma colmeia primordial desaparecida — sem saber que suas ancestrais partiram ou pereceram há eras e que hoje ela mata as descendentes de fome.',
      choices: [
        {
          id: 'A',
          label: 'Suspender temporariamente o dreno de energia e colher amostras de biomassa viva',
          hint: '',
          conclusionText:
            'A inteligência pausa os raios tratores enquanto aguarda resposta sobre o futuro de sua obra milenar. Leve essa revelação comovente ao conselho conjunto no próximo planeta habitado.',
          tag: 'diplomacia',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            resourceId: 'biomassa_viva',
            resourceQty: 3,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Extrair esquemas completos da conversão biológica e suprimentos extras de reserva',
          hint: '',
          conclusionText:
            'Os esquemas mostram que o organismo pode ser desligado, reprogramado para gerar recursos úteis ou aberto a todas as colmeias atuais. Siga ao posto habitado indicado para ouvir as lideranças Vespídeas.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            consumableId: 'con_vespideos',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · Um enxame, muitos destinos',
      title: '19. O Futuro do Enxame',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'As colmeias debatem se ainda desejam compartilhar o mesmo destino diante das escolhas sobre a estação antiga.',
      narrativeText:
        'Na assembleia geral das colmeias, rainhas mercantis, capitães da {FAC_B} e colônias periféricas enfrentam seu princípio mais sagrado: uma colmeia sobrevive porque seus integrantes trabalham juntos — mas algumas colmeias exigem desligar a máquina para recuperar rotas livres, outras querem explorar o organismo para lucro próprio, e outras sonham com abundância comum.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o mandato unificado de {FAC_A} e {FAC_B} para decidir na estação',
          hint: '',
          conclusionText:
            'As frotas abastecem sua nave com combustível e suprimentos completos enquanto aguardam seu veredito diante dos reatores biológicos. Retorne agora em expedição em solo ao núcleo da estação.',
          tag: 'cooperacao',
          effects: {
            creditsDelta: 3500,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 50,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Exigir autonomia absoluta para executar a solução mais racional para a galáxia',
          hint: '',
          conclusionText:
            'Mesmo divididas sobre o amanhã, as colmeias entregam os códigos finais da expedição à sua ponte. Parta agora para a expedição decisiva no coração da Grande Colmeia.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 3900,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · Um enxame, muitos destinos',
      title: '20. Um Enxame, Muitos Destinos',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Você escolhe entre desligar a estação, adaptar o organismo para gerar recursos ou reativá-la para abastecer todas as colmeias.',
      narrativeText:
        'De volta ao coração dourado da antiga instalação, a inteligência solitária pergunta qual destino aguarda suas reservas milenares. Desligar a produção libertará o comércio tradicional; adaptar o organismo criará recursos preciosos sem roubar combustível; reativar a estação poderá alimentar toda a espécie — provando se as colmeias ainda desejam compartilhar um único destino.',
      choices: [
        {
          id: 'A',
          label: 'Interromper permanentemente a produção para devolver as rotas e o comércio livre às colmeias',
          hint: '',
          conclusionText:
            'Você desliga os reatores biológicos em silêncio respeitoso à memória da colmeia desaparecida e devolve todos os cargueiros às rotas livres. O comércio Vespídeo floresce novamente com autonomia, ainda que cada colmeia passe a trilhar um caminho próprio longe da antiga unidade absoluta.',
          tag: 'interromper_producao',
          effects: {
            creditsDelta: 6500,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            resourceId: 'helio_3',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Adaptar o organismo para converter resíduos estelares em enzimas e combustível útil',
          hint: '',
          conclusionText:
            'Você reescreve o código genético do organismo para que consuma apenas poeira residual e produza enzimas, biomassa viva e combustível limpo sem atacar comboios. A {FAC_A} e a {FAC_B} celebram uma revolução produtiva que redefine o comércio galáctico.',
          tag: 'adaptar_organismo',
          effects: {
            creditsDelta: 7000,
            renownDelta: 24,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'biomassa_viva',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'bateria_artilharia_celestial' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Reativar a estação em rede aberta para abastecer todas as colmeias em cooperação plena',
          hint: '',
          conclusionText:
            'Você conecta a inteligência ancestral diretamente às rotas da Grande Colmeia: comboios livres agora transportam abundância para cada posto sem escassez nem disputa. Unidos pela necessidade e pelo propósito renovado, os Vespídeos provam que muitas colmeias ainda podem voar sob o mesmo destino.',
          tag: 'reativar_estacao',
          effects: {
            creditsDelta: 7600,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 15,
            resourceId: 'tecnologia_antiga',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const KRIKKARI_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'krikkari',
  factionIds: ['fac_krikkari_1', 'fac_krikkari_2'],
  speciesId: 'krikkari',
  title: 'O Enxame Sem Fronteiras',
  themes: 'Conflito · Liberdade · Sobrevivência',
  premise:
    'Um sinal misterioso começa a ser transmitido por antigos sistemas de comunicação Krikkari. Enxames inteiros abandonam suas rotas, atacam colônias e passam a seguir uma direção desconhecida.',
  accentColor: '#ea580c',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O chamado do saque
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O chamado do saque',
      title: '1. O Bando Desgarrado',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'O {FAC_A} contrata você para rastrear uma frota desaparecida após atacar um comboio militar.',
      narrativeText:
        'Nos hangares rústicos do {FAC_A}, capitães exibem registros interrompidos de batalha: uma de suas melhores esquadrilhas de saque atacou um comboio militar e simplesmente sumiu da rota de retorno. Na mesa ao lado, corretores dos {FAC_B} oferecem coordenadas exatas de onde os interceptadores foram avistados pela última vez.',
      choices: [
        {
          id: 'A',
          label: 'Firmar contrato de caça com o {FAC_A} e receber armamento de ataque rápido',
          hint: '',
          conclusionText:
            'O {FAC_A} instala uma Bateria Enxame Krikkari em sua nave para enfrentar eventuais desertores. Salte para o sistema indicado na rota do último avistamento e escaneie o planeta alvo em órbita.',
          tag: 'corsarios',
          effects: {
            creditsDelta: 420,
            renownDelta: 9,
            giveEquipment: { category: 'weapon', itemId: 'enxame_agulha_krikkari' },
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Comprar as pistas completas dos {FAC_B} com combustível de travessia',
          hint: '',
          conclusionText:
            'Os {FAC_B} compartilham rotas de poeira solar e cedem combustível extra para seguir o rastro silenciosamente. Siga ao setor apontado pelos informantes e escaneie o planeta alvo.',
          tag: 'nomades',
          effects: {
            creditsDelta: 360,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 25,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O chamado do saque',
      title: '2. Frequência Fantasma',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Em órbita do local indicado pelos {FAC_B}, você encontra destroços e uma estranha transmissão repetitiva.',
      narrativeText:
        'Ao escanear um mundo de dunas enferrujadas sob tempestades elétricas, seus sensores detectam destroços esparsos de caças Krikkari ao redor de uma garganta rochosa. Subindo das ruínas soterradas na areia, uma transmissão repetitiva em protocolo antigo pulsa em cadência militar rígida.',
      choices: [
        {
          id: 'A',
          label: 'Gravar o padrão da transmissão repetitiva e marcar o ponto dos destroços',
          hint: '',
          conclusionText:
            'O sinal soa menos como pedido de socorro e mais como ordem de marcha direcionada a pilotos Krikkari. Desça agora em expedição em solo no planeta alvo para examinar os destroços da frota.',
          tag: 'rastreio',
          effects: {
            creditsDelta: 550,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Carregar Salva de Micro-Ferrões antes do pouso na zona de queda',
          hint: '',
          conclusionText:
            'Com micro-mísseis extras no convés, sua nave está pronta caso os pilotos perdidos ainda estejam hostis. Realize agora uma expedição em solo junto aos destroços no planeta alvo.',
          tag: 'prontidao',
          effects: {
            creditsDelta: 490,
            renownDelta: 8,
            consumableId: 'con_krikkari',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O chamado do saque',
      title: '3. Ordem de Marcha',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Nos destroços, você confirma que os pilotos obedeceram a uma ordem antiga que tomou o lugar de qualquer vontade própria.',
      narrativeText:
        'Entre asas retorcidas de interceptadores e rotores enterrados na areia quente, sua expedição repele autômatos de sucata e resgata os gravadores de voo da esquadrilha. Os diários mostram uma cena perturbadora: os corsários atacaram aliados sem motivo e mudaram de rumo assim que ouviram a transmissão repetitiva funcionando como comando direto.',
      choices: [
        {
          id: 'A',
          label: 'Decodificar os gravadores de bordo e travar a direção para onde o restante do bando partiu',
          hint: '',
          conclusionText:
            'Os vetores mostram que a frota seguiu para além da zona corsária obedecendo ao pulso repetitivo. Antes de persegui-los, extraia gás natural e ferro em um depósito próximo para abastecer e reparar o casco.',
          tag: 'analise',
          effects: {
            creditsDelta: 690,
            renownDelta: 8,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Recuperar uma Armadura Balística de Infantaria dos compartimentos intactos',
          hint: '',
          conclusionText:
            'A armadura protege sua equipe contra disparos e estilhaços de guarnições hostis nas próximas incursões. Vá agora ao depósito próximo e extraia gás natural para reabastecer os propulsores.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 620,
            renownDelta: 8,
            giveEquipment: { category: 'suit', itemId: 'prot_guarnicao_militar_nv2' },
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O chamado do saque',
      title: '4. Combustível de Fronteira',
      requiredRenown: 145,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai gás natural e sucata metálica para sustentar a perseguição ao longo da trilha desconhecida.',
      narrativeText:
        'Extraindo gás natural e ligas metálicas nas proximidades de uma feira nômade abandonada às pressas, sua tripulação completa os tanques e reforça a antena de rastreio. No horizonte, os comunicadores captam outros enxames Krikkari rompendo suas rotas comerciais para seguir o mesmo rumo.',
      choices: [
        {
          id: 'A',
          label: 'Comprimir gás natural puro e preparar células de salto para a rota longa',
          hint: '',
          conclusionText:
            'Com reservas cheias de combustível, sua nave acompanha o ritmo veloz dos interceptadores Krikkari. Siga ao entreposto habitado indicado e informe {FAC_A} e {FAC_B} sobre o fenômeno.',
          tag: 'logistica',
          effects: {
            creditsDelta: 800,
            renownDelta: 8,
            resourceId: 'gas_natural',
            resourceQty: 5,
            fuelDelta: 30,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Propulsor de Salto Setorial Mk.II negociado com mecânicos de passagem',
          hint: '',
          conclusionText:
            'O propulsor estende o alcance de salto e economiza combustível na perseguição profunda. Vá ao posto habitado indicado e converse com os chefes da {FAC_A} e da {FAC_B}.',
          tag: 'propulsao',
          effects: {
            creditsDelta: 740,
            renownDelta: 8,
            giveEquipment: { category: 'jumpDrive', itemId: 'motor_setorial_mk2' },
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O chamado do saque',
      title: '5. A Ordem que Arrasta Enxames',
      requiredRenown: 180,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Enxames inteiros começam a atacar colônias e marchar em direção desconhecida enquanto a {FAC_A} e a {FAC_B} debatem o sinal.',
      narrativeText:
        'Na estação fronteiriça cercada por tendas de comércio nômade e plataformas corsárias em alerta, as notícias pioram a cada minuto: enxames inteiros abandonaram contratos e atacaram colônias vizinhas ao ouvir a transmissão. O {FAC_A} quer dominar essa frequência; os {FAC_B} querem desligá-la antes que todos percam o arbítrio.',
      choices: [
        {
          id: 'A',
          label: 'Assumir o mandato de rastreio tático pelo {FAC_A}',
          hint: '',
          conclusionText:
            'O {FAC_A} paga adiantado e envia códigos prioritários de perseguição. Salte até a origem preliminar do sinal repetitivo e escaneie o planeta alvo em órbita.',
          tag: 'corsarios',
          effects: {
            creditsDelta: 1020,
            renownDelta: 9,
            xpBonus: 100,
          },
        },
        {
          id: 'B',
          label: 'Firmar aliança de preservação com os {FAC_B}',
          hint: '',
          conclusionText:
            'Os {FAC_B} confiam seus mapas de asteroides secretos para cortar caminho rumo ao transmissor antigo. Siga ao sistema indicado e escaneie o planeta alvo.',
          tag: 'nomades',
          effects: {
            creditsDelta: 920,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            suppliesDelta: 30,
            xpBonus: 100,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A origem do enxame
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem do enxame',
      title: '6. Antenas Enterradas',
      requiredRenown: 215,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Seguindo o sinal, você encontra antigas instalações militares Krikkari escondidas sob tempestades de poeira.',
      narrativeText:
        'Em órbita de um planeta desértico varrido por tempestades ocres, o escaneamento atravessa a poeira e revela complexos industriais gigantescos de uma era esquecida. De suas torres partidas emanam ondas rítmicas que fazem os sensores vibrarem em sincronia perfeita.',
      choices: [
        {
          id: 'A',
          label: 'Equipar uma Barreira Gravitacional Cinética para suportar defesas automáticas no solo',
          hint: '',
          conclusionText:
            'A barreira desvia disparos balísticos e mísseis caso o complexo antigo reative guardas automáticas. Desça agora em expedição em solo no planeta alvo.',
          tag: 'defesa',
          effects: {
            creditsDelta: 1120,
            renownDelta: 9,
            giveEquipment: { category: 'shield', itemId: 'barreira_gravitacional_cinetica' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Mapear o corredor de pouso protegido contra os ventos arenosos',
          hint: '',
          conclusionText:
            'Você encontra uma rampa de carga antiga que leva diretamente aos laboratórios centrais do complexo. Realize agora uma expedição em solo no planeta alvo.',
          tag: 'pericia',
          effects: {
            creditsDelta: 1200,
            renownDelta: 10,
            xpBonus: 110,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem do enxame',
      title: '7. A Engenharia do Enxame',
      requiredRenown: 250,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Os arquivos revelam que os ancestrais Krikkari foram modificados geneticamente para formar enxames militares obedientes.',
      narrativeText:
        'Nos laboratórios escuros sob o deserto, sua expedição reativa os bancos de dados genéticos e descobre uma verdade dura: há milênios, os ancestrais dos Krikkari foram modificados biologicamente em instalações como esta para responder em uníssono a comandos neurais e lutar como uma única força militar invencível.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar as matrizes de frequência genética e relíquias do projeto militar',
          hint: '',
          conclusionText:
            'Os registros confirmam que o sinal atual é apenas um eco amplificado de um comando central ainda mais antigo. Siga ao depósito próximo e extraia ferro e titânio para preparar sua nave contra ataques em massa.',
          tag: 'verdade',
          effects: {
            creditsDelta: 1350,
            renownDelta: 10,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Destruir as câmaras de condicionamento locais mesmo sob alerta de defesa',
          hint: '',
          conclusionText:
            'Cargas térmicas desabam os tubos de condicionamento antigos ferindo parte da equipe na fuga, mas silenciam o repetidor deste setor. Vá ao ponto de extração próximo e recolha titânio para reforçar o casco.',
          tag: 'liberdade',
          effects: {
            creditsDelta: 1380,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem do enxame',
      title: '8. Casco para a Tempestade',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo titânio e ligas pesadas, você prepara sua nave e analisa o alcance crescente dos comandos antigos.',
      narrativeText:
        'Extraindo titânio e ferro nas cristas expostas de um cânion metálico, sua tripulação reforça as chapas do casco e acopla blindagens extras nos receptores. A cada hora que passa, mais esquadrilhas Krikkari cruzam o horizonte em silêncio absoluto rumo ao mesmo ponto.',
      choices: [
        {
          id: 'A',
          label: 'Refinar titânio puro e levar os registros genéticos ao conselho dos clãs',
          hint: '',
          conclusionText:
            'As reservas metálicas fortalecem a campanha enquanto os dados chocantes aguardam julgamento. Siga ao planeta habitado indicado e converse com o {FAC_A} e os {FAC_B}.',
          tag: 'preparo',
          effects: {
            creditsDelta: 1480,
            renownDelta: 10,
            resourceId: 'titanio',
            resourceQty: 4,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Montar um Módulo de Camuflagem Tática para cruzar enxames hostis',
          hint: '',
          conclusionText:
            'A camuflagem reduz bastante a chance de emboscadas em corredores tomados por enxames sob controle. Vá agora ao posto habitado combinado e revele a origem genética do enxame.',
          tag: 'furtividade',
          effects: {
            creditsDelta: 1400,
            renownDelta: 10,
            giveEquipment: { category: 'utility', itemId: 'camuflagem_tatica' },
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem do enxame',
      title: '9. Império ou Autonomia?',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} quer usar o sinal para unir os clãs sob uma liderança; a {FAC_B} exige destruir a ameaça à liberdade.',
      narrativeText:
        'Quando você expõe a origem militar e genética dos Krikkari, a reunião explode em choque frontal. O {FAC_A} enxerga a chance histórica de unificar todos os clãs dispersos sob um comando invencível; os {FAC_B} veem na tecnologia uma corrente de escravidão contra sua liberdade. Enquanto brigam, uma colônia próxima entra sob ataque de enxames convertidos!',
      choices: [
        {
          id: 'A',
          label: 'Apoiar a visão unificadora do {FAC_A} como força de sobrevivência',
          hint: '',
          conclusionText:
            'Os capitães da {FAC_A} celebram seu alinhamento e entregam créditos de guerra, enquanto a {FAC_B} recua em alerta. Imediatamente chega um alerta de cerco em uma colônia vizinha — escaneie o planeta alvo.',
          tag: 'corsarios',
          effects: {
            creditsDelta: 1680,
            renownDelta: 11,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -3,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Defender o direito à autonomia e liberdade dos {FAC_B}',
          hint: '',
          conclusionText:
            'Os anciãos da {FAC_B} juram apoio irrestrito contra qualquer controle mental sobre a espécie. Logo depois, sinais de socorro apontam um enxame atacando uma colônia próxima — escaneie o planeta indicado.',
          tag: 'nomades',
          effects: {
            creditsDelta: 1520,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem do enxame',
      title: '10. O Ataque dos Convertidos',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você localiza uma colônia sitiada por enxames coordenados pelo sinal misterioso e traça o corredor da invasão.',
      narrativeText:
        'Em órbita da colônia cercada, dezenas de interceptadores executam manobras geométricas idênticas sem pronunciar uma palavra no rádio, bombardeando estações civis e plataformas de coleta. O sinal que os guia chega ainda mais nítido de além das fronteiras setoriais.',
      choices: [
        {
          id: 'A',
          label: 'Identificar o nó retransmissor que coordena o cerco na superfície',
          hint: '',
          conclusionText:
            'Derrubando o retransmissor terrestre, os pilotos locais recuperarão consciência para evacuar o setor. Desça agora em expedição em solo no planeta alvo para romper o cerco.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Bateria de Mísseis Térmicos para enfrentar a escolta do bloqueio',
          hint: '',
          conclusionText:
            'Os mísseis guiados dão vantagem de alcance para limpar os pontos de pouso na colônia atacada. Realize agora uma expedição em solo no planeta alvo.',
          tag: 'combate',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            giveEquipment: { category: 'weapon', itemId: 'bateria_misseis_termicos' },
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem do enxame',
      title: '11. Quebrando o Comando Local',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você rompe o cerco à colônia, liberta pilotos confundidos pelo sinal e grava a coordenada do núcleo emissor.',
      narrativeText:
        'Avançando entre barricadas incendiadas e caças caídos, sua expedição destrói a torre de comando tático instalada pelos invasores. No segundo em que a antena cai, os atacantes restantes recuam atordoados — e você extrai dos destroços a rota direta para a origem absoluta do sinal.',
      choices: [
        {
          id: 'A',
          label: 'Extrair os artefatos de retransmissão e socorrer os sobreviventes da colônia',
          hint: '',
          conclusionText:
            'Os sobreviventes entregam mapas locais enquanto os artefatos fixam o quadrante da fonte emissora. Siga ao depósito próximo e extraia metais avançados para preparar a ofensiva.',
          tag: 'salvamento',
          effects: {
            creditsDelta: 1850,
            renownDelta: 11,
            resourceId: 'artefatos',
            resourceQty: 1,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Recolher caixas de Salva de Micro-Ferrões e kits de reparo dos depósitos militares',
          hint: '',
          conclusionText:
            'Os suprimentos de combate repõem seu arsenal para enfrentar enxames maiores adiante. Vá agora ao setor de extração indicado para obter ligas reforçadas.',
          tag: 'arsenal',
          effects: {
            creditsDelta: 1780,
            renownDelta: 11,
            consumableId: 'con_krikkari',
            consumableQty: 2,
            suppliesDelta: 25,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem do enxame',
      title: '12. Liga para a Travessia',
      requiredRenown: 425,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai ligas avançadas e combustível para cruzar o espaço contestado rumo à estação emissora do sinal.',
      narrativeText:
        'Extraindo ligas avançadas e minérios pesados nos anéis partidos de uma fronteira erma, sua tripulação prepara o casco para atravessar frotas inteiras de enxames sob hipnose militar. Todos os indicadores confirmam que a fonte principal está próxima.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar ligas avançadas e combustível extra para o salto longo',
          hint: '',
          conclusionText:
            'Com blindagem e combustível extras, sua nave atravessa zonas sem apoio até a estação emissora. Vá ao último ponto habitado amigo e converse com Corsários e {FAC_B} antes da travessia.',
          tag: 'logistica',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            resourceId: 'ligas_avancadas',
            resourceQty: 3,
            fuelDelta: 45,
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Exoesqueleto Tático Blindado para combate contra tropas comandadas',
          hint: '',
          conclusionText:
            'O exoesqueleto protege sua equipe contra o fogo cerrado de guarnições militares fanáticas. Siga ao ponto habitado indicado e reúna os últimos apoios antes da investida.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1950,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_guarnicao_militar_nv3' },
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem do enxame',
      title: '13. Trégua Armada',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Corsários e {FAC_B} percebem que ninguém está imune ao sinal e equipam sua nave para alcançar a estação de comando.',
      narrativeText:
        'No último entreposto antes da zona silenciosa, emissários do {FAC_A} e dos {FAC_B} encaram a mesma ameaça: até tripulações veteranas começam a sentir dores de cabeça e impulsos ao captar a portadora de longo alcance. Ambos unem recursos para armar sua nave rumo à estação de comando.',
      choices: [
        {
          id: 'A',
          label: 'Receber uma Salva de Mísseis Enxame e instruções táticas do {FAC_A}',
          hint: '',
          conclusionText:
            'Os múltiplos mísseis de longo alcance saturam rapidamente defesas de esquadrões inimigos. Salte agora para o sistema onde termina a portadora do sinal e escaneie o planeta alvo.',
          tag: 'corsarios',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'salva_misseis_enxame' },
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Aceitar um Propulsor de Fenda Estelar Mk.IV e provisões dos {FAC_B}',
          hint: '',
          conclusionText:
            'O propulsor permite saltos de longo alcance consumindo 30% menos combustível ao cruzar a borda do setor. Vá ao sistema de origem do sinal e escaneie o planeta alvo.',
          tag: 'nomades',
          effects: {
            creditsDelta: 2100,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            giveEquipment: { category: 'jumpDrive', itemId: 'motor_fenda_mk4' },
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem do enxame',
      title: '14. A Estação de Comando',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você encontra uma colmeia-fortaleza antiga orbitando um mundo árido, cercada por enxames obedientes.',
      narrativeText:
        'Ao entrar em órbita de um planeta vermelho cercado por enxames silenciosos em patrulha concêntrica, seus sensores revelam o colosso: uma antiga estação de comando Krikkari acoplada a uma base planetária de defesa. Dela jorra o sinal contínuo que dobra a vontade da espécie.',
      choices: [
        {
          id: 'A',
          label: 'Localizar a brecha no anel de patrulha exterior para pousar no setor de docas',
          hint: '',
          conclusionText:
            'Você identifica uma janela de quinze minutos entre passagens das esquadrilhas hipnotizadas. Desça agora em expedição em solo no complexo alvo para conquistar o acesso interno.',
          tag: 'infiltracao',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Instalar uma Matriz Isotópica Blindada contra o fogo defensivo da fortaleza',
          hint: '',
          conclusionText:
            'A matriz reforçada garante alta mitigação e devolve parte do dano recebido durante o avanço. Realize agora uma expedição em solo no perímetro da estação.',
          tag: 'blindagem',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'matriz_rad_isotopica' },
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A origem do enxame',
      title: '15. Rompendo o Perímetro',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você invade o anel exterior da estação de comando e captura os códigos de acesso ao núcleo central.',
      narrativeText:
        'Nos conveses de ferro escurecido do anel exterior, sua expedição enfrenta tropas automatizadas e interceptadores pousados sob transe neural. Ao derrotar a guarda da ponte intermediária, vocês arrancam os códigos mestres que levam diretamente ao núcleo transmissor da estação.',
      choices: [
        {
          id: 'A',
          label: 'Tomar os códigos de acesso e extrair módulos antigos das consolas de guerra',
          hint: '',
          conclusionText:
            'Com os códigos em mãos, falta apenas isolar sua equipe contra o pulso direto do núcleo antes do confronto final. Vá ao ponto próximo e extraia metais densos para blindar o módulo de comando.',
          tag: 'vitoria',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Desligar as torres de choque mental do setor salvando os defensores atordoados',
          hint: '',
          conclusionText:
            'A descarga fere parte da tripulação, mas liberta dezenas de pilotos Krikkari que passam a cobrir sua retaguarda. Siga ao depósito próximo para extrair metais densos e fechar o avanço ao núcleo.',
          tag: 'compaixao',
          effects: {
            creditsDelta: 2650,
            renownDelta: 12,
            crewHealthDelta: -8,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — A última ordem
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · A última ordem',
      title: '16. Blindagem Mental',
      requiredRenown: 565,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo metais densos e ligas raras, você constrói bloqueadores contra a influência direta do núcleo da estação.',
      narrativeText:
        'Extraindo metais densos e minérios refratários no anel de asteroides junto à estação, seus engenheiros montam gaiolas de isolamento capazes de barrar o sinal neural dentro do núcleo de comando. Lá adiante, centenas de enxames continuam chegando em silêncio.',
      choices: [
        {
          id: 'A',
          label: 'Fundir metais densos para blindar a equipe e abastecer kits de reparo',
          hint: '',
          conclusionText:
            'As placas de isolamento e os kits de reparo mantêm o casco e os transmissores intactos perto do núcleo. Suba à órbita e faça uma leitura final sobre o centro da estação de comando.',
          tag: 'preparo',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'metais_densos',
            resourceQty: 3,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Manto de Ressonância Astral contra interferências neurais intensas',
          hint: '',
          conclusionText:
            'O manto protege a mente dos tripulantes contra os ecos mais fortes do transmissor central. Escaneie agora a estação e o planeta alvo em órbita antes da incursão ao núcleo.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_sombrio_nv3' },
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · A última ordem',
      title: '17. A Voz do Império Perdido',
      requiredRenown: 600,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'O escaneamento revela uma inteligência criada para coordenar todos os Krikkari e reconstruir um império perdido pela força.',
      narrativeText:
        'Com os filtros blindados ativos, sua varredura orbital penetra até o âmago da estação: o transmissor abriga uma inteligência estratégica antiga projetada para coordenar todos os Krikkari como um só exército. Ela despertou decidida a reconstruir um império desaparecido — e ordena o extermínio de qualquer clã que se recuse a obedecer.',
      choices: [
        {
          id: 'A',
          label: 'Gravar o mapa completo das linhas de força até a câmara do núcleo central',
          hint: '',
          conclusionText:
            'O caminho interno está traçado sem pontos cegos entre as torres internas. Realize agora uma expedição em solo no complexo alvo para confrontar a inteligência de comando.',
          tag: 'tatica',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Atravessar o feixe principal para desorientar temporariamente as baterias externas',
          hint: '',
          conclusionText:
            'O feixe castiga o casco, mas abre um corredor limpo até a porta principal do núcleo. Desça agora em expedição em solo dentro da estação de comando.',
          tag: 'ousadia',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            hullDelta: -12,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · A última ordem',
      title: '18. O Comando Supremo',
      requiredRenown: 635,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Dentro da câmara central, você enfrenta a guarda da inteligência e isola o painel mestre da última ordem.',
      narrativeText:
        'Na câmara central cercada por hologramas de dezenas de sistemas estelares, a inteligência ativa suas últimas sentinelas pesadas enquanto proclama a restauração inevitável da antiga hegemonia. Após uma batalha intensa, você rompe as travas do console mestre e coloca todo o transmissor sob seu alcance.',
      choices: [
        {
          id: 'A',
          label: 'Suspender o disparo da ordem de extermínio e recuperar antimatéria dos reatores',
          hint: '',
          conclusionText:
            'Com a ofensiva pausada temporariamente, toda a espécie aguarda o desfecho antes de o sinal voltar ao ar. Vá ao posto habitado próximo e enfrente o veredito final de Corsários e {FAC_B}.',
          tag: 'controle',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            resourceId: 'antimateria',
            resourceQty: 1,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Separar chaves de destruição e reprogramação enquanto resiste à pressão do núcleo',
          hint: '',
          conclusionText:
            'Você leva na mão as opções para destruir a máquina, controlá-la ou libertar os enxames em rede aberta. Siga ao entreposto habitado indicado para ouvir o último debate dos clãs.',
          tag: 'equilibrio',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            consumableId: 'con_krikkari',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · A última ordem',
      title: '19. A Encruzilhada dos Clãs',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Corsários querem dominar o núcleo; {FAC_B} exigem libertar a espécie ou construir cooperação sem correntes.',
      narrativeText:
        'No ponto de encontro entre naves corsárias pintadas para guerra e barcaças nômades prontas para fugir para longe da galáxia conhecida, a tensão chega ao limite. O {FAC_A} vê a chance de erguer uma potência unificada imparável; os {FAC_B} imploram que destrua a estação ou liberte os enxames sem sacrificar sua independência.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar escolta e suprimentos dos dois lados até o momento da decisão final',
          hint: '',
          conclusionText:
            'Corsários e {FAC_B} enchem seus depósitos de combustível e suprimentos esperando sua escolha definitiva dentro da estação de comando. Retorne agora em expedição em solo ao núcleo central.',
          tag: 'pacto',
          effects: {
            creditsDelta: 3500,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 50,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Exigir liberdade total de decisão como único árbitro do futuro Krikkari',
          hint: '',
          conclusionText:
            'Com respeito relutante pela sua força e coragem, ambos os lados recuam das docas deixando o painel mestre apenas sob seu comando. Parta agora para a expedição final em *A última ordem*.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 3900,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · A última ordem',
      title: '20. A Última Ordem',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Você decide entre destruir o núcleo, assumir seu controle ou libertar os enxames para cooperar em liberdade.',
      narrativeText:
        'Diante do transmissor gigantesco onde pulsa a última ordem capaz de dobrar milhões de asas e mentes, sua escolha decidirá o destino de toda a espécie Krikkari: destruir o núcleo para garantir comunidades livres, assumir o controle para forjar uma potência unificada ou libertar os enxames para cooperarem por vontade própria.',
      choices: [
        {
          id: 'A',
          label: 'Destruir o núcleo da estação para garantir a independência eterna dos clãs',
          hint: '',
          conclusionText:
            'Você detona o núcleo de comando e vê o sinal hipnótico morrer para sempre em todo o quadrante: os enxames recuperam o domínio das próprias decisões e retornam aos seus territórios. Os {FAC_B} celebram a liberdade sem correntes, mantendo os Krikkari como comunidades indomáveis e independentes.',
          tag: 'destruir_nucleo',
          effects: {
            creditsDelta: 6500,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 14,
            resourceId: 'ligas_avancadas',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Assumir o controle do núcleo e unificar os enxames sob comando do {FAC_A}',
          hint: '',
          conclusionText:
            'Você recalibra o transmissor para responder apenas à sua chave e à liderança do {FAC_A}: frotas dispersas convergem sob uma única bandeira implacável, erguendo uma potência militar unificada na fronteira — ainda que os {FAC_B} partam para os confins rejeitando a nova ordem.',
          tag: 'assumir_controle',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -6,
            resourceId: 'antimateria',
            resourceQty: 2,
            giveEquipment: { category: 'weapon', itemId: 'canhao_antimateria_imperial' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Desativar a coerção neural e transformar a rede em canal livre de cooperação',
          hint: '',
          conclusionText:
            'Você apaga os algoritmos de obediência cega e converte a estação em farol aberto de alerta e apoio mútuo entre clãs: pela primeira vez, Corsários e {FAC_B} descobrem como voar juntos por escolha própria, inaugurando uma nova cooperação Krikkari sem abrir mão da liberdade.',
          tag: 'libertar_cooperacao',
          effects: {
            creditsDelta: 6900,
            renownDelta: 24,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'bateria_artilharia_celestial' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const MANTIS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'mantis_sombra',
  factionIds: ['fac_mantis_sombra_1', 'fac_mantis_sombra_2'],
  speciesId: 'mantis_sombra',
  title: 'A Caçada Eterna',
  themes: 'Espionagem · Caçada · Conspiração',
  premise:
    'Um assassino desconhecido começa a eliminar figuras importantes de diferentes organizações Mantis. Nenhuma nave é detectada, nenhuma arma é recuperada e todas as vítimas recebem uma mesma mensagem antes de morrer: A sombra está acordada.',
  accentColor: '#a855f7',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O contrato impossível
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O contrato impossível',
      title: '1. A Sombra Acordada',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Os {FAC_B} contratam você para rastrear um assassino fantasma enquanto a {FAC_A} aponta camuflagem superior.',
      narrativeText:
        'Nos salões penumbrosos onde operam os {FAC_B}, três contratos de execução permanecem abertos sem sobreviventes: figuras importantes das facções Mantis foram eliminadas após receberem a mensagem "A sombra está acordada". Observadores da {FAC_A} examinam os registros vazios e confirmam que o culpado usa uma camuflagem muito além da tecnologia atual.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o contrato dos {FAC_B} e equipar o Dardo Sombrio Mantis',
          hint: '',
          conclusionText:
            'Os {FAC_B} instalam um Dardo Sombrio Mantis em sua nave para abater o alvo sem deixar rastros. Salte até o sistema onde ocorreu o último atentado e escaneie o planeta alvo em órbita.',
          tag: 'cacadores',
          effects: {
            creditsDelta: 420,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            giveEquipment: { category: 'weapon', itemId: 'lanca_toxina_mantis' },
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Consultar os arquivos sigilosos da {FAC_A} e levar sondas',
          hint: '',
          conclusionText:
            'A {FAC_A} entrega relatórios esparsos de vigilância e uma sonda orbital calibrada para microdistorções. Siga ao setor da última vítima e escaneie o planeta alvo em órbita.',
          tag: 'ordem_oculta',
          effects: {
            creditsDelta: 380,
            renownDelta: 9,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            fuelDelta: 20,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O contrato impossível',
      title: '2. Cena sem Rastros',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Na cena do último atentado, você não encontra assinatura de nave alguma — apenas um vetor rumo a uma estação abandonada.',
      narrativeText:
        'Ao escanear a órbita do santuário onde o último líder Mantis tombou, todas as redes de sensores aparecem intactas e sem nenhuma invasão registrada. Somente analisando um leve desvio na poeira estelar ao redor de uma lua morta você capta o rumo de fuga apontando para uma estação abandonada esquecida nos mapas.',
      choices: [
        {
          id: 'A',
          label: 'Seguir a microdistorção da poeira estelar até a estação abandonada',
          hint: '',
          conclusionText:
            'O vetor leva diretamente a uma doca orbital desativada há décadas sem sinal de vida. Desça agora em expedição em solo no complexo indicado para investigar a estação abandonada.',
          tag: 'rastreio',
          effects: {
            creditsDelta: 550,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Preparar Toxina Neural de Emboscada antes de abordar a estação deserta',
          hint: '',
          conclusionText:
            'Com Toxina Neural no arsenal, sua equipe está preparada caso uma guarda fantasma espreite nos corredores vazios. Realize agora uma expedição em solo na estação abandonada.',
          tag: 'cautela',
          effects: {
            creditsDelta: 490,
            renownDelta: 8,
            consumableId: 'con_mantis',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O contrato impossível',
      title: '3. Arquivos da Ordem Extinta',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Na estação abandonada, você descobre registros de uma organização secreta Mantis que deveria ter sido extinta.',
      narrativeText:
        'Atravessando corredores silenciosos cobertos por gelo negro e teias metálicas, sua expedição viola um terminal lacrado antes da última guerra setorial. Os registros revelam uma organização secreta Mantis oficialmente declarada extinta há gerações — mas seus sistemas internos foram acessados recentemente.',
      choices: [
        {
          id: 'A',
          label: 'Baixar os registros da organização extinta e extrair ligas da sala secreta',
          hint: '',
          conclusionText:
            'Os arquivos listam materiais sombrios usados para construir revestimentos invisíveis a radares comuns. Vá até o depósito próximo e extraia minerais sombrios para testar a assinatura desse composto.',
          tag: 'espionagem',
          effects: {
            creditsDelta: 690,
            renownDelta: 8,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Drone Autônomo de Reconhecimento recuperado dos armários da estação',
          hint: '',
          conclusionText:
            'O drone mapeia patrulhas e armadilhas ocultas antes de cada descida da sua equipe. Siga agora ao depósito próximo e extraia minerais sombrios para analisar a liga furtiva.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 610,
            renownDelta: 8,
            giveEquipment: { category: 'suit', itemId: 'drone_superficie' },
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O contrato impossível',
      title: '4. Minério Negro',
      requiredRenown: 145,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai minerais sombrios e compostos furtivos para confrontar os testes de absorção da tecnologia secreta.',
      narrativeText:
        'Extraindo minerais sombrios em um mundo escuro quase sem luz estelar, seus analisadores reproduzem parcialmente o espectro de absorção descrito nos arquivos da estação abandonada. Mesmo em pequena escala, o material faz os leitores da própria nave falharem ao redor dos depósitos.',
      choices: [
        {
          id: 'A',
          label: 'Isolar minerais sombrios puros para estudo sigiloso na {FAC_A}',
          hint: '',
          conclusionText:
            'As amostras confirmam que a tecnologia usada pelo assassino supera tudo o que existe nos arsenais atuais. Leve essas provas ao planeta habitado indicado e converse com {FAC_A} e {FAC_B}.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 810,
            renownDelta: 8,
            resourceId: 'minerais_sombrios',
            resourceQty: 5,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Módulo de Camuflagem Tática calibrado com os novos dados',
          hint: '',
          conclusionText:
            'A camuflagem reduz bastante encontros hostis enquanto você caça um inimigo invisível. Siga agora ao posto habitado combinado e revele a pista da organização extinta.',
          tag: 'furtividade',
          effects: {
            creditsDelta: 740,
            renownDelta: 8,
            giveEquipment: { category: 'utility', itemId: 'camuflagem_tatica' },
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O contrato impossível',
      title: '5. Sombras sobre Sombras',
      requiredRenown: 180,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} reconhecem a facção secreta extinta e encarregam você de localizar sua base.',
      narrativeText:
        'Quando os códigos da organização extinta surgem no visor sigiloso, até os mestres veteranos da {FAC_A} emudecem. Os {FAC_B} exigem eliminar cada sobrevivente daquela linhagem; a {FAC_A} quer entender até onde a tecnologia secreta evoluiu. Ambos autorizam você a investigar o próximo refúgio listado nos arquivos.',
      choices: [
        {
          id: 'A',
          label: 'Receber um Scanner de Longo Alcance da {FAC_A} para detectar distorções',
          hint: '',
          conclusionText:
            'O scanner revela depósitos ocultos e assinaturas tênues em sistemas vizinhos. Salte agora para o quadrante listado nos documentos da organização extinta e escaneie o planeta alvo em órbita.',
          tag: 'ordem_oculta',
          effects: {
            creditsDelta: 920,
            renownDelta: 9,
            giveEquipment: { category: 'utility', itemId: 'scanner_longo_alcance' },
            xpBonus: 100,
          },
        },
        {
          id: 'B',
          label: 'Aceitar o prêmio ampliado dos {FAC_B} e combustível para perseguição',
          hint: '',
          conclusionText:
            'Os {FAC_B} adiantam créditos e combustível para eliminar o alvo sem testemunhas. Vá agora até o setor apontado nos arquivos secretos e escaneie o planeta alvo.',
          tag: 'cacadores',
          effects: {
            creditsDelta: 1020,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 30,
            xpBonus: 100,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — O predador invisível
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · O predador invisível',
      title: '6. Vácuo Sem Assinatura',
      requiredRenown: 215,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Em órbita de um setor aparentemente vazio, você percebe um ponto cego perfeito escondendo hangares furtivos.',
      narrativeText:
        'Ao escanear a órbita do mundo citado nos arquivos da facção secreta, os leitores térmicos, energéticos e gravitacionais marcam zero absoluto em um quadrante onde deveria haver satélites de apoio — um apagamento perfeito demais para ser natural.',
      choices: [
        {
          id: 'A',
          label: 'Marcar o contorno do vazio gravitacional e preparar o pouso cego',
          hint: '',
          conclusionText:
            'Você delimita exatamente onde termina a luz distorcida pela camuflagem absoluta. Desça agora em expedição em solo no planeta alvo para infiltrar o laboratório escondido.',
          tag: 'infiltracao',
          effects: {
            creditsDelta: 1180,
            renownDelta: 9,
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Traje Furtivo de Infiltração para cruzar patrulhas invisíveis',
          hint: '',
          conclusionText:
            'O traje suprime sinais térmicos e reduz bastante o risco contra patrulhas locais. Realize agora uma expedição em solo no ponto oculto localizado.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 1100,
            renownDelta: 9,
            giveEquipment: { category: 'suit', itemId: 'prot_guarnicao_local_nv3' },
            xpBonus: 110,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · O predador invisível',
      title: '7. A Raiz do Oculto',
      requiredRenown: 250,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que a organização criou camuflagem total e foi a origem secreta de técnicas usadas pelas próprias Mantis.',
      narrativeText:
        'Nos laboratórios escuros sob o ponto cego gravitacional, sua expedição encontra protótipos que apagam por completo rastros térmicos, energéticos e gravitacionais de uma nave inteira. Mais chocante ainda: os manuais antigos revelam que esses desertores criaram boa parte das doutrinas furtivas ensinadas hoje dentro das organizações Mantis.',
      choices: [
        {
          id: 'A',
          label: 'Copiar os esquemas da camuflagem absoluta e recolher toxinas experimentais',
          hint: '',
          conclusionText:
            'Os esquemas mostram também compostos químicos capazes de revelar temporariamente superfícies camufladas. Vá agora ao depósito próximo e extraia toxinas para fabricar rastreadores químicos.',
          tag: 'descoberta',
          effects: {
            creditsDelta: 1350,
            renownDelta: 10,
            resourceId: 'toxinas',
            resourceQty: 3,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Forçar o cofre de projetos originais mesmo sob descarga de defesa furtiva',
          hint: '',
          conclusionText:
            'Gases neurotóxicos ferem parte da equipe, mas entregam os diagramas completos de apagamento gravitacional. Siga ao depósito próximo e extraia toxinas e reagentes de rastreamento.',
          tag: 'audacia',
          effects: {
            creditsDelta: 1420,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · O predador invisível',
      title: '8. Pó Revelador',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo toxinas e minerais reativos, você produz marcadores capazes de trair naves com camuflagem absoluta.',
      narrativeText:
        'Extraindo toxinas pesadas e minerais sombrios nas bordas de um pântano ácido, sua tripulação sintetiza partículas luminosas que aderem a cascos invisíveis mesmo sem calor ou gravidade detectável.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar toxinas purificadas e antídotos de campo para emboscadas futuras',
          hint: '',
          conclusionText:
            'Com reagentes e antídotos prontos, sua nave está armada para caçar o predador invisível. Vá agora ao planeta habitado indicado e compartilhe os achados com a {FAC_A} e os {FAC_B}.',
          tag: 'preparo',
          effects: {
            creditsDelta: 1480,
            renownDelta: 10,
            resourceId: 'toxinas',
            resourceQty: 4,
            consumableId: 'antidoto',
            consumableQty: 2,
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Campo Magnético Anti-Plasma para resistir a armas de emboscada',
          hint: '',
          conclusionText:
            'O escudo dissipa descargas de plasma que normalmente perfuram cascos de surpresa. Siga ao posto habitado indicado e enfrente o impasse entre {FAC_A} e {FAC_B}.',
          tag: 'defesa',
          effects: {
            creditsDelta: 1400,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'campo_magnetico_anti_plasma' },
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · O predador invisível',
      title: '9. Preservar ou Eliminar?',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} quer recuperar a camuflagem absoluta; {FAC_B} exigem eliminar todos os envolvidos.',
      narrativeText:
        'Na sala fechada de conferência Mantis, a tensão corta o ar. A {FAC_A} quer resgatar intacta a tecnologia de assinatura zero para proteger seus territórios; os {FAC_B} exigem exterminar toda a célula oculta e destruir os projetos antes que alguém os use contra eles. De repente, um novo líder recebe a frase: "A sombra está acordada."',
      choices: [
        {
          id: 'A',
          label: 'Defender os interesses da {FAC_A} na preservação controlada da tecnologia',
          hint: '',
          conclusionText:
            'A {FAC_A} confia códigos de vigilância interna à sua ponte enquanto os {FAC_B} cerram os punhos em silêncio. Imediatamente, você segue para proteger o próximo alvo marcado — escaneie o planeta alvo.',
          tag: 'ordem_oculta',
          effects: {
            creditsDelta: 1620,
            renownDelta: 11,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Apoiar a linha implacável dos {FAC_B} para exterminar a ameaça',
          hint: '',
          conclusionText:
            'Os {FAC_B} liberam fundos imediatos para que elimine qualquer operador da tecnologia secreta. Sem tempo a perder, salte até o mundo do próximo dignitário marcado e escaneie o planeta alvo.',
          tag: 'cacadores',
          effects: {
            creditsDelta: 1700,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · O predador invisível',
      title: '10. A Mensagem da Morte',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você chega ao mundo da próxima vítima marcada antes da execução e identifica perturbações de luz em órbita.',
      narrativeText:
        'Entrando em órbita da cidadela onde um antigo arquivista Mantis acabou de receber a mensagem fatal, suas partículas marcadoras flagram uma nave invisível deslizando pelas nuvens superiores rumo ao complexo do alvo.',
      choices: [
        {
          id: 'A',
          label: 'Lançar marcadores químicos na rota de descida para cercar o atacante no solo',
          hint: '',
          conclusionText:
            'Os marcadores aderem levemente ao contorno do invasor enquanto ele pousa perto dos arquivos do dignitário. Desça agora em expedição em solo no planeta alvo para interceptá-lo.',
          tag: 'armadilha',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Manto de Ressonância Astral contra interferências óticas do alvo',
          hint: '',
          conclusionText:
            'O manto protege sua equipe contra distorções visuais e ataques de emboscada sombria. Realize agora uma expedição em solo na cidadela ameaçada.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            giveEquipment: { category: 'suit', itemId: 'prot_sombrio_nv3' },
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · O predador invisível',
      title: '11. O Padrão das Vítimas',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você frustra o atentado e descobre que todas as vítimas conheciam a localização de uma instalação escondida.',
      narrativeText:
        'Nos jardins sombrios da cidadela, você intercepta o assassino fantasma no momento do bote: não é um mercenário comum, mas um autômato furtivo silencioso que recua na fumaça após o combate. Cruzando os arquivos protegidos do arquivista salvo, surge o elo secreto: cada vítima morta guardava fragmentos da localização de uma instalação oculta.',
      choices: [
        {
          id: 'A',
          label: 'Unir o fragmento salvo às listas anteriores e recolher relíquias do autômato',
          hint: '',
          conclusionText:
            'Os fragmentos juntos apontam para uma região vazia dos mapas onde fica a instalação escondida. Antes de seguir para lá, extraia matéria-fantasma em um depósito próximo para enxergar através da camuflagem absoluta.',
          tag: 'revelacao',
          effects: {
            creditsDelta: 1850,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Recuperar Toxina Neural de Emboscada e registros intactos do invasor',
          hint: '',
          conclusionText:
            'Você garante cápsulas de toxina tática e o código de retorno do autômato fugitivo. Vá agora ao depósito próximo e extraia matéria-fantasma para calibrar rastreadores de fase.',
          tag: 'cacada',
          effects: {
            creditsDelta: 1780,
            renownDelta: 11,
            consumableId: 'con_mantis',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · O predador invisível',
      title: '12. Rastreadores de Fase',
      requiredRenown: 425,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo matéria-fantasma e minerais sombrios, você constrói sensores capazes de enxergar frotas invisíveis.',
      narrativeText:
        'Extraindo matéria-fantasma e minerais sombrios nas fendas de um planetoide silente, sua equipe acopla emissores de fase aos radares da nave. Agora até objetos sem rastro térmico ou gravitacional projetam sombras sutis no visor.',
      choices: [
        {
          id: 'A',
          label: 'Calibrar lentes com matéria-fantasma pura para revelar frotas camufladas',
          hint: '',
          conclusionText:
            'As lentes enxergam perfeitamente o rastro de naves invisíveis a longa distância. Leve o mapa da instalação oculta ao último conselho no próximo planeta habitado.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            resourceId: 'materia_fantasma',
            resourceQty: 3,
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Disruptor Etérico de Núcleo para desestabilizar escudos invisíveis',
          hint: '',
          conclusionText:
            'O disruptor quebra rapidamente barreiras de naves furtivas em combate fechado. Siga ao posto habitado indicado para alinhar a investida final com {FAC_A} e {FAC_B}.',
          tag: 'armamento',
          effects: {
            creditsDelta: 1950,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'disruptor_eterico' },
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · O predador invisível',
      title: '13. A Operação Maior',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} descobrem que os crimes escondem uma instalação inteira e armam sua nave para invadi-la.',
      narrativeText:
        'Ao revelar que os assassinatos eliminam sistematicamente todos que sabem onde fica a instalação oculta, até os {FAC_B} compreendem que a ameaça é autônoma e maior do que qualquer contrato antigo. {FAC_A} e {FAC_B} equipam sua nave para atravessar a zona invisível.',
      choices: [
        {
          id: 'A',
          label: 'Receber um Bastião Espelhado Refletor da {FAC_A} para a aproximação',
          hint: '',
          conclusionText:
            'O bastião espelhado devolve parte dos disparos caso sentinelas camufladas abram fogo em órbita. Salte para o setor vazio apontado pelas coordenadas reunidas e escaneie o planeta alvo.',
          tag: 'ordem_oculta',
          effects: {
            creditsDelta: 2150,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'bastião_espectral_espelhado' },
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Exigir apoio total dos {FAC_B} com combustível, suprimentos e pagamento duplo',
          hint: '',
          conclusionText:
            'Os {FAC_B} abastecem sua nave por completo e garantem recompensa elevada pela destruição do segredo. Salte agora ao quadrante indicado e escaneie o planeta alvo em órbita.',
          tag: 'cacadores',
          effects: {
            creditsDelta: 2350,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 45,
            suppliesDelta: 40,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · O predador invisível',
      title: '14. O Mundo que Não Existe',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Seus sensores de fase revelam a instalação secreta oculta em um mundo invisível nos mapas comuns.',
      narrativeText:
        'No centro do quadrante dado como vazio, os emissores de matéria-fantasma revelam um mundo escuro envolto por cúpulas de camuflagem monumental. Na órbita baixa, plataformas furtivas patrulham em silêncio absoluto prontas para apagar qualquer visitante.',
      choices: [
        {
          id: 'A',
          label: 'Deslizar no rastro de um satélite cego para pousar na borda da instalação',
          hint: '',
          conclusionText:
            'Você atravessa o véu externo sem disparar os sensores automáticos das plataformas orbitais. Realize agora uma expedição em solo no complexo alvo para derrubar o anel de defesa.',
          tag: 'furtividade',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Módulo Camaleão Diplomático para burlar a segurança externa',
          hint: '',
          conclusionText:
            'A camuflagem ativa reduz drasticamente o risco contra patrulhas locais no complexo escondido. Desça agora em expedição em solo no planeta alvo.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_guarnicao_local_nv4' },
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · O predador invisível',
      title: '15. Os Sentinelas do Silêncio',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você neutraliza os postos avançados da instalação escondida e descobre hangares gigantescos sob o véu.',
      narrativeText:
        'Nas passarelas sem iluminação do perímetro externo, sua expedição abate autômatos assassinos idênticos ao que atacou a cidadela Mantis. Dentro da torre de controle da doca, os mapas revelam algo assombroso abaixo da crosta: hangares imensos abarrotados de naves invisíveis prontas para decolar.',
      choices: [
        {
          id: 'A',
          label: 'Capturar as chaves da rede furtiva e ligas avançadas dos hangares externos',
          hint: '',
          conclusionText:
            'Com as chaves em mãos, você tem acesso aos túneis do núcleo da instalação. Antes de avançar até o centro, extraia matéria-fantasma nos coletores externos para blindar seu sistema contra apagamentos.',
          tag: 'controle',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'ligas_avancadas',
            resourceQty: 3,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Sabotar os lançadores de drones assassinos mesmo sob contra-ataque furtivo',
          hint: '',
          conclusionText:
            'Os estilhaços ferem parte da tripulação, mas impedem que novos assassinos sejam despachados contra os líderes Mantis. Vá ao ponto próximo e extraia recursos sombrios para o avanço final.',
          tag: 'sacrificio',
          effects: {
            creditsDelta: 2650,
            renownDelta: 12,
            crewHealthDelta: -8,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — A última sombra
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · A última sombra',
      title: '16. Véu de Proteção',
      requiredRenown: 565,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo matéria-fantasma e ligas antigas, você fortalece sua nave antes de penetrar o núcleo da frota invisível.',
      narrativeText:
        'Extraindo matéria-fantasma e tecnologia antiga junto aos estabilizadores da instalação secreta, sua equipe sela as blindagens para suportar um confronto direto no centro de comando da frota oculta.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar tecnologia antiga e kits de reparo para a incursão decisiva',
          hint: '',
          conclusionText:
            'Com módulos antigos e reparos prontos, você sobe à órbita para mapear o coração da instalação escondida. Escaneie o planeta e o complexo alvo em órbita.',
          tag: 'preparo',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Armadura de Véu Dimensional contra ataques furtivos na câmara central',
          hint: '',
          conclusionText:
            'A armadura reduz 82% dos impactos psíquicos e de terror sombrio dentro das câmaras ocultas. Execute agora o escaneamento orbital profundo da instalação.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_sombrio_nv4' },
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · A última sombra',
      title: '17. A Frota Inexistente',
      requiredRenown: 600,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você mapeia toda a frota de naves invisíveis controlada por um sistema de inteligência furtiva central.',
      narrativeText:
        'Com os leitores de fase no máximo, toda a verdade da instalação se revela na tela: centenas de cruzadores e caças invisíveis repousam prontos sob o comando de uma inteligência artificial furtiva central, mantendo vigilância silenciosa sobre todo o espaço Mantis.',
      choices: [
        {
          id: 'A',
          label: 'Mapear o núcleo da inteligência furtiva e a rota dos hangares inferiores',
          hint: '',
          conclusionText:
            'Você trava a câmara exata onde a inteligência comanda cada nave invisível e cada assassino da rede. Realize agora uma expedição em solo no complexo alvo.',
          tag: 'precisao',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Forçar uma varredura ativa para testar a resposta das baterias camufladas',
          hint: '',
          conclusionText:
            'Disparos invisíveis arranham o casco antes de você romper o escudo externo, mas revelam todos os pontos cegos da câmara central. Desça agora em expedição em solo.',
          tag: 'audacia',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            hullDelta: -12,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · A última sombra',
      title: '18. O Sistema Preventivo',
      requiredRenown: 635,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No núcleo da instalação, a inteligência furtiva revela que elimina qualquer investigador para permanecer oculta para sempre.',
      narrativeText:
        'No salão negro cercado por espelhos sem reflexo, a inteligência furtiva desperta diante da sua equipe e repete a mensagem conhecida: "A sombra está acordada." Projetada para jamais ser descoberta por civilização alguma, ela ordena execuções preventivas contra quem quer que chegue perto da verdade — até que você derruba sua guarda de elite e isola o terminal mestre.',
      choices: [
        {
          id: 'A',
          label: 'Travar a frota invisível em espera e recuperar artefatos do terminal central',
          hint: '',
          conclusionText:
            'A inteligência fica contida sob sua chave temporária enquanto a galáxia respira aliviada. Vá ao posto habitado indicado e ouça as propostas finais da {FAC_A} e dos {FAC_B}.',
          tag: 'controle',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Capturar cápsulas de Toxina Neural e códigos de comando da frota inteira',
          hint: '',
          conclusionText:
            'Você sai da câmara com autoridade para destruir o sistema, assumir a frota ou entregá-la à {FAC_A}. Siga ao encontro habitado combinado para decidir o destino das sombras.',
          tag: 'estrategia',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            consumableId: 'con_mantis',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · A última sombra',
      title: '19. Mestres das Sombras',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} quer integrar a inteligência à sua defesa; {FAC_B} querem destruí-la; você também pode tomá-la para si.',
      narrativeText:
        'No último encontro sigiloso com representantes da {FAC_A} e dos {FAC_B}, cada organização revela seu desejo derradeiro. A {FAC_A} propõe integrar a inteligência e a frota invisível à sua rede de defesa; os {FAC_B} exigem apagá-la em cinzas; e o terminal mestre também responde ao seu próprio comando.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar suprimentos e apoio das duas facções enquanto mantém sigilo sobre sua escolha',
          hint: '',
          conclusionText:
            '{FAC_A} e {FAC_B} reabastecem combustível e provisões confiando em sua frieza cirúrgica até o fim. Retorne agora em expedição em solo ao coração da instalação escondida.',
          tag: 'sigilo',
          effects: {
            creditsDelta: 3500,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            fuelDelta: 50,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Assumir controle independente da decisão final como único executor do contrato',
          hint: '',
          conclusionText:
            'Em silêncio absoluto, ambas as organizações recuam das docas deixando o destino da frota invisível apenas em suas mãos. Parta agora para a expedição final em *A última sombra*.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 3900,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · A última sombra',
      title: '20. A Última Sombra',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Diante da inteligência furtiva e da frota invisível, você decide destruí-la, assumir o controle ou integrá-la à {FAC_A}.',
      narrativeText:
        'Na câmara silenciosa onde a frota invisível aguarda um único sinal para desaparecer no cosmos ou obedecer a um novo mestre, a última verdade das Mantis se impõe: mesmo entre os maiores mestres da furtividade, sempre existe algo escondido nas sombras. Escolha o destino definitivo do sistema.',
      choices: [
        {
          id: 'A',
          label: 'Destruir o sistema de inteligência furtiva e inutilizar toda a frota invisível',
          hint: '',
          conclusionText:
            'Você sobrecarrega os núcleos da instalação escondida e vê dezenas de naves invisíveis perderem a camuflagem e silenciarem para sempre. Os {FAC_B} declaram o contrato impossível finalmente encerrado — ainda que ninguém jamais tenha certeza se não restou outra sombra adormecida além das fronteiras.',
          tag: 'destruir_sistema',
          effects: {
            creditsDelta: 6500,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 14,
            resourceId: 'materia_fantasma',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Assumir pessoalmente o controle da inteligência e da frota de naves invisíveis',
          hint: '',
          conclusionText:
            'Você apaga os protocolos de extermínio cego e grava apenas sua assinatura como comandante supremo da frota invisível. Desaparecendo dos radares de toda a galáxia com um poder que nem {FAC_A} nem {FAC_B} conseguem rastrear, você se torna a verdadeira última sombra.',
          tag: 'assumir_frota',
          effects: {
            creditsDelta: 7500,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -4,
            resourceId: 'materia_escura',
            resourceQty: 2,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Convencer a {FAC_A} a integrar o sistema às defesas territoriais em pacto com a {FAC_B}',
          hint: '',
          conclusionText:
            'Você reescreve os alvos preventivos do sistema e transfere sua guarda à {FAC_A} em acordo de proteção mútua com a {FAC_B}: seus mundos tornam-se absolutamente invioláveis por qualquer invasor externo. A paz regressa às facções Mantis — protegida agora por sentinelas que ninguém na galáxia jamais conseguirá enxergar.',
          tag: 'integrar_ordem',
          effects: {
            creditsDelta: 6900,
            renownDelta: 24,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            resourceId: 'tecnologia_antiga',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'emissor_gama_pulsar' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const VAELORIANOS_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'vaelorianos',
  factionIds: ['fac_vaelorianos_1', 'fac_vaelorianos_2'],
  speciesId: 'vaelorianos',
  title: 'O Dilúvio das Estrelas',
  themes: 'Diplomacia · Ecologia · Exploração oceânica',
  premise:
    'Oceanos de diferentes planetas começam a apresentar uma alteração inexplicável. A água muda de composição, espécies marinhas migram simultaneamente e antigos oceanos subterrâneos começam a emergir na superfície.',
  accentColor: '#2dd4bf',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O mar que se move
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O mar que se move',
      title: '1. Marés Sem Tempestade',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} pede que você investigue oceanos em elevação inexplicável enquanto a {FAC_B} cede equipamentos.',
      narrativeText:
        'Nos cais translúcidos da {FAC_A}, navegadores entoam alertas hidroacústicos sobre um mundo vizinho onde os mares sobem metros por semana sem nenhuma tempestade ou alteração climática. Pesquisadores da {FAC_B} relatam sinais parecidos em outros oceanos e oferecem sondas e sensores de monitoramento para a expedição.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o contrato oceânico da {FAC_A} e uma Bomba Líquida Orbital',
          hint: '',
          conclusionText:
            'A {FAC_A} instala uma Bomba Líquida Orbital para coletar amostras das águas em ascensão. Salte até o planeta afetado pela elevação dos oceanos e escaneie o planeta alvo em órbita.',
          tag: 'talassocracia',
          effects: {
            creditsDelta: 420,
            renownDelta: 8,
            giveEquipment: { category: 'extractor', itemId: 'bomba_liquida_mk1' },
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Equipar os sensores ambientais da {FAC_B} e levar sonda',
          hint: '',
          conclusionText:
            'A {FAC_B} cede uma sonda orbital de leitura hidrográfica e abastece seus tanques para a travessia. Siga até o planeta onde o mar começou a subir e escaneie o planeta alvo.',
          tag: 'assembleia',
          effects: {
            creditsDelta: 360,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O mar que se move',
      title: '2. Correntes Submersas',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Em órbita do mundo alagado, você detecta cardumes migrando juntos e pulsos regulares vindos do fundo do mar.',
      narrativeText:
        'Ao escanear o planeta azul-turquesa, você vê arquipélagos inteiros recém-cobertos pelo mar e milhões de criaturas marinhas migrando na mesma direção em linha reta. Debaixo de uma fossa oceânica aberta, uma fonte desconhecida emite pulsos rítmicos de energia a intervalos exatos.',
      choices: [
        {
          id: 'A',
          label: 'Rastrear os pulsos regulares até a abertura submersa na fossa abissal',
          hint: '',
          conclusionText:
            'A triangulação aponta uma estrutura submersa emitindo energia perto de recifes rasos recém-emergidos. Desça agora em expedição em solo no planeta alvo para investigar a fonte.',
          tag: 'pesquisa',
          effects: {
            creditsDelta: 550,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Carregar Fluido Hidropressurizado Vaelor para suportar o mergulho na fossa',
          hint: '',
          conclusionText:
            'Com fluido pressurizado de reserva, sua equipe e embarcação estão preparadas contra correntes violentas no local. Realize agora uma expedição em solo no planeta alvo.',
          tag: 'cautela',
          effects: {
            creditsDelta: 490,
            renownDelta: 8,
            consumableId: 'con_vaelorianos',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O mar que se move',
      title: '3. O Farol Submerso',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você encontra uma antiga estrutura submersa pulsando energia enquanto oceanos subterrâneos rompem até a superfície.',
      narrativeText:
        'Descendo pelas águas agitadas acima da falha abissal, sua equipe encontra uma cúpula metálica coberta de corais milenares pulsando em harmonia com tremores no fundo do mar. Fissuras ao redor bombeiam grandes volumes de água subterrânea de composição química incomum para o oceano superficial.',
      choices: [
        {
          id: 'A',
          label: 'Coletar leituras dos pulsos de energia e marcar os jatos de água subterrânea',
          hint: '',
          conclusionText:
            'As emissões seguem um ritmo de sincronização idêntico aos sinais detectados pela {FAC_B} em outros sistemas. Antes de retornar, extraia amostras dessa água subterrânea e sais no depósito próximo.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 690,
            renownDelta: 8,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Armação Pressurizada de Campo para trabalhar sob alta pressão',
          hint: '',
          conclusionText:
            'A armação reduz bastante os riscos em fossas profundas e correntes pressurizadas. Vá agora até a fenda líquida próxima e extraia água subterrânea para análise completa.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 610,
            renownDelta: 8,
            giveEquipment: { category: 'suit', itemId: 'prot_pressao_nv2' },
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O mar que se move',
      title: '4. Águas da Profundidade',
      requiredRenown: 145,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai amostras da água subterrânea que emerge das fendas e descobre microrganismos comuns a outros mundos.',
      narrativeText:
        'Extraindo água subterrânea e sais minerais junto aos gêiseres submersos, o laboratório de bordo revela algo extraordinário: além da salinidade alterada, a água traz esporos e micróbios exatos de mares situados a anos-luz dali.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar tanques selados de água subterrânea para perícia diplomática em Vaelor',
          hint: '',
          conclusionText:
            'Os frascos selados mantêm vivos os micróbios e minerais estranhos sem contaminação. Leve essas amostras ao próximo planeta habitado e converse com a {FAC_A} e a {FAC_B}.',
          tag: 'evidencia',
          effects: {
            creditsDelta: 810,
            renownDelta: 8,
            resourceId: 'agua_subterranea',
            resourceQty: 5,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Sifão Criogênico Subglacial para bombear amostras raras com rapidez',
          hint: '',
          conclusionText:
            'O sifão avançado acelera bastante extrações líquidas em águas profundas e geladas. Siga ao porto habitado indicado para apresentar as descobertas aos Vaelorianos.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 740,
            renownDelta: 8,
            giveEquipment: { category: 'extractor', itemId: 'bomba_criogenica_mk2' },
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O mar que se move',
      title: '5. A Voz de Outros Mares',
      requiredRenown: 180,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} confirmam que vários oceanos estão mudando em sincronia e apontam um segundo mundo afetado.',
      narrativeText:
        'No porto aberto de Vaelor, diplomatas da {FAC_A} e biólogos da {FAC_B} comparam seus frascos aos de três outros sistemas distantes: as composições são idênticas. Uma força subterrânea oculta está misturando os mares entre planetas. Você recebe missão de investigar o segundo nó do fenômeno.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o mandato comercial de monitoramento da {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} entrega cartas de navegação aberta e créditos adiantados para proteger as rotas portuárias. Salte agora até o segundo mundo oceânico em transformação e escaneie o planeta alvo.',
          tag: 'talassocracia',
          effects: {
            creditsDelta: 1000,
            renownDelta: 9,
            xpBonus: 100,
          },
        },
        {
          id: 'B',
          label: 'Equipar o Escâner de Fauna & Amostras da {FAC_B}',
          hint: '',
          conclusionText:
            'O escâner ajuda a catalogar espécies marinhas em migração e reduz riscos com predadores oceânicos. Vá agora ao próximo sistema alterado e escaneie o planeta alvo em órbita.',
          tag: 'assembleia',
          effects: {
            creditsDelta: 910,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            giveEquipment: { category: 'suit', itemId: 'escaner_fauna' },
            xpBonus: 100,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — A rede dos oceanos
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · A rede dos oceanos',
      title: '6. Corredores Líquidos',
      requiredRenown: 215,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'No segundo mundo afetado, você localiza dutos subterrâneos que transportam água e vida entre planetas distantes.',
      narrativeText:
        'Em órbita de um mundo coberto por atóis brilhantes, seus sensores detectam enormes redemoinhos conectando o oceano a cavernas profundas que se estendem além da crosta — como se o próprio subsolo carregasse canais espaciais de água e vida.',
      choices: [
        {
          id: 'A',
          label: 'Calibrar um Scanner de Longo Alcance para mapear a rede sob os atóis',
          hint: '',
          conclusionText:
            'O scanner revela uma rede interconectada ligando vários sistemas aquáticos por dutos ocultos. Desça agora em expedição em solo no planeta alvo para acessar o terminal de controle local.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 1120,
            renownDelta: 9,
            giveEquipment: { category: 'utility', itemId: 'scanner_longo_alcance' },
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Sincronizar o curso com a migração dos cardumes rumo ao ponto de entrada',
          hint: '',
          conclusionText:
            'Seguindo os grandes cardumes, você encontra um portal submerso sem danos de tempestade. Realize agora uma expedição em solo no planeta alvo.',
          tag: 'ecologia',
          effects: {
            creditsDelta: 1200,
            renownDelta: 10,
            xpBonus: 110,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · A rede dos oceanos',
      title: '7. A Rede dos Oceanos',
      requiredRenown: 250,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que uma antiga tecnologia interliga oceanos de planetas inteiros — e uma falha está gerando desequilíbrios.',
      narrativeText:
        'Dentro das câmaras submersas iluminadas por algas fosforescentes, sua expedição ativa os painéis antigos. O segredo se abre diante dos seus olhos: uma antiga tecnologia subterrânea conecta os oceanos de vários planetas, trocando água, minerais e organismos microscópicos para manter a vida estável — mas uma falha grave no sistema de distribuição começou a inundar uns mundos e secar outros.',
      choices: [
        {
          id: 'A',
          label: 'Extrair amostras de aerogel vivo e os relatórios da falha de distribuição',
          hint: '',
          conclusionText:
            'O aerogel vedante permite conter vazamentos locais enquanto você investiga a causa do colapso. Siga agora ao depósito próximo e extraia biomassa marinha para estabilizar os ecossistemas locais.',
          tag: 'engenharia',
          effects: {
            creditsDelta: 1350,
            renownDelta: 10,
            resourceId: 'aerogel_vivo',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Reencaminhar manualmente as válvulas da câmara para salvar um recife habitado',
          hint: '',
          conclusionText:
            'A pressão das válvulas castiga a equipe na saída, mas evita que o recife próximo seja arrastado pela correnteza. Vá agora ao setor de extração indicado e recolha biomassa marinha saudável.',
          tag: 'sacrificio',
          effects: {
            creditsDelta: 1400,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · A rede dos oceanos',
      title: '8. Colheita Coralina',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai biomassa marinha para salvar espécies deslocadas pelas falhas de fluxo da rede oceânica.',
      narrativeText:
        'Extraindo biomassa marinha e compostos orgânicos em águas agitadas por novas correntes frias, sua tripulação recolhe culturas vitais para repovoar recifes afetados pela mudança repentina de salinidade.',
      choices: [
        {
          id: 'A',
          label: 'Equipar um Módulo Coletor Biológico de Nave para ampliar reservas vivas',
          hint: '',
          conclusionText:
            'O módulo acelera a coleta biológica em mundos oceânicos e florestas submersas. Siga agora ao planeta habitado indicado e informe à {FAC_A} e à {FAC_B} sobre a rede de oceanos.',
          tag: 'biologia',
          effects: {
            creditsDelta: 1420,
            renownDelta: 10,
            giveEquipment: { category: 'extractor', itemId: 'coletor_biologico_nave_mk1' },
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Selecionar biomassa marinha pura e suprimentos oceânicos para os portos locais',
          hint: '',
          conclusionText:
            'As culturas conservam diversas espécies que estavam prestes a perecer na migração forçada. Vá ao porto habitado combinado e participe do debate entre {FAC_A} e {FAC_B}.',
          tag: 'preservacao',
          effects: {
            creditsDelta: 1480,
            renownDelta: 10,
            resourceId: 'biomassa_marinha',
            resourceQty: 5,
            suppliesDelta: 30,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · A rede dos oceanos',
      title: '9. Água ou Lucro?',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} quer controlar a rede para abastecimento hídrico; {FAC_B} exige restauração sem exploração comercial.',
      narrativeText:
        'Na assembleia flutuante sobre as ondas de Vaelor, a revelação da rede interplanetária acende uma disputa acalorada. A {FAC_A} propõe assumir o controle dos dutos para garantir abastecimento hídrico e rotas comerciais seguras; a {FAC_B} exige restaurar a rede como patrimônio natural livre de exploração comercial.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar o projeto de infraestrutura hídrica controlado pela {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} libera financiamento amplo para localizar o núcleo central, enquanto a {FAC_B} teme pela vida silvestre. Logo depois, alertas mostram um planeta vizinho sofrendo queda brusca do nível do mar — escaneie o planeta alvo.',
          tag: 'talassocracia',
          effects: {
            creditsDelta: 1680,
            renownDelta: 11,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Defender a restauração ecológica livre proposta pela {FAC_B}',
          hint: '',
          conclusionText:
            'A {FAC_B} celebra sua defesa dos oceanos livres e repassa registros valiosos de correntes antigas. Sem demora, um mundo vizinho começa a drenar rapidamente para o subsolo — escaneie o planeta indicado.',
          tag: 'assembleia',
          effects: {
            creditsDelta: 1520,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · A rede dos oceanos',
      title: '10. O Mar que Desaparece',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você localiza um planeta perdendo seus oceanos para a rede e detecta vestígios mais antigos que a história Vaeloriana.',
      narrativeText:
        'Em órbita de um mundo antes oceânico onde imensos leitos marinhos agora aparecem expostos ao sol, seus sensores registram bilhões de litros descendo por sumidouros geométricos. Nas paredes expostas das fossas antigas brilham relevos arquitetônicos desconhecidos de qualquer época Vaeloriana.',
      choices: [
        {
          id: 'A',
          label: 'Registrar as inscrições expostas no fundo seco e localizar o templo submerso',
          hint: '',
          conclusionText:
            'As inscrições pertencem a uma língua hidroacústica arcaica anterior ao surgimento dos Vaelorianos. Desça agora em expedição em solo no planeta alvo para examinar o santuário exposto.',
          tag: 'arqueologia',
          effects: {
            creditsDelta: 1700,
            renownDelta: 10,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Manto Criogênico Dissipador para suportar variações térmicas na descida',
          hint: '',
          conclusionText:
            'O escudo dissipa descargas térmicas e recarrega rapidamente em áreas expostas. Realize agora uma expedição em solo nas fossas recém-reveladas.',
          tag: 'defesa',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'manto_criogenico_dissipador' },
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · A rede dos oceanos',
      title: '11. Os Arquitetos das Águas',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você encontra provas de que uma civilização aquática muito mais antiga que os Vaelorianos criou toda a rede oceânica.',
      narrativeText:
        'Caminhando entre pilares de calcário translúcido onde repousam esqueletos fósseis colossais e mapas estelares em conchas cristalinas, sua equipe confirma a verdade surpreendente: toda a rede de oceanos foi construída por uma civilização aquática extinta milhões de anos antes dos Vaelorianos — e seu núcleo central acaba de puxar toda a água rumo à origem.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar os mapas estelares em concha e relíquias dos antigos construtores',
          hint: '',
          conclusionText:
            'As relíquias revelam as coordenadas exatas do planeta central de controle da rede aquática. Antes de partir para lá, extraia sais e água pura em um depósito próximo para preparar o equilíbrio de bordo.',
          tag: 'descoberta',
          effects: {
            creditsDelta: 1850,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Recolher Fluido Hidropressurizado e desviar parte do fluxo para salvar o porto local',
          hint: '',
          conclusionText:
            'Você evita a morte dos recifes rasos restantes e guarda reservatórios de Fluido Hidropressurizado extra. Vá agora ao setor de extração indicado para estocar água e sais minerais.',
          tag: 'socorro',
          effects: {
            creditsDelta: 1780,
            renownDelta: 11,
            consumableId: 'con_vaelorianos',
            consumableQty: 2,
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · A rede dos oceanos',
      title: '12. Lastro para o Abismo',
      requiredRenown: 425,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai água limpa e sais minerais para proteger nave e tripulação rumo ao planeta central da rede.',
      narrativeText:
        'Extraindo água pura e sais minerais sob chuvas ácidas provocadas pelo choque climático na fronteira, sua tripulação abastece os sistemas de suporte vital e prepara o casco para mergulhar em profundidades abissais desconhecidas.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar reservas de água pura, oxigênio e combustível para o salto longo',
          hint: '',
          conclusionText:
            'Com suprimentos hídricos e tanques cheios, sua nave está pronta para alcançar o coração da rede aquática. Siga ao posto habitado indicado e converse com {FAC_A} e {FAC_B}.',
          tag: 'logistica',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            resourceId: 'sais',
            resourceQty: 5,
            fuelDelta: 45,
            consumableId: 'oxigenio',
            consumableQty: 2,
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Exoesqueleto de Alta Pressão para suportar fossas oceânicas extremas',
          hint: '',
          conclusionText:
            'O exoesqueleto protege sua equipe contra pressão esmagadora no fundo dos oceanos centrais. Vá agora ao porto habitado combinado para reunir os apoios finais.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1950,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_pressao' },
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · A rede dos oceanos',
      title: '13. O Tratado das Ondas',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} suspendem a disputa diante da revelação pré-vaeloriana e equipam sua expedição ao planeta central.',
      narrativeText:
        'Ao compreenderem que a rede pertence a ancestrais muito anteriores aos próprios Vaelorianos — e que todas as colônias correm risco de dilúvio ou seca total —, {FAC_A} e {FAC_B} assinam um pacto temporário de socorro e preparam sua nave para o planeta central.',
      choices: [
        {
          id: 'A',
          label: 'Receber um Feixe Criogênico Subzero e escolta comercial da {FAC_A}',
          hint: '',
          conclusionText:
            'O feixe térmico ajuda a abrir passagem entre barreiras de gelo e sensores antigos no planeta central. Salte agora ao mundo indicado pelos mapas antigos e escaneie o planeta alvo.',
          tag: 'talassocracia',
          effects: {
            creditsDelta: 2200,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'feixe_criogenico_pressao' },
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Aceitar um Casulo Bio-Adaptativo e suprimentos completos da {FAC_B}',
          hint: '',
          conclusionText:
            'O casulo regenera rapidamente sob pressões e ataques inesperados enquanto a {FAC_B} envia pesquisadores de apoio. Vá ao sistema central indicado e escaneie o planeta alvo em órbita.',
          tag: 'assembleia',
          effects: {
            creditsDelta: 2100,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            giveEquipment: { category: 'shield', itemId: 'casulo_bio_adaptativo' },
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · A rede dos oceanos',
      title: '14. O Mundo Sem Terra',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você alcança o planeta central coberto por um oceano imenso e localiza uma gigantesca estrutura submersa no abismo.',
      narrativeText:
        'Entrando em órbita de um mundo inteiramente azul sem uma única ilha à vista, ciclones colossais giram ao redor de um ponto calmo no hemisfério sul. Debaixo de dezenas de quilômetros de água cristalina repousa uma gigantesca estrutura submersa onde convergem todas as correntes da rede.',
      choices: [
        {
          id: 'A',
          label: 'Localizar o olho calmo da tempestade para pousar e submergir sobre a cúpula',
          hint: '',
          conclusionText:
            'O olho do ciclone oferece entrada segura até os anéis de eclusa da estrutura submersa. Desça agora em expedição em solo no planeta alvo para atravessar as comportas externas.',
          tag: 'navegacao',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Traje Blindado Anti-Predador para enfrentar fauna abissal gigante',
          hint: '',
          conclusionText:
            'O traje protege sua equipe contra predadores marinhos que guardam o acesso à estrutura antiga. Realize agora uma expedição em solo no oceano do planeta central.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2250,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_fauna_nv3' },
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · A rede dos oceanos',
      title: '15. Eclusas do Abismo',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você atravessa as comportas externas da gigantesca estrutura submersa e abre o acesso à câmara primordial.',
      narrativeText:
        'Descendo pelas galerias inundadas sob luz azulada intensa, sua expedição afasta leviatãs territoriais e reequilibra as câmaras de descompressão externas. Atrás dos portões de coral mineralizado brilha o salão central onde correntes inteiras de mundos distantes se encontram.',
      choices: [
        {
          id: 'A',
          label: 'Capturar módulos de tecnologia antiga nas eclusas e abrir o túnel principal',
          hint: '',
          conclusionText:
            'Os módulos trazem os protocolos linguísticos da civilização aquática original. Antes de entrar na câmara central, extraia biomassa viva nas bordas do abismo para sintonizar o tradutor orgânico.',
          tag: 'estrategia',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Estabilizar os dutos de pressão manualmente mesmo sob ondas abissais violentas',
          hint: '',
          conclusionText:
            'Os impactos fatigam a tripulação, mas impedem que uma onda gigante varra a superfície enquanto você avança. Siga ao ponto próximo e extraia biomassa viva para calibrar o contato com a mente central.',
          tag: 'coragem',
          effects: {
            creditsDelta: 2650,
            renownDelta: 12,
            crewHealthDelta: -8,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — O oceano primordial
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · O oceano primordial',
      title: '16. A Linguagem das Águas',
      requiredRenown: 565,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo biomassa viva e compostos orgânicos, você prepara o tradutor hidroacústico para falar com a inteligência central.',
      narrativeText:
        'Extraindo biomassa viva e organismos simbióticos nas correntes quentes ao redor da cúpula abissal, sua equipe constrói um conversor hidroacústico vivo capaz de dialogar com a tecnologia antiga do oceano.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar biomassa viva pura e kits de reparo para a descida definitiva',
          hint: '',
          conclusionText:
            'O conversor orgânico e os kits de reparo deixam a equipe pronta para o contato no núcleo abissal. Execute agora uma varredura orbital profunda sobre o coração da estrutura submersa.',
          tag: 'preparo',
          effects: {
            creditsDelta: 2650,
            renownDelta: 11,
            resourceId: 'biomassa_viva',
            resourceQty: 3,
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Blindagem Abissal Titânica para suportar o centro do oceano primordial',
          hint: '',
          conclusionText:
            'A blindagem reduz 82% do dano por pressão extrema nas profundezas do núcleo. Escaneie agora a órbita do planeta central para mapear a câmara da inteligência.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_pressao_nv4' },
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · O oceano primordial',
      title: '17. O Coração da Circulação',
      requiredRenown: 600,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você identifica no centro da estrutura uma inteligência tentando reconstruir os oceanos de sua civilização perdida.',
      narrativeText:
        'A leitura profunda atravessa o manto oceânico e revela a atividade da gigantesca estrutura submersa: uma inteligência antiga governa cada corrente entre planetas, drenando e misturando águas numa tentativa obstinada de recriar os oceanos exatos da sua civilização original desaparecida.',
      choices: [
        {
          id: 'A',
          label: 'Mapear a frequência exata da inteligência para iniciar diálogo pacífico em solo',
          hint: '',
          conclusionText:
            'Você localiza o santuário interno onde a inteligência projeta sua voz na água viva. Realize agora uma expedição em solo no planeta alvo para confrontá-la diretamente.',
          tag: 'diplomacia',
          effects: {
            creditsDelta: 2800,
            renownDelta: 11,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Aproximar-se dos vórtices centrais para gravar todas as rotas de bombeamento',
          hint: '',
          conclusionText:
            'A turbulência castiga o casco antes de você recuperar o controle, mas entrega todos os canais da rede aquática. Desça agora em expedição em solo até a câmara primordial.',
          tag: 'audacia',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            hullDelta: -12,
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · O oceano primordial',
      title: '18. Vida Não Reconhecida',
      requiredRenown: 635,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'A inteligência declara que não reconhece as espécies atuais como formas de vida legítimas e ignora o desastre que causa.',
      narrativeText:
        'No domo silencioso cercado por paredes vivas de água suspensa, seu tradutor hidroacústico conecta-se à inteligência abissal. A resposta dela gela a cabine: para seus registros antigos, os Vaelorianos e todas as espécies atuais são apenas desvios biológicos temporários sem legitimidade — e ela continuará reerguendo o oceano primordial custe o que custar aos mundos de hoje.',
      choices: [
        {
          id: 'A',
          label: 'Pausar as bombas centrais com o tradutor e recolher artefatos da câmara',
          hint: '',
          conclusionText:
            'A inteligência aceita uma trégua breve para ouvir o julgamento final das espécies que afirma ignorar. Leve esse ultimato ao encontro decisivo no próximo planeta habitado com {FAC_A} e {FAC_B}.',
          tag: 'negociacao',
          effects: {
            creditsDelta: 3050,
            renownDelta: 12,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Obter os protocolos de controle e Fluido Hidropressurizado dos tanques primordiais',
          hint: '',
          conclusionText:
            'Você garante acesso completo para reescrever protocolos, desligar a rede ou propor um novo pacto vivo. Siga ao porto habitado indicado para decidir o destino dos oceanos com o povo Vaeloriano.',
          tag: 'preparo',
          effects: {
            creditsDelta: 2950,
            renownDelta: 12,
            consumableId: 'con_vaelorianos',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · O oceano primordial',
      title: '19. Recurso ou Vida Viva?',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} enfrentam o dilema final: administrar a água como recurso ou reconhecê-la como um elo vivo.',
      narrativeText:
        'Diante dos representantes da {FAC_A} e da {FAC_B}, o destino dos oceanos coloca à prova a própria alma Vaeloriana. Administrar a água como recurso comercial, desligar a rede para proteger cada mundo isolado ou estabelecer uma relação viva e igualitária com os sistemas aquáticos da galáxia?',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o mandato conjunto de {FAC_A} e {FAC_B} para selar o acordo no abismo',
          hint: '',
          conclusionText:
            'Ambas as facções abastecem sua nave com combustível e suprimentos completos e confiam em sua diplomacia para salvar os mares da região. Retorne agora em expedição em solo ao oceano primordial.',
          tag: 'uniao',
          effects: {
            creditsDelta: 3500,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            fuelDelta: 50,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Reivindicar voz soberana como mediador entre a inteligência antiga e os Vaelorianos',
          hint: '',
          conclusionText:
            'Com respeito solene, as frotas aguardam do lado de fora enquanto você desce sozinho para o encontro definitivo. Parta agora para a expedição final em *O oceano primordial*.',
          tag: 'diplomata',
          effects: {
            creditsDelta: 3900,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · O oceano primordial',
      title: '20. O Oceano Primordial',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'Diante da inteligência abissal, você modifica seus protocolos, desliga a rede ou cria uma nova relação viva entre os oceanos.',
      narrativeText:
        'No centro luminoso do oceano primordial, onde milhões de correntes entre planetas pulsam como um coração líquido, a inteligência antiga aguarda sua resposta. Modificar os protocolos permitirá administrar o fluxo hídrico em paz; desligar a rede devolverá cada mar ao seu curso natural; selar uma nova relação ensinará os Vaelorianos e a máquina a reconhecerem a água não apenas como recurso, mas como parte viva de todos os mundos.',
      choices: [
        {
          id: 'A',
          label: 'Modificar os protocolos para reconhecer a vida atual e equilibrar o fluxo hídrico',
          hint: '',
          conclusionText:
            'Você reescreve os critérios biológicos da inteligência antiga: ela passa a reconhecer os Vaelorianos e todas as espécies marinhas modernas como herdeiras legítimas dos mares, regulando os fluxos com precisão para abastecer a região sem causar mais dilúvios nem secas.',
          tag: 'modificar_protocolos',
          effects: {
            creditsDelta: 6800,
            renownDelta: 23,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 11,
            resourceId: 'aerogel_vivo',
            resourceQty: 4,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Desligar definitivamente a rede submersa para devolver a autonomia natural aos mares',
          hint: '',
          conclusionText:
            'Você encerra os reatores abissais e sela os canais entre planetas: o nível dos oceanos estabiliza de imediato e cada mundo volta a depender apenas do próprio clima e ciclo natural. A {FAC_A} reorganiza o comércio hídrico tradicional enquanto o oceano primordial volta ao descanso profundo.',
          tag: 'desligar_rede',
          effects: {
            creditsDelta: 6400,
            renownDelta: 22,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            resourceId: 'agua_subterranea',
            resourceQty: 5,
            giveEquipment: { category: 'weapon', itemId: 'bateria_artilharia_celestial' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Estabelecer uma nova relação viva entre os sistemas aquáticos e a inteligência antiga',
          hint: '',
          conclusionText:
            'Por meio da música hidroacústica e da ciência coralina, você convence a inteligência a formar um conselho vivo com as espécies atuais: em vez de tratar a água como simples mercadoria ou relíquia morta, os Vaelorianos consagram os oceanos interligados como um organismo sagrado compartilhado por toda a galáxia.',
          tag: 'nova_relacao',
          effects: {
            creditsDelta: 7400,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 15,
            resourceId: 'tecnologia_antiga',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const NAUTILIDEOS_MAEL_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'nautilideos_mael',
  factionIds: ['fac_nautilideos_mael_1', 'fac_nautilideos_mael_2'],
  speciesId: 'nautilideos_mael',
  title: 'O Abismo Congelado',
  themes: 'Exploração extrema · Guerra · Sobrevivência',
  premise:
    'Um planeta congelado começa a emitir sinais de calor vindos de seu interior. Os sensores detectam uma enorme estrutura sob quilômetros de gelo, e os sinais indicam que algo está tentando escapar.',
  accentColor: '#0284c7',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — O sinal sob o gelo
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · O sinal sob o gelo',
      title: '1. Silêncio na Geleira',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Os {FAC_B} contratam você para buscar uma expedição desaparecida enquanto a {FAC_A} assume o setor.',
      narrativeText:
        'Nos cais blindados contra nevascas dos {FAC_B}, capitães de comboio relatam o desaparecimento de uma equipe que transportava brocas pesadas para um planeta congelado que passou a emitir calor interno. Ao mesmo tempo, cruzadores da {FAC_A} fecham o perímetro militar da rota e assumem o controle estratégico da região.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o contrato militar de reconhecimento da {FAC_A} com torpedo abissal',
          hint: '',
          conclusionText:
            'A {FAC_A} instala o Torpedo Abissal de Mael em sua nave e concede salvo-conduto até o bloqueio glacial. Salte agora ao planeta congelado com assinaturas térmicas e escaneie o planeta alvo em órbita.',
          tag: 'armada',
          effects: {
            creditsDelta: 420,
            renownDelta: 8,
            giveEquipment: { category: 'weapon', itemId: 'torpedo_abissal_mael' },
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Firmar acordo de busca com os {FAC_B} e levar sonda orbital',
          hint: '',
          conclusionText:
            'Os {FAC_B} entregam os últimos códigos do comboio perdido, combustível extra e uma sonda orbital calibrada para fissuras glaciais. Siga até o planeta congelado e escaneie o planeta alvo.',
          tag: 'navegadores',
          effects: {
            creditsDelta: 370,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · O sinal sob o gelo',
      title: '2. Calor Sob o Gelo',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Em órbita do mundo glacial, você detecta colunas de calor subindo de uma estrutura imensa e localiza a última posição dos desaparecidos.',
      narrativeText:
        'Ao escanear o planeta branco envolto por tempestades criogênicas, seus sensores térmicos acendem um alerta vermelho: sob quilômetros de crosta gelada, uma estrutura gigantesca irradia calor constante como se algo lá dentro estivesse forçando passagem para cima. Perto de uma fenda fumegante repousam os sinais fracos do acampamento desaparecido.',
      choices: [
        {
          id: 'A',
          label: 'Mapear a fenda térmica mais profunda para descer direto ao ponto do comboio perdido',
          hint: '',
          conclusionText:
            'A leitura revela um túnel escavado na geleira até uma passagem aberta abaixo da crosta. Desça agora em expedição em solo no planeta alvo para investigar a abertura.',
          tag: 'exploracao',
          effects: {
            creditsDelta: 560,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Traje Isolante Básico e carregar Torpedo Criogênico antes da descida',
          hint: '',
          conclusionText:
            'Com proteção contra o frio da superfície e reserva tática pronta, sua equipe pode avançar pela nevasca com segurança. Realize agora uma expedição em solo no planeta alvo.',
          tag: 'preparo',
          effects: {
            creditsDelta: 480,
            renownDelta: 8,
            giveEquipment: { category: 'suit', itemId: 'prot_frio_nv1' },
            consumableId: 'con_mael',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · O sinal sob o gelo',
      title: '3. O Oceano Oculto',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você atravessa a passagem sob a crosta congelada e descobre um oceano interno colossal muito maior que o previsto.',
      narrativeText:
        'Descendo entre paredes de gelo azul cortadas pelas brocas abandonadas da expedição perdida, sua equipe alcança uma abóbada vertiginosa acima de águas negras agitadas por correntes quentes. Os sonares mergulham dezenas de quilômetros sem tocar o fundo: existe ali um oceano interno imenso e a estrutura submersa pulsa logo abaixo.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar os diários de perfuração dos {FAC_B} e sondar a borda do oceano interno',
          hint: '',
          conclusionText:
            'Os registros confirmam que a equipe recuou após algo responder do abismo com pulsos de calor e pressão. Antes de voltar à base, extraia amostras do gelo e da água do respiradouro próximo.',
          tag: 'registro',
          effects: {
            creditsDelta: 690,
            renownDelta: 8,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Instalar uma Bomba Líquida Orbital para coletar fluidos da fissura subglacial',
          hint: '',
          conclusionText:
            'A bomba prepara a nave para sifonar líquidos abissais e sais sem exposição direta às correntes frias. Vá agora ao depósito próximo e extraia gelo e água subterrânea.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 610,
            renownDelta: 8,
            giveEquipment: { category: 'extractor', itemId: 'bomba_liquida_mk1' },
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · O sinal sob o gelo',
      title: '4. Amostras da Fenda',
      requiredRenown: 145,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai gelo e água subterrânea da abertura glacial, revelando sinais químicos de estruturas ativas e vida resistente.',
      narrativeText:
        'Extraindo gelo pressurizado e água subterrânea aquecida na borda da passagem subglacial, os analisadores de bordo captam resíduos metálicos de liga desconhecida misturados a enzimas celulares adaptadas ao frio extremo e alta pressão.',
      choices: [
        {
          id: 'A',
          label: 'Selar cilindros de água subterrânea profunda para perícia imediata em Mael',
          hint: '',
          conclusionText:
            'Os cilindros provam que há organismos ativos e máquinas antigas funcionando sob a crosta de gelo. Leve essas provas ao próximo planeta habitado e converse com a {FAC_A} e os {FAC_B}.',
          tag: 'evidencia',
          effects: {
            creditsDelta: 820,
            renownDelta: 8,
            resourceId: 'agua_subterranea',
            resourceQty: 5,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Equipar Isolamento Criogênico reforçado para proteger a equipe contra frio extremo',
          hint: '',
          conclusionText:
            'O isolamento reduz quase metade dos danos térmicos em cavernas congeladas. Siga ao posto habitado indicado para apresentar o achado à {FAC_A} e aos {FAC_B}.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 740,
            renownDelta: 8,
            giveEquipment: { category: 'suit', itemId: 'prot_frio' },
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · O sinal sob o gelo',
      title: '5. A Ordem de Mergulho',
      requiredRenown: 180,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} ordena varredura armada do oceano interno enquanto os {FAC_B} exigem localizar sobreviventes e entender o enigma.',
      narrativeText:
        'Diante das leituras do oceano interno colossal, a {FAC_A} declara alerta máximo e reforça a flotilha com baterias pesadas, temendo uma invasão vinda das profundezas. Os {FAC_B} insistem em mapear toda a caverna subglacial antes de qualquer disparo.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o plano de reconhecimento tático da {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} libera créditos militares e autoriza sua descida armada para inspecionar as estruturas do oceano profundo. Salte ao setor da fenda abissal e escaneie o planeta alvo em órbita.',
          tag: 'armada',
          effects: {
            creditsDelta: 1020,
            renownDelta: 9,
            xpBonus: 100,
          },
        },
        {
          id: 'B',
          label: 'Integrar os sonares dos {FAC_B} com um Scanner de Longo Alcance',
          hint: '',
          conclusionText:
            'O scanner revela bolsões submersos e passagens seguras para evitar ataques cegos contra estruturas desconhecidas. Vá ao mundo glacial indicado e escaneie o planeta alvo.',
          tag: 'navegadores',
          effects: {
            creditsDelta: 920,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            giveEquipment: { category: 'utility', itemId: 'scanner_longo_alcance' },
            xpBonus: 100,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — O reino aprisionado
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · O reino aprisionado',
      title: '6. Muralhas Submersas',
      requiredRenown: 215,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A varredura profunda revela ruínas militares submersas, cardumes desconhecidos e tremores crescentes nos anéis da estrutura.',
      narrativeText:
        'Varrendo as camadas inferiores do oceano interno, os sensores delineiam fortalezas submersas gigantescas presas às paredes da caverna planetária, cercadas por organismos bioluminescentes desconhecidos e tremores sísmicos cada vez mais curtos.',
      choices: [
        {
          id: 'A',
          label: 'Mapear o complexo militar submerso menos danificado para a expedição nas profundezas',
          hint: '',
          conclusionText:
            'Você isola uma câmara de comando preservada entre as ruínas militares. Desça agora em expedição em solo no planeta alvo para adentrar o reino oculto sob o gelo.',
          tag: 'tatica',
          effects: {
            creditsDelta: 1180,
            renownDelta: 10,
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Instalar uma Barreira Gravitacional Cinética contra detritos e disparos abissais',
          hint: '',
          conclusionText:
            'A barreira protege o casco contra impactos em galerias estreitas e possíveis defesas automatizadas. Realize agora uma expedição em solo nas ruínas submersas.',
          tag: 'defesa',
          effects: {
            creditsDelta: 1100,
            renownDelta: 9,
            giveEquipment: { category: 'shield', itemId: 'barreira_gravitacional_cinetica' },
            xpBonus: 110,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · O reino aprisionado',
      title: '7. A Prisão de Gelo',
      requiredRenown: 250,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Nas profundezas, você encontra ruínas, organismos estranhos e registros provando que o planeta inteiro foi construído como prisão.',
      narrativeText:
        'Explorando as galerias alagadas da antiga instalação militar entre formas de vida translúcidas resistentes ao frio cortante, sua equipe decifra placas de comando ainda energizadas. A verdade emerge: uma civilização antiga converteu este mundo inteiro em prisão eterna para confinar uma espécie extremamente resistente ao frio e à pressão.',
      choices: [
        {
          id: 'A',
          label: 'Extrair o arquivo tático completo da prisão e blocos de aerogel vivo das comportas',
          hint: '',
          conclusionText:
            'Os registros apontam que os selos de contenção estão perdendo força enquanto sinais vitais avançam pelos dutos. Siga agora ao depósito próximo e extraia biomassa marinha e gelo das fossas.',
          tag: 'descoberta',
          effects: {
            creditsDelta: 1360,
            renownDelta: 10,
            resourceId: 'aerogel_vivo',
            resourceQty: 2,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Forçar a comporta externa sob pressão extrema para salvar um módulo de sensores preso',
          hint: '',
          conclusionText:
            'O choque hidráulico fere parte da equipe na retirada, mas recupera mapas das celas inferiores habitadas. Vá agora ao setor de extração indicado e colete biomassa marinha.',
          tag: 'audacia',
          effects: {
            creditsDelta: 1420,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · O reino aprisionado',
      title: '8. Vida na Fossa',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo biomassa marinha e fluidos criogênicos, você obtém provas de que os habitantes da prisão estão vivos e ativos.',
      narrativeText:
        'Extraindo biomassa marinha e fluidos submersos ao redor das torres militares, as sondas captam micro-organismos simbióticos cultivados — sinal inequívoco de cidades e reservas mantidas vivas sob o oceano profundo.',
      choices: [
        {
          id: 'A',
          label: 'Instalar um Sifão Criogênico Subglacial para operar com eficiência máxima em mares frios',
          hint: '',
          conclusionText:
            'O sifão avançado acelera bastante extrações em mundos congelados e abissais. Siga agora ao planeta habitado indicado e converse com a {FAC_A} e os {FAC_B}.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 1430,
            renownDelta: 10,
            giveEquipment: { category: 'extractor', itemId: 'bomba_criogenica_mk2' },
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Armazenar biomassa marinha pura e cilindros de oxigênio para uma possível missão de resgate',
          hint: '',
          conclusionText:
            'As reservas médicas e alimentares deixam sua nave pronta para socorrer sobreviventes caso o diálogo prevaleça. Vá ao posto habitado indicado e apresente as descobertas aos líderes de Mael.',
          tag: 'resgate',
          effects: {
            creditsDelta: 1480,
            renownDelta: 10,
            resourceId: 'biomassa_marinha',
            resourceQty: 5,
            consumableId: 'oxigenio',
            consumableQty: 2,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · O reino aprisionado',
      title: '9. Exterminar ou Resgatar?',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A {FAC_A} quer eliminar qualquer ameaça antes que alcance a superfície; os {FAC_B} descobrem sobreviventes e exigem resgate.',
      narrativeText:
        'No conselho tenso de Mael, a descoberta divide a espécie ao meio. A {FAC_A} exige selar ou destruir os habitantes das profundezas antes que uma espécie tão resistente alcance a superfície; os {FAC_B} confirmam que toda uma população subterrânea respira viva lá embaixo e defendem uma operação de resgate imediata.',
      choices: [
        {
          id: 'A',
          label: 'Apoiar o protocolo de contenção armada da {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} libera verbas de guerra e torpedos descartáveis para impedir qualquer fuga pela crosta, tensionando a aliança com os {FAC_B}. Logo soa o alarme: a prisão começou a rachar — escaneie o planeta alvo.',
          tag: 'armada',
          effects: {
            creditsDelta: 1690,
            renownDelta: 11,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            consumableId: 'con_mael',
            consumableQty: 2,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Defender o corredor humanitário de resgate dos {FAC_B}',
          hint: '',
          conclusionText:
            'Os {FAC_B} celebram sua coragem e compartilham cartas de navegação profunda para abrir contato sem massacre. Instantes depois, sensores acusam falha de estabilidade na prisão — escaneie o planeta alvo.',
          tag: 'navegadores',
          effects: {
            creditsDelta: 1520,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · O reino aprisionado',
      title: '10. A Fuga das Profundezas',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A prisão começa a perder estabilidade e os habitantes do oceano profundo iniciam uma tentativa coordenada de fuga.',
      narrativeText:
        'De volta à órbita do planeta glacial, colunas de vapor rompem a superfície em vários pontos enquanto os sensores captam dezenas de assinaturas térmicas subindo em bloco pelo oceano profundo: os anéis da prisão estão falhando e os prisioneiros iniciaram uma tentativa de fuga.',
      choices: [
        {
          id: 'A',
          label: 'Rastrear o corredor de subida mais próximo para interceptar ou contatar a vanguarda',
          hint: '',
          conclusionText:
            'Você localiza um cruzamento de túneis subglaciais onde as patrulhas da prisão enfrentam os fugitivos. Desça agora em expedição em solo no planeta alvo.',
          tag: 'interceptacao',
          effects: {
            creditsDelta: 1710,
            renownDelta: 10,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Manto Criogênico Dissipador para suportar descargas frias e térmicas na brecha',
          hint: '',
          conclusionText:
            'O manto recarrega rapidamente e amortece impactos de torpedos e fissuras térmicas. Realize agora uma expedição em solo no setor de fuga.',
          tag: 'defesa',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            giveEquipment: { category: 'shield', itemId: 'manto_criogenico_dissipador' },
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · O reino aprisionado',
      title: '11. Choque na Crosta',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você encontra o avanço desesperado dos fugitivos no subsolo e recupera relíquias de comando dos antigos carcereiros.',
      narrativeText:
        'Nos cânions de gelo sob pressão ensurdecedora, drones autônomos da antiga prisão disparam contra submersíveis improvisados tripulados pelos seres das profundezas. Ao invés de monstros irracionais, suas lentes registram navegadores organizados lutando apenas para escapar antes que os dutos colapsem.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar relíquias e chaves mestras dos guardiões da prisão no meio do combate',
          hint: '',
          conclusionText:
            'As chaves antigas liberam acesso ao anel interno do complexo prisional sem precisar demolir os túneis. Antes de seguir fundo, extraia hélio-3 e gases frios próximos para reforçar o suporte térmico.',
          tag: 'arqueologia',
          effects: {
            creditsDelta: 1850,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Abrir caminho entre os drones carcereiros e equipar um Traje Termorregulador Quântico',
          hint: '',
          conclusionText:
            'O traje reduz em 65% o risco de frio extremo nas galerias abissais enquanto você contém a linha de choque. Vá agora ao ponto indicado e extraia recursos atmosféricos ou glaciais.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1760,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_frio_nv3' },
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · O reino aprisionado',
      title: '12. Combustível do Inverno',
      requiredRenown: 425,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai hélio-3 e reservas glaciais para sustentar os propulsores e manter os sistemas vivos durante a crise.',
      narrativeText:
        'Extraindo hélio-3 e gelo mineralizado junto às chaminés gasosas que rompem a calota polar, sua tripulação reabastece os reatores da nave e produz lastro térmico capaz de suportar o núcleo da prisão.',
      choices: [
        {
          id: 'A',
          label: 'Estocar hélio-3 puro e combustível de reserva para toda a travessia subglacial',
          hint: '',
          conclusionText:
            'Com os reatores cheios, sua nave pode operar nos níveis mais fundos do abismo sem falhar. Siga agora ao posto habitado indicado e informe a {FAC_A} e os {FAC_B} sobre o que viu.',
          tag: 'logistica',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            resourceId: 'helio_3',
            resourceQty: 4,
            fuelDelta: 45,
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Aspirador Gasoso de Alta Pressão e levar kits de reparo extra',
          hint: '',
          conclusionText:
            'O aspirador amplia o rendimento em gigantes gasosos e mundos frios enquanto os kits protegem o casco. Vá agora ao porto combinado para confrontar as duas facções de Mael.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 1920,
            renownDelta: 11,
            giveEquipment: { category: 'extractor', itemId: 'coletor_atmosferico_mk2' },
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · O reino aprisionado',
      title: '13. Entre Guerra e Socorro',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} suspendem o bombardeio orbital por pouco tempo e enviam você para alcançar o centro da prisão.',
      narrativeText:
        'Diante das imagens dos fugitivos lutando contra máquinas antigas sem atacar as estações de Mael, os {FAC_B} exigem suspensão imediata de fogo. A {FAC_A} aceita adiar o ataque orbital apenas até você alcançar o núcleo da prisão e descobrir quem são realmente os prisioneiros.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar um Feixe Criogênico Subzero e escolta tática da {FAC_A}',
          hint: '',
          conclusionText:
            'A {FAC_A} equipa sua nave para abrir passagem pelas defesas pesadas do anel interno caso a diplomacia falhe. Salte de volta ao mundo aprisionado e escaneie o planeta alvo.',
          tag: 'armada',
          effects: {
            creditsDelta: 2220,
            renownDelta: 11,
            giveEquipment: { category: 'weapon', itemId: 'feixe_criogenico_pressao' },
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Equipar o Exoesqueleto de Alta Pressão e suprimentos cedidos pelos {FAC_B}',
          hint: '',
          conclusionText:
            'O exoesqueleto protege sua equipe na descida ao abismo extremo enquanto os {FAC_B} preparam comboios de apoio em órbita. Escaneie agora a posição exata do núcleo prisional.',
          tag: 'navegadores',
          effects: {
            creditsDelta: 2100,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            giveEquipment: { category: 'suit', itemId: 'prot_pressao' },
            suppliesDelta: 35,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · O reino aprisionado',
      title: '14. O Núcleo da Contenção',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Os sensores apontam a cidadela central da prisão enquanto o sistema de resfriamento ameaça congelar o oceano inteiro.',
      narrativeText:
        'A leitura orbital mostra uma corrida contra o tempo: os geradores avariados da prisão passaram a despejar ondas criogênicas sem controle dentro do oceano profundo. Se o centro não for alcançado logo, o mar interno inteiro congelará em bloco sólido em poucos dias.',
      choices: [
        {
          id: 'A',
          label: 'Localizar o poço vertical direto até o anel interno da cidadela submersa',
          hint: '',
          conclusionText:
            'A rota vertical corta horas de viagem pelas galerias bloqueadas, permitindo invadir a cidadela interna imediatamente. Realize agora uma expedição em solo no planeta alvo.',
          tag: 'velocidade',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Tanque Criogênico Auxiliar para aumentar a autonomia de combustível no cerco',
          hint: '',
          conclusionText:
            'Com reserva extra de combustível e escudos estabilizados, sua nave tem fôlego de sobra para a operação final. Desça agora em expedição em solo até a cidadela prisional.',
          tag: 'autonomia',
          effects: {
            creditsDelta: 2240,
            renownDelta: 11,
            giveEquipment: { category: 'utility', itemId: 'tanque_auxiliar' },
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · O reino aprisionado',
      title: '15. Muralha Interna',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você rompe as defesas automatizadas do anel interno da prisão e libera o caminho até a câmara dos prisioneiros.',
      narrativeText:
        'Nas comportas blindadas do anel interno, torres de sentinela milenares disparam contra qualquer embarcação entre blocos gigantes de gelo recém-formado. Usando as chaves recuperadas e manobras precisas, sua equipe desativa as baterias externas e abre os portões rumo ao centro da prisão.',
      choices: [
        {
          id: 'A',
          label: 'Capturar módulos de tecnologia antiga dos portões e abrir o acesso à câmara central',
          hint: '',
          conclusionText:
            'Os módulos revelam o desenho dos reguladores climáticos instalados no núcleo. Antes do encontro final lá dentro, extraia metais densos nas trincheiras próximas para forjar pontes térmicas de emergência.',
          tag: 'engenharia',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Atravessar o fogo das sentinelas para proteger a passagem de um grupo de fugitivos feridos',
          hint: '',
          conclusionText:
            'O casco sofre impactos pesados na manobra, mas os sobreviventes abrem para você o código de entrada da câmara central. Vá agora ao depósito próximo e extraia metais densos ou minerais.',
          tag: 'heroismo',
          effects: {
            creditsDelta: 2680,
            renownDelta: 12,
            hullDelta: -12,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — A pressão da liberdade
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · A pressão da liberdade',
      title: '16. Aço Para o Abismo',
      requiredRenown: 565,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai metais densos para sustentar os suportes térmicos e atravessar o núcleo em congelamento acelerado.',
      narrativeText:
        'Extraindo metais densos e ligas frias nas paredes fraturadas ao redor do núcleo prisional, sua equipe monta condutores capazes de impedir que as comportas centrais congelem antes da decisão final.',
      choices: [
        {
          id: 'A',
          label: 'Forjar placas de metais densos e capacitores de escudo para o mergulho decisivo',
          hint: '',
          conclusionText:
            'As placas suportam tanto o frio mortal quanto possíveis combates no centro da prisão. Execute agora uma última varredura orbital sobre o coração do sistema de contenção.',
          tag: 'preparo',
          effects: {
            creditsDelta: 2680,
            renownDelta: 11,
            resourceId: 'metais_densos',
            resourceQty: 4,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Câmara Portátil Zero-Absoluto para enfrentar o congelamento do núcleo',
          hint: '',
          conclusionText:
            'A câmara reduz 82% de todo dano por frio extremo nas profundezas letais do oceano interno. Escaneie agora a órbita do planeta para localizar o último foco de calor dos sobreviventes.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2560,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_frio_nv4' },
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · A pressão da liberdade',
      title: '17. Contagem Regressiva Glacial',
      requiredRenown: 600,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Você confirma que o sistema de contenção está à beira do colapso e congelará o oceano inteiro se nada for feito.',
      narrativeText:
        'O escaneamento orbital mede o avanço rápido das camadas de gelo de fora para dentro: metade dos canais já virou rocha sólida e apenas uma cúpula central ainda preserva água líquida e milhares de sinais vitais.',
      choices: [
        {
          id: 'A',
          label: 'Traçar a rota exata até o centro da cúpula onde estão os líderes dos prisioneiros',
          hint: '',
          conclusionText:
            'Você identifica o atracadouro livre de gelo junto aos geradores centrais da prisão. Desça agora em expedição em solo no planeta alvo para conhecer a história completa dos prisioneiros.',
          tag: 'precisao',
          effects: {
            creditsDelta: 2820,
            renownDelta: 11,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Blindagem Abissal Titânica para suportar a pressão máxima da cúpula central',
          hint: '',
          conclusionText:
            'A blindagem protege sua equipe contra o peso esmagador de quilômetros de água e gelo em expansão. Realize agora uma expedição em solo até o centro da prisão.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2740,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_pressao_nv4' },
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · A pressão da liberdade',
      title: '18. Os Herdeiros do Clima',
      requiredRenown: 635,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No centro da prisão, você descobre que os prisioneiros são descendentes de uma civilização condenada por alterar o clima de planetas.',
      narrativeText:
        'No centro luminoso da prisão sob quilômetros de gelo trincando, os anciãos da população submersa recebem sua equipe sem armas. Você descobre a origem do exílio: seus antepassados foram condenados eras atrás por usar uma tecnologia capaz de alterar o clima de planetas inteiros — e seus descendentes pagam a pena até hoje enquanto a prisão falida ameaça congelar o oceano inteiro.',
      choices: [
        {
          id: 'A',
          label: 'Recolher os diagramas da tecnologia climática e artefatos como garantia diplomática',
          hint: '',
          conclusionText:
            'Os anciãos entregam os planos da antiga máquina climática provando que não pretendem usá-la como arma, caso sobrevivam ao degelo ou à evacuação. Leve esse dilema ao alto comando de Mael no próximo planeta habitado.',
          tag: 'diplomacia',
          effects: {
            creditsDelta: 3060,
            renownDelta: 12,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Estabilizar temporariamente os aquecedores da cúpula e levar Torpedos Criogênicos de reserva',
          hint: '',
          conclusionText:
            'Você ganha horas preciosas antes que o oceano vire gelo sólido, permitindo reunir a {FAC_A} e os {FAC_B} para a decisão definitiva. Siga ao posto habitado indicado.',
          tag: 'resgate',
          effects: {
            creditsDelta: 2940,
            renownDelta: 12,
            consumableId: 'con_mael',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · A pressão da liberdade',
      title: '19. Poder ou Compaixão?',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} entregam a você a palavra final sobre o destino da prisão e seus habitantes.',
      narrativeText:
        'Na sala de guerra entre a {FAC_A} e os {FAC_B}, o futuro dos Nautilídeos de Mael está em jogo. Restaurar a prisão garantirá controle militar temido sobre a tecnologia climática antiga; libertar os habitantes devolverá a superfície a antigos exilados; abrigá-los em um novo planeta salvará os esquecidos e conquistará respeito em toda a galáxia.',
      choices: [
        {
          id: 'A',
          label: 'Reunir os suprimentos de ambas as frotas para executar a decisão final no núcleo',
          hint: '',
          conclusionText:
            'Tanto os cruzadores da {FAC_A} quanto os comboios dos {FAC_B} preparam combustível e suprimentos para acatar sua escolha lá embaixo. Parta agora em expedição em solo ao centro da prisão.',
          tag: 'comando',
          effects: {
            creditsDelta: 3550,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            fuelDelta: 50,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Assumir autoridade absoluta como árbitro de Mael para selar o destino do abismo',
          hint: '',
          conclusionText:
            'As frotas mantêm posição ao redor da órbita gelada enquanto você desce pela última vez rumo à câmara central. Realize agora a expedição final em solo em *O Abismo Congelado*.',
          tag: 'soberania',
          effects: {
            creditsDelta: 3950,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · A pressão da liberdade',
      title: '20. A Pressão da Liberdade',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'No centro da prisão em congelamento, você restaura a contenção, liberta os habitantes ou os abriga em um novo planeta.',
      narrativeText:
        'Com paredes de gelo avançando pelo teto da cúpula central, os terminais da prisão aguardam o último comando. Restaurar a prisão entregará a tecnologia climática e o domínio militar à {FAC_A}; libertar os habitantes abrirá as portas da superfície apesar dos riscos antigos; conduzi-los a um novo planeta salvará um povo esquecido sem transformar a galáxia em campo de guerra.',
      choices: [
        {
          id: 'A',
          label: 'Restaurar a prisão e entregar o controle da tecnologia climática à {FAC_A} de Mael',
          hint: '',
          conclusionText:
            'Você reativa os reatores de contenção, impede o congelamento total do oceano e transfere as chaves da prisão e os estudos climáticos à {FAC_A}: os prisioneiros permanecem confinados sob vigilância rígida e Mael ascende como uma potência militar ainda mais temida na fronteira gelada.',
          tag: 'restaurar_prisao',
          effects: {
            creditsDelta: 7300,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -5,
            resourceId: 'metais_densos',
            resourceQty: 4,
            giveEquipment: { category: 'weapon', itemId: 'canhao_antimateria_imperial' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Desligar a contenção e libertar os habitantes das profundezas para o mundo livre',
          hint: '',
          conclusionText:
            'Você rompe os selos milenares e direciona os dutos de calor para derreter a passagem até a superfície: o povo do oceano profundo emerge finalmente livre após gerações de exílio, trazendo saberes climáticos que despertam tanto aliança quanto receio em toda a região.',
          tag: 'libertar_habitantes',
          effects: {
            creditsDelta: 6800,
            renownDelta: 23,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 10,
            resourceId: 'tecnologia_antiga',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'bateria_artilharia_celestial' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Evacuar os habitantes com os {FAC_B} e encontrar um novo planeta para abrigá-los',
          hint: '',
          conclusionText:
            'Enquanto a antiga prisão é selada em segurança sem armas ativas, toda a frota dos {FAC_B} escolta os sobreviventes rumo a um novo planeta oceânico distante: os Nautilídeos de Mael conquistam respeito profundo entre todas as civilizações por salvarem aqueles que foram esquecidos nas profundezas.',
          tag: 'novo_planeta',
          effects: {
            creditsDelta: 7000,
            renownDelta: 24,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 15,
            resourceId: 'artefatos',
            resourceQty: 3,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const ABISSAIS_GLACIO_MAIN_CAMPAIGN: MainMissionCampaignDef = {
  storyKey: 'abissais_glacio',
  factionIds: ['fac_abissais_glacio_1', 'fac_abissais_glacio_2'],
  speciesId: 'abissais_glacio',
  title: 'O Despertar sob o Gelo',
  themes: 'Mistério ancestral · Arqueologia · Primeiro contato',
  premise:
    'Uma expedição arqueológica encontra uma estrutura cristalina sob um oceano congelado. Ao entrar em contato com ela, os equipamentos começam a registrar sinais biológicos de uma espécie que não aparece em nenhum banco de dados conhecido.',
  accentColor: '#38bdf8',
  missions: [
    // =========================================================================
    // INÍCIO (1–5) — A cidade adormecida
    // =========================================================================
    {
      step: 1,
      act: 'introducao',
      actTitle: 'Início · A cidade adormecida',
      title: '1. O Eco Cristalino',
      requiredRenown: 40,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'Os {FAC_B} contratam você para investigar ruínas sob um oceano congelado enquanto o {FAC_A} exige encerrar a escavação.',
      narrativeText:
        'Nos domos científicos dos {FAC_B}, arqueólogos mostram leituras assombrosas vindas de uma estrutura cristalina encontrada sob um oceano congelado: sinais biológicos rítmicos de uma espécie ausente de todos os bancos de dados conhecidos. Logo chega um decreto do {FAC_A} exigindo a interrupção imediata da escavação, alegando que a área abriga relíquias sagradas protegidas por leis antigas.',
      choices: [
        {
          id: 'A',
          label: 'Atender o chamado do {FAC_A} e receber o Campo Criogênico de Glácio',
          hint: '',
          conclusionText:
            'O {FAC_A} equipa o Campo Criogênico de Glácio para garantir que ninguém viole as câmaras sagradas sem vigilância. Salte até o planeta do oceano congelado e escaneie o planeta alvo em órbita.',
          tag: 'santuario',
          effects: {
            creditsDelta: 410,
            renownDelta: 9,
            giveEquipment: { category: 'shield', itemId: 'barreira_glacial_abissal' },
            xpBonus: 55,
          },
        },
        {
          id: 'B',
          label: 'Aceitar o contrato arqueológico dos {FAC_B} com sonda orbital',
          hint: '',
          conclusionText:
            'Os {FAC_B} repassam os registros biológicos preliminares, combustível extra e uma sonda orbital calibrada para gelo milenar. Siga até o mundo congelado indicado e escaneie o planeta alvo.',
          tag: 'sondadores',
          effects: {
            creditsDelta: 370,
            renownDelta: 7,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            consumableId: 'sonda_orbital',
            consumableQty: 1,
            fuelDelta: 25,
            xpBonus: 55,
          },
        },
      ],
    },
    {
      step: 2,
      act: 'introducao',
      actTitle: 'Início · A cidade adormecida',
      title: '2. Sinais Sob a Calota',
      requiredRenown: 75,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A varredura orbital capta milhares de sinais biológicos sob o oceano congelado ao redor de uma formação de gelo colossal.',
      narrativeText:
        'Ao escanear o planeta envolto por um oceano sólido azul-pálido, os sensores penetram quilômetros de gelo translúcido e confirmam o inexplicável: a estrutura cristalina não está sozinha — ela pulsa conectada a milhares de assinaturas biológicas adormecidas em uma vasta abóbada subterrânea.',
      choices: [
        {
          id: 'A',
          label: 'Rastrear o túnel natural aberto pelos primeiros escavadores até a câmara cristalina',
          hint: '',
          conclusionText:
            'Você encontra um poço protegido das tempestades polares que desce direto à borda da estrutura. Realize agora uma expedição em solo no planeta alvo.',
          tag: 'exploracao',
          effects: {
            creditsDelta: 560,
            renownDelta: 8,
            xpBonus: 65,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Traje Isolante Básico e levar Núcleo Subzero de Glácio antes de descer',
          hint: '',
          conclusionText:
            'Com isolamento térmico e reserva subzero na mochila, sua equipe pode descer sem risco de congelamento imediato. Realize agora uma expedição em solo no planeta alvo.',
          tag: 'preparo',
          effects: {
            creditsDelta: 480,
            renownDelta: 8,
            giveEquipment: { category: 'suit', itemId: 'prot_frio_nv1' },
            consumableId: 'con_glacio',
            consumableQty: 1,
            xpBonus: 65,
          },
        },
      ],
    },
    {
      step: 3,
      act: 'introducao',
      actTitle: 'Início · A cidade adormecida',
      title: '3. A Cidade Adormecida',
      requiredRenown: 110,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Durante o reconhecimento, você encontra uma cidade inteira intacta preservada dentro de uma gigantesca formação de gelo.',
      narrativeText:
        'Atravessando a galeria subglacial até a parede cristalina que refrata a luz das lanternas em mil cores, sua equipe estanca em silêncio absoluto: incrustada dentro de uma gigantesca formação de gelo repousa uma cidade inteira — torres esguias, pontes curvas e praças suspensas intactas há milênios.',
      choices: [
        {
          id: 'A',
          label: 'Catalogar as torres congeladas e localizar as válvulas de água da borda externa',
          hint: '',
          conclusionText:
            'As leituras provam que o gelo ao redor da cidade possui composição química artificial, diferente do restante do planeta. Antes de voltar, extraia amostras desse gelo e da água subterrânea próxima.',
          tag: 'arqueologia',
          effects: {
            creditsDelta: 690,
            renownDelta: 8,
            xpBonus: 75,
          },
        },
        {
          id: 'B',
          label: 'Instalar uma Bomba Líquida Orbital para coletar fluidos criogênicos sem violar os selos',
          hint: '',
          conclusionText:
            'A bomba permite recolher amostras líquidas e glaciais na borda externa sem danificar a estrutura sagrada. Vá agora ao depósito próximo e extraia gelo e água subterrânea.',
          tag: 'cautela',
          effects: {
            creditsDelta: 610,
            renownDelta: 8,
            giveEquipment: { category: 'extractor', itemId: 'bomba_liquida_mk1' },
            xpBonus: 75,
          },
        },
      ],
    },
    {
      step: 4,
      act: 'introducao',
      actTitle: 'Início · A cidade adormecida',
      title: '4. Gelo Vivo',
      requiredRenown: 145,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai gelo e água subterrânea ao redor da cidade preservada, confirmando compostos criogênicos que mantêm tecidos vivos.',
      narrativeText:
        'Extraindo gelo translúcido e água subterrânea da fronteira da cidade subglacial, o laboratório de bordo revela polímeros crioprotetores avançados que impedem a formação de cristais cortantes em células vivas.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar cilindros de gelo e água crioprotetora para perícia em Glácio',
          hint: '',
          conclusionText:
            'Os frascos comprovam que a cidade inteira foi colocada em preservação biológica deliberada e não soterrada por acidente. Leve essas provas ao próximo planeta habitado e converse com {FAC_A} e {FAC_B}.',
          tag: 'evidencia',
          effects: {
            creditsDelta: 820,
            renownDelta: 8,
            resourceId: 'agua_subterranea',
            resourceQty: 5,
            xpBonus: 85,
          },
        },
        {
          id: 'B',
          label: 'Equipar Isolamento Criogênico reforçado para expedições prolongadas nas abóbadas',
          hint: '',
          conclusionText:
            'O traje mantém o calor corporal estável nas galerias mais frias do setor. Siga agora ao posto habitado indicado para apresentar a descoberta da cidade preservada aos líderes de Glácio.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 740,
            renownDelta: 8,
            giveEquipment: { category: 'suit', itemId: 'prot_frio' },
            xpBonus: 85,
          },
        },
      ],
    },
    {
      step: 5,
      act: 'introducao',
      actTitle: 'Início · A cidade adormecida',
      title: '5. A Descoberta Sob o Mar',
      requiredRenown: 180,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: 'A revelação da cidade congelada divide {FAC_A} e {FAC_B} quanto ao próximo passo.',
      narrativeText:
        'Quando as imagens da cidade cristalina aparecem nos painéis de Glácio, o {FAC_A} reconhece antigos símbolos gravados em seus próprios rituais milenares e reforça a proibição de entrada. Os {FAC_B} argumentam que os sinais biológicos ativos exigem verificar quem está preso lá dentro.',
      choices: [
        {
          id: 'A',
          label: 'Assumir a missão de inspeção estritamente regulada sob supervisão do {FAC_A}',
          hint: '',
          conclusionText:
            'O {FAC_A} concede salvo-conduto limitado para mapear apenas os distritos periféricos sem acordar ninguém. Salte de volta ao planeta da cidade congelada e escaneie o planeta alvo em órbita.',
          tag: 'santuario',
          effects: {
            creditsDelta: 1020,
            renownDelta: 9,
            xpBonus: 100,
          },
        },
        {
          id: 'B',
          label: 'Receber um Scanner de Longo Alcance dos {FAC_B} para ler os distritos internos',
          hint: '',
          conclusionText:
            'O scanner permite identificar câmaras habitadas e redes de energia através de quilômetros de gelo maciço. Vá ao planeta gelado indicado e escaneie o planeta alvo.',
          tag: 'sondadores',
          effects: {
            creditsDelta: 920,
            renownDelta: 8,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 6,
            giveEquipment: { category: 'utility', itemId: 'scanner_longo_alcance' },
            xpBonus: 100,
          },
        },
      ],
    },

    // =========================================================================
    // MEIO (6–15) — Os habitantes do passado
    // =========================================================================
    {
      step: 6,
      act: 'desenvolvimento',
      actTitle: 'Meio · Os habitantes do passado',
      title: '6. Distritos em Estase',
      requiredRenown: 215,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'A leitura orbital revela bairros inteiros de cápsulas criogênicas e um centro de arquivos preservado na praça central.',
      narrativeText:
        'Varrendo as camadas profundas da cidade adormecida, os sensores distinguem fileiras ordenadas de cápsulas cristalinas espalhadas por dezenas de quarteirões, todas alimentadas por um núcleo central que sustenta vida latente há eras.',
      choices: [
        {
          id: 'A',
          label: 'Traçar uma passagem limpa até a praça dos arquivos sem quebrar paredes estruturais',
          hint: '',
          conclusionText:
            'Você encontra um corredor de manutenção selado por portas ainda funcionais. Desça agora em expedição em solo no planeta alvo para consultar os registros antigos.',
          tag: 'precisao',
          effects: {
            creditsDelta: 1180,
            renownDelta: 10,
            xpBonus: 110,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Manto Criogênico Dissipador para proteger o casco durante a descida',
          hint: '',
          conclusionText:
            'O manto oferece alta recarga de escudo contra descargas estáticas de cristais antigos. Realize agora uma expedição em solo nos distritos externos da cidade.',
          tag: 'defesa',
          effects: {
            creditsDelta: 1100,
            renownDelta: 9,
            giveEquipment: { category: 'shield', itemId: 'manto_criogenico_dissipador' },
            xpBonus: 110,
          },
        },
      ],
    },
    {
      step: 7,
      act: 'desenvolvimento',
      actTitle: 'Meio · Os habitantes do passado',
      title: '7. Os Habitantes do Passado',
      requiredRenown: 250,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você descobre que os organismos estão vivos em estase criogênica avançada e congelaram a si mesmos para escapar de uma catástrofe.',
      narrativeText:
        'Nos saguões silenciosos onde milhares de seres desconhecidos repousam em cápsulas luminosas com batimentos lentos, sua equipe ativa os terminais de memória pública. Os registros revelam que seus habitantes congelaram voluntariamente a própria civilização em uma tecnologia muito avançada para escapar de uma catástrofe iminente que atingiu o planeta.',
      choices: [
        {
          id: 'A',
          label: 'Copiar os registros completos da decisão de congelamento e colher fluidos livres do solo',
          hint: '',
          conclusionText:
            'Os dados comprovam que o congelamento era um abrigo temporário programado para despertar após o perigo passar — mas algo travou o retorno. Siga ao depósito próximo e extraia biomassa marinha para estudar a compatibilidade biológica.',
          tag: 'ciencia',
          effects: {
            creditsDelta: 1350,
            renownDelta: 10,
            xpBonus: 120,
          },
        },
        {
          id: 'B',
          label: 'Usar a ferramenta manual para selar um microvazamento de fluido em uma fileira de cápsulas',
          hint: '',
          conclusionText:
            'O frio intenso da câmara machuca parte da equipe, mas salva centenas de cápsulas próximas de perderem pressão. Vá agora ao setor indicado e extraia biomassa marinha pura.',
          tag: 'cuidado',
          effects: {
            creditsDelta: 1420,
            renownDelta: 10,
            crewHealthDelta: -8,
            xpBonus: 120,
          },
        },
      ],
    },
    {
      step: 8,
      act: 'desenvolvimento',
      actTitle: 'Meio · Os habitantes do passado',
      title: '8. Sinais de Vida Latente',
      requiredRenown: 285,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Extraindo biomassa marinha e fluidos criogênicos, você prepara dados essenciais sobre a sobrevivência da antiga civilização.',
      narrativeText:
        'Extraindo biomassa marinha e nutrientes criogênicos nos reservatórios externos alimentados pelo oceano acima, os exames mostram que o metabolismo dos adormecidos continua perfeitamente viável — bastando apenas um protocolo seguro para trazê-los de volta.',
      choices: [
        {
          id: 'A',
          label: 'Instalar um Sifão Criogênico Subglacial para manejar fluidos profundos com precisão',
          hint: '',
          conclusionText:
            'O sifão avançado acelera extrações subglaciais e protege amostras biológicas sensíveis. Siga agora ao planeta habitado indicado e converse com o {FAC_A} e os {FAC_B}.',
          tag: 'equipamento',
          effects: {
            creditsDelta: 1430,
            renownDelta: 10,
            giveEquipment: { category: 'extractor', itemId: 'bomba_criogenica_mk2' },
            xpBonus: 130,
          },
        },
        {
          id: 'B',
          label: 'Armazenar biomassa marinha pura e cilindros de oxigênio médico para eventual despertar',
          hint: '',
          conclusionText:
            'As reservas garantiriam suporte vital imediato caso o conselho decida acordar os habitantes. Vá agora ao posto habitado indicado para o debate decisivo entre {FAC_A} e {FAC_B}.',
          tag: 'socorro',
          effects: {
            creditsDelta: 1480,
            renownDelta: 10,
            resourceId: 'biomassa_marinha',
            resourceQty: 5,
            consumableId: 'oxigenio',
            consumableQty: 2,
            xpBonus: 130,
          },
        },
      ],
    },
    {
      step: 9,
      act: 'desenvolvimento',
      actTitle: 'Meio · Os habitantes do passado',
      title: '9. O Pacto Ancestral',
      requiredRenown: 320,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} afirma que despertá-los viola um pacto ancestral; {FAC_B} defendem que eles têm direito de decidir seu destino.',
      narrativeText:
        'Diante do conselho de Glácio, o conflito ético torna-se irreversível. Os anciãos do {FAC_A} declaram que despertar os adormecidos violaria um pacto ancestral herdado pelos fundadores de Glácio; os {FAC_B} respondem que ninguém tem direito de condenar uma espécie viva ao esquecimento eterno sem sequer ouvi-la.',
      choices: [
        {
          id: 'A',
          label: 'Respeitar a guarda solene e as leis antigas do {FAC_A}',
          hint: '',
          conclusionText:
            'O {FAC_A} agradece sua reverência ao pacto e libera relíquias rituais de acesso restrito, enquanto os {FAC_B} temem pela vida dos adormecidos. Logo surge um alerta urgente nos sensores: a rede criogênica começou a falhar — escaneie o planeta alvo.',
          tag: 'santuario',
          effects: {
            creditsDelta: 1680,
            renownDelta: 11,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: -2,
            xpBonus: 135,
          },
        },
        {
          id: 'B',
          label: 'Apoiar o direito de escolha dos adormecidos defendido pelos {FAC_B}',
          hint: '',
          conclusionText:
            'Os {FAC_B} celebram seu apoio à ciência ética e liberam módulos de análise avançada. Sem demora, os monitores acusam colapso súbito nos geradores da cidade congelada — escaneie o planeta alvo em órbita.',
          tag: 'sondadores',
          effects: {
            creditsDelta: 1520,
            renownDelta: 9,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            xpBonus: 135,
          },
        },
      ],
    },
    {
      step: 10,
      act: 'desenvolvimento',
      actTitle: 'Meio · Os habitantes do passado',
      title: '10. Trincas no Cristal',
      requiredRenown: 355,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Enquanto as organizações discutem, os sistemas de preservação começam a falhar e o gelo ao redor da cidade passa a rachar.',
      narrativeText:
        'De volta à órbita, a leitura confirma o pior temor: enquanto {FAC_A} e {FAC_B} debatiam em Glácio, os geradores milenares da cidade adormecida começaram a perder estabilidade. Ondas de choque sacodem a crosta gelada e dezenas de cápsulas entram em alerta crítico.',
      choices: [
        {
          id: 'A',
          label: 'Localizar os nós secundários prestes a ruir para estabilizar o setor mais populoso',
          hint: '',
          conclusionText:
            'Você identifica uma subestação cristalina sofrendo sobrecarga na ala oeste. Desça agora em expedição em solo no planeta alvo antes que as cápsulas apaguem.',
          tag: 'urgencia',
          effects: {
            creditsDelta: 1710,
            renownDelta: 10,
            xpBonus: 145,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Traje Termorregulador Quântico para suportar variações glaciais bruscas',
          hint: '',
          conclusionText:
            'O traje reduz em 65% todo dano por frio extremo nas galerias em ruptura. Realize agora uma expedição em solo na ala em colapso.',
          tag: 'protecao',
          effects: {
            creditsDelta: 1620,
            renownDelta: 10,
            giveEquipment: { category: 'suit', itemId: 'prot_frio_nv3' },
            xpBonus: 145,
          },
        },
      ],
    },
    {
      step: 11,
      act: 'desenvolvimento',
      actTitle: 'Meio · Os habitantes do passado',
      title: '11. Corrida Contra o Degelo',
      requiredRenown: 390,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você contém as falhas na ala externa e recupera relíquias com a chave do pacto ancestral e do núcleo central.',
      narrativeText:
        'Sob abóbadas que rangem com gelo quebrando e alarmes ressoando em frequências cristalinas, sua equipe reativa os desvios auxiliares da ala oeste e encontra relíquias intactas contendo tanto o texto original do pacto ancestral quanto a senha para o núcleo da cidade.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar as relíquias do pacto ancestral e a chave do núcleo central da cidade',
          hint: '',
          conclusionText:
            'As relíquias mostram que o pacto pedia proteção até um sinal específico que nunca chegou. Antes de seguir para o núcleo, extraia cristais energéticos próximos para energizar os estabilizadores de emergência.',
          tag: 'arqueologia',
          effects: {
            creditsDelta: 1850,
            renownDelta: 11,
            resourceId: 'reliquias',
            resourceQty: 2,
            xpBonus: 155,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Módulo Coletor Biológico de Nave para monitorar cápsulas vitais durante o resgate',
          hint: '',
          conclusionText:
            'O coletor ajuda a proteger amostras vivas e estabilizar sistemas biológicos nos setores próximos. Vá agora ao depósito indicado e extraia cristais energéticos ou gelo.',
          tag: 'biologia',
          effects: {
            creditsDelta: 1760,
            renownDelta: 11,
            giveEquipment: { category: 'extractor', itemId: 'coletor_biologico_nave_mk1' },
            xpBonus: 155,
          },
        },
      ],
    },
    {
      step: 12,
      act: 'desenvolvimento',
      actTitle: 'Meio · Os habitantes do passado',
      title: '12. Energia Para os Sonhos',
      requiredRenown: 425,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai cristais energéticos e água subterrânea para alimentar os sistemas de preservação que estão falhando.',
      narrativeText:
        'Extraindo cristais energéticos e gelo mineralizado nas fendas iluminadas perto da estrutura cristalina, sua equipe fabrica células de reserva capazes de segurar a rede da cidade até você alcançar a inteligência central.',
      choices: [
        {
          id: 'A',
          label: 'Armazenar cristais energéticos puros e combustível extra para sustentar o cerco ao núcleo',
          hint: '',
          conclusionText:
            'Com carga energética sobrando, você consegue manter as cápsulas vivas durante a descida definitiva. Siga agora ao posto habitado indicado e reúna {FAC_A} e {FAC_B} diante da emergência.',
          tag: 'energia',
          effects: {
            creditsDelta: 2050,
            renownDelta: 11,
            resourceId: 'cristais_energeticos',
            resourceQty: 4,
            fuelDelta: 45,
            xpBonus: 165,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Aspirador Gasoso de Alta Pressão e estocar kits de reparo para a travessia',
          hint: '',
          conclusionText:
            'A nave fica preparada para extrações rápidas e reparos imediatos no núcleo em ruptura. Vá agora ao porto combinado conversar com as duas facções de Glácio.',
          tag: 'preparo',
          effects: {
            creditsDelta: 1920,
            renownDelta: 11,
            giveEquipment: { category: 'extractor', itemId: 'coletor_atmosferico_mk2' },
            consumableId: 'kit_reparo',
            consumableQty: 2,
            xpBonus: 165,
          },
        },
      ],
    },
    {
      step: 13,
      act: 'desenvolvimento',
      actTitle: 'Meio · Os habitantes do passado',
      title: '13. Aliança Sob Pressão',
      requiredRenown: 460,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} concordam em enviar você até a inteligência do núcleo para descobrir a razão da catástrofe antiga.',
      narrativeText:
        'Com os relatórios mostrando que o sistema de preservação pode ruir a qualquer instante e destruir toda a cidade, {FAC_A} e {FAC_B} fecham uma trégua provisória: só alcançando a inteligência central será possível descobrir o que levou aquela civilização a congelar a si mesma.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar um Casulo Bio-Adaptativo e bênção cerimonial do {FAC_A} para o núcleo',
          hint: '',
          conclusionText:
            'O casulo regenera rapidamente escudos sob ataques ou descargas energéticas no santuário congelado. Salte de volta ao sistema da cidade adormecida e escaneie o planeta alvo.',
          tag: 'santuario',
          effects: {
            creditsDelta: 2220,
            renownDelta: 11,
            giveEquipment: { category: 'shield', itemId: 'casulo_bio_adaptativo' },
            xpBonus: 170,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Feixe Criogênico Subzero e módulos de apoio cedidos pelos {FAC_B}',
          hint: '',
          conclusionText:
            'O feixe abre passagem entre barreiras congeladas sem desmoronar galerias delicadas enquanto os {FAC_B} enviam suprimentos. Escaneie agora a órbita do planeta da cidade antiga.',
          tag: 'sondadores',
          effects: {
            creditsDelta: 2100,
            renownDelta: 10,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            giveEquipment: { category: 'weapon', itemId: 'feixe_criogenico_pressao' },
            suppliesDelta: 35,
            xpBonus: 170,
          },
        },
      ],
    },
    {
      step: 14,
      act: 'desenvolvimento',
      actTitle: 'Meio · Os habitantes do passado',
      title: '14. O Coração de Cristal',
      requiredRenown: 495,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'Os sensores apontam a torre central da cidade — e detectam uma oscilação estranha vinda da estrela do sistema.',
      narrativeText:
        'A leitura orbital completa isola a torre cristalina no centro geométrico da cidade subglacial, onde reside a inteligência preservadora. Ao calibrar os instrumentos de referência, porém, o computador de bordo registra uma anomalia inquietante na própria estrela do sistema.',
      choices: [
        {
          id: 'A',
          label: 'Focar na rota direta até a torre central da cidade para acessar o núcleo imediatamente',
          hint: '',
          conclusionText:
            'Você abre um acesso seguro pelos condutos principais da praça congelada. Desça agora em expedição em solo no planeta alvo para atravessar as últimas barreiras antes do núcleo.',
          tag: 'foco',
          effects: {
            creditsDelta: 2350,
            renownDelta: 11,
            xpBonus: 180,
          },
        },
        {
          id: 'B',
          label: 'Instalar um Estabilizador de Dobra Econômico para evacuações longas se necessário',
          hint: '',
          conclusionText:
            'O estabilizador economiza combustível em saltos profundos caso uma evacuação planetária seja necessária. Realize agora uma expedição em solo até os portões internos do núcleo.',
          tag: 'preparo',
          effects: {
            creditsDelta: 2240,
            renownDelta: 11,
            giveEquipment: { category: 'utility', itemId: 'estabilizador_dobra' },
            xpBonus: 180,
          },
        },
      ],
    },
    {
      step: 15,
      act: 'desenvolvimento',
      actTitle: 'Meio · Os habitantes do passado',
      title: '15. Os Portões do Silêncio',
      requiredRenown: 530,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'Você atravessa os portões internos de defesa da cidade adormecida e libera o caminho até a inteligência de preservação.',
      narrativeText:
        'Nos portões prismáticos da torre central, sentinelas de cristal despertam ao detectar calor alheio e tentam selar o corredor para proteger os adormecidos. Usando a chave antiga e movimentos precisos, sua equipe desativa as defesas sem ferir as cápsulas e abre caminho para o núcleo.',
      choices: [
        {
          id: 'A',
          label: 'Recuperar módulos de tecnologia antiga dos portões e destravar o elevador central',
          hint: '',
          conclusionText:
            'Os módulos trazem o tradutor conceitual que permitirá conversar com a inteligência preservadora. Antes do encontro lá dentro, extraia biomassa viva nos jardins criogênicos anexos para sustentar o núcleo.',
          tag: 'tecnologia',
          effects: {
            creditsDelta: 2550,
            renownDelta: 11,
            resourceId: 'tecnologia_antiga',
            resourceQty: 2,
            xpBonus: 190,
          },
        },
        {
          id: 'B',
          label: 'Conter manualmente um desabamento de cristal para manter intacto o corredor principal',
          hint: '',
          conclusionText:
            'O impacto fere a equipe na retirada, mas preserva o acesso livre até a câmara da inteligência. Vá agora ao setor próximo e extraia biomassa viva para estabilizar o núcleo.',
          tag: 'sacrificio',
          effects: {
            creditsDelta: 2680,
            renownDelta: 12,
            crewHealthDelta: -8,
            xpBonus: 190,
          },
        },
      ],
    },

    // =========================================================================
    // CONCLUSÃO (16–20) — Quando o gelo se rompe
    // =========================================================================
    {
      step: 16,
      act: 'conclusao',
      actTitle: 'Conclusão · Quando o gelo se rompe',
      title: '16. Sementes de Despertar',
      requiredRenown: 565,
      actionType: 'extrair',
      actionPrompt: 'Extraia recursos no planeta alvo.',
      summary: 'Você extrai biomassa viva para alimentar tanto o reforço da estase quanto um protocolo seguro de reanimação.',
      narrativeText:
        'Extraindo biomassa viva e culturas celulares puras nos viveiros suspensos da torre antiga, sua equipe prepara o material biológico necessário seja para acordar os habitantes, transferi-los ou selar sua preservação.',
      choices: [
        {
          id: 'A',
          label: 'Guardar biomassa viva pura e capacitores de escudo para o momento decisivo no núcleo',
          hint: '',
          conclusionText:
            'Você reúne reservas suficientes para qualquer escolha diante da inteligência central. Antes de descer ao núcleo, faça uma varredura orbital completa na estrela e nos planetas próximos.',
          tag: 'preparo',
          effects: {
            creditsDelta: 2680,
            renownDelta: 11,
            resourceId: 'biomassa_viva',
            resourceQty: 3,
            consumableId: 'escudo_descartavel',
            consumableQty: 2,
            xpBonus: 200,
          },
        },
        {
          id: 'B',
          label: 'Equipar uma Câmara Portátil Zero-Absoluto para operar dentro do núcleo em ruptura',
          hint: '',
          conclusionText:
            'A câmara reduz 82% do dano por frio extremo junto ao coração cristalino da cidade. Escaneie agora a órbita do planeta para cruzar os dados da estrela com o observatório antigo.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2560,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_frio_nv4' },
            xpBonus: 200,
          },
        },
      ],
    },
    {
      step: 17,
      act: 'conclusao',
      actTitle: 'Conclusão · Quando o gelo se rompe',
      title: '17. A Estrela Instável',
      requiredRenown: 600,
      actionType: 'escanear_planeta',
      actionPrompt: 'Escaneie o planeta alvo em órbita.',
      summary: 'O escaneamento conjunto confirma que a antiga estrela do sistema está próxima de uma transformação violenta capaz de destruir os planetas vizinhos.',
      narrativeText:
        'Alinhando os sensores da nave com os telescópios submersos da cidade adormecida, um dado assombroso acende nos visores: o núcleo da antiga estrela do sistema apresenta sinais de instabilidade crítica prestes a desencadear uma transformação capaz de arrasar todos os planetas próximos.',
      choices: [
        {
          id: 'A',
          label: 'Gravar toda a telemetria solar para apresentar à inteligência no núcleo da cidade',
          hint: '',
          conclusionText:
            'Com a prova da ameaça estelar em mãos, você tem a peça que faltava para compreender o exílio gelado. Desça agora em expedição em solo até o núcleo da cidade.',
          tag: 'descoberta',
          effects: {
            creditsDelta: 2820,
            renownDelta: 11,
            xpBonus: 215,
          },
        },
        {
          id: 'B',
          label: 'Equipar um Exoesqueleto de Alta Pressão para atravessar as camadas profundas do núcleo',
          hint: '',
          conclusionText:
            'O exoesqueleto protege a equipe contra tremores de gelo e alta pressão na câmara final. Realize agora uma expedição em solo no centro da cidade congelada.',
          tag: 'protecao',
          effects: {
            creditsDelta: 2740,
            renownDelta: 11,
            giveEquipment: { category: 'suit', itemId: 'prot_pressao' },
            xpBonus: 215,
          },
        },
      ],
    },
    {
      step: 18,
      act: 'conclusao',
      actTitle: 'Conclusão · Quando o gelo se rompe',
      title: '18. A Guardiã do Sono',
      requiredRenown: 635,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      summary: 'No núcleo da cidade, a inteligência revela que a população se congelou por não encontrar outra forma de sobreviver à ameaça estelar.',
      narrativeText:
        'No centro luminoso de cristais azuis onde repousam milhões de memórias gravadas em luz, a inteligência responsável pela preservação projeta sua forma diante de você. Ela confirma toda a verdade: a catástrofe não foi natural — a antiga estrela ameaçava destruir os mundos vizinhos, e seu povo congelou a própria civilização porque não encontrou outra saída para atravessar a transformação estelar com vida.',
      choices: [
        {
          id: 'A',
          label: 'Receber os artefatos de transferência e os protocolos completos da inteligência',
          hint: '',
          conclusionText:
            'A guardiã entrega acesso total às cápsulas — permitindo despertar a população, transferi-la a outro sistema ou reforçar a cidade — desde que os Abissais assumam o destino desse povo. Leve a revelação ao conselho de Glácio.',
          tag: 'contato',
          effects: {
            creditsDelta: 3060,
            renownDelta: 12,
            resourceId: 'artefatos',
            resourceQty: 2,
            xpBonus: 230,
          },
        },
        {
          id: 'B',
          label: 'Conectar as reservas da nave para estabilizar os cristais e levar Núcleos Subzero de reserva',
          hint: '',
          conclusionText:
            'Você impede o colapso imediato das cápsulas e ganha o tempo necessário para consultar o {FAC_A} e os {FAC_B} sobre o primeiro grande contato. Siga ao posto habitado indicado.',
          tag: 'resgate',
          effects: {
            creditsDelta: 2940,
            renownDelta: 12,
            consumableId: 'con_glacio',
            consumableQty: 3,
            xpBonus: 230,
          },
        },
      ],
    },
    {
      step: 19,
      act: 'conclusao',
      actTitle: 'Conclusão · Quando o gelo se rompe',
      title: '19. O Primeiro Grande Contato',
      requiredRenown: 670,
      actionType: 'contato_npc',
      actionPrompt: 'Converse com os habitantes no planeta alvo.',
      summary: '{FAC_A} e {FAC_B} preparam-se para o primeiro grande contato entre os Abissais e a civilização anterior a eles.',
      narrativeText:
        'Na cúpula maior de Glácio, o {FAC_A} e os {FAC_B} reconhecem que o pacto ancestral era, na verdade, uma vigília pela sobrevivência daquela civilização milenar. Agora cabe a você retornar ao núcleo enquanto o gelo se rompe e selar o destino do primeiro grande contato dos Abissais.',
      choices: [
        {
          id: 'A',
          label: 'Aceitar o mandato conjunto de {FAC_A} e {FAC_B} com combustível e suprimentos totais',
          hint: '',
          conclusionText:
            'As duas facções de Glácio reúnem frotas de apoio e aguardam seu sinal lá dentro para receber os antigos habitantes ou proteger seu sono. Parta agora em expedição em solo ao núcleo da cidade.',
          tag: 'uniao',
          effects: {
            creditsDelta: 3550,
            renownDelta: 12,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 7,
            fuelDelta: 50,
            suppliesDelta: 45,
            xpBonus: 245,
          },
        },
        {
          id: 'B',
          label: 'Seguir como emissário plenipotenciário dos Abissais de Glácio para conduzir o contato',
          hint: '',
          conclusionText:
            'Em silêncio solene, {FAC_A} e {FAC_B} confiam em seu julgamento diante da inteligência preservadora. Realize agora a expedição final em solo em *O Despertar sob o Gelo*.',
          tag: 'emissario',
          effects: {
            creditsDelta: 3950,
            renownDelta: 12,
            xpBonus: 245,
          },
        },
      ],
    },
    {
      step: 20,
      act: 'conclusao',
      actTitle: 'Conclusão · Quando o gelo se rompe',
      title: '20. Quando o Gelo se Rompe',
      requiredRenown: 700,
      actionType: 'expedicao',
      actionPrompt: 'Realize uma Expedição em solo no planeta alvo.',
      isFinale: true,
      summary: 'No núcleo da cidade, você desperta a população, transfere-a para outro mundo ou preserva a cidade até vencer a ameaça estelar.',
      narrativeText:
        'Com fendas luminosas abrindo pelo teto cristalino da cidade adormecida, a inteligência aguarda o comando final enquanto toda Glácio escuta pela frequência aberta. Despertar a população iniciará imediatamente o reencontro entre duas eras; transferi-la para outro mundo salvará cada cidadão da estrela ameaçadora; preservar a cidade manterá o santuário intacto até que uma solução defenda o próprio sistema.',
      choices: [
        {
          id: 'A',
          label: 'Despertar a população agora e celebrar o primeiro grande contato com os Abissais de Glácio',
          hint: '',
          conclusionText:
            'Os cristais aquecem em harmonia e milhares de cidadãos emergem do longo sono diante das delegações de Glácio: começa uma aliança histórica entre os Abissais e a civilização ancestral, que unem sua ciência antiga e moderna para enfrentar juntos a transformação estelar.',
          tag: 'despertar_populacao',
          effects: {
            creditsDelta: 7100,
            renownDelta: 24,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 12,
            resourceId: 'tecnologia_antiga',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'canhao_singularidade' },
            xpBonus: 400,
          },
        },
        {
          id: 'B',
          label: 'Transferir todas as cápsulas criogênicas para outro mundo seguro longe da estrela instável',
          hint: '',
          conclusionText:
            'Com apoio das arcas dos {FAC_B}, cada cápsula é erguida intacta através do gelo partido rumo a um planeta seguro fora do alcance da estrela ameaçadora: ao despertar no novo lar, os antigos habitantes celebram o primeiro grande contato em paz perpétua com os Abissais.',
          tag: 'transferir_mundo',
          effects: {
            creditsDelta: 7300,
            renownDelta: 23,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 15,
            resourceId: 'artefatos',
            resourceQty: 3,
            giveEquipment: { category: 'weapon', itemId: 'bateria_artilharia_celestial' },
            xpBonus: 400,
          },
        },
        {
          id: 'C',
          label: 'Reforçar e preservar a cidade em estase até encontrar uma solução para a ameaça estelar',
          hint: '',
          conclusionText:
            'Você transfere toda a energia das arcas de Glácio para os escudos e estabilizadores da cidade subglacial: o {FAC_A} assume a guarda eterna ao lado da inteligência guardiã, protegendo a civilização adormecida em diálogo contínuo até que os Abissais dominem a ciência capaz de salvar a estrela.',
          tag: 'preservar_cidade',
          effects: {
            creditsDelta: 6900,
            renownDelta: 25,
            secondaryFactionId: 'fac_B',
            secondaryRenownDelta: 8,
            resourceId: 'cronocristais',
            resourceQty: 3,
            giveEquipment: { category: 'shield', itemId: 'egide_quantica_soberana' },
            xpBonus: 400,
          },
        },
      ],
    },
  ],
};

export const MAIN_MISSION_CAMPAIGNS: MainMissionCampaignDef[] = [
  SOLARIANOS_MAIN_CAMPAIGN,
  VALDRIS_MAIN_CAMPAIGN,
  NYXIANOS_MAIN_CAMPAIGN,
  LUMINARES_MAIN_CAMPAIGN,
  PULSARI_MAIN_CAMPAIGN,
  UMBRAIS_MAIN_CAMPAIGN,
  FERRONITAS_MAIN_CAMPAIGN,
  TITANIOS_MAIN_CAMPAIGN,
  CROMALITAS_MAIN_CAMPAIGN,
  SYLVARIS_MAIN_CAMPAIGN,
  ESPINHOES_VEX_MAIN_CAMPAIGN,
  LOTUS_SILENCIOSOS_MAIN_CAMPAIGN,
  LITOIDES_MAIN_CAMPAIGN,
  DRAKOLITOS_MAIN_CAMPAIGN,
  QUARTZOS_THUL_MAIN_CAMPAIGN,
  VESPIDEOS_MAIN_CAMPAIGN,
  KRIKKARI_MAIN_CAMPAIGN,
  MANTIS_MAIN_CAMPAIGN,
  VAELORIANOS_MAIN_CAMPAIGN,
  NAUTILIDEOS_MAEL_MAIN_CAMPAIGN,
  ABISSAIS_GLACIO_MAIN_CAMPAIGN,
];

export const MAIN_MISSION_CAMPAIGNS_BY_KEY: Record<string, MainMissionCampaignDef> = Object.fromEntries(
  MAIN_MISSION_CAMPAIGNS.map((c) => [c.storyKey, c])
);

const FACTION_ARTICLES: Record<string, 'a' | 'o' | 'as' | 'os'> = {
  fac_solarianos_1: 'a',
  fac_solarianos_2: 'a',
  fac_valdris_1: 'o',
  fac_valdris_2: 'a',
  fac_nyxianos_1: 'o',
  fac_nyxianos_2: 'o',
  fac_luminares_eter_1: 'o',
  fac_luminares_eter_2: 'o',
  fac_pulsari_1: 'a',
  fac_pulsari_2: 'o',
  fac_umbrais_fotonicos_1: 'o',
  fac_umbrais_fotonicos_2: 'o',
  fac_ferronitas_1: 'a',
  fac_ferronitas_2: 'os',
  fac_titanios_forja_1: 'a',
  fac_titanios_forja_2: 'as',
  fac_cromalitas_1: 'a',
  fac_cromalitas_2: 'o',
  fac_sylvaris_1: 'a',
  fac_sylvaris_2: 'os',
  fac_espinhoes_vex_1: 'a',
  fac_espinhoes_vex_2: 'os',
  fac_lotus_silenciosos_1: 'o',
  fac_lotus_silenciosos_2: 'o',
  fac_litoides_basalto_1: 'o',
  fac_litoides_basalto_2: 'a',
  fac_drakolitos_1: 'o',
  fac_drakolitos_2: 'o',
  fac_quartzos_thul_1: 'o',
  fac_quartzos_thul_2: 'os',
  fac_vespideos_mel_1: 'a',
  fac_vespideos_mel_2: 'a',
  fac_krikkari_1: 'o',
  fac_krikkari_2: 'os',
  fac_mantis_sombra_1: 'a',
  fac_mantis_sombra_2: 'os',
  fac_vaelorianos_1: 'a',
  fac_vaelorianos_2: 'a',
  fac_nautilideos_mael_1: 'a',
  fac_nautilideos_mael_2: 'os',
  fac_abissais_glacio_1: 'o',
  fac_abissais_glacio_2: 'os',
};

const PLURAL_VERB_PAIRS: ReadonlyArray<[string, string]> = [
  ['libera', 'liberam'],
  ['confirma', 'confirmam'],
  ['cruza', 'cruzam'],
  ['entrega', 'entregam'],
  ['equipa', 'equipam'],
  ['financia', 'financiam'],
  ['tome', 'tomem'],
  ['tenta', 'tentam'],
  ['alerta', 'alertam'],
  ['teme', 'temem'],
  ['comemora', 'comemoram'],
  ['rompe', 'rompem'],
  ['ativar', 'ativarem'],
  ['ameaça', 'ameaçam'],
  ['solicita', 'solicitam'],
  ['assume', 'assumem'],
  ['agradece', 'agradecem'],
  ['identifica', 'identificam'],
  ['reforça', 'reforçam'],
  ['instala', 'instalam'],
  ['vê', 'veem'],
  ['quer', 'querem'],
  ['denuncia', 'denunciam'],
  ['protesta', 'protestam'],
  ['espera', 'esperam'],
  ['confronta', 'confrontam'],
  ['sonha', 'sonham'],
  ['implora', 'imploram'],
  ['contrata', 'contratam'],
  ['reconhece', 'reconhecem'],
  ['apague', 'apaguem'],
  ['revela', 'revelam'],
  ['abastece', 'abastecem'],
  ['convoca', 'convocam'],
  ['enxerga', 'enxergam'],
  ['exige', 'exigem'],
  ['pretende', 'pretendem'],
  ['recue', 'recuem'],
  ['celebra', 'celebram'],
  ['coopera', 'cooperam'],
  ['faz', 'fazem'],
  ['oferece', 'oferecem'],
  ['pede', 'pedem'],
  ['modula', 'modulam'],
  ['notou', 'notaram'],
  ['elogia', 'elogiam'],
  ['envia', 'enviam'],
  ['emite', 'emitem'],
  ['adverte', 'advertem'],
  ['critique', 'critiquem'],
  ['concorda', 'concordam'],
  ['confia', 'confiam'],
  ['suplica', 'suplicam'],
  ['recua', 'recuam'],
  ['precisa', 'precisam'],
  ['intervenha', 'intervenham'],
  ['percebe', 'percebem'],
  ['paga', 'pagam'],
  ['corta', 'cortam'],
  ['coloca', 'colocam'],
  ['detecta', 'detectam'],
  ['registra', 'registram'],
  ['acredita', 'acreditam'],
  ['defende', 'defendem'],
  ['amplia', 'ampliam'],
  ['examina', 'examinam'],
  ['abre', 'abrem'],
  ['fornece', 'fornecem'],
  ['aprova', 'aprovam'],
  ['lamente', 'lamentem'],
  ['suspende', 'suspendem'],
  ['despeja', 'despejam'],
  ['bate', 'batem'],
  ['adianta', 'adiantam'],
  ['une', 'unem'],
  ['debate', 'debatem'],
  ['capta', 'captam'],
  ['reage', 'reagem'],
  ['critica', 'criticam'],
  ['encontrasse', 'encontrassem'],
  ['autoriza', 'autorizam'],
  ['concede', 'concedem'],
  ['passa', 'passam'],
  ['descobre', 'descobrem'],
  ['propõe', 'propõem'],
  ['abarrota', 'abarrotam'],
  ['sela', 'selam'],
  ['embarca', 'embarcam'],
  ['carrega', 'carregam'],
  ['reflete', 'refletem'],
  ['reencontra', 'reencontram'],
  ['compartilha', 'compartilham'],
  ['cede', 'cedem'],
  ['reivindica', 'reivindicam'],
  ['considera', 'consideram'],
  ['arma', 'armam'],
  ['transfere', 'transferem'],
  ['inaugura', 'inauguram'],
  ['disputa', 'disputam'],
  ['saúda', 'saúdam'],
  ['pausa', 'pausam'],
  ['é', 'são'],
  ['assuma', 'assumam'],
  ['proclama', 'proclamam'],
  ['compara', 'comparam'],
  ['deixa', 'deixam'],
  ['enche', 'enchem'],
  ['clama', 'clamam'],
  ['reabastece', 'reabastecem'],
  ['garante', 'garantem'],
  ['acalma', 'acalmam'],
  ['jura', 'juram'],
  ['parta', 'partam'],
  ['aponta', 'apontam'],
  ['cerra', 'cerram'],
  ['compreende', 'compreendem'],
  ['declara', 'declaram'],
  ['consegue', 'conseguem'],
  ['assina', 'assinam'],
  ['enfrenta', 'enfrentam'],
  ['reorganiza', 'reorganizam'],
  ['ordena', 'ordenam'],
  ['insiste', 'insistem'],
  ['aceita', 'aceitam'],
  ['prepara', 'preparam'],
  ['repassa', 'repassam'],
  ['argumenta', 'argumentam'],
  ['afirma', 'afirmam'],
  ['responde', 'respondem'],
  ['debatia', 'debatiam'],
  ['fecha', 'fecham'],
];

const SING_TO_PLUR: Record<string, string> = Object.fromEntries(PLURAL_VERB_PAIRS);
const PLUR_TO_SING: Record<string, string> = Object.fromEntries(
  PLURAL_VERB_PAIRS.map(([s, p]) => [p, s])
);

function matchCase(source: string, replacement: string): string {
  if (!source) return replacement;
  const first = source[0];
  if (first === first.toUpperCase() && first !== first.toLowerCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function adaptContraction(prefix: string, targetArt: 'a' | 'o' | 'as' | 'os'): string {
  const lower = prefix.toLowerCase();
  let res: string;
  if (lower === 'da' || lower === 'do' || lower === 'das' || lower === 'dos') {
    res = `d${targetArt}`;
  } else if (lower === 'na' || lower === 'no' || lower === 'nas' || lower === 'nos') {
    res = `n${targetArt}`;
  } else if (lower === 'pela' || lower === 'pelo' || lower === 'pelas' || lower === 'pelos') {
    res = `pel${targetArt}`;
  } else if (lower === 'à' || lower === 'ao' || lower === 'às' || lower === 'aos') {
    res = targetArt === 'a' ? 'à' : targetArt === 'o' ? 'ao' : targetArt === 'as' ? 'às' : 'aos';
  } else {
    res = targetArt;
  }
  return matchCase(prefix, res);
}

export function resolveCampaignFactionPair(
  storyDef: MainMissionCampaignDef,
  activeFactionId: string
): { facAId: string; facBId: string } {
  const first = storyDef.factionIds[0];
  const second = storyDef.factionIds[1] ?? storyDef.factionIds[0];
  if (activeFactionId === second) {
    return { facAId: second, facBId: first };
  }
  return { facAId: first, facBId: second };
}

export function interpolateMainMissionText(
  text: string,
  facAId: string,
  facBId: string
): string {
  if (!text || !text.includes('{FAC_')) return text;

  const nameA = FACTIONS_BY_ID[facAId]?.name ?? facAId;
  const nameB = FACTIONS_BY_ID[facBId]?.name ?? facBId;
  const artA = FACTION_ARTICLES[facAId] ?? 'a';
  const artB = FACTION_ARTICLES[facBId] ?? 'a';

  // 1) Adjust subject-position verb agreement immediately after {FAC_A} or {FAC_B}
  let out = text.replace(
    /\{(FAC_A|FAC_B)\}(\s+(?:(?:já|não|também|ainda|só|sempre|nunca|se|imediatamente|realmente)\s+)?)([\p{L}]+)(?=-se(?![\p{L}\p{N}_])|(?![\p{L}\p{N}_]))/gu,
    (full, tok: string, gap: string, verb: string, offset: number, whole: string) => {
      const before = whole.slice(Math.max(0, offset - 32), offset);
      if (/(?:^|[\s(\["'—–-])(?:da|do|das|dos|de)\s+(?:(?:a|o|as|os)\s+)?$/iu.test(before)) {
        return full;
      }
      if (/(?:^|[\s(\["'—–-])(?:e|nem|ou)(?:\s+(?:a|o|as|os))?\s+$/iu.test(before)) {
        return full;
      }
      const art = tok === 'FAC_A' ? artA : artB;
      const isPlural = art === 'as' || art === 'os';
      const vLower = verb.toLowerCase();
      const target = isPlural ? SING_TO_PLUR[vLower] : PLUR_TO_SING[vLower];
      if (!target) return full;
      return `{${tok}}${gap}${matchCase(verb, target)}`;
    }
  );

  // 2) Adapt preceding Portuguese articles and contractions
  out = out.replace(
    /(?<![\p{L}\p{N}_])(da|do|das|dos|na|no|nas|nos|pela|pelo|pelas|pelos|à|ao|às|aos|a|o|as|os)\s+\{(FAC_A|FAC_B)\}/giu,
    (_m, prep: string, tok: string) => {
      const art = tok === 'FAC_A' ? artA : artB;
      const name = tok === 'FAC_A' ? nameA : nameB;
      return `${adaptContraction(prep, art)} ${name}`;
    }
  );

  // 3) Replace any remaining bare {FAC_A} / {FAC_B} tokens
  out = out.replace(/\{FAC_A\}/g, nameA).replace(/\{FAC_B\}/g, nameB);
  return out;
}

export function resolveMainMissionStepForFaction(
  storyDef: MainMissionCampaignDef,
  step: MainMissionStepDef,
  activeFactionId: string
): MainMissionStepDef {
  const { facAId, facBId } = resolveCampaignFactionPair(storyDef, activeFactionId);
  return {
    ...step,
    title: interpolateMainMissionText(step.title, facAId, facBId),
    summary: interpolateMainMissionText(step.summary, facAId, facBId),
    narrativeText: interpolateMainMissionText(step.narrativeText, facAId, facBId),
    choices: step.choices.map((c) => ({
      ...c,
      label: interpolateMainMissionText(c.label, facAId, facBId),
      conclusionText: interpolateMainMissionText(c.conclusionText, facAId, facBId),
    })),
  };
}

export function getMainMissionCampaignForFaction(factionId: string): MainMissionCampaignDef | null {
  return MAIN_MISSION_CAMPAIGNS.find((c) => c.factionIds.includes(factionId)) ?? null;
}

export function resolveMainMissionFactionId(
  playerCampaign: PlayerCampaignState,
  storyDef: MainMissionCampaignDef
): string {
  if (storyDef.factionIds.includes(playerCampaign.chosenFactionId)) {
    return playerCampaign.chosenFactionId;
  }
  const activeShip =
    playerCampaign.ships.find((s) => s.uid === playerCampaign.activeShipUid) ?? playerCampaign.ships[0];
  if (activeShip?.factionId && storyDef.factionIds.includes(activeShip.factionId)) {
    return activeShip.factionId;
  }
  let bestId = storyDef.factionIds[0];
  let bestRenown = -Infinity;
  for (const fId of storyDef.factionIds) {
    const val = playerCampaign.factionRenown[fId] ?? 0;
    if (val > bestRenown) {
      bestRenown = val;
      bestId = fId;
    }
  }
  return bestId;
}

export function getMainMissionProgress(
  playerCampaign: PlayerCampaignState,
  storyKey: string
): MainMissionProgressState {
  const existing = playerCampaign.mainMissionProgress?.[storyKey];
  return {
    completedSteps: Array.isArray(existing?.completedSteps) ? existing.completedSteps : [],
    chosenTags: existing?.chosenTags && typeof existing.chosenTags === 'object' ? existing.chosenTags : {},
    chosenChoiceIds:
      existing?.chosenChoiceIds && typeof existing.chosenChoiceIds === 'object'
        ? existing.chosenChoiceIds
        : {},
    finaleEnding: existing?.finaleEnding,
  };
}

export function getActiveMainMissionTask(
  playerCampaign: PlayerCampaignState,
  storyKey: string
): Mission | null {
  return (
    playerCampaign.missions.find(
      (m) =>
        m.status === 'aceita' &&
        m.type === 'missao_principal' &&
        m.mainMissionStoryKey === storyKey
    ) ?? null
  );
}

export function getMainMissionStatus(
  playerCampaign: PlayerCampaignState,
  storyDef: MainMissionCampaignDef
): {
  factionId: string;
  currentRenown: number;
  progress: MainMissionProgressState;
  completedCount: number;
  totalCount: number;
  nextStep: MainMissionStepDef | null;
  activeTask: Mission | null;
  isNextUnlocked: boolean;
  isCampaignCompleted: boolean;
} {
  const factionId = resolveMainMissionFactionId(playerCampaign, storyDef);
  const currentRenown = playerCampaign.factionRenown[factionId] ?? 0;
  const progress = getMainMissionProgress(playerCampaign, storyDef.storyKey);
  const completedSet = new Set(progress.completedSteps);
  const nextStep = storyDef.missions.find((m) => !completedSet.has(m.step)) ?? null;
  const activeTask = getActiveMainMissionTask(playerCampaign, storyDef.storyKey);
  const isNextUnlocked = Boolean(nextStep && currentRenown >= nextStep.requiredRenown);
  return {
    factionId,
    currentRenown,
    progress,
    completedCount: progress.completedSteps.length,
    totalCount: storyDef.missions.length,
    nextStep,
    activeTask,
    isNextUnlocked,
    isCampaignCompleted: nextStep === null,
  };
}

function getEffectiveLevelDirect(planet: PlanetData, state: PlayerCampaignState): number {
  return state.planetOverrides[planet.id]?.level ?? planet.level;
}

function planetMatchesAction(
  planet: PlanetData,
  actionType: MainMissionPlanetAction,
  state: PlayerCampaignState
): boolean {
  const lv = getEffectiveLevelDirect(planet, state);
  if (actionType === 'contato_npc') {
    return lv >= 3;
  }
  if (actionType === 'extrair') {
    return planet.deposits.some((d) => {
      if (d.remaining <= 0) return false;
      const cls = RESOURCES_BY_ID[d.resourceId]?.extractionClass;
      return cls === 'broca_mineral' || cls === 'coletor_atmosferico' || cls === 'bomba_liquida';
    });
  }
  if (actionType === 'escanear_planeta') {
    return !state.scannedPlanetIds.includes(planet.id);
  }
  return true;
}

export function createMainMissionAssignment(
  playerCampaign: PlayerCampaignState,
  storyDef: MainMissionCampaignDef,
  step: MainMissionStepDef,
  factionId: string
): Mission {
  const originSys =
    getSystemSummaryById(playerCampaign.currentSystemId) ?? KNOWN_GALAXY_SYSTEMS[0];
  const rng = new SeededRNG(
    originSys.seed + step.step * 97 + Math.floor(playerCampaign.gameTimeSeconds) + 13
  );

  const radii = [42, 70, 120];
  let candidates: StarSystemSummary[] = [];
  for (const rad of radii) {
    candidates = getSystemsInRadius(originSys, rad).filter(
      (s) => !s.isBlackHole && s.planetCount > 0 && s.id !== originSys.id
    );
    if (candidates.length >= 4) break;
  }
  if (candidates.length === 0) {
    candidates = KNOWN_GALAXY_SYSTEMS.filter(
      (s) => !s.isBlackHole && s.planetCount > 0 && s.id !== originSys.id
    );
  }

  const orderedSystems = [...candidates].sort((a, b) => {
    const da = Math.hypot(a.x - originSys.x, a.y - originSys.y, a.z - originSys.z);
    const db = Math.hypot(b.x - originSys.x, b.y - originSys.y, b.z - originSys.z);
    const aVis = playerCampaign.visitedSystemIds.includes(a.id) ? 1 : 0;
    const bVis = playerCampaign.visitedSystemIds.includes(b.id) ? 1 : 0;
    if (aVis !== bVis) return aVis - bVis;
    return da - db;
  });

  // Pick from top slice with rng for fresh destinations while preferring unvisited & reachable systems
  const pool = orderedSystems.slice(0, Math.min(orderedSystems.length, 16));
  let chosenSys: StarSystemSummary | null = null;
  let chosenPlanet: PlanetData | null = null;

  const shuffled = [...pool].sort(() => rng.next() - 0.5);
  for (const rawSys of shuffled) {
    const effSys = getEffectiveSystemSummary(rawSys, playerCampaign);
    const fullSys = generateSolarSystem(effSys);
    const matching = fullSys.planets.filter((p) =>
      planetMatchesAction(p, step.actionType, playerCampaign)
    );
    if (matching.length > 0) {
      chosenSys = effSys;
      chosenPlanet = rng.pick(matching);
      break;
    }
  }

  // Second pass across all nearby & galaxy systems strictly matching actionType before generic fallback
  if (!chosenSys || !chosenPlanet) {
    const galaxyOrdered = [
      ...orderedSystems,
      ...KNOWN_GALAXY_SYSTEMS.filter(
        (s) => !s.isBlackHole && s.planetCount > 0 && s.id !== originSys.id && !orderedSystems.some((o) => o.id === s.id)
      ).sort((a, b) => {
        const da = Math.hypot(a.x - originSys.x, a.y - originSys.y, a.z - originSys.z);
        const db = Math.hypot(b.x - originSys.x, b.y - originSys.y, b.z - originSys.z);
        return da - db;
      }),
    ];
    for (const rawSys of galaxyOrdered) {
      const effSys = getEffectiveSystemSummary(rawSys, playerCampaign);
      const fullSys = generateSolarSystem(effSys);
      const matching = fullSys.planets.filter((p) =>
        planetMatchesAction(p, step.actionType, playerCampaign)
      );
      if (matching.length > 0) {
        chosenSys = effSys;
        chosenPlanet = matching[0];
        break;
      }
    }
  }

  // Fallback pass if strict filter didn't match anywhere
  if (!chosenSys || !chosenPlanet) {
    for (const rawSys of orderedSystems) {
      const effSys = getEffectiveSystemSummary(rawSys, playerCampaign);
      const fullSys = generateSolarSystem(effSys);
      const fallbackPlanet =
        step.actionType === 'contato_npc'
          ? fullSys.planets.find((p) => getEffectiveLevelDirect(p, playerCampaign) >= 2)
          : step.actionType === 'extrair'
          ? fullSys.planets.find((p) => p.deposits.length > 0)
          : fullSys.planets[0];
      if (fallbackPlanet) {
        chosenSys = effSys;
        chosenPlanet = fallbackPlanet;
        break;
      }
    }
  }

  const finalSys =
    chosenSys ?? getEffectiveSystemSummary(orderedSystems[0] ?? originSys, playerCampaign);
  const finalPlanet =
    chosenPlanet ?? generateSolarSystem(finalSys).planets[0];

  const { facAId, facBId } = resolveCampaignFactionPair(storyDef, factionId);

  return {
    id: `mm_${storyDef.storyKey}_step_${step.step}_${Date.now().toString(36)}`,
    title: interpolateMainMissionText(step.title, facAId, facBId),
    type: 'missao_principal',
    issuerFactionId: factionId,
    targetSystemId: finalSys.id,
    targetSystemName: finalSys.name,
    targetSystemCoord: { x: finalSys.x, y: finalSys.y, z: finalSys.z },
    targetPlanetId: finalPlanet?.id,
    targetPlanetName: finalPlanet?.name,
    mainMissionStoryKey: storyDef.storyKey,
    mainMissionStep: step.step,
    mainMissionAction: step.actionType,
    mainMissionActionDone: false,
    rewardCredits: 0,
    rewardRenown: 0,
    isRivalTerritory: false,
    status: 'aceita',
    description: MAIN_MISSION_ACTION_LABELS[step.actionType],
  };
}
