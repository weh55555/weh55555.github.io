<template>
  <div class="demo-canvas">
    <div class="canvas-container" @drop="onDrop" @dragover.prevent>
      <canvas id="c" @mousemove="handleMouseMove" @click="onClick"></canvas>
      
      <!-- 右键菜单 -->
      <div 
        v-if="popOver.contextMenuVisible" 
        class="custom-context-menu"
        :style="{
          top: popOver.contextMenuPosition?.top + 'px',
          left: popOver.contextMenuPosition?.left + 'px'
        }"
      >
        <button v-if="!isEditMode" class="context-menu-btn" @click="handleViewAlone">
          单独查看
        </button>
        <button v-if="!isEditMode" class="context-menu-btn" @click="handleViewDetail">
          详情
        </button>
        <button v-if="isEditMode" class="context-menu-btn" @click="handleRemove">
          移除
        </button>
        <button v-if="isEditMode" class="context-menu-btn" @click="handleCopy">
          复制
        </button>
        <button v-if="isEditMode" class="context-menu-btn" @click="handleAdjustParams">
          调整参数
        </button>
      </div>
      
      <!-- 容器详情窗口 -->
      <div 
        v-if="containerDetailWindow.visible" 
        class="container-detail-window"
      >
        <div class="window-header">
          <div class="window-title">
            <font-awesome-icon :icon="['fa-solid', 'fa-box']" />
            <span>容器详情</span>
          </div>
          <div class="window-controls">
            <button class="window-btn close" @click="closeContainerDetailWindow">
              <font-awesome-icon icon="fa-times" />
            </button>
          </div>
        </div>
        <div class="window-content">
          <div v-if="containerDetailWindow.containerData" class="container-detail-content">
            <div class="detail-item">
              <label>容器ID:</label>
              <span>{{ containerDetailWindow.containerData.containerId }}</span>
            </div>
            <div class="detail-item">
              <label>位置:</label>
              <span>
                X: {{ containerDetailWindow.containerData.position?.x }}, 
                Y: {{ containerDetailWindow.containerData.position?.y }}, 
                Z: {{ containerDetailWindow.containerData.position?.z }}
              </span>
            </div>
            <div class="detail-item">
              <label>类型:</label>
              <span>{{ containerDetailWindow.containerData.type }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, markRaw  } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as THREE from 'three';
import { DragControls } from 'three/examples/jsm/controls/DragControls';
import Physics from '@/three/physics';
import Renderer from "@/three/renderer";
import Utils from "@/three/utils";
import { PerformanceMonitor } from '@/three/performanceMonitor';
import ContainerManager from '@/three/manger/containerManager';
import { getAllContainers } from '@/three/manger/containerManager';
import { setContainerManager, setScene, setAllRoute, commandHandlers } from '@/three/webSocket/handlers';

let scene, camera, physics, renderer, utils, dragControls, resizeObserver, performanceUpdateInterval, globalClickListener, selectedMesh;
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
// 单独查看模式状态
const isViewAloneMode = ref(false);

// 加载状态管理
const loading = ref({
    show: false,
    progress: 0,
    text: '正在加载场景...'
});

