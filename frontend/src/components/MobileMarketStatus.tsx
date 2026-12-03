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
 * Vista móvil "Estado del Mercado" (Estética Cinematic Noir 0px + Carmesí #34b889).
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
        label: 'ALERTA ACTIVA',
        color: '#0f1215',
        bg: '#34b889',
        border: '#34b889',
      };
    }
    if ((stock.rsi ?? 50) >= 70) {
      return {
        label: 'SOBRECOMPRA',
        color: '#e6c278',
        bg: 'rgba(212, 168, 83, 0.14)',
        border: 'rgba(212, 168, 83, 0.45)',
      };
    }
    if ((stock.rsi ?? 50) <= 30) {
      return {
        label: 'SOBREVENTA',
        color: '#3dd69e',
        bg: 'rgba(52, 184, 137, 0.14)',
        border: 'rgba(52, 184, 137, 0.45)',
      };
    }
    if (change >= 2) {
      return {
        label: 'IMPULSO',
        color: '#3dd69e',
        bg: 'rgba(52, 184, 137, 0.14)',
        border: 'rgba(52, 184, 137, 0.40)',
      };
    }
    if (change <= -2) {
      return {
        label: 'RETROCESO',
        color: '#f05454',
        bg: 'rgba(240, 84, 84, 0.14)',
        border: 'rgba(240, 84, 84, 0.42)',
      };
    }
    return {
      label: 'EN RANGO',
      color: '#a1a1aa',
      bg: 'rgba(255, 255, 255, 0.04)',
      border: 'rgba(255, 255, 255, 0.15)',
    };
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        maxWidth: '720px',
        margin: '0 auto',
        padding: '16px 14px 30px 14px',
      }}
    >
      {/* Cabecera Editorial */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          marginBottom: '16px',
          paddingBottom: '12px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
          gap: '8px',
        }}
      >
        <div>
          <h1
            className="font-display"
            style={{
              fontSize: '1.42rem',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '-0.03em',
              textTransform: 'uppercase',
              margin: 0,
            }}
          >
            Estado{' '}
            <span className="font-editorial" style={{ color: '#34b889', textTransform: 'none' }}>
              en vivo
            </span>
          </h1>
          <div className="font-mono" style={{ fontSize: '0.68rem', color: '#71717a', marginTop: '3px', letterSpacing: '0.08em' }}>
            SNAPSHOT {snapshotDate || 'HOY'}
          </div>
        </div>

        <span
          className="font-mono"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 9px',
            background: 'rgba(52, 184, 137, 0.12)',
            border: '1px solid rgba(52, 184, 137, 0.45)',
            color: '#34b889',
            fontSize: '0.66rem',
            letterSpacing: '0.1em',
            fontWeight: 800,
            textTransform: 'uppercase',
          }}
        >
          <Radio size={11} className="animate-pulse" />
          LIVE
        </span>
      </div>

      {/* Panel de Consulta 0px */}
      <div
        style={{
          padding: '16px',
          marginBottom: '20px',
          background: '#15191d',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          borderTop: '2px solid #34b889',
        }}
      >
        {/* Pestañas 2 vías */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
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
                className="font-mono"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '10px 8px',
                  border: 'none',
                  borderBottom: active ? '2px solid #34b889' : '2px solid transparent',
                  marginBottom: '-1px',
                  background: 'transparent',
                  color: active ? '#ffffff' : '#71717a',
                  fontWeight: active ? 800 : 500,
                  fontSize: '0.74rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                }}
              >
                <Icon size={13} color={active ? '#34b889' : 'currentColor'} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Input / Selector */}
        {mode === 'ticker' ? (
          <div style={{ marginBottom: '12px' }}>
            <label
              className="font-mono"
              style={{
                display: 'block',
                fontSize: '0.68rem',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                fontWeight: 700,
                color: '#a1a1aa',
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
                background: '#0f1215',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                padding: '10px 12px',
              }}
            >
              <Search size={15} color="#71717a" />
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
                  color: '#ffffff',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                }}
              />
            </div>
          </div>
        ) : (
          <div style={{ marginBottom: '12px' }}>
            <label
              className="font-mono"
              style={{
                display: 'block',
                fontSize: '0.68rem',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                fontWeight: 700,
                color: '#a1a1aa',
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
                background: '#0f1215',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                color: '#ffffff',
                fontSize: '0.88rem',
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

        {/* Chips de Horizonte 0px */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px',
            marginBottom: '14px',
          }}
        >
          {[
            { id: '1D' as StatusHorizon, label: 'HOY (1D)' },
            { id: '1S' as StatusHorizon, label: 'SEMANA (1S)' },
            { id: '1M' as StatusHorizon, label: 'MES (1M)' },
          ].map((chip) => {
            const active = horizon === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setHorizon(chip.id)}
                className="font-mono"
                style={{
                  padding: '8px 6px',
                  border: active ? '1px solid #34b889' : '1px solid rgba(255, 255, 255, 0.12)',
                  background: active ? 'rgba(52, 184, 137, 0.16)' : '#0f1215',
                  color: active ? '#ffffff' : '#71717a',
                  fontSize: '0.68rem',
                  fontWeight: active ? 800 : 600,
                  letterSpacing: '0.06em',
                  cursor: 'pointer',
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* CTA Rojo Carmesí */}
        <button
          type="button"
          onClick={() => setSubmittedQuery(query.trim())}
          className="btn btn-primary"
          style={{
            width: '100%',
            justifyContent: 'center',
            padding: '13px 16px',
            fontSize: '0.8rem',
            fontWeight: 800,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
          }}
        >
          <Activity size={15} />
          Consultar Estado
        </button>
      </div>

      {/* Listado de Señales */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '10px',
        }}
      >
        <span className="font-mono" style={{ fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#ffffff' }}>
          Monitoreo ({results.length})
        </span>
        {alertTickers.size > 0 && (
          <span
            className="font-mono"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.7rem',
              color: '#34b889',
              fontWeight: 700,
            }}
          >
            <Bell size={12} /> {alertTickers.size} ALERTAS
          </span>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {results.map((stock) => {
          const chg = getHorizonChange(stock, horizon);
          const badge = getStatusBadge(stock, chg);
          const isPositive = chg >= 0;

          return (
            <button
              key={stock.ticker}
              type="button"
              onClick={() => onSelectStock(stock)}
              className="noir-card"
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '14px',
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
                <div className="noir-card-meta" style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      className="font-mono"
                      style={{ fontSize: '1.02rem', fontWeight: 900, color: '#ffffff' }}
                    >
                      {stock.ticker}
                    </span>
                    <span
                      className="font-mono"
                      style={{
                        padding: '2px 7px',
                        fontSize: '0.62rem',
                        fontWeight: 800,
                        letterSpacing: '0.08em',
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
                      fontSize: '0.74rem',
                      color: '#a1a1aa',
                      marginTop: '3px',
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
                    style={{ fontSize: '1.02rem', fontWeight: 800, color: '#ffffff' }}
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
                      color: isPositive ? '#3dd69e' : '#f05454',
                    }}
                  >
                    {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                    {isPositive ? '+' : ''}
                    {chg.toFixed(2)}% ({horizon})
                  </div>
                </div>
              </div>

              <div
                className="font-mono"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '8px',
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  fontSize: '0.68rem',
                  color: '#71717a',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span>
                    RSI 14: <strong style={{ color: '#ffffff' }}>{stock.rsi != null ? stock.rsi.toFixed(1) : '—'}</strong>
                  </span>
                  <span>
                    RVOL: <strong style={{ color: '#ffffff' }}>{stock.rel_volume != null ? `${stock.rel_volume.toFixed(2)}x` : '—'}</strong>
                  </span>
                  {stock.target_price != null && stock.target_price > 0 && (
                    <span>
                      TGT: <strong style={{ color: '#34b889' }}>${stock.target_price.toFixed(0)}</strong>
                    </span>
                  )}
                </div>
                <span className="noir-card-action" aria-hidden="true" style={{ width: '26px', height: '26px' }}>
                  <ChevronRight size={14} />
                </span>
              </div>
            </button>
          );
        })}

        {results.length === 0 && (
          <div
            style={{
              padding: '28px 16px',
              background: '#15191d',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              textAlign: 'center',
              color: '#a1a1aa',
              fontSize: '0.84rem',
            }}
          >
            No se encontraron acciones para <strong style={{ color: '#ffffff' }}>{query}</strong>.
          </div>
        )}
      </div>
    </div>
  );
};
