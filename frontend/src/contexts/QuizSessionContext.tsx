import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import {
  AppScreen,
  BombermanEstadoCliente,
  ForcaEstadoCliente,
  ImpostorEstadoCliente,
  ImpostorPapelPrivado,
  JogadorInfo,
  JogoPronto,
  LobbyMensagem,
  PerguntaAtiva,
  RankingItem,
  Rodada,
  TestPageId,
} from '../types/quiz';

const API_BASE = import.meta.env.VITE_API_URL || '';

interface FimDeRodadaInfo {
  nomeTema: string;
  vencedorRodada: { playerId: string; apelido: string } | null;
  rankingGeral: RankingItem[];
}

interface QuizSessionContextType {
  screen: AppScreen;
  setScreen: (s: AppScreen) => void;
  connected: boolean;
  error: string | null;
  clearError: () => void;
  codigoSala: string;
  codigoTV: string;
  tituloJogo: string;
  emojiJogo: string;
  jogadores: JogadorInfo[];
  perguntaAtual: PerguntaAtiva | null;
  tempoRestante: number;
  respostaCorreta: string | null;
  respostaSelecionada: string | null;
  ranking: RankingItem[];
  fimDeRodada: FimDeRodadaInfo | null;
  jogoFinalizado: boolean;
  tvFontScale: number;
  votantes: string[];
  tvsConectadas: { id: string; nome: string }[];
  templateEmEdicao: JogoPronto | null;
  setTemplateEmEdicao: (t: JogoPronto | null) => void;
  meuPlayerId: string;
  avancoAutomatico: boolean;
  forcaEstado: ForcaEstadoCliente | null;
  forcaPreview: ForcaEstadoCliente | null;
  forcaAgendada: boolean;
  forcaFilaCount: number;
  impostorEstado: ImpostorEstadoCliente | null;
  impostorPapel: ImpostorPapelPrivado | null;
  impostorAgendado: boolean;
  impostorFilaCount: number;
  bombermanEstado: BombermanEstadoCliente | null;
  bombermanAgendado: boolean;
  ultimoResultadoQuiz: { acertaram: string[]; erraram: string[]; key: number } | null;
  sandboxMode: boolean;
  activeTestPage: TestPageId | null;
  mensagensLobby: LobbyMensagem[];
  openTestPage: (id: TestPageId) => void;
  enviarMensagemLobby: (mensagem: string) => Promise<void>;
  criarSala: (titulo: string, emoji: string, tempoLimite: number, rodadas: Rodada[]) => Promise<void>;
  entrarNaSala: (codigo: string, apelido: string, avatar: string) => Promise<void>;
  parearTV: (codigoTV: string) => Promise<void>;
  iniciarJogo: () => Promise<void>;
  enviarResposta: (alternativa: string) => Promise<void>;
  proximaPergunta: () => Promise<void>;
  aumentarFonteTV: () => Promise<void>;
  configurarAvancoAutomatico: (automatico: boolean) => Promise<void>;
  adicionarRodadaForca: (sugestao: string, palavra: string, vidas: number, tempoTurno: number, comecar: boolean) => Promise<void>;
  enviarPreviewForcaTV: (sugestao: string, palavra: string, vidas: number, tempoTurno: number, ativo: boolean) => Promise<void>;
  enviarPalpiteForca: (palpite: string) => Promise<void>;
  encerrarSubJogoForca: () => Promise<void>;
  adicionarRodadaImpostor: (tema: string, palavraSecreta: string, tempoDiscussao: number, tempoVotacao: number, comecar: boolean) => Promise<void>;
  avancarFaseImpostor: () => Promise<void>;
  votarImpostor: (alvoPlayerId: string) => Promise<void>;
  encerrarSubJogoImpostor: () => Promise<void>;
  iniciarOuAgendarBomberman: (duracaoSegundos: number, vidas: number, comecar: boolean) => Promise<void>;
  enviarAcaoBomberman: (acao: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'BOMB') => Promise<void>;
  encerrarSubJogoBomberman: () => Promise<void>;
}

export const QuizSessionContext = createContext<QuizSessionContextType | null>(null);

