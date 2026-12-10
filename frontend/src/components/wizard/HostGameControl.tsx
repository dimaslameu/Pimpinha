import React, { useState } from 'react';
import { useQuizSession } from '../../contexts/QuizSessionContext';

export const HostGameControl: React.FC = () => {
  const {
    jogadores,
    perguntaAtual,
    tempoRestante,
    respostaCorreta,
    fimDeRodada,
    jogoFinalizado,
    ranking,
    proximaPergunta,
    aumentarFonteTV,
    tvFontScale,
    avancoAutomatico,
    configurarAvancoAutomatico,
    forcaEstado,
    forcaAgendada,
    forcaFilaCount,
    adicionarRodadaForca,
    enviarPreviewForcaTV,
    encerrarSubJogoForca,
    impostorEstado,
    impostorAgendado,
    impostorFilaCount,
    adicionarRodadaImpostor,
    avancarFaseImpostor,
    encerrarSubJogoImpostor,
    bombermanEstado,
    bombermanAgendado,
    iniciarOuAgendarBomberman,
    encerrarSubJogoBomberman,
  } = useQuizSession();

  const [mostrarSubJogo, setMostrarSubJogo] = useState(false);
  const [subJogoTipo, setSubJogoTipo] = useState<'FORCA' | 'IMPOSTOR' | 'BOMBERMAN'>('FORCA');

  // Estado Forca
  const [sugestao, setSugestao] = useState('');
  const [palavra, setPalavra] = useState('');
  const [vidas, setVidas] = useState(5);
  const [tempoTurno, setTempoTurno] = useState(10);
  const [previewAtivo, setPreviewAtivo] = useState(false);
  const [erroForca, setErroForca] = useState<string | null>(null);

  // Estado Impostor
  const [temaImpostor, setTemaImpostor] = useState('');
  const [palavraImpostor, setPalavraImpostor] = useState('');
  const [tempoDiscussao, setTempoDiscussao] = useState(30);
  const [tempoVotacao, setTempoVotacao] = useState(20);
  const [erroImpostor, setErroImpostor] = useState<string | null>(null);

  // Estado Bomberman
  const [duracaoBomberman, setDuracaoBomberman] = useState(90);
  const [vidasBomberman, setVidasBomberman] = useState(3);

  const algumSubJogoAtivo = !!(forcaEstado?.ativo || impostorEstado?.ativo || bombermanEstado?.ativo);
  const temMinimoImpostor = jogadores.length >= 3;

  const handleAdicionarOuComecarForca = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!palavra.trim()) {
      setErroForca('⚠️ O campo Palavra é obrigatório.');
      return;
    }
    setErroForca(null);
    const iniciarAposRodada = !forcaEstado?.ativo;
    await adicionarRodadaForca(sugestao.trim(), palavra.trim(), vidas, tempoTurno, iniciarAposRodada);
    setPreviewAtivo(false);
    setSugestao('');
    setPalavra('');
  };

  const handleAdicionarOuComecarImpostor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!temMinimoImpostor) {
      setErroImpostor('⚠️ O SubJogo Impostor exige no mínimo 3 jogadores logados.');
      return;
    }
    if (!palavraImpostor.trim()) {
      setErroImpostor('⚠️ O campo Palavra Secreta é obrigatório.');
      return;
    }
    setErroImpostor(null);
    const iniciarAposRodada = !impostorEstado?.ativo;
    await adicionarRodadaImpostor(
      temaImpostor.trim(),
      palavraImpostor.trim(),
      tempoDiscussao,
      tempoVotacao,
      iniciarAposRodada
    );
    setTemaImpostor('');
    setPalavraImpostor('');
  };

  const togglePreviewTV = async () => {
    const proximo = !previewAtivo;
    setPreviewAtivo(proximo);
    await enviarPreviewForcaTV(sugestao, palavra, vidas, tempoTurno, proximo);
  };

  return (
    <div className="card">
      <h2>🎮 Controle do Administrador</h2>

      {jogoFinalizado ? (
        <div>
          <h3>🏆 Partida Finalizada!</h3>
          <ol className="ranking-list">
            {ranking.map((r, i) => (
              <li key={r.playerId}>
                <span>#{i + 1} {r.apelido}</span>
                <strong>{r.pontuacaoTotal} pts</strong>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <>
          <div className="auto-advance-box">
            <span className="auto-advance-label">Avanço das Perguntas:</span>
            <label className="radio-option">
              <input
                type="radio"
                name="avancoModo"
                checked={!avancoAutomatico}
                onChange={() => configurarAvancoAutomatico(false)}
              />
              Manual
            </label>
            <label className="radio-option">
              <input
                type="radio"
                name="avancoModo"
                checked={avancoAutomatico}
                onChange={() => configurarAvancoAutomatico(true)}
              />
              Automático
            </label>
          </div>

          {forcaEstado?.ativo ? (
            <div className="forca-host-status">
              <h3>🪢 SubJogo Ativo: Jogo da Forca</h3>
              <p>Sugestão: <strong>{forcaEstado.sugestao || 'Sem dica'}</strong></p>
              <p>
                Vez de: <strong>{forcaEstado.jogadorDaVezNome}</strong> (⏱ {forcaEstado.tempoRestanteTurno}s)
              </p>
              <p>Rodadas na fila: <strong>{forcaFilaCount}</strong></p>
              <button
                type="button"
                className="btn-secondary"
                onClick={encerrarSubJogoForca}
              >
                ⏹️ Encerrar SubJogo e Voltar ao Quiz
              </button>
            </div>
          ) : impostorEstado?.ativo ? (
            <div className="forca-host-status">
              <h3>🕵️ SubJogo Ativo: Impostor</h3>
              <p>Tema: <strong>{impostorEstado.tema || 'Geral'}</strong></p>
              <p>
                Fase: <strong>{impostorEstado.fase}</strong> (⏱ {impostorEstado.tempoRestante}s)
              </p>
              <p>Rodadas na fila: <strong>{impostorFilaCount}</strong></p>
              <div className="actions-row" style={{ marginTop: '0.5rem' }}>
                {impostorEstado.fase === 'Discussao' && (
                  <button type="button" className="btn-primary" onClick={avancarFaseImpostor}>
                    🗳️ Ir para Votação
                  </button>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={encerrarSubJogoImpostor}
                >
                  ⏹️ Encerrar Impostor e Voltar ao Quiz
                </button>
              </div>
            </div>
          ) : bombermanEstado?.ativo ? (
            <div className="forca-host-status">
              <h3>💣 SubJogo Ativo: Arena Bomberman</h3>
              <p>Tempo restante: <strong>⏱ {bombermanEstado.tempoRestanteSegundos}s</strong></p>
              <p>
                Sobreviventes:{' '}
                <strong>
                  {bombermanEstado.jogadores.filter((j) => !j.eliminado).length} / {bombermanEstado.jogadores.length}
                </strong>
              </p>
              <button type="button" className="btn-secondary" onClick={encerrarSubJogoBomberman}>
                ⏹️ Encerrar Bomberman e Voltar ao Quiz
              </button>
            </div>
          ) : (
            <>
              <div className="game-header">
                <span className="tema-badge">
                  {perguntaAtual?.temaRodada || fimDeRodada?.nomeTema}
                </span>
                <span className="timer-badge">⏱ {tempoRestante}s</span>
              </div>

              <p className="question-text">{perguntaAtual?.enunciado}</p>
            </>
          )}

          <div className="actions-row">
            <button type="button" className="btn-secondary" onClick={aumentarFonteTV}>
              🔍 Aumentar Fonte da TV ({Math.round(tvFontScale * 100)}%)
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => setMostrarSubJogo((prev) => !prev)}
            >
              🎲 SubJogo
            </button>

            {!algumSubJogoAtivo && !avancoAutomatico && (respostaCorreta || fimDeRodada) && (
              <button className="btn-primary" onClick={proximaPergunta}>
                {fimDeRodada ? '➡️ Próxima Rodada / Finalizar' : '➡️ Próxima Pergunta'}
              </button>
            )}
          </div>

          {(mostrarSubJogo || algumSubJogoAtivo) && (
            <div className="subjogo-panel">
              <div className="rodada-tabs" style={{ marginBottom: '1rem' }}>
                <button
                  type="button"
                  className={`tab-btn ${subJogoTipo === 'FORCA' ? 'active' : ''}`}
                  onClick={() => setSubJogoTipo('FORCA')}
                >
                  🪢 Jogo da Forca
                </button>
                <button
                  type="button"
                  className={`tab-btn ${subJogoTipo === 'IMPOSTOR' ? 'active' : ''}`}
                  onClick={() => setSubJogoTipo('IMPOSTOR')}
                >
                  🕵️ Impostor (mín. 3)
                </button>
                <button
                  type="button"
                  className={`tab-btn ${subJogoTipo === 'BOMBERMAN' ? 'active' : ''}`}
                  onClick={() => setSubJogoTipo('BOMBERMAN')}
                >
                  💣 Arena Bomberman
                </button>
              </div>

              {subJogoTipo === 'FORCA' ? (
                <form onSubmit={handleAdicionarOuComecarForca}>
                  <h3>🪢 Configurar Jogo da Forca (em memória)</h3>
                  {forcaAgendada && !forcaEstado?.ativo && (
                    <p className="subjogo-scheduled">
                      ⏳ Forca agendada! Começará automaticamente ao final da rodada atual ({forcaFilaCount} rodada(s) na fila).
                    </p>
                  )}

                  <div className="field-group">
                    <label htmlFor="forca-sugestao">Sugestão da palavra</label>
                    <input
                      id="forca-sugestao"
                      type="text"
                      placeholder="Ex: Animal marinho"
                      value={sugestao}
                      onChange={(e) => setSugestao(e.target.value)}
                    />
                  </div>

                  <div className="row-inputs">
                    <div className="field-group flex-1">
                      <label htmlFor="forca-palavra">Palavra *</label>
                      <input
                        id="forca-palavra"
                        type="text"
                        placeholder="Palavra secreta"
                        value={palavra}
                        onChange={(e) => {
                          setPalavra(e.target.value);
                          if (erroForca) setErroForca(null);
                        }}
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label htmlFor="forca-vidas">Vidas</label>
                      <input
                        id="forca-vidas"
                        type="number"
                        min={1}
                        max={20}
                        value={vidas}
                        onChange={(e) => setVidas(Number(e.target.value))}
                      />
                    </div>
                    <div className="field-group">
                      <label htmlFor="forca-tempo">Tempo (s)</label>
                      <input
                        id="forca-tempo"
                        type="number"
                        min={3}
                        max={120}
                        value={tempoTurno}
                        onChange={(e) => setTempoTurno(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  {erroForca && <p className="validation-error">{erroForca}</p>}

                  <div className="actions-row" style={{ marginTop: '0.5rem' }}>
                    {!forcaEstado?.ativo && (
                      <button type="button" className="btn-secondary" onClick={togglePreviewTV}>
                        {previewAtivo ? '🙈 Ocultar Preview TV' : '👁️ Preview na TV'}
                      </button>
                    )}
                    <button type="submit" className="btn-primary">
                      {forcaEstado?.ativo
                        ? '➕ Adicionar Nova Rodada de Forca'
                        : '▶️ Começar após a rodada atual'}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleAdicionarOuComecarImpostor}>
                  <h3>🕵️ Configurar SubJogo Impostor (em memória)</h3>
                  {!temMinimoImpostor && (
                    <p className="validation-error">
                      ⚠️ São necessários no mínimo 3 jogadores logados na sala (atual: {jogadores.length}).
                    </p>
                  )}
                  {impostorAgendado && !impostorEstado?.ativo && (
                    <p className="subjogo-scheduled">
                      ⏳ Impostor agendado! Começará automaticamente ao final da rodada atual ({impostorFilaCount} rodada(s) na fila).
                    </p>
                  )}

                  <div className="field-group">
                    <label htmlFor="imp-tema">Tema / Dica</label>
                    <input
                      id="imp-tema"
                      type="text"
                      placeholder="Ex: Lugares, Animais, Profissões"
                      value={temaImpostor}
                      onChange={(e) => setTemaImpostor(e.target.value)}
                    />
                  </div>

                  <div className="row-inputs">
                    <div className="field-group flex-1">
                      <label htmlFor="imp-palavra">Palavra Secreta *</label>
                      <input
                        id="imp-palavra"
                        type="text"
                        placeholder="Ex: Elefante"
                        value={palavraImpostor}
                        onChange={(e) => {
                          setPalavraImpostor(e.target.value);
                          if (erroImpostor) setErroImpostor(null);
                        }}
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label htmlFor="imp-disc">Discussão (s)</label>
                      <input
                        id="imp-disc"
                        type="number"
                        min={10}
                        max={300}
                        value={tempoDiscussao}
                        onChange={(e) => setTempoDiscussao(Number(e.target.value))}
                      />
                    </div>
                    <div className="field-group">
                      <label htmlFor="imp-vot">Votação (s)</label>
                      <input
                        id="imp-vot"
                        type="number"
                        min={10}
                        max={120}
                        value={tempoVotacao}
                        onChange={(e) => setTempoVotacao(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  {erroImpostor && <p className="validation-error">{erroImpostor}</p>}

                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={!temMinimoImpostor}
                  >
                    {impostorEstado?.ativo
                      ? '➕ Adicionar Nova Rodada de Impostor'
                      : '▶️ Começar Impostor após a rodada atual'}
                  </button>
                </form>
              )}
              {subJogoTipo === 'BOMBERMAN' && (
                <div>
                  <h3>💣 Configurar Arena Bomberman (em memória)</h3>
                  {bombermanAgendado && !bombermanEstado?.ativo && (
                    <p className="subjogo-scheduled">
                      ⏳ Arena Bomberman agendada! Começará automaticamente ao final da rodada atual.
                    </p>
                  )}
                  <div className="row-inputs">
                    <div className="field-group flex-1">
                      <label htmlFor="bomb-duracao">Duração (segundos)</label>
                      <input
                        id="bomb-duracao"
                        type="number"
                        min={20}
                        max={300}
                        value={duracaoBomberman}
                        onChange={(e) => setDuracaoBomberman(Number(e.target.value))}
                      />
                    </div>
                    <div className="field-group flex-1">
                      <label htmlFor="bomb-vidas">Vidas por jogador</label>
                      <input
                        id="bomb-vidas"
                        type="number"
                        min={1}
                        max={10}
                        value={vidasBomberman}
                        onChange={(e) => setVidasBomberman(Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => iniciarOuAgendarBomberman(duracaoBomberman, vidasBomberman, true)}
                  >
                    ▶️ Começar Bomberman após a rodada atual
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
