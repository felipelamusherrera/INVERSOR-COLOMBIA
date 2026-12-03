import React, { useMemo, useState } from 'react';
import {
  User,
  ShieldCheck,
  Layers,
  Bot,
  Grid,
  ArrowRightLeft,
  Terminal,
  Users,
  LogOut,
  ChevronRight,
  ChevronDown,
  KeyRound,
  MapPin,
  Mail,
  Phone,
  FileText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PasswordResetModal } from './PasswordResetModal';

interface MobileProfileViewProps {
  stocksCount: number;
  watchlistCount: number;
  onNavigateTab: (tab: string) => void;
  onOpenAgentDrawer: () => void;
}

function getActiveAlertsCount(): number {
  try {
    const raw = localStorage.getItem('inversor_colombia_alerts');
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((a: any) => !a.triggered).length : 0;
  } catch {
    return 0;
  }
}

/**
 * Vista móvil "Perfil" (Cinematic Noir 0px + Carmesí #34b889).
 */
export const MobileProfileView: React.FC<MobileProfileViewProps> = ({
  stocksCount,
  watchlistCount,
  onNavigateTab,
  onOpenAgentDrawer,
}) => {
  const { user, profile, isAdmin, signOut } = useAuth();
  const [showPersonalInfo, setShowPersonalInfo] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const activeAlertsCount = useMemo(() => getActiveAlertsCount(), []);

  const displayName =
    profile?.full_name?.trim() ||
    user?.email?.split('@')[0] ||
    'Inversionista';

  const initials =
    displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'IC';

  const locationLabel = [profile?.city, profile?.country].filter(Boolean).join(', ') || 'Colombia';

  const toolItems = [
    {
      id: 'screener',
      title: 'Screener Acciones',
      subtitle: 'Filtros cuantitativos y vistas favoritas',
      icon: Layers,
      onClick: () => onNavigateTab('screener'),
    },
    {
      id: 'ai-strategy',
      title: 'Estrategia IA & Simulador',
      subtitle: 'Top 3 diario y gestión de capital',
      icon: Bot,
      onClick: () => onNavigateTab('ai-strategy'),
    },
    {
      id: 'maps',
      title: 'Mapa Sectorial (Maps)',
      subtitle: 'Heatmap visual de Wall Street',
      icon: Grid,
      onClick: () => onNavigateTab('maps'),
    },
    {
      id: 'peers',
      title: 'Comparador de Pares',
      subtitle: 'Compara múltiplos frente a frente',
      icon: ArrowRightLeft,
      onClick: () => onNavigateTab('peers'),
    },
    {
      id: 'agent',
      title: 'Agente Inversor IA',
      subtitle: 'Terminal conversacional en vivo',
      icon: Terminal,
      onClick: onOpenAgentDrawer,
    },
  ];

  return (
    <div
      className="animate-fade-in"
      style={{
        maxWidth: '720px',
        margin: '0 auto',
        padding: '16px 14px 30px 14px',
      }}
    >
      <PasswordResetModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        isRecoveryMode={false}
      />

      {/* Identidad Editorial Noir */}
      <div
        style={{
          padding: '20px 18px',
          marginBottom: '16px',
          background: '#15191d',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          borderTop: '2px solid #34b889',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
          <div
            className="font-mono"
            style={{
              width: '54px',
              height: '54px',
              background: '#34b889',
              color: '#0f1215',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.15rem',
              fontWeight: 900,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              className="font-display"
              style={{
                fontSize: '1.14rem',
                fontWeight: 800,
                color: '#ffffff',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {displayName}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
                marginTop: '5px',
              }}
            >
              <span
                className="font-mono"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.64rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  fontWeight: 800,
                  color: '#34b889',
                  border: '1px solid rgba(52, 184, 137, 0.45)',
                  padding: '2px 7px',
                }}
              >
                <ShieldCheck size={11} />
                {isAdmin ? 'Admin Quant' : 'Miembro Quant'}
              </span>
              <span
                className="font-mono"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  fontSize: '0.7rem',
                  color: '#a1a1aa',
                }}
              >
                <MapPin size={11} /> {locationLabel}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowPasswordModal(true)}
          className="btn btn-secondary"
          style={{
            width: '100%',
            justifyContent: 'center',
            padding: '10px 14px',
            fontSize: '0.76rem',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            fontWeight: 700,
          }}
        >
          <KeyRound size={14} color="#34b889" />
          Seguridad y Contraseña
        </button>
      </div>

      {/* Stats Grid Noir (Heavy 800 + Red Labels + 0px) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          background: '#15191d',
          marginBottom: '20px',
        }}
      >
        {[
          { label: 'CARTERA', value: String(watchlistCount) },
          { label: 'ALERTAS', value: String(activeAlertsCount) },
          { label: 'ACCIONES', value: stocksCount.toLocaleString('es-CO') },
        ].map((metric, idx) => (
          <div
            key={metric.label}
            style={{
              padding: '14px 8px',
              textAlign: 'center',
              borderLeft: idx > 0 ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
            }}
          >
            <div className="font-mono" style={{ fontSize: '1.22rem', fontWeight: 900, color: '#ffffff' }}>
              {metric.value}
            </div>
            <div className="font-mono" style={{ fontSize: '0.62rem', color: '#34b889', marginTop: '3px', fontWeight: 700, letterSpacing: '0.12em' }}>
              {metric.label}
            </div>
          </div>
        ))}
      </div>

      {/* Cuenta */}
      <div
        className="font-mono"
        style={{
          fontSize: '0.68rem',
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.14em',
          color: '#34b889',
          marginBottom: '8px',
        }}
      >
        01 / Cuenta
      </div>

      <div
        style={{
          background: '#15191d',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          marginBottom: '20px',
        }}
      >
        <button
          type="button"
          onClick={() => setShowPersonalInfo((prev) => !prev)}
          style={{
            width: '100%',
            background: 'transparent',
            border: 'none',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            color: '#ffffff',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <User size={17} color="#34b889" />
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>Información Personal</div>
              <div style={{ fontSize: '0.72rem', color: '#71717a' }}>
                {profile?.email || user?.email || 'Cuenta verificada'}
              </div>
            </div>
          </div>
          {showPersonalInfo ? <ChevronDown size={16} color="#71717a" /> : <ChevronRight size={16} color="#71717a" />}
        </button>

        {showPersonalInfo && (
          <div
            className="font-mono"
            style={{
              padding: '12px 16px 14px 16px',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              fontSize: '0.74rem',
              color: '#a1a1aa',
              background: '#0f1215',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mail size={13} color="#34b889" />
              <span>{profile?.email || user?.email || '—'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={13} color="#34b889" />
              <span>
                {profile?.document_type || 'ID'}: {profile?.document_number || 'No registrado'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Phone size={13} color="#34b889" />
              <span>{profile?.phone || 'No registrado'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Módulos */}
      <div
        className="font-mono"
        style={{
          fontSize: '0.68rem',
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.14em',
          color: '#34b889',
          marginBottom: '8px',
        }}
      >
        02 / Módulos de Análisis
      </div>

      <div
        style={{
          background: '#15191d',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          marginBottom: '20px',
        }}
      >
        {toolItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                borderTop: idx > 0 ? '1px solid rgba(255, 255, 255, 0.08)' : 'none',
                padding: '13px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                color: '#ffffff',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Icon size={17} color="#34b889" />
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>{item.title}</div>
                  <div style={{ fontSize: '0.72rem', color: '#71717a' }}>{item.subtitle}</div>
                </div>
              </div>
              <ChevronRight size={16} color="#71717a" />
            </button>
          );
        })}

        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigateTab('user-admin')}
            style={{
              width: '100%',
              background: 'rgba(52, 184, 137, 0.08)',
              border: 'none',
              borderTop: '1px solid rgba(52, 184, 137, 0.35)',
              padding: '13px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              color: '#ffffff',
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Users size={17} color="#34b889" />
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#34b889' }}>
                  Gestión de Usuarios (Admin)
                </div>
                <div style={{ fontSize: '0.72rem', color: '#a1a1aa' }}>
                  Control de accesos, roles y estados
                </div>
              </div>
            </div>
            <ChevronRight size={16} color="#34b889" />
          </button>
        )}
      </div>

      {/* Cerrar Sesión */}
      <button
        type="button"
        onClick={() => signOut()}
        className="font-mono"
        style={{
          width: '100%',
          padding: '13px 16px',
          background: '#0f1215',
          border: '1px solid #34b889',
          color: '#34b889',
          fontSize: '0.78rem',
          fontWeight: 800,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          cursor: 'pointer',
        }}
      >
        <LogOut size={15} />
        Cerrar Sesión
      </button>
    </div>
  );
};
