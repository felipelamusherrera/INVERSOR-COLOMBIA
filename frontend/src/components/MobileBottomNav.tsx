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
 * Navegación inferior móvil persistente de 4 pestañas (Noir 0px + Carmesí #34b889):
 * Inicio · Cartera · Estado · Perfil.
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
        background: '#0f1215',
        borderTop: '1px solid rgba(255, 255, 255, 0.14)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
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
                color: item.active ? '#ffffff' : '#71717a',
                transition: 'color 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
                minWidth: 0,
              }}
            >
              {item.active && (
                <span
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '2px',
                    background: '#34b889',
                  }}
                />
              )}
              <IconComp
                size={20}
                strokeWidth={item.active ? 2.2 : 1.75}
                color={item.active ? '#34b889' : 'currentColor'}
              />
              <span
                className="font-mono"
                style={{
                  fontSize: '0.62rem',
                  fontWeight: item.active ? 800 : 500,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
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
