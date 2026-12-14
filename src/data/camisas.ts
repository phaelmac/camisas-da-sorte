import type { Camisa } from '../domain/types';

const CHAVE = 'cds:camisas';

/** Saldo inicial vindo da planilha. Não é recalculado. */
export const CAMISAS_INICIAIS: Camisa[] = [
  { id: 'branca-22', nome: 'Branca 22', pontosBase: 97, jogosBase: 30, vitoriasBase: 22 },
  { id: 'preta', nome: 'Preta', pontosBase: 91.5, jogosBase: 21, vitoriasBase: 14 },
  { id: 'branca-23', nome: 'Branca 23', pontosBase: 64, jogosBase: 21, vitoriasBase: 13 },
  { id: 'rubro-negra-25', nome: 'Rubro Negra 25', pontosBase: 28, jogosBase: 18, vitoriasBase: 11 },
  { id: 'rubro-negra-95', nome: 'Rubro Negra 95', pontosBase: -3.5, jogosBase: 2, vitoriasBase: 0 },
];

export function carregarCamisas(): Camisa[] {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return CAMISAS_INICIAIS;
    const lista = JSON.parse(bruto) as Camisa[];
    return Array.isArray(lista) && lista.length > 0 ? lista : CAMISAS_INICIAIS;
  } catch {
    return CAMISAS_INICIAIS;
  }
}

export function salvarCamisas(camisas: Camisa[]): void {
  localStorage.setItem(CHAVE, JSON.stringify(camisas));
}

/** Gera id estável a partir do nome: "Rubro Negra 95" -> "rubro-negra-95" */
export function gerarId(nome: string): string {
  const base = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `camisa-${Date.now()}`;
}