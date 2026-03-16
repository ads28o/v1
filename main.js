// ============================================================
// MAIN GAME — Realm of the Iron Crown
// ============================================================

import { CONFIG, EUROPE_DATA } from './config.js';
import { Player } from './entities/player.js';
import { TerrainSystem } from './world/terrain.js';
import { TimeSystem } from './systems/time.js';

let THREE;
let scene, camera, renderer, clock;
let player, terrain, timeSystem;
let sunLight, ambientLight;
let waterPlane;

// Input state
const input = {
  forward: false, backward: false, left: false, right: false,
  sprint: false, attack: false, heavyAttack: false,
  block: false, dodge: false, interact: false,
  cycleTarget: false, inventory: false,
  mouseX: 0, mouseY: 0, mouseDX: 0, mouseDY: 0,
  rightMouse: false,
};

// Camera control
let cameraYaw = Math.PI;
let cameraPitch = 0.3;
let cameraDistance = CONFIG.CAM_DIST;

// Player 3D model (simple capsule for now)
let playerMesh;
let playerModel;

// UI references
let hudElements = {};

// Game state
let gameState = 'playing'; // 'playing', 'inventory', 'dialogue', 'medical', 'paused', 'dead'
let showMinimap = true;
let minimapCtx;

async function init() {
  // Three.js loaded via script tag
  THREE = window.THREE;

  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87CEEB);
  scene.fog = new THREE.Fog(0x87CEEB, CONFIG.FOG_NEAR, CONFIG.FOG_FAR);

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  document.getElementById('game-canvas').appendChild(renderer.domElement);

  // Camera
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 2000);
  camera.position.set(0, CONFIG.CAM_HEIGHT, CONFIG.CAM_DIST);

  // Clock
  clock = new THREE.Clock();

  // Lighting
  sunLight = new THREE.DirectionalLight(0xffeedd, 1.0);
  sunLight.position.set(100, 200, 100);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = CONFIG.SHADOW_MAP;
  sunLight.shadow.mapSize.height = CONFIG.SHADOW_MAP;
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 500;
  sunLight.shadow.camera.left = -100;
  sunLight.shadow.camera.right = 100;
  sunLight.shadow.camera.top = 100;
  sunLight.shadow.camera.bottom = -100;
  scene.add(sunLight);

  ambientLight = new THREE.AmbientLight(0x404060, 0.3);
  scene.add(ambientLight);

  // Hemisphere light for sky/ground
  const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x3a5a2a, 0.3);
  scene.add(hemiLight);

  // Water plane (large, at water level)
  const waterGeo = new THREE.PlaneGeometry(50000, 50000);
  const waterMat = new THREE.MeshLambertMaterial({
    color: 0x2a5a8a,
    transparent: true,
    opacity: 0.7,
  });
  waterPlane = new THREE.Mesh(waterGeo, waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = CONFIG.WATER_LEVEL;
  scene.add(waterPlane);

  // Initialize systems
  player = new Player();
  terrain = new TerrainSystem(scene);
  timeSystem = new TimeSystem();

  // Time events
  timeSystem.onEvent((type, data) => {
    if (type === 'omen') {
      showNotification(`⚠ ${data.label}`, data.type === 'good' ? '#8a8' : '#a66');
    } else if (type === 'feast_day') {
      showNotification(`☩ ${data}`, '#dda');
    } else if (type === 'church_bells') {
      showNotification('Church bells ring in the distance...', '#aab');
    }
  });

  // Player mesh (knight-like figure)
  createPlayerModel();

  // Set initial terrain height
  player.y = terrain.getHeightAt(player.x, player.z);

  // Input setup
  setupInput();

  // HUD
  setupHUD();

  // Minimap canvas
  const mmCanvas = document.getElementById('minimap-canvas');
  if (mmCanvas) {
    minimapCtx = mmCanvas.getContext('2d');
  }

  // Window resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Start game loop
  animate();
}

