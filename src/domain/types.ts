export type Resultado = 'vitoria' | 'empate' | 'derrota';
export type Fase = 'normal' | 'prorrogacao' | 'penaltis';
export type TipoJogo = 'normal' | 'mata-mata' | 'final';

export interface Camisa {
  id: string;
  nome: string;
  pontosBase: number;
  jogosBase: number;
  vitoriasBase: number;
}

export interface Jogo {
  id: string;
  camisaId: string;
  adversario?: string;
  data?: string;
  classico: boolean;
  tipo: TipoJogo;
  resultado: Resultado;
  fase: Fase;
  peso: number;
  pontos: number;
}

/** Dados que o formulário entrega antes do cálculo. */
export interface NovoJogo {
  camisaId: string;
  adversario?: string;
  data?: string;
  classico: boolean;
  tipo: TipoJogo;
  resultado: Resultado;
  fase: Fase;
}

export interface LinhaRanking {
  camisa: Camisa;
  pontos: number;
  jogos: number;
  vitorias: number;
  aproveitamento: number;
  posicao: number;
  imune: boolean;
  ultima: boolean;
}