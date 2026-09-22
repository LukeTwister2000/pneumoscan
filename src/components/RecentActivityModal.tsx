import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  X, 
  Smartphone, 
  Monitor, 
  Tablet, 
  Clock, 
  Filter, 
  Download, 
  Fingerprint, 
  QrCode, 
  AlertTriangle,
  RefreshCw,
  Search,
  KeyRound,
  FileText
} from 'lucide-react';
import { ActivityLog } from '../types';
import { fetchRecentActivityLogs, logSecurityActivity, getDeviceMetadata } from '../services/securityAudit';

interface RecentActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  doctorCrm?: string;
}

export function RecentActivityModal({ isOpen, onClose, doctorCrm = 'CRM 12345/SP' }: RecentActivityModalProps) {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'ALL' | 'SUCCESS' | 'FAILED' | 'WEBAUTHN' | 'QR'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await fetchRecentActivityLogs(50);
      setLogs(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadLogs();
    }
  }, [isOpen]);

  const handleSimulateFailedLogin = async () => {
    const meta = getDeviceMetadata();
    const failedLog = await logSecurityActivity({
      eventType: 'LOGIN_FAILED',
      userRole: 'doctor',
      displayName: 'Tentativa Inválida',
      crm: doctorCrm,
      browser: meta.browser,
      os: meta.os,
      deviceType: meta.deviceType,
      ip: '185.220.101.42 (Tor Exit Node / IP Não Autorizado)',
      status: 'FAILED',
      details: 'Falha de autenticação: Senha incorreta e assinatura HMAC inválida detectadas pelo sistema de prevenção de intrusão.'
    });
    setLogs(prev => [failedLog, ...prev]);
  };

  const handleSimulateWebAuthnSuccess = async () => {
    const meta = getDeviceMetadata();
    const bioLog = await logSecurityActivity({
      eventType: 'WEBAUTHN_SUCCESS',
      userRole: 'doctor',
      displayName: `Dr(a). ${doctorCrm}`,
      crm: doctorCrm,
      browser: meta.browser,
      os: meta.os,
      deviceType: meta.deviceType,
      ip: meta.ip,
      status: 'SUCCESS',
      details: 'Autenticação biométrica WebAuthn realizada com sucesso (Touch ID / Face ID verificado).'
    });
    setLogs(prev => [bioLog, ...prev]);
  };

  const exportLogsAsJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `auditoria_seguranca_${doctorCrm.replace(/[^a-zA-Z0-9]/g, '')}_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (!isOpen) return null;

  const filteredLogs = logs.filter(log => {
    if (filterType === 'SUCCESS' && log.status !== 'SUCCESS') return false;
    if (filterType === 'FAILED' && log.status !== 'FAILED') return false;
    if (filterType === 'WEBAUTHN' && !log.eventType.includes('WEBAUTHN')) return false;
    if (filterType === 'QR' && !log.eventType.includes('QR')) return false;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        log.details.toLowerCase().includes(term) ||
        (log.browser && log.browser.toLowerCase().includes(term)) ||
        (log.os && log.os.toLowerCase().includes(term)) ||
        (log.ip && log.ip.toLowerCase().includes(term)) ||
        log.eventType.toLowerCase().includes(term)
      );
    }
    return true;
  });

  const totalSuccess = logs.filter(l => l.status === 'SUCCESS').length;
  const totalFailed = logs.filter(l => l.status === 'FAILED').length;
  const totalBiometrics = logs.filter(l => l.eventType.includes('WEBAUTHN')).length;

  const getDeviceIcon = (deviceType?: string) => {
    if (deviceType === 'Mobile') return <Smartphone className="w-4 h-4 text-blue-400" />;
    if (deviceType === 'Tablet') return <Tablet className="w-4 h-4 text-purple-400" />;
    return <Monitor className="w-4 h-4 text-gray-400" />;
  };

  const getEventBadge = (eventType: string, status: string) => {
    if (status === 'FAILED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
          <AlertTriangle className="w-3 h-3" />
          Acesso Bloqueado
        </span>
      );
    }
    if (eventType.includes('WEBAUTHN')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <Fingerprint className="w-3 h-3" />
          WebAuthn Biometria
        </span>
      );
    }
    if (eventType.includes('QR')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
          <QrCode className="w-3 h-3" />
          QR Mobile
        </span>
      );
    }
    if (eventType.includes('PASSWORD_RESET')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <KeyRound className="w-3 h-3" />
          Recuperação de Senha
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        <ShieldCheck className="w-3 h-3" />
        Login Autorizado
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#12161f] border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-[#151a24]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Registro de Atividade Recente e Auditoria</span>
                <span className="text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded-md font-mono">
                  LGPD Art. 6º
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Rastreamento de acessos médicos, tentativas de login e metadados de dispositivos
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportLogsAsJson}
              title="Exportar Relatório em JSON"
              className="p-2 text-gray-400 hover:text-white bg-gray-800/80 hover:bg-gray-700 rounded-xl border border-gray-700 transition-colors flex items-center gap-1.5 text-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Exportar Auditoria</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#0d1117] border-b border-gray-800/60">
          <div className="bg-[#151a23] p-3 rounded-xl border border-gray-800">
            <div className="text-xs text-gray-400">Total de Eventos</div>
            <div className="text-xl font-bold text-white mt-1">{logs.length}</div>
          </div>
          <div className="bg-[#151a23] p-3 rounded-xl border border-gray-800">
            <div className="text-xs text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Logins com Sucesso
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-1">{totalSuccess}</div>
          </div>
          <div className="bg-[#151a23] p-3 rounded-xl border border-gray-800">
            <div className="text-xs text-red-400 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Falhas / Alertas
            </div>
            <div className="text-xl font-bold text-red-400 mt-1">{totalFailed}</div>
          </div>
          <div className="bg-[#151a23] p-3 rounded-xl border border-gray-800">
            <div className="text-xs text-blue-400 flex items-center gap-1">
              <Fingerprint className="w-3.5 h-3.5" />
              Acessos Biométricos
            </div>
            <div className="text-xl font-bold text-blue-400 mt-1">{totalBiometrics}</div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="p-4 border-b border-gray-800 flex flex-wrap items-center justify-between gap-3 bg-[#111620]">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setFilterType('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filterType === 'ALL' ? 'bg-blue-600 text-white' : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700'
              }`}
            >
              Todos ({logs.length})
            </button>
            <button
              onClick={() => setFilterType('SUCCESS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filterType === 'SUCCESS' ? 'bg-emerald-600 text-white' : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700'
              }`}
            >
              Sucessos ({totalSuccess})
            </button>
            <button
              onClick={() => setFilterType('FAILED')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filterType === 'FAILED' ? 'bg-red-600 text-white' : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700'
              }`}
            >
              Falhas ({totalFailed})
            </button>
            <button
              onClick={() => setFilterType('WEBAUTHN')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filterType === 'WEBAUTHN' ? 'bg-purple-600 text-white' : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700'
              }`}
            >
              WebAuthn ({totalBiometrics})
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Buscar IP, navegador, evento..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              onClick={loadLogs}
              title="Atualizar Logs"
              className="p-1.5 text-gray-400 hover:text-white bg-gray-800 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="py-16 text-center text-gray-400">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
              <p className="text-xs">Carregando logs criptografados de auditoria...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-16 text-center text-gray-500">
              <ShieldCheck className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Nenhum evento localizado com os filtros atuais.</p>
            </div>
          ) : (
            filteredLogs.map(log => (
              <div
                key={log.id}
                onClick={() => setSelectedLog(log)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  log.status === 'FAILED'
                    ? 'bg-red-500/5 hover:bg-red-500/10 border-red-500/20'
                    : 'bg-[#151a24] hover:bg-[#19202c] border-gray-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-gray-800/80 border border-gray-700/60 shrink-0 mt-0.5">
                    {getDeviceIcon(log.deviceType)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {getEventBadge(log.eventType, log.status)}
                      <span className="text-xs font-semibold text-white">
                        {log.displayName || 'Médico Autorizado'}
                      </span>
                      {log.crm && (
                        <span className="text-[11px] text-gray-400 font-mono">
                          ({log.crm})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-300 mt-1 leading-relaxed line-clamp-1">
                      {log.details}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-gray-500 mt-1.5 flex-wrap">
                      <span>{log.browser} • {log.os}</span>
                      <span>Origem: <span className="font-mono text-gray-400">{log.ip}</span></span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between text-xs text-gray-400">
                  <div className="flex items-center gap-1 text-gray-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{new Date(log.timestamp).toLocaleTimeString('pt-BR')}</span>
                  </div>
                  <span className="text-[10px] text-gray-500">
                    {new Date(log.timestamp).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bottom Simulation / Threat actions bar */}
        <div className="p-3.5 border-t border-gray-800 bg-[#0d1117] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Auditoria contínua com carimbo de tempo SHA-256</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSimulateWebAuthnSuccess}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Fingerprint className="w-3.5 h-3.5" />
              Simular WebAuthn Sucesso
            </button>
            <button
              onClick={handleSimulateFailedLogin}
              className="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Simular Tentativa Não Autorizada
            </button>
          </div>
        </div>
      </div>

      {/* Detail Drawer Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#151a24] border border-gray-700 rounded-xl p-5 max-w-md w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                Detalhes do Evento de Auditoria
              </h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-gray-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <span className="text-gray-400">Identificador do Registro:</span>
                <p className="font-mono text-gray-200 mt-0.5">{selectedLog.id}</p>
              </div>
              <div>
                <span className="text-gray-400">Data e Hora Completa:</span>
                <p className="text-gray-200 mt-0.5">{new Date(selectedLog.timestamp).toLocaleString('pt-BR')}</p>
              </div>
              <div>
                <span className="text-gray-400">Descrição do Evento:</span>
                <p className="text-gray-200 mt-0.5 bg-gray-900/60 p-2.5 rounded-lg border border-gray-800 leading-relaxed">
                  {selectedLog.details}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-gray-900/40 p-2 rounded-lg border border-gray-800">
                  <span className="text-gray-400 text-[11px]">Navegador:</span>
                  <p className="text-white font-medium mt-0.5">{selectedLog.browser || 'N/D'}</p>
                </div>
                <div className="bg-gray-900/40 p-2 rounded-lg border border-gray-800">
                  <span className="text-gray-400 text-[11px]">Sistema Operacional:</span>
                  <p className="text-white font-medium mt-0.5">{selectedLog.os || 'N/D'}</p>
                </div>
                <div className="bg-gray-900/40 p-2 rounded-lg border border-gray-800">
                  <span className="text-gray-400 text-[11px]">Tipo de Dispositivo:</span>
                  <p className="text-white font-medium mt-0.5">{selectedLog.deviceType || 'Desktop'}</p>
                </div>
                <div className="bg-gray-900/40 p-2 rounded-lg border border-gray-800">
                  <span className="text-gray-400 text-[11px]">IP / Rede:</span>
                  <p className="text-white font-medium mt-0.5 font-mono text-[11px]">{selectedLog.ip || 'N/D'}</p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedLog(null)}
              className="w-full py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs font-medium transition-colors"
            >
              Fechar Detalhes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
