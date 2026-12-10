using System.Diagnostics;
using QuizBackend.Models;
using QuizBackend.Services;

var roomState = new RoomStateService();
var sala = roomState.CriarSala("host-1", new CriarSalaRequest(
    "Teste Avatares e Forca",
    "🎯",
    20,
    new List<Rodada> { new() { NomeTema = "Geral", Perguntas = new() } }
));

const string fotoBase64 = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/";

var alice = new JogadorSessao
{
    ConnectionId = "conn-1",
    Apelido = "Alice",
    Avatar = "🦊",
    PontuacaoTotal = 200
};
var bob = new JogadorSessao
{
    ConnectionId = "conn-2",
    Apelido = "Bob",
    Avatar = fotoBase64,
    PontuacaoTotal = 100
};

sala.Jogadores["conn-1"] = alice;
sala.Jogadores["conn-2"] = bob;

var ranking = roomState.ObterRanking(sala);
Debug.Assert(ranking.Count == 2, "Ranking deve conter 2 jogadores");
Debug.Assert(ranking[0].Apelido == "Alice" && ranking[0].Avatar == "🦊", "1º lugar deve preservar avatar emoji");
Debug.Assert(ranking[1].Apelido == "Bob" && ranking[1].Avatar == fotoBase64, "2º lugar deve preservar avatar foto DataURL");

// Testes do SubJogo: Jogo da Forca
GameLoopService.IniciarRodadaForcaInterno(sala, new ForcaRodadaConfig
{
    Sugestao = "Fruta",
    Palavra = "ABACATE",
    VidasPorJogador = 2,
    TempoTurnoSegundos = 15
});

Debug.Assert(sala.Status == StatusSala.SubJogoForca, "Sala deve estar em SubJogoForca");
Debug.Assert(sala.Forca != null && sala.Forca.TempoRestanteTurno == 15, "Tempo inicial do turno deve respeitar 15s");
Debug.Assert(sala.Forca != null && sala.Forca.LetrasDescobertas.Length == 7, "Palavra ABACATE tem 7 quadrados");

var primeiroConnId = sala.Forca!.OrdemTurnos[0] == alice.PlayerId ? "conn-1" : "conn-2";
var segundoConnId = primeiroConnId == "conn-1" ? "conn-2" : "conn-1";

// 1. Não pode arriscar palavra inteira quando faltam > 3 letras (7 faltando)
var (okPalavraCedo, erroPalavraCedo) = GameLoopService.ProcessarPalpiteForca(sala, primeiroConnId, "ABACATE");
Debug.Assert(!okPalavraCedo && erroPalavraCedo != null, "Deve bloquear palavra inteira com > 3 letras faltando");

// 2. Acertar letra 'A' revela 3 posições (restam 4 letras)
var (okLetraA, _) = GameLoopService.ProcessarPalpiteForca(sala, primeiroConnId, "A");
Debug.Assert(okLetraA, "Letra A deve ser aceita");
Debug.Assert(sala.Forca.LetrasDescobertas.Count(l => l == null) == 4, "Devem restar 4 letras");

// 3. Próximo jogador erra letra 'Z' e perde 1 vida
var segundoPlayerId = sala.Jogadores[segundoConnId].PlayerId;
var (okErroZ, _) = GameLoopService.ProcessarPalpiteForca(sala, segundoConnId, "Z");
Debug.Assert(okErroZ, "Palpite errado é processado");
Debug.Assert(sala.Forca.VidasPorJogador[segundoPlayerId] == 1, "Deve perder 1 vida ao errar");
Debug.Assert(sala.Forca.UltimaAnimacao?.Tipo == "ERRO", "Animação deve ser ERRO");

// 4. Forçar revelação para restar <= 3 letras ('B' revela 1 -> restam 3)
sala.Forca.PausaEntreEventosSegundos = 0;
sala.Forca.IndiceTurnoAtual = sala.Forca.OrdemTurnos.IndexOf(sala.Jogadores[primeiroConnId].PlayerId);
var (okLetraB, _) = GameLoopService.ProcessarPalpiteForca(sala, primeiroConnId, "B");
Debug.Assert(okLetraB && sala.Forca.LetrasDescobertas.Count(l => l == null) == 3, "Devem restar exatamente 3 letras");

