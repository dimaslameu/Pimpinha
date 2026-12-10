import React, { useState } from 'react';
import { QuizSessionContext, useQuizSession } from '../../contexts/QuizSessionContext';
import { EMOJI_ANIMATION_PACK } from '../../utils/emojiAnimationPack';
import { TvEmojiReactionModal, TvReactionPayload } from '../tv/TvEmojiReactionModal';
import { HomeScreen } from '../home/HomeScreen';
import { Step1FormatChoice } from '../wizard/Step1FormatChoice';
import { ManualBuilder } from '../wizard/ManualBuilder';
import { TemplateSelector } from '../wizard/TemplateSelector';
import { Step2HostLobby } from '../wizard/Step2HostLobby';
import { HostGameControl } from '../wizard/HostGameControl';
import { PlayerLobby, PlayerGameView } from '../player/PlayerViews';
import { TvWaitingView, TvDashboardView } from '../tv/TvViews';
import {
  BombermanEstadoCliente,
  ForcaAnimacao,
  ForcaEstadoCliente,
  ImpostorEstadoCliente,
  LobbyMensagem,
  TestPageId,
} from '../../types/quiz';

const MOCK_JOGADORES = [
  { playerId: 'p1', apelido: 'Ana', avatar: '🦊' },
  { playerId: 'p2', apelido: 'Bruno', avatar: '🤖' },
  { playerId: 'p3', apelido: 'Carla', avatar: '🐼' },
];

const MOCK_RANKING = [
  { playerId: 'p1', apelido: 'Ana', avatar: '🦊', pontuacaoTotal: 450, pontuacaoRodadaAtual: 200 },
  { playerId: 'p2', apelido: 'Bruno', avatar: '🤖', pontuacaoTotal: 300, pontuacaoRodadaAtual: 100 },
  { playerId: 'p3', apelido: 'Carla', avatar: '🐼', pontuacaoTotal: 150, pontuacaoRodadaAtual: 50 },
];

const MOCK_PERGUNTA = {
  temaRodada: 'Conhecimentos Gerais',
  numeroRodada: 1,
  totalRodadas: 2,
  numeroPergunta: 1,
  totalPerguntas: 3,
  enunciado: 'Qual é o maior oceano do planeta Terra?',
  imagemUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e2/Pacific_Ocean_-_en.png/320px-Pacific_Ocean_-_en.png',
  alternativas: [
    { letra: 'A', texto: 'Oceano Atlântico' },
    { letra: 'B', texto: 'Oceano Índico' },
    { letra: 'C', texto: 'Oceano Pacífico' },
    { letra: 'D', texto: 'Oceano Ártico' },
  ],
  tempoLimite: 20,
  valor: 100,
};

