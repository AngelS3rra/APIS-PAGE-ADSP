const API = 'https://dummyjson.com';

const reqUrl = document.getElementById('reqUrl');
const reqStatus = document.getElementById('reqStatus');
const loadBtn = document.getElementById('loadBtn');
const subInput = document.getElementById('subInput');
const feedResult = document.getElementById('feedResult');

function setStatus(cls, text) {
  reqStatus.className = 'status ' + cls;
  reqStatus.textContent = text;
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function fetchAuthor(userId) {
  try {
    const res = await fetch(`${API}/users/${userId}?select=firstName,lastName,username,image`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch {
    return { firstName: 'Usuario', lastName: `#${userId}`, image: '' };
  }
}

async function loadFeed() {
  const term = subInput.value.trim() || 'love';
  const url = `${API}/posts/search?q=${encodeURIComponent(term)}&limit=6`;
  reqUrl.textContent = `dummyjson.com/posts/search?q=${term}`;
  setStatus('pending', 'buscando');
  loadBtn.disabled = true;
  feedResult.innerHTML = '<div class="empty-state">Buscando publicaciones<span class="loading-dots"></span></div>';

  try {
    const res = await fetch(url);
    setStatus(res.ok ? 'ok' : 'err', res.status);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const posts = data.posts || [];

    if (posts.length === 0) {
      feedResult.innerHTML = '<div class="empty-state">Sin publicaciones para "' + escapeHtml(term) + '". Prueba otra palabra.</div>';
      return;
    }

    feedResult.innerHTML = '<div class="empty-state">Cargando autores<span class="loading-dots"></span></div>';

    const authors = await Promise.all(posts.map(p => fetchAuthor(p.userId)));

    feedResult.innerHTML = posts.map((p, i) => {
      const author = authors[i];
      const fullName = `${author.firstName || 'Usuario'} ${author.lastName || ''}`.trim();
      return `
        <div class="card" style="margin-bottom:10px;">
          <div style="display:flex; align-items:center; gap:10px;">
            ${author.image ? `<img src="${escapeHtml(author.image)}" alt="" style="width:32px; height:32px; border-radius:50%;">` : ''}
            <p class="card-meta">@${escapeHtml(author.username || ('user' + p.userId))} · ${escapeHtml(fullName)}</p>
          </div>
          <p class="card-title" style="margin-top:10px;">${escapeHtml(p.title)}</p>
          <p style="color:var(--text-dim); font-size:13.5px; margin:6px 0 0;">${escapeHtml(p.body.slice(0, 160))}${p.body.length > 160 ? '…' : ''}</p>
          <p class="card-meta" style="margin-top:10px;">
            👍 ${p.reactions?.likes ?? 0} · 👎 ${p.reactions?.dislikes ?? 0} · 👁 ${p.views ?? 0} vistas
          </p>
          ${p.tags?.length ? `<div style="margin-top:8px;">${p.tags.map(t => `<span class="pill">#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
        </div>
      `;
    }).join('');
  } catch (err) {
    setStatus('err', 'error');
    feedResult.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  } finally {
    loadBtn.disabled = false;
  }
}

loadBtn.addEventListener('click', loadFeed);
subInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') loadFeed(); });

loadFeed();