// 5. Agora o segundo jogador pode arriscar a palavra inteira e ganhar
sala.Forca.IndiceTurnoAtual = sala.Forca.OrdemTurnos.IndexOf(segundoPlayerId);
var (okPalavraFinal, _) = GameLoopService.ProcessarPalpiteForca(sala, segundoConnId, "ABACATE");
Debug.Assert(okPalavraFinal, "Deve permitir palavra inteira com <= 3 letras faltando");
Debug.Assert(sala.Forca.StatusForca == StatusForca.FimRodadaForca, "Rodada da Forca deve encerrar ao acertar palavra");
Debug.Assert(sala.Forca.UltimaAnimacao?.Tipo == "GANHOU", "Animação deve ser GANHOU");

// Testes do SubJogo: Impostor (mínimo 3 jogadores)
var carla = new JogadorSessao { ConnectionId = "conn-3", Apelido = "Carla", Avatar = "🐼" };
sala.Jogadores["conn-3"] = carla;
Debug.Assert(sala.Jogadores.Count >= 3, "Impostor requer pelo menos 3 jogadores");

GameLoopService.IniciarRodadaImpostorInterno(sala, new ImpostorRodadaConfig
{
    Tema = "Animais",
    PalavraSecreta = "Elefante",
    TempoDiscussaoSegundos = 30,
    TempoVotacaoSegundos = 20
});

Debug.Assert(sala.Status == StatusSala.SubJogoImpostor, "Sala deve estar em SubJogoImpostor");
Debug.Assert(sala.Impostor != null && !string.IsNullOrEmpty(sala.Impostor.ImpostorPlayerId), "Deve sortear 1 impostor");

sala.Impostor!.Fase = FaseImpostor.Votacao;
var impostorId = sala.Impostor.ImpostorPlayerId;
var inocentes = sala.Jogadores.Values.Where(j => j.PlayerId != impostorId).ToList();
Debug.Assert(inocentes.Count == 2, "Deve haver 2 inocentes e 1 impostor");

// Inocentes votam no impostor e impostor vota em um inocente
GameLoopService.RegistrarVotoImpostor(sala, inocentes[0].ConnectionId, impostorId);
GameLoopService.RegistrarVotoImpostor(sala, inocentes[1].ConnectionId, impostorId);
var impConn = sala.Jogadores.Values.First(j => j.PlayerId == impostorId).ConnectionId;
GameLoopService.RegistrarVotoImpostor(sala, impConn, inocentes[0].PlayerId);

Debug.Assert(sala.Impostor.Fase == FaseImpostor.Resultado, "Deve apurar resultado quando todos votam");
Debug.Assert(sala.Impostor.ImpostorDescoberto == true, "Impostor deve ser descoberto com maioria dos votos");

// Testes do SubJogo: Arena Bomberman
GameLoopService.IniciarBombermanInterno(sala, new BombermanConfig { DuracaoSegundos = 60, VidasIniciais = 3 });
Debug.Assert(sala.Status == StatusSala.SubJogoBomberman, "Sala deve estar em SubJogoBomberman");
Debug.Assert(sala.Bomberman != null && sala.Bomberman.Jogadores.Count == 3, "Deve posicionar os 3 jogadores");

// Alice nasce em um dos cantos seguros: mover em direção ao centro e soltar bomba
var aliceBomb = sala.Bomberman!.Jogadores[alice.PlayerId];
var dir = aliceBomb.X == 1 ? "RIGHT" : "LEFT";
var expectedX = aliceBomb.X == 1 ? 2 : aliceBomb.X - 1;
var moveOk = GameLoopService.ProcessarAcaoBomberman(sala, "conn-1", dir);
Debug.Assert(moveOk && aliceBomb.X == expectedX, "Alice deve mover 1 casa em direção ao centro");
var bombOk = GameLoopService.ProcessarAcaoBomberman(sala, "conn-1", "BOMB");
Debug.Assert(bombOk && sala.Bomberman!.Bombas.Count == 1, "Deve plantar 1 bomba");

Console.WriteLine("PASS: Todos os testes de sala, avatares, Forca, Impostor e Bomberman passaram.");
