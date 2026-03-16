<template>
  <div class="demo-canvas">
    <!-- 加载进度条 -->
    <div v-if="loading.show" class="loading-container">
      <el-progress 
        :percentage="loading.progress" 
        :format="percentageFormat"
        :color="['#108ee9', '#87d068']"
        stripe
        :show-text="true"
      >
      </el-progress>
      <div class="loading-text">{{ loading.text }}</div>
    </div>
    <div class="canvas-container" @drop="onDrop" @dragover.prevent>
      <!-- 场景切换下拉框 -->
      <div v-if="!isEditMode || selectedScene" class="scene-selector">
        <select v-model="selectedScene" @change="handleSceneChange">
          <option value="">选择场景</option>
          <option v-for="scene in sceneFiles" :key="scene.name" :value="scene.path">
            {{ scene.name }}
          </option>
        </select>
      </div>
      <canvas id="c" @mousemove="handleMouseMove"></canvas>
      
      <!-- 右键菜单 -->
      <div 
        v-if="popOver.contextMenuVisible" 
        class="custom-context-menu"
        :style="{
          top: popOver.contextMenuPosition?.top + 'px',
          left: popOver.contextMenuPosition?.left + 'px'
        }"
      >
        <button v-if="selectedMeshes.length > 1 && isEditMode" class="context-menu-btn" @click="handleDeleteSelected">
          删除选中设备 ({{ selectedMeshes.length }})
        </button>
        <button v-if="!isEditMode" class="context-menu-btn" @click="handleViewAlone">
          单独查看
        </button>
        <button v-if="!isEditMode" class="context-menu-btn" @click="handleViewDetail">
          详情
        </button>
        <button v-if="isEditMode" class="context-menu-btn" @click="removeEquipment">
          移除
        </button>
        <button v-if="isEditMode" class="context-menu-btn" @click="handleCopy">
          复制
        </button>
        <button v-if="isEditMode" class="context-menu-btn" @click="handleAdjustParams">
          调整参数
        </button>
        <button v-if="isEditMode && currentEquipment && currentEquipment.constructor.name === 'RoboticArm'" class="context-menu-btn" @click="handleTestPalletizing">
          测试码垛功能
        </button>
        <button v-if="isEditMode && currentEquipment && currentEquipment.constructor.name === 'RoboticArm'" class="context-menu-btn" @click="handleBindPallet">
          绑定托盘
        </button>
      </div>
      
    </div>
    <!-- 消息提示组件 -->
    <MessageToast 
        :show="message.show"
        :text="message.text"
        :type="message.type"
        @close="message.show = false"
    />
    <!-- 确认对话框组件 -->
    <ConfirmDialog 
        :visible="confirmDialog.visible"
        :title="confirmDialog.title"
        :message="confirmDialog.message"
        :show-input="confirmDialog.showInput"
        :input-value="confirmDialog.inputValue"
        :input-placeholder="confirmDialog.inputPlaceholder"
        :input-type="confirmDialog.inputType"
        :input-options="confirmDialog.inputOptions"
        @confirm="handleConfirmDialogConfirm"
        @cancel="handleConfirmDialogCancel"
    />
    <!-- 保存场景对话框 -->
    <ConfirmDialog 
        :visible="saveSceneDialog.visible"
        :title="saveSceneDialog.title"
        :message="saveSceneDialog.message"
        :show-input="saveSceneDialog.showInput"
        :input-value="saveSceneDialog.inputValue"
        :input-placeholder="saveSceneDialog.inputPlaceholder"
        :input-pattern="saveSceneDialog.inputPattern"
        :input-error-message="saveSceneDialog.inputErrorMessage"
        @confirm="handleSaveSceneConfirm"
        @cancel="handleSaveSceneCancel"
    />
    <!-- 文本提示对话框 -->
    <ConfirmDialog 
        :visible="textPromptDialog.visible"
        :title="textPromptDialog.title"
        :message="textPromptDialog.message"
        :show-input="textPromptDialog.showInput"
        :input-value="textPromptDialog.inputValue"
        :input-placeholder="textPromptDialog.inputPlaceholder"
        @confirm="handleTextPromptConfirm"
        @cancel="handleTextPromptCancel"
    />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, markRaw, computed  } from 'vue';
import { ElMessage, ElNotification } from 'element-plus';
import * as THREE from 'three';
import { DragControls } from 'three/examples/jsm/controls/DragControls';
import Physics from '@/three/physics';
import Renderer from "@/three/renderer";
import ConfirmDialog from '../systemComponent/ConfirmDialog.vue';
import MessageToast from '../systemComponent/MessageToast.vue';
import Utils from "@/three/utils";
import { PerformanceMonitor } from '@/three/performanceMonitor';
import ContainerManager from '@/three/manger/containerManager';
import { getAllContainers, clearAllContainers, getContainerInfoByInstance } from '@/three/manger/containerManager';
import { setContainerManager, setScene, setAllRoute, commandHandlers } from '@/three/webSocket/handlers';
import { getShelfById, registerShelf, unregisterShelf, getAllShelfKeys, unregisterAllShelves } from '@/three/manger/shelfManager';
import { getDeviceById, unregisterDevice } from '@/three/manger/equipmentManager';
import ASRSShelf from '@/three/equipment/ASRSShelf';
import PartitionShelf from '@/three/equipment/partitionShelf';
import PalletShelf from '@/three/equipment/palletShelf';
import Pallet from '@/three/equipment/pallet';
import TextPrompt from '@/three/equipment/textPrompt.js';
import RollerConveyor from '@/three/equipment/rollerConveyor';
import CurvedRollerConveyor from '@/three/equipment/curvedRollerConveyor';
import { ConveyorLinker } from '@/three/equipment/conveyorLinker';
import TurnoverBox from '@/three/equipment/turnoverBox';
import Carton from '@/three/equipment/carton';
import RoboticArm from '@/three/equipment/roboticArm';
import Guardrail from '@/three/equipment/guardrail';
import LiftingStacker from '@/three/equipment/liftingStacker';

let scene, camera, physics, renderer, utils, dragControls, resizeObserver, performanceUpdateInterval, globalClickListener, selectedMesh, handleResize;
let conveyorLinker = null;
let selectedMeshes = []; // 多选设备列表
let pointPickerDebug = { enabled: false };
const popOver = reactive({
    contextMenuVisible: false,
    contextMenuPosition: {
        top: 0,
        left: 0
    }
});
let currentEquipment = null;
const allRoute = ref([]);
const performanceMonitor = ref(null);
const draggableObjects = [];
// 编辑模式状态
const isEditMode = ref(false);
// 绑定托盘模式
const isBindPalletMode = ref(false);
// 连接线对象
let connectionLines = [];

// 监听全局编辑模式变化
const updateEditMode = () => {
    if (typeof window !== 'undefined' && window.globalEditMode !== undefined) {
        isEditMode.value = window.globalEditMode;
    }
};

// 定期检查编辑模式状态
setInterval(updateEditMode, 100);
// 单独查看模式状态
const isViewAloneMode = ref(false);
// 坐标系箭头引用
let coordinateAxes = null;
// 屏幕空间坐标系UI
let coordinateUI = null;

// 消息提示
const message = reactive({
    show: false,
    text: '',
    type: 'success'
});

// 加载状态管理
const loading = ref({
    show: false,
    progress: 0,
    text: '正在加载场景...'
});

// 进度条格式化函数
const percentageFormat = (percentage) => {
    return `${percentage.toFixed(0)}%`;
};

const confirmDialog = reactive({
    visible: false,
    title: '',
    message: '',
    showInput: false,
    inputValue: '',
    inputPlaceholder: '',
    callback: null
});

// 显示消息
const showMessage = (text, type = 'info') => {
    message.text = text;
    message.type = type;
    message.show = true;
    setTimeout(() => {
        message.show = false;
    }, 3000);
};

// 处理确认对话框确认
const handleConfirmDialogConfirm = (value) => {
    confirmDialog.visible = false;
    if (typeof confirmDialog.callback === 'function') {
        confirmDialog.callback(true, value);
        confirmDialog.callback = null;
    }
};

// 处理确认对话框取消
const handleConfirmDialogCancel = () => {
    confirmDialog.visible = false;
    if (typeof confirmDialog.callback === 'function') {
        confirmDialog.callback(false);
        confirmDialog.callback = null;
    }
};

const environment = reactive({
    backgroundColor: '#e8eef5',
    groundColor: '#8a9299',
    groundLength: 100,
    groundWidth: 100,
    gridSize: 100,
    gridDivisions: 100,
    axesHelper: true,
    gridHelper: true,
    groundHelper: true,
    // 灯光控制相关配置
    lights: {
        directionalLight: {
            position: { x: 50, y: 80, z: 30 },
            intensity: 1.2,
            color: '#fff5e6'
        },
        ambientLight: {
            intensity: 0.6,
            color: '#e6f0ff'
        },
        showLights: true
    }
})

const view = reactive({
    lock: true,
    enableDamping: false,
    viewModel: null,
    step: 0.5,
    rotateSpeed : 0.5,
});

// 设备序列化配置表
const EQUIPMENT_SERIALIZERS = {
    textPrompt: {
        paramKeys: [
            'text', 'fontSize', 'fontColor', 'xAngle', 'yAngle', 'zAngle', 'useSprite', 'fontFamily', 'planeWidth', 'planeHeight'
        ]
    },
    guardrail: {
        paramKeys: [
            'lowerColumnHeight', 'upperColumnHeight', 'guardrailWidth', 'guardrailAngle', 'guardrailColor',
        ]
    },
    pallet: {
        paramKeys: [
            'storageWidth', 'storageLength', 'storageHeight', 'rotationAngle', 'materialType',
            'stackingMethod', 'stackColumns', 'stackRows', 'storageLevel'
        ],
        extraData: (child) => {
            const locationIdMap = {};
            const storagePositions = child.__equipmentInstance?.storagePositions;
            if (storagePositions && Array.isArray(storagePositions)) {
                storagePositions.forEach(pos => {
                    if (pos.locationId) {
                        const key = `${pos.level}-${pos.row}-${pos.column}`;
                        locationIdMap[key] = pos.locationId;
                    }
                });
            }
            return { locationIdMap: Object.keys(locationIdMap).length > 0 ? locationIdMap : null };
        }
    },
    ASRSShelf: {
        paramKeys: [
            'storageLength', 'storageWidth', 'storageHeight', 'rotationAngle',
            'storageLevel', 'rowNum', 'shelvesColumn', 'shelvesDepth','aisleInterval',
        ],
        extraData: (child) => {
            const locationIdMap = {};
            const storagePositions = child.__equipmentInstance?.storagePositions;
            if (storagePositions && Array.isArray(storagePositions)) {
                storagePositions.forEach(pos => {
                    if (pos.locationId) {
                        const key = `${pos.level}-${pos.column}-${pos.depth}-${pos.row}`;
                        locationIdMap[key] = pos.locationId;
                    }
                });
            }
            return { locationIdMap: Object.keys(locationIdMap).length > 0 ? locationIdMap : null };
        }
    },
    palletShelf: {
        paramKeys: [
            'storageLength', 'storageWidth', 'storageHeight', 'rotationAngle',
            'storageLevel', 'rowNum', 'shelvesColumn', 'shelvesDepth','aisleInterval',
            'rowType', 'containerCountPerColumn'
        ],
        extraData: (child) => {
            const locationIdMap = {};
            const storagePositions = child.__equipmentInstance?.storagePositions;
            if (storagePositions && Array.isArray(storagePositions)) {
                storagePositions.forEach(pos => {
                    if (pos.locationId) {
                        const key = `${pos.level}-${pos.column}-${pos.depth}-${pos.row}`;
                        locationIdMap[key] = pos.locationId;
                    }
                });
            }
            return { locationIdMap: Object.keys(locationIdMap).length > 0 ? locationIdMap : null };
        }
    },
    partitionShelf: {
        paramKeys: [
            'storageLength', 'storageWidth', 'storageHeight', 'rotationAngle',
            'storageLevel', 'rowNum', 'shelvesColumn', 'shelvesDepth','aisleInterval',
            'rowType', 'containerCountPerColumn'
        ],
        extraData: (child) => {
            const locationIdMap = {};
            const storagePositions = child.__equipmentInstance?.storagePositions;
            if (storagePositions && Array.isArray(storagePositions)) {
                storagePositions.forEach(pos => {
                    if (pos.locationId) {
                        const key = `${pos.level}-${pos.column}-${pos.depth}-${pos.row}`;
                        locationIdMap[key] = pos.locationId;
                    }
                });
            }
            return { locationIdMap: Object.keys(locationIdMap).length > 0 ? locationIdMap : null };
        }
    },
    rollerConveyor: {
        paramKeys: [
            'conveyorLength', 'conveyorWidth', 'conveyorHeight',
            'drumRadius', 'drumSpeed', 'conveyorAngle', 'isShowBrackets',
            'liftTransferFlag', 'liftTransferFlagUUid', 'liftTransferNum', 'liftTransferSequence',
            'guardrailColor'
        ],
        // 特殊处理：附加隐藏护栏范围
        extraData: (child) => ({
            hiddenGuardrailRanges: child.__equipmentInstance?.getHiddenGuardrailRanges()
        })
    },
    curvedRollerConveyor: {
        paramKeys: [
            'conveyorLength', 'conveyorWidth', 'conveyorHeight',
            'drumRadius', 'drumSpeed', 'curveRadius', 'angle', 'conveyorAngle',
            'guardrailColor'
        ]
    },
    liftingStacker: {
        paramKeys: [
            'stackerHeight', 'railLength', 'railRadium',
            'forkExtensionLength', 'platformLength', 'platformWidth', 'stackerAngle'
        ]
    },
    roboticArm: {
        paramKeys: [
            'bracketHeight', 'upperArmHeight', 'J4AxisHeight', 'endEffectorHeight', 'roboticArmColor',
            'initialJ1AxisAngle', 'initialJ2AxisAngle', 'initialJ3AxisAngle', 'initialJ4AxisAngle', 'initialJ5AxisAngle', 'initialJ6AxisAngle',
            'actionGroup'
        ]
    },
};

// 保存场景对话框
const saveSceneDialog = reactive({
    visible: false,
    title: '保存场景',
    message: '请输入保存的文件名：',
    showInput: true,
    inputValue: 'scene',
    inputPlaceholder: '请输入文件名',
    inputPattern: '^[^\\/:*?"<>|]+$',
    inputErrorMessage: '文件名不能包含特殊字符'
});

// 文本提示对话框
const textPromptDialog = reactive({
    visible: false,
    title: '添加文本提示',
    message: '请输入文本提示内容：',
    showInput: true,
    inputValue: '',
    inputPlaceholder: '请输入文本内容'
});

let pendingTextPromptPosition = null;

// 场景切换相关
const sceneFiles = ref([]);
const selectedScene = ref('');

// 多选设备数量
const selectedMeshesCount = computed(() => selectedMeshes.length);

// 加载场景文件列表
function loadSceneFiles() {
    try {
        // 使用Vite的import.meta.glob动态导入src目录下的所有JSON文件
        const jsonModules = import.meta.glob('../../*.json', { eager: true });
        
        // 清空场景文件列表
        sceneFiles.value = [];
        
        // 遍历所有导入的JSON文件
        for (const [path, module] of Object.entries(jsonModules)) {
            // console.log(`Found JSON file: ${path}`);
            
            // 获取文件名
            const fileName = path.split('/').pop();
            // 提取场景名称（去掉.json后缀）
            const sceneName = fileName.replace('.json', '');
            
            // 添加到场景文件列表
            sceneFiles.value.push({
                name: sceneName,
                path: fileName
            });
        }
    } catch (error) {
        console.log('No JSON files found in src directory or error loading files:', error);
        // 出错时使用模拟数据
        sceneFiles.value = [
            { name: '场景1', path: 'scene1.json' },
            { name: '场景2', path: 'scene2.json' },
            { name: '场景3', path: 'scene3.json' }
        ];
    }
}

// 处理场景切换
function handleSceneChange() {
    if (selectedScene.value) {
        try {
            // 使用Vite的import.meta.glob动态导入src目录下的所有JSON文件
            const jsonModules = import.meta.glob('../../*.json', { eager: true });
            
            // 遍历所有导入的JSON文件，找到选中的文件
            for (const [path, module] of Object.entries(jsonModules)) {
                const fileName = path.split('/').pop();
                if (fileName === selectedScene.value) {
                    // 将JSON内容转换为File对象
                    const jsonContent = JSON.stringify(module.default);
                    const blob = new Blob([jsonContent], { type: 'application/json' });
                    const file = new File([blob], fileName, { type: 'application/json' });
                    
                    // 加载场景
                    loadScene(file);
                    break;
                }
            }
        } catch (error) {
            console.error('Error loading selected scene:', error);
            showMessage('加载场景失败', 'error');
        }
    }
}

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
        case 's': // 向前移动
            if (!isEditMode.value) {
                return;
            }
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.z -= view.step;
            break;
        case 'w': // 向后移动
            if (!isEditMode.value) {
                return;
            }
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.z += view.step;
            break;
        case 'd': // 向左移动
            if (!isEditMode.value) {
                return;
            }
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.x -= view.step;
            break;
        case 'a': // 向右移动
            if (!isEditMode.value) {
                return;
            }
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.x += view.step;
            break;
        case 'q': // 向上移动
            if (!isEditMode.value) {
                return;
            }
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.y += view.step;
            break;
        case 'e': // 向下移动
            if (!isEditMode.value) {
                return;
            }
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.y -= view.step;
            break;
        case 'r': // 恢复正常视图
            restoreNormalView();
            break;
        case 'f': // 解锁视角
            if (!view.lock) {
                view.lock = true;
            } else {
                view.lock = false;
            }
            lockView();
            break;
        case 'p':
            pointPickerDebug.enabled = !pointPickerDebug.enabled;
            if (pointPickerDebug.enabled) {
                ElMessage({ message: '点位拾取调试工具已开启', type: 'success' });
                enablePointPickerDebug();
            } else {
                ElMessage({ message: '点位拾取调试工具已关闭', type: 'warning' });
                disablePointPickerDebug();
            }
            break;
        case 'z': // 恢复视角位置
            camera.position.set(0, 150, -150);
            camera.lookAt(0, 0, 0);
            // 更新 OrbitControls
            if (renderer.controls) {
                renderer.controls.target.set(0, 0, 0);
                renderer.controls.update();
            }
            break;
        case 'Delete':
            if (isEditMode.value) {
                confirmDialog.title = '确认删除';
                confirmDialog.message = '确定要删除场景中所有添加的设备吗？此操作不可撤销。';
                confirmDialog.showInput = false;
                confirmDialog.callback = (confirmed) => {
                    if (confirmed) {
                        clearAllEquipment();
                    }
                };
                confirmDialog.visible = true;
            }
            break;
        default:
            break;
    }
};

