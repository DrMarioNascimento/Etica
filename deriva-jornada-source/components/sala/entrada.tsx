'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { BASE } from '@/lib/asset'
import { normalizar } from '@/lib/sala/transporte'
import { BotaoProfessor, Cartao, Icone, Pagina, Topo } from './comum'

export function Entrada() {
  const [codigo, setCodigo] = useState('')
  const [nome, setNome] = useState('')
  useEffect(() => {
    try {
      setNome(localStorage.getItem('deriva-nome') || '')
    } catch {}
  }, [])
  const ir = () => {
    const c = normalizar(codigo)
    if (c.length < 5) return
    window.location.href = `${BASE}/?sala=${c}`
  }
  return (
    <Pagina>
      <Topo rotulo="Modo tripulação" titulo="DERIVA" />
      <p className="text-foreground/90 text-sm leading-relaxed">
        Nesta atividade você vive o papel de uma pessoa da tripulação do DERIVA, junto com a sua turma. Cada barco tem de três a cinco pessoas.
      </p>
      <Cartao>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Participar</p>
            <h2 className="font-heading text-xl font-bold">Entrar com o código</h2>
          </div>
          <Icone nome="sala-participar" tam={56} />
        </div>
        <p className="text-muted-foreground text-sm">Digite o código que aparece no telão. Não precisa de cadastro.</p>
        <input
          value={codigo}
          onChange={(e) => setCodigo(normalizar(e.target.value))}
          maxLength={5}
          placeholder="CÓDIGO"
          autoComplete="off"
          autoCapitalize="characters"
          aria-label="Código da sala"
          className="bg-background/60 h-14 w-full rounded-xl border px-4 text-center font-mono text-2xl tracking-[0.4em] uppercase"
        />
        <Button size="lg" className="h-12 w-full text-base" disabled={normalizar(codigo).length < 5} onClick={ir}>
          Continuar
        </Button>
      </Cartao>
      <Cartao escuro>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Conduzir</p>
            <h2 className="font-heading text-xl font-bold">Professor</h2>
          </div>
          <Icone nome="sala-conduzir" tam={56} />
        </div>
        <p className="text-muted-foreground text-sm">Crie a sala e conduza pelo celular. No PC ou na TV da sala, abra o telão com o código.</p>
        <BotaoProfessor href={`${BASE}/?professor=1`} />
        <a
          href={`${BASE}/?telao=1`}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 text-sm font-medium shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_var(--edge)] active:translate-y-[3px]"
        >
          <Icone nome="sala-telao" tam={28} />
          Abrir telão
        </a>
        <a href={`${BASE}/?simulador=1`} className="text-muted-foreground flex items-center justify-center gap-2 text-center text-xs underline underline-offset-4">
          <Icone nome="sala-simulador" tam={22} />
          Simulador de aula (testar no PC sem a turma)
        </a>
      </Cartao>
      <a href={`${BASE}/`} className="text-muted-foreground text-center text-sm underline underline-offset-4">
        Voltar ao modo solo
      </a>
      <span className="hidden">{nome}</span>
    </Pagina>
  )
}
