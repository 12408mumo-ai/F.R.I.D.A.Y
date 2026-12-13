import * as THREE from '../node_modules/three/build/three.module.js';
import { routeCommand } from '../ai/commandRouter.js';

const config = await fetch('../config.json').then(r => r.json());

// Scene & Transparent Renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.4, 6);

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

// Custom Hologram Shader (Fresnel rim + scanlines + flicker + additive glow)
const holoMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(config.hologramColor) },
    uRim: { value: new THREE.Color(config.rimColor) }
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewPos;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vViewPos = -mvPos.xyz;
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mvPos;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uColor;
    uniform vec3 uRim;
    varying vec3 vNormal;
    varying vec3 vViewPos;
    varying vec2 vUv;
    void main() {
      vec3 n = normalize(vNormal);
      vec3 v = normalize(vViewPos);
      float fresnel = pow(1.0 - abs(dot(n, v)), 2.2);
      float scan = 0.85 + 0.15 * sin(vUv.y * 140.0 + uTime * 6.0);
      float flicker = 0.94 + 0.06 * sin(uTime * 23.0);
      vec3 col = mix(uColor, uRim, fresnel) * scan * flicker;
      gl_FragColor = vec4(col, (0.35 + fresnel * 0.65) * flicker);
    }
  `
});

// Procedural Holographic Butler Avatar (replaced by Mixamo GLB when assets/butler.glb is added)
const avatar = new THREE.Group();
const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.75, 16), holoMat);
body.position.y = 1.05;
const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), holoMat);
head.position.y = 1.62;
const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), holoMat);
rightArm.position.set(0.26, 1.12, 0);
const baseGlow = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.42, 32), holoMat);
baseGlow.rotation.x = -Math.PI / 2;
avatar.add(body, head, rightArm, baseGlow);
scene.add(avatar);

function screenToWorld(px, py) {
  const ndcX = (px / innerWidth) * 2 - 1;
  const ndcY = -(py / innerHeight) * 2 + 1;
  const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
  const dir = vec.sub(camera.position).normalize();
  const dist = -camera.position.z / dir.z;
  return camera.position.clone().add(dir.multiplyScalar(dist));
}

const idleWorld = screenToWorld(innerWidth * config.idlePosition.xRatio, innerHeight * config.idlePosition.yRatio);
avatar.position.copy(idleWorld);

// Finite State Machine
let state = 'IDLE'; // IDLE | LISTENING | WALKING | ACTION | SPEAKING | FREE_ROAM
let targetPos = idleWorld.clone();
let pendingClick = null;

function speak(text) {
  if (!('speechSynthesis' in window) || !text) return;
  const u = new SpeechSynthesisUtterance(text);
  u.onstart = () => { state = 'SPEAKING'; };
  u.onend = () => { if (state === 'SPEAKING') state = 'IDLE'; };
  speechSynthesis.speak(u);
}

async function handleCommand(text) {
  const res = await routeCommand(text, config);
  if (res.speech) speak(res.speech);
  if (res.action === 'click' && config.targets[res.target]) {
    const pt = config.targets[res.target];
    pendingClick = pt;
    targetPos = screenToWorld(pt.x, pt.y);
    state = 'WALKING';
  } else if (res.action === 'roam') {
    targetPos = screenToWorld(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * 0.8);
    state = 'FREE_ROAM';
  }
}

document.getElementById('run').onclick = () => handleCommand(document.getElementById('cmd').value);
document.getElementById('cmd').onkeydown = e => { if (e.key === 'Enter') handleCommand(e.target.value); };

// Click-through hit testing
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
window.addEventListener('mousemove', e => {
  mouse.x = (e.clientX / innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hit = raycaster.intersectObject(avatar, true).length > 0 || e.target.closest('#hud-bar');
  window.fridayDesktop?.setIgnoreMouse(!hit);
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const t = clock.elapsedTime;
  holoMat.uniforms.uTime.value = t;

  if (state === 'IDLE') {
    body.position.y = 1.05 + Math.sin(t * 2.0) * 0.012; // subtle breathing
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0, 0.1);
  } else if (state === 'WALKING' || state === 'FREE_ROAM') {
    const dir = targetPos.clone().sub(avatar.position);
    const dist = dir.length();
    if (dist > 0.08) {
      avatar.position.add(dir.normalize().multiplyScalar(Math.min(dist, dt * 2.2)));
      avatar.rotation.y = Math.atan2(dir.x, dir.z);
    } else if (state === 'WALKING' && pendingClick) {
      state = 'ACTION';
      rightArm.rotation.z = -1.2; // reach up
      setTimeout(async () => {
        await window.fridayDesktop?.osClick(pendingClick.x, pendingClick.y);
        pendingClick = null;
        targetPos = idleWorld.clone();
        state = 'WALKING';
      }, 450);
    } else {
      state = 'IDLE';
      avatar.rotation.y = 0;
    }
  }
  renderer.render(scene, camera);
}
animate();