function createPlayerModel() {
  // Simple knight figure using basic geometry
  const group = new THREE.Group();

  // Body (torso)
  const bodyGeo = new THREE.BoxGeometry(0.6, 0.9, 0.35);
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x5a4a3a });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.1;
  body.castShadow = true;
  group.add(body);

  // Head
  const headGeo = new THREE.SphereGeometry(0.18, 8, 8);
  const headMat = new THREE.MeshLambertMaterial({ color: 0xd4a574 });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 1.75;
  head.castShadow = true;
  group.add(head);

  // Helmet
  const helmetGeo = new THREE.SphereGeometry(0.21, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const helmetMat = new THREE.MeshLambertMaterial({ color: 0x666666 });
  const helmet = new THREE.Mesh(helmetGeo, helmetMat);
  helmet.position.y = 1.78;
  helmet.castShadow = true;
  group.add(helmet);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.18, 0.7, 0.18);
  const armMat = new THREE.MeshLambertMaterial({ color: 0x5a4a3a });
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-0.45, 1.1, 0);
  leftArm.castShadow = true;
  group.add(leftArm);
  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(0.45, 1.1, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.22, 0.8, 0.22);
  const legMat = new THREE.MeshLambertMaterial({ color: 0x3a3530 });
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(-0.15, 0.4, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);
  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(0.15, 0.4, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // Sword (right hand)
  const swordGeo = new THREE.BoxGeometry(0.04, 0.9, 0.02);
  const swordMat = new THREE.MeshLambertMaterial({ color: 0xaaaaaa });
  const sword = new THREE.Mesh(swordGeo, swordMat);
  sword.position.set(0.55, 1.0, 0.2);
  sword.rotation.z = -0.3;
  group.add(sword);

  // Hilt
  const hiltGeo = new THREE.BoxGeometry(0.03, 0.2, 0.03);
  const hiltMat = new THREE.MeshLambertMaterial({ color: 0x4a3520 });
  const hilt = new THREE.Mesh(hiltGeo, hiltMat);
  hilt.position.set(0.55, 0.55, 0.2);
  hilt.rotation.z = -0.3;
  group.add(hilt);

  // Crossguard
  const guardGeo = new THREE.BoxGeometry(0.18, 0.03, 0.03);
  const guard = new THREE.Mesh(guardGeo, new THREE.MeshLambertMaterial({ color: 0x888888 }));
  guard.position.set(0.55, 0.62, 0.2);
  guard.rotation.z = -0.3;
  group.add(guard);

  playerMesh = group;
  playerModel = { body, head, leftArm, rightArm, leftLeg, rightLeg, sword };
  scene.add(group);
}

function setupInput() {
  document.addEventListener('keydown', (e) => {
    switch (e.code) {
      case 'KeyW': input.forward = true; break;
      case 'KeyS': input.backward = true; break;
      case 'KeyA': input.left = true; break;
      case 'KeyD': input.right = true; break;
      case 'ShiftLeft': input.sprint = true; break;
      case 'Space': input.dodge = true; break;
      case 'KeyF': input.interact = true; break;
      case 'Tab': e.preventDefault(); input.cycleTarget = true; break;
      case 'KeyI': input.inventory = !input.inventory; toggleInventory(); break;
      case 'KeyM': showMinimap = !showMinimap; break;
      case 'Escape':
        if (gameState === 'inventory') { input.inventory = false; toggleInventory(); }
        else togglePause();
        break;
      case 'KeyQ': input.block = true; player.combat.startBlock(); break;
    }
  });

  document.addEventListener('keyup', (e) => {
    switch (e.code) {
      case 'KeyW': input.forward = false; break;
      case 'KeyS': input.backward = false; break;
      case 'KeyA': input.left = false; break;
      case 'KeyD': input.right = false; break;
      case 'ShiftLeft': input.sprint = false; break;
      case 'Space': input.dodge = false; break;
      case 'KeyF': input.interact = false; break;
      case 'KeyQ': input.block = false; player.combat.endBlock(); break;
    }
  });

  // Mouse
  document.addEventListener('mousemove', (e) => {
    input.mouseDX = e.movementX || 0;
    input.mouseDY = e.movementY || 0;
  });

  document.addEventListener('mousedown', (e) => {
    if (e.button === 0) input.attack = true;
    if (e.button === 2) input.heavyAttack = true;

    // Request pointer lock for camera control
    if (gameState === 'playing') {
      renderer.domElement.requestPointerLock();
    }
  });

  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.attack = false;
    if (e.button === 2) input.heavyAttack = false;
  });

  document.addEventListener('wheel', (e) => {
    cameraDistance = Math.max(2, Math.min(15, cameraDistance + e.deltaY * 0.01));
  });

  // Disable context menu
  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
}

