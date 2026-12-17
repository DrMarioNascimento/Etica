'use client'

import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'

const ITEMS = [
  'Você comanda cinco pessoas. Cada uma tem energia e hidratação, e cada ordem gasta tempo, energia e estoque (água, rações, madeira).',
  'Na ilha, o relógio da maré corre. Dê tarefas, construa abrigo e fogueira, use os botões +20 para dar água ou ração e toque em "Passar" para o tempo andar.',
  'Há mais tarefas do que pessoas: a cada hora, algumas ficam sem ninguém. Abrigo dá repouso melhor, e a fogueira reduz a fome pela metade.',
  'Antes de zarpar, cada pessoa pede o que quer levar. O limite do barco é 30 e a carga final é sua.',
  'No mar, você decide em cada cena, e pode consultar a tripulação antes. A segunda ilha é sorteada, e algumas não deixam ninguém repousar sem abrigo.',
  'Depois do desfecho, reveja os fatos no Diário. A reflexão é pessoal e opcional. A Bússola traz interpretações das decisões.',
]

const ITEMS_SALA = [
  'A tripulação do DERIVA está à deriva e você é uma pessoa dela. Em geral, quem não comanda cuida de uma função: remo, navegação, casco ou provisões.',
  'Seu celular destaca o painel da sua função. Conversem para saber o resto.',
  'O capitão dá as ordens e elas valem na hora. Quem comanda e quem ocupa a função mexem nos mesmos controles: vale a última escolha. Quem recebe uma ordem e discorda registra uma objeção com um toque, e ela fica no diário.',
  'Nas votações, cada pessoa tem um voto. A regra de empate aparece antes. A tripulação vê o resultado coletivo. O professor pode consultar os votos individuais. Qualquer pessoa, menos quem comanda, pode abrir uma votação para trocar o capitão. As consultas e as falas das cenas são vozes do jogo, não o que a pessoa pensa. Se o barco tem menos de 5 pessoas, as vozes sem pessoa votam pela simulação.',
  'Antes de zarpar, cada pessoa com função pede a própria água, comida e madeira. O barco aguenta 30 de carga, e quem comanda fecha a carga final.',
  'No fim, o Diário e a Bússola tratam das decisões do barco. A reflexão pessoal é opcional. Só o comando pode enviar uma síntese combinada com o grupo.',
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
          <ul className="flex flex-col gap-2 text-sm leading-relaxed">
            {(sala ? ITEMS_SALA : ITEMS).map((t) => (
              <li key={t} className="rounded-xl border border-[#1b263b33] bg-[linear-gradient(180deg,#f4efe0,#e8e0cb)] p-3 text-pretty shadow-[inset_0_1px_0_#ffffffcc,0_3px_0_#a99c7a,0_6px_10px_#0003]">
                {t}
              </li>
            ))}
          </ul>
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
