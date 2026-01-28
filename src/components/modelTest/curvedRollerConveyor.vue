<template>
    <div class="head">
        <button>返回</button>
        <canvas id="c"></canvas>
    </div>
</template>

<script setup>
import { onMounted, render } from 'vue';
import * as THREE from "three";
import curvedRollerConveyors from "../three/equipment/curvedRollerConveyor";
import SceneGUI from '../three/ScenGUI';
import camera from "@/three/camera";
import Renderer from "../three/renderer";
import Utils from "@/three/utils";
import scene from "../three/scene";

onMounted(() => {

    try {
        const renderer = new Renderer(scene, camera, 10);
        new Utils({
            scene,
            camera,
            renderer
        });

        // 添加环境光
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambientLight);

        // 添加平行光
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(30, 30, 25);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 1024;
        directionalLight.shadow.mapSize.height = 1024;
        scene.add(directionalLight);

        const groundGeometry = new THREE.PlaneGeometry(100, 100);
        const groundMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        scene.add(ground);

        // 创建输送线
        const curvedRollerConveyor = new curvedRollerConveyors(scene);
        scene.add(curvedRollerConveyor.group);

        // 添加GUI控制（基于之前封装的GUI类）
        const gui = new SceneGUI({
            curvedRollerConveyor: curvedRollerConveyor // 绑定参数对象
        });
        gui.init();

        renderer.startAnimation(() => {
        });
    } catch (error) {
        console.error('3D 场景初始化失败:', error);
        // 可添加用户友好的错误提示
        alert('场景加载失败，请刷新页面重试');
    }
})
</script>

<style scoped>
#c {
    position: fixed;
}
</style>