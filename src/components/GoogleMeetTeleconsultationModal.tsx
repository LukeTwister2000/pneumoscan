import React, { useState, useEffect } from 'react';
import { 
  Video, 
  Plus, 
  Calendar, 
  Clock, 
  ExternalLink, 
  Copy, 
  Check, 
  X, 
  Mail, 
  Sparkles, 
  ShieldCheck, 
  Stethoscope, 
  CheckCircle2, 
  Loader2,
  Users
} from 'lucide-react';
import { TeleconsultationSession, Exam } from '../types';
import { 
  createGoogleMeetTeleconsultation, 
  listLocalMeetTeleconsultations, 
  createCalendarTeleconsultationEvent 
} from '../services/googleWorkspace';
import { db } from '../firebase';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';

interface GoogleMeetModalProps {
  isOpen: boolean;
  onClose: () => void;
  googleAccessToken?: string | null;
  onOpenGmailWithMeet?: (session: TeleconsultationSession) => void;
  selectedExam?: Exam | null;
}

export function GoogleMeetTeleconsultationModal({
  isOpen,
  onClose,
  googleAccessToken,
  onOpenGmailWithMeet,
  selectedExam
}: GoogleMeetModalProps) {
  const [sessions, setSessions] = useState<TeleconsultationSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // New consultation state
  const [patientName, setPatientName] = useState(selectedExam?.patient_name || '');
  const [patientEmail, setPatientEmail] = useState('');
  const [scheduledTime, setScheduledTime] = useState(
    new Date(Date.now() + 30 * 60000).toISOString().slice(0, 16)
  );
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [diagnosisSummary, setDiagnosisSummary] = useState(
    selectedExam ? `${selectedExam.prediction} (${(selectedExam.confidence * 100).toFixed(1)}%) - ${selectedExam.complaints || 'Sem queixas registradas'}` : ''
  );
  const [addToCalendar, setAddToCalendar] = useState(true);
  const [confirmDialog, setConfirmDialog] = useState<string | null>(null);

  const loadSessions = () => {
    const list = listLocalMeetTeleconsultations();
    setSessions(list);
  };

  useEffect(() => {
    if (isOpen) {
      loadSessions();
      if (selectedExam) {
        setPatientName(selectedExam.patient_name);
        setDiagnosisSummary(`${selectedExam.prediction} (${(selectedExam.confidence * 100).toFixed(1)}%)`);
        setShowCreateForm(true);
      }
    }
  }, [isOpen, selectedExam]);

  const handleCreateMeet = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!patientName.trim()) return;

    setCreating(true);
    try {
      const res = await createGoogleMeetTeleconsultation(googleAccessToken || null, {
        patientName,
        patientEmail: patientEmail.trim() || undefined,
        examId: selectedExam?.id,
        scheduledTime: new Date(scheduledTime).toISOString(),
        durationMinutes,
        diagnosisSummary
      });

      if (res.success) {
        // Optionally add to Google Calendar
        if (addToCalendar) {
          try {
            await createCalendarTeleconsultationEvent(googleAccessToken || null, {
              patientName,
              patientEmail: patientEmail.trim() || undefined,
              startTime: new Date(scheduledTime).toISOString(),
              durationMinutes,
              meetLink: res.session.meetingUri,
              diagnosisSummary
            });
          } catch (calErr) {
            console.warn('Calendar sync notice:', calErr);
          }
        }

        // If an exam is linked, update exam in Firestore with meet_link
        if (selectedExam?.id) {
          try {
            await updateDoc(doc(db, 'exams', selectedExam.id), {
              meet_link: res.session.meetingUri
            });
          } catch (e) {
            console.warn('Exam meet link update notice:', e);
          }
        }

        loadSessions();
        setShowCreateForm(false);
        setConfirmDialog(`Teleconsulta Google Meet gerada com sucesso para ${patientName}!`);
        setTimeout(() => setConfirmDialog(null), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121620] border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-[#151a24]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Google Meet • Teleconsultas Clínicas</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold uppercase">
                  CFM Res. 2.314/2022
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Atendimento remoto em alta definição com integração direta ao prontuário radiológico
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

        {/* Notification Toast */}
        {confirmDialog && (
          <div className="bg-emerald-950/80 border-b border-emerald-500/40 px-5 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{confirmDialog}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          
          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#171c28] p-4 rounded-xl border border-gray-800">
            <div>
              <h3 className="text-sm font-semibold text-white">Salas Google Meet Integradas</h3>
              <p className="text-xs text-gray-400">
                Gere uma sala individual criptografada e transmita o link para o paciente em tempo real.
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer shadow-lg shadow-emerald-900/30"
            >
              <Plus className="w-4 h-4" />
              <span>{showCreateForm ? 'Ver Lista de Consultas' : 'Agendar Nova Teleconsulta Google Meet'}</span>
            </button>
          </div>

          {/* Create Form Drawer */}
          {showCreateForm && (
            <form onSubmit={handleCreateMeet} className="bg-[#151a24] border border-emerald-500/30 rounded-xl p-5 space-y-4 animate-in slide-in-from-top-2 duration-200">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm border-b border-gray-800 pb-2">
                <Sparkles className="w-4 h-4" />
                <span>Configurar Sala Google Meet para Paciente</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Nome do Paciente *</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Ex: Maria Silva Santos"
                    className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">E-mail do Paciente (para envio Gmail)</label>
                  <input
                    type="email"
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="paciente@exemplo.com.br"
                    className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Horário Agendado *</label>
                  <input
                    type="datetime-local"
                    required
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Duração Estimada</label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value={15}>15 minutos (Retorno Rápido)</option>
                    <option value={30}>30 minutos (Consulta Padrão)</option>
                    <option value={45}>45 minutos (Anamnese Completa)</option>
                    <option value={60}>60 minutos (Caso Complexo)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Resumo Clínico / Queixas do Caso</label>
                <textarea
                  rows={2}
                  value={diagnosisSummary}
                  onChange={(e) => setDiagnosisSummary(e.target.value)}
                  placeholder="Ex: Pneumonia Lobar Inferior em tratamento antimicrobiano, reavaliação de dispneia..."
                  className="w-full bg-[#10141d] border border-gray-700 rounded-lg p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="addCalCheck"
                  checked={addToCalendar}
                  onChange={(e) => setAddToCalendar(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 bg-gray-900 border-gray-700 focus:ring-0 cursor-pointer"
                />
                <label htmlFor="addCalCheck" className="text-xs text-gray-300 cursor-pointer">
                  Sincronizar e criar evento automaticamente no <strong>Google Calendar</strong> com link do Meet anexado
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-gray-400 hover:text-white hover:bg-gray-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-5 py-2 rounded-lg transition-colors shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {creating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Provisionando Sala Google Meet...</span>
                    </>
                  ) : (
                    <>
                      <Video className="w-3.5 h-3.5" />
                      <span>Criar Sala e Ativar Teleconsulta</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Teleconsultation Sessions List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Teleconsultas Agendadas ({sessions.length})
            </h4>

            {sessions.length === 0 ? (
              <div className="p-8 text-center bg-[#151a24] rounded-xl border border-gray-800">
                <Video className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-400">Nenhuma teleconsulta agendada no momento.</p>
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="mt-3 text-xs text-emerald-400 hover:underline font-semibold"
                >
                  Clique aqui para agendar uma sala Google Meet
                </button>
              </div>
            ) : (
              sessions.map((sess) => {
                const dateObj = new Date(sess.scheduledTime);
                return (
                  <div
                    key={sess.id}
                    className="bg-[#151a24] border border-gray-800 hover:border-emerald-500/40 rounded-xl p-4 transition-all space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{sess.patientName}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                            {sess.status === 'SCHEDULED' ? 'Agendada' : sess.status}
                          </span>
                          {sess.isSimulated && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-400 font-mono">
                              Pronto para Uso
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-gray-500" />
                            {dateObj.toLocaleDateString('pt-BR')} às {dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-gray-500" />
                            {sess.durationMinutes} min
                          </span>
                          <span className="flex items-center gap-1">
                            <Stethoscope className="w-3.5 h-3.5 text-gray-500" />
                            {sess.doctorName}
                          </span>
                        </div>
                      </div>

                      {/* Room Code Badge */}
                      <div className="bg-[#10141d] border border-gray-700 px-3 py-1.5 rounded-lg flex items-center gap-2">
                        <span className="text-xs font-mono text-emerald-400 font-bold">{sess.meetingCode}</span>
                        <button
                          onClick={() => copyToClipboard(sess.meetingUri, sess.id)}
                          className="text-gray-400 hover:text-white transition-colors"
                          title="Copiar link da sala"
                        >
                          {copiedId === sess.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {sess.diagnosisSummary && (
                      <p className="text-xs text-gray-300 bg-[#10141d] p-2 rounded-lg border border-gray-800/80">
                        <strong>Foco Clínico:</strong> {sess.diagnosisSummary}
                      </p>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-800/60">
                      <div className="text-[11px] text-gray-400 truncate max-w-sm">
                        <span className="text-gray-500">Link Meet:</span> {sess.meetingUri}
                      </div>

                      <div className="flex items-center gap-2">
                        {onOpenGmailWithMeet && (
                          <button
                            onClick={() => onOpenGmailWithMeet(sess)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 text-xs font-semibold transition-colors cursor-pointer"
                            title="Enviar convite por e-mail com Gmail"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Enviar por Gmail</span>
                          </button>
                        )}

                        <a
                          href={sess.meetingUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-sm shadow-emerald-950/40"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Entrar no Google Meet</span>
                          <ExternalLink className="w-3 h-3 ml-0.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Legal / CFM Telemedicine Disclaimer */}
          <div className="bg-[#151a24] border border-gray-800 rounded-xl p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-gray-400 space-y-1">
              <p className="text-gray-200 font-semibold">Resolução CFM nº 2.314/2022 • Telemedicina Ética & Segura</p>
              <p>
                As teleconsultas realizadas via Google Meet são gravadas apenas mediante consentimento expresso de ambas as partes. Todo atendimento clínico à distância deve ser devidamente registrado em prontuário eletrônico com registro do horário de início e fim.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-gray-800 bg-[#151a24] flex items-center justify-between">
          <span className="text-xs text-gray-500">
            {googleAccessToken ? '🟢 Conectado ao Google Workspace' : '⚪ Modo Pré-visualização Integrada'}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-white transition-colors"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
}
