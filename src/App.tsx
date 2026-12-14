import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfigNuvem } from './components/ConfigNuvem';
import { FormJogo } from './components/FormJogo';
import { GerenciarCamisas } from './components/GerenciarCamisas';
import { Historico } from './components/Historico';
import { Ranking } from './components/Ranking';
import { CAMISAS_INICIAIS, carregarCamisas, salvarCamisas } from './data/camisas';
import { deRemoto, paraRemoto } from './data/mappers';
import { excluirJogo, inserirJogo, lerConfig, listarJogos } from './data/supabase';
import { pontosDoJogo, pesoDoJogo } from './domain/pontuacao';
import { montarRanking } from './domain/ranking';
import type { Camisa, Jogo, NovoJogo } from './domain/types';
import { formatarNumero } from './lib/formato';

type Tela = 'ranking' | 'historico' | 'gerenciar';
type StatusNuvem = 'local' | 'nuvem' | 'sincronizando' | 'erro';

const CHAVE_JOGOS = 'cds:jogos';

const ROTULO_STATUS: Record<StatusNuvem, string> = {
  local: 'Local',
  nuvem: 'Nuvem',
  sincronizando: 'Sincronizando…',
  erro: 'Erro',
};

function lerJogosLocais(): Jogo[] {
  try {
    const bruto = localStorage.getItem(CHAVE_JOGOS);
    if (!bruto) return [];
    const lista = JSON.parse(bruto) as Jogo[];
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

function gravarJogosLocais(jogos: Jogo[]): void {
  localStorage.setItem(CHAVE_JOGOS, JSON.stringify(jogos));
}

function mensagemDeErro(erro: unknown, padrao: string): string {
  return erro instanceof Error ? erro.message : padrao;
}

export default function App() {
  const [camisas, setCamisas] = useState<Camisa[]>(carregarCamisas);
  const [jogos, setJogos] = useState<Jogo[]>(lerJogosLocais);
  const [tela, setTela] = useState<Tela>('ranking');
  const [formAberto, setFormAberto] = useState(false);
  const [configAberto, setConfigAberto] = useState(false);
  const [status, setStatus] = useState<StatusNuvem>(() =>
    lerConfig() ? 'sincronizando' : 'local',
  );
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const linhas = useMemo(() => montarRanking(camisas, jogos), [camisas, jogos]);

  useEffect(() => {
    salvarCamisas(camisas);
  }, [camisas]);

  useEffect(() => {
    if (!mensagem) return;
    const timer = setTimeout(() => setMensagem(null), 4000);
    return () => clearTimeout(timer);
  }, [mensagem]);

  /**
   * Busca os jogos na nuvem.
   * Não toca em estado antes do primeiro await: quem chama decide o status.
   */
  const carregarDaNuvem = useCallback(async () => {
    if (!lerConfig()) return;

    try {
      const remotos = await listarJogos();
      const convertidos = remotos
        .map(deRemoto)
        .filter((j): j is Jogo => j !== null);
      setJogos(convertidos);
      setStatus('nuvem');
      setErro(null);
    } catch (e) {
      setStatus('erro');
      setErro(mensagemDeErro(e, 'Falha ao sincronizar com a nuvem.'));
    }
  }, []);

  // Carga inicial ao montar.
  // O lint (react-hooks/set-state-in-effect) analisa o corpo do efeito de forma
  // lexical e não distingue setState síncrono de setState após await; aqui todo
  // setState de carregarDaNuvem acontece só quando a promise resolve.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void carregarDaNuvem();
  }, [carregarDaNuvem]);

  /** Ação do botão: vem de um handler, então pode anunciar o status antes. */
  const sincronizar = useCallback(async () => {
    if (!lerConfig()) {
      setStatus('local');
      return;
    }
    setStatus('sincronizando');
    await carregarDaNuvem();
  }, [carregarDaNuvem]);

  async function adicionarJogo(dados: NovoJogo) {
    const peso = pesoDoJogo(dados.tipo, dados.classico);
    const pontos = pontosDoJogo(dados.resultado, dados.fase, dados.tipo, dados.classico);

    if (lerConfig()) {
      setStatus('sincronizando');
      try {
        const criado = await inserirJogo(paraRemoto(dados, peso, pontos));
        const primeiro = criado[0];
        const novo = primeiro ? deRemoto(primeiro) : null;

        if (novo) {
          setJogos((atual) => [...atual, novo]);
          setStatus('nuvem');
        } else {
          await carregarDaNuvem();
        }
        setErro(null);
      } catch (e) {
        setStatus('erro');
        setErro(mensagemDeErro(e, 'Falha ao gravar o jogo.'));
        return;
      }
    } else {
      const novo: Jogo = { id: crypto.randomUUID(), ...dados, peso, pontos };
      setJogos((atual) => [...atual, novo]);
      gravarJogosLocais([...jogos, novo]);
    }

    setFormAberto(false);
    setMensagem(
      pontos < 0
        ? `${formatarNumero(Math.abs(pontos))} pontos descontados`
        : `${formatarNumero(pontos)} pontos somados`,
    );
  }

  async function removerJogo(id: string) {
    const alvo = jogos.find((j) => j.id === id);
    if (!alvo) return;
    if (!window.confirm('Excluir este jogo e desfazer os pontos?')) return;

    if (lerConfig()) {
      setStatus('sincronizando');
      try {
        await excluirJogo(Number(id));
        setJogos((atual) => atual.filter((j) => j.id !== id));
        setStatus('nuvem');
      } catch (e) {
        setStatus('erro');
        setErro(mensagemDeErro(e, 'Falha ao excluir o jogo.'));
      }
      return;
    }

    const lista = jogos.filter((j) => j.id !== id);
    setJogos(lista);
    gravarJogosLocais(lista);
  }

  function adicionarCamisa(camisa: Camisa) {
    setCamisas((atual) =>
      atual.some((c) => c.id === camisa.id)
        ? [...atual, { ...camisa, id: `${camisa.id}-${Date.now()}` }]
        : [...atual, camisa],
    );
  }

  function removerCamisa(id: string) {
    const camisa = camisas.find((c) => c.id === id);
    if (!camisa) return;
    if (!window.confirm(`Remover ${camisa.nome}? Os jogos dela deixam de contar no ranking.`)) {
      return;
    }
    setCamisas((atual) => atual.filter((c) => c.id !== id));
  }

  function resetar() {
    if (!window.confirm('Resetar camisas e jogos para os dados iniciais?')) return;
    setCamisas(CAMISAS_INICIAIS);
    setJogos([]);
    gravarJogosLocais([]);
    setMensagem('Dados resetados.');
  }

  function exportar() {
    const conteudo = JSON.stringify({ camisas, jogos }, null, 2);
    const blob = new Blob([conteudo], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `camisas-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importar(arquivo: File) {
    try {
      const texto = await arquivo.text();
      const dados = JSON.parse(texto) as { camisas?: Camisa[]; jogos?: Jogo[] };
      if (Array.isArray(dados.camisas)) setCamisas(dados.camisas);
      if (Array.isArray(dados.jogos)) {
        setJogos(dados.jogos);
        gravarJogosLocais(dados.jogos);
      }
      setMensagem('Arquivo importado.');
    } catch {
      setErro('Arquivo inválido.');
    }
  }

  return (
    <div className="app">
      <header className="topo">
        <div>
          <h1>Camisas da Sorte</h1>
          <p className="sub">
            Flamengo · {jogos.length} jogo(s) registrado(s) no site
          </p>
        </div>
        <div className="topo-acoes">
          <span className={`badge-status ${status}`}>{ROTULO_STATUS[status]}</span>
          <button
            type="button"
            onClick={() => setConfigAberto((v) => !v)}
            aria-label="Configurações"
          >
            ⚙️
          </button>
        </div>
      </header>

      {erro && (
        <p className="erro" role="alert">
          {erro}{' '}
          <button type="button" onClick={() => setErro(null)}>fechar</button>
        </p>
      )}

      {mensagem && <p className="toast">{mensagem}</p>}

      {configAberto && <ConfigNuvem onSincronizar={sincronizar} />}

      {formAberto ? (
        <FormJogo
          camisas={camisas}
          onSalvar={adicionarJogo}
          onCancelar={() => setFormAberto(false)}
        />
      ) : tela === 'ranking' ? (
        <Ranking
          linhas={linhas}
          onAdicionar={() => setFormAberto(true)}
          onHistorico={() => setTela('historico')}
          onGerenciar={() => setTela('gerenciar')}
        />
      ) : tela === 'historico' ? (
        <Historico
          jogos={jogos}
          camisas={camisas}
          onExcluir={removerJogo}
          onVoltar={() => setTela('ranking')}
        />
      ) : (
        <GerenciarCamisas
          camisas={camisas}
          onAdicionar={adicionarCamisa}
          onRemover={removerCamisa}
          onResetar={resetar}
          onExportar={exportar}
          onImportar={importar}
          onVoltar={() => setTela('ranking')}
        />
      )}

      <footer className="rodape">
        <p>
          Vitória 3 / 2 / 1,5 (normal, prorrogação, pênaltis) · Empate 1 · Derrota desconta o
          mesmo valor. Pesos: normal 1, clássico 2, mata-mata 3, final 4 — clássico soma ao
          mata-mata (5) e à final (6).
        </p>
      </footer>
    </div>
  );
}