const $ = (id) => document.getElementById(id);
const tok = () => sessionStorage.getItem('token');

async function api(path, method = 'GET', body) {
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && tok()) logout();
  if (!res.ok) throw new Error(data.error || 'Erro inesperado.');
  return data;
}

function show(loggedIn) {
  $('login').hidden = loggedIn; $('dash').hidden = !loggedIn; $('logout').hidden = !loggedIn;
  if (loggedIn) load();
}
function logout() { sessionStorage.removeItem('token'); show(false); }

$('loginBtn').onclick = async () => {
  $('loginErr').textContent = '';
  try {
    const { token } = await api('/api/auth/login', 'POST', { username: $('u').value, password: $('p').value });
    sessionStorage.setItem('token', token); $('p').value = ''; show(true);
  } catch (e) { $('loginErr').textContent = e.message; }
};
$('logout').onclick = logout;

async function load() {
  const posts = await api('/api/admin/posts');
  const box = $('items'); box.replaceChildren();
  if (!posts.length) box.textContent = 'Nenhum post ainda. Escreva o primeiro acima.';
  posts.forEach((p) => {
    const row = document.createElement('div'); row.className = 'admin-item';
    const info = document.createElement('div'); info.append(p.title + ' ');
    const tag = document.createElement('span'); tag.className = 'tag';
    tag.textContent = p.published ? '(publicado)' : '(rascunho)'; info.append(tag);
    const edit = document.createElement('button'); edit.className = 'ghost'; edit.textContent = 'Editar';
    edit.onclick = () => fill(p);
    const del = document.createElement('button'); del.className = 'danger'; del.textContent = 'Excluir';
    del.onclick = async () => { if (confirm(`Excluir "${p.title}"?`)) { await api(`/api/admin/posts/${p.id}`, 'DELETE'); load(); } };
    const actions = document.createElement('div'); actions.className = 'row'; actions.style.marginTop = 0;
    actions.append(edit, del); row.append(info, actions); box.append(row);
  });
}

function fill(p) {
  $('postId').value = p.id; $('t').value = p.title; $('e').value = p.excerpt;
  $('c').value = p.content; $('pub').checked = !!p.published;
  $('formTitle').textContent = 'Editar post'; window.scrollTo({ top: 0 });
}
function clearForm() {
  ['postId', 't', 'e', 'c'].forEach((i) => ($(i).value = '')); $('pub').checked = false;
  $('formTitle').textContent = 'Novo post'; $('formErr').textContent = '';
}
$('reset').onclick = clearForm;

$('save').onclick = async () => {
  $('formErr').textContent = '';
  const id = $('postId').value;
  const body = { title: $('t').value, excerpt: $('e').value, content: $('c').value, published: $('pub').checked };
  try {
    await api(id ? `/api/admin/posts/${id}` : '/api/admin/posts', id ? 'PUT' : 'POST', body);
    clearForm(); load();
  } catch (e) { $('formErr').textContent = e.message; }
};

show(!!tok());
