import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { JogoRemoto, NovoJogoRemoto } from './supabase';

interface RespostaFalsa {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

interface Chamada {
  url: string;
  init: RequestInit;
}

const ok = (body: unknown): RespostaFalsa => ({
  ok: true,
  status: 200,
  json: () => Promise.resolve(body),
});

const falha = (status: number): RespostaFalsa => ({
  ok: false,
  status,
  json: () => Promise.resolve({}),
});

/** Substitui o fetch global e devolve as chamadas capturadas, já tipadas. */
function mockFetch(resposta: RespostaFalsa): Chamada[] {
  const chamadas: Chamada[] = [];
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    chamadas.push({ url, init });
    return Promise.resolve(resposta);
  });
  return chamadas;
}

function headersDe(chamada: Chamada | undefined): Record<string, string> {
  return (chamada?.init.headers ?? {}) as Record<string, string>;
}

/**
 * Extrai o corpo JSON enviado na requisição.
 * `RequestInit.body` é `BodyInit | null`, então o valor só é confiável
 * quando é string — o que o `stringify` do fetch exige de nós.
 */
function corpoEnviado(chamada: Chamada | undefined): NovoJogoRemoto {
  const body = chamada?.init.body;
  if (typeof body !== 'string') {
    throw new Error('Corpo da requisição não foi enviado como string JSON');
  }
  return JSON.parse(body) as NovoJogoRemoto;
}

const corpo = (extras: Partial<NovoJogoRemoto> = {}): NovoJogoRemoto => ({
  camisa: 'branca-22',
  adversario: 'Vasco',
  data_jogo: '2026-01-20',
  classico: true,
  tipo_jogo: 'mata-mata',
  resultado: 'vitoria',
  fase: 'normal',
  peso: 5,
  pontos: 15,
  ...extras,
});

const linha = (extras: Partial<JogoRemoto> = {}): JogoRemoto => ({
  id: 1,
  criado_em: '2026-01-20T12:00:00.000Z',
  ...corpo(),
  ...extras,
});

describe('supabase', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://teste.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-teste');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  describe('lerConfig', () => {
    it('retorna a configuração quando URL e chave existem', async () => {
      const { lerConfig } = await import('./supabase');
      expect(lerConfig()).toEqual({
        url: 'https://teste.supabase.co',
        anon: 'anon-teste',
      });
    });

    it('retorna null quando falta a URL', async () => {
      vi.stubEnv('VITE_SUPABASE_URL', '');
      const { lerConfig } = await import('./supabase');
      expect(lerConfig()).toBeNull();
    });

    it('retorna null quando falta a chave', async () => {
      vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
      const { lerConfig } = await import('./supabase');
      expect(lerConfig()).toBeNull();
    });
  });

  describe('listarJogos', () => {
    it('busca os jogos ordenados por criado_em', async () => {
      const chamadas = mockFetch(ok([linha()]));

      const { listarJogos } = await import('./supabase');
      const jogos = await listarJogos();

      expect(jogos).toHaveLength(1);
      expect(chamadas[0]?.url).toBe(
        'https://teste.supabase.co/rest/v1/jogos?select=*&order=criado_em.asc',
      );
      expect(headersDe(chamadas[0]).apikey).toBe('anon-teste');
      expect(headersDe(chamadas[0]).Authorization).toBe('Bearer anon-teste');
    });

    it('lança erro quando a leitura falha', async () => {
      mockFetch(falha(500));
      const { listarJogos } = await import('./supabase');

      await expect(listarJogos()).rejects.toThrow('Falha ao ler jogos (500)');
    });
  });

  describe('inserirJogo', () => {
    it('envia POST e retorna o registro criado', async () => {
      const chamadas = mockFetch(ok([linha({ id: 7 })]));

      const { inserirJogo } = await import('./supabase');
      const criado = await inserirJogo(corpo());

      expect(criado[0]?.id).toBe(7);
      expect(chamadas[0]?.url).toBe('https://teste.supabase.co/rest/v1/jogos');
      expect(chamadas[0]?.init.method).toBe('POST');
      expect(headersDe(chamadas[0]).Prefer).toBe('return=representation');
    });

    it('serializa o corpo com as colunas do banco', async () => {
      const chamadas = mockFetch(ok([linha({ id: 9 })]));

      const { inserirJogo } = await import('./supabase');
      await inserirJogo(corpo({ pontos: 15, peso: 5 }));

      expect(corpoEnviado(chamadas[0])).toMatchObject({
        camisa: 'branca-22',
        tipo_jogo: 'mata-mata',
        data_jogo: '2026-01-20',
        resultado: 'vitoria',
        peso: 5,
        pontos: 15,
      });
    });

    it('lança erro quando a gravação falha', async () => {
      mockFetch(falha(401));
      const { inserirJogo } = await import('./supabase');

      await expect(inserirJogo(corpo())).rejects.toThrow(
        'Falha ao gravar jogo (401)',
      );
    });
  });

  describe('excluirJogo', () => {
    it('envia DELETE filtrando pelo id', async () => {
      const chamadas = mockFetch({
        ok: true,
        status: 204,
        json: () => Promise.resolve(null),
      });

      const { excluirJogo } = await import('./supabase');
      await excluirJogo(42);

      expect(chamadas[0]?.url).toBe(
        'https://teste.supabase.co/rest/v1/jogos?id=eq.42',
      );
      expect(chamadas[0]?.init.method).toBe('DELETE');
    });

    it('lança erro quando a exclusão falha', async () => {
      mockFetch(falha(403));
      const { excluirJogo } = await import('./supabase');

      await expect(excluirJogo(42)).rejects.toThrow(
        'Falha ao excluir jogo (403)',
      );
    });
  });

  describe('sem configuração', () => {
    it('recusa a leitura', async () => {
      vi.stubEnv('VITE_SUPABASE_URL', '');
      const { listarJogos } = await import('./supabase');

      await expect(listarJogos()).rejects.toThrow('não configurado');
    });

    it('recusa a gravação', async () => {
      vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
      const { inserirJogo } = await import('./supabase');

      await expect(inserirJogo(corpo())).rejects.toThrow('não configurado');
    });

    it('recusa a exclusão', async () => {
      vi.stubEnv('VITE_SUPABASE_URL', '');
      const { excluirJogo } = await import('./supabase');

      await expect(excluirJogo(1)).rejects.toThrow('não configurado');
    });
  });
});