// 鼠标悬停事件处理
let hoveredContainer = null;
let originalMaterial = null;

// 当前悬停的容器信息
let currentHoveredContainerInfo = null;
// 保存当前悬停的实例化容器信息
let currentHoveredInstancedContainer = null;

function handleMouseMove(event) {
    // 计算鼠标在标准化设备坐标中的位置 (-1 到 +1)
    const { raycaster } = calculateMouseRay(event, camera, renderer);

    // 从容器管理器获取所有容器
    const allContainers = getAllContainers();
    
    // 收集所有需要检测的对象
    const allObjects = [];
    
    // 添加所有可拖动对象
    draggableObjects.forEach(obj => {
        if (obj && obj.visible !== false) {
            allObjects.push(obj);
        }
    });
    
    // 添加所有容器组
    allContainers.forEach(container => {
        if (container && container.group && container.group.visible !== false) {
            allObjects.push(container.group);
        }
    });

    // 执行射线检测，获取相交的对象
    const intersects = raycaster.intersectObjects(allObjects, true);
    
    // 重置之前的悬停状态
    if (hoveredContainer) {
        if (originalMaterial) {
            // 如果originalMaterial是数组，遍历恢复所有网格的材质
            if (Array.isArray(originalMaterial)) {
                originalMaterial.forEach(item => {
                    item.mesh.material = item.material;
                });
            } else {
                // 否则，恢复单个网格的材质
                hoveredContainer.material = originalMaterial;
            }
            originalMaterial = null;
        }
        hoveredContainer = null;
    }

    // 重置之前的实例化容器悬停状态
    if (currentHoveredInstancedContainer) {
        const { instancedMesh, instanceId, originalColor } = currentHoveredInstancedContainer;
        if (instancedMesh && instancedMesh.geometry.attributes.color) {
            const colors = instancedMesh.geometry.attributes.color.array;
            // 优先从containerInfo中获取最新颜色，如果不存在则使用保存的originalColor
            let restoreColor = originalColor;
            const containerInfo = getContainerInfoByInstance(instancedMesh, instanceId);
            if (containerInfo && containerInfo.info && containerInfo.info.color) {
                restoreColor = new THREE.Color(containerInfo.info.color);
            }
            const colorObj = new THREE.Color(restoreColor);
            colorObj.toArray(colors, instanceId * 3);
            instancedMesh.geometry.attributes.color.needsUpdate = true;
        }
        currentHoveredInstancedContainer = null;
    }

    // 重置当前悬停的容器信息
    currentHoveredContainerInfo = null;

    if (intersects.length > 0) {
        // 只处理第一个相交对象，因为它是距离相机最近的
        const intersect = intersects[0];
        let hoveredObject = intersect.object;
        let temp = hoveredObject;
        let foundContainer = false;
        let targetContainer = null;
        let targetInstanceId = undefined;
        let closestDistance = Infinity;
        
        // 方法1：检查对象层次结构中是否有容器ID或标记
        while (temp) {
            // 检查是否有容器ID
            if (temp.containerId) {
                targetContainer = allContainers.find(container => container.containerId === temp.containerId);
                if (targetContainer) {
                    hoveredContainer = targetContainer.group || temp;
                    currentHoveredContainerInfo = {
                        containerId: targetContainer.containerId,
                        type: targetContainer.isInstanced ? '实例化容器' : '普通容器'
                    };
                    foundContainer = true;
                    break;
                }
            }
            
            // 检查是否是容器标记
            if (temp.userData && temp.userData.isContainer) {
                const containerId = temp.containerId || temp.userData.containerId;
                targetContainer = allContainers.find(container => container.containerId === containerId);
                if (targetContainer) {
                    hoveredContainer = targetContainer.group || temp;
                    currentHoveredContainerInfo = {
                        containerId: containerId,
                        type: targetContainer.isInstanced ? '实例化容器' : '普通容器'
                    };
                    foundContainer = true;
                    break;
                }
            }
            
            // 检查是否是实例化网格
            if (temp.isInstancedMesh) {
                targetInstanceId = intersect.instanceId;
                if (targetInstanceId !== undefined) {
                    // 查找与当前InstancedMesh关联的容器
                    targetContainer = allContainers.find(container => {
                        return container.isInstanced && container.group === temp && container.instanceIndex === targetInstanceId;
                    });
                    
                    // 如果没找到，尝试根据索引查找
                    if (!targetContainer) {
                        const relatedContainers = allContainers.filter(container => {
                            return container.isInstanced && container.group === temp;
                        });
                        
                        if (relatedContainers.length > 0) {
                            const validIndex = Math.min(targetInstanceId, relatedContainers.length - 1);
                            targetContainer = relatedContainers[validIndex];
                            if (targetContainer) {
                                targetContainer.instanceIndex = targetInstanceId;
                            }
                        }
                    }
                    
                    if (targetContainer) {
                        hoveredContainer = temp;
                        currentHoveredContainerInfo = {
                            containerId: targetContainer.containerId,
                            type: '实例化容器',
                            instanceId: targetInstanceId
                        };
                        foundContainer = true;
                        break;
                    }
                }
            }
            
            temp = temp.parent;
        }
        
        // 方法2：直接检查所有容器是否与射线相交
        if (!foundContainer) {
            // 只检查与射线相交的容器，并选择距离相机最近的
            for (const container of allContainers) {
                if (container && container.group) {
                    const containerIntersects = raycaster.intersectObject(container.group, true);
                    if (containerIntersects.length > 0) {
                        // 计算相交点到相机的距离
                        const intersectPoint = containerIntersects[0].point;
                        const distanceToCamera = intersectPoint.distanceTo(camera.position);
                        
                        // 只选择距离相机最近的容器
                        if (distanceToCamera < closestDistance) {
                            hoveredContainer = container.group;
                            currentHoveredContainerInfo = {
                                containerId: container.containerId,
                                type: container.isInstanced ? '实例化容器' : '普通容器'
                            };
                            foundContainer = true;
                            targetContainer = container;
                            closestDistance = distanceToCamera;
                        }
                    }
                }
            }
        }
        
        // 如果找到容器，处理高亮
        if (foundContainer && hoveredContainer) {
            // 处理实例化容器高亮
            if (hoveredContainer.isInstancedMesh && targetInstanceId !== undefined) {
                if (hoveredContainer.geometry.attributes.color) {
                    const colors = hoveredContainer.geometry.attributes.color.array;
                    // 保存原始颜色
                    const originalColor = new THREE.Color();
                    originalColor.fromArray(colors, targetInstanceId * 3);
                    // 基于原始颜色创建高亮颜色（稍微白一些）
                    const highlightColor = originalColor.clone();
                    // 增加亮度，使其稍微白一些
                    highlightColor.offsetHSL(0, 0, 0.3); // 增加亮度
                    // 更新颜色数组
                    highlightColor.toArray(colors, targetInstanceId * 3);
                    // 标记颜色属性需要更新
                    hoveredContainer.geometry.attributes.color.needsUpdate = true;
                    // 保存当前悬停的实例化容器信息
                    currentHoveredInstancedContainer = {
                        instancedMesh: hoveredContainer,
                        instanceId: targetInstanceId,
                        originalColor: originalColor
                    };
                }
            } 
            // 处理普通容器高亮
            else if (!hoveredContainer.isInstancedMesh) {
                // 保存所有需要高亮的网格
                let meshesToHighlight = [];
                
                // 遍历所有子网格，找到所有有材质的网格
                function findMeshesWithMaterial(obj) {
                    if (obj.isMesh && obj.material) {
                        meshesToHighlight.push(obj);
                    }
                    if (obj.children) {
                        obj.children.forEach(child => findMeshesWithMaterial(child));
                    }
                }
                
                findMeshesWithMaterial(hoveredContainer);
                
                // 对所有找到的网格进行高亮处理
                if (meshesToHighlight.length > 0) {
                    // 保存原始材质
                    originalMaterial = [];
                    meshesToHighlight.forEach(mesh => {
                        originalMaterial.push({ mesh, material: mesh.material });
                        // 获取原始颜色
                        const originalColor = mesh.material.color ? mesh.material.color.clone() : new THREE.Color(0xffffff);
                        // 基于原始颜色创建高亮颜色（稍微白一些）
                        const highlightColor = originalColor.clone();
                        // 增加亮度，使其稍微白一些
                        highlightColor.offsetHSL(0, 0, 0.3); // 增加亮度
                        // 创建高亮材质
                        mesh.material = new THREE.MeshBasicMaterial({
                            color: highlightColor,
                            transparent: true,
                            opacity: 0.7,
                            side: THREE.DoubleSide
                        });
                    });
                }
            }
        }
    }
};

// 处理容器点击
function handleContainerClick(container) {
    // 收集容器数据
    const containerData = {
        containerId: container.containerId || container.userData?.containerId,
        type: container.isInstanced ? '实例化容器' : '普通容器',
        instanceId: container.instanceIndex,
        taskId: container.taskId,
        locationId: null
    };
    
    // 如果是实例化容器，尝试从 containerInfos 中获取 locationId
    if (container.isInstanced && container.group && container.group.userData) {
        const containerInfos = container.group.userData.containerInfos;
        if (containerInfos && containerInfos[container.instanceIndex]) {
            containerData.locationId = containerInfos[container.instanceIndex].locationId || null;
        }
    }
    
    // 处理位置信息
    if (container.isInstanced && container.group) {
        // 对于实例化容器，从InstancedMesh获取实例位置
        const dummy = new THREE.Object3D();
        container.group.getMatrixAt(container.instanceIndex, dummy.matrix);
        dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
        containerData.position = {
            x: dummy.position.x,
            y: dummy.position.y,
            z: dummy.position.z
        };
    } else if (container.position) {
        // 对于有position属性的容器
        containerData.position = {
            x: container.position.x,
            y: container.position.y,
            z: container.position.z
        };
    } else if (container.group && container.group.position) {
        // 对于有group的容器
        containerData.position = {
            x: container.group.position.x,
            y: container.group.position.y,
            z: container.group.position.z
        };
    } else {
        containerData.position = null;
    }
    
    // 尝试获取容器详细信息
    try {
        // 动态导入containerManager，避免循环依赖
        import('@/three/manger/containerManager').then(({ getContainerDetails }) => {
            // 尝试获取容器详细信息
            const details = getContainerDetails(containerData.containerId);
            if (details) {
                Object.assign(containerData, details);
            }
            
            // 调用全局函数打开容器信息窗口
            if (typeof window !== 'undefined' && window.openContainerInfoWindow) {
                window.openContainerInfoWindow(containerData);
            } else {
                console.error('openContainerInfoWindow 函数未定义');
            }
        });
    } catch (error) {
        console.error('获取容器详细信息出错:', error);
        // 即使出错，也要打开窗口显示基本信息
        if (typeof window !== 'undefined' && window.openContainerInfoWindow) {
            window.openContainerInfoWindow(containerData);
        }
    }
}

// 计算当前鼠标位置
function calculateMouseRay(event, camera, renderer) {
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    return { mouse, raycaster };
}

// 鼠标点击事件
const onClick = (event) => {
    // 检查是否处于绑定托盘模式
    if (isBindPalletMode.value) {
        // 计算鼠标在标准化设备坐标中的位置 (-1 到 +1)
        const { raycaster } = calculateMouseRay(event, camera, renderer);

        // 检测场景中的物体
        const intersects = raycaster.intersectObjects(draggableObjects, true);

        if (intersects.length > 0) {
            // 只处理第一个相交对象，因为它是距离相机最近的
            const intersect = intersects[0];
            let selectedObject = intersect.object;
            
            // 向上查找，直到找到属于 equipment group 的根对象（因为可能是点击了子 mesh）
            while (selectedObject && selectedObject.name == "") {
                selectedObject = selectedObject.parent;
            }

            // 检查是否是托盘
            if (selectedObject && selectedObject.__equipmentInstance && selectedObject.__equipmentInstance.constructor.name === 'Pallet') {
                const selectedPallet = selectedObject.__equipmentInstance;
                
                // 显示确认对话框
                confirmDialog.title = '绑定托盘';
                confirmDialog.message = `确定要绑定托盘 ${selectedObject.name || '未知'} 吗？\n请输入托盘设备编号（可选）：`;
                confirmDialog.showInput = true;
                confirmDialog.inputValue = selectedPallet.equipmentId || '';
                confirmDialog.inputPlaceholder = '请输入托盘设备编号';
                confirmDialog.callback = (confirmed, value) => {
                    if (confirmed) {
                        console.log('Binding pallet with value:', value);
                        console.log('Selected pallet before update:', selectedPallet);
                        // 如果用户输入了设备编号，更新托盘的设备编号
                        if (value && value.trim()) {
                            selectedPallet.equipmentId = value.trim();
                            console.log('Selected pallet after update:', selectedPallet);
                        }
                        const palletId = currentEquipment.bindPallet(selectedPallet);
                        if (palletId) {
                            ElMessage.success(`成功绑定托盘，ID: ${palletId}`);
                            // 重新绘制连接线
                            drawConnectionLines();
                        } else {
                            ElMessage.error('该托盘已被其他机械臂绑定');
                        }
                    }
                    // 退出绑定托盘模式
                    isBindPalletMode.value = false;
                };
                confirmDialog.visible = true;
            } else {
                ElMessage.warning('请选择一个托盘');
            }
        } else {
            ElMessage.warning('请选择一个托盘');
        }
        return;
    }
    
    // 检查是否点击了连接线
    const { raycaster: lineRaycaster } = calculateMouseRay(event, camera, renderer);
    const lineIntersects = lineRaycaster.intersectObjects(connectionLines, true);
    
    if (lineIntersects.length > 0) {
        // 获取点击的连接线
        const line = lineIntersects[0].object;
        const palletId = line.userData.palletId;
        const palletName = line.userData.palletName;
        const equipmentId = line.userData.equipmentId;
        
        // 显示解除绑定确认对话框
        confirmDialog.title = '解除绑定';
        confirmDialog.message = `确定要解除与托盘 ${equipmentId} 的绑定吗？`;
        confirmDialog.showInput = false;
        confirmDialog.callback = (confirmed) => {
            if (confirmed && currentEquipment) {
                // 解绑托盘
                currentEquipment.unbindPallet(palletId);
                ElMessage.success('成功解除托盘绑定');
                // 重新绘制连接线
                drawConnectionLines();
            }
        };
        confirmDialog.visible = true;
        return;
    }
    
    // 检查是否选中了一个设备类型，如果是则放置设备
    if (typeof window !== 'undefined' && window.selectedEquipmentType) {
        const equipmentType = window.selectedEquipmentType;
        
        // 检查是否处于编辑模式
        if (!isEditMode.value) {
            showMessage('请在编辑模式下放置设备', 'warning');
            return;
        }
        
        // 计算鼠标位置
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

        if (equipment) {
            // 保存当前设备实例，用于后续键盘控制
            currentEquipment = equipment;
            showMessage('设备放置成功', 'success');
        }

        // 清空选中的设备类型
        window.selectedEquipmentType = null;

        return;
    }

    // 检查是否点击了幽灵输送线（用于一键搭建输送线）
    if (conveyorLinker && conveyorLinker.isActive) {
        const rect = renderer.domElement.getBoundingClientRect();
        const mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        const clickedConveyor = conveyorLinker.handleMouseClick(mouseX, mouseY, camera);
        if (clickedConveyor) {
            currentEquipment = clickedConveyor;
            showMessage('已确认延伸段', 'success');
            return;
        }
    }
    
    // 计算鼠标在标准化设备坐标中的位置 (-1 到 +1)
    const { raycaster } = calculateMouseRay(event, camera, renderer);

    // 从容器管理器获取所有容器
    const allContainers = getAllContainers();
    
    // 收集所有需要检测的对象
    const allObjects = [];
    
    // 添加所有可拖动对象
    draggableObjects.forEach(obj => {
        if (obj && obj.visible !== false) {
            allObjects.push(obj);
        }
    });
    
    // 添加所有容器组
    allContainers.forEach(container => {
        if (container && container.group && container.group.visible !== false) {
            allObjects.push(container.group);
        }
    });

    // 检测场景中的物体
    const intersects = raycaster.intersectObjects(allObjects, true);

    if (intersects.length > 0) {
        // 只处理第一个相交对象，因为它是距离相机最近的
        const intersect = intersects[0];
        let selectedObject = intersect.object;
        let temp = selectedObject;
        let foundContainer = null;
        let targetContainer = null;
        let targetInstanceId = undefined;
        
        // 方法1：检查对象层次结构中是否有容器ID或标记
        while (temp) {
            // 检查是否有容器ID
            if (temp.containerId) {
                targetContainer = allContainers.find(container => container.containerId === temp.containerId);
                if (targetContainer) {
                    foundContainer = temp;
                    break;
                }
            }
            
            // 检查是否是容器标记
            if (temp.userData && temp.userData.isContainer) {
                const containerId = temp.containerId || temp.userData.containerId;
                targetContainer = allContainers.find(container => container.containerId === containerId);
                if (targetContainer) {
                    foundContainer = temp;
                    break;
                }
            }
            
            // 检查是否是实例化网格
            if (temp.isInstancedMesh) {
                targetInstanceId = intersect.instanceId;
                if (targetInstanceId !== undefined) {
                    // 查找与当前InstancedMesh关联的容器
                    targetContainer = allContainers.find(container => {
                        return container.isInstanced && container.group === temp && container.instanceIndex === targetInstanceId;
                    });
                    
                    // 如果没找到，尝试根据索引查找
                    if (!targetContainer) {
                        const relatedContainers = allContainers.filter(container => {
                            return container.isInstanced && container.group === temp;
                        });
                        
                        if (relatedContainers.length > 0) {
                            const validIndex = Math.min(targetInstanceId, relatedContainers.length - 1);
                            targetContainer = relatedContainers[validIndex];
                        }
                    }
                    
                    if (targetContainer) {
                        foundContainer = temp;
                        break;
                    }
                }
            }
            
            temp = temp.parent;
        }
        
        // 方法2：直接检查所有容器是否与射线相交
        if (!foundContainer) {
            let closestDistance = Infinity;
            for (const container of allContainers) {
                if (container && container.group) {
                    const containerIntersects = raycaster.intersectObject(container.group, true);
                    if (containerIntersects.length > 0) {
                        // 计算相交点到相机的距离
                        const intersectPoint = containerIntersects[0].point;
                        const distanceToCamera = intersectPoint.distanceTo(camera.position);
                        
                        // 只选择距离相机最近的容器
                        if (distanceToCamera < closestDistance) {
                            foundContainer = container.group;
                            targetContainer = container;
                            closestDistance = distanceToCamera;
                        }
                    }
                }
            }
        }
        
        // 如果找到容器，处理容器点击
        if (foundContainer && targetContainer) {
            // 处理容器点击
            handleContainerClick(targetContainer);
            return; // 找到容器后直接返回，不处理设备选择
        }
        
        // 如果没有找到容器，处理设备选择
        // 向上查找，直到找到属于 equipment group 的根对象（因为可能是点击了子 mesh）
        while (selectedObject && selectedObject.name == "") {
            selectedObject = selectedObject.parent;
        }

        // 检查设备是否可见
        let isVisible = true;
        let tempObj = selectedObject;
        while (tempObj) {
            if (tempObj.visible === false) {
                isVisible = false;
                break;
            }
            tempObj = tempObj.parent;
        }

        if (selectedObject && isVisible) {
            // 查找设备组
            let targetGroup = selectedObject;
            while (targetGroup && !targetGroup.name) {
                targetGroup = targetGroup.parent;
            }
            
            // 检查是否按下了Ctrl键
            if (event.ctrlKey || event.metaKey) {
                // 多选模式：添加到多选列表
                toggleMultiSelect(targetGroup || selectedObject);
                return; // 直接返回，不再执行后面的代码
            } else {
                // 单选模式：清除之前的选择，选中当前设备
                selectEquipment(targetGroup || selectedObject);
            }
        } else {
            clearSelection();
        }
    } else {
        // 点击空白处，如果没有按Ctrl键则清除所有选择
        if (!event.ctrlKey && !event.metaKey) {
            clearSelection();
        }
        currentEquipment = null;
    }
};

