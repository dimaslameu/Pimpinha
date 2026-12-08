using Microsoft.AspNetCore.SignalR;
using QuizBackend.Models;
using QuizBackend.Services;

namespace QuizBackend.Hubs;

public class QuizHub : Hub
{
    private readonly RoomStateService _roomState;
    private readonly GameLoopService _gameLoop;

    public QuizHub(RoomStateService roomState, GameLoopService gameLoop)
    {
        _roomState = roomState;
        _gameLoop = gameLoop;
    }

    public async Task<object> CriarSala(CriarSalaRequest request)
    {
        var sala = _roomState.CriarSala(Context.ConnectionId, request);
        await Groups.AddToGroupAsync(Context.ConnectionId, $"room:{sala.CodigoSala}");

        return new
        {
            codigoSala = sala.CodigoSala,
            codigoTV = sala.CodigoTV,
            tituloJogo = sala.TituloJogo,
            emojiJogo = sala.EmojiJogo
        };
    }

    public async Task<object> EntrarNaSala(string codigoSala, string apelido, string? avatar = null)
    {
        var sala = _roomState.ObterSala(codigoSala);
        if (sala == null)
            throw new HubException("Sala não encontrada.");

        if (sala.Status != StatusSala.Lobby)
            throw new HubException("A partida já foi iniciada.");

        var jogador = new JogadorSessao
        {
            ConnectionId = Context.ConnectionId,
            Apelido = string.IsNullOrWhiteSpace(apelido) ? "Jogador" : apelido.Trim(),
            Avatar = string.IsNullOrWhiteSpace(avatar) ? "😀" : avatar
        };

        sala.Jogadores[Context.ConnectionId] = jogador;
        await Groups.AddToGroupAsync(Context.ConnectionId, $"room:{sala.CodigoSala}");
        await Groups.AddToGroupAsync(Context.ConnectionId, $"room:{sala.CodigoSala}:players");

        var listaJogadores = sala.Jogadores.Values
            .Select(j => new { playerId = j.PlayerId, apelido = j.Apelido, avatar = j.Avatar })
            .ToList();

        await Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("JogadorEntrou", new { jogadores = listaJogadores });

        return new
        {
            codigoSala = sala.CodigoSala,
            playerId = jogador.PlayerId,
            apelido = jogador.Apelido,
            tituloJogo = sala.TituloJogo,
            emojiJogo = sala.EmojiJogo,
            jogadores = listaJogadores
        };
    }

    public async Task<object> ParearTV(string codigoTV)
    {
        var sala = _roomState.ObterSalaPorCodigoTV(codigoTV);
        if (sala == null)
            throw new HubException("Código para TV não encontrado.");

        await Groups.AddToGroupAsync(Context.ConnectionId, $"room:{sala.CodigoSala}");
        await Groups.AddToGroupAsync(Context.ConnectionId, $"room:{sala.CodigoSala}:tv");

        var tvNumero = sala.TvsConectadas.Count + 1;
        sala.TvsConectadas[Context.ConnectionId] = $"Modo TV #{tvNumero}";

        var tvs = sala.TvsConectadas
            .Select(kv => new { id = kv.Key, nome = kv.Value })
            .ToList();

        await Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("TVsAtualizadas", new { tvs });

        var listaJogadores = sala.Jogadores.Values
            .Select(j => new { playerId = j.PlayerId, apelido = j.Apelido, avatar = j.Avatar })
            .ToList();

        return new
        {
            codigoSala = sala.CodigoSala,
            codigoTV = sala.CodigoTV,
            tituloJogo = sala.TituloJogo,
            emojiJogo = sala.EmojiJogo,
            status = sala.Status.ToString(),
            jogadores = listaJogadores,
            tvs,
            rankingAtual = _roomState.ObterRanking(sala)
        };
    }

    public async Task IniciarJogo(string codigoSala)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador da sala pode iniciar o jogo.");

        if (sala.Rodadas.Count == 0 || sala.Rodadas.All(r => r.Perguntas.Count == 0))
            throw new HubException("A sala não possui perguntas cadastradas.");

        await Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("JogoIniciado", new { status = "EmAndamento" });

        await _gameLoop.EnviarPerguntaAtualAsync(sala);
    }

    public async Task EnviarResposta(string codigoSala, string alternativa)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        JogadorSessao? jogadorNotificar = null;

        lock (sala.SyncRoot)
        {
            if (sala.Status != StatusSala.EmAndamento || sala.TempoRestanteSegundos <= 0)
                throw new HubException("Tempo esgotado para responder.");

            if (sala.Jogadores.TryGetValue(Context.ConnectionId, out var jogador))
            {
                if (jogador.RespostaAtual == null)
                {
                    jogador.RespostaAtual = alternativa.Trim().ToUpperInvariant();
                    jogadorNotificar = jogador;
                }
            }
        }

        if (jogadorNotificar != null)
        {
            await Clients.Group($"room:{sala.CodigoSala}:tv")
                .SendAsync("JogadorVotou", new { playerId = jogadorNotificar.PlayerId, apelido = jogadorNotificar.Apelido });
        }
    }

    public async Task ProximaPergunta(string codigoSala)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador da sala pode avançar.");

        await _gameLoop.AvancarOuFinalizarAsync(sala);
    }

    public async Task AlterarFonteTV(string codigoSala, double escala)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador da sala pode alterar a fonte da TV.");

        await Clients.Group($"room:{sala.CodigoSala}:tv")
            .SendAsync("FonteTVAtualizada", new { escala });
    }
}
