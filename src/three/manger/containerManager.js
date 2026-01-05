// 容器管理器
import * as THREE from 'three';
import TurnoverBox from '../equipment/turnoverBox';
import Carton from '../equipment/carton';

const containers = new Map();
const ghostBoxes = new Map();

class ContainerManager {
    constructor(scene, physics) {
        this.scene = scene;
        this.physics = physics;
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
        const container = new Carton(this.scene);
        // container.setPhysics(this.physics);
        // container.initPhysics();
        container.containerId = containerId;
        container.taskId = taskId;
        container.group.position.copy(position);

        container.group.rotation.y = Math.PI * (rotation / 180);

        containers.set(containerId, container);

        return container;
    }

    removeContainer(id) {
        const container = containers.get(id);
        if (container) {
            this.scene.remove(container);
            containers.delete(id);
        }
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

export function getAllContainers() {
    return Array.from(containers.values());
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

export function registerDevice(device) {
    containers.set(device.equipmentId, device);
    console.log("注册设备", containers);
}