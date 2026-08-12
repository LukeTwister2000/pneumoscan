import React, { useState } from 'react';
import { Stethoscope, UserRound, Loader2, ArrowLeft, Mail, Fingerprint, ShieldCheck } from 'lucide-react';
import PatientPortal from './components/PatientPortal';
import DoctorPortal from './components/DoctorPortal';
import { LGPDModal } from './components/LGPDModal';
import { useAuth } from './AuthContext';

export default function App() {
  const { user, role, loading, signInPatientWithGoogle, signInDoctorWithGoogle, signInPatientWithID, signInDoctorWithCPF, signInDoctorWithCRM, signOut } = useAuth();
  const [lgpdConsented, setLgpdConsented] = useState(
    localStorage.getItem('lgpd_consent') === 'true'
  );

  const [authLoading, setAuthLoading] = useState<string | null>(null);
  const [view, setView] = useState<'main' | 'patient_login' | 'doctor_login'>('main');
  
  const [patientIdType, setPatientIdType] = useState<'gov' | 'insurance' | null>(null);
  const [patientIdInput, setPatientIdInput] = useState('');
  
  const [doctorIdType, setDoctorIdType] = useState<'crm' | 'cpf' | null>(null);
  const [doctorCrmInput, setDoctorCrmInput] = useState('');
  const [doctorCpfInput, setDoctorCpfInput] = useState('');

  const [authError, setAuthError] = useState<string | null>(null);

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

  if (user && role === 'patient') {
    return <PatientPortal onLogout={signOut} />;
  }

  if (user && role === 'doctor') {
    return <DoctorPortal onLogout={signOut} />;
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
        if (e.message?.includes('offline') || e.code?.includes('offline')) { setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); } else { setAuthError('Erro no login do Google. Se estiver usando o preview, tente abrir em uma nova aba.'); }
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
        if (e.message?.includes('offline') || e.code?.includes('offline')) { setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); } else { setAuthError('Erro no login do Google. Se estiver usando o preview, tente abrir em uma nova aba.'); }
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
      await signInPatientWithID(patientIdType, patientIdInput);
    } catch (e: any) {
      console.error(e);
      if (e.message === 'anonymous_disabled') {
        setAuthError('Configuração pendente: Habilite o provedor de login "Anônimo" (Anonymous) no Firebase Console em "Authentication > Sign-in method" para permitir acesso via identificação simples.');
      } else {
        if (e.message?.includes('offline') || e.code?.includes('offline')) { setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); } else { setAuthError('Erro ao fazer login via identificação.'); }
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
        if (e.message?.includes('offline') || e.code?.includes('offline')) { setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); } else { setAuthError('Erro ao fazer login via CPF.'); }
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
        if (e.message?.includes('offline') || e.code?.includes('offline')) { setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); } else { setAuthError('Erro ao fazer login via CRM.'); }
      }
    } finally {
      setAuthLoading(null);
    }
  };

  const resetView = () => {
    setView('main'); 
    setPatientIdType(null);
    setDoctorIdType(null);
    setAuthError(null);
  };

  return (
    <div className="min-h-screen bg-[#0b0e14] flex flex-col items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-[#151a23] p-8 rounded-2xl shadow-2xl border border-gray-800 relative overflow-hidden">
        {view !== 'main' && (
           <button onClick={resetView} className="absolute top-4 left-4 p-2 text-gray-500 hover:text-white transition-colors cursor-pointer z-20">
             <ArrowLeft className="w-5 h-5"/>
           </button>
        )}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 to-red-500"></div>
        
        {authError && (
          <div className="mx-auto max-w-[90%] mt-6 p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl flex items-start gap-3">
             <ShieldCheck className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
             <p className="text-sm text-orange-200">{authError}</p>
          </div>
        )}

        <div className="text-center mb-10 mt-2">
          <h1 className="text-3xl font-bold tracking-tight mb-2 flex justify-center gap-1">
            <span className="text-white relative z-10">PNEUMO</span>
            <span className="text-blue-400 relative z-10">SCAN</span>
          </h1>
          <p className="text-gray-400 text-xs font-semibold tracking-widest uppercase">Advanced Neural Diagnostics</p>
        </div>

        {view === 'main' && (
          <div className="space-y-4">
            <button
              onClick={() => setView('patient_login')}
              className="w-full group relative flex items-center justify-between p-4 rounded-xl bg-gray-800/50 hover:bg-blue-600/10 border border-gray-700 hover:border-blue-500/50 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#0b0e14] border border-gray-800 rounded-lg group-hover:bg-blue-500/10 transition-colors">
                  <UserRound className="w-6 h-6 text-blue-400" />
                </div>
                <div className="text-left">
                  <h3 className="font-medium text-white mb-0.5">Portal do Paciente</h3>
                  <p className="text-xs text-gray-400">Google, Gov.br ou Plano</p>
                </div>
              </div>
              <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)] opacity-50 group-hover:opacity-100 transition-opacity"></div>
            </button>

            <button
              onClick={() => setView('doctor_login')}
              className="w-full group relative flex items-center justify-between p-4 rounded-xl bg-gray-800/50 hover:bg-red-500/10 border border-gray-700 hover:border-red-500/50 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#0b0e14] border border-gray-800 rounded-lg group-hover:bg-red-500/10 transition-colors">
                  <Stethoscope className="w-6 h-6 text-red-500" />
                </div>
                <div className="text-left">
                  <h3 className="font-medium text-white mb-0.5">Painel Clínico Integrado</h3>
                  <p className="text-xs text-gray-400">Acesso via CRM, CPF ou Google</p>
                </div>
              </div>
              <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] opacity-50 group-hover:opacity-100 transition-opacity"></div>
            </button>
          </div>
        )}

        {view === 'patient_login' && !patientIdType && (
           <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
             <h2 className="text-lg font-semibold text-white text-center mb-6">Opções de Acesso</h2>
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
           </div>
        )}

        {view === 'patient_login' && patientIdType && (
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
               className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-xl transition-all disabled:opacity-50 cursor-pointer"
             >
               {authLoading === 'id' ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
               Acessar Portal
             </button>
             <button type="button" onClick={() => setPatientIdType(null)} className="w-full text-sm text-gray-400 hover:text-white transition-colors cursor-pointer">
               Voltar às opções
             </button>
           </form>
        )}

        {view === 'doctor_login' && !doctorIdType && (
           <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
             <h2 className="text-lg font-semibold text-white text-center mb-6">Opções de Acesso Médico</h2>
             <button
               onClick={handleDoctorGoogleSignIn}
               disabled={!!authLoading}
               className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-gray-900 font-medium py-3 rounded-xl transition-all cursor-pointer disabled:opacity-50"
             >
               {authLoading === 'doctor_google' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mail className="w-5 h-5" />}
               Entrar com Google
             </button>
             <button
               onClick={() => setDoctorIdType('cpf')}
               className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-xl transition-all cursor-pointer"
             >
               <Fingerprint className="w-5 h-5" />
               Entrar com CPF
             </button>
             <button
               onClick={() => setDoctorIdType('crm')}
               className="w-full flex items-center justify-center gap-3 bg-gray-800 hover:bg-gray-700 text-white border border-gray-700 font-medium py-3 rounded-xl transition-all cursor-pointer"
             >
               <Stethoscope className="w-5 h-5" />
               Acesso via CRM
             </button>
           </div>
        )}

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
             <button type="button" onClick={() => setDoctorIdType(null)} className="w-full text-sm text-gray-400 hover:text-white transition-colors cursor-pointer">
               Voltar às opções
             </button>
           </form>
        )}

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
             <button type="button" onClick={() => setDoctorIdType(null)} className="w-full text-sm text-gray-400 hover:text-white transition-colors cursor-pointer">
               Voltar às opções
             </button>
           </form>
        )}

        <div className="mt-10 pt-6 border-t border-gray-800/50 text-center flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 text-xs text-emerald-400/80 bg-emerald-400/10 px-3 py-1.5 rounded-full">
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
            <span>Autenticação Segura Firebase</span>
          </div>
          <p className="text-[10px] text-gray-500 uppercase tracking-wider">Protegido por Criptografia LGPD E2E</p>
        </div>
      </div>
    </div>
  );
}
