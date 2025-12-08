// 封装物体
import * as THREE from "three";

const cubeGeometry = new THREE.BoxGeometry(2, 2, 2);
// const cubeMaterial = new THREE.MeshNormalMaterial();
const cubeMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ff00, // 初始颜色
    wireframe: false // 可选线框模式
  });

const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);

export default cube;
