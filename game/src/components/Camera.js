import * as THREE from 'three';

const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 9000);
camera.position.set(-400, -400, 400);
camera.up.set(0, 0, 1);
camera.lookAt(0, 0, 0);

export { camera };