function animate() {
  requestAnimationFrame(animate);

  if (gameState === 'paused') return;

  const dt = Math.min(clock.getDelta(), 0.05); // Cap delta time

  // Update time
  timeSystem.update(dt);

  // Update player
  player.isRunning = input.sprint;
  player.isSprinting = input.sprint && (input.forward || input.backward || input.left || input.right);

  const playerResult = player.update(dt, terrain, input);

  // Handle dodge
  if (input.dodge && player.combat.canDodge(player.stamina)) {
    player.combat.executeDodge();
    player.stamina -= CONFIG.DODGE_COST;
    input.dodge = false;
  }

  // Handle attack
  if (input.attack && player.combat.canAttack(player.stamina)) {
    const effects = player.anatomy.getAggregateEffects();
    const strike = player.combat.executeAttack(player.equipment.weapon, 'slash_mid', effects);
    if (strike) {
      player.stamina -= strike.staminaCost;
      player.addSkillXP('swordsmanship', 2);
      animateAttack();
    }
    input.attack = false;
  }

  if (input.heavyAttack && player.combat.canAttack(player.stamina)) {
    const effects = player.anatomy.getAggregateEffects();
    const strike = player.combat.executeAttack(player.equipment.weapon, 'heavy_overhead', effects);
    if (strike) {
      player.stamina -= strike.staminaCost;
      player.addSkillXP('swordsmanship', 4);
      animateAttack(true);
    }
    input.heavyAttack = false;
  }

  // Target zone cycling
  if (input.cycleTarget) {
    player.combat.cycleTargetZone();
    input.cycleTarget = false;
  }

  // Update terrain chunks
  terrain.updateChunks(player.x, player.z, THREE);

  // Update camera
  updateCamera(dt);

  // Update lighting from time system
  updateLighting();

  // Update water plane position (follow player)
  waterPlane.position.x = player.x;
  waterPlane.position.z = player.z;

  // Update player mesh
  if (playerMesh) {
    playerMesh.position.set(player.x, player.y, player.z);
    playerMesh.rotation.y = player.rotation;

    // Simple walk animation
    if (player.vx !== 0 || player.vz !== 0) {
      const t = clock.elapsedTime * (player.isSprinting ? 8 : 5);
      if (playerModel.leftLeg) playerModel.leftLeg.rotation.x = Math.sin(t) * 0.4;
      if (playerModel.rightLeg) playerModel.rightLeg.rotation.x = -Math.sin(t) * 0.4;
      if (playerModel.leftArm) playerModel.leftArm.rotation.x = -Math.sin(t) * 0.3;
      if (playerModel.rightArm && !attackAnimating) playerModel.rightArm.rotation.x = Math.sin(t) * 0.3;
    }
  }

  // Update shadow camera to follow player
  sunLight.position.set(player.x + 100, 200, player.z + 100);
  sunLight.target.position.set(player.x, player.y, player.z);
  sunLight.target.updateMatrixWorld();
  sunLight.shadow.camera.updateProjectionMatrix();

  // Update HUD
  updateHUD();

  // Render
  renderer.render(scene, camera);
}

