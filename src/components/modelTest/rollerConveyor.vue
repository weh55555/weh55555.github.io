<template>
    <div class="head">
        <button>返回</button>
        <canvas id="c"></canvas>
    </div>
</template>

<script setup>
import { onMounted, render } from 'vue';
import * as THREE from "three";
import rollerConveyors from "../three/equipment/rollerConveyor";
import SceneGUI from '../three/ScenGUI';
import camera from "@/three/camera";
import Renderer from "../three/renderer";
import Utils from "@/three/utils";
import scene from "../three/scene";
import { commandHandlers } from '@/three/webSocket/handlers';

onMounted(() => {

    try {
        const renderer = new Renderer(scene, camera, 10);
        new Utils({
            scene,
            camera,
            renderer
        });

        // 添加环境光
        const ambientLight = new THREE.AmbientLight(0x404040);
        scene.add(ambientLight);

        // 添加平行光
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 1024;
        directionalLight.shadow.mapSize.height = 1024;
        scene.add(directionalLight);

        const groundGeometry = new THREE.PlaneGeometry(40, 40);
        const groundMaterial = new THREE.MeshStandardMaterial({ color: 0xdddddd });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        scene.add(ground);

        // 创建输送线
        const rollerConveyor = new rollerConveyors(scene);
        scene.add(rollerConveyor.group);

        // 添加GUI控制（基于之前封装的GUI类）
        const gui = new SceneGUI({
            rollerConveyor: rollerConveyor // 绑定参数对象
        });
        gui.init();

        renderer.startAnimation(() => {
            rollerConveyor._updateDrumRotation(); // 在每一帧更新输送线状态
        });

        // 键盘事件监听
        window.addEventListener('keydown', handleKeyDown);

    } catch (error) {
        console.error('3D 场景初始化失败:', error);
        // 可添加用户友好的错误提示
        alert('场景加载失败，请刷新页面重试');
    }
})

// 键盘控制
const handleKeyDown = (event) => {
    // 检查当前焦点是否在输入元素上
    const activeElement = document.activeElement;
    const isInputElement = activeElement.tagName === 'INPUT' ||
        activeElement.tagName === 'TEXTAREA' ||
        activeElement.tagName === 'SELECT' ||
        activeElement.isContentEditable;

    // 如果焦点在输入元素上，不执行键盘操作
    if (isInputElement) {
        return;
    }

    // 检查是否处于第一人称视角，如果是则不执行设备移动，避免与第一人称移动冲突
    if (utils && utils.currentViewMode === 'firstPerson') {
        return;
    }

    switch (event.key) {
        case 'z': // 向前移动
            commandHandlers.raiseConveyorLiftTransfer(1, 0.4)
        case 'x': // 向后移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.z += view.step;
            break;
    }
};
</script>

<style scoped>
#c {
    position: fixed;
}
</style>