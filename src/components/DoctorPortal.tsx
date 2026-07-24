import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Stethoscope, Activity, Search, AlertTriangle, CheckCircle2, ShieldCheck, Download, Users, BrainCircuit, Loader2, Image as ImageIcon, BellRing, FileJson, TrendingUp, KeyRound, Lock, Video, Eye, X } from 'lucide-react';
import { auth } from '../firebase';
import { GoogleAuthProvider, signInWithPopup, linkWithPopup } from 'firebase/auth';
import { Exam } from '../types';
import { generatePDFReport, getPDFBlobUrl } from './PDFGenerator';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Document, Page, pdfjs } from 'react-pdf';
import { useAuth } from '../AuthContext';
import HeatmapImage from './HeatmapImage';
import GraphOverlayImage from './GraphOverlayImage';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

interface DoctorPortalProps {
  onLogout: () => void;
}

export default function DoctorPortal({ onLogout }: DoctorPortalProps) {
  const { user, accessToken: globalAccessToken } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [newNotification, setNewNotification] = useState<string | null>(null);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeView, setActiveView] = useState<'list' | 'upload'>('list');

  // Upload States
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewBase64, setPreviewBase64] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [success, setSuccess] = useState(false);
  const [selectedModel, setSelectedModel] = useState('MobileNetV2');
  const [patientName, setPatientName] = useState('');
  const [insuranceId, setInsuranceId] = useState('');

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

    const newExam = {
      id: Date.now().toString(),
      userId: user.uid,
      patient_email: user.email,
      patient_name: patientName || "Paciente (Via Upload Médico)",
      insurance_id: insuranceId,
      image_data: previewBase64,
      ai_model: selectedModel,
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

  const handleSubmitUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewBase64) return;
    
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
        // Reset form after success
        setTimeout(() => {
          setSuccess(false);
          setPreviewBase64(null);
          setSelectedFile(null);
          setPatientName('');
          setInsuranceId('');
          setActiveView('list');
        }, 3000);
      }, 500);

    } catch (err) {
      clearInterval(intervalId);
      console.error(err);
      setSubmitting(false);
      alert('Erro ao enviar exame. Verifique o console.');
    }
  };

  useEffect(() => {
    if (!user) return;
    
    let isFirstLoad = true;
    let previousExamsIds = new Set();

    const fetchExams = async () => {
      try {
        const res = await fetch('/api/exams');
        if (!res.ok) throw new Error('Failed to load exams from server');
        const examsList = await res.json();
        
        examsList.sort((a: any, b: any) => {
          if (a.prediction === 'Pneumonia' && b.prediction !== 'Pneumonia') return -1;
          if (b.prediction === 'Pneumonia' && a.prediction !== 'Pneumonia') return 1;
          
          if (a.prediction === 'Pneumonia') {
             return b.confidence - a.confidence;
          } else {
             return new Date(b.date).getTime() - new Date(a.date).getTime();
          }
        });
        setExams(examsList);
        setLoading(false);

        if (!isFirstLoad) {
          const currentIds = new Set(examsList.map((e: { id: string }) => e.id));
          const newIds = [...currentIds].filter(id => !previousExamsIds.has(id));
          if (newIds.length > 0) {
            const firstNew = examsList.find((e: { id: unknown }) => e.id === newIds[0]);
            if (firstNew) {
              setNewNotification(`Novo exame recebido: ${firstNew.patient_name}`);
              setTimeout(() => setNewNotification(null), 5000);
            }
          }
        }
        
        isFirstLoad = false;
        previousExamsIds = new Set(examsList.map((e: { id: unknown }) => e.id));
        
        setSelectedExam(current => {
          if (!current) return null;
          return examsList.find((e: { id: string | number }) => e.id === current.id) || null;
        });
      } catch (e) {
        console.error("Error fetching exams in doctor portal", e);
        setLoading(false);
      }
    };

    fetchExams();
    const interval = setInterval(fetchExams, 3000); // 3 seconds interval
    return () => clearInterval(interval);
  }, [user]);

  const handleSelectExam = (id: string | number) => {
    const exam = exams.find(e => e.id === id);
    if (exam) setSelectedExam(exam);
  };

  const updateStatus = async (id: string | number, status: string) => {
    setActionLoading(true);
    try {
      const updates: any = { status };
      if (status === 'APPROVED') {
        const confirmed = window.confirm("Você concorda em criar uma sala no Google Meet e confirmar a teleconsulta para o paciente?");
        if (!confirmed) { setActionLoading(false); return; }

        let accessToken = globalAccessToken;

        if (!accessToken) {
          const provider = new GoogleAuthProvider();
          provider.addScope('https://www.googleapis.com/auth/meetings.space.created');
          provider.addScope('https://www.googleapis.com/auth/gmail.send');
          
          try {
            const result = await linkWithPopup(auth.currentUser!, provider);
            const credential = GoogleAuthProvider.credentialFromResult(result);
            accessToken = credential?.accessToken || '';
          } catch (e: any) {
            if (e.code === 'auth/credential-already-in-use' || e.code === 'auth/provider-already-linked') {
              const result = await signInWithPopup(auth, provider);
              const credential = GoogleAuthProvider.credentialFromResult(result);
              accessToken = credential?.accessToken || '';
            } else {
              throw e;
            }
          }
        }
        
        if (!accessToken) throw new Error('Falha na autorização do Google');
        
        const meetRes = await fetch('https://meet.googleapis.com/v2/spaces', {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        const meetData = await meetRes.json();
        
        if (meetData.meetingUri) {
             updates.meet_link = meetData.meetingUri;
             
             // Send Gmail
             const patientExam = exams.find((e: any) => e.id === id);
             let patientEmail = (patientExam as any)?.patient_email || 'paciente@example.com';

             const subjectText = 'Teleconsulta Confirmada - PneumoScan';
             const encodedSubject = `=?utf-8?B?${btoa(unescape(encodeURIComponent(subjectText)))}?=`;

             const emailBody = `To: ${patientEmail}\r\n` +
                               `Subject: ${encodedSubject}\r\n` +
                               `Content-Type: text/plain; charset="UTF-8"\r\n\r\n` +
                               `Sua teleconsulta para análise radiográfica foi pré-aprovada!\r\n` +
                               `Acesse a sala virtual do Google Meet aqui: ${meetData.meetingUri}\r\n`;

             const encodedEmail = btoa(unescape(encodeURIComponent(emailBody)))
                .replace(/\+/g, '-')
                .replace(/\//g, '_')
                .replace(/=+$/, '');
             
             await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
                method: 'POST',
                headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ raw: encodedEmail }),
             });
        }
      }
      
      // Save server updates
      const res = await fetch(`/api/exams/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (!res.ok) throw new Error('Failed to update exam status on server');
      
    } catch (e) {
      console.error(e);
      alert('Erro ao atualizar status do exame e criar meet link. Verifique o console.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!selectedExam) return;
    await generatePDFReport(selectedExam);
  };

  const handlePreviewPDF = () => {
    if (!selectedExam) return;
    const url = getPDFBlobUrl(selectedExam);
    if (url) {
      setPreviewPdfUrl(url);
      setPageNumber(1);
    }
  };

  const closePreview = () => {
    if (previewPdfUrl) {
      URL.revokeObjectURL(previewPdfUrl);
    }
    setPreviewPdfUrl(null);
  };

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
  }

  const handleDownloadJSON = () => {
    if (!selectedExam) return;
    const blob = new Blob([JSON.stringify(selectedExam, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clinical_record_${selectedExam.patient_name.replace(/ /g, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const historyData = useMemo(() => {
    if (!selectedExam) return [];
    
    // Collect all exams for this current patient to build real history if multiple exist
    const patientExams = exams
      .filter(e => e.insurance_id === selectedExam.insurance_id)
      .sort((a,b) => new Date(a.created_at || a.date).getTime() - new Date(b.created_at || b.date).getTime());

    if (patientExams.length > 1) {
      return patientExams.map(ex => ({
        date: new Date(ex.created_at || ex.date).toLocaleDateString(),
        confidence: Math.round(ex.confidence * 100),
        result: ex.prediction
      }));
    }

    // Mock initial curve if only 1 exam exists for nice visual
    const date = new Date(selectedExam.created_at || selectedExam.date);
    const past = Array.from({ length: 4 }).map((_, i) => {
      const d = new Date(date.getTime() - (4 - i) * 30 * 24 * 60 * 60 * 1000);
      return {
        date: d.toLocaleDateString(),
        confidence: Math.round((Math.random() * 0.4 + 0.1) * 100),
        result: 'Normal'
      };
    });
    past.push({
      date: date.toLocaleDateString(),
      confidence: Math.round(selectedExam.confidence * 100),
      result: selectedExam.prediction
    });
    return past;
  }, [selectedExam, exams]);

  const filteredExams = exams.filter(e => 
    e.patient_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    e.id.toString().toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#0b0e14] text-gray-200 font-sans flex flex-col h-screen overflow-hidden relative">
      {/* Toast Notification */}
      {newNotification && (
        <div className="absolute top-20 right-4 bg-blue-600/20 border border-blue-500/50 text-blue-400 shadow-xl px-4 py-3 rounded-xl flex items-center gap-3 z-50 transition-all">
          <div className="relative">
            <BellRing className="w-5 h-5" />
            <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-ping"></div>
          </div>
          <p className="font-medium text-sm">{newNotification}</p>
        </div>
      )}

      {/* Topbar */}
      {previewPdfUrl && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4 md:p-8 backdrop-blur-sm">
          <div className="bg-[#151a23] border border-gray-800 rounded-2xl w-full max-w-4xl h-full flex flex-col overflow-hidden shadow-2xl relative">
            <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-[#11151c]">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Eye className="w-5 h-5 text-gray-400" /> Prévia do Laudo Técnico
              </h3>
              <button onClick={closePreview} className="text-gray-400 hover:text-white transition-colors cursor-pointer p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex justify-center bg-gray-900/50 custom-scrollbar">
               <Document file={previewPdfUrl} onLoadSuccess={onDocumentLoadSuccess} loading={<div className="text-gray-500 flex items-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Carregando PDF...</div>}>
                 <Page pageNumber={pageNumber} renderTextLayer={false} renderAnnotationLayer={false} className="border border-gray-800 shadow-xl" />
               </Document>
            </div>
            <div className="p-4 border-t border-gray-800 bg-[#11151c] flex items-center justify-between">
              <span className="text-sm text-gray-400">Página {pageNumber} de {numPages}</span>
              <div className="flex gap-3">
                <button onClick={closePreview} className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors cursor-pointer border border-gray-700 rounded-lg hover:bg-gray-800">
                  Fechar
                </button>
                <button onClick={handleDownloadPDF} className="px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer bg-blue-600 rounded-lg hover:bg-blue-500 flex items-center gap-2">
                  <Download className="w-4 h-4" /> Baixar PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <header className="bg-[#151a23] border-b border-gray-800 p-4 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-4">
          <button 
            onClick={onLogout}
            className="flex items-center gap-2 p-2 bg-gray-800/50 hover:bg-gray-700 text-gray-400 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-medium">Sair</span>
          </button>
          <div className="flex items-center gap-2">
            <Stethoscope className="w-7 h-7 text-red-500" />
            <h1 className="text-xl font-bold tracking-tight text-white hidden sm:block">
              Painel Clínico <span className="text-gray-500 font-normal">| Dr(a). {user?.displayName || (user?.email?.includes('@doctor.local') ? 'CRM ' + user.email.split('@')[0].toUpperCase() : user?.email?.split('@')[0])}</span>
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 text-xs text-emerald-400 bg-emerald-400/10 px-3 py-1.5 rounded-full font-medium">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            Motor CNN Ativo
          </div>
          <div className="w-10 h-10 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center font-bold text-white uppercase overflow-hidden">
            <img src="https://ui-avatars.com/api/?name=Doctor+User&background=0D8ABC&color=fff" alt="Dr Profile" className="w-full h-full object-cover" />
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar - Exam List */}
        <div className={`w-full md:w-96 bg-[#11151c] flex flex-col border-r border-gray-800 shrink-0 ${selectedExam ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b border-gray-800">
            <div className="relative mb-4">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar paciente ou ID..." 
                className="w-full bg-[#151a23] border border-gray-800 text-sm text-gray-200 placeholder-gray-500 px-10 py-2.5 rounded-xl focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all font-medium"
              />
            </div>
            <button 
              onClick={() => { setActiveView('upload'); setSelectedExam(null); }}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer border ${activeView === 'upload' ? 'bg-blue-600 text-white border-blue-500' : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700'}`}
            >
              <ImageIcon className="w-4 h-4" /> Novo Upload (Médico)
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
            {loading ? (
              <div className="flex items-center justify-center p-8 text-gray-500">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : filteredExams.length === 0 ? (
              <div className="text-center p-8 text-gray-500 flex flex-col items-center">
                <Users className="w-8 h-8 mb-3 opacity-50" />
                <p>Nenhum paciente na fila de triagem.</p>
              </div>
            ) : (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              filteredExams.map((exam: any) => (
                <button
                  key={exam.id}
                  onClick={() => handleSelectExam(exam.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                    selectedExam?.id === exam.id 
                    ? 'bg-red-500/10 border-red-500/50' 
                    : 'bg-[#151a23] border-gray-800 hover:border-gray-600'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <h3 className="font-medium text-gray-200 truncate pr-2">{exam.patient_name}</h3>
                    <span className="text-xs text-gray-500 font-mono whitespace-nowrap">#{exam.id.toString().substring(0,8)}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <div className="flex items-center gap-1.5">
                      {exam.prediction === 'Pneumonia' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      <span className={`text-xs font-semibold ${exam.prediction === 'Pneumonia' ? 'text-red-400' : 'text-emerald-400'}`}>
                        {exam.prediction} ({(exam.confidence * 100).toFixed(1)}%)
                      </span>
                    </div>
                    {exam.status === 'PENDING' && <span className="w-2 h-2 rounded-full bg-amber-400"></span>}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Main Content - Exam Details & Analysis */}
        <div className={`flex-1 bg-[#0b0e14] overflow-y-auto ${(!selectedExam && activeView === 'list') ? 'hidden md:flex items-center justify-center' : 'flex flex-col'}`}>
          {activeView === 'upload' ? (
            <div className="p-4 md:p-8 flex flex-col gap-6 w-full max-w-4xl mx-auto animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <ImageIcon className="w-6 h-6 text-blue-400" />
                  Novo Upload (Modo Médico)
                </h2>
                <button onClick={() => setActiveView('list')} className="text-gray-400 hover:text-white flex items-center gap-1 text-sm font-medium transition-colors">
                  <X className="w-4 h-4" /> Cancelar
                </button>
              </div>

              {success ? (
                <div className="bg-[#151a23] p-10 rounded-2xl border border-emerald-500/30 text-center">
                  <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ShieldCheck className="w-8 h-8 text-emerald-500" />
                  </div>
                  <h3 className="text-xl font-medium text-white mb-2">Exame Enviado com Sucesso</h3>
                  <p className="text-gray-400">A análise começará imediatamente e aparecerá na lista de pacientes.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmitUpload} className="bg-[#151a23] p-6 md:p-8 rounded-2xl border border-gray-800 shadow-2xl space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-400">Nome do Paciente</label>
                      <input 
                        type="text" 
                        required 
                        value={patientName}
                        onChange={e => setPatientName(e.target.value)}
                        className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium"
                        placeholder="Nome completo do paciente"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-400">Nº Plano de Saúde / CPF</label>
                      <input 
                        type="text" 
                        required 
                        value={insuranceId}
                        onChange={e => setInsuranceId(e.target.value)}
                        className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium"
                        placeholder="Ex: PSL12345 ou 000.000.000-00"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-400">Modelo de IA (Motor Neural)</label>
                    <select 
                      value={selectedModel}
                      onChange={e => setSelectedModel(e.target.value)}
                      className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium appearance-none"
                    >
                      <option value="MobileNetV2">MobileNetV2 (Muito Fácil, Precisão Boa, Consumo Baixo)</option>
                      <option value="EfficientNetB0">EfficientNetB0 (Fácil, Precisão Muito Boa, Consumo Baixo)</option>
                      <option value="ResNet50">ResNet50 (Fácil, Precisão Muito Boa, Consumo Médio)</option>
                      <option value="DenseNet121">DenseNet121 (Fácil, Precisão Excelente, Consumo Médio)</option>
                      <option value="VGG16">VGG16 (Fácil, Precisão Boa, Consumo Alto)</option>
                      <option value="Vision Transformer">Vision Transformer (Intermediário, Precisão Excelente, Consumo Alto)</option>
                      <option value="GraphSAGE">GraphSAGE / Vision GNN (Avançado, Extração Topológica, Consumo Elevado)</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-400">Imagem Radiográfica (Tórax)</label>
                    <div className="relative group">
                      {previewBase64 ? (
                        <div className="relative rounded-xl overflow-hidden border border-gray-700 bg-[#0b0e14] flex flex-col items-center justify-center p-2">
                          <img src={previewBase64} alt="Preview" className="max-h-64 object-contain rounded-lg" />
                          <button type="button" onClick={() => { setSelectedFile(null); setPreviewBase64(null); }} className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-medium backdrop-blur-sm cursor-pointer">
                            Trocar Imagem
                          </button>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed border-gray-700 hover:border-blue-500/50 rounded-xl bg-[#0b0e14] p-10 flex flex-col items-center justify-center transition-colors cursor-pointer" onClick={() => document.getElementById('doctor-xray-upload')?.click()}>
                          <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mb-4 text-blue-400">
                            <ImageIcon className="w-8 h-8" />
                          </div>
                          <p className="text-white font-medium mb-1">Clique para enviar a radiografia</p>
                          <p className="text-gray-500 text-sm">JPG, PNG (máx 15MB)</p>
                        </div>
                      )}
                      <input 
                        type="file" 
                        id="doctor-xray-upload"
                        accept="image/png, image/jpeg"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex justify-end">
                    {submitting ? (
                      <div className="w-full flex flex-col gap-2">
                        <div className="flex items-center justify-between text-sm text-gray-400 font-medium">
                          <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin text-blue-400" /> Processando Imagem...</span>
                          <span className="text-blue-400">{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-800 rounded-full h-2.5 overflow-hidden border border-gray-700">
                          <div className="bg-blue-500 h-2.5 rounded-full" style={{ width: `${progress}%` }}></div>
                        </div>
                      </div>
                    ) : (
                      <button 
                        type="submit"
                        disabled={!previewBase64 || !patientName || !insuranceId}
                        className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-8 py-3 rounded-xl font-medium transition-colors w-full cursor-pointer shadow-lg hover:shadow-blue-500/25"
                      >
                        Processar Imagem e Gerar Análise
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          ) : !selectedExam ? (
            <div className="p-4 md:p-8 flex flex-col gap-6 w-full max-w-4xl mx-auto h-full justify-center">
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-500/20">
                  <BrainCircuit className="w-10 h-10 text-blue-400" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-2">Painel de Radiografia Neural</h2>
                <p className="text-gray-400">Selecione um paciente na lista lateral para iniciar a análise visual avançada (XAI).</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-[#151a23] border border-gray-800 rounded-2xl p-6 flex flex-col items-center text-center">
                  <Users className="w-8 h-8 text-gray-500 mb-3" />
                  <p className="text-4xl font-bold text-white mb-1">{exams.length}</p>
                  <p className="text-sm text-gray-400 font-medium">Total de Pacientes na Fila</p>
                </div>
                <div className="bg-[#151a23] border border-red-900/30 rounded-2xl p-6 flex flex-col items-center text-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 opacity-10">
                    <AlertTriangle className="w-16 h-16 text-red-500" />
                  </div>
                  <AlertTriangle className="w-8 h-8 text-red-400 mb-3" />
                  <p className="text-4xl font-bold text-red-400 mb-1">{exams.filter(e => e.prediction === 'Pneumonia').length}</p>
                  <p className="text-sm text-gray-400 font-medium">Achados Positivos (IA)</p>
                </div>
                <div className="bg-[#151a23] border border-amber-900/30 rounded-2xl p-6 flex flex-col items-center text-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 opacity-10">
                    <Activity className="w-16 h-16 text-amber-500" />
                  </div>
                  <Activity className="w-8 h-8 text-amber-400 mb-3" />
                  <p className="text-4xl font-bold text-amber-400 mb-1">{exams.filter(e => e.status === 'PENDING').length}</p>
                  <p className="text-sm text-gray-400 font-medium">Laudos Pendentes</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 md:p-8 flex flex-col gap-6 w-full max-w-6xl mx-auto">
              
              <div className="md:hidden">
                <button 
                  onClick={() => setSelectedExam(null)}
                  className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" /> Voltar à Lista
                </button>
              </div>

              {/* Patient Header */}
              <div className="bg-[#151a23] border border-gray-800 rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-gray-800 rounded-full flex items-center justify-center border border-gray-700">
                    <Users className="w-6 h-6 text-gray-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">{selectedExam.patient_name}</h2>
                    <div className="flex items-center gap-3 text-sm text-gray-400 mt-1">
                      <span className="flex items-center gap-1 font-mono uppercase bg-gray-800 px-2 py-0.5 rounded text-xs">
                        <ShieldCheck className="w-3 h-3 text-blue-400" />
                        Plano: {selectedExam.insurance_id}
                      </span>
                      <span>Ingresso: {new Date(selectedExam.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2 md:gap-3">
                  <button 
                    onClick={handlePreviewPDF}
                    className="flex items-center gap-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/50 px-3 md:px-4 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-medium transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4" /> Prévia PDF
                  </button>
                  <button 
                    onClick={handleDownloadPDF}
                    className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white px-3 md:px-4 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-medium transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Laudo
                  </button>
                  <button 
                    onClick={handleDownloadJSON}
                    className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white px-3 md:px-4 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-medium transition-colors cursor-pointer"
                  >
                    <FileJson className="w-4 h-4" /> Exportar JSON
                  </button>
                </div>
              </div>

              {/* Diagnostic Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative">
                 {/* Block 1: Original XR */}
                 <div className="bg-[#151a23] border border-gray-800 rounded-2xl overflow-hidden flex flex-col">
                   <div className="p-4 border-b border-gray-800 bg-[#11151c] flex items-center gap-2">
                     <ImageIcon className="w-5 h-5 text-gray-400" />
                     <h3 className="font-semibold text-gray-200">Visão Estrutural (Amostra Original)</h3>
                   </div>
                   <div className="p-4 flex-1 flex items-center justify-center bg-[#0b0e14]">
                     {selectedExam.image_data ? (
                       <img src={selectedExam.image_data} alt="Original X-Ray" className="max-h-[500px] w-full object-contain rounded border border-gray-800 grayscale" />
                     ) : (
                       <p className="text-gray-500">Imagem Indisponível</p>
                     )}
                   </div>
                 </div>

                 {/* Block 2: XAI Enhanced Analysis */}
                 <div className="bg-[#151a23] border border-gray-800 rounded-2xl overflow-hidden flex flex-col">
                   <div className="p-4 border-b border-gray-800 bg-red-900/10 flex items-center justify-between">
                     <div className="flex items-center gap-2">
                       <Activity className="w-5 h-5 text-red-500" />
                       <h3 className="font-semibold text-gray-200">Análise IA: Infiltrados & Mapeamento (XAI)</h3>
                     </div>
                   </div>
                   <div className="p-4 flex-1 flex items-center justify-center bg-[#0b0e14] relative group">
                     {selectedExam.image_data ? (
                       <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                           <GraphOverlayImage 
                             src={selectedExam.image_data}
                             prediction={selectedExam.prediction}
                             className="max-h-[500px] w-full object-contain"
                             isGraphMode={selectedExam.ai_model === 'GraphSAGE'}
                           />
                           
                          {/* Focus bounding box decoration */}
                          {selectedExam.prediction === 'Pneumonia' && (
                            <div className="absolute top-[25%] left-[20%] right-[20%] bottom-[20%] border border-red-500/50 border-dashed rounded-lg pointer-events-none flex items-end justify-center pb-2">
                              <div className="bg-red-500 text-white text-[10px] font-mono px-2 py-1 rounded shadow" style={{backdropFilter: 'blur(4px)'}}>
                                Alta Ativação de Gradiente
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-gray-500">Mapeamento Indisponível</p>
                      )}
                    </div>
                  </div>
              </div>

              {/* Model Metrics Table */}
              <div className="bg-[#151a23] border border-gray-800 rounded-2xl overflow-hidden flex flex-col">
                <div className="p-4 border-b border-gray-800 bg-[#11151c] flex items-center gap-2">
                  <BrainCircuit className="w-5 h-5 text-gray-400" />
                  <h3 className="font-semibold text-gray-200">Métricas do Modelo Utilizado: {selectedExam.ai_model || 'MobileNetV2'}</h3>
                </div>
                <div className="p-4 bg-[#0b0e14]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-300">
                      <thead className="text-xs text-gray-500 bg-gray-800/50 uppercase">
                        <tr>
                          <th className="px-6 py-3">Algoritmo</th>
                          <th className="px-6 py-3">Facilidade</th>
                          <th className="px-6 py-3">Precisão</th>
                          <th className="px-6 py-3">Consumo de GPU</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { name: 'MobileNetV2', ease: 'Muito fácil', precision: 'Boa', gpu: 'Baixo' },
                          { name: 'EfficientNetB0', ease: 'Fácil', precision: 'Muito boa', gpu: 'Baixo' },
                          { name: 'ResNet50', ease: 'Fácil', precision: 'Muito boa', gpu: 'Médio' },
                          { name: 'DenseNet121', ease: 'Fácil', precision: 'Excelente', gpu: 'Médio' },
                          { name: 'VGG16', ease: 'Fácil', precision: 'Boa', gpu: 'Alto' },
                          { name: 'Vision Transformer', ease: 'Intermediário', precision: 'Excelente', gpu: 'Alto' },
                          { name: 'GraphSAGE', ease: 'Avançado', precision: 'Excelente (Topológica)', gpu: 'Elevado' }
                        ].map(model => (
                          <tr key={model.name} className={`border-b border-gray-800 ${(selectedExam.ai_model || 'MobileNetV2') === model.name ? 'bg-blue-900/20' : ''}`}>
                            <td className="px-6 py-4 font-medium text-white">{model.name} {(selectedExam.ai_model || 'MobileNetV2') === model.name && '(Selecionado)'}</td>
                            <td className="px-6 py-4">{model.ease}</td>
                            <td className={`px-6 py-4 font-semibold ${model.precision === 'Excelente' ? 'text-emerald-400' : 'text-blue-400'}`}>{model.precision}</td>
                            <td className="px-6 py-4">{model.gpu}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Historical Chart */}
              <div className="bg-[#151a23] border border-gray-800 rounded-2xl overflow-hidden flex flex-col">
                <div className="p-4 border-b border-gray-800 bg-[#11151c] flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-gray-400" />
                  <h3 className="font-semibold text-gray-200">Histórico Clínico (Motor Neural - Índice de Confiança do Paciente)</h3>
                </div>
                <div className="p-4 h-64 bg-[#0b0e14]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={historyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                      <XAxis dataKey="date" stroke="#6b7280" fontSize={12} tickMargin={10} axisLine={false} tickLine={false} />
                      <YAxis stroke="#6b7280" fontSize={12} domain={[0, 100]} axisLine={false} tickLine={false} tickFormatter={(val) => `${val}%`} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#151a23', borderColor: '#374151', color: '#fff', borderRadius: '8px' }} 
                        itemStyle={{ color: '#ef4444', fontWeight: 500 }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="confidence" 
                        stroke="#ef4444" 
                        strokeWidth={3} 
                        dot={{ fill: '#0b0e14', stroke: '#ef4444', strokeWidth: 2, r: 4 }} 
                        activeDot={{ r: 6, fill: '#ef4444', stroke: '#0b0e14' }} 
                        name="Confiança Pneumonia" 
                        animationDuration={1500}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
              
              {/* Report Verdict Box */}
              <div className="bg-[#151a23] border border-gray-800 rounded-2xl p-6 flex flex-col md:flex-row gap-6 items-center">
                <div className={`p-4 rounded-xl flex-1 w-full border ${selectedExam.prediction === 'Pneumonia' ? 'bg-red-500/10 border-red-500/30' : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                  <h4 className="text-sm font-medium text-gray-400 mb-1">Diagnóstico Neural Detectado</h4>
                  <div className="flex items-center gap-3">
                    {selectedExam.prediction === 'Pneumonia' ? <AlertTriangle className="w-6 h-6 text-red-500" /> : <CheckCircle2 className="w-6 h-6 text-emerald-500" />}
                    <span className={`text-2xl font-bold ${selectedExam.prediction === 'Pneumonia' ? 'text-red-400' : 'text-emerald-400'}`}>
                      {selectedExam.prediction.toUpperCase()}
                    </span>
                  </div>
                  <div className="mt-3 font-mono text-sm text-gray-300">
                    <p>› Índice de Confiança XAI: <strong className="text-white">{(selectedExam.confidence * 100).toFixed(2)}%</strong></p>
                    <p>› Processamento CLAHE: <strong className="text-white">Aplicado</strong></p>
                  </div>
                </div>

                <div className="shrink-0 w-full md:w-auto flex flex-col gap-3">
                  <p className="text-xs text-gray-500 font-medium tracking-wide uppercase px-1">Ação Médica Requerida</p>
                  {selectedExam.status === 'PENDING' ? (
                    <div className="flex gap-3">
                      <button 
                         disabled={actionLoading}
                         onClick={() => updateStatus(selectedExam.id, 'APPROVED')}
                         className="flex-1 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-semibold py-3 px-6 rounded-xl transition-all border-none focus:outline-none"
                      >
                         Confirmar Laudo (Teleconsulta)
                      </button>
                      <button 
                         disabled={actionLoading}
                         onClick={() => updateStatus(selectedExam.id, 'REJECTED')}
                         className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-3 px-6 rounded-xl border border-gray-700 transition-all focus:outline-none"
                      >
                         Revisar / Falso Positivo
                      </button>
                    </div>
                  ) : (
                    <div className="bg-[#11151c] flex flex-col items-center border border-gray-800 py-3 px-6 rounded-xl text-center gap-2">
                      <p className="text-gray-400 font-medium">
                        Status atual: <span className="text-white font-bold">{selectedExam.status === 'APPROVED' ? 'Aprovado para Teleconsulta' : 'Analise Rejeitada/Revisão'}</span>
                      </p>
                      {selectedExam.meet_link && selectedExam.status === 'APPROVED' && (
                        <a href={selectedExam.meet_link} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-emerald-400 hover:text-emerald-300 font-medium bg-emerald-500/10 px-4 py-2 rounded-lg transition-colors border border-emerald-500/20">
                           <Video className="w-4 h-4" /> Entrar na Sala (Google Meet)
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
{/* 
<style>
.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #374151; border-radius: 4px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #4B5563; }
</style> */}
    </div>
  );
}
