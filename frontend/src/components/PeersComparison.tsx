import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Plus, 
  X, 
  Eye, 
  Bookmark,
  Sparkles
} from 'lucide-react';
import type { StockRecord } from '../types/stock';
import { calculateFactorGrades } from '../utils/quantRatings';
import { formatCurrencyUSD } from '../utils/formatters';
import { normalizeToAbsoluteUSD } from '../services/agentRagService';

/**
 * Calcula métricas derivadas de flujo de caja libre (FCF TTM, P/FCF y FCF Forward 12M)
 * usando la misma convención institucional de normalización monetaria del proyecto.
 */
function computeFcfMetrics(s: StockRecord) {
  const mcapAbs = normalizeToAbsoluteUSD(s.market_cap);
  const salesAbs = normalizeToAbsoluteUSD(s.sales);
  const incomeAbs = s.income
    ? normalizeToAbsoluteUSD(s.income)
    : salesAbs > 0 && s.profit_m !== undefined && s.profit_m !== null
      ? salesAbs * (s.profit_m / 100)
      : 0;

  const fcfTtm = incomeAbs !== 0 ? incomeAbs * 0.85 : null;
  const priceToFcf = fcfTtm !== null && fcfTtm > 0 && mcapAbs > 0 ? mcapAbs / fcfTtm : null;

  // Tasa de crecimiento proyectada a 12M para FCF Forward
  let forwardGrowthPct: number | null = null;
  if (s.eps_next_y !== undefined && s.eps_next_y !== null && !isNaN(s.eps_next_y)) {
    forwardGrowthPct = Math.max(-75, Math.min(250, s.eps_next_y));
  } else if (s.price && s.forward_pe && s.forward_pe > 0 && s.eps && s.eps > 0) {
    const impliedForwardEps = s.price / s.forward_pe;
    forwardGrowthPct = Math.max(-75, Math.min(250, ((impliedForwardEps - s.eps) / s.eps) * 100));
  } else if (s.eps_next_5y !== undefined && s.eps_next_5y !== null && !isNaN(s.eps_next_5y)) {
    forwardGrowthPct = Math.max(-50, Math.min(150, s.eps_next_5y));
  } else if (s.sales_yoy_ttm !== undefined && s.sales_yoy_ttm !== null && !isNaN(s.sales_yoy_ttm)) {
    forwardGrowthPct = Math.max(-50, Math.min(120, s.sales_yoy_ttm));
  }

  const fcfForward =
    fcfTtm !== null && forwardGrowthPct !== null
      ? fcfTtm * (1 + forwardGrowthPct / 100)
      : null;

  return {
    mcapAbs: mcapAbs > 0 ? mcapAbs : null,
    salesAbs: salesAbs > 0 ? salesAbs : null,
    fcfTtm,
    priceToFcf,
    fcfForward,
    forwardGrowthPct,
  };
}

interface PeersComparisonProps {
  stocks: StockRecord[];
  selectedStock: StockRecord | null;
  onSelectStock: (stock: StockRecord) => void;
  onToggleWatchlist: (ticker: string) => void;
  watchlist: string[];
}

