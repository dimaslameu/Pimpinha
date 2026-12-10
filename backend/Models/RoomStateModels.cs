using System.Collections.Concurrent;

namespace QuizBackend.Models;

public enum StatusSala
{
    Lobby,
    EmAndamento,
    ResultadoPergunta,
    FimDeRodada,
    SubJogoForca,
    SubJogoImpostor,
    SubJogoBomberman,
    Finalizado
}

public enum FaseImpostor
{
    Discussao,
    Votacao,
    Resultado
}

public enum StatusForca
{
    EmTurno,
    FimRodadaForca
}

public class SalaAtiva
{
    public string CodigoSala { get; set; } = string.Empty;
    public string CodigoTV { get; set; } = string.Empty;
    public string HostConnectionId { get; set; } = string.Empty;
    public string TituloJogo { get; set; } = string.Empty;
    public string EmojiJogo { get; set; } = "🎯";
    public int TempoLimitePorPergunta { get; set; } = 20;
    public StatusSala Status { get; set; } = StatusSala.Lobby;

    public bool AvancoAutomatico { get; set; } = false;
    public int AutoAvancoRestanteSegundos { get; set; } = 0;

    public List<RodadaSessao> Rodadas { get; set; } = new();
    public int IndiceRodadaAtual { get; set; } = 0;
    public int IndicePerguntaAtual { get; set; } = 0;
    public int TempoRestanteSegundos { get; set; } = 0;

    public ForcaEstado? Forca { get; set; }
    public ImpostorEstado? Impostor { get; set; }
    public BombermanEstado? Bomberman { get; set; }

    public ConcurrentDictionary<string, JogadorSessao> Jogadores { get; set; } = new();
    public ConcurrentDictionary<string, string> TvsConectadas { get; set; } = new();
    public object SyncRoot { get; } = new();
}

public class ForcaRodadaConfig
{
    public string Sugestao { get; set; } = string.Empty;
    public string Palavra { get; set; } = string.Empty;
    public int VidasPorJogador { get; set; } = 5;
    public int TempoTurnoSegundos { get; set; } = 10;
}

public class ForcaAnimacao
{
    public string Tipo { get; set; } = "VEZ"; // VEZ | ERRO | ELIMINADO | GANHOU
    public string JogadorNome { get; set; } = string.Empty;
    public string Mensagem { get; set; } = string.Empty;
}

public class ForcaEstado
{
    public bool Ativo { get; set; }
    public bool AgendadaParaFimRodada { get; set; }
    public Queue<ForcaRodadaConfig> FilaRodadas { get; set; } = new();

    public string SugestaoAtual { get; set; } = string.Empty;
    public string PalavraSecreta { get; set; } = string.Empty;
    public string?[] LetrasDescobertas { get; set; } = Array.Empty<string?>();
    public List<string> LetrasTentadas { get; set; } = new();
    public int VidasIniciais { get; set; } = 5;
    public Dictionary<string, int> VidasPorJogador { get; set; } = new();

    public List<string> OrdemTurnos { get; set; } = new(); // PlayerIds sorteados
    public int IndiceTurnoAtual { get; set; } = 0;
    public int TempoTurnoSegundos { get; set; } = 10;
    public int TempoRestanteTurno { get; set; } = 10;
    public int PausaEntreEventosSegundos { get; set; } = 0;
    public StatusForca StatusForca { get; set; } = StatusForca.EmTurno;
    public ForcaAnimacao? UltimaAnimacao { get; set; }
}

public class ImpostorRodadaConfig
{
    public string Tema { get; set; } = string.Empty;
    public string PalavraSecreta { get; set; } = string.Empty;
    public int TempoDiscussaoSegundos { get; set; } = 30;
    public int TempoVotacaoSegundos { get; set; } = 20;
}

public class ImpostorEstado
{
    public bool Ativo { get; set; }
    public bool AgendadaParaFimRodada { get; set; }
    public Queue<ImpostorRodadaConfig> FilaRodadas { get; set; } = new();

