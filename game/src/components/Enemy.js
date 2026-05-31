import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

export let ENEMY_SPEED = 0.05;
export const SPAWN_DELAY = 2000; // 2 seconds
export const COLLISION_THRESHOLD = 20;

export class Enemy {
    constructor(scene, spawnPosition) {
        this.scene = scene;
        this.model = null;
        this.baseZOffset = 0;
        this.group = null;

        // Movement state
        this.currentMove = {
            active: false,
            direction: new THREE.Vector3(),
            progress: 0,
            startPosition: new THREE.Vector3(),
            targetPosition: new THREE.Vector3(),
            targetRotation: 0
        };

        loader.load('/models/enemy.glb', (gltf) => {
            this.model = gltf.scene;
            this.model.scale.setScalar(5);
            this.model.rotation.x = Math.PI / 2;

            const box = new THREE.Box3().setFromObject(this.model);
            this.baseZOffset = -box.min.z;
            this.model.position.z = this.baseZOffset;
            
            this.group = new THREE.Group();
            this.group.position.copy(spawnPosition);
            this.group.add(this.model);
            
            this.scene.add(this.group);
        });
    }

    update(player, otherEnemies, currentEnemySpeed, shouldDecisionBeMade = false) {
        if (!this.model || !this.group) return;

        if (!this.currentMove.active && shouldDecisionBeMade) {
            // Deciding next move
            const diff = new THREE.Vector3().subVectors(player.position, this.group.position);
            const absX = Math.abs(diff.x);
            const absY = Math.abs(diff.y);

            let moveDir = { x: 0, y: 0, rotation: 0 };
            const JUMP_DISTANCE = 50;

            if (absX > absY) {
                if (diff.x > 25) {
                    moveDir = { x: 1, y: 0, rotation: Math.PI / 2 };
                } else if (diff.x < -25) {
                    moveDir = { x: -1, y: 0, rotation: -Math.PI / 2 };
                }
            } else {
                if (diff.y > 25) {
                    moveDir = { x: 0, y: 1, rotation: Math.PI };
                } else if (diff.y < -25) {
                    moveDir = { x: 0, y: -1, rotation: 0 };
                }
            }

            if (moveDir.x !== 0 || moveDir.y !== 0) {
                const targetPos = this.group.position.clone().add(
                    new THREE.Vector3(moveDir.x, moveDir.y, 0).multiplyScalar(JUMP_DISTANCE)
                );

                // Boundary check
                const mapSize = 1000;
                const halfMap = mapSize / 2;
                const margin = 25;
                if (Math.abs(targetPos.x) > halfMap - margin || Math.abs(targetPos.y) > halfMap - margin) {
                    return;
                }

                // Collision check
                let canMove = true;
                if (window.checkHouseCollision && window.checkHouseCollision(targetPos)) {
                    canMove = false;
                }

                const playerCollisionThreshold = (COLLISION_THRESHOLD + (window.PLAYER_COLLISION_THRESHOLD || 30)) / 2;
                if (targetPos.distanceTo(player.position) < playerCollisionThreshold) {
                    canMove = false;
                }

                for (const enemy of otherEnemies) {
                    if (enemy === this || !enemy.group) continue;
                    // Check if other enemy is already at target or moving to target
                    if (targetPos.distanceTo(enemy.group.position) < 10) {
                        canMove = false;
                        break;
                    }
                    if (enemy.currentMove.active && targetPos.distanceTo(enemy.currentMove.targetPosition) < 10) {
                        canMove = false;
                        break;
                    }
                }

                if (canMove) {
                    this.currentMove.active = true;
                    this.currentMove.direction.set(moveDir.x, moveDir.y, 0);
                    this.currentMove.progress = 0;
                    this.currentMove.startPosition.copy(this.group.position);
                    this.currentMove.targetPosition.copy(targetPos);
                    this.currentMove.targetRotation = moveDir.rotation;
                }
            }
        }

        if (this.currentMove.active) {
            this.currentMove.progress += currentEnemySpeed;
            if (this.currentMove.progress >= 1) {
                this.currentMove.progress = 1;
                this.currentMove.active = false;
            }

            this.group.position.lerpVectors(
                this.currentMove.startPosition,
                this.currentMove.targetPosition,
                this.currentMove.progress
            );

            if (this.model) {
                const JUMP_HEIGHT = 40;
                this.model.position.z = this.baseZOffset + Math.sin(this.currentMove.progress * Math.PI) * JUMP_HEIGHT;
                this.model.rotation.y = this.currentMove.targetRotation;
            }
        }
    }
}
