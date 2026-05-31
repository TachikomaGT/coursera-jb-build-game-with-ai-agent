import * as THREE from 'three';

export const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector('.game'),
  alpha: true,
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
