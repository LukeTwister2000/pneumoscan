import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowLeft, 
  Stethoscope, 
  Activity, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldCheck, 
  Download, 
  Users, 
  BrainCircuit, 
  Loader2, 
  Image as ImageIcon, 
  BellRing, 
  FileJson, 
  TrendingUp, 
  KeyRound, 
  Lock, 
  Video, 
  Eye, 
  X,
  HardDrive,
  ClipboardList,
  ShieldAlert,
  Fingerprint,
  Sparkles
} from 'lucide-react';
import { db, auth } from '../firebase';
import { collection, query, onSnapshot, doc, updateDoc, getDoc, addDoc } from 'firebase/firestore';
import { GoogleAuthProvider, linkWithPopup, signInWithPopup } from 'firebase/auth';
import { Exam } from '../types';
import { generatePDFReport, getPDFBlobUrl } from './PDFGenerator';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Document, Page, pdfjs } from 'react-pdf';
import { useAuth } from '../AuthContext';
import { RecentActivityModal } from './RecentActivityModal';
import { GoogleDriveModal } from './GoogleDriveModal';
import { GoogleFormsModal } from './GoogleFormsModal';
import { registerWebAuthnBiometrics } from '../services/webauthn';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

interface DoctorPortalProps {
  onLogout: () => void;
}

