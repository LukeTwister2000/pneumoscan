export type Role = "patient" | "doctor" | null;

export interface Exam {
  id: string; // Firestore ID
  patient_name: string;
  insurance_id: string;
  complaints?: string;
  image_data?: string;
  prediction: string;
  confidence: number;
  status: string; // "PENDING", "APPROVED", "REJECTED"
  userId?: string;
  created_at?: string;
  date: string;
  meet_link?: string;
  doctor_notes?: string;
}

export interface QrSession {
  id: string;
  status: 'PENDING' | 'SCANNED' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  createdAt: string;
  expiresAt: string;
  deviceInfo?: string;
  doctor?: {
    uid: string;
    displayName: string;
    email: string;
    crm?: string;
    role: 'doctor';
  };
}

export interface ActivityLog {
  id: string;
  eventType: 
    | 'LOGIN_SUCCESS' 
    | 'LOGIN_FAILED' 
    | 'WEBAUTHN_SUCCESS' 
    | 'WEBAUTHN_FAILED' 
    | 'QR_LOGIN_SUCCESS' 
    | 'PASSWORD_RESET_REQUESTED'
    | 'EXAM_DIAGNOSED'
    | 'DRIVE_BACKUP'
    | 'FORMS_SYNC'
    | 'MEET_CREATED'
    | 'GMAIL_SENT'
    | 'CALENDAR_SCHEDULED'
    | 'FORMS_CREATED';
  userId?: string;
  userRole?: 'doctor' | 'patient' | 'system';
  displayName?: string;
  crm?: string;
  timestamp: string;
  ip?: string;
  userAgent?: string;
  browser?: string;
  os?: string;
  deviceType?: 'Desktop' | 'Mobile' | 'Tablet';
  status: 'SUCCESS' | 'FAILED' | 'WARNING';
  details: string;
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  createdTime?: string;
  size?: string;
  isSimulated?: boolean;
}

export interface FormsAnamnesis {
  id: string;
  formId: string;
  title: string;
  formUrl?: string;
  patientName?: string;
  submittedAt: string;
  responses: {
    question: string;
    answer: string;
  }[];
}

export interface WebAuthnCredential {
  id: string;
  rawId: string;
  type: string;
  registeredAt: string;
  deviceName?: string;
}

export interface TeleconsultationSession {
  id: string;
  examId?: string;
  patientName: string;
  patientEmail?: string;
  doctorName: string;
  doctorCrm?: string;
  scheduledTime: string;
  durationMinutes: number;
  meetingUri: string;
  meetingCode: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
  calendarEventId?: string;
  diagnosisSummary?: string;
  isSimulated?: boolean;
}

export interface HospitalFormQuestion {
  title: string;
  description?: string;
  type: 'TEXT' | 'PARAGRAPH' | 'CHOICE' | 'CHECKBOX';
  required: boolean;
  options?: string[];
}

export interface HospitalFormTemplate {
  id: string;
  formId?: string;
  title: string;
  description: string;
  category: 'TRIAGEM_RESPIRATORIA' | 'ANAMNESE_PRE_CONSULTA' | 'CONSENTIMENTO_TCLE' | 'POS_PNEUMONIA_FOLLOWUP';
  hospitalStandard: string;
  responderUri?: string;
  editUri?: string;
  questions: HospitalFormQuestion[];
  isPublished?: boolean;
  createdAt: string;
  responseCount?: number;
}

export interface GmailEmailDraft {
  to: string;
  patientName: string;
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  category: 'LAUDO_CLINICO' | 'CONVITE_TELECONSULTA_MEET' | 'FORMULARIO_HOSPITALAR' | 'RECEITA_MEDICA';
  examId?: string;
  meetLink?: string;
  formUrl?: string;
}

export interface CalendarEventItem {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  meetLink?: string;
  patientName?: string;
  htmlLink?: string;
  isSimulated?: boolean;
}



