import re

with open('src/App.tsx', 'r') as f:
    code = f.read()

# Fix the mess
code = re.sub(
    r"if \(e\.message\?\.includes\('offline'\) \|\| e\.code\?\.includes\('offline'\)\) \{ setAuthError\('Erro de conexão: Banco de dados inacessível\. Tente abrir em uma nova aba\.'\); \} else \{ setAuthError\('Erro no login do Google\. Se estiver usando o preview, tente abrir em uma nova aba\.'\); \}\. Se estiver usando o preview, tente abrir em uma nova aba\.'\);",
    r"if (e.message?.includes('offline') || e.code?.includes('offline')) { setAuthError('Erro de conexão: Banco de dados inacessível. Tente abrir em uma nova aba.'); } else { setAuthError('Erro no login do Google. Se estiver usando o preview, tente abrir em uma nova aba.'); }",
    code
)

with open('src/App.tsx', 'w') as f:
    f.write(code)
