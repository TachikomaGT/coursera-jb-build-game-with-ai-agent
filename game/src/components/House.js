import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const houses = [];
const loader = new GLTFLoader();

export const loadHouses = (mapGroup) => {
    for (let i = 0; i < 3; i++) {
        loader.load('/models/small_house.glb', (gltf) => {
            const houseModel = gltf.scene;
            houseModel.scale.setScalar(40);

            // Rotate all houses Math.PI / 2 around the X-axis to align with the Z-up coordinate system.
            houseModel.rotation.x = Math.PI / 2;

            // Assign each house a random rotation around the Y-axis in multiples of Math.PI / 2.
            const randomYRotation = (Math.floor(Math.random() * 4)) * (Math.PI / 2);
            houseModel.rotation.y = randomYRotation;

            // Implement logic to ensure houses sit exactly on the ground level (Z = 0) by calculating their bounding box.
            const box = new THREE.Box3().setFromObject(houseModel);
            const zOffset = -box.min.z;
            houseModel.position.z = zOffset;

            const houseGroup = new THREE.Group();
            
            // Add 3 houses to the map in positions opposite to the player (starting at -475, -475)
            // So houses should be in the upper-right quadrant.
            const divisions = 20;
            const tileSize = 50;
            const halfDivs = divisions / 2;
            
            // Random integer position within the upper-right area of the grid
            // Grid indices are from -10 to 9. Upper-right is roughly 0 to 9.
            const gridX = Math.floor(Math.random() * (halfDivs - 1)) + 0;
            const gridY = Math.floor(Math.random() * (halfDivs - 1)) + 0;

            houseGroup.position.set(
                (gridX + 0.5) * tileSize,
                (gridY + 0.5) * tileSize,
                0
            );

            houseGroup.add(houseModel);
            mapGroup.add(houseGroup);

            // Bounding box for collision in XY plane
            // Use a sphere or box for simplified collision
            // Given requirements, let's use a bounding box approach
            const collisionBox = new THREE.Box3().setFromObject(houseGroup);
            houses.push({
                group: houseGroup,
                box: collisionBox
            });
        });
    }
};

export const checkHouseCollision = (position) => {
    const tileSize = 50;
    const halfTile = tileSize / 2;
    for (const house of houses) {
        const dx = Math.abs(position.x - house.group.position.x);
        const dy = Math.abs(position.y - house.group.position.y);
        
        // If the target position is within the same tile (50x50)
        if (dx < halfTile && dy < halfTile) {
            return true;
        }
    }
    return false;
};
