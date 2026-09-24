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
  Link2,
  Copy,
  Check,
  Building2,
  ShieldCheck,
  Send,
  Mail,
  ChevronRight,
  ListFilter
} from 'lucide-react';
import { FormsAnamnesis, HospitalFormTemplate } from '../types';
import { 
  HOSPITAL_FORM_PRESETS,
  listHospitalForms,
  createHospitalGoogleForm,
  fetchFormsAnamnesisResponses 
} from '../services/googleWorkspace';

interface GoogleFormsModalProps {
  isOpen: boolean;
  onClose: () => void;
  googleAccessToken?: string | null;
  onApplyAnamnesisToExam?: (anamnesisText: string) => void;
  onOpenGmailWithForm?: (formUrl: string, formTitle: string) => void;
}

export function GoogleFormsModal({
  isOpen,
  onClose,
  googleAccessToken,
  onApplyAnamnesisToExam,
  onOpenGmailWithForm
}: GoogleFormsModalProps) {
  const [activeTab, setActiveTab] = useState<'TEMPLATES' | 'RESPONSES'>('TEMPLATES');
  const [templates, setTemplates] = useState<HospitalFormTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<HospitalFormTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Responses state
  const [anamnesisList, setAnamnesisList] = useState<FormsAnamnesis[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(false);
  const [selectedAnamnesis, setSelectedAnamnesis] = useState<FormsAnamnesis | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadData = async () => {
    const forms = listHospitalForms();
    setTemplates(forms);
    if (forms.length > 0 && !selectedTemplate) {
      setSelectedTemplate(forms[0]);
    }

    setLoadingResponses(true);
    try {
      const responses = await fetchFormsAnamnesisResponses(
        googleAccessToken || null,
        forms[0]?.formId || 'hosp_form_anamnese_triagem'
      );
      setAnamnesisList(responses);
      if (responses.length > 0) setSelectedAnamnesis(responses[0]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingResponses(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, googleAccessToken]);

  const handlePublishToGoogleForms = async (tmpl: HospitalFormTemplate) => {
    setCreating(true);
    try {
      const res = await createHospitalGoogleForm(googleAccessToken || null, tmpl);
      if (res.success) {
        const updated = listHospitalForms();
        setTemplates(updated);
        setSelectedTemplate(updated.find(t => t.id === tmpl.id) || tmpl);
        setToastMessage(`Formulário "${tmpl.title}" publicado com sucesso no Google Forms!`);
        setTimeout(() => setToastMessage(null), 4000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCreating(false);
    }
  };

  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleApplyToExam = (item: FormsAnamnesis) => {
    if (!onApplyAnamnesisToExam) return;
    const summary = item.responses
      .map(r => `• ${r.question}: ${r.answer}`)
      .join('\n');
    const fullText = `[Triagem Google Forms - ${item.patientName || 'Paciente'} (${new Date(item.submittedAt).toLocaleDateString('pt-BR')}]:\n${summary}`;
    onApplyAnamnesisToExam(fullText);
    setToastMessage('Respostas de triagem vinculadas às notas médicas do exame!');
    setTimeout(() => setToastMessage(null), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121620] border border-gray-800 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-[#151a24]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Google Forms • Formulários Hospitalares Profissionais</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30 font-semibold uppercase">
                  Padrão Hospitalar AMB / CFM
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Desenvolva fichas de triagem, anamnese pré-consulta e termos de consentimento no Google Forms com sincronização em tempo real
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toast Alert */}
        {toastMessage && (
          <div className="bg-purple-950/80 border-b border-purple-500/40 px-5 py-2.5 text-xs text-purple-200 flex items-center gap-2 animate-in fade-in duration-150">
            <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Tab Selector */}
        <div className="flex border-b border-gray-800 bg-[#151a24]/60 px-5">
          <button
            onClick={() => setActiveTab('TEMPLATES')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'TEMPLATES'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Modelos Hospitalares & Criação ({templates.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('RESPONSES')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'RESPONSES'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Respostas Recebidas dos Pacientes ({anamnesisList.length})</span>
          </button>
        </div>

        {/* Tab 1: Templates & Creation */}
        {activeTab === 'TEMPLATES' && (
          <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* Left Column: Template Cards */}
            <div className="lg:col-span-5 space-y-3">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Protocolos Clínicos Hospitalares:
              </span>

              {templates.map((tmpl) => {
                const isSelected = selectedTemplate?.id === tmpl.id;
                return (
                  <div
                    key={tmpl.id}
                    onClick={() => setSelectedTemplate(tmpl)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all space-y-2.5 ${
                      isSelected 
                        ? 'bg-[#181d2a] border-purple-500/60 shadow-lg shadow-purple-950/20 ring-1 ring-purple-500/30'
                        : 'bg-[#151a24] border-gray-800 hover:border-gray-700 text-gray-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-white leading-snug">{tmpl.title}</h4>
                      {tmpl.isPublished && (
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold shrink-0">
                          Google Forms Ativo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 line-clamp-2">{tmpl.description}</p>
                    
                    <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1 border-t border-gray-800/80">
                      <span className="flex items-center gap-1 text-purple-400 font-medium">
                        <Building2 className="w-3 h-3" />
                        {tmpl.hospitalStandard.slice(0, 32)}...
                      </span>
                      <span>{tmpl.questions.length} perguntas</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Column: Template Detail, Structure & Publishing */}
            <div className="lg:col-span-7 bg-[#151a24] border border-gray-800 rounded-xl p-5 flex flex-col space-y-4">
              {selectedTemplate ? (
                <>
                  <div className="flex items-start justify-between gap-3 border-b border-gray-800 pb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20">
                          {selectedTemplate.category}
                        </span>
                        <span className="text-xs text-gray-500">
                          {selectedTemplate.hospitalStandard}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white">{selectedTemplate.title}</h3>
                      <p className="text-xs text-gray-300 mt-1">{selectedTemplate.description}</p>
                    </div>
                  </div>

                  {/* Links and Actions */}
                  <div className="bg-[#10141d] p-3.5 rounded-xl border border-gray-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-gray-300">
                        <span className="font-semibold text-white">Status no Google Forms: </span>
                        {selectedTemplate.responderUri ? (
                          <span className="text-emerald-400 font-medium">Publicado e pronto para envio</span>
                        ) : (
                          <span className="text-amber-400 font-medium">Disponível para publicação</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handlePublishToGoogleForms(selectedTemplate)}
                          disabled={creating}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shadow-md shadow-purple-950/40"
                        >
                          {creating ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Publicando no Google Forms...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>{selectedTemplate.isPublished ? 'Republicar no Google Forms' : 'Criar no Google Forms'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {selectedTemplate.responderUri && (
                      <div className="pt-2 border-t border-gray-800/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] text-gray-400 truncate max-w-sm">
                          <span className="text-gray-500">Link do Paciente:</span> {selectedTemplate.responderUri}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleCopyLink(selectedTemplate.responderUri!, selectedTemplate.id)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 text-xs text-gray-300 cursor-pointer"
                            title="Copiar link"
                          >
                            {copiedId === selectedTemplate.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span className="text-emerald-400">Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copiar Link</span>
                              </>
                            )}
                          </button>

                          {onOpenGmailWithForm && (
                            <button
                              onClick={() => onOpenGmailWithForm(selectedTemplate.responderUri!, selectedTemplate.title)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 text-xs font-semibold cursor-pointer"
                              title="Enviar convite por e-mail no Gmail"
                            >
                              <Mail className="w-3 h-3" />
                              <span>Enviar por Gmail</span>
                            </button>
                          )}

                          <a
                            href={selectedTemplate.responderUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 px-2.5 py-1 rounded bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs font-semibold"
                          >
                            <span>Preencher</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Questions Preview */}
                  <div className="flex-1 space-y-2">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                      Estrutura de Perguntas do Padrão Hospitalar ({selectedTemplate.questions.length}):
                    </span>

                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {selectedTemplate.questions.map((q, qIdx) => (
                        <div key={qIdx} className="bg-[#10141d] border border-gray-800/80 rounded-lg p-3 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-white">{q.title}</span>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">
                                {q.type}
                              </span>
                              {q.required && (
                                <span className="text-[10px] text-red-400 font-bold">*Obrigatória</span>
                              )}
                            </div>
                          </div>
                          {q.description && (
                            <p className="text-[11px] text-gray-400">{q.description}</p>
                          )}
                          {q.options && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {q.options.map((opt, oIdx) => (
                                <span key={oIdx} className="text-[10px] px-2 py-0.5 rounded bg-gray-800/60 text-gray-300 border border-gray-700/50">
                                  {opt}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-gray-500">
                  Selecione um protocolo hospitalar ao lado para visualizar os detalhes.
                </div>
              )}
            </div>

          </div>
        )}

        {/* Tab 2: Received Responses */}
        {activeTab === 'RESPONSES' && (
          <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* List of responses */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Triagens Concluídas ({anamnesisList.length})
                </span>
                <button
                  onClick={loadData}
                  className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingResponses ? 'animate-spin' : ''}`} />
                  <span>Atualizar</span>
                </button>
              </div>

              {anamnesisList.length === 0 ? (
                <div className="p-6 text-center bg-[#151a24] rounded-xl border border-gray-800 text-xs text-gray-400">
                  Nenhuma resposta recebida ainda no Google Forms.
                </div>
              ) : (
                anamnesisList.map((item) => {
                  const isSelected = selectedAnamnesis?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedAnamnesis(item)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all space-y-1 ${
                        isSelected
                          ? 'bg-[#181d2a] border-purple-500/60 ring-1 ring-purple-500/30'
                          : 'bg-[#151a24] border-gray-800 hover:border-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-purple-400" />
                          {item.patientName || 'Paciente'}
                        </span>
                        <span className="text-[10px] text-gray-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(item.submittedAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-400 truncate">{item.title}</p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Response Card Detail */}
            <div className="lg:col-span-7 bg-[#151a24] border border-gray-800 rounded-xl p-5 flex flex-col space-y-4">
              {selectedAnamnesis ? (
                <>
                  <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                    <div>
                      <h4 className="text-sm font-bold text-white">{selectedAnamnesis.patientName}</h4>
                      <p className="text-xs text-gray-400">
                        Enviado em {new Date(selectedAnamnesis.submittedAt).toLocaleString('pt-BR')} via Google Forms
                      </p>
                    </div>

                    {onApplyAnamnesisToExam && (
                      <button
                        onClick={() => handleApplyToExam(selectedAnamnesis)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-md shadow-purple-950/40"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>Vincular ao Laudo Clínico</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                    {selectedAnamnesis.responses.map((resp, rIdx) => (
                      <div key={rIdx} className="bg-[#10141d] p-3 rounded-lg border border-gray-800/80 space-y-1">
                        <span className="text-xs text-gray-400 font-medium block">{resp.question}</span>
                        <p className="text-xs text-white font-semibold">{resp.answer}</p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-gray-500">
                  Selecione uma resposta ao lado para visualizar os dados de triagem.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-[#151a24] flex items-center justify-between">
          <span className="text-xs text-gray-500">
            {googleAccessToken ? '🟢 Google Forms API Ativa' : '⚪ Modo de Demonstração Hospitalar'}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-white transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
}
