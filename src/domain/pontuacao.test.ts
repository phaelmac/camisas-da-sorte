import { describe, expect, it } from 'vitest';
import { faseEhRelevante, pontosDoJogo, pesoDoJogo } from './pontuacao';

describe('pesoDoJogo', () => {
  it('jogo normal sem clássico tem peso 1', () => {
    expect(pesoDoJogo('normal', false)).toBe(1);
  });

  it('clássico em jogo normal tem peso 2 (não 3)', () => {
    expect(pesoDoJogo('normal', true)).toBe(2);
  });

  it('mata-mata sem clássico tem peso 3', () => {
    expect(pesoDoJogo('mata-mata', false)).toBe(3);
  });

  it('final sem clássico tem peso 4', () => {
    expect(pesoDoJogo('final', false)).toBe(4);
  });

  it('clássico soma ao mata-mata (peso 5)', () => {
    expect(pesoDoJogo('mata-mata', true)).toBe(5);
  });

  it('clássico soma à final (peso 6)', () => {
    expect(pesoDoJogo('final', true)).toBe(6);
  });
});

describe('pontosDoJogo', () => {
  it('vitória no tempo normal em jogo normal vale 3', () => {
    expect(pontosDoJogo('vitoria', 'normal', 'normal', false)).toBe(3);
  });

  it('vitória na prorrogação em jogo normal vale 2', () => {
    expect(pontosDoJogo('vitoria', 'prorrogacao', 'normal', false)).toBe(2);
  });

  it('vitória nos pênaltis em final clássica vale 9', () => {
    expect(pontosDoJogo('vitoria', 'penaltis', 'final', true)).toBe(9);
  });

  it('derrota no tempo normal em jogo normal desconta 3', () => {
    expect(pontosDoJogo('derrota', 'normal', 'normal', false)).toBe(-3);
  });

  it('derrota na prorrogação em jogo normal desconta 2', () => {
    expect(pontosDoJogo('derrota', 'prorrogacao', 'normal', false)).toBe(-2);
  });

  it('derrota nos pênaltis em final clássica desconta 9', () => {
    expect(pontosDoJogo('derrota', 'penaltis', 'final', true)).toBe(-9);
  });

  it('derrota em clássico de mata-mata desconta 15', () => {
    expect(pontosDoJogo('derrota', 'normal', 'mata-mata', true)).toBe(-15);
  });

  it('empate vale 1 em jogo normal, sem clássico', () => {
    expect(pontosDoJogo('empate', 'normal', 'normal', false)).toBe(1);
  });

  it('empate ignora a fase, mas é multiplicado pelo peso', () => {
    expect(pontosDoJogo('empate', 'penaltis', 'normal', false)).toBe(1);
    expect(pontosDoJogo('empate', 'prorrogacao', 'final', true)).toBe(6);
  });
});

describe('faseEhRelevante', () => {
  it('vitória depende da fase', () => {
    expect(faseEhRelevante('vitoria')).toBe(true);
  });

  it('derrota depende da fase', () => {
    expect(faseEhRelevante('derrota')).toBe(true);
  });

  it('empate ignora a fase', () => {
    expect(faseEhRelevante('empate')).toBe(false);
  });
});