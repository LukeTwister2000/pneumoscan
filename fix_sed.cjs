const fs = require('fs');
let content = fs.readFileSync('src/AuthContext.tsx', 'utf8');

content = content.replace(
  `} else {
        
        setToken(null);
      }`,
  `} else {
        setRole(null);
        setToken(null);
      }`
);

fs.writeFileSync('src/AuthContext.tsx', content);
