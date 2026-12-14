import { describe, expect, it } from 'vitest';
import { deRemoto, paraRemoto } from './mappers';
import type { JogoRemoto } from './supabase';

const remoto = (extras: Partial<JogoRemoto> = {}): JogoRemoto => ({
  id: 1,
  criado_em: '2026-01-20T12:00:00.000Z',
  camisa: 'branca-22',
  adversario: null,
  data_jogo: null,
  classico: false,
  tipo_jogo: 'normal',
  resultado: 'vitoria',
  fase: 'normal',
  peso: 1,
  pontos: 3,
  ...extras,
});

describe('deRemoto', () => {
  it('converte uma linha válida no tipo do domínio', () => {
    const jogo = deRemoto(
      remoto({
        id: 7,
        camisa: 'preta',
        adversario: 'Vasco',
        data_jogo: '2026-03-08',
        classico: true,
        tipo_jogo: 'mata-mata',
        resultado: 'derrota',
        fase: 'penaltis',
        peso: 5,
        pontos: -7.5,
      }),
    );

    expect(jogo).toEqual({
      id: '7',
      camisaId: 'preta',
      adversario: 'Vasco',
      data: '2026-03-08',
      classico: true,
      tipo: 'mata-mata',
      resultado: 'derrota',
      fase: 'penaltis',
      peso: 5,
      pontos: -7.5,
    });
  });

  it('converte id numérico em string', () => {
    expect(deRemoto(remoto({ id: 42 }))?.id).toBe('42');
  });

  it('transforma campos nulos em undefined', () => {
    const jogo = deRemoto(remoto({ adversario: null, data_jogo: null }));

    expect(jogo?.adversario).toBeUndefined();
    expect(jogo?.data).toBeUndefined();
  });

  it('assume fase normal quando a coluna vem nula', () => {
    expect(deRemoto(remoto({ fase: null }))?.fase).toBe('normal');
  });

  it('descarta registro com resultado desconhecido', () => {
    expect(deRemoto(remoto({ resultado: 'empate-tecnico' }))).toBeNull();
  });

  it('descarta registro com tipo de jogo desconhecido', () => {
    expect(deRemoto(remoto({ tipo_jogo: 'amistoso' }))).toBeNull();
  });

  it('descarta registro com fase desconhecida', () => {
    expect(deRemoto(remoto({ fase: 'acrescimos' }))).toBeNull();
  });

  describe('peso ausente (linhas gravadas antes da coluna existir)', () => {
    const semPeso = (tipo_jogo: string, classico: boolean) =>
      deRemoto(remoto({ peso: null as unknown as number, tipo_jogo, classico }))?.peso;

    it('recalcula jogo normal sem clássico como 1', () => {
      expect(semPeso('normal', false)).toBe(1);
    });

    it('recalcula clássico de jogo normal como 2', () => {
      expect(semPeso('normal', true)).toBe(2);
    });

    it('recalcula mata-mata sem clássico como 3', () => {
      expect(semPeso('mata-mata', false)).toBe(3);
    });

    it('recalcula mata-mata clássico como 5', () => {
      expect(semPeso('mata-mata', true)).toBe(5);
    });

    it('recalcula final sem clássico como 4', () => {
      expect(semPeso('final', false)).toBe(4);
    });

    it('recalcula final clássica como 6', () => {
      expect(semPeso('final', true)).toBe(6);
    });

    it('recalcula quando o peso vem como texto inválido', () => {
      const jogo = deRemoto(
        remoto({ peso: Number.NaN, tipo_jogo: 'final', classico: true }),
      );
      expect(jogo?.peso).toBe(6);
    });
  });
});

describe('paraRemoto', () => {
  it('mapeia os campos do formulário para as colunas do banco', () => {
    const payload = paraRemoto(
      {
        camisaId: 'rubro-negra-95',
        adversario: 'Fluminense',
        data: '2026-04-12',
        classico: true,
        tipo: 'final',
        resultado: 'vitoria',
        fase: 'penaltis',
      },
      6,
      9,
    );

    expect(payload).toEqual({
      camisa: 'rubro-negra-95',
      adversario: 'Fluminense',
      data_jogo: '2026-04-12',
      classico: true,
      tipo_jogo: 'final',
      resultado: 'vitoria',
      fase: 'penaltis',
      peso: 6,
      pontos: 9,
    });
  });

  it('grava null nos opcionais vazios', () => {
    const payload = paraRemoto(
      {
        camisaId: 'preta',
        classico: false,
        tipo: 'normal',
        resultado: 'empate',
        fase: 'normal',
      },
      1,
      1,
    );

    expect(payload.adversario).toBeNull();
    expect(payload.data_jogo).toBeNull();
  });

  it('preserva pontuação negativa de derrota', () => {
    const payload = paraRemoto(
      {
        camisaId: 'branca-23',
        classico: false,
        tipo: 'normal',
        resultado: 'derrota',
        fase: 'normal',
      },
      1,
      -3,
    );

    expect(payload.pontos).toBe(-3);
  });

  it('produz um objeto que o deRemoto consegue reler', () => {
    const payload = paraRemoto(
      {
        camisaId: 'branca-22',
        adversario: 'Botafogo',
        data: '2026-05-01',
        classico: true,
        tipo: 'mata-mata',
        resultado: 'vitoria',
        fase: 'prorrogacao',
      },
      5,
      10,
    );

    const devolta = deRemoto({
      id: 99,
      criado_em: '2026-05-01T00:00:00Z',
      ...payload,
    });

    expect(devolta).toMatchObject({
      camisaId: 'branca-22',
      adversario: 'Botafogo',
      data: '2026-05-01',
      classico: true,
      tipo: 'mata-mata',
      resultado: 'vitoria',
      fase: 'prorrogacao',
      peso: 5,
      pontos: 10,
    });
  });
});