function updateCamera(dt) {
  // Camera rotation from mouse
  if (document.pointerLockElement) {
    cameraYaw -= input.mouseDX * CONFIG.CAM_ROT_SPEED;
    cameraPitch -= input.mouseDY * CONFIG.CAM_ROT_SPEED;
    cameraPitch = Math.max(0.05, Math.min(1.2, cameraPitch));
  }
  input.mouseDX = 0;
  input.mouseDY = 0;

  // Set player rotation to face camera direction
  player.rotation = cameraYaw + Math.PI;

  // Third person camera
  const targetX = player.x - Math.sin(cameraYaw) * Math.cos(cameraPitch) * cameraDistance;
  const targetY = player.y + CONFIG.CAM_HEIGHT + Math.sin(cameraPitch) * cameraDistance;
  const targetZ = player.z - Math.cos(cameraYaw) * Math.cos(cameraPitch) * cameraDistance;

  camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), CONFIG.CAM_SMOOTH + 0.1);
  camera.lookAt(player.x, player.y + CONFIG.PLAYER_HEIGHT * 0.7, player.z);
}

function updateLighting() {
  const ls = timeSystem.getFormattedState().lighting;

  // Sun
  sunLight.intensity = ls.sunIntensity;
  sunLight.color.setRGB(ls.sunColor.r, ls.sunColor.g, ls.sunColor.b);

  // Ambient
  ambientLight.intensity = ls.ambientIntensity;

  // Sky color
  const skyR = ls.skyColor.r;
  const skyG = ls.skyColor.g;
  const skyB = ls.skyColor.b;
  scene.background.setRGB(skyR, skyG, skyB);
  scene.fog.color.setRGB(skyR, skyG, skyB);

  // Fog density from time
  scene.fog.near = CONFIG.FOG_NEAR * (1 - ls.fogDensity * 0.5);
  scene.fog.far = CONFIG.FOG_FAR * (1 - ls.fogDensity * 0.3);

  // Exposure for dramatic lighting
  renderer.toneMappingExposure = 0.8 + ls.sunIntensity * 0.4;
}

// Attack animation
let attackAnimating = false;
function animateAttack(heavy = false) {
  attackAnimating = true;
  const arm = playerModel.rightArm;
  const sword = playerModel.sword;
  if (!arm) return;

  const duration = heavy ? 600 : 300;
  const startTime = performance.now();

  function animFrame() {
    const elapsed = performance.now() - startTime;
    const t = Math.min(1, elapsed / duration);

    // Swing arc
    if (t < 0.4) {
      const st = t / 0.4;
      arm.rotation.x = -st * (heavy ? 2.0 : 1.5);
      arm.rotation.z = -st * 0.5;
    } else {
      const st = (t - 0.4) / 0.6;
      arm.rotation.x = -(1 - st) * (heavy ? 2.0 : 1.5);
      arm.rotation.z = -(1 - st) * 0.5;
    }

    if (t < 1) {
      requestAnimationFrame(animFrame);
    } else {
      arm.rotation.x = 0;
      arm.rotation.z = 0;
      attackAnimating = false;
    }
  }
  requestAnimationFrame(animFrame);
}

// ============================================================
// HUD
// ============================================================

function setupHUD() {
  hudElements = {
    health: document.getElementById('health-fill'),
    stamina: document.getElementById('stamina-fill'),
    hunger: document.getElementById('hunger-fill'),
    thirst: document.getElementById('thirst-fill'),
    time: document.getElementById('time-display'),
    date: document.getElementById('date-display'),
    location: document.getElementById('location-display'),
    compass: document.getElementById('compass'),
    targetZone: document.getElementById('target-zone'),
    weaponInfo: document.getElementById('weapon-info'),
    omenDisplay: document.getElementById('omen-display'),
    bloodLevel: document.getElementById('blood-level'),
    painLevel: document.getElementById('pain-level'),
    notifications: document.getElementById('notifications'),
    minimap: document.getElementById('minimap-canvas'),
    speed: document.getElementById('speed-display'),
    coords: document.getElementById('coords-display'),
  };
}

