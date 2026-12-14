export interface ConfigNuvem {
  url: string;
  anon: string;
}

/** Formato da linha na tabela `jogos` do Supabase. */
export interface JogoRemoto {
  id: number;
  criado_em: string;
  camisa: string;
  adversario: string | null;
  data_jogo: string | null;
  classico: boolean;
  tipo_jogo: string;
  resultado: string;
  fase: string | null;
  peso: number;
  pontos: number;
}

/** Corpo enviado na inserção, sem as colunas geradas pelo banco. */
export type NovoJogoRemoto = Omit<JogoRemoto, 'id' | 'criado_em'>;

/** Lê a configuração em tempo de execução (facilita testes e reconfiguração). */
export function lerConfig(): ConfigNuvem | null {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  return url && anon ? { url, anon } : null;
}

function exigirConfig(): ConfigNuvem {
  const cfg = lerConfig();
  if (!cfg) {
    throw new Error(
      'Supabase não configurado. Informe a URL e a anon key nas configurações.',
    );
  }
  return cfg;
}

function cabecalhos(cfg: ConfigNuvem): Record<string, string> {
  return {
    apikey: cfg.anon,
    Authorization: `Bearer ${cfg.anon}`,
    'Content-Type': 'application/json',
  };
}

/** Lista todos os jogos, do mais antigo para o mais recente. */
export async function listarJogos(): Promise<JogoRemoto[]> {
  const cfg = exigirConfig();
  const resposta = await fetch(
    `${cfg.url}/rest/v1/jogos?select=*&order=criado_em.asc`,
    { headers: cabecalhos(cfg) },
  );
  if (!resposta.ok) {
    throw new Error(`Falha ao ler jogos (${resposta.status})`);
  }
  return (await resposta.json()) as JogoRemoto[];
}

/** Insere um jogo e retorna o registro criado. */
export async function inserirJogo(jogo: NovoJogoRemoto): Promise<JogoRemoto[]> {
  const cfg = exigirConfig();
  const resposta = await fetch(`${cfg.url}/rest/v1/jogos`, {
    method: 'POST',
    headers: { ...cabecalhos(cfg), Prefer: 'return=representation' },
    body: JSON.stringify(jogo),
  });
  if (!resposta.ok) {
    throw new Error(`Falha ao gravar jogo (${resposta.status})`);
  }
  return (await resposta.json()) as JogoRemoto[];
}

/** Exclui um jogo pelo id. */
export async function excluirJogo(id: number): Promise<void> {
  const cfg = exigirConfig();
  const resposta = await fetch(`${cfg.url}/rest/v1/jogos?id=eq.${id}`, {
    method: 'DELETE',
    headers: cabecalhos(cfg),
  });
  if (!resposta.ok) {
    throw new Error(`Falha ao excluir jogo (${resposta.status})`);
  }
}