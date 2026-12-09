/** Singular e plural de contagens em textos: 1 ração, 2 rações. */
export const pl = (n: number, singular: string, plural: string) => `${n} ${n === 1 ? singular : plural}`
