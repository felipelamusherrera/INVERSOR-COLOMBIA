import React, { useRef, useState } from 'react';
import {
  Lock,
  Mail,
  User,
  FileText,
  Phone,
  Globe,
  MapPin,
  ArrowRight,
  Loader2,
  CheckCircle2,
  MailCheck,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useViewport } from '../context/ViewportContext';
import { BrandLogo } from './BrandLogo';
import { PasswordResetModal } from './PasswordResetModal';
import type { RegisterFormData } from '../types/auth';

interface AuthViewProps {
  initialMode?: 'login' | 'register';
  emailUnconfirmed?: boolean;
}

const EDITORIAL_TICKERS = [
  'NVDA · SEMICONDUCTORS',
  'AAPL · CONSUMER TECH',
  'MSFT · CLOUD INFRA',
  'AMZN · COMMERCE',
  'GOOGL · DIGITAL MEDIA',
  'MU · MEMORY HBM',
  'SPY · S&P 500 INDEX',
  'QQQ · NASDAQ 100',
];

const noirInputStyle: React.CSSProperties = {
  width: '100%',
  padding: '12px 14px 12px 38px',
  borderRadius: '0px',
  background: '#0f1215',
  border: '1px solid rgba(255, 255, 255, 0.14)',
  color: '#ffffff',
  fontSize: '0.9rem',
  fontWeight: 400,
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
};

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode = 'login',
  emailUnconfirmed = false,
}) => {
  const { isMobile } = useViewport();
  const stageRef = useRef<HTMLDivElement | null>(null);

  const {
    signIn,
    signUp,
    signOut,
    user,
    resendConfirmationEmail,
    refreshProfile,
    isPasswordRecoveryMode,
    setIsPasswordRecoveryMode,
    cleanAuthUrl,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [justRegisteredEmail, setJustRegisteredEmail] = useState<string | null>(null);

  // Formulario Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Formulario Registro Autónomo
  const [regData, setRegData] = useState<RegisterFormData>({
    fullName: '',
    email: '',
    documentType: 'CC',
    documentNumber: '',
    phone: '',
    country: 'Colombia',
    city: '',
    password: '',
    confirmPassword: '',
  });

  // Spotlight reactivo al puntero sin re-renders (Modern Web INP)
  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty('--mx', `${x.toFixed(1)}%`);
    el.style.setProperty('--my', `${y.toFixed(1)}%`);
  };

  // 1. Manejar Inicio de Sesión
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      toast.error('Por favor completa todos los campos');
      return;
    }

    setLoading(true);
    const { error } = await signIn(loginEmail, loginPassword);
    setLoading(false);

    if (error) {
      if (error.message.includes('Email not confirmed')) {
        toast.error('Tu correo aún no ha sido confirmado. Por favor revisa tu bandeja de entrada.');
      } else if (error.message.includes('Invalid login credentials')) {
        toast.error('Credenciales incorrectas. Verifica tu correo y contraseña.');
      } else {
        toast.error(error.message || 'Error al iniciar sesión');
      }
    } else {
      toast.success('¡Bienvenido a Inversor Colombia!');
    }
  };

  // 2. Manejar Registro Autónomo
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!regData.fullName.trim()) {
      toast.error('Por favor ingresa tu nombre completo');
      return;
    }
    if (!regData.documentNumber.trim()) {
      toast.error('Por favor ingresa tu número de identificación');
      return;
    }
    if (!regData.city.trim()) {
      toast.error('Por favor ingresa tu ciudad de residencia');
      return;
    }
    if (regData.password.length < 6) {
      toast.error('La contraseña debe tener mínimo 6 caracteres');
      return;
    }
    if (regData.password !== regData.confirmPassword) {
      toast.error('Las contraseñas no coinciden');
      return;
    }

    setLoading(true);
    const { error, needsEmailConfirmation } = await signUp(regData);
    setLoading(false);

    if (error) {
      if (error.message.includes('User already registered')) {
        toast.error('Este correo ya se encuentra registrado. Intenta iniciar sesión.');
      } else {
        toast.error(error.message || 'Error al crear la cuenta');
      }
    } else {
      if (needsEmailConfirmation) {
        setJustRegisteredEmail(regData.email);
        toast.success('Cuenta creada exitosamente. Revisa tu correo para validarla.');
      } else {
        toast.success('¡Cuenta creada y validada exitosamente!');
      }
    }
  };

  // 3. Reenviar correo de confirmación
  const handleResendConfirmation = async (targetEmail: string) => {
    setResendingEmail(true);
    const { error } = await resendConfirmationEmail(targetEmail);
    setResendingEmail(false);

    if (error) {
      toast.error(error.message || 'Error al reenviar el correo. Intenta de nuevo en unos minutos.');
    } else {
      toast.success(`Enlace de confirmación reenviado a ${targetEmail}`);
    }
  };

  // VISTA ESPECIAL: Usuario registrado con correo pendiente de confirmación
  const isAwaitingVerification = emailUnconfirmed || Boolean(justRegisteredEmail);
  const targetEmail = user?.email || justRegisteredEmail || '';

  if (isAwaitingVerification) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          background:
            'radial-gradient(ellipse at center, rgba(52, 184, 137, 0.28) 0%, rgba(20, 20, 20, 0.9) 60%, #0f1215 100%)',
        }}
      >
        <div
          className="animate-fade-in"
          style={{
            maxWidth: '520px',
            width: '100%',
            padding: '40px 32px',
            borderRadius: '0px',
            background: '#15191d',
            border: '1px solid rgba(52, 184, 137, 0.45)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              background: 'rgba(52, 184, 137, 0.12)',
              border: '1px solid #34b889',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 22px',
              color: '#34b889',
            }}
          >
            <MailCheck size={28} />
          </div>

          <h2
            className="font-display"
            style={{
              fontSize: '1.55rem',
              fontWeight: 800,
              color: '#ffffff',
              marginBottom: '10px',
              textTransform: 'uppercase',
            }}
          >
            Verificación de Correo
          </h2>

          <p style={{ fontSize: '0.92rem', color: '#a1a1aa', lineHeight: 1.6, marginBottom: '24px' }}>
            Para proteger tu cuenta hemos enviado un enlace de confirmación a:
            <br />
            <strong className="font-mono" style={{ color: '#ffffff', fontSize: '0.96rem', display: 'inline-block', marginTop: '8px' }}>
              {targetEmail}
            </strong>
          </p>

          <div
            style={{
              background: '#0f1215',
              padding: '16px',
              textAlign: 'left',
              marginBottom: '26px',
              border: '1px solid rgba(255, 255, 255, 0.1)',
            }}
          >
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <CheckCircle2 size={18} color="#34b889" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.82rem', color: '#a1a1aa', lineHeight: 1.5 }}>
                1. Abre tu bandeja de entrada (o carpeta de spam).
                <br />
                2. Haz clic en <strong style={{ color: '#fff' }}>"Confirm your mail"</strong>.
                <br />
                3. Vuelve aquí y presiona <strong style={{ color: '#fff' }}>"Ya confirmé mi correo"</strong>.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              onClick={async () => {
                await refreshProfile();
                window.location.reload();
              }}
              className="btn btn-primary"
              style={{ width: '100%', padding: '13px', fontWeight: 800 }}
            >
              <RefreshCw size={15} /> Ya Confirmé Mi Correo (Actualizar)
            </button>

            <button
              onClick={() => handleResendConfirmation(targetEmail)}
              disabled={resendingEmail}
              className="btn btn-secondary"
              style={{ width: '100%', padding: '12px' }}
            >
              {resendingEmail ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />}
              Reenviar Correo de Confirmación
            </button>

            <button
              onClick={async () => {
                await signOut();
                setJustRegisteredEmail(null);
                setMode('login');
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#71717a',
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                marginTop: '10px',
              }}
            >
              <LogOut size={14} /> Volver al acceso
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={stageRef}
      onMouseMove={handleStageMouseMove}
      style={{
        minHeight: '100dvh',
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#0f1215',
        backgroundImage:
          'radial-gradient(640px circle at var(--mx, 30%) var(--my, 35%), rgba(52, 184, 137, 0.16), transparent 62%), radial-gradient(ellipse at center, rgba(52, 184, 137, 0.22) 0%, rgba(12, 12, 14, 0.92) 60%, #0f1215 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Línea arquitectónica animada de escaneo vertical */}
      <div
        aria-hidden="true"
        className="noir-scanline"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          height: '1px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(52, 184, 137, 0.55) 50%, transparent 100%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Barra Superior Editorial */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: '1440px',
          width: '100%',
          margin: '0 auto',
          padding: isMobile ? '18px 18px 8px 18px' : '26px 40px 12px 40px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <BrandLogo size={isMobile ? 'sm' : 'md'} showSubtitle={!isMobile} animated />
        <div
          className="font-mono"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.68rem',
            letterSpacing: '0.12em',
            color: '#a1a1aa',
            textTransform: 'uppercase',
          }}
        >
          <span style={{ width: '6px', height: '6px', background: '#34b889', display: 'inline-block' }} className="animate-pulse" />
          ACCESO PRIVADO · WALL STREET
        </div>
      </div>

      {/* Contenido Principal Split Editorial */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: '1440px',
          width: '100%',
          margin: '0 auto',
          padding: isMobile ? '22px 18px 28px 18px' : '40px 40px',
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 1.12fr) minmax(380px, 0.88fr)',
          gap: isMobile ? '24px' : '56px',
          alignItems: 'center',
          flex: 1,
        }}
      >
        {/* Columna Izquierda: Manifiesto Editorial + Métricas Noir */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '14px' : '26px' }}>
          <div
            className="noir-reveal-1 font-mono"
            style={{
              fontSize: '0.72rem',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: '#34b889',
              fontWeight: 700,
            }}
          >
            [ 01 / TERMINAL CUANTITATIVO · COLOMBIA ]
          </div>

          <h1
            className="noir-reveal-2 font-display"
            style={{
              fontSize: isMobile ? 'clamp(2.2rem, 11vw, 3.1rem)' : 'clamp(3.1rem, 5.4vw, 5.1rem)',
              fontWeight: 800,
              lineHeight: 0.94,
              letterSpacing: '-0.035em',
              color: '#ffffff',
              margin: 0,
            }}
          >
            PRECISIÓN{' '}
            <span
              className="font-editorial"
              style={{
                color: '#34b889',
                fontWeight: 300,
                fontSize: '1.08em',
              }}
            >
              bursátil
            </span>
            <br />
            SIN RUIDO.
          </h1>

          <p
            className="noir-reveal-3"
            style={{
              fontSize: isMobile ? '0.92rem' : '1.12rem',
              fontWeight: 300,
              color: '#a1a1aa',
              maxWidth: '540px',
              lineHeight: 1.55,
              margin: 0,
            }}
          >
            Lectura factorial de emisoras en NYSE y NASDAQ, flujo de caja auditado ante la SEC y control estructurado de riesgo para inversionistas exigentes.
          </p>

          {/* Noir Stats Grid (Spec #8: Heavy 700-900 + Red Labels + 0px) */}
          <div
            className="noir-reveal-4"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              borderTop: '1px solid rgba(255, 255, 255, 0.14)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.14)',
              marginTop: isMobile ? '4px' : '8px',
            }}
          >
            {[
              { value: '2,500+', label: 'Emisoras USA' },
              { value: '103', label: 'Métricas Quant' },
              { value: '5×', label: 'Sync Diario' },
            ].map((stat, idx) => (
              <div
                key={stat.label}
                style={{
                  padding: isMobile ? '12px 8px' : '18px 14px',
                  borderLeft: idx > 0 ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
                }}
              >
                <div
                  className="font-mono"
                  style={{
                    fontSize: isMobile ? '1.2rem' : '1.65rem',
                    fontWeight: 800,
                    color: '#ffffff',
                    letterSpacing: '-0.03em',
                  }}
                >
                  {stat.value}
                </div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: '0.64rem',
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: '#34b889',
                    fontWeight: 700,
                    marginTop: '4px',
                  }}
                >
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Columna Derecha: Hub de Acceso 0px */}
        <div
          className="noir-reveal-3"
          style={{
            width: '100%',
            maxWidth: mode === 'register' ? '600px' : '460px',
            justifySelf: isMobile ? 'stretch' : 'end',
            background: '#15191d',
            border: '1px solid rgba(255, 255, 255, 0.18)',
            borderTop: '2px solid #34b889',
            padding: isMobile ? '22px 18px' : '34px 32px',
            boxShadow: '0 28px 70px rgba(0, 0, 0, 0.85)',
            transition: 'max-width 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Selector de Pestañas Arquitectónico */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
              marginBottom: '24px',
            }}
          >
            {[
              { id: 'login' as const, label: 'Iniciar Sesión' },
              { id: 'register' as const, label: 'Crear Cuenta' },
            ].map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className="font-mono"
                  style={{
                    padding: '12px 8px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: active ? '2px solid #34b889' : '2px solid transparent',
                    marginBottom: '-1px',
                    color: active ? '#ffffff' : '#71717a',
                    fontWeight: active ? 700 : 500,
                    fontSize: '0.78rem',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    transition: 'color 0.2s ease, border-color 0.2s ease',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* FORMULARIO LOGIN */}
          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label
                  className="font-mono"
                  style={{
                    display: 'block',
                    fontSize: '0.7rem',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: '#a1a1aa',
                    marginBottom: '7px',
                    fontWeight: 600,
                  }}
                >
                  Correo Electrónico
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={15} color="#71717a" style={{ position: 'absolute', left: '13px', top: '15px' }} />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="usuario@correo.com"
                    className="input-control"
                    style={noirInputStyle}
                  />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '7px' }}>
                  <label
                    className="font-mono"
                    style={{
                      fontSize: '0.7rem',
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      color: '#a1a1aa',
                      fontWeight: 600,
                    }}
                  >
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(true)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#34b889',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} color="#71717a" style={{ position: 'absolute', left: '13px', top: '15px' }} />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-control"
                    style={noirInputStyle}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{
                  width: '100%',
                  padding: '14px',
                  marginTop: '6px',
                  fontSize: '0.86rem',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                {loading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <>
                    Ingresar al Terminal <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          ) : (
            /* FORMULARIO REGISTRO AUTÓNOMO */
            <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
              <div>
                <label className="font-mono" style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a1a1aa', marginBottom: '5px' }}>
                  Nombre Completo
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={15} color="#71717a" style={{ position: 'absolute', left: '13px', top: '14px' }} />
                  <input
                    type="text"
                    required
                    value={regData.fullName}
                    onChange={(e) => setRegData((prev) => ({ ...prev, fullName: e.target.value }))}
                    placeholder="Ej: Andrés Felipe Pérez"
                    className="input-control"
                    style={noirInputStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '10px' }}>
                <div>
                  <label className="font-mono" style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a1a1aa', marginBottom: '5px' }}>
                    Tipo Doc.
                  </label>
                  <select
                    value={regData.documentType}
                    onChange={(e) => setRegData((prev) => ({ ...prev, documentType: e.target.value }))}
                    className="input-control"
                    style={{ ...noirInputStyle, paddingLeft: '12px' }}
                  >
                    <option value="CC">C.C. (Cédula)</option>
                    <option value="CE">C.E. (Extranjería)</option>
                    <option value="PASAPORTE">Pasaporte</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </div>

                <div>
                  <label className="font-mono" style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a1a1aa', marginBottom: '5px' }}>
                    Número Documento
                  </label>
                  <div style={{ position: 'relative' }}>
                    <FileText size={15} color="#71717a" style={{ position: 'absolute', left: '13px', top: '14px' }} />
                    <input
                      type="text"
                      required
                      value={regData.documentNumber}
                      onChange={(e) => setRegData((prev) => ({ ...prev, documentNumber: e.target.value }))}
                      placeholder="1020304050"
                      className="input-control"
                      style={noirInputStyle}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '10px' }}>
                <div>
                  <label className="font-mono" style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a1a1aa', marginBottom: '5px' }}>
                    Correo Electrónico
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={15} color="#71717a" style={{ position: 'absolute', left: '13px', top: '14px' }} />
                    <input
                      type="email"
                      required
                      value={regData.email}
                      onChange={(e) => setRegData((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="usuario@correo.com"
                      className="input-control"
                      style={noirInputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label className="font-mono" style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a1a1aa', marginBottom: '5px' }}>
                    Teléfono
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={15} color="#71717a" style={{ position: 'absolute', left: '13px', top: '14px' }} />
                    <input
                      type="tel"
                      value={regData.phone}
                      onChange={(e) => setRegData((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="+57 300 123 4567"
                      className="input-control"
                      style={noirInputStyle}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '10px' }}>
                <div>
                  <label className="font-mono" style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a1a1aa', marginBottom: '5px' }}>
                    País
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Globe size={15} color="#71717a" style={{ position: 'absolute', left: '13px', top: '14px' }} />
                    <input
                      type="text"
                      required
                      value={regData.country}
                      onChange={(e) => setRegData((prev) => ({ ...prev, country: e.target.value }))}
                      placeholder="Colombia"
                      className="input-control"
                      style={noirInputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label className="font-mono" style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a1a1aa', marginBottom: '5px' }}>
                    Ciudad
                  </label>
                  <div style={{ position: 'relative' }}>
                    <MapPin size={15} color="#71717a" style={{ position: 'absolute', left: '13px', top: '14px' }} />
                    <input
                      type="text"
                      required
                      value={regData.city}
                      onChange={(e) => setRegData((prev) => ({ ...prev, city: e.target.value }))}
                      placeholder="Bogotá, Medellín..."
                      className="input-control"
                      style={noirInputStyle}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '10px' }}>
                <div>
                  <label className="font-mono" style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a1a1aa', marginBottom: '5px' }}>
                    Contraseña (mín. 6)
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={15} color="#71717a" style={{ position: 'absolute', left: '13px', top: '14px' }} />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regData.password}
                      onChange={(e) => setRegData((prev) => ({ ...prev, password: e.target.value }))}
                      placeholder="••••••••"
                      className="input-control"
                      style={noirInputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label className="font-mono" style={{ display: 'block', fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a1a1aa', marginBottom: '5px' }}>
                    Confirmar
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={15} color="#71717a" style={{ position: 'absolute', left: '13px', top: '14px' }} />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regData.confirmPassword}
                      onChange={(e) => setRegData((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                      placeholder="••••••••"
                      className="input-control"
                      style={noirInputStyle}
                    />
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: '#0f1215',
                  borderLeft: '2px solid #34b889',
                  padding: '10px 12px',
                  fontSize: '0.76rem',
                  color: '#a1a1aa',
                  lineHeight: 1.45,
                }}
              >
                Recibirás un enlace de verificación en tu correo para activar tu acceso.
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{
                  width: '100%',
                  padding: '13px',
                  marginTop: '4px',
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                {loading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <>
                    Solicitar Acceso <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Cinta Cinética Inferior de Emisoras */}
      <div
        aria-hidden="true"
        style={{
          position: 'relative',
          zIndex: 2,
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: '#050507',
          padding: '10px 0',
          overflow: 'hidden',
        }}
      >
        <div className="noir-ticker-track font-mono" style={{ fontSize: '0.7rem', letterSpacing: '0.14em', color: '#71717a' }}>
          {[...EDITORIAL_TICKERS, ...EDITORIAL_TICKERS].map((item, idx) => (
            <span key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: '16px', paddingRight: '32px' }}>
              <span style={{ width: '4px', height: '4px', background: '#34b889', display: 'inline-block' }} />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Modal de Restablecimiento de Contraseña */}
      <PasswordResetModal
        isOpen={showResetModal || isPasswordRecoveryMode}
        onClose={() => {
          setShowResetModal(false);
          setIsPasswordRecoveryMode(false);
          cleanAuthUrl();
        }}
        isRecoveryMode={isPasswordRecoveryMode}
      />
    </div>
  );
};
