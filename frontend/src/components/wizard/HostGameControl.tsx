import React from 'react';
import { useQuizSession } from '../../contexts/QuizSessionContext';

export const HostGameControl: React.FC = () => {
  const {
    perguntaAtual,
    tempoRestante,
    respostaCorreta,
    fimDeRodada,
    jogoFinalizado,
    ranking,
    proximaPergunta,
    aumentarFonteTV,
    tvFontScale,
  } = useQuizSession();

  return (
    <div className="card">
      <h2>🎮 Controle do Administrador</h2>

      {jogoFinalizado ? (
        <div>
          <h3>🏆 Partida Finalizada!</h3>
          <ol className="ranking-list">
            {ranking.map((r, i) => (
              <li key={r.playerId}>
                <span>#{i + 1} {r.apelido}</span>
                <strong>{r.pontuacaoTotal} pts</strong>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <>
          <div className="game-header">
            <span className="tema-badge">
              {perguntaAtual?.temaRodada || fimDeRodada?.nomeTema}
            </span>
            <span className="timer-badge">⏱ {tempoRestante}s</span>
          </div>

          <p className="question-text">{perguntaAtual?.enunciado}</p>

          <div className="actions-row">
            <button type="button" className="btn-secondary" onClick={aumentarFonteTV}>
              🔍 Aumentar Fonte da TV ({Math.round(tvFontScale * 100)}%)
            </button>

            {(respostaCorreta || fimDeRodada) && (
              <button className="btn-primary" onClick={proximaPergunta}>
                {fimDeRodada ? '➡️ Próxima Rodada / Finalizar' : '➡️ Próxima Pergunta'}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
