import {loadHazards,hazard,impact,moveHazard} from './hazards.js';
import {releaseBody} from './skinning.js'
import {setupGallery} from './gallery.js';
import {createTrack,createSave,STEP,MAX_SPEED,SPACING as ROW_SPACING,lanes as LANES,JUMP_DURATION,SLIDE_DURATION} from './runner.js';
import {bindControls} from './input.js';
import {batchSolids,pickupBatch} from './rendering.js';
const save=createSave(()=>window.localStorage);
let nextRow, pickups, resetInput, collisionFrame, vehicleIndex;
const pool=new Map();
function recycle(item){
  item.mesh.removeFromParent();
  if(!pool.has(item.key)) pool.set(item.key,[]);
  pool.get(item.key).push(item);
}
function borrow(key){return pool.get(key)?.pop()}
// =============================================================
// Мелкие в мире чудес — мульти-персонажный 3D-раннер на Three.js
// Игроки: Мухаммад (Дубай-капибара),
// Аклима (стол-летун в конфетном мире), Аниса (рожок мороженого),
// Осман (мальчик на метле в небе у Хогвартса, собирает золотые слитки),
// Абдулла & Арслан (двое в красном Mercedes-кабриолете по Стамбулу,
// режим только-смена-полосы, собирают пачки денег).
// Каждый персонаж задаёт собственное небо, землю, скайлайн, модель,
// собираемый предмет и три типа препятствий.
// =============================================================

import { enableEffects, setEffectVolume, sound } from './effects.js';
import { loadAtlas, landscape, followRoad } from './landscape.js';
import { loadScenery, itinerary, roadside, drift } from './scenery.js';
import * as THREE from 'three';
import { loadCast, portraits, rider, rig } from './cast.js';
import play from 'lucide-static/icons/play.svg?raw';
import pause from 'lucide-static/icons/pause.svg?raw';
import trophy from 'lucide-static/icons/trophy.svg?raw';
import flag from 'lucide-static/icons/flag.svg?raw';
import settings from 'lucide-static/icons/settings.svg?raw';
import restart from 'lucide-static/icons/rotate-ccw.svg?raw';
import back from 'lucide-static/icons/arrow-left.svg?raw';
const icons = {play,pause,trophy,flag,settings,'rotate-ccw':restart,'arrow-left':back};
for (const node of document.querySelectorAll('[data-icon]')) {
  node.innerHTML = icons[node.dataset.icon];
  node.firstElementChild.setAttribute('aria-hidden','true');
  node.replaceWith(node.firstElementChild);
}
const tracks = import.meta.glob('./Characters/**/*.mp3',{eager:true,query:'?url',import:'default'});


// ---------- Геймплейные константы (одинаковы для всех героев) ----------
const PLAYER_BASE_Y = 0;
const JUMP_HEIGHT = 2.0;
const START_SPEED = 12;
const SPEED_GROWTH = 0.25;
const SPAWN_AHEAD = 90;
const DESPAWN_BEHIND = 18;

// ---------- Аудио (фоновая музыка + звук Game Over) ----------
const audio = {
  bg:       null,
  gameover: null,
  volume:   Math.min(1,Math.max(0,Number(save.getItem('mukashik_volume') ?? .6)||0)),
  muted:    save.getItem('mukashik_muted') === '1',
  shouldPlayBg: false,

  init() {
    this.bg = document.getElementById('bg-music');
    this.gameover = document.getElementById('sfx-gameover');
    this.bg.loop = true;
    this.bg.playsInline = true;
    this.bg.setAttribute('playsinline', '');
    this.applyVolume();
  },
  applyVolume() {
    setEffectVolume(this.muted ? 0 : this.volume);
    if (this.bg) {
      if (this.muted) {
        this.bg.volume = 0;
        if (!this.bg.paused) this.bg.pause();
      } else {
        this.bg.volume = this.volume;
        if (gameState === 'playing' && this.shouldPlayBg && this.bg.paused) {
          const p = this.bg.play();
          if (p && p.catch) p.catch(() => {});
        }
      }
    }
    if (this.gameover) this.gameover.volume = this.muted ? 0 : Math.min(1, this.volume * 1.2);
  },
  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    save.setItem('mukashik_volume', String(this.volume));
    if (this.volume > 0 && this.muted) {
      this.muted = false;
      save.setItem('mukashik_muted', '0');
      const cb = document.getElementById('mute-checkbox');
      if (cb) cb.checked = false;
    }
    this.applyVolume();
  },
  setMuted(m) {
    this.muted = !!m;
    save.setItem('mukashik_muted', m ? '1' : '0');
    this.applyVolume();
  },
  setSources(bgSrc, gameoverSrc) {
    if (!this.bg || !this.gameover) return;
    if (this.bg.getAttribute('src') !== bgSrc) {
      this.bg.src = bgSrc;
      this.bg.load();
    }
    // gameoverSrc может быть null/undefined — у героя нет звука поражения
    if (gameoverSrc) {
      if (this.gameover.getAttribute('src') !== gameoverSrc) {
        this.gameover.src = gameoverSrc;
        this.gameover.load();
      }
    } else {
      // Очищаем src, чтобы playGameover ничего не воспроизводил
      this.gameover.removeAttribute('src');
      this.gameover.load();
    }
    this.applyVolume();
  },
  startBg() {
    if (!this.bg) return;
    this.shouldPlayBg = true;
    if (this.muted) return;
    const p = this.bg.play();
    if (p && p.catch) p.catch(() => {});
  },
  stopBg() {
    this.shouldPlayBg = false;
    if (this.bg && !this.bg.paused) this.bg.pause();
  },
  pauseBg() {
    if (this.bg && !this.bg.paused) this.bg.pause();
  },
  resumeBg() {
    if (!this.bg || !this.shouldPlayBg || this.muted) return;
    if (this.bg.paused) {
      const p = this.bg.play();
      if (p && p.catch) p.catch(() => {});
    }
  },
  duckBg() {
    if (!this.bg || this.muted) return;
    this.bg.volume = this.volume * 0.25;
  },
  unduckBg() { this.applyVolume(); },
  playGameover() {
    if (!this.gameover) return;
    if (!this.gameover.getAttribute('src')) return; // у героя нет звука поражения
    this.gameover.currentTime = 0;
    const p = this.gameover.play();
    if (p && p.catch) p.catch(() => {});
  },
};

// ---------- Конфиг персонажей ----------
// Звук Game Over только у Мухаммеда; у остальных героев его нет —
// проигрывание тихо пропускается в audio.playGameover.
const CHARACTERS = {
  muhammad: {
    id: 'muhammad', name: 'Мухаммад',
    locked: false, bestKey: 'best_muhammad', theme: 'dubai',
    audio: {
      bg: 'Characters/Мухаммад/muhammad_main_sound.mp3',
      
    },
    collect: { icon: '🍊' },
  },
  aklima: {
    id: 'aklima', name: 'Аклима',
    locked: false, bestKey: 'best_aklima', theme: 'candy', vehicle: 'table',
    audio: {
      bg: 'Characters/Аклима/aklima_main_sound.mp3',
    },
    collect: { icon: '🍉' },
  },
  anisa: {
    id: 'anisa', name: 'Аниса',
    locked: false, bestKey: 'best_anisa', theme: 'candy', vehicle: 'cone',
    audio: {
      bg: 'Characters/Аниса/anisa_main_sound.mp3',
    },
    collect: { icon: '🍦' },
  },
  osman: {
    id: 'osman', name: 'Осман',
    locked: false, bestKey: 'best_osman', theme: 'hogwarts',
    audio: {
      bg: 'Characters/Осман/osman_main_sound.mp3',
    },
    collect: { icon: '🪙' },
  },
  arslan_abdulla: {
    id: 'arslan_abdulla', name: 'Абдулла и Арслан',
    locked: false, bestKey: 'best_arslan_abdulla', theme: 'istanbul',
    mode: 'lanes-only',
    audio: {
      bg: 'Characters/Абдулла и Арслан/Abdulla&Arslan_mainsound.mp3',
    },
    collect: { icon: '💵' },
  },
};
const CHARACTER_ORDER = ['muhammad', 'aklima', 'anisa', 'osman', 'arslan_abdulla'];

// ---------- Глобальное состояние ----------
let scene, camera, renderer, clock;
let player, pose;
let elapsed = 0, landing = 0, duck = 0, laneVelocity = 0, accumulator = 0;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const tip = document.getElementById('tip');
const sparkGeometry = new THREE.OctahedronGeometry(.098);

