/** a load in lb, to one decimal, or a dash */
export const fmtL = (l: number | null | undefined) => (l == null ? '—' : Math.round(l * 10) / 10 + '');
