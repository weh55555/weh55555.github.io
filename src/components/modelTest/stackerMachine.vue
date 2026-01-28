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
import StackerMachine from "../three/equipment/StackerMachine";
import SceneGUI from '../three/ScenGUI';
import camera from "@/three/camera";
import Renderer from "../three/renderer";
import Utils from "@/three/utils";
import scene from "../three/scene";

// 声明需要清理的引用
let renderer = null;
let gui = null;
let stacker = null;
let animationFrameId = null;

// ====================== 初始化代码 ======================
onMounted(()=>{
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
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(10, 10, 10);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));

    const light1 = light.clone();
    light1.position.set(-10, 10, 10);
    scene.add(light1);
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));

    // 添加GUI控制（基于之前封装的GUI类）
    gui = new SceneGUI({
        machine: stacker // 绑定参数对象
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
  router.push('/')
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