// 鼠标右键功能
function showContextMenu(event) {
    event.preventDefault();

    // 检查是否点击在canvas上
    const canvas = document.getElementById('c');
    const canvasRect = canvas.getBoundingClientRect();
    const isClickOnCanvas = event.clientX >= canvasRect.left && event.clientX <= canvasRect.right && 
                          event.clientY >= canvasRect.top && event.clientY <= canvasRect.bottom;
    
    if (isClickOnCanvas) {
        // 计算鼠标在标准化设备坐标中的位置 (-1 到 +1)
        const { raycaster } = calculateMouseRay(event, camera, renderer);
        
        // 检测场景中的物体
        const intersects = raycaster.intersectObjects(draggableObjects, true);
        
        if (intersects.length > 0) {
            // 获取最顶层命中的对象
            let selectedObject = intersects[0].object;
            
            // 向上查找，直到找到属于 equipment group 的根对象（因为可能是点击了子 mesh）
            while (selectedObject && selectedObject.name == "") {
                selectedObject = selectedObject.parent;
            }
            
            // 检查设备是否可见
            let isVisible = true;
            let temp = selectedObject;
            while (temp) {
                if (temp.visible === false) {
                    isVisible = false;
                    break;
                }
                temp = temp.parent;
            }
            
            if (selectedObject && isVisible) {
                // 如果有多选设备，先查找对应的设备
                if (selectedMeshes.length > 0) {
                    // 查找当前右键点击的设备是否在多选列表中
                    const targetGroup = selectedObject;
                    const existingIndex = selectedMeshes.findIndex(mesh => mesh === targetGroup);
                    
                    if (existingIndex >= 0) {
                        // 在多选列表中，设置currentEquipment为当前点击的设备
                        currentEquipment = targetGroup.__equipmentInstance;
                    } else {
                        // 不在多选列表中，执行单选逻辑
                        selectEquipment(targetGroup);
                    }
                } else {
                    // 没有多选设备，执行正常的单选逻辑
                    selectEquipment(selectedObject);
                }
            }
        }
        
        // 如果有选中的设备或有多选设备，显示右键菜单
        if (currentEquipment || selectedMeshes.length > 0) {
            // 使用鼠标点击的位置作为右键菜单的位置
            const x = event.clientX;
            const y = event.clientY;
            
            // 保存右键菜单位置
            popOver.contextMenuPosition = {
                top: y,
                left: x
            };
            
            popOver.contextMenuVisible = true;
        }
    }

    // 添加全局点击监听器
    if (!globalClickListener) {
        globalClickListener = (clickEvent) => {
            // 获取弹框的 DOM 元素
            const popoverElement = document.querySelector('.custom-context-menu');
            
            // 如果点击目标不在弹窗内，关闭弹窗
            if (popoverElement && !popoverElement.contains(clickEvent.target)) {
                closeContextMenu();
            }
        };
        
        document.addEventListener('click', globalClickListener);
    }
}

// 关闭右键菜单
function closeContextMenu() {
    popOver.contextMenuVisible = false;
    
    // 移除全局点击监听器
    if (globalClickListener) {
        document.removeEventListener('click', globalClickListener);
        globalClickListener = null;
    }
}

// 处理单独查看
function handleViewAlone() {    
    // 检查是否已经处于单独查看模式
    if (isViewAloneMode.value) {
        ElMessage.info('已经处于单独查看模式');
        closeContextMenu();
        return;
    }
    
    if (currentEquipment && selectedMesh) {
        // 导入getContainer函数
        import('@/three/manger/containerManager').then(({ getContainer }) => {
            // 遍历draggableObjects数组，隐藏除了选中设备及其相关对象之外的所有设备
            draggableObjects.forEach(obj => {
                // 检查obj是否是selectedMesh，或者是selectedMesh的父对象，或者是selectedMesh的子对象
                let shouldShow = false;
                
                // 检查obj是否是selectedMesh
                if (obj === selectedMesh) {
                    shouldShow = true;
                }
                // 检查obj是否是selectedMesh的父对象
                else if (selectedMesh.parent) {
                    let parent = selectedMesh.parent;
                    while (parent) {
                        if (parent === obj) {
                            shouldShow = true;
                            break;
                        }
                        parent = parent.parent;
                    }
                }
                // 检查obj是否是selectedMesh的子对象
                else if (obj.parent) {
                    let parent = obj.parent;
                    while (parent) {
                        if (parent === selectedMesh) {
                            shouldShow = true;
                            break;
                        }
                        parent = parent.parent;
                    }
                }
                
                if (!shouldShow) {
                    // 保存原始可见性状态
                    if (obj.visible !== undefined) {
                        obj.userData.originalVisible = obj.visible;
                    }
                    // 隐藏设备
                    obj.visible = false;
                }
            });
            
            // 检查是否为货架类型（有storagePositions或__equipmentInstance）
            let isShelfType = false;
            let storagePositions = [];
            
            // 检查selectedMesh是否有storagePositions
            if (selectedMesh.userData.storagePositions) {
                isShelfType = true;
                storagePositions = selectedMesh.userData.storagePositions;
            }
            // 检查selectedMesh是否有__equipmentInstance，并且该实例有storagePositions
            else if (selectedMesh.__equipmentInstance && selectedMesh.__equipmentInstance.storagePositions) {
                isShelfType = true;
                storagePositions = selectedMesh.__equipmentInstance.storagePositions;
            }
            // 检查selectedMesh是否是父组，并且其子对象中有货架
            else if (selectedMesh.isGroup) {
                selectedMesh.traverse(child => {
                    if (child.userData.storagePositions || (child.__equipmentInstance && child.__equipmentInstance.storagePositions)) {
                        isShelfType = true;
                        if (child.userData.storagePositions) {
                            storagePositions = child.userData.storagePositions;
                        } else if (child.__equipmentInstance && child.__equipmentInstance.storagePositions) {
                            storagePositions = child.__equipmentInstance.storagePositions;
                        }
                    }
                });
            }
            
            if (isShelfType && storagePositions.length > 0) {
                // 获取选中货架上的所有容器ID
                const containerIdsOnShelf = storagePositions
                    .filter(pos => pos.status === 'occupied' && pos.containerId)
                    .map(pos => pos.containerId);
                
                // 获取所有容器
                import('@/three/manger/containerManager').then(({ getAllContainers }) => {
                    const allContainers = getAllContainers();
                    
                    // 遍历所有容器，只显示选中货架上的容器
                    allContainers.forEach(container => {
                        if (container && container.group) {
                            // 保存原始可见性状态
                            if (container.group.visible !== undefined) {
                                container.group.userData.originalVisible = container.group.visible;
                            }
                            
                            // 检查容器是否在选中货架上
                            const isOnSelectedShelf = containerIdsOnShelf.includes(container.containerId);
                            container.group.visible = isOnSelectedShelf;
                        }
                    });
                    
                    // 设置单独查看模式状态为true
                    isViewAloneMode.value = true;

                    showMessage('已进入单独查看模式，按r键可恢复','success');
                });
            } else {
                // 非货架类型，按照之前的逻辑，只隐藏其他设备
                // 设置单独查看模式状态为true
                isViewAloneMode.value = true;
                
                ElMessage.success('已进入单独查看模式，按r键可恢复');
            }
        });
    } else {
        ElMessage.warning('请先选择一个设备');
    }
    
    closeContextMenu();
}

// 恢复正常视图
function restoreNormalView() {
    // 遍历draggableObjects数组，恢复所有设备的可见性
    draggableObjects.forEach(obj => {
        if (obj.userData.originalVisible !== undefined) {
            // 恢复原始可见性状态
            obj.visible = obj.userData.originalVisible;
            // 清除保存的原始状态
            delete obj.userData.originalVisible;
        } else {
            // 如果没有保存原始状态，默认设为可见
            obj.visible = true;
        }
    });
    
    // 恢复所有容器的可见性
    import('@/three/manger/containerManager').then(({ getAllContainers }) => {
        const allContainers = getAllContainers();
        
        allContainers.forEach(container => {
            if (container && container.group) {
                if (container.group.userData.originalVisible !== undefined) {
                    // 恢复原始可见性状态
                    container.group.visible = container.group.userData.originalVisible;
                    // 清除保存的原始状态
                    delete container.group.userData.originalVisible;
                } else {
                    // 如果没有保存原始状态，默认设为可见
                    container.group.visible = true;
                }
            }
        });
    });
    
    // 设置单独查看模式状态为false
    isViewAloneMode.value = false;
    
    ElMessage.success('已恢复正常视图');
}

// 处理查看详情
function handleViewDetail() {
    // 这里可以添加查看详情的逻辑
    ElMessage.info('查看详情功能尚未实现');
    closeContextMenu();
}

// 处理测试码垛功能
function handleTestPalletizing() {
    if (!currentEquipment || currentEquipment.constructor.name !== 'RoboticArm') {
        ElMessage.warning('请先选择一个机械臂');
        closeContextMenu();
        return;
    }
    
    try {
        // 获取机械臂的位置
        const roboticArmPosition = new THREE.Vector3();
        if (currentEquipment.group) {
            currentEquipment.group.updateMatrixWorld();
            currentEquipment.group.getWorldPosition(roboticArmPosition);
        } else {
            roboticArmPosition.set(0, 0, 0);
        }
                
        // 创建测试纸箱 - 位于机械臂前方
        import('@/three/manger/containerManager').then(({ getContainer, getAllContainers }) => {
            import('@/three/webSocket/handlers').then(({ containerManager }) => {
                try {
                    if (containerManager) {
                        // 生成唯一的containerId和taskId
                        const containerId = `test_carton_${Date.now()}`;
                        const taskId = `test_task_${Date.now()}`;
                        
                        // 设置纸箱位置
                        const cartonPosition = new THREE.Vector3(
                            roboticArmPosition.x,
                            4.3,
                            roboticArmPosition.z + 9
                        );
                        
                        // 获取绑定的托盘
                        const boundPallets = currentEquipment.getBoundPallets();
                        if (boundPallets.length === 0) {
                            ElMessage.warning('请先绑定托盘');
                            closeContextMenu();
                            return;
                        }
                        
                        // 使用第一个绑定的托盘
                        const firstPallet = boundPallets[0];
                        const targetPallet = firstPallet.pallet;
                        
                        // 根据托盘尺寸计算纸箱尺寸（参考processAisleOccupancy中的逻辑）
                        let containerLength = 4; // 默认长度
                        let containerWidth = 3; // 默认宽度
                        let containerHeight = 2; // 默认高度
                        
                        // 尝试从托盘获取尺寸信息
                        if (targetPallet) {
                            // 参考processAisleOccupancy中的逻辑
                            const containerCountPerColumn = targetPallet.containerCountPerColumn || 1;
                            if (targetPallet.containerLength && targetPallet.containerWidth && targetPallet.containerHeight) {
                                containerWidth = targetPallet.containerLength / containerCountPerColumn * 0.85;
                                containerLength = targetPallet.containerWidth * 0.85;
                                containerHeight = targetPallet.containerHeight * 0.85;
                            }
                        }
                        
                        // 使用containerManager创建纸箱
                        const carton = containerManager.addCartonContainer(containerId, taskId, cartonPosition, 0);
                        
                        // 更新纸箱尺寸
                        carton.cartonLength = containerLength;
                        carton.cartonWidth = containerWidth;
                        carton.cartonHeight = containerHeight;
                        carton.length = containerLength;
                        carton.width = containerWidth;
                        carton.height = containerHeight;
                        
                        // 更新纸箱的userData，确保取料位计算正确
                        carton.group.userData.length = containerLength;
                        carton.group.userData.width = containerWidth;
                        carton.group.userData.height = containerHeight;
                        
                        // 重新初始化纸箱结构以应用新尺寸
                        if (typeof carton._initStructure === 'function') {
                            carton.update();
                        }
                        
                        // 添加到可拖动对象列表
                        draggableObjects.push(carton.group);
                        
                        // 固定取料位 - 纸箱的位置
                        const pickupPosition = new THREE.Vector3(
                            roboticArmPosition.x, 
                            4.3 + carton.group.userData.height, 
                            roboticArmPosition.z + 9
                        );
                        
                        // 获取托盘的第一个空闲库位
                        const storagePositions = targetPallet.storagePositions || [];
                        const emptyPositions = storagePositions.filter(pos => pos.status === 'empty');
                        
                        if (emptyPositions.length === 0) {
                            ElMessage.warning('托盘已满，没有空闲库位');
                            closeContextMenu();
                            return;
                        }
                        
                        // 只使用第一个空闲库位
                        const firstEmptyPosition = emptyPositions[0];
                        const { level, column, row } = firstEmptyPosition;
                        
                        // 执行码垛操作 - 只处理一个位置
                        const timeline = currentEquipment.executePalletizing(
                            pickupPosition, 
                            carton, 
                            level, // 层索引
                            column, // 列索引
                            row, // 排索引
                            boundPallets[0].pallet.equipmentId, // 使用绑定的托盘ID
                        );
                        
                        if (timeline) {
                            ElMessage.success('码垛操作执行成功！');
                        } else {
                            ElMessage.error('码垛操作执行失败！可能是托盘已满或无法到达目标位置。');
                        }
                    } else {
                        ElMessage.error('容器管理器未初始化');
                    }
                } catch (error) {
                    console.error('测试码垛功能出错:', error);
                    ElMessage.error('测试码垛功能时出错');
                } finally {
                    closeContextMenu();
                }
            });
        });

    } catch (error) {
        console.error('测试码垛功能出错:', error);
        ElMessage.error('测试码垛功能时出错');
        closeContextMenu();
    }
}

