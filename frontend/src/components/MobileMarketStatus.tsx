import React, { useMemo, useState } from 'react';
import {
  Search,
  Radio,
  TrendingUp,
  TrendingDown,
  Bell,
  ChevronRight,
  Layers,
  Activity,
} from 'lucide-react';
import type { StockRecord } from '../types/stock';

interface MobileMarketStatusProps {
  stocks: StockRecord[];
  onSelectStock: (stock: StockRecord) => void;
  snapshotDate: string | null;
}

type StatusMode = 'ticker' | 'sector';
type StatusHorizon = '1D' | '1S' | '1M';

interface StoredAlert {
  ticker: string;
  targetPrice: number;
  triggered?: boolean;
}

function getActiveAlertTickers(): Set<string> {
  try {
    const raw = localStorage.getItem('inversor_colombia_alerts');
    if (!raw) return new Set();
    const parsed: StoredAlert[] = JSON.parse(raw);
    return new Set(
      parsed.filter((a) => !a.triggered && a.ticker).map((a) => a.ticker.toUpperCase())
    );
  } catch {
    return new Set();
  }
}

function getHorizonChange(stock: StockRecord, horizon: StatusHorizon): number {
  if (horizon === '1S') return stock.perf_week ?? stock.change_pct ?? 0;
  if (horizon === '1M') return stock.perf_month ?? stock.perf_week ?? stock.change_pct ?? 0;
  return stock.change_pct ?? 0;
}

/**
 * Vista móvil "Estado del Mercado" inspirada en la pantalla "Flight Status" de Skyward:
 * - Selector segmentado 2 vías (Por Ticker / Por Sector)
 * - Buscador rápido + chips de horizonte temporal (Hoy 1D · Semana 1S · Mes 1M) + CTA
 * - Tarjetas de estado en vivo con badges semánticos y metadatos técnicos clave
 */
