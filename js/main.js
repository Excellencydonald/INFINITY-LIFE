
import * as THREE from 'three';

/* =====================================
   INFINITY LIFE V1.0
   Main Game Controller
===================================== */

const $ = id => document.getElementById(id);

const screens = [
  'main-menu',
  'game-screen',
  'settings-screen',
  'feature-screen'
];

let scene, camera, renderer, player;
let animationFrame;
let clock = new THREE.Clock();

let gameStarted = false;
let paused = false;
let cameraMode = 'third';
let graphicsQuality = 'medium';
let jumpVelocity = 0;
let isGrounded = true;

const keys = {};
const movement = { x: 0, y: 0 };

const settings = {
  camera: 'third',
  quality: 'medium'
};

/* =====================================
   LOADING
===================================== */

function setLoading(progress, message) {
  $('loading-progress').style.width = progress + '%';
  $('loading-status').textContent = message;
}

function finishLoading() {
  setLoading(100, 'WORLD READY');

  setTimeout(() => {
    $('loading-screen').style.opacity = '0';

    setTimeout(() => {
      $('loading-screen').style.display = 'none';
      showScreen('main-menu');
    }, 700);
  }, 400);
}

/* =====================================
   SCREEN NAVIGATION
===================================== */

function showScreen(id) {
  screens.forEach(screen => {
    $(screen).classList.add('hidden');
  });

  $(id).classList.remove('hidden');
}

function openFeature(name) {
  const features = {
    character: {
      title: 'CHARACTER',
      description: 'Your character identity, appearance, outfits and attributes will be developed in the character system.'
    },
    marketplace: {
      title: 'MARKETPLACE',
      description: 'Explore the planned marketplace for fictional operators, vehicles, properties and equipment. Trading will initially use local game data.'
    }
  };

  const feature = features[name];

  if (!feature) return;

  $('feature-title').textContent = feature.title;
  $('feature-description').textContent = feature.description;

  showScreen('feature-screen');
}

/* =====================================
   THREE.JS ENGINE
===================================== */

function initializeEngine() {
  const container = $('game-container');

  scene = new THREE.Scene();

  scene.background = new THREE.Color(0x91b5d0);
  scene.fog = new THREE.Fog(0x91b5d0, 100, 480);

  camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / window.innerHeight,
    0.1,
    700
  );

  renderer = new THREE.WebGLRenderer({
    antialias: graphicsQuality !== 'low',
    powerPreference: 'high-performance'
  });

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, graphicsQuality === 'high' ? 1.75 : 1.25)
  );

  renderer.shadowMap.enabled = graphicsQuality === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  createLighting();
  createEnvironment();
  createPlayer();

  camera.position.set(0, 4, 8);
  camera.lookAt(0, 1, 0);

  window.addEventListener('resize', resizeEngine);
}

/* =====================================
   LIGHTING
===================================== */

function createLighting() {
  const ambient = new THREE.HemisphereLight(
    0xddeeff,
    0x536047,
    2.0
  );

  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(
    0xffe7c2,
    3
  );

  sunlight.position.set(-80, 120, 70);
  sunlight.castShadow = graphicsQuality === 'high';

  if (sunlight.castShadow) {
    sunlight.shadow.mapSize.set(1024, 1024);
    sunlight.shadow.camera.left = -100;
    sunlight.shadow.camera.right = 100;
    sunlight.shadow.camera.top = 100;
    sunlight.shadow.camera.bottom = -100;
  }

  scene.add(sunlight);
}

/* =====================================
   MATERIAL HELPERS
===================================== */

function material(color, roughness = 0.9) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness
  });
}

function createBox(width, height, depth, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material(color)
  );

  mesh.position.set(x, y, z);

  mesh.castShadow = graphicsQuality === 'high';
  mesh.receiveShadow = true;

  scene.add(mesh);

  return mesh;
}

/* =====================================
   WORLD ENVIRONMENT
===================================== */

