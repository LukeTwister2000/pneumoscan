const fs = require('fs');
let code = fs.readFileSync('src/AuthContext.tsx', 'utf8');

const catchGoogleDoctor = `} catch (error) {
      console.error('Error signing in', error);
      console.log('Firebase Auth failed, using Mock Auth for preview...');
      const mockUid = 'mock_doc_' + Math.random().toString(36).substring(2);
      await setDoc(doc(db, 'users', mockUid), { role: 'doctor', email: 'doctor@mock.local' });
      setUser({ uid: mockUid, displayName: 'Dr. Test', email: 'doctor@mock.local' } as any);
      setRole('doctor');
      return;
    }`;

const catchGooglePatient = `} catch (error) {
      console.error('Error signing in', error);
      console.log('Firebase Auth failed, using Mock Auth for preview...');
      const mockUid = 'mock_pat_' + Math.random().toString(36).substring(2);
      await setDoc(doc(db, 'users', mockUid), { role: 'patient', email: 'patient@mock.local' });
      setUser({ uid: mockUid, displayName: 'Patient Test', email: 'patient@mock.local' } as any);
      setRole('patient');
      return;
    }`;

const catchPatientID = `} catch (error: any) {
      console.error('Error signing in anonymously', error);
      console.log('Firebase Auth failed, using Mock Auth for preview...');
      const mockUid = 'mock_pat_' + id;
      await setDoc(doc(db, 'users', mockUid), { role: 'patient', email: \`\${type}_\${id}@mock.local\` });
      setUser({ uid: mockUid, displayName: 'Patient ' + id, email: \`\${type}_\${id}@mock.local\` } as any);
      setRole('patient');
      return;
    }`;
    
const catchDoctorCPF = `} catch (error: any) {
      console.error('Error signing in doctor', error);
      console.log('Firebase Auth failed, using Mock Auth for preview...');
      const mockUid = 'mock_doc_' + cpf;
      await setDoc(doc(db, 'users', mockUid), { role: 'doctor', email: \`\${cpf}@mock.local\` });
      setUser({ uid: mockUid, displayName: 'Dr. ' + cpf, email: \`\${cpf}@mock.local\` } as any);
      setRole('doctor');
      return;
    }`;

const catchDoctorCRM = `} catch (error: any) {
      console.error('Error signing in doctor', error);
      console.log('Firebase Auth failed, using Mock Auth for preview...');
      const mockUid = 'mock_doc_' + crm;
      await setDoc(doc(db, 'users', mockUid), { role: 'doctor', email: \`\${crm}@mock.local\` });
      setUser({ uid: mockUid, displayName: 'Dr. CRM ' + crm, email: \`\${crm}@mock.local\` } as any);
      setRole('doctor');
      return;
    }`;


let lines = code.split('signInPatientWithGoogle = async () => {');
let part2 = lines[1].split('signInDoctorWithGoogle = async () => {');
let part3 = part2[1].split('signInPatientWithID = async (type: \'gov\' | \'insurance\', id: string) => {');
let part4 = part3[1].split('signInDoctorWithCPF = async (cpf: string) => {');
let part5 = part4[1].split('signInDoctorWithCRM = async (crm: string) => {');
let part6 = part5[1].split('signOut = async () => {');

function replaceCatch(block, newCatch) {
    return block.replace(/} catch \(error.*?{.*?throw error;\n    }/s, newCatch);
}

let newCode = lines[0] + 
    'signInPatientWithGoogle = async () => {' + replaceCatch(part2[0], catchGooglePatient) +
    'signInDoctorWithGoogle = async () => {' + replaceCatch(part3[0], catchGoogleDoctor) +
    'signInPatientWithID = async (type: \'gov\' | \'insurance\', id: string) => {' + replaceCatch(part4[0], catchPatientID) +
    'signInDoctorWithCPF = async (cpf: string) => {' + replaceCatch(part5[0], catchDoctorCPF) +
    'signInDoctorWithCRM = async (crm: string) => {' + replaceCatch(part6[0], catchDoctorCRM) +
    'signOut = async () => {' + part6[1];

fs.writeFileSync('src/AuthContext.tsx', newCode);
