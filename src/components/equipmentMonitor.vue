<template>
    <div class="splitter-container">
        <!-- 顶部状态栏 -->
        <div class="status-bar">
            <div class="status-left">
                <span class="status-indicator online"></span>
                <span>系统正常运行中</span>
            </div>
            <div class="status-center">
                <div class="system-logo">
                    <img src="/FLUX LOGO标准版.png" alt="FLUX Logo">
                </div>
                <div class="system-title">智能仓储数字孪生系统</div>
            </div>
            <div class="status-right">
                <div class="current-time">{{ currentTime }}</div>
            </div>
        </div>

        <div class="demo-panel">
            <div class="canvas-container" @drop="onDrop" @dragover.prevent>
                <canvas id="c"></canvas>
            </div>
        </div>

        <!-- 右侧悬浮按钮和弹出框 -->
        <div class="floating-panel-container"
            :class="{ 'panel-visible': isPanelVisible, 'button-hovered': isButtonHovered }">
            <div class="floating-panel">
                <div class="panel-header">
                    <h3>设备故障信息</h3>
                </div>
                <div class="panel-content">
                    <!-- 这里可以添加面板内容 -->
                    <p>设备监控数据</p>
                    <div class="control-item">
                        <label>参数1</label>
                        <span>值：100</span>
                    </div>
                    <div class="control-item">
                        <label>参数2</label>
                        <span>值：200</span>
                    </div>
                    <div class="control-item">
                        <label>参数3</label>
                        <span>值：300</span>
                    </div>
                </div>
            </div>
            <button class="toggle-button" @click="togglePanel" @mouseenter="handleButtonMouseEnter"
                @mouseleave="handleButtonMouseLeave">
                <span :class="{ 'icon-rotated': isPanelVisible }">❯</span>
            </button>
        </div>

        <!-- 左侧悬浮按钮和弹出框 -->
        <div class="left-floating-panel-container"
            :class="{ 'panel-visible': isLeftPanelVisible, 'button-hovered': isLeftButtonHovered }">
            <button class="left-toggle-button" @click="toggleLeftPanel" @mouseenter="handleLeftButtonMouseEnter"
                @mouseleave="handleLeftButtonMouseLeave">
                <span :class="{ 'icon-rotated': isLeftPanelVisible }">❮</span>
            </button>
            <div class="left-floating-panel">
                <!-- 为左侧面板使用特殊的标题容器，确保标题在右侧显示 -->
                <div class="left-panel-header">
                    <h3>系统设置</h3>
                </div>

                <div class="panel-content">
                    <!-- 配置选项卡导航 -->
                    <div class="config-tabs">
                        <div class="config-tab-wrapper">
                            <button class="config-tab" :class="{ active: systemSettingConfigTab === 'system' }"
                                @click="systemSettingConfigTab = 'system'">
                                <span class="tab-text">系统配置</span>
                            </button>
                        </div>
                        <div class="config-tab-wrapper">
                            <button class="config-tab" :class="{ active: systemSettingConfigTab === 'environment' }"
                                @click="systemSettingConfigTab = 'environment'">
                                <span class="tab-text">场景配置</span>
                            </button>
                        </div>
                        <div class="config-tab-wrapper">
                            <button class="config-tab" :class="{ active: systemSettingConfigTab === 'functionalTest' }"
                                @click="systemSettingConfigTab = 'functionalTest'">
                                <span class="tab-text">功能测试</span>
                            </button>
                        </div>
                    </div>
                    <!-- 系统配置选项内容 -->
                    <div v-if="systemSettingConfigTab === 'system'">
                        <div class="control-item">
                            <label>保存当前配置</label>
                            <div class="view-control-buttons">
                                <button class="view-button">保存</button>
                            </div>
                        </div>
                        <div class="control-item">
                            <label>视角控制</label>
                            <div class="view-control-buttons">
                                <button class="view-button">俯视</button>
                                <button class="view-button">第一人称</button>
                                <button class="view-button">物体跟随</button>
                            </div>
                        </div>
                        <div class="control-item">
                            <label>导入场景</label>
                            <div class="file-upload-container">
                                <label class="file-upload-button">
                                    <input type="file" class="file-input" accept=".json" @change="loadScene($event.target.files[0])">
                                    选择文件
                                </label>
                            </div>
                        </div>
                    </div>

                    <!-- 场景配置选项内容 -->
                    <div v-else-if="systemSettingConfigTab === 'environment'">
                        <div class="control-item">
                            <label>方向光</label>
                            <div class="light-controls">
                                <div class="light-control-row">
                                    <span>X轴</span>
                                    <input type="range" v-model.number="environment.lights.directionalLight.position.x"
                                        min="-10" max="10" step="0.1" @input="updateLightSettings">
                                    <span>{{ environment.lights.directionalLight.position.x }}</span>
                                </div>
                                <div class="light-control-row">
                                    <span>Y轴</span>
                                    <input type="range" v-model.number="environment.lights.directionalLight.position.y"
                                        min="-10" max="10" step="0.1" @input="updateLightSettings">
                                    <span>{{ environment.lights.directionalLight.position.y }}</span>
                                </div>
                                <div class="light-control-row">
                                    <span>Z轴</span>
                                    <input type="range" v-model.number="environment.lights.directionalLight.position.z"
                                        min="-10" max="10" step="0.1" @input="updateLightSettings">
                                    <span>{{ environment.lights.directionalLight.position.z }}</span>
                                </div>
                                <div class="light-control-row">
                                    <span>强度</span>
                                    <input type="range" v-model.number="environment.lights.directionalLight.intensity"
                                        min="0" max="2" step="0.1" @input="updateLightSettings">
                                    <span>{{ environment.lights.directionalLight.intensity }}</span>
                                </div>
                            </div>
                        </div>
                        <div class="control-item">
                            <label>方向光颜色</label>
                            <input type="color" v-model="environment.lights.directionalLight.color"
                                @input="updateLightSettings">
                        </div>
                        <div class="control-item">
                            <label>环境光强度</label>
                            <input type="range" v-model.number="environment.lights.ambientLight.intensity" min="0"
                                max="1" step="0.1" @input="updateLightSettings">
                            <span>{{ environment.lights.ambientLight.intensity }}</span>
                        </div>
                        <div class="control-item">
                            <label>环境光颜色</label>
                            <input type="color" v-model="environment.lights.ambientLight.color"
                                @input="updateLightSettings">
                        </div>
                        <div class="control-item">
                            <label>背景颜色</label>
                            <input type="color" v-model="environment.background.color" @input="changeBackgroundColor">
                        </div>
                        <div class="control-item">
                            <label>地面颜色</label>
                            <input type="color" v-model="environment.ground.color" @input="changeGroundColor">
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- 左侧第二个悬浮按钮和弹出框 - 长度略长 -->
        <div class="left-floating-panel-container second"
            :class="{ 'panel-visible': isLeftSecondPanelVisible, 'button-hovered': isLeftSecondButtonHovered }">
            <button class="left-toggle-button" @click="toggleLeftSecondPanel"
                @mouseenter="handleLeftSecondButtonMouseEnter" @mouseleave="handleLeftSecondButtonMouseLeave">
                <span :class="{ 'icon-rotated': isLeftSecondPanelVisible }">❮</span>
            </button>
            <div class="left-floating-panel left-floating-panel-long">
                <div class="left-panel-header">
                    <h3>数据分析面板</h3>
                </div>
                <div class="panel-content">
                    <!-- 配置选项卡导航 -->
                    <div class="config-tabs">
                        <div class="config-tab-wrapper">
                            <button class="config-tab" :class="{ active: dataAnalysisConfigTab === 'location' }"
                                @click="dataAnalysisConfigTab = 'location'">
                                <span class="tab-text">库位详情</span>
                            </button>
                        </div>
                        <div class="config-tab-wrapper">
                            <button class="config-tab" :class="{ active: dataAnalysisConfigTab === 'equipment' }"
                                @click="dataAnalysisConfigTab = 'equipment'">
                                <span class="tab-text">设备详情</span>
                            </button>
                        </div>
                    </div>
                    
                    <!-- 库位详情选项内容 -->
                    <div v-if="dataAnalysisConfigTab === 'location'">
                        <div class="search-container">
                            <h4>库位搜索</h4>
                            <div class="search-row">
                                <div class="search-item">
                                    <label>巷道号:</label>
                                    <input type="text" v-model="locationSearchData.aisleNumber" placeholder="请输入巷道号" @input="handleLocationSearch">
                                </div>
                                <div class="search-item">
                                    <label>层:</label>
                                    <input type="number" v-model="locationSearchData.level" placeholder="层" @input="handleLocationSearch" min="1">
                                </div>
                                <div class="search-item">
                                    <label>列:</label>
                                    <input type="number" v-model="locationSearchData.column" placeholder="列" @input="handleLocationSearch" min="1">
                                </div>
                                <div class="search-item">
                                    <label>排:</label>
                                    <input type="number" v-model="locationSearchData.row" placeholder="排" @input="handleLocationSearch" min="1">
                                </div>
                            </div>
                            <div class="search-row">
                                <div class="search-item">
                                    <label>库位状态:</label>
                                    <select v-model="locationSearchData.status" @change="handleLocationSearch">
                                        <option value="">全部</option>
                                        <option value="occupied">已占用</option>
                                        <option value="empty">空闲</option>
                                        <option value="fault">故障</option>
                                        <option value="reserved">预留</option>
                                    </select>
                                </div>
                                <div class="search-item">
                                    <label>容器编号:</label>
                                    <input type="text" v-model="locationSearchData.containerId" placeholder="请输入容器编号" @input="handleLocationSearch">
                                </div>
                                <div class="search-item search-actions">
                                    <button class="search-button" @click="handleLocationSearch">搜索</button>
                                    <button class="reset-button" @click="resetLocationSearch">重置</button>
                                </div>
                            </div>
                        </div>
                        <div class="search-results">
                            <h4>搜索结果 <span class="result-count">({{ filteredLocations.length }})</span></h4>
                            <div v-if="filteredLocations.length > 0" class="location-list">
                                <div class="location-item" v-for="location in filteredLocations" :key="location.id">
                                    <div class="location-info">
                                        <span class="location-id">库位: {{ location.aisleNumber }}-{{ location.level }}-{{ location.column }}-{{ location.row }}</span>
                                        <span class="location-status" :class="`status-${location.status}`">
                                            {{ getStatusText(location.status) }}
                                        </span>
                                    </div>
                                    <div class="location-details">
                                        <span>容器编号: {{ location.containerId || '无' }}</span>
                                        <span>更新时间: {{ location.updateTime }}</span>
                                    </div>
                                </div>
                            </div>
                            <div v-else class="no-results">
                                未找到匹配的库位信息
                            </div>
                        </div>
                    </div>
                    <!-- 设备详情选项内容 -->
                    <div v-if="dataAnalysisConfigTab === 'equipment'">
                        <div class="control-item">
                            <label>方向光颜色</label>
                            <input type="color" v-model="environment.lights.directionalLight.color"
                                @input="updateLightSettings">
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { onMounted, ref, reactive, shallowRef, markRaw, computed } from 'vue';
import * as THREE from "three";
import Utils from '@/three/utils';
import ContainerManager from '@/three/manger/containerManager';
import { setContainerManager } from '@/three/webSocket/handlers';
import Renderer from "@/three/renderer";