function createEnvironment() {
  // Main terrain
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600),
    material(0x617b52)
  );

  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;

  scene.add(ground);

  // City roads
  createBox(12, 0.08, 230, 0x343b43, 0, 0.04, 0);
  createBox(230, 0.08, 12, 0x343b43, 0, 0.04, 0);

  // Road markings
  for (let i = -100; i <= 100; i += 16) {
    createBox(0.18, 0.04, 5, 0xe4e2cf, 0, 0.11, i);
    createBox(5, 0.04, 0.18, 0xe4e2cf, i, 0.11, 0);
  }

  // CITY DISTRICT
  for (let x = -75; x <= 75; x += 30) {
    for (let z = -75; z <= 75; z += 30) {

      if (Math.abs(x) < 18 || Math.abs(z) < 18) {
        continue;
      }

      const height = 12 + Math.random() * 35;

      const colors = [
        0x8996a5,
        0x66788c,
        0x9a958b,
        0x566577,
        0x777d88
      ];

      const color = colors[
        Math.floor(Math.random() * colors.length)
      ];

      const building = createBox(
        17,
        height,
        17,
        color,
        x,
        height / 2,
        z
      );

      building.userData.type = 'building';
    }
  }

  // SUBURBAN DISTRICT
  for (let x = -165; x <= -105; x += 22) {
    for (let z = -75; z <= 75; z += 25) {
      createHouse(x, z);
    }
  }

  // COUNTRYSIDE
  for (let i = 0; i < 85; i++) {
    const x = 115 + Math.random() * 120;
    const z = -130 + Math.random() * 260;

    createTree(x, z);
  }

  // Hills in the distance
  for (let i = 0; i < 15; i++) {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(1, 10, 8),
      material(0x536b48)
    );

    const size = 25 + Math.random() * 40;

    hill.scale.set(size, size * 0.5, size);
    hill.position.set(
      180 + Math.random() * 180,
      -5,
      -180 + Math.random() * 360
    );

    scene.add(hill);
  }
}

/* =====================================
   HOUSE SYSTEM
===================================== */

function createHouse(x, z) {
  const width = 12;
  const height = 7;

  const house = createBox(
    width,
    height,
    11,
    0xc3b49a,
    x,
    height / 2,
    z
  );

  house.userData.type = 'house';

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(9, 5, 4),
    material(0x74483b)
  );

  roof.position.set(x, height + 2, z);
  roof.rotation.y = Math.PI / 4;

  scene.add(roof);
}

/* =====================================
   TREE SYSTEM
===================================== */

function createTree(x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.8, 5, 7),
    material(0x60432d)
  );

  trunk.position.set(x, 2.5, z);

  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(4, 9, 8),
    material(0x355c38)
  );

  leaves.position.set(x, 9, z);

  scene.add(leaves);
}

/* =====================================
   PLAYER
===================================== */

function createPlayer() {
  player = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.55, 0.9, 4, 8),
    material(0x1678cf)
  );

  body.position.y = 1.2;
  body.castShadow = true;

  player.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 12),
    material(0xe0b58e)
  );

  head.position.y = 2.15;

  player.add(head);

  player.position.set(0, 0, 0);

  scene.add(player);
}

/* =====================================
   MOVEMENT
===================================== */

function handleKeyboard() {
  let x = 0;
  let z = 0;

  if (keys.KeyW || keys.ArrowUp) z -= 1;
  if (keys.KeyS || keys.ArrowDown) z += 1;
  if (keys.KeyA || keys.ArrowLeft) x -= 1;
  if (keys.KeyD || keys.ArrowRight) x += 1;

  return { x, z };
}

function updatePlayer(delta) {
  if (!player || paused) return;

  const keyboard = handleKeyboard();

  const x = keyboard.x + movement.x;
  const z = keyboard.z + movement.y;

  const direction = new THREE.Vector3(x, 0, z);

  if (direction.lengthSq() > 1) {
    direction.normalize();
  }

  const speed = 12;

  player.position.x += direction.x * speed * delta;
  player.position.z += direction.z * speed * delta;

  if (direction.lengthSq() > 0.01) {
    player.rotation.y = Math.atan2(
      direction.x,
      direction.z
    );
  }

  // Jump physics
  if (!isGrounded) {
    jumpVelocity -= 22 * delta;
    player.position.y += jumpVelocity * delta;

    if (player.position.y <= 0) {
      player.position.y = 0;
      jumpVelocity = 0;
      isGrounded = true;
    }
  }

  // Keep the player within the initial world boundary
  player.position.x = THREE.MathUtils.clamp(
    player.position.x,
    -260,
    260
  );

  player.position.z = THREE.MathUtils.clamp(
    player.position.z,
    -260,
    260
  );

  updateCamera(delta);
}