export const PeersComparison: React.FC<PeersComparisonProps> = ({
  stocks,
  selectedStock,
  onSelectStock,
  onToggleWatchlist,
  watchlist
}) => {
  // Manejador de tickers seleccionados para comparar (hasta 4 tickers simultáneos)
  const [selectedTickers, setSelectedTickers] = useState<string[]>(() => {
    if (selectedStock) {
      // Buscar 3 compañeros del mismo sector
      const sectorPeers = stocks
        .filter(s => s.ticker !== selectedStock.ticker && (!selectedStock.sector || s.sector === selectedStock.sector))
        .slice(0, 3)
        .map(s => s.ticker);
      return [selectedStock.ticker, ...sectorPeers];
    } else {
      // Tomar los 4 primeros con mayor Market Cap
      return [...stocks]
        .sort((a, b) => (b.market_cap || 0) - (a.market_cap || 0))
        .slice(0, 4)
        .map(s => s.ticker);
    }
  });

  const [searchTicker, setSearchTicker] = useState('');

  // Objetos de las acciones seleccionadas
  const comparedStocks = useMemo(() => {
    return selectedTickers
      .map(t => stocks.find(s => s.ticker === t))
      .filter((s): s is StockRecord => Boolean(s));
  }, [selectedTickers, stocks]);

  // Métricas monetarias y líderes entre las acciones comparadas
  const fcfMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeFcfMetrics>>();
    comparedStocks.forEach(s => map.set(s.ticker, computeFcfMetrics(s)));
    return map;
  }, [comparedStocks]);

  const leaders = useMemo(() => {
    let maxMcap = -Infinity;
    let maxSales = -Infinity;
    let maxEps = -Infinity;
    let maxFcf = -Infinity;
    let maxFcfFwd = -Infinity;
    let minPFcf = Infinity;

    comparedStocks.forEach(s => {
      const m = fcfMap.get(s.ticker);
      if (m?.mcapAbs && m.mcapAbs > maxMcap) maxMcap = m.mcapAbs;
      if (m?.salesAbs && m.salesAbs > maxSales) maxSales = m.salesAbs;
      if (s.eps !== undefined && s.eps !== null && s.eps > maxEps) maxEps = s.eps;
      if (m?.fcfTtm !== null && m?.fcfTtm !== undefined && m.fcfTtm > maxFcf) maxFcf = m.fcfTtm;
      if (m?.fcfForward !== null && m?.fcfForward !== undefined && m.fcfForward > maxFcfFwd) maxFcfFwd = m.fcfForward;
      if (m?.priceToFcf !== null && m?.priceToFcf !== undefined && m.priceToFcf > 0 && m.priceToFcf < minPFcf) minPFcf = m.priceToFcf;
    });

    return { maxMcap, maxSales, maxEps, maxFcf, maxFcfFwd, minPFcf };
  }, [comparedStocks, fcfMap]);

  // Lista de candidatos para añadir ordenada por relevancia inteligente
  const availableToAdd = useMemo(() => {
    if (!searchTicker.trim()) return [];
    const query = searchTicker.toLowerCase().trim();

    return stocks
      .filter(s => 
        !selectedTickers.includes(s.ticker) &&
        (s.ticker.toLowerCase().includes(query) || 
         (s.company && s.company.toLowerCase().includes(query)))
      )
      .sort((a, b) => {
        const aTick = a.ticker.toLowerCase();
        const bTick = b.ticker.toLowerCase();
        const aComp = (a.company || '').toLowerCase();
        const bComp = (b.company || '').toLowerCase();

        // 1. Coincidencia exacta de ticker (ej: "MU" === "mu")
        if (aTick === query && bTick !== query) return -1;
        if (bTick === query && aTick !== query) return 1;

        // 2. Ticker comienza con la búsqueda (ej: "MU..." vs "...MU...")
        const aStarts = aTick.startsWith(query);
        const bStarts = bTick.startsWith(query);
        if (aStarts && !bStarts) return -1;
        if (bStarts && !aStarts) return 1;

        // 3. Nombre de la empresa comienza con la búsqueda (ej: "Micron..." vs "...community...")
        const aCompStarts = aComp.startsWith(query);
        const bCompStarts = bComp.startsWith(query);
        if (aCompStarts && !bCompStarts) return -1;
        if (bCompStarts && !aCompStarts) return 1;

        // 4. Desempate por Capitalización Bursátil (mayor capitalización primero)
        return (b.market_cap || 0) - (a.market_cap || 0);
      })
      .slice(0, 8);
  }, [stocks, selectedTickers, searchTicker]);

  const addTicker = (ticker: string) => {
    if (selectedTickers.length < 4 && !selectedTickers.includes(ticker)) {
      setSelectedTickers([...selectedTickers, ticker]);
      setSearchTicker('');
    }
  };

  const removeTicker = (ticker: string) => {
    if (selectedTickers.length > 1) {
      setSelectedTickers(selectedTickers.filter(t => t !== ticker));
    }
  };

  // Sugerir pares del mismo sector para el primer ticker
  const primaryStock = comparedStocks[0];
  const suggestedPeers = useMemo(() => {
    if (!primaryStock || !primaryStock.sector) return [];
    return stocks
      .filter(s => s.sector === primaryStock.sector && !selectedTickers.includes(s.ticker))
      .slice(0, 5);
  }, [stocks, primaryStock, selectedTickers]);

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: 'var(--page-py, 24px) var(--page-px, 20px)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'clamp(16px, 2.5vw, 28px)', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '5px 12px', borderRadius: '0px', background: 'rgba(52, 184, 137, 0.12)', border: '1px solid rgba(52, 184, 137, 0.35)', color: 'var(--brand-primary)', fontSize: '0.76rem', fontWeight: 600, marginBottom: '10px' }}>
            <Users size={15} />
            Matriz de Competidores Directos & Pares Industriales
          </div>
          <h1 style={{ fontSize: 'clamp(1.32rem, 3vw, 1.9rem)', fontWeight: 800, margin: '0 0 8px 0', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
            Comparador Cuantitativo Seeking Alpha
          </h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: 'clamp(0.8rem, 1.4vw, 0.92rem)', maxWidth: '750px' }}>
            Contrasta simultáneamente hasta 4 activos financieros en función de sus Factor Grades (Valoración, Crecimiento, Rentabilidad, Solvencia y Momento).
          </p>
        </div>

        {/* Selector rápido para añadir activo */}
        <div style={{ position: 'relative', width: '100%', maxWidth: '320px', flex: '1 1 240px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-medium)',
            borderRadius: '10px',
            padding: '8px 12px',
            gap: '8px'
          }}>
            <Plus size={16} color="var(--brand-primary)" />
            <input
              type="text"
              placeholder={selectedTickers.length >= 4 ? "Máximo 4 activos" : "Añadir ticker (ej: NVDA)..."}
              disabled={selectedTickers.length >= 4}
              value={searchTicker}
              onChange={(e) => setSearchTicker(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#fff',
                fontSize: '0.85rem',
                width: '100%',
                cursor: selectedTickers.length >= 4 ? 'not-allowed' : 'text'
              }}
            />
          </div>

          {availableToAdd.length > 0 && (
            <div style={{
              position: 'absolute',
              top: '46px',
              left: 0,
              right: 0,
              background: '#151a1e',
              border: '1px solid var(--border-medium)',
              borderRadius: '0px',
              boxShadow: 'var(--shadow-lg)',
              overflow: 'hidden',
              zIndex: 50
            }}>
              {availableToAdd.map(item => (
                <div
                  key={item.ticker}
                  onClick={() => addTicker(item.ticker)}
                  style={{
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    borderBottom: '1px solid var(--border-subtle)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <div>
                    <span className="font-mono" style={{ fontWeight: 700, color: 'var(--brand-primary)' }}>{item.ticker}</span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: '8px' }}>{item.company}</span>
                  </div>
                  <Plus size={14} color="var(--text-muted)" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sugerencias de la misma industria */}
      {suggestedPeers.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Sparkles size={14} color="var(--brand-primary)" />
            Pares del sector {primaryStock.sector}:
          </span>
          {suggestedPeers.map(peer => (
            <button
              key={peer.ticker}
              onClick={() => addTicker(peer.ticker)}
              disabled={selectedTickers.length >= 4}
              style={{
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                padding: '4px 10px',
                color: 'var(--text-secondary)',
                fontSize: '0.76rem',
                cursor: selectedTickers.length >= 4 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--brand-primary)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
            >
              <span className="font-mono" style={{ fontWeight: 700, color: '#fff' }}>{peer.ticker}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>${peer.price?.toFixed(2)}</span>
              <Plus size={12} color="var(--brand-primary)" />
            </button>
          ))}
        </div>
      )}

      {/* TABLA COMPARATIVA PRINCIPAL */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border-subtle)', borderRadius: '0px' }}>
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table className="peers-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '680px' }}>
            <thead>
              <tr style={{ background: '#151a1e', borderBottom: '2px solid var(--border-medium)' }}>
                <th className="sticky-col-left" style={{ padding: '14px 14px', width: 'clamp(135px, 22vw, 220px)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Dimensión
                </th>
                {comparedStocks.map(stock => {
                  const isSaved = watchlist.includes(stock.ticker);
                  return (
                    <th key={stock.ticker} style={{ padding: '14px 16px', borderLeft: '1px solid var(--border-subtle)', minWidth: '165px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="font-mono" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fff' }}>
                              {stock.ticker}
                            </span>
                            {selectedTickers.length > 1 && (
                              <button
                                onClick={() => removeTicker(stock.ticker)}
                                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
                                title="Remover de la comparación"
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {stock.company}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {stock.sector || 'N/A'}
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div className="font-mono" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff' }}>
                            ${stock.price?.toFixed(2)}
                          </div>
                          {stock.change_pct !== undefined && (
                            <span className={stock.change_pct >= 0 ? 'delta-positive' : 'delta-negative'} style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                              {stock.change_pct >= 0 ? '+' : ''}{stock.change_pct.toFixed(2)}%
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Botones de Acción */}
                      <div style={{ display: 'flex', gap: '6px', marginTop: '14px' }}>
                        <button
                          onClick={() => onSelectStock(stock)}
                          className="btn btn-secondary"
                          style={{ padding: '4px 10px', fontSize: '0.75rem', width: '100%', justifyContent: 'center' }}
                        >
                          <Eye size={13} />
                          Ver Ficha
                        </button>
                        <button
                          onClick={() => onToggleWatchlist(stock.ticker)}
                          className={`btn ${isSaved ? 'btn-active' : 'btn-secondary'}`}
                          style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                          title={isSaved ? "Quitar de cartera" : "Añadir a cartera"}
                        >
                          <Bookmark size={13} color={isSaved ? "var(--brand-accent)" : "currentColor"} />
                        </button>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {/* SECCIÓN 1: FACTOR GRADES RESUMEN */}
              <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                <td colSpan={comparedStocks.length + 1} style={{ padding: '10px 20px', fontWeight: 700, fontSize: '0.8rem', color: 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Calificaciones Cuantitativas (Seeking Alpha Model)
                </td>
              </tr>

              {/* Calificación Global */}
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '14px 20px', fontWeight: 600, fontSize: '0.88rem', color: '#fff' }}>
                  Rating Quant Global
                </td>
                {comparedStocks.map(s => {
                  const a = calculateFactorGrades(s);
                  const isBuy = a.quantRating.includes('Compra');
                  return (
                    <td key={s.ticker} style={{ padding: '14px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span className="font-mono" style={{ fontSize: '1.25rem', fontWeight: 800, color: isBuy ? 'var(--state-success)' : '#fff' }}>
                          {a.quantScore.toFixed(2)}
                        </span>
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          background: isBuy ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                          color: isBuy ? 'var(--state-success)' : 'var(--text-secondary)'
                        }}>
                          {a.quantRating}
                        </span>
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Valoración */}
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Factor Valoración
                </td>
                {comparedStocks.map(s => {
                  const a = calculateFactorGrades(s);
                  return (
                    <td key={s.ticker} style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                      <span className={`badge badge-grade-${a.grades.valuation.grade.charAt(0).toLowerCase()}`}>
                        {a.grades.valuation.grade}
                      </span>
                    </td>
                  );
                })}
              </tr>

              {/* Crecimiento */}
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Factor Crecimiento
                </td>
                {comparedStocks.map(s => {
                  const a = calculateFactorGrades(s);
                  return (
                    <td key={s.ticker} style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                      <span className={`badge badge-grade-${a.grades.growth.grade.charAt(0).toLowerCase()}`}>
                        {a.grades.growth.grade}
                      </span>
                    </td>
                  );
                })}
              </tr>

              {/* Rentabilidad */}
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Factor Rentabilidad
                </td>
                {comparedStocks.map(s => {
                  const a = calculateFactorGrades(s);
                  return (
                    <td key={s.ticker} style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                      <span className={`badge badge-grade-${a.grades.profitability.grade.charAt(0).toLowerCase()}`}>
                        {a.grades.profitability.grade}
                      </span>
                    </td>
                  );
                })}
              </tr>

              {/* Solvencia */}
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Factor Salud Financiera
                </td>
                {comparedStocks.map(s => {
                  const a = calculateFactorGrades(s);
                  return (
                    <td key={s.ticker} style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                      <span className={`badge badge-grade-${a.grades.solvency.grade.charAt(0).toLowerCase()}`}>
                        {a.grades.solvency.grade}
                      </span>
                    </td>
                  );
                })}
              </tr>

              {/* Momento */}
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Factor Momento
                </td>
                {comparedStocks.map(s => {
                  const a = calculateFactorGrades(s);
                  return (
                    <td key={s.ticker} style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                      <span className={`badge badge-grade-${a.grades.momentum.grade.charAt(0).toLowerCase()}`}>
                        {a.grades.momentum.grade}
                      </span>
                    </td>
                  );
                })}
              </tr>

              {/* SECCIÓN 2: VALORACIÓN DETALLADA */}
              <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                <td colSpan={comparedStocks.length + 1} style={{ padding: '10px 20px', fontWeight: 700, fontSize: '0.8rem', color: 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Métricas Clave de Valoración y Flujo de Caja (FCF)
                </td>
              </tr>

              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Capitalización Bursátil ($)
                </td>
                {comparedStocks.map(s => {
                  const m = fcfMap.get(s.ticker);
                  const isLeader = Boolean(m?.mcapAbs && m.mcapAbs === leaders.maxMcap && comparedStocks.length > 1);
                  return (
                    <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)', fontWeight: 700, color: isLeader ? 'var(--state-success)' : '#fff' }}>
                      {m?.mcapAbs ? formatCurrencyUSD(m.mcapAbs, { shortUnit: true }) : '—'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>P/E Ratio (Trailing)</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)', fontWeight: 600 }}>
                    {s.pe ? s.pe.toFixed(2) : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Forward P/E</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)', fontWeight: 600 }}>
                    {s.forward_pe ? s.forward_pe.toFixed(2) : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>PEG Ratio (P/E to Growth)</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)', fontWeight: 700, color: s.peg && s.peg <= 1.0 ? 'var(--state-success)' : '#fff' }}>
                    {s.peg ? s.peg.toFixed(2) : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>EV / EBITDA</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                    {s.ev_ebitda ? s.ev_ebitda.toFixed(2) : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>P/S (Price / Sales)</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                    {s.ps ? s.ps.toFixed(2) : '—'}
                  </td>
                ))}
              </tr>

              <tr style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Price / FCF (P/FCF)
                </td>
                {comparedStocks.map(s => {
                  const m = fcfMap.get(s.ticker);
                  const isBest = Boolean(m?.priceToFcf && m.priceToFcf === leaders.minPFcf && comparedStocks.length > 1);
                  return (
                    <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)', fontWeight: 700, color: isBest ? 'var(--state-success)' : '#fff' }}>
                      {m?.priceToFcf ? `${m.priceToFcf.toFixed(2)}x` : '—'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  FCF Actual (TTM en $)
                </td>
                {comparedStocks.map(s => {
                  const m = fcfMap.get(s.ticker);
                  const isLeader = Boolean(m?.fcfTtm !== null && m?.fcfTtm !== undefined && m.fcfTtm > 0 && m.fcfTtm === leaders.maxFcf && comparedStocks.length > 1);
                  return (
                    <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)', fontWeight: 700 }}>
                      {m?.fcfTtm !== null && m?.fcfTtm !== undefined ? (
                        <span className={m.fcfTtm < 0 ? 'delta-negative' : isLeader ? 'delta-positive' : ''}>
                          {formatCurrencyUSD(m.fcfTtm, { shortUnit: true })}
                        </span>
                      ) : '—'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  FCF Forward (Proy. 12M $)
                </td>
                {comparedStocks.map(s => {
                  const m = fcfMap.get(s.ticker);
                  const isLeader = Boolean(m?.fcfForward !== null && m?.fcfForward !== undefined && m.fcfForward > 0 && m.fcfForward === leaders.maxFcfFwd && comparedStocks.length > 1);
                  return (
                    <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)', fontWeight: 700 }}>
                      {m?.fcfForward !== null && m?.fcfForward !== undefined ? (
                        <div>
                          <div className={m.fcfForward < 0 ? 'delta-negative' : isLeader ? 'delta-positive' : ''}>
                            {formatCurrencyUSD(m.fcfForward, { shortUnit: true })}
                          </div>
                          {m.forwardGrowthPct !== null && (
                            <div style={{ fontSize: '0.72rem', fontWeight: 600 }} className={m.forwardGrowthPct >= 0 ? 'delta-positive' : 'delta-negative'}>
                              {m.forwardGrowthPct >= 0 ? '+' : ''}{m.forwardGrowthPct.toFixed(1)}% proy.
                            </div>
                          )}
                        </div>
                      ) : '—'}
                    </td>
                  );
                })}
              </tr>

              {/* SECCIÓN 3: RENTABILIDAD & MARGENES */}
              <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                <td colSpan={comparedStocks.length + 1} style={{ padding: '10px 20px', fontWeight: 700, fontSize: '0.8rem', color: 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Rentabilidad y Rendimiento del Capital
                </td>
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>ROIC (Return on Invested Capital)</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)', fontWeight: 700, color: s.roic && s.roic >= 15 ? 'var(--state-success)' : '#fff' }}>
                    {s.roic ? `${s.roic.toFixed(2)}%` : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Margen Neto (Profit Margin)</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                    {s.profit_m ? `${s.profit_m.toFixed(2)}%` : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>ROE (Return on Equity)</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                    {s.roe ? `${s.roe.toFixed(2)}%` : '—'}
                  </td>
                ))}
              </tr>

              {/* SECCIÓN 4: CRECIMIENTO & BALANCES */}
              <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                <td colSpan={comparedStocks.length + 1} style={{ padding: '10px 20px', fontWeight: 700, fontSize: '0.8rem', color: 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Crecimiento Operativo y Apalancamiento
                </td>
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  BPA Actual (EPS TTM $)
                </td>
                {comparedStocks.map(s => {
                  const isLeader = Boolean(s.eps !== undefined && s.eps !== null && s.eps > 0 && s.eps === leaders.maxEps && comparedStocks.length > 1);
                  return (
                    <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)', fontWeight: 700 }}>
                      {s.eps !== undefined && s.eps !== null ? (
                        <span className={s.eps < 0 ? 'delta-negative' : isLeader ? 'delta-positive' : ''}>
                          {s.eps < 0 ? `-$${Math.abs(s.eps).toFixed(2)}` : `$${s.eps.toFixed(2)}`}
                        </span>
                      ) : '—'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>BPA Trimestral (EPS Q/Q)</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                    {s.eps_qq !== undefined && s.eps_qq !== null ? (
                      <span className={s.eps_qq >= 0 ? 'delta-positive' : 'delta-negative'}>
                        {s.eps_qq >= 0 ? '+' : ''}{s.eps_qq.toFixed(2)}%
                      </span>
                    ) : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Ventas Totales (TTM en $)
                </td>
                {comparedStocks.map(s => {
                  const m = fcfMap.get(s.ticker);
                  const isLeader = Boolean(m?.salesAbs && m.salesAbs === leaders.maxSales && comparedStocks.length > 1);
                  return (
                    <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)', fontWeight: 700, color: isLeader ? 'var(--state-success)' : '#fff' }}>
                      {m?.salesAbs ? formatCurrencyUSD(m.salesAbs, { shortUnit: true }) : '—'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Ventas YoY (TTM %)</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                    {s.sales_yoy_ttm !== undefined && s.sales_yoy_ttm !== null ? (
                      <span className={s.sales_yoy_ttm >= 0 ? 'delta-positive' : 'delta-negative'}>
                        {s.sales_yoy_ttm >= 0 ? '+' : ''}{s.sales_yoy_ttm.toFixed(2)}%
                      </span>
                    ) : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Deuda / Patrimonio (Debt/Eq)</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                    {s.debt_eq !== undefined && s.debt_eq !== null ? s.debt_eq.toFixed(2) : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>RSI (14 días)</td>
                {comparedStocks.map(s => (
                  <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                    {s.rsi ? s.rsi.toFixed(1) : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ padding: '12px 20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Precio Objetivo Analistas</td>
                {comparedStocks.map(s => {
                  const upside = s.target_price && s.price ? ((s.target_price - s.price) / s.price) * 100 : null;
                  return (
                    <td key={s.ticker} className="font-mono" style={{ padding: '12px 20px', borderLeft: '1px solid var(--border-subtle)' }}>
                      {s.target_price ? (
                        <div>
                          <div>${s.target_price.toFixed(2)}</div>
                          {upside !== null && (
                            <span style={{ fontSize: '0.72rem' }} className={upside >= 0 ? 'delta-positive' : 'delta-negative'}>
                              {upside >= 0 ? '+' : ''}{upside.toFixed(1)}% potencial
                            </span>
                          )}
                        </div>
                      ) : '—'}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
