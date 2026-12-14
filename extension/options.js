const $ = s => document.querySelector(s);
chrome.storage.local.get('settings', res => {
  const s = res.settings || {};
  $('#alwaysShow').checked = !!s.alwaysShow;
  $('#hideFullscreen').checked = s.hideFullscreen !== false;
  $('#hour12').checked = !!s.hour12;
  $('#soundOn').checked = s.soundOn !== false;
  $('#notificationsOn').checked = s.notificationsOn !== false;
  $('#opacity').value = s.opacity ?? 0.85;
  $('#pomoWork').value = s.pomoWork ?? 25;
  $('#pomoShort').value = s.pomoShort ?? 5;
});
$('#save').onclick = () => {
  chrome.storage.local.get('settings', res => {
    const s = res.settings || {};
    s.alwaysShow = $('#alwaysShow').checked;
    s.hideFullscreen = $('#hideFullscreen').checked;
    s.hour12 = $('#hour12').checked;
    s.soundOn = $('#soundOn').checked;
    s.notificationsOn = $('#notificationsOn').checked;
    s.opacity = Number($('#opacity').value);
    s.pomoWork = Number($('#pomoWork').value);
    s.pomoShort = Number($('#pomoShort').value);
    chrome.storage.local.set({ settings: s }, () => { $('#status').textContent = 'Saved!'; });
  });
};
$('#resetPos').onclick = () => {
  chrome.storage.local.get('settings', res => {
    const s = res.settings || {};
    s.position = { right: 18, bottom: 18 };
    chrome.storage.local.set({ settings: s }, () => { $('#status').textContent = 'Position reset!'; });
  });
};
