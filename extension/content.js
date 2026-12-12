(() => {
  if (window.top !== window.self) return;

  const host = document.createElement('div');
  host.id = 'friday-time-overlay-host';
  const shadow = host.attachShadow({ mode: 'closed' });

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = chrome.runtime.getURL('overlay.css');
  shadow.appendChild(link);

  const box = document.createElement('div');
  box.className = 'box';
  box.innerHTML = `
    <div class="hdr" id="hdr">
      <span id="lbl">F.R.I.D.A.Y.</span>
      <div style="display:flex;gap:4px">
        <button class="btn" id="exp-btn" title="Expand">+</button>
        <button class="btn" id="cls-btn" title="Hide">×</button>
      </div>
    </div>
    <div class="row">
      <span class="time" id="time">25:00</span>
      <button class="btn cyan" id="sp-btn">START</button>
    </div>
    <div class="exp" id="exp">
      <div class="row">
        <button class="btn" id="m-btn">-1m</button>
        <button class="btn" id="p-btn">+1m</button>
        <button class="btn" id="rst-btn">RESET</button>
        <button class="btn cyan" id="pip-btn">POP OUT</button>
      </div>
      <div class="sub" id="clk"></div>
    </div>
  `;
  shadow.appendChild(box);

  let st = null, cfg = null, expanded = false;

  function fmt(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h > 0 ? `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}` : `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
  }

  function render() {
    if (!st || !cfg) return;
    const fs = !!document.fullscreenElement && cfg.hideFullscreen;
    const show = !cfg.hidden && !fs && (st.running || cfg.alwaysShow);
    host.style.display = show ? 'block' : 'none';
    if (!show) return;

    const pos = cfg.position || { right: 18, bottom: 18 };
    host.style.right = pos.right !== undefined ? pos.right + 'px' : 'auto';
    host.style.bottom = pos.bottom !== undefined ? pos.bottom + 'px' : 'auto';
    host.style.left = pos.left !== undefined ? pos.left + 'px' : 'auto';
    host.style.top = pos.top !== undefined ? pos.top + 'px' : 'auto';
    box.style.opacity = cfg.opacity ?? 0.85;

    const el = st.accumulatedMs + (st.running && st.startedAt ? Date.now() - st.startedAt : 0);
    const ms = st.mode === 'timer' ? Math.max(0, st.durationMs - el) : el;
    shadow.getElementById('time').textContent = fmt(ms);
    shadow.getElementById('lbl').textContent = st.label || st.mode.toUpperCase();
    shadow.getElementById('sp-btn').textContent = st.running ? 'PAUSE' : 'START';
    shadow.getElementById('clk').textContent = new Date().toLocaleTimeString([], { hour12: cfg.hour12, hour: '2-digit', minute: '2-digit' });
  }

  // Dragging
  let drag = null;
  shadow.getElementById('hdr').addEventListener('mousedown', e => {
    if (e.target.tagName === 'BUTTON') return;
    const r = host.getBoundingClientRect();
    drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
  });
  window.addEventListener('mousemove', e => {
    if (!drag) return;
    host.style.left = Math.max(4, Math.min(innerWidth - 240, e.clientX - drag.dx)) + 'px';
    host.style.top = Math.max(4, Math.min(innerHeight - 70, e.clientY - drag.dy)) + 'px';
    host.style.right = 'auto'; host.style.bottom = 'auto';
  });
  window.addEventListener('mouseup', () => {
    if (!drag) return;
    drag = null;
    const r = host.getBoundingClientRect();
    chrome.storage.local.get('settings', res => {
      const s = res.settings || {};
      s.position = { left: Math.round(r.left), top: Math.round(r.top) };
      chrome.storage.local.set({ settings: s });
    });
  });

  shadow.getElementById('sp-btn').onclick = () => chrome.runtime.sendMessage({ type: 'timer-cmd', action: 'start-pause' });
  shadow.getElementById('rst-btn').onclick = () => chrome.runtime.sendMessage({ type: 'timer-cmd', action: 'reset' });
  shadow.getElementById('m-btn').onclick = () => chrome.runtime.sendMessage({ type: 'timer-cmd', action: 'adjust', deltaMs: -60000 });
  shadow.getElementById('p-btn').onclick = () => chrome.runtime.sendMessage({ type: 'timer-cmd', action: 'adjust', deltaMs: 60000 });
  shadow.getElementById('exp-btn').onclick = () => { expanded = !expanded; shadow.getElementById('exp').classList.toggle('open', expanded); };
  shadow.getElementById('cls-btn').onclick = () => {
    chrome.storage.local.get('settings', res => {
      const s = res.settings || {}; s.hidden = true; chrome.storage.local.set({ settings: s });
    });
  };
  shadow.getElementById('pip-btn').onclick = async () => {
    if (!('documentPictureInPicture' in window)) return;
    const pip = await window.documentPictureInPicture.requestWindow({ width: 300, height: 160 });
    pip.document.body.innerHTML = `<div style="background:#050c14;color:#eef2fb;font-family:monospace;height:100vh;display:flex;align-items:center;justify-content:center;font-size:28px" id="t">00:00</div>`;
    const iv = setInterval(() => { if (pip.closed) clearInterval(iv); else pip.document.getElementById('t').textContent = shadow.getElementById('time').textContent; }, 250);
  };

  chrome.runtime.sendMessage({ type: 'get-state' }, res => {
    if (res) { st = res.timerState; cfg = res.settings; render(); }
  });
  chrome.storage.onChanged.addListener(changes => {
    if (changes.timerState) st = changes.timerState.newValue;
    if (changes.settings) cfg = changes.settings.newValue;
    render();
  });

  setInterval(() => { if (!document.hidden) render(); }, 250);
  document.body.appendChild(host);
})();
