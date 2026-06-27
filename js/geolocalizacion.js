const btn = document.getElementById('locateBtn');
const result = document.getElementById('geoResult');
const mapEl = document.getElementById('map');
const reqUrl = document.getElementById('reqUrl');
const reqStatus = document.getElementById('reqStatus');

let map = null;
let marker = null;

function setStatus(cls, text) {
  reqStatus.className = 'status ' + cls;
  reqStatus.textContent = text;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function showMap(latitude, longitude, popupHtml) {
  mapEl.style.display = 'block';

  if (!map) {
    map = L.map(mapEl).setView([latitude, longitude], 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    marker = L.marker([latitude, longitude]).addTo(map);
  } else {
    map.setView([latitude, longitude], 15);
    marker.setLatLng([latitude, longitude]);
    map.invalidateSize();
  }

  marker.bindPopup(popupHtml).openPopup();
}

btn.addEventListener('click', () => {
  if (!('geolocation' in navigator)) {
    setStatus('err', '500');
    result.innerHTML = '<div class="empty-state">Este navegador no soporta la Geolocation API.</div>';
    return;
  }

  setStatus('pending', 'pidiendo permiso');
  btn.disabled = true;
  result.innerHTML = '<div class="empty-state">Esperando permiso del navegador<span class="loading-dots"></span></div>';

  navigator.geolocation.getCurrentPosition(async (pos) => {
    const { latitude, longitude, accuracy } = pos.coords;
    reqUrl.textContent = `lat: ${latitude.toFixed(5)}, lon: ${longitude.toFixed(5)}`;
    setStatus('pending', 'geocoding');

    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=14&addressdetails=1`;
      const res = await fetch(url, { headers: { 'Accept-Language': 'es' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();

      setStatus('ok', '200');

      const addr = data.address || {};
      const direccion = data.display_name || 'Dirección no disponible';

      showMap(latitude, longitude, `<strong>Estás aquí</strong><br>${escapeHtml(direccion)}`);

      result.innerHTML = `
        <div class="result-grid" style="grid-template-columns: 1fr 1fr;">
          <div class="card">
            <p class="card-meta">LATITUD</p>
            <p class="card-title">${latitude.toFixed(6)}</p>
          </div>
          <div class="card">
            <p class="card-meta">LONGITUD</p>
            <p class="card-title">${longitude.toFixed(6)}</p>
          </div>
          <div class="card">
            <p class="card-meta">PRECISIÓN</p>
            <p class="card-title">±${Math.round(accuracy)} m</p>
          </div>
          <div class="card">
            <p class="card-meta">CIUDAD / REGIÓN</p>
            <p class="card-title">${escapeHtml(addr.city || addr.town || addr.village || addr.state || '—')}</p>
          </div>
        </div>
        <p style="margin-top:16px; color:var(--text-dim); font-size:14.5px;">
          <strong style="color:var(--text);">Dirección aproximada:</strong> ${escapeHtml(direccion)}
        </p>
        <p class="panel-title" style="margin-top:24px;">Respuesta JSON (Nominatim)</p>
        <div class="json-view">${escapeHtml(JSON.stringify(data, null, 2))}</div>
      `;
    } catch (err) {
      setStatus('err', 'error');
      result.innerHTML = `<div class="empty-state">No se pudo contactar al servicio de geocodificación.<br>${escapeHtml(err.message)}</div>`;
    } finally {
      btn.disabled = false;
    }
  }, (err) => {
    setStatus('err', 'denegado');
    btn.disabled = false;
    let msg = 'No se pudo obtener la ubicación.';
    if (err.code === 1) msg = 'Permiso de ubicación denegado. Habilítalo en la configuración del navegador para este sitio.';
    if (err.code === 2) msg = 'La posición no está disponible en este momento.';
    if (err.code === 3) msg = 'La solicitud de ubicación tardó demasiado.';
    result.innerHTML = `<div class="empty-state">${escapeHtml(msg)}</div>`;
  }, { enableHighAccuracy: true, timeout: 10000 });
});
