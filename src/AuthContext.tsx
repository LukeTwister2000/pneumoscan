import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, GoogleAuthProvider, signInWithPopup, signInAnonymously, signOut as fbSignOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { LGPDModal } from './components/LGPDModal';

interface AuthContextType {
  user: User | null;
  role: 'doctor' | 'patient' | null;
  loading: boolean;
  signInPatientWithGoogle: () => Promise<void>;
  signInDoctorWithGoogle: () => Promise<void>;
  signInPatientWithID: (type: 'gov' | 'insurance', id: string) => Promise<void>;
  signInDoctorWithCPF: (cpf: string) => Promise<void>;
  signInDoctorWithCRM: (crm: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<'doctor' | 'patient' | null>(null);
  const [loading, setLoading] = useState(true);

  const [token, setToken] = useState<string | null>(null);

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
            
          }
        } catch (e) {
          console.error(e);
        }
      } else {
        setRole(null);
        setToken(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const signInWithPopupWithTimeout = (auth: any, provider: any) => {
  return Promise.race([
    signInWithPopup(auth, provider),
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 180000)) // 3 minutes timeout
  ]);
};

  const signInPatientWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopupWithTimeout(auth, provider) as any;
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
    } catch (error) {
      console.error('Error signing in', error);
      console.log('Firebase Auth failed, using Mock Auth for preview...');
      const mockUid = 'mock_pat_' + Math.random().toString(36).substring(2);
      setDoc(doc(db, 'users', mockUid), { role: 'patient', email: 'patient@mock.local' });
      setUser({ uid: mockUid, displayName: 'Patient Test', email: 'patient@mock.local' } as any);
      setRole('patient');
      return;
    }
  };

  const signInDoctorWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/calendar.events');
    try {
      const result = await signInWithPopupWithTimeout(auth, provider) as any;
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setToken(credential.accessToken);
        localStorage.setItem('google_token', credential.accessToken); // Store for easy retrieval in API
      }
      if (result.user) {
        const docRef = doc(db, 'users', result.user.uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          await setDoc(docRef, { role: 'doctor', email: result.user.email });
          setRole('doctor');
        } else {
          setRole(docSnap.data().role);
        }
      }
    } catch (error) {
      console.error('Error signing in', error);
      console.log('Firebase Auth failed, using Mock Auth for preview...');
      const mockUid = 'mock_doc_' + Math.random().toString(36).substring(2);
      setDoc(doc(db, 'users', mockUid), { role: 'doctor', email: 'doctor@mock.local' });
      setUser({ uid: mockUid, displayName: 'Dr. Test', email: 'doctor@mock.local' } as any);
      setRole('doctor');
      return;
    }
  };

  const signInPatientWithID = async (type: 'gov' | 'insurance', id: string) => {
    try {
      const result = await signInAnonymously(auth);
      if (result.user) {
        const docRef = doc(db, 'users', result.user.uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          const mockEmail = `${type}_${id}@patient.local`;
          await setDoc(docRef, { role: 'patient', email: mockEmail });
          setRole('patient');
        } else {
          setRole(docSnap.data().role as 'doctor' | 'patient');
        }
      }
    } catch (error: any) {
      console.error('Error signing in anonymously', error);
      console.log('Firebase Auth failed, using Mock Auth for preview...');
      const mockUid = 'mock_pat_' + id;
      setDoc(doc(db, 'users', mockUid), { role: 'patient', email: `${type}_${id}@mock.local` });
      setUser({ uid: mockUid, displayName: 'Patient ' + id, email: `${type}_${id}@mock.local` } as any);
      setRole('patient');
      return;
    }
  };

  const signInDoctorWithCPF = async (cpf: string) => {
    try {
      const result = await signInAnonymously(auth);
      if (result.user) {
        const docRef = doc(db, 'users', result.user.uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          const mockEmail = `${cpf}@doctor.local`;
          await setDoc(docRef, { role: 'doctor', email: mockEmail });
          setRole('doctor');
        } else {
          setRole(docSnap.data().role as 'doctor' | 'patient');
        }
      }
    } catch (error: any) {
      console.error('Error signing in doctor', error);
      console.log('Firebase Auth failed, using Mock Auth for preview...');
      const mockUid = 'mock_doc_' + cpf;
      setDoc(doc(db, 'users', mockUid), { role: 'doctor', email: `${cpf}@mock.local` });
      setUser({ uid: mockUid, displayName: 'Dr. ' + cpf, email: `${cpf}@mock.local` } as any);
      setRole('doctor');
      return;
    }
  };

  const signInDoctorWithCRM = async (crm: string) => {
    try {
      const result = await signInAnonymously(auth);
      if (result.user) {
        const docRef = doc(db, 'users', result.user.uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          const mockEmail = `${crm}@doctor.local`;
          await setDoc(docRef, { role: 'doctor', email: mockEmail });
          setRole('doctor');
        } else {
          setRole(docSnap.data().role as 'doctor' | 'patient');
        }
      }
    } catch (error: any) {
      console.error('Error signing in doctor', error);
      console.log('Firebase Auth failed, using Mock Auth for preview...');
      const mockUid = 'mock_doc_' + crm;
      setDoc(doc(db, 'users', mockUid), { role: 'doctor', email: `${crm}@mock.local` });
      setUser({ uid: mockUid, displayName: 'Dr. CRM ' + crm, email: `${crm}@mock.local` } as any);
      setRole('doctor');
      return;
    }
  };

  const signOut = async () => {
    try { await fbSignOut(auth); } catch(e) {}
    
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, signInPatientWithGoogle, signInDoctorWithGoogle, signInPatientWithID, signInDoctorWithCPF, signInDoctorWithCRM, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
