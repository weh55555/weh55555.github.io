<template>
    <div class="canvas-container">
        <button>返回</button>
        <div class="control-panel">
            <h3>机械臂控制</h3>
            
            <div class="slider-group">
                <label>肩关节角度: {{ shoulderAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="5" 
                    v-model.number="shoulderAngle"
                    @input="updateShoulder"
                >
            </div>
            
            <div class="slider-group">
                <label>肘关节角度: {{ elbowAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="5" 
                    v-model.number="elbowAngle"
                    @input="updateElbow"
                >
            </div>
            
            <div class="slider-group">
                <label>腕关节角度: {{ wristAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="5" 
                    v-model.number="wristAngle"
                    @input="updateWrist"
                >
            </div>
            
            <div class="slider-group">
                <label>基座高度: {{ baseHeight.toFixed(2) }}cm</label>
                <input 
                    type="range" 
                    min="1.2" 
                    max="5" 
                    step="0.01" 
                    v-model.number="baseHeight"
                    @input="updateBase"
                >
            </div>
            
            <div class="slider-group">
                <label>大臂长度: {{ upperArmsFrustumBottomWidth.toFixed(2) }}cm</label>
                <input 
                    type="range" 
                    min="4" 
                    max="8" 
                    step="0.01" 
                    v-model.number="upperArmsFrustumBottomWidth"
                    @input="updateUpperArms"
                >
            </div>

            <div class="slider-group">
                <label>小臂长度: {{ lowerArmHeight.toFixed(2) }}cm</label>
                <input 
                    type="range" 
                    min="3" 
                    max="5" 
                    step="0.01" 
                    v-model.number="lowerArmHeight"
                    @input="updateLowerArms"
                >
            </div>
            
            <div class="slider-group">
                <label>末端执行器高度: {{ endEffectorHeight.toFixed(2) }}cm</label>
                <input 
                    type="range" 
                    min="3" 
                    max="5" 
                    step="0.01" 
                    v-model.number="endEffectorHeight"
                    @input="updateEndEffector"
                >
            </div>
            
        </div>
        <canvas id="c"></canvas>
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import * as THREE from "three";
import roboticArms from "../three/equipment/roboticArm";
import SceneGUI from '../three/ScenGUI';
import camera from "@/three/camera";
import Renderer from "../three/renderer";
import Utils from "@/three/utils";
import scene from "../three/scene";

// 角度控制状态
const shoulderAngle = ref(0); // 初始角度（度）
const elbowAngle = ref(40);
const wristAngle = ref(90);
const baseAngle = ref(0);
const baseHeight = ref(2.1);
const upperArmsFrustumBottomWidth = ref(4.2);
const lowerArmHeight = ref(3);
const endEffectorHeight = ref(3.9);



// 机械臂实例
let roboticArm = null;

// 角度转换函数：度转弧度
const degToRad = (degrees) => {
    return degrees;
};

// 更新基座高度
const updateBase = () => {
    if (roboticArm) {
        roboticArm.baseHeight = baseHeight.value;
        roboticArm.update();
    }
};

// 更新肩关节角度
const updateShoulder = () => {
    if (roboticArm) {
        roboticArm.rotateShoulder(degToRad(shoulderAngle.value));
    }
};

// 更新肘关节角度
const updateElbow = () => {
    if (roboticArm) {
        roboticArm.rotateElbow(degToRad(elbowAngle.value));
    }
};

// 更新腕关节角度
const updateWrist = () => {
    if (roboticArm) {
        roboticArm.rotateWrist(degToRad(wristAngle.value));
    }
};

// 更新大臂长度
const updateUpperArms = () => {
    if (roboticArm) {
        roboticArm.upperArmsFrustumBottomWidth = upperArmsFrustumBottomWidth.value;
        roboticArm.update();
    }
};

// 更新小臂长度
const updateLowerArms = () => {
    if (roboticArm) {
        roboticArm.lowerArmHeight = lowerArmHeight.value;
        roboticArm.update();
    }
};

// 更新末端执行器高度
const updateEndEffector = () => {
    if (roboticArm) {
        roboticArm.endEffectorHeight = endEffectorHeight.value;
        roboticArm.update();
    }
};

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

    // 创建机械臂
    roboticArm = new roboticArms(scene);
    scene.add(roboticArm.group);
    
    // // 设置初始姿态
    // roboticArm.setInitialPose();

    // 添加GUI控制（基于之前封装的GUI类）
    const gui = new SceneGUI({
        roboticArm: roboticArm // 绑定参数对象
    });
    gui.init();

    renderer.startAnimation();

})


</script>

<style scoped>
.canvas-container {
    position: relative;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
}

#c {
    position: fixed;
    width: 100%;
    height: 100%;
    top: 0;
    left: 0;
    z-index: 1;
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
    box-shadow: 0 1px 3px rgba(0,0,0,0.3);
}

.slider-group input[type="range"]::-moz-range-thumb {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #4CAF50;
    cursor: pointer;
    border: 2px solid #fff;
    box-shadow: 0 1px 3px rgba(0,0,0,0.3);
}

.control-panel button {
    display: block;
    width: 100%;
    padding: 10px;
    background: #2196F3;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 14px;
    transition: background 0.3s;
    margin-top: 10px;
}

.control-panel button:hover {
    background: #0b7dda;
}

button {
    position: absolute;
    top: 20px;
    left: 20px;
    padding: 10px 20px;
    background: #2196F3;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    z-index: 10;
}

button:hover {
    background: #0b7dda;
}
</style>