function updateHUD() {
  const state = player.getState();
  const timeState = timeSystem.getFormattedState();

  // Bars
  if (hudElements.health) {
    const pct = (state.health / state.maxHealth) * 100;
    hudElements.health.style.width = pct + '%';
    hudElements.health.style.backgroundColor = pct < 25 ? '#a33' : pct < 50 ? '#a83' : '#3a7';
  }
  if (hudElements.stamina) {
    hudElements.stamina.style.width = (state.stamina / state.maxStamina) * 100 + '%';
  }
  if (hudElements.hunger) {
    hudElements.hunger.style.width = state.hunger + '%';
    hudElements.hunger.style.backgroundColor = state.hunger < 20 ? '#a33' : '#a83';
  }
  if (hudElements.thirst) {
    hudElements.thirst.style.width = state.thirst + '%';
    hudElements.thirst.style.backgroundColor = state.thirst < 20 ? '#a33' : '#38a';
  }

  // Time & Date
  if (hudElements.time) hudElements.time.textContent = timeState.time;
  if (hudElements.date) hudElements.date.textContent = timeState.date;

  // Location
  if (hudElements.location) {
    const region = terrain.getCurrentRegion(player.x, player.z);
    const nearby = terrain.getNearbyCities(player.x, player.z, 5000);
    let locText = region ? region.kingdom : 'Wilderness';
    if (nearby.length > 0) {
      locText += ` — Near ${nearby[0].name} (${Math.round(nearby[0].distance)}m)`;
    }
    hudElements.location.textContent = locText;
  }

  // Combat target zone
  if (hudElements.targetZone) {
    hudElements.targetZone.textContent = `Target: ${state.combat.targetZone}`;
  }

  // Weapon
  if (hudElements.weaponInfo && state.weapon) {
    hudElements.weaponInfo.textContent = `${state.weapon.name} [${state.weapon.condition}] [${state.weapon.sharpness}]`;
  }

  // Omens
  if (hudElements.omenDisplay) {
    const omens = timeState.omens;
    hudElements.omenDisplay.textContent = omens.length > 0 ?
      omens.map(o => `${o.type === 'good' || o.type === 'blessed' ? '✦' : '⚠'} ${o.label}`).join(' | ') : '';
  }

  // Blood & Pain
  if (hudElements.bloodLevel) {
    hudElements.bloodLevel.textContent = `Blood: ${Math.round(state.anatomyEffects.bloodLevel)}%`;
  }
  if (hudElements.painLevel) {
    hudElements.painLevel.textContent = state.anatomyEffects.pain > 10 ?
      `Pain: ${Math.round(state.anatomyEffects.pain)}` : '';
  }

  // Speed
  if (hudElements.speed) {
    const speed = Math.sqrt(player.vx ** 2 + player.vz ** 2);
    const kmh = speed * 3.6;
    hudElements.speed.textContent = kmh > 0.5 ? `${kmh.toFixed(1)} km/h` : '';
  }

  // Coordinates
  if (hudElements.coords) {
    hudElements.coords.textContent = `${Math.round(player.x)}, ${Math.round(player.z)}`;
  }

  // Update minimap
  if (showMinimap && minimapCtx) {
    drawMinimap();
  }

  // Injury indicators (screen effects)
  updateScreenEffects(state);
}

function drawMinimap() {
  const ctx = minimapCtx;
  const w = 200, h = 200;
  const scale = 0.005; // world units per pixel

  ctx.fillStyle = '#1a1a2a';
  ctx.fillRect(0, 0, w, h);

  const cx = player.x;
  const cz = player.z;
  const viewRadius = w / 2 / scale;

  // Draw nearby cities
  ctx.font = '8px serif';
  for (const city of EUROPE_DATA.MAJOR_CITIES) {
    const dx = (city.x - cx) * scale + w / 2;
    const dz = (city.z - cz) * scale + h / 2;
    if (dx >= 0 && dx <= w && dz >= 0 && dz <= h) {
      ctx.fillStyle = city.type === 'capital' ? '#ffd700' :
                      city.type === 'holy_city' ? '#fff' :
                      city.type === 'trade_hub' ? '#4a8' : '#aaa';
      ctx.beginPath();
      ctx.arc(dx, dz, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ccc';
      ctx.fillText(city.name, dx + 5, dz + 3);
    }
  }

  // Draw rivers
  ctx.strokeStyle = '#2a5a8a';
  ctx.lineWidth = 1;
  for (const [name, river] of Object.entries(EUROPE_DATA.RIVERS)) {
    ctx.beginPath();
    for (let i = 0; i < river.points.length; i++) {
      const dx = (river.points[i][0] - cx) * scale + w / 2;
      const dz = (river.points[i][1] - cz) * scale + h / 2;
      if (i === 0) ctx.moveTo(dx, dz);
      else ctx.lineTo(dx, dz);
    }
    ctx.stroke();
  }

  // Player dot
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Player direction
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2, h / 2);
  ctx.lineTo(
    w / 2 + Math.sin(player.rotation) * 10,
    h / 2 - Math.cos(player.rotation) * 10
  );
  ctx.stroke();
}

