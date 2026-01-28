<template>
    <div >
        <button>返回</button>
        <div class="canvas-container">
            <canvas id="c"></canvas>
        </div>
    </div>
</template>

<script setup>
import scene from "../three/scene";
import * as THREE from "three";
import camera from "../three/camera";
import Renderer from "../three/renderer";
import Utils from "../three/utils";
import shelves from "../three/equipment/singleDeepShelf";
import SceneGUI from '../three/ScenGUI';
import StackerMachine from "../three/equipment/StackerMachine";

const renderer = new Renderer(scene, camera, 10);
new Utils({
    scene,
    camera,
    renderer,
})

// 添加光源
const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(100, 100, 70);
scene.add(light);

// 克隆一个光源
const light1 = light.clone();
light1.position.set(-100, 100, 70);
scene.add(light1);
scene.add(new THREE.AmbientLight(0xffffff, 0.8));

// 创建立库货架
const shelve = new shelves(scene);
scene.add(shelve.group);

// 创建堆垛机
const stacker = new StackerMachine(scene);
scene.add(stacker.group)

// 添加GUI控制（基于之前封装的GUI类）
const gui = new SceneGUI({
    machine: stacker, // 绑定参数对象
    shelve: shelve
});
gui.init();
renderer.startAnimation();

</script>


<style scoped>
#c {
    position: fixed;
}
</style>