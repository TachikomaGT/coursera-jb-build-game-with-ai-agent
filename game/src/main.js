import * as THREE from 'three';
import './style.css';
import { renderer } from './components/Renderer.js';
import { camera } from './components/Camera.js';
import { playerGroup, playerModel, baseZOffset, MOVE_SPEED, JUMP_HEIGHT, JUMP_DISTANCE, COLLISION_THRESHOLD as PLAYER_COLLISION_THRESHOLD, ATTACK_COOLDOWN, ATTACK_RADIUS } from './components/Player.js';
import * as PlayerParams from './components/Player.js';
import { Enemy, SPAWN_DELAY, COLLISION_THRESHOLD as ENEMY_COLLISION_THRESHOLD } from './components/Enemy.js';
import * as EnemyParams from './components/Enemy.js';
import { mapGroup } from './components/Map.js';
import { houses, loadHouses, checkHouseCollision } from './components/House.js';
import { initLilies, updateLilies, isLilyAt, collectBonusAt } from './components/Lily.js';

window.PLAYER_COLLISION_THRESHOLD = PLAYER_COLLISION_THRESHOLD;
window.checkHouseCollision = checkHouseCollision;

// Constants
const SCORE_PER_SECOND = 0.1;
const SCORE_PER_KILL = 10;
const COMPLEXITY_GROWTH_RATE = 0.01;

// Difficulty state
let currentSpawnDelay = SPAWN_DELAY;
let currentEnemySpeed = EnemyParams.ENEMY_SPEED;
let currentPlayerMoveSpeed = MOVE_SPEED;
let currentPlayerAttackCooldown = ATTACK_COOLDOWN;
let currentPlayerAttackRadius = ATTACK_RADIUS;
let spawnTimer = 0;

// Scene setup
const scene = new THREE.Scene();

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
directionalLight.position.set(-100, -100, 200);
scene.add(directionalLight);

// Player
scene.add(playerGroup);

// Map and Houses
scene.add(mapGroup);
loadHouses(mapGroup);

// Camera
playerGroup.add(camera);


// Enemies
const enemies = [];

function spawnEnemy() {
  if (isGameOver) return;
  
  const mapSize = 1000;
  const tileSize = 50;
  const divisions = mapSize / tileSize;
  const halfDivs = divisions / 2;
  
  let x, y;
  let isValid = false;
  
  while (!isValid) {
    const gridX = Math.floor(Math.random() * divisions) - halfDivs;
    const gridY = Math.floor(Math.random() * divisions) - halfDivs;
    
    x = (gridX + 0.5) * tileSize;
    y = (gridY + 0.5) * tileSize;
    
    const distanceToPlayer = new THREE.Vector2(x, y).distanceTo(new THREE.Vector2(playerGroup.position.x, playerGroup.position.y));
    
    // Avoid player position (at least one cell away)
    if (distanceToPlayer > 40) {
      isValid = true;
    }
  }

  const location = new THREE.Vector3(x, y, 0);
  const enemy = new Enemy(scene, location);
  enemies.push(enemy);
}

// Movement state
const inputQueue = [];
const currentMove = {
  active: false,
  direction: new THREE.Vector3(),
  progress: 0,
  startPosition: new THREE.Vector3(),
  targetPosition: new THREE.Vector3(),
  targetRotation: 0
};

// Attack state
let lastAttackTime = 0;
const attackCircleMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: true, opacity: 0.5 });

// Score and Level state
let score = 0;
let level = 1;
let shotsLeft = 5;
let isGameOver = false;
const scoreElement = document.querySelector('.score');
const levelElement = document.querySelector('.level');
const shotsElement = document.querySelector('.shots');
const gameOverElement = document.querySelector('.game-over');
const congratsElement = document.querySelector('.congrats');
const clock = new THREE.Clock();

function updateScore(amount) {
  if (isGameOver) return;
  score += amount;
  
  if (scoreElement) {
    scoreElement.textContent = `Score: ${Math.floor(score)}`;
  }
}

function startLevel(newLevel) {
  level = newLevel;
  shotsLeft = 5;
  if (levelElement) {
    levelElement.textContent = `Level: ${level}`;
  }
  if (shotsElement) {
    shotsElement.textContent = `Shots: ${shotsLeft}`;
  }

  // Show congratulation message for levels > 1
  if (newLevel > 1 && congratsElement) {
    congratsElement.style.display = 'block';
    setTimeout(() => {
      congratsElement.style.display = 'none';
    }, 3000);
  }

  // Reset player position for new level
  playerGroup.position.set(-475, -475, 0);
  currentMove.active = false;
  currentMove.progress = 0;
  inputQueue.length = 0;
  if (playerModel) {
    playerModel.position.z = baseZOffset;
  }

  // Clear and spawn enemies for the new level
  enemies.forEach(enemy => {
    if (enemy.group) {
      scene.remove(enemy.group);
    }
  });
  enemies.length = 0;

  // Respawn houses
  houses.forEach(house => {
    mapGroup.remove(house.group);
  });
  houses.length = 0;
  loadHouses(mapGroup);

  // Initialize lilies
  initLilies(scene, houses, playerGroup.position);

  for (let i = 0; i < level * 2; i++) {
    spawnEnemy();
  }
}

