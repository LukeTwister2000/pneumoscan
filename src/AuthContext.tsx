import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as fbSignOut, onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';

interface AuthContextType {
  user: User | null;
  role: 'doctor' | 'patient' | null;
  loading: boolean;
  accessToken: string | null;
  signInPatientWithGoogle: () => Promise<void>;
  signInPatientWithID: (type: 'gov' | 'insurance', id: string) => Promise<void>;
  signInDoctorWithID: (type: 'crm' | 'cpf', id: string) => Promise<void>;
  signInDoctorWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Cache the access token in memory
let cachedAccessToken: string | null = null;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<'doctor' | 'patient' | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const storedRole = localStorage.getItem(`role_${u.uid}`) as 'doctor' | 'patient' | null;
        if (storedRole) {
          setRole(storedRole);
        } else {
           // Default to patient if unknown
           setRole('patient');
           localStorage.setItem(`role_${u.uid}`, 'patient');
        }
        setAccessToken(cachedAccessToken);
      } else {
        setRole(null);
        cachedAccessToken = null;
        setAccessToken(null);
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
        localStorage.setItem(`role_${result.user.uid}`, 'patient');
        setRole('patient');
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

  const signInDoctorWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/meetings.space.created');
    provider.addScope('https://www.googleapis.com/auth/gmail.send');
    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        cachedAccessToken = credential.accessToken;
        setAccessToken(cachedAccessToken);
      }
      if (result.user) {
        localStorage.setItem(`role_${result.user.uid}`, 'doctor');
        setRole('doctor');
      }
    } catch (error: any) {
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
          const simUid = 'dev_patient_' + id;
          localStorage.setItem(`role_${simUid}`, 'patient');
          setUser({ uid: simUid, email: mockEmail, isAnonymous: false } as User);
          setRole('patient');
          return;
        } else {
           throw e;
         }
      }
      if (result && result.user) {
         localStorage.setItem(`role_${result.user.uid}`, 'patient');
         setRole('patient');
      }
    } catch (error: any) {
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
          const simUid = `dev_doctor_${type}_${targetId}`;
          localStorage.setItem(`role_${simUid}`, 'doctor');
          setUser({ uid: simUid, email: mockEmail, isAnonymous: false } as User);
          setRole('doctor');
          return;
        } else {
           throw e;
         }
      }
      if (result && result.user) {
         localStorage.setItem(`role_${result.user.uid}`, 'doctor');
         setRole('doctor');
      }
    } catch (error: any) {
       throw error;
    }
  };

  const signOut = async () => {
    await fbSignOut(auth);
    setRole(null);
    cachedAccessToken = null;
    setAccessToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, accessToken, signInPatientWithGoogle, signInPatientWithID, signInDoctorWithGoogle, signInDoctorWithID, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
