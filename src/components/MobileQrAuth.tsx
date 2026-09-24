import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { 
  ShieldCheck, 
  Smartphone, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Loader2, 
  Stethoscope, 
  Lock, 
  Clock, 
  Monitor
} from 'lucide-react';

interface MobileQrAuthProps {
  sessionId: string;
  onDone: () => void;
}

export function MobileQrAuth({ sessionId, onDone }: MobileQrAuthProps) {
  const [loading, setLoading] = useState(true);
  const [sessionData, setSessionData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<'approving' | 'rejecting' | null>(null);
  const [outcome, setOutcome] = useState<'approved' | 'rejected' | null>(null);

  // Pre-fill doctor info from saved user or default
  const savedUser = typeof localStorage !== 'undefined' ? localStorage.getItem('mock_user') : null;
  const initialUser = savedUser ? JSON.parse(savedUser) : null;
  
  const [doctorName, setDoctorName] = useState(initialUser?.displayName || 'Dr(a). Médico Especialista');
  const [doctorCrm, setDoctorCrm] = useState(initialUser?.crm || 'CRM 48291/SP');

  useEffect(() => {
    if (!sessionId) {
      setError('ID de sessão inválido ou inexistente.');
      setLoading(false);
      return;
    }

    const unsub = onSnapshot(doc(db, 'qr_sessions', sessionId), (snap) => {
      setLoading(false);
      if (!snap.exists()) {
        setError('Sessão de QR Code não encontrada ou expirada.');
        return;
      }

      const data = snap.data();
      setSessionData(data);

      if (data.status === 'APPROVED') {
        setOutcome('approved');
      } else if (data.status === 'REJECTED') {
        setOutcome('rejected');
      } else if (data.status === 'EXPIRED') {
        setError('Este QR Code expirou. Por favor, gere um novo código na tela do computador.');
      } else if (data.status === 'PENDING') {
        // Mark as scanned
        updateDoc(doc(db, 'qr_sessions', sessionId), {
          status: 'SCANNED',
          scannedAt: new Date().toISOString()
        }).catch(() => {});
      }
    }, (err) => {
      console.warn('MobileQrAuth listener error:', err);
      setLoading(false);
      setError('Erro ao carregar dados da sessão.');
    });

    return () => unsub();
  }, [sessionId]);

  const handleApprove = async () => {
    setActionLoading('approving');
    try {
      const formattedCrm = doctorCrm.trim().toUpperCase().startsWith('CRM')
        ? doctorCrm.trim().toUpperCase()
        : `CRM ${doctorCrm.trim().toUpperCase()}`;

      const doctorPayload = {
        uid: initialUser?.uid || `doc_${Date.now()}`,
        displayName: doctorName.trim(),
        crm: formattedCrm,
        email: initialUser?.email || `${formattedCrm.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}@doctor.local`,
        role: 'doctor' as const
      };

      await updateDoc(doc(db, 'qr_sessions', sessionId), {
        status: 'APPROVED',
        doctor: doctorPayload,
        approvedAt: new Date().toISOString()
      });

      setOutcome('approved');
    } catch (err: any) {
      console.error('Approval error:', err);
      setError('Falha ao autorizar sessão. Tente novamente.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    setActionLoading('rejecting');
    try {
      await updateDoc(doc(db, 'qr_sessions', sessionId), {
        status: 'REJECTED',
        rejectedAt: new Date().toISOString()
      });
      setOutcome('rejected');
    } catch (err: any) {
      console.error('Reject error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-red-500 animate-spin mb-4" />
        <p className="text-gray-400 text-sm">Validando sessão do QR Code...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e14] flex flex-col items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-[#151a23] border border-gray-800 p-6 sm:p-8 rounded-2xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-red-500 via-orange-500 to-amber-500"></div>

        {/* Header Branding */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#0f141d] border border-blue-500/30 p-1 flex items-center justify-center shrink-0 shadow-md">
              <img 
                src="/images/pneumoscan_lungs_logo.svg" 
                alt="PneumoScan - Pulmão" 
                className="w-full h-full object-contain filter drop-shadow-[0_0_6px_rgba(59,130,246,0.4)]"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight leading-tight">
                <span className="text-white">Pneumo</span><span className="text-blue-500">Scan</span>
              </h2>
              <p className="text-[11px] text-gray-400">Autorização Remota de Dispositivo</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 text-xs">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>LGPD / CFM</span>
          </div>
        </div>

        {/* Outcome States */}
        {outcome === 'approved' ? (
          <div className="text-center py-8 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Login Autorizado!</h3>
              <p className="text-xs text-gray-300 mt-2 max-w-xs mx-auto leading-relaxed">
                O painel médico no computador foi desbloqueado com sucesso para <strong>{doctorName}</strong>.
              </p>
            </div>
            <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-xl text-xs text-gray-400">
              Você já pode fechar esta aba no seu celular ou retornar ao aplicativo.
            </div>
            <button
              onClick={onDone}
              className="w-full py-3 bg-gray-800 hover:bg-gray-700 text-white font-medium rounded-xl text-sm transition-all cursor-pointer"
            >
              Concluir
            </button>
          </div>
        ) : outcome === 'rejected' ? (
          <div className="text-center py-8 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-red-500/20 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto">
              <XCircle className="w-9 h-9" />
            </div>
            <h3 className="text-xl font-bold text-white">Acesso Recusado</h3>
            <p className="text-xs text-gray-400 max-w-xs mx-auto">
              A solicitação de login no computador foi cancelada com sucesso.
            </p>
            <button
              onClick={onDone}
              className="w-full py-3 bg-gray-800 hover:bg-gray-700 text-white font-medium rounded-xl text-sm transition-all cursor-pointer"
            >
              Voltar à Página Principal
            </button>
          </div>
        ) : error ? (
          <div className="text-center py-8 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-orange-500/20 border border-orange-500/30 text-orange-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white">Aviso de Sessão</h3>
            <p className="text-xs text-gray-400 max-w-xs mx-auto leading-relaxed">{error}</p>
            <button
              onClick={onDone}
              className="w-full py-3 bg-gray-800 hover:bg-gray-700 text-white font-medium rounded-xl text-sm transition-all cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>
        ) : (
          <div className="py-5 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="p-4 bg-gray-900/80 border border-gray-800 rounded-xl space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-300">
                <Monitor className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Solicitação de Acesso ao Painel Clínico</span>
              </div>
              <div className="space-y-1 text-xs text-gray-400">
                <div className="flex justify-between">
                  <span>Dispositivo de Origem:</span>
                  <span className="text-gray-200 font-medium">Computador / Web</span>
                </div>
                <div className="flex justify-between">
                  <span>Identificador da Sessão:</span>
                  <span className="font-mono text-gray-400">{sessionId.substring(0, 16)}...</span>
                </div>
                <div className="flex justify-between">
                  <span>Validade:</span>
                  <span className="text-emerald-400 font-medium flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Sessão Ativa
                  </span>
                </div>
              </div>
            </div>

            {/* Doctor Profile Confirmation */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Confirmar Identificação do Médico
              </h4>
              <div>
                <label className="text-xs text-gray-400 block mb-1">Nome do Profissional</label>
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 font-medium"
                />
              </div>

              <div>
                <label className="text-xs text-gray-400 block mb-1">CRM / UF</label>
                <input
                  type="text"
                  value={doctorCrm}
                  onChange={(e) => setDoctorCrm(e.target.value)}
                  className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 font-medium tracking-wide uppercase"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                disabled={actionLoading !== null || !doctorName.trim() || !doctorCrm.trim()}
                onClick={handleApprove}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm transition-all cursor-pointer shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {actionLoading === 'approving' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Autorizar Login no Computador
              </button>

              <button
                type="button"
                disabled={actionLoading !== null}
                onClick={handleReject}
                className="w-full py-2.5 bg-transparent hover:bg-red-500/10 text-red-400 border border-red-500/20 font-medium rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {actionLoading === 'rejecting' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                Recusar Acesso
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
