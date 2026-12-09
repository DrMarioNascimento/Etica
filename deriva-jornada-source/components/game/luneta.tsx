'use client'

import { useId } from 'react'
import type { RouteId } from '@/lib/engine/types'
import { concha, crista, marola } from './ondas'

/**
 * Luneta: visão circular, estilo lupa, do que a Navegação enxerga à frente nesta hora.
 * Só desenha fatos do mundo (ondas, recifes, fissura); nunca aponta o que fazer.
 */
export function Luneta({
  route,
  hourNo,
  fissureSeen,
}: {
  route: RouteId | null | undefined
  hourNo: number
  fissureSeen: boolean
}) {
  const id = useId().replace(/:/g, '')
  const reefs = route === 'recifes' && hourNo >= 2 && hourNo <= 3
  const swell = (route === 'externa' && hourNo >= 3 && hourNo <= 4) || (route === 'aberta' && hourNo >= 4)
  return (
    <figure className="mx-auto w-full max-w-[220px]">
      <svg
        viewBox="0 0 200 200"
        role="img"
        aria-label={
          reefs
            ? 'Pela luneta: ondas quebrando sobre pedras à frente.'
            : swell
              ? 'Pela luneta: ondas grandes à frente.'
              : fissureSeen
                ? 'Pela luneta: uma fissura no casco.'
                : 'Pela luneta: mar aberto, sem nada à frente.'
        }
        className="drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]"
      >
        <defs>
          <clipPath id={`${id}c`}>
            <circle cx={100} cy={100} r={80} />
          </clipPath>
          <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="oklch(0.78 0.07 235)" />
            <stop offset="1" stopColor="oklch(0.9 0.05 215)" />
          </linearGradient>
          <linearGradient id={`${id}sea`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="oklch(0.55 0.1 230)" />
            <stop offset="1" stopColor="oklch(0.32 0.08 245)" />
          </linearGradient>
          <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="oklch(0.9 0.06 85)" />
            <stop offset="0.5" stopColor="oklch(0.6 0.07 70)" />
            <stop offset="1" stopColor="oklch(0.38 0.05 60)" />
          </linearGradient>
          <radialGradient id={`${id}glass`} cx="0.3" cy="0.25" r="0.9">
            <stop offset="0" stopColor="white" stopOpacity="0.45" />
            <stop offset="0.35" stopColor="white" stopOpacity="0" />
            <stop offset="1" stopColor="black" stopOpacity="0.35" />
          </radialGradient>
        </defs>

        {/* aro de metal com volume */}
        <circle cx={100} cy={100} r={92} fill={`url(#${id}rim)`} />
        <circle cx={100} cy={100} r={84} fill="oklch(0.22 0.03 60)" />

        <g clipPath={`url(#${id}c)`}>
          <rect x={20} y={20} width={160} height={90} fill={`url(#${id}sky)`} />
          <rect x={20} y={100} width={160} height={90} fill={`url(#${id}sea)`} />
          <line x1={20} y1={100} x2={180} y2={100} stroke="white" strokeOpacity={0.5} strokeWidth={1} />

          {/* linhas de mar: do horizonte para perto, as ondas crescem (perspectiva) */}
          {[
            { y: 110, wl: 16, amp: 1.4, w: 1.1, x: 24, o: 0.3 },
            { y: 122, wl: 22, amp: 2.2, w: 1.4, x: 36, o: 0.38 },
            { y: 137, wl: 30, amp: 3.2, w: 1.8, x: 22, o: 0.45 },
            { y: 156, wl: 40, amp: 4.4, w: 2.2, x: 30, o: 0.52 },
          ].map((r, i) => {
            const k = swell || reefs ? 1.6 : 1
            return (
              <path
                key={r.y}
                d={
                  swell
                    ? concha(r.x - 6, r.y, r.wl * 0.8, r.amp * 1.3, Math.ceil(170 / (r.wl * 0.8)))
                    : marola(r.x, r.y, r.wl, r.amp * k, Math.ceil(170 / (r.wl / 2)))
                }
                fill="none"
                stroke="white"
                strokeOpacity={r.o}
                strokeWidth={r.w}
                strokeLinecap="round"
                transform={i % 2 ? 'translate(-' + r.wl / 2 + ' 0)' : undefined}
              />
            )
          })}

          {swell && (
            <g fill="none" stroke="white" strokeOpacity={0.95} strokeLinecap="round" strokeLinejoin="round">
              <path d={crista(34, 132, 0.9)} strokeWidth={2.4} />
              <path d={crista(96, 122, 1.05)} strokeWidth={2.6} />
              <path d={crista(112, 152, 1.25)} strokeWidth={3} />
            </g>
          )}

          {reefs && (
            <g strokeLinecap="round" strokeLinejoin="round">
              <path d="M 52 114 q 6 -18 16 -18 q 10 0 14 18 z" fill="oklch(0.27 0.02 250)" />
              <path d="M 84 116 q 5 -12 12 -12 q 8 0 11 12 z" fill="oklch(0.32 0.02 250)" />
              <path d="M 116 114 q 7 -20 18 -20 q 11 0 15 20 z" fill="oklch(0.27 0.02 250)" />
              <g fill="none" stroke="white" strokeOpacity={0.95} strokeWidth={2.2}>
                <path d={concha(48, 117, 12, 2.4, 3)} />
                <path d={concha(80, 119, 10, 2, 3)} />
                <path d={concha(112, 117, 12, 2.4, 3)} />
              </g>
            </g>
          )}

          {fissureSeen && (
            <g>
              <rect x={52} y={146} width={96} height={30} rx={4} fill="oklch(0.45 0.07 60)" />
              <path d="M 70 148 l 8 8 l -6 6 l 10 12" fill="none" stroke="oklch(0.15 0.02 60)" strokeWidth={2} strokeLinecap="round" />
            </g>
          )}

          {/* marcas de retícula, como na lente */}
          <line x1={100} y1={22} x2={100} y2={34} stroke="white" strokeOpacity={0.5} />
          <line x1={100} y1={166} x2={100} y2={178} stroke="white" strokeOpacity={0.5} />
          <line x1={22} y1={100} x2={34} y2={100} stroke="white" strokeOpacity={0.5} />
          <line x1={166} y1={100} x2={178} y2={100} stroke="white" strokeOpacity={0.5} />
        </g>

        {/* vidro */}
        <circle cx={100} cy={100} r={80} fill={`url(#${id}glass)`} />
        <circle cx={100} cy={100} r={80} fill="none" stroke="oklch(0.15 0.02 60)" strokeWidth={2} />
      </svg>
    </figure>
  )
}