const currentTime = ref('');
const isPanelVisible = ref(false); // 控制右侧弹出框显示状态
const isButtonHovered = ref(false); // 控制右侧按钮悬浮状态
const isLeftPanelVisible = ref(false); // 控制左侧弹出框显示状态
const isLeftButtonHovered = ref(false); // 控制左侧按钮悬浮状态
const isLeftSecondPanelVisible = ref(false); // 控制左侧第二个弹出框显示状态
const isLeftSecondButtonHovered = ref(false); // 控制左侧第二个按钮悬浮状态
const systemSettingConfigTab = ref('system'); // 控制当前激活的配置选项卡，'system'或'lights'
const dataAnalysisConfigTab = ref('location'); // 控制当前激活的数据分析选项卡，'location'或'equipment'

// 库位搜索相关数据
const locationSearchData = reactive({
    aisleNumber: '',
    level: '',
    column: '',
    row: '',
    status: '',
    containerId: ''
});

// 模拟库位数据（实际项目中应从API获取）
const locations = reactive([
    { id: 1, aisleNumber: 'A1', level: 1, column: 1, row: 1, status: 'occupied', containerId: 'CON-001', updateTime: '2024-01-15 10:30:00' },
    { id: 2, aisleNumber: 'A1', level: 1, column: 2, row: 1, status: 'empty', containerId: '', updateTime: '2024-01-15 09:15:00' },
    { id: 3, aisleNumber: 'A1', level: 2, column: 1, row: 1, status: 'occupied', containerId: 'CON-002', updateTime: '2024-01-15 11:45:00' },
    { id: 4, aisleNumber: 'A2', level: 1, column: 1, row: 1, status: 'fault', containerId: '', updateTime: '2024-01-15 08:00:00' },
    { id: 5, aisleNumber: 'A2', level: 1, column: 2, row: 1, status: 'reserved', containerId: '', updateTime: '2024-01-15 12:00:00' },
    { id: 6, aisleNumber: 'A2', level: 2, column: 1, row: 1, status: 'occupied', containerId: 'CON-003', updateTime: '2024-01-15 13:20:00' }
]);

