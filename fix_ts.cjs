const fs = require('fs');

let content = fs.readFileSync('src/AuthContext.tsx', 'utf8');

content = content.replace(
  "const result = await signInWithPopupWithTimeout(auth, provider);",
  "const result = await signInWithPopupWithTimeout(auth, provider) as any;"
);
content = content.replace(
  "const result = await signInWithPopupWithTimeout(auth, provider);",
  "const result = await signInWithPopupWithTimeout(auth, provider) as any;"
);
content = content.replace(
  "const signInWithPopupWithTimeout = (auth, provider) => {",
  "const signInWithPopupWithTimeout = (auth: any, provider: any) => {"
);

fs.writeFileSync('src/AuthContext.tsx', content);
