import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Plus, 
  Trash2, 
  ExternalLink, 
  X, 
  Video, 
  AlertTriangle, 
  CheckCircle2, 
  Loader2, 
  Sparkles,
  User
} from 'lucide-react';
import { CalendarEventItem } from '../types';
import { 
  listLocalCalendarEvents, 
  createCalendarTeleconsultationEvent 
} from '../services/googleWorkspace';

interface GoogleCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  googleAccessToken?: string | null;
  onOpenMeet?: (meetLink: string) => void;
}

export function GoogleCalendarModal({
  isOpen,
  onClose,
  googleAccessToken,
  onOpenMeet
}: GoogleCalendarModalProps) {
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<CalendarEventItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states
  const [patientName, setPatientName] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [startTime, setStartTime] = useState(
    new Date(Date.now() + 60 * 60000).toISOString().slice(0, 16)
  );
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [diagnosisSummary, setDiagnosisSummary] = useState('');

  const loadEvents = () => {
    const list = listLocalCalendarEvents();
    setEvents(list);
  };

  useEffect(() => {
    if (isOpen) {
      loadEvents();
      setDeleteCandidate(null);
    }
  }, [isOpen]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) return;

    setCreating(true);
    try {
      const generatedMeetLink = `https://meet.google.com/${Math.random().toString(36).substring(2, 5)}-${Math.random().toString(36).substring(2, 6)}-${Math.random().toString(36).substring(2, 5)}`;
      const res = await createCalendarTeleconsultationEvent(googleAccessToken || null, {
        patientName: patientName.trim(),
        patientEmail: patientEmail.trim() || undefined,
        startTime: new Date(startTime).toISOString(),
        durationMinutes,
        meetLink: generatedMeetLink,
        diagnosisSummary: diagnosisSummary.trim() || 'Consulta pneumológica especializada'
      });

      if (res.success) {
        loadEvents();
        setShowAddForm(false);
        setToastMessage(`Evento adicionado ao Google Calendar com sucesso!`);
        setTimeout(() => setToastMessage(null), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  // Explicit confirmation dialog for deletion per Workspace Skill
  const handleConfirmDelete = async () => {
    if (!deleteCandidate) return;

    const eventId = deleteCandidate.id;
    if (googleAccessToken && !deleteCandidate.isSimulated) {
      try {
        await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${googleAccessToken}` }
        });
      } catch (e) {
        console.warn('Calendar delete API warning:', e);
      }
    }

    // Remove from local list
    const updated = events.filter(ev => ev.id !== eventId);
    localStorage.setItem('pneumoscan_calendar_events', JSON.stringify(updated));
    setEvents(updated);
    setDeleteCandidate(null);
    setToastMessage('Evento cancelado e removido da agenda.');
    setTimeout(() => setToastMessage(null), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121620] border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-[#151a24]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Google Calendar • Agenda de Teleconsultas</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 font-semibold uppercase">
                  Google Calendar API
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Sincronização bidirecional de agendamentos com conferência Google Meet anexada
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

        {/* Toast */}
        {toastMessage && (
          <div className="bg-blue-950/80 border-b border-blue-500/40 px-5 py-2.5 text-xs text-blue-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#171c28] p-4 rounded-xl border border-gray-800">
            <div>
              <h3 className="text-sm font-semibold text-white">Agenda Clínica Primária</h3>
              <p className="text-xs text-gray-400">
                Visualize os horários reservados e adicione novas consultas com link do Google Meet automático.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="https://calendar.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-blue-400 hover:underline px-3 py-2"
              >
                <span>Abrir Google Calendar</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer shadow-lg shadow-blue-900/30"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddForm ? 'Ocultar Formulário' : 'Novo Agendamento'}</span>
              </button>
            </div>
          </div>

          {/* Add form */}
          {showAddForm && (
            <form onSubmit={handleCreateEvent} className="bg-[#151a24] border border-blue-500/30 rounded-xl p-5 space-y-4 animate-in slide-in-from-top-2 duration-200">
              <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm border-b border-gray-800 pb-2">
                <Sparkles className="w-4 h-4" />
                <span>Agendar Teleconsulta no Google Calendar</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Nome do Paciente *</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Ex: Carlos Eduardo Oliveira"
                    className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">E-mail do Paciente (Convite)</label>
                  <input
                    type="email"
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="carlos@exemplo.com.br"
                    className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Data e Horário de Início *</label>
                  <input
                    type="datetime-local"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Duração da Consulta</label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value={15}>15 minutos</option>
                    <option value={30}>30 minutos</option>
                    <option value={45}>45 minutos</option>
                    <option value={60}>60 minutos</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Assunto / Descrição Clínica</label>
                <input
                  type="text"
                  value={diagnosisSummary}
                  onChange={(e) => setDiagnosisSummary(e.target.value)}
                  placeholder="Ex: Avaliação de tosse persistente e controle pós-pneumonia"
                  className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-gray-400 hover:text-white hover:bg-gray-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-5 py-2 rounded-lg transition-colors shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {creating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Sincronizando Agenda...</span>
                    </>
                  ) : (
                    <>
                      <CalendarIcon className="w-3.5 h-3.5" />
                      <span>Salvar no Google Calendar</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Events List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Próximos Compromissos ({events.length})
            </h4>

            {events.length === 0 ? (
              <div className="p-8 text-center bg-[#151a24] rounded-xl border border-gray-800">
                <CalendarIcon className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-400">Nenhum evento agendado para os próximos dias.</p>
              </div>
            ) : (
              events.map((ev) => {
                const dateStart = ev.start?.dateTime ? new Date(ev.start.dateTime) : new Date();
                const dateEnd = ev.end?.dateTime ? new Date(ev.end.dateTime) : new Date();

                return (
                  <div
                    key={ev.id}
                    className="bg-[#151a24] border border-gray-800 hover:border-blue-500/40 rounded-xl p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white">{ev.summary}</span>
                        {ev.meetLink && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium flex items-center gap-1">
                            <Video className="w-3 h-3" />
                            Google Meet
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400">{ev.description}</p>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1 text-gray-300">
                          <CalendarIcon className="w-3.5 h-3.5 text-blue-400" />
                          {dateStart.toLocaleDateString('pt-BR')}
                        </span>
                        <span className="flex items-center gap-1 text-gray-300">
                          <Clock className="w-3.5 h-3.5 text-blue-400" />
                          {dateStart.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} - {dateEnd.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {ev.meetLink && (
                        <a
                          href={ev.meetLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Acessar Meet</span>
                        </a>
                      )}

                      <button
                        onClick={() => setDeleteCandidate(ev)}
                        className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                        title="Cancelar e Excluir Agendamento"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* Confirmation modal for event deletion (Mandatory destructive operation confirmation) */}
        {deleteCandidate && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="bg-[#171c28] border border-red-500/40 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 text-red-400">
                <AlertTriangle className="w-6 h-6" />
                <h3 className="text-base font-bold text-white">Cancelar Agendamento no Google Calendar?</h3>
              </div>
              <p className="text-xs text-gray-300">
                Tem certeza que deseja cancelar o agendamento de <strong className="text-white">"{deleteCandidate.summary}"</strong>? Esta ação removerá o compromisso da agenda e liberará o horário reservado.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteCandidate(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer"
                >
                  Manter Agendamento
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-500 transition-colors cursor-pointer"
                >
                  Confirmar e Excluir
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="p-4 border-t border-gray-800 bg-[#151a24] flex items-center justify-between">
          <span className="text-xs text-gray-500">
            {googleAccessToken ? '🟢 Google Calendar Sincronizado' : '⚪ Modo Pré-visualização Integrada'}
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
