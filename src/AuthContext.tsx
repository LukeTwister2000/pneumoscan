import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as fbSignOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { LGPDModal } from './components/LGPDModal';

interface AuthContextType {
  user: User | null;
  role: 'doctor' | 'patient' | null;
  loading: boolean;
  signInPatientWithGoogle: () => Promise<void>;
  signInPatientWithID: (type: 'gov' | 'insurance', id: string) => Promise<void>;
  signInDoctorWithID: (type: 'crm' | 'cpf', id: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<'doctor' | 'patient' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (u) => {
      setUser(u);
      if (u) {
        try {
          const docRef = doc(db, 'users', u.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setRole(docSnap.data().role as 'doctor' | 'patient');
          } else {
             setRole(null);
          }
        } catch (e) {
          console.error(e);
        }
      } else {
        setRole(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const signInPatientWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      if (result.user) {
        const docRef = doc(db, 'users', result.user.uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          await setDoc(docRef, { role: 'patient', email: result.user.email });
          setRole('patient');
        } else {
          setRole(docSnap.data().role);
        }
      }
    } catch (error: any) {
      if (error.message !== 'google_popup_blocked') {
        console.error('Google Auth Error:', error);
      }
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
         throw new Error('google_popup_blocked');
      }
      throw error;
    }
  };

  const signInPatientWithID = async (type: 'gov' | 'insurance', id: string) => {
    try {
      const mockEmail = `${type}_${id}@patient.local`;
      const pwd = `PatientPass123!`;
      let result;
      try {
        result = await signInWithEmailAndPassword(auth, mockEmail, pwd);
      } catch (e: any) {
        if (e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential') {
          result = await createUserWithEmailAndPassword(auth, mockEmail, pwd);
        } else if (e.code === 'auth/operation-not-allowed') {
          // Fallback to local simulated login
          const simUid = 'dev_patient_' + id;
          setUser({ uid: simUid, email: mockEmail, isAnonymous: false } as User);
          await setDoc(doc(db, 'users', simUid), { role: 'patient', email: mockEmail });
          setRole('patient');
          return;
        } else {
           throw e;
        }
      }
      
      if (result && result.user) {
        const docRef = doc(db, 'users', result.user.uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          await setDoc(docRef, { role: 'patient', email: mockEmail });
          setRole('patient');
        } else {
          setRole(docSnap.data().role as 'doctor' | 'patient');
        }
      }
    } catch (error: any) {
      if (error.message !== 'email_disabled') {
        console.error('Error signing in patient with ID', error);
      }
      throw error;
    }
  };

  const signInDoctorWithID = async (type: 'crm' | 'cpf', id: string) => {
    try {
      let targetId = id;
      if (id.toUpperCase() === 'ADMIN' || id.toUpperCase() === 'LUCAS') {
        targetId = 'LUCAS53';
      }

      const mockEmail = `${type}_${targetId}@doctor.local`;
      const pwd = `DoctorPass123!`;
      let result;
      try {
        result = await signInWithEmailAndPassword(auth, mockEmail, pwd);
      } catch (e: any) {
        if (e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential') {
          result = await createUserWithEmailAndPassword(auth, mockEmail, pwd);
        } else if (e.code === 'auth/operation-not-allowed') {
          // Fallback to local simulated login
          const simUid = `dev_doctor_${type}_${targetId}`;
          setUser({ uid: simUid, email: mockEmail, isAnonymous: false } as User);
          await setDoc(doc(db, 'users', simUid), { role: 'doctor', email: mockEmail });
          setRole('doctor');
          return;
        } else {
           throw e;
        }
      }

      if (result && result.user) {
        const docRef = doc(db, 'users', result.user.uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          await setDoc(docRef, { role: 'doctor', email: mockEmail });
          setRole('doctor');
        } else {
          setRole(docSnap.data().role as 'doctor' | 'patient');
        }
      }
    } catch (error: any) {
      if (error.message !== 'email_disabled') {
        console.error('Error signing in doctor', error);
      }
      throw error;
    }
  };

  const signOut = async () => {
    await fbSignOut(auth);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, signInPatientWithGoogle, signInPatientWithID, signInDoctorWithID, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