// 处理绑定托盘功能
function handleBindPallet() {
    if (!currentEquipment || currentEquipment.constructor.name !== 'RoboticArm') {
        ElMessage.warning('请先选择一个机械臂');
        closeContextMenu();
        return;
    }
    
    // 查找场景中的所有托盘
    const pallets = [];
    draggableObjects.forEach(obj => {
        if (obj.__equipmentInstance && obj.__equipmentInstance.constructor.name === 'Pallet') {
            pallets.push(obj.__equipmentInstance);
        }
    });
    
    if (pallets.length === 0) {
        ElMessage.warning('场景中没有托盘，请先添加托盘');
        closeContextMenu();
        return;
    }
    
    // 进入绑定托盘模式
    isBindPalletMode.value = true;
    ElMessage.info('请在场景中选择要绑定的托盘');
    
    closeContextMenu();
}

const onDrop = (event) => {
  // 处理拖拽事件
  console.log('Canvas drop event:', event);
};

// 添加设备到场景
function addEquipmentToScene(type, position) {
    let equipment;
    switch (type) {
        case 'prompt-text':
            // 显示文本输入对话框
            textPromptDialog.visible = true;
            textPromptDialog.inputValue = '';
            pendingTextPromptPosition = position;
            return null;
        case 'guardrail-iron':
            equipment = new Guardrail(scene);
            break;
        case 'container-carton':
        case 'carton':
            equipment = new Carton(scene);
            break;
        case 'container-turnBox':
        case 'turnoverBox':
            equipment = new TurnoverBox(scene);
            break;
        case 'container-pallet':
        case 'pallet':
            equipment = new Pallet(scene);
            break;
        case 'stacker-box':
        case 'liftingStacker':
            equipment = new LiftingStacker(scene);
            break;
        case 'shelf-asrs':
        case 'singleDeepShelf':
            equipment = new ASRSShelf(scene);
            break;
        case 'shelf-pallet':
        case 'palletShelf':
            equipment = new PalletShelf(scene);
            break;
        case 'shelf-shelf':
        case 'partitionShelf':
            equipment = new PartitionShelf(scene);
            break;
        case 'conveyor-roller':
        case 'rollerConveyor':
            equipment = new RollerConveyor(scene);
            break;
        case 'conveyor-curvedRoller':
        case 'curvedRollerConveyor':
            equipment = new CurvedRollerConveyor(scene);
            break;
        case 'roboticArm-sixAxis':
        case 'roboticArm':
            equipment = new RoboticArm(scene);
            break;
        default:
            console.warn('Unknown equipment type:', type);
            showMessage('不支持的设备类型', 'warning');
            return null;
    }
    if (equipment) {
        equipment.group.position.copy(position);
        scene.add(equipment.group);

        // 将设备实例绑定到group上
        equipment.group.__equipmentInstance = equipment;

        // 更新可拖拽对象列表
        draggableObjects.push(equipment.group);

        // 重新初始化 DragControls
        if (dragControls) {
            dragControls.dispose();
        }
        dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
        dragControls.transformGroup = true;

        // 限制拖拽只在 x-z 平面
        dragControls.addEventListener('dragstart', function(event) {
            // 保存物体的初始 y 坐标
            event.object.userData.initialY = event.object.position.y;
        });
        
        dragControls.addEventListener('drag', function(event) {
            // 保持 y 坐标不变
            if (event.object.userData.initialY !== undefined) {
                event.object.position.y = event.object.userData.initialY;
            }
        });

        dragControls.enabled = !view.lock;

        // 如果是输送线，添加到连接管理器，并自动创建延伸段
        if (conveyorLinker && conveyorLinker.isActive && (equipment instanceof RollerConveyor || equipment instanceof CurvedRollerConveyor)) {
            conveyorLinker.addConveyor(equipment);
            // 确保世界矩阵已更新
            equipment.group.updateMatrixWorld(true);
            // 自动在两端创建延伸段（透明效果）
            conveyorLinker.createAutoExtension(equipment);
            
        }

        return equipment;
    }
    return null;
}

// 右键移除设备功能
const removeEquipment = () => {
    // 显示确认对话框
    confirmDialog.title = '提醒';
    confirmDialog.message = '是否移除该设备';
    confirmDialog.callback = (confirmed) => {
        if (confirmed) {
            if (currentEquipment.aisleNo !== null && getShelfById(currentEquipment.aisleNo)) {
                unregisterShelf(currentEquipment.aisleNo);
            }
            if (currentEquipment.equipmentId && getDeviceById(currentEquipment.equipmentId)) {
                unregisterDevice(currentEquipment.equipmentId);
            }
            currentEquipment._removeAllComponents();
            scene.remove(currentEquipment.group);
            currentEquipment = null;
            popOver.contextMenuVisible = false
        }
    };
    confirmDialog.visible = true;
}

const handleCopy = async () => {
    // 显示确认对话框
    confirmDialog.title = '提醒';
    confirmDialog.message = '是否复制一台同样属性的设备';
    confirmDialog.callback = async (confirmed) => {
        if (confirmed) {
            if (currentEquipment && selectedMesh) {
                const child = currentEquipment.group;

                const newPosition = [
                    child.position.x,
                    child.position.y + 10, // 新物体高度提升10
                    child.position.z
                ];

                const serializer = EQUIPMENT_SERIALIZERS[child.name];

                if (!serializer) {
                    console.warn("Unknown equipment type:", child.name);
                    showMessage('未知的设备类型', 'warning');
                    return;
                }

                const equipmentInstance = child.__equipmentInstance;
                if (!equipmentInstance) {
                    console.warn("取回实例失败:", child.name);
                    showMessage('取回实例失败', 'warning');
                    return;
                }

                // 1. 基础结构
                const equipmentData = {
                    equipmentType: equipmentInstance?.equipmentType,
                    type: child.name,
                    position: newPosition,
                    rotation: [child.rotation.x, child.rotation.y, child.rotation.z],
                    scale: child.scale.toArray(),
                };

                // 2. 自动提取 parameters
                equipmentData.parameters = {};
                serializer.paramKeys.forEach(key => {
                    if (child.userData[key] !== undefined) {
                        equipmentData.parameters[key] = child.userData[key];
                    }
                });

                // 3. 执行特殊处理（如果存在）
                if (serializer.extraData) {
                    Object.assign(equipmentData, serializer.extraData(child));
                }

                // 4. 反序列化创建新设备
                const sceneData = {
                    equipmentList: []
                };
                sceneData.equipmentList.push(equipmentData);
                
                try {
                    await utils.loadShelfFromJSON(physics, scene, sceneData.equipmentList, draggableObjects);
                    showMessage('设备复制成功', 'success');
                } catch (error) {
                    console.error('复制设备失败:', error);
                    showMessage('设备复制失败', 'error');
                }
            } else {
                showMessage('请先选择一个设备', 'warning');
            }
            popOver.contextMenuVisible = false;
        }
    };
    confirmDialog.visible = true;
}

// 删除多选设备功能
const handleDeleteSelected = () => {
    if (selectedMeshes.length === 0) return;
    
    // 显示确认对话框
    confirmDialog.title = '提醒';
    confirmDialog.message = `是否删除选中的 ${selectedMeshes.length} 个设备`;
    confirmDialog.callback = (confirmed) => {
        if (confirmed) {
            deleteSelectedMeshes();
            popOver.contextMenuVisible = false;
        }
    };
    confirmDialog.visible = true;
}

// 生成模型函数
function generateModel(location) {   
    console.log(location)
    // 检查是否处于编辑模式
    if (!isEditMode.value) {
        showMessage('请在编辑模式下生成模型', 'warning');
        return false;
    }
    
    if (!scene) {
        showMessage('场景未初始化，无法生成模型', 'erroe');
        return false;
    }
    
    // 货架类型映射
    const shelfTypeMap = {
        'ASRSShelf': ASRSShelf,
        'partitionShelf': PartitionShelf,
        'palletShelf': PalletShelf,
        'pallet': Pallet
    };

    if (shelfTypeMap[location.shelfType]) {
        try {
            const ShelfClass = shelfTypeMap[location.shelfType];
            let shelfGroupCount = location.shelfGroupCount;

            // 首先计算当前已经存在的最大巷道编号
            let maxAisleNumber = 0;
            try {
                // 获取所有已注册的货架
                const allShelfKeys = getAllShelfKeys();
                
                // 提取具有相同belongName前缀的货架编号
                const prefix = location.belongName;
                const regex = new RegExp(`^${prefix}-(\\d+)$`);
                
                // 遍历所有货架键，找出最大编号
                for (const key of allShelfKeys) {
                    const match = key.match(regex);
                    if (match) {
                        const number = parseInt(match[1]);
                        if (number > maxAisleNumber) {
                            maxAisleNumber = number;
                        }
                    }
                }
            } catch (error) {
                console.error('计算最大巷道编号失败:', error);
            }

            // 创建一个父组来包含所有货架
            const parentGroup = new THREE.Group();
            parentGroup.name = 'shelfGroup';
            parentGroup.__locationId = location.id;

            // 计算总宽度
            let space =  (location.groupSpacing + location.locationSpacing + location.depthCount * location.locationWidth * 2) * 5;
            
            if (location.shelfType === 'pallet') {
                space =  (location.groupSpacing + location.locationWidth) * 5;
            }

            // 计算整个货架组的位置
            const groupX = location.x !== undefined ? location.x : 0;
            const groupZ = location.z !== undefined ? location.z : 0;
            parentGroup.position.set(groupX, 0, groupZ);

            // 应用旋转到父组
            if (location.rotationAngle) {
                parentGroup.rotation.y = Math.PI * (location.rotationAngle / 180);
            }

            // 在货架组中间正上方生成belongDescription文本
            if (location.belongDescription) {
                // 创建临时货架实例来获取supportWidth
                let supportWidth = 0;
                // pallet 类型没有 supportWidth，不需要创建临时托盘
                if (shelfGroupCount > 0 && location.shelfType !== 'pallet') {
                    const tempShelf = new ShelfClass(scene);
                    supportWidth = tempShelf.supportWidth || 0;
                    
                    // 清理临时货架，避免内存泄漏
                    if (tempShelf.group && tempShelf.group.parent) {
                        tempShelf.group.parent.remove(tempShelf.group);
                    }
                }
                
                // 计算货架组的总宽度
                const totalWidth = (shelfGroupCount - 1) * (space + supportWidth);
                
                // 计算中间位置
                const centerX = totalWidth / 2;
                
                // 计算文本高度（高于货架）
                // 确保文本高度始终高于货架，考虑货架层数
                const layerCount = location.layerCount || 1; // 货架层数
                const baseHeight = location.locationHeight ? location.locationHeight * 5 : 10;
                const shelfHeight = baseHeight * layerCount; // 货架总高度（考虑层数）
                // 对于pallet类型，文本高度需要是10倍
                const textHeight = location.shelfType === 'pallet' ? shelfHeight * 7.5 : shelfHeight * 1.5;
                
                // 创建文本提示
                const textEquipment = new TextPrompt(location.belongDescription, scene, {
                    fontSize: 600, // 增大字体大小
                    useSprite: true,
                    followCamera: true,
                    planeWidth: 30, // 增大平面宽度
                    planeHeight: 7.5 // 增大平面高度
                });

                // 移除自动添加到场景的代码，由这里统一处理
                if (textEquipment.group.parent) {
                    textEquipment.group.parent.remove(textEquipment.group);
                }
                
                // 设置文本在父组内的位置
                textEquipment.group.position.set(centerX, textHeight, 0);

                // 添加到父组
                parentGroup.add(textEquipment.group);

                // 将设备实例绑定到group上
                textEquipment.group.__equipmentInstance = textEquipment;
                // 添加唯一标识，使用location的id
                textEquipment.group.__locationId = location.id;

                // 更新可拖拽对象列表
                draggableObjects.push(textEquipment.group);
            }

            for(let i = 0; i < shelfGroupCount; i++) {
                // 创建货架实例
                const shelf = new ShelfClass(scene);

                let currentSupportWidth = shelf.supportWidth || 0;
                
                // 计算每个货架在父组内的位置（直线排列）
                const localX = i * (space + currentSupportWidth);
                const localZ = 0;
                
                // 设置货架在父组内的位置
                shelf.group.position.set(localX, 0, localZ);

                // 设置货架深度
                if (location.depthCount && location.shelfType !== 'pallet') {
                    shelf.params.shelvesDepth = location.depthCount;
                }

                // 设置货架列数
                if (location.columnCount && location.shelfType !== 'pallet') {
                    let containerCountPerColumn = location.containerCountPerColumn || 1;
                    shelf.params.shelvesColumn = location.columnCount / containerCountPerColumn;
                }

                // 设置货架层数
                if (location.layerCount) {
                    shelf.storageLevel = location.layerCount;
                }

                // 设置巷道宽度
                if (location.locationSpacing  && location.shelfType !== 'pallet') {
                    shelf.params.aisleInterval = location.locationSpacing * 5;
                }

                // 设置货架宽度
                if (location.locationWidth) {
                    shelf.storageWidth = location.locationWidth * 5;
                }

                // 设置货架高度
                if (location.locationHeight) {
                    shelf.storageHeight = location.locationHeight * 5;
                }

                // 设置货架长度
                if (location.locationLength) {
                    let containerCountPerColumn = location.containerCountPerColumn || 1;
                    shelf.storageLength = location.locationLength * containerCountPerColumn * 5;
                }
                    
                // 设置排数类型
                if (location.rowType) {
                    shelf.rowType = location.rowType;
                }

                // 设置立柱间存放容器数量
                if (location.containerCountPerColumn) {
                    shelf.containerCountPerColumn = location.containerCountPerColumn;
                }

                // 设置巷道编号方式
                if (location.aisleNumbering === 'leftToRightDesc' ) {
                    try {
                        // 生成新的巷道编号，确保固定两位，不足两位则高位补0，找到当前最大编号，然后依次递增生成新编号
                        const newNumber = maxAisleNumber + i + 1;
                        const formattedNumber = newNumber.toString().padStart(2, '0');
                        shelf.aisleNo = `${location.belongName}-${formattedNumber}`;

                        // 创建文本描述
                        const textEquipment = new TextPrompt(formattedNumber, scene);

                        // 移除自动添加到场景的代码，由这里统一处理
                        if (textEquipment.group.parent) {
                            textEquipment.group.parent.remove(textEquipment.group);
                        }
                        
                        // 设置文本在父组内的位置
                        textEquipment.group.position.set(localX, 0.1, localZ);
                        
                        // 如果是托盘，调整文本位置
                        if (location.shelfType === 'pallet') {
                            textEquipment.group.position.z -= location.locationWidth * 5;
                        }
                        
                        // 设置文本旋转
                        textEquipment.group.rotation.x =  Math.PI * (90 / 180);
                        textEquipment.group.rotation.y =  Math.PI * (180 / 180);

                        // 添加到父组
                        parentGroup.add(textEquipment.group);

                        // 将设备实例绑定到group上
                        textEquipment.group.__equipmentInstance = textEquipment;
                        // 添加唯一标识，使用location的id
                        textEquipment.group.__locationId = location.id;

                        // 更新可拖拽对象列表
                        draggableObjects.push(textEquipment.group);
                        // 注册新编号的货架
                        registerShelf(shelf);
                    } catch (error) {
                        console.error('生成货架编号失败:', error);
                        // 出错时使用默认编号，确保固定两位，不足两位则高位补0
                        const defaultNumber = i + 1;
                        const formattedDefaultNumber = defaultNumber.toString().padStart(2, '0');
                        shelf.aisleNo = location.belongName + '-' + formattedDefaultNumber;
                        registerShelf(shelf);
                    }
                } else if (location.aisleNumbering === 'leftToRightAsc' ){
                    try {
                        // 生成新的巷道编号，确保固定两位，不足两位则高位补0，找到当前最大编号，然后依次递减生成新编号
                        const newNumber = maxAisleNumber + shelfGroupCount - i;
                        const formattedNumber = newNumber.toString().padStart(2, '0');
                        shelf.aisleNo = `${location.belongName}-${formattedNumber}`;

                        // 创建文本描述
                        const textEquipment = new TextPrompt(formattedNumber, scene);

                        // 移除自动添加到场景的代码，由这里统一处理
                        if (textEquipment.group.parent) {
                            textEquipment.group.parent.remove(textEquipment.group);
                        }
                        
                        // 设置文本在父组内的位置
                        textEquipment.group.position.set(localX, 0.1, localZ);
                        
                        // 如果是托盘，调整文本位置
                        if (location.shelfType === 'pallet') {
                            textEquipment.group.position.z -= location.locationWidth * 5;
                        }
                        
                        // 设置文本旋转
                        textEquipment.group.rotation.x =  Math.PI * (90 / 180);
                        textEquipment.group.rotation.y =  Math.PI * (180 / 180);

                        // 添加到父组
                        parentGroup.add(textEquipment.group);

                        // 将设备实例绑定到group上
                        textEquipment.group.__equipmentInstance = textEquipment;
                        // 添加唯一标识，使用location的id
                        textEquipment.group.__locationId = location.id;

                        // 更新可拖拽对象列表
                        draggableObjects.push(textEquipment.group);
                        // 注册新编号的货架
                        registerShelf(shelf);
                    } catch (error) {
                        console.error('生成货架编号失败:', error);
                        // 出错时使用默认编号，确保固定两位，不足两位则高位补0
                        const defaultNumber = i + 1;
                        const formattedDefaultNumber = defaultNumber.toString().padStart(2, '0');
                        shelf.aisleNo = location.belongName + '-' + formattedDefaultNumber;
                        registerShelf(shelf);
                    }
                } else {
                    shelf.aisleNo = location.id;
                    registerShelf(shelf);
                }

                // 设置栈行数和列数（仅重叠式码垛）
                if (location.shelfType === 'pallet') {
                    shelf.stackingMethod = location.stackingMethod;
                    if (location.stackRows) {
                        shelf.stackRows = location.stackRows;
                    }
                    if (location.stackColumns) {
                        shelf.stackColumns = location.stackColumns;
                    }
                }

                // 设置托盘类型（仅地面平仓库位）
                if (location.shelfType === 'pallet' && location.palletType) {
                    shelf.updateMaterial(location.palletType);
                }
                
                shelf.update();

                // 如果有boxData，将其转换为locationId格式并传递给货架
                if (location.boxData && location.boxData.length > 0 && shelf._initStoragePositions) {
                    console.log('boxData:', location.boxData);
                    const locationIdMap = {};
                    location.boxData.forEach(box => {
                        console.log('box item:', box);
                        if (box.LocationID) {
                            const level = box.level ? parseInt(box.level) : 1;
                            const column = box.column ? parseInt(box.column) : 1;
                            const row = box.row ? parseInt(box.row) : 1;
                            let key;
                            if (location.shelfType === 'pallet') {
                                // 托盘没有深度概念，使用 level-row-column 格式
                                key = `${level}-${row}-${column}`;
                            } else {
                                // 其他货架使用 level-column-depth-row 格式
                                const depth = box.depth ? parseInt(box.depth) : 1;
                                key = `${level}-${column}-${depth}-${row}`;
                            }
                            locationIdMap[key] = box.LocationID;
                        }
                    });
                    shelf._initStoragePositions({ map: locationIdMap });
                }

                // 如果shelf.group已经在场景中，先移除（避免重复添加导致位置设置无效）- 通用修复
                if (shelf.group.parent === scene) {
                    scene.remove(shelf.group);
                }

                // 添加到父组
                parentGroup.add(shelf.group);
                
                // 将设备实例绑定到group上
                shelf.group.__equipmentInstance = shelf;
                // 添加唯一标识，使用location的id
                shelf.group.__locationId = location.id;
                
                // 更新可拖动对象列表
                draggableObjects.push(shelf.group);

                // 保存当前设备实例，用于后续操作
                currentEquipment = shelf;
            }

            // 先更新父组的世界矩阵，确保所有子对象都能继承正确的旋转状态
            parentGroup.updateMatrixWorld(true);
            
            // 遍历父组的子元素，将它们移到场景中
            const children = [...parentGroup.children];
            children.forEach(child => {
                // 保存世界坐标
                const worldPosition = new THREE.Vector3();
                const worldRotation = new THREE.Euler();
                const worldScale = new THREE.Vector3();
                
                child.updateMatrixWorld(true);
                child.matrixWorld.decompose(worldPosition, worldRotation, worldScale);
                
                // 从父组移除
                parentGroup.remove(child);
                // 添加到场景
                scene.add(child);
                // 应用保存的世界坐标
                child.position.copy(worldPosition);
                child.rotation.copy(worldRotation);
                child.scale.copy(worldScale);
                // 如果是货架或文本，添加到可拖拽对象
                if (child.__equipmentInstance || child.name === 'textPrompt') {
                    draggableObjects.push(child);
                }
            });
            
            // 遍历场景中的元素，更新库位坐标
            scene.traverse((child) => {
                if (child.__equipmentInstance && child.__locationId === location.id) {
                    // 更新子对象的世界矩阵，确保旋转状态被正确继承
                    child.updateMatrixWorld(true);
                    
                    // 重新初始化库位坐标，确保考虑到旋转状态
                    if (child.__equipmentInstance._initStoragePositions) {
                        child.__equipmentInstance._initStoragePositions();
                    }
                    
                    // 计算世界坐标
                    if (child.__equipmentInstance.calculateWorldPositions) {
                        child.__equipmentInstance.calculateWorldPositions();
                    }
                }
            });

            // 重新初始化 DragControls
            if (dragControls) {
                dragControls.dispose(); // 销毁旧的 DragControls
            }
            dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
            dragControls.transformGroup = true;
            
            // 限制拖拽只在 x-z 平面
            dragControls.addEventListener('dragstart', function(event) {
                // 保存物体的初始 y 坐标
                event.object.userData.initialY = event.object.position.y;
            });
            
            dragControls.addEventListener('drag', function(event) {
                // 保持 y 坐标不变
                if (event.object.userData.initialY !== undefined) {
                    event.object.position.y = event.object.userData.initialY;
                }
            });
            
            // 启用拖拽控制
            dragControls.enabled = !view.lock;
            showMessage('货架模型生成成功', 'success');
                
            return true;
        } catch (error) {
            showMessage(error.message, 'error');
            throw new Error(error.message);
        }
    } else {
        // 其他货架类型的处理逻辑
        showMessage('其他类型货架模型生成功能尚未实现', 'info');
    }
}

