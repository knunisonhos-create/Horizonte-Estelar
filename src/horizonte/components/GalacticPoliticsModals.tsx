import React, { useState } from 'react';
import {
  AlertTriangle,
  Coins,
  Crown,
  Handshake,
  MessageSquare,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import type {
  PendingCustomsInspection,
  PendingDockingChoice,
  PendingSurrenderEvent,
  PlayerCampaignState,
  VassalStatute,
} from '../types/game';
import { FACTIONS_BY_ID } from '../data/lifeforms';
import { FactionFlag } from './SpriteArt';

interface SurrenderVassalageModalProps {
  surrender: PendingSurrenderEvent;
  onChooseStatute: (statute: VassalStatute) => void;
  onDecline: () => void;
}

export const SurrenderVassalageModal: React.FC<SurrenderVassalageModalProps> = ({
  surrender,
  onChooseStatute,
  onDecline,
}) => {
  const loser = FACTIONS_BY_ID[surrender.loserFactionId];
  const winner = FACTIONS_BY_ID[surrender.winnerFactionId];

  const statutes: Array<{
    id: VassalStatute;
    title: string;
    subtitle: string;
    pros: string;
    cons: string;
    accent: string;
  }> = [
    {
      id: 'protetorado',
      title: '1. Protetorado / Autônomo',
      subtitle: 'Soberania cultural preservada',
      pros: 'Paga 10% de imposto em créditos por ciclo, mantém seus exércitos e entra automaticamente ao seu lado em guerras.',
      cons: 'Não concede entrega direta de recursos nem controle de preços.',
      accent: 'border-cyan-500/45 bg-cyan-950/20 hover:border-cyan-400',
    },
    {
      id: 'colonia',
      title: '2. Colônia / Domínio',
      subtitle: 'Administração econômica integrada',
      pros: 'Planetas fornecem recursos bônus diretos ao suserano por ciclo e fixam preços de importação/exportação em 1,00× (imune à inflação).',
      cons: 'A facção perde autonomia militar e não atua em guerras externas.',
      accent: 'border-amber-500/45 bg-amber-950/20 hover:border-amber-400',
    },
    {
      id: 'servidao',
      title: '3. Submissão Total (Servidão)',
      subtitle: 'Extração máxima de tributos',
      pros: 'Taxa máxima de créditos e suprimentos estratégicos por ciclo para sustentar o império.',
      cons: 'Alto risco de revolta armada se o suserano enfraquecer ou entrar em crise econômica (> 3,0).',
      accent: 'border-rose-500/45 bg-rose-950/20 hover:border-rose-400',
    },
  ];

  return (
    <div className="fixed inset-0 z-[75] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#090e1a] border border-purple-500/50 rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <FactionFlag
              factionId={surrender.loserFactionId}
              color={loser?.color}
              axis={loser?.axis}
              size={40}
            />
            <div className="space-y-1">
              <div className="text-xs uppercase tracking-wider text-purple-300 font-bold flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-purple-400" />
                Evento de Rendição & Vassalagem
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                <span style={{ color: loser?.color ?? '#f43f5e' }}>{loser?.name ?? surrender.loserFactionId}</span>{' '}
                propôs Rendição Formal
              </h2>
              <p className="text-sm text-slate-300">
                Diante da superioridade de{' '}
                <strong style={{ color: winner?.color ?? '#38bdf8' }}>{winner?.name ?? surrender.winnerFactionId}</strong>{' '}
                ({surrender.reason} · {surrender.probabilityPct}% de colapso), escolha o Estatuto de Vassalagem:
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDecline}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer shrink-0"
            title="Recusar rendição e continuar guerra"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {statutes.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onChooseStatute(st.id)}
              className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer space-y-1.5 ${st.accent}`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-display font-bold text-[18px] text-white">{st.title}</span>
                <span className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
                  {st.subtitle}
                </span>
              </div>
              <div className="text-sm text-emerald-200/95">{st.pros}</div>
              <div className="text-sm text-slate-400">{st.cons}</div>
            </button>
          ))}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onDecline}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[18px] font-medium cursor-pointer"
          >
            Recusar Rendição e Prosseguir Guerra
          </button>
        </div>
      </div>
    </div>
  );
};

interface CustomsInspectionModalProps {
  inspection: PendingCustomsInspection;
  credits: number;
  persuadeChancePct: number;
  fleeChancePct: number;
  onBribe: () => void;
  onPersuade: () => void;
  onFlee: () => void;
  onConfiscate: () => void;
}

export const CustomsInspectionModal: React.FC<CustomsInspectionModalProps> = ({
  inspection,
  credits,
  persuadeChancePct,
  fleeChancePct,
  onBribe,
  onPersuade,
  onFlee,
  onConfiscate,
}) => {
  const fac = FACTIONS_BY_ID[inspection.factionId];
  const canBribe = credits >= inspection.bribeCost;

  return (
    <div className="fixed inset-0 z-[75] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#090e1a] border border-amber-500/55 rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start gap-3">
          <FactionFlag factionId={inspection.factionId} color={fac?.color} axis={fac?.axis} size={38} />
          <div className="space-y-1">
            <div className="text-xs uppercase tracking-wider text-amber-300 font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              Patrulha Alfandegária · Inspeção de Carga
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              Interceptação em {inspection.planetName}
            </h2>
            <p className="text-sm text-slate-300">
              A alfândega de{' '}
              <strong style={{ color: fac?.color ?? '#fbbf24' }}>{inspection.factionName}</strong>{' '}
              (Segurança Nv {inspection.planetTech}) detectou carga restrita ou tecnologia lendária a bordo:
            </p>
          </div>
        </div>

        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1.5 max-h-40 overflow-y-auto">
          {inspection.flaggedItems.map((item, idx) => (
            <div
              key={`${item.itemId}_${idx}`}
              className="flex items-center justify-between gap-2 text-sm border-b last:border-b-0 border-slate-800/70 pb-1 last:pb-0"
            >
              <span className="font-semibold text-amber-200 truncate">
                {item.qty && item.qty > 1 ? `${item.qty}× ` : ''}
                {item.name}
              </span>
              <span className="text-xs uppercase px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 shrink-0">
                {item.rarity}
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!canBribe}
            onClick={onBribe}
            className="rounded-xl border border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-45 p-3 text-left cursor-pointer space-y-1"
          >
            <div className="font-semibold text-[18px] text-amber-200 flex items-center gap-1.5">
              <Coins className="w-4 h-4 shrink-0" />
              Pagar Propina ({inspection.bribeCost.toLocaleString('pt-BR')} cr)
            </div>
            <div className="text-sm text-slate-300">
              {canBribe ? 'Libera a atracagem sem perder itens.' : 'Créditos insuficientes.'}
            </div>
          </button>

          <button
            type="button"
            onClick={onPersuade}
            className="rounded-xl border border-cyan-500/45 bg-cyan-500/15 hover:bg-cyan-500/25 p-3 text-left cursor-pointer space-y-1"
          >
            <div className="font-semibold text-[18px] text-cyan-200 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 shrink-0" />
              Persuadir Inspetores ({persuadeChancePct}%)
            </div>
            <div className="text-sm text-slate-300">
              Usa Comércio e Reputação; falha causa confisco ou combate.
            </div>
          </button>

          <button
            type="button"
            onClick={onFlee}
            className="rounded-xl border border-rose-500/45 bg-rose-500/15 hover:bg-rose-500/25 p-3 text-left cursor-pointer space-y-1"
          >
            <div className="font-semibold text-[18px] text-rose-200 flex items-center gap-1.5">
              <Rocket className="w-4 h-4 shrink-0" />
              Fuga de Emergência ({fleeChancePct}%)
            </div>
            <div className="text-sm text-slate-300">
              Escapa da órbita; se falhar, patrulha abre fogo!
            </div>
          </button>

          <button
            type="button"
            onClick={onConfiscate}
            className="rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 p-3 text-left cursor-pointer space-y-1"
          >
            <div className="font-semibold text-[18px] text-slate-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-slate-400 shrink-0" />
              Entregar Itens Apreendidos
            </div>
            <div className="text-sm text-slate-400">
              Entrega a carga listada sem multa adicional nem combate.
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

interface HegemonyDecreeModalProps {
  campaign: PlayerCampaignState;
  annexTargets: Array<{ id: string; name: string; systemsCount: number; isVassal: boolean }>;
  canFederate: boolean;
  onExecuteAnnex: (targetFactionId: string) => void;
  onExecuteFederation: () => void;
  onClose: () => void;
}

export const HegemonyDecreeModal: React.FC<HegemonyDecreeModalProps> = ({
  campaign,
  annexTargets,
  canFederate,
  onExecuteAnnex,
  onExecuteFederation,
  onClose,
}) => {
  const [selectedAnnexId, setSelectedAnnexId] = useState<string>(annexTargets[0]?.id ?? '');
  const homeFac = FACTIONS_BY_ID[campaign.chosenFactionId];

  return (
    <div className="fixed inset-0 z-[75] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#090e1a] border border-amber-400/55 rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <FactionFlag factionId={campaign.chosenFactionId} color={homeFac?.color} axis={homeFac?.axis} size={40} />
            <div className="space-y-1">
              <div className="text-xs uppercase tracking-wider text-amber-300 font-bold flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-amber-400" />
                Patente 6+ / 7 · Hegemonia Galáctica
              </div>
              <h2 className="font-display text-2xl font-bold text-white">Decreto Supremo da Galáxia</h2>
              <p className="text-sm text-slate-300">
                Como liderança máxima de{' '}
                <strong style={{ color: homeFac?.color ?? '#38bdf8' }}>{homeFac?.name ?? campaign.chosenFactionId}</strong>,
                promulgue o destino político da galáxia:
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {/* Caminho da Anexacao */}
          <div className="rounded-xl border border-rose-500/45 bg-rose-950/20 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display font-bold text-2xl text-rose-200 flex items-center gap-1.5">
                <Swords className="w-5 h-5 text-rose-400" />
                Caminho da Anexação / Domínio Total
              </div>
              <span className="text-xs text-rose-300 font-semibold">Conquista Imperial</span>
            </div>
            <p className="text-sm text-slate-300">
              Elimina uma superpotência rival subjugada ou enfraquecida do mapa, absorvendo todos os seus sistemas e Planetas Prime diretamente para o seu Império.
            </p>
            {annexTargets.length === 0 ? (
              <div className="text-sm text-slate-400 italic">
                Nenhuma facção rival elegível para anexação no momento (torne-a vassala ou reduza-a a ≤ 2 sistemas).
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedAnnexId || annexTargets[0]?.id}
                  onChange={(e) => setSelectedAnnexId(e.target.value)}
                  className="flex-1 min-w-[180px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-white"
                >
                  {annexTargets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.systemsCount} sistema{t.systemsCount === 1 ? '' : 's'}
                      {t.isVassal ? ' · Vassala' : ''})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onExecuteAnnex(selectedAnnexId || annexTargets[0].id)}
                  className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-[18px] cursor-pointer"
                >
                  Anexar Facção ao Império
                </button>
              </div>
            )}
          </div>

          {/* Caminho da Paz / Federacao */}
          <div className="rounded-xl border border-emerald-500/45 bg-emerald-950/20 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display font-bold text-2xl text-emerald-200 flex items-center gap-1.5">
                <Handshake className="w-5 h-5 text-emerald-400" />
                Caminho da Paz / Coexistência (Federação Galáctica)
              </div>
              <span className="text-xs text-emerald-300 font-semibold">Unificação Permanente</span>
            </div>
            <p className="text-sm text-slate-300">
              Encerra todas as guerras galácticas e unifica os povos em uma Federação Galáctica. Desbloqueia bônus passivos permanentes: 0% inflação de conflito, isenção total de impostos orbitais, -15% nas compras e +15% nas vendas em toda a galáxia.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!canFederate}
                onClick={onExecuteFederation}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-[18px] flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Proclamar Federação Galáctica
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm text-slate-400 pt-1">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            Você pode continuar explorando livremente após o Decreto Supremo.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[18px] cursor-pointer"
          >
            Decidir Depois
          </button>
        </div>
      </div>
    </div>
  );
};

interface OrbitalDockingModalProps {
  docking: PendingDockingChoice;
  credits: number;
  onPayTax: () => void;
  onUseClandestine: () => void;
}

export const OrbitalDockingModal: React.FC<OrbitalDockingModalProps> = ({
  docking,
  credits,
  onPayTax,
  onUseClandestine,
}) => {
  const canPay = docking.taxAmount <= 0 || credits >= docking.taxAmount;

  return (
    <div className="fixed inset-0 z-[75] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#090e1a] border border-cyan-500/50 rounded-2xl p-5 space-y-4 shadow-2xl">
        <div className="flex items-start gap-3">
          <FactionFlag factionId={docking.factionId} color={docking.factionColor} size={40} />
          <div className="space-y-1">
            <div className="text-xs uppercase tracking-wider text-cyan-300 font-bold flex items-center gap-1.5">
              <Rocket className="w-4 h-4 text-cyan-400" />
              Controle Portuário Orbital · Jurisdição Estrangeira
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              Atracagem em {docking.planetName} ({docking.systemName})
            </h2>
            <p className="text-sm text-slate-300">
              Sua nave pertence à frota{' '}
              <strong className="text-cyan-200">{docking.shipFactionName}</strong>, mas este porto orbital está sob
              controle de{' '}
              <strong style={{ color: docking.factionColor }}>{docking.factionName}</strong>{' '}
              (Nível {docking.planetLevel} · Segurança Tec. {docking.planetTech}). Escolha como atracar:
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!canPay}
            onClick={onPayTax}
            className="rounded-xl border border-cyan-500/50 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-45 p-3.5 text-left cursor-pointer space-y-1.5 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[18px] text-cyan-200 flex items-center gap-1.5">
                <Coins className="w-4 h-4 shrink-0" />
                Pagar Imposto de Atracagem
              </span>
            </div>
            <div className="font-mono-tabular text-sm font-bold text-white">
              {docking.taxAmount > 0 ? `${docking.taxAmount.toLocaleString('pt-BR')} cr` : '0 cr (Isento)'}
            </div>
            <div className="text-sm text-slate-300">
              {docking.exemptReason
                ? `${docking.exemptReason}. Acesso oficial liberado.`
                : canPay
                  ? 'Atracagem oficial nos portos da facção; sujeita à inspeção alfandegária.'
                  : 'Créditos insuficientes para quitar a taxa portuária.'}
            </div>
          </button>

          <button
            type="button"
            onClick={onUseClandestine}
            className="rounded-xl border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 p-3.5 text-left cursor-pointer space-y-1.5 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[18px] text-amber-200 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                Utilizar Portos Clandestinos
              </span>
            </div>
            <div className="font-mono-tabular text-sm font-bold text-emerald-300">
              0 cr · {docking.clandestineSuccessPct}% furtividade
            </div>
            <div className="text-sm text-slate-300">
              Evita imposto e alfândega. Se detectado, perde -8 de reputação
              {docking.isHostileFaction ? ' e atrai patrulha armada!' : '.'}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
