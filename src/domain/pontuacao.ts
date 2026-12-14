import type { Fase, Resultado, TipoJogo } from './types';

/**
 * Pontos por resultado e fase.
 * Derrota é negativa: desconta o mesmo que a vitória renderia.
 * Empate vale 1 em qualquer fase (a fase não altera o empate).
 */
const PONTOS_RESULTADO: Record<Resultado, Record<Fase, number>> = {
  vitoria: { normal: 3, prorrogacao: 2, penaltis: 1.5 },
  empate: { normal: 1, prorrogacao: 1, penaltis: 1 },
  derrota: { normal: -3, prorrogacao: -2, penaltis: -1.5 },
};

/** Peso base dos jogos que não são normais. */
const PESO_TIPO: Record<Exclude<TipoJogo, 'normal'>, number> = {
  'mata-mata': 3,
  final: 4,
};

/**
 * Peso do jogo.
 * normal = 1 | clássico = 2 | mata-mata = 3 | final = 4
 * O clássico SOMA ao mata-mata (5) e à final (6).
 * Em jogo normal o clássico substitui o peso 1 por 2 (resulta 2, não 3).
 */
export function pesoDoJogo(tipo: TipoJogo, classico: boolean): number {
  if (tipo === 'normal') {
    return classico ? 2 : 1;
  }
  return PESO_TIPO[tipo] + (classico ? 2 : 0);
}

/**
 * Pontos do jogo = pontos do resultado × peso.
 * Retorna valor negativo em caso de derrota.
 */
export function pontosDoJogo(
  resultado: Resultado,
  fase: Fase,
  tipo: TipoJogo,
  classico: boolean,
): number {
  return PONTOS_RESULTADO[resultado][fase] * pesoDoJogo(tipo, classico);
}

/**
 * A fase só é editável em vitória e derrota.
 * No empate a fase é irrelevante (vale 1 em qualquer uma).
 */
export function faseEhRelevante(resultado: Resultado): boolean {
  return resultado !== 'empate';
}