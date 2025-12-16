<template>
    <div class="canvas-container">
        <button>返回</button>
        <canvas id="c"></canvas>
    </div>
</template>

<script setup>
import { onMounted } from 'vue';
import * as THREE from "three";
import turnoverBox from "../three/equipment/turnoverBox";
import Pallet from "../three/equipment/pallet";
import carton from "../three/equipment/carton";
import SceneGUI from '../three/ScenGUI';
import camera from "@/three/camera";
import Renderer from "../three/renderer";
import Utils from "@/three/utils";
import scene from "../three/scene";

onMounted(() => {
    const renderer = new Renderer(scene, camera, 10);
    new Utils({
        scene,
        camera,
        renderer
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
    const turnoverBox1 = new turnoverBox(scene);
    scene.add(turnoverBox1.group);

    // 创建托盘
    const pallet1 = new Pallet(scene);
    pallet1.group.position.set(10, 0, 10);
    scene.add(pallet1.group);

    // 创建纸箱
    const carton1 = new carton(scene);
    carton1.group.position.set(-10, 0, 10);
    scene.add(carton1.group);

    // 添加GUI控制（基于之前封装的GUI类）
    const gui = new SceneGUI({
        turnoverBox: turnoverBox1 // 绑定参数对象
    });
    gui.init();

    renderer.startAnimation();

})


</script>

<style scoped>
#c {
    position: fixed;
}
</style>