import { useState, useEffect } from 'react';
import './App.css';
import { supabase } from './lib/supabase';
import type { StockRecord } from './types/stock';
import { Navbar } from './components/Navbar';
import { MarketOverview } from './components/MarketOverview';
import { StockScreener } from './components/StockScreener';
import { StockDetail } from './components/StockDetail';
import { PeersComparison } from './components/PeersComparison';
import { Watchlist } from './components/Watchlist';
import { FinvizMap } from './components/FinvizMap';
import { StrategyAIModule } from './components/StrategyAIModule';
import { GlobalAIAgentDrawer } from './components/GlobalAIAgentDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth, OPEN_TABS_SESSION_STORAGE_KEY } from './context/AuthContext';
import { AuthView } from './components/AuthView';
import { UserAdminModule } from './components/UserAdminModule';
import type { AgentIntentType, ScreenerUIFilterPayload } from './types/agent';
import { Toaster, toast } from 'sonner';
import { AlertCircle, RefreshCw, Database, ShieldCheck, ShieldAlert, ArrowLeft } from 'lucide-react';
import { PasswordResetModal } from './components/PasswordResetModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileSplashScreen } from './components/MobileSplashScreen';
import { MobileMarketStatus } from './components/MobileMarketStatus';
import { MobileProfileView } from './components/MobileProfileView';
import { BrandLogo } from './components/BrandLogo';
import { ViewportProvider, useViewport } from './context/ViewportContext';

export type MainTabType = 
  | 'dashboard' 
  | 'screener' 
  | 'finviz-screener' 
  | 'maps' 
  | 'ai-strategy' 
  | 'detail' 
  | 'peers' 
  | 'watchlist'
  | 'status'
  | 'profile'
  | 'user-admin';

const VALID_TABS: MainTabType[] = [
  'dashboard',
  'screener',
  'finviz-screener',
  'maps',
  'ai-strategy',
  'detail',
  'peers',
  'watchlist',
  'status',
  'profile',
  'user-admin',
];

const TAB_LABELS: Record<MainTabType, string> = {
  dashboard: 'Inicio',
  screener: 'Screener',
  'finviz-screener': 'Screener',
  maps: 'Mapa Sectorial',
  'ai-strategy': 'Estrategia IA',
  detail: 'Ficha de Acción',
  peers: 'Comparador',
  watchlist: 'Mi Cartera',
  status: 'Estado del Mercado',
  profile: 'Perfil',
  'user-admin': 'Administración',
};

const NAV_STATE_STORAGE_KEY = 'inversor_colombia_nav_state';

function parseHashNavigation(): { tab: MainTabType | null; ticker: string | null } {
  try {
    const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
    if (!rawHash) return { tab: null, ticker: null };
    const [tabPart, tickerPart] = rawHash.split('/');
    if (VALID_TABS.includes(tabPart as MainTabType)) {
      return {
        tab: tabPart as MainTabType,
        ticker: tickerPart ? decodeURIComponent(tickerPart).toUpperCase() : null,
      };
    }
  } catch {
    // noop
  }
  return { tab: null, ticker: null };
}

