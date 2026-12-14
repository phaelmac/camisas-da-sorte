import type { Camisa, Jogo, LinhaRanking } from './types';

/** Evita ruído de ponto flutuante em somas com 1,5 e 2. */
export function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/** Soma os jogos registrados ao saldo inicial da camisa. */
export function calcularTotais(camisa: Camisa, jogos: Jogo[]) {
  const daCamisa = jogos.filter((j) => j.camisaId === camisa.id);
  const pontos = daCamisa.reduce((soma, j) => soma + j.pontos, 0);
  const vitorias = daCamisa.filter((j) => j.resultado === 'vitoria').length;

  return {
    pontos: arredondar(camisa.pontosBase + pontos),
    jogos: camisa.jogosBase + daCamisa.length,
    vitorias: camisa.vitoriasBase + vitorias,
  };
}

/**
 * Ordenação do ranking:
 * 1º mais pontos (desc)
 * 2º menos jogos (asc)
 * 3º mais vitórias (desc)
 */
export function compararRanking(
  a: { pontos: number; jogos: number; vitorias: number },
  b: { pontos: number; jogos: number; vitorias: number },
): number {
  if (b.pontos !== a.pontos) return b.pontos - a.pontos;
  if (a.jogos !== b.jogos) return a.jogos - b.jogos;
  return b.vitorias - a.vitorias;
}

/**
 * Camisa(s) imune(s) = menor número de jogos.
 * Empate em jogos: ganha a de MAIOR pontuação.
 * Persistindo: ganha a de MAIS vitórias.
 * Persistindo tudo: todas as empatadas são imunes.
 */
export function encontrarImunes(linhas: LinhaRanking[]): string[] {
  if (linhas.length === 0) return [];

  const menorJogos = Math.min(...linhas.map((l) => l.jogos));
  const candidatas = linhas.filter((l) => l.jogos === menorJogos);

  const maiorPontos = Math.max(...candidatas.map((l) => l.pontos));
  const porPontos = candidatas.filter((l) => l.pontos === maiorPontos);

  const maisVitorias = Math.max(...porPontos.map((l) => l.vitorias));
  return porPontos
    .filter((l) => l.vitorias === maisVitorias)
    .map((l) => l.camisa.id);
}

/**
 * Camisa "última" = última colocada no ranking, pulando a imune.
 * Se só sobrar a imune, retorna null (não há camisa a substituir).
 *
 * Percorre a lista invertida com for...of em vez de índice decrescente:
 * assim cada elemento já chega tipado como LinhaRanking, sem precisar
 * de checagem de undefined (noUncheckedIndexedAccess).
 */
export function encontrarUltima(
  ordenadas: LinhaRanking[],
  imunes: string[],
): string | null {
  const invertidas = [...ordenadas].reverse();

  for (const linha of invertidas) {
    if (!imunes.includes(linha.camisa.id)) return linha.camisa.id;
  }

  return null;
}

/** Monta o ranking completo com posições, imunidade e camisa última. */
export function montarRanking(camisas: Camisa[], jogos: Jogo[]): LinhaRanking[] {
  const linhas: LinhaRanking[] = camisas.map((camisa) => {
    const totais = calcularTotais(camisa, jogos);
    return {
      camisa,
      pontos: totais.pontos,
      jogos: totais.jogos,
      vitorias: totais.vitorias,
      aproveitamento:
        totais.jogos === 0 ? 0 : arredondar(totais.pontos / totais.jogos),
      posicao: 0,
      imune: false,
      ultima: false,
    };
  });

  linhas.sort(compararRanking);
  linhas.forEach((linha, indice) => {
    linha.posicao = indice + 1;
  });

  const imunes = encontrarImunes(linhas);
  const ultima = encontrarUltima(linhas, imunes);

  linhas.forEach((linha) => {
    linha.imune = imunes.includes(linha.camisa.id);
    linha.ultima = linha.camisa.id === ultima;
  });

  return linhas;
}