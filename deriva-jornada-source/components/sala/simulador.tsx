'use client'

import { useState } from 'react'
import { BASE } from '@/lib/asset'
import { normalizar } from '@/lib/sala/transporte'
import { Telao } from './telao'

const NOMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Hugo', 'Isa', 'João', 'Kátia', 'Lucas', 'Marta', 'Nando', 'Olga', 'Paulo', 'Quésia', 'Rafa', 'Sara', 'Tiago', 'Ursula', 'Vítor', 'Wanda', 'Xande', 'Yara', 'Zeca', 'Alice', 'Beto', 'Cíntia', 'Davi']

/**
 * Simulador de aula (testar no PC sem a turma): o telão em cima e a turma embaixo.
 * O professor conduz pelo celular: abre a sala lá, digita o código aqui e a turma simulada entra.
 */
export function Simulador() {
  const [digitado, setDigitado] = useState('')
  const [codigo, setCodigo] = useState('')
  const [n, setN] = useState(12)
  const [nTxt, setNTxt] = useState('12')
  if (!codigo) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 px-4">
        <h1 className="font-heading text-3xl font-bold">Simulador de aula</h1>
        <p className="text-muted-foreground text-sm">Abra a sala no celular (como professor), digite o código aqui e escolha quantas pessoas simuladas entram.</p>
        <input value={digitado} onChange={(e) => setDigitado(normalizar(e.target.value))} maxLength={5} placeholder="CÓDIGO DA SALA" aria-label="Código da sala" className="bg-background/60 h-14 rounded-xl border px-4 text-center font-mono text-2xl tracking-[0.3em]" />
        <label className="flex items-center justify-between text-sm">
          Pessoas simuladas
          <input type="number" min={3} max={30} value={nTxt} onChange={(e) => setNTxt(e.target.value.replace(/\D/g, '').slice(0, 2))} onBlur={() => { const v = Math.max(3, Math.min(30, Number(nTxt) || 3)); setN(v); setNTxt(String(v)) }} className="bg-background/60 h-11 w-20 rounded-lg border px-2 text-center" />
        </label>
        <button disabled={digitado.length < 5} onClick={() => setCodigo(digitado)} className="bg-primary text-primary-foreground h-12 rounded-xl font-semibold disabled:opacity-50">
          Ligar
        </button>
      </main>
    )
  }
  return (
    <div className="flex h-dvh w-screen flex-col">
      <div className="relative h-[45%] min-h-0 border-b">
        <Telao codigoInicial={codigo} embutido />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-3 gap-1 overflow-auto p-1 sm:grid-cols-5 lg:grid-cols-6">
        {Array.from({ length: n }, (_, i) => (
          <iframe
            key={i}
            title={`Participante ${NOMES[i % NOMES.length]}`}
            src={`${BASE}/?sala=${codigo}&auto=${encodeURIComponent(NOMES[i % NOMES.length] + (i >= NOMES.length ? i : '') + ' (sim)')}`}
            className="h-[320px] w-full rounded-lg border bg-black/30"
          />
        ))}
      </div>
    </div>
  )
}
