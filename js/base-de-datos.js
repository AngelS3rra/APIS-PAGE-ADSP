const API = 'https://jsonplaceholder.typicode.com';

const reqVerb = document.getElementById('reqVerb');
const reqUrl = document.getElementById('reqUrl');
const reqStatus = document.getElementById('reqStatus');
const listResult = document.getElementById('listResult');
const createBtn = document.getElementById('createBtn');
const createTitle = document.getElementById('createTitle');
const createBody = document.getElementById('createBody');

let posts = [];      
let nextId = 1;      

function setReq(verb, url) {
  reqVerb.textContent = verb;
  reqUrl.textContent = url;
}
function setStatus(cls, text) {
  reqStatus.className = 'status ' + cls;
  reqStatus.textContent = text;
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}


function renderList() {
  if (posts.length === 0) {
    listResult.innerHTML = '<div class="empty-state">No hay publicaciones. Crea la primera arriba.</div>';
    return;
  }

  listResult.innerHTML = posts.map(p => `
    <div class="card" style="margin-bottom:10px;" data-id="${p.id}">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
        <div style="flex:1; min-width:0;">
          <p class="card-meta">POST #${p.id}${p.isNew ? ' · nuevo' : ''}</p>
          <p class="card-title" style="margin-top:4px;">${escapeHtml(p.title)}</p>
          <p style="color:var(--text-dim); font-size:13.5px; margin:6px 0 0;">${escapeHtml(p.body)}</p>
        </div>
        <div style="display:flex; gap:8px; flex-shrink:0;">
          <button class="btn secondary edit-btn" data-id="${p.id}" style="padding:7px 12px; font-size:12px;">Editar</button>
          <button class="btn secondary delete-btn" data-id="${p.id}" style="padding:7px 12px; font-size:12px;">Eliminar</button>
        </div>
      </div>
    </div>
  `).join('');

  listResult.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', () => editPost(Number(btn.dataset.id)));
  });
  listResult.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deletePost(Number(btn.dataset.id)));
  });
}

async function loadInitial() {
  setReq('GET', `${API}/posts?_limit=5`);
  setStatus('pending', 'cargando');
  listResult.innerHTML = '<div class="empty-state">Consultando API<span class="loading-dots"></span></div>';

  try {
    const res = await fetch(`${API}/posts?_limit=5`);
    setStatus(res.ok ? 'ok' : 'err', res.status);
    const data = await res.json();

    posts = data.map(p => ({ id: p.id, title: p.title, body: p.body, isNew: false }));
    nextId = Math.max(...posts.map(p => p.id)) + 1;

    renderList();
  } catch (err) {
    setStatus('err', 'error');
    listResult.innerHTML = `<div class="empty-state">No se pudo cargar la lista inicial.<br>${escapeHtml(err.message)}</div>`;
  }
}

createBtn.addEventListener('click', () => {
  const title = createTitle.value.trim();
  const body = createBody.value.trim();

  if (!title) {
    createTitle.focus();
    return;
  }

  setReq('POST', `${API}/posts`);
  setStatus('ok', '201');

  posts.unshift({ id: nextId++, title, body: body || '(sin contenido)', isNew: true });
  renderList();

  createTitle.value = '';
  createBody.value = '';
});

createTitle.addEventListener('keydown', (e) => { if (e.key === 'Enter') createBtn.click(); });
createBody.addEventListener('keydown', (e) => { if (e.key === 'Enter') createBtn.click(); });


function editPost(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;

  const newTitle = window.prompt('Nuevo título:', post.title);
  if (newTitle === null) return; 

  const newBody = window.prompt('Nuevo contenido:', post.body);
  if (newBody === null) return;

  setReq('PUT', `${API}/posts/${id}`);
  setStatus('ok', '200');

  post.title = newTitle.trim() || post.title;
  post.body = newBody.trim() || post.body;
  renderList();
}


function deletePost(id) {
  setReq('DELETE', `${API}/posts/${id}`);
  setStatus('ok', '200');

  posts = posts.filter(p => p.id !== id);
  renderList();
}

loadInitial();
