<template>
    <canvas id="c"></canvas>
</template>

<script setup>
import * as THREE from 'three';
import * as dat from "dat.gui";
import { onMounted } from 'vue';
// 导入轨道控制器
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 1000);
camera.position.z = 10;

// 将Three.js初始化代码放在onMounted生命周期钩子中，确保DOM元素已挂载
onMounted(() => {
// 获取Vue模板中的canvas元素
const canvas = document.getElementById('c');

// 创建渲染器并绑定到现有canvas
const renderer = new THREE.WebGLRenderer({ 
    antialias: true,// 开启抗锯齿
    canvas: canvas
});

renderer.setSize(window.innerWidth, window.innerHeight);

// 创建立方体
const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
const cubeMaterial = new THREE.MeshNormalMaterial();
const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
const gui = new dat.GUI();
const guiPosition = gui.addFolder("移动");
guiPosition.add(cube.position, "x").min(-10).max(10).step(1);
guiPosition.add(cube.position, "y").min(-10).max(10).step(1);
guiPosition.add(cube.position, "z").min(-10).max(10).step(1);

const guiScale = gui.addFolder("缩放");
guiScale.add(cube.scale, "x").min(1).max(10).step(1);
guiScale.add(cube.scale, "y").min(1).max(10).step(1);
guiScale.add(cube.scale, "z").min(1).max(10).step(1);

const guiRotation = gui.addFolder("旋转");
guiRotation.add(cube.rotation, "x").min(-Math.PI).max(Math.PI).step(0.01);
guiRotation.add(cube.rotation, "y").min(-Math.PI).max(Math.PI).step(0.01);
guiRotation.add(cube.rotation, "z").min(-Math.PI).max(Math.PI).step(0.01);
scene.add(cube);

// 创建网格辅助工具
const gridHelper = new THREE.GridHelper(20, 20, 0xffffff, 0xffffff);
// 为了更方便观察，设置opacity透明度
gridHelper.material.transparent = true;
gridHelper.material.opacity = 0.5;
scene.add(gridHelper);

// 显示坐标轴（X轴：红色；y轴：绿色；z轴：蓝色 rgb）
// x轴水平方向（右正）；y轴垂直方向（上正）；z轴垂直xy平面即屏幕（外正）
const axesHelper = new THREE.AxesHelper(5);
scene.add(axesHelper);

// // 通过设置三维向量的属性控制移动
// cube.position.x = 2;
// cube.position.y = 2;
// cube.position.z = 2;
// // 通过调用三维向量的方法控制移动
// cube.position.set(3, 3, 3);
// // 添加到场景
// scene.add(cube);

// // 通过设置三维向量的属性控制缩放比例
// cube.scale.x = 1;
// cube.scale.y = 2;
// cube.scale.z = 3;
// // 通过调用三维向量的方法控制缩放
// cube.scale.set(3, 3, 3);

// 创建轨道控制器
const controls = new OrbitControls(camera, renderer.domElement);

// 动画循环
function animate() {
    requestAnimationFrame(animate);// 调用浏览器原生API requestAnimationFrame，请求下一帧动画
    cube.rotation.x += 0.01;
    cube.rotation.y += 0.01;
    controls.update();
    renderer.render(scene, camera);
    // 下一帧渲染回调
}
animate();
});

// 监听windows的resize事件，在回调中重绘canvas
window.addEventListener("resize", () => {
    //设置相机宽高比
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    // 设置渲染器
    renderer.setSize(window.innerWidth, window.innerHeight);
});

</script>

<style scoped>
#c {
    /* width: 75%;
    height: 75%;
    display: block; */
    position: fixed;
    /* top: 0;
    left: 0; */
}
</style>