import React, { useState, useEffect } from 'react';
import { 
  Fingerprint, 
  ScanFace, 
  ShieldCheck, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Smartphone,
  Sparkles
} from 'lucide-react';
import { authenticateWebAuthn, checkBiometricsSupport } from '../services/webauthn';

interface WebAuthnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (doctorData: any) => void;
  doctorCrm?: string;
}

export function WebAuthnModal({ isOpen, onClose, onSuccess, doctorCrm = 'CRM 12345/SP' }: WebAuthnModalProps) {
  const [status, setStatus] = useState<'IDLE' | 'SCANNING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bioType, setBioType] = useState<'fingerprint' | 'face'>('fingerprint');
  const [platformSupported, setPlatformSupported] = useState<boolean | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStatus('IDLE');
      setErrorMessage(null);
      checkBiometricsSupport().then(res => {
        setPlatformSupported(res.platformAuthenticator);
      });
    }
  }, [isOpen]);

  const handleStartBiometricAuth = async () => {
    setStatus('SCANNING');
    setErrorMessage(null);

    try {
      // Simulate scanning delay for realistic physical feedback
      await new Promise(resolve => setTimeout(resolve, 1400));
      
      const result = await authenticateWebAuthn(doctorCrm);
      if (result.success) {
        setStatus('SUCCESS');
        setTimeout(() => {
          onSuccess(result.doctor);
          onClose();
        }, 1200);
      } else {
        setStatus('ERROR');
        setErrorMessage(result.error || 'Autenticação biométrica não reconhecida.');
      }
    } catch (err: any) {
      console.error('WebAuthn error:', err);
      setStatus('ERROR');
      setErrorMessage('Falha ao processar biometria. Tente novamente ou use simulação.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121620] border border-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative overflow-hidden text-center">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Biometrics Toggle */}
        <div className="inline-flex p-1 bg-gray-900 border border-gray-800 rounded-xl mb-6">
          <button
            onClick={() => setBioType('fingerprint')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              bioType === 'fingerprint' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Fingerprint className="w-3.5 h-3.5" />
            Impressão Digital
          </button>
          <button
            onClick={() => setBioType('face')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              bioType === 'face' ? 'bg-purple-600 text-white shadow-sm' : 'text-gray-400 hover:text-white'
            }`}
          >
            <ScanFace className="w-3.5 h-3.5" />
            Reconhecimento Facial
          </button>
        </div>

        {/* Sensor Visualizer */}
        <div className="relative w-36 h-36 mx-auto mb-6 flex items-center justify-center">
          {/* Animated concentric rings */}
          <div className={`absolute inset-0 rounded-full border-2 transition-all duration-700 ${
            status === 'SCANNING' 
              ? 'border-blue-500 animate-ping opacity-30' 
              : status === 'SUCCESS' 
              ? 'border-emerald-500 scale-105' 
              : 'border-gray-800'
          }`} />
          <div className={`absolute inset-3 rounded-full border border-dashed transition-all ${
            status === 'SCANNING' ? 'border-blue-400 animate-spin' : 'border-gray-800'
          }`} />

          {/* Center Sensor Icon */}
          <div className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl ${
            status === 'SUCCESS'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
              : status === 'SCANNING'
              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50 shadow-blue-500/20'
              : status === 'ERROR'
              ? 'bg-red-500/20 text-red-400 border border-red-500/40'
              : 'bg-gray-800/80 text-gray-300 border border-gray-700'
          }`}>
            {status === 'SUCCESS' ? (
              <CheckCircle2 className="w-12 h-12 text-emerald-400 animate-in zoom-in-75 duration-200" />
            ) : status === 'SCANNING' ? (
              bioType === 'face' ? (
                <ScanFace className="w-12 h-12 text-blue-400 animate-pulse" />
              ) : (
                <Fingerprint className="w-12 h-12 text-blue-400 animate-pulse" />
              )
            ) : status === 'ERROR' ? (
              <AlertCircle className="w-12 h-12 text-red-400" />
            ) : bioType === 'face' ? (
              <ScanFace className="w-12 h-12 text-gray-300" />
            ) : (
              <Fingerprint className="w-12 h-12 text-gray-300" />
            )}
          </div>
        </div>

        {/* Text Details */}
        <div className="space-y-2 mb-6">
          <h3 className="text-lg font-bold text-white">
            {status === 'SUCCESS'
              ? 'Biometria Reconhecida!'
              : status === 'SCANNING'
              ? 'Validando Chave Criptográfica...'
              : status === 'ERROR'
              ? 'Falha na Validação'
              : bioType === 'face'
              ? 'Aproxime seu Rosto da Câmera'
              : 'Toque no Leitor Biométrico'}
          </h3>
          <p className="text-xs text-gray-400 max-w-xs mx-auto leading-relaxed">
            {status === 'SUCCESS'
              ? 'Acesso clínico liberado com credencial WebAuthn registrada.'
              : status === 'SCANNING'
              ? 'Comunicação direta com o sensor FIDO2/WebAuthn do dispositivo...'
              : errorMessage || 'Autenticação sem senhas baseada no padrão FIDO2 / WebAuthn para médicos cadastrados.'}
          </p>
        </div>

        {/* Action Button */}
        {status === 'IDLE' && (
          <div className="space-y-3">
            <button
              onClick={handleStartBiometricAuth}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-blue-900/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              {bioType === 'face' ? <ScanFace className="w-5 h-5" /> : <Fingerprint className="w-5 h-5" />}
              {platformSupported 
                ? `Escanear ${bioType === 'face' ? 'Rosto' : 'Digital'} no Dispositivo` 
                : `Autenticar via ${bioType === 'face' ? 'Face ID' : 'Touch ID'}`}
            </button>

            <p className="text-[11px] text-gray-500 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Criptografia assimétrica de curva elíptica P-256
            </p>
          </div>
        )}

        {status === 'SCANNING' && (
          <div className="flex items-center justify-center gap-2 text-sm text-blue-400 py-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Processando leitura biométrica...</span>
          </div>
        )}

        {status === 'ERROR' && (
          <button
            onClick={() => setStatus('IDLE')}
            className="w-full py-2.5 bg-gray-800 hover:bg-gray-700 text-white font-medium rounded-xl text-xs transition-colors cursor-pointer"
          >
            Tentar Novamente
          </button>
        )}
      </div>
    </div>
  );
}
