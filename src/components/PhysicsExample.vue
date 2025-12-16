<template>
  <div class="physics-example">
    <!-- 添加renderer.js所需的canvas元素和容器 -->
    <canvas id="c"></canvas>
    <div class="canvas-container"></div>
    <div id="app"></div>
    <div class="controls">
      <h3>物理引擎示例 (Cannon.js)</h3>
      <p>点击屏幕发射球体</p>
      <button @click="resetScene">重置场景</button>
      <button @click="togglePause">{{ isPaused ? '继续物理' : '暂停物理' }}</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, markRaw } from 'vue';
import * as THREE from 'three';
import Physics from '../three/physics';
import Renderer from '../three/renderer';
import rollerConveyors from "../three/equipment/rollerConveyor";
import scene from '../three/scene';
import camera from '../three/camera';
import Utils from '../three/utils';
import turnoverBox from "../three/equipment/turnoverBox";
import gsap from 'gsap';

const physics = ref(null);
const boxes = ref([]);
const balls = ref([]);
const isPaused = ref(false);
const renderer = ref(null);

onMounted(() => {
  init();
});

onBeforeUnmount(() => {
  dispose();
});

function init() {
  // 设置相机位置和朝向
  camera.position.set(0, 10, 20);
  camera.lookAt(0, 0, 0);
  
  // 创建渲染器
  renderer.value = markRaw(new Renderer(scene, camera));
  
  // 创建物理引擎
  physics.value = markRaw(new Physics({
    gravity: new THREE.Vector3(0, -9.82, 0),
    timeStep: 1/60
  }));
  
  // 添加工具类
  const utils = markRaw(new Utils({
    scene,
    camera,
    renderer: renderer.value
  }));
  
  // 添加光源
  addLights();
  
  // 创建物理环境
  createEnvironment();
  
  // 创建物理对象
  createPhysicsObjects();
  
  // 添加输送线
  const rollerConveyor = markRaw(new rollerConveyors(scene));
  scene.add(rollerConveyor.group);
  // 设置物理引擎并初始化物理体
  rollerConveyor.setPhysics(physics.value);
  rollerConveyor.initPhysics();
  
  // 添加料箱作为额外测试
  const turnoverBoxInstance = markRaw(new turnoverBox(scene));
  turnoverBoxInstance.group.position.set(5, 5, 5);
  scene.add(turnoverBoxInstance.group);
  // 设置物理引擎并初始化物理体
  turnoverBoxInstance.setPhysics(physics.value);
  turnoverBoxInstance.initPhysics();
  
  // 将料箱实例存储起来，以便在update函数中使用
  boxes.value.push(turnoverBoxInstance);


  // 添加料箱作为额外测试
  const turnoverBoxInstance1 = markRaw(new turnoverBox(scene));
  turnoverBoxInstance1.group.position.set(-5, 0, 5);
  scene.add(turnoverBoxInstance1.group);
  // 设置物理引擎并初始化物理体
  turnoverBoxInstance1.setPhysics(physics.value);
  turnoverBoxInstance1.initPhysics();
  
  // 将料箱实例存储起来，以便在update函数中使用
  boxes.value.push(turnoverBoxInstance1);
  
  // 为料箱添加一个简单的动画，以便观察物理体是否跟随移动
  gsap.to(turnoverBoxInstance.group.position, {
    z: 10,
    duration: 5,
    repeat: -1,
    yoyo: true,
    ease: "power2.inOut"
  });
  
  // 启动物理模拟
  physics.value.start(() => {
    // 物理更新后的回调
    update();
  });
  
  // 启动渲染循环
  renderer.value.startAnimation(() => {
    // 渲染前的回调
    rollerConveyor._updateDrumRotation(); // 更新输送线状态
  });
  
  // 添加碰撞事件监听
  setupCollisionEvents();
  
  // 添加用户交互
  setupUserInteraction();
  
  // 添加窗口大小变化监听
  window.addEventListener('resize', handleResize);
  
  // 添加键盘事件监听
  window.addEventListener('keydown', handleKeyDown);
}

function addLights() {
  // 环境光
  const ambientLight = markRaw(new THREE.AmbientLight(0x404040, 2));
  scene.add(ambientLight);
  
  // 方向光
  const directionalLight = markRaw(new THREE.DirectionalLight(0xffffff, 1));
  directionalLight.position.set(10, 10, 5);
  // directionalLight.castShadow = true;
  scene.add(directionalLight);
  
  // 点光源
  const pointLight = markRaw(new THREE.PointLight(0xffffff, 1, 100));
  pointLight.position.set(-10, 10, 10);
  scene.add(pointLight);
}

