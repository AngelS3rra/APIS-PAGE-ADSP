const reqUrl = document.getElementById('reqUrl');
const reqStatus = document.getElementById('reqStatus');
const searchBtn = document.getElementById('searchBtn');
const searchInput = document.getElementById('searchInput');
const searchResult = document.getElementById('searchResult');

function setStatus(cls, text) {
  reqStatus.className = 'status ' + cls;
  reqStatus.textContent = text;
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

let currentAudio = null;

async function runSearch() {
  const term = searchInput.value.trim();
  if (!term) {
    searchResult.innerHTML = '<div class="empty-state">Escribe un artista o canción para buscar.</div>';
    return;
  }
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&limit=8`;
  reqUrl.textContent = `itunes.apple.com/search?term=${term}`;
  setStatus('pending', 'buscando');
  searchBtn.disabled = true;
  searchResult.innerHTML = '<div class="empty-state">Consultando catálogo<span class="loading-dots"></span></div>';

  try {
    const res = await fetch(url);
    setStatus(res.ok ? 'ok' : 'err', res.status);
    const data = await res.json();

    if (!data.results || data.results.length === 0) {
      searchResult.innerHTML = '<div class="empty-state">Sin resultados para esa búsqueda.</div>';
      return;
    }

    searchResult.innerHTML = data.results.map((t, i) => `
      <div class="card" style="display:flex; gap:14px; align-items:center; margin-bottom:10px;">
        <img src="${t.artworkUrl60}" alt="" style="width:52px; height:52px; border-radius:6px; flex-shrink:0;">
        <div style="flex:1; min-width:0;">
          <p class="card-title" style="margin-bottom:2px;">${escapeHtml(t.trackName || 'Sin título')}</p>
          <p class="card-meta">${escapeHtml(t.artistName || '')} · ${escapeHtml(t.collectionName || '')}</p>
        </div>
        ${t.previewUrl ? `<button class="btn secondary play-btn" data-src="${escapeHtml(t.previewUrl)}" data-idx="${i}" style="flex-shrink:0;">▶ Preview</button>` : ''}
      </div>
    `).join('');

    searchResult.querySelectorAll('.play-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const src = btn.getAttribute('data-src');
        if (currentAudio) {
          currentAudio.pause();
          currentAudio = null;
          searchResult.querySelectorAll('.play-btn').forEach(b => b.textContent = '▶ Preview');
        }
        if (btn.textContent.includes('▶')) {
          currentAudio = new Audio(src);
          currentAudio.play();
          btn.textContent = '⏸ Pausar';
          currentAudio.addEventListener('ended', () => { btn.textContent = '▶ Preview'; });
        } else {
          btn.textContent = '▶ Preview';
        }
      });
    });
  } catch (err) {
    setStatus('err', 'error');
    searchResult.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  } finally {
    searchBtn.disabled = false;
  }
}

searchBtn.addEventListener('click', runSearch);
searchInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') runSearch(); });
