<template>
  <div class="head">
    <button >返回</button>
    <canvas id="c"></canvas>
  </div>
</template>

<script setup>
import scene from "../three/scene";
import camera from "../three/camera";
import mesh from "../three/mesh";  
import Renderer from "../three/renderer";
import Utils from "../three/utils";
import GUI from '../three/ScenGUI';

const renderer = new Renderer(scene, camera, 10);
new Utils({
    scene,
    camera,
    renderer,
});
scene.add(mesh);

renderer.startAnimation();

const gui = new GUI({
    cube: mesh,
    camera: camera
});
gui.init();

// ---------- 通过快捷键控制 GUI ----------
document.addEventListener('keydown', (e) => {
  if (e.key === 'h') { // 按 H 键切换显示
    gui.toggle();
  }
  if (e.key === 'r') { // 按 R 键重置
    gui._resetAll();
  }
});
</script>

<style scoped>
.head{
  position: postion;
}
.button {
    position: fixed;
    justify-content: center;/* 水平居中 */
    top: 0px;
    }
#c {
    width: 75%;
    height: 75%;
    display: block;
    position: fixed;
    top: 0;
    left: 0;
}
</style>