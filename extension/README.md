# F.R.I.D.A.Y. Time Overlay (Chrome / Edge Extension)

A Manifest V3 browser extension that floats a HUD stopwatch, countdown/Pomodoro timer, and clock over every website you open, even when the F.R.I.D.A.Y. web app tab is closed.

## How to Load Unpacked (Chrome & Edge)
1. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge).
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `extension/` folder.
4. Pin the **F.R.I.D.A.Y. Time Overlay** icon to your toolbar.

## Keyboard Shortcuts
- `Alt+Shift+S`: Start / Pause
- `Alt+Shift+R`: Reset
- `Alt+Shift+F`: Show / Hide overlay
(Customize anytime at `chrome://extensions/shortcuts`.)

## Permissions Explained
- `storage`: Saves timer state, settings, and overlay position locally (`chrome.storage.local`).
- `alarms`: Schedules exact countdown completion even when the service worker sleeps.
- `notifications`: Fires completion alerts with **SNOOZE 5 MIN** and **DONE** buttons.
- `offscreen`: Plays the Web Audio API completion chime from an offscreen document.

## Known Limits
- Browser-internal pages (`chrome://`, `edge://`, New Tab, Chrome Web Store) block content scripts by browser security policy.
- Document Picture-in-Picture (**POP OUT**) requires Chrome or Edge on desktop.

## Manual Test Checklist
1. Start a 25-minute timer in the popup, close the F.R.I.D.A.Y. tab, and open any website — confirm the floating overlay appears with the matching time.
2. Drag the overlay to a new corner and open another tab — confirm the position syncs.
3. Let a 1-minute timer finish in the background — confirm the notification and chime fire.
