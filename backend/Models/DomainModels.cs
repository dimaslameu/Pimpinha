using System.ComponentModel.DataAnnotations;

namespace QuizBackend.Models;

public class JogoPronto
{
    [MaxLength(64)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    [MaxLength(200)]
    public string Titulo { get; set; } = string.Empty;

    [MaxLength(16)]
    public string Emoji { get; set; } = "🎯";

    public int TempoLimiteSegundos { get; set; } = 20;
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    public List<Rodada> Rodadas { get; set; } = new();
}

public class Rodada
{
    [MaxLength(64)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    [MaxLength(64)]
    public string JogoProntoId { get; set; } = string.Empty;

    [MaxLength(200)]
    public string NomeTema { get; set; } = string.Empty;

    public int Ordem { get; set; }
    public List<Pergunta> Perguntas { get; set; } = new();
}

public class Pergunta
{
    [MaxLength(64)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    [MaxLength(64)]
    public string RodadaId { get; set; } = string.Empty;

    public string Enunciado { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? ImagemUrl { get; set; }

    public int ValorPontuacao { get; set; } = 100;
    public int Ordem { get; set; }
    public List<AlternativaDto> Alternativas { get; set; } = new();

    [MaxLength(2)]
    public string RespostaCorreta { get; set; } = "A"; // "A" a "E"
}

public class AlternativaDto
{
    [MaxLength(2)]
    public string Letra { get; set; } = "A"; // "A" a "E"

    [MaxLength(500)]
    public string Texto { get; set; } = string.Empty;
}
