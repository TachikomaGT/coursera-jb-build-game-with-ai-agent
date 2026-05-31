import * as THREE from 'three';

export const mapGroup = new THREE.Group();

const createCheckerboardFloor = () => {
    const size = 1000;
    const divisions = 20;
    const tileSize = size / divisions;

    const darkBlue = '#63b5cd';
    const lightBlue = '#90d8ee';

    for (let i = 0; i < divisions; i++) {
        for (let j = 0; j < divisions; j++) {
            const color = (i + j) % 2 === 0 ? darkBlue : lightBlue;
            const geometry = new THREE.PlaneGeometry(tileSize, tileSize);
            const material = new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide });
            const tile = new THREE.Mesh(geometry, material);

            tile.position.set(
                (i - divisions / 2 + 0.5) * tileSize,
                (j - divisions / 2 + 0.5) * tileSize,
                0
            );
            mapGroup.add(tile);
        }
    }
};

createCheckerboardFloor();