// 过滤后的库位数据
const filteredLocations = computed(() => {
    return locations.filter(location => {
        // 巷道号搜索
        if (locationSearchData.aisleNumber && !location.aisleNumber.toLowerCase().includes(locationSearchData.aisleNumber.toLowerCase())) {
            return false;
        }
        // 层搜索
        if (locationSearchData.level && location.level !== parseInt(locationSearchData.level)) {
            return false;
        }
        // 列搜索
        if (locationSearchData.column && location.column !== parseInt(locationSearchData.column)) {
            return false;
        }
        // 排搜索
        if (locationSearchData.row && location.row !== parseInt(locationSearchData.row)) {
            return false;
        }
        // 状态搜索
        if (locationSearchData.status && location.status !== locationSearchData.status) {
            return false;
        }
        // 容器编号搜索
        if (locationSearchData.containerId && !location.containerId.toLowerCase().includes(locationSearchData.containerId.toLowerCase())) {
            return false;
        }
        return true;
    });
});

// 处理库位搜索
const handleLocationSearch = () => {
    console.log('搜索条件:', locationSearchData);
    // 这里可以添加实际的搜索逻辑，如调用API等
};

// 重置搜索条件
const resetLocationSearch = () => {
    locationSearchData.aisleNumber = '';
    locationSearchData.level = '';
    locationSearchData.column = '';
    locationSearchData.row = '';
    locationSearchData.status = '';
    locationSearchData.containerId = '';
};

// 获取状态文本
const getStatusText = (status) => {
    const statusMap = {
        'occupied': '已占用',
        'empty': '空闲',
        'fault': '故障',
        'reserved': '预留'
    };
    return statusMap[status] || status;
};
const environment = reactive({
    gridDivisions: 100,
    axesHelper: true,
    gridHelper: true,
    // 灯光控制相关配置
    lights: {
        directionalLight: {
            position: { x: 10, y: 10, z: 10 },
            intensity: 1.0,
            color: '#ffffff'
        },
        ambientLight: {
            intensity: 0.5,
            color: '#ffffff'
        },
        showLights: true
    },
    background: {
        color: '#9dd7eb'
    },
    ground: {
        color: '#dddddd',
        length: 100,
        width: 100,
    }
});

