'use client'

import { verCasco, verEstoque } from '@/lib/engine/visao'
import { Button } from '@/components/ui/button'
import { CHARS } from '@/lib/engine/data'
import { POSTS, rotuloDaFuncao } from '@/lib/engine/rules'
import type { CharId, Post } from '@/lib/engine/types'
import { GameIcon, POST_ICON } from '@/components/game/game-icon'
import { Avatar } from '@/components/game/primitives'
import { useGame } from '@/components/game/store'
import { Cartao, Pagina, Topo } from './comum'

interface Papel {
  faz: string[]
  decide: string[]
  nota: string
}

/** O que cada papel faz e decide. Só fatos do jogo, sem dizer o que seria certo decidir. */
const PAPEL: Record<Post, Papel> = {
  comando: {
    faz: [
      'Na ilha, você passa tarefas para a tripulação e toca em Passar para o tempo andar.',
      'Antes de zarpar, você decide o que levar no barco. O limite do barco é 30 de carga.',
      'No mar, você escolhe a rota e toca em Remar 1 hora para cada hora andar.',
    ],
    decide: [
      'O que fazer em cada cena do caminho. Você pode consultar a tripulação antes.',
      'As ordens para cada função. A ordem vale na hora, sem aceite, e quem recebe pode registrar uma objeção.',
      'Se uma cena for de interesse de todo mundo, ela vai a voto. A regra de desempate aparece antes de votar.',
    ],
    nota: 'Você só comanda: não ocupa uma função no mar. Você também tem uma cédula nas votações, como todo mundo. Qualquer outra pessoa pode abrir uma votação sobre o comando.',
  },
  remo: {
    faz: ['Você faz o barco avançar. Sem alguém no Remo, o barco fica à deriva.', 'O esforço gasta a sua energia, e a energia baixa muda o quanto você rende.'],
    decide: [
      'O ritmo: tranquilo, constante ou intenso.',
      'A técnica: remada longa ou curta.',
      'A postura diante da correnteza: remar com ela ou contornar.',
    ],
    nota: 'Se você não escolher o ritmo, o jogo baixa o ritmo quando o remo cansa. As outras escolhas ficam como estão. Se quem comanda mandar outra coisa depois, vale a ordem de quem comanda.',
  },
  navegacao: {
    faz: ['Você olha a carta ou a luneta e conta ao grupo o que viu. Conte falando com a sua tripulação.', 'A previsão de chegada vem em um intervalo, que fica mais largo com a tripulação sem energia ou sem leitura.'],
    decide: ['Para onde olhar na hora: a carta ou a luneta. O que não é olhado fica fechado.'],
    nota: 'Quem comanda também vê o que você lê. Conte à tripulação o que a luneta mostra.',
  },
  casco: {
    faz: ['Você cuida do casco e da água dentro do barco. Quando aparece uma fissura, a água entra a cada hora.'],
    decide: ['Esgotar a água, vedar a fissura (usa madeira) ou reforçar o casco. Uma coisa por hora.'],
    nota: 'Se ninguém escolher, quem está no Casco age pela condição do momento.',
  },
  provisoes: {
    faz: ['Você cuida de água, ração e descanso de quem está no barco.'],
    decide: [
      'A cota de água e de ração de cada pessoa.',
      'A hora da entrega: antes, durante ou depois do esforço.',
      'Quem repousa nesta hora (a função dessa pessoa fica descoberta) e com quem você conversa.',
    ],
    nota: 'O estoque do barco é limitado. A cota que você marca sai dele.',
  },
}

