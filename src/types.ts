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
