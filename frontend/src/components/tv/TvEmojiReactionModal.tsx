import React, { useEffect, useState } from 'react';
import {
  EMOJI_ANIMATION_PACK,
  EmojiAnimationItem,
  ReactionTipo,
  sortearAnimacaoSemRepeticao,
} from '../../utils/emojiAnimationPack';

export interface TvReactionPayload {
  key: string | number;
  tipo: ReactionTipo;
  titulo: string;
  subtitulo?: string;
  forcedAnimId?: string;
}

interface TvEmojiReactionModalProps {
  reaction: TvReactionPayload | null;
  durationMs?: number;
}

export const TvEmojiReactionModal: React.FC<TvEmojiReactionModalProps> = ({
  reaction,
  durationMs = 2500,
}) => {
  const [visible, setVisible] = useState(false);
  const [animItem, setAnimItem] = useState<EmojiAnimationItem | null>(null);

  useEffect(() => {
    if (!reaction) {
      setVisible(false);
      return;
    }

    const picked = reaction.forcedAnimId
      ? EMOJI_ANIMATION_PACK.find((a) => a.id === reaction.forcedAnimId) ||
        sortearAnimacaoSemRepeticao(reaction.tipo)
      : sortearAnimacaoSemRepeticao(reaction.tipo);
    setAnimItem(picked);
    setVisible(true);

    const timer = setTimeout(() => {
      setVisible(false);
    }, durationMs);

    return () => clearTimeout(timer);
  }, [reaction?.key, durationMs]);

  if (!visible || !reaction || !animItem) return null;

  return (
    <div className="tv-reaction-modal-backdrop" role="dialog" aria-live="polite">
      <div className={`tv-reaction-modal ${reaction.tipo} ${animItem.animClass}`}>
        <div className="tv-reaction-emojis">
          {animItem.emojis.map((emoji, idx) => (
            <span key={idx} className="tv-reaction-emoji-item" style={{ animationDelay: `${idx * 0.1}s` }}>
              {emoji}
            </span>
          ))}
        </div>
        <div className="tv-reaction-badge">{animItem.label}</div>
        <h2 className="tv-reaction-title">{reaction.titulo}</h2>
        {reaction.subtitulo && <p className="tv-reaction-subtitle">{reaction.subtitulo}</p>}
      </div>
    </div>
  );
};
