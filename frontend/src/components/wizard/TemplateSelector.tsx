import React, { useEffect, useState } from 'react';
import { useQuizSession } from '../../contexts/QuizSessionContext';
import { JogoPronto } from '../../types/quiz';

const API_BASE = import.meta.env.VITE_API_URL || '';
const EMOJIS = ['🌍', '🦁', '⚡', '🧠', '🎮', '🚀', '🏆', '🎬'];

export const TemplateSelector: React.FC = () => {
  const { setScreen, criarSala, setTemplateEmEdicao } = useQuizSession();
  const [templates, setTemplates] = useState<JogoPronto[]>([]);
  const [selected, setSelected] = useState<JogoPronto | null>(null);
  const [emoji, setEmoji] = useState('🎯');
  const [extraTema, setExtraTema] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/api/templates`)
      .then((r) => r.json())
      .then((data: JogoPronto[]) => setTemplates(data))
      .catch(() => {});
  }, []);

  const handleSelect = (t: JogoPronto) => {
    setSelected(t);
    setEmoji(t.emoji);
  };

  const handleAbrirSala = () => {
    if (!selected) return;
    const rodadas = [...selected.rodadas];
    if (extraTema.trim()) {
      rodadas.push({
        nomeTema: extraTema.trim(),
        perguntas: [
          {
            enunciado: `Pergunta bônus sobre ${extraTema.trim()}!`,
            valorPontuacao: 150,
            respostaCorreta: 'A',
            alternativas: [
              { letra: 'A', texto: 'Verdadeiro' },
              { letra: 'B', texto: 'Falso' },
            ],
          },
        ],
      });
    }
    criarSala(selected.titulo, emoji, selected.tempoLimiteSegundos, rodadas);
  };

  return (
    <div className="card">
      <h2>📦 Modelos Pré-prontos</h2>
      <p className="subtitle">Selecione um modelo e personalize o emoji</p>

      <div className="template-list">
        {templates.map((t) => (
          <button
            key={t.id}
            className={`template-item ${selected?.id === t.id ? 'active' : ''}`}
            onClick={() => handleSelect(t)}
          >
            <span className="template-emoji">{t.emoji}</span>
            <div>
              <strong>{t.titulo}</strong>
              <small>
                {t.rodadas.length} rodadas • {t.tempoLimiteSegundos}s/pergunta
              </small>
            </div>
          </button>
        ))}
      </div>

      {selected && (
        <div className="customize-box">
          <label>Personalizar Emoji:</label>
          <div className="emoji-picker">
            {EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                className={`emoji-btn ${emoji === em ? 'active' : ''}`}
                onClick={() => setEmoji(em)}
              >
                {em}
              </button>
            ))}
          </div>

          <label>Adicionar Rodada Extra (opcional):</label>
          <input
            type="text"
            placeholder="Ex: Rodada Bônus"
            value={extraTema}
            onChange={(e) => setExtraTema(e.target.value)}
          />
        </div>
      )}

      <div className="actions-row">
        <button className="btn-secondary" onClick={() => setScreen('WIZARD_STEP1')}>
          ← Voltar
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={!selected}
          onClick={() => {
            if (!selected) return;
            setTemplateEmEdicao(selected);
            setScreen('WIZARD_MANUAL');
          }}
        >
          ✏️ Editar Jogo
        </button>
        <button
          className="btn-primary"
          disabled={!selected}
          onClick={handleAbrirSala}
        >
          Abrir Sala →
        </button>
      </div>
    </div>
  );
};
