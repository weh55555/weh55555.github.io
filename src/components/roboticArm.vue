<template>
    <div class="canvas-container">
        <button>返回</button>
        <div class="control-panel">
            <h3>机械臂控制</h3>
            <div class="slider-group">
                <label>机械臂颜色: </label>
                <input 
                    type="color" 
                    v-model="roboticArmColor"
                    @input="updateRoboticArmColor"
                >
            </div>
            <div class="slider-group">
                <label>肩关节角度: {{ shoulderAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="1" 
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
                    step="1" 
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
                    step="1" 
                    v-model.number="wristAngle"
                    @input="updateWrist"
                >
            </div>
            
            <div class="slider-group">
                <label>小轴角度: {{ smallAxisAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="1" 
                    v-model.number="smallAxisAngle"
                    @input="updateSmallAxis"
                >
            </div>

            <div class="slider-group">
                <label>支架高度: {{ bracketHeight.toFixed(2) }}cm</label>
                <input 
                    type="range" 
                    min="2" 
                    max="7" 
                    step="0.01" 
                    v-model.number="bracketHeight"
                    @input="updateBracket"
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
                    max="10" 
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
                    max="10" 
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
                    max="10" 
                    step="0.01" 
                    v-model.number="endEffectorHeight"
                    @input="updateEndEffector"
                >
            </div>
            
            <h3>GSAP动画测试</h3>
            <button @click="testShoulderAnimation">测试肩关节动画</button>
            <button @click="testElbowAnimation">测试肘关节动画</button>
            <button @click="testWristAnimation">测试腕关节动画</button>
            <button @click="testPickupAnimation">取货</button>
            <button @click="testPutdownAnimation">放货</button>
            <button @click="gsapSetPose">设置初始姿态</button>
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
import Pallet from "../three/equipment/pallet";
import Conveyor from "../three/equipment/rollerConveyor";
import Carton from "../three/equipment/carton";

// 角度控制状态
const shoulderAngle = ref(0); // 初始角度（度）
const elbowAngle = ref(40);
const wristAngle = ref(90);
const smallAxisAngle = ref(0);
const bracketHeight = ref(3);
const baseHeight = ref(2.1);
const roboticArmColor = ref(0xfe9154);
const upperArmsFrustumBottomWidth = ref(4.2);
const lowerArmHeight = ref(3);
const endEffectorHeight = ref(3.9);

// 机械臂实例
let roboticArm = null;

// 角度转换函数：度转弧度
const degToRad = (degrees) => {
    return degrees;
};

// 更新颜色
const updateRoboticArmColor = () => {
    if (roboticArm) {
        roboticArm.roboticArmColor = roboticArmColor.value;
        roboticArm.update();
    }
};

// 更新支架高度
const updateBracket = () => {
    if (roboticArm) {
        roboticArm.bracketHeight = bracketHeight.value;
        roboticArm.update();
    }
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

// 更新小轴角度
const updateSmallAxis = () => {
    if (roboticArm) {
        roboticArm.rotateSmallAxis(degToRad(smallAxisAngle.value));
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

// GSAP动画测试函数
const testShoulderAnimation = () => {
    console.log('开始测试肩关节动画...');
    if (roboticArm) {
        roboticArm.gsapRotateShoulder(90, 1, "power1.inOut")
            .then(() => roboticArm.gsapRotateShoulder(0, 1, "power1.inOut"));
    }
};

const testElbowAnimation = () => {
    console.log('开始测试肘关节动画...');
    if (roboticArm) {
        roboticArm.gsapRotateElbow(90, 2, "power1.inOut")
            .then(() => roboticArm.gsapRotateElbow(45, 2, "power1.inOut"));
    }
};

const testWristAnimation = () => {
    console.log('开始测试腕关节动画...');
    if (roboticArm) {
        roboticArm.gsapRotateWrist(130, 2, "power1.inOut")
            .then(() => roboticArm.gsapRotateWrist(90, 2, "power1.inOut"));
    }
};

// 取货动画
const testPickupAnimation = () => {
    if (roboticArm) {
        // 使用复杂动作序列
        const actionSequence = [
            // { type: 'shoulder', angle: -85, duration: 2 },
            // { type: 'elbow', angle: 85, duration: 1.5, delay: 0.5 },
            // { type: 'wrist', angle: 95, duration: 1.5, delay: 0.5 },
            // { type: 'smallAxis', angle: 5, duration: 2, delay: 0.5 },
            // { type: 'pose', pose: { shoulder: -85, elbow: 85, wrist: 95, smallAxis: 5 }, duration: 2, delay: 0 },
            { type: 'pose', pose: { shoulder: -90, elbow: 89, wrist: 91, smallAxis: 0 }, duration: 2, delay: 0 },
        ];
        
        roboticArm.gsapComplexAction(actionSequence);
    }
};

// 放货动画
const testPutdownAnimation = () => {
    if (roboticArm) {
        // 使用复杂动作序列
        const actionSequence = [
            { type: 'pose', pose: { shoulder: -100, elbow: 70, wrist: 110, smallAxis: -10 }, duration: 2, delay: 0 },
            { type: 'pose', pose: { shoulder: 110, elbow: 105, wrist: 75, smallAxis: 105 }, duration: 3, delay: 1 },
            { type: 'pose', pose: { shoulder: 0, elbow: 60, wrist: 116, smallAxis: 3 }, duration: 3, delay: 2 }// 回到基准姿态
        ];
        
        roboticArm.gsapComplexAction(actionSequence);
    }
};

// 设置初始姿态
const gsapSetPose = () => {
    if (roboticArm) {
        roboticArm.setInitialPose();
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
    roboticArm.bracketHeight = 4;
    roboticArm.upperArmsFrustumBottomWidth = 6.25;
    roboticArm.lowerArmHeight = 8.25;
    roboticArm.endEffectorHeight = 6.25;
    roboticArm.update();
    scene.add(roboticArm.group);

    // 创建托盘
    const pallet1 = new Pallet(scene);
    pallet1.group.position.set(8, 0, 0);
    scene.add(pallet1.group);

    // 创建输送线
    const conveyor = new Conveyor(scene);
    conveyor.group.position.set(-10, 0, 0);
    scene.add(conveyor.group);

    const carton = new Carton(scene);
    carton.group.position.set(-10, 4.5, 0);
    carton.group.rotation.set(0, Math.PI / 2, 0);
    scene.add(carton.group);
    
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
    max-height: 90vh;
    overflow-y: auto;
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

.control-panel button {
    display: block;
    width: 100%;
    padding: 8px;
    background: #2196F3;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 13px;
    transition: background 0.3s;
    margin-top: 8px;
    position: relative;
    top: auto;
    left: auto;
    z-index: auto;
}

.control-panel button:hover {
    background: #0b7dda;
}
</style>