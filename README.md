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

