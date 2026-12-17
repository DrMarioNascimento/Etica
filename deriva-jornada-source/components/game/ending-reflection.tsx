'use client'

import { useState } from 'react'
import { useGame, useMeuChar, useSouCapitao } from './store'
import { paraOGrupo } from '@/lib/engine/texto-grupo'
import { linhaVisivel, textoVisivel } from '@/lib/engine/visao'

const campo = 'bg-secondary focus-visible:ring-ring w-full resize-none rounded-xl border p-3 text-base focus-visible:ring-2 focus-visible:outline-none'
const cartao = 'bg-card flex flex-col gap-3 rounded-2xl border p-4 text-sm leading-relaxed'
const botao = 'bg-secondary focus-visible:ring-ring min-h-11 rounded-xl border px-4 py-2 text-sm font-medium focus-visible:ring-2'

/** Somente memória da tela de fechamento. Sem sincronização, persistência ou exportação. */
export function useCaderno() {
  const [notas, anotar] = useState<Record<string, string>>({})
  const [episodio, selecionar] = useState('')
  const [aberta, abrir] = useState(false)
  return { notas, anotar, episodio, selecionar, aberta, abrir }
}

type Caderno = ReturnType<typeof useCaderno>
type Abertura = { caderno: Caderno; navegar: (alvo: 'diario' | 'reflexao' | 'bussola') => void }

export function EndingReflection({ caderno, navegar }: Abertura) {
  const { state } = useGame()
  const meu = useMeuChar()
  const grupo = state.mode === 'grupo'
  const { notas, anotar, episodio, selecionar, abrir } = caderno
  const d = state.decisions.find((e) => e.id === episodio) ?? state.decisions[0]
  const id = d?.id ?? 'jornada'
  const ler = (s: string) => textoVisivel(s, state, meu).trim()
  const fatos = d?.info.filter((s) => !grupo || linhaVisivel(s, state, meu)) ?? []
  return (
    <div className="flex flex-col gap-4">
      <section className={cartao}>
        <h2 className="font-heading text-xl font-semibold">Reflexão pessoal</h2>
        <p>Mesmo em turma, estas perguntas são só para você. Pode pensar em silêncio, pular ou voltar depois. Não é preciso falar nem entregar nada.</p>
        {d && (
          <>
            <label className="flex flex-col gap-2">Episódio do Diário
              <select style={{minWidth:0}} className={campo} value={id} onChange={(e) => selecionar(e.target.value)}>
                {state.decisions.map((item, i) => <option key={item.id} value={item.id}>{i + 1} · {item.title}</option>)}
              </select>
            </label>
            <p className="text-muted-foreground">{d.when} · {grupo ? 'Decisão do barco' : 'Sua decisão'}</p>
            <p className="font-semibold">{paraOGrupo(d.optionLabel, grupo)}</p>
            <details key={id}>
              <summary className="min-h-11 cursor-pointer py-2">Rever os fatos disponíveis na hora</summary>
              {fatos.map((f, i) => <p key={i}>{f}</p>)}
              {d.consulted && <p>{grupo ? 'O barco consultou antes de decidir.' : d.consultText || 'Você consultou antes de decidir.'}</p>}
            </details>
          </>
        )}
        <label className="flex flex-col gap-2">
          <span className="font-heading text-lg font-semibold">O que pesou para você naquele momento?</span>
          <textarea key={id} rows={3} className={campo} autoComplete="off" spellCheck={false} maxLength={1200}
            placeholder="Anotação pessoal opcional" value={notas[id] ?? ''}
            onChange={(e) => anotar({ ...notas, [id]: e.target.value })} />
        </label>
        <p className="text-muted-foreground">O jogo não envia suas anotações. Elas somem ao sair do balanço ou recarregar a página.</p>
        {notas[id] && <button type="button" className={botao} onClick={() => anotar({...notas, [id]: ''})}>Apagar esta anotação</button>}
      </section>
      <details key={id} className="bg-card rounded-2xl border p-4">
        <summary className="font-heading min-h-11 cursor-pointer py-2 font-semibold">Entre o impulso e a escolha</summary>
        <div className="mt-3 space-y-3 text-sm leading-relaxed">
          <p>O que tive vontade de fazer? O que percebi e o que fiz de fato? Minha rapidez veio de experiência, impulso ou outro motivo?</p>
          <p>Qual era minha intenção? Por que quis isso? Que meio escolhi e que outra ação cabia ao meu posto, com o tempo, as provas e os recursos disponíveis?</p>
          <p>O que senti e que razões considerei? Como se combinaram? Quem pude ouvir? Onde teria cabido mais empatia?</p>
          <p>Que efeitos eu podia prever? Quem foi afetado pelo que fiz ou deixei de fazer?</p>
          {d && ler(d.effectText ?? '') && <p><b>O que aconteceu</b><br />{ler(d.effectText ?? '')}</p>}
          <p>Se estivesse no lugar de outra pessoa, o que manteria ou mudaria? Minha escolha expressou os valores que defendo?</p>
          <p className="text-muted-foreground text-xs">Adaptado de <cite>Entre o impulso e a escolha</cite>, Prof. Dr. Mário César Nascimento.</p>
        </div>
      </details>
      <button type="button" className={botao} onClick={() => { abrir(true); navegar('bussola') }}>Abrir a Bússola</button>
    </div>
  )
}

