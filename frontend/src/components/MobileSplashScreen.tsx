import React from 'react';
import { BrandLogo } from './BrandLogo';

interface MobileSplashScreenProps {
  variant?: 'splash' | 'loading';
  title?: string;
  subtitle?: string;
}

/**
 * Pantalla edge-to-edge Noir Editorial para arranque y transición de carga móvil.
 */
export const MobileSplashScreen: React.FC<MobileSplashScreenProps> = ({
  variant = 'splash',
  title,
  subtitle,
}) => {
  const isSplash = variant === 'splash';

  return (
    <div
      className="animate-fade-in"
      style={{
        minHeight: '100dvh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 24px',
        paddingTop: 'calc(32px + env(safe-area-inset-top, 0px))',
        paddingBottom: 'calc(32px + env(safe-area-inset-bottom, 0px))',
        backgroundColor: '#0f1215',
        backgroundImage:
          'radial-gradient(ellipse at center, rgba(52, 184, 137, 0.3) 0%, rgba(16, 16, 18, 0.9) 58%, #0f1215 100%)',
        position: 'relative',
        overflow: 'hidden',
        textAlign: 'center',
      }}
    >
      <div
        aria-hidden="true"
        className="noir-scanline"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          height: '1px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(52, 184, 137, 0.55) 50%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '18px',
          maxWidth: '320px',
        }}
      >
        <BrandLogo size="lg" animated />

        {title && (
          <div
            className="font-display"
            style={{
              fontSize: '1.1rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: '#ffffff',
              textTransform: 'uppercase',
            }}
          >
            {title}
          </div>
        )}

        <p
          className="font-mono"
          style={{
            fontSize: '0.72rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: '#a1a1aa',
            lineHeight: 1.5,
            margin: 0,
          }}
        >
          {subtitle ||
            (isSplash
              ? 'Invierte Mejor · Analiza Más Rápido'
              : 'Sincronizando cartera y mercado...')}
        </p>

        {/* Barra de progreso arquitectónica 0px */}
        <div
          style={{
            width: '140px',
            height: '2px',
            background: 'rgba(255, 255, 255, 0.12)',
            overflow: 'hidden',
            marginTop: '6px',
          }}
        >
          <div
            className="mobile-loading-bar"
            style={{
              width: '55%',
              height: '100%',
              background: '#34b889',
            }}
          />
        </div>
      </div>
    </div>
  );
};