// 切换面板显示/隐藏
function togglePanel() {
    isPanelVisible.value = !isPanelVisible.value;
}

// 控制右侧按钮悬浮状态的函数
function handleButtonMouseEnter() {
    isButtonHovered.value = true;
}

function handleButtonMouseLeave() {
    isButtonHovered.value = false;
}

// 控制左侧按钮悬浮状态的函数
function handleLeftButtonMouseEnter() {
    isLeftButtonHovered.value = true;
}

function handleLeftButtonMouseLeave() {
    isLeftButtonHovered.value = false;
}

// 切换左侧面板显示/隐藏
function toggleLeftPanel() {
    isLeftPanelVisible.value = !isLeftPanelVisible.value;
}

// 控制左侧第二个按钮悬浮状态的函数
function handleLeftSecondButtonMouseEnter() {
    isLeftSecondButtonHovered.value = true;
}

function handleLeftSecondButtonMouseLeave() {
    isLeftSecondButtonHovered.value = false;
}

// 切换左侧第二个面板显示/隐藏
function toggleLeftSecondPanel() {
    isLeftSecondPanelVisible.value = !isLeftSecondPanelVisible.value;
}

// 默认情况下面板应该是收起的，只显示按钮部分
// 这已经通过CSS的transform: translateX(260px)实现
let scene, camera, renderer, utils;

// 更新时间函数
function updateTime() {
    const now = new Date();
    currentTime.value = now.toLocaleString('zh-CN', {
        weekday: 'long',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });
}

// 灯光控制函数
const updateLightSettings = () => {
    if (utils && utils.updateLights) {
        utils.updateLights(environment.lights);
    }
};

// 修改背景颜色
const changeBackgroundColor = () => {
   if (utils && utils.changeBackgroundColor) {
        utils.changeBackgroundColor(environment.background.color);
    }
}

// 修改地面颜色
const changeGroundColor = () => {
    if (utils && utils.changeGroundColor) {
        utils.changeGroundColor(environment.ground.color);
    }
}

// 加载场景数据
function loadScene(file) {
    if (!file) {
        console.warn('No file selected.');
        return;
    }
    if (file.type !== 'application/json') {
        console.error('Invalid file type. Please select a JSON file.');
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        while (scene.children.length > 0) {
            scene.remove(scene.children[0]);
        }

        const sceneData = JSON.parse(event.target.result);

        // 设置场景背景颜色
        scene.background = new THREE.Color(sceneData.backgroundColor);

        // 设置相机
        camera.position.fromArray(sceneData.camera.position);
        camera.rotation.set(...sceneData.camera.rotation);
        camera.fov = sceneData.camera.fov;
        camera.near = sceneData.camera.near;
        camera.far = sceneData.camera.far;
        camera.updateProjectionMatrix();

        // 设置地面
        utils.changeGroundAndGridSize(
            sceneData.ground.size.width,
            sceneData.ground.size.height
        );
        utils.changeGroundColor(sceneData.ground.color);

        // 添加坐标轴
        if (Array.isArray(sceneData.axes) && sceneData.axes.length > 0) {
            utils.initAxesHelper(true, sceneData.axes.size);
        }
        // 设置网格
        if (Array.isArray(sceneData.grid) && sceneData.grid.length > 0) {
            utils.changeGridDivisons(sceneData.grid[0].size);
            utils.gridHelper.userData.color1 = sceneData.grid.color1;
            utils.gridHelper.userData.color2 = sceneData.grid.color2;
        }

        // 添加光源
        sceneData.lights.forEach((lightData) => {
            let light;
            if (lightData.type === 'DirectionalLight') {
                light = new THREE.DirectionalLight(lightData.color, lightData.intensity);
                // 将方向光保存到utils.lights对象中，以便使用utils中的灯光调节方法
                if (utils && utils.lights) {
                    utils.lights.directional = light;
                }
            } else if (lightData.type === 'AmbientLight') {
                light = new THREE.AmbientLight(lightData.color, lightData.intensity);
                // 将环境光保存到utils.lights对象中，以便使用utils中的灯光调节方法
                if (utils && utils.lights) {
                    utils.lights.ambient = light;
                }
            }
            if (light) {
                light.position.fromArray(lightData.position);
                scene.add(light);
            }
        });

        // 递归加载设备
        utils.loadShelfFromJSON(scene, sceneData.equipmentList);
    };
    reader.readAsText(file);
}

