<template>
  <div>
    <button @click="goHome">返回</button>
    <canvas id="c"></canvas>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import * as THREE from "three";
import StackerMachine from "../three/equipment/liftingStacker";
import SceneGUI from '../three/ScenGUI';
import camera from "@/three/camera";
import Renderer from "../three/renderer";
import Utils from "@/three/utils";
import scene from "../three/scene";
import { TrafficSignalLight } from '../three/signalLight.js';
import gsap from 'gsap';

// 声明需要清理的引用
let renderer = null;
let gui = null;
let stacker = null;
let animationFrameId = null;

// ====================== 初始化代码 ======================
onMounted(() => {
  renderer = new Renderer(scene, camera, 10);
  new Utils({
    scene,
    camera,
    renderer
  })

  // 创建堆垛机
  stacker = new StackerMachine(scene);
  scene.add(stacker.group);

  // 添加光源
  const light = new THREE.DirectionalLight(0xffffff, 0.5);
  light.position.set(10, 10, 10);
  scene.add(light);
  scene.add(new THREE.AmbientLight(0xffffff, 0.8));

  const light1 = light.clone();
  light1.position.set(-10, 10, 10);
  scene.add(light1);
  scene.add(new THREE.AmbientLight(0xffffff, 0.2));

  // new TrafficSignalLight(scene, new THREE.Vector3(4, 2.5, 0), {
  //   size: 0.3,
  //   spacing: 0,
  //   useLight: true,
  //   blinkMode: 'blink', // 或 'blink'
  //   autoStart: true
  // });

  // 绿色 0x00ff00
  // 红色 0xff0000
  // 黄色 0xffff00
  // 灰色 0xf6f9fc
  // stacker.setIndicatorLight(0x00ff00, 0xf6f9fc, "blink")


  // 示例2：使用时间轴编排“取货-移动-放货”
  const mainTimeline = gsap.timeline();

  mainTimeline.add(stacker.gsapPickupFrom(5, 3)); // 从 x=5, y=3 取货
  mainTimeline.add(stacker.gsapMoveTo(15, 1.5), "+=0.5"); // 移动到 x=15
  mainTimeline.add(stacker.gsapPlaceTo(15, 6), "+=0.5"); // 放到 y=6

  stacker.showPath([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(5, 0, 0),
    new THREE.Vector3(5, 3, 0),
    new THREE.Vector3(15, 3, 0),
    new THREE.Vector3(15, 6, 0),
  ]);

  // 示例3：循环执行
  mainTimeline.repeat(-1).repeatDelay(1); // 无限循环，每次间隔1秒

  // 添加GUI控制（基于之前封装的GUI类）
  gui = new SceneGUI({
    liftingStacker: stacker // 绑定参数对象
  });
  gui.init();

  renderer.startAnimation();

  // 启动动画循环（修改为可停止版本）
  function animate() {
    animationFrameId = requestAnimationFrame(animate)
    renderer.render(scene, camera)
  }
  animate()
})


// ====================== 内存清理方法 ======================
const cleanUpResources = () => {
  // 1. 停止动画循环
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
  }

  // 2. 销毁 GUI
  if (gui) {
    gui.destroy()
    gui = null
  }

  // 3. 清理 Three.js 场景
  scene.traverse(child => {
    if (child.isMesh) {
      child.geometry?.dispose()
      child.material?.dispose()
      if (Array.isArray(child.material)) {
        child.material.forEach(m => m.dispose())
      }
    }
  })
  scene.clear()

  // 4. 清理渲染器
  if (renderer) {
    renderer.domElement.removeEventListener('click', null)
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement = null
    renderer = null
  }

  if (stacker) {
    stacker.destroy()
    stacker = null;
  }

  // 5. 清理全局引用
  THREE.Cache.clear()
}


// ====================== 返回按钮事件 ======================
const router = useRouter()
const goHome = () => {
  cleanUpResources()
  router.push('/three.js')
}

// 组件卸载时自动清理
onUnmounted(() => {
  cleanUpResources()
})

</script>

<style scoped>
/* 重置全局样式 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

#c {
  position: absolute;
}
</style>