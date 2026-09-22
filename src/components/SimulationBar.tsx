import React, { useState } from 'react';
import { 
  Wand2, 
  Stethoscope, 
  UserRound, 
  AlertTriangle, 
  Fingerprint, 
  HardDrive, 
  ClipboardList, 
  FileUp, 
  ChevronDown, 
  ChevronUp, 
  Sparkles, 
  Check, 
  Activity,
  Video,
  FileCheck
} from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { logSecurityActivity, getDeviceMetadata } from '../services/securityAudit';

interface SimulationBarProps {
  currentRole: 'doctor' | 'patient' | null;
  onSwitchRole: (role: 'doctor' | 'patient') => void;
  onExamCreated?: () => void;
}

export function SimulationBar({ currentRole, onSwitchRole, onExamCreated }: SimulationBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'doctor' | 'patient'>('doctor');
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  // 1. Doctor Simulation: Inject Pneumonia Case
  const handleSimulateBacterialCase = async () => {
    try {
      const newExam = {
        patient_name: 'Simulação: João Mendes da Silva',
        insurance_id: 'UNIMED-884920',
        complaints: 'Febre alta (39.1°C), tosse produtiva mucopurulenta há 4 dias, dor pleurítica à direita e dispneia (SpO2 89%).',
        prediction: 'Pneumonia Bacteriana Aguda (Lobo Inferior Direito)',
        confidence: 0.964,
        status: 'PENDING',
        date: new Date().toLocaleDateString('pt-BR'),
        created_at: new Date().toISOString(),
        image_data: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80',
        doctor_notes: 'Paciente necessita de avaliação urgente para antibioticoterapia e suporte oxigenatório.'
      };

      await addDoc(collection(db, 'exams'), newExam);
      if (onExamCreated) onExamCreated();
      showToast('Caso grave de Pneumonia Bacteriana gerado com sucesso no painel médico!');
    } catch (e) {
      console.error(e);
      showToast('Erro ao criar caso no Firestore.');
    }
  };

  const handleSimulateViralCase = async () => {
    try {
      const newExam = {
        patient_name: 'Simulação: Ana Beatriz Rocha',
        insurance_id: 'BRADESCO-492104',
        complaints: 'Tosse seca persistente, mialgia, cefaleia e perda de olfato há 6 dias. Padrão intersticial em vidro fosco.',
        prediction: 'Pneumonia Viral / COVID-19 (Vidro Fosco Bilateral)',
        confidence: 0.918,
        status: 'PENDING',
        date: new Date().toLocaleDateString('pt-BR'),
        created_at: new Date().toISOString(),
        image_data: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80',
        doctor_notes: 'Monitorar saturação periférica e isolamento respiratório preventivo.'
      };

      await addDoc(collection(db, 'exams'), newExam);
      if (onExamCreated) onExamCreated();
      showToast('Caso de Pneumonia Viral / COVID-19 adicionado à fila clínica!');
    } catch (e) {
      console.error(e);
    }
  };

  const handleSimulateNormalCase = async () => {
    try {
      const newExam = {
        patient_name: 'Simulação: Ricardo Albuquerque',
        insurance_id: 'AMIL-103984',
        complaints: 'Avaliação pré-operatória de rotina. Sem queixas respiratórias agudas.',
        prediction: 'Tórax Normal / Sem Consolidações Ativas',
        confidence: 0.985,
        status: 'PENDING',
        date: new Date().toLocaleDateString('pt-BR'),
        created_at: new Date().toISOString(),
        image_data: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=600&q=80',
        doctor_notes: 'Campos pleuropulmonares limpos e seios costofrênicos livres.'
      };

      await addDoc(collection(db, 'exams'), newExam);
      if (onExamCreated) onExamCreated();
      showToast('Caso de Controle Normal gerado com sucesso!');
    } catch (e) {
      console.error(e);
    }
  };

  // 2. Doctor Simulation: Brute-force / Failed login attempt
  const handleSimulateBruteForceAttack = async () => {
    const meta = getDeviceMetadata();
    await logSecurityActivity({
      eventType: 'LOGIN_FAILED',
      userRole: 'doctor',
      displayName: 'Ataque Bloqueado',
      crm: 'CRM 99999/XX',
      browser: 'Python-requests / BotNet',
      os: 'Kali Linux',
      deviceType: 'Desktop',
      ip: '198.51.100.77 (IP Suspeito - Blacklist Internacional)',
      status: 'FAILED',
      details: 'Alerta de Segurança: 5 tentativas consecutivas de força bruta com credenciais desconhecidas foram bloqueadas pelo WAF.'
    });
    showToast('Tentativa de invasão/falha registrada no Registro de Atividade!');
  };

  // 3. Patient Simulation: Upload exam
  const handleSimulatePatientUpload = async () => {
    try {
      const newExam = {
        patient_name: 'Paciente Simulado (Autoenvio)',
        insurance_id: 'SUS-77665544',
        complaints: 'Envio residencial de raio-x do tórax após encaminhamento da UBS.',
        prediction: 'Consolidação Base Direita (Suspeita Infecciosa)',
        confidence: 0.892,
        status: 'PENDING',
        date: new Date().toLocaleDateString('pt-BR'),
        created_at: new Date().toISOString(),
        image_data: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80'
      };

      await addDoc(collection(db, 'exams'), newExam);
      if (onExamCreated) onExamCreated();
      showToast('Paciente simulado enviou uma nova radiografia com sucesso!');
    } catch (e) {
      console.error(e);
    }
  };

  // 4. Patient Simulation: Forms Anamnesis
  const handleSimulateFormsSubmission = () => {
    showToast('Anamnese de sintomas respiratórios simulada e sincronizada via Google Forms!');
  };

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-2xl">
      {feedback && (
        <div className="mb-2 p-2.5 bg-emerald-500/90 text-white rounded-xl text-xs font-semibold shadow-xl backdrop-blur-md flex items-center justify-between animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-white shrink-0" />
            <span>{feedback}</span>
          </div>
        </div>
      )}

      <div className="bg-[#151a24]/95 border border-gray-700/80 rounded-2xl shadow-2xl backdrop-blur-md overflow-hidden transition-all">
        {/* Dock Header */}
        <div className="px-4 py-2.5 flex items-center justify-between border-b border-gray-800/60 bg-[#12161f]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
              <Wand2 className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-white flex items-center gap-2">
                Central de Simulação & Testes
                <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.2 rounded">
                  {currentRole === 'doctor' ? 'Ambiente Clínico' : 'Ambiente Paciente'}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Role Switcher */}
            <div className="flex items-center bg-gray-900 border border-gray-700/60 p-0.5 rounded-lg text-xs">
              <button
                onClick={() => onSwitchRole('doctor')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1 cursor-pointer ${
                  currentRole === 'doctor' ? 'bg-red-600 text-white shadow-sm' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Stethoscope className="w-3 h-3" />
                <span>Médico</span>
              </button>
              <button
                onClick={() => onSwitchRole('patient')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1 cursor-pointer ${
                  currentRole === 'patient' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-400 hover:text-white'
                }`}
              >
                <UserRound className="w-3 h-3" />
                <span>Paciente</span>
              </button>
            </div>

            <button
              onClick={() => setExpanded(!expanded)}
              className="p-1.5 text-gray-400 hover:text-white bg-gray-800/80 hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
              title={expanded ? 'Recolher Simulações' : 'Expandir Cenários de Teste'}
            >
              {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Expanded Controls Drawer */}
        {expanded && (
          <div className="p-4 space-y-4 animate-in fade-in duration-200">
            {/* Tab switch */}
            <div className="flex border-b border-gray-800">
              <button
                onClick={() => setActiveTab('doctor')}
                className={`pb-2 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'doctor'
                    ? 'border-red-500 text-red-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                Cenários do Médico
              </button>
              <button
                onClick={() => setActiveTab('patient')}
                className={`pb-2 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'patient'
                    ? 'border-blue-500 text-blue-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <UserRound className="w-3.5 h-3.5" />
                Cenários do Paciente
              </button>
            </div>

            {/* Doctor Simulator Scenarios */}
            {activeTab === 'doctor' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <button
                  onClick={handleSimulateBacterialCase}
                  className="p-2.5 bg-[#0f141d] hover:bg-[#151c28] border border-red-500/30 hover:border-red-500/60 rounded-xl text-left transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-red-400">
                      <Activity className="w-3.5 h-3.5" />
                      Pneumonia Bacteriana Grave
                    </span>
                    <span className="text-[10px] bg-red-500/20 text-red-300 px-1 rounded">Urgente</span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Gera exame com consolidação lobar, SpO2 89% e febre alta.
                  </p>
                </button>

                <button
                  onClick={handleSimulateViralCase}
                  className="p-2.5 bg-[#0f141d] hover:bg-[#151c28] border border-amber-500/30 hover:border-amber-500/60 rounded-xl text-left transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-amber-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      COVID-19 / Pneumonia Viral
                    </span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1 rounded">Isolamento</span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Gera caso com infiltrado bilateral em vidro fosco.
                  </p>
                </button>

                <button
                  onClick={handleSimulateNormalCase}
                  className="p-2.5 bg-[#0f141d] hover:bg-[#151c28] border border-emerald-500/30 hover:border-emerald-500/60 rounded-xl text-left transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-emerald-400">
                      <FileCheck className="w-3.5 h-3.5" />
                      Tórax Normal (Controle)
                    </span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1 rounded">Livre</span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Gera radiografia sem achados patológicos para laudo ágil.
                  </p>
                </button>

                <button
                  onClick={handleSimulateBruteForceAttack}
                  className="p-2.5 bg-[#0f141d] hover:bg-[#151c28] border border-purple-500/30 hover:border-purple-500/60 rounded-xl text-left transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-purple-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Auditoria: Simular Invasão / Falha
                    </span>
                    <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1 rounded">Segurança</span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Adiciona log de IP externo não autorizado e tentativa de força bruta.
                  </p>
                </button>
              </div>
            )}

            {/* Patient Simulator Scenarios */}
            {activeTab === 'patient' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <button
                  onClick={handleSimulatePatientUpload}
                  className="p-2.5 bg-[#0f141d] hover:bg-[#151c28] border border-blue-500/30 hover:border-blue-500/60 rounded-xl text-left transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-blue-400">
                      <FileUp className="w-3.5 h-3.5" />
                      Simular Paciente Enviando RX
                    </span>
                    <span className="text-[10px] bg-blue-500/20 text-blue-300 px-1 rounded">Portal</span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Simula upload imediato de radiografia residencial pelo paciente.
                  </p>
                </button>

                <button
                  onClick={handleSimulateFormsSubmission}
                  className="p-2.5 bg-[#0f141d] hover:bg-[#151c28] border border-purple-500/30 hover:border-purple-500/60 rounded-xl text-left transition-all cursor-pointer group"
                >
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-purple-400">
                      <ClipboardList className="w-3.5 h-3.5" />
                      Simular Envio de Sintomas (Forms)
                    </span>
                    <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1 rounded">Google</span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Preenche triagem de tosse, dispneia e saturação no Google Forms.
                  </p>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
