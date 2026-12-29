'use client'

import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'

const PASSOS = [
  'Na ilha: dê tarefas às cinco pessoas, cuide de água e ração e conserte o barco. Toque em "Passar" para o tempo andar.',
  'Antes de zarpar: cada pessoa pede o que quer levar. O barco aguenta 30 de carga e a carga final é sua.',
  'No mar: decida em cada cena. Você pode consultar a tripulação antes.',
]

const DETALHES = [
  'Cada pessoa tem energia e hidratação, e cada ordem gasta tempo, energia e estoque (água, rações, madeira).',
  'Na ilha, o relógio da maré corre. Construa abrigo e fogueira e use os botões +20 para dar água ou ração.',
  'Há mais tarefas do que pessoas: a cada hora, algumas ficam sem ninguém. Abrigo dá repouso melhor, e a fogueira reduz a fome pela metade.',
  'A segunda ilha é sorteada, e algumas não deixam ninguém repousar sem abrigo.',
  'Tudo fica no diário. Depois do desfecho, o diário e a Bússola mostram o seu jeito de decidir.',
]

const PASSOS_SALA = [
  'Você é uma pessoa da tripulação. Quem não comanda cuida de uma função, e o seu celular destaca o painel dela. Conversem para saber o resto.',
  'O capitão dá as ordens e elas valem na hora. Discorda? Registre uma objeção com um toque. Ela fica no diário.',
  'Antes de zarpar, peça a sua água, comida e madeira. O barco aguenta 30 de carga, e quem comanda fecha a carga final.',
]

const DETALHES_SALA = [
  'As funções são remo, navegação, casco e provisões. Quem comanda e quem ocupa a função mexem nos mesmos controles: vale a última escolha.',
  'Nas votações, cada pessoa tem um voto. A regra de empate aparece antes. Qualquer pessoa, menos quem comanda, pode abrir uma votação para trocar o capitão.',
  'As consultas e as falas das cenas são vozes do jogo, não o que a pessoa pensa. Se o barco tem menos de 5 pessoas, as vozes sem pessoa votam pela simulação.',
  'Não há placar e não há vencedor. No fim, o diário e a Bússola mostram como você e o grupo decidiram.',
]

export function ManualSheet({
  open,
  onClose,
  confirmLabel = 'Entendi',
  sala = false,
}: {
  open: boolean
  onClose: () => void
  confirmLabel?: string
  sala?: boolean
}) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" showCloseButton={false} className="max-h-[92dvh] rounded-t-3xl">
        <div className="flex max-h-[92dvh] flex-col gap-4 overflow-y-auto p-5 pb-8">
          <SheetHeader className="p-0">
            <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Manual</p>
            <SheetTitle className="font-heading text-2xl font-semibold text-balance">Como funciona o DERIVA</SheetTitle>
            <SheetDescription className="text-foreground/90 pt-1 text-base leading-relaxed text-pretty">
              {sala ? 'Nesta atividade você vive o papel de uma pessoa da tripulação de um barco à deriva.' : 'Nesta atividade você comanda a tripulação de um barco à deriva.'}
            </SheetDescription>
          </SheetHeader>
          <ol className="flex flex-col gap-2 text-sm leading-relaxed">
            {(sala ? PASSOS_SALA : PASSOS).map((t, i) => (
              <li key={t} className="flex gap-3 rounded-xl border border-[#1b263b33] bg-[linear-gradient(180deg,#f4efe0,#e8e0cb)] p-3 text-pretty shadow-[inset_0_1px_0_#ffffffcc,0_3px_0_#a99c7a,0_6px_10px_#0003]">
                <span className="bg-primary text-primary-foreground flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold">{i + 1}</span>
                <span>{t}</span>
              </li>
            ))}
          </ol>
          <details className="text-sm leading-relaxed">
            <summary className="text-accent flex min-h-11 cursor-pointer items-center font-medium">Mais detalhes</summary>
            <ul className="mt-2 flex flex-col gap-2">
              {(sala ? DETALHES_SALA : DETALHES).map((t) => (
                <li key={t} className="rounded-xl border border-[#1b263b33] bg-[linear-gradient(180deg,#f4efe0,#e8e0cb)] p-3 text-pretty shadow-[inset_0_1px_0_#ffffffcc,0_3px_0_#a99c7a,0_6px_10px_#0003]">
                  {t}
                </li>
              ))}
            </ul>
          </details>
          <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
            {sala
              ? 'Cada barco da sala enfrenta o mesmo mar e as mesmas ilhas. O que muda é como a tripulação conversa e decide.'
              : 'Duas tripulações, com a mesma ilha e o mesmo mar, já chegaram ao fim da travessia em estados muito diferentes. O que decide isso começa em terra.'}
          </p>
          <Button className="h-12 text-base" onClick={onClose}>
            {confirmLabel}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
