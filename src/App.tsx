import React, { useState } from 'react';
import { 
  Stethoscope, 
  UserRound, 
  Loader2, 
  ArrowLeft, 
  Mail, 
  Fingerprint, 
  ShieldCheck, 
  Smartphone, 
  KeyRound, 
  Lock, 
  Eye, 
  EyeOff, 
  QrCode,
  UserPlus,
  LogIn
} from 'lucide-react';
import PatientPortal from './components/PatientPortal';
import DoctorPortal from './components/DoctorPortal';
import { LGPDModal } from './components/LGPDModal';
import { DoctorQrLogin } from './components/DoctorQrLogin';
import { MobileQrAuth } from './components/MobileQrAuth';
import { ForgotPasswordModal } from './components/ForgotPasswordModal';
import { WebAuthnModal } from './components/WebAuthnModal';
import { SimulationBar } from './components/SimulationBar';
import { useAuth } from './AuthContext';

export default function App() {
  const { 
    user, 
    role, 
    loading, 
    signInPatientWithGoogle, 
    signInDoctorWithGoogle, 
    signInPatientWithID, 
    signInDoctorWithCPF, 
    signInDoctorWithCRM,
    signInWithEmail,
    signUpWithEmail,
    signInDoctorFromQr,
    signOut 
  } = useAuth();

  const [lgpdConsented, setLgpdConsented] = useState(
    localStorage.getItem('lgpd_consent') === 'true'
  );

  // Check if opened via QR code scan (?qr_auth=sessionId)
  const [qrAuthSessionId, setQrAuthSessionId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('qr_auth');
    }
    return null;
  });

  const [authLoading, setAuthLoading] = useState<string | null>(null);
  const [view, setView] = useState<'main' | 'patient_login' | 'doctor_login'>('main');
  
  const [patientIdType, setPatientIdType] = useState<'gov' | 'insurance' | 'email' | null>(null);
  const [patientIdInput, setPatientIdInput] = useState('');
  
  const [doctorIdType, setDoctorIdType] = useState<'crm' | 'cpf' | 'email' | 'qr' | null>(null);
  const [doctorCrmInput, setDoctorCrmInput] = useState('');
  const [doctorCpfInput, setDoctorCpfInput] = useState('');

  // Email login / signup states
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUpMode, setIsSignUpMode] = useState(false);

  // Password Recovery Modal state
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotPasswordRoleHint, setForgotPasswordRoleHint] = useState<'doctor' | 'patient'>('doctor');

  // WebAuthn Biometrics Modal state
  const [webAuthnModalOpen, setWebAuthnModalOpen] = useState(false);

  const [authError, setAuthError] = useState<string | null>(null);

  // If page was loaded by mobile device scanning the QR code:
  if (qrAuthSessionId) {
    return (
      <MobileQrAuth 
        sessionId={qrAuthSessionId} 
        onDone={() => {
          setQrAuthSessionId(null);
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', window.location.pathname);
          }
        }} 
      />
    );
  }

  if (!lgpdConsented) {
    return <LGPDModal onConsent={() => setLgpdConsented(true)} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  const handleSimulationSwitchRole = (newRole: 'doctor' | 'patient') => {
    if (newRole === 'doctor') {
      signInDoctorWithCRM('CRM 12345/SP');
    } else {
      signInPatientWithID('gov', '000.000.000-00');
    }
  };

  if (user && role === 'patient') {
    return (
      <div className="relative">
        <PatientPortal onLogout={signOut} />
        <SimulationBar 
          currentRole="patient" 
          onSwitchRole={handleSimulationSwitchRole} 
        />
      </div>
    );
  }

  if (user && role === 'doctor') {
    return (
      <div className="relative">
        <DoctorPortal onLogout={signOut} />
        <SimulationBar 
          currentRole="doctor" 
          onSwitchRole={handleSimulationSwitchRole} 
        />
      </div>
    );
  }

  const handlePatientGoogleSignIn = async () => {
    setAuthLoading('google');
    setAuthError(null);
    try {
      await signInPatientWithGoogle();
    } catch (e: any) {
      console.error(e);
      if (e.code === 'auth/unauthorized-domain') {
        setAuthError('Domínio não autorizado. Adicione este domínio no Firebase Console (Authentication > Settings > Authorized domains).');
      } else if (e.code === 'auth/popup-closed-by-user') {
        setAuthError('Login cancelado. O popup foi fechado antes de concluir.');
      } else {
        if (e.message?.includes('offline') || e.code?.includes('offline')) { 
          setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); 
        } else { 
          setAuthError('Erro no login do Google. Se estiver usando o preview, tente abrir em uma nova aba.'); 
        }
      }
    } finally {
      setAuthLoading(null);
    }
  };

  const handleDoctorGoogleSignIn = async () => {
    setAuthLoading('doctor_google');
    setAuthError(null);
    try {
      await signInDoctorWithGoogle();
    } catch (e: any) {
      console.error(e);
      if (e.code === 'auth/unauthorized-domain') {
        setAuthError('Domínio não autorizado. Adicione este domínio no Firebase Console (Authentication > Settings > Authorized domains).');
      } else if (e.code === 'auth/popup-closed-by-user') {
        setAuthError('Login cancelado. O popup foi fechado antes de concluir.');
      } else {
        if (e.message?.includes('offline') || e.code?.includes('offline')) { 
          setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); 
        } else { 
          setAuthError('Erro no login do Google. Se estiver usando o preview, tente abrir em uma nova aba.'); 
        }
      }
    } finally {
      setAuthLoading(null);
    }
  };

  const handlePatientIdSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientIdType || !patientIdInput) return;
    setAuthLoading('id');
    setAuthError(null);
    try {
      await signInPatientWithID(patientIdType as 'gov' | 'insurance', patientIdInput);
    } catch (e: any) {
      console.error(e);
      if (e.message === 'anonymous_disabled') {
        setAuthError('Configuração pendente: Habilite o provedor de login "Anônimo" (Anonymous) no Firebase Console em "Authentication > Sign-in method" para permitir acesso via identificação simples.');
      } else {
        if (e.message?.includes('offline') || e.code?.includes('offline')) { 
          setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); 
        } else { 
          setAuthError('Erro ao fazer login via identificação.'); 
        }
      }
    } finally {
       setAuthLoading(null);
    }
  };

  const handleDoctorCpfSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorCpfInput) return;
    setAuthLoading('doctor_cpf');
    setAuthError(null);
    try {
      await signInDoctorWithCPF(doctorCpfInput);
    } catch (e: any) {
      console.error(e);
      if (e.message === 'anonymous_disabled') {
        setAuthError('Configuração pendente: Habilite o provedor de login "Anônimo" (Anonymous) no Firebase Console em "Authentication > Sign-in method" para permitir acesso via CPF.');
      } else {
        if (e.message?.includes('offline') || e.code?.includes('offline')) { 
          setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); 
        } else { 
          setAuthError('Erro ao fazer login via CPF.'); 
        }
      }
    } finally {
      setAuthLoading(null);
    }
  };

  const handleDoctorCrmSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorCrmInput) return;
    setAuthLoading('crm');
    setAuthError(null);
    try {
      await signInDoctorWithCRM(doctorCrmInput);
    } catch (e: any) {
      console.error(e);
      if (e.message === 'anonymous_disabled') {
        setAuthError('Configuração pendente: Habilite o provedor de login "Anônimo" (Anonymous) no Firebase Console em "Authentication > Sign-in method" para permitir acesso médico via CRM.');
      } else {
        if (e.message?.includes('offline') || e.code?.includes('offline')) { 
          setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); 
        } else { 
          setAuthError('Erro ao fazer login via CRM.'); 
        }
      }
    } finally {
      setAuthLoading(null);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent, roleType: 'doctor' | 'patient') => {
    e.preventDefault();
    if (!emailInput || !passwordInput) return;
    setAuthLoading('email');
    setAuthError(null);
    try {
      if (isSignUpMode) {
        await signUpWithEmail(emailInput, passwordInput, roleType, {
          crm: roleType === 'doctor' ? doctorCrmInput : undefined,
          displayName: roleType === 'doctor' && doctorCrmInput ? `Dr(a). ${doctorCrmInput}` : undefined
        });
      } else {
        await signInWithEmail(emailInput, passwordInput, roleType);
      }
    } catch (e: any) {
      console.error(e);
      setAuthError(e.message || 'Erro ao autenticar com e-mail.');
    } finally {
      setAuthLoading(null);
    }
  };

  const handleDoctorQrSuccess = async (doctorData: any) => {
    setAuthLoading('qr');
    setAuthError(null);
    try {
      await signInDoctorFromQr(doctorData);
    } catch (e: any) {
      console.error(e);
      setAuthError('Erro ao registrar sessão médica via QR Code.');
    } finally {
      setAuthLoading(null);
    }
  };

  const openForgotPassword = (hint: 'doctor' | 'patient') => {
    setForgotPasswordRoleHint(hint);
    setForgotPasswordOpen(true);
  };

  const resetView = () => {
    setView('main'); 
    setPatientIdType(null);
    setDoctorIdType(null);
    setAuthError(null);
    setEmailInput('');
    setPasswordInput('');
    setIsSignUpMode(false);
  };

  return (
    <div className="min-h-screen bg-[#0b0e14] flex flex-col items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-[#151a23] p-8 rounded-2xl shadow-2xl border border-gray-800 relative overflow-hidden">
        {view !== 'main' && (
          <button 
            onClick={resetView} 
            className="absolute top-4 left-4 p-2 text-gray-500 hover:text-white transition-colors cursor-pointer z-20"
          >
            <ArrowLeft className="w-5 h-5"/>
          </button>
        )}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-red-500"></div>
        
        {authError && (
          <div className="mx-auto max-w-[90%] mt-6 p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-semibold text-orange-400">Aviso do Sistema</h4>
              <p className="text-xs text-orange-200/90 leading-relaxed">{authError}</p>
            </div>
          </div>
        )}

        <div className="text-center mt-4 mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600/10 border border-blue-500/20 text-blue-500 mb-4 shadow-lg shadow-blue-500/10">
            <Stethoscope className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">PneumoScan Connect</h1>
          <p className="text-sm text-gray-400 mt-1">Triagem radiológica e laudos com Inteligência Artificial</p>
        </div>

        {/* View: Main Roles Selection */}
        {view === 'main' && (
          <div className="space-y-4">
            <button
              onClick={() => setView('patient_login')}
              className="w-full group p-4 rounded-xl border border-gray-800 bg-[#0e121a] hover:bg-[#121722] hover:border-blue-500/50 transition-all flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <UserRound className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <h3 className="font-medium text-white mb-0.5">Portal do Paciente</h3>
                  <p className="text-xs text-gray-400">Acesso a exames, laudos e teleconsulta</p>
                </div>
              </div>
              <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)] opacity-50 group-hover:opacity-100 transition-opacity"></div>
            </button>

            <button
              onClick={() => setView('doctor_login')}
              className="w-full group p-4 rounded-xl border border-gray-800 bg-[#0e121a] hover:bg-[#121722] hover:border-red-500/50 transition-all flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <h3 className="font-medium text-white mb-0.5">Painel Clínico Integrado</h3>
                  <p className="text-xs text-gray-400">Acesso via QR Code, CRM ou E-mail</p>
                </div>
              </div>
              <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] opacity-50 group-hover:opacity-100 transition-opacity"></div>
            </button>
          </div>
        )}

        {/* View: Patient Login Options */}
        {view === 'patient_login' && !patientIdType && (
          <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
            <h2 className="text-lg font-semibold text-white text-center mb-4">Opções de Acesso do Paciente</h2>
            <button
              onClick={handlePatientGoogleSignIn}
              disabled={!!authLoading}
              className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-gray-900 font-medium py-3 rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              {authLoading === 'google' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mail className="w-5 h-5" />}
              Entrar com Google
            </button>
            <button
              onClick={() => setPatientIdType('gov')}
              className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-xl transition-all cursor-pointer"
            >
              <Fingerprint className="w-5 h-5" />
              Entrar com CPF (Gov.br)
            </button>
            <button
              onClick={() => setPatientIdType('insurance')}
              className="w-full flex items-center justify-center gap-3 bg-gray-800 hover:bg-gray-700 text-white border border-gray-700 font-medium py-3 rounded-xl transition-all cursor-pointer"
            >
              <ShieldCheck className="w-5 h-5" />
              Identificação do Plano
            </button>
            <button
              onClick={() => setPatientIdType('email')}
              className="w-full flex items-center justify-center gap-3 bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-800 font-medium py-3 rounded-xl transition-all cursor-pointer"
            >
              <Mail className="w-5 h-5 text-blue-400" />
              Entrar com E-mail e Senha
            </button>
          </div>
        )}

        {/* View: Patient Gov/Insurance Form */}
        {view === 'patient_login' && (patientIdType === 'gov' || patientIdType === 'insurance') && (
          <form onSubmit={handlePatientIdSignIn} className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center">
              <h2 className="text-lg font-semibold text-white">
                {patientIdType === 'gov' ? 'Acesso via CPF (Gov.br)' : 'Acesso pelo Plano'}
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                {patientIdType === 'gov' ? 'Insira seu CPF para continuar' : 'Insira o número da carteirinha'}
              </p>
            </div>
            <div>
              <input 
                type="text" 
                required 
                value={patientIdInput}
                onChange={(e) => setPatientIdInput(e.target.value)}
                className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium text-center tracking-widest" 
                placeholder={patientIdType === 'gov' ? "000.000.000-00" : "Ex: 123456789"}
              />
            </div>
            <button
              type="submit"
              disabled={!!authLoading || !patientIdInput}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-lg shadow-blue-900/30"
            >
              {authLoading === 'id' ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              Acessar Portal
            </button>
            <button 
              type="button" 
              onClick={() => setPatientIdType(null)} 
              className="w-full text-sm text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              Voltar às opções
            </button>
          </form>
        )}

        {/* View: Doctor Login Options */}
        {view === 'doctor_login' && !doctorIdType && (
          <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
            <h2 className="text-lg font-semibold text-white text-center mb-4">Opções de Acesso Médico</h2>
            
            {/* Highlighted Feature: QR Code Mobile Login */}
            <button
              onClick={() => setDoctorIdType('qr')}
              className="w-full flex items-center justify-between p-3.5 bg-gradient-to-r from-red-600/20 via-orange-600/15 to-red-600/20 hover:from-red-600/30 hover:to-orange-600/30 border border-red-500/40 text-white font-semibold rounded-xl transition-all cursor-pointer group shadow-lg shadow-red-950/30"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-600 text-white shadow-md">
                  <QrCode className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Escanear QR Code com Celular</span>
                    <span className="text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded font-mono font-normal">
                      Instantâneo
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 font-normal">
                    Aponte a câmera do seu smartphone para autorizar
                  </p>
                </div>
              </div>
              <Smartphone className="w-4 h-4 text-red-400 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Biometric WebAuthn Button */}
            <button
              onClick={() => setWebAuthnModalOpen(true)}
              className="w-full flex items-center justify-between p-3.5 bg-gradient-to-r from-emerald-600/20 via-teal-600/15 to-emerald-600/20 hover:from-emerald-600/30 hover:to-teal-600/30 border border-emerald-500/40 text-white font-semibold rounded-xl transition-all cursor-pointer group shadow-lg shadow-emerald-950/30"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-600 text-white shadow-md">
                  <Fingerprint className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Biometria Digital / Face ID</span>
                    <span className="text-[10px] bg-emerald-500 text-white px-1.5 py-0.5 rounded font-mono font-normal">
                      WebAuthn
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 font-normal">
                    Reconhecimento biométrico seguro via hardware FIDO2
                  </p>
                </div>
              </div>
              <ShieldCheck className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
            </button>

            <button
              onClick={() => setDoctorIdType('crm')}
              className="w-full flex items-center justify-center gap-3 bg-gray-800 hover:bg-gray-700 text-white border border-gray-700 font-medium py-3 rounded-xl transition-all cursor-pointer"
            >
              <Stethoscope className="w-5 h-5 text-red-400" />
              Acesso via CRM / UF
            </button>

            <button
              onClick={() => setDoctorIdType('email')}
              className="w-full flex items-center justify-center gap-3 bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-800 font-medium py-3 rounded-xl transition-all cursor-pointer"
            >
              <Mail className="w-5 h-5 text-blue-400" />
              Entrar com E-mail e Senha
            </button>

            <button
              onClick={() => setDoctorIdType('cpf')}
              className="w-full flex items-center justify-center gap-3 bg-blue-600/80 hover:bg-blue-600 text-white font-medium py-3 rounded-xl transition-all cursor-pointer"
            >
              <Fingerprint className="w-5 h-5" />
              Entrar com CPF
            </button>

            <button
              onClick={handleDoctorGoogleSignIn}
              disabled={!!authLoading}
              className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-gray-900 font-medium py-3 rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              {authLoading === 'doctor_google' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mail className="w-5 h-5" />}
              Entrar com Google
            </button>
          </div>
        )}

        {/* View: Doctor QR Code Login Screen */}
        {view === 'doctor_login' && doctorIdType === 'qr' && (
          <DoctorQrLogin 
            onSuccess={handleDoctorQrSuccess} 
            onCancel={() => setDoctorIdType(null)} 
          />
        )}

        {/* View: Doctor CPF Form */}
        {view === 'doctor_login' && doctorIdType === 'cpf' && (
          <form onSubmit={handleDoctorCpfSignIn} className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center">
              <h2 className="text-lg font-semibold text-white">Acesso via CPF</h2>
              <p className="text-xs text-gray-400 mt-1">Acesso exclusivo para profissionais de saúde</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-400 mb-1 block ml-1">Seu CPF</label>
              <input 
                type="text" 
                required 
                value={doctorCpfInput}
                onChange={(e) => setDoctorCpfInput(e.target.value)}
                className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500 transition-all font-medium text-center tracking-widest uppercase" 
                placeholder="000.000.000-00"
              />
            </div>
            <button
              type="submit"
              disabled={!!authLoading || !doctorCpfInput}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-lg hover:shadow-blue-500/25"
            >
              {authLoading === 'doctor_cpf' ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              Autenticar no Painel Clínico
            </button>
            <button 
              type="button" 
              onClick={() => setDoctorIdType(null)} 
              className="w-full text-sm text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              Voltar às opções
            </button>
          </form>
        )}

        {/* View: Doctor CRM Form */}
        {view === 'doctor_login' && doctorIdType === 'crm' && (
          <form onSubmit={handleDoctorCrmSignIn} className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center">
              <h2 className="text-lg font-semibold text-white">Identificação Médica</h2>
              <p className="text-xs text-gray-400 mt-1">Acesso exclusivo para profissionais de saúde</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-400 mb-1 block ml-1">Número do CRM / UF</label>
              <input 
                type="text" 
                required 
                value={doctorCrmInput}
                onChange={(e) => setDoctorCrmInput(e.target.value)}
                className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500 transition-all font-medium text-center tracking-widest uppercase" 
                placeholder="Ex: 12345/SP"
              />
            </div>
            <button
              type="submit"
              disabled={!!authLoading || !doctorCrmInput}
              className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 text-white font-medium py-3 rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-lg hover:shadow-red-500/25"
            >
              {authLoading === 'crm' ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              Autenticar no Painel Clínico
            </button>
            <button 
              type="button" 
              onClick={() => setDoctorIdType(null)} 
              className="w-full text-sm text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              Voltar às opções
            </button>
          </form>
        )}

        {/* View: Email & Password Form (for both Doctor and Patient) */}
        {((view === 'doctor_login' && doctorIdType === 'email') || (view === 'patient_login' && patientIdType === 'email')) && (
          <form 
            onSubmit={(e) => handleEmailSignIn(e, view === 'doctor_login' ? 'doctor' : 'patient')} 
            className="space-y-4 animate-in fade-in zoom-in-95 duration-200"
          >
            <div className="text-center">
              <h2 className="text-lg font-semibold text-white">
                {isSignUpMode ? 'Criar Conta' : 'Acesso com E-mail'}
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                {view === 'doctor_login' ? 'Painel Clínico de Pneumologia' : 'Portal do Paciente'}
              </p>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-300 mb-1 block">E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="seu.email@exemplo.com"
                  className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-gray-300">Senha</label>
                {!isSignUpMode && (
                  <button
                    type="button"
                    onClick={() => openForgotPassword(view === 'doctor_login' ? 'doctor' : 'patient')}
                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1 cursor-pointer font-medium"
                  >
                    <KeyRound className="w-3 h-3" />
                    Esqueceu a senha?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-500 hover:text-gray-300 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSignUpMode && view === 'doctor_login' && (
              <div>
                <label className="text-xs font-medium text-gray-300 mb-1 block">Número do CRM / UF (Opcional)</label>
                <input
                  type="text"
                  value={doctorCrmInput}
                  onChange={(e) => setDoctorCrmInput(e.target.value)}
                  placeholder="Ex: CRM 12345/SP"
                  className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-red-500 transition-all uppercase"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={!!authLoading || !emailInput || !passwordInput}
              className={`w-full py-3 text-white font-medium rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-lg flex items-center justify-center gap-2 ${
                view === 'doctor_login' 
                  ? 'bg-red-600 hover:bg-red-500 shadow-red-900/30' 
                  : 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/30'
              }`}
            >
              {authLoading === 'email' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isSignUpMode ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              {isSignUpMode ? 'Criar Conta e Acessar' : 'Entrar na Plataforma'}
            </button>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setIsSignUpMode(!isSignUpMode)}
                className="text-xs text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                {isSignUpMode ? 'Já possui conta? Fazer login' : 'Não tem conta? Cadastrar-se'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (view === 'doctor_login') setDoctorIdType(null);
                  else setPatientIdType(null);
                }}
                className="text-xs text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                Voltar às opções
              </button>
            </div>
          </form>
        )}

        {/* Footer info & Direct Recovery trigger */}
        <div className="mt-8 pt-5 border-t border-gray-800/50 text-center flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => openForgotPassword(view === 'doctor_login' ? 'doctor' : 'patient')}
            className="text-xs text-gray-400 hover:text-blue-400 transition-colors flex items-center gap-1.5 cursor-pointer py-0.5"
          >
            <KeyRound className="w-3.5 h-3.5 text-blue-400" />
            <span>Problemas com a senha? Recuperar acesso</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-emerald-400/80 bg-emerald-400/10 px-3 py-1.5 rounded-full mt-1">
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
            <span>Autenticação Segura Firebase</span>
          </div>
          <p className="text-[10px] text-gray-500 uppercase tracking-wider">Protegido por Criptografia LGPD E2E</p>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal 
        isOpen={forgotPasswordOpen}
        onClose={() => setForgotPasswordOpen(false)}
        defaultEmail={emailInput}
        roleHint={forgotPasswordRoleHint}
      />

      {/* WebAuthn Biometric Login Modal */}
      <WebAuthnModal
        isOpen={webAuthnModalOpen}
        onClose={() => setWebAuthnModalOpen(false)}
        onSuccess={async (cred) => {
          setWebAuthnModalOpen(false);
          await signInDoctorWithCRM(cred.crm || 'CRM 12345/SP');
        }}
      />

      {/* Global Simulation & Test Control Dock */}
      <SimulationBar
        currentRole={role}
        onSwitchRole={handleSimulationSwitchRole}
      />
    </div>
  );
}
