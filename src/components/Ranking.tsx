import type { LinhaRanking } from '../domain/types';
import { formatarAproveitamento, formatarNumero } from '../lib/formato';

interface Props {
  linhas: LinhaRanking[];
  onAdicionar: () => void;
  onHistorico: () => void;
  onGerenciar: () => void;
}

export function Ranking({ linhas, onAdicionar, onHistorico, onGerenciar }: Props) {
  const lider = linhas[0];
  const imune = linhas.find((l) => l.imune);
  const ultima = linhas.find((l) => l.ultima);

  return (
    <main>
      <section className="resumo">
        <p>
          <strong>Imune:</strong>{' '}
          {imune ? `${imune.camisa.nome} (${imune.jogos} jogos, ${formatarNumero(imune.pontos)} pts)` : '—'}
        </p>
        <p>
          <strong>Última:</strong>{' '}
          {ultima ? `${ultima.camisa.nome} (${ultima.posicao}º no ranking)` : 'não há camisa a substituir'}
        </p>
      </section>

      {lider && (
        <section className="lider">
          <span className="lider-rotulo">Líder</span>
          <h2>{lider.camisa.nome}</h2>
          <p>
            {formatarNumero(lider.pontos)} pontos · {lider.jogos} jogos · {lider.vitorias} vitórias
          </p>
        </section>
      )}

      <button type="button" className="principal" onClick={onAdicionar}>
        ➕ Adicionar último jogo do Flamengo
      </button>

      <table className="tabela">
        <thead>
          <tr>
            <th>#</th>
            <th>Camisa</th>
            <th>Pontos</th>
            <th>Jogos</th>
            <th>Vitórias</th>
            <th>Aprov.</th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.camisa.id} className={l.imune ? 'linha-imune' : l.ultima ? 'linha-ultima' : ''}>
              <td>{l.posicao}</td>
              <td>
                {l.camisa.nome}
                {l.imune && <span className="badge imune">IMUNE</span>}
                {l.ultima && <span className="badge ultima">ÚLTIMA</span>}
              </td>
              <td data-testid={`pontos-${l.camisa.nome}`} className={l.pontos < 0 ? 'negativo' : ''}>
                {formatarNumero(l.pontos)}
              </td>
              <td>{l.jogos}</td>
              <td>{l.vitorias}</td>
              <td>{formatarAproveitamento(l.aproveitamento)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="acoes">
        <button type="button" onClick={onHistorico}>Histórico de jogos</button>
        <button type="button" onClick={onGerenciar}>Gerenciar camisas</button>
      </div>
    </main>
  );
}