function jump() {
  if (!gameStarted || paused || !isGrounded) return;

  jumpVelocity = 9;
  isGrounded = false;
}

/* =====================================
   CAMERA SYSTEM
===================================== */

function updateCamera(delta) {
  if (!player) return;

  const offset = cameraMode === 'first'
    ? new THREE.Vector3(0, 2.65, 0)
    : new THREE.Vector3(0, 4.5, 8);

  if (cameraMode === 'first') {
    offset.applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      player.rotation.y
    );
  } else {
    offset.applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      player.rotation.y
    );
  }

  const target = player.position.clone().add(offset);

  camera.position.lerp(target, Math.min(1, delta * 7));

  const lookTarget = player.position.clone();

  lookTarget.y += cameraMode === 'first' ? 2.4 : 1.4;

  if (cameraMode === 'first') {
    const forward = new THREE.Vector3(0, 0, 1)
      .applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        player.rotation.y
      );

    lookTarget.add(forward.multiplyScalar(20));
  }

  camera.lookAt(lookTarget);
}

/* =====================================
   GAME LOOP
===================================== */

function animate() {
  animationFrame = requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (gameStarted && !paused) {
    updatePlayer(delta);
  }

  renderer.render(scene, camera);
}

/* =====================================
   GAME START
===================================== */

function startGame() {
  if (!renderer) {
    initializeEngine();
    animate();
  }

  paused = false;
  gameStarted = true;

  $('pause-menu').classList.add('hidden');
  $('player-status').textContent = 'EXPLORING';

  showScreen('game-screen');

  if (player) {
    player.position.set(0, 0, 0);
    movement.x = 0;
    movement.y = 0;
  }

  clock.getDelta();
}

function pauseGame() {
  if (!gameStarted) return;

  paused = true;

  $('pause-menu').classList.remove('hidden');
  $('player-status').textContent = 'PAUSED';
}

function resumeGame() {
  paused = false;

  $('pause-menu').classList.add('hidden');
  $('player-status').textContent = 'EXPLORING';

  clock.getDelta();
}

function exitGame() {
  saveProgress();

  paused = false;
  gameStarted = false;

  $('pause-menu').classList.add('hidden');

  showScreen('main-menu');
}

/* =====================================
   LOCAL SAVE SYSTEM
===================================== */

function saveProgress() {
  const data = {
    x: player?.position.x || 0,
    y: player?.position.y || 0,
    z: player?.position.z || 0,
    cameraMode,
    graphicsQuality,
    savedAt: Date.now()
  };

  try {
    localStorage.setItem(
      'infinityLifeSave',
      JSON.stringify(data)
    );
  } catch (error) {
    console.warn('Could not save game:', error);
  }
}

function loadProgress() {
  try {
    const saved = localStorage.getItem('infinityLifeSave');

    if (!saved) return false;

    const data = JSON.parse(saved);

    if (player) {
      player.position.set(
        Number(data.x) || 0,
        Number(data.y) || 0,
        Number(data.z) || 0
      );
    }

    return true;
  } catch (error) {
    console.warn('Save data unavailable:', error);
    return false;
  }
}

/* =====================================
   SETTINGS
===================================== */

function loadSettings() {
  try {
    const saved = JSON.parse(
      localStorage.getItem('infinityLifeSettings')
    );

    if (saved) {
      graphicsQuality = saved.quality || 'medium';
      cameraMode = saved.camera || 'third';
    }
  } catch {
    graphicsQuality = 'medium';
    cameraMode = 'third';
  }

  $('graphics-quality').value = graphicsQuality;
  $('camera-mode').value = cameraMode;
}

function saveSettings() {
  graphicsQuality = $('graphics-quality').value;
  cameraMode = $('camera-mode').value;

  localStorage.setItem(
    'infinityLifeSettings',
    JSON.stringify({
      quality: graphicsQuality,
      camera: cameraMode
    })
  );

  if (renderer) {
    renderer.shadowMap.enabled = graphicsQuality === 'high';

    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio,
        graphicsQuality === 'high' ? 1.75 : 1.25
      )
    );
  }

  $('feature-title').textContent = 'SETTINGS SAVED';
  $('feature-description').textContent =
    'Your settings have been saved on this device.';

  showScreen('feature-screen');
}