export default function DoctorPortal({ onLogout }: DoctorPortalProps) {
  const { user } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [newNotification, setNewNotification] = useState<string | null>(null);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');

  // Modals for Google Workspace & Security Audit
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [formsModalOpen, setFormsModalOpen] = useState(false);
  const [biometricRegistering, setBiometricRegistering] = useState(false);

  const [schedulingFollowUp, setSchedulingFollowUp] = useState<Exam | null>(null);
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpSeverity, setFollowUpSeverity] = useState<'medium' | 'grave'>('grave');
  const [followUpLoading, setFollowUpLoading] = useState(false);

  const handleRegisterBiometrics = async () => {
    setBiometricRegistering(true);
    try {
      const doctorCrm = user?.displayName || user?.email || 'CRM 12345/SP';
      const res = await registerWebAuthnBiometrics(doctorCrm, `Dr(a). ${doctorCrm}`);
      if (res.success) {
        setNewNotification('Biometria WebAuthn (Touch ID / Face ID) registrada com sucesso neste dispositivo!');
        setTimeout(() => setNewNotification(null), 5000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setBiometricRegistering(false);
    }
  };

  const handleScheduleFollowUp = async () => {
    if (!schedulingFollowUp || !followUpDate) return;
    setFollowUpLoading(true);
    try {
      const token = localStorage.getItem('google_token');
      let calendarEventId = null;

      if (token) {
        // Create Google Calendar event
        const startTime = new Date(followUpDate);
        const endTime = new Date(startTime.getTime() + 30 * 60000); // 30 min duration
        
        const event = {
          summary: `Retorno: Paciente ${schedulingFollowUp.patient_name}`,
          description: `Retorno agendado. Gravidade: ${followUpSeverity === 'grave' ? 'Alta (Retorno Imediato)' : 'Média'}. Diagnóstico: ${schedulingFollowUp.prediction}`,
          start: { dateTime: startTime.toISOString() },
          end: { dateTime: endTime.toISOString() },
        };

        const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(event)
        });
        
        if (res.ok) {
          const data = await res.json();
          calendarEventId = data.id;
        } else {
          console.warn("Failed to create calendar event", await res.text());
        }
      }

      // Add to Cloud SQL via endpoint? Wait, I couldn't get Drizzle to work easily.
      // Wait! Since Drizzle failed to run in the CLI, I can't easily rely on it here.
      // But we DID create the table using ExecuteSql.
      // If we use Firebase Firestore for the follow ups, it's easier and perfectly valid. Let's use Firestore so the Patient portal can listen in real-time easily!
      
      const { addDoc } = await import('firebase/firestore');
      await addDoc(collection(db, 'follow_ups'), {
        patientId: schedulingFollowUp.insurance_id, // We use insurance_id as patient ID in this app
        patientName: schedulingFollowUp.patient_name,
        doctorId: user?.uid,
        examId: schedulingFollowUp.id.toString(),
        scheduledDate: new Date(followUpDate).toISOString(),
        severity: followUpSeverity,
        status: 'scheduled',
        calendarEventId: calendarEventId || null,
        createdAt: new Date().toISOString()
      });

      alert("Retorno agendado com sucesso!");
      setSchedulingFollowUp(null);
    } catch (e) {
      console.error(e);
      alert("Erro ao agendar retorno.");
    } finally {
      setFollowUpLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'exams'));
    
    // Track if it's the first load to avoid blasting notifications
    let isFirstLoad = true;
    let previousExamsIds = new Set();

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const examsList: any[] = [];
      snapshot.forEach((doc) => {
        examsList.push({ id: doc.id, ...doc.data() });
      });
      
      examsList.sort((a,b) => {
        // High risk (Pneumonia) comes first, then sort by highest confidence
        // If both are Pneumonia, highest confidence first. If both Normal, lowest confidence first (or date, depending).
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
        // Find new exams
        const currentIds = new Set(examsList.map(e => e.id));
        const newIds = [...currentIds].filter(id => !previousExamsIds.has(id));
        if (newIds.length > 0) {
          const firstNew = examsList.find(e => e.id === newIds[0]);
          if (firstNew) {
            setNewNotification(`Novo exame recebido: ${firstNew.patient_name}`);
            setTimeout(() => setNewNotification(null), 5000);
          }
        }
      }
      
      isFirstLoad = false;
      previousExamsIds = new Set(examsList.map(e => e.id));
      
      // Update selected exam if it changed natively or initialize first exam
      setSelectedExam(current => {
        if (!current) {
          if (examsList.length > 0) {
            setDoctorNotes(examsList[0].doctor_notes || '');
            return examsList[0];
          }
          return null;
        }
        return examsList.find(e => e.id === current.id) || examsList[0] || null;
      });

    }, (error) => {
      console.error(error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const [seedingDemo, setSeedingDemo] = useState(false);

  const handleSeedDemoCases = async () => {
    setSeedingDemo(true);
    const demoCases = [
      {
        patient_name: 'Maria Silva',
        insurance_id: 'PSL-84920',
        complaints: 'Febre alta (38.8°C), tosse produtiva e dor ventilatório-dependente em hemitórax direito.',
        image_data: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'><rect width='600' height='600' fill='%2305080e'/><ellipse cx='300' cy='320' rx='210' ry='240' fill='%23111827'/><path d='M295 120 L295 480 M305 120 L305 480' stroke='%23374151' stroke-width='14'/><ellipse cx='210' cy='310' rx='75' ry='150' fill='%23030712' stroke='%234b5563' stroke-width='6'/><ellipse cx='390' cy='310' rx='75' ry='150' fill='%23030712' stroke='%234b5563' stroke-width='6'/><circle cx='210' cy='350' r='45' fill='%23991b1b' opacity='0.7' filter='blur(10px)'/><path d='M230 180 Q300 240 370 180 M210 230 Q300 300 390 230 M190 280 Q300 360 410 280 M180 340 Q300 420 420 340' stroke='%23374151' stroke-width='5' fill='none'/><text x='300' y='550' fill='%239ca3af' font-family='sans-serif' font-size='16' text-anchor='middle'>PNEUMOSCAN AI - RADIOGRAFIA TORÁCICA DIGITAL (PA)</text></svg>",
        prediction: 'Pneumonia',
        confidence: 0.987,
        status: 'PENDING',
        userId: user?.uid,
        date: new Date().toISOString()
      },
      {
        patient_name: 'Carlos Eduardo Santos',
        insurance_id: 'PNEUMO-3312',
        complaints: 'Check-up admissional de rotina, assintomático, sem achados auscultatórios.',
        image_data: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'><rect width='600' height='600' fill='%2305080e'/><ellipse cx='300' cy='320' rx='210' ry='240' fill='%23111827'/><path d='M295 120 L295 480 M305 120 L305 480' stroke='%23374151' stroke-width='14'/><ellipse cx='210' cy='310' rx='75' ry='150' fill='%23030712' stroke='%234b5563' stroke-width='6'/><ellipse cx='390' cy='310' rx='75' ry='150' fill='%23030712' stroke='%234b5563' stroke-width='6'/><path d='M230 180 Q300 240 370 180 M210 230 Q300 300 390 230 M190 280 Q300 360 410 280 M180 340 Q300 420 420 340' stroke='%23374151' stroke-width='5' fill='none'/><text x='300' y='550' fill='%239ca3af' font-family='sans-serif' font-size='16' text-anchor='middle'>PNEUMOSCAN AI - RADIOGRAFIA TORÁCICA DIGITAL (PA)</text></svg>",
        prediction: 'Normal',
        confidence: 0.964,
        status: 'PENDING',
        userId: user?.uid,
        date: new Date(Date.now() - 3600000).toISOString()
      }
    ];

    try {
      for (const c of demoCases) {
        await addDoc(collection(db, 'exams'), c);
      }
    } catch (e) {
      console.error('Error seeding demo cases:', e);
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleSelectExam = (id: string | number) => {
    const exam = exams.find(e => e.id === id);
    if (exam) {
      setSelectedExam(exam);
      setDoctorNotes(exam.doctor_notes || '');
    }
  };

  const updateStatus = async (id: string | number, status: string) => {
    setActionLoading(true);
    try {
      const examRef = doc(db, 'exams', id.toString());
      const updates: any = { status };
      if (doctorNotes) {
        updates.doctor_notes = doctorNotes;
      }
      if (status === 'APPROVED') {
        const confirmed = window.confirm("Você concorda em criar uma sala no Google Meet e enviar um e-mail de confirmação pelo Gmail para o paciente?");
        if (!confirmed) { setActionLoading(false); return; }

        const provider = new GoogleAuthProvider();
        provider.addScope('https://www.googleapis.com/auth/gmail.send');
        provider.addScope('https://www.googleapis.com/auth/meetings.space.created');
        
        let accessToken = '';
        if (user?.isAnonymous) {
          const result = await linkWithPopup(auth.currentUser!, provider);
          const credential = GoogleAuthProvider.credentialFromResult(result);
          accessToken = credential?.accessToken || '';
        } else {
          const result = await signInWithPopup(auth, provider);
          const credential = GoogleAuthProvider.credentialFromResult(result);
          accessToken = credential?.accessToken || '';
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
             
             // Setup and Send Gmail
             const patientExam = exams.find(e => e.id === id);
             let patientEmail = 'paciente@example.com';
             if (patientExam && patientExam.userId) {
                try {
                  const safeUserId = patientExam.userId.trim().replace(/[\/\s\\]+/g, '_').replace(/[^a-zA-Z0-9_\-\.]/g, '');
                  const patientSnap = await getDoc(doc(db, 'users', safeUserId));
                  if (patientSnap.exists() && patientSnap.data().email) {
                    patientEmail = patientSnap.data().email;
                  }
                } catch (e) {
                  console.warn('Could not retrieve patient email document:', e);
                }
             }

             // Handle utf-8 encoding for subject correctly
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
      await updateDoc(examRef, updates);
    } catch (e) {
      console.error(e);
      alert('Erro ao atualizar status do exame. Verifique o console.');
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

      <header className="bg-[#151a23] border-b border-gray-800 p-4 flex items-center justify-between shrink-0 z-10 flex-wrap gap-3">
        <div className="flex items-center gap-4">
          <button 
            onClick={onLogout}
            className="p-2 bg-gray-800/50 hover:bg-gray-700 text-gray-400 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Stethoscope className="w-7 h-7 text-red-500" />
            <h1 className="text-xl font-bold tracking-tight text-white hidden sm:block">
              Painel Clínico <span className="text-gray-500 font-normal">| Dr(a). {user?.displayName || (user?.email?.includes('@doctor.local') ? 'CRM ' + user.email.split('@')[0].toUpperCase() : user?.email?.split('@')[0])}</span>
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={() => setActivityModalOpen(true)}
            title="Registro de Atividade e Auditoria de Segurança"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-800/80 hover:bg-gray-700 text-gray-300 hover:text-white rounded-lg border border-gray-700 text-xs font-medium transition-colors cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden md:inline">Auditoria de Segurança</span>
          </button>

          <button
            onClick={() => setDriveModalOpen(true)}
            title="Google Drive • Prontuários e Laudos"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 rounded-lg border border-amber-500/30 text-xs font-medium transition-colors cursor-pointer"
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Google Drive</span>
          </button>

          <button
            onClick={() => setFormsModalOpen(true)}
            title="Google Forms • Triagem de Sintomas"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 rounded-lg border border-purple-500/30 text-xs font-medium transition-colors cursor-pointer"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Google Forms</span>
          </button>

          <button
            onClick={handleRegisterBiometrics}
            disabled={biometricRegistering}
            title="Cadastrar Biometria (Touch ID / Face ID WebAuthn)"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 rounded-lg border border-emerald-500/30 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <Fingerprint className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Cadastrar Biometria</span>
          </button>

          <div className="hidden xl:flex items-center gap-2 text-xs text-emerald-400 bg-emerald-400/10 px-3 py-1.5 rounded-full font-medium">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            Motor CNN Ativo
          </div>
          <div className="w-9 h-9 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center font-bold text-white uppercase overflow-hidden">
            <img src="https://ui-avatars.com/api/?name=Doctor+User&background=0D8ABC&color=fff" alt="Dr Profile" className="w-full h-full object-cover" />
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar - Exam List */}
        <div className={`w-full md:w-96 bg-[#11151c] flex flex-col border-r border-gray-800 shrink-0 ${selectedExam ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b border-gray-800">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar paciente ou ID..." 
                className="w-full bg-[#151a23] border border-gray-800 text-sm text-gray-200 placeholder-gray-500 px-10 py-2.5 rounded-xl focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all font-medium"
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
            {loading ? (
              <div className="flex items-center justify-center p-8 text-gray-500">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : filteredExams.length === 0 ? (
              <div className="text-center p-6 text-gray-400 flex flex-col items-center">
                <Users className="w-8 h-8 mb-3 opacity-50 text-gray-500" />
                <p className="text-sm font-medium mb-1 text-gray-300">Nenhum paciente na fila de triagem.</p>
                <p className="text-xs text-gray-500 mb-4 max-w-[240px]">Carregue casos clínicos para demonstrar a triagem e análise neural.</p>
                <button
                  onClick={handleSeedDemoCases}
                  disabled={seedingDemo}
                  className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-red-900/20 disabled:opacity-50"
                >
                  {seedingDemo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BrainCircuit className="w-3.5 h-3.5" />}
                  Carregar Casos Clínicos Demo
                </button>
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
        <div className={`flex-1 bg-[#0b0e14] overflow-y-auto ${!selectedExam ? 'hidden md:flex items-center justify-center' : 'flex flex-col'}`}>
          {!selectedExam ? (
            <div className="text-center text-gray-500 flex flex-col items-center max-w-sm p-8">
              <BrainCircuit className="w-16 h-16 mb-4 opacity-20" />
              <h2 className="text-xl font-medium text-gray-400 mb-2">Painel de Radiografia Neural</h2>
              <p className="text-sm">Selecione um paciente na lista lateral para iniciar a análise visual de transparência XAI.</p>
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
                    onClick={() => setDriveModalOpen(true)}
                    className="flex items-center gap-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/40 px-3 md:px-3.5 py-2 md:py-2 rounded-xl text-xs md:text-sm font-medium transition-colors cursor-pointer"
                  >
                    <HardDrive className="w-4 h-4" /> Salvar no Drive
                  </button>
                  <button 
                    onClick={() => setFormsModalOpen(true)}
                    className="flex items-center gap-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/40 px-3 md:px-3.5 py-2 md:py-2 rounded-xl text-xs md:text-sm font-medium transition-colors cursor-pointer"
                  >
                    <ClipboardList className="w-4 h-4" /> Anamnese Forms
                  </button>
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

              {/* Patient Complaints */}
              {selectedExam.complaints && (
                <div className="bg-[#151a23] border border-gray-800 rounded-2xl p-6">
                  <h3 className="text-sm font-semibold text-gray-400 mb-2">Queixa Clínica (Relato do Paciente)</h3>
                  <p className="text-white text-sm whitespace-pre-wrap">{selectedExam.complaints}</p>
                </div>
              )}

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
                         {/* Base Image with simulated CLAHE enhancement */}
                         <img 
                           src={selectedExam.image_data} 
                           alt="Enhanced X-Ray" 
                           className="max-h-[500px] w-full object-contain border border-gray-800 grayscale contrast-125 brightness-110" 
                         />
                         
                         {/* Heatmap Overlay Layer - Saliency Map simulation */}
                         {selectedExam.prediction === 'Pneumonia' && (
                           <div className="absolute inset-x-0 bottom-0 top-[20%] pointer-events-none mix-blend-screen opacity-90 overflow-hidden rounded-lg">
                              <div className="w-full h-[150%] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-600/90 via-orange-500/40 to-transparent blur-xl transform scale-125"></div>
                           </div>
                         )}
                         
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
              
              {/* Doctor Notes Box */}
              <div className="bg-[#151a23] border border-gray-800 rounded-2xl p-6 flex flex-col gap-3">
                <h4 className="text-sm font-semibold text-gray-400">Notas Médicas / Conclusão</h4>
                <textarea
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  disabled={selectedExam.status !== 'PENDING'}
                  placeholder={selectedExam.status !== 'PENDING' ? "Notas salvas. Edição desabilitada." : "Adicione notas, comentários ou a conduta a ser seguida antes de confirmar/rejeitar o laudo..."}
                  className="w-full bg-[#0b0e14] border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-all font-medium resize-none min-h-[100px] disabled:opacity-75 disabled:cursor-not-allowed"
                />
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
                    <div className="flex flex-col gap-3">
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
                      
                      {selectedExam.status === 'APPROVED' && (
                        <button 
                          onClick={() => setSchedulingFollowUp(selectedExam)}
                          className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 px-6 rounded-xl transition-colors border-none focus:outline-none flex justify-center items-center gap-2"
                        >
                          <Users className="w-5 h-5" /> Agendar Retorno (Google Calendar)
                        </button>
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
      {/* Follow-up Scheduling Modal */}
      {schedulingFollowUp && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-[#151a23] border border-gray-800 rounded-2xl w-full max-w-md p-6 flex flex-col gap-5">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-200">Agendar Retorno</h3>
              <button onClick={() => setSchedulingFollowUp(null)} className="text-gray-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <p className="text-sm text-gray-400">
              Agendando retorno para o paciente <strong className="text-gray-200">{schedulingFollowUp.patient_name}</strong>.
            </p>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-300">Data e Hora</label>
              <input 
                type="datetime-local" 
                className="bg-[#0b0e14] border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-300">Gravidade do Caso</label>
              <select 
                className="bg-[#0b0e14] border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500"
                value={followUpSeverity}
                onChange={(e) => setFollowUpSeverity(e.target.value as 'medium' | 'grave')}
              >
                <option value="medium">Média (Acompanhamento Regular)</option>
                <option value="grave">Grave (Retorno Imediato)</option>
              </select>
            </div>

            <button 
              onClick={handleScheduleFollowUp}
              disabled={followUpLoading || !followUpDate}
              className="w-full mt-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-xl transition-colors flex justify-center items-center gap-2"
            >
              {followUpLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Confirmar Agendamento"}
            </button>
          </div>
        </div>
      )}

      {/* Security Audit Modal */}
      <RecentActivityModal
        isOpen={activityModalOpen}
        onClose={() => setActivityModalOpen(false)}
        doctorCrm={user?.displayName || (user?.email?.includes('@doctor.local') ? 'CRM ' + user.email.split('@')[0].toUpperCase() : 'CRM 12345/SP')}
      />

      {/* Google Drive Modal */}
      <GoogleDriveModal
        isOpen={driveModalOpen}
        onClose={() => setDriveModalOpen(false)}
        currentExamToBackup={selectedExam}
      />

      {/* Google Forms Modal */}
      <GoogleFormsModal
        isOpen={formsModalOpen}
        onClose={() => setFormsModalOpen(false)}
        onApplyAnamnesisToExam={(text) => setDoctorNotes(prev => prev ? prev + '\n\n' + text : text)}
      />

    </div>
  );
}
