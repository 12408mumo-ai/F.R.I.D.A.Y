window.addEventListener('message', e => {
  if (e.source !== window || !e.data || typeof e.data.type !== 'string') return;
  if (e.data.type === 'friday:start') {
    chrome.runtime.sendMessage({ type: 'timer-cmd', action: 'start-from-app', ...e.data });
  } else if (e.data.type === 'friday:getState') {
    chrome.runtime.sendMessage({ type: 'get-state' }, res => {
      window.postMessage({ type: 'friday:state', ...res }, '*');
    });
  }
});
