// 机械臂码垛功能测试
import * as THREE from 'three';
import RoboticArm from '../three/equipment/roboticArm';
import Carton from '../three/equipment/carton';
import Pallet from '../three/equipment/pallet';

// 创建测试场景
function createTestScene() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9dd7eb);
    
    // 创建相机
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(50, 50, 50);
    camera.lookAt(0, 0, 0);
    
    // 创建渲染器
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);
    
    // 添加灯光
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    scene.add(directionalLight);
    
    return { scene, camera, renderer };
}

// 运行测试
async function runTest() {
    console.log('开始测试机械臂码垛功能...');
    
    // 创建测试场景
    const { scene, camera, renderer } = createTestScene();
    
    // 创建机械臂
    console.log('创建机械臂...');
    const roboticArm = new RoboticArm(scene, {
        position: { x: 0, y: 0, z: 0 }
    });
    
    // 创建托盘
    console.log('创建托盘...');
    const pallet = new Pallet(scene, {
        position: { x: 20, y: 0, z: 0 }
    });
    
    // 创建纸箱
    console.log('创建纸箱...');
    const carton = new Carton(scene, {
        position: { x: 10, y: 5, z: 0 }
    });
    
    // 绑定托盘
    console.log('绑定托盘...');
    roboticArm.bindPallet(pallet);
    
    // 测试放料位计算
    console.log('测试放料位计算...');
    const dropPosition = roboticArm.calculateDropPosition(
        pallet, 
        carton, 
        0, // 第一层
        0, // 第一个位置
        'aligned' // 对齐码垛
    );
    console.log('计算的放料位:', dropPosition);
    
    // 测试逆运动学计算
    console.log('测试逆运动学计算...');
    const pickupPosition = new THREE.Vector3(10, 5, 0); // 固定取料位
    const pickupPose = roboticArm.inverseKinematics(pickupPosition);
    console.log('取料位姿态:', pickupPose);
    
    const dropPose = roboticArm.inverseKinematics(dropPosition);
    console.log('放料位姿态:', dropPose);
    
    // 测试动作序列生成
    console.log('测试动作序列生成...');
    const actionSequence = roboticArm.generatePalletizingSequence(
        pickupPosition, 
        carton, 
        0, 
        0, 
        'aligned'
    );
    console.log('生成的动作序列长度:', actionSequence ? actionSequence.length : '失败');
    
    // 执行码垛操作
    console.log('执行码垛操作...');
    const timeline = roboticArm.executePalletizing(
        pickupPosition, 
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
    
    // 动画循环
    function animate() {
        requestAnimationFrame(animate);
        renderer.render(scene, camera);
    }
    
    animate();
    
    console.log('测试完成！');
}

// 运行测试
runTest().catch(error => {
    console.error('测试过程中出错:', error);
});