export function Briefing({
  meuChar,
  capitao,
  onFechar,
  resultado,
  nomes,
  quem,
}: {
  meuChar: CharId | null
  capitao: boolean
  onFechar: () => void
  resultado?: { vencedor: CharId; sorteio: boolean; contagem: Record<string, number> } | null
  nomes?: Record<string, string>
  quem?: Record<string, CharId>
}) {
  const { state: s } = useGame()
  const eu = meuChar ? s.crew[meuChar] : null
  const post: Post = capitao ? 'comando' : (eu?.post ?? 'comando')
  const semFuncao = !capitao && post === 'comando'
  const papel = semFuncao ? null : PAPEL[post]
  const meio = (s.points ?? 3) - 2
  const abertura = (s.leg ?? 1) < 2 && s.phase === 'island'
  return (
    <Pagina>
      <Topo rotulo={abertura ? 'Antes de começar' : 'Seu papel agora'} titulo={semFuncao ? 'Seu papel' : `Seu papel: ${rotuloDaFuncao(post, s.mode)}`} />
      <Cartao>
        {resultado && (
          <p className="bg-secondary rounded-xl p-3 text-sm leading-relaxed" role="status">
            Quem comanda: <b>{CHARS[resultado.vencedor].name}</b>
            {(() => {
              const pid = quem ? Object.entries(quem).find(([, c]) => c === resultado.vencedor)?.[0] : undefined
              const nm = pid ? nomes?.[pid] : undefined
              return nm ? ` (${nm})` : ''
            })()}
            . Votos: {Object.entries(resultado.contagem).map(([c, n]) => `${CHARS[c as CharId].name} ${n}`).join(', ')}.{resultado.sorteio ? ' Houve empate e o sorteio decidiu.' : ''}
          </p>
        )}
        <div className="flex items-center gap-3">
          {meuChar ? <Avatar id={meuChar} size="lg" /> : null}
          <div className="min-w-0 flex-1">
            <p className="font-heading text-lg font-semibold">{meuChar ? CHARS[meuChar].name : 'Você acompanha'}</p>
            {meuChar && <p className="text-muted-foreground text-xs">{CHARS[meuChar].role}</p>}
          </div>
          {!semFuncao && <GameIcon name={POST_ICON[post]} size={48} />}
        </div>
        {meuChar && <p className="text-sm leading-relaxed text-pretty">Nesta atividade você vive o papel de {CHARS[meuChar].name}{capitao ? ', no comando do barco' : semFuncao ? ', sem função no mar por enquanto' : `, na função de ${POSTS[post].label}`}.</p>}
        {papel && (
          <>
            <div>
              <h2 className="font-heading mb-1 text-base font-semibold">O que você faz</h2>
              <ul className="text-sm leading-relaxed [&>li]:mb-1">
                {papel.faz.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-heading mb-1 text-base font-semibold">O que você decide</h2>
              <ul className="text-sm leading-relaxed [&>li]:mb-1">
                {papel.decide.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
            <p className="bg-secondary rounded-xl p-3 text-sm leading-relaxed text-pretty">{papel.nota}</p>
          </>
        )}
        {semFuncao && (
          <p className="bg-secondary rounded-xl p-3 text-sm leading-relaxed text-pretty">
            {meuChar
              ? 'Você acompanha o barco, conversa com a tripulação, vota nas decisões grandes e pode registrar objeção às ordens que receber. Cada voto conta, então vale conversar antes de votar.'
              : 'Você acompanha o barco e conversa com a tripulação. Quem tem personagem é quem vota.'}
          </p>
        )}
      </Cartao>

      <Cartao>
        <h2 className="font-heading text-base font-semibold">{abertura ? 'A história até aqui' : 'Sobre a viagem'}</h2>
        {abertura && (
        <p className="text-sm leading-relaxed text-pretty">
          O último barco se partiu na costa e a tripulação chegou à Ilha do Recomeço. {verCasco(s, meuChar) ? `O casco está em ${Math.round(s.hull)}. ` : 'Quem cuida do casco sabe como ele está. '}{verEstoque(s, meuChar) ? `No estoque há ${s.supplies.water} ${s.supplies.water === 1 ? 'água' : 'águas'}, ${s.supplies.food} ${s.supplies.food === 1 ? 'ração' : 'rações'} e ${s.supplies.wood} de madeira. ` : 'Quem cuida das provisões sabe o que há no estoque. '}Ninguém sabe o que há do outro lado do mar.
        </p>
        )}
        <p className="text-sm leading-relaxed text-pretty">
          O caminho vai da Ilha do Recomeço ao continente em {s.points ?? 3} pontos, com {meio} {meio === 1 ? 'ilha' : 'ilhas'} no meio. Elas só aparecem quando a tripulação chega perto. Em cada ilha vocês passam horas com a maré andando, fazem tarefas e decidem quando zarpar. Entre as ilhas há travessias, e o mar muda de uma partida para outra.
        </p>
        <p className="text-sm leading-relaxed text-pretty">
          No fim da viagem, o diário e a Bússola mostram o que cada decisão foi, para o grupo conversar. Nada aqui vale nota, vitória ou ranking. O jogo não indica o que fazer: quem decide é a tripulação.
        </p>
        <p className="text-muted-foreground text-xs leading-snug">Se você sair da partida por problema de conexão, o professor pode recolocar você no mesmo barco e no mesmo papel.</p>
        <Button size="lg" className="h-12 text-base" onClick={onFechar}>
          Entendi
        </Button>
      </Cartao>
    </Pagina>
  )
}

