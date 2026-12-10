using System.Globalization;
using System.Text;
using Microsoft.AspNetCore.SignalR;
using QuizBackend.Hubs;
using QuizBackend.Models;

namespace QuizBackend.Services;

public class GameLoopService : BackgroundService
{
    private readonly RoomStateService _roomState;
    private readonly IHubContext<QuizHub> _hubContext;

    public GameLoopService(RoomStateService roomState, IHubContext<QuizHub> hubContext)
    {
        _roomState = roomState;
        _hubContext = hubContext;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(100));
        var tick = 0;
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            tick++;
            var salasAtivas = _roomState.ObterSalasAtivas().ToList();

            foreach (var sala in salasAtivas)
            {
                if (sala.Status == StatusSala.SubJogoBomberman)
                {
                    await ProcessarTickBombermanAsync(sala, stoppingToken);
                }
                else if (tick % 10 == 0)
                {
                    await ProcessarTickSalaAsync(sala, stoppingToken);
                }
            }
        }
    }

    private async Task ProcessarTickSalaAsync(SalaAtiva sala, CancellationToken ct)
    {
        bool tempoEsgotado = false;
        int segundosRestantes = 0;
        bool dispararAvancoAuto = false;
        bool broadcastForca = false;
        bool avancarProximaRodadaForca = false;
        bool encerrarForcaERetomarQuiz = false;
        bool broadcastImpostor = false;
        bool avancarProximaRodadaImpostor = false;
        bool encerrarImpostorERetomarQuiz = false;
        StatusSala statusAtual;

        lock (sala.SyncRoot)
        {
            statusAtual = sala.Status;

            if (statusAtual == StatusSala.EmAndamento)
            {
                sala.TempoRestanteSegundos--;
                segundosRestantes = Math.Max(0, sala.TempoRestanteSegundos);

                if (sala.TempoRestanteSegundos <= 0)
                {
                    sala.Status = StatusSala.ResultadoPergunta;
                    sala.AutoAvancoRestanteSegundos = 3;
                    tempoEsgotado = true;
                }
            }
            else if (statusAtual == StatusSala.ResultadoPergunta || statusAtual == StatusSala.FimDeRodada)
            {
                bool subjogoPendente = statusAtual == StatusSala.FimDeRodada &&
                    (sala.Forca?.AgendadaParaFimRodada == true ||
                     sala.Impostor?.AgendadaParaFimRodada == true ||
                     sala.Bomberman?.AgendadaParaFimRodada == true);
                if (sala.AvancoAutomatico && !subjogoPendente)
                {
                    sala.AutoAvancoRestanteSegundos--;
                    if (sala.AutoAvancoRestanteSegundos <= 0)
                    {
                        dispararAvancoAuto = true;
                    }
                }
            }
            else if (statusAtual == StatusSala.SubJogoImpostor && sala.Impostor is { Ativo: true } imp)
            {
                if (imp.Fase == FaseImpostor.Resultado)
                {
                    imp.PausaResultadoSegundos--;
                    if (imp.PausaResultadoSegundos <= 0)
                    {
                        if (imp.FilaRodadas.Count > 0)
                            avancarProximaRodadaImpostor = true;
                        else
                            encerrarImpostorERetomarQuiz = true;
                    }
                }
                else
                {
                    imp.TempoRestanteSegundos--;
                    if (imp.TempoRestanteSegundos <= 0)
                    {
                        if (imp.Fase == FaseImpostor.Discussao)
                        {
                            imp.Fase = FaseImpostor.Votacao;
                            imp.TempoRestanteSegundos = imp.TempoVotacaoSegundos;
                            imp.Votos.Clear();
                        }
                        else if (imp.Fase == FaseImpostor.Votacao)
                        {
                            ApurarVotacaoImpostorInterno(sala, imp);
                        }
                    }
                    broadcastImpostor = true;
                }
            }
            else if (statusAtual == StatusSala.SubJogoForca && sala.Forca is { Ativo: true } forca)
            {
                if (forca.PausaEntreEventosSegundos > 0)
                {
                    forca.PausaEntreEventosSegundos--;
                    if (forca.PausaEntreEventosSegundos == 0)
                    {
                        if (forca.StatusForca == StatusForca.FimRodadaForca)
                        {
                            if (forca.FilaRodadas.Count > 0)
                                avancarProximaRodadaForca = true;
                            else
                                encerrarForcaERetomarQuiz = true;
                        }
                        else
                        {
                            AvancarParaProximoJogadorVivo(sala, forca);
                            broadcastForca = true;
                        }
                    }
                }
                else if (forca.StatusForca == StatusForca.EmTurno)
                {
                    forca.TempoRestanteTurno--;
                    if (forca.TempoRestanteTurno <= 0)
                    {
                        PenalizarJogadorAtualPorErroOuTempo(sala, forca, "estourou o tempo!!");
                    }
                    broadcastForca = true;
                }
            }
        }

        if (statusAtual == StatusSala.EmAndamento)
        {
            await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
                .SendAsync("TimerAtualizado", new { segundosRestantes }, ct);

            if (tempoEsgotado)
            {
                await FinalizarPerguntaAsync(sala, ct);
            }
        }
        else if (dispararAvancoAuto)
        {
            await AvancarOuFinalizarAsync(sala, ct);
        }
        else if (avancarProximaRodadaForca)
        {
            await IniciarProximaRodadaForcaAsync(sala, ct);
        }
        else if (encerrarForcaERetomarQuiz)
        {
            await EncerrarSubJogoForcaAsync(sala, ct);
        }
        else if (broadcastForca)
        {
            await BroadcastForcaEstadoAsync(sala, ct);
        }
        else if (avancarProximaRodadaImpostor)
        {
            await IniciarProximaRodadaImpostorAsync(sala, ct);
        }
        else if (encerrarImpostorERetomarQuiz)
        {
            await EncerrarSubJogoImpostorAsync(sala, ct);
        }
        else if (broadcastImpostor)
        {
            await BroadcastImpostorEstadoAsync(sala, ct);
        }
    }

    public async Task EnviarPerguntaAtualAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        RodadaSessao rodada;
        Pergunta pergunta;
        int totalPerguntas;

        lock (sala.SyncRoot)
        {
            rodada = sala.Rodadas[sala.IndiceRodadaAtual];
            pergunta = rodada.Perguntas[sala.IndicePerguntaAtual];
            totalPerguntas = rodada.Perguntas.Count;
            sala.TempoRestanteSegundos = sala.TempoLimitePorPergunta;
            sala.Status = StatusSala.EmAndamento;

            foreach (var jogador in sala.Jogadores.Values)
            {
                jogador.RespostaAtual = null;
            }
        }

        await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("NovaPergunta", new
            {
                temaRodada = rodada.NomeTema,
                numeroRodada = sala.IndiceRodadaAtual + 1,
                totalRodadas = sala.Rodadas.Count,
                numeroPergunta = sala.IndicePerguntaAtual + 1,
                totalPerguntas,
                enunciado = pergunta.Enunciado,
                imagemUrl = pergunta.ImagemUrl,
                alternativas = pergunta.Alternativas,
                tempoLimite = sala.TempoLimitePorPergunta,
                valor = pergunta.ValorPontuacao
            }, ct);
    }

    public async Task FinalizarPerguntaAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        Pergunta pergunta;
        List<RankingItemDto> ranking;
        var acertaram = new List<string>();
        var erraram = new List<string>();

        lock (sala.SyncRoot)
        {
            var rodada = sala.Rodadas[sala.IndiceRodadaAtual];
            pergunta = rodada.Perguntas[sala.IndicePerguntaAtual];

            foreach (var jogador in sala.Jogadores.Values)
            {
                if (string.Equals(jogador.RespostaAtual, pergunta.RespostaCorreta, StringComparison.OrdinalIgnoreCase))
                {
                    jogador.PontuacaoTotal += pergunta.ValorPontuacao;
                    jogador.PontuacaoRodadaAtual += pergunta.ValorPontuacao;
                    acertaram.Add(jogador.Apelido);
                }
                else
                {
                    erraram.Add(jogador.Apelido);
                }
            }

            ranking = _roomState.ObterRanking(sala);
        }

        await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("TempoEsgotado", new
            {
                respostaCorreta = pergunta.RespostaCorreta,
                pontosPergunta = pergunta.ValorPontuacao,
                rankingAtual = ranking,
                acertaram,
                erraram
            }, ct);
    }

    public async Task AvancarOuFinalizarAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        bool temProximaPergunta = false;
        bool fimDeRodada = false;
        bool iniciarForcaAgora = false;
        bool iniciarImpostorAgora = false;
        bool iniciarBombermanAgora = false;
        bool fimDeJogo = false;
        RodadaSessao? rodadaEncerrada = null;

        lock (sala.SyncRoot)
        {
            var rodadaAtual = sala.Rodadas[sala.IndiceRodadaAtual];
            if (sala.IndicePerguntaAtual + 1 < rodadaAtual.Perguntas.Count && sala.Status != StatusSala.FimDeRodada)
            {
                sala.IndicePerguntaAtual++;
                temProximaPergunta = true;
            }
            else if (sala.Status != StatusSala.FimDeRodada && sala.Status != StatusSala.Finalizado)
            {
                var vencedor = sala.Jogadores.Values
                    .OrderByDescending(j => j.PontuacaoRodadaAtual)
                    .FirstOrDefault();

                if (vencedor != null)
                {
                    rodadaAtual.VencedorRodadaPlayerId = vencedor.PlayerId;
                    rodadaAtual.VencedorRodadaNome = vencedor.Apelido;
                }

                if (sala.Forca?.AgendadaParaFimRodada == true && sala.Forca.FilaRodadas.Count > 0)
                {
                    iniciarForcaAgora = true;
                }
                else if (sala.Impostor?.AgendadaParaFimRodada == true && sala.Impostor.FilaRodadas.Count > 0)
                {
                    iniciarImpostorAgora = true;
                }
                else if (sala.Bomberman?.AgendadaParaFimRodada == true && sala.Bomberman.ConfigPendente != null)
                {
                    iniciarBombermanAgora = true;
                }
                else
                {
                    sala.Status = StatusSala.FimDeRodada;
                    sala.AutoAvancoRestanteSegundos = 4;
                    fimDeRodada = true;
                    rodadaEncerrada = rodadaAtual;
                }
            }
            else if (sala.IndiceRodadaAtual + 1 < sala.Rodadas.Count)
            {
                sala.IndiceRodadaAtual++;
                sala.IndicePerguntaAtual = 0;
                foreach (var j in sala.Jogadores.Values)
                    j.PontuacaoRodadaAtual = 0;
                temProximaPergunta = true;
            }
            else
            {
                sala.Status = StatusSala.Finalizado;
                fimDeJogo = true;
            }
        }

        if (iniciarForcaAgora)
        {
            await IniciarProximaRodadaForcaAsync(sala, ct);
        }
        else if (iniciarImpostorAgora)
        {
            await IniciarProximaRodadaImpostorAsync(sala, ct);
        }
        else if (iniciarBombermanAgora)
        {
            await IniciarBombermanAsync(sala, ct);
        }
        else if (temProximaPergunta)
        {
            await EnviarPerguntaAtualAsync(sala, ct);
        }
        else if (fimDeRodada && rodadaEncerrada != null)
        {
            var ranking = _roomState.ObterRanking(sala);
            await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
                .SendAsync("FimDeRodada", new
                {
                    nomeTema = rodadaEncerrada.NomeTema,
                    vencedorRodada = rodadaEncerrada.VencedorRodadaNome != null
                        ? new { playerId = rodadaEncerrada.VencedorRodadaPlayerId, apelido = rodadaEncerrada.VencedorRodadaNome }
                        : null,
                    rankingGeral = ranking
                }, ct);
        }
        else if (fimDeJogo)
        {
            var ranking = _roomState.ObterRanking(sala);
            await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
                .SendAsync("JogoFinalizado", new { rankingFinal = ranking }, ct);
        }
    }

    public async Task IniciarProximaRodadaForcaAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        bool iniciada = false;
        lock (sala.SyncRoot)
        {
            if (sala.Forca == null || sala.Forca.FilaRodadas.Count == 0)
                return;

            var config = sala.Forca.FilaRodadas.Dequeue();
            IniciarRodadaForcaInterno(sala, config);
            iniciada = true;
        }

        if (iniciada)
        {
            await BroadcastForcaEstadoAsync(sala, ct);
        }
    }

    public async Task EncerrarSubJogoForcaAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        lock (sala.SyncRoot)
        {
            if (sala.Forca != null)
            {
                sala.Forca.Ativo = false;
                sala.Forca.AgendadaParaFimRodada = false;
                sala.Forca.FilaRodadas.Clear();
            }
            sala.Status = StatusSala.FimDeRodada;
            sala.AutoAvancoRestanteSegundos = 2;
        }

        await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("ForcaEncerrada", new { }, ct);

        await AvancarOuFinalizarAsync(sala, ct);
    }

    public static void IniciarRodadaForcaInterno(SalaAtiva sala, ForcaRodadaConfig config)
    {
        var forca = sala.Forca ??= new ForcaEstado();
        forca.Ativo = true;
        forca.AgendadaParaFimRodada = false;
        forca.SugestaoAtual = config.Sugestao;
        forca.PalavraSecreta = config.Palavra.Trim().ToUpperInvariant();
        forca.VidasIniciais = Math.Max(1, config.VidasPorJogador);
        forca.TempoTurnoSegundos = Math.Clamp(config.TempoTurnoSegundos, 3, 120);
        forca.LetrasTentadas = new List<string>();
        forca.PausaEntreEventosSegundos = 0;
        forca.StatusForca = StatusForca.EmTurno;

        forca.LetrasDescobertas = forca.PalavraSecreta
            .Select(c => char.IsLetterOrDigit(c) ? null : c.ToString())
            .ToArray();

        forca.VidasPorJogador = sala.Jogadores.Values
            .ToDictionary(j => j.PlayerId, _ => forca.VidasIniciais);

        forca.OrdemTurnos = sala.Jogadores.Values
            .Select(j => j.PlayerId)
            .OrderBy(_ => Random.Shared.Next())
            .ToList();

        forca.IndiceTurnoAtual = 0;
        forca.TempoRestanteTurno = forca.TempoTurnoSegundos;

        var primeiroId = forca.OrdemTurnos.FirstOrDefault();
        var primeiroNome = sala.Jogadores.Values.FirstOrDefault(j => j.PlayerId == primeiroId)?.Apelido ?? "";

        forca.UltimaAnimacao = string.IsNullOrEmpty(primeiroNome)
            ? null
            : new ForcaAnimacao
            {
                Tipo = "VEZ",
                JogadorNome = primeiroNome,
                Mensagem = $"Vez de {primeiroNome}"
            };

        sala.Status = StatusSala.SubJogoForca;
    }

    public static (bool ok, string? erro) ProcessarPalpiteForca(SalaAtiva sala, string connectionId, string palpiteRaw)
    {
        if (sala.Status != StatusSala.SubJogoForca || sala.Forca is not { Ativo: true, StatusForca: StatusForca.EmTurno } forca)
            return (false, "Nenhuma rodada da Forca em turno ativo.");

        if (!sala.Jogadores.TryGetValue(connectionId, out var jogador))
            return (false, "Jogador não encontrado.");

        if (forca.OrdemTurnos.Count == 0 || forca.OrdemTurnos[forca.IndiceTurnoAtual] != jogador.PlayerId)
            return (false, "Ainda não é a sua vez.");

        if (forca.TempoRestanteTurno <= 0)
            return (false, "Tempo do turno esgotado.");

        var palpite = palpiteRaw.Trim().ToUpperInvariant();
        if (string.IsNullOrEmpty(palpite))
            return (false, "Digite uma letra ou palavra.");

        var letrasFaltantes = forca.LetrasDescobertas.Count(l => l == null);

        if (palpite.Length > 1)
        {
            if (letrasFaltantes > 3)
                return (false, "Você só pode arriscar a palavra inteira quando faltarem 3 ou menos letras!");

            if (Normalizar(palpite) == Normalizar(forca.PalavraSecreta))
            {
                RevelarTodaPalavra(forca);
                MarcarVitoriaForca(jogador, forca);
            }
            else
            {
                PenalizarJogadorAtualPorErroOuTempo(sala, forca, "errou!!");
            }

            return (true, null);
        }

        // Palpite de 1 letra
        var letraNormalizada = Normalizar(palpite);
        if (forca.LetrasTentadas.Any(l => Normalizar(l) == letraNormalizada))
        {
            PenalizarJogadorAtualPorErroOuTempo(sala, forca, "errou (letra repetida)!!");
            return (true, null);
        }

        forca.LetrasTentadas.Add(palpite);
        bool acertouLetra = false;

        for (int i = 0; i < forca.PalavraSecreta.Length; i++)
        {
            if (forca.LetrasDescobertas[i] == null && Normalizar(forca.PalavraSecreta[i].ToString()) == letraNormalizada)
            {
                forca.LetrasDescobertas[i] = forca.PalavraSecreta[i].ToString();
                acertouLetra = true;
            }
        }

        if (acertouLetra)
        {
            if (forca.LetrasDescobertas.All(l => l != null))
            {
                MarcarVitoriaForca(jogador, forca);
            }
            else
            {
                AvancarParaProximoJogadorVivo(sala, forca);
                forca.UltimaAnimacao = new ForcaAnimacao
                {
                    Tipo = "ACERTO",
                    JogadorNome = jogador.Apelido,
                    Mensagem = $"{jogador.Apelido} acertou a letra '{palpite}'!"
                };
            }
        }
        else
        {
            PenalizarJogadorAtualPorErroOuTempo(sala, forca, "errou!!");
        }

        return (true, null);
    }

    private static void RevelarTodaPalavra(ForcaEstado forca)
    {
        for (int i = 0; i < forca.PalavraSecreta.Length; i++)
            forca.LetrasDescobertas[i] = forca.PalavraSecreta[i].ToString();
    }

    private static void MarcarVitoriaForca(JogadorSessao jogador, ForcaEstado forca)
    {
        jogador.PontuacaoTotal += 300;
        jogador.PontuacaoRodadaAtual += 300;
        forca.StatusForca = StatusForca.FimRodadaForca;
        forca.PausaEntreEventosSegundos = 4;
        forca.UltimaAnimacao = new ForcaAnimacao
        {
            Tipo = "GANHOU",
            JogadorNome = jogador.Apelido,
            Mensagem = $"{jogador.Apelido} ganhou! 🥳🎉😄"
        };
    }

    private static void PenalizarJogadorAtualPorErroOuTempo(SalaAtiva sala, ForcaEstado forca, string motivo)
    {
        if (forca.OrdemTurnos.Count == 0) return;

        var playerId = forca.OrdemTurnos[forca.IndiceTurnoAtual];
        var jogador = sala.Jogadores.Values.FirstOrDefault(j => j.PlayerId == playerId);
        var nome = jogador?.Apelido ?? "Jogador";

        var vidas = forca.VidasPorJogador.GetValueOrDefault(playerId, 1) - 1;
        forca.VidasPorJogador[playerId] = Math.Max(0, vidas);

        if (vidas <= 0)
        {
            forca.UltimaAnimacao = new ForcaAnimacao
            {
                Tipo = "ELIMINADO",
                JogadorNome = nome,
                Mensagem = $"{nome} foi eliminado!!"
            };
        }
        else
        {
            forca.UltimaAnimacao = new ForcaAnimacao
            {
                Tipo = "ERRO",
                JogadorNome = nome,
                Mensagem = $"{nome} {motivo}"
            };
        }

        var vivos = forca.OrdemTurnos.Count(id => forca.VidasPorJogador.GetValueOrDefault(id, 0) > 0);
        if (vivos == 0)
        {
            RevelarTodaPalavra(forca);
            forca.StatusForca = StatusForca.FimRodadaForca;
            forca.PausaEntreEventosSegundos = 4;
        }
        else
        {
            forca.PausaEntreEventosSegundos = 2;
        }
    }

    private static void AvancarParaProximoJogadorVivo(SalaAtiva sala, ForcaEstado forca)
    {
        if (forca.OrdemTurnos.Count == 0) return;

        for (int step = 1; step <= forca.OrdemTurnos.Count; step++)
        {
            var nextIdx = (forca.IndiceTurnoAtual + step) % forca.OrdemTurnos.Count;
            var candidateId = forca.OrdemTurnos[nextIdx];
            if (forca.VidasPorJogador.GetValueOrDefault(candidateId, 0) > 0)
            {
                forca.IndiceTurnoAtual = nextIdx;
                forca.TempoRestanteTurno = forca.TempoTurnoSegundos;
                var nome = sala.Jogadores.Values.FirstOrDefault(j => j.PlayerId == candidateId)?.Apelido ?? "";
                forca.UltimaAnimacao = new ForcaAnimacao
                {
                    Tipo = "VEZ",
                    JogadorNome = nome,
                    Mensagem = $"Vez de {nome}"
                };
                return;
            }
        }
    }

    private static string Normalizar(string input)
    {
        var decomposed = input.Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposed.Length);
        foreach (var ch in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
                sb.Append(ch);
        }
        return sb.ToString().ToUpperInvariant();
    }

    public async Task BroadcastForcaEstadoAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        object payload;
        lock (sala.SyncRoot)
        {
            var forca = sala.Forca!;
            var jogadorDaVezId = forca.OrdemTurnos.Count > 0 ? forca.OrdemTurnos[forca.IndiceTurnoAtual] : "";
            var jogadorDaVezNome = sala.Jogadores.Values.FirstOrDefault(j => j.PlayerId == jogadorDaVezId)?.Apelido ?? "";
            var letrasFaltantes = forca.LetrasDescobertas.Count(l => l == null);

            var jogadoresStatus = sala.Jogadores.Values.Select(j =>
            {
                var vidas = forca.VidasPorJogador.GetValueOrDefault(j.PlayerId, 0);
                return new
                {
                    playerId = j.PlayerId,
                    apelido = j.Apelido,
                    avatar = j.Avatar,
                    vidasRestantes = vidas,
                    eliminado = vidas <= 0,
                    naVez = j.PlayerId == jogadorDaVezId && forca.StatusForca == StatusForca.EmTurno
                };
            }).ToList();

            payload = new
            {
                ativo = forca.Ativo,
                sugestao = forca.SugestaoAtual,
                letrasDescobertas = forca.LetrasDescobertas,
                letrasTentadas = forca.LetrasTentadas,
                letrasFaltantes,
                podeArriscarPalavra = letrasFaltantes <= 3,
                vidasIniciais = forca.VidasIniciais,
                jogadorDaVezId,
                jogadorDaVezNome,
                tempoRestanteTurno = forca.TempoRestanteTurno,
                statusForca = forca.StatusForca.ToString(),
                rodadasNaFila = forca.FilaRodadas.Count,
                ultimaAnimacao = forca.UltimaAnimacao,
                jogadores = jogadoresStatus
            };
        }

        await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("ForcaEstadoAtualizado", payload, ct);
    }

    public async Task IniciarProximaRodadaImpostorAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        List<(string ConnectionId, bool EhImpostor, string Tema, string? Palavra)> enviosPrivados = new();
        bool iniciada = false;

        lock (sala.SyncRoot)
        {
            if (sala.Impostor == null || sala.Impostor.FilaRodadas.Count == 0 || sala.Jogadores.Count < 3)
                return;

            var config = sala.Impostor.FilaRodadas.Dequeue();
            IniciarRodadaImpostorInterno(sala, config);
            iniciada = true;

            foreach (var j in sala.Jogadores.Values)
            {
                bool ehImpostor = j.PlayerId == sala.Impostor.ImpostorPlayerId;
                enviosPrivados.Add((
                    j.ConnectionId,
                    ehImpostor,
                    sala.Impostor.TemaAtual,
                    ehImpostor ? null : sala.Impostor.PalavraSecreta
                ));
            }
        }

        if (iniciada)
        {
            foreach (var item in enviosPrivados)
            {
                await _hubContext.Clients.Client(item.ConnectionId).SendAsync("ImpostorPapelPrivado", new
                {
                    ehImpostor = item.EhImpostor,
                    tema = item.Tema,
                    palavraSecreta = item.Palavra
                }, ct);
            }
            await BroadcastImpostorEstadoAsync(sala, ct);
        }
    }

    public async Task EncerrarSubJogoImpostorAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        lock (sala.SyncRoot)
        {
            if (sala.Impostor != null)
            {
                sala.Impostor.Ativo = false;
                sala.Impostor.AgendadaParaFimRodada = false;
                sala.Impostor.FilaRodadas.Clear();
            }
            sala.Status = StatusSala.FimDeRodada;
            sala.AutoAvancoRestanteSegundos = 2;
        }

        await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("ImpostorEncerrado", new { }, ct);

        await AvancarOuFinalizarAsync(sala, ct);
    }

    public static void IniciarRodadaImpostorInterno(SalaAtiva sala, ImpostorRodadaConfig config)
    {
        var imp = sala.Impostor ??= new ImpostorEstado();
        imp.Ativo = true;
        imp.AgendadaParaFimRodada = false;
        imp.TemaAtual = config.Tema;
        imp.PalavraSecreta = config.PalavraSecreta.Trim();
        imp.TempoDiscussaoSegundos = Math.Clamp(config.TempoDiscussaoSegundos, 10, 300);
        imp.TempoVotacaoSegundos = Math.Clamp(config.TempoVotacaoSegundos, 10, 120);
        imp.TempoRestanteSegundos = imp.TempoDiscussaoSegundos;
        imp.Fase = FaseImpostor.Discussao;
        imp.Votos = new Dictionary<string, string>();
        imp.ImpostorDescoberto = null;
        imp.ResultadoMensagem = string.Empty;
        imp.PausaResultadoSegundos = 0;

        var listaJogadores = sala.Jogadores.Values.ToList();
        var sorteado = listaJogadores[Random.Shared.Next(listaJogadores.Count)];
        imp.ImpostorPlayerId = sorteado.PlayerId;

        sala.Status = StatusSala.SubJogoImpostor;
    }

    public static (bool ok, string? erro) RegistrarVotoImpostor(SalaAtiva sala, string connectionId, string alvoPlayerId)
    {
        if (sala.Status != StatusSala.SubJogoImpostor || sala.Impostor is not { Ativo: true, Fase: FaseImpostor.Votacao } imp)
            return (false, "A votação do Impostor não está aberta.");

        if (!sala.Jogadores.TryGetValue(connectionId, out var votante))
            return (false, "Jogador não encontrado.");

        if (votante.PlayerId == alvoPlayerId)
            return (false, "Você não pode votar em si mesmo.");

        if (!sala.Jogadores.Values.Any(j => j.PlayerId == alvoPlayerId))
            return (false, "Jogador alvo não encontrado.");

        imp.Votos[votante.PlayerId] = alvoPlayerId;

        if (imp.Votos.Count >= sala.Jogadores.Count)
        {
            ApurarVotacaoImpostorInterno(sala, imp);
        }

        return (true, null);
    }

    public static void ApurarVotacaoImpostorInterno(SalaAtiva sala, ImpostorEstado imp)
    {
        imp.Fase = FaseImpostor.Resultado;
        imp.PausaResultadoSegundos = 5;

        var contagem = imp.Votos.Values
            .GroupBy(id => id)
            .Select(g => new { PlayerId = g.Key, Total = g.Count() })
            .OrderByDescending(x => x.Total)
            .ToList();

        string? maisVotadoId = null;
        if (contagem.Count == 1 || (contagem.Count > 1 && contagem[0].Total > contagem[1].Total))
        {
            maisVotadoId = contagem[0].PlayerId;
        }

        var impostorJogador = sala.Jogadores.Values.FirstOrDefault(j => j.PlayerId == imp.ImpostorPlayerId);
        var impostorNome = impostorJogador?.Apelido ?? "Impostor";

        if (maisVotadoId == imp.ImpostorPlayerId)
        {
            imp.ImpostorDescoberto = true;
            imp.ResultadoMensagem = $"🎉 Impostor descoberto! Era {impostorNome}!";
            foreach (var j in sala.Jogadores.Values)
            {
                if (j.PlayerId != imp.ImpostorPlayerId)
                {
                    j.PontuacaoTotal += 200;
                    j.PontuacaoRodadaAtual += 200;
                }
            }
        }
        else
        {
            imp.ImpostorDescoberto = false;
            imp.ResultadoMensagem = $"🕵️ O Impostor venceu! Era {impostorNome}!";
            if (impostorJogador != null)
            {
                impostorJogador.PontuacaoTotal += 300;
                impostorJogador.PontuacaoRodadaAtual += 300;
            }
        }
    }

    public async Task BroadcastImpostorEstadoAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        object payload;
        lock (sala.SyncRoot)
        {
            var imp = sala.Impostor!;
            var impostorNome = sala.Jogadores.Values.FirstOrDefault(j => j.PlayerId == imp.ImpostorPlayerId)?.Apelido;

            var jogadoresStatus = sala.Jogadores.Values.Select(j => new
            {
                playerId = j.PlayerId,
                apelido = j.Apelido,
                avatar = j.Avatar,
                jaVotou = imp.Votos.ContainsKey(j.PlayerId),
                votosRecebidos = imp.Fase == FaseImpostor.Resultado
                    ? imp.Votos.Values.Count(v => v == j.PlayerId)
                    : 0
            }).ToList();

            payload = new
            {
                ativo = imp.Ativo,
                fase = imp.Fase.ToString(),
                tema = imp.TemaAtual,
                tempoRestante = imp.TempoRestanteSegundos,
                rodadasNaFila = imp.FilaRodadas.Count,
                impostorDescoberto = imp.ImpostorDescoberto,
                resultadoMensagem = imp.ResultadoMensagem,
                impostorReveladoNome = imp.Fase == FaseImpostor.Resultado ? impostorNome : null,
                palavraRevelada = imp.Fase == FaseImpostor.Resultado ? imp.PalavraSecreta : null,
                jogadores = jogadoresStatus
            };
        }

        await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("ImpostorEstadoAtualizado", payload, ct);
    }

    // ==================== SUBJOGO: ARENA BOMBERMAN ====================

    public async Task IniciarBombermanAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        bool iniciada = false;
        lock (sala.SyncRoot)
        {
            if (sala.Bomberman?.ConfigPendente == null)
                return;

            IniciarBombermanInterno(sala, sala.Bomberman.ConfigPendente);
            iniciada = true;
        }

        if (iniciada)
        {
            await BroadcastBombermanEstadoAsync(sala, ct);
        }
    }

    public async Task EncerrarSubJogoBombermanAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        lock (sala.SyncRoot)
        {
            if (sala.Bomberman != null)
            {
                sala.Bomberman.Ativo = false;
                sala.Bomberman.AgendadaParaFimRodada = false;
                sala.Bomberman.ConfigPendente = null;
            }
            sala.Status = StatusSala.FimDeRodada;
            sala.AutoAvancoRestanteSegundos = 2;
        }

        await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("BombermanEncerrado", new { }, ct);

        await AvancarOuFinalizarAsync(sala, ct);
    }

    public static void IniciarBombermanInterno(SalaAtiva sala, BombermanConfig config)
    {
        var bomb = sala.Bomberman ??= new BombermanEstado();
        bomb.Ativo = true;
        bomb.AgendadaParaFimRodada = false;
        bomb.ConfigPendente = null;
        bomb.Finalizado = false;
        bomb.VencedorNome = null;
        bomb.PausaFimTicks = 0;
        bomb.TicksRestantesJogo = Math.Clamp(config.DuracaoSegundos, 20, 300) * 10;
        bomb.Bombas = new List<BombermanBomba>();
        bomb.Explosoes = new List<BombermanExplosao>();
        bomb.PowerUps = new List<BombermanPowerUp>();
        bomb.UltimoEventoMensagem = null;
        bomb.UltimoEventoTipo = null;

        var mapa = new int[BombermanEstado.Altura][];
        for (int y = 0; y < BombermanEstado.Altura; y++)
        {
            mapa[y] = new int[BombermanEstado.Largura];
            for (int x = 0; x < BombermanEstado.Largura; x++)
            {
                bool borda = x == 0 || y == 0 || x == BombermanEstado.Largura - 1 || y == BombermanEstado.Altura - 1;
                bool pilar = x % 2 == 0 && y % 2 == 0;
                if (borda || pilar)
                {
                    mapa[y][x] = 1; // Parede fixa
                }
                else
                {
                    bool zonaSegura =
                        (x <= 2 && y <= 2) ||
                        (x >= BombermanEstado.Largura - 3 && y <= 2) ||
                        (x <= 2 && y >= BombermanEstado.Altura - 3) ||
                        (x >= BombermanEstado.Largura - 3 && y >= BombermanEstado.Altura - 3);

                    mapa[y][x] = !zonaSegura && Random.Shared.NextDouble() < 0.55 ? 2 : 0;
                }
            }
        }
        bomb.Mapa = mapa;

        var spawns = new (int X, int Y, string Cor)[]
        {
            (1, 1, "#38bdf8"),
            (BombermanEstado.Largura - 2, 1, "#f472b6"),
            (1, BombermanEstado.Altura - 2, "#34d399"),
            (BombermanEstado.Largura - 2, BombermanEstado.Altura - 2, "#fbbf24"),
            (6, 1, "#a78bfa"),
            (6, BombermanEstado.Altura - 2, "#fb7185"),
        };

        bomb.Jogadores = new Dictionary<string, BombermanJogador>();
        int idx = 0;
        foreach (var j in sala.Jogadores.Values)
        {
            var sp = spawns[idx % spawns.Length];
            idx++;
            bomb.Jogadores[j.PlayerId] = new BombermanJogador
            {
                PlayerId = j.PlayerId,
                Apelido = j.Apelido,
                Avatar = j.Avatar,
                Cor = sp.Cor,
                X = sp.X,
                Y = sp.Y,
                Vidas = Math.Max(1, config.VidasIniciais),
                MaxBombas = 1,
                Alcance = 2
            };
        }

        sala.Status = StatusSala.SubJogoBomberman;
    }

    public static bool ProcessarAcaoBomberman(SalaAtiva sala, string connectionId, string acao)
    {
        if (sala.Status != StatusSala.SubJogoBomberman || sala.Bomberman is not { Ativo: true, Finalizado: false } bomb)
            return false;

        if (!sala.Jogadores.TryGetValue(connectionId, out var jogadorSessao))
            return false;

        if (!bomb.Jogadores.TryGetValue(jogadorSessao.PlayerId, out var jogador) || jogador.Eliminado)
            return false;

        var cmd = acao.Trim().ToUpperInvariant();
        if (cmd == "BOMB")
        {
            var bombasAtivasDoJogador = bomb.Bombas.Count(b => b.OwnerPlayerId == jogador.PlayerId);
            var jaTemBombaAqui = bomb.Bombas.Any(b => b.X == jogador.X && b.Y == jogador.Y);
            if (bombasAtivasDoJogador < jogador.MaxBombas && !jaTemBombaAqui)
            {
                bomb.Bombas.Add(new BombermanBomba
                {
                    OwnerPlayerId = jogador.PlayerId,
                    X = jogador.X,
                    Y = jogador.Y,
                    Alcance = jogador.Alcance,
                    TicksRestantes = 25
                });
                return true;
            }
            return false;
        }

        int nx = jogador.X;
        int ny = jogador.Y;
        switch (cmd)
        {
            case "UP": ny--; break;
            case "DOWN": ny++; break;
            case "LEFT": nx--; break;
            case "RIGHT": nx++; break;
            default: return false;
        }

        if (nx <= 0 || ny <= 0 || nx >= BombermanEstado.Largura - 1 || ny >= BombermanEstado.Altura - 1)
            return false;

        if (bomb.Mapa[ny][nx] != 0)
            return false;

        if (bomb.Bombas.Any(b => b.X == nx && b.Y == ny))
            return false;

        jogador.X = nx;
        jogador.Y = ny;

        var powerUp = bomb.PowerUps.FirstOrDefault(p => p.X == nx && p.Y == ny);
        if (powerUp != null)
        {
            bomb.PowerUps.Remove(powerUp);
            if (powerUp.Tipo == "ALCANCE") jogador.Alcance = Math.Min(6, jogador.Alcance + 1);
            if (powerUp.Tipo == "BOMBA") jogador.MaxBombas = Math.Min(4, jogador.MaxBombas + 1);
        }

        return true;
    }

    private async Task ProcessarTickBombermanAsync(SalaAtiva sala, CancellationToken ct)
    {
        bool encerrar = false;

        lock (sala.SyncRoot)
        {
            if (sala.Bomberman is not { Ativo: true } bomb)
                return;

            if (bomb.Finalizado)
            {
                bomb.PausaFimTicks--;
                if (bomb.PausaFimTicks <= 0)
                    encerrar = true;
            }
            else
            {
                bomb.TicksRestantesJogo--;
                bomb.UltimoEventoMensagem = null;
                bomb.UltimoEventoTipo = null;

                foreach (var j in bomb.Jogadores.Values)
                {
                    if (j.InvencivelTicks > 0) j.InvencivelTicks--;
                }

                // Atualiza explosões existentes
                for (int i = bomb.Explosoes.Count - 1; i >= 0; i--)
                {
                    bomb.Explosoes[i].TicksRestantes--;
                    if (bomb.Explosoes[i].TicksRestantes <= 0)
                        bomb.Explosoes.RemoveAt(i);
                }

                // Atualiza bombas e explode as que zeraram
                var explodirFila = new Queue<BombermanBomba>();
                foreach (var b in bomb.Bombas)
                {
                    b.TicksRestantes--;
                    if (b.TicksRestantes <= 0)
                        explodirFila.Enqueue(b);
                }

                while (explodirFila.Count > 0)
                {
                    var b = explodirFila.Dequeue();
                    if (!bomb.Bombas.Remove(b)) continue;
                    ExplodirBomba(bomb, b, explodirFila);
                }

                // Verifica dano em jogadores nas explosões ativas
                foreach (var j in bomb.Jogadores.Values.Where(p => !p.Eliminado && p.InvencivelTicks == 0))
                {
                    if (bomb.Explosoes.Any(e => e.X == j.X && e.Y == j.Y))
                    {
                        j.Vidas = Math.Max(0, j.Vidas - 1);
                        j.InvencivelTicks = 15; // 1.5s de invencibilidade
                        if (j.Eliminado)
                        {
                            bomb.UltimoEventoMensagem = $"💥 {j.Apelido} foi eliminado!";
                            bomb.UltimoEventoTipo = "erro";
                        }
                    }
                }

                var vivos = bomb.Jogadores.Values.Where(p => !p.Eliminado).ToList();
                bool fimPorSobrevivencia = bomb.Jogadores.Count >= 2 && vivos.Count <= 1;
                bool fimPorTempo = bomb.TicksRestantesJogo <= 0;

                if (fimPorSobrevivencia || fimPorTempo)
                {
                    bomb.Finalizado = true;
                    bomb.PausaFimTicks = 40; // 4s
                    var vencedor = vivos.OrderByDescending(v => v.Vidas).FirstOrDefault();
                    if (vencedor != null && sala.Jogadores.Values.FirstOrDefault(sj => sj.PlayerId == vencedor.PlayerId) is { } sessaoVencedor)
                    {
                        sessaoVencedor.PontuacaoTotal += 300;
                        sessaoVencedor.PontuacaoRodadaAtual += 300;
                        bomb.VencedorNome = vencedor.Apelido;
                        bomb.UltimoEventoMensagem = $"🏆 {vencedor.Apelido} venceu a Arena Bomberman!";
                        bomb.UltimoEventoTipo = "acerto";
                    }
                    else
                    {
                        bomb.UltimoEventoMensagem = "💥 Empate na Arena Bomberman!";
                        bomb.UltimoEventoTipo = "erro";
                    }
                }
            }
        }

        if (encerrar)
        {
            await EncerrarSubJogoBombermanAsync(sala, ct);
        }
        else
        {
            await BroadcastBombermanEstadoAsync(sala, ct);
        }
    }

    private static void ExplodirBomba(BombermanEstado bomb, BombermanBomba bomba, Queue<BombermanBomba> cadeia)
    {
        AdicionarExplosao(bomb, bomba.X, bomba.Y, cadeia);
        var dirs = new (int dx, int dy)[] { (1, 0), (-1, 0), (0, 1), (0, -1) };

        foreach (var (dx, dy) in dirs)
        {
            for (int step = 1; step <= bomba.Alcance; step++)
            {
                int tx = bomba.X + dx * step;
                int ty = bomba.Y + dy * step;

                if (tx <= 0 || ty <= 0 || tx >= BombermanEstado.Largura - 1 || ty >= BombermanEstado.Altura - 1)
                    break;

                if (bomb.Mapa[ty][tx] == 1)
                    break;

                AdicionarExplosao(bomb, tx, ty, cadeia);

                if (bomb.Mapa[ty][tx] == 2)
                {
                    bomb.Mapa[ty][tx] = 0; // Destrói caixa
                    if (Random.Shared.NextDouble() < 0.35)
                    {
                        bomb.PowerUps.Add(new BombermanPowerUp
                        {
                            X = tx,
                            Y = ty,
                            Tipo = Random.Shared.NextDouble() < 0.5 ? "ALCANCE" : "BOMBA"
                        });
                    }
                    break;
                }
            }
        }
    }

    private static void AdicionarExplosao(BombermanEstado bomb, int x, int y, Queue<BombermanBomba> cadeia)
    {
        bomb.Explosoes.Add(new BombermanExplosao { X = x, Y = y, TicksRestantes = 5 });
        var outraBomba = bomb.Bombas.FirstOrDefault(b => b.X == x && b.Y == y);
        if (outraBomba != null)
            cadeia.Enqueue(outraBomba);
    }

    public async Task BroadcastBombermanEstadoAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        object payload;
        lock (sala.SyncRoot)
        {
            var bomb = sala.Bomberman!;
            payload = new
            {
                ativo = bomb.Ativo,
                largura = BombermanEstado.Largura,
                altura = BombermanEstado.Altura,
                tempoRestanteSegundos = Math.Max(0, (int)Math.Ceiling(bomb.TicksRestantesJogo / 10.0)),
                mapa = bomb.Mapa,
                jogadores = bomb.Jogadores.Values.Select(j => new
                {
                    playerId = j.PlayerId,
                    apelido = j.Apelido,
                    avatar = j.Avatar,
                    cor = j.Cor,
                    x = j.X,
                    y = j.Y,
                    vidas = j.Vidas,
                    eliminado = j.Eliminado,
                    alcance = j.Alcance,
                    maxBombas = j.MaxBombas
                }).ToList(),
                bombas = bomb.Bombas.Select(b => new { x = b.X, y = b.Y, ticks = b.TicksRestantes }).ToList(),
                explosoes = bomb.Explosoes.Select(e => new { x = e.X, y = e.Y }).ToList(),
                powerUps = bomb.PowerUps.Select(p => new { x = p.X, y = p.Y, tipo = p.Tipo }).ToList(),
                finalizado = bomb.Finalizado,
                vencedorNome = bomb.VencedorNome,
                ultimoEventoMensagem = bomb.UltimoEventoMensagem,
                ultimoEventoTipo = bomb.UltimoEventoTipo
            };
        }

        await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("BombermanEstadoAtualizado", payload, ct);
    }
}
