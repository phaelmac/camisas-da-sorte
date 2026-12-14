import { describe, expect, it } from 'vitest';
import {
  arredondar,
  calcularTotais,
  compararRanking,
  encontrarImunes,
  encontrarUltima,
  montarRanking,
} from './ranking';
import type { Camisa, Jogo, Resultado, TipoJogo } from './types';

/** `nome` é opcional: nos testes em que o nome não importa, o id já serve. */
const camisa = (
  id: string,
  pontosBase: number,
  jogosBase: number,
  vitoriasBase: number,
  nome: string = id,
): Camisa => ({ id, nome, pontosBase, jogosBase, vitoriasBase });

let sequencia = 0;

const jogo = (
  camisaId: string,
  pontos: number,
  resultado: Resultado = 'vitoria',
  extras: Partial<
    Pick<Jogo, 'peso' | 'fase' | 'tipo' | 'classico' | 'adversario' | 'data'>
  > = {},
): Jogo => {
  sequencia += 1;
  const tipo: TipoJogo = extras.tipo ?? 'normal';
  const classico = extras.classico ?? false;

  return {
    id: `jogo-${sequencia}`,
    camisaId,
    adversario: extras.adversario,
    data: extras.data,
    classico,
    tipo,
    resultado,
    fase: extras.fase ?? 'normal',
    peso:
      extras.peso ??
      (tipo === 'normal' ? (classico ? 2 : 1) : tipo === 'final' ? 4 : 3),
    pontos,
  };
};

/**
 * Saldo inicial real da planilha.
 * Os ids seguem o mesmo padrão de `gerarId` em src/data/camisas.ts,
 * que é o valor gravado na coluna `camisa` do Supabase.
 */
const base: Camisa[] = [
  camisa('branca-22', 97, 30, 22, 'Branca 22'),
  camisa('preta', 91.5, 21, 14, 'Preta'),
  camisa('branca-23', 64, 21, 13, 'Branca 23'),
  camisa('rubro-negra-25', 28, 18, 11, 'Rubro Negra 25'),
  camisa('rubro-negra-95', -3.5, 2, 0, 'Rubro Negra 95'),
];

const achar = (linhas: ReturnType<typeof montarRanking>, id: string) => {
  const linha = linhas.find((l) => l.camisa.id === id);
  if (!linha) throw new Error(`Camisa ${id} não encontrada no ranking`);
  return linha;
};

describe('arredondar', () => {
  it('mantém duas casas decimais', () => {
    expect(arredondar(4.666666)).toBe(4.67);
    expect(arredondar(-3.5)).toBe(-3.5);
  });

  it('elimina ruído de ponto flutuante', () => {
    expect(arredondar(0.1 + 0.2)).toBe(0.3);
  });

  it('não altera inteiros', () => {
    expect(arredondar(9)).toBe(9);
  });
});

describe('calcularTotais', () => {
  it('soma pontos positivos e negativos ao saldo inicial', () => {
    const jogos = [
      jogo('rubro-negra-95', -9, 'derrota', { peso: 6 }),
      jogo('rubro-negra-95', 3, 'vitoria', { peso: 1 }),
    ];
    const t = calcularTotais(camisa('rubro-negra-95', -3.5, 2, 0), jogos);

    expect(t.pontos).toBe(-9.5);
    expect(t.jogos).toBe(4);
    expect(t.vitorias).toBe(1);
  });

  it('ignora jogos de outras camisas', () => {
    const t = calcularTotais(camisa('branca-22', 97, 30, 22), [
      jogo('preta', 3),
    ]);
    expect(t.pontos).toBe(97);
    expect(t.jogos).toBe(30);
    expect(t.vitorias).toBe(22);
  });

  it('não conta empate nem derrota como vitória', () => {
    const jogos = [
      jogo('preta', 6, 'empate', { tipo: 'final', classico: true, peso: 6 }),
      jogo('preta', -6, 'derrota', { tipo: 'final', classico: true, peso: 6 }),
    ];
    const t = calcularTotais(camisa('preta', 91.5, 21, 14), jogos);

    expect(t.vitorias).toBe(14);
    expect(t.jogos).toBe(23);
  });

  it('soma e desconta valores iguais e volta ao saldo', () => {
    const jogos = [
      jogo('rubro-negra-95', 15, 'vitoria', {
        tipo: 'mata-mata',
        classico: true,
        peso: 5,
      }),
      jogo('rubro-negra-95', -15, 'derrota', {
        tipo: 'mata-mata',
        classico: true,
        peso: 5,
      }),
    ];
    const t = calcularTotais(camisa('rubro-negra-95', -3.5, 2, 0), jogos);

    expect(t.pontos).toBe(-3.5);
    expect(t.jogos).toBe(4);
    expect(t.vitorias).toBe(1);
  });

  it('preserva o peso histórico de cada jogo', () => {
    const jogos = [
      jogo('preta', 9, 'vitoria', { tipo: 'final', peso: 3 }),
      jogo('preta', 6, 'vitoria', { peso: 1 }),
    ];

    expect(jogos.map((j) => j.peso)).toEqual([3, 1]);
  });
});

