import * as THREE from 'https://unpkg.com/three@0.158.0/build/three.module.js';
import { PointerLockControls } from 'https://unpkg.com/three@0.158.0/examples/jsm/controls/PointerLockControls.js';
import { applySurfFriction, updateJetpackFuel, applyCoinPickup } from './physics.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0f18);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 2, 5);

const controls = new PointerLockControls(camera, document.body);
scene.add(controls.getObject());

const clock = new THREE.Clock();
const move = { forward: false, backward: false, left: false, right: false, jetpack: false, brake: false };
const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();
let jetpackFuel = 100;
const maxFuel = 100;
const coins = [];

const ambient = new THREE.AmbientLight(0x7fc3ff, 0.4);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xb7d9ff, 1.3);
sun.position.set(5, 12, 8);
scene.add(sun);

function createRamp({ width, height, depth, rotation, position, color }) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color).multiplyScalar(0.2),
    metalness: 0.2,
    roughness: 0.35,
  });
  const ramp = new THREE.Mesh(geometry, material);
  ramp.rotation.set(rotation.x, rotation.y, rotation.z);
  ramp.position.copy(position);
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  scene.add(ramp);
  return ramp;
}

const ramps = [
  createRamp({
    width: 10,
    height: 0.6,
    depth: 24,
    rotation: new THREE.Euler(-Math.PI / 6, 0, Math.PI / 10),
    position: new THREE.Vector3(-6, 0, -6),
    color: 0x2ad3ff,
  }),
  createRamp({
    width: 10,
    height: 0.6,
    depth: 24,
    rotation: new THREE.Euler(-Math.PI / 6, 0, -Math.PI / 10),
    position: new THREE.Vector3(6, 0, 6),
    color: 0x9f7bff,
  }),
  createRamp({
    width: 8,
    height: 0.5,
    depth: 18,
    rotation: new THREE.Euler(-Math.PI / 5, Math.PI / 4, 0),
    position: new THREE.Vector3(0, 2, -18),
    color: 0xff7bd5,
  }),
];

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(70, 48),
  new THREE.MeshStandardMaterial({ color: 0x0f1624, emissive: 0x111624, roughness: 0.6 })
);
floor.rotateX(-Math.PI / 2);
floor.position.y = -3;
scene.add(floor);

const jetpackParticles = [];
const particleGeo = new THREE.ConeGeometry(0.08, 0.3, 6);
const particleMat = new THREE.MeshBasicMaterial({ color: 0x6cf4ff, transparent: true, opacity: 0.65 });

const knife = new THREE.Mesh(
  new THREE.BoxGeometry(0.08, 0.5, 0.12),
  new THREE.MeshStandardMaterial({ color: 0xb2b6c2, metalness: 0.7, roughness: 0.25 })
);
knife.position.set(0.4, -0.35, -0.8);
knife.rotation.set(-Math.PI / 6, Math.PI / 6, Math.PI / 12);
controls.getObject().add(knife);

function spawnCoins() {
  const coinGeo = new THREE.TorusGeometry(0.3, 0.08, 8, 18);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xfff0b3, metalness: 0.4 });
  const positions = [
    new THREE.Vector3(-6, 3.5, -4),
    new THREE.Vector3(6, 3.5, 4),
    new THREE.Vector3(0, 5, -16),
    new THREE.Vector3(0, 2, 10),
  ];
  positions.forEach((pos) => {
    const mesh = new THREE.Mesh(coinGeo, coinMat.clone());
    mesh.position.copy(pos);
    scene.add(mesh);
    coins.push(mesh);
  });
}

spawnCoins();

const raycaster = new THREE.Raycaster();
const down = new THREE.Vector3(0, -1, 0);

function handleInput(event, isDown) {
  switch (event.code) {
    case 'KeyW':
    case 'ArrowUp':
      move.forward = isDown;
      break;
    case 'KeyS':
    case 'ArrowDown':
      move.backward = isDown;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      move.left = isDown;
      break;
    case 'KeyD':
    case 'ArrowRight':
      move.right = isDown;
      break;
    case 'Space':
      move.jetpack = isDown;
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
      move.brake = isDown;
      break;
    default:
      break;
  }
}

