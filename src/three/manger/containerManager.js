// 容器管理器
import * as THREE from 'three';
import TurnoverBox from '../equipment/turnoverBox';
import Carton from '../equipment/carton';

const containers = new Map();
const ghostBoxes = new Map();
const instancedCartonGroups = new Map(); // 存储实例化纸箱组
const containerDetails = new Map(); // 存储容器详细信息

class ContainerManager {
    constructor(scene, physics) {
        this.scene = scene;
        this.physics = physics;
        this.useInstancedRendering = false; // 是否使用实例化渲染
    }

    // 启用实例化渲染
    enableInstancedRendering() {
        this.useInstancedRendering = true;
    }

    // 禁用实例化渲染
    disableInstancedRendering() {
        this.useInstancedRendering = false;
    }

    // 增加周转箱模型
    addTurnBoxContainer(containerId, taskId, position = new THREE.Vector3(0, 0, 0), rotation = 90) {
        const container = new TurnoverBox(this.scene, this.physics);
        container.setPhysics(this.physics);
        container.initPhysics();
        container.containerId = containerId;
        container.taskId = taskId;
        container.group.position.copy(position);

        container.group.rotation.y = Math.PI * (rotation / 180);

        containers.set(containerId, container);

        return container;
    }

    // 增加纸箱模型
    addCartonContainer(containerId, taskId, position = new THREE.Vector3(0, 0, 0), rotation = 0) {
        // 传统方式
        const container = new Carton(this.scene);
        container.containerId = containerId;
        container.taskId = taskId;
        container.group.position.copy(position);
        container.group.rotation.y = Math.PI * (rotation / 180);

        containers.set(containerId, container);
        return container;
    }

    // 批量增加纸箱模型（使用实例化渲染）
    addInstancedCartonContainers(groupId, containerInfos, options = {}) {
        const positions = [];
        const containerIds = [];

        // 收集位置和容器ID
        for (const info of containerInfos) {
            positions.push(info.position);
            containerIds.push(info.containerId);
        }

        // 创建实例化纸箱，传递containerInfos以支持每个实例的自定义颜色和旋转
        const instancedMesh = Carton.createInstancedCartons(this.scene, positions, options, containerInfos);

        // 存储实例化组信息
        instancedCartonGroups.set(groupId, {
            mesh: instancedMesh,
            containerIds: containerIds,
            positions: positions,
            containerInfos: containerInfos
        });
        
        return instancedMesh;
    }

    // 更新容器状态（颜色等）
    updateContainerStatus(containerId, statusInfo) {
        const { color, opacity, containerId: newContainerId } = statusInfo;
        
        // 处理实例化容器
        for (const [groupId, groupInfo] of instancedCartonGroups.entries()) {
            const containerIndex = groupInfo.containerIds.indexOf(containerId);
            if (containerIndex !== -1) {
                // 更新containerInfos中的数据
                if (groupInfo.containerInfos[containerIndex]) {
                    if (color !== undefined) {
                        groupInfo.containerInfos[containerIndex].color = color;
                    }
                    if (opacity !== undefined) {
                        groupInfo.containerInfos[containerIndex].opacity = opacity;
                    }
                    if (newContainerId) {
                        groupInfo.containerIds[containerIndex] = newContainerId;
                        groupInfo.containerInfos[containerIndex].containerId = newContainerId;
                    }
                }
                
                // 更新颜色属性
                if (color && groupInfo.mesh && groupInfo.mesh.geometry) {
                    const colorAttr = groupInfo.mesh.geometry.getAttribute('color');
                    if (colorAttr) {
                        const colorObj = new THREE.Color(color);
                        colorObj.toArray(colorAttr.array, containerIndex * 3);
                        colorAttr.needsUpdate = true;
                    }
                }
                
                return true;
            }
        }
        
        return false;
    }

    // 获取容器信息
    getContainerInfo(containerId) {
        for (const [groupId, groupInfo] of instancedCartonGroups.entries()) {
            const containerIndex = groupInfo.containerIds.indexOf(containerId);
            if (containerIndex !== -1) {
                return {
                    groupId,
                    index: containerIndex,
                    info: groupInfo.containerInfos[containerIndex]
                };
            }
        }
        return null;
    }

    // 根据实例索引和mesh获取容器信息
    getContainerInfoByInstance(instancedMesh, instanceId) {
        for (const [groupId, groupInfo] of instancedCartonGroups.entries()) {
            if (groupInfo.mesh === instancedMesh && instanceId < groupInfo.containerInfos.length) {
                return {
                    groupId,
                    index: instanceId,
                    info: groupInfo.containerInfos[instanceId],
                    containerId: groupInfo.containerIds[instanceId]
                };
            }
        }
        return null;
    }

