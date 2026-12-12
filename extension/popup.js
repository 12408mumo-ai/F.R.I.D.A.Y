const $ = s => document.querySelector(s);
function fmt(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
}
function update() {
  chrome.runtime.sendMessage({ type: 'get-state' }, res => {
    if (!res) return;
    const st = res.timerState;
    const el = st.accumulatedMs + (st.running && st.startedAt ? Date.now() - st.startedAt : 0);
    const ms = st.mode === 'timer' ? Math.max(0, st.durationMs - el) : el;
    $('#time').textContent = fmt(ms);
    $('#sp').textContent = st.running ? 'PAUSE' : 'START';
  });
}
$('#sp').onclick = () => chrome.runtime.sendMessage({ type: 'timer-cmd', action: 'start-pause' }, update);
$('#rst').onclick = () => chrome.runtime.sendMessage({ type: 'timer-cmd', action: 'reset' }, update);
$('#tog').onclick = () => chrome.storage.local.get('settings', r => {
  const s = r.settings || {}; s.hidden = !s.hidden; chrome.storage.local.set({ settings: s });
});
$('#opt').onclick = () => chrome.runtime.openOptionsPage();
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => chrome.runtime.sendMessage({ type: 'timer-cmd', action: 'set-duration', durationMs: +b.dataset.m * 60000 }, update));
update();
setInterval(update, 250);