let playerLane = 1;
let playerTargetX = LANES[1];
let isJumping = false, jumpTime = 0;
let isSliding = false, slideTime = 0;
let speed = START_SPEED;
let distance = 0;
let oranges = 0;          // имя историческое — теперь общий счётчик «собранного»
let bestScore = 0;
let gameState = 'menu';   // 'menu' | 'character-select' | 'playing' | 'paused' | 'crashing' | 'gameover'
let currentCharacter = null;

const activeObstacles = [];
const activeOranges = [];
const sideBuildings = [];
const particles = [];
let farthestRowZ = 0;
let farthestBuildingZ = 0;
let groundTexture = null;

// Шаблоны под текущего персонажа — пересоздаются в applyCharacter
const themeAssets = new Set();
let blockIndex = 0, district;
function variants(factory,count=3){
  const models = Array.from({length:count},()=>factory());
  models.forEach(o=>{batchSolids(o,true);themeAssets.add(o)});
  return ()=>models[Math.floor(Math.random()*count)].clone();
}
const templates = {
  player: null,
  collect: null,
  side: [],             // массив фабрик окружения по бокам (ф-ции, возвращающие Group)
};

// Ссылки на тематические объекты сцены (чтобы удалять при смене героя)
const themeRefs = {
  sky: null,
  groundMeshes: [],

  lights: [],
  shadow: null,
};

// ---------- Старт ----------
init().catch(error=>{
  THREE.DefaultLoadingManager.onProgress=undefined;
  console.error(error);
  const start = document.getElementById('btn-start');
  start.textContent = 'Повторить загрузку';
  start.disabled = false;
  start.onclick = () => location.reload();
});

async function init() {
  THREE.DefaultLoadingManager.onProgress=(_,loaded,total)=>{
    document.querySelector('#btn-start span').textContent=Math.round(loaded/total*100)+'%';
  };
  await Promise.all([loadCast(),loadScenery(),loadAtlas(),loadHazards()]);
  THREE.DefaultLoadingManager.onProgress=undefined;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a0e22); // нейтральный фон до выбора героя

  camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 260);
  camera.position.set(0, 4.2, 6.6);
  camera.lookAt(0, 1.0, -5);

  renderer = new THREE.WebGLRenderer({
    canvas: document.getElementById('game-canvas'),
    alpha: true, antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  migrateLegacyBest();

  audio.init();
  const unlock = () => enableEffects(audio.muted ? 0 : audio.volume);
  document.addEventListener('pointerdown',unlock);
  document.addEventListener('keydown',unlock);
  document.addEventListener('click',e=>{if(e.target.closest('button')) sound('click');});
  resetInput=bindControls(renderer.domElement,()=>gameState==='playing',perform);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();pauseGame()});
  setupUI();
  setupSettings();
  setupPause();
  setupVisibility();
  buildCharacterGrid();
  onResize();
  document.querySelector('#btn-start span').textContent = 'Играть';
  document.getElementById('btn-start').disabled = false;

  // Лучший балл на стартовом — максимум по всем разблокированным героям
  document.getElementById('best-score-start').textContent = maxBestScore();

  clock = new THREE.Clock();
  window.addEventListener('resize', onResize);

  animate();
}

// Перенос старого ключа лучшего счёта Мухаммеда на новую схему
function migrateLegacyBest() {
  const legacy = save.getItem('mukashik_best');
  if (legacy && !save.getItem('best_muhammad')) {
    save.setItem('best_muhammad', legacy);
  }
}
function maxBestScore() {
  let max = 0;
  for (const c of Object.values(CHARACTERS)) {
    if (!c.bestKey) continue;
    const v = save.best(c.bestKey);
    if (v > max) max = v;
  }
  return max;
}

// =============================================================
// Применение персонажа: пересобирает сцену под выбранного героя
// =============================================================
function applyCharacter(char) {
  // Release generated assets only. Imported models share geometry across worlds.
  pickups?.dispose();
  const resources = new Set();
  const collect = o => {
    if (o.userData.shared || o.geometry===sparkGeometry) return;
    if (o.geometry) resources.add(o.geometry);
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    for (const material of materials) if(material){
      resources.add(material);
      if(material.map) resources.add(material.map);
    }
  };
  if(player){ releaseBody(player);scene.remove(player); }
  scene.traverse(collect);
  for (const obj of themeAssets) obj.traverse(collect);
  for (const item of resources) item.dispose();
  themeAssets.clear();
  // Очищаем предыдущую тему
  removeThemeFromScene();
  clearActiveSpawns();
  pool.clear();
  if (player) { scene.remove(player); player = null; }

  currentCharacter = char;
  bestScore = save.best(char.bestKey);
  document.getElementById('hud-collect-icon').textContent = char.collect.icon;
  document.getElementById('best-score-start').textContent = maxBestScore();

  // Свет/небо/туман — зависят от темы
  buildLights(char);
  const fill = new THREE.DirectionalLight(0xfff6eb,1.65);
  fill.position.set(-5,8,6);
  scene.add(fill);
  themeRefs.lights.push(fill);
  themeRefs.sky=landscape(scene,char.theme);
  const pathBuilders={dubai:buildHighway, candy:buildCandyPath, hogwarts:buildHogwartsPath, istanbul:buildIstanbulHighway};
  themeRefs.groundMeshes=pathBuilders[char.theme]();
  themeRefs.groundMeshes.forEach(followRoad);

  // Шаблоны спавнов под выбранного героя
  buildTemplatesForCharacter(char);
  templates.side = templates.side.map(f=>variants(f));
  batchSolids(templates.collect,true);
  themeAssets.add(templates.collect);

  // Игрок и его тень
  followRoad(templates.collect);
  pickups=pickupBatch(scene,templates.collect);
  buildPlayer(char);

  // Музыка и звук поражения
  audio.setSources(tracks['./'+char.audio.bg], char.audio.gameover);

  save.setItem('mukashik_last_char', char.id);
}

function removeThemeFromScene() {
  if (themeRefs.sky) { scene.remove(themeRefs.sky); themeRefs.sky = null; }
  for (const m of themeRefs.groundMeshes) scene.remove(m);
  themeRefs.groundMeshes.length = 0;

  for (const l of themeRefs.lights) scene.remove(l);
  themeRefs.lights.length = 0;
  if (themeRefs.shadow) { scene.remove(themeRefs.shadow); themeRefs.shadow = null; }
  groundTexture = null;
}
function clearActiveSpawns() {
  activeObstacles.forEach(recycle);
  activeOranges.forEach(recycle);
  sideBuildings.forEach(recycle);
  for (const p of particles) { scene.remove(p.mesh); p.mesh.material.dispose?.(); }
  activeObstacles.length = 0;
  activeOranges.length = 0;
  sideBuildings.length = 0;
  particles.length = 0;
}

// =============================================================
// Свет — отдельный под каждую тему
// =============================================================
function buildLights(char) {
  if (char.theme === 'dubai') {
    const sun = new THREE.DirectionalLight(0xffd6a0, 1.4);
    sun.position.set(-15, 8, -25);
    scene.add(sun); themeRefs.lights.push(sun);
    const hemi = new THREE.HemisphereLight(0xffd9b3, 0xc9a070, 0.85);
    scene.add(hemi); themeRefs.lights.push(hemi);
    const rim = new THREE.DirectionalLight(0xff8c4a, 0.55);
    rim.position.set(10, 5, 10);
    scene.add(rim); themeRefs.lights.push(rim);
  } else if (char.theme === 'hogwarts') {
    // Хогвартс: яркий лунный свет сверху + тёплый «оконный» контр от замка.
    // Сцена сумеречная, но достаточно светлая для комфортной игры.
    const moon = new THREE.DirectionalLight(0xc8d2ff, 1.45);
    moon.position.set(12, 22, -10);
    scene.add(moon); themeRefs.lights.push(moon);
    const hemi = new THREE.HemisphereLight(0x7a86b0, 0x3a3858, 1.05);
    scene.add(hemi); themeRefs.lights.push(hemi);
    const windowRim = new THREE.DirectionalLight(0xffc080, 0.6);
    windowRim.position.set(-8, 4, -15);
    scene.add(windowRim); themeRefs.lights.push(windowRim);
  } else if (char.theme === 'istanbul') {
    // Стамбул: ясный солнечный день у Босфора. Тёплый sun сверху,
    // прохладный hemi от моря, прохладный «отражённый» rim от стекла зданий.
    const sun = new THREE.DirectionalLight(0xfff2d6, 1.4);
    sun.position.set(-10, 18, -8);
    scene.add(sun); themeRefs.lights.push(sun);
    const hemi = new THREE.HemisphereLight(0xb8d8f0, 0x9ab098, 1.0);
    scene.add(hemi); themeRefs.lights.push(hemi);
    const seaRim = new THREE.DirectionalLight(0x9ac0e8, 0.5);
    seaRim.position.set(10, 4, 6);
    scene.add(seaRim); themeRefs.lights.push(seaRim);
  } else {
    // Конфетный мир: мягкий розовый свет, бирюзовый «контр» от облаков
    const sun = new THREE.DirectionalLight(0xfff4e0, 1.1);
    sun.position.set(-10, 12, -20);
    scene.add(sun); themeRefs.lights.push(sun);
    const hemi = new THREE.HemisphereLight(0xffd9ec, 0xfff0e4, 1.05);
    scene.add(hemi); themeRefs.lights.push(hemi);
    const rim = new THREE.DirectionalLight(0xffb0d0, 0.6);
    rim.position.set(12, 6, 12);
    scene.add(rim); themeRefs.lights.push(rim);
  }
}

