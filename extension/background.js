const DEFAULT_STATE = {
  mode: 'timer',
  running: false,
  startedAt: null,
  accumulatedMs: 0,
  durationMs: 25 * 60000,
  label: 'Focus',
  habit: 'study',
  laps: [],
  pomodoro: { on: false, phase: 'work', round: 1 },
  finishedAt: null
};

const DEFAULT_SETTINGS = {
  alwaysShow: false,
  hidden: false,
  position: { right: 18, bottom: 18 },
  size: 'medium',
  opacity: 0.85,
  siteMode: 'all',
  siteList: '',
  hideFullscreen: true,
  hour12: false,
  secondTz: '',
  soundOn: true,
  volume: 0.6,
  notificationsOn: true,
  pomoWork: 25,
  pomoShort: 5,
  pomoLong: 15,
  appOrigins: 'http://localhost\nhttps://f-r-i-d-a-y.vercel.app'
};

async function getStore() {
  const res = await chrome.storage.local.get(['timerState', 'settings', 'pendingSessions']);
  return {
    timerState: { ...DEFAULT_STATE, ...(res.timerState || {}) },
    settings: { ...DEFAULT_SETTINGS, ...(res.settings || {}) },
    pendingSessions: res.pendingSessions || []
  };
}

// Timestamp math: elapsed = accumulatedMs + (running ? Date.now() - startedAt : 0)
function getElapsed(st) {
  return st.accumulatedMs + (st.running && st.startedAt ? Date.now() - st.startedAt : 0);
}

async function syncAlarmAndBadge(st) {
  await chrome.alarms.clear('timer-finish');
  await chrome.alarms.clear('badge-tick');
  if (st.running) {
    if (st.mode === 'timer') {
      const rem = Math.max(0, st.durationMs - getElapsed(st));
      if (rem > 0) chrome.alarms.create('timer-finish', { when: Date.now() + rem });
      else await handleFinish();
    }
    chrome.alarms.create('badge-tick', { periodInMinutes: 1 });
  }
  updateBadge(st);
}

function updateBadge(st) {
  if (!st.running) {
    chrome.action.setBadgeText({ text: '' });
    chrome.action.setTitle({ title: 'F.R.I.D.A.Y. Time Overlay' });
    return;
  }
  const ms = st.mode === 'timer' ? Math.max(0, st.durationMs - getElapsed(st)) : getElapsed(st);
  const mins = Math.ceil(ms / 60000);
  chrome.action.setBadgeText({ text: `${mins}m` });
  chrome.action.setBadgeBackgroundColor({ color: st.pomodoro?.phase === 'break' ? '#4fd8f0' : '#ff8a2a' });
  chrome.action.setTitle({ title: `${mins}m | ${st.label || st.mode}` });
}

async function playSound(volume) {
  try {
    const existing = await chrome.offscreen.hasDocument();
    if (!existing) {
      await chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['AUDIO_PLAYBACK'],
        justification: 'Play soft timer completion chime'
      });
    }
    chrome.runtime.sendMessage({ type: 'play-chime', volume });
  } catch (_) {}
}

async function handleFinish() {
  const { timerState: st, settings } = await getStore();
  st.running = false;
  st.accumulatedMs = st.durationMs;
  st.finishedAt = Date.now();
  await chrome.storage.local.set({ timerState: st });
  updateBadge(st);

  if (settings.soundOn) await playSound(settings.volume);
  if (settings.notificationsOn) {
    chrome.notifications.create('friday-timer-done', {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'F.R.I.D.A.Y. Timer Finished',
      message: `${st.label || 'Timer'} complete.`,
      buttons: [{ title: 'SNOOZE 5 MIN' }, { title: 'DONE' }],
      requireInteraction: true
    });
  }
}

chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name === 'timer-finish') await handleFinish();
  else if (alarm.name === 'badge-tick') {
    const { timerState } = await getStore();
    updateBadge(timerState);
  }
});

chrome.notifications.onButtonClicked.addListener(async (id, btnIdx) => {
  if (id !== 'friday-timer-done') return;
  const { timerState: st } = await getStore();
  if (btnIdx === 0) {
    st.durationMs = 5 * 60000; st.accumulatedMs = 0; st.startedAt = Date.now(); st.running = true; st.finishedAt = null;
  } else {
    st.finishedAt = null;
  }
  await chrome.storage.local.set({ timerState: st });
  await syncAlarmAndBadge(st);
  chrome.notifications.clear(id);
});

chrome.commands.onCommand.addListener(async cmd => {
  const { timerState: st, settings } = await getStore();
  if (cmd === 'start-pause') {
    if (st.running) { st.accumulatedMs = getElapsed(st); st.running = false; st.startedAt = null; }
    else { st.startedAt = Date.now(); st.running = true; st.finishedAt = null; }
    await chrome.storage.local.set({ timerState: st });
    await syncAlarmAndBadge(st);
  } else if (cmd === 'reset-timer') {
    st.running = false; st.accumulatedMs = 0; st.startedAt = null; st.finishedAt = null; st.laps = [];
    await chrome.storage.local.set({ timerState: st });
    await syncAlarmAndBadge(st);
  } else if (cmd === 'toggle-overlay') {
    settings.hidden = !settings.hidden;
    await chrome.storage.local.set({ settings });
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    const { timerState: st, settings } = await getStore();
    if (msg.type === 'timer-cmd') {
      if (msg.action === 'start-pause') {
        if (st.running) { st.accumulatedMs = getElapsed(st); st.running = false; st.startedAt = null; }
        else { st.startedAt = Date.now(); st.running = true; st.finishedAt = null; }
      } else if (msg.action === 'reset') {
        st.running = false; st.accumulatedMs = 0; st.startedAt = null; st.finishedAt = null; st.laps = [];
      } else if (msg.action === 'lap') {
        st.laps.unshift(getElapsed(st));
      } else if (msg.action === 'set-mode') {
        st.mode = msg.mode; st.running = false; st.accumulatedMs = 0; st.startedAt = null;
      } else if (msg.action === 'set-duration') {
        st.durationMs = msg.durationMs; st.accumulatedMs = 0; st.running = false; st.finishedAt = null;
      } else if (msg.action === 'adjust') {
        st.durationMs = Math.max(60000, st.durationMs + msg.deltaMs);
      } else if (msg.action === 'snooze') {
        st.durationMs = 5 * 60000; st.accumulatedMs = 0; st.startedAt = Date.now(); st.running = true; st.finishedAt = null;
      } else if (msg.action === 'start-from-app') {
        st.mode = msg.mode || 'timer'; st.durationMs = msg.durationMs || 25*60000; st.label = msg.label || 'Focus'; st.habit = msg.habit || 'study';
        st.accumulatedMs = 0; st.startedAt = Date.now(); st.running = true; st.finishedAt = null;
      }
      await chrome.storage.local.set({ timerState: st });
      await syncAlarmAndBadge(st);
      sendResponse({ ok: true, timerState: st });
    } else if (msg.type === 'get-state') {
      sendResponse({ timerState: st, settings });
    }
  })();
  return true;
});

chrome.runtime.onStartup.addListener(async () => {
  const { timerState: st } = await getStore();
  await syncAlarmAndBadge(st);
});
