import React, { useState, useEffect } from 'react';
import { UploadCloud, ShieldCheck, ArrowLeft, Image as ImageIcon, Loader2, Video, UserRound, History } from 'lucide-react';
import { useAuth } from '../AuthContext';

import HeatmapImage from './HeatmapImage';

interface PatientPortalProps {
  onLogout: () => void;
}

export default function PatientPortal({ onLogout }: PatientPortalProps) {
  const { user } = useAuth();
  
  // Dashboard state
  const [activeTab, setActiveTab] = useState<'history' | 'upload'>('history');
  const [exams, setExams] = useState<any[]>([]);
  const [loadingExams, setLoadingExams] = useState(false);

  // Upload state
  const initialInsuranceId = user?.email?.startsWith('insurance_') ? user.email.split('_')[1].split('@')[0] : '';
  const initialGovCpf = user?.email?.startsWith('gov_') ? user.email.split('_')[1].split('@')[0] : '';
  const [insuranceValid, setInsuranceValid] = useState<boolean | null>(initialInsuranceId ? true : null);
  const [insuranceId, setInsuranceId] = useState(initialInsuranceId || initialGovCpf);
  const [validationMsg, setValidationMsg] = useState(initialInsuranceId ? 'Beneficiário validado na autenticação' : '');
  const [validating, setValidating] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewBase64, setPreviewBase64] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [success, setSuccess] = useState(false);
  const [selectedModel, setSelectedModel] = useState('MobileNetV2');
  
  const getDisplayName = () => {
    if (user?.displayName) return user.displayName;
    if (user?.email) {
      if (user.email.startsWith('gov_')) return `Gov.br - CPF: ${user.email.split('_')[1].split('@')[0]}`;
      if (user.email.startsWith('insurance_')) return `Plano: ${user.email.split('_')[1].split('@')[0]}`;
      return user.email.split('@')[0];
    }
    return 'Paciente';
  };

  useEffect(() => {
    if (!user) return;
    setLoadingExams(true);
    
    const fetchExams = async () => {
      try {
        const res = await fetch(`/api/exams?userId=${user.uid}`);
        if (res.ok) {
          const list = await res.json();
          setExams(list);
        }
      } catch (e) {
        console.error("Error fetching exams from server", e);
      } finally {
        setLoadingExams(false);
      }
    };

    fetchExams();
    const intervalId = setInterval(fetchExams, 3000); // simulate real-time

    return () => clearInterval(intervalId);
  }, [user]);

  const handleValidatePlan = async () => {
    if (!insuranceId) return;
    setValidating(true);
    // Simulate API since we removed backend mock validation
    await new Promise(r => setTimeout(r, 1000));
    setInsuranceValid(true);
    setValidationMsg('Beneficiário ativo');
    setValidating(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPreviewBase64(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleServerSubmit = async () => {
    if (!user || !user.email) return;

    // Simulate AI Prediction
    const prediction = "Pneumonia";
    const confidence = 0.987;

    const newExam = {
      id: Date.now().toString(),
      userId: user.uid,
      patient_email: user.email,
      patient_name: getDisplayName(),
      insurance_id: insuranceId,
      image_data: previewBase64,
      ai_model: selectedModel,
      prediction,
      confidence,
      status: 'PENDING',
      date: new Date().toISOString()
    };
    
    const res = await fetch('/api/exams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newExam)
    });
    if (!res.ok) {
      throw new Error('Failed to save exam on server');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!insuranceValid || !previewBase64) return;
    
    setSubmitting(true);
    setProgress(0);

    const intervalId = setInterval(() => {
      setProgress((prev) => Math.min(prev + 12, 90));
    }, 200);

    try {
      await handleServerSubmit();
      
      clearInterval(intervalId);
      setProgress(100);
      
      setTimeout(() => {
        setSuccess(true);
        setSubmitting(false);
      }, 500);

    } catch (err) {
      clearInterval(intervalId);
      console.error(err);
      setSubmitting(false);
      alert('Erro ao enviar exame. Verifique o console.');
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#151a23] p-8 rounded-2xl shadow-2xl border border-gray-800 text-center">
          <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldCheck className="w-8 h-8 text-emerald-500" />
          </div>
          <h2 className="text-2xl font-semibold text-white mb-4">Exame Enviado!</h2>
          <p className="text-gray-400 mb-8">
            Seu Raio-X foi encaminhado para a infraestrutura de triagem neural da PneumoScan. O laudo estará disponível no seu histórico.
          </p>
          <button
            onClick={() => { setSuccess(false); setPreviewBase64(null); setSelectedFile(null); setActiveTab('history'); }}
            className="bg-gray-800 hover:bg-gray-700 text-white font-medium py-3 px-6 rounded-xl transition-colors border border-gray-700 w-full cursor-pointer"
          >
            Acompanhar Resultados
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e14] text-gray-200 p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto">
        
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <button 
              onClick={onLogout}
              className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-2 cursor-pointer group"
            >
              <ArrowLeft className="w-4 h-4" /> <span className="text-sm">Sair</span>
            </button>
            <h1 className="text-2xl font-bold text-white">Olá, {getDisplayName()}</h1>
            <p className="text-gray-400 text-sm">Acompanhe seus diagnósticos ou faça um novo envio.</p>
          </div>
          <div className="flex bg-gray-800 p-1 rounded-xl">
             <button onClick={() => setActiveTab('history')} className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all text-sm font-medium cursor-pointer ${activeTab === 'history' ? 'bg-[#151a23] text-white shadow' : 'text-gray-400 hover:text-gray-200'}`}>
               <History className="w-4 h-4" /> Meu Histórico
             </button>
             <button onClick={() => setActiveTab('upload')} className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all text-sm font-medium cursor-pointer ${activeTab === 'upload' ? 'bg-blue-600 text-white shadow' : 'text-gray-400 hover:text-gray-200'}`}>
               <UploadCloud className="w-4 h-4" /> Novo Exame
             </button>
          </div>
        </header>

        {activeTab === 'upload' && (
          <div className="bg-[#151a23] rounded-2xl shadow-2xl border border-gray-800 overflow-hidden relative">
             <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-400"></div>
             <form onSubmit={handleSubmit} className="p-8 space-y-8">
               {/* Info Pessoal & Plano */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-400">Paciente (Autenticado)</label>
                    <div className="bg-[#0b0e14] border border-gray-700/50 rounded-xl px-4 py-3 text-gray-300 font-medium tracking-wide">
                      {getDisplayName()}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-400">Nº Plano de Saúde</label>
                    <div className="flex gap-3">
                      <input 
                        type="text" 
                        required 
                        value={insuranceId} 
                        onChange={e=>setInsuranceId(e.target.value)} 
                        className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium" 
                        placeholder="Ex: PSL12345" 
                      />
                      <button
                        type="button"
                        onClick={handleValidatePlan}
                        disabled={validating}
                        className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-3 rounded-xl font-medium transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {validating ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Validar API'}
                      </button>
                    </div>
                    {insuranceValid === true && <p className="text-emerald-400 text-xs font-medium pt-1 flex items-center gap-1"><ShieldCheck className="w-3 h-3"/> {validationMsg}</p>}
                    {insuranceValid === false && <p className="text-red-400 text-xs font-medium pt-1">{validationMsg}</p>}
                  </div>
               </div>

               <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-400">Algoritmo de Análise Neural</label>
                  <select 
                    value={selectedModel}
                    onChange={e => setSelectedModel(e.target.value)}
                    className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium appearance-none"
                  >
                    <option value="MobileNetV2">MobileNetV2 (Rápido, Consumo Baixo)</option>
                    <option value="EfficientNetB0">EfficientNetB0 (Preciso, Consumo Baixo)</option>
                    <option value="ResNet50">ResNet50 (Padrão Ouro, Consumo Médio)</option>
                    <option value="DenseNet121">DenseNet121 (Alta Precisão Clínica, Consumo Médio)</option>
                    <option value="VGG16">VGG16 (Estrutural Robusto, Consumo Alto)</option>
                    <option value="Vision Transformer">Vision Transformer - ViT (Atenção Global, Consumo Alto)</option>
                  </select>
               </div>

               {/* Zona de Upload */}
               <div className="space-y-2">
                 <label className="text-sm font-medium text-gray-400 flex items-center justify-between">
                   <span>Upload de Radiografia (Tórax PA/AP)</span>
                   <span className="text-xs bg-gray-800 px-2 py-1 rounded text-gray-400 font-mono">JPG, PNG (máx 15MB)</span>
                 </label>
                 
                 <div className="relative group">
                   {previewBase64 ? (
                     <div className="relative rounded-xl overflow-hidden border border-gray-700 bg-[#0b0e14] flex flex-col items-center justify-center p-2">
                       <img src={previewBase64} alt="Preview" className="max-h-64 object-contain rounded-lg" />
                       <button type="button" onClick={() => { setSelectedFile(null); setPreviewBase64(null); }} className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-medium backdrop-blur-sm cursor-pointer">
                         Trocar Imagem
                       </button>
                     </div>
                   ) : (
                     <div className="border-2 border-dashed border-gray-700 hover:border-blue-500/50 rounded-xl bg-[#0b0e14] p-10 flex flex-col items-center justify-center transition-colors cursor-pointer" onClick={() => document.getElementById('xray-upload')?.click()}>
                       <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mb-4 text-blue-400">
                         <UploadCloud className="w-8 h-8" />
                       </div>
                       <p className="text-white font-medium mb-1">Clique para enviar a radiografia</p>
                       <p className="text-gray-500 text-sm mb-4">Ou arraste e solte o arquivo aqui</p>
                       <div className="flex items-center gap-2 text-xs text-blue-400 font-medium px-4 py-2 bg-blue-500/10 rounded-lg">
                         <ImageIcon className="w-4 h-4" /> Selecionar Arquivo Local
                       </div>
                     </div>
                   )}
                   <input 
                     type="file" 
                     id="xray-upload"
                     accept="image/png, image/jpeg"
                     onChange={handleFileChange}
                     className="hidden"
                   />
                 </div>
               </div>

               <div className="pt-6 border-t border-gray-800 flex justify-end gap-4 h-24 items-center">
                 {submitting ? (
                   <div className="w-full flex flex-col gap-2">
                     <div className="flex items-center justify-between text-sm text-gray-400 font-medium">
                       <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin text-blue-400" /> Processando Raio-X com Motor CNN...</span>
                       <span className="text-blue-400">{progress}%</span>
                     </div>
                     <div className="w-full bg-gray-800 rounded-full h-2.5 overflow-hidden border border-gray-700">
                       <div 
                         className="bg-gradient-to-r from-blue-500 to-cyan-400 h-2.5 rounded-full transition-all duration-300 ease-out" 
                         style={{ width: `${progress}%` }}
                       ></div>
                     </div>
                   </div>
                 ) : (
                   <button 
                     type="submit" 
                     disabled={!insuranceValid || !previewBase64}
                     className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold flex items-center gap-2 px-8 py-4 rounded-xl transition-all shadow-lg hover:shadow-cyan-500/25 cursor-pointer"
                   >
                     <UploadCloud className="w-5 h-5" />
                     Processar & Enviar para Análise
                   </button>
                 )}
               </div>
             </form>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
               <div className="bg-[#151a23] border border-gray-800 p-4 rounded-xl">
                 <p className="text-gray-400 text-sm mb-1">Total de Exames</p>
                 <p className="text-2xl font-bold text-white">{exams.length}</p>
               </div>
               <div className="bg-[#151a23] border border-gray-800 p-4 rounded-xl">
                 <p className="text-gray-400 text-sm mb-1">Análises Pendentes</p>
                 <p className="text-2xl font-bold text-amber-400">{exams.filter(e => e.status === 'PENDING').length}</p>
               </div>
               <div className="bg-[#151a23] border border-gray-800 p-4 rounded-xl">
                 <p className="text-gray-400 text-sm mb-1">Aprovados</p>
                 <p className="text-2xl font-bold text-emerald-400">{exams.filter(e => e.status === 'APPROVED').length}</p>
               </div>
            </div>
            {loadingExams ? (
               <div className="flex justify-center p-10"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>
            ) : exams.length === 0 ? (
               <div className="bg-[#151a23] border border-gray-800 rounded-2xl p-10 flex flex-col items-center text-center">
                  <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mb-4">
                    <History className="w-8 h-8 text-gray-500" />
                  </div>
                  <h3 className="text-lg font-medium text-white mb-2">Nenhum exame localizado</h3>
                  <p className="text-gray-400">Você ainda não realizou nenhum upload de exame nesta plataforma.</p>
               </div>
            ) : (
               exams.map(exam => (
                 <div key={exam.id} className="bg-[#151a23] border border-gray-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="flex gap-6 w-full">
                      {exam.image_data && (
                        <div className="w-32 h-32 shrink-0">
                          <HeatmapImage 
                            src={exam.image_data} 
                            prediction={exam.prediction} 
                            className="w-full h-full"
                          />
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="font-mono text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">ID: #{exam.id.substring(0,8)}</span>
                          <span className="text-sm text-gray-500">{new Date(exam.date).toLocaleString()}</span>
                        </div>
                        <h4 className="text-lg font-semibold text-white">Análise Radiográfica AI</h4>
                        {exam.ai_model && (
                          <p className="text-xs text-gray-400 mt-1">Modelo: {exam.ai_model}</p>
                        )}
                        <p className={`text-sm font-medium mt-2 ${exam.prediction?.toLowerCase() === 'pneumonia' ? 'text-red-400' : 'text-emerald-400'}`}>
                          Predição: {exam.prediction}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                       <span className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${
                         exam.status === 'APPROVED' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 
                         exam.status === 'REJECTED' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 
                         'bg-amber-500/10 border-amber-500/20 text-amber-400'
                       }`}>
                         {exam.status === 'APPROVED' ? 'Teleconsulta Requerida' : exam.status === 'REJECTED' ? 'Revisão Médica' : 'Análise Pendente'}
                       </span>

                       {exam.meet_link && exam.status === 'APPROVED' && (
                         <a href={exam.meet_link} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 font-medium bg-blue-500/10 hover:bg-blue-500/20 px-4 py-2 rounded-lg transition-colors border border-blue-500/20">
                           <Video className="w-4 h-4" /> Acessar Reunião Meet
                         </a>
                       )}
                    </div>
                 </div>
               ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
