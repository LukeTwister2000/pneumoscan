import React, { useState, useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';

export function LGPDModal({ onConsent }: { onConsent: () => void }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const hasConsented = localStorage.getItem('lgpd_consent');
    if (!hasConsented) {
      setOpen(true);
    } else {
      onConsent();
    }
  }, [onConsent]);

  if (!open) return null;

  const handleAccept = () => {
    localStorage.setItem('lgpd_consent', 'true');
    setOpen(false);
    onConsent();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-[#151a23] border border-gray-800 rounded-2xl w-full max-w-lg p-6 md:p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-emerald-500/10 rounded-lg">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <h2 className="text-xl font-bold text-white">Privacidade de Dados e LGPD</h2>
        </div>
        
        <p className="text-gray-400 text-sm mb-4 leading-relaxed">
          Para garantir a sua segurança e a conformidade com a Lei Geral de Proteção de Dados Pessoais (LGPD), precisamos do seu consentimento para armazenar e processar seus dados médicos, imagens de radiografia (exames) e informações do plano de saúde.
        </p>

        <ul className="text-sm text-gray-300 space-y-2 mb-6">
          <li className="flex items-start gap-2">
            <span className="text-blue-400 mt-1">•</span>
            <span>Estes dados serão utilizados <strong>exclusivamente</strong> para diagnóstico auxiliado por inteligência artificial e teleconsultoria médica.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-400 mt-1">•</span>
            <span>Nenhuma informação pessoal será compartilhada com terceiros sem consentimento explícito.</span>
          </li>
        </ul>

        <div className="flex justify-end">
          <button 
            onClick={handleAccept}
            className="bg-blue-600 hover:bg-blue-500 text-white font-medium px-6 py-2.5 rounded-lg transition-colors cursor-pointer"
          >
            Aceitar e Continuar
          </button>
        </div>
      </div>
    </div>
  );
}
