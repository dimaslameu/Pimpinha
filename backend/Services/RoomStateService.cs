using System.Collections.Concurrent;
using QuizBackend.Models;

namespace QuizBackend.Services;

public class RoomStateService
{
    private readonly ConcurrentDictionary<string, SalaAtiva> _salas = new(StringComparer.OrdinalIgnoreCase);
    private readonly ConcurrentDictionary<string, string> _tvToRoom = new(StringComparer.OrdinalIgnoreCase);

    public SalaAtiva CriarSala(string hostConnectionId, CriarSalaRequest request)
    {
        var codigoSala = GerarCodigoUnico(6, isNumeric: true);
        var codigoTV = "TV-" + GerarCodigoUnico(4, isNumeric: true);

        var sala = new SalaAtiva
        {
            CodigoSala = codigoSala,
            CodigoTV = codigoTV,
            HostConnectionId = hostConnectionId,
            TituloJogo = string.IsNullOrWhiteSpace(request.Titulo) ? "Quiz" : request.Titulo,
            EmojiJogo = string.IsNullOrWhiteSpace(request.Emoji) ? "🎯" : request.Emoji,
            TempoLimitePorPergunta = request.TempoLimite > 0 ? request.TempoLimite : 20,
            Status = StatusSala.Lobby,
            Rodadas = request.Rodadas.Select(r => new RodadaSessao
            {
                NomeTema = r.NomeTema,
                Perguntas = r.Perguntas
            }).ToList()
        };

        _salas[codigoSala] = sala;
        _tvToRoom[codigoTV] = codigoSala;
        return sala;
    }

    public SalaAtiva? ObterSala(string codigoSala) =>
        _salas.TryGetValue(codigoSala.Trim(), out var sala) ? sala : null;

    public SalaAtiva? ObterSalaPorCodigoTV(string codigoTV)
    {
        if (_tvToRoom.TryGetValue(codigoTV.Trim(), out var codigoSala))
            return ObterSala(codigoSala);
        return null;
    }

    public IEnumerable<SalaAtiva> ObterSalasEmAndamento() =>
        _salas.Values.Where(s => s.Status == StatusSala.EmAndamento);

    public IEnumerable<SalaAtiva> ObterSalasAtivas() =>
        _salas.Values.Where(s => s.Status != StatusSala.Lobby && s.Status != StatusSala.Finalizado);

    public List<RankingItemDto> ObterRanking(SalaAtiva sala) =>
        sala.Jogadores.Values
            .OrderByDescending(j => j.PontuacaoTotal)
            .ThenBy(j => j.Apelido)
            .Select(j => new RankingItemDto(j.PlayerId, j.Apelido, j.Avatar, j.PontuacaoTotal, j.PontuacaoRodadaAtual))
            .ToList();

    private string GerarCodigoUnico(int length, bool isNumeric)
    {
        const string digits = "0123456789";
        var random = Random.Shared;
        string code;
        do
        {
            code = new string(Enumerable.Range(0, length)
                .Select(_ => digits[random.Next(digits.Length)])
                .ToArray());
        } while (_salas.ContainsKey(code) || _tvToRoom.ContainsKey("TV-" + code));
        return code;
    }
}
