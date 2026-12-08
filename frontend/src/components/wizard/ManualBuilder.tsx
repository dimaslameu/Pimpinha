import React, { useState } from 'react';
import { useQuizSession } from '../../contexts/QuizSessionContext';
import { Pergunta, Rodada } from '../../types/quiz';

const API_BASE = import.meta.env.VITE_API_URL || '';
const LETRAS = ['A', 'B', 'C', 'D', 'E'];

export const ManualBuilder: React.FC = () => {
  const { setScreen, criarSala } = useQuizSession();
  const [titulo, setTitulo] = useState('Meu Quiz Customizado');
  const [emoji, setEmoji] = useState('🧠');
  const [tempoLimite, setTempoLimite] = useState(20);
  const [rodadas, setRodadas] = useState<Rodada[]>([
    { nomeTema: 'Rodada 1', perguntas: [] },
  ]);

  const [rodadaIdx, setRodadaIdx] = useState(0);
  const [enunciado, setEnunciado] = useState('');
  const [valorPontuacao, setValorPontuacao] = useState(100);
  const [imagemUrl, setImagemUrl] = useState('');
  const [alternativas, setAlternativas] = useState<string[]>(['', '', '', '']);
  const [respostaCorreta, setRespostaCorreta] = useState('A');

  const handleUploadImagem = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_BASE}/api/media/upload`, {
      method: 'POST',
      body: form,
    });
    if (res.ok) {
      const data = await res.json();
      setImagemUrl(data.imagemUrl);
    }
  };

  const adicionarPergunta = () => {
    if (!enunciado.trim()) return;
    const altsValidas = alternativas
      .map((texto, i) => ({ letra: LETRAS[i], texto: texto.trim() }))
      .filter((a) => a.texto.length > 0);

    if (altsValidas.length < 2) return;

    const nova: Pergunta = {
      enunciado: enunciado.trim(),
      valorPontuacao,
      imagemUrl: imagemUrl.trim() || null,
      alternativas: altsValidas,
      respostaCorreta,
    };

    setRodadas((prev) =>
      prev.map((r, idx) =>
        idx === rodadaIdx ? { ...r, perguntas: [...r.perguntas, nova] } : r
      )
    );

    setEnunciado('');
    setImagemUrl('');
    setAlternativas(['', '', '', '']);
    setRespostaCorreta('A');
  };

  const adicionarRodada = () => {
    setRodadas((prev) => [
      ...prev,
      { nomeTema: `Rodada ${prev.length + 1}`, perguntas: [] },
    ]);
    setRodadaIdx(rodadas.length);
  };

  const totalPerguntas = rodadas.reduce((acc, r) => acc + r.perguntas.length, 0);

  return (
    <div className="card builder-card">
      <h2>✍️ Criar Quiz do Zero</h2>

      <div className="row-inputs">
        <input
          type="text"
          placeholder="Título do Jogo"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
        <input
          type="text"
          className="emoji-input"
          value={emoji}
          onChange={(e) => setEmoji(e.target.value)}
          maxLength={4}
        />
        <input
          type="number"
          min={5}
          max={120}
          value={tempoLimite}
          onChange={(e) => setTempoLimite(Number(e.target.value))}
          title="Tempo por pergunta (segundos)"
        />
      </div>

      <div className="rodada-tabs">
        {rodadas.map((r, idx) => (
          <button
            key={idx}
            type="button"
            className={`tab-btn ${idx === rodadaIdx ? 'active' : ''}`}
            onClick={() => setRodadaIdx(idx)}
          >
            {r.nomeTema} ({r.perguntas.length})
          </button>
        ))}
        <button type="button" className="tab-btn add-tab" onClick={adicionarRodada}>
          + Rodada
        </button>
      </div>

      <div className="rodada-editor">
        <label>Tema da Rodada</label>
        <input
          type="text"
          value={rodadas[rodadaIdx].nomeTema}
          onChange={(e) =>
            setRodadas((prev) =>
              prev.map((r, idx) =>
                idx === rodadaIdx ? { ...r, nomeTema: e.target.value } : r
              )
            )
          }
        />

        <label>Nova Pergunta</label>
        <input
          type="text"
          placeholder="Enunciado da questão"
          value={enunciado}
          onChange={(e) => setEnunciado(e.target.value)}
        />

        <div className="row-inputs">
          <input
            type="number"
            min={10}
            step={10}
            value={valorPontuacao}
            onChange={(e) => setValorPontuacao(Number(e.target.value))}
            placeholder="Pontos"
          />
          <input type="file" accept="image/*" onChange={handleUploadImagem} />
        </div>
        {imagemUrl && <small>Imagem anexada: {imagemUrl}</small>}

        <div className="alts-grid">
          {alternativas.map((alt, i) => (
            <div key={i} className="alt-row">
              <span>{LETRAS[i]})</span>
              <input
                type="text"
                placeholder={`Alternativa ${LETRAS[i]}`}
                value={alt}
                onChange={(e) => {
                  const copy = [...alternativas];
                  copy[i] = e.target.value;
                  setAlternativas(copy);
                }}
              />
            </div>
          ))}
          {alternativas.length < 5 && (
            <button
              type="button"
              className="btn-link"
              onClick={() => setAlternativas([...alternativas, ''])}
            >
              + Adicionar alternativa E
            </button>
          )}
        </div>

        <label>Resposta Correta</label>
        <select
          value={respostaCorreta}
          onChange={(e) => setRespostaCorreta(e.target.value)}
        >
          {alternativas.map((_, i) => (
            <option key={LETRAS[i]} value={LETRAS[i]}>
              {LETRAS[i]}
            </option>
          ))}
        </select>

        <button type="button" className="btn-secondary" onClick={adicionarPergunta}>
          + Adicionar Pergunta à Rodada
        </button>
      </div>

      <div className="actions-row">
        <button className="btn-secondary" onClick={() => setScreen('WIZARD_STEP1')}>
          ← Voltar
        </button>
        <button
          className="btn-primary"
          disabled={totalPerguntas === 0}
          onClick={() => criarSala(titulo, emoji, tempoLimite, rodadas)}
        >
          Abrir Sala ({totalPerguntas} perguntas) →
        </button>
      </div>
    </div>
  );
};
