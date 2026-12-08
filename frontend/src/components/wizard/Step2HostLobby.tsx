import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useQuizSession } from '../../contexts/QuizSessionContext';

export const Step2HostLobby: React.FC = () => {
  const {
    codigoSala,
    codigoTV,
    tituloJogo,
    emojiJogo,
    jogadores,
    tvsConectadas,
    iniciarJogo,
  } = useQuizSession();

  const [copied, setCopied] = useState(false);
  const joinUrl = `${window.location.origin}/?sala=${codigoSala}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback silencioso caso clipboard não esteja disponível
    }
  };

  return (
    <div className="card lobby-card">
      <h2>
        {emojiJogo} {tituloJogo}
      </h2>
      <p className="subtitle">Passo 2: Lobby — Compartilhe o acesso com os jogadores</p>

      <div className="share-grid">
        <div className="qr-box">
          <QRCodeSVG value={joinUrl} size={150} />
          <small>Escaneie para entrar</small>
        </div>

        <div className="codes-box">
          <div className="code-badge">
            <span>ID da Sala (Jogadores)</span>
            <div className="code-value-row">
              <strong>{codigoSala}</strong>
              <button
                type="button"
                className="btn-copy-icon"
                onClick={handleCopyLink}
                title="Copiar link da sala"
                aria-label="Copiar link da sala"
              >
                {copied ? '✓' : '📋'}
              </button>
            </div>
            {copied && <small className="copy-feedback">Link copiado!</small>}
          </div>
          <div className="code-badge tv-badge">
            <span>Código para TV (Modo_TV)</span>
            <strong>{codigoTV}</strong>
          </div>
        </div>
      </div>

      <button
        className="btn-primary btn-start"
        onClick={iniciarJogo}
        disabled={jogadores.length === 0}
      >
        🚀 Start Game ({jogadores.length} {jogadores.length === 1 ? 'jogador' : 'jogadores'})
      </button>

      <div className="waiting-list">
        <h3>Usuários ({jogadores.length})</h3>
        {jogadores.length === 0 ? (
          <p className="empty-state">Aguardando jogadores entrarem...</p>
        ) : (
          <ul className="player-chips">
            {jogadores.map((j) => (
              <li key={j.playerId} className="player-chip">
                👤 {j.apelido}
              </li>
            ))}
          </ul>
        )}

        <hr className="lobby-divider" />

        <h3>Modo TV ({tvsConectadas.length})</h3>
        {tvsConectadas.length === 0 ? (
          <p className="empty-state">Nenhuma TV pareada ainda.</p>
        ) : (
          <ul className="player-chips">
            {tvsConectadas.map((tv) => (
              <li key={tv.id} className="player-chip tv-chip">
                📺 {tv.nome}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