function triggerGameOver() {
  if (isGameOver) return;
  isGameOver = true;
  if (gameOverElement) {
    gameOverElement.style.display = 'block';
  }
  playerGroup.visible = false;
}

function resetGame() {
  isGameOver = false;
  score = 0;
  if (scoreElement) {
    scoreElement.textContent = 'Score: 0';
  }
  if (gameOverElement) {
    gameOverElement.style.display = 'none';
  }
  
  startLevel(1);
  playerGroup.visible = true;
  if (playerModel) {
    playerModel.rotation.y = 0;
  }
  
  spawnTimer = 0;
  clock.start();
  lastAttackTime = 0;
}


const KEY_ANGLES = {
  ArrowUp: 0,
  ArrowDown: Math.PI,
  ArrowLeft: Math.PI / 4,
  ArrowRight: -Math.PI / 4,
};

// Input collection
window.addEventListener('keydown', (event) => {
  // Hide congratulations on any key press
  if (congratsElement && congratsElement.style.display === 'block') {
    congratsElement.style.display = 'none';
    return;
  }

  if (KEY_ANGLES[event.key] !== undefined) {
    if (isGameOver) return;

    const cameraDir = new THREE.Vector3();
    camera.getWorldDirection(cameraDir);
    //const cameraAngle = Math.atan2(cameraDir.y, cameraDir.x);
    const cameraAngle = Math.PI / 4

    const moveAngle = cameraAngle + KEY_ANGLES[event.key];
    //const snappedAngle = Math.round(moveAngle / (Math.PI / 2)) * (Math.PI / 2);
    const snappedAngle = moveAngle;

    const dx = Math.round(Math.cos(snappedAngle));
    const dy = Math.round(Math.sin(snappedAngle));
    
    const rotation = snappedAngle + Math.PI / 2;
    
    inputQueue.push({ x: dx, y: dy, rotation: rotation });
  }

  if (event.code === 'Space') {
    if (isGameOver) {
      resetGame();
    } else {
      performAttack();
    }
  }
});

function performAttack() {
  if (shotsLeft <= 0) return;
  const now = Date.now();
  if (now - lastAttackTime < currentPlayerAttackCooldown) return;
  lastAttackTime = now;
  
  shotsLeft--;
  if (shotsElement) {
    shotsElement.textContent = `Shots: ${shotsLeft}`;
  }

  // Visual feedback
  const attackGeometry = new THREE.CircleGeometry(currentPlayerAttackRadius, 32);
  const attackCircle = new THREE.Mesh(attackGeometry, attackCircleMaterial.clone());
  attackCircle.position.set(playerGroup.position.x, playerGroup.position.y, 0.25);
  scene.add(attackCircle);

  // Fade out and remove visual
  let opacity = 0.5;
  const fadeInterval = setInterval(() => {
    opacity -= 0.05;
    if (opacity <= 0) {
      scene.remove(attackCircle);
      attackGeometry.dispose();
      attackCircle.material.dispose();
      clearInterval(fadeInterval);
    } else {
      attackCircle.material.opacity = opacity;
    }
  }, 30);

  // Combat logic
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (enemy.group) {
      const distance = playerGroup.position.distanceTo(enemy.group.position);
      if (distance <= currentPlayerAttackRadius) {
        scene.remove(enemy.group);
        enemies.splice(i, 1);
        updateScore(SCORE_PER_KILL);
      }
    }
  }
}

