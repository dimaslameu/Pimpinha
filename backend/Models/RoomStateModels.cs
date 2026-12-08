using System.Collections.Concurrent;

namespace QuizBackend.Models;

public enum StatusSala
{
    Lobby,
    EmAndamento,
    ResultadoPergunta,
    FimDeRodada,
    Finalizado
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

    public List<RodadaSessao> Rodadas { get; set; } = new();
    public int IndiceRodadaAtual { get; set; } = 0;
    public int IndicePerguntaAtual { get; set; } = 0;
    public int TempoRestanteSegundos { get; set; } = 0;

    public ConcurrentDictionary<string, JogadorSessao> Jogadores { get; set; } = new();
    public ConcurrentDictionary<string, string> TvsConectadas { get; set; } = new();
    public object SyncRoot { get; } = new();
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
