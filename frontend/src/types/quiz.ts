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
  | 'TV_DASHBOARD';
