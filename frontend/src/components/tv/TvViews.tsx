import React, { useEffect, useMemo, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useQuizSession } from '../../contexts/QuizSessionContext';
import { TvEmojiReactionModal, TvReactionPayload } from './TvEmojiReactionModal';

const getRankClass = (index: number, total: number): string => {
  if (index === 0) return 'rank-gold';
  if (index === total - 1 && total > 1) return 'rank-last';
  if (index === 1) return 'rank-silver';
  if (index === 2) return 'rank-bronze';
  return '';
};

export const TvWaitingView: React.FC = () => {
  const { codigoSala, codigoTV, tituloJogo, emojiJogo, jogadores, mensagensLobby } = useQuizSession();
  const joinUrl = `${window.location.origin}/?sala=${codigoSala}`;

  const msgsLeft = mensagensLobby.filter((m) => m.lado === 'left');
  const msgsRight = mensagensLobby.filter((m) => m.lado === 'right');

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

      <div className="tv-waiting-stage">
        <div className="tv-float-lane" aria-label="Mensagens flutuantes esquerda">
          {msgsLeft.map((m) => (
            <div key={m.id} className="tv-floating-msg">
              {renderAvatar(m.avatar)}
              <div>
                <small>{m.apelido}</small>
                <span>{m.texto}</span>
              </div>
            </div>
          ))}
        </div>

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

        <div className="tv-float-lane" aria-label="Mensagens flutuantes direita">
          {msgsRight.map((m) => (
            <div key={m.id} className="tv-floating-msg">
              {renderAvatar(m.avatar)}
              <div>
                <small>{m.apelido}</small>
                <span>{m.texto}</span>
              </div>
            </div>
          ))}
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

const ForcaSvg: React.FC<{ erros: number }> = ({ erros }) => (
  <svg viewBox="0 0 180 200" className="forca-svg" aria-label="Forca">
    {/* Estrutura */}
    <line x1="20" y1="185" x2="120" y2="185" stroke="#94a3b8" strokeWidth="6" />
    <line x1="50" y1="185" x2="50" y2="20" stroke="#94a3b8" strokeWidth="6" />
    <line x1="50" y1="20" x2="125" y2="20" stroke="#94a3b8" strokeWidth="6" />
    <line x1="125" y1="20" x2="125" y2="42" stroke="#94a3b8" strokeWidth="4" />
    {/* Boneco */}
    {erros >= 1 && <circle cx="125" cy="58" r="16" stroke="#f8fafc" strokeWidth="4" fill="none" />}
    {erros >= 2 && <line x1="125" y1="74" x2="125" y2="122" stroke="#f8fafc" strokeWidth="4" />}
    {erros >= 3 && <line x1="125" y1="86" x2="98" y2="108" stroke="#f8fafc" strokeWidth="4" />}
    {erros >= 4 && <line x1="125" y1="86" x2="152" y2="108" stroke="#f8fafc" strokeWidth="4" />}
    {erros >= 5 && <line x1="125" y1="122" x2="102" y2="156" stroke="#f8fafc" strokeWidth="4" />}
    {erros >= 6 && <line x1="125" y1="122" x2="148" y2="156" stroke="#f8fafc" strokeWidth="4" />}
  </svg>
);

const ForcaTvView: React.FC<{ estado: import('../../types/quiz').ForcaEstadoCliente }> = ({ estado }) => {
  const { tvFontScale } = useQuizSession();
  const forcaEstado = estado;

  const tvStyle = { '--tv-font-scale': tvFontScale } as React.CSSProperties;
  const totalErros = forcaEstado.jogadores.reduce(
    (acc, j) => acc + Math.max(0, forcaEstado.vidasIniciais - j.vidasRestantes),
    0
  );

  const anim = forcaEstado.ultimaAnimacao;
  const animClass = anim
    ? anim.tipo === 'VEZ' || anim.tipo === 'ACERTO'
      ? 'forca-anim-vez'
      : anim.tipo === 'GANHOU'
        ? 'forca-anim-ganhou'
        : 'forca-anim-erro'
    : '';

  const forcaReaction: TvReactionPayload | null = useMemo(() => {
    if (!anim || anim.tipo === 'VEZ') return null;
    const isAcerto = anim.tipo === 'ACERTO' || anim.tipo === 'GANHOU';
    return {
      key: `${anim.tipo}-${anim.mensagem}`,
      tipo: isAcerto ? 'acerto' : 'erro',
      titulo: anim.mensagem,
    };
  }, [anim?.tipo, anim?.mensagem]);

  return (
    <div className="tv-container" style={tvStyle}>
      <TvEmojiReactionModal reaction={forcaReaction} />
      <div className="tv-top-bar">
        <div className={`tv-timer ${forcaEstado.tempoRestanteTurno <= 3 ? 'urgent' : ''}`}>
          ⏱ {forcaEstado.tempoRestanteTurno}s
        </div>
        <header className="tv-top-tema">
          <span>💡 {forcaEstado.sugestao || 'Jogo da Forca'}</span>
        </header>
      </div>

      {anim && (
        <div key={`${anim.tipo}-${anim.mensagem}`} className={`forca-anim-banner ${animClass}`}>
          {anim.mensagem}
        </div>
      )}

      <div className="forca-tv-grid">
        <section className="forca-tv-board">
          <ForcaSvg erros={Math.min(6, totalErros)} />
          <div className="forca-squares-row tv-squares">
            {forcaEstado.letrasDescobertas.map((char, idx) => (
              <div key={idx} className={`forca-square tv-square ${char ? 'revealed' : ''}`}>
                {char || ''}
              </div>
            ))}
          </div>
        </section>

        <aside className="tv-ranking-panel">
          <h3>👥 Jogadores</h3>
          <ul className="tv-ranking-list">
            {forcaEstado.jogadores.map((j) => (
              <li
                key={j.playerId}
                className={j.eliminado ? 'rank-last' : j.naVez ? 'forca-player-active' : ''}
              >
                <span className="rank-player-info">
                  {renderAvatar(j.avatar)} {j.apelido}
                </span>
                <strong>{j.eliminado ? '💀 Eliminado' : `❤️ ${j.vidasRestantes}`}</strong>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
};

const ImpostorTvView: React.FC = () => {
  const { impostorEstado, tvFontScale } = useQuizSession();
  if (!impostorEstado) return null;

  const tvStyle = { '--tv-font-scale': tvFontScale } as React.CSSProperties;

  const reaction: TvReactionPayload | null = useMemo(() => {
    if (impostorEstado.fase !== 'Resultado' || impostorEstado.impostorDescoberto === null) {
      return null;
    }
    return {
      key: `imp-${impostorEstado.resultadoMensagem}`,
      tipo: impostorEstado.impostorDescoberto ? 'acerto' : 'erro',
      titulo: impostorEstado.resultadoMensagem,
      subtitulo: impostorEstado.palavraRevelada
        ? `Palavra secreta: ${impostorEstado.palavraRevelada}`
        : undefined,
    };
  }, [impostorEstado.fase, impostorEstado.impostorDescoberto, impostorEstado.resultadoMensagem]);

  const faseLabel =
    impostorEstado.fase === 'Discussao'
      ? '🗣️ Fase de Discussão'
      : impostorEstado.fase === 'Votacao'
        ? '🗳️ Votação Aberta!'
        : '🎭 Revelação!';

  return (
    <div className="tv-container" style={tvStyle}>
      <TvEmojiReactionModal reaction={reaction} />
      <div className="tv-top-bar">
        <div className={`tv-timer ${impostorEstado.tempoRestante <= 5 ? 'urgent' : ''}`}>
          ⏱ {impostorEstado.tempoRestante}s
        </div>
        <header className="tv-top-tema">
          <span>🕵️ Impostor • Tema: {impostorEstado.tema || 'Geral'}</span>
        </header>
      </div>

      <div className="forca-anim-banner forca-anim-vez" style={{ marginBottom: '1.5rem' }}>
        {impostorEstado.fase === 'Resultado' ? impostorEstado.resultadoMensagem : faseLabel}
      </div>

      <ul className="tv-ranking-list">
        {impostorEstado.jogadores.map((j) => (
          <li key={j.playerId}>
            <span className="rank-player-info">
              {renderAvatar(j.avatar)} {j.apelido}
            </span>
            <strong>
              {impostorEstado.fase === 'Votacao'
                ? j.jaVotou
                  ? '✅ Votou'
                  : '⏳ Pensando...'
                : impostorEstado.fase === 'Resultado'
                  ? `${j.votosRecebidos} voto(s)`
                  : '🗣️ Em jogo'}
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
};

const BombermanTvView: React.FC = () => {
  const { bombermanEstado, tvFontScale } = useQuizSession();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !bombermanEstado) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tile = 44;
    canvas.width = bombermanEstado.largura * tile;
    canvas.height = bombermanEstado.altura * tile;

    // Fundo da arena
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Mapa (0 = chão, 1 = parede fixa, 2 = caixa destrutível)
    for (let y = 0; y < bombermanEstado.altura; y++) {
      for (let x = 0; x < bombermanEstado.largura; x++) {
        const cell = bombermanEstado.mapa[y]?.[x] ?? 0;
        const px = x * tile;
        const py = y * tile;
        if (cell === 1) {
          ctx.fillStyle = '#475569';
          ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
        } else if (cell === 2) {
          ctx.fillStyle = '#b45309';
          ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
          ctx.strokeStyle = '#fbbf24';
          ctx.strokeRect(px + 5, py + 5, tile - 10, tile - 10);
        } else {
          ctx.strokeStyle = '#1e293b';
          ctx.strokeRect(px, py, tile, tile);
        }
      }
    }

    // PowerUps
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of bombermanEstado.powerUps) {
      ctx.fillText(p.tipo === 'ALCANCE' ? '🔥' : '💣', p.x * tile + tile / 2, p.y * tile + tile / 2);
    }

    // Bombas
    for (const b of bombermanEstado.bombas) {
      const pulse = b.ticks % 4 < 2 ? 1.0 : 0.85;
      ctx.save();
      ctx.translate(b.x * tile + tile / 2, b.y * tile + tile / 2);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(0, 0, tile * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText('💣', 0, 0);
      ctx.restore();
    }

    // Explosões
    for (const e of bombermanEstado.explosoes) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.78)';
      ctx.fillRect(e.x * tile + 2, e.y * tile + 2, tile - 4, tile - 4);
      ctx.fillText('💥', e.x * tile + tile / 2, e.y * tile + tile / 2);
    }

    // Jogadores
    for (const j of bombermanEstado.jogadores) {
      if (j.eliminado) continue;
      const cx = j.x * tile + tile / 2;
      const cy = j.y * tile + tile / 2;

      ctx.fillStyle = j.cor;
      ctx.beginPath();
      ctx.arc(cx, cy, tile * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      const emoji = j.avatar && !j.avatar.startsWith('data:image') ? j.avatar : '🧑';
      ctx.font = '22px sans-serif';
      ctx.fillText(emoji, cx, cy);
    }
  }, [bombermanEstado]);

  const reaction: TvReactionPayload | null = useMemo(() => {
    if (!bombermanEstado?.ultimoEventoMensagem || !bombermanEstado.ultimoEventoTipo) return null;
    return {
      key: `bomb-${bombermanEstado.ultimoEventoMensagem}`,
      tipo: bombermanEstado.ultimoEventoTipo,
      titulo: bombermanEstado.ultimoEventoMensagem,
    };
  }, [bombermanEstado?.ultimoEventoMensagem, bombermanEstado?.ultimoEventoTipo]);

  if (!bombermanEstado) return null;
  const tvStyle = { '--tv-font-scale': tvFontScale } as React.CSSProperties;

  return (
    <div className="tv-container bomberman-tv-fullscreen" style={tvStyle}>
      <TvEmojiReactionModal reaction={reaction} />
      <div className="tv-top-bar">
        <div className={`tv-timer ${bombermanEstado.tempoRestanteSegundos <= 10 ? 'urgent' : ''}`}>
          ⏱ {bombermanEstado.tempoRestanteSegundos}s
        </div>
        <header className="tv-top-tema">
          <span>💣 Arena Bomberman</span>
        </header>
      </div>

      <section className="bomberman-canvas-wrap">
        <canvas ref={canvasRef} className="bomberman-canvas" />
      </section>

      <footer className="bomberman-players-row">
        {bombermanEstado.jogadores.map((j) => (
          <div
            key={j.playerId}
            className={`bomberman-player-pill ${j.eliminado ? 'eliminated' : ''}`}
          >
            <span style={{ color: j.cor }}>●</span>
            {renderAvatar(j.avatar)}
            <span>{j.apelido}</span>
            <strong>{j.eliminado ? '💀' : `❤️ ${j.vidas}`}</strong>
          </div>
        ))}
      </footer>
    </div>
  );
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
    forcaEstado,
    forcaPreview,
    impostorEstado,
    bombermanEstado,
    ultimoResultadoQuiz,
  } = useQuizSession();

  const quizReaction: TvReactionPayload | null = useMemo(() => {
    if (!ultimoResultadoQuiz) return null;
    if (ultimoResultadoQuiz.acertaram.length > 0) {
      return {
        key: ultimoResultadoQuiz.key,
        tipo: 'acerto',
        titulo: `Acertaram: ${ultimoResultadoQuiz.acertaram.join(', ')}`,
        subtitulo:
          ultimoResultadoQuiz.erraram.length > 0
            ? `Erraram: ${ultimoResultadoQuiz.erraram.join(', ')}`
            : undefined,
      };
    }
    return {
      key: ultimoResultadoQuiz.key,
      tipo: 'erro',
      titulo: 'Ninguém acertou!',
      subtitulo:
        ultimoResultadoQuiz.erraram.length > 0
          ? `Erraram: ${ultimoResultadoQuiz.erraram.join(', ')}`
          : undefined,
    };
  }, [ultimoResultadoQuiz]);

  const estadoForcaAtivo = forcaEstado?.ativo ? forcaEstado : forcaPreview;
  if (estadoForcaAtivo?.ativo) {
    return <ForcaTvView estado={estadoForcaAtivo} />;
  }

  if (impostorEstado?.ativo) {
    return <ImpostorTvView />;
  }

  if (bombermanEstado?.ativo) {
    return <BombermanTvView />;
  }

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
      <TvEmojiReactionModal reaction={quizReaction} />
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
