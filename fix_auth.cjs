const fs = require('fs');

let content = fs.readFileSync('src/AuthContext.tsx', 'utf8');

content = content.replace(
  "const signInPatientWithGoogle = async () => {",
  `const signInWithPopupWithTimeout = (auth, provider) => {
  return Promise.race([
    signInWithPopup(auth, provider),
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))
  ]);
};

  const signInPatientWithGoogle = async () => {`
);

content = content.replace(/await signInWithPopup\(auth, provider\)/g, "await signInWithPopupWithTimeout(auth, provider)");

fs.writeFileSync('src/AuthContext.tsx', content);
