/** No modo tripulação, quem comanda escolhe: os rótulos que dizem "você" passam a falar de quem comanda. */
export function paraOGrupo(rotulo: string, grupo: boolean) {
  if (!grupo) return rotulo
  return rotulo
    .replace('escolhidas por você', 'escolhidas por quem comanda')
    .replace('escolhida por você', 'escolhida por quem comanda')
    .replace('que você escolhe', 'que quem comanda escolhe')
    .replace('por você', 'por quem comanda')
    .replace('que você escolher', 'que quem comanda escolher')
    .replace(/Você/g, 'Quem comanda')
}
