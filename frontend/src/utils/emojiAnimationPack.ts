export type ReactionTipo = 'acerto' | 'erro';

export interface EmojiAnimationItem {
  id: string;
  tipo: ReactionTipo;
  emojis: string[];
  label: string;
  animClass: string;
}

export const EMOJI_ANIMATION_PACK: EmojiAnimationItem[] = [
  // 5 animações de Acerto
  {
    id: 'confetti',
    tipo: 'acerto',
    emojis: ['🎉', '🥳', '🎊'],
    label: 'Festa Total!',
    animClass: 'anim-confetti',
  },
  {
    id: 'rocket',
    tipo: 'acerto',
    emojis: ['🚀', '✨', '🌟'],
    label: 'Decolou!',
    animClass: 'anim-rocket',
  },
  {
    id: 'trophy',
    tipo: 'acerto',
    emojis: ['🏆', '👑', '🔥'],
    label: 'Mandou Bem!',
    animClass: 'anim-trophy',
  },
  {
    id: 'genius',
    tipo: 'acerto',
    emojis: ['⚡', '🧠', '💡'],
    label: 'Genial!',
    animClass: 'anim-genius',
  },
  {
    id: 'fireworks',
    tipo: 'acerto',
    emojis: ['🎆', '🎇', '🤩'],
    label: 'Show de Bola!',
    animClass: 'anim-fireworks',
  },
  // 5 animações de Erro
  {
    id: 'bomb',
    tipo: 'erro',
    emojis: ['💥', '💣', '😵'],
    label: 'Explodiu!',
    animClass: 'anim-bomb',
  },
  {
    id: 'skull',
    tipo: 'erro',
    emojis: ['💀', '👻', '🕯️'],
    label: 'Deu Ruim!',
    animClass: 'anim-skull',
  },
  {
    id: 'rain',
    tipo: 'erro',
    emojis: ['🌧️', '😭', '💔'],
    label: 'Que Pena!',
    animClass: 'anim-rain',
  },
  {
    id: 'shake',
    tipo: 'erro',
    emojis: ['🤦', '❌', '🚨'],
    label: 'Ops, Errou!',
    animClass: 'anim-shake',
  },
  {
    id: 'tornado',
    tipo: 'erro',
    emojis: ['🌪️', '😵‍💫', '🫠'],
    label: 'Passou Longe!',
    animClass: 'anim-tornado',
  },
];

const bags: Record<ReactionTipo, EmojiAnimationItem[]> = {
  acerto: [],
  erro: [],
};

const lastUsedId: Record<ReactionTipo, string | null> = {
  acerto: null,
  erro: null,
};

function refillBag(tipo: ReactionTipo) {
  const pool = EMOJI_ANIMATION_PACK.filter((a) => a.tipo === tipo);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Evita repetir o último item da rodada anterior na borda do baralho
  if (pool.length > 1 && pool[pool.length - 1].id === lastUsedId[tipo]) {
    [pool[0], pool[pool.length - 1]] = [pool[pool.length - 1], pool[0]];
  }
  bags[tipo] = pool;
}

/**
 * Sorteia uma animação do pack sem repetição até esgotar todas da categoria.
 * Pode ser reutilizado por qualquer Quiz ou SubJogo.
 */
export function sortearAnimacaoSemRepeticao(tipo: ReactionTipo): EmojiAnimationItem {
  if (bags[tipo].length === 0) {
    refillBag(tipo);
  }
  const chosen = bags[tipo].pop()!;
  lastUsedId[tipo] = chosen.id;
  return chosen;
}