// 暴露生成模型函数到全局
if (typeof window !== 'undefined') {
    window.generateModel = generateModel;
    window.removeModel = removeModel;
    window.openBox = openBox;
    window.loadScene = loadScene;
    window.setSaveSceneDefaultName = setSaveSceneDefaultName;
}

// 移除模型函数
function removeModel(location) {
    try {
        // 查找并移除场景中对应location的货架模型父组
        const parentGroupsToRemove = [];
        scene.traverse((object) => {
            if (object.__locationId === location.id) {
                parentGroupsToRemove.push(object);
            }
        });
        
        // 如果找到父组，移除整个父组
        if (parentGroupsToRemove.length > 0) {
            parentGroupsToRemove.forEach(parentGroup => {
                // 从可拖动对象列表中移除父组及其子对象
                const objectsToRemoveFromDraggable = [];
                parentGroup.traverse((child) => {
                    const index = draggableObjects.indexOf(child);
                    if (index !== -1) {
                        objectsToRemoveFromDraggable.push(index);
                    }
                    
                    // 注销在shelfManager.js中注册的货架（只有货架需要注销）
                    if (child.__equipmentInstance && child.__equipmentInstance.aisleNo) {
                        try {
                            unregisterShelf(child.__equipmentInstance.aisleNo);
                        } catch (error) {
                            console.error('注销货架失败:', error);
                        }
                    }
                    
                    // 调用设备实例的移除方法
                    if (child.__equipmentInstance) {
                        child.__equipmentInstance._removeAllComponents();
                        // 清理设备实例引用
                        child.__equipmentInstance = null;
                    }
                    
                    // 清理其他引用
                    child.__locationId = null;
                });
                
                // 从可拖动对象列表中移除（按索引从大到小移除，避免索引变化）
                objectsToRemoveFromDraggable.sort((a, b) => b - a).forEach(index => {
                    draggableObjects.splice(index, 1);
                });
                
                // 从可拖动对象列表中移除父组
                const parentIndex = draggableObjects.indexOf(parentGroup);
                if (parentIndex !== -1) {
                    draggableObjects.splice(parentIndex, 1);
                }
                
                // 从场景中移除父组
                if (scene.children.includes(parentGroup)) {
                    scene.remove(parentGroup);
                }
            });
        } else {
            // 兼容旧版本：如果没有找到父组，移除单独的货架和文本
            const shelvesToRemove = [];
            scene.traverse((object) => {
                if (object.__equipmentInstance && object.__locationId === location.id) {
                    shelvesToRemove.push(object);
                }
            });
            
            // 查找与要删除的货架相关的文字提示
            const textPromptsToRemove = [];
            scene.traverse((object) => {
                if (object.name === 'textPrompt' && object.__equipmentInstance && object.__equipmentInstance.constructor.name === 'TextPrompt' && object.__locationId === location.id) {
                    textPromptsToRemove.push(object);
                }
            });
            
            // 合并所有要移除的对象
            const objectsToRemove = [...shelvesToRemove, ...textPromptsToRemove];
            
            // 从场景中移除找到的对象
            objectsToRemove.forEach(object => {
                // 从可拖动对象列表中移除
                const index = draggableObjects.indexOf(object);
                if (index !== -1) {
                    draggableObjects.splice(index, 1);
                }
                
                // 注销在shelfManager.js中注册的货架（只有货架需要注销）
                if (object.__equipmentInstance && object.__equipmentInstance.aisleNo) {
                    try {
                        unregisterShelf(object.__equipmentInstance.aisleNo);
                    } catch (error) {
                        console.error('注销货架失败:', error);
                    }
                }
                
                // 调用设备实例的移除方法
                if (object.__equipmentInstance) {
                    object.__equipmentInstance._removeAllComponents();
                    // 清理设备实例引用
                    object.__equipmentInstance = null;
                }
                
                // 从场景中移除（如果还存在）
                if (scene.children.includes(object)) {
                    scene.remove(object);
                }
                
                // 清理其他引用
                object.__locationId = null;
            });
        }
        
        // 重新初始化 DragControls
        if (dragControls) {
            dragControls.dispose(); // 销毁旧的 DragControls
        }
        dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
        dragControls.transformGroup = true;

        // 限制拖拽只在 x-z 平面
        dragControls.addEventListener('dragstart', function(event) {
            // 保存物体的初始 y 坐标
            event.object.userData.initialY = event.object.position.y;
        });
        
        dragControls.addEventListener('drag', function(event) {
            // 保持 y 坐标不变
            if (event.object.userData.initialY !== undefined) {
                event.object.position.y = event.object.userData.initialY;
            }
        });

        dragControls.enabled = !view.lock;
        
    } catch (error) {
        console.error('移除模型失败:', error);
    }
}

// 高光效果显示
function selectEquipment(group) {
    // 清除之前的选中状态
    clearSelection();

    const equipmentInstance = group.__equipmentInstance;

    // 设置当前选中设备
    currentEquipment = equipmentInstance;
    currentEquipment._isSelected = true;

    // 修复：确保所有子mesh都能被正确高亮和恢复
    let highlightedMeshes = [];
    
    // 遍历所有子mesh，记录需要高亮的mesh
    group.traverse((child) => {
        if (child.isMesh) {
            highlightedMeshes.push(child);
        }
    });
    
    // 高亮显示
    highlightedMeshes.forEach((child) => {
        // 保存原始材质，确保每次都能正确恢复
        child.userData.originalMaterial = child.material;
        
        // 根据编辑模式选择不同的高亮材质，编辑模式：（青色高亮）， 非编辑模式：(白色高亮)
        const highlightColor = isEditMode.value ? 0x00ffff : 0xffffff;
        
        // 替换为高亮材质
        child.material = new THREE.MeshBasicMaterial({
            color: highlightColor,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide
        });
    });
    
    // 保存需要高亮的mesh，以便后续恢复
    group.userData.highlightedMeshes = highlightedMeshes;
    
    selectedMesh = group;

    // 根据设备类型显示对应面板
    const equipmentType = group.name;
    
    // 同步设备属性值到equipmentInstance
    if (equipmentInstance) {
        // 根据不同设备类型，同步属性值
        switch (equipmentType) {
            case 'textPrompt':
                if (equipmentInstance.options) {
                    equipmentInstance.options.fontSize = equipmentInstance.options.fontSize || 24;
                }
                break;
            case 'singleDeepShelf':
            case 'ASRSShelf':
                if (equipmentInstance.params) {
                    equipmentInstance.params.shelvesColumn = equipmentInstance.params.shelvesColumn || 1;
                    equipmentInstance.params.shelvesDepth = equipmentInstance.params.shelvesDepth || 1;
                    equipmentInstance.params.aisleInterval = equipmentInstance.params.aisleInterval || 1;
                }
                equipmentInstance.singleDeepShelfAngle = equipmentInstance.singleDeepShelfAngle || 0;
                break;
            case 'rollerConveyor':
            case 'curvedRollerConveyor':
                equipmentInstance.liftTransferFlag = equipmentInstance.liftTransferFlag || false;
                equipmentInstance.liftTransferNum = equipmentInstance.liftTransferNum || 0;
                equipmentInstance.liftTransferSequence = equipmentInstance.liftTransferSequence || 0;
                break;
            case 'roboticArm':
                if (!equipmentInstance._axisAngles) {
                    equipmentInstance._axisAngles = {
                        J1AxisAngle: equipmentInstance.initialJ1AxisAngle || 0,
                        J2AxisAngle: equipmentInstance.initialJ2AxisAngle || 0,
                        J3AxisAngle: equipmentInstance.initialJ3AxisAngle || 0,
                        J4AxisAngle: equipmentInstance.initialJ4AxisAngle || 0,
                        J5AxisAngle: equipmentInstance.initialJ5AxisAngle || 0,
                        J6AxisAngle: equipmentInstance.initialJ6AxisAngle || 0
                    };
                }
                break;
        }
    }
    
    // 如果处于编辑模式，显示设备参数窗口
    if (isEditMode.value && equipmentInstance) {
        // 打开设备信息窗口
        if (typeof window !== 'undefined' && window.openEquipmentInfoWindow) {
            window.openEquipmentInfoWindow(equipmentInstance);
        }
    }
    
    // 绘制连接线（如果是机械臂）
    if (equipmentInstance && equipmentInstance.constructor.name === 'RoboticArm') {
        drawConnectionLines();
    }
}

// 清除连接线
function clearConnectionLines() {
    connectionLines.forEach(line => {
        if (line && line.parent) {
            line.parent.remove(line);
        }
    });
    connectionLines = [];
}

// 绘制连接线
function drawConnectionLines() {
    // 清除之前的连接线
    clearConnectionLines();
    
    // 检查是否选择了机械臂
    if (!currentEquipment || currentEquipment.constructor.name !== 'RoboticArm') {
        return;
    }
    
    // 获取机械臂位置
    const roboticArmPosition = new THREE.Vector3();
    if (currentEquipment.group) {
        currentEquipment.group.updateMatrixWorld();
        currentEquipment.group.getWorldPosition(roboticArmPosition);
    }
    
    // 获取所有绑定的托盘
    const boundPallets = currentEquipment.getBoundPallets();
    
    // 为每个绑定的托盘绘制连接线
    boundPallets.forEach(palletData => {
        const pallet = palletData.pallet;
        if (pallet && pallet.group) {
            // 获取托盘位置
            const palletPosition = new THREE.Vector3();
            pallet.group.updateMatrixWorld();
            pallet.group.getWorldPosition(palletPosition);
            
            // 创建线段几何体
            const geometry = new THREE.BufferGeometry().setFromPoints([roboticArmPosition, palletPosition]);
            
            // 创建材质
            const material = new THREE.LineBasicMaterial({ 
                color: 0xff0000, 
                linewidth: 2,
                transparent: true,
                opacity: 0.7
            });
            
            // 创建线段
            const line = new THREE.Line(geometry, material);
            
            // 添加托盘ID到线段的userData
            line.userData.palletId = palletData.id;
            line.userData.palletName = pallet.group.name || '未知托盘';
            line.userData.equipmentId = pallet.equipmentId;
            
            // 添加到场景
            scene.add(line);
            
            // 保存到连接线数组
            connectionLines.push(line);
        }
    });
}

// 清除高光效果显示
function clearSelection() {
    // 清除单选设备
    if (selectedMesh) {
        selectedMesh._isSelected = false;
        
        // 修复：确保所有高亮mesh都能被正确恢复
        const highlightedMeshes = selectedMesh.userData.highlightedMeshes || [];
        highlightedMeshes.forEach((child) => {
            if (child.isMesh && child.userData.originalMaterial) {
                // 恢复原始材质
                child.material = child.userData.originalMaterial;
                // 清除原始材质引用，确保下次高亮时能正确保存
                delete child.userData.originalMaterial;
            }
        });
        
        // 清除高亮记录
        delete selectedMesh.userData.highlightedMeshes;
    }
    selectedMesh = null;
    
    // 清除多选列表中的所有设备高亮
    selectedMeshes.forEach(mesh => {
        if (mesh) {
            mesh._isSelected = false;
            const highlightedMeshes = mesh.userData.highlightedMeshes || [];
            highlightedMeshes.forEach((child) => {
                if (child.isMesh && child.userData.originalMaterial) {
                    child.material = child.userData.originalMaterial;
                    delete child.userData.originalMaterial;
                }
            });
            delete mesh.userData.highlightedMeshes;
        }
    });
    selectedMeshes = [];
    currentEquipment = null;
    
    // 清除连接线
    clearConnectionLines();
}