const environment = reactive({
    backgroundColor: '#9dd7eb',
    groundColor: '#dddddd',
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
            position: { x: 10, y: 10, z: 10 },
            intensity: 1.0,
            color: '#ffffff'
        },
        ambientLight: {
            intensity: 0.5,
            color: '#ffffff'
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
        case 'w': // 向前移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.z -= view.step;
            break;
        case 's': // 向后移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.z += view.step;
            break;
        case 'a': // 向左移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.x -= view.step;
            break;
        case 'd': // 向右移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.x += view.step;
            break;
        case 'q': // 向上移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.y += view.step;
            break;
        case 'e': // 向下移动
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
        case 'z':
            commandHandlers.raiseConveyorLiftTransfer("1", 0.4)
            break;
        case 'x':
            commandHandlers.lowerConveyorLiftTransfer("1")
            break;
        case 'c':
            moveContainer();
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
            const colorObj = new THREE.Color(originalColor);
            colorObj.toArray(colors, instanceId * 3);
            instancedMesh.geometry.attributes.color.needsUpdate = true;
        }
        currentHoveredInstancedContainer = null;
    }

    // 重置当前悬停的容器信息
    currentHoveredContainerInfo = null;

    if (intersects.length > 0) {
        // 遍历所有相交对象，寻找容器
        for (const intersect of intersects) {
            let hoveredObject = intersect.object;
            let temp = hoveredObject;
            let foundContainer = false;
            let targetContainer = null;
            let targetInstanceId = undefined;
            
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
                for (const container of allContainers) {
                    if (container && container.group) {
                        const containerIntersects = raycaster.intersectObject(container.group, true);
                        if (containerIntersects.length > 0) {
                            hoveredContainer = container.group;
                            currentHoveredContainerInfo = {
                                containerId: container.containerId,
                                type: container.isInstanced ? '实例化容器' : '普通容器'
                            };
                            foundContainer = true;
                            targetContainer = container;
                            break;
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
                        // 设置高亮颜色
                        const highlightColor = new THREE.Color(0xcd3e3a);
                        highlightColor.toArray(colors, targetInstanceId * 3);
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
                            // 创建高亮材质
                            mesh.material = new THREE.MeshBasicMaterial({
                                color: 0x00ffff,
                                transparent: true,
                                opacity: 0.8,
                                side: THREE.DoubleSide
                            });
                        });
                    }
                }
                
                // 找到容器后跳出循环
                break;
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
        taskId: container.taskId
    };
    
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
        
    // 调用全局函数打开容器信息窗口
    if (typeof window !== 'undefined' && window.openContainerInfoWindow) {
        window.openContainerInfoWindow(containerData);
    } else {
        console.error('openContainerInfoWindow 函数未定义');
    }
}

// 容器详情窗口状态（保留以确保兼容性）
const containerDetailWindow = reactive({
    visible: false,
    containerData: null
});

// 显示容器详情窗口（保留以确保兼容性）
function showContainerDetailWindow(container) {
    // 收集容器数据
    const containerData = {
        containerId: container.containerId || container.userData.containerId,
        position: container.position ? {
            x: container.position.x.toFixed(2),
            y: container.position.y.toFixed(2),
            z: container.position.z.toFixed(2)
        } : container.group ? {
            x: container.group.position.x.toFixed(2),
            y: container.group.position.y.toFixed(2),
            z: container.group.position.z.toFixed(2)
        } : null,
        type: container.isInstanced ? '实例化容器' : '普通容器'
    };
    
    containerDetailWindow.containerData = containerData;
    containerDetailWindow.visible = true;
}

// 关闭容器详情窗口
function closeContainerDetailWindow() {
    containerDetailWindow.visible = false;
    containerDetailWindow.containerData = null;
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
        // 遍历所有相交对象，寻找容器
        for (const intersect of intersects) {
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
                for (const container of allContainers) {
                    if (container && container.group) {
                        const containerIntersects = raycaster.intersectObject(container.group, true);
                        if (containerIntersects.length > 0) {
                            foundContainer = container.group;
                            targetContainer = container;
                            break;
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
        }
        
        // 如果没有找到容器，处理设备选择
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
            selectEquipment(selectedObject);
        } else {
            clearSelection();
        }
    } else {
        clearSelection();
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
                selectEquipment(selectedObject);
            }
        }
        
        // 如果有选中的设备，显示右键菜单
        if (currentEquipment) {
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
            // 遍历draggableObjects数组，隐藏除了选中设备之外的所有设备
            draggableObjects.forEach(obj => {
                if (obj !== selectedMesh) {
                    // 保存原始可见性状态
                    if (obj.visible !== undefined) {
                        obj.userData.originalVisible = obj.visible;
                    }
                    // 隐藏设备
                    obj.visible = false;
                }
            });
            
            // 检查是否为货架类型（有storagePositions）
            if (selectedMesh.userData.storagePositions) {
                // 获取选中货架上的所有容器ID
                const containerIdsOnShelf = selectedMesh.userData.storagePositions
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
                    
                    ElMessage.success('已进入单独查看模式，按r键可恢复');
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
    console.log('查看详情');
    // 这里可以添加查看详情的逻辑
    ElMessage.info('查看详情功能尚未实现');
    closeContextMenu();
}

const onDrop = (event) => {
  // 处理拖拽事件
  console.log('Canvas drop event:', event);
};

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
}

// 清除高光效果显示
function clearSelection() {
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
}

// 灯光控制函数
const updateLightSettings = () => {
    if (utils && utils.updateLights) {
        utils.updateLights(environment.lights);
    }
};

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
                    
                    console.log('物理引擎状态加载完成');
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

        // 加载完成
        loading.value.show = false;
        ElMessage.success('场景加载成功！');
    };
    reader.readAsText(file);
}