function updateScreenEffects(state) {
  const overlay = document.getElementById('screen-overlay');
  if (!overlay) return;

  // Pain/injury red vignette
  const pain = state.anatomyEffects.pain;
  const blood = state.anatomyEffects.bloodLevel;

  if (pain > 30 || blood < 50) {
    const intensity = Math.max((pain - 30) / 70, (50 - blood) / 50) * 0.4;
    overlay.style.boxShadow = `inset 0 0 ${100 * intensity}px ${50 * intensity}px rgba(80,0,0,${intensity})`;
    overlay.style.display = 'block';
  } else {
    overlay.style.display = 'none';
  }

  // Low consciousness (blur)
  const consciousness = state.anatomyEffects.consciousness;
  if (consciousness < 70) {
    const blur = (70 - consciousness) / 70 * 5;
    renderer.domElement.style.filter = `blur(${blur}px)`;
  } else {
    renderer.domElement.style.filter = 'none';
  }
}

// ============================================================
// NOTIFICATIONS
// ============================================================

const notificationQueue = [];
function showNotification(text, color = '#ddd') {
  const container = document.getElementById('notifications');
  if (!container) return;

  const el = document.createElement('div');
  el.className = 'notification';
  el.textContent = text;
  el.style.color = color;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 500);
  }, 4000);
}

// ============================================================
// INVENTORY TOGGLE
// ============================================================

function toggleInventory() {
  const panel = document.getElementById('inventory-panel');
  if (!panel) return;
  if (input.inventory) {
    gameState = 'inventory';
    panel.style.display = 'flex';
    document.exitPointerLock();
    renderInventory();
  } else {
    gameState = 'playing';
    panel.style.display = 'none';
  }
}

function renderInventory() {
  const panel = document.getElementById('inventory-items');
  if (!panel) return;
  panel.innerHTML = '';

  // Equipment section
  const equipTitle = document.createElement('h3');
  equipTitle.textContent = 'Equipment';
  equipTitle.style.color = '#c8a96e';
  panel.appendChild(equipTitle);

  for (const [slot, item] of Object.entries(player.equipment)) {
    const el = document.createElement('div');
    el.className = 'inv-item';
    el.textContent = `${slot}: ${item ? (item.name || 'Unknown') : '— empty —'}`;
    panel.appendChild(el);
  }

  // Inventory items
  const invTitle = document.createElement('h3');
  invTitle.textContent = `Inventory (${player.inventory.length}/${player.maxInventorySlots})`;
  invTitle.style.color = '#c8a96e';
  invTitle.style.marginTop = '12px';
  panel.appendChild(invTitle);

  if (player.inventory.length === 0) {
    const el = document.createElement('div');
    el.className = 'inv-item';
    el.textContent = 'Empty';
    el.style.fontStyle = 'italic';
    panel.appendChild(el);
  }

  for (let i = 0; i < player.inventory.length; i++) {
    const item = player.inventory[i];
    const el = document.createElement('div');
    el.className = 'inv-item';
    el.textContent = item.name || 'Unknown item';
    panel.appendChild(el);
  }

  // Coins
  const coins = document.createElement('div');
  coins.style.marginTop = '12px';
  coins.style.color = '#ffd700';
  coins.textContent = `Silver Pennies: ${player.coins}`;
  panel.appendChild(coins);
}

function togglePause() {
  if (gameState === 'paused') {
    gameState = 'playing';
    document.getElementById('pause-menu').style.display = 'none';
    clock.start();
  } else {
    gameState = 'paused';
    document.getElementById('pause-menu').style.display = 'flex';
  }
}

// Start
window.addEventListener('DOMContentLoaded', init);
