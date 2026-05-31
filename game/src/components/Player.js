import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const playerGroup = new THREE.Group();

const loader = new GLTFLoader();

export let playerModel = null;
export let baseZOffset = 0;

loader.load('/models/tode.glb', (gltf) => {
  playerModel = gltf.scene;
  
  // Scale the model using a scalar of 20
  playerModel.scale.setScalar(20);
  
  // Add model rotation: model.rotation.x = Math.PI / 2;
  playerModel.rotation.x = Math.PI / 2;
  
  // Calculate the Z-offset based on the model height to ensure Tode sits flush on the ground.
  const box = new THREE.Box3().setFromObject(playerModel);
  baseZOffset = -box.min.z;
  playerModel.position.z = baseZOffset;

  playerGroup.add(playerModel);
});

// Place the group at the bottom-left corner of the grid.
playerGroup.position.set(-475, -475, 0);

export let MOVE_SPEED = 0.05;
export const JUMP_HEIGHT = 40;
export const JUMP_DISTANCE = 50;
export const COLLISION_THRESHOLD = 30;
export let ATTACK_COOLDOWN = 1000;
export let ATTACK_RADIUS = 100;
