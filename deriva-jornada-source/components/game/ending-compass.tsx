'use client'

import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { CHARS, LENSES, PRINCIPLES, type LensDef } from '@/lib/engine/data'
import { episodesFor, readStages, type Reading } from '@/lib/engine/compass'
import type { Axis, DecisionRecord, StageId } from '@/lib/engine/types'
import { ENDING_STAGES, tituloDaEtapa, endingStageTitle } from './ending-stages'
import { linhaVisivel, textoVisivel } from '@/lib/engine/visao'
import { OrdersPanel } from './orders-panel'
import { Radar, type RadarSeries } from './radar'
import { useGame, useMeuChar } from './store'
import { paraOGrupo } from '@/lib/engine/texto-grupo'

type View = StageId | 'comparar'

const viewsDe = (points?: number): { id: View; label: string }[] => [
  ...ENDING_STAGES.map((id) => ({ id, label: tituloDaEtapa(id, points) })),
  { id: 'comparar', label: 'Comparar etapas' },
]

interface Group {
  key: string
  label: string
  stages: StageId[]
}

const COMPARE_GROUPS: Group[] = [
  { key: 'g1', label: 'Primeira metade', stages: ['ilha1', 'travessia1'] },
  { key: 'g2', label: 'Segunda metade', stages: ['ilha2', 'travessia2'] },
]

function describe(r: Reading | undefined) {
  if (!r || r.observed === 0) return 'Nenhum episódio permitiu discutir esta lente'
  if (r.value === null) return `Evidência insuficiente (${r.observed} episódio${r.observed === 1 ? '' : 's'})`
  return `${r.withEvidence} de ${r.observed} episódios com fato registrado`
}

function VoteDetail({ decision }: { decision: DecisionRecord }) {
  const { state } = useGame()
  const meu = useMeuChar()
  const v = decision.vote
  if (!v) return null
  const ok = (t: string) => state.mode !== 'grupo' || linhaVisivel(t, state, meu)
  return (
    <div className="bg-secondary rounded-lg p-2.5 text-xs leading-snug">
      <p className="font-medium">Votação: {v.question}</p>
      <p className="text-muted-foreground">Regra informada antes do voto: {v.rule}</p>
      <ul className="mt-1 flex flex-col gap-0.5">
        {state.mode !== 'grupo' && v.ballots.map((b) => (
          <li key={b.who}>
            {CHARS[b.who].name}: {b.choice}{ok(b.reason) ? ` (${b.reason})` : ''}
          </li>
        ))}
      </ul>
      {ok(v.result) && <p className="mt-1">Resultado coletivo: {v.result}</p>}
      {state.mode !== 'grupo' && <p>Voto de quem comandava: {v.captainBallot}</p>}
      <p>Ordem executada: {v.executed}</p>
    </div>
  )
}

