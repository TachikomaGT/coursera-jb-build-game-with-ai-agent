import * as THREE from 'three';

export class Lily {
    constructor(scene, x, y, duration = null) {
        this.scene = scene;
        this.duration = duration || (Math.random() * (10 - 4) + 4); // 4-10 seconds
        this.timeLeft = this.duration;
        this.size = 1;
        this.hasBonus = Math.random() < 0.05; // 5% chance
        
        const geometry = new THREE.CircleGeometry(20, 32);
        this.material = new THREE.MeshBasicMaterial({ 
            color: 0x00ff00, 
            transparent: true, 
            opacity: 0.7,
            side: THREE.DoubleSide 
        });
        this.mesh = new THREE.Mesh(geometry, this.material);
        this.mesh.position.set(x, y, 1.1); // Slightly above floor
        this.scene.add(this.mesh);

        if (this.hasBonus) {
            const sphereGeometry = new THREE.SphereGeometry(8, 16, 16);
            this.sphereMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
            this.sphereMesh = new THREE.Mesh(sphereGeometry, this.sphereMaterial);
            this.sphereMesh.position.set(x, y, 15); // Above the lily
            this.scene.add(this.sphereMesh);
        }
    }

    update(dt) {
        this.timeLeft -= dt;
        this.size = Math.max(0, this.timeLeft / this.duration);
        this.mesh.scale.set(this.size, this.size, 1);
        
        if (this.sphereMesh) {
            this.sphereMesh.scale.set(this.size, this.size, this.size);
            this.sphereMesh.position.z = 1.1 + 14 * this.size; // Move down as lily shrinks? Or keep relative
        }

        // Change color as it shrinks? Optional, but helps visibility
        this.material.opacity = 0.3 + 0.4 * this.size;
        
        return this.timeLeft > 0;
    }

    collectBonus() {
        if (this.hasBonus && this.sphereMesh) {
            this.scene.remove(this.sphereMesh);
            this.sphereMesh.geometry?.dispose();
            this.sphereMesh.material?.dispose();
            this.sphereMesh = null;
            this.hasBonus = false;
            return true;
        }
        return false;
    }

    destroy() {
        this.scene.remove(this.mesh);
        this.mesh.geometry?.dispose();
        this.mesh.material?.dispose();
        if (this.sphereMesh) {
            this.scene.remove(this.sphereMesh);
            this.sphereMesh.geometry?.dispose();
            this.sphereMesh.material?.dispose();
        }
    }
}

export const lilies = [];

export function initLilies(scene, houses, playerPos) {
    // Clear existing
    lilies.forEach(l => l.destroy());
    lilies.length = 0;

    const mapSize = 1000;
    const divisions = 20;
    const tileSize = mapSize / divisions;
    const halfDivs = divisions / 2;

    const housePositions = new Set(houses.map(h => `${h.group.position.x},${h.group.position.y}`));
    
    // Add player starting lily
    lilies.push(new Lily(scene, playerPos.x, playerPos.y, 7));

    const possiblePositions = [];
    for (let i = 0; i < divisions; i++) {
        for (let j = 0; j < divisions; j++) {
            const x = (i - halfDivs + 0.5) * tileSize;
            const y = (j - halfDivs + 0.5) * tileSize;
            
            if (x === playerPos.x && y === playerPos.y) continue;
            if (housePositions.has(`${x},${y}`)) continue;
            
            possiblePositions.push({x, y});
        }
    }

    // 65% of other tiles
    const count = Math.floor(possiblePositions.length * 0.65);
    for (let i = 0; i < count; i++) {
        const idx = Math.floor(Math.random() * possiblePositions.length);
        const pos = possiblePositions.splice(idx, 1)[0];
        lilies.push(new Lily(scene, pos.x, pos.y));
    }
}

export function updateLilies(dt, scene, houses, playerPos) {
    for (let i = lilies.length - 1; i >= 0; i--) {
        if (!lilies[i].update(dt)) {
            lilies[i].destroy();
            lilies.splice(i, 1);
            spawnNewLily(scene, houses, playerPos);
        }
    }
}

function spawnNewLily(scene, houses, playerPos) {
    const mapSize = 1000;
    const divisions = 20;
    const tileSize = mapSize / divisions;
    const halfDivs = divisions / 2;
    
    const housePositions = new Set(houses.map(h => `${h.group.position.x},${h.group.position.y}`));
    const lilyPositions = new Set(lilies.map(l => `${l.mesh.position.x},${l.mesh.position.y}`));
    
    const freePositions = [];
    for (let i = 0; i < divisions; i++) {
        for (let j = 0; j < divisions; j++) {
            const x = (i - halfDivs + 0.5) * tileSize;
            const y = (j - halfDivs + 0.5) * tileSize;
            
            if (housePositions.has(`${x},${y}`)) continue;
            if (lilyPositions.has(`${x},${y}`)) continue;
            
            // Allow spawning under player if it's currently empty, 
            // but prioritize other tiles if we want to keep it challenging.
            // For now, let's just make sure we don't block spawning if the tile is free.
            
            freePositions.push({x, y});
        }
    }
    
    if (freePositions.length > 0) {
        const pos = freePositions[Math.floor(Math.random() * freePositions.length)];
        lilies.push(new Lily(scene, pos.x, pos.y));
    }
}

export function isLilyAt(x, y) {
    const threshold = 10;
    return lilies.some(l => Math.abs(l.mesh.position.x - x) < threshold && Math.abs(l.mesh.position.y - y) < threshold);
}

export function collectBonusAt(x, y) {
    const threshold = 10;
    const lily = lilies.find(l => Math.abs(l.mesh.position.x - x) < threshold && Math.abs(l.mesh.position.y - y) < threshold);
    if (lily) {
        return lily.collectBonus();
    }
    return false;
}