// =============================================================
// Шоссе на 3 полосы (Дубай) — асфальт + разметка
// =============================================================
function buildHighway() {
  const refs = [];
  const c = document.createElement('canvas');
  c.width = 256; c.height = 1024;
  const g = c.getContext('2d');

  g.fillStyle = '#2c2e30'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * c.width, y = Math.random() * c.height;
    const r = 0.5 + Math.random() * 1.5, v = Math.random();
    g.fillStyle = v < 0.4 ? 'rgba(60,60,62,0.6)'
              : v < 0.75 ? 'rgba(85,87,90,0.45)'
                         : 'rgba(115,118,120,0.35)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 25; i++) {
    g.fillStyle = `rgba(15,15,18,${0.10 + Math.random() * 0.18})`;
    g.beginPath();
    g.ellipse(Math.random() * c.width, Math.random() * c.height,
      8 + Math.random() * 28, 3 + Math.random() * 12,
      Math.random() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  drawRoadLines(g, c.width, c.height, '#f1ead6');

  groundTexture = new THREE.CanvasTexture(c);
  groundTexture.colorSpace = THREE.SRGBColorSpace;
  groundTexture.wrapS = THREE.ClampToEdgeWrapping;
  groundTexture.wrapT = THREE.RepeatWrapping;
  groundTexture.repeat.set(1, 50);
  groundTexture.anisotropy = 8;

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 400, 1, 200),
    new THREE.MeshStandardMaterial({ map: groundTexture, roughness: 0.9, color: 0xffffff }),
  );
  road.rotation.x = -Math.PI / 2;
  scene.add(road); refs.push(road);

  // Бетонные обочины
  const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x8e8a80, roughness: 0.95 });
  for (const sx of [-4.5, 4.5]) {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 400, 1, 200), shoulderMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(sx, -0.005, 0);
    scene.add(sh); refs.push(sh);
  }

  // Песок/пустыня вокруг
  const sand = makeDuneMesh();
  scene.add(sand); refs.push(sand);
  return refs;
}

function drawRoadLines(g, w, h, color) {
  const PX_X = w / 8, PX_Y = h / 8;
  const LINE_W = Math.max(2, 0.18 * PX_X);
  g.fillStyle = color;
  for (const ex of [-3.7, 3.7]) {
    const px = (ex + 4) * PX_X;
    g.fillRect(px - LINE_W / 2, 0, LINE_W, h);
  }
  const DASH = 2 * PX_Y, GAP = 2 * PX_Y;
  for (const lx of [-1.1, 1.1]) {
    const px = (lx + 4) * PX_X;
    for (let y = 0; y < h; y += DASH + GAP) g.fillRect(px - LINE_W / 2, y, LINE_W, DASH);
  }
}

function makeDuneMesh() {
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 512; sandCanvas.height = 512;
  const sg = sandCanvas.getContext('2d');
  sg.fillStyle = '#d9b072'; sg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 1 + Math.random() * 3;
    const v = Math.random();
    sg.fillStyle = v < 0.33 ? 'rgba(180,140,90,0.45)'
              : v < 0.66 ? 'rgba(238,205,150,0.4)'
                         : 'rgba(120,90,60,0.25)';
    sg.beginPath(); sg.arc(x, y, r, 0, Math.PI * 2); sg.fill();
  }
  const sandTex = new THREE.CanvasTexture(sandCanvas);
  sandTex.colorSpace = THREE.SRGBColorSpace;
  sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping;
  sandTex.repeat.set(8, 40); sandTex.anisotropy = 4;
  const dunes = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 400, 1, 200),
    new THREE.MeshStandardMaterial({ map: sandTex, color: 0xc99a5e, roughness: 1.0 }),
  );
  dunes.rotation.x = -Math.PI / 2;
  dunes.position.y = -0.04;
  return dunes;
}

// =============================================================
// Конфетная дорожка (Аклима/Аниса) — розовый путь + сахарная разметка
// =============================================================
function buildCandyPath() {
  const refs = [];
  const c = document.createElement('canvas');
  c.width = 256; c.height = 1024;
  const g = c.getContext('2d');

  // Розовая база с лёгким кремовым переливом
  const grad = g.createLinearGradient(0, 0, c.width, 0);
  grad.addColorStop(0, '#ffb5d0');
  grad.addColorStop(0.5, '#ffc8d8');
  grad.addColorStop(1, '#ffb5d0');
  g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);

  // Сахарная зернистость (мелкие светлые точки)
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * c.width, y = Math.random() * c.height;
    const r = 0.5 + Math.random() * 1.4;
    g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.35})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // Мелкие конфетные присыпки случайных цветов (как на торте)
  const sprinkleColors = ['#ff7aa9', '#ff6464', '#a4eaff', '#fff4a4', '#c4a4ff'];
  for (let i = 0; i < 90; i++) {
    g.fillStyle = sprinkleColors[Math.floor(Math.random() * sprinkleColors.length)];
    g.save();
    g.translate(Math.random() * c.width, Math.random() * c.height);
    g.rotate(Math.random() * Math.PI);
    g.fillRect(-3, -0.7, 6, 1.4);
    g.restore();
  }
  drawRoadLines(g, c.width, c.height, '#ffffff');

  groundTexture = new THREE.CanvasTexture(c);
  groundTexture.colorSpace = THREE.SRGBColorSpace;
  groundTexture.wrapS = THREE.ClampToEdgeWrapping;
  groundTexture.wrapT = THREE.RepeatWrapping;
  groundTexture.repeat.set(1, 50);
  groundTexture.anisotropy = 8;

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 400, 1, 200),
    new THREE.MeshStandardMaterial({ map: groundTexture, roughness: 0.85, color: 0xffffff }),
  );
  path.rotation.x = -Math.PI / 2;
  scene.add(path); refs.push(path);

  // Молочные обочины-крем
  const cream = new THREE.MeshStandardMaterial({ color: 0xfff0f4, roughness: 0.9 });
  for (const sx of [-4.5, 4.5]) {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 400, 1, 200), cream);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(sx, -0.005, 0);
    scene.add(sh); refs.push(sh);
  }

  // Пухлая «ватная» земля вокруг — большой розовый «зефирный» план
  const fluffy = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 400, 1, 200),
    new THREE.MeshStandardMaterial({ color: 0xffc7da, roughness: 1.0 }),
  );
  fluffy.rotation.x = -Math.PI / 2;
  fluffy.position.y = -0.04;
  scene.add(fluffy); refs.push(fluffy);

  return refs;
}

