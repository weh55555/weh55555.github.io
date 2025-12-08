// 封装相机
import * as THREE from "three";

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000,
);

camera.position.set(150, 150, 150);
camera.lookAt(0, 0, 0);

export default camera;
