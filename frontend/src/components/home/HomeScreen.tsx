import React, { useEffect, useState } from 'react';
import { useQuizSession } from '../../contexts/QuizSessionContext';
import { TestPageId } from '../../types/quiz';
import { PimpinhaIcon } from '../common/PimpinhaSplash';

const AVATARES_PADRAO = ['😀', '🦊', '🐼', '🦁', '🐸', '🤖', '👽', '🦄'];

const SANDBOX_PAGES: { id: TestPageId; label: string }[] = [
  { id: 'home', label: '🏠 Home' },
  { id: 'wizard-step1', label: '1️⃣ Wizard Passo 1' },
  { id: 'wizard-manual', label: '✍️ Criar do Zero' },
  { id: 'wizard-templates', label: '📦 Modelos Prontos' },
  { id: 'host-lobby', label: '📢 Host Lobby' },
  { id: 'host-control', label: '🎮 Host Controle' },
  { id: 'player-lobby', label: '⏳ Jogador Lobby' },
  { id: 'player-quiz', label: '❓ Jogador Quiz' },
  { id: 'player-forca', label: '🪢 Jogador Forca' },
  { id: 'player-impostor', label: '🕵️ Jogador Impostor' },
  { id: 'player-bomberman', label: '💣 Jogador Bomberman' },
  { id: 'tv-waiting', label: '📺 TV Espera' },
  { id: 'tv-quiz', label: '📊 TV Quiz' },
  { id: 'tv-forca', label: '🪢 TV Forca' },
  { id: 'tv-impostor', label: '🕵️ TV Impostor' },
  { id: 'tv-bomberman', label: '💣 TV Bomberman' },
];

const comprimirImagem = (file: File, maxSize = 128, quality = 0.7): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas indisponível'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const HomeScreen: React.FC = () => {
  const { setScreen, entrarNaSala, parearTV, connected, sandboxMode, openTestPage } = useQuizSession();
  const [codigo, setCodigo] = useState('');
  const [apelido, setApelido] = useState('');
  const [avatar, setAvatar] = useState(AVATARES_PADRAO[0]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('sala');
    if (roomParam) setCodigo(roomParam);
  }, []);

  const isTvCode = codigo.trim().toUpperCase().startsWith('TV-');

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await comprimirImagem(file);
      setAvatar(compressed);
    } catch {
      // Ignora arquivo inválido
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codigo.trim()) return;
    if (isTvCode) {
      await parearTV(codigo.trim());
    } else {
      if (!apelido.trim()) return;
      await entrarNaSala(codigo.trim(), apelido.trim(), avatar);
    }
  };

  const isImageAvatar = avatar.startsWith('data:image');

  return (
    <div className="card home-card">
      <div className="brand-header">
        <PimpinhaIcon size={58} />
        <div>
          <h1>Pimpinha Quiz</h1>
          <p className="subtitle" style={{ marginBottom: 0 }}>
            {connected ? '🟢 Conectado em tempo real' : '🟡 Conectando ao servidor...'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="join-form">
        <label>Código da Sala ou Código para TV</label>
        <input
          type="text"
          inputMode="numeric"
          placeholder="Ex: 482910 ou TV-9382"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          required
        />

        {!isTvCode && (
          <>
            <label>Seu Apelido *</label>
            <input
              type="text"
              placeholder="Como quer ser chamado?"
              value={apelido}
              onChange={(e) => setApelido(e.target.value)}
              required
            />

            <label>Escolha seu Avatar ou suba uma foto</label>
            <div className="avatar-selector-row">
              <div className="avatar-preview">
                {isImageAvatar ? (
                  <img src={avatar} alt="Avatar" className="avatar-circle avatar-lg" />
                ) : (
                  <span className="avatar-circle avatar-lg avatar-emoji">{avatar}</span>
                )}
              </div>

              <div className="avatar-options">
                <div className="avatar-picker">
                  {AVATARES_PADRAO.map((av) => (
                    <button
                      key={av}
                      type="button"
                      className={`emoji-btn ${avatar === av ? 'active' : ''}`}
                      onClick={() => setAvatar(av)}
                    >
                      {av}
                    </button>
                  ))}
                </div>
                <label className="btn-upload-avatar">
                  📷 Subir foto
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} hidden />
                </label>
              </div>
            </div>
          </>
        )}

        <button type="submit" className="btn-primary" disabled={!connected}>
          {isTvCode ? '📺 Abrir Modo TV' : '🎮 Entrar na Sala'}
        </button>
      </form>

      <div className="divider">ou</div>

      <button
        type="button"
        className="btn-create-room"
        onClick={() => setScreen('WIZARD_STEP1')}
        disabled={!connected}
      >
        ✨ Criar Sala
      </button>

      {sandboxMode && (
        <div className="sandbox-section">
          <hr className="lobby-divider" />
          <h3>🧪 Modo Sandbox — Páginas de Teste</h3>
          <div className="sandbox-grid">
            {SANDBOX_PAGES.map((p) => (
              <button
                key={p.id}
                type="button"
                className="sandbox-btn"
                onClick={() => openTestPage(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
