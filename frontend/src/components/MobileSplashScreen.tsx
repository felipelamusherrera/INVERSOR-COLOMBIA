import React from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';

interface MobileSplashScreenProps {
  variant?: 'splash' | 'loading';
  title?: string;
  subtitle?: string;
}

/**
 * Pantalla edge-to-edge inspirada en la arquitectura móvil de Skyward:
 * - variant="splash": bienvenida azul marino profundo con marca tipográfica centrada.
 * - variant="loading": transición limpia post-login mientras se sincroniza el mercado.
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
        background: isSplash
          ? 'linear-gradient(168deg, #040b18 0%, #091833 52%, #050d1e 100%)'
          : 'linear-gradient(180deg, #060d1b 0%, #091428 100%)',
        position: 'relative',
        overflow: 'hidden',
        textAlign: 'center',
      }}
    >
      {/* Brillo radial ambiental sutil */}
      <div
        style={{
          position: 'absolute',
          top: '28%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '280px',
          height: '280px',
          borderRadius: '50%',
          background: isSplash
            ? 'radial-gradient(circle, rgba(16, 185, 129, 0.16) 0%, rgba(6, 182, 212, 0.08) 45%, transparent 72%)'
            : 'radial-gradient(circle, rgba(6, 182, 212, 0.14) 0%, transparent 70%)',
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
          gap: '16px',
          maxWidth: '320px',
        }}
      >
        <div
          style={{
            width: isSplash ? '68px' : '60px',
            height: isSplash ? '68px' : '60px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 14px 36px rgba(16, 185, 129, 0.35)',
          }}
        >
          {isSplash ? (
            <BarChart3 size={34} color="#ffffff" />
          ) : (
            <TrendingUp size={30} color="#ffffff" className="animate-pulse" />
          )}
        </div>

        <div>
          <div
            style={{
              fontSize: isSplash ? '1.65rem' : '1.18rem',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: '#f8fafc',
              lineHeight: 1.15,
            }}
          >
            {title || (
              <>
                Inversor<span style={{ color: '#34d399' }}> Colombia</span>
              </>
            )}
          </div>
          <p
            style={{
              marginTop: '8px',
              fontSize: isSplash ? '0.88rem' : '0.82rem',
              color: '#94a3b8',
              lineHeight: 1.45,
            }}
          >
            {subtitle ||
              (isSplash
                ? 'Invierte Mejor, Analiza Más Rápido'
                : 'Preparando tu cartera y métricas en tiempo real...')}
          </p>
        </div>

        {/* Barra de progreso discreta */}
        <div
          style={{
            width: '132px',
            height: '3px',
            borderRadius: '999px',
            background: 'rgba(148, 163, 184, 0.18)',
            overflow: 'hidden',
            marginTop: '8px',
          }}
        >
          <div
            className="mobile-loading-bar"
            style={{
              width: '55%',
              height: '100%',
              borderRadius: '999px',
              background: 'linear-gradient(90deg, #10b981, #38bdf8)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