describe('compararRanking', () => {
  it('ordena por mais pontos', () => {
    const a = { pontos: 10, jogos: 5, vitorias: 3 };
    const b = { pontos: 20, jogos: 5, vitorias: 3 };
    expect(compararRanking(a, b)).toBeGreaterThan(0);
  });

  it('desempata por menos jogos quando os pontos empatam', () => {
    const a = { pontos: 50, jogos: 20, vitorias: 10 };
    const b = { pontos: 50, jogos: 10, vitorias: 5 };
    expect(compararRanking(a, b)).toBeGreaterThan(0);
  });

  it('desempata por mais vitórias quando pontos e jogos empatam', () => {
    const a = { pontos: 50, jogos: 10, vitorias: 5 };
    const b = { pontos: 50, jogos: 10, vitorias: 8 };
    expect(compararRanking(a, b)).toBeGreaterThan(0);
  });

  it('retorna 0 em empate total', () => {
    const a = { pontos: 50, jogos: 10, vitorias: 5 };
    expect(compararRanking(a, { ...a })).toBe(0);
  });

  it('trata pontuação negativa como pior colocação', () => {
    const pior = { pontos: -9.5, jogos: 4, vitorias: 0 };
    const melhor = { pontos: 28, jogos: 18, vitorias: 11 };
    expect(compararRanking(pior, melhor)).toBeGreaterThan(0);
  });
});

describe('encontrarImunes', () => {
  it('retorna lista vazia quando não há camisas', () => {
    expect(encontrarImunes([])).toEqual([]);
  });

  it('elege a de menos jogos nos dados reais', () => {
    const r = montarRanking(base, []);
    expect(encontrarImunes(r)).toEqual(['rubro-negra-95']);
  });

  it('desempata por maior pontuação quando os jogos empatam', () => {
    const r = montarRanking(
      [camisa('A', 10, 5, 2), camisa('B', 50, 5, 2), camisa('C', 99, 10, 9)],
      [],
    );
    expect(encontrarImunes(r)).toEqual(['B']);
  });

  it('desempata por mais vitórias quando jogos e pontos empatam', () => {
    const r = montarRanking(
      [camisa('A', 50, 5, 2), camisa('B', 50, 5, 4), camisa('C', 99, 10, 9)],
      [],
    );
    expect(encontrarImunes(r)).toEqual(['B']);
  });

  it('elege todas quando jogos, pontos e vitórias empatam', () => {
    const r = montarRanking(
      [camisa('A', 50, 5, 2), camisa('B', 50, 5, 2), camisa('C', 99, 10, 9)],
      [],
    );
    expect(encontrarImunes(r)).toEqual(['A', 'B']);
  });

  it('conta os jogos registrados, não só o saldo inicial', () => {
    // 2 jogos de saldo + 2 registros = 4 jogos
    const jogos = [jogo('rubro-negra-95', 3), jogo('rubro-negra-95', 3)];
    const r = montarRanking(base, jogos);

    expect(achar(r, 'rubro-negra-95').jogos).toBe(4);
    expect(achar(r, 'rubro-negra-95').imune).toBe(true);
  });

  it('transfere a imunidade quando outra camisa passa a ter menos jogos', () => {
    // 2 de saldo + 17 registros = 19 jogos, acima dos 18 da Rubro Negra 25
    const jogos = Array.from({ length: 17 }, () => jogo('rubro-negra-95', 3));
    const r = montarRanking(base, jogos);

    expect(achar(r, 'rubro-negra-95').jogos).toBe(19);
    expect(achar(r, 'rubro-negra-95').imune).toBe(false);
    expect(encontrarImunes(r)).toEqual(['rubro-negra-25']);
  });
});