document.addEventListener('keydown', (e) => handleInput(e, true));
document.addEventListener('keyup', (e) => handleInput(e, false));

document.getElementById('start').addEventListener('click', () => {
  controls.lock();
  document.getElementById('overlay').style.display = 'none';
});

controls.addEventListener('unlock', () => {
  document.getElementById('overlay').style.display = 'flex';
});

function updateHUD() {
  document.getElementById('fuel').textContent = `Fuel: ${Math.round(jetpackFuel)}`;
}

function emitJetpackFlame(dt) {
  if (!move.jetpack || jetpackFuel <= 0) return;
  const base = controls.getObject().position.clone();
  const particle = new THREE.Mesh(particleGeo, particleMat.clone());
  particle.position.copy(base);
  particle.position.y -= 1.1;
  particle.life = 0.35;
  scene.add(particle);
  jetpackParticles.push(particle);
}

function updateJetpackParticles(dt) {
  for (let i = jetpackParticles.length - 1; i >= 0; i -= 1) {
    const p = jetpackParticles[i];
    p.life -= dt;
    p.position.y -= dt * 2.2;
    p.material.opacity = Math.max(p.life, 0);
    if (p.life <= 0) {
      scene.remove(p);
      jetpackParticles.splice(i, 1);
    }
  }
}

function surfNormal() {
  raycaster.set(controls.getObject().position, down);
  const hits = raycaster.intersectObjects(ramps, false);
  if (hits.length > 0 && hits[0].distance < 3) {
    return hits[0].face?.normal?.clone()?.applyMatrix3(
      new THREE.Matrix3().getNormalMatrix(hits[0].object.matrixWorld)
    );
  }
  return null;
}

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  updateJetpackParticles(delta);

  direction.z = Number(move.forward) - Number(move.backward);
  direction.x = Number(move.right) - Number(move.left);
  direction.normalize();

  const speed = move.brake ? 30 : 60;
  const friction = move.brake ? 8 : 2.5;
  velocity.x -= velocity.x * friction * delta;
  velocity.z -= velocity.z * friction * delta;
  velocity.y -= 30 * delta; // gravity

  if (move.forward || move.backward) velocity.z -= direction.z * speed * delta;
  if (move.left || move.right) velocity.x -= direction.x * speed * delta;

  const normal = surfNormal();
  if (normal) {
    const surfed = applySurfFriction(
      { x: velocity.x, y: velocity.y, z: velocity.z },
      { x: normal.x, y: normal.y, z: normal.z },
      1.2,
      delta
    );
    velocity.set(surfed.x, surfed.y, surfed.z);
  }

  if (move.jetpack && jetpackFuel > 0) {
    velocity.y += 40 * delta;
    jetpackFuel = updateJetpackFuel(jetpackFuel, delta, true, 45, 12, maxFuel);
    emitJetpackFlame(delta);
  } else {
    jetpackFuel = updateJetpackFuel(jetpackFuel, delta, false, 45, 12, maxFuel);
  }

  controls.moveRight(-velocity.x * delta);
  controls.moveForward(-velocity.z * delta);
  controls.getObject().position.y += velocity.y * delta;

  if (controls.getObject().position.y < 1.5) {
    velocity.y = 0;
    controls.getObject().position.y = 1.5;
  }

  for (let i = coins.length - 1; i >= 0; i -= 1) {
    const c = coins[i];
    c.rotation.y += delta * 2;
    if (c.position.distanceTo(controls.getObject().position) < 1.3) {
      jetpackFuel = applyCoinPickup(jetpackFuel, 20, maxFuel);
      document.getElementById('status').textContent = 'Coin collected! Fuel topped up.';
      scene.remove(c);
      coins.splice(i, 1);
    }
  }

  knife.rotation.z = Math.sin(clock.elapsedTime * 5) * 0.05 + Math.PI / 12;

  updateHUD();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
