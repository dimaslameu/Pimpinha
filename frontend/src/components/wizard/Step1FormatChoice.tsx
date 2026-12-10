import React from 'react';
import { useQuizSession } from '../../contexts/QuizSessionContext';

export const Step1FormatChoice: React.FC = () => {
  const { setScreen, setTemplateEmEdicao } = useQuizSession();

  return (
    <div className="card">
      <h2>Passo 1: Escolha o Formato</h2>
      <p className="subtitle">Como deseja montar o seu quiz?</p>

      <div className="choice-grid">
        <button
          className="choice-card"
          onClick={() => {
            setTemplateEmEdicao(null);
            setScreen('WIZARD_MANUAL');
          }}
        >
          <span className="choice-icon">✍️</span>
          <strong>Criar do zero</strong>
          <span>Crie rodadas e perguntas manualmente</span>
        </button>

        <button className="choice-card" onClick={() => setScreen('WIZARD_TEMPLATES')}>
          <span className="choice-icon">📦</span>
          <strong>Modelos pré-prontos</strong>
          <span>Escolha um jogo pronto, altere o emoji e personalize</span>
        </button>
      </div>

      <button className="btn-secondary" onClick={() => setScreen('HOME')}>
        ← Voltar
      </button>
    </div>
  );
};
