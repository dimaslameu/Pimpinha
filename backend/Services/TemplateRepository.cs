using System.Collections.Concurrent;
using QuizBackend.Models;

namespace QuizBackend.Services;

public class TemplateRepository
{
    private readonly ConcurrentDictionary<string, JogoPronto> _templates = new();

    public TemplateRepository()
    {
        Seed();
    }

    public IEnumerable<JogoPronto> GetAll() => _templates.Values;

    public JogoPronto? GetById(string id) =>
        _templates.TryGetValue(id, out var template) ? template : null;

    public JogoPronto Add(JogoPronto template)
    {
        if (string.IsNullOrWhiteSpace(template.Id))
            template.Id = Guid.NewGuid().ToString("N");

        _templates[template.Id] = template;
        return template;
    }

    private void Seed()
    {
        Add(new JogoPronto
        {
            Id = "melhor-do-mundo",
            Titulo = "Melhor do Mundo",
            Emoji = "🌍",
            TempoLimiteSegundos = 20,
            Rodadas = new List<Rodada>
            {
                new()
                {
                    NomeTema = "Conhecimentos Gerais",
                    Perguntas = new List<Pergunta>
                    {
                        new()
                        {
                            Enunciado = "Qual é o maior oceano da Terra?",
                            ValorPontuacao = 100,
                            RespostaCorreta = "C",
                            Alternativas = new()
                            {
                                new() { Letra = "A", Texto = "Oceano Atlântico" },
                                new() { Letra = "B", Texto = "Oceano Índico" },
                                new() { Letra = "C", Texto = "Oceano Pacífico" },
                                new() { Letra = "D", Texto = "Oceano Ártico" }
                            }
                        },
                        new()
                        {
                            Enunciado = "Em que continente fica o Egito?",
                            ValorPontuacao = 100,
                            RespostaCorreta = "B",
                            Alternativas = new()
                            {
                                new() { Letra = "A", Texto = "Ásia" },
                                new() { Letra = "B", Texto = "África" },
                                new() { Letra = "C", Texto = "Europa" },
                                new() { Letra = "D", Texto = "América do Sul" }
                            }
                        }
                    }
                },
                new()
                {
                    NomeTema = "Ciências",
                    Perguntas = new List<Pergunta>
                    {
                        new()
                        {
                            Enunciado = "Qual planeta é conhecido como o Planeta Vermelho?",
                            ValorPontuacao = 150,
                            RespostaCorreta = "A",
                            Alternativas = new()
                            {
                                new() { Letra = "A", Texto = "Marte" },
                                new() { Letra = "B", Texto = "Vênus" },
                                new() { Letra = "C", Texto = "Júpiter" },
                                new() { Letra = "D", Texto = "Saturno" }
                            }
                        }
                    }
                }
            }
        });

        Add(new JogoPronto
        {
            Id = "sabixao-dos-animais",
            Titulo = "Sabixão dos Animais",
            Emoji = "🦁",
            TempoLimiteSegundos = 15,
            Rodadas = new List<Rodada>
            {
                new()
                {
                    NomeTema = "Reino Animal",
                    Perguntas = new List<Pergunta>
                    {
                        new()
                        {
                            Enunciado = "Qual é o animal terrestre mais rápido do mundo?",
                            ValorPontuacao = 100,
                            RespostaCorreta = "B",
                            Alternativas = new()
                            {
                                new() { Letra = "A", Texto = "Leão" },
                                new() { Letra = "B", Texto = "Guepardo (Chita)" },
                                new() { Letra = "C", Texto = "Antílope" },
                                new() { Letra = "D", Texto = "Cavalo" }
                            }
                        },
                        new()
                        {
                            Enunciado = "Quantos corações tem um polvo?",
                            ValorPontuacao = 200,
                            RespostaCorreta = "C",
                            Alternativas = new()
                            {
                                new() { Letra = "A", Texto = "1" },
                                new() { Letra = "B", Texto = "2" },
                                new() { Letra = "C", Texto = "3" },
                                new() { Letra = "D", Texto = "4" }
                            }
                        }
                    }
                }
            }
        });

        Add(new JogoPronto
        {
            Id = "quiz-pokemon",
            Titulo = "Quiz Pokémon",
            Emoji = "⚡",
            TempoLimiteSegundos = 15,
            Rodadas = new List<Rodada>
            {
                new()
                {
                    NomeTema = "Kanto Clássico",
                    Perguntas = new List<Pergunta>
                    {
                        new()
                        {
                            Enunciado = "Qual é o número do Pikachu na Pokédex Nacional?",
                            ValorPontuacao = 100,
                            RespostaCorreta = "B",
                            Alternativas = new()
                            {
                                new() { Letra = "A", Texto = "#001" },
                                new() { Letra = "B", Texto = "#025" },
                                new() { Letra = "C", Texto = "#150" },
                                new() { Letra = "D", Texto = "#007" }
                            }
                        },
                        new()
                        {
                            Enunciado = "Qual tipo de Pokémon tem vantagem contra Água?",
                            ValorPontuacao = 100,
                            RespostaCorreta = "D",
                            Alternativas = new()
                            {
                                new() { Letra = "A", Texto = "Fogo" },
                                new() { Letra = "B", Texto = "Pedra" },
                                new() { Letra = "C", Texto = "Terrestre" },
                                new() { Letra = "D", Texto = "Elétrico" },
                                new() { Letra = "E", Texto = "Gelo" }
                            }
                        }
                    }
                }
            }
        });
    }
}
