import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import {
  AppScreen,
  JogadorInfo,
  PerguntaAtiva,
  RankingItem,
  Rodada,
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
  criarSala: (titulo: string, emoji: string, tempoLimite: number, rodadas: Rodada[]) => Promise<void>;
  entrarNaSala: (codigo: string, apelido: string, avatar: string) => Promise<void>;
  parearTV: (codigoTV: string) => Promise<void>;
  iniciarJogo: () => Promise<void>;
  enviarResposta: (alternativa: string) => Promise<void>;
  proximaPergunta: () => Promise<void>;
  aumentarFonteTV: () => Promise<void>;
}

const QuizSessionContext = createContext<QuizSessionContextType | null>(null);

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

  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const roleRef = useRef<'HOST' | 'PLAYER' | 'TV' | null>(null);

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
    });

    conn.on('TimerAtualizado', (data: { segundosRestantes: number }) => {
      setTempoRestante(data.segundosRestantes);
    });

    conn.on('TempoEsgotado', (data: { respostaCorreta: string; rankingAtual: RankingItem[] }) => {
      setRespostaCorreta(data.respostaCorreta);
      setRanking(data.rankingAtual);
    });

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
        tituloJogo: string;
        emojiJogo: string;
        jogadores: JogadorInfo[];
      }>('EntrarNaSala', codigo, apelido, avatar);

      setCodigoSala(res.codigoSala);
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
        criarSala,
        entrarNaSala,
        parearTV,
        iniciarJogo,
        enviarResposta,
        proximaPergunta,
        aumentarFonteTV,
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