// 切换多选状态
function toggleMultiSelect(group) {
    // 查找设备组
    let targetGroup = group;
    while (targetGroup && !targetGroup.name) {
        targetGroup = targetGroup.parent;
    }
    
    if (!targetGroup) return false;
    
    // 检查是否已经在多选列表中
    const existingIndex = selectedMeshes.findIndex(mesh => mesh === targetGroup);
    
    if (existingIndex >= 0) {
        // 已选中，取消选择
        const mesh = selectedMeshes[existingIndex];
        mesh._isSelected = false;
        const highlightedMeshes = mesh.userData.highlightedMeshes || [];
        highlightedMeshes.forEach((child) => {
            if (child.isMesh && child.userData.originalMaterial) {
                child.material = child.userData.originalMaterial;
                delete child.userData.originalMaterial;
            }
        });
        delete mesh.userData.highlightedMeshes;
        selectedMeshes.splice(existingIndex, 1);
        
        // 触发重新渲染
        if (renderer) {
            renderer.render(scene, camera);
        }
        return true;
    } else {
        // 未选中，添加到多选列表
        const equipmentInstance = targetGroup.__equipmentInstance;
        
        // 高亮显示
        let highlightedMeshes = [];
        targetGroup.traverse((child) => {
            if (child.isMesh) {
                highlightedMeshes.push(child);
            }
        });
        
        highlightedMeshes.forEach((child) => {
            child.userData.originalMaterial = child.material;
            const highlightColor = isEditMode.value ? 0x00ffff : 0xffffff;
            child.material = new THREE.MeshBasicMaterial({
                color: highlightColor,
                transparent: true,
                opacity: 0.3,
                side: THREE.DoubleSide
            });
        });
        
        targetGroup.userData.highlightedMeshes = highlightedMeshes;
        targetGroup._isSelected = true;
        selectedMeshes.push(targetGroup);
        
        // 触发重新渲染
        if (renderer) {
            renderer.render(scene, camera);
        }
        return true;
    }
}

// 删除多选设备
function deleteSelectedMeshes() {
    if (selectedMeshes.length === 0) return;
    
    // 删除所有多选的设备
    selectedMeshes.forEach(mesh => {
        if (mesh && mesh.parent) {
            try {
                // 移除设备
                mesh.parent.remove(mesh);
                
                // 从draggableObjects中移除
                const index = draggableObjects.indexOf(mesh);
                if (index > -1) {
                    draggableObjects.splice(index, 1);
                }
                
                // 清理拖拽控制器
                if (dragControls) {
                    dragControls.dispose();
                }
                dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
                dragControls.transformGroup = true;

                // 限制拖拽只在 x-z 平面
                dragControls.addEventListener('dragstart', function(event) {
                    // 保存物体的初始 y 坐标
                    event.object.userData.initialY = event.object.position.y;
                });
                
                dragControls.addEventListener('drag', function(event) {
                    // 保持 y 坐标不变
                    if (event.object.userData.initialY !== undefined) {
                        event.object.position.y = event.object.userData.initialY;
                    }
                });

                dragControls.enabled = !view.lock;
                
                // 清理动画
                if (mesh.__equipmentInstance && mesh.__equipmentInstance.stopAnimation) {
                    mesh.__equipmentInstance.stopAnimation();
                }
            } catch (error) {
                console.error('删除设备失败:', error);
            }
        }
    });
    
    // 清空多选列表
    selectedMeshes = [];
    currentEquipment = null;
}

// 删除当前选中的单个设备
function deleteSelectedEquipment(group) {
    if (!group) return;
    
    try {
        // 移除设备
        if (group.parent) {
            group.parent.remove(group);
        }
        
        // 从draggableObjects中移除
        const index = draggableObjects.indexOf(group);
        if (index > -1) {
            draggableObjects.splice(index, 1);
        }
        
        // 清理拖拽控制器
        if (dragControls) {
            dragControls.dispose();
        }
        dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
        dragControls.transformGroup = true;

        // 限制拖拽只在 x-z 平面
        dragControls.addEventListener('dragstart', function(event) {
            event.object.userData.initialY = event.object.position.y;
        });
        
        dragControls.addEventListener('drag', function(event) {
            if (event.object.userData.initialY !== undefined) {
                event.object.position.y = event.object.userData.initialY;
            }
        });

        dragControls.enabled = !view.lock;
        
        // 清理动画
        if (group.__equipmentInstance && group.__equipmentInstance.stopAnimation) {
            group.__equipmentInstance.stopAnimation();
        }

        // 如果是输送线，从连接管理器中移除
        if (conveyorLinker && group.__equipmentInstance &&
            (group.__equipmentInstance instanceof RollerConveyor ||
             group.__equipmentInstance instanceof CurvedRollerConveyor)) {
            conveyorLinker.removeConveyor(group.__equipmentInstance);
        }
        
        // 清理与该货架相关的文字提示
        scene.traverse((child) => {
            if (child.name === 'textPrompt' && child.__locationId) {
                const locationId = group.__locationId;
                if (child.__locationId === locationId) {
                    scene.remove(child);
                }
            }
        });
        
        currentEquipment = null;
        
    } catch (error) {
        console.error('删除设备失败:', error);
    }
}

// 一键删除场景中所有添加的物体
function clearAllEquipment() {
    if (!scene) return;
    
    // 获取需要删除的对象列表（从后往前遍历，避免索引问题）
    const toRemove = [];
    for (let i = scene.children.length - 1; i >= 0; i--) {
        const child = scene.children[i];
        
        // 跳过需要保留的元素（灯光、辅助线等）
        if (child.isLight) continue;
        if (child.isHelper) continue;
        if (child.type === 'GridHelper') continue;
        if (child.type === 'AxesHelper') continue;
        
        // 跳过地面
        if (child.name === 'ground' || child.userData.isGround) continue;
        
        toRemove.push(child);
    }
    
    // 删除所有设备
    toRemove.forEach(child => {
        try {
            // 清理动画
            if (child.__equipmentInstance && child.__equipmentInstance.stopAnimation) {
                child.__equipmentInstance.stopAnimation();
            }
            
            // 清理几何体和材质
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(material => material.dispose());
                } else {
                    child.material.dispose();
                }
            }
            
            // 从场景移除
            scene.remove(child);
            
            // 从draggableObjects中移除
            const index = draggableObjects.indexOf(child);
            if (index > -1) {
                draggableObjects.splice(index, 1);
            }
        } catch (error) {
            console.error('删除物体失败:', error);
        }
    });
    
    // 重建拖拽控制器
    if (dragControls) {
        dragControls.dispose();
    }
    dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
    dragControls.transformGroup = true;
    dragControls.enabled = !view.lock;
    
    // 限制拖拽只在 x-z 平面
    dragControls.addEventListener('dragstart', function(event) {
        event.object.userData.initialY = event.object.position.y;
    });
    dragControls.addEventListener('drag', function(event) {
        if (event.object.userData.initialY !== undefined) {
            event.object.position.y = event.object.userData.initialY;
        }
    });
    
    // 注销所有注册的货架
    unregisterAllShelves();
    
    // 清空选中状态
    currentEquipment = null;
    selectedMeshes = [];
    
    showMessage('已清除所有设备', 'success');
}

// 灯光控制函数
const updateLightSettings = () => {
    if (utils && utils.updateLights) {
        utils.updateLights(environment.lights);
    }
};

function openBox() {
    saveSceneDialog.visible = true;
}

function setSaveSceneDefaultName(name) {
    saveSceneDialog.inputValue = name;
}

function handleSaveSceneConfirm(value) {
    saveSceneDialog.visible = false;
    saveScene(value);
    showMessage('正在保存...', 'success');
}

function handleSaveSceneCancel() {
    saveSceneDialog.visible = false;
    showMessage('取消保存', 'info');
}

function handleTextPromptConfirm(value) {
    textPromptDialog.visible = false;
    if (value && pendingTextPromptPosition) {
        // 创建文本提示实例
        let textEquipment = new TextPrompt(value, scene);
        
        // 移除自动添加到场景的代码，由这里统一处理
        if (textEquipment.group.parent) {
            textEquipment.group.parent.remove(textEquipment.group);
        }
        
        textEquipment.group.position.copy(pendingTextPromptPosition);

        // 添加到场景
        scene.add(textEquipment.group);

        // 将设备实例绑定到group上
        textEquipment.group.__equipmentInstance = textEquipment;

        // 更新可拖拽对象列表
        draggableObjects.push(textEquipment.group);

        // 重新初始化 DragControls
        if (dragControls) {
            dragControls.dispose();
        }
        dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
        dragControls.transformGroup = true;

        // 限制拖拽只在 x-z 平面
        dragControls.addEventListener('dragstart', function(event) {
            // 保存物体的初始 y 坐标
            event.object.userData.initialY = event.object.position.y;
        });
        
        dragControls.addEventListener('drag', function(event) {
            // 保持 y 坐标不变
            if (event.object.userData.initialY !== undefined) {
                event.object.position.y = event.object.userData.initialY;
            }
        });

        dragControls.enabled = !view.lock;
        
        // 保存当前设备实例，用于后续键盘控制
        currentEquipment = textEquipment;
        showMessage('文本提示添加成功', 'success');
    }
    pendingTextPromptPosition = null;
}

function handleTextPromptCancel() {
    textPromptDialog.visible = false;
    pendingTextPromptPosition = null;
    showMessage('已取消添加文本提示', 'info');
}

