import React, { useEffect, useState } from 'react';
import { Play, Rocket, Volume2, VolumeX } from 'lucide-react';
import type { PlayerCampaignState } from '../types/game';
import { soundEngine } from '../engine/audio';
import { enterGameFullscreen } from '../utils/fullscreen';

const TITLE_ART_SRC = '/assets/aistudio/Spaceship_exploring_space_star_7c2b1afe_2K_06a4e214.jpg';

interface TitleScreenProps {
  existingSave: PlayerCampaignState | null;
  muted: boolean;
  onToggleMute: () => void;
  onStartNewGame: () => void;
  onContinueSave: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  existingSave,
  muted,
  onToggleMute,
  onStartNewGame,
  onContinueSave,
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const [audioSuspended, setAudioSuspended] = useState(() => soundEngine.isAudioSuspended());

  useEffect(() => {
    soundEngine.setMusicMode('title');
    const syncState = () => {
      setAudioSuspended(soundEngine.isAudioSuspended());
    };
    syncState();
    const timer = window.setInterval(syncState, 250);
    window.addEventListener('pointerdown', syncState, { passive: true });
    window.addEventListener('keydown', syncState, { passive: true });
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pointerdown', syncState);
      window.removeEventListener('keydown', syncState);
    };
  }, []);

  const handleAudioButtonClick = () => {
    if (!muted && soundEngine.isAudioSuspended()) {
      soundEngine.unlockAudio();
      setAudioSuspended(false);
      return;
    }
    onToggleMute();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811] text-slate-100 overflow-hidden select-none"
      onPointerDown={() => {
        soundEngine.unlockAudio();
        setAudioSuspended(soundEngine.isAudioSuspended());
        enterGameFullscreen(true);
      }}
    >
      {/* Fullscreen Key Art Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#040710] via-[#0b1930] to-[#050811]">
        {!imageFailed && (
          <img
            src={TITLE_ART_SRC}
            alt="Horizonte Estelar"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        )}
        {/* Measured scrim in the bottom-right corner to ensure crisp contrast for action controls */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-tl from-[#040710]/90 via-[#040710]/30 to-transparent"
        />
      </div>

      {/* Fallback header title only if key art image fails to load */}
      {imageFailed && (
        <div className="absolute top-8 left-8 sm:top-12 sm:left-12 z-10">
          <h1 className="font-display text-2xl font-bold text-white tracking-wide">
            Horizonte Estelar
          </h1>
        </div>
      )}

      {/* Top-right Audio Control */}
      <div className="absolute top-5 right-5 sm:top-8 sm:right-8 z-10">
        <button
          type="button"
          onClick={handleAudioButtonClick}
          aria-label={muted ? 'Ativar música e som' : audioSuspended ? 'Iniciar música' : 'Silenciar música e som'}
          className="px-4 py-2.5 rounded-xl bg-slate-950/75 hover:bg-slate-900/90 border border-slate-700/80 text-slate-100 font-semibold text-[18px] flex items-center gap-2 backdrop-blur-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {muted ? (
            <>
              <VolumeX className="w-5 h-5 text-rose-400 shrink-0" />
              <span>Som Desligado</span>
            </>
          ) : audioSuspended ? (
            <>
              <Volume2 className="w-5 h-5 text-amber-300 shrink-0" />
              <span>Ativar Música</span>
            </>
          ) : (
            <>
              <Volume2 className="w-5 h-5 text-cyan-300 shrink-0" />
              <span>Música Ativa</span>
            </>
          )}
        </button>
      </div>

      {/* Bottom-left Game Version */}
      <div className="absolute bottom-6 left-6 sm:bottom-10 sm:left-10 z-10">
        <span className="inline-block px-3 py-1.5 rounded-lg bg-slate-950/75 border border-slate-700/80 text-sm font-mono font-semibold text-cyan-200 backdrop-blur-xs">
          v2.0.4
        </span>
      </div>

      {/* Bottom-Right Action Menu */}
      <div className="absolute bottom-6 right-6 sm:bottom-10 sm:right-10 z-10 w-[calc(100%-3rem)] max-w-[340px] flex flex-col items-stretch gap-3">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onStartNewGame();
          }}
          className="w-full py-3.5 px-6 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-[18px] flex items-center justify-center gap-2.5 shadow-lg shadow-cyan-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Rocket className="w-5 h-5 shrink-0" />
          <span>Iniciar Novo Jogo</span>
        </button>

        <button
          type="button"
          disabled={!existingSave}
          onClick={() => {
            if (!existingSave) return;
            soundEngine.playClick();
            onContinueSave();
          }}
          className={`w-full py-3.5 px-6 rounded-xl font-display font-bold text-[18px] flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap shrink-0 ${
            existingSave
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-950/50 cursor-pointer'
              : 'bg-slate-950/80 border border-slate-700/70 text-slate-500 cursor-not-allowed'
          }`}
        >
          <Play className="w-5 h-5 shrink-0" />
          <span>Continuar Jogo</span>
        </button>

        {existingSave ? (
          <p className="text-sm text-slate-200/90 text-right truncate drop-shadow">
            Salvo: {existingSave.playerName} · {existingSave.credits.toLocaleString('pt-BR')} cr
          </p>
        ) : (
          <p className="text-sm text-slate-400 text-right drop-shadow">
            Nenhum jogo salvo encontrado
          </p>
        )}
      </div>
    </div>
  );
};
