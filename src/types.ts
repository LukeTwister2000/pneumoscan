export type Role = "patient" | "doctor" | null;

export interface Exam {
  id: string; // Firestore ID
  patient_name: string;
  insurance_id: string;
  image_data?: string;
  prediction: string;
  confidence: number;
  status: string; // "PENDING", "APPROVED", "REJECTED"
  created_at?: string;
  date: string;
  zoom_link?: string;
}
