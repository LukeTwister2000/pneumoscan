import React, { useState, useEffect } from 'react';
import { KeyRound, Mail, ArrowLeft, CheckCircle2, ShieldCheck, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../AuthContext';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultEmail?: string;
  roleHint?: 'doctor' | 'patient';
}

export function ForgotPasswordModal({ isOpen, onClose, defaultEmail = '', roleHint }: ForgotPasswordModalProps) {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState(defaultEmail);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (defaultEmail) {
      setEmail(defaultEmail);
    }
  }, [defaultEmail]);

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || resendCooldown > 0) return;

    setLoading(true);
    setStatus('idle');
    setFeedbackMessage('');

    try {
      const res = await sendPasswordReset(email.trim());
      setStatus('success');
      setFeedbackMessage(res.message);
      setResendCooldown(60); // 60s cooldown
    } catch (err: any) {
      setStatus('error');
      setFeedbackMessage(err.message || 'Falha ao processar solicitação de recuperação.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetForm = () => {
    setStatus('idle');
    setFeedbackMessage('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="w-full max-w-md bg-[#151a23] border border-gray-800 rounded-2xl shadow-2xl p-6 sm:p-8 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500"></div>

        {status === 'success' ? (
          <div className="text-center py-4 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-white tracking-tight">Instruções Enviadas</h3>
              <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
                Se a conta estiver cadastrada, enviamos um link criptografado para o endereço:
              </p>
              <div className="mt-2.5 inline-block px-3 py-1 bg-gray-800/80 border border-gray-700 rounded-lg text-sm text-blue-400 font-mono font-medium">
                {email}
              </div>
            </div>

            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3.5 text-left text-xs text-blue-300 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-blue-200">
                <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Protocolo de Segurança LGPD / CFM</span>
              </div>
              <p className="text-[11px] text-gray-300 leading-relaxed">
                • O link expira em 60 minutos e pode ser usado apenas uma vez.<br />
                • Caso não localize o e-mail na caixa de entrada, verifique a pasta de <strong>Spam</strong> ou <strong>Lixo Eletrônico</strong>.
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl transition-all cursor-pointer shadow-lg shadow-blue-900/30"
              >
                Voltar para o Login
              </button>

              <button
                type="button"
                disabled={resendCooldown > 0 || loading}
                onClick={handleSubmit}
                className="w-full py-2.5 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                {resendCooldown > 0 ? `Reenviar e-mail em (${resendCooldown}s)` : 'Não recebeu? Reenviar link'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-gray-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white leading-tight">Recuperar Senha</h3>
                  <p className="text-[11px] text-gray-400">
                    {roleHint === 'doctor' ? 'Acesso ao Painel Clínico' : 'Acesso do Paciente'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed">
              Informe o e-mail cadastrado na plataforma. Enviaremos um link de autenticação seguro para que você possa cadastrar uma nova senha.
            </p>

            {status === 'error' && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{feedbackMessage}</span>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1.5">
                E-mail Cadastrado
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@clinica.com.br"
                  className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-all"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 p-2.5 bg-gray-800/40 border border-gray-800 rounded-xl text-[11px] text-gray-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Proteção anti-enumeração de usuários ativa</span>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="submit"
                disabled={loading || !email.trim()}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl transition-all cursor-pointer shadow-lg shadow-blue-900/30 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                Enviar Link de Redefinição
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer text-center"
              >
                Lembrou da senha? Voltar ao login
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