function AppContent() {
  const { isMobile } = useViewport();
  const { 
    user, 
    profile, 
    loading: authLoading, 
    isEmailConfirmed, 
    isAdmin, 
    isSuspended, 
    isPasswordRecoveryMode, 
    setIsPasswordRecoveryMode,
    signOut 
  } = useAuth();

  const [stocks, setStocks] = useState<StockRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState<MainTabType>(() => {
    const fromHash = parseHashNavigation();
    if (fromHash.tab) return fromHash.tab;
    try {
      const saved = sessionStorage.getItem(NAV_STATE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.currentTab && VALID_TABS.includes(parsed.currentTab)) {
          return parsed.currentTab as MainTabType;
        }
      }
    } catch {
      // noop
    }
    return 'dashboard';
  });
  const [tabHistory, setTabHistory] = useState<MainTabType[]>(() => {
    try {
      const saved = sessionStorage.getItem(NAV_STATE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.tabHistory)) {
          return parsed.tabHistory.filter((t: unknown): t is MainTabType =>
            typeof t === 'string' && VALID_TABS.includes(t as MainTabType)
          );
        }
      }
    } catch {
      // noop
    }
    return [];
  });
  const [snapshotDate, setSnapshotDate] = useState<string | null>(null);

  // Navegación centralizada que registra el módulo anterior para el botón "Volver atrás"
  const navigateToTab = (nextTab: MainTabType) => {
    if (nextTab === currentTab) return;
    setTabHistory(prev => [...prev.slice(-14), currentTab]);
    setCurrentTab(nextTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Volver al módulo inmediatamente anterior
  const handleGoBack = () => {
    setTabHistory(prev => {
      if (prev.length === 0) {
        setCurrentTab('dashboard');
        return [];
      }
      const nextHistory = [...prev];
      let target = nextHistory.pop() || 'dashboard';
      // Evitar volver a 'detail' si ya no hay ticker activo
      if (target === 'detail' && !activeStockTicker) {
        target = nextHistory.pop() || 'dashboard';
      }
      setCurrentTab(target);
      return nextHistory;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Redirigir si un usuario no administrador intenta entrar a la pestaña de administración
  useEffect(() => {
    if (!authLoading && user && currentTab === 'user-admin' && !isAdmin) {
      setCurrentTab('dashboard');
    }
  }, [authLoading, user, currentTab, isAdmin]);

  // Sistema de Pestañas Múltiples de Acciones (Sin pestaña inicial abierta por defecto)
  const [openStockTabs, setOpenStockTabs] = useState<string[]>(() => {
    const fromHash = parseHashNavigation();
    try {
      const saved = sessionStorage.getItem(OPEN_TABS_SESSION_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;
      const list: string[] = Array.isArray(parsed?.openStockTabs) ? parsed.openStockTabs : [];
      if (fromHash.ticker && !list.includes(fromHash.ticker)) {
        return [...list, fromHash.ticker];
      }
      return list;
    } catch {
      return fromHash.ticker ? [fromHash.ticker] : [];
    }
  });
  const [activeStockTicker, setActiveStockTicker] = useState<string | null>(() => {
    const fromHash = parseHashNavigation();
    if (fromHash.ticker) return fromHash.ticker;
    try {
      const saved = sessionStorage.getItem(OPEN_TABS_SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return typeof parsed.activeStockTicker === 'string' ? parsed.activeStockTicker : null;
      }
    } catch {
      // noop
    }
    return null;
  });

  // Persistir pestañas abiertas, vista actual e historial en sessionStorage y URL hash
  useEffect(() => {
    if (authLoading || !user) return;
    try {
      sessionStorage.setItem(
        OPEN_TABS_SESSION_STORAGE_KEY,
        JSON.stringify({ openStockTabs, activeStockTicker })
      );
      sessionStorage.setItem(
        NAV_STATE_STORAGE_KEY,
        JSON.stringify({ currentTab, tabHistory })
      );
      const nextHash =
        currentTab === 'detail' && activeStockTicker
          ? `#detail/${encodeURIComponent(activeStockTicker)}`
          : `#${currentTab}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } catch (err) {
      console.warn('Error guardando estado de navegación:', err);
    }
  }, [authLoading, user, openStockTabs, activeStockTicker, currentTab, tabHistory]);

  // Reiniciar pestañas abiertas y vista inicial al cerrar la sesión (manual o por inactividad)
  useEffect(() => {
    if (!authLoading && !user) {
      setOpenStockTabs([]);
      setActiveStockTicker(null);
      setCurrentTab('dashboard');
      setTabHistory([]);
      setIsAgentDrawerOpen(false);
      setExternalScreenerFilters(null);
      try {
        sessionStorage.removeItem(NAV_STATE_STORAGE_KEY);
      } catch {
        // noop
      }
    }
  }, [authLoading, user]);

  // Estado del Drawer Flotante Global del Agente Inversor IA (Fase 2 & Fase 3)
  const [isAgentDrawerOpen, setIsAgentDrawerOpen] = useState(false);
  const [agentExternalTrigger, setAgentExternalTrigger] = useState<{
    prompt: string;
    intent?: AgentIntentType;
    timestamp: number;
  } | null>(null);
  const [externalScreenerFilters, setExternalScreenerFilters] = useState<{
    filters: ScreenerUIFilterPayload;
    timestamp: number;
  } | null>(null);

  const handleTriggerAgentPrompt = (prompt: string, intent?: AgentIntentType) => {
    setIsAgentDrawerOpen(true);
    setAgentExternalTrigger({
      prompt,
      intent,
      timestamp: Date.now(),
    });
  };

  // Watchlist persistida en localStorage
  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('inversor_colombia_watchlist');
      return saved ? JSON.parse(saved) : ['NVDA', 'PSX', 'AAPL', 'MSFT'];
    } catch {
      return ['NVDA', 'PSX'];
    }
  });

  const saveWatchlist = (newList: string[]) => {
    setWatchlist(newList);
    try {
      localStorage.setItem('inversor_colombia_watchlist', JSON.stringify(newList));
    } catch (err) {
      console.error('Error saving watchlist:', err);
    }
  };

  const handleToggleWatchlist = (ticker: string) => {
    if (watchlist.includes(ticker)) {
      saveWatchlist(watchlist.filter(t => t !== ticker));
      toast.info(`Removido de Mi Cartera: ${ticker}`);
    } else {
      saveWatchlist([...watchlist, ticker]);
      toast.success(`Añadido a Mi Cartera: ${ticker}`);
    }
  };

  // Carga de datos desde Supabase
  const loadStocks = async (silent: unknown = false) => {
    const isSilent = silent === true;
    if (!isSilent) {
      setLoading(true);
      setError(null);
    }
    try {
      let allData: StockRecord[] = [];
      let from = 0;
      const step = 1000;
      let hasMore = true;

      while (hasMore) {
        const { data, error: fetchErr } = await supabase
          .from('inversor_colombia_latest')
          .select('*')
          .range(from, from + step - 1);

        if (fetchErr) {
          console.warn('Error fetching from inversor_colombia_latest:', fetchErr);
          break;
        }

        if (data && data.length > 0) {
          allData = allData.concat(data as StockRecord[]);
          if (data.length < step) {
            hasMore = false;
          } else {
            from += step;
          }
        } else {
          hasMore = false;
        }
      }

      let finalStocks = allData;

      if (finalStocks.length === 0) {
        console.warn('Fallback to base table inversor_colombia_stocks...');
        const baseRes = await supabase
          .from('inversor_colombia_stocks')
          .select('*')
          .order('snapshot_date', { ascending: false })
          .limit(1000);

        if (baseRes.error) {
          throw baseRes.error;
        }

        const map = new Map<string, StockRecord>();
        (baseRes.data || []).forEach((row: StockRecord) => {
          if (!map.has(row.ticker)) {
            map.set(row.ticker, row);
          }
        });
        finalStocks = Array.from(map.values());
      }

      if (finalStocks.length > 0) {
        setStocks(finalStocks);
        const dates = finalStocks.map((s: StockRecord) => s.snapshot_date).filter(Boolean);
        if (dates.length > 0) {
          dates.sort().reverse();
          setSnapshotDate(dates[0]);
        }
      } else if (!isSilent) {
        setStocks([]);
      }
    } catch (err: any) {
      console.error('Error loading stocks from Supabase:', err);
      if (!isSilent) {
        setError(err.message || 'Error de conexión con la base de datos de Supabase.');
      }
    } finally {
      if (!isSilent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    // Cargar datos del mercado solo si el usuario está autenticado y confirmado
    if (user && isEmailConfirmed) {
      loadStocks(false);
      // Actualización automática silenciosa cada 15 min durante la sesión activa (sincronizaciones cada 2h y cierre)
      const refreshTimer = window.setInterval(() => {
        loadStocks(true);
      }, 15 * 60 * 1000);
      return () => window.clearInterval(refreshTimer);
    }
  }, [user, isEmailConfirmed]);

  // Seleccionar stock y abrirlo en una nueva pestaña sin cerrar las anteriores
  const handleSelectStock = (stock: StockRecord) => {
    const tick = stock.ticker.toUpperCase();
    if (!openStockTabs.includes(tick)) {
      setOpenStockTabs(prev => [...prev, tick]);
    }
    setActiveStockTicker(tick);
    navigateToTab('detail');
  };

  // Cambiar entre pestañas de acciones abiertas
  const handleSwitchStockTab = (ticker: string) => {
    setActiveStockTicker(ticker);
    navigateToTab('detail');
  };

  // Cerrar una pestaña de acción abierta
  const handleCloseStockTab = (tickerToClose: string) => {
    const updated = openStockTabs.filter(t => t !== tickerToClose);
    setOpenStockTabs(updated);

    if (activeStockTicker === tickerToClose) {
      if (updated.length > 0) {
        setActiveStockTicker(updated[updated.length - 1]);
      } else {
        setActiveStockTicker(null);
        handleGoBack();
      }
    }
  };

  // Acción activa actual (null si no hay pestaña de acción abierta)
  const currentActiveStock = activeStockTicker
    ? (stocks.find(s => s.ticker === activeStockTicker) || null)
    : null;

  // Evitar permanecer en vista detalle si no hay acción activa abierta
  useEffect(() => {
    if (currentTab === 'detail' && !activeStockTicker) {
      setCurrentTab('screener');
    }
  }, [currentTab, activeStockTicker]);

  // 1. PANTALLA DE CARGA DE SESIÓN
  if (authLoading) {
    if (isMobile) {
      return <MobileSplashScreen variant="splash" />;
    }
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0f1215',
        color: '#f1f5f9',
        flexDirection: 'column',
        gap: '18px'
      }}>
        <BrandLogo size="lg" animated />
        <div className="font-mono" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.76rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#94a3ad' }}>
          <RefreshCw size={14} className="animate-spin" color="#34b889" />
          Iniciando Terminal Cuantitativo...
        </div>
      </div>
    );
  }

  // 2. USUARIO NO AUTENTICADO: MOSTRAR FORMULARIO DE ACCESO (LOGIN / REGISTRO)
  if (!user) {
    return (
      <>
        <Toaster position="top-right" richColors theme="dark" />
        <AuthView initialMode="login" />
      </>
    );
  }

  // 3. USUARIO CON CORREO NO CONFIRMADO: MOSTRAR BLOQUEO HASTA VALIDACIÓN
  if (!isEmailConfirmed) {
    return (
      <>
        <Toaster position="top-right" richColors theme="dark" />
        <AuthView emailUnconfirmed={true} />
      </>
    );
  }

  // 3.1. USUARIO SUSPENDIDO ADMINISTRATIVAMENTE: MOSTRAR BLOQUEO ESTRICTO
  if (isSuspended || profile?.status === 'suspended') {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#000000',
        padding: '24px'
      }}>
        <Toaster position="top-right" richColors theme="dark" />
        <div style={{
          maxWidth: '500px',
          width: '100%',
          background: '#09090b',
          border: '1px solid rgba(239, 68, 68, 0.45)',
          borderTop: '2px solid #ef4444',
          borderRadius: '0px',
          padding: '40px 32px',
          textAlign: 'center',
        }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '0px',
            background: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid #ef4444',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px auto'
          }}>
            <ShieldAlert size={30} color="#ef4444" />
          </div>
          <h2 className="font-display" style={{ fontSize: '1.4rem', fontWeight: 800, color: '#fff', marginBottom: '8px', textTransform: 'uppercase' }}>
            Cuenta Suspendida
          </h2>
          <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '24px' }}>
            Tu cuenta ha sido suspendida administrativamente. Si consideras que se trata de un error o deseas reactivar tu acceso, por favor contacta al equipo de soporte de Inversor Colombia.
          </p>
          <div style={{
            background: '#000000',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '0px',
            padding: '12px',
            fontSize: '0.85rem',
            color: '#fca5a5',
            marginBottom: '28px'
          }}>
            Usuario: <strong>{profile?.email || user?.email}</strong>
          </div>
          <button
            onClick={() => signOut()}
            className="btn btn-primary"
            style={{
              padding: '12px 24px',
              fontSize: '0.84rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    );
  }

  // 4. USUARIO AUTENTICADO Y CONFIRMADO: ACCESO COMPLETO A LA PLATAFORMA
  return (
    <div className="app-container">
      <Toaster position="top-right" richColors theme="dark" />

      {/* Modal Global de Restablecimiento de Contraseña (activado únicamente desde correo de recuperación) */}
      <PasswordResetModal
        isOpen={isPasswordRecoveryMode}
        onClose={() => setIsPasswordRecoveryMode(false)}
        isRecoveryMode={isPasswordRecoveryMode}
      />

      {/* Barra de Navegación Institucional */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={(tab) => navigateToTab(tab as MainTabType)}
        stocks={stocks}
        onSelectStock={handleSelectStock}
        selectedStock={currentActiveStock}
        openStockTabs={openStockTabs}
        activeStockTicker={activeStockTicker}
        onSwitchStockTab={handleSwitchStockTab}
        onCloseStockTab={handleCloseStockTab}
        lastUpdatedDate={snapshotDate}
        onToggleAgentDrawer={() => setIsAgentDrawerOpen(!isAgentDrawerOpen)}
        isAgentDrawerOpen={isAgentDrawerOpen}
      />

      {/* Contenedor Principal de Vistas */}
      <main className="main-content">
        {/* Botón contextual "Volver atrás" para regresar al módulo inmediatamente anterior */}
        {currentTab !== 'dashboard' && currentTab !== 'detail' && (
          <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '12px var(--page-px, 20px) 0 var(--page-px, 20px)' }}>
            <button
              type="button"
              onClick={handleGoBack}
              className="btn btn-secondary"
              style={{
                padding: '6px 12px',
                fontSize: '0.78rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
              title="Volver al módulo inmediatamente anterior"
            >
              <ArrowLeft size={14} color="var(--brand-primary)" />
              Volver atrás
              {tabHistory.length > 0 && (
                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                  · {TAB_LABELS[tabHistory[tabHistory.length - 1]]}
                </span>
              )}
            </button>
          </div>
        )}
        {loading && stocks.length === 0 ? (
          isMobile ? (
            <MobileSplashScreen
              variant="loading"
              title="Preparando tu sesión..."
              subtitle="Sincronizando tu cartera y mercado en tiempo real"
            />
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '60vh',
              gap: '16px'
            }}>
              <RefreshCw size={36} className="animate-spin" color="var(--accent-cyan)" />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                Cargando métricas de mercado en tiempo real desde Supabase...
              </div>
            </div>
          )
        ) : error && stocks.length === 0 ? (
          <div style={{
            maxWidth: '600px',
            margin: '60px auto',
            padding: '32px',
            background: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            borderRadius: '16px',
            textAlign: 'center'
          }}>
            <AlertCircle size={42} color="#ef4444" style={{ margin: '0 auto 16px auto' }} />
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, margin: '0 0 8px 0', color: '#fff' }}>
              No se pudo conectar a Supabase
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.5, marginBottom: '20px' }}>
              {error}
            </p>
            <button onClick={loadStocks} className="btn btn-primary" style={{ margin: '0 auto' }}>
              <RefreshCw size={15} />
              Reintentar Conexión
            </button>
          </div>
        ) : (
          <>
            {/* 1. Dashboard Principal */}
            {currentTab === 'dashboard' && (
              <MarketOverview
                stocks={stocks}
                onSelectStock={handleSelectStock}
                onGoToScreener={() => navigateToTab('screener')}
                snapshotDate={snapshotDate}
              />
            )}

            {/* 2. Screener Acciones Unificado (Mantiene estado de filtros y orden durante la sesión) */}
            <div style={{ display: (currentTab === 'screener' || currentTab === 'finviz-screener') ? 'block' : 'none' }}>
              <StockScreener
                key={user.id}
                stocks={stocks}
                onSelectStock={handleSelectStock}
                selectedStock={currentActiveStock}
                externalAIFilters={externalScreenerFilters}
                onOpenAgentDrawerWithQuery={(query: string) => handleTriggerAgentPrompt(query, 'screener_query')}
              />
            </div>

            {/* 3. Maps Heatmap / Matriz Sectorial */}
            {currentTab === 'maps' && (
              <FinvizMap
                stocks={stocks}
                onSelectStock={handleSelectStock}
              />
            )}

            {/* 4. Estrategia IA Inversor (Feed / Muro + Registro de Posiciones) */}
            {currentTab === 'ai-strategy' && (
              <StrategyAIModule
                stocks={stocks}
                onSelectStock={handleSelectStock}
                onAddToWatchlist={handleToggleWatchlist}
              />
            )}

            {/* 5. Análisis Detallado (Multi-Pestaña) */}
            {currentTab === 'detail' && currentActiveStock && (
              <ErrorBoundary fallbackTitle={`Error al cargar el análisis de ${currentActiveStock.ticker}`} onReset={handleGoBack}>
                <StockDetail
                  key={currentActiveStock.ticker}
                  stock={currentActiveStock}
                  onBack={handleGoBack}
                  onToggleWatchlist={handleToggleWatchlist}
                  isWatchlisted={watchlist.includes(currentActiveStock.ticker)}
                  allStocks={stocks}
                  onTriggerAgentPrompt={handleTriggerAgentPrompt}
                />
              </ErrorBoundary>
            )}

            {/* 6. Comparador de Acciones */}
            {currentTab === 'peers' && (
              <PeersComparison
                stocks={stocks}
                selectedStock={currentActiveStock}
                onSelectStock={handleSelectStock}
                onToggleWatchlist={handleToggleWatchlist}
                watchlist={watchlist}
              />
            )}

            {/* 7. Mi Cartera Mejorada (Posiciones Long/Short, P&L en vivo, Gráfico Multi-temporal y Auditoría IA Fase 3) */}
            {currentTab === 'watchlist' && (
              <Watchlist
                stocks={stocks}
                watchlist={watchlist}
                onToggleWatchlist={handleToggleWatchlist}
                onSelectStock={handleSelectStock}
                onGoToScreener={() => navigateToTab('screener')}
                onAuditPortfolioWithAI={() =>
                  handleTriggerAgentPrompt(
                    'Audita el estado actual de mi cartera: posiciones abiertas, peso porcentual por acción, concentración sectorial y liquidez en efectivo disponible.',
                    'portfolio_audit'
                  )
                }
              />
            )}

            {/* 7.1. Estado del Mercado en Vivo (Arquitectura móvil inspirada en Skyward Status) */}
            {currentTab === 'status' && (
              <MobileMarketStatus
                stocks={stocks}
                onSelectStock={handleSelectStock}
                snapshotDate={snapshotDate}
              />
            )}

            {/* 7.2. Perfil y Centro de Módulos Móvil (Arquitectura móvil inspirada en Skyward Profile) */}
            {currentTab === 'profile' && (
              <MobileProfileView
                stocksCount={stocks.length}
                watchlistCount={watchlist.length}
                onNavigateTab={(tab) => navigateToTab(tab as MainTabType)}
                onOpenAgentDrawer={() => setIsAgentDrawerOpen(true)}
              />
            )}

            {/* 8. Módulo de Administración de Usuarios (Exclusivo Administradores) */}
            {currentTab === 'user-admin' && (
              isAdmin ? (
                <UserAdminModule />
              ) : (
                <MarketOverview
                  stocks={stocks}
                  onSelectStock={handleSelectStock}
                  onGoToScreener={() => navigateToTab('screener')}
                  snapshotDate={snapshotDate}
                />
              )
            )}
          </>
        )}
      </main>

      {/* Panel Flotante y Drawer Global del Agente Inversor IA */}
      <GlobalAIAgentDrawer
        isOpen={isAgentDrawerOpen}
        onClose={() => setIsAgentDrawerOpen(false)}
        onOpen={() => setIsAgentDrawerOpen(true)}
        stocks={stocks}
        activeStock={currentActiveStock}
        currentTab={currentTab}
        onSelectStock={handleSelectStock}
        onNavigateTab={(tab: string) => navigateToTab(tab as MainTabType)}
        externalPromptTrigger={agentExternalTrigger}
        onApplyScreenerFilters={(filters) => {
          setExternalScreenerFilters({ filters, timestamp: Date.now() });
          toast.success('Filtros del Agente Inversor IA sincronizados en el Screener Acciones');
        }}
      />

      {/* Barra Inferior Fija en Dispositivos Móviles */}
      <MobileBottomNav
        currentTab={currentTab}
        setCurrentTab={(tab) => navigateToTab(tab as MainTabType)}
        isAdmin={isAdmin}
        onToggleAgentDrawer={() => setIsAgentDrawerOpen(!isAgentDrawerOpen)}
        isAgentDrawerOpen={isAgentDrawerOpen}
        activeStockTicker={activeStockTicker}
      />

      {/* Footer Institucional (Gris Grafito + Verde Metalizado + Ghost Brand Mark) */}
      <footer
        className="footer"
        style={{
          background: '#15191d',
          borderTop: '1px solid rgba(190, 206, 214, 0.14)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            maxWidth: '1600px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
            position: 'relative',
            zIndex: 1,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', textAlign: 'left' }}>
            <div style={{ width: '6px', height: '6px', background: '#34b889', flexShrink: 0 }} />
            <span className="font-display" style={{ fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>
              Inversor Colombia
            </span>
            <span style={{ color: '#94a3ad', fontSize: '0.78rem' }}>
              — Terminal Cuantitativo Factorial &amp; Comité de Análisis
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.72rem', flexWrap: 'wrap', color: '#94a3ad' }}>
            <span className="font-mono" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Database size={13} color="#34b889" />
              SUPABASE · 103 MÉTRICAS
            </span>
            <span className="font-mono" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <ShieldCheck size={13} color="#3dd69e" />
              ACCESO RLS
            </span>
            <BrandLogo size="sm" variant="ghost" />
          </div>
        </div>
      </footer>
    </div>
  );
}

export function App() {
  return (
    <ViewportProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ViewportProvider>
  );
}

export default App;
