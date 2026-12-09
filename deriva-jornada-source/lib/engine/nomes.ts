import type { GameState } from './types'

const antigos: Record<string, string> = { Aru: 'Haru', Naira: 'Ayo', Kael: 'Sasha', Mirah: 'Noor' }
export const nomeAtualNoTexto = (t: string) => typeof t === 'string'
  ? t.replace(/\b(Aru|Naira|Kael|Mirah)\b/g, n => antigos[n])
  : t

/** Restaura rótulos de textos gerados, sem renomear IDs, pessoas da turma ou respostas livres. */
export function atualizarNomesRegistrados(s: GameState): GameState {
  const f = nomeAtualNoTexto
  const v = s.opportunity?.vote, r = s.crossing?.report
  const op = s.opportunity?.consultText && s.mode !== 'grupo' ? { ...s.opportunity, consultText: f(s.opportunity.consultText) } : s.opportunity
  return {
    ...s,
    diary: (s.diary ?? []).map(d => ({ ...d, text: f(d.text) })),
    orders: s.orders?.map(o => ({ ...o, text: f(o.text) })),
    decisions: (s.decisions ?? []).map(d => ({
      ...d, title: f(d.title), info: (d.info ?? []).map(f), optionLabel: f(d.optionLabel), effectText: f(d.effectText),
      ...(d.consultText ? { consultText: f(d.consultText) } : {}),
      marks: (d.marks ?? []).map(m => ({ ...m, criterion: f(m.criterion) })),
      vote: d.vote ? { ...d.vote, question: f(d.vote.question), rule: f(d.vote.rule),
        ballots: (d.vote.ballots ?? []).map(b => ({ ...b, choice: f(b.choice), reason: f(b.reason) })),
        result: f(d.vote.result), captainBallot: f(d.vote.captainBallot), executed: f(d.vote.executed) } : d.vote,
    })),
    outcome: s.outcome ? { ...s.outcome, title: f(s.outcome.title), text: f(s.outcome.text) } : s.outcome,
    clues: (s.clues ?? []).map(f),
    opportunity: v && op ? { ...op, vote: {
      ...v, question: f(v.question), choices: (v.choices ?? []).map(c => ({ ...c, label: f(c.label) })),
      lines: (v.lines ?? []).map(l => ({ ...l, reason: f(l.reason) })),
    }} : op,
    crossing: r && s.crossing ? { ...s.crossing, report: { ...r, lines: (r.lines ?? []).map(f) } } : s.crossing,
  }
}
