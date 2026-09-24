import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Send, 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  FileText, 
  Video, 
  ClipboardList, 
  Loader2, 
  Sparkles, 
  ShieldCheck,
  ExternalLink
} from 'lucide-react';
import { GmailEmailDraft, Exam, TeleconsultationSession } from '../types';
import { sendMedicalEmailViaGmail } from '../services/googleWorkspace';

interface GmailMedicalModalProps {
  isOpen: boolean;
  onClose: () => void;
  googleAccessToken?: string | null;
  initialDraft?: Partial<GmailEmailDraft>;
  currentExam?: Exam | null;
  initialMeetSession?: TeleconsultationSession | null;
}

export function GmailMedicalModal({
  isOpen,
  onClose,
  googleAccessToken,
  initialDraft,
  currentExam,
  initialMeetSession
}: GmailMedicalModalProps) {
  const [recipient, setRecipient] = useState('');
  const [patientName, setPatientName] = useState('');
  const [subject, setSubject] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [meetLink, setMeetLink] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [category, setCategory] = useState<GmailEmailDraft['category']>('LAUDO_CLINICO');

  const [sending, setSending] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  // Load history from localStorage
  const loadHistory = () => {
    const saved = JSON.parse(localStorage.getItem('pneumoscan_sent_emails') || '[]');
    setHistory(saved);
  };

  useEffect(() => {
    if (isOpen) {
      loadHistory();
      setSuccessMessage(null);
      setShowConfirmDialog(false);

      if (initialMeetSession) {
        setCategory('CONVITE_TELECONSULTA_MEET');
        setPatientName(initialMeetSession.patientName);
        setRecipient(initialMeetSession.patientEmail || '');
        setMeetLink(initialMeetSession.meetingUri);
        setSubject(`Convite de Teleconsulta Médica Google Meet • ${initialMeetSession.patientName}`);
        setBodyText(
          `Olá ${initialMeetSession.patientName},\n\nSua teleconsulta pneumológica foi agendada com o Dr. Lucas Silveira (CRM 12345/SP).\n\n• Data e Horário: ${new Date(initialMeetSession.scheduledTime).toLocaleDateString('pt-BR')} às ${new Date(initialMeetSession.scheduledTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}\n• Duração: ${initialMeetSession.durationMinutes} minutos\n• Link de Acesso Google Meet: ${initialMeetSession.meetingUri}\n\nRecomendamos conectar-se 5 minutos antes em ambiente silencioso e com boa iluminação.\n\nAtenciosamente,\nCentro Clínico PneumoScan`
        );
      } else if (currentExam) {
        setCategory('LAUDO_CLINICO');
        setPatientName(currentExam.patient_name);
        setRecipient('');
        setMeetLink(currentExam.meet_link || '');
        setSubject(`Laudo Radiológico Digital PneumoScan • ${currentExam.patient_name}`);
        setBodyText(
          `Prezado(a) ${currentExam.patient_name},\n\nInformamos que o seu exame de Raios-X de Tórax realizado em ${currentExam.date} foi analisado e laudado.\n\n• Conclusão Diagnóstica: ${currentExam.prediction} (Confiança da IA: ${(currentExam.confidence * 100).toFixed(1)}%)\n• Parecer Médico: ${currentExam.doctor_notes || 'Quadro sob acompanhamento ambulatorial'}\n• Médico Responsável: Dr. Lucas Silveira (CRM 12345/SP)\n\nO laudo completo e imagens encontram-se disponíveis em seu Portal do Paciente.\n\nAtenciosamente,\nEquipe Médica PneumoScan`
        );
      } else if (initialDraft) {
        if (initialDraft.to) setRecipient(initialDraft.to);
        if (initialDraft.patientName) setPatientName(initialDraft.patientName);
        if (initialDraft.subject) setSubject(initialDraft.subject);
        if (initialDraft.bodyText) setBodyText(initialDraft.bodyText);
        if (initialDraft.meetLink) setMeetLink(initialDraft.meetLink);
        if (initialDraft.formUrl) setFormUrl(initialDraft.formUrl);
        if (initialDraft.category) setCategory(initialDraft.category);
      } else {
        setCategory('LAUDO_CLINICO');
        setPatientName('Maria Silva Santos');
        setRecipient('maria.santos@exemplo.com.br');
        setSubject('Laudo Radiológico Digital PneumoScan • Maria Silva Santos');
        setBodyText(
          `Prezada Maria Silva Santos,\n\nSeu laudo de Raios-X de Tórax foi assinado digitalmente e está disponível para visualização e download.\n\nAtenciosamente,\nDr. Lucas Silveira (CRM 12345/SP)`
        );
      }
    }
  }, [isOpen, initialDraft, currentExam, initialMeetSession]);

  const handleApplyTemplate = (type: GmailEmailDraft['category']) => {
    setCategory(type);
    if (type === 'CONVITE_TELECONSULTA_MEET') {
      const link = meetLink || 'https://meet.google.com/med-pneu-xai';
      setMeetLink(link);
      setSubject(`Convite de Teleconsulta no Google Meet • ${patientName || 'Paciente'}`);
      setBodyText(
        `Olá ${patientName || 'Paciente'},\n\nSua teleconsulta com o Dr. Lucas Silveira está confirmada.\n\nLink da sala Google Meet: ${link}\n\nPor favor, acesse o link no horário agendado com seu documento de identificação em mãos.\n\nAtenciosamente,\nPneumoScan Telemedicina`
      );
    } else if (type === 'FORMULARIO_HOSPITALAR') {
      const fUrl = formUrl || 'https://docs.google.com/forms/d/e/1FAIpQLScPneumoScanScreeningForm2026/viewform';
      setFormUrl(fUrl);
      setSubject(`Formulário Hospitalar de Triagem Respiratória • Pré-Consulta`);
      setBodyText(
        `Olá ${patientName || 'Paciente'},\n\nPara otimizar o seu atendimento médico, solicitamos o preenchimento prévio da Ficha Hospitalar de Anamnese e Triagem no Google Forms:\n\nLink do Formulário: ${fUrl}\n\nO preenchimento leva cerca de 3 minutos e permite que a equipe médica avalie detalhadamente seus sintomas respiratórios.\n\nAtenciosamente,\nPneumoScan`
      );
    } else if (type === 'LAUDO_CLINICO') {
      setSubject(`Laudo Radiológico Emitido com Parecer de IA • ${patientName || 'Paciente'}`);
      setBodyText(
        `Prezado(a) ${patientName || 'Paciente'},\n\nSeu laudo de Raios-X de Tórax foi concluído e assinado digitalmente pelo médico especialista.\n\nTodas as informações e o documento em PDF estão acessíveis no portal do paciente.\n\nAtenciosamente,\nDr. Lucas Silveira • CRM 12345/SP`
      );
    }
  };

  const handleRequestSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient.trim() || !subject.trim() || !bodyText.trim()) return;
    // Step 1: Open explicit confirmation dialog (MANDATORY per Workspace guidelines)
    setShowConfirmDialog(true);
  };

  const handleConfirmAndSend = async () => {
    setShowConfirmDialog(false);
    setSending(true);

    try {
      const draft: GmailEmailDraft = {
        to: recipient.trim(),
        patientName: patientName.trim() || 'Paciente',
        subject: subject.trim(),
        bodyText: bodyText.trim(),
        meetLink: meetLink.trim() || undefined,
        formUrl: formUrl.trim() || undefined,
        category
      };

      const result = await sendMedicalEmailViaGmail(googleAccessToken || null, draft);
      if (result.success) {
        loadHistory();
        setSuccessMessage(`E-mail institucional enviado via Gmail com sucesso para ${recipient}! (ID: ${result.messageId})`);
        setTimeout(() => setSuccessMessage(null), 5000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121620] border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-[#151a24]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Gmail • Comunicação Clínica Oficial</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 font-semibold uppercase">
                  Gmail API
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Envio direto de laudos radiológicos, links de salas Google Meet e formulários hospitalares aos pacientes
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

        {/* Success Alert */}
        {successMessage && (
          <div className="bg-emerald-950/80 border-b border-emerald-500/40 px-5 py-2.5 text-xs text-emerald-200 flex items-center gap-2 animate-in fade-in duration-150">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          
          {/* Presets Selector */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Modelos Rápidos Pré-configurados:</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleApplyTemplate('LAUDO_CLINICO')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  category === 'LAUDO_CLINICO'
                    ? 'bg-red-950/40 border-red-500/50 text-white'
                    : 'bg-[#151a24] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-gray-200'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-xs mb-1">
                  <FileText className="w-4 h-4 text-red-400" />
                  <span>Laudo Radiológico</span>
                </div>
                <p className="text-[11px] text-gray-400">Notificação de exame laudado com parecer e assinatura</p>
              </button>

              <button
                type="button"
                onClick={() => handleApplyTemplate('CONVITE_TELECONSULTA_MEET')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  category === 'CONVITE_TELECONSULTA_MEET'
                    ? 'bg-emerald-950/40 border-emerald-500/50 text-white'
                    : 'bg-[#151a24] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-gray-200'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-xs mb-1">
                  <Video className="w-4 h-4 text-emerald-400" />
                  <span>Convite Google Meet</span>
                </div>
                <p className="text-[11px] text-gray-400">Link direto de teleconsulta agendada</p>
              </button>

              <button
                type="button"
                onClick={() => handleApplyTemplate('FORMULARIO_HOSPITALAR')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  category === 'FORMULARIO_HOSPITALAR'
                    ? 'bg-purple-950/40 border-purple-500/50 text-white'
                    : 'bg-[#151a24] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-gray-200'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-xs mb-1">
                  <ClipboardList className="w-4 h-4 text-purple-400" />
                  <span>Ficha Google Forms</span>
                </div>
                <p className="text-[11px] text-gray-400">Link de triagem e anamnese pré-consulta</p>
              </button>
            </div>
          </div>

          {/* Email Compose Form */}
          <form onSubmit={handleRequestSend} className="bg-[#151a24] border border-gray-800 rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">E-mail do Destinatário (Paciente) *</label>
                <input
                  type="email"
                  required
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="paciente@exemplo.com.br"
                  className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Nome do Paciente</label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Nome do paciente"
                  className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">Assunto da Mensagem *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex: Laudo Radiológico Digital - PneumoScan"
                className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
              />
            </div>

            {/* Optional attachments / links */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Link da Sala Google Meet (Opcional)
                </label>
                <input
                  type="url"
                  value={meetLink}
                  onChange={(e) => setMeetLink(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Link da Ficha Google Forms (Opcional)
                </label>
                <input
                  type="url"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://docs.google.com/forms/..."
                  className="w-full bg-[#10141d] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">Corpo da Mensagem (Texto Oficial) *</label>
              <textarea
                rows={6}
                required
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full bg-[#10141d] border border-gray-700 rounded-lg p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500 font-mono leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-800">
              <span className="text-[11px] text-gray-500 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Assinatura eletrônica institucional e rodapé LGPD anexados automaticamente.</span>
              </span>

              <button
                type="submit"
                disabled={sending}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-lg shadow-red-950/40 cursor-pointer disabled:opacity-50"
              >
                {sending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processando Envio...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Revisar e Enviar via Gmail</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Sent History */}
          {history.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Histórico de E-mails Disparados ({history.length})</span>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {history.map((item) => (
                  <div key={item.id} className="bg-[#151a24] border border-gray-800/80 p-3 rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-white flex items-center gap-2">
                        <span>{item.subject}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">
                          Para: {item.to}
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {new Date(item.sentAt).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <span className="text-emerald-400 text-[11px] font-semibold">Enviado</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Explicit Confirmation Dialog (Mandatory per Workspace Skill for destructive/mutating operations) */}
        {showConfirmDialog && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="bg-[#171c28] border border-red-500/40 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 text-red-400">
                <AlertTriangle className="w-6 h-6" />
                <h3 className="text-base font-bold text-white">Confirmar Envio Oficial pelo Gmail</h3>
              </div>

              <div className="text-xs text-gray-300 space-y-2 bg-[#10141d] p-3.5 rounded-xl border border-gray-800">
                <p>
                  <strong>Destinatário:</strong> <span className="text-white">{recipient}</span>
                </p>
                <p>
                  <strong>Assunto:</strong> <span className="text-white">{subject}</span>
                </p>
                {meetLink && (
                  <p>
                    <strong>Sala Google Meet anexada:</strong> <span className="text-emerald-400">{meetLink}</span>
                  </p>
                )}
                {formUrl && (
                  <p>
                    <strong>Ficha Google Forms anexada:</strong> <span className="text-purple-400">{formUrl}</span>
                  </p>
                )}
                <p className="text-gray-400 pt-1 border-t border-gray-800">
                  Você está autorizando o PneumoScan a realizar o envio desta mensagem através da sua conta do Gmail com credenciais médicas.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmDialog(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAndSend}
                  className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold px-5 py-2.5 rounded-lg transition-colors cursor-pointer shadow-lg shadow-red-950/50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Confirmar e Enviar pelo Gmail</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="p-4 border-t border-gray-800 bg-[#151a24] flex items-center justify-between">
          <span className="text-xs text-gray-500">
            {googleAccessToken ? '🟢 Conta Gmail Ativa e Conectada' : '⚪ Modo Pré-visualização Integrada'}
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
