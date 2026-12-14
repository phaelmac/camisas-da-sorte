import type { Camisa, Fase, Jogo, Resultado, TipoJogo } from '../domain/types';
import { formatarData, formatarNumero } from '../lib/formato';

interface Props {
  jogos: Jogo[];
  camisas: Camisa[];
  onExcluir: (id: string) => Promise<void>;
  onVoltar: () => void;
}

const ROTULO_TIPO: Record<TipoJogo, string> = {
  normal: 'Normal',
  'mata-mata': 'Mata-mata',
  final: 'Final',
};

const ROTULO_RESULTADO: Record<Resultado, string> = {
  vitoria: 'Vitória',
  empate: 'Empate',
  derrota: 'Derrota',
};

const ROTULO_FASE: Record<Fase, string> = {
  normal: 'tempo normal',
  prorrogacao: 'prorrogação',
  penaltis: 'pênaltis',
};

export function Historico({ jogos, camisas, onExcluir, onVoltar }: Props) {
  const nomeDa = (id: string) => camisas.find((c) => c.id === id)?.nome ?? id;
  const recentes = [...jogos].reverse();

  const totalPontos = jogos.reduce((soma, j) => soma + j.pontos, 0);

  return (
    <main>
      <h2>Histórico de jogos</h2>

      {recentes.length === 0 ? (
        <p className="aviso">
          Nenhum jogo registrado ainda. Os pontos atuais das camisas vêm do saldo inicial
          da planilha.
        </p>
      ) : (
        <>
          <p className="resumo-historico">
            {jogos.length} jogo(s) · saldo do site:{' '}
            <strong className={totalPontos < 0 ? 'negativo' : 'positivo'}>
              {totalPontos > 0 ? '+' : ''}
              {formatarNumero(totalPontos)} pontos
            </strong>
          </p>

          <table className="tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>Camisa</th>
                <th>Adversário</th>
                <th>Jogo</th>
                <th>Resultado</th>
                <th>Peso</th>
                <th>Pontos</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {recentes.map((j) => (
                <tr key={j.id}>
                  <td>{formatarData(j.data)}</td>
                  <td>{nomeDa(j.camisaId)}</td>
                  <td>{j.adversario ?? '—'}</td>
                  <td>
                    {ROTULO_TIPO[j.tipo]}
                    {j.classico && <span className="marca-classico"> · clássico</span>}
                  </td>
                  <td>
                    {ROTULO_RESULTADO[j.resultado]}
                    {j.resultado !== 'empate' && (
                      <span className="fase-jogo"> ({ROTULO_FASE[j.fase]})</span>
                    )}
                  </td>
                  <td>{j.peso}</td>
                  <td className={j.pontos < 0 ? 'negativo' : 'positivo'}>
                    {j.pontos > 0 ? '+' : ''}
                    {formatarNumero(j.pontos)}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="excluir"
                      onClick={() => void onExcluir(j.id)}
                      aria-label={`Excluir jogo da camisa ${nomeDa(j.camisaId)}`}
                    >
                      🗑
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <button type="button" onClick={onVoltar}>Voltar ao ranking</button>
    </main>
  );
}