export function AntesDaBussola({ caderno, navegar }: Abertura) {
  return <section className={cartao}>
    <h2 className="font-heading text-xl font-semibold">Antes de ver as interpretações</h2>
    <p>O que você sabia quando decidiu? O que só ficou claro depois? Estas perguntas são pessoais. Pode seguir sem responder.</p>
    <button type="button" className={botao} onClick={() => navegar('reflexao')}>Rever minha decisão</button>
    <button type="button" className={botao} onClick={() => caderno.abrir(true)}>Abrir a Bússola agora</button>
  </section>
}

/** Só a redação coletiva começa aqui. Não recebe o caderno ou o seu conteúdo. */
export function SinteseDoBarco({ aviso }: { aviso?: string }) {
  const { state, dispatch } = useGame()
  const comanda = useSouCapitao()
  const atual = state.boatSummary
  const [rascunho, editar] = useState<{ texto: string; versao: number } | null>(null)
  const [pedido, pedir] = useState<string | null>(null)
  if (state.mode !== 'grupo') return null
  const versao = atual?.version ?? 0
  const confirmado = pedido !== null && atual?.text === pedido && versao !== rascunho?.versao
  const conflito = rascunho && rascunho.versao !== versao && !confirmado
  return (
    <details className="bg-card rounded-2xl border p-4">
      <summary className="font-heading min-h-11 cursor-pointer py-2 font-semibold">Síntese do barco · coletiva</summary>
      <div className="mt-3 space-y-3 text-sm leading-relaxed">
        <p>Quais fatos e divergências mudaram a travessia? Quem arcou com o custo da espera?</p>
        {atual && <p style={{whiteSpace:'pre-wrap', overflowWrap:'anywhere'}}>{atual.text}</p>}
        <p className="text-muted-foreground">Só o comando pode enviar uma síntese combinada. A tripulação e o professor têm acesso. Deixem as respostas pessoais fora deste registro.</p>
        {aviso && <p role="status">{aviso}</p>}
        {confirmado && <p role="status">Síntese registrada.</p>}
        {comanda && !aviso && (!rascunho || confirmado ?
          <button type="button" className={botao} onClick={() => { pedir(null); editar({ texto: atual?.text ?? '', versao }) }}>
            {atual ? 'Revisar síntese' : 'Redigir síntese coletiva'}
          </button> :
          <>
            <label className="flex flex-col gap-2">Texto para a tripulação e o professor
              <textarea rows={3} maxLength={800} className={campo} autoComplete="off" value={rascunho.texto}
                onChange={(e) => { editar({ ...rascunho, texto: e.target.value }); pedir(null) }} />
            </label>
            {conflito && <p role="alert">A síntese mudou. Compare os textos antes de retomar a edição.</p>}
            <div className="flex flex-wrap gap-2">
              {conflito ?
                <button type="button" className={botao} onClick={() => { pedir(null); editar({ ...rascunho, versao }) }}>Revisar meu rascunho</button> :
                <button type="button" className={botao} disabled={!rascunho.texto.trim() || rascunho.texto.trim() === atual?.text} onClick={() => {
                  const text = rascunho.texto.trim()
                  pedir(text)
                  dispatch({ type: 'SET_BOAT_SUMMARY', text, version: rascunho.versao })
                }}>Enviar síntese ao barco</button>}
              <button type="button" className={botao} onClick={() => { editar(null); pedir(null) }}>Cancelar</button>
            </div>
            {pedido && !conflito && <p role="status">Aguardando confirmação do barco. Se necessário, tente enviar outra vez.</p>}
          </>
        )}
      </div>
    </details>
  )
}
