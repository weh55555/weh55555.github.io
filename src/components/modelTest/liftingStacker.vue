<template>
  <div class="canvas-container">
    <button @click="goHome">返回</button>
    <div class="control-panel">
      <h3>堆垛机控制</h3>
      <div class="slider-group">
        <label>堆垛机高度: {{ stackerHeight.toFixed(2) }}</label>
        <input type="range" min="30" max="80" step="1" v-model.number="stackerHeight" @input="updateStackerParams">
      </div>
      <div class="slider-group">
        <label>堆垛机角度: {{ stackerAngle.toFixed(2) }}</label>
        <input type="range" min="-180" max="180" step="0.1" v-model.number="stackerAngle" @input="updateStackerParams">
      </div>
      <div class="slider-group">
        <label>导轨长度: {{ railLength.toFixed(2) }}</label>
        <input type="range" min="60" max="120" step="0.1" v-model.number="railLength" @input="updateStackerParams">
      </div>
      <!-- <div class="slider-group">
        <label>载货台长度: {{ platformLength.toFixed(2) }}</label>
        <input type="range" min="1" max="10" step="0.1" v-model.number="platformLength" @input="updateStackerParams">
      </div>
      <div class="slider-group">
        <label>载货台宽度: {{ platformWidth.toFixed(2) }}</label>
        <input type="range" min="1" max="10" step="0.1" v-model.number="platformWidth" @input="updateStackerParams">  
      </div> -->
    </div>
    <canvas id="c"></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import * as THREE from "three";
import StackerMachine from "../three/equipment/liftingStacker";
import rollerConveyors from "../three/equipment/rollerConveyor";
import camera from "@/three/camera";
import Renderer from "../three/renderer";
import Utils from "@/three/utils";
import scene from "../three/scene";

// 声明需要清理的引用
let renderer = null;
let gui = null;
let stacker = null;
let animationFrameId = null;
const stackerHeight = ref(40);
const stackerAngle = ref(0);
const railLength = ref(80);
const platformLength = ref(5);
const platformWidth = ref(5);

const updateStackerParams = () => {
  if (!stacker) return;
  stacker.stackerHeight = stackerHeight.value;
  stacker.stackerAngle = stackerAngle.value;
  stacker.railLength = railLength.value;
  // stacker.platformLength = platformLength.value;
  // stacker.platformWidth = platformWidth.value;
  stacker.update();
}


// ====================== 初始化代码 ======================
onMounted(() => {
  renderer = new Renderer(scene, camera, 10);
  new Utils({
    scene,
    camera,
    renderer
  })

  // 创建输送线
  const rollerConveyor = new rollerConveyors(scene);
  scene.add(rollerConveyor.group);

  // 创建堆垛机
  stacker = new StackerMachine(scene);
  stacker.group.position.set(10, 0, 10);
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


  // // 示例2：使用时间轴编排“取货-移动-放货”
  // const mainTimeline = gsap.timeline();

  // mainTimeline.add(stacker.gsapPickupFrom(5, 3)); // 从 x=5, y=3 取货
  // mainTimeline.add(stacker.gsapMoveTo(15, 1.5), "+=0.5"); // 移动到 x=15
  // mainTimeline.add(stacker.gsapPlaceTo(15, 6), "+=0.5"); // 放到 y=6

  // stacker.showPath([
  //   new THREE.Vector3(0, 0, 0),
  //   new THREE.Vector3(5, 0, 0),
  //   new THREE.Vector3(5, 3, 0),
  //   new THREE.Vector3(15, 3, 0),
  //   new THREE.Vector3(15, 6, 0),
  // ]);

  // // 示例3：循环执行
  // mainTimeline.repeat(-1).repeatDelay(1); // 无限循环，每次间隔1秒

  // 添加GUI控制（基于之前封装的GUI类）
  // gui = new SceneGUI({
  //   // liftingStacker: stacker // 绑定参数对象
  // });
  // gui.init();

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

.control-panel {
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(255, 255, 255, 0.9);
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  z-index: 10;
  min-width: 250px;
  max-height: 90vh;
  overflow-y: auto;
}

.control-panel h3 {
  margin: 0 0 15px 0;
  color: #333;
  font-size: 18px;
  text-align: center;
}

.slider-group {
  margin-bottom: 15px;
}

.slider-group label {
  display: block;
  margin-bottom: 5px;
  color: #555;
  font-size: 14px;
  font-weight: 500;
}

.slider-group input[type="range"] {
  width: 100%;
  height: 6px;
  border-radius: 3px;
  background: #ddd;
  outline: none;
  -webkit-appearance: none;
}

.slider-group input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #4CAF50;
  cursor: pointer;
  border: 2px solid #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}

.slider-group input[type="range"]::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #4CAF50;
  cursor: pointer;
  border: 2px solid #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}
</style>