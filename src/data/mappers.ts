import type { Fase, Jogo, NovoJogo, Resultado, TipoJogo } from '../domain/types';
import type { JogoRemoto, NovoJogoRemoto } from './supabase';

const RESULTADOS: readonly Resultado[] = ['vitoria', 'empate', 'derrota'];
const FASES: readonly Fase[] = ['normal', 'prorrogacao', 'penaltis'];
const TIPOS: readonly TipoJogo[] = ['normal', 'mata-mata', 'final'];

function contem<T extends string>(lista: readonly T[], valor: string): valor is T {
  return (lista as readonly string[]).includes(valor);
}

/** Fallback para linhas gravadas antes da coluna `peso` existir. */
function calcularPesoLegado(tipo: TipoJogo, classico: boolean): number {
  if (tipo === 'normal') return classico ? 2 : 1;
  const base = tipo === 'final' ? 4 : 3;
  return base + (classico ? 2 : 0);
}

/**
 * Converte a linha do Supabase no tipo do domínio.
 * Retorna null quando algum campo controlado tem valor desconhecido —
 * assim um registro corrompido não quebra o ranking inteiro.
 */
export function deRemoto(remoto: JogoRemoto): Jogo | null {
  if (!contem(RESULTADOS, remoto.resultado)) return null;
  if (!contem(TIPOS, remoto.tipo_jogo)) return null;

  const fase = remoto.fase ?? 'normal';
  if (!contem(FASES, fase)) return null;

  const peso =
    typeof remoto.peso === 'number' && Number.isFinite(remoto.peso)
      ? remoto.peso
      : calcularPesoLegado(remoto.tipo_jogo, remoto.classico);

  return {
    id: String(remoto.id),
    camisaId: remoto.camisa,
    adversario: remoto.adversario ?? undefined,
    data: remoto.data_jogo ?? undefined,
    classico: remoto.classico,
    tipo: remoto.tipo_jogo,
    resultado: remoto.resultado,
    fase,
    peso,
    pontos: remoto.pontos,
  };
}

/** Monta o payload de inserção na tabela `jogos`. */
export function paraRemoto(
  dados: NovoJogo,
  peso: number,
  pontos: number,
): NovoJogoRemoto {
  return {
    camisa: dados.camisaId,
    adversario: dados.adversario ?? null,
    data_jogo: dados.data ?? null,
    classico: dados.classico,
    tipo_jogo: dados.tipo,
    resultado: dados.resultado,
    fase: dados.fase,
    peso,
    pontos,
  };
}