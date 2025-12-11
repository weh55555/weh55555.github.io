<template>
    <div class="canvas-container">
        <button>返回</button>
        <canvas id="c"></canvas>
    </div>
</template>

<script setup>
import { onMounted } from 'vue';
import * as THREE from "three";
import singleDeepShelf from "../three/equipment/singleDeepShelf";
import doubleDeepShelf from "../three/equipment/ASRSShelf";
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

    // // 创建单深位立库货架
    // const single = new singleDeepShelf(scene);
    // scene.add(single.group);

    // 创建双深位立库货架
    const double = new doubleDeepShelf(scene);
    scene.add(double.group);

    // 添加GUI控制（基于之前封装的GUI类）
    // const gui = new SceneGUI({
    //     shelve: single // 绑定参数对象
    // });
    // gui.init();

    renderer.startAnimation();

})


</script>

<style scoped>
#c {
    position: fixed;
}
</style>