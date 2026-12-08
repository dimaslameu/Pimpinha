import React, { useState } from 'react';
import { useQuizSession } from '../../contexts/QuizSessionContext';
import { Pergunta, Rodada } from '../../types/quiz';

const API_BASE = import.meta.env.VITE_API_URL || '';
const LETRAS = ['A', 'B', 'C', 'D', 'E'];

const PROMPT_MODELO_MARKDOWN = `# Gerador de Quiz Multiplayer (Formato JSON)

Gere um quiz completo seguindo **estritamente** as regras e o formato JSON abaixo.
Retorne **apenas** um bloco JSON válido (sem texto extra antes ou depois).

## Regras do Quiz
- \`titulo\`: string (nome do jogo)
- \`emoji\`: string (1 emoji representativo, ex: "🧠")
- \`tempoLimiteSegundos\`: número inteiro entre 5 e 120 (tempo por pergunta em segundos)
- \`rodadas\`: lista com 1 ou mais rodadas, cada uma contendo:
  - \`nomeTema\`: string (tema da rodada)
  - \`perguntas\`: lista com 1 ou mais perguntas, cada uma contendo:
    - \`enunciado\`: string (texto da pergunta)
    - \`valorPontuacao\`: número inteiro positivo (ex: 100, 150, 200)
    - \`imagemUrl\`: \`null\` (ou URL de imagem opcional)
    - \`alternativas\`: lista com **2 a 5** objetos \`{ "letra": "A".."E", "texto": "..." }\`
    - \`respostaCorreta\`: string com a letra exata da alternativa correta (\`"A"\`, \`"B"\`, \`"C"\`, \`"D"\` ou \`"E"\`)

## Exemplo de Estrutura JSON Esperada
\`\`\`json
{
  "titulo": "Desafio de Tecnologia",
  "emoji": "💻",
  "tempoLimiteSegundos": 20,
  "rodadas": [
    {
      "nomeTema": "Programação",
      "perguntas": [
        {
          "enunciado": "Qual linguagem roda nativamente nos navegadores web?",
          "valorPontuacao": 100,
          "imagemUrl": null,
          "alternativas": [
            { "letra": "A", "texto": "Python" },
            { "letra": "B", "texto": "JavaScript" },
            { "letra": "C", "texto": "C#" },
            { "letra": "D", "texto": "Ruby" }
          ],
          "respostaCorreta": "B"
        }
      ]
    }
  ]
}
\`\`\``;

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
  const [erroPergunta, setErroPergunta] = useState<string | null>(null);

  const [modeloJson, setModeloJson] = useState('');
  const [copiadoModelo, setCopiadoModelo] = useState(false);
  const [modeloMsg, setModeloMsg] = useState<string | null>(null);

  const [salvando, setSalvando] = useState(false);
  const [salvoMsg, setSalvoMsg] = useState<string | null>(null);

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
    if (!enunciado.trim()) {
      setErroPergunta('⚠️ O campo "Nova Pergunta" é obrigatório.');
      return;
    }

    const altsValidas = alternativas
      .map((texto, i) => ({ letra: LETRAS[i], texto: texto.trim() }))
      .filter((a) => a.texto.length > 0);

    if (altsValidas.length < 2) {
      setErroPergunta('⚠️ Preencha pelo menos 2 alternativas.');
      return;
    }

    setErroPergunta(null);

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

  const copiarModeloMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(PROMPT_MODELO_MARKDOWN);
      setCopiadoModelo(true);
      setTimeout(() => setCopiadoModelo(false), 2500);
    } catch {
      setModeloMsg('❌ Não foi possível copiar automaticamente.');
    }
  };

  const aplicarModeloJson = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setModeloMsg(null);
      return;
    }

    const cleaned = trimmed
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    try {
      const parsed = JSON.parse(cleaned);
      if (!Array.isArray(parsed.rodadas) || parsed.rodadas.length === 0) {
        setModeloMsg('❌ JSON inválido: campo "rodadas" deve conter ao menos 1 rodada.');
        return;
      }

      const rodadasNormalizadas: Rodada[] = parsed.rodadas.map((r: Rodada, i: number) => ({
        nomeTema: r.nomeTema || `Rodada ${i + 1}`,
        perguntas: Array.isArray(r.perguntas)
          ? r.perguntas.map((p: Pergunta) => ({
              enunciado: String(p.enunciado || ''),
              valorPontuacao: Number(p.valorPontuacao) || 100,
              imagemUrl: p.imagemUrl || null,
              alternativas: Array.isArray(p.alternativas)
                ? p.alternativas.slice(0, 5).map((a, idx) => ({
                    letra: (a.letra || LETRAS[idx]).toUpperCase(),
                    texto: String(a.texto || ''),
                  }))
                : [],
              respostaCorreta: String(p.respostaCorreta || 'A').toUpperCase(),
            }))
          : [],
      }));

      const totalImportadas = rodadasNormalizadas.reduce(
        (acc, r) => acc + r.perguntas.length,
        0
      );

      if (totalImportadas === 0) {
        setModeloMsg('❌ O JSON não possui perguntas válidas.');
        return;
      }

      if (parsed.titulo) setTitulo(String(parsed.titulo));
      if (parsed.emoji) setEmoji(String(parsed.emoji));
      if (parsed.tempoLimiteSegundos) setTempoLimite(Number(parsed.tempoLimiteSegundos));

      setRodadas(rodadasNormalizadas);
      setRodadaIdx(0);
      setModeloMsg(
        `✅ Quiz importado: ${rodadasNormalizadas.length} rodada(s) e ${totalImportadas} pergunta(s)!`
      );
    } catch {
      setModeloMsg('❌ JSON inválido. Verifique o formato retornado pela IA.');
    }
  };

  const handleModeloChange = (value: string) => {
    setModeloJson(value);
    const trimmed = value.trim();
    if (trimmed.endsWith('}') || trimmed.endsWith('```')) {
      aplicarModeloJson(value);
    } else {
      setModeloMsg(null);
    }
  };

  const totalPerguntas = rodadas.reduce((acc, r) => acc + r.perguntas.length, 0);

  const salvarQuizNoBanco = async () => {
    if (totalPerguntas === 0 || salvando) return;
    setSalvando(true);
    setSalvoMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: titulo.trim() || 'Meu Quiz Customizado',
          emoji: emoji.trim() || '🧠',
          tempoLimiteSegundos: tempoLimite,
          rodadas,
        }),
      });
      if (res.ok) {
        setSalvoMsg('✅ Quiz salvo no banco com sucesso!');
      } else {
        setSalvoMsg('❌ Erro ao salvar quiz no banco.');
      }
    } catch {
      setSalvoMsg('❌ Falha de comunicação ao salvar quiz.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="card builder-card">
      <h2>✍️ Criar Quiz do Zero</h2>

      <div className="modelo-pronto-box">
        <label htmlFor="modelo-pronto">Modelo Pronto (Cole o JSON gerado pela IA)</label>
        <div className="modelo-pronto-row">
          <textarea
            id="modelo-pronto"
            rows={4}
            placeholder='Cole aqui o JSON gerado pela IA...'
            value={modeloJson}
            onChange={(e) => handleModeloChange(e.target.value)}
          />
          <div className="modelo-pronto-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={copiarModeloMarkdown}
            >
              {copiadoModelo ? '✓ Modelo Copiado!' : '📋 Copiar Modelo IA'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!modeloJson.trim()}
              onClick={() => aplicarModeloJson(modeloJson)}
            >
              📥 Aplicar JSON
            </button>
          </div>
        </div>
        {modeloMsg && <small className="modelo-feedback">{modeloMsg}</small>}
      </div>

      <div className="field-group">
        <label htmlFor="titulo-jogo">Título do Jogo</label>
        <input
          id="titulo-jogo"
          type="text"
          placeholder="Título do Jogo"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
      </div>

      <div className="row-inputs">
        <div className="field-group">
          <label htmlFor="emoji-jogo">Emoji</label>
          <input
            id="emoji-jogo"
            type="text"
            className="emoji-input"
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            maxLength={4}
          />
        </div>
        <div className="field-group flex-1">
          <label htmlFor="tempo-limite">Tempo por pergunta (segundos)</label>
          <input
            id="tempo-limite"
            type="number"
            min={5}
            max={120}
            value={tempoLimite}
            onChange={(e) => setTempoLimite(Number(e.target.value))}
          />
        </div>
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
        <div className="field-group">
          <label htmlFor="tema-rodada">Tema da Rodada</label>
          <input
            id="tema-rodada"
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
        </div>

        <div className="field-group">
          <label htmlFor="nova-pergunta">Nova Pergunta *</label>
          <input
            id="nova-pergunta"
            type="text"
            placeholder="Enunciado da questão (obrigatório)"
            value={enunciado}
            onChange={(e) => {
              setEnunciado(e.target.value);
              if (erroPergunta) setErroPergunta(null);
            }}
            required
          />
        </div>

        <div className="row-inputs">
          <div className="field-group">
            <label htmlFor="valor-pontos">Pontuação (pts)</label>
            <input
              id="valor-pontos"
              type="number"
              min={10}
              step={10}
              value={valorPontuacao}
              onChange={(e) => setValorPontuacao(Number(e.target.value))}
              placeholder="Pontos"
            />
          </div>
          <div className="field-group flex-1">
            <label htmlFor="imagem-pergunta">Imagem da Pergunta (opcional)</label>
            <input
              id="imagem-pergunta"
              type="file"
              accept="image/*"
              onChange={handleUploadImagem}
            />
          </div>
        </div>
        {imagemUrl && <small>Imagem anexada: {imagemUrl}</small>}

        <div className="alts-grid">
          <label>Alternativas</label>
          {alternativas.map((alt, i) => (
            <div key={i} className="alt-row">
              <label htmlFor={`alt-${LETRAS[i]}`}>{LETRAS[i]})</label>
              <input
                id={`alt-${LETRAS[i]}`}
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

        <div className="field-group">
          <label htmlFor="resposta-correta">Resposta Correta</label>
          <select
            id="resposta-correta"
            value={respostaCorreta}
            onChange={(e) => setRespostaCorreta(e.target.value)}
          >
            {alternativas.map((_, i) => (
              <option key={LETRAS[i]} value={LETRAS[i]}>
                {LETRAS[i]}
              </option>
            ))}
          </select>
        </div>

        {erroPergunta && <p className="validation-error">{erroPergunta}</p>}

        <button type="button" className="btn-secondary" onClick={adicionarPergunta}>
          + Adicionar Pergunta à Rodada
        </button>
      </div>

      {salvoMsg && <p className="subtitle" style={{ marginTop: '1rem' }}>{salvoMsg}</p>}

      <div className="actions-row">
        <button className="btn-secondary" onClick={() => setScreen('WIZARD_STEP1')}>
          ← Voltar
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={totalPerguntas === 0 || salvando}
          onClick={salvarQuizNoBanco}
        >
          {salvando ? 'Salvando...' : '💾 Salvar Quiz'}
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