// 保存场景
function saveScene(fileName = 'scene.json') {
    try {
        const sceneData = {
            backgroundColor: scene.background ? scene.background.getHex() : 0x000000, // 保存场景背景颜色
            camera: {
                position: camera.position.toArray(),
                rotation: [camera.rotation.x, camera.rotation.y, camera.rotation.z],
                fov: camera.fov,
                near: camera.near,
                far: camera.far,
            },
            lights: [], // 保存光源
            axes: [],
            ground: {
                color: utils.ground.material.color.getHex(), // 保存地面颜色
                size: {
                    width: utils.ground.userData.originalWidth,
                    height: utils.ground.userData.originalHeight,
                },
            },
            grid: [],
            equipmentList: [], // 保存场景中的所有设备
            physics: null, // 保存物理引擎状态
            allRoute: [], // 保存所有路线
        };

        // 保存物理引擎状态
        if (physics) {
            const physicsData = {
                // 物理世界设置
                gravity: physics.getGravity().toArray(),
                timeStep: physics.getTimeStep(),
                bodies: [],
                constraints: []
            };

            // 保存所有物理体
            physics.bodies.forEach((body, bodyId) => {
                // 获取对应的Three.js对象
                const threeObject = physics.getThreeObjectFromBody(body);
                
                // 只保存与Three.js对象关联的物理体
                if (threeObject) {
                    const bodyData = {
                        id: bodyId,
                        position: body.position.toArray(),
                        quaternion: body.quaternion.toArray(),
                        velocity: body.velocity.toArray(),
                        angularVelocity: body.angularVelocity.toArray(),
                        mass: body.mass,
                        type: body.type,
                        // 物理属性
                        friction: body.friction,
                        restitution: body.restitution,
                        linearDamping: body.linearDamping,
                        angularDamping: body.angularDamping,
                        // 关联的Three.js对象信息（用于恢复）
                        threeObject: {
                            name: threeObject.name,
                            uuid: threeObject.uuid
                        }
                    };
                    
                    physicsData.bodies.push(bodyData);
                }
            });

            // 保存所有约束
            physics.constraints.forEach((constraint, constraintId) => {
                const constraintData = {
                    id: constraintId,
                    type: constraint.type,
                    // 约束属性（根据约束类型可能需要调整）
                    bodyA: constraint.bodyA ? constraint.bodyA.id : null,
                    bodyB: constraint.bodyB ? constraint.bodyB.id : null,
                    // 其他约束参数
                    pivotA: constraint.pivotA ? constraint.pivotA.toArray() : null,
                    pivotB: constraint.pivotB ? constraint.pivotB.toArray() : null,
                    axisA: constraint.axisA ? constraint.axisA.toArray() : null,
                    axisB: constraint.axisB ? constraint.axisB.toArray() : null,
                    angle: constraint.angle,
                    maxForce: constraint.maxForce,
                    collideConnected: constraint.collideConnected
                };
                
                physicsData.constraints.push(constraintData);
            });

            sceneData.physics = physicsData;
        }

        // 保存坐标轴
        if (utils.axesHelper !== null) {
            sceneData.axes.push({ size: utils.axesHelper.userData.originalSize });
        }

        // 保存地面网格
        if (utils.gridHelper !== null) {
            sceneData.grid.push({
                size: utils.gridHelper.userData.originalSize,
                divisions: utils.gridHelper.userData.originalDivisions,
                color1: utils.gridHelper.userData.color1,
                color2: utils.gridHelper.userData.color2,
            })
        }

        // 保存所有路线
        if (allRoute.value.length > 0) {
            sceneData.allRoute = [...allRoute.value];
        }

        // 保存光源
        scene.children.forEach((child) => {
            if (child.isLight) {
                sceneData.lights.push({
                    type: child.type,
                    color: child.color.getHex(),
                    intensity: child.intensity,
                    position: child.position.toArray(),
                });
            }
        });

        // 保存设备
        scene.children.forEach((child) => {
            if (child.isGroup) {
                const serializer = EQUIPMENT_SERIALIZERS[child.name];

                if (!serializer) {
                    console.warn("Unknown equipment type:", child.name);
                    return;
                }

                const equipmentInstance = child.__equipmentInstance;
                if (!equipmentInstance) {
                    console.warn("取回实例失败:", child.name);
                    return;
                }

                // 1. 基础结构
                const equipmentData = {
                    equipmentId: equipmentInstance?.equipmentId,
                    equipmentName: equipmentInstance?.equipmentName,
                    equipmentType: equipmentInstance?.equipmentType,
                    aisleNo: equipmentInstance?.aisleNo,
                    disChargePosition: equipmentInstance?.disChargePosition,
                    pickUpPosition: equipmentInstance?.pickUpPosition,
                    bindedEquipmentId: equipmentInstance?.bindedEquipmentId,
                    type: child.name,
                    position: child.position.toArray(),
                    rotation: [child.rotation.x, child.rotation.y, child.rotation.z],
                    scale: child.scale.toArray(),
                };

                // 2. 自动提取 parameters
                equipmentData.parameters = {};
                serializer.paramKeys.forEach(key => {
                    if (child.userData[key] !== undefined) {
                        equipmentData.parameters[key] = child.userData[key];
                    }
                });

                // 3. 执行特殊处理（如果存在）
                if (serializer.extraData) {
                    Object.assign(equipmentData, serializer.extraData(child));
                }

                // 4. 保存机械臂绑定的托盘关系
                if (child.name === 'roboticArm' && equipmentInstance.getBoundPallets) {
                    const boundPallets = equipmentInstance.getBoundPallets();
                    if (boundPallets.length > 0) {
                        equipmentData.boundPallets = boundPallets.map(palletData => {
                            return {
                                id: palletData.id,
                                palletEquipmentId: palletData.pallet.equipmentId
                            };
                        });
                    }
                }

                // 5. 添加到列表
                sceneData.equipmentList.push(equipmentData);

            }
        })

        // 导出为 JSON 文件
        const blob = new Blob([JSON.stringify(sceneData)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
    } catch (error) {
        console.warn(error);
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
    reader.onload = async (event) => {
        // 清理旧场景
        // 清空draggableObjects数组
        draggableObjects.length = 0;
        
        // 清理拖拽控制器
        if (dragControls) {
            dragControls.dispose();
            dragControls = null;
        }
        
        // 清理动画管理器
        try {
            import('../../three/manger/animationManager').then(module => {
                const animationManager = module.default;
                if (animationManager) {
                    animationManager.stopAllAnimations();
                }
            });
        } catch (error) {
            console.log('清理动画管理器时出错:', error);
        }
        
        // 清理容器管理器中的所有容器
        clearAllContainers();

        // 检查是否处于单独查看模式，如果是则退出
        if (isViewAloneMode.value) {
            restoreNormalView();
        }

        // 卸载所有货架
        unregisterAllShelves();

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
            // utils.changeGridDivisions(sceneData.grid[0].size);
            utils.changeGridSize(sceneData.grid[0].size, sceneData.grid[0].divisions);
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
        
        // 加载物理引擎状态
        if (sceneData.physics && physics) {
            try {
                // 设置物理世界参数
                physics.world.gravity.set(...sceneData.physics.gravity);
                physics.timeStep = sceneData.physics.timeStep;
                
                // 等待设备完全加载后再恢复物理体状态
                setTimeout(() => {
                    // 存储Three.js对象的UUID到对象的映射
                    const uuidToThreeObject = new Map();
                    const nameToThreeObjects = new Map();
                    
                    // 递归遍历场景中的所有对象，建立UUID和名称映射
                    function buildObjectMaps(obj) {
                        if (obj.uuid) {
                            uuidToThreeObject.set(obj.uuid, obj);
                        }
                        
                        if (obj.name) {
                            if (!nameToThreeObjects.has(obj.name)) {
                                nameToThreeObjects.set(obj.name, []);
                            }
                            nameToThreeObjects.get(obj.name).push(obj);
                        }
                        
                        if (obj.children) {
                            obj.children.forEach(child => buildObjectMaps(child));
                        }
                    }
                    
                    buildObjectMaps(scene);
                    
                    // 恢复所有物理体状态
                    sceneData.physics.bodies.forEach(bodyData => {
                        let threeObject = null;
                        
                        // 首先尝试通过UUID查找对象
                        if (bodyData.threeObject && bodyData.threeObject.uuid) {
                            threeObject = uuidToThreeObject.get(bodyData.threeObject.uuid);
                        }
                        
                        // 如果UUID查找失败，尝试通过名称查找
                        if (!threeObject && bodyData.threeObject && bodyData.threeObject.name) {
                            const objects = nameToThreeObjects.get(bodyData.threeObject.name);
                            if (objects && objects.length > 0) {
                                // 如果有多个同名对象，选择第一个
                                threeObject = objects[0];
                            }
                        }
                        
                        // 如果找到对应的Three.js对象，恢复物理体状态
                        if (threeObject) {
                            // 检查是否已经有物理体与该对象关联
                            const existingBody = physics.threeObjectToBody.get(threeObject);
                            if (existingBody) {
                                // 恢复物理体状态
                                existingBody.position.set(...bodyData.position);
                                existingBody.quaternion.set(...bodyData.quaternion);
                                existingBody.velocity.set(...bodyData.velocity);
                                existingBody.angularVelocity.set(...bodyData.angularVelocity);
                                
                                // 恢复物理属性
                                existingBody.mass = bodyData.mass;
                                existingBody.type = bodyData.type;
                                existingBody.friction = bodyData.friction;
                                existingBody.restitution = bodyData.restitution;
                                existingBody.linearDamping = bodyData.linearDamping;
                                existingBody.angularDamping = bodyData.angularDamping;
                                
                                // 同步物理体到Three.js对象
                                physics.syncBodyToThree(existingBody, threeObject);
                            }
                        }
                    });
                    
                    // 恢复所有约束（如果需要的话）
                    // 注意：约束的恢复可能需要更复杂的逻辑，因为需要找到对应的bodyA和bodyB
                    if (sceneData.physics.constraints) {
                        sceneData.physics.constraints.forEach(constraintData => {
                            // 这里可以根据需要实现约束的恢复逻辑
                            // 由于约束的恢复比较复杂，需要找到对应的bodyA和bodyB
                            // 可以根据约束数据中的bodyA和bodyB的id或其他标识来查找
                            console.log('Constraint data:', constraintData);
                        });
                    }
                    
                }, 100); // 延迟100ms确保设备完全加载
                
            } catch (error) {
                console.error('加载物理引擎状态失败:', error);
            }
        }

        // 加载所有路线
        if (Array.isArray(sceneData.allRoute) && sceneData.allRoute.length > 0) {
           allRoute.value = [...sceneData.allRoute];
        }

        // 显示进度条
        loading.value.show = true;
        loading.value.progress = 0;
        loading.value.text = '正在加载设备...';
        
        // 递归加载设备，添加进度回调
        await utils.loadShelfFromJSON(physics, scene, sceneData.equipmentList, draggableObjects, (progress) => {
            loading.value.progress = Math.round(progress);
            loading.value.text = '正在加载设备...';
        });

        // 重新初始化dragControls
        if (dragControls) {
            dragControls.dispose();
        }
        dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
        dragControls.transformGroup = true;

        // 限制拖拽只在 x-z 平面
        dragControls.addEventListener('dragstart', function(event) {
            // 保存物体的初始 y 坐标
            event.object.userData.initialY = event.object.position.y;
        });
        
        dragControls.addEventListener('drag', function(event) {
            // 保持 y 坐标不变
            if (event.object.userData.initialY !== undefined) {
                event.object.position.y = event.object.userData.initialY;
            }
        });

        if (dragControls) {
            dragControls.enabled = !view.lock;
        }

        // 恢复机械臂和托盘之间的绑定关系
        setTimeout(() => {
            // 存储所有设备的equipmentId到对象的映射
            const equipmentIdToEquipment = new Map();
            
            // 递归遍历场景中的所有对象，建立equipmentId和设备实例的映射
            function buildEquipmentMap(obj) {
                if (obj.__equipmentInstance) {
                    if (obj.__equipmentInstance.equipmentId) {
                        equipmentIdToEquipment.set(obj.__equipmentInstance.equipmentId, obj.__equipmentInstance);
                    }
                }
                
                if (obj.children) {
                    obj.children.forEach(child => buildEquipmentMap(child));
                }
            }
            
            buildEquipmentMap(scene);
            
            // 遍历所有设备数据，恢复绑定关系
            sceneData.equipmentList.forEach(equipmentData => {
                if (equipmentData.type === 'roboticArm' && equipmentData.boundPallets) {
                    // 找到对应的机械臂实例
                    const roboticArm = equipmentIdToEquipment.get(equipmentData.equipmentId);
                    
                    if (roboticArm) {
                        // 遍历绑定的托盘
                        equipmentData.boundPallets.forEach(boundPallet => {
                            // 找到对应的托盘实例
                            const pallet = equipmentIdToEquipment.get(boundPallet.palletEquipmentId);
                            
                            if (pallet && pallet.constructor.name === 'Pallet') {
                                // 重新绑定托盘
                                roboticArm.bindPallet(pallet);
                            }
                        });
                    }
                }
            });
            
        }, 200); // 延迟200ms确保设备完全加载

        // 加载完成
        loading.value.show = false;
        showMessage('场景加载成功！', 'success');
        
        // 确保selectedScene被设置，以便在编辑模式下也能显示场景下拉框
        if (!selectedScene.value && sceneFiles.value.length > 0) {
            // 如果没有选中的场景，尝试匹配当前加载的文件名
            const currentFileName = file.name;
            const matchedScene = sceneFiles.value.find(scene => scene.path === currentFileName);
            if (matchedScene) {
                selectedScene.value = matchedScene.path;
            }
        }
    };
    reader.readAsText(file);
}

// 启动点位拾取调试工具
function enablePointPickerDebug() {
    if (!renderer || !camera) {
        console.error('Renderer or Camera not initialized.');
        return;
    }

    const canvas = document.getElementById('c');
    if (!pointPickerDebug.displayElement) {
        pointPickerDebug.displayElement = document.createElement('div');
        pointPickerDebug.displayElement.style.position = 'absolute';
        pointPickerDebug.displayElement.style.top = '10px';
        pointPickerDebug.displayElement.style.left = '10px';
        pointPickerDebug.displayElement.style.padding = '5px 10px';
        pointPickerDebug.displayElement.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
        pointPickerDebug.displayElement.style.color = '#ffffff';
        pointPickerDebug.displayElement.style.borderRadius = '4px';
        pointPickerDebug.displayElement.style.fontFamily = 'monospace';
        pointPickerDebug.displayElement.style.fontSize = '14px';
        pointPickerDebug.displayElement.style.zIndex = '1000';
        pointPickerDebug.displayElement.style.pointerEvents = 'none';
        canvas.parentElement.appendChild(pointPickerDebug.displayElement);
    }

    pointPickerDebug.mouseMoveListener = (event) => {
        const { raycaster } = calculateMouseRay(event, camera, renderer);

        // 射线检测所有对象（包括设备、地面等）
        // 如果你只想检测特定对象，可以把 scene.children 替换为你的目标数组
        const intersects = raycaster.intersectObjects(scene.children, true);

        if (intersects.length > 0) {
            const point = intersects[0].point; // 第一个交点的世界坐标
            pointPickerDebug.displayElement.textContent = `X: ${point.x.toFixed(2)}, Y: ${point.y.toFixed(2)}, Z: ${point.z.toFixed(2)} (On: ${intersects[0].object.name || 'Unnamed'})`;
        } else {
            // 如果没有交点，退回到固定距离方案
            const fallbackDistance = 10;
            const fallbackPoint = new THREE.Vector3();
            raycaster.ray.at(fallbackDistance, fallbackPoint);
            pointPickerDebug.displayElement.textContent = `X: ${fallbackPoint.x.toFixed(2)}, Y: ${fallbackPoint.y.toFixed(2)}, Z: ${fallbackPoint.z.toFixed(2)} (In Air)`;
        }
    };

    canvas.addEventListener('mousemove', pointPickerDebug.mouseMoveListener);
}

// 关闭点位拾取调试工具
function disablePointPickerDebug() {
    const canvas = document.getElementById('c');

    // 1. 移除鼠标移动监听器
    if (pointPickerDebug.mouseMoveListener && canvas) {
        canvas.removeEventListener('mousemove', pointPickerDebug.mouseMoveListener);
        pointPickerDebug.mouseMoveListener = null; // 清空引用
    }

    // 2. 移除或隐藏显示元素
    if (pointPickerDebug.displayElement) {
        if (pointPickerDebug.displayElement.parentElement) {
            pointPickerDebug.displayElement.remove(); // 从 DOM 中彻底移除
        }
        // --- 关键修复：将 displayElement 设置为 null ---
        pointPickerDebug.displayElement = null;
    }
}

function lockView() {
    let message = !view.lock ? '视角已锁定，禁用轨道控制器，启用拖拽物体' : '视角已解锁，启用轨道控制器，禁用拖拽物体';
    showMessage(message, 'info');
    // 启用轨道控制器
    renderer.stopOrbitControls(view.lock);

    // 启用/禁用拖拽控制
    if (dragControls) {
        dragControls.enabled = !view.lock;
    }
}

// 全屏变化时调整大小
function handleFullscreenChange() {
    const demoCanvas = document.querySelector('.demo-canvas');
    const canvasContainer = document.querySelector('.canvas-container');
    if (demoCanvas && canvasContainer) {
        // 强制填满父容器
        demoCanvas.style.width = '100%';
        demoCanvas.style.height = '100%';
        // 延迟执行确保全屏过渡完成
        setTimeout(() => {
            if (renderer) {
                renderer.handleResize();
            }
        }, 100);
    }
}

onMounted(() => {
    // 监听全屏变化事件
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    // 定义场景加载函数
    const loadSceneFromJsonFiles = async () => {
        try {
            // 使用Vite的import.meta.glob动态导入src目录下的所有JSON文件
            const jsonModules = import.meta.glob('../../*.json', { eager: true });
            
            // 遍历所有导入的JSON文件
            for (const [path, module] of Object.entries(jsonModules)) {
                // console.log(`Found JSON file: ${path}`);
                
                // 将JSON内容转换为File对象
                const jsonContent = JSON.stringify(module.default);
                const blob = new Blob([jsonContent], { type: 'application/json' });
                const fileName = path.split('/').pop(); // 获取文件名
                const file = new File([blob], fileName, { type: 'application/json' });
                
                // 检查是否处于编辑模式（直接从utils获取，确保最新状态）
                let currentEditMode = isEditMode.value;
                // 额外检查utils实例的编辑模式状态，确保准确性
                if (typeof window !== 'undefined' && window.utils) {
                    currentEditMode = window.utils.getEditMode();
                    // 更新本地状态
                    isEditMode.value = currentEditMode;
                }
                                
                // 检查是否处于编辑模式
                if (currentEditMode) {
                    // 显示确认对话框
                    confirmDialog.title = '提示';
                    confirmDialog.message = '由于当前处于编辑模式，是否继续加载历史场景？';
                    confirmDialog.callback = (confirmed) => {
                        if (confirmed) {
                            // 设置selectedScene，确保场景下拉框显示
                            selectedScene.value = fileName;
                            loadScene(file);
                        } else {
                            console.log('User canceled, not loading scene');
                        }
                    };
                    confirmDialog.visible = true;
                } else {
                    // 设置selectedScene，确保场景下拉框显示
                    selectedScene.value = fileName;
                    loadScene(file);
                }
                break; // 只加载第一个找到的JSON文件
            }
        } catch (error) {
            console.log('No JSON files found in src directory or error loading files:', error);
        }
    };

    // 初始化物理引擎
    physics = markRaw(new Physics({
        gravity: new THREE.Vector3(0, -9.82, 0),
        timeStep: 1/60
    }));

    // 初始化 Three.js 场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(environment.groundColor);// 蓝色背景

    const cm = new ContainerManager(scene, physics);
    setContainerManager(cm);
    
    // 设置全局场景和路由
    setScene(scene);
    setAllRoute(allRoute.value);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(10, 10, 10);
    camera.lookAt(0, 0, 0);

    renderer = new Renderer(scene, camera, 10);

    // 创建性能监控实例
    performanceMonitor.value = new PerformanceMonitor(renderer);

    utils = new Utils({
        scene,
        camera,
        renderer,
    })

    // 将ContainerManager实例传递给utils
    if (utils.setContainerManager) {
        utils.setContainerManager(cm);
    }

    // 将utils实例引用设置到renderer中，以便动画循环中调用第一人称控制器更新
    renderer.setUtils(utils)
    
    // 将utils实例暴露到window对象上，便于其他组件访问
    if (typeof window !== 'undefined') {
        window.utils = utils;
    }

    // 初始化输送线连接管理器
    conveyorLinker = new ConveyorLinker(scene, (newConveyor, sourceConveyor, endpointType) => {
        try {
            if (newConveyor && newConveyor.group) {
                newConveyor.group.__equipmentInstance = newConveyor;
                draggableObjects.push(newConveyor.group);

                if (dragControls) {
                    dragControls.dispose();
                }
                dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
                dragControls.transformGroup = true;

                dragControls.addEventListener('dragstart', function(event) {
                    event.object.userData.initialY = event.object.position.y;
                });

                dragControls.addEventListener('drag', function(event) {
                    if (event.object.userData.initialY !== undefined) {
                        event.object.position.y = event.object.userData.initialY;
                    }
                });

                dragControls.enabled = !view.lock;

                showMessage('成功创建输送线连接', 'success');
            }
        } catch (e) {
            console.error('Error in conveyorLinker callback:', e);
        }
    }, (deletedConveyor) => {
        try {
            if (deletedConveyor && deletedConveyor.group) {
                const index = draggableObjects.indexOf(deletedConveyor.group);
                if (index > -1) {
                    draggableObjects.splice(index, 1);
                }
                if (dragControls) {
                    dragControls.dispose();
                }
                dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
                dragControls.transformGroup = true;

                dragControls.addEventListener('dragstart', function(event) {
                    event.object.userData.initialY = event.object.position.y;
                });

                dragControls.addEventListener('drag', function(event) {
                    if (event.object.userData.initialY !== undefined) {
                        event.object.position.y = event.object.userData.initialY;
                    }
                });

                dragControls.enabled = !view.lock;
            }
        } catch (e) {
            console.error('Error in conveyorLinker delete callback:', e);
        }
    });

    // 暴露到 window 供外部调用
    if (typeof window !== 'undefined') {
        window.conveyorLinker = conveyorLinker;
    }
    
    // 创建屏幕空间坐标系UI
    function createCoordinateAxes() {
        // 移除旧的3D箭头（如果存在）
        if (coordinateAxes) {
            scene.remove(coordinateAxes);
            coordinateAxes = null;
        }
        
        // 移除旧的屏幕UI（如果存在）
        if (coordinateUI && coordinateUI.parentNode) {
            coordinateUI.parentNode.removeChild(coordinateUI);
            coordinateUI = null;
        }
        
        // 获取MonitorCanvas组件的容器元素
        const canvasContainer = document.querySelector('.canvas-container');
        if (!canvasContainer) {
            console.error('Canvas container not found');
            return;
        }
        
        // 创建屏幕空间UI元素
        coordinateUI = document.createElement('div');
        coordinateUI.style.position = 'absolute'; // 相对于容器定位
        coordinateUI.style.bottom = '20px';
        coordinateUI.style.left = '20px';
        coordinateUI.style.width = '120px';
        coordinateUI.style.height = '120px';
        coordinateUI.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
        coordinateUI.style.borderRadius = '8px';
        coordinateUI.style.padding = '10px';
        coordinateUI.style.display = 'flex';
        coordinateUI.style.flexDirection = 'column';
        coordinateUI.style.alignItems = 'center';
        coordinateUI.style.zIndex = '1000';
        coordinateUI.style.color = 'white';
        coordinateUI.style.fontFamily = 'Arial, sans-serif';
        coordinateUI.style.fontSize = '14px';
        coordinateUI.style.userSelect = 'none';
        
        // 创建箭头容器
        const arrowContainer = document.createElement('div');
        arrowContainer.style.position = 'relative';
        arrowContainer.style.width = '100px';
        arrowContainer.style.height = '100px';
        arrowContainer.style.marginTop = '5px';
        
        // 创建X轴箭头
        const xArrow = document.createElement('div');
        xArrow.id = 'x-axis-arrow'; // 添加ID便于选择
        xArrow.style.position = 'absolute';
        xArrow.style.bottom = '50px'; // 垂直居中
        xArrow.style.left = '50px'; // 水平居中
        xArrow.style.width = '40px'; // 缩短长度
        xArrow.style.height = '2px';
        xArrow.style.backgroundColor = '#ff0000';
        xArrow.style.transformOrigin = 'left center';
        
        // 创建X轴箭头头部
        const xArrowHead = document.createElement('div');
        xArrowHead.style.position = 'absolute';
        xArrowHead.style.bottom = '-4px';
        xArrowHead.style.right = '-8px';
        xArrowHead.style.width = '0';
        xArrowHead.style.height = '0';
        xArrowHead.style.borderTop = '5px solid transparent';
        xArrowHead.style.borderBottom = '5px solid transparent';
        xArrowHead.style.borderLeft = '8px solid #ff0000';
        xArrow.appendChild(xArrowHead);
        
        // 创建X轴标签
        const xLabel = document.createElement('div');
        xLabel.style.position = 'absolute';
        xLabel.style.bottom = '-15px';
        xLabel.style.right = '-15px';
        xLabel.style.color = '#ff0000';
        xLabel.style.fontWeight = 'bold';
        xLabel.textContent = 'X';
        xArrow.appendChild(xLabel);
        
        // 创建Z轴箭头（蓝色）
        const zArrow = document.createElement('div');
        zArrow.id = 'z-axis-arrow'; // 添加ID便于选择
        zArrow.style.position = 'absolute';
        zArrow.style.bottom = '50px'; // 垂直居中
        zArrow.style.left = '50px'; // 水平居中
        zArrow.style.width = '40px'; // 缩短长度
        zArrow.style.height = '2px';
        zArrow.style.backgroundColor = '#0000ff';
        zArrow.style.transformOrigin = 'left center';
        
        // 创建Z轴箭头头部
        const zArrowHead = document.createElement('div');
        zArrowHead.style.position = 'absolute';
        zArrowHead.style.bottom = '-4px'; // 与X轴箭头对齐
        zArrowHead.style.right = '-8px';
        zArrowHead.style.width = '0';
        zArrowHead.style.height = '0';
        zArrowHead.style.borderTop = '5px solid transparent'; // 与X轴箭头样式一致
        zArrowHead.style.borderBottom = '5px solid transparent';
        zArrowHead.style.borderLeft = '8px solid #0000ff'; // 指向箭头方向
        zArrow.appendChild(zArrowHead);
        
        // 创建Z轴标签
        const zLabel = document.createElement('div');
        zLabel.style.position = 'absolute';
        zLabel.style.bottom = '-15px'; // 与X轴标签对齐
        zLabel.style.right = '-15px';
        zLabel.style.color = '#0000ff';
        zLabel.style.fontWeight = 'bold';
        zLabel.textContent = 'Z';
        zArrow.appendChild(zLabel);
        
        // 添加箭头到容器
        arrowContainer.appendChild(xArrow);
        arrowContainer.appendChild(zArrow);
        
        // 添加到UI
        coordinateUI.appendChild(arrowContainer);
        
        // 添加到canvas容器中
        canvasContainer.appendChild(coordinateUI);
        
        // 默认隐藏
        coordinateUI.style.display = 'none';
        
        // 调整容器大小的函数
        function adjustSize() {
            const containerWidth = canvasContainer.clientWidth;
            const containerHeight = canvasContainer.clientHeight;
            
            // 计算合适的容器大小（基于容器尺寸的百分比）
            const size = Math.min(Math.min(containerWidth, containerHeight) * 0.2, 120); // 最大120px，最小为容器的20%
            
            coordinateUI.style.width = `${size}px`;
            coordinateUI.style.height = `${size}px`;
            
            // 调整箭头容器大小
            const arrowSize = size - 20; // 减去padding
            arrowContainer.style.width = `${arrowSize}px`;
            arrowContainer.style.height = `${arrowSize}px`;
            
            // 调整箭头位置和长度
            const arrowLength = arrowSize * 0.4;
            const arrowCenter = arrowSize * 0.5;
            
            xArrow.style.bottom = `${arrowCenter}px`;
            xArrow.style.left = `${arrowCenter}px`;
            xArrow.style.width = `${arrowLength}px`;
            
            zArrow.style.bottom = `${arrowCenter}px`;
            zArrow.style.left = `${arrowCenter}px`;
            zArrow.style.width = `${arrowLength}px`;
        }
        
        // 初始调整大小
        adjustSize();
        
        // 监听窗口大小变化
        window.addEventListener('resize', adjustSize);
        
        // 保存调整大小的函数，以便后续清理
        coordinateUI._adjustSize = adjustSize;
        
        // 监听相机变化，更新箭头方向
        function updateArrowDirections() {
            if (!coordinateUI || !camera || !renderer) return;
            
            // 定义3D场景中的参考点
            const origin = new THREE.Vector3(0, 0, 0); // 坐标系原点
            const xAxisPoint = new THREE.Vector3(1, 0, 0); // X轴正方向点
            const zAxisPoint = new THREE.Vector3(0, 0, 1); // Z轴正方向点
            
            // 将3D点转换为屏幕坐标
            function toScreenCoords(point) {
                const vector = point.clone();
                vector.project(camera);
                return {
                    x: (vector.x + 1) * window.innerWidth / 2,
                    y: (-vector.y + 1) * window.innerHeight / 2
                };
            }
            
            // 计算屏幕坐标
            const originScreen = toScreenCoords(origin);
            const xScreen = toScreenCoords(xAxisPoint);
            const zScreen = toScreenCoords(zAxisPoint);
            
            // 计算箭头方向角度
            function calculateAngle(from, to) {
                const deltaX = to.x - from.x;
                const deltaY = to.y - from.y;
                return Math.atan2(deltaY, deltaX) * (180 / Math.PI);
            }
            
            // 计算X轴和Z轴的屏幕方向角度
            const xAngle = calculateAngle(originScreen, xScreen);
            const zAngle = calculateAngle(originScreen, zScreen);
            
            // 更新箭头方向
            // 使用ID选择器确保准确选择
            const xArrowEl = arrowContainer.querySelector('#x-axis-arrow');
            const zArrowEl = arrowContainer.querySelector('#z-axis-arrow');
            
            if (xArrowEl && zArrowEl) {
                // X轴箭头：指向3D场景中的X轴正方向
                xArrowEl.style.transform = `rotate(${xAngle}deg)`;
                // Z轴箭头：指向3D场景中的Z轴正方向
                zArrowEl.style.transform = `rotate(${zAngle}deg)`;
            } else {
                console.error('Arrow elements not found:', {
                    xArrowEl: !!xArrowEl,
                    zArrowEl: !!zArrowEl,
                    containerChildren: arrowContainer.children.length
                });
            }
        }
        
        // 保存更新箭头方向的函数
        window.updateArrowDirections = updateArrowDirections;
    }
    
    // 创建坐标系箭头
    createCoordinateAxes();
    
    // 现在同步utils实例的编辑模式状态
    isEditMode.value = window.utils.getEditMode();
    // 监听编辑模式变化
    window.utils.onEditModeChange((mode) => {
        isEditMode.value = mode;
        // 根据编辑模式状态显示或隐藏坐标系UI
        if (coordinateUI) {
            coordinateUI.style.display = mode ? 'flex' : 'none';
        }
    });
    
    // 初始设置坐标系UI的可见性
    if (coordinateUI) {
        coordinateUI.style.display = isEditMode.value ? 'flex' : 'none';
    }
    
    // 调用异步函数加载场景
    loadSceneFromJsonFiles();

    // 加载场景文件列表
    loadSceneFiles();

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

    // 初始化 DragControls
    scene.children.forEach((child) => {
        if (child.isMesh && child !== utils.ground) {
            draggableObjects.push(child);
        }
    });

    dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
    dragControls.transformGroup = true;

    // 限制拖拽只在 x-z 平面
    dragControls.addEventListener('dragstart', function(event) {
        // 保存物体的初始 y 坐标
        event.object.userData.initialY = event.object.position.y;
    });
    
    dragControls.addEventListener('drag', function(event) {
        // 保持 y 坐标不变
        if (event.object.userData.initialY !== undefined) {
            event.object.position.y = event.object.userData.initialY;
        }
    });

    if (dragControls) {
        dragControls.enabled = !view.lock;
    }

    // 窗口大小变化处理
    handleResize = () => renderer.handleResize();
    window.addEventListener('resize', handleResize);

    // 添加ResizeObserver来监听容器大小变化，并添加防抖逻辑
    const container = document.querySelector('.canvas-container');
    let isResizing = false;
    if (container) {
        let resizeTimeout = null;
        resizeObserver = new ResizeObserver(() => {
            // 防止递归调用
            if (isResizing) return;
            isResizing = true;
            
            // 清除之前的定时器
            if (resizeTimeout) {
                clearTimeout(resizeTimeout);
            }
            // 设置新的定时器，100毫秒后执行调整
            resizeTimeout = setTimeout(() => {
                try {
                    renderer.handleResize();
                    // 确保相机始终看向场景中心
                    camera.lookAt(0, 0, 0);
                    // 调整箭头容器大小
                    if (coordinateUI && coordinateUI._adjustSize) {
                        coordinateUI._adjustSize();
                    }
                } finally {
                    isResizing = false;
                }
            }, 100);
        });
        resizeObserver.observe(container);
    }

    // 键盘事件监听
    window.addEventListener('keydown', handleKeyDown);

    // 鼠标点击事件监听
    renderer.domElement.addEventListener('click', onClick);

    // 鼠标移动事件监听（用于容器悬停高亮）
    renderer.domElement.addEventListener('mousemove', handleMouseMove);

    // 鼠标右键事件监听
    window.addEventListener('contextmenu', showContextMenu, false);

    // 渲染循环，传递性能监控实例和回调函数
    renderer.startAnimation(() => {
        // 更新箭头方向
        if (window.updateArrowDirections) {
            window.updateArrowDirections();
        } else {
            console.log('updateArrowDirections not found');
        }
        
        // 更新所有TextPrompt实例，使其跟随相机视角
        scene.traverse((object) => {
            if (object.__equipmentInstance && object.__equipmentInstance instanceof TextPrompt) {
                object.__equipmentInstance.update(camera);
            }
        });
    }, performanceMonitor.value);

    // 定期将性能数据存储到window.performanceData中
    performanceUpdateInterval = setInterval(() => {
        if (performanceMonitor.value) {
            // 确保window.performanceData对象存在
            if (!window.performanceData) {
                window.performanceData = {};
            }
            
            // 存储MonitorCanvas的性能数据
            window.performanceData['MonitorCanvas'] = {
                stats: performanceMonitor.value.getStats(),
                historyData: performanceMonitor.value.getHistory(),
                alerts: performanceMonitor.value.getAlerts()
            };
        }
    }, 1000); // 每秒更新一次

    // 监听自动旋转事件
    window.addEventListener('enableAutoRotate', (event) => {
        if (renderer) {
            const speed = event.detail?.speed || 2;
            renderer.setAutoRotate(true, speed);
        }
    });
    
    window.addEventListener('disableAutoRotate', () => {
        if (renderer) {
            renderer.setAutoRotate(false);
        }
    });

});

onUnmounted(() => {
    // 清理事件监听器
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', handleKeyDown);
    document.removeEventListener('fullscreenchange', handleFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    if (renderer?.domElement) {
        renderer.domElement.removeEventListener('click', onClick);
        renderer.domElement.removeEventListener('mousemove', handleMouseMove);
    }
    window.removeEventListener('contextmenu', showContextMenu, false);
    
    // 清理自动旋转事件监听器
    window.removeEventListener('enableAutoRotate', null);
    window.removeEventListener('disableAutoRotate', null);
    
    // 清理全局点击监听器
    if (globalClickListener) {
        document.removeEventListener('click', globalClickListener);
        globalClickListener = null;
    }
    
    // 清理ResizeObserver
    if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
    }
    
    // 清理定时器
    if (performanceUpdateInterval) {
        clearInterval(performanceUpdateInterval);
        performanceUpdateInterval = null;
    }
    
    // 清理点位拾取工具
    if (pointPickerDebug?.enabled) {
        disablePointPickerDebug();
    }
    if (pointPickerDebug) {
        pointPickerDebug.displayElement = null;
        pointPickerDebug.mouseMoveListener = null;
        pointPickerDebug.enabled = false;
    }
    
    // 清理屏幕空间UI
    if (coordinateUI && coordinateUI.parentNode) {
        // 移除窗口大小变化监听器
        window.removeEventListener('resize', coordinateUI._adjustSize);
        coordinateUI.parentNode.removeChild(coordinateUI);
        coordinateUI = null;
    }
    
    // 清理Three.js资源
    if (renderer) {
        // 停止动画循环
        renderer.stopAnimation();
        
        // 清理渲染器
        if (renderer.domElement && renderer.domElement.parentNode) {
            renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
        
        // 释放WebGL上下文
        if (renderer.dispose) {
            renderer.dispose();
        }
        
        renderer = null;
    }
    
    // 清理场景
    if (scene) {
        // 移除所有子对象
        while (scene.children.length > 0) {
            const child = scene.children[0];
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(material => material.dispose());
                } else {
                    child.material.dispose();
                }
            }
            scene.remove(child);
        }
        scene = null;
    }
    
    // 清理物理引擎
    if (physics) {
        // 清理物理世界
        if (physics.world) {
            // 移除所有物理体
            const bodies = [];
            physics.world.bodies.forEach(body => bodies.push(body));
            bodies.forEach(body => physics.world.removeBody(body));
        }
        physics = null;
    }
    
    // 清理拖拽控制器
    if (dragControls) {
        dragControls.dispose();
        dragControls = null;
    }
    
    // 清理工具类
    if (utils) {
        // 清理utils中的资源
        if (utils.dispose) {
            utils.dispose();
        }
        utils = null;
    }
    
    // 清理性能监控
    if (performanceMonitor.value) {
        performanceMonitor.value = null;
    }
    
    // 移除全局引用
    if (typeof window !== 'undefined') {
        delete window.utils;
        if (window.performanceData) {
            delete window.performanceData['MonitorCanvas'];
        }
    }
    
    // 清理全局变量
    camera = null;
    currentEquipment = null;
    
    // 清理命令处理器
    if (commandHandlers) {
        // 停止命令处理
        commandHandlers.stopProcessing();
        // 清空命令队列
        commandHandlers.clearQueues();
    }
    
    // 清理弹出框
    if (popOver) {
        popOver.contextMenuVisible = false;
        popOver.virtualRef = null;
    }
    
    // 清理动画管理器
    try {
        import('../../three/manger/animationManager').then(module => {
            const animationManager = module.default;
            if (animationManager) {
                animationManager.stopAllAnimations();
            }
        });
    } catch (error) {
        console.log('清理动画管理器时出错:', error);
    }
        
    // 清理容器管理器中的所有容器
    clearAllContainers();

    // 卸载所有货架
    unregisterAllShelves();
    
    // 最后确保所有引用都被清除
    setTimeout(() => {
    }, 100);
});
</script>

<style scoped>
.demo-canvas {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f0f0f0;
  overflow: hidden;
}
.canvas-container {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

/* 场景选择器样式 */
.scene-selector {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 1000;
  background-color: rgba(255, 255, 255, 0.8);
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 5px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.scene-selector select {
  padding: 5px 10px;
  border: none;
  background: none;
  font-size: 14px;
  cursor: pointer;
  outline: none;
}

canvas { overflow: hidden;
}

.canvas-container canvas {
  display: block;
  background-color: #000;
  cursor: default;
}

/* 相机控制按钮样式 */
.camera-controls {
  position: absolute;
  top: 20px;
  right: 20px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  gap: 8px;
  z-index: 100;
  pointer-events: auto;
}

/* 相机控制按钮基础样式 */
.camera-control-btn {
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.8);
  color: #333;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

/* 相机控制按钮悬停效果 */
.camera-control-btn:hover {
  background-color: rgba(255, 255, 255, 1);
  transform: scale(1.1);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
}

/* 相机控制按钮点击效果 */
.camera-control-btn:active {
  transform: scale(0.95);
}

/* 上箭头位置 */
.camera-control-btn.up {
  grid-column: 2;
  grid-row: 1;
}

/* 左箭头位置 */
.camera-control-btn.left {
  grid-column: 1;
  grid-row: 2;
}

/* 右箭头位置 */
.camera-control-btn.right {
  grid-column: 3;
  grid-row: 2;
}

/* 下箭头位置 */
.camera-control-btn.down {
  grid-column: 2;
  grid-row: 3;
}

/* 箭头图标颜色 */
.camera-control-btn font-awesome-icon {
  color: #cd3e3a;
}

/* 右键菜单样式 */
.custom-context-menu {
  position: fixed;
  background-color: white;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  padding: 4px 0;
  min-width: 120px;
  pointer-events: auto;
}

/* 右键菜单项样式 */
.context-menu-btn {
  display: block;
  width: 100%;
  padding: 8px 16px;
  border: none;
  background: none;
  text-align: left;
  font-size: 14px;
  color: #333;
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: 4px;
  margin: 0;
  box-sizing: border-box;
}

/* 右键菜单项悬停效果 */
.context-menu-btn:hover {
  background-color: #f0f0f0;
  color: #cd3e3a;
}

/* 右键菜单项点击效果 */
.context-menu-btn:active {
    background-color: #e0e0e0;
}

/* 容器详情窗口样式 */
.container-detail-window {
    position: absolute;
    bottom: 20px;
    left: 20px;
    width: 300px;
    height: 200px;
    background: white;
    border-radius: 8px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid #e0e0e0;
    z-index: 1000;
    color: #333;
}

.container-detail-window .window-header {
    padding: 2px 2px;
    background: #f8f8f8;
    border-bottom: 1px solid #e0e0e0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: move;
    user-select: none;
}

.container-detail-window .window-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    font-size: 0.8rem;
}

.container-detail-window .window-title i {
    color: #cd3e3a;
}

.container-detail-window .window-controls {
    display: flex;
    gap: 6px;
}

.container-detail-window .window-btn {
    width: 28px;
    height: 28px;
    border-radius: 5px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f0f0f0;
    border: none;
    color: #666;
    cursor: pointer;
    transition: all 0.2s ease;
}

.container-detail-window .window-btn:hover {
    background: #e0e0e0;
}

.container-detail-window .window-btn.close:hover {
    background: #ff4757;
    color: white;
}

.container-detail-window .window-content {
    flex: 1;
    overflow: auto;
    font-size: 0.9rem;
    padding: 15px;
}

.container-detail-content {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.detail-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 5px 0;
    border-bottom: 1px solid #f0f0f0;
}

.detail-item label {
    font-weight: 500;
    color: #666;
}

.detail-item span {
    color: #333;
    font-family: 'Courier New', monospace;
}

/* 加载进度条样式 */
.loading-container {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    z-index: 2000;
    background-color: rgba(255, 255, 255, 0.9);
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    min-width: 300px;
    text-align: center;
}

.loading-text {
    margin-top: 10px;
    font-size: 14px;
    color: #666;
}
</style>