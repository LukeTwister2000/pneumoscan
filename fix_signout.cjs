const fs = require('fs');
let code = fs.readFileSync('src/AuthContext.tsx', 'utf8');

code = code.replace(/const signOut = async \(\) => {[\s\S]*?await fbSignOut\(auth\);[\s\S]*?setRole\(null\);[\s\S]*?};/, 
`const signOut = async () => {
    try { await fbSignOut(auth); } catch(e) {}
    setRole(null);
    setUser(null);
  };`);

fs.writeFileSync('src/AuthContext.tsx', code);
