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
    | 'FORMS_SYNC';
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


