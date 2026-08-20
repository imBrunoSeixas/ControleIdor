# IDOR - Controle — Início rápido

Este repositório contém scaffolds iniciais para backend (NestJS) e frontend (Next.js + TypeScript) usando Supabase.

Passos iniciais

1. Criar um projeto no Supabase e obter:
   - `SUPABASE_URL` (ex.: https://xxxx.supabase.co)
   - `SUPABASE_ANON_KEY` (anon public key)
   - `SUPABASE_SERVICE_KEY` (service_role key)

2. Criar a tabela `forms` no Supabase com colunas básicas:
   - id: uuid (default: uuid_generate_v4())
   - name: text
   - email: text
   - message: text
   - created_at: timestamptz (default: now())

3. Habilitar RLS e criar uma policy que permita inserção apenas para usuários autenticados, por exemplo:
   - Policy: `allow authenticated inserts`
   - USING: `auth.role() = 'authenticated'` ou conforme a sua estratégia

4. Configurar variáveis de ambiente:

   - Backend: crie `.env` a partir de `backend/.env.example` e preencha `SUPABASE_URL` e `SUPABASE_SERVICE_KEY`.
   - Frontend: crie `.env.local` a partir de `frontend/.env.local.example` e preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

5. Instalar dependências e rodar em desenvolvimento:

```bash
cd backend
npm install
npm run start:dev

cd ../frontend
npm install
npm run dev
```

O frontend roda tipicamente em `http://localhost:3000` e o backend em `http://localhost:3001`.

Observações
- O frontend usa `supabase-js` para autenticar usuários e inserir dados na tabela `forms`.
- O backend está scaffolded como API que também pode usar a `service_role` key para operações administrativas.
