import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  compact?: boolean;
  showSubtitle?: boolean;
  variant?: 'default' | 'ghost';
  animated?: boolean;
}

/**
 * Identidad visual arquitectónica de Inversor Colombia (Cinematic Noir + Midnight Editorial).
 * Monograma geométrico propio sin iconos genéricos: columnas de precisión cuantitativa
 * en marco 0px con acento carmesí (#ef4444).
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  compact = false,
  showSubtitle = false,
  variant = 'default',
  animated = false,
}) => {
  const boxSize = size === 'sm' ? 30 : size === 'lg' ? 46 : 36;
  const isGhost = variant === 'ghost';

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: size === 'sm' ? '9px' : '12px',
        opacity: isGhost ? 0.16 : 1,
        userSelect: 'none',
      }}
    >
      {/* Monograma SVG Geométrico 0px */}
      <svg
        width={boxSize}
        height={boxSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={animated ? 'noir-logo-mark' : undefined}
        style={{ flexShrink: 0, display: 'block' }}
      >
        <defs>
          <linearGradient id="metallicGreenGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1f7a5b" />
            <stop offset="50%" stopColor="#34b889" />
            <stop offset="100%" stopColor="#5ee0b2" />
          </linearGradient>
          <linearGradient id="metallicGrayGrad" x1="0" y1="0" x2="0" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#232a30" />
            <stop offset="100%" stopColor="#13171a" />
          </linearGradient>
        </defs>
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          fill="url(#metallicGrayGrad)"
          stroke={isGhost ? 'rgba(190,206,214,0.4)' : 'rgba(52,184,137,0.42)'}
          strokeWidth="1.5"
        />
        {/* Barra I (Monolito Base) */}
        <rect x="8" y="19" width="4.5" height="13" fill="#cbd5dc" />
        {/* Barra Central (Ascenso Andino / Vela Cuantitativa) */}
        <rect x="16.5" y="13" width="4.5" height="19" fill="#e2e8ee" />
        {/* Barra Derecha (Máximo Estructural) */}
        <rect x="25" y="8" width="4.5" height="24" fill="#f1f5f9" />
        {/* Acento Verde Metalizado (Sello Editorial) */}
        <rect x="25" y="8" width="4.5" height="5" fill="url(#metallicGreenGrad)" />
        {/* Línea de Horizonte de Precisión */}
        <line x1="8" y1="34.5" x2="32" y2="34.5" stroke="url(#metallicGreenGrad)" strokeWidth="1.5" />
      </svg>

      {/* Tipografía Editorial de Alto Contraste */}
      <div style={{ minWidth: 0, lineHeight: 1.05 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '6px',
            flexWrap: 'nowrap',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: size === 'sm' ? '0.88rem' : size === 'lg' ? '1.35rem' : '1.02rem',
              letterSpacing: '-0.03em',
              color: '#f1f5f9',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            INVERSOR
          </span>
          <span
            style={{
              fontFamily: 'var(--font-editorial)',
              fontStyle: 'italic',
              fontWeight: 300,
              fontSize: size === 'sm' ? '1.02rem' : size === 'lg' ? '1.58rem' : '1.18rem',
              letterSpacing: '-0.01em',
              color: '#3dd69e',
              whiteSpace: 'nowrap',
            }}
          >
            {compact ? 'Co.' : 'Colombia'}
          </span>
          {!compact && !isGhost && (
            <span
              className="font-mono"
              style={{
                fontSize: '0.58rem',
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: '#5ce0b0',
                border: '1px solid rgba(52, 184, 137, 0.50)',
                background: 'rgba(52, 184, 137, 0.14)',
                padding: '2px 5px',
                textTransform: 'uppercase',
              }}
            >
              QUANT
            </span>
          )}
        </div>
        {showSubtitle && !isGhost && (
          <div
            style={{
              marginTop: '3px',
              fontSize: size === 'lg' ? '0.72rem' : '0.64rem',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#8f9ea8',
              fontWeight: 600,
            }}
          >
            Inteligencia Bursátil Editorial
          </div>
        )}
      </div>
    </div>
  );
};