export const QuizSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<AppScreen>('HOME');
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [codigoSala, setCodigoSala] = useState('');
  const [codigoTV, setCodigoTV] = useState('');
  const [tituloJogo, setTituloJogo] = useState('');
  const [emojiJogo, setEmojiJogo] = useState('🎯');
  const [jogadores, setJogadores] = useState<JogadorInfo[]>([]);

  const [perguntaAtual, setPerguntaAtual] = useState<PerguntaAtiva | null>(null);
  const [tempoRestante, setTempoRestante] = useState(0);
  const [respostaCorreta, setRespostaCorreta] = useState<string | null>(null);
  const [respostaSelecionada, setRespostaSelecionada] = useState<string | null>(null);
  const [ranking, setRanking] = useState<RankingItem[]>([]);
  const [fimDeRodada, setFimDeRodada] = useState<FimDeRodadaInfo | null>(null);
  const [jogoFinalizado, setJogoFinalizado] = useState(false);
  const [tvFontScale, setTvFontScale] = useState(1);
  const [votantes, setVotantes] = useState<string[]>([]);
  const [tvsConectadas, setTvsConectadas] = useState<{ id: string; nome: string }[]>([]);
  const [templateEmEdicao, setTemplateEmEdicao] = useState<JogoPronto | null>(null);
  const [meuPlayerId, setMeuPlayerId] = useState('');
  const [avancoAutomatico, setAvancoAutomatico] = useState(false);
  const [forcaEstado, setForcaEstado] = useState<ForcaEstadoCliente | null>(null);
  const [forcaPreview, setForcaPreview] = useState<ForcaEstadoCliente | null>(null);
  const [forcaAgendada, setForcaAgendada] = useState(false);
  const [forcaFilaCount, setForcaFilaCount] = useState(0);
  const [impostorEstado, setImpostorEstado] = useState<ImpostorEstadoCliente | null>(null);
  const [impostorPapel, setImpostorPapel] = useState<ImpostorPapelPrivado | null>(null);
  const [impostorAgendado, setImpostorAgendado] = useState(false);
  const [impostorFilaCount, setImpostorFilaCount] = useState(0);
  const [bombermanEstado, setBombermanEstado] = useState<BombermanEstadoCliente | null>(null);
  const [bombermanAgendado, setBombermanAgendado] = useState(false);
  const [sandboxMode, setSandboxMode] = useState(false);
  const [activeTestPage, setActiveTestPage] = useState<TestPageId | null>(null);
  const [mensagensLobby, setMensagensLobby] = useState<LobbyMensagem[]>([]);
  const ladoMsgRef = useRef<'left' | 'right'>('left');
  const [ultimoResultadoQuiz, setUltimoResultadoQuiz] = useState<{
    acertaram: string[];
    erraram: string[];
    key: number;
  } | null>(null);

  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const roleRef = useRef<'HOST' | 'PLAYER' | 'TV' | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/config`)
      .then((r) => (r.ok ? r.json() : { sandbox: false }))
      .then((data: { sandbox?: boolean }) => setSandboxMode(!!data.sandbox))
      .catch(() => setSandboxMode(false));
  }, []);

  useEffect(() => {
    const conn = new signalR.HubConnectionBuilder()
      .withUrl(`${API_BASE}/quizHub`)
      .withAutomaticReconnect()
      .build();

    conn.on('JogadorEntrou', (data: { jogadores: JogadorInfo[] }) => {
      setJogadores(data.jogadores);
    });

    conn.on('JogoIniciado', () => {
      if (roleRef.current === 'PLAYER') setScreen('PLAYER_GAME');
      if (roleRef.current === 'TV') setScreen('TV_DASHBOARD');
      if (roleRef.current === 'HOST') setScreen('HOST_GAME');
    });

    conn.on('NovaPergunta', (data: PerguntaAtiva) => {
      setPerguntaAtual(data);
      setTempoRestante(data.tempoLimite);
      setRespostaCorreta(null);
      setRespostaSelecionada(null);
      setFimDeRodada(null);
      setVotantes([]);
      setUltimoResultadoQuiz(null);
    });

    conn.on('TimerAtualizado', (data: { segundosRestantes: number }) => {
      setTempoRestante(data.segundosRestantes);
    });

    conn.on(
      'TempoEsgotado',
      (data: {
        respostaCorreta: string;
        rankingAtual: RankingItem[];
        acertaram?: string[];
        erraram?: string[];
      }) => {
        setRespostaCorreta(data.respostaCorreta);
        setRanking(data.rankingAtual);
        setUltimoResultadoQuiz({
          acertaram: data.acertaram ?? [],
          erraram: data.erraram ?? [],
          key: Date.now(),
        });
      }
    );

    conn.on('FimDeRodada', (data: FimDeRodadaInfo) => {
      setFimDeRodada(data);
      setRanking(data.rankingGeral);
    });

    conn.on('JogoFinalizado', (data: { rankingFinal: RankingItem[] }) => {
      setRanking(data.rankingFinal);
      setJogoFinalizado(true);
    });

    conn.on('FonteTVAtualizada', (data: { escala: number }) => {
      setTvFontScale(data.escala);
    });

    conn.on('JogadorVotou', (data: { apelido: string }) => {
      setVotantes((prev) => (prev.includes(data.apelido) ? prev : [...prev, data.apelido]));
    });

    conn.on('TVsAtualizadas', (data: { tvs: { id: string; nome: string }[] }) => {
      setTvsConectadas(data.tvs);
    });

    conn.on('AvancoAutomaticoAtualizado', (data: { automatico: boolean }) => {
      setAvancoAutomatico(data.automatico);
    });

    conn.on('ForcaAgendada', (data: { rodadasNaFila: number; agendada: boolean }) => {
      setForcaFilaCount(data.rodadasNaFila);
      if (data.agendada) setForcaAgendada(true);
    });

    conn.on('ForcaEstadoAtualizado', (data: ForcaEstadoCliente) => {
      setForcaEstado(data);
      setForcaPreview(null);
      setForcaAgendada(false);
      setForcaFilaCount(data.rodadasNaFila);
    });

    conn.on('ForcaPreviewAtualizado', (data: ForcaEstadoCliente | null) => {
      setForcaPreview(data);
    });

    conn.on('ForcaEncerrada', () => {
      setForcaEstado(null);
      setForcaAgendada(false);
      setForcaFilaCount(0);
    });

    conn.on('ImpostorAgendado', (data: { rodadasNaFila: number; agendada: boolean }) => {
      setImpostorFilaCount(data.rodadasNaFila);
      if (data.agendada) setImpostorAgendado(true);
    });

    conn.on('ImpostorPapelPrivado', (data: ImpostorPapelPrivado) => {
      setImpostorPapel(data);
    });

    conn.on('ImpostorEstadoAtualizado', (data: ImpostorEstadoCliente) => {
      setImpostorEstado(data);
      setImpostorAgendado(false);
      setImpostorFilaCount(data.rodadasNaFila);
    });

    conn.on('ImpostorEncerrado', () => {
      setImpostorEstado(null);
      setImpostorPapel(null);
      setImpostorAgendado(false);
      setImpostorFilaCount(0);
    });

    conn.on('BombermanAgendado', (data: { agendada: boolean }) => {
      if (data.agendada) setBombermanAgendado(true);
    });

    conn.on('BombermanEstadoAtualizado', (data: BombermanEstadoCliente) => {
      setBombermanEstado(data);
      setBombermanAgendado(false);
    });

    conn.on('BombermanEncerrado', () => {
      setBombermanEstado(null);
      setBombermanAgendado(false);
    });

    conn.on('MensagemLobbyRecebida', (data: { id: string; apelido: string; avatar?: string; texto: string }) => {
      const lado = ladoMsgRef.current;
      ladoMsgRef.current = lado === 'left' ? 'right' : 'left';
      const nova: LobbyMensagem = { ...data, lado };
      setMensagensLobby((prev) => [...prev.slice(-11), nova]);
      setTimeout(() => {
        setMensagensLobby((prev) => prev.filter((m) => m.id !== nova.id));
      }, 8000);
    });

    conn.start()
      .then(() => setConnected(true))
      .catch(() => {
        // Silencia erro de conexão SignalR na UI
      });

    connectionRef.current = conn;
    return () => {
      conn.stop();
    };
  }, []);

  const criarSala = async (titulo: string, emoji: string, tempoLimite: number, rodadas: Rodada[]) => {
    if (!connectionRef.current) return;
    try {
      roleRef.current = 'HOST';
      const res = await connectionRef.current.invoke<{
        codigoSala: string;
        codigoTV: string;
        tituloJogo: string;
        emojiJogo: string;
      }>('CriarSala', { titulo, emoji, tempoLimite, rodadas });

      setCodigoSala(res.codigoSala);
      setCodigoTV(res.codigoTV);
      setTituloJogo(res.tituloJogo);
      setEmojiJogo(res.emojiJogo);
      setJogadores([]);
      setTvsConectadas([]);
      setScreen('HOST_LOBBY');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao criar sala');
    }
  };

  const entrarNaSala = async (codigo: string, apelido: string, avatar: string) => {
    if (!connectionRef.current) return;
    try {
      roleRef.current = 'PLAYER';
      const res = await connectionRef.current.invoke<{
        codigoSala: string;
        playerId: string;
        tituloJogo: string;
        emojiJogo: string;
        jogadores: JogadorInfo[];
      }>('EntrarNaSala', codigo, apelido, avatar);

      setCodigoSala(res.codigoSala);
      setMeuPlayerId(res.playerId);
      setTituloJogo(res.tituloJogo);
      setEmojiJogo(res.emojiJogo);
      setJogadores(res.jogadores);
      setScreen('PLAYER_LOBBY');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao entrar na sala');
    }
  };

  const parearTV = async (codigo: string) => {
    if (!connectionRef.current) return;
    try {
      roleRef.current = 'TV';
      const res = await connectionRef.current.invoke<{
        codigoSala: string;
        codigoTV: string;
        tituloJogo: string;
        emojiJogo: string;
        jogadores: JogadorInfo[];
        rankingAtual: RankingItem[];
      }>('ParearTV', codigo);

      setCodigoSala(res.codigoSala);
      setCodigoTV(res.codigoTV);
      setTituloJogo(res.tituloJogo);
      setEmojiJogo(res.emojiJogo);
      setJogadores(res.jogadores);
      setRanking(res.rankingAtual);
      setScreen('TV_WAITING');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao parear TV');
    }
  };

  const iniciarJogo = async () => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke('IniciarJogo', codigoSala);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao iniciar jogo');
    }
  };

  const enviarResposta = async (alternativa: string) => {
    if (!connectionRef.current || respostaSelecionada || tempoRestante <= 0) return;
    try {
      setRespostaSelecionada(alternativa);
      await connectionRef.current.invoke('EnviarResposta', codigoSala, alternativa);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao enviar resposta');
    }
  };

  const proximaPergunta = async () => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke('ProximaPergunta', codigoSala);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao avançar');
    }
  };

  const aumentarFonteTV = async () => {
    if (!connectionRef.current) return;
    const novaEscala = tvFontScale >= 1.6 ? 1 : Number((tvFontScale + 0.15).toFixed(2));
    setTvFontScale(novaEscala);
    try {
      await connectionRef.current.invoke('AlterarFonteTV', codigoSala, novaEscala);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao alterar fonte da TV');
    }
  };

  const configurarAvancoAutomatico = async (automatico: boolean) => {
    if (!connectionRef.current) return;
    setAvancoAutomatico(automatico);
    try {
      await connectionRef.current.invoke('ConfigurarAvancoAutomatico', codigoSala, automatico);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao configurar avanço automático');
    }
  };

  const adicionarRodadaForca = async (
    sugestao: string,
    palavra: string,
    vidas: number,
    tempoTurno: number,
    comecar: boolean
  ) => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke(
        'AdicionarRodadaForca',
        codigoSala,
        sugestao,
        palavra,
        vidas,
        tempoTurno,
        comecar
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao adicionar rodada da Forca');
    }
  };

  const enviarPreviewForcaTV = async (
    sugestao: string,
    palavra: string,
    vidas: number,
    tempoTurno: number,
    ativo: boolean
  ) => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke(
        'PreviewForcaTV',
        codigoSala,
        sugestao,
        palavra,
        vidas,
        tempoTurno,
        ativo
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao enviar preview da Forca');
    }
  };

  const enviarPalpiteForca = async (palpite: string) => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke('EnviarPalpiteForca', codigoSala, palpite);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao enviar palpite');
    }
  };

  const encerrarSubJogoForca = async () => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke('EncerrarSubJogoForca', codigoSala);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao encerrar SubJogo');
    }
  };

  const adicionarRodadaImpostor = async (
    tema: string,
    palavraSecreta: string,
    tempoDiscussao: number,
    tempoVotacao: number,
    comecar: boolean
  ) => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke(
        'AdicionarRodadaImpostor',
        codigoSala,
        tema,
        palavraSecreta,
        tempoDiscussao,
        tempoVotacao,
        comecar
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao adicionar rodada do Impostor');
    }
  };

  const avancarFaseImpostor = async () => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke('AvancarFaseImpostor', codigoSala);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao avançar fase do Impostor');
    }
  };

  const votarImpostor = async (alvoPlayerId: string) => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke('VotarImpostor', codigoSala, alvoPlayerId);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao votar no Impostor');
    }
  };

  const encerrarSubJogoImpostor = async () => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke('EncerrarSubJogoImpostor', codigoSala);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao encerrar SubJogo Impostor');
    }
  };

  const iniciarOuAgendarBomberman = async (duracaoSegundos: number, vidas: number, comecar: boolean) => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke('IniciarOuAgendarBomberman', codigoSala, duracaoSegundos, vidas, comecar);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao configurar Bomberman');
    }
  };

  const enviarAcaoBomberman = async (acao: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'BOMB') => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke('EnviarAcaoBomberman', codigoSala, acao);
    } catch {
      // Ignora erros transitórios de input rápido
    }
  };

  const encerrarSubJogoBomberman = async () => {
    if (!connectionRef.current) return;
    try {
      await connectionRef.current.invoke('EncerrarSubJogoBomberman', codigoSala);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao encerrar Bomberman');
    }
  };

  const openTestPage = (id: TestPageId) => {
    setActiveTestPage(id);
    setScreen('TEST_PAGE');
  };

  const enviarMensagemLobby = async (mensagem: string) => {
    if (!connectionRef.current || !mensagem.trim()) return;
    try {
      await connectionRef.current.invoke('EnviarMensagemLobby', codigoSala, mensagem.trim());
    } catch {
      // Silencia erro transitório
    }
  };

  return (
    <QuizSessionContext.Provider
      value={{
        screen,
        setScreen,
        connected,
        error,
        clearError: () => setError(null),
        codigoSala,
        codigoTV,
        tituloJogo,
        emojiJogo,
        jogadores,
        perguntaAtual,
        tempoRestante,
        respostaCorreta,
        respostaSelecionada,
        ranking,
        fimDeRodada,
        jogoFinalizado,
        tvFontScale,
        votantes,
        tvsConectadas,
        templateEmEdicao,
        setTemplateEmEdicao,
        meuPlayerId,
        avancoAutomatico,
        forcaEstado,
        forcaPreview,
        forcaAgendada,
        forcaFilaCount,
        impostorEstado,
        impostorPapel,
        impostorAgendado,
        impostorFilaCount,
        bombermanEstado,
        bombermanAgendado,
        ultimoResultadoQuiz,
        sandboxMode,
        activeTestPage,
        mensagensLobby,
        openTestPage,
        enviarMensagemLobby,
        criarSala,
        entrarNaSala,
        parearTV,
        iniciarJogo,
        enviarResposta,
        proximaPergunta,
        aumentarFonteTV,
        configurarAvancoAutomatico,
        adicionarRodadaForca,
        enviarPreviewForcaTV,
        enviarPalpiteForca,
        encerrarSubJogoForca,
        adicionarRodadaImpostor,
        avancarFaseImpostor,
        votarImpostor,
        encerrarSubJogoImpostor,
        iniciarOuAgendarBomberman,
        enviarAcaoBomberman,
        encerrarSubJogoBomberman,
      }}
    >
      {children}
    </QuizSessionContext.Provider>
  );
};

export const useQuizSession = () => {
  const ctx = useContext(QuizSessionContext);
  if (!ctx) throw new Error('useQuizSession deve ser usado dentro de QuizSessionProvider');
  return ctx;
};
