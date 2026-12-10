import React, { useEffect, useState } from 'react';

interface PimpinhaSplashProps {
  onFinish: () => void;
}

export const PimpinhaIcon: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 120 90"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Corpo salsicha gordinha preto e canela */}
    <ellipse cx="52" cy="54" rx="34" ry="18" fill="#18181b" />
    <ellipse cx="56" cy="60" rx="22" ry="11" fill="#d97706" />
    {/* Rabinho */}
    <path d="M19 48 Q8 34 15 26" stroke="#18181b" strokeWidth="6" strokeLinecap="round" />
    {/* Patinhas */}
    <rect x="28" y="64" width="9" height="14" rx="4.5" fill="#d97706" />
    <rect x="68" y="64" width="9" height="14" rx="4.5" fill="#d97706" />
    {/* Cabeça */}
    <circle cx="86" cy="36" r="16" fill="#18181b" />
    {/* Focinho caramelo */}
    <ellipse cx="97" cy="41" rx="10" ry="7" fill="#d97706" />
    <circle cx="105" cy="38" r="3" fill="#09090b" />
    {/* Orelha caída */}
    <ellipse cx="77" cy="38" rx="6" ry="11" transform="rotate(14 77 38)" fill="#09090b" />
    {/* Sobrancelha caramelo e olhinho */}
    <ellipse cx="89" cy="28" rx="3" ry="1.6" fill="#f59e0b" />
    <circle cx="90" cy="33" r="2.6" fill="#ffffff" />
    <circle cx="91" cy="33" r="1.5" fill="#09090b" />
    {/* Coleira e medalhinha rosa */}
    <path d="M72 45 Q84 52 93 48" stroke="#ec4899" strokeWidth="5" strokeLinecap="round" />
    <circle cx="86" cy="54" r="4.5" fill="#f472b6" stroke="#fbcfe8" strokeWidth="1" />
  </svg>
);

export const PimpinhaSplash: React.FC<PimpinhaSplashProps> = ({ onFinish }) => {
  const [stage, setStage] = useState<'run' | 'wag' | 'fade'>('run');

  useEffect(() => {
    const t1 = setTimeout(() => setStage('wag'), 1350);
    const t2 = setTimeout(() => setStage('fade'), 2450);
    const t3 = setTimeout(() => onFinish(), 3050);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onFinish]);

  return (
    <div
      className={`pimpinha-splash ${stage === 'fade' ? 'fade-out' : ''}`}
      onClick={onFinish}
      role="presentation"
    >
      <div className="pimpinha-stage">
        <div className={`pimpinha-runner ${stage !== 'run' ? 'arrived' : ''}`}>
          <svg
            viewBox="0 0 180 120"
            className="pimpinha-svg"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Pimpinha correndo"
          >
            {/* Rabinho animado */}
            <g className={stage === 'wag' ? 'pimpinha-tail-wag' : 'pimpinha-tail-idle'}>
              <path d="M26 62 Q10 42 20 30" stroke="#18181b" strokeWidth="8" strokeLinecap="round" fill="none" />
            </g>

            {/* Patinhas de trás */}
            <rect className={stage === 'run' ? 'paw-a' : ''} x="38" y="82" width="12" height="22" rx="6" fill="#b45309" />
            <rect className={stage === 'run' ? 'paw-b' : ''} x="108" y="82" width="12" height="22" rx="6" fill="#b45309" />

            {/* Corpo salsicha gordinha */}
            <ellipse cx="80" cy="70" rx="50" ry="25" fill="#18181b" />
            <ellipse cx="86" cy="79" rx="34" ry="15" fill="#d97706" />

            {/* Patinhas da frente */}
            <rect className={stage === 'run' ? 'paw-b' : ''} x="48" y="84" width="12" height="22" rx="6" fill="#d97706" />
            <rect className={stage === 'run' ? 'paw-a' : ''} x="118" y="84" width="12" height="22" rx="6" fill="#d97706" />

            {/* Cabeça */}
            <circle cx="132" cy="45" r="22" fill="#18181b" />
            {/* Focinho caramelo */}
            <ellipse cx="148" cy="52" rx="14" ry="10" fill="#d97706" />
            <circle cx="160" cy="48" r="4" fill="#09090b" />

            {/* Orelha caída */}
            <ellipse cx="118" cy="48" rx="8" ry="15" transform="rotate(14 118 48)" fill="#09090b" />

            {/* Sobrancelha e olhinho brilhante */}
            <ellipse cx="136" cy="34" rx="4" ry="2.2" fill="#f59e0b" />
            <circle cx="138" cy="41" r="3.6" fill="#ffffff" />
            <circle cx="139.5" cy="41" r="2" fill="#09090b" />

            {/* Coleira rosa e plaquinha */}
            <path d="M111 58 Q128 67 142 62" stroke="#ec4899" strokeWidth="7" strokeLinecap="round" fill="none" />
            <circle cx="130" cy="71" r="6" fill="#f472b6" stroke="#fbcfe8" strokeWidth="1.5" />

            {/* Osso na boca quando chega */}
            {stage !== 'run' && (
              <g className="pimpinha-bone-mouth" transform="translate(150, 52) rotate(-10)">
                <rect x="0" y="3" width="22" height="7" rx="3" fill="#fef3c7" />
                <circle cx="0" cy="3" r="4" fill="#fef3c7" />
                <circle cx="0" cy="10" r="4" fill="#fef3c7" />
                <circle cx="22" cy="3" r="4" fill="#fef3c7" />
                <circle cx="22" cy="10" r="4" fill="#fef3c7" />
              </g>
            )}
          </svg>

          {stage === 'wag' && (
            <div className="pimpinha-hearts">💖 🐾 ✨</div>
          )}
        </div>

        {/* Osso no chão esperando a Pimpinha */}
        {stage === 'run' && <div className="pimpinha-floor-bone">🦴</div>}

        <div className="pimpinha-ground" />
      </div>

      <h1 className="pimpinha-splash-title">🐾 Pimpinha Quiz</h1>
      <p className="pimpinha-splash-skip">Toque para pular</p>
    </div>
  );
};
