import { useState } from 'react';
import type { FormEvent } from 'react';
import { faseEhRelevante, pesoDoJogo, pontosDoJogo } from '../domain/pontuacao';
import type { Camisa, Fase, NovoJogo, Resultado, TipoJogo } from '../domain/types';
import { formatarNumero } from '../lib/formato';

interface Props {
  camisas: Camisa[];
  onSalvar: (dados: NovoJogo) => Promise<void>;
  onCancelar: () => void;
}

const ROTULO_FASE: Record<Fase, string> = {
  normal: 'tempo normal',
  prorrogacao: 'prorrogação',
  penaltis: 'pênaltis',
};

const ROTULO_RESULTADO: Record<Resultado, string> = {
  vitoria: 'Vitória',
  empate: 'Empate',
  derrota: 'Derrota',
};

export function FormJogo({ camisas, onSalvar, onCancelar }: Props) {
  const [camisaId, setCamisaId] = useState(camisas[0]?.id ?? '');
  const [classico, setClassico] = useState(false);
  const [tipo, setTipo] = useState<TipoJogo>('normal');
  const [resultado, setResultado] = useState<Resultado>('vitoria');
  const [fase, setFase] = useState<Fase>('normal');
  const [adversario, setAdversario] = useState('');
  const [data, setData] = useState('');
  const [enviando, setEnviando] = useState(false);

  const faseVisivel = faseEhRelevante(resultado);
  const peso = pesoDoJogo(tipo, classico);
  const pontos = pontosDoJogo(resultado, faseVisivel ? fase : 'normal', tipo, classico);
  const base = pontos / peso;

  const rotuloPeso =
    tipo === 'normal'
      ? classico
        ? 'clássico (peso 2)'
        : 'jogo normal (peso 1)'
      : classico
        ? `clássico + ${tipo} (peso ${peso})`
        : `${tipo} (peso ${peso})`;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!camisaId) return;
    setEnviando(true);
    try {
      await onSalvar({
        camisaId,
        adversario: adversario.trim() || undefined,
        data: data || undefined,
        classico,
        tipo,
        resultado,
        fase: faseVisivel ? fase : 'normal',
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="painel" onSubmit={(e) => void enviar(e)}>
      <h2>Registrar jogo</h2>

      <label htmlFor="campo-camisa">Camisa usada</label>
      <select
        id="campo-camisa"
        value={camisaId}
        onChange={(e) => setCamisaId(e.target.value)}
      >
        {camisas.map((c) => (
          <option key={c.id} value={c.id}>{c.nome}</option>
        ))}
      </select>

      <fieldset>
        <legend>Clássico?</legend>
        <label className="inline" htmlFor="classico-nao">
          <input
            id="classico-nao"
            type="radio"
            name="classico"
            value="nao"
            checked={!classico}
            onChange={() => setClassico(false)}
          />
          Não
        </label>
        <label className="inline" htmlFor="classico-sim">
          <input
            id="classico-sim"
            type="radio"
            name="classico"
            value="sim"
            checked={classico}
            onChange={() => setClassico(true)}
          />
          Sim
        </label>
      </fieldset>

      <label htmlFor="campo-tipo">Tipo de jogo</label>
      <select
        id="campo-tipo"
        value={tipo}
        onChange={(e) => setTipo(e.target.value as TipoJogo)}
      >
        <option value="normal">Normal</option>
        <option value="mata-mata">Mata-mata</option>
        <option value="final">Final</option>
      </select>

      <label htmlFor="campo-resultado">Resultado</label>
      <select
        id="campo-resultado"
        value={resultado}
        onChange={(e) => setResultado(e.target.value as Resultado)}
      >
        <option value="vitoria">Vitória</option>
        <option value="empate">Empate</option>
        <option value="derrota">Derrota</option>
      </select>

      {faseVisivel && (
        <>
          <label htmlFor="campo-fase">Fase do jogo</label>
          <select
            id="campo-fase"
            value={fase}
            onChange={(e) => setFase(e.target.value as Fase)}
          >
            <option value="normal">Tempo normal</option>
            <option value="prorrogacao">Prorrogação</option>
            <option value="penaltis">Pênaltis</option>
          </select>
        </>
      )}

      <p className="preview">
        {ROTULO_RESULTADO[resultado]}
        {faseVisivel ? ` ${ROTULO_FASE[fase]}` : ''} · {rotuloPeso}:{' '}
        {formatarNumero(base)} × {peso} ={' '}
        <strong className={pontos < 0 ? 'negativo' : ''}>
          {formatarNumero(pontos)} pontos
        </strong>
      </p>

      {resultado === 'derrota' && (
        <p className="nota">
          Derrota desconta os mesmos pontos que uma vitória renderia, conforme peso e fase.
        </p>
      )}

      <label htmlFor="campo-adversario">Adversário (opcional)</label>
      <input
        id="campo-adversario"
        value={adversario}
        onChange={(e) => setAdversario(e.target.value)}
        placeholder="Vasco"
      />

      <label htmlFor="campo-data">Data (opcional)</label>
      <input
        id="campo-data"
        type="date"
        value={data}
        onChange={(e) => setData(e.target.value)}
      />

      <div className="acoes">
        <button type="submit" className="principal" disabled={enviando || !camisaId}>
          {enviando ? 'Salvando…' : 'Salvar jogo'}
        </button>
        <button type="button" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}