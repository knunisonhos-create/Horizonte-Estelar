import React from 'react';
import { AlertCircle, Award, CheckCircle2, ChevronRight, Flag } from 'lucide-react';
import type { ActiveMainMissionSession, MainMissionChoice } from '../types/game';
import { FactionFlag } from './SpriteArt';

interface MainMissionModalProps {
  session: ActiveMainMissionSession;
  currentRenown: number;
  onSelectChoice: (choice: MainMissionChoice) => void;
  onClose: () => void;
}

export const MainMissionModal: React.FC<MainMissionModalProps> = ({
  session,
  currentRenown,
  onSelectChoice,
  onClose,
}) => {
  const { step } = session;
  const gridColsClass =
    step.choices.length >= 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto pointer-events-auto">
      <div
        className="w-full max-w-3xl rounded-2xl border bg-[#080d1a] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
        style={{ borderColor: `${session.accentColor}77` }}
      >
        {/* Top Metadata Header — Event-style panel labeled "Missão Principal" (sem imagem) */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-800/90 bg-[#0b1222] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
              <span className="inline-flex items-center gap-1 text-cyan-300">
                <Flag className="w-3.5 h-3.5" />
                Missão Principal
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-amber-300">{session.campaignTitle}</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300">{step.actTitle}</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-white mt-0.5 truncate">
              {step.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-lg border border-cyan-500/40 bg-cyan-950/40 text-cyan-200 text-xs font-semibold font-mono-tabular">
              Capítulo {step.step}/20
            </span>
            <span className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 text-xs font-semibold font-mono-tabular">
              Rep. {currentRenown} (req. {step.requiredRenown})
            </span>
          </div>
        </div>

        {/* Scrollable Body (Sem ilustração) */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
            <span className="inline-flex items-center gap-2 flex-wrap">
              <FactionFlag factionId={session.factionId} color={session.accentColor} size={24} />
              <span>
                Facção vinculada: <strong className="text-slate-200">{session.factionName}</strong>
              </span>
            </span>
            {step.isFinale && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-amber-400/50 bg-amber-500/15 text-amber-200 text-xs font-semibold">
                <Award className="w-3.5 h-3.5" />
                Desfecho da Campanha
              </span>
            )}
          </div>

          {session.phase === 'scene' ? (
            <>
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-2">
                <p className="text-sm text-slate-100 leading-relaxed">
                  {step.narrativeText}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Escolha sua decisão
                </div>
                <div className={`grid ${gridColsClass} gap-3`}>
                  {step.choices.map((choice) => (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => onSelectChoice(choice)}
                      className="group text-left p-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-cyan-400 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                          Opção {choice.id}
                        </div>
                        <div className="text-sm font-semibold text-white group-hover:text-cyan-200 leading-snug">
                          {choice.label}
                        </div>
                      </div>
                      <div className="pt-2 border-t border-slate-800/80 flex items-end justify-between gap-2">
                        <span className="text-[18px] text-cyan-300 font-semibold leading-snug">
                          Decidir agora
                        </span>
                        <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : session.phase === 'review' ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-900/80 border border-slate-700/80 p-4 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Parte 1 · Texto Inicial do Capítulo
                </div>
                <p className="text-sm text-slate-100 leading-relaxed">
                  {step.narrativeText}
                </p>
              </div>

              <div className="rounded-xl bg-emerald-950/25 border border-emerald-500/45 p-4 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Parte 2 · Conclusão da Escolha
                </div>
                {session.lastChoiceLabel && (
                  <div className="text-sm font-semibold text-cyan-200">
                    Escolha feita: {session.lastChoiceLabel}
                  </div>
                )}
                <p className="text-sm text-slate-100 leading-relaxed">
                  {session.lastConclusionText}
                </p>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold text-[18px] inline-flex items-center gap-2 cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-900/85 border border-cyan-500/40 p-4 space-y-2">
                {session.lastChoiceLabel && (
                  <div className="text-sm font-semibold text-cyan-300">
                    Decisão tomada: {session.lastChoiceLabel}
                  </div>
                )}
                <p className="text-sm text-slate-100 leading-relaxed">
                  {session.lastConclusionText}
                </p>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  Recompensas e Consequências Aplicadas
                </div>
                <ul className="space-y-1.5 text-sm text-slate-200">
                  {session.appliedConsequences.map((line, idx) => {
                    const isPenalty = line.startsWith('-') || line.startsWith('–');
                    return (
                      <li key={idx} className="flex items-start gap-2">
                        {isPenalty ? (
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        )}
                        <span className={isPenalty ? 'text-rose-200' : 'text-slate-100'}>{line}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[18px] inline-flex items-center gap-2 cursor-pointer"
                >
                  {step.isFinale ? 'Encerrar Campanha' : 'Concluir Missão Principal'}
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
