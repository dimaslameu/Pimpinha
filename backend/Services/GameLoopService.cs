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
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            foreach (var sala in _roomState.ObterSalasEmAndamento())
            {
                bool tempoEsgotado = false;
                int segundosRestantes;

                lock (sala.SyncRoot)
                {
                    if (sala.Status != StatusSala.EmAndamento)
                        continue;

                    sala.TempoRestanteSegundos--;
                    segundosRestantes = Math.Max(0, sala.TempoRestanteSegundos);

                    if (sala.TempoRestanteSegundos <= 0)
                    {
                        sala.Status = StatusSala.ResultadoPergunta;
                        tempoEsgotado = true;
                    }
                }

                await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
                    .SendAsync("TimerAtualizado", new { segundosRestantes }, stoppingToken);

                if (tempoEsgotado)
                {
                    await FinalizarPerguntaAsync(sala, stoppingToken);
                }
            }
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

        // Nota: RespostaCorreta NÃO é enviada neste payload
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
                }
            }

            ranking = _roomState.ObterRanking(sala);
        }

        await _hubContext.Clients.Group($"room:{sala.CodigoSala}")
            .SendAsync("TempoEsgotado", new
            {
                respostaCorreta = pergunta.RespostaCorreta,
                pontosPergunta = pergunta.ValorPontuacao,
                rankingAtual = ranking
            }, ct);
    }

    public async Task AvancarOuFinalizarAsync(SalaAtiva sala, CancellationToken ct = default)
    {
        bool temProximaPergunta = false;
        bool fimDeRodada = false;
        bool fimDeJogo = false;
        RodadaSessao? rodadaEncerrada = null;

        lock (sala.SyncRoot)
        {
            var rodadaAtual = sala.Rodadas[sala.IndiceRodadaAtual];
            if (sala.IndicePerguntaAtual + 1 < rodadaAtual.Perguntas.Count)
            {
                sala.IndicePerguntaAtual++;
                temProximaPergunta = true;
            }
            else if (sala.Status != StatusSala.FimDeRodada && sala.Status != StatusSala.Finalizado)
            {
                // Apura vencedor da rodada atual
                var vencedor = sala.Jogadores.Values
                    .OrderByDescending(j => j.PontuacaoRodadaAtual)
                    .FirstOrDefault();

                if (vencedor != null)
                {
                    rodadaAtual.VencedorRodadaPlayerId = vencedor.PlayerId;
                    rodadaAtual.VencedorRodadaNome = vencedor.Apelido;
                }

                sala.Status = StatusSala.FimDeRodada;
                fimDeRodada = true;
                rodadaEncerrada = rodadaAtual;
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

        if (temProximaPergunta)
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
}