export const MobileMarketStatus: React.FC<MobileMarketStatusProps> = ({
  stocks,
  onSelectStock,
  snapshotDate,
}) => {
  const [mode, setMode] = useState<StatusMode>('ticker');
  const [query, setQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('ALL');
  const [horizon, setHorizon] = useState<StatusHorizon>('1D');
  const [submittedQuery, setSubmittedQuery] = useState('');

  const alertTickers = useMemo(() => getActiveAlertTickers(), [stocks.length]);

  const sectors = useMemo(() => {
    const set = new Set<string>();
    stocks.forEach((s) => {
      if (s.sector) set.add(s.sector);
    });
    return Array.from(set).sort();
  }, [stocks]);

  const results = useMemo(() => {
    const activeSearch = (submittedQuery || query).trim().toLowerCase();

    if (mode === 'sector') {
      const filtered =
        selectedSector === 'ALL'
          ? stocks
          : stocks.filter((s) => s.sector === selectedSector);
      return [...filtered]
        .sort(
          (a, b) =>
            Math.abs(getHorizonChange(b, horizon)) - Math.abs(getHorizonChange(a, horizon))
        )
        .slice(0, 15);
    }

    if (activeSearch) {
      return stocks
        .filter(
          (s) =>
            s.ticker.toLowerCase().includes(activeSearch) ||
            (s.company && s.company.toLowerCase().includes(activeSearch))
        )
        .sort((a, b) => {
          const aExact = a.ticker.toLowerCase() === activeSearch ? 1 : 0;
          const bExact = b.ticker.toLowerCase() === activeSearch ? 1 : 0;
          if (aExact !== bExact) return bExact - aExact;
          return (b.market_cap || 0) - (a.market_cap || 0);
        })
        .slice(0, 15);
    }

    // Sin búsqueda: priorizar alertas activas y mayores movimientos relevantes
    return [...stocks]
      .sort((a, b) => {
        const aAlert = alertTickers.has(a.ticker.toUpperCase()) ? 1 : 0;
        const bAlert = alertTickers.has(b.ticker.toUpperCase()) ? 1 : 0;
        if (aAlert !== bAlert) return bAlert - aAlert;
        return (
          Math.abs(getHorizonChange(b, horizon)) * Math.log10((b.market_cap || 1000) + 10) -
          Math.abs(getHorizonChange(a, horizon)) * Math.log10((a.market_cap || 1000) + 10)
        );
      })
      .slice(0, 12);
  }, [stocks, mode, query, submittedQuery, selectedSector, horizon, alertTickers]);

  const getStatusBadge = (stock: StockRecord, change: number) => {
    if (alertTickers.has(stock.ticker.toUpperCase())) {
      return {
        label: 'Alerta Activa',
        color: '#fbbf24',
        bg: 'rgba(245, 158, 11, 0.16)',
        border: 'rgba(245, 158, 11, 0.35)',
      };
    }
    if ((stock.rsi ?? 50) >= 70) {
      return {
        label: 'Sobrecompra',
        color: '#fda4af',
        bg: 'rgba(244, 63, 94, 0.16)',
        border: 'rgba(244, 63, 94, 0.35)',
      };
    }
    if ((stock.rsi ?? 50) <= 30) {
      return {
        label: 'Sobreventa',
        color: '#34d399',
        bg: 'rgba(16, 185, 129, 0.16)',
        border: 'rgba(16, 185, 129, 0.35)',
      };
    }
    if (change >= 2) {
      return {
        label: 'Impulso Alcista',
        color: '#34d399',
        bg: 'rgba(16, 185, 129, 0.14)',
        border: 'rgba(16, 185, 129, 0.32)',
      };
    }
    if (change <= -2) {
      return {
        label: 'Retroceso',
        color: '#fda4af',
        bg: 'rgba(244, 63, 94, 0.14)',
        border: 'rgba(244, 63, 94, 0.32)',
      };
    }
    return {
      label: 'En Rango',
      color: '#38bdf8',
      bg: 'rgba(6, 182, 212, 0.14)',
      border: 'rgba(6, 182, 212, 0.32)',
    };
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        maxWidth: '720px',
        margin: '0 auto',
        padding: '14px 14px 24px 14px',
      }}
    >
      {/* Cabecera limpia */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '14px',
          gap: '8px',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '1.28rem',
              fontWeight: 800,
              color: '#f8fafc',
              letterSpacing: '-0.02em',
              margin: 0,
            }}
          >
            Estado del Mercado
          </h1>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            Señales en vivo · Snapshot {snapshotDate || 'Hoy'}
          </div>
        </div>

        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 10px',
            borderRadius: '999px',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#34d399',
            fontSize: '0.72rem',
            fontWeight: 700,
          }}
        >
          <Radio size={12} className="animate-pulse" />
          En Vivo
        </span>
      </div>

      {/* Tarjeta de Consulta (Patrón Skyward Flight Status) */}
      <div
        className="glass-panel"
        style={{
          padding: '16px',
          borderRadius: '18px',
          marginBottom: '18px',
          background: 'linear-gradient(160deg, rgba(16, 24, 42, 0.94) 0%, rgba(10, 15, 28, 0.98) 100%)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        {/* Pestañas 2 vías */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '6px',
            background: 'rgba(4, 9, 20, 0.72)',
            padding: '4px',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            marginBottom: '14px',
          }}
        >
          {[
            { id: 'ticker' as StatusMode, label: 'Por Ticker', icon: Search },
            { id: 'sector' as StatusMode, label: 'Por Sector', icon: Layers },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '9px 10px',
                  borderRadius: '9px',
                  border: 'none',
                  background: active
                    ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(6, 182, 212, 0.22))'
                    : 'transparent',
                  color: active ? '#ffffff' : 'var(--text-muted)',
                  fontWeight: active ? 800 : 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  transition: 'all 0.18s ease',
                }}
              >
                <Icon size={14} color={active ? '#34d399' : 'currentColor'} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Campo de búsqueda o selector de sector */}
        {mode === 'ticker' ? (
          <div style={{ marginBottom: '12px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              Símbolo o empresa
            </label>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(4, 9, 20, 0.8)',
                border: '1px solid var(--border-medium)',
                borderRadius: '12px',
                padding: '10px 12px',
              }}
            >
              <Search size={16} color="var(--text-muted)" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (!e.target.value.trim()) setSubmittedQuery('');
                }}
                placeholder="Ej. NVDA, AAPL, MU..."
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#fff',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                }}
              />
            </div>
          </div>
        ) : (
          <div style={{ marginBottom: '12px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              Sector bursátil
            </label>
            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              style={{
                width: '100%',
                padding: '11px 12px',
                borderRadius: '12px',
                background: 'rgba(4, 9, 20, 0.85)',
                border: '1px solid var(--border-medium)',
                color: '#fff',
                fontSize: '0.9rem',
                fontWeight: 600,
                outline: 'none',
              }}
            >
              <option value="ALL">Todos los sectores ({stocks.length})</option>
              {sectors.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Selector rápido de horizonte (Hoy / Semana / Mes) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px',
            marginBottom: '14px',
          }}
        >
          {[
            { id: '1D' as StatusHorizon, label: 'Hoy (1D)' },
            { id: '1S' as StatusHorizon, label: 'Semana (1S)' },
            { id: '1M' as StatusHorizon, label: 'Mes (1M)' },
          ].map((chip) => {
            const active = horizon === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setHorizon(chip.id)}
                style={{
                  padding: '8px 6px',
                  borderRadius: '10px',
                  border: active
                    ? '1px solid rgba(56, 189, 248, 0.55)'
                    : '1px solid var(--border-subtle)',
                  background: active ? 'rgba(6, 182, 212, 0.16)' : 'rgba(255, 255, 255, 0.03)',
                  color: active ? '#fff' : 'var(--text-secondary)',
                  fontSize: '0.75rem',
                  fontWeight: active ? 800 : 600,
                  cursor: 'pointer',
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* CTA Principal */}
        <button
          type="button"
          onClick={() => setSubmittedQuery(query.trim())}
          className="btn btn-primary"
          style={{
            width: '100%',
            justifyContent: 'center',
            padding: '12px 16px',
            borderRadius: '12px',
            fontSize: '0.88rem',
            fontWeight: 800,
          }}
        >
          <Activity size={16} />
          Consultar Estado
        </button>
      </div>

      {/* Tarjetas de Estado en Vivo */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '10px',
        }}
      >
        <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#f8fafc' }}>
          Monitoreo en Vivo ({results.length})
        </span>
        {alertTickers.size > 0 && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.72rem',
              color: '#fbbf24',
              fontWeight: 700,
            }}
          >
            <Bell size={12} /> {alertTickers.size} alertas
          </span>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {results.map((stock) => {
          const chg = getHorizonChange(stock, horizon);
          const badge = getStatusBadge(stock, chg);
          const isPositive = chg >= 0;

          return (
            <button
              key={stock.ticker}
              type="button"
              onClick={() => onSelectStock(stock)}
              className="glass-panel"
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '14px',
                borderRadius: '14px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      className="font-mono"
                      style={{ fontSize: '1.02rem', fontWeight: 900, color: '#fff' }}
                    >
                      {stock.ticker}
                    </span>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '0.67rem',
                        fontWeight: 800,
                        color: badge.color,
                        background: badge.bg,
                        border: `1px solid ${badge.border}`,
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '0.76rem',
                      color: 'var(--text-secondary)',
                      marginTop: '2px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {stock.company || stock.ticker}
                  </div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div
                    className="font-mono"
                    style={{ fontSize: '1.02rem', fontWeight: 800, color: '#fff' }}
                  >
                    ${(stock.price ?? 0).toFixed(2)}
                  </div>
                  <div
                    className="font-mono"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      color: isPositive ? 'var(--accent-green)' : 'var(--accent-red)',
                    }}
                  >
                    {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                    {isPositive ? '+' : ''}
                    {chg.toFixed(2)}% ({horizon})
                  </div>
                </div>
              </div>

              {/* Pie técnico estilo Gate / Terminal */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '8px',
                  borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span>
                    RSI 14:{' '}
                    <strong className="font-mono" style={{ color: '#e2e8f0' }}>
                      {stock.rsi != null ? stock.rsi.toFixed(1) : '—'}
                    </strong>
                  </span>
                  <span>
                    RVol:{' '}
                    <strong className="font-mono" style={{ color: '#e2e8f0' }}>
                      {stock.rel_volume != null ? `${stock.rel_volume.toFixed(2)}x` : '—'}
                    </strong>
                  </span>
                  {stock.target_price != null && stock.target_price > 0 && (
                    <span>
                      Tgt:{' '}
                      <strong className="font-mono" style={{ color: '#38bdf8' }}>
                        ${stock.target_price.toFixed(0)}
                      </strong>
                    </span>
                  )}
                </div>
                <ChevronRight size={15} color="var(--text-muted)" />
              </div>
            </button>
          );
        })}

        {results.length === 0 && (
          <div
            className="glass-panel"
            style={{
              padding: '28px 16px',
              textAlign: 'center',
              color: 'var(--text-secondary)',
              fontSize: '0.84rem',
            }}
          >
            No se encontraron acciones para <strong>{query}</strong>.
          </div>
        )}
      </div>
    </div>
  );
};