function createEnvironment() {
  // 创建地面
  const groundGeometry = markRaw(new THREE.PlaneGeometry(20, 20));
  const groundMaterial = markRaw(new THREE.MeshStandardMaterial({ color: 0xdddddd }));
  const ground = markRaw(new THREE.Mesh(groundGeometry, groundMaterial));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  
  // 创建地面的物理体
  const groundBody = markRaw(physics.value.createPlaneBody({
    mass: 0, // 静态物体
    material: new THREE.MeshStandardMaterial({ color: 0x808080 })
  }));
  
  // 设置地面的旋转（与Three.js对象一致）
  groundBody.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  groundBody.position.copy(ground.position);
  
  // 将地面添加到物理世界
  physics.value.addBody(groundBody, ground);
}

function createPhysicsObjects() {
  // 创建多个立方体
  const boxGeometry = markRaw(new THREE.BoxGeometry(1, 1, 1));
  const boxMaterial = markRaw(new THREE.MeshStandardMaterial({ color: 0x023b80 }));
  
  for (let i = 0; i < 5; i++) {
    const box = markRaw(new THREE.Mesh(boxGeometry, boxMaterial));
    box.position.set(
      (Math.random() - 0.5) * 10,
      5 + Math.random() * 10,
      (Math.random() - 0.5) * 10
    );
    box.castShadow = true;
    scene.add(box);
    
    // 创建立方体的物理体
    const boxBody = markRaw(physics.value.createBoxBody(markRaw(new THREE.Vector3(0.5, 0.5, 0.5)), {
      mass: 1,
      restitution: 0.5,
      friction: 0.3
    }));
    boxBody.position.copy(box.position);
    
    // 将立方体添加到物理世界
    physics.value.addBody(boxBody, box);
    boxes.value.push({ mesh: box, body: boxBody });
  }
  
  // 创建一个球体
  createNewBall();
}

function createNewBall() {
  // 创建一个球体
  const sphereGeometry = markRaw(new THREE.SphereGeometry(1, 32, 32));
  const sphereMaterial = markRaw(new THREE.MeshStandardMaterial({ color: 0xff0000 }));
  const ball = markRaw(new THREE.Mesh(sphereGeometry, sphereMaterial));
  ball.position.set(0, 10, 0);
  ball.castShadow = true;
  scene.add(ball);
  
  // 创建球体的物理体
  const ballBody = markRaw(physics.value.createSphereBody(1, {
    mass: 2,
    restitution: 0.7,
    friction: 0.1
  }));
  ballBody.position.copy(ball.position);
  
  // 将球体添加到物理世界
  physics.value.addBody(ballBody, ball);
  balls.value.push({ mesh: ball, body: ballBody });
}

function setupCollisionEvents() {
  physics.value.onCollision((event) => {
    // 碰撞事件处理
    const bodyA = event.bodyA;
    const bodyB = event.bodyB;
    
    const threeObjectA = physics.value.getThreeObjectFromBody(bodyA);
    const threeObjectB = physics.value.getThreeObjectFromBody(bodyB);
    
    if (threeObjectA && threeObjectB) {
      // 随机改变碰撞物体的颜色
      threeObjectA.material.color.setHex(Math.random() * 0xffffff);
      threeObjectB.material.color.setHex(Math.random() * 0xffffff);
    }
  });
}

function setupUserInteraction() {
  // 添加鼠标点击事件，发射新的球体
  renderer.value.domElement.addEventListener('click', shootBall);
}