function LensList({
  items,
  groups,
  readings,
  open,
  setOpen,
  decisions,
  mood,
}: {
  items: LensDef[]
  groups: Group[]
  readings: Record<string, Reading[]>
  open: Axis | null
  setOpen: (a: Axis | null) => void
  decisions: DecisionRecord[]
  mood: Partial<Record<StageId, string>>
}) {
  const { state } = useGame()
  const meu = useMeuChar()
  const ok = (t: string) => state.mode !== 'grupo' || linhaVisivel(t, state, meu)
  return (
    <ul className="flex flex-col gap-2">
      {items.map((ax) => {
        const expanded = open === ax.id
        return (
          <li key={ax.id} className="bg-card rounded-2xl border">
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setOpen(expanded ? null : ax.id)}
              className="focus-visible:ring-ring flex min-h-16 w-full items-center gap-3 rounded-2xl p-4 text-left focus-visible:ring-2 focus-visible:outline-none"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-heading font-semibold">{ax.label}</span>
                <span className="text-muted-foreground text-xs leading-snug">{ax.desc}</span>
                {groups.map((g) => {
                  const r = readings[g.key].find((x) => x.axis === ax.id)
                  return (
                    <span key={g.key} className="text-xs">
                      {groups.length > 1 ? `${g.label}: ` : ''}
                      {describe(r)}
                    </span>
                  )
                })}
              </span>
              <ChevronDown
                className={`text-muted-foreground size-5 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {expanded && (
              <div className="flex flex-col gap-3 px-4 pb-4">
                <p className="text-sm leading-snug font-medium text-pretty">Para discutir: {ax.question}</p>
                {groups.flatMap((g) =>
                  g.stages.map((s) => {
                    const eps = episodesFor(decisions, s, ax.id)
                    if (!eps.length) return null
                    return (
                      <div key={`${g.key}-${s}`} className="flex flex-col gap-2">
                        <h4 className="font-heading text-sm font-semibold">{tituloDaEtapa(s, state.points)}</h4>
                        {eps.map((e) => (
                          <article
                            key={e.decision.id}
                            className="bg-secondary/60 flex flex-col gap-1.5 rounded-xl p-3 text-sm"
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <h5 className="font-medium">{e.decision.title}</h5>
                              <span className="text-muted-foreground text-xs">{e.decision.when}</span>
                            </div>
                            <p className="text-muted-foreground leading-snug">
                              {e.decision.timedOut ? 'O tempo acabou e o jogo aplicou: ' : 'Decisão registrada: '}
                              {paraOGrupo(e.decision.optionLabel, state.mode === 'grupo')}
                            </p>
                            {e.decision.effectText && textoVisivel(e.decision.effectText, state, meu).trim() && (
                              <p className="text-muted-foreground leading-snug">
                                Efeito observado: {textoVisivel(e.decision.effectText, state, meu)}
                              </p>
                            )}
                            {e.hasEvidence ? (
                              e.facts.filter(ok).map((f) => (
                                <p key={f} className="leading-snug">
                                  Fato ligado a esta lente: {f}
                                </p>
                              ))
                            ) : (
                              <p className="text-muted-foreground leading-snug">
                                Nenhum fato registrado nesta decisão para esta lente.
                              </p>
                            )}
                            <VoteDetail decision={e.decision} />
                            <p className="text-muted-foreground text-xs leading-snug">
                              Informação na hora: {e.decision.info.filter(ok).join(' · ')}
                              {e.decision.consulted ? ' · pediu informação antes de decidir' : ''}
                            </p>
                          </article>
                        ))}
                        {mood[s] && (
                          <article className="bg-secondary/60 rounded-xl p-3 text-sm">
                            <h5 className="font-medium">Relato voluntário</h5>
                            <p className="text-muted-foreground">
                              {state.mode === 'grupo' ? 'O barco relatou' : 'Você relatou'}, o que ficou desta etapa: {mood[s]!.toLowerCase()}.
                            </p>
                          </article>
                        )}
                      </div>
                    )
                  }),
                )}
                <p className="text-muted-foreground text-xs leading-snug">
                  {state.mode === 'grupo' ? 'A decisão do barco pode diferir da sua. Reflita em particular na aba Reflexão.' : 'Compare sua decisão com esta leitura. Você pode discordar dela.'}
                </p>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function EndingCompass() {
  const { state } = useGame()
  const [view, setView] = useState<View>('comparar')
  const [open, setOpen] = useState<Axis | null>(null)
  const stagePickerName = useId()

  const groups: Group[] =
    view === 'comparar' ? COMPARE_GROUPS : [{ key: view, label: tituloDaEtapa(view, state.points), stages: [view] }]
  const lensReadings = Object.fromEntries(groups.map((g) => [g.key, readStages(state.decisions, g.stages)])) as Record<
    string,
    Reading[]
  >
  const principleReadings = Object.fromEntries(
    groups.map((g) => [
      g.key,
      readStages(
        state.decisions,
        g.stages,
        PRINCIPLES.map((p) => p.id),
      ),
    ]),
  ) as Record<string, Reading[]>
  const series: RadarSeries[] = groups.map((g, i) => ({
    key: g.key,
    readings: lensReadings[g.key],
    tone: i === 0 ? 'primary' : 'accent',
  }))

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-2">
        <h2 className="font-heading text-xl font-semibold">Bússola ética</h2>
        <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
          Cada lente mostra em quantos episódios havia um fato {state.mode === 'grupo' ? 'da decisão do barco' : 'da sua decisão'} ligado a ela. Os pontos não são notas de
          valor moral nem medidas de personalidade. Abra uma lente para ver os episódios, os fatos e uma pergunta para
          reflexão pessoal.
        </p>
      </header>

      <fieldset className="min-w-0">
        <legend className="sr-only">Etapas da expedição</legend>
        <div className="bg-secondary grid grid-cols-2 gap-1 rounded-xl p-1">
          {viewsDe(state.points).map((v) => (
            <label key={v.id} className={v.id === 'comparar' ? 'col-span-2' : undefined}>
              <input
                type="radio"
                name={stagePickerName}
                value={v.id}
                checked={view === v.id}
                onChange={() => setView(v.id)}
                className="peer sr-only"
              />
              <span className="text-muted-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-ring flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-2 py-1 text-center text-sm leading-snug font-medium transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-inset">
                {v.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="flex flex-col gap-2" aria-labelledby="compass-lenses-title">
        <h3 id="compass-lenses-title" className="font-heading text-lg font-semibold">Lentes éticas</h3>
        <div className="bg-card rounded-2xl border p-4">
          <Radar
            labels
            series={series}
            label={`Radar: ${groups.map((g) => g.label).join(' e ')}. Lentes: ${LENSES.map((lens) => lens.label).join(', ')}.`}
          />
          {view === 'comparar' && (
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {groups.map((g, i) => (
                <li key={g.key} className="flex items-start gap-2">
                  <span
                    className={`${i === 0 ? 'bg-primary' : 'bg-accent'} mt-1.5 size-2.5 shrink-0 rounded-full`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium">{g.label}</p>
                    <p className="text-muted-foreground">{g.stages.map((s) => tituloDaEtapa(s, state.points)).join(' · ')}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="text-muted-foreground mt-2 text-center text-xs">
            Ponto vazado: evidência insuficiente para ler a lente.
          </p>
        </div>

        <LensList
          items={LENSES}
          groups={groups}
          readings={lensReadings}
          open={open}
          setOpen={setOpen}
          decisions={state.decisions}
          mood={state.mode === 'grupo' ? {} : state.mood}
        />
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="compass-principles-title">
        <h3 id="compass-principles-title" className="font-heading text-lg font-semibold">Princípios da bioética</h3>
        <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
          Painel complementar. Os quatro princípios servem de estrutura de análise e se somam às lentes acima.
        </p>
        <LensList
          items={PRINCIPLES}
          groups={groups}
          readings={principleReadings}
          open={open}
          setOpen={setOpen}
          decisions={state.decisions}
          mood={{}}
        />
      </section>

      <OrdersPanel />

      <p className="text-muted-foreground text-xs leading-relaxed text-pretty">
        Esta leitura descreve decisões e informações desta partida e admite outras interpretações. Pedir informação,
        escolher uma ação ou o tempo de resposta não provam, sozinhos, uma motivação ou um estado emocional.
      </p>
    </div>
  )
}