const MOCK_MAPA_BOMBERMAN = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 2, 0, 2, 0, 2, 0, 2, 0, 0, 1],
  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
  [1, 2, 0, 2, 0, 0, 2, 0, 0, 2, 0, 2, 1],
  [1, 0, 1, 2, 1, 0, 1, 0, 1, 2, 1, 0, 1],
  [1, 0, 2, 0, 0, 2, 0, 2, 0, 0, 2, 0, 1],
  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
  [1, 2, 0, 2, 0, 0, 2, 0, 0, 2, 0, 2, 1],
  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
  [1, 0, 0, 2, 0, 2, 0, 2, 0, 2, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

export const TestPageContainer: React.FC = () => {
  const realCtx = useQuizSession();
  const page = realCtx.activeTestPage || 'home';

  const [reaction, setReaction] = useState<TvReactionPayload | null>(null);
  const [forcaAnim, setForcaAnim] = useState<ForcaAnimacao>({
    tipo: 'VEZ',
    jogadorNome: 'Ana',
    mensagem: 'Vez de Ana',
  });
  const [impostorFase, setImpostorFase] = useState<'Discussao' | 'Votacao' | 'Resultado'>('Discussao');
  const [impostorEhMeu, setImpostorEhMeu] = useState(false);
  const [mockLobbyMsgs, setMockLobbyMsgs] = useState<LobbyMensagem[]>([
    { id: 'm1', apelido: 'Ana', avatar: '🦊', texto: 'Bora jogar!!', lado: 'left' },
    { id: 'm2', apelido: 'Bruno', avatar: '🤖', texto: 'Hoje eu ganho 🏆', lado: 'right' },
  ]);

  const simularMsgLobby = (textoCustom?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    const lado: 'left' | 'right' = mockLobbyMsgs.length % 2 === 0 ? 'left' : 'right';
    const nova: LobbyMensagem = {
      id,
      apelido: lado === 'left' ? 'Carla' : 'Ana',
      avatar: lado === 'left' ? '🐼' : '🦊',
      texto: textoCustom || 'Mensagem flutuante de teste!',
      lado,
    };
    setMockLobbyMsgs((prev) => [...prev.slice(-9), nova]);
  };

  const triggerPackAnimation = (tipo: 'acerto' | 'erro', forcedAnimId?: string, label?: string) => {
    setReaction({
      key: `${Date.now()}-${Math.random()}`,
      tipo,
      titulo: label || (tipo === 'acerto' ? 'Ana acertou!' : 'Bruno errou!'),
      subtitulo: 'Teste de animação no Modo Sandbox',
      forcedAnimId,
    });
  };

  const mockForca: ForcaEstadoCliente = {
    ativo: page === 'player-forca' || page === 'tv-forca',
    sugestao: 'Fruta tropical',
    letrasDescobertas: ['M', 'A', null, 'G', 'A'],
    letrasTentadas: ['M', 'A', 'G', 'X'],
    letrasFaltantes: 1,
    podeArriscarPalavra: true,
    vidasIniciais: 5,
    jogadorDaVezId: 'p1',
    jogadorDaVezNome: 'Ana',
    tempoRestanteTurno: 8,
    statusForca: 'EmTurno',
    rodadasNaFila: 1,
    ultimaAnimacao: forcaAnim,
    jogadores: [
      { playerId: 'p1', apelido: 'Ana', avatar: '🦊', vidasRestantes: 4, eliminado: false, naVez: true },
      { playerId: 'p2', apelido: 'Bruno', avatar: '🤖', vidasRestantes: 2, eliminado: false, naVez: false },
      { playerId: 'p3', apelido: 'Carla', avatar: '🐼', vidasRestantes: 0, eliminado: true, naVez: false },
    ],
  };

  const mockImpostor: ImpostorEstadoCliente = {
    ativo: page === 'player-impostor' || page === 'tv-impostor',
    fase: impostorFase,
    tema: 'Animais',
    tempoRestante: 18,
    rodadasNaFila: 0,
    impostorDescoberto: impostorFase === 'Resultado' ? true : null,
    resultadoMensagem: impostorFase === 'Resultado' ? '🎉 Impostor descoberto! Era Carla!' : '',
    impostorReveladoNome: impostorFase === 'Resultado' ? 'Carla' : null,
    palavraRevelada: impostorFase === 'Resultado' ? 'Elefante' : null,
    jogadores: [
      { playerId: 'p1', apelido: 'Ana', avatar: '🦊', jaVotou: true, votosRecebidos: 0 },
      { playerId: 'p2', apelido: 'Bruno', avatar: '🤖', jaVotou: true, votosRecebidos: 1 },
      { playerId: 'p3', apelido: 'Carla', avatar: '🐼', jaVotou: false, votosRecebidos: 2 },
    ],
  };

  const mockBomberman: BombermanEstadoCliente = {
    ativo: page === 'player-bomberman' || page === 'tv-bomberman',
    largura: 13,
    altura: 11,
    tempoRestanteSegundos: 65,
    mapa: MOCK_MAPA_BOMBERMAN,
    jogadores: [
      { playerId: 'p1', apelido: 'Ana', avatar: '🦊', cor: '#38bdf8', x: 1, y: 1, vidas: 3, eliminado: false, alcance: 2, maxBombas: 1 },
      { playerId: 'p2', apelido: 'Bruno', avatar: '🤖', cor: '#f472b6', x: 11, y: 1, vidas: 2, eliminado: false, alcance: 3, maxBombas: 2 },
      { playerId: 'p3', apelido: 'Carla', avatar: '🐼', cor: '#34d399', x: 1, y: 9, vidas: 0, eliminado: true, alcance: 2, maxBombas: 1 },
    ],
    bombas: [{ x: 2, y: 1, ticks: 12 }],
    explosoes: [{ x: 5, y: 3 }, { x: 6, y: 3 }, { x: 4, y: 3 }],
    powerUps: [{ x: 3, y: 5, tipo: 'ALCANCE' }, { x: 9, y: 5, tipo: 'BOMBA' }],
    finalizado: false,
    vencedorNome: null,
    ultimoEventoMensagem: null,
    ultimoEventoTipo: null,
  };

  const mockContextValue = {
    ...realCtx,
    connected: true,
    codigoSala: '482910',
    codigoTV: 'TV-9382',
    tituloJogo: 'Quiz Sandbox Teste',
    emojiJogo: '🧪',
    jogadores: MOCK_JOGADORES,
    tvsConectadas: [{ id: 'tv-1', nome: 'Modo TV #1' }],
    perguntaAtual: MOCK_PERGUNTA,
    tempoRestante: 14,
    respostaCorreta: null,
    respostaSelecionada: null,
    ranking: MOCK_RANKING,
    meuPlayerId: 'p1',
    votantes: ['Ana', 'Bruno'],
    forcaEstado: mockForca,
    impostorEstado: mockImpostor,
    impostorPapel: {
      ehImpostor: impostorEhMeu,
      tema: 'Animais',
      palavraSecreta: impostorEhMeu ? null : 'Elefante',
    },
    bombermanEstado: mockBomberman,
    mensagensLobby: mockLobbyMsgs,
    enviarMensagemLobby: async (txt: string) => simularMsgLobby(txt),
    setScreen: (s: typeof realCtx.screen) => {
      if (s === 'HOME') realCtx.setScreen('HOME');
    },
  };

  const renderTargetPage = (id: TestPageId) => {
    switch (id) {
      case 'home': return <HomeScreen />;
      case 'wizard-step1': return <Step1FormatChoice />;
      case 'wizard-manual': return <ManualBuilder />;
      case 'wizard-templates': return <TemplateSelector />;
      case 'host-lobby': return <Step2HostLobby />;
      case 'host-control': return <HostGameControl />;
      case 'player-lobby': return <PlayerLobby />;
      case 'player-quiz':
      case 'player-forca':
      case 'player-impostor':
      case 'player-bomberman':
        return <PlayerGameView />;
      case 'tv-waiting': return <TvWaitingView />;
      case 'tv-quiz':
      case 'tv-forca':
      case 'tv-impostor':
      case 'tv-bomberman':
        return <TvDashboardView />;
    }
  };

  return (
    <div className="test-page-wrapper">
      <TvEmojiReactionModal reaction={reaction} />

      <div className="test-toolbar">
        <div className="test-toolbar-top">
          <button type="button" className="btn-secondary" onClick={() => realCtx.setScreen('HOME')}>
            ← Voltar para Home
          </button>
          <strong>🧪 Página de Teste: {page}</strong>
        </div>

        <div className="test-anim-controls">
          <span>Testar Modal (Pack 10 Animações):</span>
          <button type="button" className="btn-secondary" onClick={() => triggerPackAnimation('acerto')}>
            🎉 Acerto Aleatório
          </button>
          <button type="button" className="btn-secondary" onClick={() => triggerPackAnimation('erro')}>
            💥 Erro Aleatório
          </button>
          {EMOJI_ANIMATION_PACK.map((item) => (
            <button
              key={item.id}
              type="button"
              className="sandbox-btn"
              onClick={() => triggerPackAnimation(item.tipo, item.id, `${item.label}`)}
            >
              {item.emojis[0]} {item.id}
            </button>
          ))}
        </div>

        {(page === 'tv-forca' || page === 'player-forca') && (
          <div className="test-anim-controls">
            <span>Animações Forca:</span>
            <button type="button" className="sandbox-btn" onClick={() => setForcaAnim({ tipo: 'VEZ', jogadorNome: 'Ana', mensagem: 'Vez de Ana' })}>
              🟢 Vez de Ana
            </button>
            <button type="button" className="sandbox-btn" onClick={() => setForcaAnim({ tipo: 'ERRO', jogadorNome: 'Bruno', mensagem: 'Bruno errou!!' })}>
              🔴 Bruno errou!!
            </button>
            <button type="button" className="sandbox-btn" onClick={() => setForcaAnim({ tipo: 'ELIMINADO', jogadorNome: 'Carla', mensagem: 'Carla foi eliminado!!' })}>
              💀 Carla eliminado!!
            </button>
            <button type="button" className="sandbox-btn" onClick={() => setForcaAnim({ tipo: 'GANHOU', jogadorNome: 'Ana', mensagem: 'Ana ganhou! 🥳🎉😄' })}>
              🏆 Ana ganhou!
            </button>
          </div>
        )}

        {(page === 'tv-impostor' || page === 'player-impostor') && (
          <div className="test-anim-controls">
            <span>Estados Impostor:</span>
            <button type="button" className="sandbox-btn" onClick={() => setImpostorFase('Discussao')}>🗣️ Discussão</button>
            <button type="button" className="sandbox-btn" onClick={() => setImpostorFase('Votacao')}>🗳️ Votação</button>
            <button type="button" className="sandbox-btn" onClick={() => setImpostorFase('Resultado')}>🎭 Resultado</button>
            <button type="button" className="sandbox-btn" onClick={() => setImpostorEhMeu((v) => !v)}>
              {impostorEhMeu ? '🕵️ Papel: Impostor' : '🔑 Papel: Inocente'}
            </button>
          </div>
        )}

        {(page === 'tv-waiting' || page === 'player-lobby') && (
          <div className="test-anim-controls">
            <span>Mensagens Flutuantes Lobby:</span>
            <button type="button" className="sandbox-btn" onClick={() => simularMsgLobby()}>
              💬 Simular Mensagem Flutuante
            </button>
          </div>
        )}
      </div>

      <QuizSessionContext.Provider value={mockContextValue}>
        {renderTargetPage(page)}
      </QuizSessionContext.Provider>
    </div>
  );
};