function shootBall() {
  // 创建一个新的球体
  const sphereGeometry = markRaw(new THREE.SphereGeometry(0.5, 32, 32));
  const sphereMaterial = markRaw(new THREE.MeshStandardMaterial({ color: Math.random() * 0xffffff }));
  const newBall = markRaw(new THREE.Mesh(sphereGeometry, sphereMaterial));
  newBall.position.copy(camera.position);
  newBall.castShadow = true;
  scene.add(newBall);
  
  // 创建球体的物理体
  const newBallBody = markRaw(physics.value.createSphereBody(0.5, {
    mass: 0.5,
    restitution: 0.7,
    friction: 0.1
  }));
  newBallBody.position.copy(newBall.position);
  
  // 设置球体的初始速度（从相机位置发射）
  const direction = new THREE.Vector3();
  camera.getWorldDirection(direction);
  direction.multiplyScalar(20);
  newBallBody.velocity.set(direction.x, direction.y, direction.z);
  
  // 将球体添加到物理世界
  physics.value.addBody(newBallBody, newBall);
  balls.value.push({ mesh: newBall, body: newBallBody });
  
  // 5秒后移除球体
  // setTimeout(() => {
  //   scene.remove(newBall);
  //   physics.value.removeBody(newBallBody);
  //   const index = balls.value.findIndex(ball => ball.mesh === newBall);
  //   if (index > -1) {
  //     balls.value.splice(index, 1);
  //   }
  // }, 5000);
}

function resetScene() {
  // 移除所有立方体
  boxes.value.forEach(box => {
    scene.remove(box.mesh);
    physics.value.removeBody(box.body);
  });
  boxes.value = [];
  
  // 移除所有球体
  balls.value.forEach(ball => {
    scene.remove(ball.mesh);
    physics.value.removeBody(ball.body);
  });
  balls.value = [];
  
  // 重新创建物理对象
  createPhysicsObjects();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  
  if (isPaused.value) {
    physics.value.stop();
  } else {
    physics.value.start(() => {
      update();
    });
  }
}

function addTurnoverBox() {
  // 创建新的周转箱实例
  const turnoverBoxInstance = markRaw(new turnoverBox(scene));
  
  // 设置周转箱位置为相机位置
  turnoverBoxInstance.group.position.copy(camera.position);
  
  // 添加到场景
  scene.add(turnoverBoxInstance.group);
  // 设置物理引擎并初始化物理体
  turnoverBoxInstance.setPhysics(physics.value);
  turnoverBoxInstance.initPhysics();

  // 设置周转箱的初始速度(从相机位置发射)
  const direction = new THREE.Vector3();
  camera.getWorldDirection(direction);
  direction.multiplyScalar(20);
  
  // 为周转箱的所有物理体设置速度
  turnoverBoxInstance.physicsBodies.forEach(body => {
    body.velocity.set(direction.x, direction.y, direction.z);
  });
  
  // 将实例存储起来
  boxes.value.push(turnoverBoxInstance);
}

function update() {
  // 更新料箱的物理体位置和旋转
  boxes.value.forEach(box => {
    if (box.update) {
      box.update();
    }
  });
}

function handleKeyDown(event) {
  // 按空格键添加新的周转箱
  if (event.code === 'Space') {
    event.preventDefault(); // 防止页面滚动
    addTurnoverBox();
  }
}

function handleResize() {
  if (camera && renderer.value) {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.value.setSize(window.innerWidth, window.innerHeight);
  }
}

function dispose() {
  // 停止物理模拟
  if (physics.value) {
    physics.value.dispose();
  }
  
  // 停止渲染
  if (renderer.value) {
    renderer.value.stopAnimation();
    renderer.value.dispose();
  }
  
  // 清空场景对象
  while (scene.children.length > 0) {
    const object = scene.children[0];
    scene.remove(object);
    
    // 释放几何体资源
    if (object.geometry) {
      object.geometry.dispose();
    }
    
    // 释放材质资源
    if (object.material) {
      if (Array.isArray(object.material)) {
        object.material.forEach(material => material.dispose());
      } else {
        object.material.dispose();
      }
    }
  }
  
  // 清空对象数组
  boxes.value = [];
  balls.value = [];
  
  // 移除事件监听
  if (renderer.value && renderer.value.domElement) {
    renderer.value.domElement.removeEventListener('click', shootBall);
  }
  
  window.removeEventListener('resize', handleResize);
  window.removeEventListener('keydown', handleKeyDown);
}
</script>

<style scoped>
.physics-example {
  width: 100vw;
  height: 100vh;
  position: relative;
  overflow: hidden;
}

#app {
  width: 100%;
  height: 100%;
}

.controls {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 100;
  background: rgba(255, 255, 255, 0.8);
  padding: 10px;
  border-radius: 5px;
  font-family: Arial, sans-serif;
  font-size: 14px;
}

button {
  margin: 5px 0;
  padding: 5px 10px;
  cursor: pointer;
  border: none;
  border-radius: 3px;
  background-color: #007bff;
  color: white;
  font-size: 14px;
}

button:hover {
  background-color: #0056b3;
}
</style>