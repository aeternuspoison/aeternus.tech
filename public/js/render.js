// Converte o texto do post em HTML de forma segura (só cria elementos permitidos).
// Sintaxe: [texto](https://link)  ![](https://endereco-do-gif.gif)  **negrito**  *itálico*  ## Título
function safeUrl(u) {
  try {
    const x = new URL(String(u).trim());
    return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : null;
  } catch { return null; }
}

function renderInline(text, parent) {
  const re = /!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\n]+)\*/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) parent.append(text.slice(last, m.index));
    if (m[2] !== undefined) {
      const url = safeUrl(m[2]);
      if (url) {
        const img = document.createElement('img');
        img.src = url; img.alt = m[1]; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
        parent.append(img);
      } else parent.append(m[0]);
    } else if (m[4] !== undefined) {
      const url = safeUrl(m[4]);
      if (url) {
        const a = document.createElement('a');
        a.href = url; a.textContent = m[3]; a.target = '_blank'; a.rel = 'noopener noreferrer nofollow';
        parent.append(a);
      } else parent.append(m[3]);
    } else if (m[5] !== undefined) {
      const s = document.createElement('strong'); s.textContent = m[5]; parent.append(s);
    } else {
      const i = document.createElement('em'); i.textContent = m[6]; parent.append(i);
    }
    last = re.lastIndex;
  }
  if (last < text.length) parent.append(text.slice(last));
}

function renderContent(text, container) {
  container.replaceChildren();
  String(text).split(/\n{2,}/).forEach((block) => {
    block = block.trim();
    if (!block) return;
    let node;
    const h = block.match(/^(##|###)\s+(.+)$/);
    if (h) { node = document.createElement(h[1] === '##' ? 'h2' : 'h3'); renderInline(h[2], node); }
    else {
      node = document.createElement('p');
      block.split('\n').forEach((line, i) => { if (i) node.append(document.createElement('br')); renderInline(line, node); });
      if (/^!\[[^\]]*\]\([^)\s]+\)$/.test(block)) node.className = 'media';
    }
    container.append(node);
  });
}
