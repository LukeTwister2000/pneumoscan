const fs = require('fs');

let content = fs.readFileSync('src/AuthContext.tsx', 'utf8');

// Replace await setDoc with just setDoc in the catch blocks for mock auth
content = content.replace(/await setDoc\(doc\(db, 'users', mockUid\), /g, "setDoc(doc(db, 'users', mockUid), ");

fs.writeFileSync('src/AuthContext.tsx', content);
