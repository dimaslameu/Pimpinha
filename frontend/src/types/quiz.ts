export interface AlternativaDto {
  letra: string; // 'A' | 'B' | 'C' | 'D' | 'E'
  texto: string;
}

export interface Pergunta {
  id?: string;
  enunciado: string;
  imagemUrl?: string | null;
  valorPontuacao: number;
  alternativas: AlternativaDto[];
  respostaCorreta: string;
}

export interface Rodada {
  id?: string;
  nomeTema: string;
  perguntas: Pergunta[];
}

export interface JogoPronto {
  id: string;
  titulo: string;
  emoji: string;
  tempoLimiteSegundos: number;
  rodadas: Rodada[];
}

export interface JogadorInfo {
  playerId: string;
  apelido: string;
  avatar?: string;
}

export interface RankingItem {
  playerId: string;
  apelido: string;
  avatar?: string;
  pontuacaoTotal: number;
  pontuacaoRodadaAtual: number;
}

export interface PerguntaAtiva {
  temaRodada: string;
  numeroRodada: number;
  totalRodadas: number;
  numeroPergunta: number;
  totalPerguntas: number;
  enunciado: string;
  imagemUrl?: string | null;
  alternativas: AlternativaDto[];
  tempoLimite: number;
  valor: number;
}

export type AppScreen =
  | 'HOME'
  | 'WIZARD_STEP1'
  | 'WIZARD_MANUAL'
  | 'WIZARD_TEMPLATES'
  | 'HOST_LOBBY'
  | 'HOST_GAME'
  | 'PLAYER_LOBBY'
  | 'PLAYER_GAME'
  | 'TV_WAITING'
  | 'TV_DASHBOARD'
  | 'TEST_PAGE';

export type TestPageId =
  | 'home'
  | 'wizard-step1'
  | 'wizard-manual'
  | 'wizard-templates'
  | 'host-lobby'
  | 'host-control'
  | 'player-lobby'
  | 'player-quiz'
  | 'player-forca'
  | 'player-impostor'
  | 'player-bomberman'
  | 'tv-waiting'
  | 'tv-quiz'
  | 'tv-forca'
  | 'tv-impostor'
  | 'tv-bomberman';

export interface ForcaAnimacao {
  tipo: 'VEZ' | 'ACERTO' | 'ERRO' | 'ELIMINADO' | 'GANHOU';
  jogadorNome: string;
  mensagem: string;
}

export interface ForcaJogadorStatus {
  playerId: string;
  apelido: string;
  avatar?: string;
  vidasRestantes: number;
  eliminado: boolean;
  naVez: boolean;
}

export interface ForcaEstadoCliente {
  ativo: boolean;
  sugestao: string;
  letrasDescobertas: (string | null)[];
  letrasTentadas: string[];
  letrasFaltantes: number;
  podeArriscarPalavra: boolean;
  vidasIniciais: number;
  jogadorDaVezId: string;
  jogadorDaVezNome: string;
  tempoRestanteTurno: number;
  statusForca: string;
  rodadasNaFila: number;
  ultimaAnimacao: ForcaAnimacao | null;
  jogadores: ForcaJogadorStatus[];
}

export interface ImpostorJogadorStatus {
  playerId: string;
  apelido: string;
  avatar?: string;
  jaVotou: boolean;
  votosRecebidos: number;
}

export interface ImpostorEstadoCliente {
  ativo: boolean;
  fase: 'Discussao' | 'Votacao' | 'Resultado';
  tema: string;
  tempoRestante: number;
  rodadasNaFila: number;
  impostorDescoberto: boolean | null;
  resultadoMensagem: string;
  impostorReveladoNome?: string | null;
  palavraRevelada?: string | null;
  jogadores: ImpostorJogadorStatus[];
}

export interface ImpostorPapelPrivado {
  ehImpostor: boolean;
  tema: string;
  palavraSecreta?: string | null;
}

export interface BombermanJogadorStatus {
  playerId: string;
  apelido: string;
  avatar?: string;
  cor: string;
  x: number;
  y: number;
  vidas: number;
  eliminado: boolean;
  alcance: number;
  maxBombas: number;
}

export interface BombermanEstadoCliente {
  ativo: boolean;
  largura: number;
  altura: number;
  tempoRestanteSegundos: number;
  mapa: number[][];
  jogadores: BombermanJogadorStatus[];
  bombas: { x: number; y: number; ticks: number }[];
  explosoes: { x: number; y: number }[];
  powerUps: { x: number; y: number; tipo: string }[];
  finalizado: boolean;
  vencedorNome?: string | null;
  ultimoEventoMensagem?: string | null;
  ultimoEventoTipo?: 'acerto' | 'erro' | null;
}

export interface LobbyMensagem {
  id: string;
  apelido: string;
  avatar?: string;
  texto: string;
  lado: 'left' | 'right';
}
