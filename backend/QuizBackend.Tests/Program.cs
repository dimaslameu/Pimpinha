using System.Diagnostics;
using QuizBackend.Models;
using QuizBackend.Services;

var roomState = new RoomStateService();
var sala = roomState.CriarSala("host-1", new CriarSalaRequest(
    "Teste Avatares",
    "🎯",
    20,
    new List<Rodada> { new() { NomeTema = "Geral", Perguntas = new() } }
));

const string fotoBase64 = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/";

sala.Jogadores["conn-1"] = new JogadorSessao
{
    ConnectionId = "conn-1",
    Apelido = "Alice",
    Avatar = "🦊",
    PontuacaoTotal = 200
};

sala.Jogadores["conn-2"] = new JogadorSessao
{
    ConnectionId = "conn-2",
    Apelido = "Bob",
    Avatar = fotoBase64,
    PontuacaoTotal = 100
};

var ranking = roomState.ObterRanking(sala);

Debug.Assert(ranking.Count == 2, "Ranking deve conter 2 jogadores");
Debug.Assert(ranking[0].Apelido == "Alice" && ranking[0].Avatar == "🦊", "1º lugar deve preservar avatar emoji");
Debug.Assert(ranking[1].Apelido == "Bob" && ranking[1].Avatar == fotoBase64, "2º lugar deve preservar avatar foto DataURL");

Console.WriteLine("PASS: Todos os testes de sala e avatares passaram.");