onMounted(() => {
    // 初始化时更新时间,每一秒钟刷新一次
    updateTime();
    setInterval(updateTime, 1000);

    // 初始化 Three.js 场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9dd7eb);// 蓝色背景

    const cm = new ContainerManager(scene);
    setContainerManager(cm);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(10, 10, 10);
    camera.lookAt(0, 0, 0);

    renderer = new Renderer(scene, camera, 10);

    utils = new Utils({
        scene,
        camera,
        renderer,
    })

    // 将utils实例引用设置到renderer中，以便动画循环中调用第一人称控制器更新
    renderer.setUtils(utils)

    // 初始化灯光，确保灯光对象存在
    utils.initLights({
        directionalPosition: environment.lights.directionalLight.position,
        directionalIntensity: environment.lights.directionalLight.intensity,
        directionalColor: environment.lights.directionalLight.color,
        ambientIntensity: environment.lights.ambientLight.intensity,
        ambientColor: environment.lights.ambientLight.color,
        castShadow: true // 启用阴影效果，使灯光变化更明显
    });

    // 初始化灯光设置，应用响应式数据中的灯光配置
    updateLightSettings();

    // 窗口大小变化处理
    window.addEventListener('resize', () => renderer.handleResize());

    // 渲染循环
    renderer.startAnimation();

    return () => {
        // ... 其他清理 ...

        // --- 确保点位拾取工具被彻底清理 ---
        if (pointPickerDebug.enabled) {
            disablePointPickerDebug();
        }
        // 再次确保引用被清除（防御性编程）
        pointPickerDebug.displayElement = null;
        pointPickerDebug.mouseMoveListener = null;
    };
});
</script>

<style scoped>
/* 重置样式，防止滚动条出现 */
:deep(html),
:deep(body) {
    margin: 0;
    padding: 0;
    overflow: hidden;
    height: 100%;
    width: 100%;
}

.splitter-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    width: 100vw;
    overflow: hidden;
    position: fixed;
    top: 0;
    left: 0;
    margin: 0;
    padding: 0;
}

.status-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 20px;
    background: transparent;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    height: 45px;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    z-index: 10;
    margin: 0;
}

.demo-panel {
    flex: 1;
    display: flex;
    width: 100%;
    height: calc(100vh - 45px);
    overflow: hidden;
    margin: 0;
    padding: 0;
}

.canvas-container {
    flex: 1;
    width: 100%;
    height: 100%;
    background: linear-gradient(to bottom, #9dd7eb, #e0f2fe);
    position: relative;
    margin: 0;
    padding: 0;
    overflow: hidden;
}

#c {
    width: 100% !important;
    height: 100% !important;
    display: block;
    margin: 0;
    padding: 0;
    position: absolute;
    top: 0;
    left: 0;
}

.status-left {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #e2e8f0;
    font-size: 12px;
    font-weight: 500;
}

.status-indicator {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
    position: relative;
}

.status-indicator.online {
    background-color: #4ade80;
    animation: pulse 2s infinite;
}

@keyframes pulse {
    0% {
        box-shadow: 0 0 0 0 rgba(74, 222, 128, 0.7);
    }

    70% {
        box-shadow: 0 0 0 6px rgba(74, 222, 128, 0);
    }

    100% {
        box-shadow: 0 0 0 0 rgba(74, 222, 128, 0);
    }
}

.status-center {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
}

.system-logo {
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.1);
    padding: 2px 8px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    transition: all 0.3s ease;
}

.system-logo img {
    height: 100%;
    width: auto;
}

.system-logo:hover {
    transform: scale(1.05);
    background: rgba(255, 255, 255, 0.15);
    border-color: rgba(255, 255, 255, 0.3);
}

/* 响应式设计 - 系统logo部分 */
@media (max-width: 768px) {
    .status-center {
        gap: 8px;
    }

    .system-logo {
        height: 24px;
        padding: 2px 6px;
    }
}

.system-title {
    font-size: 14px;
    font-weight: 600;
    color: #ffffff;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    background: linear-gradient(45deg, #38bdf8, #818cf8);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
}

.status-right {
    display: flex;
    align-items: center;
}

.current-time {
    color: #e2e8f0;
    font-size: 12px;
    font-weight: 500;
    background: rgba(255, 255, 255, 0.1);
    padding: 4px 10px;
    border-radius: 15px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    letter-spacing: 0.3px;
}

/* 响应式设计 */
@media (max-width: 768px) {
    .status-bar {
        padding: 6px 15px;
        height: 40px;
    }

    .system-title {
        font-size: 12px;
        letter-spacing: 0.3px;
    }

    .status-left,
    .current-time {
        font-size: 11px;
    }

    .current-time {
        padding: 3px 8px;
    }

    .status-indicator {
        width: 6px;
        height: 6px;
    }

    @keyframes pulse {
        0% {
            box-shadow: 0 0 0 0 rgba(74, 222, 128, 0.7);
        }

        70% {
            box-shadow: 0 0 0 4px rgba(74, 222, 128, 0);
        }

        100% {
            box-shadow: 0 0 0 0 rgba(74, 222, 128, 0);
        }
    }
}

/* 微交互效果 */
.current-time:hover {
    background: rgba(255, 255, 255, 0.15);
    transition: background 0.2s ease;
}

/* 右侧悬浮面板样式 */
.floating-panel-container {
    position: fixed;
    right: 0;
    top: 50%;
    transform: translateY(-50%);
    display: flex;
    flex-direction: row;
    align-items: center;
    z-index: 100;
    /* 确保容器不会超出屏幕范围 */
    max-height: 80vh;
}

