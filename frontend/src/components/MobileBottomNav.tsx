import React from 'react';
import { Home, Bookmark, Radio, User } from 'lucide-react';
import { useViewport } from '../context/ViewportContext';

interface MobileBottomNavProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  isAdmin?: boolean;
  onToggleAgentDrawer?: () => void;
  isAgentDrawerOpen?: boolean;
  activeStockTicker?: string | null;
}

/**
 * Navegación inferior móvil persistente de 4 pestañas inspirada en Skyward
 * (Inicio · Cartera · Estado · Perfil), optimizada para ergonomía táctil edge-to-edge.
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentTab,
  setCurrentTab,
  isAgentDrawerOpen = false,
}) => {
  const { isMobile } = useViewport();

  if (!isMobile) return null;

  const handleNavigate = (tab: string) => {
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems = [
    {
      id: 'dashboard',
      label: 'Inicio',
      icon: Home,
      active:
        (currentTab === 'dashboard' ||
          currentTab === 'screener' ||
          currentTab === 'finviz-screener') &&
        !isAgentDrawerOpen,
      onClick: () => handleNavigate('dashboard'),
    },
    {
      id: 'watchlist',
      label: 'Cartera',
      icon: Bookmark,
      active: currentTab === 'watchlist' && !isAgentDrawerOpen,
      onClick: () => handleNavigate('watchlist'),
    },
    {
      id: 'status',
      label: 'Estado',
      icon: Radio,
      active: (currentTab === 'status' || currentTab === 'detail') && !isAgentDrawerOpen,
      onClick: () => handleNavigate('status'),
    },
    {
      id: 'profile',
      label: 'Perfil',
      icon: User,
      active:
        (currentTab === 'profile' ||
          currentTab === 'ai-strategy' ||
          currentTab === 'maps' ||
          currentTab === 'peers' ||
          currentTab === 'user-admin') &&
        !isAgentDrawerOpen,
      onClick: () => handleNavigate('profile'),
    },
  ];

  return (
    <nav
      aria-label="Navegación móvil principal"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: 'rgba(6, 12, 24, 0.94)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.09)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        boxShadow: '0 -10px 30px rgba(0, 0, 0, 0.58)',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          height: 'var(--mobile-bottom-nav-h, 64px)',
          alignItems: 'stretch',
          maxWidth: '560px',
          margin: '0 auto',
        }}
      >
        {navItems.map((item) => {
          const IconComp = item.icon;
          const activeColor = '#10b981';

          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              style={{
                position: 'relative',
                background: 'transparent',
                border: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                padding: '6px 4px',
                cursor: 'pointer',
                color: item.active ? '#ffffff' : 'var(--text-muted)',
                transition: 'color 0.18s ease, transform 0.12s ease',
                minWidth: 0,
              }}
            >
              {item.active && (
                <span
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '34px',
                    height: '3px',
                    borderRadius: '0 0 6px 6px',
                    background: 'linear-gradient(90deg, #10b981, #38bdf8)',
                    boxShadow: '0 0 10px rgba(16, 185, 129, 0.65)',
                  }}
                />
              )}
              <div
                style={{
                  width: '36px',
                  height: '26px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: item.active ? 'rgba(16, 185, 129, 0.14)' : 'transparent',
                  transition: 'background 0.18s ease',
                }}
              >
                <IconComp
                  size={20}
                  strokeWidth={item.active ? 2.4 : 2}
                  color={item.active ? activeColor : 'currentColor'}
                />
              </div>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: item.active ? 800 : 600,
                  letterSpacing: '-0.01em',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
