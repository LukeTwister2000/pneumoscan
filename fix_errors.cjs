const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/setAuthError\('Erro no login do Google.*?/g, "if (e.message?.includes('offline') || e.code?.includes('offline')) { setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); } else { setAuthError('Erro no login do Google. Se estiver usando o preview, tente abrir em uma nova aba.'); }");
code = code.replace(/setAuthError\('Erro ao fazer login via identificação\.'\);/g, "if (e.message?.includes('offline') || e.code?.includes('offline')) { setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); } else { setAuthError('Erro ao fazer login via identificação.'); }");
code = code.replace(/setAuthError\('Erro ao fazer login via CPF\.'\);/g, "if (e.message?.includes('offline') || e.code?.includes('offline')) { setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); } else { setAuthError('Erro ao fazer login via CPF.'); }");
code = code.replace(/setAuthError\('Erro ao fazer login via CRM\.'\);/g, "if (e.message?.includes('offline') || e.code?.includes('offline')) { setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); } else { setAuthError('Erro ao fazer login via CRM.'); }");

fs.writeFileSync('src/App.tsx', code);