    public FaseImpostor Fase { get; set; } = FaseImpostor.Discussao;
    public string TemaAtual { get; set; } = string.Empty;
    public string PalavraSecreta { get; set; } = string.Empty;
    public string ImpostorPlayerId { get; set; } = string.Empty;
    public int TempoDiscussaoSegundos { get; set; } = 30;
    public int TempoVotacaoSegundos { get; set; } = 20;
    public int TempoRestanteSegundos { get; set; } = 30;
    public int PausaResultadoSegundos { get; set; } = 0;

    public Dictionary<string, string> Votos { get; set; } = new(); // VoterPlayerId -> TargetPlayerId
    public bool? ImpostorDescoberto { get; set; }
    public string ResultadoMensagem { get; set; } = string.Empty;
}

public class BombermanConfig
{
    public int DuracaoSegundos { get; set; } = 90;
    public int VidasIniciais { get; set; } = 3;
}

public class BombermanJogador
{
    public string PlayerId { get; set; } = string.Empty;
    public string Apelido { get; set; } = string.Empty;
    public string Avatar { get; set; } = "😀";
    public string Cor { get; set; } = "#38bdf8";
    public int X { get; set; }
    public int Y { get; set; }
    public int Vidas { get; set; } = 3;
    public int MaxBombas { get; set; } = 1;
    public int Alcance { get; set; } = 2;
    public int InvencivelTicks { get; set; } = 0;
    public bool Eliminado => Vidas <= 0;
}

public class BombermanBomba
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string OwnerPlayerId { get; set; } = string.Empty;
    public int X { get; set; }
    public int Y { get; set; }
    public int Alcance { get; set; } = 2;
    public int TicksRestantes { get; set; } = 25; // 2.5s a 100ms/tick
}

public class BombermanExplosao
{
    public int X { get; set; }
    public int Y { get; set; }
    public int TicksRestantes { get; set; } = 5; // 0.5s
}

public class BombermanPowerUp
{
    public int X { get; set; }
    public int Y { get; set; }
    public string Tipo { get; set; } = "ALCANCE"; // ALCANCE | BOMBA
}

public class BombermanEstado
{
    public const int Largura = 13;
    public const int Altura = 11;

    public bool Ativo { get; set; }
    public bool AgendadaParaFimRodada { get; set; }
    public BombermanConfig? ConfigPendente { get; set; }

    // 0 = vazio, 1 = parede fixa, 2 = caixa destrutível
    public int[][] Mapa { get; set; } = Array.Empty<int[]>();
    public Dictionary<string, BombermanJogador> Jogadores { get; set; } = new();
    public List<BombermanBomba> Bombas { get; set; } = new();
    public List<BombermanExplosao> Explosoes { get; set; } = new();
    public List<BombermanPowerUp> PowerUps { get; set; } = new();

    public int TicksRestantesJogo { get; set; } = 900; // 90s
    public int PausaFimTicks { get; set; } = 0;
    public bool Finalizado { get; set; }
    public string? VencedorNome { get; set; }
    public string? UltimoEventoMensagem { get; set; }
    public string? UltimoEventoTipo { get; set; } // acerto | erro
}

public class RodadaSessao
{
    public string NomeTema { get; set; } = string.Empty;
    public List<Pergunta> Perguntas { get; set; } = new();
    public string? VencedorRodadaPlayerId { get; set; }
    public string? VencedorRodadaNome { get; set; }
}

public class JogadorSessao
{
    public string PlayerId { get; set; } = Guid.NewGuid().ToString("N");
    public string ConnectionId { get; set; } = string.Empty;
    public string Apelido { get; set; } = string.Empty;
    public string Avatar { get; set; } = "😀";
    public int PontuacaoTotal { get; set; } = 0;
    public int PontuacaoRodadaAtual { get; set; } = 0;
    public string? RespostaAtual { get; set; }
    public bool Conectado { get; set; } = true;
}

public record CriarSalaRequest(
    string Titulo,
    string Emoji,
    int TempoLimite,
    List<Rodada> Rodadas
);

public record RankingItemDto(
    string PlayerId,
    string Apelido,
    string Avatar,
    int PontuacaoTotal,
    int PontuacaoRodadaAtual
);
