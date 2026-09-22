import React, { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { db } from '../firebase';
import { doc, setDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import { 
  Smartphone, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft, 
  ShieldCheck, 
  Copy, 
  Check, 
  Camera, 
  X, 
  Sparkles, 
  Loader2,
  ExternalLink
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

interface DoctorQrLoginProps {
  onSuccess: (doctorData: { uid?: string; displayName?: string; email?: string; crm?: string }) => void;
  onCancel: () => void;
}

export function DoctorQrLogin({ onSuccess, onCancel }: DoctorQrLoginProps) {
  const [sessionId, setSessionId] = useState<string>('');
  const [status, setStatus] = useState<'INITIALIZING' | 'PENDING' | 'SCANNED' | 'APPROVED' | 'REJECTED' | 'EXPIRED'>('INITIALIZING');
  const [timeLeft, setTimeLeft] = useState<number>(180); // 3 minutes
  const [copied, setCopied] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [simulatedDoctorCrm, setSimulatedDoctorCrm] = useState('CRM 48291/SP');
  const [isSimulating, setIsSimulating] = useState(false);
  
  const qrScannerRef = useRef<Html5Qrcode | null>(null);

  // Initialize a fresh QR Session in Firestore
  const initSession = async () => {
    setStatus('INITIALIZING');
    const newId = `qr_sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    setSessionId(newId);
    setTimeLeft(180);

    try {
      await setDoc(doc(db, 'qr_sessions', newId), {
        id: newId,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 180000).toISOString(),
        deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent : 'Web Browser'
      });
      setStatus('PENDING');
    } catch (e) {
      console.warn('Firestore session create error (falling back to local preview mode):', e);
      setStatus('PENDING');
    }
  };

  useEffect(() => {
    initSession();
    return () => {
      if (qrScannerRef.current) {
        qrScannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  // Timer countdown
  useEffect(() => {
    if (status !== 'PENDING' && status !== 'SCANNED') return;
    if (timeLeft <= 0) {
      setStatus('EXPIRED');
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, status]);

  // Real-time Firestore subscription to detect mobile scan & authorization
  useEffect(() => {
    if (!sessionId) return;

    const unsub = onSnapshot(doc(db, 'qr_sessions', sessionId), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.status === 'SCANNED') {
          setStatus('SCANNED');
        } else if (data.status === 'APPROVED') {
          setStatus('APPROVED');
          setTimeout(() => {
            onSuccess(data.doctor || {
              displayName: 'Dr(a). Médico Conectado via QR',
              crm: data.doctor?.crm || 'CRM Ativo'
            });
          }, 800);
        } else if (data.status === 'REJECTED') {
          setStatus('REJECTED');
        }
      }
    }, (error) => {
      console.warn('Real-time QR snapshot listener warning:', error);
    });

    return () => unsub();
  }, [sessionId, onSuccess]);

  const authUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}${window.location.pathname}?qr_auth=${sessionId}`
    : '';

  const handleCopyLink = () => {
    if (!authUrl) return;
    navigator.clipboard.writeText(authUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Instant simulator: simulates doctor scanning on mobile and clicking "Autorizar"
  const handleSimulateMobileApproval = async () => {
    setIsSimulating(true);
    setStatus('SCANNED');

    try {
      const doctorData = {
        uid: `qr_doc_${Date.now()}`,
        displayName: `Dr(a). Clínico (${simulatedDoctorCrm})`,
        email: `medico.${simulatedDoctorCrm.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}@pneumoscan.local`,
        crm: simulatedDoctorCrm,
        role: 'doctor' as const
      };

      await updateDoc(doc(db, 'qr_sessions', sessionId), {
        status: 'APPROVED',
        doctor: doctorData,
        approvedAt: new Date().toISOString()
      });
      // The onSnapshot will automatically trigger onSuccess!
    } catch (e) {
      console.warn('Could not update Firestore session via simulator, activating locally:', e);
      setStatus('APPROVED');
      setTimeout(() => {
        onSuccess({
          displayName: `Dr(a). Clínico (${simulatedDoctorCrm})`,
          crm: simulatedDoctorCrm
        });
      }, 700);
    } finally {
      setIsSimulating(false);
    }
  };

  // Camera QR Reader trigger
  const handleStartCamera = async () => {
    setIsCameraActive(true);
    setCameraError(null);

    setTimeout(async () => {
      try {
        const qr = new Html5Qrcode('qr-reader-container');
        qrScannerRef.current = qr;

        await qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText) => {
            console.log('QR Code escaneado com sucesso:', decodedText);
            qr.stop().catch(() => {});
            setIsCameraActive(false);

            // If scanned URL contains qr_auth parameter
            if (decodedText.includes('qr_auth=')) {
              const urlParams = new URLSearchParams(decodedText.split('?')[1] || '');
              const scannedSession = urlParams.get('qr_auth');
              if (scannedSession) {
                // Authorize this session
                await updateDoc(doc(db, 'qr_sessions', scannedSession), {
                  status: 'APPROVED',
                  doctor: {
                    displayName: 'Dr(a). Autenticado via Scanner Câmera',
                    crm: 'CRM Verificado',
                    role: 'doctor'
                  },
                  approvedAt: new Date().toISOString()
                }).catch(() => {});
              }
            }
            // Approve this session directly
            handleSimulateMobileApproval();
          },
          () => {}
        );
      } catch (err: any) {
        console.error('Camera QR error:', err);
        setCameraError(err.message || 'Não foi possível acessar a câmera. Verifique as permissões.');
      }
    }, 150);
  };

  const handleStopCamera = () => {
    if (qrScannerRef.current) {
      qrScannerRef.current.stop().catch(() => {});
      qrScannerRef.current = null;
    }
    setIsCameraActive(false);
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="space-y-5 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-center justify-between pb-2 border-b border-gray-800">
        <button
          onClick={onCancel}
          className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar</span>
        </button>

        <div className="flex items-center gap-1.5 text-xs text-red-400 bg-red-400/10 px-2.5 py-1 rounded-full border border-red-400/20">
          <Smartphone className="w-3.5 h-3.5" />
          <span>Login por Dispositivo Móvel</span>
        </div>
      </div>

      <div className="text-center">
        <h2 className="text-lg font-bold text-white tracking-tight">Escanear com o Celular</h2>
        <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
          Abra a câmera do seu smartphone ou o app de QR Code para acessar o painel instantaneamente.
        </p>
      </div>

      {/* QR Code Container */}
      <div className="relative flex flex-col items-center justify-center p-6 bg-[#0b0e14] border border-gray-800 rounded-2xl">
        {status === 'APPROVED' ? (
          <div className="py-10 text-center space-y-3 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 animate-bounce" />
            </div>
            <h3 className="text-base font-bold text-white">Dispositivo Autorizado!</h3>
            <p className="text-xs text-emerald-400">Iniciando sessão clínica...</p>
          </div>
        ) : status === 'EXPIRED' ? (
          <div className="py-10 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-white">QR Code Expirado</h3>
            <p className="text-xs text-gray-400 max-w-xs">
              Por medidas de segurança médica, o código é invalidado após 3 minutos.
            </p>
            <button
              onClick={initSession}
              className="mt-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 mx-auto cursor-pointer shadow-lg shadow-red-900/30"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Gerar Novo Código
            </button>
          </div>
        ) : (
          <div className="space-y-4 flex flex-col items-center">
            {/* The QR Code Graphic */}
            <div className="p-3 bg-white rounded-xl shadow-xl shadow-black/40 border border-gray-200 relative group">
              {sessionId ? (
                <QRCodeSVG
                  value={authUrl}
                  size={200}
                  level="M"
                  includeMargin={false}
                />
              ) : (
                <div className="w-[200px] h-[200px] flex items-center justify-center">
                  <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
                </div>
              )}

              {/* Scanning visual overlay pulse */}
              {status === 'SCANNED' && (
                <div className="absolute inset-0 bg-blue-600/20 backdrop-blur-[1px] rounded-xl flex items-center justify-center">
                  <div className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg shadow-lg flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Autorizando no celular...
                  </div>
                </div>
              )}
            </div>

            {/* Status indicator and timer */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-gray-300">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span>{status === 'SCANNED' ? 'Celular conectado' : 'Aguardando leitura'}</span>
              </div>
              <span className="text-gray-600">•</span>
              <span className="text-xs font-mono font-semibold text-gray-400">
                Expira em {formatTimer(timeLeft)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Simulator & Testing Helpers for Preview / Developer Environment */}
      <div className="space-y-2.5">
        <div className="p-3 bg-gray-900/80 border border-gray-800 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-gray-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Simulação Rápida / Teste no Navegador
            </span>
            <span className="text-[10px] text-gray-500 font-mono">Prévia</span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={simulatedDoctorCrm}
              onChange={(e) => setSimulatedDoctorCrm(e.target.value)}
              placeholder="CRM do Médico (ex: CRM 12345/SP)"
              className="flex-1 bg-[#0b0e14] border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500 font-medium"
            />
            <button
              type="button"
              disabled={isSimulating || status === 'APPROVED'}
              onClick={handleSimulateMobileApproval}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-md transition-all disabled:opacity-50"
            >
              {isSimulating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Smartphone className="w-3.5 h-3.5" />}
              Autorizar Acesso
            </button>
          </div>
        </div>

        {/* Secondary options: Copy Mobile Link & Camera Scanner */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="py-2 px-3 bg-gray-800/80 hover:bg-gray-700 border border-gray-700 rounded-xl text-xs text-gray-300 font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
            {copied ? 'Link Copiado!' : 'Copiar Link Móvel'}
          </button>

          <button
            type="button"
            onClick={handleStartCamera}
            className="py-2 px-3 bg-gray-800/80 hover:bg-gray-700 border border-gray-700 rounded-xl text-xs text-gray-300 font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-blue-400" />
            Escanear com Câmera
          </button>
        </div>

        {authUrl && (
          <a
            href={authUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center text-[11px] text-gray-400 hover:text-blue-400 transition-colors py-1 flex items-center justify-center gap-1"
          >
            <ExternalLink className="w-3 h-3" />
            Abrir tela de autorização móvel em nova aba
          </a>
        )}
      </div>

      {/* Camera Scanner Modal */}
      {isCameraActive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-[#151a23] border border-gray-800 rounded-2xl p-5 relative">
            <button
              onClick={handleStopCamera}
              className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-4">
              <h3 className="text-base font-bold text-white">Leitor de QR Code</h3>
              <p className="text-xs text-gray-400 mt-1">Aponte a câmera para o QR code</p>
            </div>

            {cameraError ? (
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400 space-y-3 text-center">
                <AlertCircle className="w-6 h-6 mx-auto" />
                <p>{cameraError}</p>
                <button
                  onClick={handleStopCamera}
                  className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs"
                >
                  Fechar
                </button>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-gray-700 bg-black">
                <div id="qr-reader-container" className="w-full"></div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
