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
    tag.textContent = (p.published ? '(publicado' : '(rascunho') + ' · ' + new Date(p.created_at).toLocaleDateString('pt-BR') + ')'; info.append(tag);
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
  $('d').value = new Date(p.created_at).toLocaleDateString('sv-SE');
  $('formTitle').textContent = 'Editar post'; window.scrollTo({ top: 0 });
}
function clearForm() {
  ['postId', 't', 'e', 'c', 'd'].forEach((i) => ($(i).value = '')); $('pub').checked = false;
  $('formTitle').textContent = 'Novo post'; $('formErr').textContent = '';
}
$('reset').onclick = clearForm;

$('save').onclick = async () => {
  $('formErr').textContent = '';
  const id = $('postId').value;
  const body = { title: $('t').value, excerpt: $('e').value, content: $('c').value, published: $('pub').checked, date: $('d').value };
  try {
    await api(id ? `/api/admin/posts/${id}` : '/api/admin/posts', id ? 'PUT' : 'POST', body);
    clearForm(); load();
  } catch (e) { $('formErr').textContent = e.message; }
};

show(!!tok());

// ---- Barra de ferramentas do editor ----
const ta = $('c');
function insertAtCursor(text, selectFrom, selectTo) {
  const s = ta.selectionStart;
  ta.setRangeText(text, s, ta.selectionEnd, 'end');
  ta.focus();
  if (selectFrom !== undefined) ta.setSelectionRange(s + selectFrom, s + selectTo);
  refreshPreview();
}
function wrapSelection(before, after, placeholder) {
  const s = ta.selectionStart, e = ta.selectionEnd;
  const sel = ta.value.slice(s, e) || placeholder;
  ta.setRangeText(before + sel + after, s, e, 'end');
  ta.focus(); refreshPreview();
}
$('bBold').onclick = () => wrapSelection('**', '**', 'texto');
$('bH').onclick = () => insertAtCursor('\n\n## Título\n\n', 5, 11);
$('bLink').onclick = () => {
  const url = prompt('Cole o endereço do link (começa com https://)');
  if (!url) return;
  if (!safeUrl(url)) { alert('Endereço inválido. Ele precisa começar com http:// ou https://'); return; }
  wrapSelection('[', `](${url.trim()})`, 'texto do link');
};
$('bImg').onclick = () => {
  const url = prompt('Cole o endereço direto do GIF ou da imagem (termina em .gif, .png, .jpg...)');
  if (!url) return;
  if (!safeUrl(url)) { alert('Endereço inválido. Ele precisa começar com http:// ou https://'); return; }
  insertAtCursor(`\n\n![](${url.trim()})\n\n`);
};
let timer;
function refreshPreview() {
  const box = $('preview');
  if (box.hidden) return;
  clearTimeout(timer);
  timer = setTimeout(() => renderContent(ta.value, box), 300);
}
$('bPrev').onclick = () => {
  const box = $('preview');
  box.hidden = !box.hidden;
  $('bPrev').textContent = box.hidden ? 'Pré-visualizar' : 'Fechar pré-visualização';
  if (!box.hidden) renderContent(ta.value, box);
};
ta.addEventListener('input', refreshPreview);