// =============================================================
// Магическая облачная дорожка (Осман / Хогвартс) — Осман летит ПО НЕБУ,
// под ним — мягкая периwinкл-облачная подложка с белыми бликами
// и тёплой золотисто-голубой руной-разметкой полос
// =============================================================
function buildHogwartsPath() {
  const refs = [];
  const c = document.createElement('canvas');
  c.width = 256; c.height = 1024;
  const g = c.getContext('2d');

  // Светлая лилово-голубая облачная база с яркой центральной полосой
  const grad = g.createLinearGradient(0, 0, c.width, 0);
  grad.addColorStop(0,   '#6e72a8');   // мягкие края
  grad.addColorStop(0.2, '#9498c4');
  grad.addColorStop(0.5, '#bcc0e0');   // светящийся центр пути
  grad.addColorStop(0.8, '#9498c4');
  grad.addColorStop(1,   '#6e72a8');
  g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);

  // Пухлые облачные клочки — мягкие белые радиальные градиенты
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * c.width, y = Math.random() * c.height;
    const r = 25 + Math.random() * 55;
    const cg = g.createRadialGradient(x, y, 0, x, y, r);
    cg.addColorStop(0, `rgba(255,255,255,${0.14 + Math.random() * 0.18})`);
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = cg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Сияющие звёздочки-блики
  for (let i = 0; i < 220; i++) {
    g.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.5})`;
    g.beginPath();
    g.arc(Math.random() * c.width, Math.random() * c.height,
      0.5 + Math.random() * 0.9, 0, Math.PI * 2);
    g.fill();
  }
  // Разметка полос на небесной дорожке намеренно отсутствует —
  // под Османа это «открытое небо», без линий.

  groundTexture = new THREE.CanvasTexture(c);
  groundTexture.colorSpace = THREE.SRGBColorSpace;
  groundTexture.wrapS = THREE.ClampToEdgeWrapping;
  groundTexture.wrapT = THREE.RepeatWrapping;
  groundTexture.repeat.set(1, 50);
  groundTexture.anisotropy = 8;

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 400, 1, 200),
    new THREE.MeshStandardMaterial({
      map: groundTexture, roughness: 0.75, color: 0xffffff,
      emissive: 0x5862a8, emissiveIntensity: 0.28,
    }));
  path.rotation.x = -Math.PI / 2;
  scene.add(path); refs.push(path);

  // Облачные «обочины» — чуть бледнее основной полосы
  const cloudEdge = new THREE.MeshStandardMaterial({
    color: 0xa8acd0, roughness: 0.95,
    emissive: 0x4a5290, emissiveIntensity: 0.15 });
  for (const sx of [-4.5, 4.5]) {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 400, 1, 200), cloudEdge);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(sx, -0.005, 0);
    scene.add(sh); refs.push(sh);
  }

  // Дальняя ватная «бездна» вокруг — гораздо светлее, чтоб не было «дыры» в чёрное
  const mist = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 400, 1, 200),
    new THREE.MeshStandardMaterial({ color: 0x3a4078, roughness: 1.0 }));
  mist.rotation.x = -Math.PI / 2;
  mist.position.y = -0.04;
  scene.add(mist); refs.push(mist);

  return refs;
}

// =============================================================
// Шоссе по набережной Стамбула (Абдулла и Арслан) —
// современный асфальт с пунктирной разметкой, бетонные обочины,
// слева — синяя гладь Босфора, справа — зелёная парковая полоса
// =============================================================
function buildIstanbulHighway() {
  const refs = [];
  const c = document.createElement('canvas');
  c.width = 256; c.height = 1024;
  const g = c.getContext('2d');

  // Свежий тёмно-серый асфальт чуть светлее дубайского
  g.fillStyle = '#3a3e46'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 5500; i++) {
    const x = Math.random() * c.width, y = Math.random() * c.height;
    const r = 0.5 + Math.random() * 1.4, v = Math.random();
    g.fillStyle = v < 0.4 ? 'rgba(70,72,78,0.55)'
              : v < 0.75 ? 'rgba(95,100,108,0.42)'
                         : 'rgba(130,134,140,0.3)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // Лёгкие масляные пятна / следы шин
  for (let i = 0; i < 18; i++) {
    g.fillStyle = `rgba(15,15,18,${0.10 + Math.random() * 0.16})`;
    g.beginPath();
    g.ellipse(Math.random() * c.width, Math.random() * c.height,
      6 + Math.random() * 22, 2 + Math.random() * 8,
      Math.random() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  drawRoadLines(g, c.width, c.height, '#f4f6fa');

  groundTexture = new THREE.CanvasTexture(c);
  groundTexture.colorSpace = THREE.SRGBColorSpace;
  groundTexture.wrapS = THREE.ClampToEdgeWrapping;
  groundTexture.wrapT = THREE.RepeatWrapping;
  groundTexture.repeat.set(1, 50);
  groundTexture.anisotropy = 8;

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 400, 1, 200),
    new THREE.MeshStandardMaterial({ map: groundTexture, roughness: 0.85, color: 0xffffff }));
  road.rotation.x = -Math.PI / 2;
  scene.add(road); refs.push(road);

  // Бетонные обочины-бордюр
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xc0c4cc, roughness: 0.85 });
  for (const sx of [-4.5, 4.5]) {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 400, 1, 200), curbMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(sx, -0.005, 0);
    scene.add(sh); refs.push(sh);
  }

  // Слева (sx = -1) — синяя гладь Босфора с мягким переливом
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x3a86b8, roughness: 0.5, metalness: 0.1,
    emissive: 0x1a4a6a, emissiveIntensity: 0.15 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(80, 400, 1, 200), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(-45, -0.06, 0);
  scene.add(sea); refs.push(sea);
  // Светлая «пенная» полоса вдоль набережной
  const foam = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 400, 1, 200),
    new THREE.MeshStandardMaterial({ color: 0xd8e8f4, roughness: 0.7 }));
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(-5.45, -0.02, 0);
  scene.add(foam); refs.push(foam);

  // Справа (sx = +1) — зелёная парковая лужайка
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x6a9658, roughness: 1.0 });
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(80, 400, 1, 200), grassMat);
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(45, -0.06, 0);
  scene.add(grass); refs.push(grass);
  // Бордюрная плитка между обочиной и газоном
  const tile = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 400, 1, 200),
    new THREE.MeshStandardMaterial({ color: 0xd4d8de, roughness: 0.85 }));
  tile.rotation.x = -Math.PI / 2;
  tile.position.set(5.6, -0.02, 0);
  scene.add(tile); refs.push(tile);

  return refs;
}

// =============================================================
function buildTemplatesForCharacter(char) {
  templates.player = rider(char.id);
  if (char.theme === 'dubai') {
    templates.collect = buildOrange();
    templates.side = [];
  } else if (char.theme === 'hogwarts') {
    // Хогвартс — мальчик на метле летит по небу, золотые слитки,
    // препятствия: магическая сфера (прыжок), высокое облако (подкат),
    // грозовая туча (смена полосы).
    templates.collect = buildGoldBar();
    templates.side = [buildHogwartsCandle, buildFloatingIsland];
  } else if (char.theme === 'istanbul') {
    // Стамбул — двое мальчиков в красном Mercedes-кабриолете на шоссе
    // вдоль Босфора. Режим только-смена-полосы: low/mid не спавнятся,
    // wide — фабрика случайных моделей машин.
    templates.collect = buildMoneyStack();
    templates.side = [buildPromenadeLamp];
  } else {
    // Конфетный мир — общие препятствия и окружение
    templates.collect = char.id === 'anisa' ? buildEskimo() : buildWatermelonSlice();
    templates.side = [buildLollipop, buildCottonCandyBush];
  }
}

// =============================================================
function buildOrange() {
  const orange = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xff8c1a, roughness: 0.55,
      emissive: 0x6a2400, emissiveIntensity: 0.35 }));
  orange.add(body);
  const leaf = new THREE.Mesh(
    new THREE.ConeGeometry(0.09, 0.18, 6),
    new THREE.MeshStandardMaterial({ color: 0x4d7a2e, roughness: 0.7 }));
  leaf.position.set(0.05, 0.32, 0); leaf.rotation.z = -0.6; orange.add(leaf);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.02, 0.06, 6),
    new THREE.MeshStandardMaterial({ color: 0x3d2a14 }));
  stem.position.set(0, 0.34, 0); orange.add(stem);
  return orange;
}

function buildWatermelonSlice() {
  // Полноценная D-образная долька: толстый зелёный «корпус», на передней
  // и задней гранях — концентрические слои (светло-зелёная прослойка,
  // белая, красная мякоть с семечками).
  const slice = new THREE.Group();
  const DEPTH = 0.20;

  // Половинка-диск (плоская грань = диаметр, дуга = корка)
  function halfDiscShape(radius) {
    const s = new THREE.Shape();
    s.moveTo(-radius, 0);
    s.lineTo(radius, 0);
    s.absarc(0, 0, radius, 0, Math.PI, false);
    return s;
  }
  function makeLayer(radius, color, z, depth) {
    const geo = new THREE.ExtrudeGeometry(halfDiscShape(radius),
      { depth, bevelEnabled: false, curveSegments: 24 });
    const m = new THREE.Mesh(geo,
      new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
    m.position.z = z;
    return m;
  }

  // Зелёная корка — основной 3D-блок (виден со всех сторон, включая бок)
  slice.add(makeLayer(0.36, 0x2c5e1a, -DEPTH / 2, DEPTH));
  // На передней и задней гранях — концентрические венчики:
  // светло-зелёная прослойка → белая → красная мякоть.
  const FRONT_Z = DEPTH / 2 + 0.001;
  const BACK_Z  = -DEPTH / 2 - 0.006;
  slice.add(makeLayer(0.33, 0x8fc962, FRONT_Z,         0.005));
  slice.add(makeLayer(0.30, 0xfff2d8, FRONT_Z + 0.005, 0.005));
  slice.add(makeLayer(0.275, 0xff4760, FRONT_Z + 0.010, 0.005));
  slice.add(makeLayer(0.33, 0x8fc962, BACK_Z,          0.005));
  slice.add(makeLayer(0.30, 0xfff2d8, BACK_Z - 0.005,  0.005));
  slice.add(makeLayer(0.275, 0xff4760, BACK_Z - 0.010, 0.005));

  // Семечки на ОБОИХ красных лицах
  const seedMat = new THREE.MeshStandardMaterial({ color: 0x1a0e08, roughness: 0.6 });
  for (const zSign of [-1, 1]) {
    const zPos = zSign === 1 ? FRONT_Z + 0.018 : BACK_Z - 0.018;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.18 + (i / 6) * Math.PI * 0.64;
      const r = 0.10 + (i % 2) * 0.08;
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), seedMat);
      seed.scale.set(0.7, 1.5, 0.5);
      seed.position.set(Math.cos(a) * r, Math.sin(a) * r, zPos);
      slice.add(seed);
    }
  }

  // Лёгкий наклон вперёд — при спине вокруг Y слой видится чуть «нависающим»
  slice.rotation.x = -0.25;
  return slice;
}

function buildEskimo() {
  // Шоколадное эскимо в стиле «магнум»: вытянутый закруглённый эллипсоид
  // тёмного шоколада + деревянная палочка снизу + блики и подтёки глазури.
  const esk = new THREE.Group();
  const choco = new THREE.MeshStandardMaterial({
    color: 0x4a230f, roughness: 0.45,
    emissive: 0x2a1208, emissiveIntensity: 0.15,
  });
  const chocoLight = new THREE.MeshStandardMaterial({
    color: 0x6e3a1c, roughness: 0.35,
  });

  // Тело — эллипсоид (вытянутая по Y сфера, плоская по Z)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.20, 24, 18), choco);
  body.scale.set(0.92, 1.55, 0.5);
  esk.add(body);

  // Глянцевый блик слева — тонкая вертикальная светлая «капля»
  const shine = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 14, 10), chocoLight);
  shine.scale.set(0.35, 4.5, 0.14);
  shine.position.set(-0.07, 0.05, 0.085);
  esk.add(shine);

  // Подтёки шоколада на нижнем крае (для текстурности)
  for (let i = 0; i < 4; i++) {
    const drip = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 10, 8), choco);
    drip.scale.set(1.2, 1.6, 0.6);
    const x = -0.1 + i * 0.07;
    drip.position.set(x, -0.27 + Math.random() * 0.04, 0.07);
    esk.add(drip);
  }

  // Деревянная палочка
  const stickMat = new THREE.MeshStandardMaterial({
    color: 0xd9b58a, roughness: 0.95,
  });
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.022, 0.22, 10), stickMat);
  stick.position.y = -0.42;
  esk.add(stick);
  // Закруглённый кончик палочки
  const stickTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 10, 8), stickMat);
  stickTip.scale.set(1, 0.55, 1);
  stickTip.position.y = -0.535;
  esk.add(stickTip);

  return esk;
}

// Собираемый Османа — золотой слиток (трапеция со скосом)
function buildGoldBar() {
  const bar = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c850, roughness: 0.28, metalness: 0.85,
    emissive: 0x5a3e08, emissiveIntensity: 0.28,
  });
  const goldHi = new THREE.MeshStandardMaterial({
    color: 0xfff0b0, roughness: 0.22, metalness: 0.9,
  });

  // Корпус — трапециевидная призма (узкий верх, широкое основание)
  const shape = new THREE.Shape();
  shape.moveTo(-0.34, -0.10);
  shape.lineTo(0.34, -0.10);
  shape.lineTo(0.27, 0.10);
  shape.lineTo(-0.27, 0.10);
  shape.lineTo(-0.34, -0.10);
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.18, bevelEnabled: true,
      bevelSize: 0.02, bevelThickness: 0.018, bevelSegments: 2,
    }),
    goldMat);
  body.position.z = -0.09;
  bar.add(body);

  // Светлая «фаска» на верхнем ребре
  const shineTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.014, 0.14), goldHi);
  shineTop.position.set(0, 0.105, 0); bar.add(shineTop);
  // Светлая линия по переднему ребру
  const shineFront = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.018, 0.012), goldHi);
  shineFront.position.set(0, 0.0, 0.1); bar.add(shineFront);
  // Тонкое клеймо на верхней грани (тёмная точка-печать)
  const stamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.005, 12),
    new THREE.MeshStandardMaterial({
      color: 0x8a5a10, roughness: 0.6, metalness: 0.5 }));
  stamp.position.set(0, 0.112, 0);
  bar.add(stamp);

  return bar;
}

// Собираемое Абдуллы и Арслана — пачка денег с бумажной обёрткой
function buildMoneyStack() {
  const stack = new THREE.Group();
  // Зеленоватая «купюрная» текстура — простой плоский цвет с лёгким emissive
  const billMat = new THREE.MeshStandardMaterial({
    color: 0x6ea868, roughness: 0.75,
    emissive: 0x1a4a18, emissiveIntensity: 0.2 });
  const billEdge = new THREE.MeshStandardMaterial({
    color: 0xe2e8d0, roughness: 0.85 });
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xe8c264, roughness: 0.5, metalness: 0.2,
    emissive: 0x6a4810, emissiveIntensity: 0.25 });
  const stampMat = new THREE.MeshStandardMaterial({ color: 0x2a4218, roughness: 0.6 });

  // Корпус пачки — плоский параллелепипед
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.18, 0.26), billMat);
  body.position.y = 0; stack.add(body);
  // Светлые торцы — намёк на «бок пачки» из множества купюр
  for (const sx of [-1, 1]) {
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.165, 0.245), billEdge);
    edge.position.set(sx * 0.255, 0, 0); stack.add(edge);
  }
  for (const sz of [-1, 1]) {
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(0.485, 0.165, 0.012), billEdge);
    edge.position.set(0, 0, sz * 0.131); stack.add(edge);
  }
  // Бумажная лента-обёртка по центру
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.085, 0.28), bandMat);
  band.position.y = 0; stack.add(band);
  // Печать на ленте — маленький тёмный квадрат
  const stamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.087, 0.02), stampMat);
  stamp.position.set(0, 0, 0.14); stack.add(stamp);
  // Тонкие линии-полоски сверху для имитации печати на купюре
  for (const dy of [0.092, -0.092]) {
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.005, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x4a8045, roughness: 0.7 }));
    top.position.y = dy; stack.add(top);
  }
  return stack;
}

// =============================================================
// Препятствия: дорожный конус, шлагбаум, машина (Дубай)
// =============================================================
function buildLollipop() {
  const lolly = new THREE.Group();
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: 0xfff5e0, roughness: 0.5 }));
  stick.position.y = 1.1; lolly.add(stick);
  const colors = [0xff6aa6, 0xa8e6ff, 0xfff4a4, 0xc4a4ff];
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 0.12, 18),
    new THREE.MeshStandardMaterial({
      color: colors[Math.floor(Math.random() * colors.length)], roughness: 0.4 }));
  disc.rotation.x = Math.PI / 2; disc.position.y = 2.3;
  lolly.add(disc);
  const spiral = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.07, 6, 18),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
  spiral.position.set(0,2.32,.073);
  lolly.add(spiral);
  return lolly;
}
function buildCottonCandyBush() {
  const bush = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffb5d0, roughness: 1 });
  for (let i = 0; i < 4; i++) {
    const r = 0.4 + Math.random() * 0.4;
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    s.position.set((Math.random() - 0.5) * 0.6, 0.4 + Math.random() * 0.2,
                   (Math.random() - 0.5) * 0.6);
    bush.add(s);
  }
  return bush;
}

// =============================================================
// Боковая среда: Хогвартс (парящая свеча / гнутое дерево / башенка)
// =============================================================
function buildHogwartsCandle() {
  const g = new THREE.Group();
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xf4e4c4, roughness: 0.7 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffc070, emissive: 0xff8a20, emissiveIntensity: 1.9,
    transparent: true, opacity: 0.9 });
  // Кластер из 3-4 парящих свечей на разной высоте
  const n = 3 + Math.floor(Math.random() * 2);
  for (let i = 0; i < n; i++) {
    const x = (Math.random() - 0.5) * 0.7;
    const z = (Math.random() - 0.5) * 0.6;
    const y = 1.3 + i * 0.6 + Math.random() * 0.3;
    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.1, 0.6, 12), waxMat);
    candle.position.set(x, y, z); g.add(candle);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), flameMat);
    flame.scale.set(1, 1.8, 1);
    flame.position.set(x, y + 0.38, z); g.add(flame);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffc070, transparent: true, opacity: 0.22 }));
    halo.position.set(x, y + 0.38, z); g.add(halo);
  }
  return g;
}

function buildFloatingIsland() {
  // Парящий скальный обломок с мини-башенкой — заменяет дерево,
  // потому что мы летим в небе и наземные деревья не вяжутся
  const g = new THREE.Group();
  const rockMat  = new THREE.MeshStandardMaterial({ color: 0x4a4868, roughness: 0.95 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x3a5e6e, roughness: 1.0 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4a4868, roughness: 0.9 });
  const roofMat  = new THREE.MeshStandardMaterial({ color: 0x2a2848, roughness: 0.85 });
  const winMat   = new THREE.MeshStandardMaterial({
    color: 0xffd070, emissive: 0xffa040, emissiveIntensity: 1.4 });

  // Скальное основание — конус остриём вниз
  const rock = new THREE.Mesh(
    new THREE.ConeGeometry(1.05, 1.8, 8), rockMat);
  rock.position.y = 1.6; rock.rotation.x = Math.PI;
  g.add(rock);
  // Травянистая «шапка» сверху
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 0.95, 0.32, 12), grassMat);
  cap.position.y = 2.6; g.add(cap);
  // Мини-башенка на острове
  const towerBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.42, 1.4, 10), stoneMat);
  towerBody.position.y = 3.45; g.add(towerBody);
  // Шпиль
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 0.9, 10), roofMat);
  spire.position.y = 4.6; g.add(spire);
  // Светящееся окно
  const win = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.28, 0.1), winMat);
  win.position.set(0, 3.45, 0.4); g.add(win);

  // Отколовшиеся камешки парят под основанием
  for (let i = 0; i < 5; i++) {
    const bit = new THREE.Mesh(
      new THREE.SphereGeometry(0.14 + Math.random() * 0.1, 8, 6), rockMat);
    bit.position.set(
      (Math.random() - 0.5) * 1.1,
      0.2 + Math.random() * 0.7,
      (Math.random() - 0.5) * 1.1);
    g.add(bit);
  }
  return g;
}

function buildPromenadeLamp() {
  // Декоративный набережный фонарь — высокий тонкий столб с двумя плафонами
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2a32, roughness: 0.85 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d0, emissive: 0xffd060, emissiveIntensity: 0.6 });
  // База
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.32, 12), poleMat);
  base.position.y = 0.16; g.add(base);
  // Столб
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 3.6, 8), poleMat);
  pole.position.y = 2.0; g.add(pole);
  // Поперечина
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.05, 0.05), poleMat);
  arm.position.y = 3.6; g.add(arm);
  // Два плафона
  for (const sx of [-1, 1]) {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10), lampMat);
    lamp.position.set(sx * 0.6, 3.45, 0); g.add(lamp);
    // Хомутик
    const clip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.12, 6), poleMat);
    clip.position.set(sx * 0.6, 3.6, 0); g.add(clip);
  }
  return g;
}

// =============================================================
// Игрок: общая обёртка (кладёт модель в holder + создаёт тень)
// =============================================================
function buildPlayer(char) {
  player = new THREE.Group();
  const modelHolder = new THREE.Group();
  modelHolder.add(templates.player);
  player.add(modelHolder);
  pose = rig(templates.player);

  const shadowColor = char.theme === 'dubai'
    ? 0x2a1a0a
    : char.theme === 'hogwarts'
      ? 0x0a1230
      : char.theme === 'istanbul'
        ? 0x2a3a4a
        : 0xc06080;
  const stamp = document.createElement('canvas');
  stamp.width=stamp.height=96;
  const ctx = stamp.getContext('2d');
  const fade = ctx.createRadialGradient(48,48,4,48,48,48);
  fade.addColorStop(0,'#fff'); fade.addColorStop(.58,'#ffffffad'); fade.addColorStop(1,'#ffffff00');
  ctx.fillStyle=fade; ctx.fillRect(0,0,96,96);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(char.mode?2.9:1.92,char.mode?4.2:2.84),
    new THREE.MeshBasicMaterial({ map:new THREE.CanvasTexture(stamp),color: shadowColor, transparent: true, depthWrite:false, opacity: 0.32 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  scene.add(shadow);
  player.userData.shadow = shadow;
  themeRefs.shadow = shadow;

  player.position.set(LANES[playerLane], PLAYER_BASE_Y, 0);
  scene.add(player);
}

// =============================================================
// Частицы при сборе предмета
// =============================================================
function spawnPickupParticles(x, y, z) {
  if(reduceMotion.matches)return;
  const theme = currentCharacter && currentCharacter.theme;
  const baseColor = theme === 'dubai' ? 0xffa840
                  : theme === 'hogwarts' ? 0xffd860
                  : theme === 'istanbul' ? 0x7ad080
                  : 0xff8aaa;
  const mat = new THREE.MeshBasicMaterial({ color: baseColor, transparent: true, opacity: 1 });
  const geo = sparkGeometry;
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(geo, mat.clone());
    m.position.set(x, y, z); scene.add(m);
    const a = Math.random() * Math.PI * 2;
    particles.push({
      mesh: m,
      vx: Math.cos(a) * (1.5 + Math.random() * 1.5),
      vy: 1.5 + Math.random() * 2.5,
      vz: Math.sin(a) * (1.5 + Math.random() * 1.5),
      life: 0, maxLife: 0.5 + Math.random() * 0.2,
    });
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      scene.remove(p.mesh); p.mesh.material.dispose();
      particles.splice(i, 1); continue;
    }
    p.mesh.rotation.z += 8*dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.vy -= 8 * dt;
    p.mesh.material.opacity = 1 - (p.life / p.maxLife);
    p.mesh.scale.setScalar(1 + p.life * 1.5);
  }
}

// =============================================================
// UI / события
// =============================================================
function setupUI() {
  document.getElementById('btn-change').onclick = () => {backToMenu();openCharacterSelect();};
  document.getElementById('btn-start').addEventListener('click', openCharacterSelect);
  document.getElementById('btn-restart').addEventListener('click', restartGame);
  document.getElementById('btn-character-back').addEventListener('click', backToMenu);
  document.getElementById('btn-go-menu').addEventListener('click', backToMenu);
}

function buildCharacterGrid() {
  const grid = document.getElementById('character-grid');
  grid.innerHTML = '';
  const photos = portraits(renderer, CHARACTER_ORDER);
  const view=setupGallery(renderer,pickCharacter);
  const worlds = ['Дубай','Сладкая долина','Сладкая долина','Ночной замок','Стамбул'];
  const colors = ['#ffbc4f','#ff84b9','#54e2d1','#9886ff','#5fb5ff'];
  for (const id of CHARACTER_ORDER) {
    const c = CHARACTERS[id];
    const card = document.createElement('button');
    card.className = 'char-card' + (c.locked ? ' locked' : '');
    card.dataset.id = c.id;
    const index = CHARACTER_ORDER.indexOf(id);
    card.style.setProperty('--tone',colors[index]);
    card.innerHTML = `<img src="${photos[index]}" alt=""><span>${c.name}</span><small>${worlds[index]}</small><strong>${trophy}<span></span></strong>`;
    if (!c.locked) card.addEventListener('click', () => pickCharacter(c.id));
    const cell=document.createElement('div');
    cell.className='hero-choice';
    cell.append(card,view(c,colors[index]));
    grid.append(cell);
  }
}

function openCharacterSelect() {
  gameState = 'character-select';
  for(const card of document.querySelectorAll('.char-card')){
    card.querySelector('strong span').textContent = save.best(CHARACTERS[card.dataset.id].bestKey);
  }
  document.getElementById('start-screen').classList.add('hidden');
  document.getElementById('character-screen').classList.remove('hidden');
}

function pickCharacter(id) {
  const char = CHARACTERS[id];
  if (!char || char.locked) return;
  // Если уже играли этим — не пересобираем сцену
  if (!currentCharacter || currentCharacter.id !== id) applyCharacter(char);
  document.getElementById('character-screen').classList.add('hidden');
  startGame();
}

function restartGame() {
  // Перезапуск с тем же героем
  if (!currentCharacter) { backToMenu(); return; }
  startGame();
}

function setupPause() {
  const panel    = document.getElementById('pause-panel');
  const btnPause = document.getElementById('btn-pause');
  const btnResume  = document.getElementById('btn-resume');
  const btnRestart = document.getElementById('btn-pause-restart');
  const btnMenu    = document.getElementById('btn-pause-menu');

  btnPause.addEventListener('click', () => {
    if (gameState === 'playing') pauseGame();
  });
  btnResume.addEventListener('click', resumeGame);
  btnRestart.addEventListener('click', () => {
    document.getElementById('pause-panel').classList.add('hidden');
    restartGame();
  });
  btnMenu.addEventListener('click', () => {
    document.getElementById('pause-panel').classList.add('hidden');
    backToMenu();
  });
  panel.addEventListener('click', (e) => {
    if (e.target === panel) resumeGame();
  });
}

function pauseGame() {
  if (gameState !== 'playing') return;
  resetInput();
  gameState = 'paused';
  document.getElementById('pause-score').textContent = currentCharacter.name+' · '+Math.floor(distance)+' м · '+currentCharacter.collect.icon+' '+oranges;
  document.getElementById('pause-panel').classList.remove('hidden');
  audio.pauseBg();
}
function resumeGame() {
  if (gameState !== 'paused') return;
  document.getElementById('pause-panel').classList.add('hidden');
  gameState = 'playing';
  if (clock) clock.getDelta();
  audio.resumeBg();
}
function backToMenu() {
  gameState = 'menu';
  audio.stopBg();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('btn-pause').classList.add('hidden');
  document.getElementById('gameover-screen').classList.add('hidden');
  document.getElementById('pause-panel').classList.add('hidden');
  document.getElementById('character-screen').classList.add('hidden');
  document.getElementById('start-screen').classList.remove('hidden');
  document.getElementById('best-score-start').textContent = maxBestScore();
}

function setupVisibility() {
  const onHide = () => {
    audio.pauseBg();
    if (gameState === 'playing') pauseGame();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) onHide();
  });
  window.addEventListener('pagehide', onHide);
  window.addEventListener('blur', onHide);
}

function setupSettings() {
  const panel = document.getElementById('settings-panel');
  const btnOpen  = document.getElementById('btn-settings');
  const btnClose = document.getElementById('btn-close-settings');
  const slider   = document.getElementById('vol-slider');
  const valLabel = document.getElementById('vol-value');
  const muteCb   = document.getElementById('mute-checkbox');

  slider.value = Math.round(audio.volume * 100);
  valLabel.textContent = `${slider.value}%`;
  muteCb.checked = audio.muted;

  btnOpen.addEventListener('click', () => {
    if (gameState === 'playing') {
      pauseGame();
      document.getElementById('pause-panel').classList.add('hidden');
    }
    panel.classList.remove('hidden');
  });
  const closeSettings = () => {
    panel.classList.add('hidden');
    if (gameState === 'paused') {
      document.getElementById('pause-panel').classList.remove('hidden');
    }
  };
  btnClose.addEventListener('click', closeSettings);
  panel.addEventListener('click', (e) => {
    if (e.target === panel) closeSettings();
  });

  slider.addEventListener('input', () => {
    const v = parseInt(slider.value, 10) / 100;
    audio.setVolume(v);
    valLabel.textContent = `${slider.value}%`;
    if (audio.muted && v > 0) muteCb.checked = false;
  });
  const onMuteToggle = () => audio.setMuted(muteCb.checked);
  muteCb.addEventListener('change', onMuteToggle);
  muteCb.addEventListener('click', onMuteToggle);
}

function perform(action){
  if(document.querySelector('#viewer').open)return;
  if(action==='pause'){
    if(!document.getElementById('settings-panel').classList.contains('hidden')){
      document.getElementById('btn-close-settings').click();
    }else if(gameState==='playing') pauseGame();
    else if(gameState==='paused') resumeGame();
    return;
  }
  if(action==='left') moveLane(-1);
  if(action==='right') moveLane(1);
  if(action==='jump') doJump();
  if(action==='slide') doSlide();
}

function moveLane(dir) {
  const next = Math.max(0, Math.min(2, playerLane + dir));
  if (next === playerLane) return;
  playerLane = next;
  playerTargetX = LANES[playerLane];
}
function doJump() {
  // В режиме «только смена полосы» (Абдулла и Арслан в кабриолете) прыжков нет
  if (currentCharacter && currentCharacter.mode === 'lanes-only') return;
  if (isJumping || isSliding) return;
  isJumping = true; jumpTime = 0;
  sound('jump');
}
function doSlide() {
  // В режиме «только смена полосы» подкатов тоже нет
  if (currentCharacter && currentCharacter.mode === 'lanes-only') return;
  if (isSliding || isJumping) return;
  isSliding = true; slideTime = 0;
  sound('slide');
}

// =============================================================
// Запуск / перезапуск раунда
// =============================================================
function startGame() {
  resetInput();
  const seed=Math.floor(Math.random()*4294967296);
  vehicleIndex=seed%4;
  nextRow=createTrack(seed,!!currentCharacter.mode);
  district=itinerary(currentCharacter,seed);
  elapsed = landing = duck = laneVelocity = accumulator = 0;
  tip.textContent = currentCharacter.mode ? '← →  Меняй полосу' : '← →  Полосы    ↑ Прыжок    ↓ Подкат';
  tip.hidden = false;
  camera.position.set(0,3.85,6.1);
  oranges = 0;
  distance = 0;
  speed = START_SPEED;
  playerLane = 1;
  playerTargetX = LANES[1];
  isJumping = false; isSliding = false; jumpTime = 0; slideTime = 0;
  if (player) {
    player.position.set(LANES[1], PLAYER_BASE_Y, 0);
    player.scale.set(1, 1, 1);
    player.children[0].rotation.set(0,0,0);
  }

  clearActiveSpawns();
  farthestRowZ = -18;
  for(let i=0;i<5;i++) spawnOrange(1,-9-1.65*i);
  farthestBuildingZ = 10; blockIndex=0;

  document.getElementById('start-screen').classList.add('hidden');
  document.getElementById('character-screen').classList.add('hidden');
  document.getElementById('gameover-screen').classList.add('hidden');
  document.getElementById('pause-panel').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('btn-pause').classList.remove('hidden');
  updateHUD();

  audio.unduckBg();
  audio.startBg();

  clock.getDelta();
  gameState = 'playing';
}

function crash(hit){
  gameState='crashing';
  resetInput();
  document.getElementById('btn-pause').classList.add('hidden');
  document.getElementById('btn-settings').classList.add('hidden');
  tip.hidden=true;
  audio.duckBg();
  sound('crash');
  collisionFrame=impact(scene,player,camera,hit,!!currentCharacter.mode,reduceMotion.matches);
}

function gameOver() {
  collisionFrame=null;
  audio.stopBg();
  document.getElementById('btn-settings').classList.remove('hidden');
  gameState = 'gameover';
  document.getElementById('result').textContent = 'Игра окончена';
  document.getElementById('record-label').textContent=oranges>bestScore?'Новый рекорд!':'Рекорд';
  bestScore=save.finish(currentCharacter.bestKey,oranges);
  document.getElementById('final-score').textContent = oranges;
  document.getElementById('final-distance').textContent = Math.floor(distance);
  document.getElementById('best-score-end').textContent = bestScore;
  document.getElementById('best-score-start').textContent = maxBestScore();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('btn-pause').classList.add('hidden');
  document.getElementById('gameover-screen').classList.remove('hidden');

}

// =============================================================
// Спавн рядов препятствий и собираемых
// =============================================================
function spawnRow(z) {
  const {blocks,safe,count}=nextRow();
  blocks.forEach((type,lane)=>{
    if(type) spawnObstacle(type,lane,z);
  });
  for(let i=0;i<count;i++)spawnOrange(safe,z+i*1.5);
}

function spawnObstacle(type,lane,z){
  const o=hazard(currentCharacter.theme,type,vehicleIndex++,borrow);
  o.mesh.position.set(LANES[lane],0,z);
  o.mesh.rotation.set(0,0,0);
  if(o.mark)o.mark.visible=true;
  o.lane=lane;
  scene.add(o.mesh);
  activeObstacles.push(o);
}

function spawnOrange(lane, z) {
  const item=borrow('pickup')??{key:'pickup',mesh:new THREE.Object3D(),baseY:1};
  item.mesh.position.set(LANES[lane],1,z);
  item.mesh.rotation.y=0;
  activeOranges.push(item);
}

// =============================================================
// Боковая среда: на каждый шаг spawn'а — выбираем шаблон случайно
// =============================================================
function spawnSideBuildings(z) {
  const row=district();
  for(let i=0;i<row.length;i++){
    const side=i===0?-1:i===1?1:0;
    const key=row[i]+'_'+side;
    const reused=borrow(key);
    const item=reused??roadside(row[i],side,templates.side);
    if(!reused){
      item.key=key;
      followRoad(item.mesh);
    }
    const shift=side*1.7*Math.sin(blockIndex*2.71);
    item.mesh.position.set(0,0,z+shift);
    // Keep crossings and the waterline fixed while varying set-back and height.
    const scale=side===0?1:1+.066*Math.sin(blockIndex*1.65+side);
    item.mesh.scale.set(scale,scale,scale);
    scene.add(item.mesh);
    sideBuildings.push(item);
  }
  blockIndex++;
}

// =============================================================
// Коллизии
// =============================================================
function checkCollision() {
  const px = player.position.x, py = player.position.y, pz = player.position.z;
  const playerW = currentCharacter.mode ? 1.55 : .82, playerD = currentCharacter.mode ? 2.46 : 1.16;
  const playerH = 1.94 - .64*duck;
  const playerYCenter = py + playerH/2;
  const pMinX = px - playerW / 2, pMaxX = px + playerW / 2;
  const pMinZ = pz - playerD / 2, pMaxZ = pz + playerD / 2;
  const pMinY = playerYCenter - playerH / 2, pMaxY = playerYCenter + playerH / 2;

  for (const o of activeObstacles) {
    const ox = o.mesh.position.x, oz = o.mesh.position.z;
    const hb = o.hitbox;
    const oMinX = ox - hb.w / 2, oMaxX = ox + hb.w / 2;
    const oMinZ = oz - hb.d / 2, oMaxZ = oz + hb.d / 2;
    let oMinY, oMaxY;
    if (hb.yMin !== undefined) { oMinY = hb.yMin; oMaxY = hb.yMin + hb.h; }
    else { oMinY = 0; oMaxY = hb.h; }
    if (pMaxX < oMinX || pMinX > oMaxX) continue;
    if (pMaxZ < oMinZ || pMinZ > oMaxZ) continue;
    if (o.type === 'low' && pMinY > oMaxY) continue;
    if (o.type === 'mid' && pMaxY < oMinY) continue;
    return o;
  }
  return null;
}
function checkOrangePickup() {
  const px = player.position.x, pz = player.position.z;
  for (let i = activeOranges.length - 1; i >= 0; i--) {
    const o = activeOranges[i];
    if (player.position.y < 1.47 && Math.abs(o.mesh.position.x - px) < 0.8 && Math.abs(o.mesh.position.z - pz) < 0.9) {
      spawnPickupParticles(o.mesh.position.x, o.mesh.position.y, o.mesh.position.z);
      recycle(o);
      activeOranges.splice(i, 1);
      oranges += 1;
      sound('pickup',1+oranges%5*.075);
      pulseHUD(); updateHUD();
    }
  }
}

// =============================================================
// HUD
// =============================================================
function updateHUD() {
  const counter=document.getElementById('hud-oranges');
  if(counter.textContent!==String(oranges))counter.textContent=oranges;
  const meters=document.getElementById('hud-distance');
  if(meters.textContent!==String(Math.floor(distance)))meters.textContent=Math.floor(distance);
}
function pulseHUD() {
  const pill = document.getElementById('hud-oranges');
  if (!pill) return;
  pill.parentElement.classList.remove('pulse');
  void pill.parentElement.offsetWidth;
  pill.parentElement.classList.add('pulse');
}

let frameSum=0,frameCount=0;
function adaptResolution(dt){
  frameSum+=dt;
  if(++frameCount<60)return;
  const ratio=renderer.getPixelRatio();
  const avg=frameSum/frameCount;
  const next=THREE.MathUtils.clamp(ratio+(avg>.036?-.2:avg<.018?.1:0),.75,Math.min(devicePixelRatio,1.6));
  if(Math.abs(next-ratio)>.04)renderer.setPixelRatio(next);
  frameSum=frameCount=0;
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = THREE.MathUtils.clamp(58/camera.aspect,55,91);
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// =============================================================
// Игровой цикл
// =============================================================
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .1);
  if(gameState==='crashing'){
    if(document.hidden)return;
    const done=collisionFrame(dt);
    renderer.render(scene,camera);
    if(done)gameOver();
    return;
  }
  if(gameState !== 'playing') return;
  accumulator += dt;
  while(accumulator >= STEP && gameState === 'playing'){
    update(STEP);
    accumulator -= STEP;
  }
  updateHUD();
  pickups.sync(activeOranges);
  adaptResolution(dt);
  renderer.render(scene,camera);
}

function update(dt) {
  speed = Math.min(MAX_SPEED, speed + SPEED_GROWTH * dt);
  const advance = speed * dt;
  distance += advance;
  elapsed += dt;
  tip.hidden = elapsed > 2.4;

  for(const o of activeObstacles)moveHazard(o,advance,reduceMotion.matches?0:elapsed);
  for (const o of activeOranges) {
    o.mesh.position.z += advance;
    o.mesh.rotation.y += dt * 3;
    o.mesh.position.y = o.baseY + .115*Math.sin(4*elapsed+.48*o.mesh.position.z);
  }
  for (const b of sideBuildings) b.mesh.position.z += advance;
  farthestRowZ += advance;
  farthestBuildingZ += advance;

  if (groundTexture) groundTexture.offset.y -= advance / 8;

  pruneBehind(activeObstacles);
  pruneBehind(activeOranges);
  pruneBehind(sideBuildings);

  while (farthestRowZ > -SPAWN_AHEAD) {
    farthestRowZ -= ROW_SPACING;
    spawnRow(farthestRowZ);
  }
  while (farthestBuildingZ > -64) {
    farthestBuildingZ -= 11.7+1.99*Math.cos(2.316*blockIndex);
    spawnSideBuildings(farthestBuildingZ);
  }

  // Критически затухающая пружина при смене полосы.
  const omega = 21;
  laneVelocity += (omega*omega*(playerTargetX-player.position.x)-2*omega*laneVelocity)*dt;
  player.position.x += laneVelocity*dt;
  const lean = THREE.MathUtils.clamp(laneVelocity/17,-1,1);
  landing = Math.max(0,landing-dt);
  if(isJumping){
    jumpTime = Math.min(JUMP_DURATION,jumpTime+dt);
    if(jumpTime>=JUMP_DURATION){ isJumping=false; landing=.22; sound('land'); }
  }
  const phase = isJumping ? jumpTime/JUMP_DURATION : 0;
  const lift = 4*phase*(1-phase);
  player.position.y = PLAYER_BASE_Y + JUMP_HEIGHT*lift;
  if(isSliding){
    slideTime+=dt;
    if(slideTime>=SLIDE_DURATION) isSliding=false;
  }
  duck = isSliding ? THREE.MathUtils.smoothstep(Math.min(slideTime,SLIDE_DURATION-slideTime),0,.115) : 0;
  pose({time:elapsed,distance,lean,duck,lift,pitch:Math.sin(phase*Math.PI*2),
        land:Math.sin(Math.PI*landing/.22)});
  camera.position.x += (player.position.x*.48-camera.position.x)*(1-Math.exp(-dt*6));
  camera.position.y = 3.85+(reduceMotion.matches?0:.29*lift-.2*duck);
  camera.lookAt(camera.position.x*.7,1.15+.16*lift,-6.8);
  if(!reduceMotion.matches) camera.rotateZ(-lean*.024);

  // Тень
  if (player.userData.shadow) {
    const sh = player.userData.shadow;
    sh.position.x = player.position.x;
    sh.position.z = player.position.z;
    const heightAbove = Math.max(0, player.position.y - PLAYER_BASE_Y);
    const f = Math.max(0, 1 - heightAbove / 2.2);
    sh.material.opacity = 0.13 + 0.48 * f;
    sh.scale.setScalar(0.7 + 0.45 * f);
  }

  updateParticles(dt);

  themeRefs.sky.userData.frame(camera,distance,reduceMotion.matches);
  drift(sideBuildings,reduceMotion.matches?0:elapsed);
  checkOrangePickup();
  const hit=checkCollision();
  if(hit) crash(hit);
}

function pruneBehind(arr) {
  for (let i = arr.length - 1; i >= 0; i--) {
    const m = arr[i].mesh;
    if (m.position.z > DESPAWN_BEHIND) {
      recycle(arr[i]);
      arr.splice(i, 1);
    }
  }
}

if(import.meta.env.PROD && 'serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline',error));
}
