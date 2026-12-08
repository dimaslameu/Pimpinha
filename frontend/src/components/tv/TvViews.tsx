import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useQuizSession } from '../../contexts/QuizSessionContext';

const getRankClass = (index: number, total: number): string => {
  if (index === 0) return 'rank-gold';
  if (index === total - 1 && total > 1) return 'rank-last';
  if (index === 1) return 'rank-silver';
  if (index === 2) return 'rank-bronze';
  return '';
};

export const TvWaitingView: React.FC = () => {
  const { codigoSala, codigoTV, tituloJogo, emojiJogo, jogadores } = useQuizSession();
  const joinUrl = `${window.location.origin}/?sala=${codigoSala}`;

  return (
    <div className="tv-container">
      <header className="tv-header tv-header-centered">
        <h1>
          {emojiJogo} {tituloJogo}
        </h1>
        <div className="tv-codes">
          <span>TV: <strong>{codigoTV}</strong></span>
        </div>
      </header>

      <div className="tv-waiting-share">
        <div className="qr-box tv-qr-box">
          <QRCodeSVG value={joinUrl} size={200} />
          <small>Escaneie para entrar</small>
        </div>
        <div className="tv-room-id-hero">
          <span>ID DA SALA</span>
          <strong>{codigoSala}</strong>
        </div>
      </div>

      <main className="tv-waiting-main">
        <h2>Sala de Espera ({jogadores.length} jogadores)</h2>
        {jogadores.length === 0 ? (
          <p className="empty-state">Aguardando jogadores entrarem...</p>
        ) : (
          <ul className="tv-player-grid">
            {jogadores.map((j) => (
              <li key={j.playerId} className="tv-player-card">
                {renderAvatar(j.avatar)} {j.apelido}
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
};

const renderAvatar = (avatar?: string) => {
  if (avatar && avatar.startsWith('data:image')) {
    return <img src={avatar} alt="Avatar" className="avatar-circle" />;
  }
  return <span className="avatar-circle avatar-emoji">{avatar || '😀'}</span>;
};

export const TvDashboardView: React.FC = () => {
  const {
    perguntaAtual,
    tempoRestante,
    respostaCorreta,
    ranking,
    fimDeRodada,
    jogoFinalizado,
    tvFontScale,
    votantes,
  } = useQuizSession();

  const tvStyle = { '--tv-font-scale': tvFontScale } as React.CSSProperties;

  if (jogoFinalizado) {
    return (
      <div className="tv-container" style={tvStyle}>
        <header className="tv-header tv-header-centered">
          <h1>🏆 Pódio Final</h1>
        </header>
        <ol className="tv-ranking-list">
          {ranking.map((r, i) => (
            <li key={r.playerId} className={getRankClass(i, ranking.length)}>
              <span className="rank-player-info">
                #{i + 1} {renderAvatar(r.avatar)} {r.apelido}
              </span>
              <strong>{r.pontuacaoTotal} pts</strong>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  const percentualTempo =
    perguntaAtual && perguntaAtual.tempoLimite > 0
      ? Math.max(0, Math.min(100, (tempoRestante / perguntaAtual.tempoLimite) * 100))
      : 0;

  const progressColorClass =
    percentualTempo > 50
      ? 'progress-green'
      : percentualTempo > 30
        ? 'progress-yellow'
        : 'progress-red';

  return (
    <div className="tv-container" style={tvStyle}>
      <div className="tv-top-bar">
        {!fimDeRodada && (
          <div className={`tv-timer ${tempoRestante <= 5 ? 'urgent' : ''}`}>
            ⏱ {tempoRestante}s
          </div>
        )}
        <header className="tv-top-tema">
          <span>{perguntaAtual?.temaRodada || fimDeRodada?.nomeTema || 'Quiz'}</span>
        </header>
      </div>

      {fimDeRodada ? (
        <div className="tv-round-winner">
          <h2>🎉 Fim da Rodada: {fimDeRodada.nomeTema}</h2>
          {fimDeRodada.vencedorRodada && (
            <div className="winner-highlight">
              🏅 Vencedor da Rodada: <strong>{fimDeRodada.vencedorRodada.apelido}</strong>
            </div>
          )}
        </div>
      ) : (
        <div className="tv-grid">
          <section className="tv-question-panel">
            <h2 className="tv-question-text">{perguntaAtual?.enunciado}</h2>

            {perguntaAtual?.imagemUrl && (
              <img
                src={perguntaAtual.imagemUrl}
                alt="Imagem da pergunta"
                className="tv-question-image"
              />
            )}

            {perguntaAtual && (
              <div className="tv-alternatives-grid">
                {perguntaAtual.alternativas.map((alt) => {
                  const isCorrect = respostaCorreta === alt.letra;
                  return (
                    <div
                      key={alt.letra}
                      className={`tv-alt-item ${isCorrect ? 'correct' : ''}`}
                    >
                      <span className="alt-letter">{alt.letra}</span>
                      <span>{alt.texto}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {votantes.length > 0 && (
              <div className="tv-voters-toast">
                ✅ Já votaram: {votantes.join(', ')}
              </div>
            )}
          </section>

          <aside className="tv-ranking-panel">
            <h3>📊 Ranking</h3>
            <ol className="tv-ranking-list">
              {ranking.map((r, i) => (
                <li key={r.playerId} className={getRankClass(i, ranking.length)}>
                  <span className="rank-player-info">
                    #{i + 1} {renderAvatar(r.avatar)} {r.apelido}
                  </span>
                  <strong>{r.pontuacaoTotal} pts</strong>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}

      {!fimDeRodada && (
        <div className="tv-progress-track">
          <div
            className={`tv-progress-fill ${progressColorClass}`}
            style={{ width: `${percentualTempo}%` }}
          />
        </div>
      )}
    </div>
  );
};