// Render loop
renderer.setAnimationLoop(() => {
  const delta = clock.getDelta();

  if (!isGameOver) {
    // Difficulty scaling
    const difficultyFactor = score * COMPLEXITY_GROWTH_RATE;
    
    // Enemies scale faster (1.0 factor for speed, 0.5 factor for spawn delay decrease)
    currentEnemySpeed = EnemyParams.ENEMY_SPEED * (1 + difficultyFactor);
    currentSpawnDelay = SPAWN_DELAY / (1 + difficultyFactor * 1.5);

    // Player scales slower (0.2 factor for speed, 0.2 factor for cooldown decrease, 0.1 factor for radius)
    currentPlayerMoveSpeed = MOVE_SPEED * (1 + difficultyFactor * 0.2);
    currentPlayerAttackCooldown = ATTACK_COOLDOWN / (1 + difficultyFactor * 0.2);
    currentPlayerAttackRadius = ATTACK_RADIUS * (1 + difficultyFactor * 0.1);

    // Enemy spawning - Disabled for level-based spawning
    /*
    spawnTimer += delta * 1000;
    while (spawnTimer >= currentSpawnDelay) {
      spawnEnemy();
      spawnTimer -= currentSpawnDelay;
    }
    */
  }

  // Collision check (Player vs Enemies)
  if (!isGameOver) {
    const playerCollisionRadius = (PLAYER_COLLISION_THRESHOLD + ENEMY_COLLISION_THRESHOLD) / 2;
    for (const enemy of enemies) {
      if (enemy.group && playerGroup.position.distanceTo(enemy.group.position) < playerCollisionRadius) {
        triggerGameOver();
        break;
      }
    }
  }

  if (!isGameOver) {
    updateScore(delta * SCORE_PER_SECOND);
    updateLilies(delta, scene, houses, playerGroup.position);
    
    // Check if player is still on a lily
    if (!currentMove.active && !isLilyAt(playerGroup.position.x, playerGroup.position.y) && !checkHouseCollision(playerGroup.position)) {
      triggerGameOver();
    } else if (!currentMove.active) {
      // Try to collect bonus if player is stationary on a bonus lily
      if (collectBonusAt(playerGroup.position.x, playerGroup.position.y)) {
        shotsLeft++;
        if (shotsElement) {
          shotsElement.textContent = `Shots: ${shotsLeft}`;
        }
      }
    }
  }

  // Update enemies
  if (!isGameOver) {
    enemies.forEach(enemy => enemy.update(playerGroup, enemies, currentEnemySpeed, false));
  }

  // Process input queue
  if (!isGameOver && !currentMove.active && inputQueue.length > 0) {
    const nextDir = inputQueue.shift();
    currentMove.active = true;
    currentMove.direction.set(nextDir.x, nextDir.y, 0);
    currentMove.progress = 0;
    currentMove.startPosition.copy(playerGroup.position);
    currentMove.targetPosition.copy(playerGroup.position).add(
      currentMove.direction.clone().multiplyScalar(JUMP_DISTANCE)
    );

    // Collision check for player
    let canMove = true;

    // Boundary check
    const mapSize = 1000;
    const halfMap = mapSize / 2;
    const margin = 25; // to stay within the last cell centers
    if (Math.abs(currentMove.targetPosition.x) > halfMap - margin || Math.abs(currentMove.targetPosition.y) > halfMap - margin) {
      canMove = false;
    }

    if (checkHouseCollision(currentMove.targetPosition)) {
      startLevel(level + 1);
      canMove = false;
    }

    if (canMove && !isLilyAt(currentMove.targetPosition.x, currentMove.targetPosition.y)) {
      canMove = false;
    }

    const playerCollisionRadius = (PLAYER_COLLISION_THRESHOLD + ENEMY_COLLISION_THRESHOLD) / 2;
    for (const enemy of enemies) {
      if (!enemy.group) continue;
      if (currentMove.targetPosition.distanceTo(enemy.group.position) < playerCollisionRadius) {
        canMove = false;
        break;
      }
    }

    if (canMove) {
      currentMove.targetRotation = nextDir.rotation;
      // Trigger enemy moves when player starts moving
      enemies.forEach(enemy => enemy.update(playerGroup, enemies, currentEnemySpeed, true));
    } else {
      currentMove.active = false;
    }
  }

  // Update movement progress and object transformation
  if (currentMove.active) {
    currentMove.progress += currentPlayerMoveSpeed;

    // Update position
    playerGroup.position.lerpVectors(
      currentMove.startPosition,
      currentMove.targetPosition,
      Math.min(1, currentMove.progress)
    );

    if (currentMove.progress >= 1) {
      currentMove.progress = 1;
      currentMove.active = false;
      
      // Check if player landed on a lily or house (extra safety check after movement)
      if (!isLilyAt(playerGroup.position.x, playerGroup.position.y) && !checkHouseCollision(playerGroup.position)) {
        triggerGameOver();
      } else {
        // Try to collect bonus on landing
        if (collectBonusAt(playerGroup.position.x, playerGroup.position.y)) {
          shotsLeft++;
          if (shotsElement) {
            shotsElement.textContent = `Shots: ${shotsLeft}`;
          }
        }
      }
    }

    // Update height (jump logic) and rotation on the model reference
    if (playerModel) {
      playerModel.position.z = baseZOffset + Math.sin(Math.min(1, currentMove.progress) * Math.PI) * JUMP_HEIGHT;
      playerModel.rotation.y = currentMove.targetRotation;
    }
  }

  renderer.render(scene, camera);
});

resetGame();

