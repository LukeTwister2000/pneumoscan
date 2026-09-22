import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, 
  PlusCircle, 
  RefreshCw, 
  ExternalLink, 
  X, 
  CheckCircle2, 
  Clock, 
  User, 
  FileCheck2, 
  Loader2,
  Sparkles,
  Link2
} from 'lucide-react';
import { FormsAnamnesis } from '../types';
import { 
  createGoogleScreeningForm, 
  fetchFormsAnamnesisResponses 
} from '../services/googleWorkspace';

interface GoogleFormsModalProps {
  isOpen: boolean;
  onClose: () => void;
  googleAccessToken?: string | null;
  onApplyAnamnesisToExam?: (anamnesisText: string) => void;
}

export function GoogleFormsModal({
  isOpen,
  onClose,
  googleAccessToken,
  onApplyAnamnesisToExam
}: GoogleFormsModalProps) {
  const [anamnesisList, setAnamnesisList] = useState<FormsAnamnesis[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingForm, setCreatingForm] = useState(false);
  const [createdFormUrl, setCreatedFormUrl] = useState<string | null>(null);
  const [selectedAnamnesis, setSelectedAnamnesis] = useState<FormsAnamnesis | null>(null);
  const [appliedNotice, setAppliedNotice] = useState(false);

  const loadResponses = async () => {
    setLoading(true);
    try {
      const data = await fetchFormsAnamnesisResponses(googleAccessToken || null, 'forms_pneumo_01');
      setAnamnesisList(data);
      if (data.length > 0) setSelectedAnamnesis(data[0]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadResponses();
      setAppliedNotice(false);
    }
  }, [isOpen, googleAccessToken]);

  const handleCreateNewForm = async () => {
    setCreatingForm(true);
    try {
      const res = await createGoogleScreeningForm(
        googleAccessToken || null,
        'Triagem Respiratória e Anamnese - PneumoScan'
      );
      if (res.success) {
        setCreatedFormUrl(res.responderUri || res.formUrl);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCreatingForm(false);
    }
  };

  const handleApplyToExam = (item: FormsAnamnesis) => {
    if (!onApplyAnamnesisToExam) return;
    const summary = item.responses
      .map(r => `• ${r.question}: ${r.answer}`)
      .join('\n');
    const fullText = `[Anamnese Google Forms - ${item.patientName || 'Paciente'} (${new Date(item.submittedAt).toLocaleDateString('pt-BR')}]:\n${summary}`;
    onApplyAnamnesisToExam(fullText);
    setAppliedNotice(true);
    setTimeout(() => setAppliedNotice(false), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121620] border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-[#151a24]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Google Forms • Triagem e Anamnese</span>
                <span className="text-[11px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-full font-medium">
                  Forms API
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Coleta automatizada de sintomas respiratórios do paciente integrada ao prontuário médico
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white bg-gray-800/60 hover:bg-gray-800 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Controls */}
        <div className="p-4 bg-[#0d1117] border-b border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCreateNewForm}
              disabled={creatingForm}
              className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-purple-900/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {creatingForm ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
              <span>Criar Formulário no Google Forms</span>
            </button>
            <button
              onClick={loadResponses}
              className="px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sincronizar Respostas</span>
            </button>
          </div>

          {createdFormUrl && (
            <div className="flex items-center gap-2 text-xs bg-purple-500/10 border border-purple-500/30 px-3 py-1.5 rounded-xl text-purple-300">
              <Link2 className="w-3.5 h-3.5 text-purple-400" />
              <span>Link de Envio:</span>
              <a 
                href={createdFormUrl} 
                target="_blank" 
                rel="noreferrer" 
                className="underline font-mono text-purple-200 hover:text-white flex items-center gap-1"
              >
                Abrir Formulário <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>

        {appliedNotice && (
          <div className="mx-4 mt-3 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-xs text-emerald-400 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Respostas da anamnese foram incorporadas com sucesso às notas do laudo médico!</span>
          </div>
        )}

        {/* Content Split: Left List of Responses, Right Detailed Anamnesis */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-800">
          {/* Left Column: Form Submissions */}
          <div className="p-3 overflow-y-auto space-y-2 bg-[#0e121a]">
            <div className="text-[11px] font-semibold text-gray-400 px-2 uppercase tracking-wider mb-1">
              Respostas Recebidas ({anamnesisList.length})
            </div>
            {loading ? (
              <div className="py-12 text-center text-gray-400">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-purple-400" />
                <p className="text-xs">Buscando questionários...</p>
              </div>
            ) : (
              anamnesisList.map(item => (
                <div
                  key={item.id}
                  onClick={() => setSelectedAnamnesis(item)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    selectedAnamnesis?.id === item.id
                      ? 'bg-purple-600/15 border-purple-500/50 text-white'
                      : 'bg-[#151a24] hover:bg-[#18202d] border-gray-800 text-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-purple-400" />
                      {item.patientName}
                    </span>
                    <span className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(item.submittedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 line-clamp-1">{item.title}</p>
                </div>
              ))
            )}
          </div>

          {/* Right Column: Selected Anamnesis Details */}
          <div className="md:col-span-2 p-5 overflow-y-auto bg-[#121620] flex flex-col justify-between">
            {selectedAnamnesis ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-emerald-400" />
                      Anamnese: {selectedAnamnesis.patientName}
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Enviado em {new Date(selectedAnamnesis.submittedAt).toLocaleString('pt-BR')}
                    </p>
                  </div>

                  {onApplyAnamnesisToExam && (
                    <button
                      onClick={() => handleApplyToExam(selectedAnamnesis)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-all shadow-md shadow-emerald-900/30 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Inserir no Laudo</span>
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {selectedAnamnesis.responses.map((resp, i) => (
                    <div key={i} className="bg-gray-900/50 border border-gray-800 rounded-xl p-3">
                      <div className="text-xs font-semibold text-gray-300 mb-1">
                        {i + 1}. {resp.question}
                      </div>
                      <div className="text-xs font-medium text-emerald-400 pl-2 border-l-2 border-emerald-500/50">
                        {resp.answer}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-gray-500">
                <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Selecione uma anamnese para visualizar as respostas.</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-gray-800 bg-[#0d1117] flex items-center justify-between text-xs text-gray-400">
          <span>Google Forms API v1 • Sincronização em Tempo Real</span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs transition-colors"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
