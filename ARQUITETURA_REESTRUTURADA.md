# Consulta Pública a Projetos

## Stack

- **Frontend**: React 18 + Vite 6 + TypeScript. UI construída com estilos inline
  (sem Tailwind/Shadcn — essas libs estavam no projeto mas não eram usadas em
  nenhum componente, e foram removidas para simplificar o build e a hospedagem).
- **Ícones**: lucide-react.
- **Backend**: Flask (API REST em `backend/Sistema.py`), dados em memória.

## Estrutura

```
├── backend/
│   ├── Sistema.py         # API Flask (também serve o build do frontend em produção)
│   ├── requirements.txt
│   └── Procfile
├── src/
│   ├── main.tsx            # Entrypoint React
│   ├── styles/index.css    # Reset básico
│   └── app/App.tsx         # Toda a aplicação (telas, componentes, lógica)
├── index.html
├── package.json
└── vite.config.ts
```

## O que foi corrigido para o projeto rodar

1. **`react`/`react-dom` não instalavam**: estavam declarados só como
   `peerDependencies` opcionais (resquício de export do Figma Make, onde o
   React vem da plataforma host). Movidos para `dependencies` reais.
2. **~280KB de componentes Shadcn/Radix/MUI e Tailwind nunca usados** pelo
   `App.tsx` real foram removidos.
3. `index.css` deixou de depender de fonte do Google Fonts externa.
4. `vite.config.ts` limpo, com proxy de `/api` para o Flask em desenvolvimento.

## Integração Frontend ↔ Backend (fetch)

O frontend agora conversa de verdade com o Flask:

- **Ao abrir o app**: `GET /api/projetos` carrega a lista real de projetos.
- **Login (cidadão e admin)**: `POST /api/auth/login` valida no servidor —
  as senhas de admin não ficam mais hardcoded no frontend.
- **Cadastrar projeto**: `POST /api/admin/cadastrar`.
- **Alterar status**: `PUT /api/admin/status/<id>`.

Se o backend não estiver rodando, aparece um aviso no topo da tela e a lista
de projetos fica vazia — o restante da interface continua funcional.

## Rodar localmente

**Backend (rode primeiro):**
```bash
cd backend
pip install -r requirements.txt
python Sistema.py      # http://localhost:5000
```

**Frontend:**
```bash
npm install
npm run dev             # http://localhost:5173 (proxy automático para /api)
```

## Build para produção / hospedagem

```bash
npm install
npm run build            # gera dist/ na raiz do projeto
cd backend
pip install -r requirements.txt
gunicorn Sistema:app     # serve a API e o front (dist/) juntos, mesma origem
```

Credenciais de admin (dados de exemplo, validadas pelo backend): `adm_educacao`,
`adm_saude`, `adm_infra`, `adm_ambiente`, `adm_cultura`, `adm_esporte` — senha
`123` para todas. Login de cidadão aceita qualquer usuário/senha preenchidos.
