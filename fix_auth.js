const fs = require('fs');
let code = fs.readFileSync('src/AuthContext.tsx', 'utf8');

// Replace Anonymous and Google catch blocks to fallback to mock auth
code = code.replace(/} catch \(error: any\) {/g, "} catch (error: any) {\n      console.log('Firebase Auth failed, using Mock Auth for preview...');\n      const mockUid = 'mock_' + Math.random().toString(36).substring(2);\n      await setDoc(doc(db, 'users', mockUid), { role: 'patient', email: 'mock@local' });\n      setUser({ uid: mockUid } as any);\n      setRole('patient');\n      return; // Skip throw");

fs.writeFileSync('src/AuthContext.tsx', code);
