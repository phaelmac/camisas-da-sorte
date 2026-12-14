/** Número no padrão brasileiro: 91,5 · -3,5 · 1.234,56 */
export function formatarNumero(valor: number, casas = 2): string {
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: casas,
  });
}

/** Aproveitamento sempre com duas casas: 3,23 */
export function formatarAproveitamento(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Data ISO (2026-01-20) para dd/mm/aaaa */
export function formatarData(iso?: string): string {
  if (!iso) return '—';
  const [ano, mes, dia] = iso.split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : iso;
}