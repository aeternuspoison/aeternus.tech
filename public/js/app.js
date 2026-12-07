// Tudo é inserido com textContent/append: sem risco de XSS vindo do conteúdo dos posts.
const fmt = (d) => new Date(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  kids.forEach((k) => n.append(k));
  return n;
};
document.getElementById('year').textContent = new Date().getFullYear();

async function renderList() {
  const page = Number(new URLSearchParams(location.search).get('page')) || 1;
  const box = document.getElementById('list');
  try {
    const { posts, pages } = await (await fetch(`/api/posts?page=${page}`)).json();
    box.replaceChildren();
    if (!posts.length) box.textContent = 'Ainda não há posts publicados.';
    posts.forEach((p) => box.append(el('div', { className: 'post-item' },
      el('h2', {}, el('a', { href: `/post.html?slug=${encodeURIComponent(p.slug)}` }, p.title)),
      el('span', { className: 'meta' }, fmt(p.created_at)),
      el('p', {}, p.excerpt))));
    document.getElementById('pager').replaceChildren(
      page > 1 ? el('a', { href: `/?page=${page - 1}` }, '← Mais recentes') : el('span'),
      page < pages ? el('a', { href: `/?page=${page + 1}` }, 'Mais antigos →') : el('span'));
  } catch { box.textContent = 'Não foi possível carregar os posts.'; }
}

async function renderPost() {
  const slug = new URLSearchParams(location.search).get('slug');
  const box = document.getElementById('post');
  const res = await fetch(`/api/posts/${encodeURIComponent(slug || '')}`);
  if (!res.ok) { box.textContent = 'Post não encontrado.'; return; }
  const p = await res.json();
  document.title = `${p.title} — aeternus.tech`;
  box.replaceChildren(el('h1', {}, p.title), el('span', { className: 'meta' }, fmt(p.created_at)),
    el('div', { style: 'margin-top:2rem' }, ...p.content.split(/\n{2,}/).map((t) => el('p', {}, t))));
}