describe('encontrarUltima', () => {
  it('pula a camisa imune e retorna a penúltima', () => {
    const r = montarRanking(base, []);
    expect(encontrarUltima(r, ['rubro-negra-95'])).toBe('rubro-negra-25');
  });

  it('retorna null quando só existe a camisa imune', () => {
    const r = montarRanking([camisa('A', 10, 5, 2)], []);
    expect(encontrarUltima(r, ['A'])).toBeNull();
  });

  it('retorna null quando todas as camisas são imunes', () => {
    const r = montarRanking([camisa('A', 10, 5, 2), camisa('B', 10, 5, 2)], []);
    expect(encontrarUltima(r, ['A', 'B'])).toBeNull();
  });
});

describe('montarRanking', () => {
  it('ordena e marca imune e última nos dados reais', () => {
    const r = montarRanking(base, []);

    expect(r[0]?.camisa.id).toBe('branca-22');
    expect(achar(r, 'rubro-negra-95').imune).toBe(true);
    expect(achar(r, 'rubro-negra-25').ultima).toBe(true);
  });

  it('nunca marca a mesma camisa como imune e última', () => {
    const r = montarRanking(base, []);
    expect(r.some((l) => l.imune && l.ultima)).toBe(false);
  });

  it('atribui posições sequenciais a partir de 1', () => {
    const r = montarRanking(base, []);
    expect(r.map((l) => l.posicao)).toEqual([1, 2, 3, 4, 5]);
  });

  it('calcula aproveitamento e evita divisão por zero', () => {
    const r = montarRanking([camisa('Nova', 0, 0, 0)], []);
    expect(r[0]?.aproveitamento).toBe(0);
  });

  it('calcula aproveitamento com pontuação negativa', () => {
    const r = montarRanking(base, []);
    expect(achar(r, 'rubro-negra-95').aproveitamento).toBe(-1.75);
  });

  it('recalcula pontos ao registrar uma derrota pesada', () => {
    const antes = montarRanking(base, []);
    const depois = montarRanking(base, [
      jogo('rubro-negra-95', -9, 'derrota', {
        tipo: 'final',
        classico: true,
        peso: 6,
      }),
    ]);

    expect(achar(depois, 'rubro-negra-95').pontos).toBe(
      achar(antes, 'rubro-negra-95').pontos - 9,
    );
    expect(achar(depois, 'rubro-negra-95').pontos).toBe(-12.5);
  });

  it('reordena quando uma camisa ultrapassa outra em pontos', () => {
    // Branca 23 tem 64; com +30 chega a 94 e passa a Preta (91,5)
    const depois = montarRanking(base, [
      jogo('branca-23', 30, 'vitoria', {
        tipo: 'mata-mata',
        classico: true,
        peso: 5,
      }),
    ]);

    expect(achar(depois, 'branca-23').pontos).toBe(94);
    expect(depois[0]?.camisa.id).toBe('branca-22');
    expect(depois[1]?.camisa.id).toBe('branca-23');
    expect(depois[2]?.camisa.id).toBe('preta');
  });

  it('mantém a imunidade na camisa que continua com menos jogos', () => {
    const depois = montarRanking(base, [
      jogo('branca-22', 3),
      jogo('preta', -3, 'derrota'),
    ]);

    expect(achar(depois, 'branca-22').jogos).toBe(31);
    expect(achar(depois, 'preta').jogos).toBe(22);
    expect(achar(depois, 'rubro-negra-95').imune).toBe(true);
  });

  it('devolve lista vazia quando não há camisas cadastradas', () => {
    expect(montarRanking([], [])).toEqual([]);
  });

  it('não altera o array de camisas recebido', () => {
    const copia = base.map((c) => ({ ...c }));
    montarRanking(base, [jogo('preta', 3)]);
    expect(base).toEqual(copia);
  });
});