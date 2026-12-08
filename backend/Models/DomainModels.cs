namespace QuizBackend.Models;

public class JogoPronto
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Titulo { get; set; } = string.Empty;
    public string Emoji { get; set; } = "🎯";
    public int TempoLimiteSegundos { get; set; } = 20;
    public List<Rodada> Rodadas { get; set; } = new();
}

public class Rodada
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string NomeTema { get; set; } = string.Empty;
    public List<Pergunta> Perguntas { get; set; } = new();
}

public class Pergunta
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Enunciado { get; set; } = string.Empty;
    public string? ImagemUrl { get; set; }
    public int ValorPontuacao { get; set; } = 100;
    public List<AlternativaDto> Alternativas { get; set; } = new();
    public string RespostaCorreta { get; set; } = "A"; // "A" a "E"
}

public class AlternativaDto
{
    public string Letra { get; set; } = "A"; // "A" a "E"
    public string Texto { get; set; } = string.Empty;
}
