# F.R.I.D.A.Y. 3D Holographic Desktop Assistant

A transparent, click-through, always-on-top Electron + Three.js desktop assistant featuring a holographic butler avatar that idles on your screen, walks to UI coordinates, reaches out to click targets, speaks via TTS, and routes commands through Claude.

## Setup
```bash
cd desktop-assistant
npm install
npm start
```

## Where to Get the 3D Model & Animations
- **Humanoid Model**: Ready Player Me (`readyplayer.me`) or Mixamo (`mixamo.com`) — export as **GLB** (Mixamo-compatible skeleton) and save as `desktop-assistant/assets/butler.glb`.
- **Animations**: Download from **Mixamo** (`Idle`, `Walking`, `Turn`, `ButtonPress`, `Talking`) as FBX/GLB and blend them with `THREE.AnimationMixer` using `config.json`.
- **OS Click Automation**: Install `@nut-tree/nut-js` (cross-platform) or `xdotool` (Linux) for `main.js` `os-click`.
