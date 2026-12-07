require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { login } = require('./auth');
const { pub, admin } = require('./routes/posts');

const app = express();
app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      'default-src': ["'self'"],
      'style-src': ["'self'", 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'https://fonts.gstatic.com'],
      'img-src': ["'self'", 'data:', 'https:']
    }
  }
}));
app.use(express.json({ limit: '1mb' }));

app.post('/api/auth/login',
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { error: 'Muitas tentativas. Tente em 15 minutos.' } }),
  async (req, res, next) => {
    try {
      const token = await login(req.body.username, req.body.password);
      if (!token) return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
      res.json({ token });
    } catch (e) { next(e); }
  });

app.use('/api/posts', pub);
app.use('/api/admin/posts', admin);
app.get('/api/health', (_, res) => res.json({ ok: true }));

// Localmente o Express serve /public; na Vercel a pasta public/ é servida pela própria plataforma.
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Erro interno. Tente novamente.' });
});

if (!process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Blog no ar: http://localhost:${port}`));
}

module.exports = app;
