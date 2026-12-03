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

  // VISTA MÓVIL CLEAN-ROOM (Inspirada en Home "Where Are You Going?" de Skyward)
  if (isMobile) {
    const [leftStock, rightStock] = featuredPair;
    return (
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '14px 14px 28px 14px' }} className="animate-fade-in">
        {/* Cabecera limpia */}
        <div style={{ marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              background: 'var(--accent-green-bg)',
              color: 'var(--accent-green)',
              padding: '3px 9px',
              borderRadius: '999px',
              fontSize: '0.68rem',
              fontWeight: 800,
              border: '1px solid var(--accent-green-border)'
            }}>
              <Sparkles size={11} />
              PRO QUANT · {stocks.length} ACTIVOS
            </span>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {snapshotDate || 'Hoy'}
            </span>
          </div>
          <h1 style={{ fontSize: '1.38rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.025em', lineHeight: 1.2, margin: 0 }}>
            ¿Qué acción analizamos hoy?
          </h1>
        </div>

        {/* Tarjeta Principal Elevada (Patrón Skyward Search / Route Card) */}
        <div
          className="glass-panel"
          style={{
            padding: '16px',
            borderRadius: '18px',
            marginBottom: '20px',
            background: 'linear-gradient(160deg, rgba(16, 26, 46, 0.95) 0%, rgba(10, 15, 28, 0.98) 100%)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.48)'
          }}
        >
          {/* Selector segmentado 3 vías (Valor · Calidad · Momentum) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '4px',
            background: 'rgba(4, 9, 20, 0.78)',
            padding: '4px',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            marginBottom: '14px'
          }}>
            {[
              { id: 'value' as const, label: 'Valor (PEG)' },
              { id: 'quality' as const, label: 'Calidad (ROIC)' },
              { id: 'momentum' as const, label: 'Momentum' },
            ].map((pill) => {
              const active = mobileFocusMode === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setMobileFocusMode(pill.id)}
                  style={{
                    padding: '8px 4px',
                    borderRadius: '9px',
                    border: 'none',
                    background: active ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.24), rgba(6, 182, 212, 0.24))' : 'transparent',
                    color: active ? '#fff' : 'var(--text-muted)',
                    fontSize: '0.74rem',
                    fontWeight: active ? 800 : 600,
                    cursor: 'pointer',
                    transition: 'all 0.16s ease'
                  }}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Tarjeta de Par Destacado con botón Swap (inspirado en DPS ⇄ CGK) */}
          {leftStock && rightStock && (
            <div style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px',
              marginBottom: '12px'
            }}>
              {[leftStock, rightStock].map((item, idx) => (
                <button
                  key={`${item.ticker}-${idx}`}
                  type="button"
                  onClick={() => onSelectStock(item)}
                  style={{
                    background: 'rgba(4, 9, 20, 0.72)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '13px',
                    padding: '12px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    minWidth: 0
                  }}
                >
                  <div style={{ fontSize: '0.64rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                    {idx === 0 ? 'Líder #1' : 'Líder #2'}
                  </div>
                  <div className="font-mono" style={{ fontSize: '1.12rem', fontWeight: 900, color: '#fff', marginTop: '2px' }}>
                    {item.ticker}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.company}
                  </div>
                  <div className="font-mono" style={{ fontSize: '0.78rem', fontWeight: 700, marginTop: '4px', color: (item.change_pct ?? 0) >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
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
                  background: 'linear-gradient(135deg, #10b981, #06b6d4)',
                  border: '2px solid #091224',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(6, 182, 212, 0.4)'
                }}
              >
                <ArrowLeftRight size={14} />
              </button>
            </div>
          )}

          {/* CTA Primario Completo */}
          <button
            id="btn-explore-screener"
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '12px 16px', borderRadius: '12px', fontSize: '0.88rem', fontWeight: 800 }}
            onClick={onGoToScreener}
          >
            <Search size={16} />
            Explorar Screener Completo
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Sección Acciones Destacadas (Patrón Popular Flight Routes) */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>
            Oportunidades Populares
          </h2>
          <button
            type="button"
            onClick={onGoToScreener}
            style={{ background: 'transparent', border: 'none', color: 'var(--accent-cyan)', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
          >
            Ver todas →
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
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
                className="glass-panel"
                style={{
                  width: '100%',
                  padding: '13px 14px',
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="font-mono" style={{ fontSize: '0.98rem', fontWeight: 900, color: '#fff' }}>
                      {s.ticker}
                    </span>
                    <span className={`grade-badge grade-badge-sm grade-${grades.quantRating.startsWith('Fuerte C') || grades.quantRating === 'Compra' ? 'A' : grades.quantRating === 'Mantener' ? 'C' : 'F'}`}>
                      {grades.quantScore}
                    </span>
                    <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                      {metricLabel}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                    {s.company}
                  </div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="font-mono" style={{ fontSize: '0.95rem', fontWeight: 800, color: '#fff' }}>
                    ${(s.price ?? 0).toFixed(2)}
                  </div>
                  <div className="font-mono" style={{ fontSize: '0.74rem', fontWeight: 700, color: (s.change_pct ?? 0) >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                    {(s.change_pct ?? 0) >= 0 ? '+' : ''}{(s.change_pct ?? 0).toFixed(2)}%
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Sectores Compactos en Móvil */}
        <h2 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#f8fafc', marginBottom: '10px' }}>
          Pulso por Sector
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          {sectors.slice(0, 6).map((sec) => (
            <div
              key={sec.name}
              className="glass-panel"
              style={{ padding: '10px 12px', borderRadius: '12px' }}
            >
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {sec.name}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{sec.count} acc.</span>
                <span className="font-mono" style={{ fontSize: '0.76rem', fontWeight: 800, color: sec.avgChange >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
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
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: 'var(--page-py, 24px) var(--page-px, 20px)' }} className="animate-fade-in">
      {/* Banner Principal de Bienvenida */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(18, 24, 38, 0.85), rgba(13, 18, 29, 0.95))',
        border: '1px solid var(--border-medium)',
        borderRadius: '16px',
        padding: 'clamp(16px, 3vw, 28px) clamp(16px, 3vw, 32px)',
        marginBottom: 'clamp(16px, 2.5vw, 28px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-lg)'
      }}>
        <div style={{
          position: 'absolute',
          top: '-50px',
          right: '-50px',
          width: '220px',
          height: '220px',
          background: 'radial-gradient(circle, rgba(16, 185, 129, 0.15) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--accent-green-bg)',
              color: 'var(--accent-green)',
              padding: '4px 10px',
              borderRadius: '20px',
              fontSize: '0.72rem',
              fontWeight: 700,
              border: '1px solid var(--accent-green-border)'
            }}>
              <Sparkles size={13} />
              UNIVERSO BURSÁTIL ACTIVO
            </span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
              Snapshot: <strong style={{ color: '#fff' }}>{snapshotDate || 'Hoy'}</strong>
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.28rem, 3vw, 1.85rem)', fontWeight: 800, color: '#fff', letterSpacing: '-0.02em', marginBottom: '8px', lineHeight: 1.2 }}>
            Monitor Cuantitativo & Factor Grades
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'clamp(0.8rem, 1.4vw, 0.92rem)', maxWidth: '680px' }}>
            Análisis algorítmico de <strong>{stocks.length} acciones seleccionadas</strong> en Wall Street con fundamentos sólidos, 
            calificaciones de valor y rentabilidad estilo Seeking Alpha y seguimiento continuo de 30 días.
          </p>
        </div>

        <button 
          id="btn-explore-screener"
          className="btn btn-primary"
          style={{ padding: '11px 20px', fontSize: '0.88rem', flex: '0 1 auto' }}
          onClick={onGoToScreener}
        >
          <Layers size={17} />
          Explorar Screener Completo
          <ChevronRight size={16} />
        </button>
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
                background: 'rgba(245, 158, 11, 0.15)',
                color: 'var(--accent-amber)',
                padding: '8px',
                borderRadius: '8px'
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
                background: 'rgba(99, 102, 241, 0.15)',
                color: 'var(--accent-indigo)',
                padding: '8px',
                borderRadius: '8px'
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
