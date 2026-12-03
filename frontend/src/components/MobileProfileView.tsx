import React, { useMemo, useState } from 'react';
import {
  User,
  ShieldCheck,
  Layers,
  Bot,
  Grid,
  ArrowRightLeft,
  Sparkles,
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
 * Vista móvil "Perfil" inspirada en la pantalla Profile de Skyward:
 * - Cabecera de identidad del inversionista + botón de seguridad/contraseña
 * - Tira de 3 métricas clave (En Cartera · Alertas Activas · Universo Activo)
 * - Menú agrupado de Cuenta y Módulos Avanzados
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

  const initials = displayName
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
      color: '#34d399',
      onClick: () => onNavigateTab('screener'),
    },
    {
      id: 'ai-strategy',
      title: 'Estrategia IA & Simulador',
      subtitle: 'Top 3 diario y gestión de capital',
      icon: Bot,
      color: '#38bdf8',
      onClick: () => onNavigateTab('ai-strategy'),
    },
    {
      id: 'maps',
      title: 'Mapa Sectorial (Maps)',
      subtitle: 'Heatmap visual de Wall Street',
      icon: Grid,
      color: '#a78bfa',
      onClick: () => onNavigateTab('maps'),
    },
    {
      id: 'peers',
      title: 'Comparador de Pares',
      subtitle: 'Compara múltiplos frente a frente',
      icon: ArrowRightLeft,
      color: '#fbbf24',
      onClick: () => onNavigateTab('peers'),
    },
    {
      id: 'agent',
      title: 'Agente Inversor IA',
      subtitle: 'Asistente cuantitativo en vivo',
      icon: Sparkles,
      color: '#10b981',
      onClick: onOpenAgentDrawer,
    },
  ];

  return (
    <div
      className="animate-fade-in"
      style={{
        maxWidth: '720px',
        margin: '0 auto',
        padding: '14px 14px 28px 14px',
      }}
    >
      <PasswordResetModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        isRecoveryMode={false}
      />

      {/* Tarjeta de Identidad */}
      <div
        className="glass-panel"
        style={{
          padding: '20px 18px',
          borderRadius: '18px',
          marginBottom: '14px',
          background: 'linear-gradient(155deg, rgba(16, 28, 52, 0.94) 0%, rgba(10, 15, 28, 0.98) 100%)',
          border: '1px solid rgba(56, 189, 248, 0.22)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.15rem',
              fontWeight: 900,
              color: '#fff',
              flexShrink: 0,
              boxShadow: '0 8px 20px rgba(16, 185, 129, 0.3)',
            }}
          >
            {initials}
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontSize: '1.12rem',
                fontWeight: 800,
                color: '#fff',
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
                gap: '6px',
                flexWrap: 'wrap',
                marginTop: '4px',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  color: '#34d399',
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                <ShieldCheck size={11} />
                {isAdmin ? 'Admin Pro Quant' : 'Miembro Pro Quant'}
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  fontSize: '0.72rem',
                  color: 'var(--text-secondary)',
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
            borderRadius: '11px',
            fontSize: '0.8rem',
            fontWeight: 700,
          }}
        >
          <KeyRound size={14} color="#38bdf8" />
          Cambiar Contraseña y Seguridad
        </button>
      </div>

      {/* 3 Métricas Clave (Patrón Skyward: Flights · Miles · Countries) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '10px',
          marginBottom: '18px',
        }}
      >
        {[
          { label: 'En Cartera', value: String(watchlistCount), color: '#34d399' },
          { label: 'Alertas', value: String(activeAlertsCount), color: '#fbbf24' },
          { label: 'Acciones', value: stocksCount.toLocaleString('es-CO'), color: '#38bdf8' },
        ].map((metric) => (
          <div
            key={metric.label}
            className="glass-panel"
            style={{
              padding: '12px 10px',
              borderRadius: '14px',
              textAlign: 'center',
            }}
          >
            <div
              className="font-mono"
              style={{ fontSize: '1.15rem', fontWeight: 900, color: metric.color }}
            >
              {metric.value}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px', fontWeight: 600 }}>
              {metric.label}
            </div>
          </div>
        ))}
      </div>

      {/* Sección Cuenta */}
      <div
        style={{
          fontSize: '0.74rem',
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: 'var(--text-muted)',
          marginBottom: '8px',
          paddingLeft: '4px',
        }}
      >
        Cuenta
      </div>

      <div
        className="glass-panel"
        style={{
          borderRadius: '16px',
          overflow: 'hidden',
          marginBottom: '18px',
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
            color: '#fff',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'rgba(6, 182, 212, 0.14)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User size={17} color="#38bdf8" />
            </div>
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>Información Personal</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {profile?.email || user?.email || 'Cuenta verificada'}
              </div>
            </div>
          </div>
          {showPersonalInfo ? (
            <ChevronDown size={16} color="var(--text-muted)" />
          ) : (
            <ChevronRight size={16} color="var(--text-muted)" />
          )}
        </button>

        {showPersonalInfo && (
          <div
            style={{
              padding: '0 16px 14px 16px',
              borderTop: '1px solid rgba(255, 255, 255, 0.05)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)',
              paddingTop: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mail size={14} color="var(--text-muted)" />
              <span>{profile?.email || user?.email || '—'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={14} color="var(--text-muted)" />
              <span>
                {profile?.document_type || 'ID'}: {profile?.document_number || 'No registrado'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Phone size={14} color="var(--text-muted)" />
              <span>{profile?.phone || 'No registrado'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Sección Módulos y Herramientas */}
      <div
        style={{
          fontSize: '0.74rem',
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: 'var(--text-muted)',
          marginBottom: '8px',
          paddingLeft: '4px',
        }}
      >
        Módulos de Análisis
      </div>

      <div
        className="glass-panel"
        style={{
          borderRadius: '16px',
          overflow: 'hidden',
          marginBottom: '18px',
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
                borderTop: idx > 0 ? '1px solid rgba(255, 255, 255, 0.05)' : 'none',
                padding: '13px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                color: '#fff',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={17} color={item.color} />
                </div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>{item.title}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {item.subtitle}
                  </div>
                </div>
              </div>
              <ChevronRight size={16} color="var(--text-muted)" />
            </button>
          );
        })}

        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigateTab('user-admin')}
            style={{
              width: '100%',
              background: 'rgba(6, 182, 212, 0.06)',
              border: 'none',
              borderTop: '1px solid rgba(255, 255, 255, 0.06)',
              padding: '13px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              color: '#fff',
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'rgba(6, 182, 212, 0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Users size={17} color="#38bdf8" />
              </div>
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#38bdf8' }}>
                  Gestión de Usuarios (Admin)
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Control de accesos, roles y estados
                </div>
              </div>
            </div>
            <ChevronRight size={16} color="#38bdf8" />
          </button>
        )}
      </div>

      {/* Cerrar Sesión */}
      <button
        type="button"
        onClick={() => signOut()}
        style={{
          width: '100%',
          padding: '13px 16px',
          borderRadius: '14px',
          background: 'rgba(244, 63, 94, 0.10)',
          border: '1px solid rgba(244, 63, 94, 0.28)',
          color: '#fda4af',
          fontSize: '0.86rem',
          fontWeight: 800,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          cursor: 'pointer',
        }}
      >
        <LogOut size={16} />
        Cerrar Sesión
      </button>
    </div>
  );
};