/* 左侧悬浮面板样式 */
.left-floating-panel-container {
    position: fixed;
    left: 0;
    top: 25%;
    transform: translateY(-50%);
    display: flex;
    flex-direction: row;
    align-items: center;
    z-index: 102;
    /* 第一个面板容器z-index更高，确保不被第二个面板遮挡 */
    /* 确保容器不会超出屏幕范围 */
    max-height: 80vh;
}

/* 左侧第二个悬浮面板 - 调整位置避免重叠 */
.left-floating-panel-container.second {
    top: 75%;
    /* 位置调整为更低，增加与第一个面板之间的垂直距离 */
    z-index: 102;
    /* 第二个面板容器z-index低于第一个，确保不会遮挡第一个面板 */
}

/* 左侧长面板样式 - 长度略长 */
.left-floating-panel-long {
    height: 480px;
    /* 比普通面板长80px */
    z-index: 99;
    /* 确保面板在按钮后面 */
}

.floating-panel {
    width: 300px;
    height: 400px;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    border-radius: 8px 0 0 8px;
    box-shadow: -2px 0 15px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    transform: translateX(300px);
    /* 默认完全隐藏面板 */
    transition: transform 0.3s ease;
    border: 1px solid rgba(255, 255, 255, 0.1);
    /* 确保面板始终在视窗内 */
    position: relative;
    /* 面板在按钮后面 */
    margin-right: -40px;
}

/* 左侧悬浮面板样式 */
.left-floating-panel {
    width: 300px;
    height: 350px;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    border-radius: 0 8px 8px 0;
    box-shadow: 2px 0 15px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    /* 移除overflow:hidden，允许标题文字完整显示 */
    transform: translateX(-300px);
    /* 默认完全隐藏面板 */
    transition: transform 0.3s ease;
    border: 1px solid rgba(255, 255, 255, 0.1);
    /* 确保面板始终在视窗内 */
    position: relative;
    z-index: 99;
    /* 确保面板在按钮后面 */
    margin-left: -40px;
}

/* 鼠标悬浮在按钮上时，显示面板标题部分，但只在面板隐藏状态下生效 */
.floating-panel-container:not(.panel-visible).button-hovered .floating-panel {
    transform: translateX(180px);
    /* 显示标题部分，约120px宽度 */
    transition: transform 0.3s ease;
}

/* 左侧面板 - 鼠标悬浮在按钮上时，显示面板标题部分，但只在面板隐藏状态下生效 */
.left-floating-panel-container:not(.panel-visible).button-hovered .left-floating-panel {
    transform: translateX(-150px);
    /* 调整滑出宽度，只显示标题部分 */
    transition: transform 0.3s ease;
}

/* 左侧面板鼠标悬浮状态时，也为内容区域添加顶部内边距 */
.left-floating-panel-container:not(.panel-visible).button-hovered .panel-content {
    padding-top: 60px;
    /* 与可见状态保持一致的顶部内边距 */
}

/* 左侧第二个面板 - 鼠标悬浮在按钮上时，显示面板标题部分，但只在面板隐藏状态下生效 */
.left-floating-panel-container.second:not(.panel-visible).button-hovered .left-floating-panel-long {
    transform: translateX(-150px);
    /* 调整滑出宽度，只显示标题部分 */
    transition: transform 0.3s ease;
}

/* 左侧面板特殊的标题样式，确保标题在右侧显示 */
.left-panel-header {
    padding: 15px;
    /* 与右侧面板标题保持一致的内边距 */
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    text-align: right;
    /* 标题文本右对齐 */
    width: 150px;
    /* 固定宽度，确保完全显示在滑出区域内 */
    position: absolute;
    right: 0;
    top: 0;
    background: transparent;
    border-radius: 0 8px 0 0;
    box-sizing: border-box;
}

/* 左侧面板标题文字样式，设置为白色 */
.left-panel-header h3 {
    margin: 0;
    color: #ffffff;
    font-size: 16px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
    /* 确保标题不超出容器宽度 */
}

/* 当面板可见时，保持完整显示状态 */
.panel-visible .floating-panel {
    transform: translateX(0) !important;
    /* 确保可见状态优先 */
    margin-right: 0 !important;
    /* 显示时移除负边距 */
}

/* 左侧面板可见状态 */
.left-floating-panel-container.panel-visible .left-floating-panel {
    transform: translateX(0) !important;
    /* 确保可见状态优先 */
    margin-left: 0 !important;
    /* 显示时移除负边距 */
}

/* 左侧面板完全展开时，调整内容区域位置，避免被绝对定位的标题遮挡 */
.left-floating-panel-container.panel-visible .panel-content {
    padding-top: 60px;
    /* 为标题留出空间，确保内容不被遮挡 */
}

/* 左侧第二个面板可见状态的特殊样式 */
.left-floating-panel-container.second.panel-visible .left-floating-panel-long {
    transform: translateX(0) !important;
    /* 确保可见状态优先 */
    margin-left: 0 !important;
    /* 显示时移除负边距 */
}

/* 左侧第二个面板完全展开时，调整内容区域位置 */
.left-floating-panel-container.second.panel-visible .panel-content {
    padding-top: 60px;
    /* 为标题留出空间，确保内容不被遮挡 */
}

