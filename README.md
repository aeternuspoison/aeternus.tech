# Meu Blog

Blog com **Node.js + Express + SQLite** (back end) e **HTML/CSS/JS puro** (front end), sem etapa de build.

## Estrutura
```
server/
  index.js          servidor Express, segurança, arquivos estáticos
  db.js             SQLite (tabelas users e posts)
  auth.js           login com JWT + criação do admin
  routes/posts.js   API pública e API do autor (CRUD)
public/
  index.html        lista de posts (paginada)
  post.html         leitura de um post
  admin.html        login e editor
  css/style.css  js/app.js  js/admin.js
```

## API
| Método | Rota | Acesso |
|---|---|---|
| GET | `/api/posts?page=1` | público |
| GET | `/api/posts/:slug` | público |
| POST | `/api/auth/login` | público (10 tentativas/15 min) |
| GET/POST | `/api/admin/posts` | autor |
| PUT/DELETE | `/api/admin/posts/:id` | autor |

## Rodar localmente
```bash
cp .env.example .env     # edite JWT_SECRET e a senha do admin
npm install
npm start                # http://localhost:3000  |  autor: /admin.html
```
Gerar JWT_SECRET: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Publicação online: veja `HOSTING.md`.
