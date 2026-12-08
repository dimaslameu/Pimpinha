import React, { useMemo, useState } from 'react';
import { useQuizSession } from '../../contexts/QuizSessionContext';
import { ImageModal } from '../common/ImageModal';

const LETRAS_EXIBICAO = ['A', 'B', 'C', 'D', 'E'];

export const PlayerLobby: React.FC = () => {
  const { codigoSala, tituloJogo, emojiJogo, jogadores } = useQuizSession();

  return (
    <div className="card">
      <h2>
        {emojiJogo} {tituloJogo}
      </h2>
      <p className="subtitle">Sala: <strong>{codigoSala}</strong></p>
      <div className="waiting-banner">⏳ Aguardando o administrador iniciar a partida...</div>

      <div className="player-leave-warning">
        ⚠️ NÃO SAIA DA PÁGINA, SENÃO SERÁ DESCONECTADO DO JOGO!
      </div>

      <div className="waiting-list">
        <h3>Jogadores na Sala ({jogadores.length})</h3>
        <ul className="player-chips">
          {jogadores.map((j) => (
            <li key={j.playerId} className="player-chip">
              👤 {j.apelido}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export const PlayerGameView: React.FC = () => {
  const {
    perguntaAtual,
    tempoRestante,
    respostaCorreta,
    respostaSelecionada,
    enviarResposta,
    fimDeRodada,
    jogoFinalizado,
    ranking,
  } = useQuizSession();

  const [modalOpen, setModalOpen] = useState(false);

  const alternativasEmbaralhadas = useMemo(() => {
    if (!perguntaAtual) return [];
    const copy = [...perguntaAtual.alternativas];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [perguntaAtual?.numeroRodada, perguntaAtual?.numeroPergunta]);

  if (jogoFinalizado) {
    return (
      <div className="card">
        <h2>🏆 Fim de Jogo!</h2>
        <ol className="ranking-list">
          {ranking.map((r, i) => (
            <li key={r.playerId}>
              <span>#{i + 1} {r.apelido}</span>
              <strong>{r.pontuacaoTotal} pts</strong>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (fimDeRodada) {
    return (
      <div className="card">
        <h2>🎉 Fim da Rodada: {fimDeRodada.nomeTema}</h2>
        {fimDeRodada.vencedorRodada && (
          <p className="winner-banner">
            🏅 Vencedor da Rodada: <strong>{fimDeRodada.vencedorRodada.apelido}</strong>
          </p>
        )}
        <p className="subtitle">Aguardando próxima rodada...</p>
      </div>
    );
  }

  if (!perguntaAtual) {
    return <div className="card"><p>Carregando pergunta...</p></div>;
  }

  return (
    <div className="card player-game-card">
      <div className="game-header">
        <span className="tema-badge">{perguntaAtual.temaRodada}</span>
        <span className={`timer-badge ${tempoRestante <= 5 ? 'urgent' : ''}`}>
          ⏱ {tempoRestante}s
        </span>
      </div>

      <p className="question-meta">
        Pergunta {perguntaAtual.numeroPergunta} de {perguntaAtual.totalPerguntas} • {perguntaAtual.valor} pts
      </p>
      <h2 className="question-text">{perguntaAtual.enunciado}</h2>

      {perguntaAtual.imagemUrl && (
        <div className="question-image-wrapper">
          <img
            src={perguntaAtual.imagemUrl}
            alt="Imagem da pergunta (clique para ampliar)"
            className="question-thumbnail"
            onClick={() => setModalOpen(true)}
          />
          <small>🔍 Clique na imagem para ampliar</small>
        </div>
      )}

      <div className="alternatives-list">
        {alternativasEmbaralhadas.map((alt, idx) => {
          const isSelected = respostaSelecionada === alt.letra;
          const isCorrect = respostaCorreta === alt.letra;
          const isWrong = respostaCorreta && isSelected && !isCorrect;

          let cls = 'alt-btn';
          if (isSelected) cls += ' selected';
          if (isCorrect) cls += ' correct';
          if (isWrong) cls += ' wrong';

          return (
            <button
              key={alt.letra}
              className={cls}
              disabled={!!respostaSelecionada || tempoRestante <= 0}
              onClick={() => enviarResposta(alt.letra)}
            >
              <span className="alt-letter">{LETRAS_EXIBICAO[idx] ?? alt.letra}</span>
              <span>{alt.texto}</span>
            </button>
          );
        })}
      </div>

      {modalOpen && perguntaAtual.imagemUrl && (
        <ImageModal imageUrl={perguntaAtual.imagemUrl} onClose={() => setModalOpen(false)} />
      )}
    </div>
  );
};
