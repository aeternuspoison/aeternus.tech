# Publicar na Vercel

A Vercel roda o site como função serverless: **não há disco permanente**, por isso o projeto usa Postgres (Neon) em vez de arquivo SQLite.

## 1. Criar o banco (grátis para começar)
1. Crie uma conta em neon.com (ou, no painel da Vercel, adicione o Neon pelo Marketplace/Storage do projeto: ele já cria a variável `DATABASE_URL` sozinho).
2. Crie um projeto/banco e copie a **connection string** (`postgres://...?sslmode=require`).
3. As tabelas são criadas automaticamente na primeira requisição.

## 2. Testar localmente
```bash
cp .env.example .env     # preencha DATABASE_URL, JWT_SECRET, ADMIN_USER, ADMIN_PASSWORD
npm install
npm start
```

## 3. Subir para o GitHub
```bash
git init && git add . && git commit -m "blog"
# crie um repositório vazio no GitHub e siga as instruções de "push an existing repository"
```
O `.gitignore` já exclui `.env` e `node_modules`.

## 4. Importar na Vercel
1. vercel.com → **Add New → Project** → escolha o repositório.
2. Em **Environment Variables**, cadastre: `DATABASE_URL`, `JWT_SECRET`, `ADMIN_USER`, `ADMIN_PASSWORD` (use valores novos e fortes, não os de teste).
3. **Deploy**. Cada `git push` gera um novo deploy.
4. Teste `https://SEU-PROJETO.vercel.app/api/health` e depois `/admin.html`.

## 5. Domínio próprio
Projeto → **Settings → Domains** → adicione o domínio e crie no seu provedor de DNS o registro que a Vercel indicar. O HTTPS é automático.

## Observações
- Limite de tentativas de login: na Vercel ele é por instância e menos rígido do que num servidor único. Use senha longa.
- Backup: o Neon oferece restauração de pontos no tempo conforme o plano; confira no painel deles.
