import { useState } from 'react';
import { Stethoscope, UserRound, Loader2 } from 'lucide-react';
import PatientPortal from './components/PatientPortal';
import DoctorPortal from './components/DoctorPortal';
import { LGPDModal } from './components/LGPDModal';
import { useAuth } from './AuthContext';

export default function App() {
  const { user, role, loading, signIn, signOut } = useAuth();
  const [lgpdConsented, setLgpdConsented] = useState(
    localStorage.getItem('lgpd_consent') === 'true'
  );

  const [authLoading, setAuthLoading] = useState<string | null>(null);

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

  const handleSignIn = async (selectedRole: 'doctor' | 'patient') => {
    setAuthLoading(selectedRole);
    try {
      await signIn(selectedRole);
    } catch (e) {
      console.error(e);
      alert('Erro ao fazer login.');
    } finally {
      setAuthLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0e14] flex flex-col items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-[#151a23] p-8 rounded-2xl shadow-2xl border border-gray-800 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 to-red-500"></div>
        <div className="text-center mb-10 mt-2">
          <h1 className="text-3xl font-bold tracking-tight mb-2 flex justify-center gap-1">
            <span className="text-white relative z-10">PNEUMO</span>
            <span className="text-blue-400 relative z-10">SCAN</span>
          </h1>
          <p className="text-gray-400 text-xs font-semibold tracking-widest uppercase">Advanced Neural Diagnostics</p>
        </div>

        <div className="space-y-4">
          <button
            onClick={() => handleSignIn('patient')}
            disabled={!!authLoading}
            className="w-full group relative flex items-center justify-between p-4 rounded-xl bg-gray-800/50 hover:bg-blue-600/10 border border-gray-700 hover:border-blue-500/50 transition-all cursor-pointer disabled:opacity-50"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-[#0b0e14] border border-gray-800 rounded-lg group-hover:bg-blue-500/10 transition-colors">
                {authLoading === 'patient' ? <Loader2 className="w-6 h-6 text-blue-400 animate-spin" /> : <UserRound className="w-6 h-6 text-blue-400" />}
              </div>
              <div className="text-left">
                <h3 className="font-medium text-white mb-0.5">Portal do Paciente</h3>
                <p className="text-xs text-gray-400">Login social (Google)</p>
              </div>
            </div>
            <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)] opacity-50 group-hover:opacity-100 transition-opacity"></div>
          </button>

          <button
            onClick={() => handleSignIn('doctor')}
            disabled={!!authLoading}
            className="w-full group relative flex items-center justify-between p-4 rounded-xl bg-gray-800/50 hover:bg-red-500/10 border border-gray-700 hover:border-red-500/50 transition-all cursor-pointer disabled:opacity-50"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-[#0b0e14] border border-gray-800 rounded-lg group-hover:bg-red-500/10 transition-colors">
                {authLoading === 'doctor' ? <Loader2 className="w-6 h-6 text-red-500 animate-spin" /> : <Stethoscope className="w-6 h-6 text-red-500" />}
              </div>
              <div className="text-left">
                <h3 className="font-medium text-white mb-0.5">Painel Clínico Integrado</h3>
                <p className="text-xs text-gray-400">Acesso via conta médica</p>
              </div>
            </div>
            <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] opacity-50 group-hover:opacity-100 transition-opacity"></div>
          </button>
        </div>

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
