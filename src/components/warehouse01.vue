<template>
    <div class="container">
        <!-- 顶部导航栏 -->
        <header class="header">
            <h1>数字孪生设备管理</h1>
            <div class="actions">
                <button @click="saveScene">保存场景</button>
                <button @click="resetScene">重置场景</button>
            </div>
        </header>

        <div class="main">
            <!-- 左侧工具栏 -->
            <aside class="toolbar">
                <h2>设备列表</h2>
                <div class="equipment-list">
                    <div class="equipment-card" v-for="item in equipmentList" :key="item.name" draggable="true"
                        @dragstart="(event) => onDragStart(item, event)">
                        <img :src="item.icon" alt="设备图标" />
                        <span>{{ item.name }}</span>
                    </div>
                </div>
                <h2>场景功能</h2>
                <div class="feature-list">
                    <div>视角锁定</div>
                    <div><el-switch v-model="viewOpeningFalg" @change="lockView" /></div>
                </div>
            </aside>

            <!-- 右侧 3D 场景 -->
            <div class="canvas-container" @drop="onDrop" @dragover.prevent>
                <canvas id="c"></canvas>
            </div>
        </div>
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import * as THREE from 'three';
import SceneGUI from '@/three/ScenGUI';
import Renderer from "../three/renderer";
import StackerMachine from '@/three/equipment/StackerMachine';
import ShelvesMachine from '@/three/equipment/singleDeepShelf';
import RollerConveyor from '@/three/equipment/rollerConveyor';
import CurvedRollerConveyor from '@/three/equipment/curvedRollerConveyor';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { DragControls } from 'three/examples/jsm/controls/DragControls';

const equipmentList = [
    { name: '堆垛机', type: 'stacker', icon: '/assets/icons/stacker.png' },
    { name: '立库库位', type: 'shelves', icon: '/assets/icons/shelves.png' },
    { name: '输送线', type: 'rollerConveyor', icon: '/assets/icons/rollerConveyor.png' },
    { name: '拐弯输送线', type: 'curvedRollerConveyor', icon: '/assets/icons/curvedRollerConveyor.png' },
];

const viewOpeningFalg = ref(true)

let scene, camera, renderer, gui, orbitControls, dragControls;

const onDragStart = (item, event) => {
    event.dataTransfer.setData('equipmentType', item.type);
};

const onDrop = (event) => {
    const equipmentType = event.dataTransfer.getData('equipmentType');

    // 修正鼠标位置计算
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
    );

    // 使用射线投射，确定放置位置
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    const intersects = raycaster.intersectObjects(scene.children, true);
    const position = intersects.length > 0 ? intersects[0].point : new THREE.Vector3(0, 0, 0);

    // 添加设备到场景
    const equipment = addEquipmentToScene(equipmentType, position);

    // 更新 GUI 控制
    if (equipment) {
        gui = new SceneGUI({
            equipment: equipment // 传递设备实例
        });
        gui.init();

        // 保存当前设备实例，用于后续键盘控制
        currentEquipment = equipment;
    }
};

let currentEquipment = null; // 当前选中的设备

const handleKeyDown = (event) => {
    if (!currentEquipment) return;

    console.log('Current Equipment:', currentEquipment);

    const step = 0.1; // 微调步长
    switch (event.key) {
        case 'w': // 向前移动
            currentEquipment.position.z -= step * 5;
            break;
        case 's': // 向后移动
            currentEquipment.position.z += step * 5;
            break;
        case 'a': // 向左移动
            currentEquipment.position.x -= step * 5;
            break;
        case 'd': // 向右移动
            currentEquipment.position.x += step * 5;
            break;
        default:
            break;
    }
};

const draggableObjects = []; // 可拖拽的对象列表

const addEquipmentToScene = (type, position) => {
    let equipment;
    switch (type) {
        case 'stacker':
            equipment = new StackerMachine(scene);
            break;
        case 'shelves':
            equipment = new ShelvesMachine(scene);
            break;
        case 'rollerConveyor':
            equipment = new RollerConveyor(scene);
            break;
        case 'curvedRollerConveyor':
            equipment = new CurvedRollerConveyor(scene);
            break;
    }
    if (equipment) {
        console.log(equipment);
        equipment.group.position.copy(position);
        scene.add(equipment.group);

        // 更新可拖拽对象列表
        draggableObjects.push(equipment.group); // 添加整个输送线的 group，而不是子对象

        // 重新初始化 DragControls
        dragControls.dispose(); // 销毁旧的 DragControls
        dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
        console.log('Draggable Objects:', draggableObjects);
    }
};

const saveScene = () => {
    alert('场景已保存！');
};

const resetScene = () => {
    scene.clear();
    alert('场景已重置！');
};

onMounted(() => {
    // 初始化 Three.js 场景
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(10, 10, 10);
    camera.lookAt(0, 0, 0);

    renderer = new Renderer(scene, camera, 10);

    // 添加光源
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(10, 10, 10);
    scene.add(light);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    // 添加地面
    const groundGeometry = new THREE.PlaneGeometry(100, 100);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0xdddddd });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // 初始化 DragControls
    const draggableObjects = []; // 可拖拽的对象列表
    scene.children.forEach((child) => {
        if (child.isMesh) {
            draggableObjects.push(child);
        }
    });

    dragControls = new DragControls(draggableObjects, camera, renderer.domElement);

    // 窗口大小变化处理
    window.addEventListener('resize', () => renderer.handleResize());

    // 键盘事件监听
    window.addEventListener('keydown', handleKeyDown);

    // 渲染循环
    renderer.startAnimation();
});

function lockView() {
    // 启用轨道控制器
    renderer.stopOrbitControls(viewOpeningFalg.value);

}
</script>

<style scoped>
/* 容器布局 */
.container {
    display: flex;
    flex-direction: column;
    height: 100vh;
}

/* 顶部导航栏 */
.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background-color: #333;
    color: #fff;
    padding: 10px 20px;
}

.header h1 {
    font-size: 20px;
}

.header .actions button {
    margin-left: 10px;
    padding: 5px 10px;
    background-color: #007bff;
    color: #fff;
    border: none;
    border-radius: 4px;
    cursor: pointer;
}

.header .actions button:hover {
    background-color: #0056b3;
}

/* 主内容区域 */
.main {
    display: flex;
    flex: 1;
    overflow: hidden;
}

/* 左侧工具栏 */
.toolbar {
    width: 250px;
    background: #f8f9fa;
    padding: 15px;
    border-right: 1px solid #ddd;
}

.toolbar h2 {
    font-size: 18px;
    margin-bottom: 10px;
}

.equipment-list,
.feature-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.equipment-card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px;
    background: #fff;
    border: 1px solid #ddd;
    border-radius: 4px;
    cursor: grab;
    transition: box-shadow 0.2s;
}

.equipment-card:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.equipment-card img {
    width: 30px;
    height: 30px;
}

/* 右侧 3D 场景 */
/* .canvas-container {
  flex: 1;
  position: relative;
  background: #e9ecef;
}

canvas {
  width: 100%;
  height: 100%;
} */
.canvas-container {
    flex: 1;
    position: relative;
    background: #e9ecef;
    overflow: hidden;
}

/* canvas {
    width: 100%;
    height: 100%;
    display: block;
    margin: 0;
    padding: 0;
    border: none;
} */
</style>