    removeContainer(id) {
        // 处理传统容器
        const container = containers.get(id);
        if (container) {
            // 调用容器的移除方法，清理资源
            if (container._removeFromGlobalMesh) {
                container._removeFromGlobalMesh();
            } else if (container._removeAllComponents) {
                container._removeAllComponents();
            }
            containers.delete(id);
        }
        
        // 处理实例化容器
        for (const [groupId, groupInfo] of instancedCartonGroups.entries()) {
            const containerIndex = groupInfo.containerIds.indexOf(id);
            if (containerIndex !== -1) {
                // 从数组中移除（同步删除所有相关数组）
                groupInfo.containerIds.splice(containerIndex, 1);
                groupInfo.positions.splice(containerIndex, 1);
                groupInfo.containerInfos.splice(containerIndex, 1);
                
                // 更新实例化网格
                if (groupInfo.mesh) {
                    // 创建新的实例化网格
                    const newInstancedMesh = Carton.createInstancedCartons(
                        this.scene,
                        groupInfo.positions,
                        {
                            length: groupInfo.mesh.userData.length || 4,
                            width: groupInfo.mesh.userData.width || 3,
                            height: groupInfo.mesh.userData.height || 2,
                            color: groupInfo.mesh.userData.color || 0xedcba4
                        },
                        groupInfo.containerInfos
                    );
                    
                    // 从场景中移除旧的网格
                    this.scene.remove(groupInfo.mesh);
                    
                    // 释放旧网格的资源
                    if (groupInfo.mesh.geometry) {
                        groupInfo.mesh.geometry.dispose();
                    }
                    if (groupInfo.mesh.material) {
                        groupInfo.mesh.material.dispose();
                    }
                    
                    // 更新存储的网格
                    groupInfo.mesh = newInstancedMesh;
                }
                
                // 如果没有容器了，移除整个组
                if (groupInfo.containerIds.length === 0) {
                    instancedCartonGroups.delete(groupId);
                }
                
                break;
            }
        }
        
        // 移除容器详细信息
        containerDetails.delete(id);
    }
    
    // 设置容器详细信息
    setContainerDetails(containerId, details) {
        containerDetails.set(containerId, details);
    }
    
    // 获取容器详细信息
    getContainerDetails(containerId) {
        return containerDetails.get(containerId);
    }

    registerGhostBox(stackerId, ghostGroup) {
        ghostBoxes.set(stackerId, {
            group: ghostGroup,
            containerId: ghostGroup.userData?.containerId || 'ghost',
            isGhost: true
        });
    }

    unregisterGhostBox(stackerId) {
        ghostBoxes.delete(stackerId);
    }
}

export default ContainerManager;
export function getContainer(id) {
    return containers.get(id);
}

// 将getContainer函数暴露到全局，便于utils.js访问
if (typeof window !== 'undefined') {
    window.getContainer = getContainer;
}

export function getAllContainers() {
    const regularContainers = Array.from(containers.values());
    
    // Add instanced containers
    const instancedContainers = [];
    instancedCartonGroups.forEach((group, groupId) => {
        if (group.mesh) {
            // Create container-like objects for each instanced container
            group.containerIds.forEach((containerId, index) => {
                instancedContainers.push({
                    group: group.mesh,
                    containerId: containerId,
                    isInstanced: true,
                    instanceIndex: index
                });
            });
        }
    });
    
    return [...regularContainers, ...instancedContainers];
}

export function getAllGhostBoxes() {
    return Array.from(ghostBoxes.values());
}

export function registerGhostBox(stackerId, ghostGroup) {
    ghostBoxes.set(stackerId, {
        group: ghostGroup,
        containerId: ghostGroup.userData?.containerId || 'ghost',
        isGhost: true
    });
}

export function unregisterGhostBox(stackerId) {
    ghostBoxes.delete(stackerId);
}

export function registerContainer(container) {
    containers.set(container.containerId, container);
}

// 从容器管理器中移除容器
export function unregisterContainer(containerId) {
    containers.delete(containerId);
    containerDetails.delete(containerId);
}

// 获取容器详细信息
export function getContainerDetails(containerId) {
    return containerDetails.get(containerId);
}

// 获取实例化容器的信息（通过mesh和instanceId）
export function getContainerInfoByInstance(instancedMesh, instanceId) {
    for (const [groupId, groupInfo] of instancedCartonGroups.entries()) {
        if (groupInfo.mesh === instancedMesh && instanceId < groupInfo.containerInfos.length) {
            return {
                groupId,
                index: instanceId,
                info: groupInfo.containerInfos[instanceId],
                containerId: groupInfo.containerIds[instanceId]
            };
        }
    }
    return null;
}

// 清理所有容器（用于组件卸载时）
export function clearAllContainers() {
    // 清理传统容器
    containers.clear();
    
    // 清理幽灵箱
    ghostBoxes.clear();
    
    // 清理实例化纸箱组
    instancedCartonGroups.forEach((group) => {
        if (group.mesh) {
            // 释放资源
            if (group.mesh.geometry) {
                group.mesh.geometry.dispose();
            }
            if (group.mesh.material) {
                group.mesh.material.dispose();
            }
        }
    });
    instancedCartonGroups.clear();
    
    // 清理容器详细信息
    containerDetails.clear();
}
