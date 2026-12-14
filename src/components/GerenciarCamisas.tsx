import { useState } from 'react';
import { gerarId } from '../data/camisas';
import type { Camisa } from '../domain/types';
import { formatarNumero } from '../lib/formato';

interface Props {
  camisas: Camisa[];
  onAdicionar: (camisa: Camisa) => void;
  onRemover: (id: string) => void;
  onResetar: () => void;
  onExportar: () => void;
  onImportar: (arquivo: File) => Promise<void>;
  onVoltar: () => void;
}

export function GerenciarCamisas({
  camisas, onAdicionar, onRemover, onResetar, onExportar, onImportar, onVoltar,
}: Props) {
  const [nome, setNome] = useState('');
  const [pontos, setPontos] = useState('0');
  const [jogos, setJogos] = useState('0');
  const [vitorias, setVitorias] = useState('0');

  function adicionar(evento: React.FormEvent) {
    evento.preventDefault();
    const limpo = nome.trim();
    if (!limpo) return;

    onAdicionar({
      id: gerarId(limpo),
      nome: limpo,
      pontosBase: Number(pontos.replace(',', '.')) || 0,
      jogosBase: Number(jogos) || 0,
      vitoriasBase: Number(vitorias) || 0,
    });
    setNome(''); setPontos('0'); setJogos('0'); setVitorias('0');
  }

  return (
    <main>
      <h2>Gerenciar camisas</h2>

      <p className="nota">
        A camisa <strong>imune</strong> (menos jogos, com desempate por maior pontuação e
        depois mais vitórias) e a camisa <strong>última</strong> (última colocada no
        ranking, pulando a imune) são calculadas automaticamente. Não há marcação manual.
      </p>

      <ul className="lista-camisas">
        {camisas.map((c) => (
          <li key={c.id}>
            <span>
              {c.nome} — {formatarNumero(c.pontosBase)} pts · {c.jogosBase} jogos ·{' '}
              {c.vitoriasBase} vitórias
            </span>
            <button type="button" className="excluir" onClick={() => onRemover(c.id)}>
              Remover
            </button>
          </li>
        ))}
      </ul>

      <form className="painel" onSubmit={adicionar}>
        <h3>Adicionar camisa</h3>
        <label>
          Nome
          <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Branca 26" />
        </label>
        <label>
          Pontos iniciais
          <input value={pontos} onChange={(e) => setPontos(e.target.value)} inputMode="decimal" />
        </label>
        <label>
          Jogos iniciais
          <input value={jogos} onChange={(e) => setJogos(e.target.value)} inputMode="numeric" />
        </label>
        <label>
          Vitórias iniciais
          <input value={vitorias} onChange={(e) => setVitorias(e.target.value)} inputMode="numeric" />
        </label>
        <button type="submit" className="principal">Adicionar</button>
      </form>

      <div className="acoes">
        <button type="button" onClick={onExportar}>Exportar JSON</button>
        <label className="botao-arquivo">
          Importar JSON
          <input
            type="file"
            accept="application/json"
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              if (arquivo) void onImportar(arquivo);
            }}
          />
        </label>
      </div>

      <div className="acoes">
        <button type="button" onClick={onVoltar}>Voltar ao ranking</button>
        <button type="button" className="perigo" onClick={onResetar}>Resetar dados</button>
      </div>
    </main>
  );
}