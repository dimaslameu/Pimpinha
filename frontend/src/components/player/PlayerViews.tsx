import React, { useEffect, useMemo, useState } from 'react';
import { Joystick } from 'react-joystick-component';
import { useQuizSession } from '../../contexts/QuizSessionContext';
import { ImageModal } from '../common/ImageModal';

const LETRAS_EXIBICAO = ['A', 'B', 'C', 'D', 'E'];

export const PlayerLobby: React.FC = () => {
  const { codigoSala, tituloJogo, emojiJogo, jogadores, enviarMensagemLobby } = useQuizSession();
  const [msg, setMsg] = useState('');

  const handleEnviarMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msg.trim()) return;
    await enviarMensagemLobby(msg.trim());
    setMsg('');
  };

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

      <form onSubmit={handleEnviarMsg} className="lobby-msg-form">
        <label htmlFor="lobby-msg-input">Enviar mensagem para a TV</label>
        <div className="row-inputs">
          <input
            id="lobby-msg-input"
            type="text"
            maxLength={80}
            placeholder="Escreva algo divertido..."
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
          />
          <button type="submit" className="btn-secondary">
            💬 Enviar
          </button>
        </div>
      </form>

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

const ForcaPlayerView: React.FC = () => {
  const { forcaEstado, meuPlayerId, enviarPalpiteForca } = useQuizSession();
  const [letra, setLetra] = useState('');
  const [palavraInteira, setPalavraInteira] = useState('');

  if (!forcaEstado) return null;

  const meuStatus = forcaEstado.jogadores.find((j) => j.playerId === meuPlayerId);
  const minhasVidas = meuStatus?.vidasRestantes ?? 0;
  const eliminado = meuStatus?.eliminado ?? false;
  const minhaVez =
    forcaEstado.jogadorDaVezId === meuPlayerId &&
    !eliminado &&
    forcaEstado.statusForca === 'EmTurno';

  const handleEnviarLetra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!letra.trim() || !minhaVez) return;
    await enviarPalpiteForca(letra.trim()[0]);
    setLetra('');
  };

  const handleEnviarPalavra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!palavraInteira.trim() || !minhaVez || !forcaEstado.podeArriscarPalavra) return;
    await enviarPalpiteForca(palavraInteira.trim());
    setPalavraInteira('');
  };

  return (
    <div className="card forca-player-card">
      <div className="forca-sugestao-top">
        <span>💡 Sugestão:</span>
        <strong>{forcaEstado.sugestao || 'Adivinhe a palavra!'}</strong>
      </div>

      <div className="forca-squares-row">
        {forcaEstado.letrasDescobertas.map((char, idx) => (
          <div key={idx} className={`forca-square ${char ? 'revealed' : ''}`}>
            {char || ''}
          </div>
        ))}
      </div>

      <div className="forca-lives-bar">
        ❤️ Suas Vidas: <strong>{minhasVidas}</strong>
      </div>

      {eliminado ? (
        <div className="validation-error">💀 Você foi eliminado desta rodada da Forca!</div>
      ) : minhaVez ? (
        <div className="forca-turn-box active">
          <div className="forca-turn-header">
            <span>🟢 É A SUA VEZ!</span>
            <span className={`timer-badge ${forcaEstado.tempoRestanteTurno <= 3 ? 'urgent' : ''}`}>
              ⏱ {forcaEstado.tempoRestanteTurno}s
            </span>
          </div>

          <form onSubmit={handleEnviarLetra} className="row-inputs">
            <input
              type="text"
              maxLength={1}
              placeholder="Digite 1 letra"
              value={letra}
              onChange={(e) => setLetra(e.target.value.toUpperCase())}
              required
            />
            <button type="submit" className="btn-primary">
              Enviar Letra
            </button>
          </form>

          {forcaEstado.podeArriscarPalavra && (
            <form onSubmit={handleEnviarPalavra} className="row-inputs" style={{ marginTop: '0.5rem' }}>
              <input
                type="text"
                placeholder="Arriscar palavra inteira (≤ 3 letras faltando)"
                value={palavraInteira}
                onChange={(e) => setPalavraInteira(e.target.value)}
              />
              <button type="submit" className="btn-create-room">
                Arriscar Palavra
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="waiting-banner">
          ⏳ Vez de <strong>{forcaEstado.jogadorDaVezNome}</strong> (⏱ {forcaEstado.tempoRestanteTurno}s)
        </div>
      )}
    </div>
  );
};

const ImpostorPlayerView: React.FC = () => {
  const { impostorEstado, impostorPapel, meuPlayerId, votarImpostor } = useQuizSession();
  if (!impostorEstado) return null;

  const meuStatus = impostorEstado.jogadores.find((j) => j.playerId === meuPlayerId);
  const jaVotei = meuStatus?.jaVotou ?? false;

  return (
    <div className="card">
      <div className="game-header">
        <span className="tema-badge">🕵️ Impostor • {impostorEstado.tema || 'Geral'}</span>
        <span className={`timer-badge ${impostorEstado.tempoRestante <= 5 ? 'urgent' : ''}`}>
          ⏱ {impostorEstado.tempoRestante}s
        </span>
      </div>

      {impostorPapel && (
        <div className={impostorPapel.ehImpostor ? 'validation-error' : 'forca-turn-box active'}>
          {impostorPapel.ehImpostor ? (
            <>
              <h3>🕵️ VOCÊ É O IMPOSTOR!</h3>
              <p>Tema: <strong>{impostorPapel.tema || 'Geral'}</strong> — Disfarce e descubra a palavra!</p>
            </>
          ) : (
            <>
              <h3>🔑 Palavra Secreta: {impostorPapel.palavraSecreta}</h3>
              <p>Tema: <strong>{impostorPapel.tema || 'Geral'}</strong> — Dê pistas sem entregar para o impostor!</p>
            </>
          )}
        </div>
      )}

      {impostorEstado.fase === 'Discussao' && (
        <div className="waiting-banner">
          🗣️ Fase de Discussão! Conversem e dêem pistas sobre a palavra.
        </div>
      )}

      {impostorEstado.fase === 'Votacao' && (
        <div style={{ marginTop: '1rem' }}>
          <h3>🗳️ Quem é o Impostor?</h3>
          {jaVotei ? (
            <div className="waiting-banner">✅ Seu voto foi registrado! Aguardando os demais...</div>
          ) : (
            <div className="alternatives-list">
              {impostorEstado.jogadores
                .filter((j) => j.playerId !== meuPlayerId)
                .map((j) => (
                  <button
                    key={j.playerId}
                    type="button"
                    className="alt-btn"
                    onClick={() => votarImpostor(j.playerId)}
                  >
                    <span>👤 {j.apelido}</span>
                  </button>
                ))}
            </div>
          )}
        </div>
      )}

      {impostorEstado.fase === 'Resultado' && (
        <div className="waiting-banner" style={{ marginTop: '1rem' }}>
          <strong>{impostorEstado.resultadoMensagem}</strong>
          {impostorEstado.palavraRevelada && (
            <p>Palavra secreta: <strong>{impostorEstado.palavraRevelada}</strong></p>
          )}
        </div>
      )}
    </div>
  );
};

const BombermanPlayerView: React.FC = () => {
  const { bombermanEstado, meuPlayerId, enviarAcaoBomberman } = useQuizSession();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') { e.preventDefault(); enviarAcaoBomberman('UP'); }
      else if (key === 'arrowdown' || key === 's') { e.preventDefault(); enviarAcaoBomberman('DOWN'); }
      else if (key === 'arrowleft' || key === 'a') { e.preventDefault(); enviarAcaoBomberman('LEFT'); }
      else if (key === 'arrowright' || key === 'd') { e.preventDefault(); enviarAcaoBomberman('RIGHT'); }
      else if (key === ' ' || key === 'enter') { e.preventDefault(); enviarAcaoBomberman('BOMB'); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enviarAcaoBomberman]);

  if (!bombermanEstado) return null;

  const meu = bombermanEstado.jogadores.find((j) => j.playerId === meuPlayerId);

  return (
    <div className="card">
      <div className="game-header">
        <span className="tema-badge">💣 Arena Bomberman</span>
        <span className={`timer-badge ${bombermanEstado.tempoRestanteSegundos <= 10 ? 'urgent' : ''}`}>
          ⏱ {bombermanEstado.tempoRestanteSegundos}s
        </span>
      </div>

      {meu && (
        <div className="forca-lives-bar">
          <span style={{ color: meu.cor }}>●</span> ❤️ Vidas: <strong>{meu.vidas}</strong> • 🔥 Alcance: <strong>{meu.alcance}</strong> • 💣 Bombas: <strong>{meu.maxBombas}</strong>
        </div>
      )}

      {bombermanEstado.finalizado ? (
        <div className="waiting-banner">
          {bombermanEstado.vencedorNome
            ? `🏆 ${bombermanEstado.vencedorNome} venceu!`
            : '💥 Fim da Arena Bomberman!'}
        </div>
      ) : meu?.eliminado ? (
        <div className="validation-error">💀 Você foi eliminado! Assista à batalha na TV.</div>
      ) : (
        <div className="gamepad-container">
          <div className="joystick-wrap">
            <Joystick
              size={130}
              sticky={false}
              baseColor="#0f172a"
              stickColor="#38bdf8"
              throttle={140}
              move={(e) => {
                if (e.direction === 'FORWARD') enviarAcaoBomberman('UP');
                else if (e.direction === 'BACKWARD') enviarAcaoBomberman('DOWN');
                else if (e.direction === 'LEFT') enviarAcaoBomberman('LEFT');
                else if (e.direction === 'RIGHT') enviarAcaoBomberman('RIGHT');
              }}
            />
          </div>

          <button
            type="button"
            className="btn-bomb"
            onClick={() => enviarAcaoBomberman('BOMB')}
            aria-label="Soltar bomba"
            title="Soltar bomba"
          >
            💣
          </button>
        </div>
      )}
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
    forcaEstado,
    impostorEstado,
    bombermanEstado,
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

  if (forcaEstado?.ativo) {
    return <ForcaPlayerView />;
  }

  if (impostorEstado?.ativo) {
    return <ImpostorPlayerView />;
  }

  if (bombermanEstado?.ativo) {
    return <BombermanPlayerView />;
  }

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
