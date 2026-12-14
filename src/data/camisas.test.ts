import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CAMISAS_INICIAIS,
  carregarCamisas,
  gerarId,
  salvarCamisas,
} from './camisas';

describe('CAMISAS_INICIAIS', () => {
  it('traz o saldo da planilha com ids em slug', () => {
    expect(CAMISAS_INICIAIS).toHaveLength(5);
    expect(CAMISAS_INICIAIS.map((c) => c.id)).toEqual([
      'branca-22',
      'preta',
      'branca-23',
      'rubro-negra-25',
      'rubro-negra-95',
    ]);
  });

  it('mantém o saldo da Rubro Negra 95 negativo', () => {
    const camisa = CAMISAS_INICIAIS.find((c) => c.id === 'rubro-negra-95');
    expect(camisa?.pontosBase).toBe(-3.5);
    expect(camisa?.jogosBase).toBe(2);
  });
});

describe('gerarId', () => {
  it('converte nome com espaços e maiúsculas em slug', () => {
    expect(gerarId('Rubro Negra 95')).toBe('rubro-negra-95');
  });

  it('remove acentos', () => {
    expect(gerarId('Brança Ação')).toBe('branca-acao');
  });

  it('reduz símbolos a um único hífen e remove das pontas', () => {
    expect(gerarId('  Camisa   --  Especial!  ')).toBe('camisa-especial');
  });

  it('usa fallback quando o nome não tem letras nem números', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1700000000000);
    expect(gerarId('!!!')).toBe('camisa-1700000000000');
    vi.restoreAllMocks();
  });

  it('usa fallback para string vazia', () => {
    vi.spyOn(Date, 'now').mockReturnValue(42);
    expect(gerarId('')).toBe('camisa-42');
    vi.restoreAllMocks();
  });
});

describe('carregarCamisas', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('devolve os dados iniciais quando não há nada salvo', () => {
    expect(carregarCamisas()).toEqual(CAMISAS_INICIAIS);
  });

  it('devolve a lista salva quando existe', () => {
    const salvas = [
      { id: 'branca-26', nome: 'Branca 26', pontosBase: 5, jogosBase: 1, vitoriasBase: 1 },
    ];
    localStorage.setItem('cds:camisas', JSON.stringify(salvas));

    expect(carregarCamisas()).toEqual(salvas);
  });

  it('devolve os dados iniciais quando o JSON está corrompido', () => {
    localStorage.setItem('cds:camisas', '{isso não é json');

    expect(carregarCamisas()).toEqual(CAMISAS_INICIAIS);
  });

  it('devolve os dados iniciais quando o valor salvo é array vazio', () => {
    localStorage.setItem('cds:camisas', '[]');

    expect(carregarCamisas()).toEqual(CAMISAS_INICIAIS);
  });

  it('devolve os dados iniciais quando o valor salvo não é array', () => {
    localStorage.setItem('cds:camisas', JSON.stringify({ id: 'x' }));

    expect(carregarCamisas()).toEqual(CAMISAS_INICIAIS);
  });
});

describe('salvarCamisas', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('grava a lista serializada', () => {
    const primeira = CAMISAS_INICIAIS[0];
    if (!primeira) throw new Error('CAMISAS_INICIAIS vazio');
    salvarCamisas([primeira]);

    expect(JSON.parse(localStorage.getItem('cds:camisas') ?? '[]')).toEqual([
      primeira,
    ]);
  });

  it('sobrescreve o valor anterior', () => {
    const primeira = CAMISAS_INICIAIS[0];
    const segunda = CAMISAS_INICIAIS[1];
    if (!primeira || !segunda) throw new Error('CAMISAS_INICIAIS incompleto');

    salvarCamisas([primeira]);
    salvarCamisas([segunda]);

    const salvo = JSON.parse(localStorage.getItem('cds:camisas') ?? '[]') as unknown[];
    expect(salvo).toHaveLength(1);
  });

  it('faz o round-trip com carregarCamisas', () => {
    const camisas = [
      ...CAMISAS_INICIAIS,
      { id: 'branca-26', nome: 'Branca 26', pontosBase: 0, jogosBase: 0, vitoriasBase: 0 },
    ];
    salvarCamisas(camisas);

    expect(carregarCamisas()).toEqual(camisas);
  });
});