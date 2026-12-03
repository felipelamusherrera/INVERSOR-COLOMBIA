import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Zap,
  Layers,
  ChevronRight,
  DollarSign,
  ArrowLeftRight,
  Search
} from 'lucide-react';
import type { StockRecord } from '../types/stock';
import { calculateFactorGrades } from '../utils/quantRatings';
import { useViewport } from '../context/ViewportContext';

interface MarketOverviewProps {
  stocks: StockRecord[];
  onSelectStock: (stock: StockRecord) => void;
  onGoToScreener: () => void;
  snapshotDate: string | null;
}

export const MarketOverview: React.FC<MarketOverviewProps> = ({
  stocks,
  onSelectStock,
  onGoToScreener,
  snapshotDate
}) => {
  const { isMobile } = useViewport();
  const [mobileFocusMode, setMobileFocusMode] = useState<'value' | 'quality' | 'momentum'>('value');
  const [quickSwapFlipped, setQuickSwapFlipped] = useState(false);

  // 1. Top Value (Menor PEG > 0)
  const topValue = [...stocks]
    .filter(s => s.peg !== undefined && s.peg !== null && s.peg > 0 && s.pe !== undefined && s.pe > 0)
    .sort((a, b) => (a.peg || 999) - (b.peg || 999))
    .slice(0, 4);

  // 2. Líderes de Rentabilidad (Mayor ROIC)
  const topRoic = [...stocks]
    .filter(s => s.roic !== undefined && s.roic !== null)
    .sort((a, b) => (b.roic || 0) - (a.roic || 0))
    .slice(0, 4);

  // 3. Rebote Técnico (RSI entre 40 y 55 con SMA200 > 0)
  const technicalPicks = [...stocks]
    .filter(s => s.rsi && s.rsi >= 40 && s.rsi <= 55 && s.sma200 !== undefined && s.sma200 > 0)
    .sort((a, b) => (b.change_pct || 0) - (a.change_pct || 0))
    .slice(0, 4);

  // 4. Crecimiento Explosivo (Mayor EPS QoQ)
  const topGrowth = [...stocks]
    .filter(s => s.eps_qq !== undefined && s.eps_qq !== null && s.eps_qq > 0)
    .sort((a, b) => (b.eps_qq || 0) - (a.eps_qq || 0))
    .slice(0, 4);

  // Sectores y métricas promedio
  const sectorMap: { [key: string]: { count: number; totalReturn: number } } = {};
  stocks.forEach(s => {
    const sec = s.sector || 'Otros';
    if (!sectorMap[sec]) sectorMap[sec] = { count: 0, totalReturn: 0 };
    sectorMap[sec].count += 1;
    sectorMap[sec].totalReturn += (s.change_pct || 0);
  });

  const sectors = Object.keys(sectorMap).map(sec => ({
    name: sec,
    count: sectorMap[sec].count,
    avgChange: sectorMap[sec].count > 0 ? sectorMap[sec].totalReturn / sectorMap[sec].count : 0
  })).sort((a, b) => b.count - a.count);

  const mobileFeaturedList = useMemo(() => {
    if (mobileFocusMode === 'quality') return topRoic;
    if (mobileFocusMode === 'momentum') return technicalPicks.length > 0 ? technicalPicks : topGrowth;
    return topValue;
  }, [mobileFocusMode, topValue, topRoic, technicalPicks, topGrowth]);

  const featuredPair = useMemo(() => {
    const first = mobileFeaturedList[0] || stocks[0] || null;
    const second = mobileFeaturedList[1] || stocks[1] || null;
    return quickSwapFlipped ? [second, first] : [first, second];
  }, [mobileFeaturedList, stocks, quickSwapFlipped]);

  // VISTA MÓVIL EDITORIAL NOIR (0px · Rojo #34b889 · Contraste Extremo)
  if (isMobile) {
    const [leftStock, rightStock] = featuredPair;
    return (
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '16px 14px 30px 14px' }} className="animate-fade-in">
        {/* Cabecera Editorial Noir */}
        <div style={{ marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span className="font-mono" style={{
              fontSize: '0.66rem',
              letterSpacing: '0.14em',
              color: '#34b889',
              fontWeight: 700,
              textTransform: 'uppercase'
            }}>
              [ QUANT · {stocks.length} ACTIVOS ]
            </span>
            <span className="font-mono" style={{ fontSize: '0.68rem', color: '#71717a' }}>
              {snapshotDate || 'HOY'}
            </span>
          </div>
          <h1 className="font-display noir-hero-title" style={{ fontSize: '1.65rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.03em', lineHeight: 1.05, margin: 0 }}>
            ¿QUÉ ANALIZAMOS{' '}
            <span className="font-editorial" style={{ color: '#34b889', fontWeight: 300 }}>hoy?</span>
          </h1>
        </div>

        {/* Tarjeta Principal Arquitectónica 0px */}
        <div
          style={{
            padding: '16px',
            borderRadius: '0px',
            marginBottom: '22px',
            background: '#15191d',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            borderTop: '2px solid #34b889',
          }}
        >
          {/* Selector segmentado 3 vías */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
            marginBottom: '14px'
          }}>
            {[
              { id: 'value' as const, label: 'VALOR' },
              { id: 'quality' as const, label: 'CALIDAD' },
              { id: 'momentum' as const, label: 'MOMENTUM' },
            ].map((pill) => {
              const active = mobileFocusMode === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setMobileFocusMode(pill.id)}
                  className="font-mono"
                  style={{
                    padding: '9px 4px',
                    borderRadius: '0px',
                    border: 'none',
                    borderBottom: active ? '2px solid #34b889' : '2px solid transparent',
                    marginBottom: '-1px',
                    background: 'transparent',
                    color: active ? '#ffffff' : '#71717a',
                    fontSize: '0.7rem',
                    letterSpacing: '0.1em',
                    fontWeight: active ? 800 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Par Destacado con Swap Carmesí */}
          {leftStock && rightStock && (
            <div style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px',
              marginBottom: '14px'
            }}>
              {[leftStock, rightStock].map((item, idx) => (
                <button
                  key={`${item.ticker}-${idx}`}
                  type="button"
                  onClick={() => onSelectStock(item)}
                  style={{
                    background: '#0f1215',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '0px',
                    padding: '12px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    minWidth: 0
                  }}
                >
                  <div className="font-mono" style={{ fontSize: '0.62rem', color: '#34b889', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    {idx === 0 ? '01 / LÍDER' : '02 / LÍDER'}
                  </div>
                  <div className="font-mono" style={{ fontSize: '1.15rem', fontWeight: 900, color: '#ffffff', marginTop: '3px' }}>
                    {item.ticker}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#a1a1aa', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.company}
                  </div>
                  <div className="font-mono" style={{ fontSize: '0.78rem', fontWeight: 700, marginTop: '5px', color: (item.change_pct ?? 0) >= 0 ? '#3dd69e' : '#f05454' }}>
                    ${(item.price ?? 0).toFixed(2)} ({(item.change_pct ?? 0) >= 0 ? '+' : ''}{(item.change_pct ?? 0).toFixed(1)}%)
                  </div>
                </button>
              ))}

              <button
                type="button"
                aria-label="Intercambiar líderes destacados"
                onClick={() => setQuickSwapFlipped((prev) => !prev)}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: '#34b889',
                  border: '2px solid #15191d',
                  color: '#0f1215',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <ArrowLeftRight size={14} />
              </button>
            </div>
          )}

          {/* CTA Primario Rojo con Texto Negro */}
          <button
            id="btn-explore-screener"
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '13px 16px', fontSize: '0.82rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}
            onClick={onGoToScreener}
          >
            <Search size={15} />
            Explorar Screener Completo
            <ChevronRight size={15} />
          </button>
        </div>

        {/* Sección Oportunidades Populares */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h2 className="font-display" style={{ fontSize: '0.96rem', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.02em', margin: 0 }}>
            Oportunidades <span className="font-editorial" style={{ color: '#34b889', textTransform: 'none' }}>destacadas</span>
          </h2>
          <button
            type="button"
            onClick={onGoToScreener}
            className="font-mono"
            style={{ background: 'transparent', border: 'none', color: '#34b889', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer' }}
          >
            Ver todas →
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '22px' }}>
          {mobileFeaturedList.map((s) => {
            const grades = calculateFactorGrades(s);
            const metricLabel =
              mobileFocusMode === 'quality'
                ? `ROIC ${s.roic?.toFixed(1) ?? '—'}%`
                : mobileFocusMode === 'momentum'
                  ? `RSI ${s.rsi?.toFixed(1) ?? '—'}`
                  : `PEG ${s.peg?.toFixed(2) ?? '—'}`;
            return (
              <button
                key={s.ticker}
                type="button"
                onClick={() => onSelectStock(s)}
                className="noir-card"
                style={{
                  width: '100%',
                  padding: '13px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <div className="noir-card-meta" style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="font-mono" style={{ fontSize: '0.98rem', fontWeight: 900, color: '#ffffff' }}>
                      {s.ticker}
                    </span>
                    <span className={`grade-badge grade-badge-sm grade-${grades.quantRating.startsWith('Fuerte C') || grades.quantRating === 'Compra' ? 'A' : grades.quantRating === 'Mantener' ? 'C' : 'F'}`}>
                      {grades.quantScore}
                    </span>
                    <span className="font-mono" style={{ fontSize: '0.68rem', color: '#a1a1aa', fontWeight: 700 }}>
                      {metricLabel}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#71717a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '3px' }}>
                    {s.company}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div className="font-mono" style={{ fontSize: '0.94rem', fontWeight: 800, color: '#ffffff' }}>
                      ${(s.price ?? 0).toFixed(2)}
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.74rem', fontWeight: 700, color: (s.change_pct ?? 0) >= 0 ? '#3dd69e' : '#f05454' }}>
                      {(s.change_pct ?? 0) >= 0 ? '+' : ''}{(s.change_pct ?? 0).toFixed(2)}%
                    </div>
                  </div>
                  <span className="noir-card-action" aria-hidden="true">
                    <ChevronRight size={16} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Pulso por Sector (Noir Stats Grid 0px) */}
        <h2 className="font-display" style={{ fontSize: '0.92rem', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', marginBottom: '10px' }}>
          Pulso por Sector
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          {sectors.slice(0, 6).map((sec) => (
            <div
              key={sec.name}
              style={{ padding: '11px 12px', background: '#15191d', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {sec.name}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '5px' }}>
                <span className="font-mono" style={{ fontSize: '0.64rem', color: '#34b889', textTransform: 'uppercase' }}>{sec.count} acc.</span>
                <span className="font-mono" style={{ fontSize: '0.76rem', fontWeight: 800, color: sec.avgChange >= 0 ? '#3dd69e' : '#f05454' }}>
                  {sec.avgChange >= 0 ? '+' : ''}{sec.avgChange.toFixed(2)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: 'var(--page-py, 28px) var(--page-px, 24px)' }} className="animate-fade-in">
      {/* Banner Editorial Cinematic Noir con Scroll-Driven Depth */}
      <div style={{
        background: '#15191d',
        border: '1px solid rgba(255, 255, 255, 0.16)',
        borderTop: '2px solid #34b889',
        borderRadius: '0px',
        padding: 'clamp(24px, 4vw, 44px) clamp(20px, 4vw, 44px)',
        marginBottom: 'clamp(22px, 3vw, 36px)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '24px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Fondo radial carmesí con escala ligada al scroll (1.0 -> 1.27) */}
        <div
          aria-hidden="true"
          className="noir-hero-bg"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(ellipse at 82% 20%, rgba(52, 184, 137, 0.34) 0%, rgba(20, 20, 20, 0.72) 55%, rgba(0, 0, 0, 0.96) 100%)',
            pointerEvents: 'none'
          }}
        />

        <div style={{ position: 'relative', zIndex: 1, flex: '1 1 360px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <span className="font-mono" style={{
              color: '#34b889',
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.16em',
              textTransform: 'uppercase'
            }}>
              [ UNIVERSO BURSÁTIL ACTIVO ]
            </span>
            <span className="font-mono" style={{ color: '#71717a', fontSize: '0.74rem' }}>
              SNAPSHOT: <strong style={{ color: '#ffffff' }}>{snapshotDate || 'HOY'}</strong>
            </span>
          </div>

          <h1
            className="font-display noir-hero-title"
            style={{
              fontSize: 'clamp(2.1rem, 4.4vw, 3.8rem)',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '-0.03em',
              marginBottom: '12px',
              lineHeight: 0.96
            }}
          >
            MONITOR{' '}
            <span className="font-editorial" style={{ color: '#34b889', fontWeight: 300, fontSize: '1.08em' }}>
              cuantitativo
            </span>
            <br />
            &amp; FACTOR GRADES
          </h1>
          <p style={{ color: '#a1a1aa', fontSize: 'clamp(0.9rem, 1.3vw, 1.05rem)', fontWeight: 300, maxWidth: '640px', margin: 0 }}>
            Lectura algorítmica de <strong style={{ color: '#ffffff', fontWeight: 600 }}>{stocks.length} emisoras seleccionadas</strong> en Wall Street con valoración auditada, calidad de capital y seguimiento móvil de 30 días.
          </p>
        </div>

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '14px' }}>
          <button
            id="btn-explore-screener"
            className="btn btn-primary"
            style={{ padding: '14px 26px', fontSize: '0.84rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}
            onClick={onGoToScreener}
          >
            <Layers size={16} />
            Explorar Screener Completo
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Grid de 4 Pilares de Oportunidad */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
        gap: 'var(--grid-gap, 20px)',
        marginBottom: 'clamp(20px, 3vw, 32px)'
      }}>
        {/* Pilar 1: Top Valor (Menor PEG) */}
        <div className="glass-panel" style={{ padding: 'var(--card-pad, 20px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                background: 'rgba(16, 185, 129, 0.15)',
                color: 'var(--accent-green)',
                padding: '8px',
                borderRadius: '8px'
              }}>
                <DollarSign size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff' }}>Top Valor (Menor PEG)</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Crecimiento a precio de ganga</span>
              </div>
            </div>
            <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--accent-green)', fontWeight: 700 }}>PEG &lt; 0.50</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {topValue.map(s => {
              const analysis = calculateFactorGrades(s);
              return (
                <div
                  key={s.ticker}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                  onClick={() => onSelectStock(s)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className={`grade-badge grade-badge-sm grade-${analysis.grades.valuation.grade.charAt(0)}`}>
                      {analysis.grades.valuation.grade}
                    </div>
                    <div>
                      <div className="font-mono" style={{ fontWeight: 700, color: '#fff' }}>{s.ticker}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.company.slice(0, 18)}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="font-mono" style={{ fontWeight: 700, color: 'var(--accent-green)' }}>
                      PEG {s.peg?.toFixed(2)}
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      P/E {s.pe?.toFixed(1)} · ${s.price?.toFixed(2)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pilar 2: Campeones de ROIC (Calidad y Eficiencia) */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                background: 'rgba(6, 182, 212, 0.15)',
                color: 'var(--accent-cyan)',
                padding: '8px',
                borderRadius: '8px'
              }}>
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff' }}>Líderes de ROIC</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Retorno sobre capital invertido</span>
              </div>
            </div>
            <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>ROIC &gt; 25%</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {topRoic.map(s => {
              const analysis = calculateFactorGrades(s);
              return (
                <div
                  key={s.ticker}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                  onClick={() => onSelectStock(s)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className={`grade-badge grade-badge-sm grade-${analysis.grades.profitability.grade.charAt(0)}`}>
                      {analysis.grades.profitability.grade}
                    </div>
                    <div>
                      <div className="font-mono" style={{ fontWeight: 700, color: '#fff' }}>{s.ticker}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.company.slice(0, 18)}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="font-mono" style={{ fontWeight: 700, color: 'var(--accent-cyan)' }}>
                      ROIC {s.roic?.toFixed(1)}%
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      Margen {s.profit_m?.toFixed(1)}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pilar 3: Rebote Técnico & Tendencia (RSI 40-55 + SMA200) */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                background: 'rgba(52, 184, 137, 0.14)',
                border: '1px solid rgba(52, 184, 137, 0.45)',
                color: '#3dd69e',
                padding: '8px',
                borderRadius: '0px'
              }}>
                <Zap size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff' }}>Zona de Rebote RSI</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>RSI 40-55 con soporte SMA200</span>
              </div>
            </div>
            <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--accent-amber)', fontWeight: 700 }}>Setup Técnico</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {technicalPicks.map(s => {
              const analysis = calculateFactorGrades(s);
              return (
                <div
                  key={s.ticker}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                  onClick={() => onSelectStock(s)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className={`grade-badge grade-badge-sm grade-${analysis.grades.momentum.grade.charAt(0)}`}>
                      {analysis.grades.momentum.grade}
                    </div>
                    <div>
                      <div className="font-mono" style={{ fontWeight: 700, color: '#fff' }}>{s.ticker}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.company.slice(0, 18)}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="font-mono" style={{ fontWeight: 700, color: 'var(--accent-amber)' }}>
                      RSI {s.rsi?.toFixed(1)}
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      SMA200 +{s.sma200?.toFixed(1)}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pilar 4: Crecimiento Acelerado (EPS QoQ) */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                background: 'rgba(52, 184, 137, 0.14)',
                border: '1px solid rgba(52, 184, 137, 0.45)',
                color: '#3dd69e',
                padding: '8px',
                borderRadius: '0px'
              }}>
                <TrendingUp size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff' }}>Crecimiento BPA (QoQ)</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Sorpresa de utilidades trimestral</span>
              </div>
            </div>
            <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--accent-indigo)', fontWeight: 700 }}>EPS &gt; 25%</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {topGrowth.map(s => {
              const analysis = calculateFactorGrades(s);
              return (
                <div
                  key={s.ticker}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                  onClick={() => onSelectStock(s)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className={`grade-badge grade-badge-sm grade-${analysis.grades.growth.grade.charAt(0)}`}>
                      {analysis.grades.growth.grade}
                    </div>
                    <div>
                      <div className="font-mono" style={{ fontWeight: 700, color: '#fff' }}>{s.ticker}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.company.slice(0, 18)}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="font-mono" style={{ fontWeight: 700, color: 'var(--accent-indigo)' }}>
                      +{s.eps_qq?.toFixed(0)}%
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      Ventas YoY +{s.sales_yoy_ttm?.toFixed(1)}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Distribución Sectorial */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', marginBottom: '16px' }}>
          Distribución Sectorial del Universo Filtrado
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          {sectors.map(sec => (
            <div
              key={sec.name}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '10px',
                padding: '12px 18px',
                minWidth: '180px',
                flex: '1 1 200px'
              }}
            >
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                {sec.name}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {sec.count} {sec.count === 1 ? 'acción' : 'acciones'}
                </span>
                <span className={`font-mono ${sec.avgChange >= 0 ? 'delta-positive' : 'delta-negative'}`} style={{ fontSize: '0.85rem' }}>
                  {sec.avgChange >= 0 ? '+' : ''}{sec.avgChange.toFixed(2)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
