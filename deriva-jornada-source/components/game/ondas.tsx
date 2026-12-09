/**
 * Linhas de onda do DERIVA, no padrão das referências (traço contínuo, ponta arredondada):
 * marola (senoide suave), concha (arcos em U, mar picado) e crista (onda que se enrola).
 * Servem de base para qualquer desenho de mar: luneta, fundo do barco etc.
 */

/** Senoide suave: n meias-ondas a partir de (x, y), comprimento de onda wl e amplitude amp. */
export function marola(x: number, y: number, wl: number, amp: number, n: number) {
  const h = wl / 2
  let d = `M ${x} ${y} q ${h / 2} ${-amp * 2} ${h} 0`
  for (let i = 1; i < n; i++) d += ` t ${h} 0`
  return d
}

/** Arcos em U (mar picado): n arcos de largura w e profundidade amp. */
export function concha(x: number, y: number, w: number, amp: number, n: number) {
  let d = `M ${x} ${y}`
  for (let i = 0; i < n; i++) d += ` q ${w / 2} ${amp * 2} ${w} 0`
  return d
}

/** Crista que se enrola, com tamanho s (1 = 40 de largura), ancorada no pé esquerdo (x, y). */
export function crista(x: number, y: number, s = 1) {
  const p = (a: number, b: number) => `${(x + a * s).toFixed(1)} ${(y + b * s).toFixed(1)}`
  return `M ${p(0, 0)} C ${p(10, 0)} ${p(13, -16)} ${p(27, -18)} C ${p(37, -19)} ${p(43, -9)} ${p(37, -4)} C ${p(35, -11)} ${p(28, -11)} ${p(26, -6)}`
}

/** Linha de apoio sob a crista (a base da onda), no mesmo traço. */
export function cristaBase(x: number, y: number, s = 1) {
  const p = (a: number, b: number) => `${(x + a * s).toFixed(1)} ${(y + b * s).toFixed(1)}`
  return `M ${p(-2, 5)} C ${p(10, 7)} ${p(22, 3)} ${p(36, 6)}`
}