/* =====================================
   MOBILE JOYSTICK
===================================== */

function initializeJoystick() {
  const zone = $('joystick-zone');
  const joystick = $('joystick');

  if (!zone || !joystick) return;

  let activePointer = null;

  function updateJoystick(event) {
    const rect = zone.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;

    const maxDistance = 35;

    const distance = Math.hypot(dx, dy);

    if (distance > maxDistance) {
      dx = dx / distance * maxDistance;
      dy = dy / distance * maxDistance;
    }

    joystick.style.transform =
      `translate(${dx}px, ${dy}px)`;

    movement.x = dx / maxDistance;
    movement.y = dy / maxDistance;
  }

  zone.addEventListener('pointerdown', event => {
    event.preventDefault();

    activePointer = event.pointerId;

    zone.setPointerCapture(activePointer);

    updateJoystick(event);
  });

  zone.addEventListener('pointermove', event => {
    if (event.pointerId !== activePointer) return;

    updateJoystick(event);
  });

  function resetJoystick(event) {
    if (
      activePointer !== null &&
      event.pointerId !== activePointer
    ) return;

    activePointer = null;

    movement.x = 0;
    movement.y = 0;

    joystick.style.transform = 'translate(0, 0)';
  }

  zone.addEventListener('pointerup', resetJoystick);
  zone.addEventListener('pointercancel', resetJoystick);
  zone.addEventListener('lostpointercapture', () => {
    activePointer = null;
    movement.x = 0;
    movement.y = 0;
    joystick.style.transform = 'translate(0, 0)';
  });
}

/* =====================================
   KEYBOARD CONTROLS
===================================== */

window.addEventListener('keydown', event => {
  keys[event.code] = true;

  if (event.code === 'Space') {
    event.preventDefault();
    jump();
  }

  if (event.code === 'Escape' && gameStarted) {
    if (paused) {
      resumeGame();
    } else {
      pauseGame();
    }
  }
});

window.addEventListener('keyup', event => {
  keys[event.code] = false;
});

/* =====================================
   EVENT LISTENERS
===================================== */

function initializeEvents() {
  $('play-button').addEventListener('click', () => {
    startGame();
    loadProgress();
  });

  $('settings-button').addEventListener('click', () => {
    showScreen('settings-screen');
  });

  $('pause-button').addEventListener('click', pauseGame);

  $('resume-button').addEventListener('click', resumeGame);

  $('exit-button').addEventListener('click', exitGame);

  $('camera-button').addEventListener('click', () => {
    cameraMode = cameraMode === 'third' ? 'first' : 'third';

    $('camera-button').textContent =
      cameraMode === 'third' ? '3RD' : '1ST';

    saveSettingsLocally();
  });

  $('jump-button').addEventListener('click', jump);

  $('save-settings').addEventListener('click', saveSettings);

  document.querySelectorAll('[data-back]').forEach(button => {
    button.addEventListener('click', () => {
      showScreen('main-menu');
    });
  });

  document.querySelectorAll('[data-action]').forEach(button => {
    button.addEventListener('click', () => {
      const action = button.dataset.action;

      if (action === 'continue') {
        startGame();
        loadProgress();
      } else if (action === 'new-game') {
        startGame();

        player.position.set(0, 0, 0);

        saveProgress();
      } else {
        openFeature(action);
      }
    });
  });

  window.addEventListener('pagehide', saveProgress);
}

function saveSettingsLocally() {
  localStorage.setItem(
    'infinityLifeSettings',
    JSON.stringify({
      quality: graphicsQuality,
      camera: cameraMode
    })
  );
}

/* =====================================
   RESIZE
===================================== */

function resizeEngine() {
  if (!camera || !renderer) return;

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );
}

/* =====================================
   INITIALIZATION
===================================== */

function initializeGame() {
  setLoading(15, 'LOADING GAME SYSTEMS...');

  loadSettings();

  initializeEvents();
  initializeJoystick();

  setLoading(55, 'PREPARING WORLD...');

  finishLoading();
}

initializeGame();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => console.log("INFINITY LIFE offline support ready"))
      .catch(error => console.error("Service worker error:", error));
  });
}