.panel-header {
    padding: 15px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.panel-header h3 {
    margin: 0;
    color: #ffffff;
    font-size: 16px;
    font-weight: 600;
}

.panel-content {
    padding: 10px 5px;
    /* 减少内边距 */
    flex: 1;
    color: #e2e8f0;
    font-size: 14px;
    overflow-y: auto;
    width: 100%;
    box-sizing: border-box;
}

.panel-content p {
    margin: 0 0 15px 0;
    font-weight: 500;
    color: #38bdf8;
}

.control-item {
    margin-bottom: 15px;
    padding: 10px;
    background-color: rgba(255, 255, 255, 0.1);
    border-radius: 4px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
}

.view-control-buttons {
    display: flex;
    gap: 8px;
    width: 100%;
    justify-content: space-between;
}

.view-button {
    flex: 1;
    padding: 6px 10px;
    background: linear-gradient(135deg, #2a2a4e 0%, #213057 100%);
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.3s ease;
    font-size: 12px;
}

.view-button:hover {
    background: linear-gradient(135deg, #3a3a5e 0%, #314067 100%);
    border-color: rgba(255, 255, 255, 0.4);
    transform: translateY(-1px);
}

.view-button:active {
    transform: translateY(0);
}

/* 文件上传按钮样式 */
.file-upload-container {
    width: 100%;
}

.file-upload-button {
    display: inline-block;
    padding: 6px 15px;
    background: linear-gradient(135deg, #2a2a4e 0%, #213057 100%);
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.3s ease;
    font-size: 12px;
    text-align: center;
    width: auto;
    max-width: 100%;
}

.file-upload-button:hover {
    background: linear-gradient(135deg, #3a3a5e 0%, #314067 100%);
    border-color: rgba(255, 255, 255, 0.4);
    transform: translateY(-1px);
}

.file-upload-button:active {
    transform: translateY(0);
}

/* 隐藏原始文件输入框 */
.file-input {
    position: absolute;
    width: 0;
    height: 0;
    opacity: 0;
    overflow: hidden;
    z-index: -1;
}

.control-item label {
    font-weight: 500;
    color: #e2e8f0;
}

.control-item span {
    color: #4ade80;
    font-weight: 600;
}

.toggle-button {
    width: 40px;
    height: 40px;
    background: linear-gradient(135deg, #38bdf8, #818cf8);
    border: none;
    border-radius: 4px 0 0 4px;
    color: white;
    font-size: 16px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: -2px 0 8px rgba(0, 0, 0, 0.2);
    transition: all 0.3s ease;
    margin-right: 0;
    z-index: 101;
    /* 确保按钮总是可见 */
    position: relative;
}

/* 左侧切换按钮样式 */
.left-toggle-button {
    width: 40px;
    height: 40px;
    background: linear-gradient(135deg, #38bdf8, #818cf8);
    border: none;
    border-radius: 0 4px 4px 0;
    color: white;
    font-size: 16px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.2);
    transition: all 0.3s ease;
    margin-left: 0;
    z-index: 101;
    /* 确保按钮总是可见 */
    position: relative;
}

.toggle-button:hover {
    background: linear-gradient(135deg, #2563eb, #6366f1);
    transform: scale(1.05);
}

/* 左侧按钮交互样式 */
.left-toggle-button:hover {
    background: linear-gradient(135deg, #2563eb, #6366f1);
    transform: scale(1.05);
}

.left-toggle-button:active {
    background: linear-gradient(135deg, #1d4ed8, #4f46e5);
}

/* 显示状态下按钮样式 */
.panel-visible .toggle-button {
    border-radius: 0;
    /* 显示时按钮与面板无缝连接 */
}

/* 左侧面板显示状态下的按钮样式 */
.left-floating-panel-container.panel-visible .left-toggle-button {
    border-radius: 0;
    /* 显示时按钮与面板无缝连接 */
}

/* 左侧第二个面板显示状态下的按钮样式 */
.left-floating-panel-container.second.panel-visible .left-toggle-button {
    border-radius: 0;
    /* 显示时按钮与面板无缝连接 */
}

/* 图标旋转动画 */
.icon-rotated {
    transform: rotate(180deg);
    transition: transform 0.3s ease;
}

/* 配置选项卡样式 */
.config-tabs {
    display: flex;
    flex-wrap: nowrap;
    margin: 0;
    padding: 0;
    width: 100%;
    box-sizing: border-box;
    overflow: hidden;
    border-bottom: 2px solid #3498db;
}

.config-tab-wrapper {
    flex: 1;
    min-width: 0;
}

.config-tab {
    width: 100%;
    padding: 8px 2px;
    background: #2c3e50;
    color: #ecf0f1;
    border: none;
    cursor: pointer;
    font-size: 12px;
    font-weight: 400;
    transition: all 0.3s ease;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: center;
    box-sizing: border-box;
    height: 36px;
    line-height: 20px;
    min-width: 0;
}

.config-tab:hover {
    background: #34495e;
}

.config-tab.active {
    background: #007bff;
    color: white;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* 搜索容器样式 */
.search-container {
    margin-bottom: 20px;
    padding: 15px;
    background-color: rgba(255, 255, 255, 0.05);
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.1);
}

.search-container h4 {
    margin: 0 0 15px 0;
    color: #ffffff;
    font-size: 14px;
    font-weight: 600;
}

/* 搜索行样式 */
.search-row {
    display: flex;
    flex-wrap: nowrap;
    gap: 10px;
    margin-bottom: 10px;
    width: 100%;
}

.search-row:last-child {
    margin-bottom: 0;
}

/* 搜索项样式 */
.search-item {
    display: flex;
    flex-direction: column;
    gap: 5px;
    flex: 1;
    min-width: 0;
}

.search-item label {
    font-size: 12px;
    color: #e2e8f0;
    font-weight: 500;
}

.search-item input,
.search-item select {
    padding: 6px 6px;
    background-color: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 4px;
    color: #ffffff;
    font-size: 11px;
    outline: none;
    transition: all 0.3s ease;
    width: 100%;
    box-sizing: border-box;
}

/* 下拉框选项样式 */
.search-item select option {
    background-color: #2c3e50;
    color: #ffffff;
}

.search-item input:focus,
.search-item select:focus {
    border-color: #007bff;
    background-color: rgba(255, 255, 255, 0.15);
}

/* 搜索按钮容器 */
.search-actions {
    flex-direction: row;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 8px;
    flex: 1;
    min-width: 0;
}

/* 搜索和重置按钮样式 */
.search-button,
.reset-button {
    padding: 6px 12px;
    border: none;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.3s ease;
}

.search-button {
    background: linear-gradient(135deg, #007bff, #0056b3);
    color: white;
}

.search-button:hover {
    background: linear-gradient(135deg, #0056b3, #004085);
    transform: translateY(-1px);
}

.reset-button {
    background: linear-gradient(135deg, #6c757d, #5a6268);
    color: white;
}

.reset-button:hover {
    background: linear-gradient(135deg, #5a6268, #495057);
    transform: translateY(-1px);
}

/* 搜索结果容器样式 */
.search-results {
    margin-bottom: 15px;
}

.search-results h4 {
    margin: 0 0 10px 0;
    color: #ffffff;
    font-size: 14px;
    font-weight: 600;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.result-count {
    font-size: 12px;
    color: #64b5f6;
    font-weight: 400;
}

/* 库位列表样式 */
.location-list {
    max-height: 250px;
    overflow-y: auto;
}

.location-item {
    padding: 12px;
    margin-bottom: 8px;
    background-color: rgba(255, 255, 255, 0.05);
    border-radius: 4px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    transition: all 0.3s ease;
}

.location-item:hover {
    background-color: rgba(255, 255, 255, 0.08);
    border-color: rgba(255, 255, 255, 0.2);
}

/* 库位信息样式 */
.location-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}

.location-id {
    font-weight: 600;
    color: #ffffff;
    font-size: 13px;
}

/* 状态标签样式 */
.location-status {
    padding: 2px 8px;
    border-radius: 12px;
    font-size: 11px;
    font-weight: 500;
}

.status-occupied {
    background-color: rgba(46, 204, 113, 0.2);
    color: #2ecc71;
    border: 1px solid rgba(46, 204, 113, 0.3);
}

.status-empty {
    background-color: rgba(52, 152, 219, 0.2);
    color: #3498db;
    border: 1px solid rgba(52, 152, 219, 0.3);
}

.status-fault {
    background-color: rgba(231, 76, 60, 0.2);
    color: #e74c3c;
    border: 1px solid rgba(231, 76, 60, 0.3);
}

.status-reserved {
    background-color: rgba(243, 156, 18, 0.2);
    color: #f39c12;
    border: 1px solid rgba(243, 156, 18, 0.3);
}

/* 库位详情样式 */
.location-details {
    display: flex;
    gap: 20px;
    font-size: 12px;
    color: #b0bec5;
}

/* 无结果提示样式 */
.no-results {
    padding: 20px;
    text-align: center;
    color: #78909c;
    font-size: 13px;
    background-color: rgba(255, 255, 255, 0.03);
    border-radius: 4px;
    border: 1px dashed rgba(255, 255, 255, 0.1);
}

/* 滚动条样式 */
.location-list::-webkit-scrollbar {
    width: 6px;
}

.location-list::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.05);
    border-radius: 3px;
}

.location-list::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.2);
    border-radius: 3px;
}

.location-list::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.3);
}

.tab-text {
    display: inline-block;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
}

.light-controls {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 8px;
}

.light-control-row {
    display: flex;
    align-items: center;
    gap: 8px;
}

.light-control-row span:first-child {
    width: 30px;
    font-size: 14px;
}

.light-control-row input[type="range"] {
    flex: 1;
    margin: 0 4px;
}

.light-control-row span:last-child {
    width: 40px;
    text-align: right;
    font-size: 12px;
    color: #999;
}

/* 滚动条样式 */
.panel-content::-webkit-scrollbar {
    width: 6px;
}

.panel-content::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.05);
}

.panel-content::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.2);
    border-radius: 3px;
}

.panel-content::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.3);
}
</style>