import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Rocket, Shield, Cpu, Eye } from 'lucide-react';
import {
  FACTIONS,
  FACTION_AXIS_META,
  LIFE_FORMS,
  LIFE_FORM_HAZARD_RESIST,
  SPECIES,
} from '../data/lifeforms';
import { CreatureCard } from './CreatureCard';
import { FactionFlag } from './SpriteArt';
import type { CharacterGender, LifeFormId } from '../types/game';
import { TECH_CATEGORY_META } from '../utils/formatting';
import { TechCategoryBadge } from './TechCategoryBadge';

interface StartScreenProps {
  onStartNewGame: (
    speciesId: string,
    factionId: string,
    playerName: string,
    playerGender: CharacterGender
  ) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  onStartNewGame,
}) => {
  const [playerName, setPlayerName] = useState('');
  const [selectedGender, setSelectedGender] = useState<CharacterGender>('M');
  const [selectedLifeForm, setSelectedLifeForm] = useState<LifeFormId>('humanoide');
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('solarianos');
  const [selectedFactionId, setSelectedFactionId] = useState<string>('fac_solarianos_1');
  const [showNameWarning, setShowNameWarning] = useState(false);
  const [isNameBlinking, setIsNameBlinking] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isNameBlinking) return;
    const timer = window.setTimeout(() => setIsNameBlinking(false), 700);
    return () => window.clearTimeout(timer);
  }, [isNameBlinking]);

  const activeLifeForm = useMemo(
    () => LIFE_FORMS.find((l) => l.id === selectedLifeForm) ?? LIFE_FORMS[0],
    [selectedLifeForm]
  );

  const speciesInLifeForm = useMemo(
    () => SPECIES.filter((s) => s.lifeFormId === selectedLifeForm),
    [selectedLifeForm]
  );

  const selectedSpecies = useMemo(
    () => SPECIES.find((s) => s.id === selectedSpeciesId) ?? speciesInLifeForm[0],
    [selectedSpeciesId, speciesInLifeForm]
  );

  const factionsForSpecies = useMemo(
    () => FACTIONS.filter((f) => f.speciesId === selectedSpecies.id),
    [selectedSpecies]
  );

  const selectedFaction = useMemo(
    () => FACTIONS.find((f) => f.id === selectedFactionId) ?? factionsForSpecies[0],
    [selectedFactionId, factionsForSpecies]
  );

  const handleLifeFormChange = (lfId: LifeFormId) => {
    setSelectedLifeForm(lfId);
    const firstSp = SPECIES.find((s) => s.lifeFormId === lfId);
    if (firstSp) {
      setSelectedSpeciesId(firstSp.id);
      const firstFac = FACTIONS.find((f) => f.speciesId === firstSp.id);
      if (firstFac) setSelectedFactionId(firstFac.id);
    }
  };

  const handleSpeciesChange = (spId: string) => {
    setSelectedSpeciesId(spId);
    const firstFac = FACTIONS.find((f) => f.speciesId === spId);
    if (firstFac) setSelectedFactionId(firstFac.id);
  };

  const handleStartClick = () => {
    const trimmed = playerName.trim();
    if (!trimmed) {
      setShowNameWarning(true);
      setIsNameBlinking(false);
      window.requestAnimationFrame(() => {
        setIsNameBlinking(true);
      });
      return;
    }
    setShowNameWarning(false);
    onStartNewGame(selectedSpecies.id, selectedFaction.id, trimmed, selectedGender);
  };

  const techMeta = TECH_CATEGORY_META[selectedSpecies.techCategory];
  const lifeFormResist = LIFE_FORM_HAZARD_RESIST[selectedSpecies.lifeFormId];
  const axisMeta = FACTION_AXIS_META[selectedFaction.axis];

  return (
    <div className="fixed inset-0 z-50 bg-[#050811] text-slate-100 overflow-y-auto lg:overflow-hidden">
      <div className="w-full h-full p-4 sm:p-5 lg:h-[100dvh] flex flex-col">
        {/* Main Full-Screen Split (~72% / ~28%): Left Configurator + Right Assembled Sheet */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,72fr)_minmax(392px,28fr)] gap-3 items-stretch">
          {/* Left Workspace */}
          <div className="min-h-0 lg:overflow-y-auto bg-[#090e1a] border border-slate-800 rounded-xl p-4 flex flex-col justify-start gap-5">
            {/* 1. Forma de Vida */}
            <section className="shrink-0 space-y-2">
              <h2 className="text-2xl font-bold text-white">1. Forma de Vida</h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {LIFE_FORMS.map((lf) => {
                  const isActive = selectedLifeForm === lf.id;
                  return (
                    <button
                      key={lf.id}
                      type="button"
                      onClick={() => handleLifeFormChange(lf.id)}
                      className={`px-3 py-2.5 rounded-lg text-left text-[18px] border transition-colors cursor-pointer flex items-center gap-2 min-w-0 ${
                        isActive
                          ? 'bg-slate-800 border-cyan-400 text-white font-semibold'
                          : 'bg-slate-950/75 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-1.5 h-4 rounded-xs shrink-0"
                        style={{ backgroundColor: lf.color }}
                      />
                      <span className="truncate">{lf.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:min-h-[76px] items-start rounded-lg border border-slate-800/80 bg-slate-950/65 p-3 text-[16px] text-slate-200 leading-snug">
                <p className="text-[16px] text-slate-200">
                  <span className="text-cyan-300 font-semibold">Físico:</span>{' '}
                  {activeLifeForm.biology}
                </p>
                <p className="text-[16px] text-slate-200">
                  <span className="text-emerald-300 font-semibold">Ambientes:</span>{' '}
                  {activeLifeForm.nicheSummary}
                </p>
              </div>
            </section>

            {/* 2. Raça & Espécie — 3 Raças Lado a Lado */}
            <section className="shrink-0 space-y-2">
              <h2 className="text-2xl font-bold text-white">
                2. Raça & Espécie
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {speciesInLifeForm.map((sp) => {
                  const active = sp.id === selectedSpecies.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => handleSpeciesChange(sp.id)}
                      className={`w-full md:min-h-[248px] xl:min-h-[216px] p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-start gap-2 min-w-0 ${
                        active
                          ? 'bg-slate-800/90 border-cyan-400 text-white'
                          : 'bg-slate-950/75 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 shrink-0">
                        <CreatureCard
                          cardId={`species_${sp.id}`}
                          kind="species"
                          name={sp.name}
                          lifeFormId={sp.lifeFormId}
                          gender={selectedGender}
                          description={sp.description}
                          sizeClass="w-[72px] h-[72px] shrink-0"
                          allowAiGeneration={false}
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-[18px] font-bold text-white truncate">{sp.name}</div>
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-sm text-slate-300 capitalize">{sp.temperament}</span>
                            <TechCategoryBadge category={sp.techCategory} compact textSizeClass="text-sm" />
                          </div>
                        </div>
                      </div>

                      <p className="text-[16px] text-slate-200 leading-snug">
                        {sp.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3. Facção de Origem */}
            <section className="shrink-0 space-y-2">
              <h2 className="text-2xl font-bold text-white">3. Facção de Origem</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {factionsForSpecies.map((fac) => {
                  const active = fac.id === selectedFaction.id;
                  const facAxisMeta = FACTION_AXIS_META[fac.axis];
                  return (
                    <button
                      key={fac.id}
                      type="button"
                      onClick={() => setSelectedFactionId(fac.id)}
                      className={`w-full md:min-h-[248px] xl:min-h-[208px] p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-start gap-2 min-w-0 ${
                        active
                          ? 'bg-slate-800/90 border-cyan-400 text-white'
                          : 'bg-slate-950/75 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
                        <span className="text-[18px] font-bold truncate min-w-0">
                          {fac.name}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <TechCategoryBadge category={fac.techStyle} compact textSizeClass="text-sm" />
                          <span className="text-sm text-cyan-300 font-medium">{facAxisMeta.label}</span>
                        </div>
                      </div>

                      <div className="space-y-2 text-[16px] leading-snug">
                        <p className="text-[16px] text-slate-200">
                          <span className="text-cyan-300 font-semibold">Visão:</span> {fac.vision}
                        </p>
                        <p className="text-[16px] text-slate-300">
                          <span className="text-amber-300 font-semibold">Objetivo:</span> {fac.goal}
                        </p>
                      </div>

                      <div className="mt-auto pt-2 w-full flex justify-center shrink-0">
                        <FactionFlag factionId={fac.id} size={72} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Panel: Ficha Montada */}
          <aside className="min-h-0 lg:overflow-y-auto bg-[#090e1a] border border-slate-800 rounded-xl p-4 flex flex-col gap-4">
            {/* Conjunto Superior: Bloco de Identificação + Cartões de Características */}
            <div className="shrink-0 flex flex-col gap-3">
              {/* Bloco Único de Identificação: Retrato (+15–20%) alinhado com Nome, Sexo, Raça e Facção */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 flex items-start gap-3">
                <CreatureCard
                  cardId={`species_${selectedSpecies.id}`}
                  kind="species"
                  name={selectedSpecies.name}
                  lifeFormId={selectedSpecies.lifeFormId}
                  gender={selectedGender}
                  description={selectedSpecies.description}
                  sizeClass="w-[152px] h-[152px] sm:w-[196px] sm:h-[196px] shrink-0"
                  allowAiGeneration={true}
                />

                <div className="min-w-0 flex-1 flex flex-col gap-2">
                  {/* Card de Nome Vazio */}
                  <div
                    className={`rounded-lg border px-2 py-2 bg-slate-950 transition-colors ${
                      isNameBlinking
                        ? 'name-card-blink-once border-orange-400'
                        : 'border-slate-700 focus-within:border-cyan-400'
                    }`}
                  >
                    <input
                      ref={nameInputRef}
                      id="explorer-name-input"
                      aria-label="Nome do personagem"
                      type="text"
                      maxLength={32}
                      value={playerName}
                      placeholder="Digite seu nome"
                      onFocus={() => {
                        if (showNameWarning) setShowNameWarning(false);
                      }}
                      onChange={(e) => {
                        setPlayerName(e.target.value);
                        if (showNameWarning && e.target.value.trim()) {
                          setShowNameWarning(false);
                        }
                      }}
                      className="w-full h-[18px] bg-transparent text-sm leading-[18px] font-medium text-white placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>

                  {/* Botões Macho e Fêmea dentro da ficha */}
                  <div
                    role="group"
                    aria-label="Sexo do personagem"
                    className="grid grid-cols-2 gap-1 rounded-lg border border-slate-700 bg-slate-950 p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={selectedGender === 'M'}
                      onClick={() => setSelectedGender('M')}
                      className={`px-1 py-1 rounded-md text-[18px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        selectedGender === 'M'
                          ? 'bg-cyan-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Macho
                    </button>
                    <button
                      type="button"
                      aria-pressed={selectedGender === 'F'}
                      onClick={() => setSelectedGender('F')}
                      className={`px-1 py-1 rounded-md text-[18px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        selectedGender === 'F'
                          ? 'bg-cyan-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Fêmea
                    </button>
                  </div>

                  <h3 className="font-display text-xl font-bold text-white leading-tight">
                    {selectedSpecies.name}
                  </h3>
                  <div className="flex items-center gap-2 min-w-0">
                    <FactionFlag factionId={selectedFaction.id} size={26} />
                    <span className="text-sm font-semibold leading-tight" style={{ color: selectedFaction.color }}>
                      {selectedFaction.name}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cartões de Características e Atributos */}
              <div className="flex flex-col gap-3 text-sm">
                {/* 10% Resistência contra risco de exploração da Forma de Vida */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-1 shadow-sm">
                  <div className="flex items-center gap-2 text-sm text-emerald-400 font-semibold">
                    <Shield className="w-4 h-4 shrink-0" />
                    <span>Resistência de Exploração ({activeLifeForm.name})</span>
                  </div>
                  <p className="text-sm text-slate-200 leading-snug">
                    {lifeFormResist.hazardLabel}: {lifeFormResist.summary}
                  </p>
                </div>

                {/* Tipo de Tecnologia usado de acordo com a Raça */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-1 shadow-sm">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="flex items-center gap-2 text-sm text-cyan-400 font-semibold">
                      <Cpu className="w-4 h-4 shrink-0" />
                      <span>Tipo de Tecnologia da Raça</span>
                    </span>
                    <TechCategoryBadge category={selectedSpecies.techCategory} textSizeClass="text-sm" />
                  </div>
                  <p className="text-sm text-slate-200 leading-snug">
                    {techMeta.synergyHint}.
                  </p>
                </div>

                {/* Postura da Facção + 1 linha explicando significado e bônus */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-1 shadow-sm">
                  <div className="flex items-center gap-2 text-sm text-amber-300 font-semibold">
                    <FactionFlag factionId={selectedFaction.id} size={22} />
                    <span>Postura: {axisMeta.label}</span>
                  </div>
                  <p className="text-sm text-slate-200 leading-snug">
                    {axisMeta.oneLineDesc}
                  </p>
                </div>

                {/* Por último: Visão Cósmica e Objetivo da Facção */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-2 shadow-sm">
                  <div className="flex items-center gap-2 text-sm text-sky-400 font-semibold">
                    <Eye className="w-4 h-4 shrink-0" />
                    <span>Visão Cósmica e Objetivo</span>
                  </div>
                  <p className="text-sm text-slate-200 leading-snug">
                    <span className="text-cyan-300 font-semibold">Visão Cósmica:</span> {selectedFaction.vision}
                  </p>
                  <p className="text-sm text-slate-300 leading-snug">
                    <span className="text-amber-300 font-semibold">Objetivo:</span> {selectedFaction.goal}
                  </p>
                </div>
              </div>
            </div>

            {/* Botão Iniciar ancorado na parte inferior do painel */}
            <div className="mt-auto shrink-0">
              <button
                type="button"
                onClick={handleStartClick}
                className="w-full py-3.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-[18px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Rocket className="w-5 h-5 shrink-0" />
                <span>Iniciar</span>
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Aviso central em botão laranja caso nome esteja vazio */}
      {showNameWarning && (
        <div className="fixed inset-0 z-[70] pointer-events-none flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => {
              setShowNameWarning(false);
              nameInputRef.current?.focus();
            }}
            className="pointer-events-auto px-7 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 font-display font-bold text-[18px] border-2 border-orange-200 shadow-2xl shadow-orange-950/60 cursor-pointer transition-colors"
          >
            Digite seu nome
          </button>
        </div>
      )}
    </div>
  );
};
