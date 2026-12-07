const express = require('express');
const { query } = require('../db');
const { requireAuth } = require('../auth');

const pub = express.Router();
const admin = express.Router();
admin.use(requireAuth);

const PAGE_SIZE = 10;
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const slugify = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'post';

async function uniqueSlug(title, ignoreId = 0) {
  const base = slugify(title);
  let slug = base, n = 1;
  while ((await query('SELECT 1 FROM posts WHERE slug = $1 AND id <> $2', [slug, ignoreId])).rowCount) {
    slug = `${base}-${++n}`;
  }
  return slug;
}

function validate(body) {
  const title = String(body.title || '').trim();
  const content = String(body.content || '').trim();
  if (!title || !content) return { error: 'Título e texto são obrigatórios.' };
  const plain = content.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*#]/g, '').replace(/\s+/g, ' ').trim();
  const excerpt = String(body.excerpt || '').trim() || plain.slice(0, 180);
  const date = String(body.date || '').trim();
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(new Date(date)))) return { error: 'Data de publicação inválida.' };
  return { title, content, excerpt, published: !!body.published, created_at: date ? `${date}T12:00:00Z` : null };
}

// ---------- Público ----------
pub.get('/', wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const { rows: posts } = await query(
    `SELECT title, slug, excerpt, created_at FROM posts WHERE published = true
     ORDER BY created_at DESC LIMIT $1 OFFSET $2`, [PAGE_SIZE, (page - 1) * PAGE_SIZE]);
  const { rows } = await query('SELECT COUNT(*)::int AS total FROM posts WHERE published = true');
  res.json({ posts, page, pages: Math.max(1, Math.ceil(rows[0].total / PAGE_SIZE)) });
}));

pub.get('/:slug', wrap(async (req, res) => {
  const { rows } = await query(
    'SELECT title, slug, content, created_at FROM posts WHERE slug = $1 AND published = true', [req.params.slug]);
  if (!rows[0]) return res.status(404).json({ error: 'Post não encontrado.' });
  res.json(rows[0]);
}));

// ---------- Admin ----------
admin.get('/', wrap(async (req, res) => {
  res.json((await query('SELECT * FROM posts ORDER BY created_at DESC')).rows);
}));

admin.post('/', wrap(async (req, res) => {
  const v = validate(req.body);
  if (v.error) return res.status(400).json(v);
  const { rows } = await query(
    'INSERT INTO posts (title, slug, excerpt, content, published, created_at) VALUES ($1,$2,$3,$4,$5, COALESCE($6::timestamptz, now())) RETURNING id',
    [v.title, await uniqueSlug(v.title), v.excerpt, v.content, v.published, v.created_at]);
  res.status(201).json({ id: rows[0].id });
}));

admin.put('/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const v = validate(req.body);
  if (v.error) return res.status(400).json(v);
  const r = await query(
    `UPDATE posts SET title=$1, slug=$2, excerpt=$3, content=$4, published=$5, created_at=COALESCE($7::timestamptz, created_at), updated_at=now() WHERE id=$6`,
    [v.title, await uniqueSlug(v.title, id), v.excerpt, v.content, v.published, id, v.created_at]);
  if (!r.rowCount) return res.status(404).json({ error: 'Post não encontrado.' });
  res.json({ ok: true });
}));

admin.delete('/:id', wrap(async (req, res) => {
  await query('DELETE FROM posts WHERE id = $1', [Number(req.params.id)]);
  res.json({ ok: true });
}));

module.exports = { pub, admin };