onMounted(() => {
    // 定义场景加载函数
    const loadSceneFromJsonFiles = async () => {
        try {
            // 使用Vite的import.meta.glob动态导入src目录下的所有JSON文件
            const jsonModules = import.meta.glob('../../*.json', { eager: true });
            
            // 遍历所有导入的JSON文件
            for (const [path, module] of Object.entries(jsonModules)) {
                console.log(`Found JSON file: ${path}`);
                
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
                    try {
                        // 显示确认对话框
                        await ElMessageBox.confirm(
                            '检测到存在已保存场景，由于当前处于编辑模式，是否继续加载已保存场景？',
                            '提示',
                            {
                                confirmButtonText: '确定',
                                cancelButtonText: '取消',
                                type: 'warning'
                            }
                        );
                        loadScene(file);
                    } catch (error) {
                        // 用户取消或发生错误，不加载场景
                        if (error === 'cancel') {
                            console.log('User canceled, not loading scene');
                        } else {
                            console.error('加载场景确认对话框出错:', error);
                        }
                        return;
                    }
                } else {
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
    scene.background = new THREE.Color(0x9dd7eb);// 蓝色背景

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
    
    // 现在同步utils实例的编辑模式状态
    isEditMode.value = window.utils.getEditMode();
    // 监听编辑模式变化
    window.utils.onEditModeChange((mode) => {
        console.log(`Edit mode changed to: ${mode}`);
        isEditMode.value = mode;
    });
    
    // 调用异步函数加载场景
    loadSceneFromJsonFiles();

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
    if (dragControls) {
        dragControls.enabled = !view.lock;
    }

    // 窗口大小变化处理
    window.addEventListener('resize', () => renderer.handleResize());

    // 添加ResizeObserver来监听容器大小变化，并添加防抖逻辑
    const container = document.querySelector('.canvas-container');
    if (container) {
        let resizeTimeout = null;
        resizeObserver = new ResizeObserver(() => {
            // 清除之前的定时器
            if (resizeTimeout) {
                clearTimeout(resizeTimeout);
            }
            // 设置新的定时器，50毫秒后执行调整
            resizeTimeout = setTimeout(() => {
                renderer.handleResize();
                // 确保相机始终看向场景中心
                camera.lookAt(0, 0, 0);
            }, 50);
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

    // 渲染循环，传递性能监控实例
    renderer.startAnimation(null, performanceMonitor.value);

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


});

onUnmounted(() => {    
    // 清理事件监听器
    window.removeEventListener('resize', () => renderer?.handleResize());
    window.removeEventListener('keydown', handleKeyDown);
    if (renderer?.domElement) {
        renderer.domElement.removeEventListener('click', onClick);
        renderer.domElement.removeEventListener('mousemove', handleMouseMove);
    }
    window.removeEventListener('contextmenu', showContextMenu, false);
    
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
        
    // 最后确保所有引用都被清除
    setTimeout(() => {
        console.log('MonitorCanvas组件资源清理最终检查');
    }, 100);
});
</script>

<style scoped>
.demo-canvas {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f0f0f0;
}

.canvas-container {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.canvas-container canvas {
  width: 100%;
  height: 100%;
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
</style>