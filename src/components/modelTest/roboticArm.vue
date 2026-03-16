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
                <label>J1轴角度: {{ J1AxisAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="1" 
                    v-model.number="J1AxisAngle"
                    @input="updateJ1Axis"
                >
            </div>
            
            <div class="slider-group">
                <label>J2轴角度: {{ J2AxisAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="1" 
                    v-model.number="J2AxisAngle"
                    @input="updateJ2Axis"
                >
            </div>
            
            <div class="slider-group">
                <label>J3轴角度: {{ J3AxisAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="1" 
                    v-model.number="J3AxisAngle"
                    @input="updateJ3Axis"
                >
            </div>
            
            <div class="slider-group">
                <label>J4轴角度: {{ J4AxisAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="1" 
                    v-model.number="J4AxisAngle"
                    @input="updateJ4Axis"
                >
            </div>

             <div class="slider-group">
                <label>J5轴角度: {{ J5AxisAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="1" 
                    v-model.number="J5AxisAngle"
                    @input="updateJ5Axis"
                >
            </div>

             <div class="slider-group">
                <label>J6轴角度: {{ J6AxisAngle.toFixed(2) }}°</label>
                <input 
                    type="range" 
                    min="-180" 
                    max="180" 
                    step="1" 
                    v-model.number="J6AxisAngle"
                    @input="updateJ6Axis"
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
                <label>大臂长度: {{ upperArmHeight.toFixed(2) }}cm</label>
                <input 
                    type="range" 
                    min="4" 
                    max="10" 
                    step="0.01" 
                    v-model.number="upperArmHeight"
                    @input="updateUpperArms"
                >
            </div>

            <div class="slider-group">
                <label>小臂长度: {{ J4AxisHeight.toFixed(2) }}cm</label>
                <input 
                    type="range" 
                    min="2" 
                    max="5" 
                    step="0.01" 
                    v-model.number="J4AxisHeight"
                    @input="updateLowerArms"
                >
            </div>
            
            <div class="slider-group">
                <label>末端执行器高度: {{ endEffectorHeight.toFixed(2) }}cm</label>
                <input 
                    type="range" 
                    min="1" 
                    max="4" 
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
            
            <h3>码垛功能测试</h3>
            <div class="coordinate-display">
                <h4>坐标信息</h4>
                <p>取料位: {{ pickupPosition }}</p>
                <p>放料位: {{ dropPosition }}</p>
            </div>
            <button @click="testPalletizing">测试码垛功能</button>
        </div>
        <canvas id="c"></canvas>
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import * as THREE from "three";
import roboticArms from "@/three/equipment/roboticArm";
import SceneGUI from '@/three/ScenGUI';
import camera from "@/three/camera";
import Renderer from "@/three/renderer";
import Utils from "@/three/utils";
import scene from "@/three/scene";
import Pallet from "@/three/equipment/pallet";
import Conveyor from "@/three/equipment/rollerConveyor";
import Carton from "@/three/equipment/carton";

// 角度控制状态
const J1AxisAngle = ref(0); // 初始角度（度）
const J2AxisAngle = ref(40);
const J3AxisAngle = ref(90);
const J4AxisAngle = ref(0);
const J5AxisAngle = ref(0);
const J6AxisAngle = ref(0);
const bracketHeight = ref(3);
const baseHeight = ref(2.1);
const roboticArmColor = ref("#fe9154");
const upperArmHeight = ref(3);
const J4AxisHeight = ref(3);
const endEffectorHeight = ref(3.9);

// 坐标信息
const pickupPosition = ref('(0, 0, 0)');
const dropPosition = ref('(0, 0, 0)');

// 机械臂实例
let roboticArm = null;
// 箱子实例
let carton = null;

// 角度转换函数：度转弧度
const degToRad = (degrees) => {
    return degrees;
};

// 更新颜色
const updateRoboticArmColor = () => {
    if (roboticArm) {
        // 将#rrggbb格式的颜色字符串转换为十六进制数字
        const hexColor = parseInt(roboticArmColor.value.replace('#', '0x'));
        roboticArm.roboticArmColor = hexColor;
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

// 更新大臂长度
const updateUpperArms = () => {
    if (roboticArm) {
        roboticArm.upperArmHeight = upperArmHeight.value;
        roboticArm.update();
    }
};

// 更新小臂长度
const updateLowerArms = () => {
    if (roboticArm) {
        roboticArm.J4AxisHeight = J4AxisHeight.value;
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

// 更新J1轴角度
const updateJ1Axis = () => {
    if (roboticArm) {
        roboticArm.rotateJ1Axis(degToRad(J1AxisAngle.value));
    }
};

// 更新J2轴角度
const updateJ2Axis = () => {
    if (roboticArm) {
        roboticArm.rotateJ2Axis(degToRad(J2AxisAngle.value));
    }
};

// 更新J3轴角度
const updateJ3Axis = () => {
    if (roboticArm) {
        roboticArm.rotateJ3Axis(degToRad(J3AxisAngle.value));
    }
};

// 更新J4轴角度
const updateJ4Axis = () => {
    if (roboticArm) {
        roboticArm.rotateJ4Axis(degToRad(J4AxisAngle.value));
    }
};

// 更新J5轴角度
const updateJ5Axis = () => {
    if (roboticArm) {
        roboticArm.rotateJ5Axis(degToRad(J5AxisAngle.value));
    }
};

// 更新J6轴角度
const updateJ6Axis = () => {
    if (roboticArm) {
        roboticArm.rotateJ6Axis(degToRad(J6AxisAngle.value));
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
    if (roboticArm && carton) {
        // 使用复杂动作序列
        const actionSequence = [
            { type: 'pose', pose: { shoulder: -90, elbow: 89, wrist: 91, smallAxis: 0 }, duration: 2, delay: 0 },
            { type: 'attach', box: carton.group, delay: 0.5 }, // 吸附箱子动作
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
            { type: 'release', box: carton.group, delay: 0.5 }, // 吸附箱子动作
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

// 视觉标记对象
let pickupMarker = null;
let dropMarker = null;

// 创建坐标标记
const createCoordinateMarker = (position, color) => {
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshBasicMaterial({ color: color });
    const marker = new THREE.Mesh(geometry, material);
    marker.position.copy(position);
    return marker;
};

// 测试码垛功能
const testPalletizing = async () => {
    console.log('开始测试码垛功能...');
    if (roboticArm && carton) {
        // 清除之前的标记
        if (pickupMarker && pickupMarker.parent) {
            scene.remove(pickupMarker);
        }
        if (dropMarker && dropMarker.parent) {
            scene.remove(dropMarker);
        }
        
        // 创建托盘
        const pallet = new Pallet(scene);
        pallet.group.position.set(8, 0, 0);
        scene.add(pallet.group);
        
        // 绑定托盘
        roboticArm.bindPallet(pallet);
        
        // 固定取料位
        const pickupPos = new THREE.Vector3(-10, 4.5, 0);
        pickupPosition.value = `(${pickupPos.x.toFixed(2)}, ${pickupPos.y.toFixed(2)}, ${pickupPos.z.toFixed(2)})`;
        
        // 创建取料位标记
        pickupMarker = createCoordinateMarker(pickupPos, 0x00ff00); // 绿色
        scene.add(pickupMarker);
        
        // 测试放料位计算
        console.log('测试放料位计算...');
        const dropPos = roboticArm.calculateDropPosition(
            pallet, 
            carton, 
            0, // 第一层
            0, // 第一个位置
            'aligned' // 对齐码垛
        );
        console.log('计算的放料位:', dropPos);
        dropPosition.value = `(${dropPos.x.toFixed(2)}, ${dropPos.y.toFixed(2)}, ${dropPos.z.toFixed(2)})`;
        
        // 创建放料位标记
        dropMarker = createCoordinateMarker(dropPos, 0xff0000); // 红色
        scene.add(dropMarker);
        
        // 测试逆运动学计算
        console.log('测试逆运动学计算...');
        const pickupPose = roboticArm.inverseKinematics(pickupPos);
        console.log('取料位姿态:', pickupPose);
        
        const dropPose = roboticArm.inverseKinematics(dropPos);
        console.log('放料位姿态:', dropPose);
        
        // 测试动作序列生成
        console.log('测试动作序列生成...');
        const actionSequence = roboticArm.generatePalletizingSequence(
            pickupPos, 
            carton, 
            0, 
            0, 
            'aligned'
        );
        console.log('生成的动作序列长度:', actionSequence ? actionSequence.length : '失败');
        
        // 执行码垛操作
        console.log('执行码垛操作...');
        const timeline = roboticArm.executePalletizing(
            pickupPos, 
            carton, 
            0, 
            0, 
            'aligned'
        );
        
        if (timeline) {
            console.log('码垛操作执行成功！');
            // 播放动画
            timeline.play();
        } else {
            console.error('码垛操作执行失败！');
        }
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
    // roboticArm.bracketHeight = 2.1;
    // roboticArm.baseHeight = 1.45;
    // roboticArm.upperArmHeight = 4;
    // roboticArm.upperArmHeight = 8.25;
    // roboticArm.endEffectorHeight = 6.25;
    // roboticArm.update();
    scene.add(roboticArm.group);

    // 创建托盘
    const pallet1 = new Pallet(scene);
    pallet1.group.position.set(8, 0, 0);
    scene.add(pallet1.group);

    // 创建输送线
    const conveyor = new Conveyor(scene);
    conveyor.group.position.set(-10, 0, 0);
    scene.add(conveyor.group);

    // 创建箱子
    carton = new Carton(scene);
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

.coordinate-display {
    background: rgba(255, 255, 255, 0.8);
    border-radius: 4px;
    padding: 10px;
    margin-bottom: 10px;
    border-left: 4px solid #2196F3;
}

.coordinate-display h4 {
    margin: 0 0 8px 0;
    color: #333;
    font-size: 14px;
}

.coordinate-display p {
    margin: 4px 0;
    color: #666;
    font-size: 13px;
    font-family: monospace;
}
</style>