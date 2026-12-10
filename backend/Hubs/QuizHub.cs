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
        bool todosResponderam = false;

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

            if (sala.Jogadores.Count > 0 && sala.Jogadores.Values.All(j => j.RespostaAtual != null))
            {
                sala.TempoRestanteSegundos = 0;
                sala.Status = StatusSala.ResultadoPergunta;
                sala.AutoAvancoRestanteSegundos = 3;
                todosResponderam = true;
            }
        }

        if (jogadorNotificar != null)
        {
            await Clients.Group($"room:{sala.CodigoSala}:tv")
                .SendAsync("JogadorVotou", new { playerId = jogadorNotificar.PlayerId, apelido = jogadorNotificar.Apelido });
        }

        if (todosResponderam)
        {
            await Clients.Group($"room:{sala.CodigoSala}")
                .SendAsync("TimerAtualizado", new { segundosRestantes = 0 });
            await _gameLoop.FinalizarPerguntaAsync(sala);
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

    public async Task ConfigurarAvancoAutomatico(string codigoSala, bool automatico)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador pode alterar o avanço automático.");

        lock (sala.SyncRoot)
        {
            sala.AvancoAutomatico = automatico;
            if (automatico && (sala.Status == StatusSala.ResultadoPergunta || sala.Status == StatusSala.FimDeRodada))
            {
                sala.AutoAvancoRestanteSegundos = 2;
            }
        }

        await Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("AvancoAutomaticoAtualizado", new { automatico });
    }

    public async Task AdicionarRodadaForca(string codigoSala, string sugestao, string palavra, int vidas, int tempoTurno, bool comecar)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador pode configurar o SubJogo.");

        if (string.IsNullOrWhiteSpace(palavra))
            throw new HubException("A palavra da Forca é obrigatória.");

        bool iniciarAgora = false;
        int totalFila = 0;

        lock (sala.SyncRoot)
        {
            sala.Forca ??= new ForcaEstado();
            sala.Forca.FilaRodadas.Enqueue(new ForcaRodadaConfig
            {
                Sugestao = sugestao?.Trim() ?? string.Empty,
                Palavra = palavra.Trim(),
                VidasPorJogador = Math.Max(1, vidas),
                TempoTurnoSegundos = Math.Clamp(tempoTurno, 3, 120)
            });

            if (comecar && sala.Status != StatusSala.SubJogoForca)
            {
                if (sala.Status == StatusSala.FimDeRodada)
                    iniciarAgora = true;
                else
                    sala.Forca.AgendadaParaFimRodada = true;
            }

            totalFila = sala.Forca.FilaRodadas.Count;
        }

        if (iniciarAgora)
        {
            await _gameLoop.IniciarProximaRodadaForcaAsync(sala);
        }
        else
        {
            await Clients.Client(Context.ConnectionId)
                .SendAsync("ForcaAgendada", new { rodadasNaFila = totalFila, agendada = comecar });
        }
    }

    public async Task PreviewForcaTV(string codigoSala, string sugestao, string palavra, int vidas, int tempoTurno, bool ativo)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador pode enviar preview para a TV.");

        if (!ativo)
        {
            await Clients.Group($"room:{sala.CodigoSala}:tv")
                .SendAsync("ForcaPreviewAtualizado", (object?)null);
            return;
        }

        var textoPalavra = string.IsNullOrWhiteSpace(palavra) ? "EXEMPLO" : palavra.Trim().ToUpperInvariant();
        var letrasDescobertas = textoPalavra.Select(c => char.IsLetterOrDigit(c) ? (string?)null : c.ToString()).ToArray();
        var jogadores = sala.Jogadores.Values.Select((j, idx) => new
        {
            playerId = j.PlayerId,
            apelido = j.Apelido,
            avatar = j.Avatar,
            vidasRestantes = Math.Max(1, vidas),
            eliminado = false,
            naVez = idx == 0
        }).ToList();

        var primeiroNome = jogadores.FirstOrDefault()?.apelido ?? "Jogador";

        await Clients.Group($"room:{sala.CodigoSala}:tv")
            .SendAsync("ForcaPreviewAtualizado", new
            {
                ativo = true,
                sugestao = string.IsNullOrWhiteSpace(sugestao) ? "Preview do Jogo da Forca" : sugestao.Trim(),
                letrasDescobertas,
                letrasTentadas = Array.Empty<string>(),
                letrasFaltantes = letrasDescobertas.Count(l => l == null),
                podeArriscarPalavra = false,
                vidasIniciais = Math.Max(1, vidas),
                jogadorDaVezId = jogadores.FirstOrDefault()?.playerId ?? "",
                jogadorDaVezNome = primeiroNome,
                tempoRestanteTurno = Math.Clamp(tempoTurno, 3, 120),
                statusForca = "EmTurno",
                rodadasNaFila = 0,
                ultimaAnimacao = new { tipo = "VEZ", jogadorNome = primeiroNome, mensagem = $"Vez de {primeiroNome}" },
                jogadores
            });
    }

    public async Task EnviarPalpiteForca(string codigoSala, string palpite)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        bool ok;
        string? erro;

        lock (sala.SyncRoot)
        {
            (ok, erro) = GameLoopService.ProcessarPalpiteForca(sala, Context.ConnectionId, palpite);
        }

        if (!ok)
            throw new HubException(erro ?? "Palpite inválido.");

        await _gameLoop.BroadcastForcaEstadoAsync(sala);
    }

    public async Task EncerrarSubJogoForca(string codigoSala)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador pode encerrar o SubJogo.");

        await _gameLoop.EncerrarSubJogoForcaAsync(sala);
    }

    public async Task AdicionarRodadaImpostor(
        string codigoSala,
        string tema,
        string palavraSecreta,
        int tempoDiscussao,
        int tempoVotacao,
        bool comecar)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador pode configurar o SubJogo Impostor.");

        if (sala.Jogadores.Count < 3)
            throw new HubException("O SubJogo Impostor exige no mínimo 3 jogadores logados.");

        if (string.IsNullOrWhiteSpace(palavraSecreta))
            throw new HubException("A palavra secreta do Impostor é obrigatória.");

        bool iniciarAgora = false;
        int totalFila = 0;

        lock (sala.SyncRoot)
        {
            sala.Impostor ??= new ImpostorEstado();
            sala.Impostor.FilaRodadas.Enqueue(new ImpostorRodadaConfig
            {
                Tema = tema?.Trim() ?? string.Empty,
                PalavraSecreta = palavraSecreta.Trim(),
                TempoDiscussaoSegundos = Math.Clamp(tempoDiscussao, 10, 300),
                TempoVotacaoSegundos = Math.Clamp(tempoVotacao, 10, 120)
            });

            if (comecar && sala.Status != StatusSala.SubJogoImpostor)
            {
                if (sala.Status == StatusSala.FimDeRodada)
                    iniciarAgora = true;
                else
                    sala.Impostor.AgendadaParaFimRodada = true;
            }

            totalFila = sala.Impostor.FilaRodadas.Count;
        }

        if (iniciarAgora)
        {
            await _gameLoop.IniciarProximaRodadaImpostorAsync(sala);
        }
        else
        {
            await Clients.Client(Context.ConnectionId)
                .SendAsync("ImpostorAgendado", new { rodadasNaFila = totalFila, agendada = comecar });
        }
    }

    public async Task AvancarFaseImpostor(string codigoSala)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador pode avançar a fase do Impostor.");

        lock (sala.SyncRoot)
        {
            if (sala.Status == StatusSala.SubJogoImpostor && sala.Impostor is { Ativo: true, Fase: FaseImpostor.Discussao } imp)
            {
                imp.Fase = FaseImpostor.Votacao;
                imp.TempoRestanteSegundos = imp.TempoVotacaoSegundos;
                imp.Votos.Clear();
            }
        }

        await _gameLoop.BroadcastImpostorEstadoAsync(sala);
    }

    public async Task VotarImpostor(string codigoSala, string alvoPlayerId)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        bool ok;
        string? erro;

        lock (sala.SyncRoot)
        {
            (ok, erro) = GameLoopService.RegistrarVotoImpostor(sala, Context.ConnectionId, alvoPlayerId);
        }

        if (!ok)
            throw new HubException(erro ?? "Voto inválido.");

        await _gameLoop.BroadcastImpostorEstadoAsync(sala);
    }

    public async Task EncerrarSubJogoImpostor(string codigoSala)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador pode encerrar o SubJogo Impostor.");

        await _gameLoop.EncerrarSubJogoImpostorAsync(sala);
    }

    public async Task IniciarOuAgendarBomberman(string codigoSala, int duracaoSegundos, int vidas, bool comecar)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador pode configurar a Arena Bomberman.");

        bool iniciarAgora = false;

        lock (sala.SyncRoot)
        {
            sala.Bomberman ??= new BombermanEstado();
            sala.Bomberman.ConfigPendente = new BombermanConfig
            {
                DuracaoSegundos = Math.Clamp(duracaoSegundos, 20, 300),
                VidasIniciais = Math.Max(1, vidas)
            };

            if (comecar && sala.Status != StatusSala.SubJogoBomberman)
            {
                if (sala.Status == StatusSala.FimDeRodada)
                    iniciarAgora = true;
                else
                    sala.Bomberman.AgendadaParaFimRodada = true;
            }
        }

        if (iniciarAgora)
        {
            await _gameLoop.IniciarBombermanAsync(sala);
        }
        else
        {
            await Clients.Client(Context.ConnectionId)
                .SendAsync("BombermanAgendado", new { agendada = comecar });
        }
    }

    public async Task EnviarAcaoBomberman(string codigoSala, string acao)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        bool alterou;

        lock (sala.SyncRoot)
        {
            alterou = GameLoopService.ProcessarAcaoBomberman(sala, Context.ConnectionId, acao);
        }

        if (alterou)
        {
            await _gameLoop.BroadcastBombermanEstadoAsync(sala);
        }
    }

    public async Task EncerrarSubJogoBomberman(string codigoSala)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.HostConnectionId != Context.ConnectionId)
            throw new HubException("Apenas o administrador pode encerrar a Arena Bomberman.");

        await _gameLoop.EncerrarSubJogoBombermanAsync(sala);
    }

    public async Task EnviarMensagemLobby(string codigoSala, string mensagem)
    {
        var sala = _roomState.ObterSala(codigoSala) ?? throw new HubException("Sala não encontrada.");
        if (sala.Status != StatusSala.Lobby)
            return;

        var texto = (mensagem ?? string.Empty).Trim();
        if (string.IsNullOrEmpty(texto))
            return;

        if (texto.Length > 80)
            texto = texto[..80];

        var jogador = sala.Jogadores.TryGetValue(Context.ConnectionId, out var j) ? j : null;

        await Clients.Group($"room:{sala.CodigoSala}:tv")
            .SendAsync("MensagemLobbyRecebida", new
            {
                id = Guid.NewGuid().ToString("N"),
                apelido = jogador?.Apelido ?? "Jogador",
                avatar = jogador?.Avatar ?? "😀",
                texto
            });
    }
}
